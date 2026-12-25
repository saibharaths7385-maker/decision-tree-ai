# Dashboard workflow

Persistent header shows local repository alias, base → candidate, active run and a conspicuous DEMO FIXTURE badge for bundled cases. Sidebar collapses below 768 px into a keyboard-operable menu. Main column prioritizes the next action above detail. Preserve run ID across navigation. Changing inputs clears active approval and marks old results historical.

View | Primary interaction | Evidence shown
---|---|---
Overview | Start review or open first blocker | Gate, verified/total, failed and unverified counts linked to filters
Repository Explorer | Select revisions and inspect changed paths | A/M/D/R, both rename endpoints and allowed/denied reasons
Requirements | Create, edit, import, assign checks | Stable IDs, validation errors and unmapped or stale badges
Decision Trace | Import and filter events by requirement | Timestamp, source, reported vs inferred links and unavailable values
Verification Studio | Preview rules, approve once, run and inspect | Per-check baseline and candidate outcomes with reason and evidence ID
Regression and Risk Center | Filter by severity and open prior run | New regressions, lost coverage, exact repeats, possible similarities and policy findings
Benchmark Laboratory | Run bundled suite and compare arms | Labeled fixtures, denominators, time, memory availability and raw trial rows
Evidence Pack | Preview safe fields and download both formats | Frozen run, mapped aliases, reasons and provenance availability

Use system sans at 16 px, monospace IDs, visible focus, labeled controls, 4.5:1 body contrast and text plus icon for every status. At 360 px stack controls and render rows as labeled cards. At 1280 px use table and detail panel. Restore focus after closing dialogs. Announce job transitions with a live region.

Before a run show “Select two commits” and no totals. While running show stage and disable duplicate approval. On stale preview show “Inputs changed. Review again.” On failed Git read show “Cannot read revision. Select another commit.” Preserve input on errors. No placeholder success counts or synthetic progress percentages. Render zero only when measured.
