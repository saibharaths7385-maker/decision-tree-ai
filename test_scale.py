import unittest, tempfile
from pathlib import Path
from unittest.mock import patch
import repository as git
import demo, laboratory


class Batch(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        p = Path(tmp.name)
        demo.fixture(p)
        self.r = git.Repository(p)
        self.r.snapshot(*self.r.commits[::-1])
        self.checks = demo.contract()["checks"]

    def test_content_only(self):
        with patch("repository.git", wraps=git.git) as calls:
            self.r.prefetch(self.checks)
        self.assertEqual(calls.call_count, 2)
        self.assertNotIn(self.r.trees[1]["release.md"][1], self.r.cache)
        self.assertEqual(self.r.read(self.r.trees[1]["health.json"]), "{")
        self.assertEqual(
            sum(len(v.encode()) for v in self.r.cache.values()),
            16 * git.MB - self.r.remaining,
        )

    def test_mismatched_response(self):
        def corrupt(*args, **kw):
            data = gitread(*args, **kw)
            return data[:-1] if args[-1] == "--batch" else data

        gitread = git.git
        with patch("repository.git", side_effect=corrupt):
            self.r.prefetch(self.checks)
        self.assertFalse(self.r.cache)
        self.assertEqual(self.r.remaining, 16 * git.MB)
        self.assertEqual(self.r.read(self.r.trees[1]["health.json"]), "{")

    def test_budget(self):
        self.r.remaining = 1
        with patch("repository.git", wraps=git.git) as calls:
            self.r.prefetch(self.checks)
        self.assertEqual(calls.call_count, 1)
        self.assertFalse(self.r.cache)

    def test_skip_small(self):
        with patch("repository.git") as calls:
            self.r.prefetch(self.checks[:1])
        calls.assert_not_called()

    def test_fallback(self):
        with patch("repository.git", side_effect=OSError):
            self.r.prefetch(self.checks)
        self.assertEqual(self.r.read(self.r.trees[0]["welcome.txt"]), "Welcome")


class Release(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = laboratory.campaign("release")

    def test_control(self):
        for row in self.data["rows"]:
            self.assertFalse(row["error"])
            self.assertEqual(
                row["approved"], row["expected"] if row["arm"] != "Baseline" else True
            )

    def test_arms(self):
        self.assertEqual(len(self.data["rows"]), 48)
        self.assertEqual(self.data["suite"], "release")
        self.assertNotEqual(
            self.data["contract"], laboratory.digest(laboratory.rules())
        )
        self.assertTrue(all(s["disagreements"] == 0 for s in self.data["summary"]))

    def test_closed(self):
        with self.assertRaises(ValueError):
            laboratory.campaign("../other")

    def test_missing_notes(self):
        row = next(
            x
            for x in self.data["rows"]
            if x["case"] == "Missing release notes" and x["arm"] == "DecisionTrace"
        )
        self.assertEqual(row["reason"], "R2 Failed")
