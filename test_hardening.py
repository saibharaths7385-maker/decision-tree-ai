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
