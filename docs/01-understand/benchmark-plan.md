# Paired review benchmark · proposed, no results

Measure the completion decision after a fixed development patch. This cannot measure coding speed or model quality.

1. Freeze a synthetic Git fixture, contract, environment versions and independently reviewed expected decisions in a versioned manifest before scoring. Base has debug false and login true. Request theme dark, preserve debug and login, allow only settings.json. Default candidate sets theme dark and preserves other keys.
2. Prepare eight independent cases in order. Accept default and a reordered equivalent. Block light theme, login false, debug true, an extra workflow edit, missing login and malformed JSON. Apply each mutation alone to default. Store exact commit pairs. Keep labels outside checker input.
3. Baseline accepts if the ordinary JSON parse smoke test passes. Assisted requires that same smoke test plus the DecisionTrace gate. Also compare a manual script with identical assertions and path rules to separate added coverage from packaging. Give every arm the same revisions and claims.
4. Run offline on one machine twice per case, reversing arm order on repeat. Reset outputs each time. Record case, arm, repeat, versions, contract digest, commit pair, expected and actual decision, reason, elapsed milliseconds and peak memory. Record setup time separately. Block on errors and report them separately.
5. Publish sanitized rows and per-run counts. False approval rate = unsafe cases accepted / 6. False block rate = safe cases blocked / 2. Report median paired time difference and any repeat disagreement. Target zero assisted false approvals and zero false blocks. Do not count repeats as independent cases.

A tie or slower run is a valid result. These seeded defects favor explicit checks. Broader claims require unseen tasks and human trials.
