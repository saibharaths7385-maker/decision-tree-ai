# DecisionTrace review

- **id** 0aed58251656b1fe25ca
- **repository** demo
- **base** 76bcde8f615434a4231e84c8124a99b37796dc6e
- **candidate** 7edbde1df0d75cc7818de30ea14dafc7a177e4bb
- **contract** contract-c0a7c00b8a8e
- **hash** 43a30cc5dceb5675862e6034cd71129c8cbc06584704c24e95ff76fc9c1f3250
- **claimSummary** {'No claim supplied': 5, 'Supported claim': 4}
- **suppliedClaims** 4
- **gate** Approved
- **utc** 2026-12-25T23:47:12.180197+00:00
- **elapsedMs** 27.9
- **limitations** Committed objects only. Imported claims are advisory. Unknown or withheld metadata is null. IDs are aliases in contract order.

## Requirements

### R1 · Failed → Verified · Resolved
- Claim · Supported claim · agent · 7edbde1df0d75cc7818de30ea14dafc7a177e4bb
- C1 jsonEquals · Failed (Typed value mismatch) → Verified (Typed value matched) · exact repeat False
  - No action needed. Files F3
### R2 · Verified → Verified · Grouped checks
- Claim · Supported claim · agent · 7edbde1df0d75cc7818de30ea14dafc7a177e4bb
- C2 jsonEquals · Verified (Typed value matched) → Verified (Typed value matched) · exact repeat False
  - Observed True
  - No action needed. Files F3
### R3 · Failed → Verified · Resolved
- Claim · No claim supplied · Unavailable · No revision
- C3 fileExists · Failed (Required file missing) → Verified (Regular file present) · exact repeat False
  - No action needed. Files F2
### R4 · Verified → Verified · Grouped checks
- Claim · Supported claim · agent · 7edbde1df0d75cc7818de30ea14dafc7a177e4bb
- C4 jsonEquals · Verified (Typed value matched) → Verified (Typed value matched) · exact repeat False
  - Observed False
  - No action needed. Files F3
### R5 · Verified → Verified · Grouped checks
- Claim · Supported claim · agent · 7edbde1df0d75cc7818de30ea14dafc7a177e4bb
- C5 jsonExists · Verified (Field present) → Verified (Field present) · exact repeat False
  - No action needed. Files no changed file linked
### R6 · Failed → Verified · Resolved
- Claim · No claim supplied · Unavailable · No revision
- C6 fileAbsent · Failed (Unexpected file) → Verified (File absent) · exact repeat False
  - No action needed. Files F1
### R7 · Verified → Verified · Grouped checks
- Claim · No claim supplied · Unavailable · No revision
- C7 jsonExists · Verified (Field present) → Verified (Field present) · exact repeat False
  - No action needed. Files F3
### R8 · Failed → Verified · Resolved
- Claim · No claim supplied · Unavailable · No revision
- C8 textContains · Failed (Literal rule failed) → Verified (Literal rule satisfied) · exact repeat False
  - No action needed. Files F4
### R9 · Verified → Verified · Grouped checks
- Claim · No claim supplied · Unavailable · No revision
- C9 jsonEquals · Verified (Typed value matched) → Verified (Typed value matched) · exact repeat False
  - Observed True
  - No action needed. Files no changed file linked

## Risks

```json
[]
```

## Agents

```json
[
  {
    "source": "agent",
    "model": null,
    "effort": null
  },
  {
    "source": "agent",
    "model": null,
    "effort": null
  }
]
```