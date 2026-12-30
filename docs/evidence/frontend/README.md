# Review workspace · 29 December 2026 UTC

[Judge entry](entry.png) · [First view](home.png) · [Blocked](unsafe.png) · [Approved](corrected.png) · [Dark](night.png) · [360 px](mobile.png)

R06, R07, R18, R19. The overview ranks unresolved requirements by regression, priority, contradicted claim and contract order. Policy findings are shown first. Filters overlap and must not be added together. Status buttons clear the text filter and jump to the result table. The approved list compares against the last comparable stored review using repository, baseline, contract hash and ordered aliases. A missing prior review shows verified checks without claiming an improvement.

Ctrl+K or Command+K opens the local section and requirement finder. It navigates to requirement evidence after a run or opens the requirement editor before verification. The search does not execute checks, save a requirement or grant approval.

## Validation

- [Python](python.txt) via python -m unittest on Linux. The native Windows junction test is skipped here.
- [JavaScript](javascript.txt) via node tools/test_review.mjs. The queue test covers regression ordering, filters and immutable results.
- [Chromium](chromium.txt) via tools/check_preferences.cjs using a temporary server, synthetic Git commits, simulated audio and injected recognition events. The test exercised all eight views, keyboard search, two contradicted claims, two evidence gaps, three failed results, five corrected rows, exports, replay, draft rules, theme changes and responsive widths. The screenshots and walkthrough use separate fresh repositories. Hashes and durations can differ.

The visual changes do not alter verification semantics. Some UI text remains in English. Real microphone recognition and physical Windows desktop checks are outside this validation.
