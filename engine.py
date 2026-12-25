import re, time
from contract import parse, digest, Invalid, require

V, F, U = "Verified", "Failed", "Unverified"


def policy(changes, c, trees):
    def match(p, rules):
        return any(
            p == rule or (rule.endswith("/") and p.startswith(rule)) for rule in rules
        )

    denied = [s.casefold() for s in c["deny"]]

    def reason(p):
        if any(
            x.startswith(".env")
            or x.endswith((".pem", ".key"))
            or x in ("id_rsa", "id_ed25519")
            for x in p.lower().split("/")
        ) or p.lower().startswith(".github/workflows/"):
            return "Protected file"
        if any(p in t and t[p][0] not in ("100644", "100755") for t in trees):
            return "Unsupported file type"
        if match(p.casefold(), denied):
            return "Prohibited path"
        if not match(p, c["allow"]):
            return "Outside allowed scope"

    priority = [
        "Protected file",
        "Unsupported file type",
        "Prohibited path",
        "Outside allowed scope",
    ]
    for change in changes:
        reasons = {reason(p) for p in change["paths"]}
        change["risk"] = next((r for r in priority if r in reasons), None)
    return [
        dict(file=f"F{i+1}", reason=x["risk"], kind=x["kind"])
        for i, x in enumerate(changes)
        if x["risk"]
    ]


def lookup(value, pointer):
    for key in pointer.split("/")[1:]:
        key = key.replace("~1", "/").replace("~0", "~")
        if (
            isinstance(value, list)
            and re.fullmatch("0|[1-9][0-9]*", key)
            and int(key) < len(value)
        ):
            value = value[int(key)]
        elif isinstance(value, dict) and key in value:
            value = value[key]
        else:
            raise KeyError
    return value


def check(repo, a, side, issues):
    t = a["type"]
    p = a.get("path")

    def result(ok, yes, no):
        return (V, yes) if ok else (F, no)

    if not side and t in ("scope", "unchanged"):
        return U, "Pair-only assertion"
    if t == "scope":
        return result(not issues, "Changes permitted", "Policy violation")
    entry = repo.trees[side].get(p)
    if entry and entry[0] not in ("100644", "100755"):
        return U, "Unsupported file type"
    if t == "fileAbsent":
        return result(not entry, "File absent", "Unexpected file")
    if not entry:
        return F, "Required file missing"
    if t == "fileExists":
        return V, "Regular file present"
    if t == "unchanged":
        old = repo.trees[0].get(p)
        if old and old[0] not in ("100644", "100755"):
            return U, "Unsupported baseline"
        return result(
            old == entry, "Mode and object identical", "Mode or object differs"
        )
    try:
        raw = repo.read(entry)
        if t.startswith("text"):
            return result(
                (a["literal"] in raw) == (t == "textContains"),
                "Literal rule satisfied",
                "Literal rule failed",
            )
        obj = lookup(parse(raw), a["pointer"])
        if t == "jsonExists":
            return V, "Field present"
        v = a["value"]
        return result(
            type(obj) == type(v) and obj == v,
            "Typed value matched",
            "Typed value mismatch",
        )
    except KeyError:
        return F, "Required field missing"
    except UnicodeError:
        return U, "Unsupported encoding"
    except Invalid as e:
        return U, str(e)
    except (ValueError, RecursionError):
        return U, "Malformed JSON"


def status(values):
    return F if F in values else V if values and all(v == V for v in values) else U


def evaluate(repo, c, issues, previous):
    repo.prefetch(c["checks"])
    checks = {}
    for i, a in enumerate(c["checks"]):
        require(time.monotonic() < repo.deadline, "Review timed out")
        before, after = [check(repo, a, s, issues) for s in (0, 1)]
        checks[a["id"]] = (
            a,
            dict(
                id=f"C{i+1}",
                type=a["type"],
                base=before[0],
                baselineReason=before[1],
                status=after[0],
                reason=after[1],
            ),
        )
    rows = []
    signatures = []
    for i, r in enumerate(c["requirements"]):
        details = []
        pair = False
        for k in r["checkIds"]:
            a, d = checks[k]
            pair |= a["type"] in ("scope", "unchanged")
            sig = digest([1, r["id"], a, d["reason"]])
            if d["status"] == F:
                signatures.append(sig)
            details.append(dict(d, repeat=d["status"] == F and sig in previous))
        b = status([d["base"] for d in details])
        s = status([d["status"] for d in details])
        trend = (
            None
            if pair
            else {
                (V, F): "Regression",
                (V, U): "Lost coverage",
                (F, F): "Persistent failure",
                (F, V): "Resolved",
            }.get((b, s))
        )
        rows.append(
            dict(
                id=f"R{i+1}",
                base=b,
                status=s,
                trend=trend,
                checks=details,
                reason="No assertions mapped" if not details else "Grouped checks",
            )
        )
    return rows, signatures
