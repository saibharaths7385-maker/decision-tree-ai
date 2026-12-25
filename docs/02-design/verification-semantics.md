# Decision rules

Each assertion runs independently on each pinned tree unless explicitly pair-based. Evaluate only approved check types. Paths denote regular tracked files. A proven missing required file fails a positive assertion. A missing object, failed lookup, unsupported mode, malformed input or budget limit is insufficient evidence and yields Unverified.

Type | Parameters | Verified condition
---|---|---
fileExists / fileAbsent | path | Complete tree proves presence / absence
textContains / textAbsent | path, nonempty literal ≤256 characters | Existing UTF-8 text contains / lacks case-sensitive literal. No regex or normalization
jsonExists | path, RFC 6901 pointer | Pointer resolves, including JSON null
jsonEquals | path, pointer, scalar value | Same JSON type and value. Booleans distinct from numbers
unchanged | path | Both regular blobs exist and modes and object IDs agree. Candidate-only comparison
scope | contract allow and deny | Both endpoints of every change permitted by complete policy scan. Candidate-only gate

Required configuration combines fileExists and typed assertions under one requirement. A missing key in valid JSON fails. Invalid JSON, duplicate keys, binary text and non-finite values are Unverified for dependent content checks. Never infer absence from unreadable data. No execution of expressions or test commands.

Aggregate by requirement. Any known failure yields Failed, with missing checks still listed. Otherwise any unknown, missing, stale, skipped or empty mapping yields Unverified. Only a nonempty all-Verified set verifies. A run permits sign-off only with every candidate requirement Verified, complete scope and no blocking finding. Any other state blocks. Historical evidence is labeled stale outside its approval key. A changed or unapproved context cannot inherit an earlier pass.

Compare only identical applicable rule sets on both sides. Verified → Failed is a regression. Verified → Unverified is lost coverage. Failed → Failed is persistent. Pair-only rules have no baseline result and cannot support a regression claim.

For failed assertions hash the repository ID, engine version, requirement ID, normalized check definition and reason code. A prior identical signature is an exact repeat of the failure category. Call it recurrent after an intervening comparable pass. Same path and check type with a different signature is a possible similarity only. No prediction or shared root cause implied.

Sort imported events by UTC then ordinal. Show reported links only for matching revisions and known IDs. Show separate inferred hints for matching file paths. Missing or mismatched data remains unavailable. Claims, elapsed time and model labels are advisory. Future pytest JSON import would need reviewer-attested source, revision and test mapping. Defer XML and external result ingestion until provenance and parser limits are tested.
