"""Temporary repositories and database only. Run python -m unittest -v."""
import unittest
import app as server


class BridgeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        server.demo()
        cls.client = server.app.test_client()
        server.DB = server.roots["Demo"].parent / (server.roots["Demo"].name + ".sqlite3")
        cls.data = dict(repo="Demo", base=server.cases["Baseline"], candidate=server.cases["Unsafe"],
                        paths=["settings.json","health.json"], contract="sample")

    @classmethod
    def tearDownClass(cls):
        server.DB.unlink(missing_ok=True)

    def send(self, route, data=None, token=server.TOKEN, origin="http://"+server.HOST):
        return self.client.post("/"+route, json=data or self.data, base_url="http://"+server.HOST,
                                headers={"Origin":origin, "X-Session":token})

    def test_host(self):
        self.assertEqual(self.client.get("/").status_code,403)

    def test_origin(self):
        self.assertEqual(self.send("preview",origin="https://example.org").status_code,403)

    def test_token(self):
        self.assertEqual(self.send("preview",token="").status_code,403)

    def test_repository(self):
        self.assertEqual(self.send("context",{"repo":"../"}).status_code,400)

    def test_revision(self):
        self.assertEqual(self.send("changes",dict(self.data,base="--help")).status_code,400)

    def test_unsafe_and_replay(self):
        ticket = self.send("preview").json["ticket"]
        data = dict(self.data,ticket=ticket)
        result = self.send("run",data)
        self.assertEqual(result.json[1]["health.json"]["text"],"{")
        self.assertEqual(self.send("run",data).status_code,409)

    def test_expiry(self):
        ticket = self.send("preview").json["ticket"]
        server.tickets[ticket] = (server.tickets[ticket][0],0)
        self.assertEqual(self.send("run",dict(self.data,ticket=ticket)).status_code,409)

    def test_stale(self):
        ticket = self.send("preview").json["ticket"]
        self.assertEqual(self.send("run",dict(self.data,ticket=ticket,contract="changed")).status_code,409)

    def test_corrected(self):
        data = dict(self.data,candidate=server.cases["Corrected"])
        result = self.send("run",dict(data,ticket=self.send("preview",data).json["ticket"]))
        self.assertTrue(server.json.loads(result.json[1]["settings.json"]["text"])["login"])

    def test_lab(self):
        self.assertEqual(len(self.send("lab").json),10)

    def test_history(self):
        self.send("history",dict(repo="Demo",save={"time":"test"}))
        self.assertEqual(self.send("history").json[0]["time"],"test")

    def test_changes_exclude_contents(self):
        self.assertNotIn("text",self.send("changes").json[0]["settings.json"])
