"""Only safe aliases and bounded categorical observations cross the report boundary."""

import re
from contract import require


def validate_claims(data, c):
    require(
        type(data) == list and len(data) <= 100, "Supply an array of up to 100 claims"
    )
    seen = set()
    for item in data:
        require(
            type(item) == dict
            and set(item)
            <= set(
                "requirementId claimedStatus candidateRevision explanation source".split()
            ),
            "Unsupported claim format",
        )
        key = item["requirementId"]
        require(
            key in {r["id"] for r in c["requirements"]} and key not in seen,
            "Unknown or duplicate claim requirement",
        )
        seen.add(key)
        require(
            item["source"] in ("agent", "tool", "user")
            and re.fullmatch(
                "[0-9a-f]{40}(?:[0-9a-f]{24})?", item["candidateRevision"]
            ),
            "Provide a source and full revision",
        )
        require(
            isinstance(item["claimedStatus"], str)
            and len(item["claimedStatus"]) <= 40
            and isinstance(item.get("explanation", ""), str)
            and len(item.get("explanation", "")) <= 500
        )
    return data


def classification(claim, head, status):
    if not claim:
        return "No claim supplied"
    if claim["claimedStatus"] != "Completed":
        return "Unsupported claim format"
    if claim["candidateRevision"] != head:
        return "Stale claim"
    return {"Verified": "Supported claim", "Failed": "Contradicted claim"}.get(
        status, "Insufficient evidence"
    )


def annotate(rows, c, changes, events, claims, head):
    require(
        len(c["requirements"]) * len(events) <= 50000
        and sum(len(r["checkIds"]) for r in c["requirements"])
        * (len(events) + len(changes))
        <= 1000000,
        "Too many evidence links. Reduce scope.",
    )
    by_id = {a["requirementId"]: a for a in claims}
    for r, req in zip(rows, c["requirements"]):
        claim = by_id.get(req["id"])
        r["audit"] = dict(
            result=classification(claim, head, r["status"]),
            source=claim["source"] if claim else None,
            revision=claim["candidateRevision"] if claim else None,
            status=(
                (
                    "Completed"
                    if claim["claimedStatus"] == "Completed"
                    else "Unsupported"
                )
                if claim
                else None
            ),
        )
        r["explicit"] = [
            f"E{i+1}"
            for i, e in enumerate(events)
            if e.get("commit") == head and req["id"] in e.get("requirementIds", [])
        ]
        for x in r["checks"]:
            a = c["checks"][int(x["id"][1:]) - 1]
            p = a.get("path")
            x["files"] = [
                f"F{i+1}"
                for i, m in enumerate(changes)
                if p in m["paths"] or (not p and m["risk"])
            ]
            x["inferred"] = [
                f"E{i+1}"
                for i, e in enumerate(events)
                if p and e.get("file") == p and e.get("commit") == head
            ]
            x["next"] = advice(x)


def advice(x):
    if x["status"] == "Verified":
        return "No action needed."
    if x["status"] == "Unverified":
        return (
            "Correct malformed JSON and rerun."
            if x["reason"] == "Malformed JSON"
            else "Resolve the evidence limitation and rerun."
        )
    return {
        "jsonEquals": "Restore the approved typed value.",
        "jsonExists": "Restore the required field.",
        "scope": "Revert unauthorized changes or review the policy.",
        "fileAbsent": "Remove the prohibited file.",
        "fileExists": "Supply the required file.",
        "textContains": "Add the required text.",
        "textAbsent": "Remove the prohibited text.",
        "unchanged": "Restore the original file and mode.",
    }[x["type"]] + " Rerun verification."
