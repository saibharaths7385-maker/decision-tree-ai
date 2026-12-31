import csv, json, re, sqlite3, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import app, audit, demo, laboratory as lab
from contract import Invalid, validate
from repository import Repository
from engine import evaluate


def claim(rev="a" * 40):
    return dict(
        requirementId="REQ-02",
        source="agent",
        claimedStatus="Completed",
        candidateRevision=rev,
        explanation="private marker",
    )


class Claims(unittest.TestCase):
    def test_supported(self):
        self.assertEqual(
            audit.classification(claim(), "a" * 40, "Verified"), "Supported claim"
        )

    def test_contradicted(self):
        self.assertEqual(
            audit.classification(claim(), "a" * 40, "Failed"), "Contradicted claim"
        )

    def test_insufficient(self):
        self.assertEqual(
            audit.classification(claim(), "a" * 40, "Unverified"),
            "Insufficient evidence",
        )

    def test_stale_overrides_success(self):
        self.assertEqual(
            audit.classification(claim(), "b" * 40, "Verified"), "Stale claim"
        )

    def test_empty_claim(self):
        self.assertEqual(
            audit.classification(None, "a" * 40, "Verified"), "No claim supplied"
        )

    def test_unsupported(self):
        self.assertEqual(
            audit.classification(
                dict(claim(), claimedStatus="pending"), "a" * 40, "Verified"
            ),
            "Unsupported claim format",
        )

    def test_validation(self):
        for rows in [
            [claim(), claim()],
            [claim("bad")],
            [dict(claim(), requirementId="unknown")],
            [dict(claim(), extra="invalid")],
        ]:
            with self.assertRaises(Invalid):
                audit.validate_claims(rows, demo.contract())


class Lab(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.result = lab.campaign()

    def test_pairs_and_order(self):
        rows = self.result["rows"]
        self.assertEqual(48, len(rows))
        for key in {r["case"] for r in rows}:
            group = [r for r in rows if r["case"] == key]
            self.assertEqual([r["arm"] for r in group], lab.ARMS + lab.ARMS[::-1])
            self.assertEqual(len({(r["base"], r["candidate"]) for r in group}), 1)
            self.assertFalse(any(r["error"] for r in group))

    def test_truth(self):
        for r in self.result["rows"]:
            self.assertEqual(
                r["approved"],
                (
                    r["case"] != "Malformed JSON"
                    if r["arm"] == "Baseline"
                    else r["expected"]
                ),
            )

    def test_denominators(self):
        result = lab.metrics([dict(approved=True, expected=True)])
        self.assertIsNone(result["recall"])
        self.assertIsNone(result["precision"])
        self.assertEqual(result["falseBlock"], 0)

    def test_rates(self):
        results = lab.metrics(
            [dict(approved=a, expected=e) for a in (True, False) for e in (True, False)]
        )
        for k in ("accuracy", "falseApproval", "falseBlock", "precision", "recall"):
            self.assertEqual(results[k], 50)

    def test_repeat_disagreement(self):
        rows = [dict(x) for x in self.result["rows"]]
        rows[0]["approved"] = not rows[0]["approved"]
        self.assertEqual(lab.summary(rows)[0]["disagreements"], 1)

    def test_error(self):
        with patch("laboratory.decide", side_effect=OSError("canary")):
            r = lab.trial(None, None, "Matched")
        self.assertFalse(r["approved"])
        self.assertTrue(r["error"])
        self.assertNotIn("canary", str(r))

    def test_csv(self):
        fields = ["=CMD", " +sum", "-2", "@x", "\tfoo", "\nformula"]
        table = list(
            csv.reader(
                lab.csv_text([dict(zip(fields, fields))]).splitlines(keepends=True)
            )
        )
        self.assertTrue(all(x.startswith("'") for row in table for x in row))


class Product(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / "demo"
        self.root.mkdir()
        demo.fixture(self.root, guided=True)
        self.db = self.root.parent / "history.sqlite"
        self.connect()
        self.info = self.post("open").json
        self.fixed, self.bad, self.base = self.info["commits"]
        self.context = dict(
            base=self.base,
            candidate=self.bad,
            events=[],
            hash=self.info["hash"],
            claims=[claim(self.bad)],
        )

    def connect(self):
        a = app.create(dict(demo=self.root, other=self.root), self.db, guided=True)
        self.addCleanup(a.extensions["database"].close)
        self.client = a.test_client()
        self.url = "http://127.0.0.1:8765"
        self.token = re.search(
            'name="launch" content="([^"]+)',
            self.client.get("/", base_url=self.url).text,
        )[1]

    def post(self, op, **kw):
        return self.client.post(
            "/api/v1/" + op,
            json={"repo": "demo", **kw},
            base_url=self.url,
            headers={"Origin": self.url, "X-Launch": self.token},
        )

    def preview(self):
        r = self.post("preview", **self.context)
        return dict(self.context, approved=True, approval=r.json["approval"])

    def verify(self):
        r = self.post("run", **self.preview())
        self.assertEqual(200, r.status_code, r.text)
        return r.json

    def test_corrected(self):
        self.context.update(candidate=self.fixed, claims=[claim(self.fixed)])
        r = self.verify()
        self.assertEqual(r["gate"], "Approved")
        self.assertEqual(len(r["rows"]), 9)
        self.assertEqual(r["risks"], [])
        self.assertEqual(r["claimSummary"]["Supported claim"], 1)

    def test_unsafe_graph(self):
        self.context["events"] = [
            dict(
                source="agent",
                id="E",
                action="edit",
                timestamp="2025-01-01T00:00:00Z",
                file="settings.json",
                requirementIds=["REQ-02"],
                commit=self.bad,
            )
        ]
        r = self.verify()
        row = r["rows"][1]
        self.assertEqual(row["explicit"], ["E1"])
        self.assertEqual(row["checks"][0]["inferred"], ["E1"])
        self.assertFalse(row["checks"][0]["observed"])
        self.assertEqual(row["trend"], "Regression")
        self.assertEqual(r["rows"][4]["status"], "Unverified")
        self.assertEqual(row["audit"]["result"], "Contradicted claim")

    def test_stale_event(self):
        self.context["events"] = [
            dict(
                source="agent",
                id="E",
                action="edit",
                timestamp="2025-01-01T00:00:00Z",
                file="settings.json",
                requirementIds=["REQ-02"],
                commit=self.fixed,
            )
        ]
        row = self.verify()["rows"][1]
        self.assertEqual(row["explicit"], [])
        self.assertEqual(row["checks"][0]["inferred"], [])

    def test_claim_binding(self):
        req = self.preview()
        req["claims"] = []
        self.assertEqual(self.post("run", **req).status_code, 422)

    def test_switch_revokes(self):
        req = self.preview()
        self.post("diff", **dict(self.context, candidate=self.fixed))
        self.assertEqual(self.post("run", **req).status_code, 422)

    def test_sanitized_history(self):
        event = dict(
            source="user",
            id="E",
            action="private-marker",
            timestamp="2025-01-01T00:00:00Z",
            file="private-marker",
            explanation="private-marker",
        )
        self.post("events", raw=json.dumps([event]), persist=True)
        self.connect()
        saved = self.post("open").json["events"]
        self.assertNotIn("private-marker", str(saved))
        self.assertEqual(len(saved), 1)
        self.assertEqual(self.post("open", repo="other").json["events"], [])
        self.assertEqual(self.post("forget").status_code, 422)
        self.post("forget", approved=True)
        self.assertEqual(self.post("open").json["events"], [])

    def test_review_pdf(self):
        r=self.verify()
        data=self.post("report",id=r["id"],format="pdf")
        self.assertEqual(data.mimetype,"application/pdf")
        self.assertTrue(data.data.startswith(b"%PDF-1.4"))
        self.assertIn(r["candidate"].encode(),data.data)
        self.assertNotIn(b"settings.json",data.data)
        self.assertNotIn(b"private marker",data.data)
        self.assertEqual(self.post("report",repo="other",id=r["id"],format="pdf").status_code,422)

    def test_older_cursor(self):
        first=self.verify()
        second=self.verify()
        older=self.post("older",before=second["id"]).json["history"]
        self.assertEqual([r["id"] for r in older],[first["id"]])
        self.assertEqual(self.post("older",repo="other",before=second["id"]).status_code,422)

    def test_report_boundaries(self):
        r = self.verify()
        for ext in ["json", "md"]:
            text = self.post("report", id=r["id"], format=ext).text
            self.assertNotIn("private marker", text)
            self.assertIn("Contradicted claim", text)
            self.assertEqual(
                self.post("report", repo="other", id=r["id"], format=ext).status_code,
                422,
            )

    def test_occurrences(self):
        self.verify()
        self.connect()
        x = self.verify()["rows"][1]["checks"][0]
        self.assertTrue(x["repeat"])
        self.assertEqual(x["occurrences"], 2)
        self.assertLessEqual(x["first"], x["last"])

    def test_group(self):
        c = demo.guided_contract()
        c["requirements"][0]["checkIds"].append("C2")
        r = Repository(self.root)
        r.snapshot(self.base, self.bad)
        self.assertEqual(evaluate(r, validate(c), [], set())[0][0]["status"], "Failed")

    def test_lab_separate(self):
        self.assertEqual(self.post("benchmark").status_code, 422)
        with patch("laboratory.campaign", return_value={"rows": []}):
            self.post("benchmark", approved=True)
        self.assertEqual(self.post("open").json["history"], [])
        self.assertEqual(self.post("lab").json["last"], {"rows": []})

    def test_migration(self):
        db = sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        db.executescript(
            "pragma user_version=1;create table contracts(repo text primary key,body text);insert into contracts values('k','kept');"
        )
        app.migrate(db)
        app.migrate(db)
        self.assertEqual(db.execute("select body from contracts").fetchone()[0], "kept")
        self.assertEqual(db.execute("pragma user_version").fetchone()[0], 3)

    def test_link(self):
        alias = self.root.parent / "link"
        try:
            alias.symlink_to(self.root, target_is_directory=True)
        except OSError:
            self.skipTest("Links unavailable")
        with self.assertRaises(Invalid):
            Repository(alias)

    def test_zip(self):
        import io, zipfile

        r = self.verify()
        result = self.post("report", format="zip", id=r["id"])
        with zipfile.ZipFile(io.BytesIO(result.data)) as z:
            self.assertEqual(set(z.namelist()), {"review.json", "review.md"})
            self.assertEqual(json.loads(z.read("review.json")), r)
            self.assertNotIn(b"private marker", z.read("review.md"))

    def test_advanced_duplicate(self):
        self.assertEqual(
            self.post("rules", raw='[{"id":"a","id":"b"}]').status_code, 422
        )

    def test_repo_switch_invalidates(self):
        req = self.preview()
        self.post("open", repo="other")
        self.assertEqual(self.post("run", **req).status_code, 422)
