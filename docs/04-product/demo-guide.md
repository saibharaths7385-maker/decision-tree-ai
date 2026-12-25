# Guided demo

Launch with python app.py and no extra paths. To clear a previously edited demo contract, choose Requirements → Restore demo contract and confirm. The application creates three real local commits on launch.

1. Open A · Unsafe. Select Review supplied claims. Four synthetic agent claims mark requirements complete.
2. Preview verification, inspect the approved inputs and choose Approve & run. Expect 4 verified, 3 failed and 2 unverified. A protected workflow also blocks approval.
3. Open Evidence graph for login. The synthetic setting changed from true to false. Two claims conflict with verified observations. One lacks usable evidence because health.json is malformed.
4. Open Overview → B · Corrected. Review and approve again. The baseline stays fixed. Expect 9 verified, 4 supported claims and no policy violations. Recent reviews compares the two gates.
5. In Evidence Pack preview the report and download JSON, Markdown or a ZIP of both. Benchmark Laboratory runs separately on synthetic repositories.

To import your own claims, use Review supplied claims or Decision Trace → Claim audit → Import claims. Supply an array with one entry per requirement. Replace the placeholder with the full candidate hash from Explorer.

```json
[{"requirementId":"REQ-02","claimedStatus":"Completed","source":"agent","candidateRevision":"REPLACE_WITH_FULL_HASH","explanation":"Login retained"}]
```

Claim sources are agent, user or tool. Claim explanations are local to the session. Claims must be imported again if switching to a different demo scenario.
