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
