import json, hashlib, re, math
from datetime import datetime


class Invalid(ValueError):
    pass


def require(ok, msg="Invalid fields or unsupported format"):
    if not ok:
        raise Invalid(msg)


def parse(raw):
    def unique(pairs):
        require(len(dict(pairs)) == len(pairs), "Duplicate JSON property")
        return dict(pairs)

    def walk(x, n):
        require(n <= 16, "Nesting exceeds 16 levels")
        if isinstance(x, float):
            require(math.isfinite(x))
        if isinstance(x, str):
            x.encode()
        if isinstance(x, dict):
            for k, v in x.items():
                k.encode()
                walk(v, n + 1)
        if isinstance(x, list):
            for v in x:
                walk(v, n + 1)

    x = json.loads(raw, object_pairs_hook=unique)
    walk(x, 0)
    return x


def digest(x):
    return hashlib.sha256(
        json.dumps(x, sort_keys=True, separators=(",", ":")).encode()
    ).hexdigest()


def path(p):
    require(
        isinstance(p, str)
        and 0 < len(p) <= 400
        and not re.search(
            r'[\\:*?"<>|\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]', p
        ),
        "Use a relative Git path with forward slashes",
    )
    for part in p.split("/"):
        require(
            part
            and not part.endswith((" ", "."))
            and not re.fullmatch(
                r"(?i)(\.git|git~1|con|conin\$|conout\$|prn|aux|nul|(?:com|lpt)[0-9¹²³]) *(\..*)?",
                part,
            ),
            "Unsafe path",
        )
    return p


def ids(rows):
    require(type(rows) == list)
    keys = [r["id"] for r in rows]
    require(
        all(re.fullmatch("[A-Za-z][A-Za-z0-9_-]{0,39}", k) for k in keys)
        and len(set(keys)) == len(keys),
        "Use unique IDs starting with a letter",
    )
    return set(keys)


def validate(c):
    require(
        set(c) == set("schema revision id requirements checks allow deny".split())
        and type(c["schema"]) == int
        and c["schema"] == 1
        and type(c["revision"]) == int
        and c["revision"] > 0
    )
    ids([c])
    for key in ["allow", "deny"]:
        rules = c[key]
        require(type(rules) == list and len(rules) == len(set(rules)) <= 200)
        for p in rules:
            path(p.removesuffix("/"))
    require(not set(c["allow"]) & set(c["deny"]), "Conflicting path rules")
    rs, cs = c["requirements"], c["checks"]
    ids(rs)
    known = ids(cs)
    require(
        0 < len(rs) <= 100 and len(cs) <= 500,
        "Supply 1–100 requirements and up to 500 checks",
    )
    used = set()
    for r in rs:
        require(
            set(r) <= set("id title checkIds description priority".split())
            and 0 < len(r["title"].strip()) <= 160
            and isinstance(r.get("description", ""), str)
            and len(r.get("description", "")) <= 500
            and r.get("priority", "Normal") in ["High", "Normal", "Low"]
        )
        keys = r["checkIds"]
        require(
            type(keys) == list and len(set(keys)) == len(keys) and set(keys) <= known,
            "Duplicate or unknown check reference",
        )
        used.update(keys)
    require(
        used == known and sum(len(r["checkIds"]) for r in rs) <= 500,
        "Map every assertion and limit total references to 500",
    )
    for a in cs:
        t = a["type"]
        require(
            t
            in [
                "fileExists",
                "fileAbsent",
                "textContains",
                "textAbsent",
                "jsonEquals",
                "jsonExists",
                "unchanged",
                "scope",
            ],
            "Unknown assertion",
        )
        fields = {"id", "type"}
        if t != "scope":
            fields.add("path")
            path(a["path"])
        if t.startswith("json"):
            fields.add("pointer")
            p = a["pointer"]
            require(
                len(p) <= 400
                and (p == "" or p.startswith("/"))
                and not re.search("~(?![01])", p),
                "Use a JSON pointer such as /app/theme",
            )
        if t == "jsonEquals":
            fields.add("value")
            require(type(a["value"]) not in (dict, list))
        if t.startswith("text"):
            fields.add("literal")
            require(isinstance(a["literal"], str) and 0 < len(a["literal"]) <= 256)
        require(set(a) == fields, "Assertion parameters do not match type")
    return c


def events(rows):
    require(len(rows) <= 1000)
    ids(rows)
    for e in rows:
        require(
            re.fullmatch(
                r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:[.][0-9]{1,6})?Z",
                e["timestamp"],
            ),
            "Use a UTC timestamp ending in Z",
        )
        require(
            set(e)
            <= set(
                "id timestamp source action agent model effort file explanation requirementIds commit".split()
            )
        )
        require(
            all(
                isinstance(v, str) and len(v) <= 500
                for k, v in e.items()
                if k != "requirementIds"
            )
        )
        require(
            e["source"] in ["agent", "user", "tool"]
            and e["action"].strip()
            and e["timestamp"].endswith("Z")
        )
        datetime.fromisoformat(e["timestamp"])
        if "file" in e:
            path(e["file"])
        if "commit" in e:
            require(re.fullmatch("[a-f0-9]{40}(?:[a-f0-9]{24})?", e["commit"]))
        ids([{"id": k} for k in e.get("requirementIds", [])])
        require(type(e.get("requirementIds", [])) == list)
    return sorted(rows, key=lambda e: datetime.fromisoformat(e["timestamp"]))
