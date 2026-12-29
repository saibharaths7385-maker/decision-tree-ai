import unittest
from contract import Invalid, path
from engine import policy
from repository import check_names, reconcile


class StorageTests(unittest.TestCase):
    def test_windows_device_names(self):
        for p in [
            "x/CON .txt",
            "aux.md",
            "COM¹",
            "lpt².ini",
            "conin$",
            "Git~1/a",
            "dir/Nul.txt",
        ]:
            with self.subTest(p=p), self.assertRaises(Invalid):
                path(p)

    def test_direction_controls(self):
        for p in ["a\u202efile", "x\u2066.txt", "a\x7f"]:
            with self.assertRaises(Invalid):
                path(p)

    def test_directory_alias(self):
        for names in [["a/b", "A/c"], ["a", "A/c"], ["x/X", "x/x/b"]]:
            with self.assertRaises(Invalid):
                check_names(names)

    def test_shared_prefix(self):
        check_names(
            [
                path(p)
                for p in [
                    "shared/Ünicode name",
                    "shared/a",
                    "shared/sub/file",
                    "shared/sub/b",
                ]
            ]
        )

    def test_incomplete_changes(self):
        trees = [{"workflow": 1}, {"workflow": 2, "added": 3}]
        with self.assertRaises(Invalid):
            reconcile(trees, [dict(paths=["added"])])

    def test_mode_only(self):
        trees = [{"run": ("100644", "a")}, {"run": ("100755", "a")}]
        with self.assertRaises(Invalid):
            reconcile(trees, [])
        reconcile(trees, [dict(paths=["run"])])

    def test_both_rename_ends(self):
        trees = [{"old": 1}, {"new": 1}]
        reconcile(trees, [dict(paths=["old", "new"])])
        with self.assertRaises(Invalid):
            reconcile(trees, [dict(paths=["new"])])

    def test_priority(self):
        changes = [dict(paths=["outside", ".github/workflows/a.yml"], kind="R")]
        findings = policy(changes, dict(allow=[], deny=[]), [{}, {}])
        self.assertEqual(findings[0]["reason"], "Protected file")


import tempfile
from pathlib import Path
import app
import demo
import re


class LaunchTests(unittest.TestCase):
    def setUp(self):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.base = Path(d.name)
        self.root = self.base / "real repo"
        self.root.mkdir()
        demo.fixture(self.root)
        a = app.create({"demo": self.root}, ":memory:")
        self.addCleanup(a.extensions["database"].close)
        self.client = a.test_client()
        self.url = "http://127.0.0.1:8765"
        self.index = self.client.get("/", base_url=self.url)
        self.headers = {
            "Origin": self.url,
            "X-Launch": re.search('name="launch" content="([^"]+)', self.index.text)[1],
        }

    def post(self, body):
        return self.client.post(
            "/api/v1/open", json=body, headers=self.headers, base_url=self.url
        )

    def test_root_replacement(self):
        self.root.rename(self.base / "previous")
        self.root.mkdir()
        demo.fixture(self.root)
        self.assertEqual(self.post({"repo": "demo"}).status_code, 422)

    def test_metadata_replacement(self):
        (self.root / ".git").rename(self.root / "old")
        (self.root / ".git").mkdir()
        self.assertEqual(self.post({"repo": "demo"}).status_code, 422)

    def test_bad_body(self):
        self.assertEqual(self.post(["demo"]).status_code, 422)
        self.assertEqual(self.post({"repo": "demo"}).status_code, 200)

    def test_browser_headers(self):
        self.assertEqual(
            self.index.headers["Cross-Origin-Resource-Policy"], "same-origin"
        )
        self.assertEqual(self.index.headers["Referrer-Policy"], "no-referrer")
        self.assertEqual(self.index.headers["Cache-Control"], "no-store")

    def test_db_link(self):
        folder = self.base / "app"
        db = app.local_database(folder)
        target = self.base / "private"
        target.write_text("protected")
        try:
            db.hardlink_to(target)
        except OSError:
            self.skipTest("Hard links unavailable")
        with self.assertRaises(Invalid):
            app.local_database(folder)
        self.assertEqual(target.read_text(), "protected")

    def test_db_sidecar(self):
        folder = self.base / "app"
        app.local_database(folder)
        (folder / "reviews.sqlite-wal").mkdir()
        with self.assertRaises(Invalid):
            app.local_database(folder)


class LocalPathTests(unittest.TestCase):
    def test_parent_reference(self):
        from repository import local_path
        with self.assertRaises(Invalid):
            local_path("folder/../another")

    def test_junction_parent_windows(self):
        import os
        if os.name != "nt":
            self.skipTest("Native Windows junction")
        import _winapi
        import tempfile
        from pathlib import Path
        from repository import local_path
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            target = root / "target"
            target.mkdir()
            link = root / "alias"
            _winapi.CreateJunction(str(target), str(link))
            with self.assertRaises(Invalid):
                local_path(link / "child")
