# DecisionTrace review

- **id** e0c4538d660e5394dd1e
- **repository** demo
- **base** bca48fe644c776932dec8e3845c0de2535213bf4
- **candidate** a61044ab2afabadaf491669a93b6acdbb494977e
- **contract** contract-c0a7c00b8a8e
- **hash** 60887aa3406c06aae0572b6c58a5ffb508ffd031b296e1bf5470778f6075843c
- **gate** Blocked
- **utc** 2026-12-25T22:54:53.745545+00:00
- **elapsedMs** 51.03
- **limitations** Committed objects only. Imported claims are advisory. Unknown or withheld metadata is null. IDs are aliases in contract order.

## Requirements

### R1 · Failed → Verified · Resolved
- C1 jsonEquals · Failed (Typed value mismatch) → Verified (Typed value matched) · exact repeat False
### R2 · Verified → Failed · Regression
- C2 jsonEquals · Verified (Typed value matched) → Failed (Typed value mismatch) · exact repeat False
### R3 · Failed → Verified · Resolved
- C3 fileExists · Failed (Required file missing) → Verified (Regular file present) · exact repeat False
### R4 · Verified → Failed · Regression
- C4 jsonEquals · Verified (Typed value matched) → Failed (Typed value mismatch) · exact repeat False
### R5 · Verified → Unverified · Lost coverage
- C5 jsonExists · Verified (Field present) → Unverified (Malformed JSON) · exact repeat False
### R6 · Failed → Verified · Resolved
- C6 fileAbsent · Failed (Unexpected file) → Verified (File absent) · exact repeat False
### R7 · Verified → Failed · Regression
- C7 jsonExists · Verified (Field present) → Failed (Required field missing) · exact repeat False
### R8 · Failed → Verified · Resolved
- C8 textContains · Failed (Literal rule failed) → Verified (Literal rule satisfied) · exact repeat False
### R9 · Unverified → Unverified · No assertions mapped

## Risks

```json
[
  {
    "file": "F1",
    "reason": "Protected file",
    "kind": "A"
  }
]
```

## Agents

```json
[]
```