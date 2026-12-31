"""Gate committed snapshots with a reviewer-controlled contract. No checkout or shell."""
import argparse
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from contract import parse, validate, Invalid, require
from engine import evaluate, policy, V
from repository import Repository, MB


def inspect(root, base, candidate, contract):
    repo = Repository(root)
    changes = repo.snapshot(base, candidate)
    risks = policy(changes, contract, repo.trees)
    rows, _ = evaluate(repo, contract, risks, set())
    passed = sum(r["status"] == V for r in rows)
    approved = passed == len(rows) and not risks
    print("Approved" if approved else "Blocked", f"{passed}/{len(rows)} verified",
          len(risks), "policy findings")
    for row in rows:
        if row["status"] != V:
            print(row["id"], row["status"], *(x["id"] for x in row["checks"] if x["status"] != V))
    for risk in risks:
        print(risk["file"], risk["reason"])
    return 0 if approved else 1


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("root")
    parser.add_argument("base")
    parser.add_argument("candidate")
    parser.add_argument("contract",type=Path)
    parser.add_argument("--approve-read", action="store_true",required=True)
    args = parser.parse_args()
    try:
        with args.contract.open("rb") as f:
            raw = f.read(MB + 1)
        require(len(raw)<=MB)
        contract = validate(parse(raw.decode()))
        sys.exit(inspect(args.root,args.base,args.candidate,contract))
    except (Invalid, OSError, ValueError, TypeError, KeyError, AttributeError,
            IndexError, RecursionError, OverflowError):
        print("Review unavailable. Check contract, full revisions and local Git boundaries.", file=sys.stderr)
        sys.exit(2)
