import unittest, tempfile, json, re, time
from pathlib import Path
from unittest.mock import patch
import app, demo, engine, contract
from repository import Repository, git, MB
from contract import Invalid
from engine import check, V, F, U


class Semantics(unittest.TestCase):
    def setUp(self):
        self.trees = [{"a": ("100644", "1")}, {"a": ("100644", "2")}]
        self.content = '{"arr":[null,false,0,""],"a/b":{"~":true}}'

    def read(self, entry):
        return self.content

    def result(self, t, **kw):
        return check(self, dict(type=t, path="a", **kw), 1, [])[0]

    def test_nested(self):
        for i, v in enumerate([None, False, 0, ""]):
            self.assertEqual(V, self.result("jsonEquals", pointer=f"/arr/{i}", value=v))
        self.assertEqual(F, self.result("jsonEquals", pointer="/arr/1", value=0))
        self.assertEqual(F, self.result("jsonEquals", pointer="/arr/2", value=False))
        self.assertEqual(V, self.result("jsonExists", pointer="/a~1b/~0"))
        self.assertEqual(F, self.result("jsonExists", pointer="/missing"))

    def test_bad_json(self):
        for self.content in ("{", '{"a":1,"a":2}', "NaN"):
            self.assertEqual(U, self.result("jsonExists", pointer="/a"))

    def test_files(self):
        self.assertEqual(V, self.result("fileExists"))
        self.assertEqual(F, self.result("unchanged"))
        self.trees[1] = {}
        self.assertEqual(V, self.result("fileAbsent"))
        self.assertEqual(F, self.result("textAbsent", literal="a"))

    def test_text(self):
        self.assertEqual(V, self.result("textContains", literal="arr"))
        self.assertEqual(F, self.result("textAbsent", literal="arr"))

    def test_group(self):
        for values, expected in [([], U), ([V, U], U), ([V, V], V), ([U, F], F)]:
            self.assertEqual(expected, engine.status(values))

    def test_paths(self):
        for p in [
            "../x",
            "a/../x",
            "C:/a",
            "//root",
            "a\\b",
            "a/.git/x",
            "CON",
            "x/./a",
            "/etc",
        ]:
            with self.assertRaises(Invalid):
                contract.path(p)

    def test_contract(self):
        contract.validate(demo.contract())
        for key, value in [("requirements", []), ("schema", True), ("allow", ["../x"])]:
            with self.assertRaises(Invalid):
                contract.validate(dict(demo.contract(), **{key: value}))
        for mutate in [
            lambda c: c["checks"].append(c["checks"][0]),
            lambda c: c["requirements"][0].update(checkIds=["unknown"]),
            lambda c: c["checks"][0].update(type="shell"),
        ]:
            c = demo.contract()
            mutate(c)
            with self.assertRaises(Invalid):
                contract.validate(c)

    def test_duplicate_key(self):
        with self.assertRaises(Invalid):
            contract.parse('{"a":0,"a":1}')

    def test_rename_policy(self):
        x = [dict(paths=["outside", "src/x"], kind="R")]
        self.assertTrue(engine.policy(x, dict(allow=["src/"], deny=[]), self.trees))
        self.assertEqual(F, check(self, dict(type="scope"), 1, x)[0])

    def test_malformed_event(self):
        with self.assertRaises((Invalid, KeyError)):
            contract.events([dict(id="x")])


class GitTests(unittest.TestCase):
    def setUp(self):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.root = Path(d.name) / "local ü"
        self.root.mkdir()
        demo.fixture(self.root)

    def test_unicode_rename(self):
        (self.root / "release.md").rename(self.root / "test ü space.md")
        git(self.root, "add", "-A")
        git(
            self.root,
            "-c",
            "user.name=Test",
            "-c",
            "user.email=test@example.invalid",
            "commit",
            "-m",
            "move",
        )
        r = Repository(self.root)
        self.assertEqual(
            r.snapshot(r.commits[1], r.commits[0]),
            [dict(kind="R", paths=["release.md", "test ü space.md"])],
        )

    def test_read_only(self):
        marker = self.root / "marker"
        git(self.root, "config", "diff.external", "touch marker")
        git(self.root, "config", "core.fsmonitor", "touch marker")
        before = (self.root / ".git/index").read_bytes()
        r = Repository(self.root)
        self.assertEqual(
            set(x["kind"] for x in r.snapshot(*r.commits[::-1])), set("AMD")
        )
        self.assertFalse(marker.exists())
        self.assertEqual(before, (self.root / ".git/index").read_bytes())

    def test_binary_size_encoding(self):
        for i, data in enumerate([b"a\0b", b"x" * (MB + 1), b"\xff"]):
            (self.root / str(i)).write_bytes(data)
        git(self.root, "add", "-A")
        git(
            self.root,
            "-c",
            "user.name=Test",
            "-c",
            "user.email=test@example.invalid",
            "commit",
            "-m",
            "data",
        )
        r = Repository(self.root)
        r.snapshot(r.commits[1], r.commits[0])
        for i in range(3):
            self.assertEqual(
                U,
                check(r, dict(type="textContains", path=str(i), literal="x"), 1, [])[0],
            )

    def test_invalid(self):
        with self.assertRaises(Invalid):
            Repository(self.root.parent)
        with self.assertRaises(Invalid):
            Repository(self.root).tree("--help")

    def test_bounds(self):
        with self.assertRaises(Invalid):
            git(self.root, "rev-list", "HEAD", limit=1)
        with patch("repository.threading.Timer") as t:
            t.return_value.start.side_effect = lambda: t.call_args.args[1]()
            with self.assertRaises(Invalid):
                git(self.root, "rev-list", "HEAD")


class Workflow(unittest.TestCase):
    url = "http://127.0.0.1:8765"

    def setUp(self):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.root = Path(d.name) / "fixture"
        self.root.mkdir()
        demo.fixture(self.root)
        self.connect()
        self.d = self.post("open").json
        self.ctx = dict(
            candidate=self.d["commits"][0],
            base=self.d["commits"][1],
            events=[],
            hash=self.d["hash"],
        )

    def connect(self):
        a = app.create({"demo": self.root}, self.root.parent / "history.sqlite")
        self.addCleanup(a.extensions["database"].close)
        self.client = a.test_client()
        res = self.client.get("/", base_url=self.url)
        self.assertIn("frame-ancestors 'none'", res.headers["Content-Security-Policy"])
        self.headers = {
            "Origin": self.url,
            "X-Launch": re.search('name="launch" content="([^"]+)', res.text)[1],
        }

    def post(self, op, **kw):
        return self.client.post(
            "/api/v1/" + op,
            json={"repo": "demo", **kw},
            base_url=self.url,
            headers=self.headers,
        )

    def approve(self):
        p = self.post("preview", **self.ctx)
        self.assertEqual(200, p.status_code, p.text)
        return dict(self.ctx, approval=p.json["approval"], approved=True)

    def test_purge_reviews(self):
        self.post("run", **self.approve())
        data=dict(hash=self.ctx["hash"],approved=True)
        self.assertNotEqual(200,self.post("purge",hash=data["hash"]).status_code)
        self.assertEqual(len(self.post("open").json["history"]),1)
        pending=self.approve()
        self.assertEqual(200,self.post("purge",**data).status_code)
        self.assertNotEqual(200,self.post("run",**pending).status_code)
        self.assertEqual(self.post("open").json["history"],[])

    def test_workflow(self):
        r = self.post("run", **self.approve()).json
        self.assertEqual("Blocked", r["gate"])
        self.assertEqual(3, sum(x["trend"] == "Regression" for x in r["rows"]))
        self.assertEqual("Lost coverage", r["rows"][4]["trend"])
        self.assertEqual("Resolved", r["rows"][0]["trend"])
        self.assertEqual("Protected file", r["risks"][0]["reason"])
        self.assertEqual(U, r["rows"][-1]["status"])
        self.assertGreater(r["elapsedMs"], 0)

    def test_positive(self):
        c = demo.contract()
        c["checks"] = c["checks"][:1]
        c["requirements"] = c["requirements"][:1]
        self.ctx["hash"] = self.post("save", contract=c, hash=self.d["hash"]).json[
            "hash"
        ]
        self.ctx["base"] = self.ctx["candidate"]
        self.assertEqual("Approved", self.post("run", **self.approve()).json["gate"])

    def test_replay(self):
        run = self.approve()
        self.assertEqual(200, self.post("run", **run).status_code)
        self.assertEqual(422, self.post("run", **run).status_code)

    def test_changed(self):
        for k, v in [
            ("base", self.ctx["candidate"]),
            ("approved", False),
            ("hash", "bad"),
            ("extra", 1),
        ]:
            run = self.approve()
            run[k] = v
            self.assertEqual(422, self.post("run", **run).status_code)

    def test_stale(self):
        run = self.approve()
        c = demo.contract()
        c["requirements"][0]["title"] = "New"
        self.assertEqual(
            200, self.post("save", contract=c, hash=self.d["hash"]).status_code
        )
        self.assertEqual(422, self.post("run", **run).status_code)
        self.connect()
        self.assertEqual(
            "New", self.post("open").json["contract"]["requirements"][0]["title"]
        )

    def test_history(self):
        r = self.post("run", **self.approve()).json
        self.connect()
        self.assertEqual(r, self.post("open").json["history"][0])
        self.assertTrue(
            self.post("run", **self.approve()).json["rows"][1]["checks"][0]["repeat"]
        )

    def test_events_and_exports(self):
        e = dict(
            source="agent",
            action="Complete",
            model="Codex",
            explanation="private-canary",
            timestamp="2026-01-01T00:00:00Z",
            id="e1",
        )
        log = self.post(
            "events",
            raw=json.dumps([e, dict(e, id="e2", timestamp="2025-01-01T00:00:00Z")]),
        ).json["events"]
        self.assertEqual(log[0]["id"], "e2")
        self.ctx["events"] = log
        r = self.post("run", **self.approve()).json
        self.assertEqual(U, r["rows"][-1]["status"])
        for fmt in ("md", "json"):
            data = self.post("report", id=r["id"], format=fmt).text
            for s in ("private-canary", "settings.json", "welcome.txt", "Orbit"):
                self.assertNotIn(s, data)
            for s in ("Codex", r["id"], r["base"], "Unverified"):
                self.assertIn(s, data)

    def test_boundaries(self):
        for h in [
            {"Origin": "https://other.invalid"},
            {"X-Launch": "bad"},
            {"Host": "other.invalid"},
        ]:
            self.assertEqual(
                403,
                self.client.post(
                    "/api/v1/open",
                    headers={**self.headers, **h},
                    base_url=self.url,
                    json={},
                ).status_code,
            )
        self.assertEqual(422, self.post("open", repo="../").status_code)
        self.assertEqual(413, self.post("events", raw="a" * MB).status_code)
        self.assertEqual(
            422, self.post("report", id="' OR 1=1", format="md").status_code
        )

    def test_sensitive(self):
        c = demo.contract()
        c["checks"][0].update(pointer="/password", value="private-canary")
        r = self.post("save", contract=c, hash=self.d["hash"])
        self.assertEqual(422, r.status_code)
        self.assertNotIn("private-canary", r.text)

    def test_expired(self):
        request = self.approve()
        with patch("app.time.monotonic", return_value=time.monotonic() + 301):
            self.assertEqual(422, self.post("run", **request).status_code)

    def test_malformed_import(self):
        for raw in ['{"id":"a","id":"a"}', "[]", '{"revision":true}']:
            self.assertGreaterEqual(
                self.post("save", contract=raw, hash=self.d["hash"]).status_code, 400
            )
        self.assertEqual(self.d["hash"], self.post("open").json["hash"])

    def test_clear(self):
        c = demo.contract()
        c.update(requirements=c["requirements"][:1], checks=c["checks"][:1])
        h = self.post("save", contract=json.dumps(c), hash=self.ctx["hash"]).json[
            "hash"
        ]
        self.assertEqual(200, self.post("clear", hash=h).status_code)
        saved = self.post("open").json
        self.assertEqual([], saved["contract"]["requirements"])
        self.ctx["hash"] = saved["hash"]
        self.assertEqual(422, self.post("preview", **self.ctx).status_code)

    def test_persistent(self):
        self.ctx["candidate"] = self.ctx["base"]
        r = self.post("run", **self.approve()).json
        self.assertEqual("Persistent failure", r["rows"][0]["trend"])

class ImportHints(unittest.TestCase):
    def test_direct_imports(self):
        from repository import import_links
        self.trees=[{},{"app.py":("100644","a"),"ui/main.js":("100644","b")}]
        self.cache={"a":"from api.repo import rule","b":"import {x} from './logic.js';"}
        checks=[{"path":"app.py"},{"path":"ui/main.js"}]
        changes=[{"paths":["ui/logic.js"]},{"paths":["api/repo.py"]}]
        self.assertEqual(import_links(self,checks,changes),[dict(check="C1",file="F2"),dict(check="C2",file="F1")])
        self.cache={}
        self.assertEqual(import_links(self,checks,changes),[])
