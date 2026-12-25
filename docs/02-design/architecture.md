# Local review architecture

Proposed for internal Stage 2. One Python process serves a same-origin browser app from loopback. A single bounded worker serializes Git reads and verification while the HTTP thread serves immutable snapshots. Use Python 3.12, Flask, Waitress, SQLite, Git for Windows and local HTML, CSS and JavaScript modules. No CDN, Node build, GPU, account or paid service.

Option | Delivery estimate | Usability | Tests | Windows | Dependencies | Security work
---|---|---|---|---|---|---
A · Flask JSON API and browser modules | Moderate | Persistent filters, linked views, precise focus | Pure core, API client, browser smoke | Python wheels and Git | Small server stack | Explicit origin, rendering and session controls
B · Streamlit | Fastest first table | Reruns complicate multi-step approvals | AppTest plus browser | Check scientific wheel availability | Larger data stack | Restrict upload, WebSocket and rerun state
C · Bottle with server templates and forms | Fast CRUD | Reloads complicate progress and selection | WSGI and form flows | Simple Python install | Smallest with WSGI server | Form CSRF, escaping and session plumbing

Choose A for review continuity across eight views. Spend the additional JS effort on a shared table, form and polling helper. Estimates are qualitative. No prototype timing or dependency measurements yet.

## First complete workflow after approval

Launch against a clean local fixture → select two commits → create one requirement for a JSON setting and an allow rule → preview scope → approve immutable run → inspect one failed assertion → download sanitized JSON and Markdown. Change the candidate and rerun to prove stale evidence cannot pass. Build this before adding history or benchmark controls.

## Design index

[Components](component-design.md) · [Records](data-model.md) · [API](api-contract.md) · [Rules](verification-semantics.md) · [Threats](security-threat-model.md) · [Dashboard](ui-design.md) · [Tests](test-strategy.md) · [Release](deployment-design.md) · [Decisions](architecture-decisions.md)
