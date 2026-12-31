"""Parse explicit acceptance statements without guessing unsupported semantics."""
import copy
import re
from contract import Invalid, parse, require, validate


def propose(contract, text):
    require(isinstance(text, str) and 0 < len(text) <= 4096, "Supply 1–4096 characters")
    result = copy.deepcopy(contract)
    occupied = {r["id"] for r in result["requirements"] + result["checks"]}
    lines = [(n, line.strip()) for n, line in enumerate(text.splitlines(), 1)
             if line.strip()]
    require(1 <= len(lines) <= 20, "Supply 1–20 statements")
    number = 0
    for n, line in lines:
        try:
            check = statement(line)
            while True:
                number += 1
                rid, cid = f"Draft-{number}", f"Rule-{number}"
                if not {rid, cid} & occupied:
                    break
            occupied.update((rid, cid))
            require(not any(check == {k:v for k,v in a.items() if k != "id"}
                            for a in result["checks"]), "This check already exists")
            result["checks"].append(dict(id=cid, **check))
            result["requirements"].append(dict(id=rid, title=line,
                priority="Normal", checkIds=[cid]))
            validate(result)
        except Invalid as exc:
            raise Invalid(f"Line {n}: {exc}") from exc
        except (ValueError, RecursionError):
            raise Invalid(f"Line {n}: use a valid JSON scalar") from None
    return result


def statement(line):
    # Normalize a small set of explicit alternatives. Preserve quoted text verbatim.
    for pattern,replacement in [
        (r"Require file (\S+)", r"\1 must exist"),
        (r"Forbid file (\S+)", r"\1 must be absent"),
        (r"Keep (\S+) unchanged", r"\1 must remain unchanged"),
        (r"Set (/\S*) in (\S+) to (.+)", r"\2 \1 must equal \3"),
        (r"Require (/\S*) in (\S+)", r"\2 \1 must exist"),
        (r"Ensure (\S+) contains (.+)", r"\1 must contain \2"),
        (r"Ensure (\S+) excludes (.+)", r"\1 must not contain \2"),
    ]:
        match=re.fullmatch(pattern,line,re.IGNORECASE)
        if match:
            line=match.expand(replacement)
            break
    match = re.fullmatch(r"(\S+) must (exist|be absent|remain unchanged)",line)
    if match:
        return dict(path=match[1],type={"exist":"fileExists","be absent":"fileAbsent",
            "remain unchanged":"unchanged"}[match[2]])
    match = re.fullmatch(r"(\S+) must (not )?contain (.+)",line)
    if match:
        literal = parse(match[3])
        require(type(literal) is str, "Use a quoted text value")
        return dict(path=match[1],type="textAbsent" if match[2] else "textContains",
                    literal=literal)
    match = re.fullmatch(r"(\S+) (/\S*) must (exist|equal (.+))",line)
    if match:
        rule = dict(path=match[1],pointer=match[2],type="jsonExists")
        if match[4]:
            value = parse(match[4])
            require(value is None or type(value) in (str,bool) or
                    (type(value) is int and abs(value)<2**53),
                    "Use a quoted string, boolean, null or safe integer")
            rule.update(type="jsonEquals",value=value)
        return rule
    raise Invalid("Unsupported wording. Follow the examples exactly.")
