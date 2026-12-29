# DecisionTrace AI contributor guide

Build a local review tool for developers who need to check agent completion claims against committed Git evidence. Keep approval a human decision. Treat supplied claims and logs as advisory. Never request hidden reasoning, expose credentials, run repository code or change a reviewed tree.

Keep the verification engine independent of the browser, use bounded reads and fail closed on incomplete evidence. Preserve genuine commits. Run the test suite and both synthetic scenarios before release. Record failures, unmeasured targets and the exact validation environment. Never copy production data into fixtures.

This public build starts with a fresh history. The earlier workspace is unavailable. Do not attribute its test counts, timings or commits to this build.
