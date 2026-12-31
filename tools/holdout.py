"""Run from the project root using python -m tools.holdout."""
import json
import tempfile
from pathlib import Path
import laboratory as lab

def main():
    dest = Path("docs/evidence/sprint")
    cases = json.loads((dest / "holdout.json").read_text())
    rows = []
    with tempfile.TemporaryDirectory() as tmp:
        for name, case in cases.items():
            root = Path(tmp) / name
            root.mkdir()
            expected = case.pop("expected")
            pair = lab.prepare(root, case, "release")
            for i, arms in enumerate((lab.ARMS, lab.ARMS[::-1]), 1):
                for arm in arms:
                    rows.append(dict(case=name, repeat=i, base=pair[0], candidate=pair[1],
                                     expected=expected, **lab.trial(root, pair, arm, "release")))
    result = dict(summary=lab.summary(rows), rows=rows)
    (dest / "results.json").write_text(json.dumps(result, indent=2))
    print(result["summary"])

if __name__ == "__main__":
    main()
