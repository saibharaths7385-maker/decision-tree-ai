"""Measure identical engine inputs on two working copies in alternating order."""

import sys, subprocess, json, tempfile, time, statistics, platform
from pathlib import Path
from datetime import datetime, timezone
from unittest.mock import patch


def measure(folder, count):
    sys.path.insert(0, str(Path.cwd()))
    import repository, engine
    from contract import validate, digest

    c = dict(
        schema=1, id="Scale", revision=1, allow=[], deny=[], checks=[], requirements=[]
    )
    for i in range(count):
        name = f"f{i}.json"
        c["allow"].append(name)
        c["checks"].append(
            dict(id=f"C{i}", path=name, type="jsonEquals", pointer="/n", value=1)
        )
        c["requirements"].append(
            dict(id=f"R{i}", title="Change value", checkIds=[f"C{i}"])
        )
    validate(c)
    with patch.object(repository, "git", wraps=repository.git) as calls:
        start = time.perf_counter()
        repo = repository.Repository(folder)
        base, head = repo.commits[::-1]
        changes = repo.snapshot(base, head)
        issues = engine.policy(changes, c, repo.trees)
        rows, _ = engine.evaluate(repo, c, issues, set())
        elapsed = (time.perf_counter() - start) * 1000
        if issues or not all(
            x["status"] == "Verified" and x["base"] == "Failed" for x in rows
        ):
            raise RuntimeError("Decision mismatch")
        print(
            json.dumps(
                dict(
                    ms=round(elapsed, 3),
                    commands=calls.call_count,
                    base=base,
                    candidate=head,
                    outcomes=digest(rows),
                )
            )
        )


def profile(old):
    root = Path(__file__).resolve().parents[1]
    sys.path.insert(0, str(root))
    from repository import git

    results = []
    with tempfile.TemporaryDirectory() as tmp:
        for count in (1, 10, 50):
            p = Path(tmp) / str(count)
            p.mkdir()
            git(p, "init", "-b", "main", "--template=")
            for n in (0, 1):
                for i in range(count if n else 100):
                    (p / f"f{i}.json").write_text(json.dumps(dict(n=n, i=i)))
                git(p, "add", ".")
                git(
                    p,
                    "-c",
                    "user.name=Fixture",
                    "-c",
                    "user.email=test@example.invalid",
                    "commit",
                    "-m",
                    "Scale fixture",
                )
            arms = [("reference", old), ("current", root)]
            for rep in range(6):
                for arm, cwd in (arms if rep % 2 == 0 else arms[::-1]):
                    data = json.loads(
                        subprocess.check_output(
                            [
                                sys.executable,
                                str(Path(__file__).resolve()),
                                "measure",
                                str(p),
                                str(count),
                            ],
                            cwd=cwd,
                            timeout=45,
                        )
                    )
                    results.append(dict(checks=count, repeat=rep + 1, arm=arm, **data))
            group = [r for r in results if r["checks"] == count]
            if len({(r["base"], r["candidate"], r["outcomes"]) for r in group}) != 1:
                raise RuntimeError("Unpaired results")
    summary = [
        dict(
            checks=n,
            arm=a,
            medianMs=round(
                statistics.median(
                    r["ms"] for r in results if r["checks"] == n and r["arm"] == a
                ),
                3,
            ),
        )
        for n in (1, 10, 50)
        for a, _ in arms
    ]
    print(
        json.dumps(
            dict(
                utc=datetime.now(timezone.utc).isoformat(),
                system=platform.system(),
                python=platform.python_version(),
                summary=summary,
                rows=results,
            ),
            indent=2,
        )
    )


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "measure":
        measure(sys.argv[2], int(sys.argv[3]))
    elif len(sys.argv) == 2:
        profile(Path(sys.argv[1]).resolve())
    else:
        raise SystemExit("Supply a trusted reference source directory")
