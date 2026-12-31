import unittest
from contract import Invalid
from draft import propose
from app import safe

EMPTY = dict(schema=1, revision=1, id="Review", requirements=[], checks=[], allow=[], deny=[])


class DraftTests(unittest.TestCase):
    def test_files(self):
        rules = propose(EMPTY, "a must exist\nb must be absent\nc must remain unchanged")
        self.assertEqual([x["type"] for x in rules["checks"]],["fileExists","fileAbsent","unchanged"])
        self.assertFalse(EMPTY["requirements"])
        self.assertFalse(rules["allow"])

    def test_typed_values(self):
        for token,value in [('""',""),("false",False),("0",0),("null",None)]:
            actual=propose(EMPTY,"a.json /nested/key must equal "+token)["checks"][0]["value"]
            self.assertIs(type(actual), type(value))
            self.assertEqual(actual,value)

    def test_text(self):
        r=propose(EMPTY,'a must contain "Hi"\nb must not contain "TODO"')
        self.assertEqual([x["type"] for x in r["checks"]],["textContains","textAbsent"])

    def test_unsupported(self):
        for line in ["fix this", "a must exist\na must exist", "../a must exist",
                     "x /a must equal 1e400","a /b must equal 9007199254740992",
                     'x /key must equal {"x":1}',"a must contain no"]:
            with self.assertRaises(Invalid):
                propose(EMPTY,line)

    def test_secrets(self):
        with self.assertRaises(Invalid):
            safe(propose(EMPTY,'a.json /password must equal "demo"'))

    def test_existing_ids(self):
        first=propose(EMPTY,'a must exist')
        second=propose(first,'b must exist')
        self.assertEqual(second["checks"][1]["id"],"Rule-2")
        self.assertEqual(len(first["checks"]),1)


class Alternatives(unittest.TestCase):
    def test_aliases(self):
        for source, canonical in [
            ("Require file guide.md","guide.md must exist"),
            ("Forbid file log.txt","log.txt must be absent"),
            ("Keep LICENSE unchanged","LICENSE must remain unchanged"),
            ('Ensure a contains "Yes"','a must contain "Yes"'),
            ('Ensure a excludes "NO"','a must not contain "NO"'),
            ("Require /ready in health.json","health.json /ready must exist"),
            ("Set /debug in a.json to false","a.json /debug must equal false"),
        ]:
            with self.subTest(source=source):
                self.assertEqual(propose(EMPTY,source)["checks"],propose(EMPTY,canonical)["checks"])

    def test_alias_restrictions(self):
        for source in ["Require file ../bad","Set /debug in a.json to {}","Ensure a excludes nothing"]:
            with self.assertRaises(Invalid):
                propose(EMPTY,source)
