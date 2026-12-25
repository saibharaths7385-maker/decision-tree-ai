# Essential requirements

Proposed Must Have baseline. R01–R08 define behavior, R09–R12 constrain safety, portability and reproducibility. Problem IDs follow [problem definition](problem-definition.md).

ID | Problem | Feature | Requirement
---|---|---|---
R01 | P1 | Snapshot | Compare two local commits read-only
R02 | P1 | Contract | Load reviewer-owned JSON mapping unique requirement IDs to check IDs and path rules
R03 | P2 | Scope | Compare both sides of changes to allowed prefixes and denied paths
R04 | P3 | Observation | Import optional structured events with source and revision
R05 | P1 | Checks | Run only approved built-in data assertions against committed JSON blobs
R06 | P4 | Regression | Compare identical checks on base and candidate
R07 | P1 | Verdict | Aggregate current evidence per requirement
R08 | P3 | Report | Produce a local Markdown review record
R09 | P2 | Safety | Isolate data checks from repository execution
R10 | P3 | Privacy | Minimize local outputs and prevent transmission
R11 | P5 | Portability | Support offline Windows use with Git, Python and pinned offline dependencies
R12 | P5 | Replay | Provide runnable release and repeatable benchmark

Bind evidence to base, candidate, contract digest and checker version. Scope violations block the whole review independently of check results. Imported claims are never authoritative. Missing policy or unsupported file types in a required check cannot produce a pass.

## Stage 2 additions

The [design](../02-design/architecture.md) extends the original baseline. All rows below are essential.

ID | Problem | Feature | Requirement
---|---|---|---
R13 | P1 | Assertions | Support file presence and absence, literal presence and absence, JSON existence, configuration groups and unchanged comparisons.
R14 | P3 | Timeline | Order imported events and distinguish reported, inferred and unavailable associations. Retain supplied usage metadata or null.
R15 | P4 | Memory | Store comparable failures locally and distinguish recurrence from similarity.
R16 | P3 | Downloads | Provide matching sanitized JSON and Markdown attachments for a frozen run.
R17 | P2 | Local boundary | Restrict browser requests, paths, sensitive changes and approval reuse.
R18 | P1 | Dashboard | Provide eight responsive, accessible, actionable views with measured data only.
R19 | P1 | Review workflow | Select revisions including rename analysis, create, edit and import contracts, invalidate stale previews and rerun.
R20 | P5 | Laboratory | Compare three workflows with error-aware detection metrics, measured overhead and repeatability.
