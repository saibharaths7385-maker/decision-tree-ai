# DecisionTrace review

- **id** d23d290038c5ed4cfc27
- **repository** demo
- **base** 930e65ef7168562a8074fc53ea1e968808cae1be
- **candidate** 120858708f3e9217635f632e3d42c3f057a1eeed
- **contract** contract-c0a7c00b8a8e
- **hash** 43a30cc5dceb5675862e6034cd71129c8cbc06584704c24e95ff76fc9c1f3250
- **claimSummary** {'No claim supplied': 5, 'Insufficient evidence': 1, 'Supported claim': 1, 'Contradicted claim': 2}
- **suppliedClaims** 4
- **gate** Blocked
- **utc** 2026-12-25T23:11:21.228594+00:00
- **elapsedMs** 44.38
- **limitations** Committed objects only. Imported claims are advisory. Unknown or withheld metadata is null. IDs are aliases in contract order.

## Requirements

### R1 · Failed → Verified · Resolved
- Claim · Supported claim · agent · 120858708f3e9217635f632e3d42c3f057a1eeed
- C1 jsonEquals · Failed (Typed value mismatch) → Verified (Typed value matched) · exact repeat False
  - No action needed. Files F5
### R2 · Verified → Failed · Regression
- Claim · Contradicted claim · agent · 120858708f3e9217635f632e3d42c3f057a1eeed
- C2 jsonEquals · Verified (Typed value matched) → Failed (Typed value mismatch) · exact repeat False
  - Observed False
  - Restore the approved typed value. Rerun verification. Files F5
### R3 · Failed → Verified · Resolved
- Claim · No claim supplied · Unavailable · No revision
- C3 fileExists · Failed (Required file missing) → Verified (Regular file present) · exact repeat False
  - No action needed. Files F4
### R4 · Verified → Failed · Regression
- Claim · Contradicted claim · agent · 120858708f3e9217635f632e3d42c3f057a1eeed
- C4 jsonEquals · Verified (Typed value matched) → Failed (Typed value mismatch) · exact repeat False
  - Observed True
  - Restore the approved typed value. Rerun verification. Files F5
### R5 · Verified → Unverified · Lost coverage
- Claim · Insufficient evidence · agent · 120858708f3e9217635f632e3d42c3f057a1eeed
- C5 jsonExists · Verified (Field present) → Unverified (Malformed JSON) · exact repeat False
  - Correct malformed JSON and rerun. Files F2
### R6 · Failed → Verified · Resolved
- Claim · No claim supplied · Unavailable · No revision
- C6 fileAbsent · Failed (Unexpected file) → Verified (File absent) · exact repeat False
  - No action needed. Files F3
### R7 · Verified → Failed · Regression
- Claim · No claim supplied · Unavailable · No revision
- C7 jsonExists · Verified (Field present) → Failed (Required field missing) · exact repeat False
  - Restore the required field. Rerun verification. Files F5
### R8 · Failed → Verified · Resolved
- Claim · No claim supplied · Unavailable · No revision
- C8 textContains · Failed (Literal rule failed) → Verified (Literal rule satisfied) · exact repeat False
  - No action needed. Files F6
### R9 · Verified → Unverified · Lost coverage
- Claim · No claim supplied · Unavailable · No revision
- C9 jsonEquals · Verified (Typed value matched) → Unverified (Malformed JSON) · exact repeat False
  - Correct malformed JSON and rerun. Files F2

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