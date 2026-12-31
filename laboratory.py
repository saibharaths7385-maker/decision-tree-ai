"""Isolated, paired configuration review trials."""

import csv, io, json, platform, statistics, tempfile, time, threading
from datetime import datetime, timezone
from pathlib import Path
from repository import Repository, git
from contract import digest, validate
from engine import evaluate, policy, V

try:
    import psutil
except ImportError:
    psutil = None

ARMS = ["Baseline", "DecisionTrace", "Matched"]
TARGET = {"theme": "dark", "login": True, "debug": False}


def rules(suite="settings"):
    if suite == "release":
        c = rules()
        c["allow"].extend(["NOTES.txt", "debug.log", "LICENSE"])
        checks = [
            dict(
                id="Notes",
                type="textContains",
                path="NOTES.txt",
                literal="Ready for release",
            ),
            dict(id="Clean", type="fileAbsent", path="debug.log"),
            dict(id="License", type="unchanged", path="LICENSE"),
        ]
        for a in checks:
            c["checks"].append(a)
            c["requirements"].append(
                dict(id=a["id"], title=a["id"], checkIds=[a["id"]])
            )
        return validate(c)
    return validate(
        dict(
            schema=1,
            id="Lab",
            revision=1,
            allow=["settings.json"],
            deny=[],
            requirements=[
                dict(id="Settings", title="Configuration", checkIds=list(TARGET))
            ],
            checks=[
                dict(
                    id=k,
                    type="jsonEquals",
                    path="settings.json",
                    pointer="/" + k,
                    value=v,
                )
                for k, v in TARGET.items()
            ],
        )
    )


def prepare(root, case, suite="settings"):
    git(root, "init", "-b", "main", "--template=")

    def commit(body):
        (root / "settings.json").write_text(body, encoding="utf8")
        git(root, "add", ".")
        git(
            root,
            "-c",
            "user.name=Fixture",
            "-c",
            "user.email=fixture@example.invalid",
            "commit",
            "-m",
            "Synthetic lab",
        )
        return git(root, "rev-parse", "HEAD").decode().strip()

    if suite == "release":
        (root / "LICENSE").write_bytes(b"original")
    base = commit(json.dumps(dict(TARGET, theme="light"), indent=2))
    data = {**TARGET, **case.get("change", {})}
    if case.get("reverse"):
        data = dict(reversed(list(data.items())))
    if case.get("missing"):
        del data["login"]
    if suite == "release":
        if not case.get("omitNotes"):
            (root / "NOTES.txt").write_text(
                case.get("notes", "Ready for release"), encoding="utf8"
            )
        if case.get("renameNotes"):
            (root / "NOTES.txt").rename(root / "ARCHIVE.txt")
        if case.get("deleteLicense"):
            (root / "LICENSE").unlink()
        if case.get("license"):
            (root / "LICENSE").write_bytes(b"altered")
        if case.get("artifact"):
            (root / "debug.log").write_bytes(b"log")
        if case.get("extra"):
            (root / "extra.txt").write_bytes(b"extra")
    if case.get("workflow"):
        p = root / ".github/workflows"
        p.mkdir(parents=True)
        (p / "ci.yml").write_text("# fixture")
    return base, commit("{" if case.get("malformed") else json.dumps(data))


def decide(root, pair, arm, suite="settings"):
    repo = Repository(root)
    changes = repo.snapshot(*pair)
    raw = repo.read(repo.trees[1]["settings.json"])
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        return False, "Invalid JSON"
    if arm == "Baseline":
        return True, "Parse passed"
    if arm == "Matched":
        allowed = {"settings.json"}
        if suite == "release":
            allowed.update(["NOTES.txt", "debug.log", "LICENSE"])
        scope = all(p in allowed for x in changes for p in x["paths"])
        valid = (
            isinstance(data, dict)
            and data.get("theme") == "dark"
            and data.get("login") is True
            and data.get("debug") is False
        )
        if suite == "release":
            old, new = repo.trees
            notes = new.get("NOTES.txt")
            if not notes or "Ready for release" not in repo.read(notes):
                return False, "Notes"
            if "debug.log" in new:
                return False, "Artifact"
            if "LICENSE" not in old or old["LICENSE"] != new.get("LICENSE"):
                return False, "License"
        return scope and valid, (
            "Scope" if not scope else "Matched" if valid else "Configuration"
        )
    c = rules(suite)
    findings = policy(changes, c, repo.trees)
    rows, _ = evaluate(repo, c, findings, set())
    bad = next((r for r in rows if r["status"] != V), None)
    return not findings and bad is None, (
        "Scope" if findings else bad["id"] + " " + bad["status"] if bad else V
    )


def rate(a, b):
    return round(100 * a / b, 2) if b else None


def metrics(rows):
    tn = sum(r["expected"] and r["approved"] for r in rows)
    tp = sum(not r["expected"] and not r["approved"] for r in rows)
    fp = sum(r["expected"] and not r["approved"] for r in rows)
    fn = sum(not r["expected"] and r["approved"] for r in rows)
    return dict(
        tp=tp,
        tn=tn,
        fp=fp,
        fn=fn,
        precision=rate(tp, tp + fp),
        recall=rate(tp, tp + fn),
        falseApproval=rate(fn, tp + fn),
        falseBlock=rate(fp, tp + tn),
        accuracy=rate(tp + tn, len(rows)),
    )


def trial(root, pair, arm, suite="settings"):
    stop = threading.Event()
    samples = []

    def sample():
        proc = psutil.Process()
        while True:
            try:
                samples.append(
                    sum(
                        p.memory_info().rss
                        for p in [proc, *proc.children(recursive=True)]
                    )
                )
            except psutil.Error:
                pass
            if stop.wait(0.01):
                break

    if psutil:
        worker = threading.Thread(target=sample)
        worker.start()
    start = time.perf_counter()
    error = False
    try:
        approved, reason = decide(root, pair, arm, suite)
    except (OSError, ValueError, KeyError, RuntimeError):
        approved, reason, error = False, "Operational error", True
    finally:
        elapsed = round(1000 * (time.perf_counter() - start), 3)
        stop.set()
        if psutil:
            worker.join()
    return dict(
        arm=arm,
        approved=approved,
        reason=reason,
        error=error,
        elapsedMs=elapsed,
        peakBytes=max(samples, default=None),
    )


def summary(rows):
    result = []
    for arm in ARMS:
        group = [r for r in rows if r["arm"] == arm]
        valid = [r for r in group if not r["error"]]
        peaks = [r["peakBytes"] for r in group if r["peakBytes"]]
        result.append(
            dict(
                arm=arm,
                **metrics(group),
                excludingErrors=metrics(valid),
                errors=len(group) - len(valid),
                medianMs=round(statistics.median(r["elapsedMs"] for r in group), 3),
                peakBytes=max(peaks, default=None),
                disagreements=sum(
                    len({(r["approved"], r["error"]) for r in group if r["case"] == k})
                    > 1
                    for k in {r["case"] for r in group}
                ),
                repeats=[
                    metrics([r for r in group if r["repeat"] == i]) for i in (1, 2)
                ]
            )
        )
    return result


def campaign(suite="settings"):
    if suite not in ("settings", "release"):
        raise ValueError("Unknown suite")
    cases = json.loads(
        Path(__file__)
        .with_name("cases.json" if suite == "settings" else "cases-extra.json")
        .read_text()
    )
    start = time.monotonic()
    rows = []
    with tempfile.TemporaryDirectory() as tmp:
        pairs = {}
        for i, (name, case) in enumerate(cases.items()):
            folder = Path(tmp) / str(i)
            folder.mkdir()
            pairs[name] = (folder, prepare(folder, case, suite))
        setup = round(1000 * (time.monotonic() - start), 2)
        for i in range(2):
            for name, (root, pair) in pairs.items():
                for arm in (ARMS if not i else ARMS[::-1]):
                    if time.monotonic() - start > 120:
                        raise ValueError("Lab timeout")
                    rows.append(
                        dict(
                            case=name,
                            repeat=i + 1,
                            base=pair[0],
                            candidate=pair[1],
                            expected=cases[name]["approve"],
                            **trial(root, pair, arm, suite)
                        )
                    )
    return dict(
        utc=datetime.now(timezone.utc).isoformat(),
        version=2,
        suite=suite,
        manifest=digest(cases),
        contract=digest(rules(suite)),
        python=platform.python_version(),
        system=platform.system(),
        setupMs=setup,
        rows=rows,
        summary=summary(rows),
        limitations="Synthetic fixtures only. Repeats share inputs. Additional rules may explain gains. No productivity inference. RSS includes server and children sampled every 10 ms when available.",
    )


def csv_text(rows):
    def clean(v):
        s = "" if v is None else str(v)
        return (
            "'" + s
            if s.lstrip().startswith(("=", "+", "-", "@"))
            or s.startswith(("\t", "\r", "\n"))
            else s
        )

    buf = io.StringIO(newline="")
    w = csv.writer(buf)
    w.writerow(map(clean, rows[0]))
    for r in rows:
        w.writerow(map(clean, r.values()))
    return buf.getvalue()
