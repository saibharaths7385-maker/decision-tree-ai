# DecisionTrace AI · Judge guide

[Project summary](Completion.pdf) · [Pitch PDF](Pitch.pdf) · [Editable slides](Pitch.pptx) · [Walkthrough](walkthrough.mp4) · [Testing and security](../../evidence/sprint/README.md)

## Submission description

A developer asked an agent to change a theme without breaking login. The agent claims completion. DecisionTrace checks the actual Git changes against explicit rules, distinguishes failed checks from missing evidence and identifies out-of-scope edits. A reviewer can inspect a failure, copy safe correction instructions and compare the next commit against the same rules. Everything needed to make the decision runs locally.

## Two-minute presentation

**Opening, 20 seconds.** Imagine reviewing a change just before a release. The agent says login still works. The settings file parses. Would you approve the merge? Here is how to check that claim without sending the repository to another service.

**Show Judge Demo, 35 seconds.** These are supplied claims from a synthetic fixture. Here are the requirements and the actual Git changes. I preview the checks before approving the read. The theme is correct, yet the decision is blocked. Login regressed and a protected workflow changed.

**Open the graph, 25 seconds.** Look at the comparison for login. The first revision satisfies the assertion. The candidate fails it. Malformed health data is different. It cannot prove the check either way. I can copy a correction request that excludes file contents.

**Compare the fix, 25 seconds.** I select a corrected commit, keep the original baseline and explicitly approve the second review. Five requirements are newly verified. I can download the evidence and later repeat the checks.

**Close, 15 seconds.** A matched script also caught the benchmark failures. DecisionTrace adds the record of which requirement changed, why the reviewer blocked the first commit and what justified approval.

## Five-minute engineering walkthrough

Use the two-minute presentation with these three one-minute demonstrations inserted before the close. Times are speaking targets.

1. **Inspect the contract.** In Requirements, show the login assertion and approved paths. Compare a missing JSON key with an explicit false value. Explain why a type mismatch fails and invalid JSON remains unverified. Show the Repository Explorer and expand Direct evidence. The links come from declared paths. They cannot identify every indirect dependency.
2. **Inspect the boundary.** Show the candidate and contract digest. Preview issues a single-use approval tied to the inputs. The engine reads Git objects under bounds. Claims do not make a test pass. In Evidence Pack show a saved report. Replay uses a new approval and excludes prior agent claims. Compare the exported records when the decision changes. Local SQLite is unencrypted.
3. **Challenge the result.** Open Benchmark Laboratory. Describe the three arms and why checking syntax alone can accept a broken login. Show the additional release holdout in the evidence index. The matched control tied accuracy and ran faster. Explain that the synthetic sample cannot estimate general coding productivity. Ask the reviewer which missing requirement they would add next.

## Questions judges may ask

**Does it read model reasoning?** No. It uses files, declared rules, observable events and supplied explanations.

**What can it miss?** A defect outside the contract. A successful review means the mapped checks passed within scope.

**Why use it alongside CI?** The application connects approvals and completion claims to requirements and lets reviewers replay the checks. A trusted CI script can enforce the same rules.

**Can a forged test report approve code?** No. Imported test counts are advisory. The revision label is supplied by the user and does not authenticate origin.

**What would come next?** Test physical voice devices and Windows launch, measure a human judge journey, review translations with native speakers and evaluate independently contributed contracts before extending the file graph to indirect dependencies.
