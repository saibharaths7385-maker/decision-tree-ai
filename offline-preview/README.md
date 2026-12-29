# DecisionTrace AI
**Every AI Decision Must Be Accountable.**

An agent says the change is complete. Can you verify it? Compare two committed snapshots against explicit requirements, inspect the evidence and challenge completion claims. Local, deterministic and free of mandatory APIs.

**Rebuild preview.** JavaScript logic tested. The Flask/Git bridge, installation and browser interactions still require validation. See [validation evidence](docs/evidence/session.md).

## Try it immediately

[Download the source ZIP](https://github.com/saibharaths7385-maker/decision-tree-ai/archive/refs/heads/main.zip). Extract the whole folder. Open **sample.html** in a desktop browser. Verify unsafe, expand the login evidence and verify correction. This sample uses in-memory fixtures and placeholder identifiers. It also includes a local test button. Keep all files together.

## Run the Git dashboard

Install Git and Python 3.12. On Windows, run **start.bat** in the extracted directory. The launcher creates a virtual environment and installs packages on first use. Or use the following commands from the project root in a Python virtual environment.

    python -m pip install -r requirements.txt
    python app.py

Visit **http://127.0.0.1:8765/** on the same computer. Keep the terminal open. Use Ctrl+C to stop. For your own trusted clone, pass the absolute directory as a quoted argument, for example:

    python app.py "C:\projects\my repo"

Select its Local alias in the header. Commits are limited to the most recent 100 reachable from HEAD. No checkout or working-tree changes. Use a regular full clone, UTF-8 paths and SHA-1 Git. Unsupported trees including symlinks and submodules are rejected. To troubleshoot, check python --version, git --version, the port and the exact loopback URL. Reload after restarting the server.

## Demonstration

1. In Overview select **Unsafe**. Inspect the synthetic completion claims under Decision Trace.
2. Open Verification Studio. Preview the contract and approve the read once. Inspect Login in the evidence graph. Expected outcome from the in-memory equivalent is one verified, two failed, one unverified and a protected workflow change.
3. Select **Corrected** from Overview and repeat. Expect four verified requirements and no policy violations. Compare the two records under Evidence Pack.
4. Run Benchmark Laboratory separately. Download CSV or JSON. Trials compare syntax, DecisionTrace and matched rules. Timings exclude Git retrieval. The matched workflow can perform just as well.

## Create a review

In Requirements, add a unique ID, title and assertions. JSON paths use pointers like /service/enabled. Enter false as a JSON boolean, or "false" for a string. Configuration checks use a flat object. Keep contracts non-sensitive. Changes clear current observations and preview. Save or import a contract before importing agent data.

Decision Trace accepts a JSON object with claims and events arrays. Inspect the demo for a template. Use actual full candidate hashes. Claimed status Completed can be supported, contradicted, stale or insufficiently evidenced. Claims never determine verification. No hidden reasoning or automatic agent connection is involved.

## Safety and data

Only use trusted, sanitized developer clones. Never expose the server to a network. The local browser receives selected committed text. Sensitive-name and value filters are incomplete. Manually inspect contracts, IDs and reports before sharing. Rule definitions persist in browser local storage. Claims and events are session-only. Local review summaries persist in ~/.decisiontrace-v1.sqlite3. Review history is client supplied and editable. It is unsuitable as a signed attestation. Close the server and clear site data and the database if you need to erase local records.

## Verify locally

    python -m unittest -v
    node tests.js

Node is optional. The sample page runs the same engine checks. The Python suite builds temporary commits and exercises Flask routes. Use a clean environment. Keep private reports out of source control.

See [implementation and acceptance notes](PLANS.md) and [development evidence](docs/evidence/session.md). GitHub hosts source only. There is no public verification service.
