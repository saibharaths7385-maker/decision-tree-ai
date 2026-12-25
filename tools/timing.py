import sys, pathlib

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import tempfile, pathlib, json
from repository import git
from app import create
import re

with tempfile.TemporaryDirectory() as tmp:
    p = pathlib.Path(tmp) / "fixture"
    p.mkdir()
    git(p, "init", "-b", "main", "--template=")
    for n in [0, 1]:
        for i in range(100 if not n else 10):
            (p / f"f{i}.json").write_text(json.dumps(dict(i=i, n=n)))
        git(p, "add", ".")
        git(
            p,
            "-c",
            "user.name=Test",
            "-c",
            "user.email=test@example.invalid",
            "commit",
            "-m",
            "fixture",
        )
    client = create({"test": p}, ":memory:").test_client()
    url = "http://127.0.0.1:8765"
    token = re.search(
        'name="launch" content="([^"]+)', client.get("/", base_url=url).text
    )[1]

    def post(op, **data):
        return client.post(
            "/api/v1/" + op,
            base_url=url,
            json={"repo": "test", **data},
            headers={"Origin": url, "X-Launch": token},
        ).json

    info = post("open")
    c = info["contract"]
    for i in range(10):
        name = f"f{i}.json"
        c["allow"].append(name)
        c["checks"].append(
            dict(id=f"C{i}", path=name, type="jsonEquals", pointer="/n", value=1)
        )
        c["requirements"].append(dict(id=f"R{i}", title="Check", checkIds=[f"C{i}"]))
    ctx = dict(
        hash=post("save", hash=info["hash"], contract=c)["hash"],
        base=info["commits"][1],
        candidate=info["commits"][0],
        events=[],
    )
    for i in range(3):
        r = post(
            "run", **ctx, approved=True, approval=post("preview", **ctx)["approval"]
        )
        assert r["gate"] == "Approved"
        print(r["elapsedMs"])
