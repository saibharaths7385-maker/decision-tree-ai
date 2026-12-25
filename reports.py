import json


def markdown(r):
    lines = ["# DecisionTrace review", ""]
    for k, v in r.items():
        if k not in ("rows", "risks", "agents"):
            lines.append(f"- **{k}** {v}")
    lines += ["", "## Requirements", ""]
    for row in r["rows"]:
        lines.append(
            f"### {row['id']} · {row['base']} → {row['status']} · {row['trend'] or row['reason']}"
        )
        for x in row["checks"]:
            lines.append(
                f"- {x['id']} {x['type']} · {x['base']} ({x['baselineReason']}) → {x['status']} ({x['reason']}) · exact repeat {x['repeat']}"
            )
    for k in ("risks", "agents"):
        lines += [
            "",
            f"## {k.title()}",
            "",
            "\x60\x60\x60json",
            json.dumps(r[k], indent=2),
            "\x60\x60\x60",
        ]
    return "\n".join(lines)
