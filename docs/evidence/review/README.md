# Review comparison · synthetic demonstration

The comparison uses two real candidate snapshots, the same baseline and a matching contract digest. Row aliases must align. The changed filter measures outcome and claim transitions, not differences in every passing assertion. The report includes the selected candidate’s check reasons. A comparison never grants approval.

[Comparison screenshot](comparison.png) · [Print sample](brief.pdf) · [Python tests](python-tests.txt) · [Comparison tests](review-tests.txt)

R06, R07, R08, R16, R18 and R19 cover transitions, decisions, reporting, downloads, the dashboard and end-to-end review. Run python -m unittest, node tools/test_review.mjs and the optional Chromium test described in [accessibility validation](../accessibility/README.md). The local report check compares data with the same installation only. If local storage is compromised it provides no independent assurance. Standard browser printing may include browser headers unless disabled.

Current evidence is Linux-only. Windows, real microphone hardware, screen readers and native print dialogs still require validation. Model and reasoning selector require manual confirmation. Official workshop labels remain pending.
