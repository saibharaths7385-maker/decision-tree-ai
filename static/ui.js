const $ = (q) => document.querySelector(q),
  area = $("section"),
  notice = $("#notice");
const pages = [
  "Overview",
  "Repository Explorer",
  "Requirements",
  "Decision Trace",
  "Verification Studio",
  "Regression & Risk",
  "Benchmark Lab",
  "Evidence Pack",
];
const icons = [
  "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  "M2 6h8l2 2h10v12H2z",
  "M4 3h16v18H4z M8 9l2 2 5-5 M8 16h8",
  "M2 12h5l3-8 4 16 3-8h5",
  "M12 2l9 4v6q0 6-9 10-9-4-9-10V6z M8 12l3 3 5-6",
  "M12 3L2 21h20z M12 9v5 M12 17v1",
  "M4 20v-8 M11 20V4 M18 20V9",
  "M5 2h10l5 5v15H5z M14 2v6h6 M9 12h7 M9 16h7",
];
const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const btn = (label, id, cls = "") =>
  '<button type="button" class="' +
  cls +
  '" data-act="' +
  id +
  '">' +
  label +
  "</button>";
const tag = (s) => '<span class="tag ' + esc(s) + '">' + esc(s) + "</span>";
const box = (s) => '<div class="card pad stack">' + s + "</div>";
const flex = (a, b) => '<div class="flex between">' + a + b + "</div>";
const row = (a, b) => '<div class="row">' + a + b + "</div>";
const opts = (arr, x) =>
  arr
    .map(
      (t) =>
        "<option " + (t === x ? "selected" : "") + ">" + esc(t) + "</option>",
    )
    .join("");
const field = (label, id, x = "") =>
  "<label>" + label + '<input id="' + id + '" value="' + esc(x) + '"></label>';
const text = (label, id, x) =>
  "<label>" +
  label +
  '<textarea id="' +
  id +
  '">' +
  esc(x) +
  "</textarea></label>";
let roots,
  repo,
  c,
  hash,
  commits,
  base,
  candidate,
  historyRows,
  changes,
  preview,
  run,
  log = [],
  page = 0,
  busy = false;
const title = () => (repo === "demo" ? "Orbit / settings" : repo);
const context = () => ({ repo, hash, base, candidate, events: log });
const statuses = ["Verified", "Failed", "Unverified"];
async function api(op, data = {}, download = false) {
  const res = await fetch("/api/v1/" + op, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Launch": $("meta[name=launch]").content,
    },
    body: JSON.stringify({ repo, ...data }),
  });
  if (!res.ok)
    throw Error(
      res.status === 413 ? "Upload exceeds 1 MiB" : (await res.json()).error,
    );
  return download ? res.blob() : res.json();
}
async function task(fn) {
  if (busy) return;
  busy = true;
  document.body.classList.add("busy");
  area.inert = true;
  notice.className = "";
  notice.textContent = "Working…";
  try {
    await fn();
    notice.textContent = "";
  } catch (e) {
    notice.className = "error";
    notice.textContent = e.message;
  } finally {
    busy = false;
    area.inert = false;
    document.body.classList.remove("busy");
  }
}
function reset() {
  preview = run = null;
}
async function openRepo(key) {
  const d = await api("open", { repo: key });
  const before = d.commits[1] || d.commits[0];
  const checked = await api("diff", {
    repo: key,
    hash: d.hash,
    base: before,
    candidate: d.commits[0],
  });
  repo = key;
  c = d.contract;
  hash = d.hash;
  commits = d.commits;
  historyRows = d.history;
  candidate = commits[0];
  base = commits[1] || candidate;
  log = [];
  changes = checked.changes;
  reset();
  run = historyRows.find(
    (r) =>
      r.base === base &&
      r.candidate === candidate &&
      r.hash === hash &&
      !r.agents.length,
  );
}
async function diff() {
  changes = (await api("diff", context())).changes;
}
async function save(contract) {
  const res = await api("save", { contract, hash });
  c = res.contract;
  hash = res.hash;
  reset();
  await diff();
  render(2);
}
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function table() {
  const top = flex(
    "<h2>Requirement results</h2>",
    '<div class="flex"><input type="search" id="search" placeholder="Search results" aria-label="Search results"><select id="filter" aria-label="Filter status">' +
      opts(["All statuses", ...statuses]) +
      "</select></div>",
  );
  return (
    '<div class="card"><div class="pad">' +
    top +
    '</div><summary class="head"><span>ID</span><span>Requirement</span><span>Candidate</span><span>Change</span></summary>' +
    run.rows
      .map((r, i) => {
        const req = c.requirements[i];
        return (
          '<details data-state="' +
          r.status +
          '"><summary><code>' +
          esc(req.id) +
          "</code><b>" +
          esc(req.title) +
          "</b><span>" +
          tag(r.status) +
          '</span><span class="muted">' +
          (r.trend || "—") +
          '</span></summary><div class="detail"><p>' +
          esc(req.description) +
          " · " +
          r.id +
          " · " +
          esc(req.priority || "Normal") +
          " priority</p>" +
          (r.checks
            .map(
              (x) =>
                "<div><b>" +
                x.id +
                " · " +
                x.type +
                "</b> " +
                esc(c.checks[Number(x.id.slice(1)) - 1]?.path) +
                "<br>Baseline " +
                tag(x.base) +
                " " +
                x.baselineReason +
                " → Candidate " +
                tag(x.status) +
                " " +
                x.reason +
                (x.repeat ? " · Exact prior failure" : "") +
                "</div>",
            )
            .join("") || r.reason) +
          "</div></details>"
        );
      })
      .join("") +
    '<p class="pad" hidden id="none">No matching results.</p></div>'
  );
}
function overview() {
  if (!run)
    return (
      box(
        "<h2>Review committed changes</h2><p>" +
          changes.length +
          " changed files · " +
          c.requirements.length +
          " requirements · " +
          c.checks.length +
          ' assertions</p><p>Choose a revision pair, review the contract and approve the checks. Results will appear here.</p><div class="flex">' +
          btn("Explore changes", "p1") +
          btn("Configure requirements", "p2") +
          "</div>",
      ) + files()
    );
  const colors = ["#11ad89", "#ec5c72", "#eda830"];
  const counts = statuses.map(
    (s) => run.rows.filter((r) => r.status === s).length,
  );
  let off = 0;
  const ring = counts
    .map((v, i) => {
      let pct = (v * 100) / run.rows.length;
      let part = pct
        ? '<circle cx="60" cy="60" r="51" pathLength="100" fill="none" stroke="' +
          colors[i] +
          '" stroke-width="11" stroke-dasharray="' +
          (pct > 1 ? pct - 0.7 : pct) +
          ' 100" stroke-dashoffset="' +
          -off +
          '"/>'
        : "";
      off += pct;
      return part;
    })
    .join("");
  const summary =
    '<div class="card pad">' +
    flex("<h2>Verification coverage</h2>", tag(run.gate)) +
    '<div class="split"><div class="ring"><svg viewBox="0 0 120 120">' +
    ring +
    "</svg><div><strong>" +
    Math.round((100 * counts[0]) / run.rows.length) +
    '%</strong><br><small>Verified</small></div></div><div class="legend">' +
    statuses
      .map(
        (s, i) =>
          '<div><svg width="16" height="11"><circle cx="5" cy="6" r="4" fill="' +
          colors[i] +
          '"/></svg>' +
          s +
          "<b>" +
          counts[i] +
          "</b></div>",
      )
      .join("") +
    "</div></div></div>";
  const risks =
    '<div class="card pad">' +
    flex("<h2>Review signals</h2>", btn("Inspect risks →", "p5", "link")) +
    [
      ["Changed files", changes.length],
      ["Regressions", run.rows.filter((x) => x.trend === "Regression").length],
      ["Policy violations", run.risks.length],
      ["Verification time", run.elapsedMs + " ms"],
    ]
      .map(([k, v]) => '<div class="riskline">' + k + "<b>" + v + "</b></div>")
      .join("") +
    "</div>";
  return '<div class="grid">' + summary + risks + "</div>" + table();
}
function files() {
  return (
    '<div class="card"><h2 class="pad">Committed changes · ' +
    changes.length +
    "</h2>" +
    changes
      .map((x, i) =>
        row(
          "<span>" +
            tag(x.kind) +
            " <code>F" +
            (i + 1) +
            " · " +
            esc(x.paths.join(" → ")) +
            "</code></span>",
          x.risk ? tag(x.risk) : "Allowed",
        ),
      )
      .join("") +
    "</div>"
  );
}
function explorer() {
  return (
    box(
      '<h2>Choose revisions</h2><p>Start with python app.py "path to repository" to add a local root. Only committed files are evaluated.</p><label>Repository<select id="root">' +
        opts(roots, repo) +
        '</select></label><div class="fields">' +
        ["Baseline", "Candidate"]
          .map(
            (s, i) =>
              "<label>" +
              s +
              '<select class="mono" id="rev' +
              i +
              '">' +
              opts(commits, i ? candidate : base) +
              "</select></label>",
          )
          .join("") +
        "</div>" +
        btn("Compare revisions", "compare", "primary"),
    ) + files()
  );
}
function requirements() {
  return (
    box(
      flex(
        "<h2>" + esc(c.id) + " · v" + c.revision + "</h2>",
        '<div class="flex">' +
          btn("Import JSON", "import") +
          btn("Export contract", "export") +
          btn("+ Requirement", "edit-1", "primary") +
          "</div>",
      ) +
        '<p>One path per line. End directory prefixes with /. Empty allow list blocks all changes.</p><div class="fields">' +
        text("Allowed paths", "allow", c.allow.join("\n")) +
        text("Prohibited paths", "deny", c.deny.join("\n")) +
        "</div>" +
        btn("Save policy", "policy"),
    ) +
    '<div class="card">' +
    c.requirements
      .map((r, i) =>
        row(
          "<div><code>" +
            esc(r.id) +
            "</code> · " +
            esc(r.title) +
            "<p>" +
            r.checkIds.length +
            " checks · " +
            esc(r.priority || "Normal") +
            "</p></div>",
          '<div class="flex">' +
            btn("Edit", "edit" + i) +
            btn("Delete", "del" + i) +
            "</div>",
        ),
      )
      .join("") +
    "</div>"
  );
}
const types = [
  "fileExists",
  "fileAbsent",
  "textContains",
  "textAbsent",
  "jsonExists",
  "jsonEquals",
  "unchanged",
  "scope",
];
function edit(i) {
  const r = c.requirements[i] || { id: "REQ-" + Date.now(), checkIds: [] };
  area.innerHTML =
    "<h1>Requirement editor</h1>" +
    box(
      field("Identifier", "rid", r.id) +
        field("Title", "name", r.title) +
        field("Description", "description", r.description) +
        '<label>Priority<select id="priority">' +
        opts(["High", "Normal", "Low"], r.priority || "Normal") +
        "</select></label>" +
        text(
          "Grouped assertions · JSON array",
          "rules",
          JSON.stringify(
            c.checks.filter((x) => r.checkIds.includes(x.id)),
            null,
            2,
          ),
        ) +
        '<h2>Add an assertion</h2><label>Type<select id="kind">' +
        opts(types) +
        '</select></label><div id="params"></div>' +
        btn("Append to group", "append") +
        '<p>Append each check before saving. An empty group stays Unverified.</p><div class="flex">' +
        btn("Save requirement", "store" + i, "primary") +
        btn("Cancel", "p2") +
        "</div>",
    );
  $("#kind").onchange = params;
  params();
}
function params() {
  const t = $("#kind").value;
  $("#params").innerHTML =
    (t === "scope" ? "" : field("Relative file path", "path")) +
    (t.startsWith("json")
      ? field("JSON pointer, e.g. /app/theme", "pointer")
      : "") +
    (t === "jsonEquals"
      ? field('JSON scalar, e.g. "dark", false, 0 or null', "value")
      : "") +
    (t.startsWith("text") ? field("Exact text", "literal") : "");
}
function trace() {
  return (
    box(
      "<h2>Imported observations · advisory only</h2><p>Upload a JSON array. Supplied explanations are unverified. Events stay in this session.</p>" +
        btn("Import events", "events"),
    ) +
    log
      .map((e) => {
        const links =
          e.commit === candidate
            ? (e.requirementIds || []).filter((k) =>
                c.requirements.some((r) => r.id === k),
              )
            : [];
        const hints = e.file
          ? c.checks.filter((a) => a.path === e.file).map((a) => a.id)
          : [];
        return box(
          "<code>" +
            esc(e.timestamp) +
            " · " +
            esc(e.id) +
            "</code><h2>" +
            esc(e.action) +
            "</h2><p>" +
            esc(
              [e.source, e.agent, e.model, e.effort, e.file]
                .filter(Boolean)
                .join(" · "),
            ) +
            "</p>" +
            esc(e.explanation) +
            "<p>Reported links: " +
            esc(links.join(", ") || "Unavailable") +
            " · Inferred by path: " +
            esc(hints.join(", ") || "None") +
            "</p>",
        );
      })
      .join("")
  );
}
function studio() {
  return (
    box(
      "<h2>Review before execution</h2><p>" +
        c.checks.length +
        " assertions · " +
        changes.filter((x) => x.risk).length +
        " policy violations · " +
        log.length +
        " advisory events</p><code>" +
        hash +
        "</code><p>Read committed objects only. Approval expires in five minutes.</p>" +
        (preview
          ? btn("Approve & run", "run", "primary")
          : btn("Preview verification", "preview", "primary")) +
        '<details><summary class="contract">Full verification contract</summary><pre>' +
        esc(JSON.stringify(c, null, 2)) +
        "</pre></details>",
    ) +
    '<div class="card"><h2 class="pad">Planned checks</h2>' +
    c.requirements
      .map((r) =>
        row(
          "<div><b>" + esc(r.title) + "</b><p>" + esc(r.id) + "</p></div>",
          "<code>" +
            esc(
              c.checks
                .filter((a) => r.checkIds.includes(a.id))
                .map((a) =>
                  [a.type, a.path, a.pointer].filter(Boolean).join(" "),
                )
                .join(", ") || "No mapped check",
            ) +
            "</code>",
        ),
      )
      .join("") +
    "</div>" +
    files()
  );
}
function risks() {
  return (
    (run
      ? box(
          "<h2>Baseline comparison</h2>" +
            run.rows
              .map((r, i) =>
                flex(
                  esc(c.requirements[i].title),
                  tag(r.trend || "No classification") +
                    (r.checks.some((x) => x.repeat) ? " · Exact repeat" : ""),
                ),
              )
              .join(""),
        )
      : "<p>No current run. File policy only.</p>") + files()
  );
}
function evidence() {
  return (
    box(
      "<h2>Completed reviews</h2><p>Most recent ten runs. Exports use aliases and omit file contents, paths and free text.</p>",
    ) +
    historyRows
      .map((r, i) =>
        box(
          flex(
            "<b>" + esc(r.utc) + " · " + r.gate + "</b>",
            '<div class="flex">' +
              btn("JSON", "json" + i) +
              btn("Markdown", "md" + i) +
              "</div>",
          ) +
            "<code>" +
            r.base.slice(0, 8) +
            " → " +
            r.candidate.slice(0, 8) +
            " · " +
            r.id +
            "</code>",
        ),
      )
      .join("")
  );
}
function render(n = page) {
  page = n;
  document
    .querySelectorAll("nav button")
    .forEach((b, i) => b.classList.toggle("active", i === page));
  $("#context").innerHTML =
    "<b>" +
    esc(title()) +
    "</b>" +
    (repo === "demo" ? '<span class="tag demo">DEMO FIXTURE</span>' : "") +
    "<code>" +
    base.slice(0, 8) +
    " → " +
    candidate.slice(0, 8) +
    "</code>";
  area.innerHTML =
    flex(
      "<div><h1>" +
        pages[n] +
        "</h1><p>" +
        (run
          ? "Run " +
            run.id.slice(0, 8) +
            " · " +
            new Date(run.utc).toLocaleString()
          : "Committed snapshots · " +
            c.requirements.length +
            " requirements") +
        "</p></div>",
      n === 0
        ? '<div class="flex">' +
            (run ? btn("Evidence pack", "p7") : "") +
            btn("▷ &nbsp; Preview verification", "preview", "primary") +
            "</div>"
        : "",
    ) +
    [
      overview,
      explorer,
      requirements,
      trace,
      studio,
      risks,
      () =>
        box(
          "<h2>Benchmark Laboratory · pending</h2><p>Three-arm benchmarking is unavailable in this build. Demo reviews are excluded from benchmark results.</p>",
        ),
      evidence,
    ][n]();
  if ($("#filter"))
    $("#filter").onchange = $("#search").oninput = () => {
      let shown = 0;
      for (const el of document.querySelectorAll("details")) {
        el.hidden =
          !el.textContent
            .toLowerCase()
            .includes($("#search").value.toLowerCase()) ||
          ($("#filter").selectedIndex &&
            el.dataset.state !== $("#filter").value);
        if (!el.hidden) shown++;
      }
      $("#none").hidden = shown > 0;
    };
  if ($("#root"))
    $("#root").onchange = () =>
      task(async () => {
        try {
          await openRepo($("#root").value);
        } catch (e) {
          $("#root").value = repo;
          throw e;
        }
        render();
      });
  window.scrollTo(0, 0);
}
function upload(kind) {
  const f = document.createElement("input");
  f.type = "file";
  f.accept = ".json";
  f.onchange = () =>
    task(async () => {
      if (f.files[0].size > 1048576) throw Error("Choose JSON under 1 MiB");
      const raw = await f.files[0].text();
      if (kind === "import") {
        if (confirm("Replace the current contract?")) await save(raw);
      } else {
        log = (await api("events", { raw })).events;
        reset();
        render(3);
      }
    });
  f.click();
}
const val = (id) => $("#" + id).value;
async function act(k) {
  const i = Number(k.match(/-?\d+$/)?.[0]);
  if (/^p\d/.test(k)) {
    render(i);
    return;
  }
  if (k === "compare") {
    const a = val("rev0"),
      b = val("rev1");
    changes = (await api("diff", { ...context(), base: a, candidate: b }))
      .changes;
    base = a;
    candidate = b;
    reset();
    render();
  } else if (k === "preview") {
    preview = await api("preview", context());
    changes = preview.changes;
    render(4);
  } else if (k === "run") {
    const approval = preview.approval;
    preview = null;
    render(4);
    run = await api("run", { ...context(), approval, approved: true });
    historyRows = [run, ...historyRows].slice(0, 10);
    render(0);
  } else if (k === "export")
    download(new Blob([JSON.stringify(c, null, 2)]), "contract.json");
  else if (k === "events" || k === "import") upload(k);
  else if (k.startsWith("edit")) edit(i);
  else if (k === "append") {
    const a = { id: "C" + Date.now(), type: val("kind") };
    for (const key of ["path", "pointer", "literal", "value"])
      if ($("#" + key))
        a[key] = key === "value" ? JSON.parse(val(key)) : val(key);
    $("#rules").value = JSON.stringify(
      [...JSON.parse(val("rules")), a],
      null,
      2,
    );
  } else if (k.startsWith("store") || k.startsWith("del")) {
    const d = structuredClone(c),
      r = d.requirements[i];
    if (k.startsWith("del") && !confirm("Delete this requirement?")) return;
    if (r)
      d.checks = d.checks.filter(
        (a) =>
          !r.checkIds.includes(a.id) ||
          d.requirements.some((q) => q !== r && q.checkIds.includes(a.id)),
      );
    if (k.startsWith("del")) {
      d.requirements.splice(i, 1);
      if (!d.requirements.length) {
        await api("clear", { hash });
        await openRepo(repo);
        render(2);
        return;
      }
    } else {
      const checks = JSON.parse(val("rules"));
      d.requirements[i < 0 ? d.requirements.length : i] = {
        id: val("rid"),
        title: val("name"),
        priority: val("priority"),
        description: val("description"),
        checkIds: checks.map((x) => x.id),
      };
      if (new Set(checks.map((a) => a.id)).size !== checks.length)
        throw Error("Duplicate check ID");
      for (const a of checks) {
        const shared = d.checks.find((x) => x.id === a.id);
        if (shared && JSON.stringify(shared) !== JSON.stringify(a))
          throw Error("Use a new ID for a changed shared check");
        if (!shared) d.checks.push(a);
      }
    }
    await save(d);
  } else if (k === "policy") {
    const paths = (id) =>
      val(id)
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean);
    await save({ ...c, allow: paths("allow"), deny: paths("deny") });
  } else {
    const format = k.startsWith("md") ? "md" : "json";
    download(
      await api("report", { id: historyRows[i].id, format }, true),
      "decisiontrace." + format,
    );
  }
}
$("nav").innerHTML = pages
  .map(
    (s, i) =>
      (({ 0: "Workspace", 4: "Verification", 6: "Results" })[i]
        ? "<small>" +
          { 0: "Workspace", 4: "Verification", 6: "Results" }[i] +
          "</small>"
        : "") +
      btn(
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="' +
          icons[i] +
          '"/></svg>' +
          s,
        "p" + i,
      ),
  )
  .join("");
$("#theme").onclick = () => document.body.classList.toggle("dark");
$("#menu").onclick = () => document.body.classList.toggle("collapsed");
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  if (innerWidth <= 800) document.body.classList.remove("collapsed");
  task(() => act(b.dataset.act));
});
task(async () => {
  roots = (await api("roots")).roots;
  try {
    await openRepo(roots[0]);
  } catch (error) {
    if (roots.length === 1) throw error;
    await openRepo("demo");
    render(1);
    throw error;
  }
  render();
});
