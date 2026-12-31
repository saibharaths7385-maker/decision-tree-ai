import zipfile, io
import argparse, json, secrets, time, sqlite3, tempfile, os, re
from pathlib import Path
from threading import Lock
from datetime import datetime, timezone
from flask import Flask, request, render_template, Response
from waitress import create_server
from contract import require, validate, parse, events, digest, Invalid
from repository import import_links, Repository, MB, local_path
from engine import evaluate, policy, V, lookup
import supplied
import demo, reports, laboratory, audit, draft


def migrate(db):
    require(
        db.execute("pragma user_version").fetchone()[0] in (0, 1, 2, 3),
        "Unsupported database",
    )
    db.executescript("""
 CREATE TABLE IF NOT EXISTS contracts(repo TEXT PRIMARY KEY, body TEXT);
 CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY, repo TEXT, report TEXT);
 CREATE TABLE IF NOT EXISTS failures(repo TEXT, signature TEXT, PRIMARY KEY(repo,signature));
 CREATE TABLE IF NOT EXISTS lab(id INTEGER PRIMARY KEY, data TEXT);
 CREATE TABLE IF NOT EXISTS observations(repo TEXT PRIMARY KEY, body TEXT);
 CREATE TABLE IF NOT EXISTS occurrences(repo TEXT,signature TEXT,n INTEGER,first TEXT,last TEXT,PRIMARY KEY(repo,signature));
 PRAGMA user_version=3;
 """)


SECRET = re.compile(
    r"(?i)(?:sk-[\w-]{12,}|gh[pousr]_\w{10,}|github_pat_|AKIA[A-Z0-9]{16}|-----BEGIN .*PRIVATE KEY|bearer\s+\S+|(?:password|api[_-]?key|secret|token)\s*[:=]\s*\S+|[\w.-]+:[^/ ]+@)"
)


def safe(x):
    if isinstance(x, str):
        require(not SECRET.search(x), "Remove credentials from input or file names")
    if isinstance(x, list):
        for y in x:
            safe(y)
    if isinstance(x, dict):
        for y in x.values():
            safe(y)
        if "value" in x and re.search(
            "password|secret|token|api.?key", str(x.get("pointer", "")), re.I
        ):
            raise Invalid("Use existence checks for sensitive fields")
    return x


def local_database(data):
    data = local_path(data)
    require(
        not data.is_symlink() and not data.is_junction() and data.resolve() == data,
        "Use a regular profile directory",
    )
    data.mkdir(parents=True, mode=0o700, exist_ok=True)
    for suffix in ("", "-wal", "-shm", "-journal"):
        target = data / ("reviews.sqlite" + suffix)
        require(
            not target.is_symlink()
            and not target.is_junction()
            and (
                not target.exists()
                or (target.is_file() and target.stat().st_nlink == 1)
            ),
            "Unsafe database storage",
        )
    return data / "reviews.sqlite"


def identity(root):
    return tuple(
        (s.st_dev, s.st_ino)
        for p in (Path(root), Path(root) / ".git")
        for s in [p.stat(follow_symlinks=False)]
    )


def create(roots, dbfile, port=8765, guided=False):
    roots = dict(roots)
    approved = {k: identity(v) for k, v in roots.items()}
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = MB
    token = secrets.token_urlsafe()
    host = f"127.0.0.1:{port}"
    lock = Lock()
    pending = {}
    db = sqlite3.connect(dbfile, check_same_thread=False)
    migrate(db)
    app.extensions["database"] = db

    def current(key):
        row = db.execute("select body from contracts where repo=?", (key,)).fetchone()
        return (
            parse(row[0])
            if row
            else (
                (demo.guided_contract() if guided else demo.contract())
                if key == "demo"
                else dict(
                    schema=1,
                    id="Review",
                    revision=1,
                    requirements=[],
                    checks=[],
                    allow=[],
                    deny=[],
                )
            )
        )

    @app.before_request
    def protect():
        if (
            request.host != host
            or request.headers.get("Origin", "http://" + host) != "http://" + host
            or request.headers.get("Sec-Fetch-Site") == "cross-site"
        ):
            return {"error": "Local access only"}, 403
        if request.path.startswith("/api/") and (
            request.headers.get("X-Launch") != token
            or request.headers.get("Origin") != "http://" + host
            or not request.is_json
        ):
            return {"error": "Reload the local application"}, 403

    @app.after_request
    def headers(resp):
        resp.headers.update(
            {
                "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'",
                "Cache-Control": "no-store",
                "Permissions-Policy": "microphone=(self), camera=(), geolocation=()",
                "Referrer-Policy": "no-referrer",
                "Cross-Origin-Resource-Policy": "same-origin",
                "X-Content-Type-Options": "nosniff",
            }
        )
        return resp

    @app.get("/")
    def index():
        return render_template(
            "index.html", token=token, owner=any(k != "demo" for k in roots)
        )

    @app.post("/api/v1/<op>")
    def api(op):
        if not lock.acquire(False):
            return {"error": "Busy. Retry shortly."}, 409
        try:
            d = parse(request.get_data().decode())
            require(type(d) == dict, "Provide a JSON object")
            if op == "benchmark":
                require(d.get("approved") is True, "Confirm benchmark execution")
                suite = d.get("suite", "settings")
                require(suite in ("settings", "release"), "Select settings or release")
                result = laboratory.campaign(suite)
                with db:
                    db.execute("insert into lab(data) values(?)", (json.dumps(result),))
                return result
            if op in ("lab", "csv"):
                last = db.execute(
                    "select data from lab order by id desc limit 1"
                ).fetchone()
                result = json.loads(last[0]) if last else None
                if op == "lab":
                    return dict(last=result)
                require(
                    result and d["utc"] == result["utc"], "Reload the latest benchmark"
                )
                return Response(
                    laboratory.csv_text(result["rows"]), mimetype="text/csv"
                )
            if op == "rules":
                items = parse(d["raw"])
                require(
                    type(items) == list and len(items) <= 500,
                    "Provide an assertion array",
                )
                return dict(items=safe(items))
            if op == "roots":
                return dict(roots=list(roots))
            require(
                op
                in (
                    "draft",
                    "claims",
                    "supplied",
                    "purge",
                    "forget",
                    "restore",
                    "report",
                    "older",
                    "open",
                    "save",
                    "clear",
                    "events",
                    "diff",
                    "preview",
                    "run",
                ),
                "Unknown operation",
            )
            key = d["repo"]
            require(key in roots, "Select a launcher-approved repository")
            require(
                identity(roots[key]) == approved[key],
                "Repository replaced. Restart and approve the root again.",
            )
            if op == "older":
                require(set(d)=={"repo","before"})
                cursor = db.execute("select rowid from runs where repo=? and id=?", (key,d["before"])).fetchone()
                require(cursor, "History changed. Reload the workspace.")
                page = db.execute("select report from runs where repo=? and rowid<? order by rowid desc limit 10",
                                  (key,cursor[0])).fetchall()
                return dict(history=[parse(row[0]) for row in page])
            if op == "report":
                row = db.execute(
                    "select report from runs where repo=? and id=?", (key, d["id"])
                ).fetchone()
                require(row, "No completed run")
                if d["format"] == "pdf":
                    return Response(reports.pdf(parse(row[0])), mimetype="application/pdf",
                                    headers={"Content-Disposition":"attachment; filename=review.pdf"})
                if d["format"] == "zip":
                    buf = io.BytesIO()
                    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
                        z.writestr("review.json", row[0])
                        z.writestr("review.md", reports.markdown(parse(row[0])))
                    return Response(
                        buf.getvalue(),
                        mimetype="application/zip",
                        headers={
                            "Content-Disposition": "attachment; filename=review.zip"
                        },
                    )
                require(d["format"] in ("md", "json"), "Unsupported report format")
                md = d["format"] == "md"
                return Response(
                    reports.markdown(parse(row[0])) if md else row[0],
                    mimetype="text/markdown" if md else "application/json",
                    headers={
                        "Content-Disposition": "attachment; filename=review."
                        + ("md" if md else "json")
                    },
                )
            c = current(key)
            h = digest(c)
            if op == "draft":
                require(set(d) == {"repo", "hash", "text"} and d["hash"] == h,
                        "Contract changed. Reload and try again.")
                return dict(contract=safe(draft.propose(c, safe(d["text"]))))
            if op == "claims":
                pending.clear()
                return dict(claims=safe(audit.validate_claims(parse(d["raw"]), c)))
            if op == "restore":
                require(key == "demo" and guided and d.get("approved") is True)
                with db:
                    db.execute("delete from contracts where repo=?", (key,))
                pending.clear()
                return dict(ok=True)
            if op == "supplied":
                require(set(d) == {"repo", "candidate", "raw"})
                return supplied.summarize(d["raw"], d["candidate"])
            if op == "purge":
                require(set(d) == {"repo", "approved", "hash"} and d["approved"] is True and d["hash"] == h)
                with db:
                    db.execute("delete from runs where repo=?", (key,))
                    db.execute("delete from failures where repo=?", (key,))
                    db.execute("delete from occurrences where repo=?", (key,))
                pending.clear()
                return dict(ok=True)
            if op == "forget":
                require(d.get("approved") is True)
                with db:
                    db.execute("delete from observations where repo=?", (key,))
                pending.clear()
                return dict(ok=True)
            if op == "open":
                pending.clear()
                stored = db.execute(
                    "select body from observations where repo=?", (key,)
                ).fetchone()
                repo = Repository(roots[key])
                hist = db.execute(
                    "select report from runs where repo=? order by rowid desc limit 10",
                    (key,),
                ).fetchall()
                return dict(
                    guided=guided and key == "demo",
                    events=parse(stored[0]) if stored else [],
                    commits=repo.commits,
                    contract=c,
                    hash=h,
                    history=[parse(row[0]) for row in hist],
                )
            if op == "clear":
                require(
                    d["hash"] == h and len(c["requirements"]) == 1,
                    "Refresh contract before deleting",
                )
                c.update(requirements=[], checks=[], revision=c["revision"] + 1)
                pending.clear()
                with db:
                    db.execute(
                        "insert or replace into contracts values(?,?)",
                        (key, json.dumps(c)),
                    )
                return dict(cleared=True)
            if op == "save":
                require(d["hash"] == h, "Contract changed. Reload before saving.")
                raw = d["contract"]
                new = safe(validate(parse(raw) if isinstance(raw, str) else raw))
                new["revision"] = c["revision"] + 1
                pending.clear()
                with db:
                    db.execute(
                        "insert or replace into contracts values(?,?)",
                        (key, json.dumps(new)),
                    )
                return dict(contract=new, hash=digest(new))
            if op == "events":
                log = safe(events(parse(d["raw"])))
                pending.clear()
                if d.get("persist") is True:
                    # Never retain imported free text or path names in event history.
                    retained = [
                        {
                            k: v
                            for k, v in e.items()
                            if k
                            in (
                                "timestamp",
                                "source",
                                "id",
                                "commit",
                                "requirementIds",
                                "action",
                                "effort",
                                "model",
                                "agent",
                            )
                        }
                        for e in log
                    ]
                    for e in retained:
                        if e["action"] not in ("edit", "check", "claim", "review"):
                            e["action"] = "Withheld"
                        for k in ("agent", "model", "effort"):
                            if e.get(k) not in (
                                "Codex",
                                "GPT-5",
                                "Claude",
                                "Gemini",
                                "high",
                                "medium",
                                "low",
                                "xhigh",
                            ):
                                e.pop(k, None)
                    with db:
                        db.execute(
                            "insert or replace into observations values(?,?)",
                            (key, json.dumps(retained)),
                        )
                return dict(events=log)
            start = time.monotonic()
            base, head = d["base"], d["candidate"]
            log = safe(events(d.get("events", [])))
            claims = safe(audit.validate_claims(d.pop("claims", []), c))
            binding = digest([key, base, head, h, log, claims])
            if op == "preview":
                require(
                    set(d) == {"repo", "base", "candidate", "hash", "events"},
                    "Unexpected preview fields",
                )
            if op == "run":
                entry = pending.pop(d["approval"], None)
                require(
                    set(d)
                    == {
                        "repo",
                        "base",
                        "candidate",
                        "events",
                        "hash",
                        "approval",
                        "approved",
                    }
                    and d["approved"] is True
                    and entry
                    and entry[0] == binding
                    and entry[1] > start,
                    "Approval invalid or expired. Preview again.",
                )
            require(d["hash"] == h, "Stale contract. Reload.")
            repo = Repository(roots[key])
            changes = repo.snapshot(base, head)
            issues = policy(changes, c, repo.trees)
            if op == "diff":
                pending.clear()
                return dict(changes=safe(changes))
            validate(c)
            if op == "preview":
                pending.clear()
                nonce = secrets.token_urlsafe()
                pending[nonce] = (binding, start + 300)
                return dict(
                    approval=nonce, changes=safe(changes), count=len(c["checks"])
                )
            require(op == "run")
            seen = {
                x[0]
                for x in db.execute(
                    "select signature from failures where repo=?", (key,)
                )
            }
            rows, sigs = evaluate(repo, c, issues, seen)
            audit.annotate(rows, c, changes, log, claims, head)
            if guided and key == "demo":
                for r in rows:
                    for x in r["checks"]:
                        a = c["checks"][int(x["id"][1:]) - 1]
                        if a["type"] == "jsonEquals" and x["reason"] in (
                            "Typed value matched",
                            "Typed value mismatch",
                        ):
                            obj = lookup(
                                parse(repo.read(repo.trees[1][a["path"]])), a["pointer"]
                            )
                            if type(obj) == bool:
                                x["observed"] = obj
            now = datetime.now(timezone.utc).isoformat()
            failures = iter(sigs)
            for row in rows:
                for x in row["checks"]:
                    if x["status"] != "Failed":
                        continue
                    sig = next(failures)
                    prior = db.execute(
                        "select n,first,last from occurrences where repo=? and signature=?",
                        (key, sig),
                    ).fetchone()
                    x.update(
                        occurrences=prior[0] + 1 if prior else 1,
                        first=prior[1] if prior else now,
                        last=now,
                    )
            agents = [
                dict(
                    source=e["source"],
                    model=(
                        e.get("model")
                        if e.get("model") in ["Codex", "GPT-5", "Gemini", "Claude"]
                        else None
                    ),
                    effort=(
                        e.get("effort")
                        if e.get("effort") in ["low", "medium", "high", "xhigh"]
                        else None
                    ),
                )
                for e in log
            ]
            report = dict(
                id=secrets.token_hex(10),
                repository=key,
                base=base,
                candidate=head,
                contract="contract-" + digest(c["id"])[:12],
                hash=h,
                claimSummary={
                    result: sum(r["audit"]["result"] == result for r in rows)
                    for result in {r["audit"]["result"] for r in rows}
                },
                suppliedClaims=len(claims),
                inferredImports=import_links(repo,c["checks"],changes),
                rows=rows,
                risks=issues,
                agents=agents,
                gate=(
                    "Blocked"
                    if issues or any(r["status"] != V for r in rows)
                    else "Approved"
                ),
                utc=datetime.now(timezone.utc).isoformat(),
                elapsedMs=round((time.monotonic() - start) * 1000, 2),
                limitations="Committed objects only. Imported claims are advisory. Unknown or withheld metadata is null. IDs are aliases in contract order.",
            )
            require(
                len(json.dumps(report)) <= 4 * MB,
                "Too many links. Reduce checks or observations.",
            )
            require(time.monotonic() - start < 30, "Review exceeded 30 seconds")
            with db:
                db.execute(
                    "insert into runs values(?,?,?)",
                    (report["id"], key, json.dumps(report)),
                )
                db.executemany(
                    "insert into occurrences values(?,?,1,?,?) on conflict(repo,signature) do update set n=n+1,last=excluded.last",
                    [(key, s, now, now) for s in sigs],
                )
                db.executemany(
                    "insert or ignore into failures values(?,?)",
                    [(key, s) for s in sigs],
                )
            return report
        except Invalid as e:
            return {"error": str(e)}, 422
        except (
            ValueError,
            TypeError,
            KeyError,
            IndexError,
            AttributeError,
            RecursionError,
            OverflowError,
        ):
            return {"error": "Invalid data. Check JSON fields, IDs and types."}, 400
        except (OSError, sqlite3.Error):
            return {"error": "Local storage or Git inaccessible"}, 500
        finally:
            lock.release()

    return app


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folders", nargs="*")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    if not 1024 <= args.port <= 65535:
        parser.error("Choose a port from 1024 to 65535")
    data = Path(os.getenv("LOCALAPPDATA", Path.home())) / ".decisiontrace"
    roots = {}
    for folder in args.folders:
        try:
            root = Repository(folder).root
            require(not data.resolve().is_relative_to(root))
        except (ValueError, OSError):
            parser.error("Use a normal local repository outside app storage")
        alias = "local-" + digest(str(root))[:10]
        print("Approved repository", len(roots) + 1, alias, flush=True)
        roots[alias] = root
    try:
        dbfile = local_database(data)
    except (Invalid, OSError):
        parser.error("Use a writable, unlinked local application data directory")
    with tempfile.TemporaryDirectory(dir=data) as tmp:
        roots["demo"] = Path(tmp)
        demo.fixture(roots["demo"], guided=True)
        server = create_server(
            create(roots, dbfile, args.port, guided=True),
            host="127.0.0.1",
            port=args.port,
            max_request_body_size=MB,
            expose_tracebacks=False,
        )

        url = f"http://127.0.0.1:{args.port}"
        print("Open", url, flush=True)
        import sys

        if getattr(sys, "frozen", False) and not args.no_browser:
            import webbrowser

            try:
                webbrowser.open(url)
            except (OSError, webbrowser.Error):
                print("Open the local address above in your browser.")
        server.run()
