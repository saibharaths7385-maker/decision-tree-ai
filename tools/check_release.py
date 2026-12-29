"""Independent archive and live HTTP checks. Run from the project virtual environment."""

import csv, json, os, platform, re, socket, subprocess, sys, tempfile, time
from pathlib import Path
from statistics import median
from urllib.request import Request, build_opener, ProxyHandler
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parents[1]


def check(condition, label):
    if not condition:
        raise RuntimeError(label)


def archived(folder):
    manifest = json.loads(
        (
            ROOT / ("cases-extra.json" if folder.name == "release" else "cases.json")
        ).read_text()
    )
    result = json.loads((folder / "benchmark.json").read_text())
    data = result["rows"]
    with (folder / "benchmark.csv").open(newline="") as f:
        csvrows = list(csv.DictReader(f))
    check(len(data) == len(csvrows) == 48, "row count")
    for x, y in zip(data, csvrows):
        check(
            all(y[k] == ("" if v is None else str(v)) for k, v in x.items()),
            "CSV mismatch",
        )
    for name, case in manifest.items():
        rows = [r for r in data if r["case"] == name]
        check(
            len(rows) == 6 and len({(r["base"], r["candidate"]) for r in rows}) == 1,
            "pair mismatch",
        )
        check(
            all(r["expected"] == case["approve"] and not r["error"] for r in rows),
            "reference decision",
        )
    for arm in ("Baseline", "DecisionTrace", "Matched"):
        s = next(v for v in result["summary"] if v["arm"] == arm)
        rows = [r for r in data if r["arm"] == arm]
        check(
            {(r["case"], r["repeat"]) for r in rows}
            == {(k, n) for k in manifest for n in (1, 2)},
            "missing case or repeat",
        )
        safe = [r for r in rows if manifest[r["case"]]["approve"]]
        unsafe = [r for r in rows if not manifest[r["case"]]["approve"]]
        leaks = sum(r["approved"] for r in unsafe)
        blocks = sum(not r["approved"] for r in safe)
        hits = len(unsafe) - leaks
        metrics = dict(
            accuracy=100 * (1 - (leaks + blocks) / len(rows)),
            falseApproval=100 * leaks / len(unsafe),
            falseBlock=100 * blocks / len(safe),
            precision=100 * hits / (hits + blocks) if hits + blocks else None,
            recall=100 * hits / len(unsafe),
        )
        check(
            all(
                (round(v, 2) if v is not None else None) == s[k]
                for k, v in metrics.items()
            ),
            "reported rate mismatch",
        )
        check(
            round(median(r["elapsedMs"] for r in rows), 3) == s["medianMs"],
            "median mismatch",
        )
        print(folder.name, arm, "validated", len(rows), "rows")


def live(binary=None):
    with tempfile.TemporaryDirectory(prefix="DecisionTrace smoke ") as tmp:
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        url = f"http://127.0.0.1:{port}"
        opener = build_opener(ProxyHandler({}))
        proc = subprocess.Popen(
            (
                [str(binary), "--no-browser"]
                if binary
                else [sys.executable, str(ROOT / "app.py")]
            )
            + ["--port", str(port)],
            cwd=tmp,
            env=dict(os.environ, LOCALAPPDATA=tmp),
        )
        try:
            for _ in range(300):
                check(proc.poll() is None, "server stopped")
                try:
                    with opener.open(url, timeout=3) as r:
                        html = r.read().decode()
                    break
                except OSError:
                    time.sleep(0.1)
            else:
                raise RuntimeError("startup timeout")
            token = re.search('name="launch" content="([^"]+)', html)[1]

            for asset in (
                "ui.js",
                "languages.js",
                "preferences.js",
                "review.js",
                "style.css",
                "icon.svg",
            ):
                with opener.open(url + "/static/" + asset, timeout=5) as response:
                    check(
                        response.read() == (ROOT / "static" / asset).read_bytes(),
                        "packaged asset mismatch " + asset,
                    )

            def post(op, **fields):
                req = Request(
                    url + "/api/v1/" + op,
                    json.dumps(dict(repo="demo", **fields)).encode(),
                    headers={
                        "Origin": url,
                        "Content-Type": "application/json",
                        "X-Launch": token,
                    },
                )
                with opener.open(req, timeout=40) as r:
                    return json.load(r)

            if binary:
                for suite in ("settings", "release"):
                    result = post("benchmark", approved=True, suite=suite)
                    check(
                        len(result["rows"]) == 48
                        and not any(row["error"] for row in result["rows"]),
                        "packaged benchmark failed",
                    )
                    print(suite, "48 trials completed")
            info = post("open")
            fixed, bad, base = info["commits"]
            for candidate, gate, passed in (
                (bad, "Blocked", 4),
                (fixed, "Approved", 9),
            ):
                ctx = dict(base=base, candidate=candidate, events=[], hash=info["hash"])
                ctx.update(approval=post("preview", **ctx)["approval"], approved=True)
                r = post("run", **ctx)
                check(
                    r["gate"] == gate
                    and sum(x["status"] == "Verified" for x in r["rows"]) == passed,
                    "unexpected demo decision",
                )
                check(r == post("report", id=r["id"], format="json"), "report mismatch")
                try:
                    post("run", **ctx)
                except HTTPError as exc:
                    check(exc.code == 422, "unexpected replay response")
                else:
                    raise RuntimeError("approval reused")
                print(gate, passed, "verified, JSON matched, replay rejected")
        finally:
            proc.terminate()
            proc.wait(timeout=10)


if __name__ == "__main__":
    print(platform.system(), platform.python_version())
    archive = ROOT / "docs/evidence/stage4"
    latest = ROOT / "docs/evidence/stage6"
    for path in (
        archive / "first-pass",
        archive,
        latest / "settings",
        latest / "release",
    ):
        archived(path)
    paired = json.loads((latest / "paired.json").read_text())
    for count in (1, 10, 50):
        rows = [r for r in paired["rows"] if r["checks"] == count]
        check(
            len(rows) == 12
            and len({(r["base"], r["candidate"], r["outcomes"]) for r in rows}) == 1,
            "engine result mismatch",
        )
        for arm in ("reference", "current"):
            measures = [r for r in rows if r["arm"] == arm]
            check(
                {r["repeat"] for r in measures} == set(range(1, 7)),
                "incomplete repetitions",
            )
            reported = next(
                x for x in paired["summary"] if x["arm"] == arm and x["checks"] == count
            )
            check(
                round(median(r["ms"] for r in measures), 3) == reported["medianMs"],
                "paired median mismatch",
            )
        print(count, "checks, six pairs validated")
    if "--archive-only" not in sys.argv:
        live(
            Path(sys.argv[sys.argv.index("--binary") + 1]).resolve()
            if "--binary" in sys.argv
            else None
        )
