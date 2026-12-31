import json
import unittest
from contract import Invalid
from supplied import summarize

REV = "a"*40

def envelope(kind="ci", report=None):
    return json.dumps(dict(revision=REV,format=kind,report=report))

class Supplied(unittest.TestCase):
    def test_stale(self):
        with self.assertRaises(Invalid):
            summarize(envelope(report=["passed"]),"b"*40)

    def test_counts_only(self):
        result=summarize(envelope("pytest",{"tests":[{"nodeid":"secret","outcome":"failed"}]}),REV)
        self.assertNotIn("secret",str(result))
        self.assertEqual(result["counts"]["failed"],1)

    def test_skipped(self):
        self.assertEqual(summarize(envelope(report=["passed","skipped"]),REV)["counts"]["skipped"],1)

    def test_duplicates(self):
        with self.assertRaises(Invalid):
            summarize('{"format":"ci",'+envelope(report=["passed"])[1:],REV)

    def test_size(self):
        with self.assertRaises(Invalid):
            summarize(" "*262144+envelope(report=["passed"]),REV)

    def test_many(self):
        with self.assertRaises(Invalid):
            summarize(envelope(report=["passed"]*2001),REV)

    def test_unknown(self):
        with self.assertRaises(Invalid):
            summarize(envelope(report=["success"]),REV)

    def test_junit(self):
        xml="<testsuite><testcase/><testcase><error/></testcase><testcase><failure/></testcase></testsuite>"
        self.assertEqual(summarize(envelope("junit",xml),REV)["counts"],dict(passed=1,error=1,failed=1,skipped=0))

    def test_declarations(self):
        with self.assertRaises(Invalid):
            summarize(envelope("junit","<!DOCTYPE testsuite><testsuite><testcase/></testsuite>"),REV)

    def test_malformed(self):
        with self.assertRaises(Invalid):
            summarize(envelope("junit","<testsuite>"),REV)

    def test_empty(self):
        with self.assertRaises(Invalid):
            summarize(envelope("junit","<testsuite/>"),REV)

    def test_ambiguous(self):
        with self.assertRaises(Invalid):
            summarize(envelope("junit","<testsuite><testcase><failure/><skipped/></testcase></testsuite>"),REV)
