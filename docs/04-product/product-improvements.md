# Stage 4 · Product changes

The eight views share the same review context. Overview connects a blocked decision to the evidence graph and claim audit. The graph follows explicit checks, changed-file IDs, events at the candidate revision and baseline transitions. Path matches are labeled inferred. Source claims never alter the gate.

P1/P3 extend R04, R07, R08, R14 and R16. A matching Completed claim is supported for Verified, contradicted for Failed and insufficient for Unverified. Unsupported status and stale revision have separate labels. Missing or malformed identifiers are rejected. See Claims and Product in test_product.py.

P2/P4 extend R03, R06, R15 and R17. High means a failed requirement or policy block. Review means lost or missing evidence. Exact counts begin with the v3 database migration. No predictive scoring. SQLite migration retains earlier runs.

P5 extends R12, R18 and R20. Lab tests cover paired commits, counts, repeats, metric denominators, operational failures and CSV protection. Benchmark data lives in a separate table. Seven Stage 3 views remain available and the eighth now executes real checks.
