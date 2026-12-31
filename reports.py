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
        if "audit" in row:
            audit = row["audit"]
            lines.append(
                f"- Claim · {audit['result']} · {audit['source'] or 'Unavailable'} · {audit['revision'] or 'No revision'}"
            )
        for x in row["checks"]:
            lines.append(
                f"- {x['id']} {x['type']} · {x['base']} ({x['baselineReason']}) → {x['status']} ({x['reason']}) · exact repeat {x['repeat']}"
            )
            if "observed" in x:
                lines.append(f"  - Observed {x['observed']}")
            if "next" in x:
                lines.append(
                    f"  - {x['next']} Files {', '.join(x['files']) or 'no changed file linked'}"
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


def pdf(review):
    """Small offline, text-only summary using standard PDF fonts and frozen aliases."""
    import re

    def literal(value):
        return re.sub(r"[^a-zA-Z0-9 .:/_+-]", " ", str(value))[:95]

    rows = [
        f"Review {review['id']}   /   {review['utc']}",
        f"Repository {review['repository']}   /   {review['gate']}",
        f"Base       {review['base']}",
        f"Candidate  {review['candidate']}",
        f"Contract   {review['hash']}",
        f"Elapsed {review['elapsedMs']} ms   /   {len(review['risks'])} policy findings",
        "Requirement    Baseline to candidate    /    Change    /    Supplied claim",
    ]
    for r in review["rows"]:
        rows.append(f"{r['id']}  {r['base']} to {r['status']} / {r['trend'] or '-'} / "
                    f"{r.get('audit',{}).get('result','No claim supplied')}")
        for check in r["checks"]:
            rows.append(f"    {check['id']} {check['type']}   {check['status']}   {check['reason']}")
    rows.extend(f"{risk['file']}   {risk['reason']}" for risk in review["risks"])
    rows.extend(["Committed evidence only. Claims are advisory. No certification of software safety.",
                 "Review aliases follow contract order. See JSON for full evidence."])
    chunks = [rows[i:i+46] for i in range(0,len(rows),46)]
    kids = " ".join(f"{4+2*i} 0 R" for i in range(len(chunks)))
    objects = ["<< /Type /Catalog /Pages 2 0 R >>",
               f"<< /Type /Pages /Kids [{kids}] /Count {len(chunks)} >>",
               "<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>"]
    for index, lines in enumerate(chunks):
        objects.append("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
                       f"/Resources << /Font << /F 3 0 R >> >> /Contents {5+2*index} 0 R >>")
        body = ("BT /F 16 Tf 32 750 Td 0.2 0.15 0.6 rg "
                f"(DecisionTrace AI  /  Review evidence   {index+1} of {len(chunks)}) Tj "
                "0.1 0.13 0.24 rg /F 9 Tf 15 TL 0 -14 Td\n")
        body += "".join(f"T* ({literal(line)}) Tj\n" for line in lines)+"ET\n"
        objects.append(f"<< /Length {len(body)} >>\nstream\n{body}endstream")
    buf = bytearray(b"%PDF-1.4\n")
    offsets = []
    for n,obj in enumerate(objects,1):
        offsets.append(len(buf))
        buf.extend(f"{n} 0 obj\n{obj}\nendobj\n".encode("ascii"))
    start = len(buf)
    buf.extend(f"xref\n0 {len(offsets)+1}\n0000000000 65535 f \n".encode())
    for offset in offsets:
        buf.extend(f"{offset:010d} 00000 n \n".encode())
    buf.extend(f"trailer\n<< /Root 1 0 R /Size {len(offsets)+1} >>\nstartxref\n{start}\n%%EOF\n".encode())
    return bytes(buf)
