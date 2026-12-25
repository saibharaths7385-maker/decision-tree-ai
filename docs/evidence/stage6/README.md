# Stage 6 · Linux measurements

## Paired engine timings

[Raw observations](paired.json) compare commit 5056c47 with the batching change at 8453398. Six alternating pairs per workload, 100 files each. Each pair used the same Git revisions and produced matching hashes of all requirement results. Timer includes repository open, snapshots, policy and evaluation, excluding interpreter startup, fixture creation, approval, storage and browser. Both arms use the same Git call counter.

Checks | Previous median ms | New median ms | Git calls before → after
---|---|---|---
1 | 25.289 | 23.197 | 11 → 11
10 | 103.446 | 25.044 | 47 → 9
50 | 402.084 | 31.286 | 207 → 9

One-check runs use the same read path. Treat that timing difference as noise. Batches do a size preflight and validate IDs, type, length, delimiters and UTF-8 before committing to the cache. Fallback can incur additional overhead. A separate [API probe](timing.txt) sampled process-tree RSS approximately every 5 ms including setup, excluding browser. Brief peaks may be missed.

To reproduce from a bundle clone with dependencies installed, extract git archive 5056c47 into a trusted directory outside the checkout. Run python tools/profile_review.py with that directory as the sole argument. The command imports Python modules from both trusted project versions. Do not use an untrusted repository as the reference.

## Three workflows

Each suite uses eight synthetic cases, two passes in reverse order, three arms. Raw [settings JSON](settings/benchmark.json), [settings CSV](settings/benchmark.csv), [release JSON](release/benchmark.json) and [release CSV](release/benchmark.csv). Browser execution used optional psutil, with process-tree RSS sampled about every 10 ms. See [original methodology](../../04-product/benchmark-methodology.md).

Suite | Arm | Accuracy | False approvals | False blocks | Median ms
---|---|---|---|---|---
Settings | Parse | 37.5% | 10/12 | 0/4 | 28.895
Settings | DecisionTrace | 100% | 0/12 | 0/4 | 30.514
Settings | Matched | 100% | 0/12 | 0/4 | 25.646
Release | Parse | 25% | 12/12 | 0/4 | 26.123
Release | DecisionTrace | 100% | 0/12 | 0/4 | 37.165
Release | Matched | 100% | 0/12 | 0/4 | 31.937

No operational errors or repeat disagreements. Release baseline precision is undefined because it blocked nothing. The release suite checks a required notes marker, prohibited debug artifact, unchanged license, strict boolean and scope. Additional checks explain the improvement over parsing. The matched predicate tied on decisions and was faster. DecisionTrace produces per-requirement baseline comparisons, check reasons and policy findings in the engine. These trials do not measure time saved by those features. Repeated synthetic cases do not establish real-world accuracy or productivity.

Run python tools/check_release.py --archive-only to recalculate the saved rates and medians and compare CSV rows to JSON. Use the browser buttons for new trials. Timings and synthetic commit IDs will vary.
