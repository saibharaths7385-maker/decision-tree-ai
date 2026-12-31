"""Count a bounded, caller-supplied report. No test output is retained."""
import re
from xml.etree import ElementTree
from contract import Invalid, parse, require

def summarize(raw, expected):
    require(isinstance(raw, str) and len(raw.encode()) <= 262144, "Use a report under 256 KiB")
    data = parse(raw)
    require(type(data) is dict and set(data) == {"revision","format","report"})
    require(type(expected) is str and re.fullmatch("[0-9a-f]{40}(?:[0-9a-f]{24})?",expected)
            and data["revision"] == expected, "Revision unavailable or stale report")
    kind, report = data["format"], data["report"]
    outcomes = []
    if kind == "junit":
        require(type(report) is str and "<!" not in report and "<?" not in report,
                "Supply plain XML without declarations, DTDs or directives")
        try:
            root = ElementTree.fromstring(report)
        except ElementTree.ParseError:
            raise Invalid("Invalid report XML") from None
        require(root.tag in ("testsuite","testsuites"))
        for case in root.iter("testcase"):
            tags = [node.tag for node in case if node.tag not in ("system-out","system-err","properties")]
            require(len(tags)<=1 and all(x in ("failure","error","skipped") for x in tags))
            outcomes.append({"failure":"failed","error":"error","skipped":"skipped"}[tags[0]] if tags else "passed")
    elif kind == "pytest":
        require(type(report) is dict and type(report.get("tests")) is list)
        for test in report["tests"]:
            require(type(test) is dict)
            outcomes.append(test.get("outcome"))
    else:
        require(kind == "ci" and type(report) is list)
        outcomes = report
    counts = dict.fromkeys(["passed","failed","skipped","error"],0)
    require(0 < len(outcomes) <= 2000, "Supply 1 to 2000 test cases")
    for value in outcomes:
        require(type(value) is str and value in counts, "Unsupported test outcome")
        counts[value] += 1
    return dict(format=kind, revision=expected, counts=counts)
