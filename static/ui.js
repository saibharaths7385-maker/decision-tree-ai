import {comparable,comparison,brief,standalone,handoff} from "./review.js";
import {setup, translate, statusText, phrase} from "./preferences.js";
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
  "Benchmark Laboratory",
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
  (({preview:translate(26),run:translate(27),unsafe:"A · "+translate(28),corrected:"B · "+translate(29),audit:label.startsWith("Review supplied")?translate(30):label})[id] || label) +
  "</button>";
const tag = (s) => '<span class="tag ' + esc(s) + '">' + esc(statusText(s)) + "</span>";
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
const context = () => ({ repo, hash, base, candidate, events: log, claims });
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
  guided = d.guided;
  const before = guided ? d.commits[2] : d.commits[1] || d.commits[0];
  const selected = guided ? d.commits[1] : d.commits[0];
  const checked = await api("diff", {
    repo: key,
    hash: d.hash,
    base: before,
    candidate: selected,
  });
  repo = key;
  c = d.contract;
  hash = d.hash;
  commits = d.commits;
  historyRows = d.history;
  candidate = selected;
  base = before;
  log = d.events;
  demoEvents = false;
  demoInputs();
  changes = checked.changes;
  reset();
}
async function diff() {
  changes = (await api("diff", context())).changes;
}
async function save(contract) {
  const res = await api("save", { contract, hash });
  c = res.contract;
  claims = claims.filter((x) =>
    c.requirements.some((q) => q.id === x.requirementId),
  );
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

let guided = false,
  claims = [],
  lab = null,
  graphIndex = 0,
  claimSource = "Imported",
  demoEvents = false;
const count = (r, s) => r.rows.filter((x) => x.status === s).length;
const short = (x) =>
  '<code title="' + esc(x) + '">' + esc(x?.slice(0, 8)) + "</code>";
const names = [
  "Supported claim",
  "Contradicted claim",
  "Insufficient evidence",
  "Stale claim",
  "Unsupported claim format",
];
const auditCount = (s) =>
  run?.rows.filter((r) => r.audit?.result === s).length || 0;
const actions = [
  "Keep supporting evidence",
  "Review the failed check and revise the claim",
  "Supply missing evidence and rerun",
  "Request a claim for this candidate",
  "Use Completed with a full commit hash",
];
const group = (...buttons) =>
  '<div class="flex">' + buttons.join("") + "</div>";
const requirementOptions = (i) =>
  c.requirements
    .map(
      (r, n) =>
        `<option value="${n}" ${i === n ? "selected" : ""}>${esc(r.id)} · ${esc(r.title)}</option>`,
    )
    .join("");
function demoInputs() {
  claims = [];
  claimSource = "Imported";
  if (!guided || !commits.slice(0, 2).includes(candidate)) return;
  claimSource = "Synthetic fixture";
  claims = c.requirements
    .filter((r) => ["REQ-01", "REQ-02", "REQ-05", "REQ-04"].includes(r.id))
    .map((r) => ({
      requirementId: r.id,
      claimedStatus: "Completed",
      candidateRevision: candidate,
      source: "agent",
      explanation: "Fixture submission marks this requirement complete.",
    }));
  if (demoEvents || !log.length) {
    demoEvents = true;
    log = ["settings.json", "health.json"].map((file, i) => ({
      id: "Event" + (i + 1),
      source: "agent",
      timestamp: "2026-01-01T10:0" + i + ":00Z",
      action: "edit",
      commit: candidate,
      file,
      requirementIds: [i ? "REQ-05" : "REQ-02"],
      explanation: i
        ? "Updated the health record."
        : "Changed the theme and access settings.",
    }));
  }
}
function guidedBar() {
  if (!guided) return "";
  return `<div class="guide flex between"><div class="flex"><small>DEMO</small>${btn("A · Unsafe", "unsafe", candidate === commits[1] ? "chosen" : "")}${btn("B · Corrected", "corrected", candidate === commits[0] ? "chosen" : "")}</div>${btn("Review supplied claims →", "audit", "link")}</div>`;
}
function previousIndex(i) {
  return historyRows.findIndex((r,j)=>j>i && comparable(r,historyRows[i]));
}
function coach(){
  if(!guided)return "";
  const unsafe=candidate===commits[1];
  if(!unsafe && candidate!==commits[0])return "";
  const pair=run && historyRows.findIndex(r=>comparable(r,run)&&r.candidate===commits[1]);
  const [step,title,action,key]=!run
    ? unsafe ? [1,phrase(1),phrase(2),"audit"]
             : [3,phrase(5),phrase(6),"preview"]
    : unsafe ? [2,phrase(3),phrase(4),"corrected"]
             : pair>=0 ? [4,phrase(7),phrase(8),"pair"+pair]
                       : [1,"Verify the unsafe change to establish a comparison.","Select unsafe","unsafe"];
  return '<div class="guide-next flex between"><div><small>'+phrase(0)+' · '+step+' / 4</small><p>'+title+'</p></div>'+btn(action,"tour"+key)+'</div>';
}
function compareView(i=0,j=previousIndex(i)){
  const latest=historyRows[i],earlier=historyRows[j];
  const options=n=>historyRows.map((r,index)=>
    '<option value="'+index+'" '+(index===n?"selected":"")+'>'+esc(r.utc.slice(0,19)+" · "+r.candidate.slice(0,8)+" · "+r.gate+" · "+r.id.slice(0,5))+'</option>').join("");
  const valid=comparable(earlier,latest);
  area.innerHTML=flex("<h1>Compare reviews</h1>",btn("Evidence pack","p7"))+
    box('<div class="proof-pair"><label>Before<select id="older">'+options(j)+'</select></label><label>After<select id="newer">'+options(i)+'</select></label></div>'+
    (valid?group(btn(phrase(16),"brief"+i,"primary"),btn(phrase(17),"onlyChanges"))+
       comparison(earlier,latest):"<p role='status'>Choose two distinct reviews with the same repository, baseline and contract. A rule change requires a fresh review of both commits.</p>"));
  $("#older").onchange=$("#newer").onchange=()=>compareView(Number(val("newer")),Number(val("older")));
  if(valid)$("#older").dataset.pair=String(j);
  scrollTo(0,0);
}
let printing;
function showBrief(i){
  const current=historyRows[i],prior=historyRows[$("#older")?.dataset.pair];
  printing={current,prior};
  area.innerHTML=flex(btn("Evidence pack","p7"),group(btn("Print / Save PDF","printNow","primary"),btn("Offline HTML","standalone"),btn("PR checklist","handoff")))+brief(current,prior);
  scrollTo(0,0);
}

function historyBlock(){
  if(!historyRows.length)return "";
  return box(flex("<h2>"+phrase(9)+"</h2>",btn("Compare & export","p7","link"))+
    "<p>Last ten local decisions, newest first. Each bar shows the share verified on that run. Rules and baselines may differ.</p>"+
    historyRows.map((r,i)=>{
      const passed=count(r,"Verified"), total=r.rows.length;
      const replayable=r.hash===hash && r.repository===repo;
      return '<div class="timeline-entry">'+group(short(r.candidate),tag(r.gate),esc(new Date(r.utc).toLocaleString()))+
        '<div><meter aria-label="Verified requirements" value="'+passed+'" max="'+Math.max(1,total)+'"></meter> '+
        passed+'/'+total+' verified · '+r.risks.length+' policy findings</div>'+
        group(btn("Brief","brief"+i),replayable?btn(phrase(10),"replay"+i):"<small>Contract changed</small>")+'</div>';
    }).join(""));
}
function intake(){
  return box('<details><summary class="contract">'+phrase(11)+'</summary>'+
    '<p>One statement per line. Use paths without spaces. Keep credentials out. This parser requires exact English patterns.</p>'+
    '<pre>guide.md must exist\ndebug.log must be absent\nLICENSE must remain unchanged\nREADME.md must contain "Setup"\nREADME.md must not contain "TODO"\nsettings.json /login must exist\nsettings.json /debug must equal false</pre>'+
    '<label>Acceptance statements<textarea id="statements" maxlength="4096" rows="4"></textarea></label>'+
    btn(phrase(12),"draft","primary")+'<div id="draftPreview" aria-live="polite"></div></details>');
}
let proposal=null;
async function draftChecks(){
  const input=$("#statements"), output=$("#draftPreview");
  output.replaceChildren();
  proposal=null;
  const raw=input.value;
  const d=await api("draft",{hash,text:raw});
  if(input.value!==raw)return;
  proposal={raw,hash,repo,contract:d.contract};
  input.oninput=()=>{proposal=null;output.replaceChildren()};
  output.innerHTML="<h3>Review proposed assertions</h3><pre>"+
    esc(JSON.stringify(d.contract.checks.slice(c.checks.length),null,2))+
    "</pre><p>Existing rules and file permissions are preserved. Saving invalidates any pending approval.</p>"+
    btn(phrase(13),"acceptDraft","primary");
}
function blockers(){
  if(!run || run.gate==="Approved")return "";
  const groups=new Map();
  for(const [i,r] of run.rows.entries()){
    if(r.status==="Verified")continue;
    const failed=r.checks.filter(x=>x.status!=="Verified");
    for(const x of failed.length?failed:[{reason:"No mapped assertion",next:"Add a check in Requirements."}]){
      const label=x.reason;
      if(!groups.has(label))groups.set(label,new Map());
      groups.get(label).set(i,x.next||"Inspect the evidence graph.");
    }
  }
  return box("<h2>"+phrase(14)+"</h2>"+
    (run.risks.length?group(btn("Inspect file policy","p5"),esc([...new Set(run.risks.map(x=>x.reason))].join(", "))):"")+
    [...groups].map(([reason,items])=>'<details><summary>'+esc(reason)+' · '+items.size+'</summary>'+
      [...items].map(([i,next])=>flex(btn(esc(c.requirements[i].id)+" →","graph"+i),esc(next))).join("")+'</details>').join(""));
}
function signals() {
  if (!run)
    return box(
      "<h2>Every AI Decision Must Be Accountable.</h2><p>Check supplied claims against Git evidence. Preview the rules, approve a review, then inspect the evidence behind each result.</p>",
    );
  const bad = run.rows.findIndex((r) => r.trend === "Regression");
  const focus =
    bad >= 0
      ? bad
      : Math.max(
          0,
          run.rows.findIndex((r) => r.status !== "Verified"),
        );
  const fail = count(run, "Failed"),
    missing = count(run, "Unverified");
  return `<div class="verdict ${run.gate}">${flex("<div><b>" + (run.gate === "Blocked" ? "Approval blocked" : "All required checks passed") + "</b><div>" + fail + " failed · " + missing + " unverified · " + run.risks.length + " policy violation(s)" + (run.risks.length ? " · " + run.risks[0].reason : "") + "</div></div>", group(btn("Evidence graph", "graph" + focus), btn("Claim audit · " + auditCount(names[1]) + " contradicted", "audit")))}</div>`;
}
function graph(i) {
  graphIndex = i;
  const r = run.rows[i],
    req = c.requirements[i];
  const node = (label, body) =>
    `<li><small>${label}</small><div>${body}</div></li>`;
  const control = flex(
    "<h1>Requirement Evidence Graph</h1>",
    btn("Back to overview", "p0"),
  );
  const explicit = (r.explicit || []).join(", ") || "Unavailable";
  const content = r.checks
    .map((x) => {
      const a = c.checks[Number(x.id.slice(1)) - 1];
      const linked = run.risks
        .filter((y) => x.files?.includes(y.file))
        .map((y) => y.reason);
      const expected =
        a.type === "jsonEquals"
          ? typeof a.value === "boolean" || a.value === null
            ? String(a.value)
            : "approved " + typeof a.value + " value"
          : a.type;
      return `<ol class="flow">
 ${node("01 · Requirement", esc(req.title) + " " + tag(req.priority || "Normal"))}
 ${node("02 · Explicit assertion", esc(a.id + " · " + a.type) + "<p>Expected " + esc(expected) + "</p>")}
 ${node("03 · Files & observations", "<code>" + esc(a.path || "Change set") + " " + esc(a.pointer || "") + "</code><p>Reported events " + explicit + " · Inferred by path " + (x.inferred?.join(", ") || "None") + "</p>")}
 ${node("04 · Baseline " + base.slice(0, 8), tag(x.base) + " " + x.baselineReason)}
 ${node("05 · Candidate " + candidate.slice(0, 8), tag(x.status) + " " + x.reason + ("observed" in x ? "<p>Observed " + esc(x.observed) + "</p>" : ""))}
 ${node("06 · Requirement outcome", tag(r.status) + " " + (r.trend || "No transition classified") + " " + linked.join(", ") + "<p>" + esc(x.next) + "</p>")}
 </ol>`;
    })
    .join("");
  area.innerHTML =
    control +
    box(
      '<label>Requirement<select id="pick">' +
        requirementOptions(i) +
        "</select></label>" +
        group(
          btn("View actions", "p3"),
          btn("Inspect risks", "p5"),
          btn("Claim audit", "audit"),
        ) +
        (content ||
          "<p>Unverified · No mapped assertions. Add a check in Requirements.</p>"),
    );
  $("#pick").onchange = () => graph(+val("pick"));
  scrollTo(0, 0);
}
function auditView() {
  area.innerHTML =
    flex("<h1>Completion Claim Audit</h1>", btn("Back to overview", "p0")) +
    box(
      flex(
        "<h2>" + claims.length + " supplied · " + esc(claimSource) + "</h2>",
        group(
          btn("Import claims", "claims"),
          btn("Preview verification", "preview", "primary"),
        ),
      ) +
        "<p>Claims are advisory. Import an array with one claim per requirement. No intent is inferred.</p>" +
        (run
          ? group(...names.map((n, i) => tag(n + " · " + auditCount(n))))
          : "<p>Awaiting independent review</p>"),
    ) +
    '<div class="card">' +
    c.requirements
      .map((q, i) => {
        const item = claims.find((x) => x.requirementId === q.id),
          r = run?.rows[i],
          s = r?.audit?.result;
        return row(
          "<div><code>" +
            esc(q.id) +
            "</code> · <b>" +
            esc(q.title) +
            "</b><p>" +
            (item
              ? esc(item.source + " · " + item.claimedStatus) +
                " " +
                short(item.candidateRevision) +
                " " +
                esc(item.explanation)
              : "No claim supplied") +
            "</p><p>" +
            esc(r?.checks.map((x) => x.reason).join(" · ")) +
            " " +
            (actions[names.indexOf(s)] || "") +
            "</p></div>",
          group(
            r ? tag(r.status) : "",
            tag(s || "Pending"),
            r ? btn("Evidence", "graph" + i) : "",
          ),
        );
      })
      .join("") +
    "</div>";
  scrollTo(0, 0);
}
const searchBar = (placeholder) =>
  '<input type="search" id="query" placeholder="' +
  placeholder +
  '" aria-label="' +
  placeholder +
  '">';
function filters() {
  if (!$("#query")) return;
  const refresh = () => {
    let visible = 0;
    for (const el of document.querySelectorAll("[data-filter]")) {
      el.hidden =
        !el.textContent.toLowerCase().includes(val("query").toLowerCase()) ||
        !!(
          $("#category")?.selectedIndex && el.dataset.filter !== val("category")
        );
      if (!el.hidden) visible++;
    }
    $("#zero").hidden = !!visible;
  };
  $("#query").oninput = refresh;
  if ($("#category")) $("#category").onchange = refresh;
  refresh();
}
const zero = '<p id="zero" class="pad" hidden>No matching records.</p>';
function filePanel() {
  const kinds = {
    A: "Added",
    M: "Modified",
    D: "Deleted",
    R: "Renamed",
    T: "Type change",
  };
  return (
    '<div class="card"><div class="pad">' +
    flex(
      "<h2>Changes · " + changes.length + "</h2>",
      group(
        searchBar("Search paths"),
        '<select aria-label="Change type" id="category">' +
          opts(["All types", ...Object.values(kinds)]) +
          "</select>",
      ),
    ) +
    "<p>" +
    Object.entries(kinds)
      .map(([k, n]) => n + " " + changes.filter((m) => m.kind === k).length)
      .join(" · ") +
    "</p></div>" +
    changes
      .map((m, i) => {
        const keys = c.checks
          .filter((a) => m.paths.includes(a.path))
          .map((a) => a.id);
        const req = c.requirements
          .filter((r) => r.checkIds.some((k) => keys.includes(k)))
          .map((r) => r.id);
        return `<div data-filter="${kinds[m.kind]}">${row("<div>" + tag(kinds[m.kind]) + " <code>F" + (i + 1) + " · " + esc(m.paths.join(" → ")) + "</code><p>Mapped " + esc(req.join(", ") || "None") + "</p></div>", m.risk ? tag(m.risk) : "Allowed")}</div>`;
      })
      .join("") +
    zero +
    "</div>"
  );
}
function observations() {
  return (
    box(
      flex(
        "<h2>Observable events · " +
          (demoEvents ? "Synthetic fixture" : "Imported") +
          "</h2>",
        group(
          btn("Import events", "events"),
          btn("Clear events", "forget"),
          btn("Claim audit", "audit", "primary"),
        ),
      ) +
        "<p>Advisory only. Search by ID, requirement, revision, date or action.</p>" +
        group(
          searchBar("Search timeline"),
          '<select id="category" aria-label="Source">' +
            opts(["Any source", "agent", "tool", "user"]) +
            "</select>",
        ),
    ) +
    log
      .map((e, i) => {
        const match = e.commit === candidate;
        const direct = match
          ? (e.requirementIds || []).filter((id) =>
              c.requirements.some((r) => r.id === id),
            )
          : [];
        const inferred =
          match && e.file
            ? c.checks.filter((a) => a.path === e.file).map((a) => a.id)
            : [];
        return `<div data-filter="${e.source}" class="card pad event"><code>E${i + 1} · ${esc(e.id)} · ${esc(e.timestamp)}</code><h2>${esc(e.action)} ${tag(e.source)}</h2><p>${esc([e.agent, e.model, e.effort].filter(Boolean).join(" · ") || "Unknown agent metadata")} · ${esc(e.file || "File unavailable")}</p><code>${esc(e.commit || "Revision unavailable")}</code><p>Supplied explanation · ${esc(e.explanation || "Unavailable")}</p>Reported · ${esc(direct.join(", ") || "Unavailable")} &nbsp; Inferred by file · ${esc(inferred.join(", ") || "None")}</div>`;
      })
      .join("") +
    zero
  );
}
function riskPanel() {
  let list = changes
    .map((m, i) =>
      m.risk
        ? [
            "High",
            "F" + (i + 1) + " · " + m.risk,
            esc(m.paths.join(" → ")),
            btn("Explorer", "p1"),
          ]
        : null,
    )
    .filter(Boolean);
  run?.rows.forEach((r, i) => {
    if (!r.trend && r.status === "Verified") return;
    const repeats = r.checks
      .filter((x) => x.repeat)
      .map(
        (x) =>
          "Exact repeat " +
          x.id +
          " · " +
          x.occurrences +
          " recorded since " +
          x.first +
          " · latest " +
          x.last,
      );
    list.push([
      r.status === "Failed"
        ? "High"
        : r.status === "Unverified"
          ? "Review"
          : "Resolved",
      esc(c.requirements[i].title) + " · " + (r.trend || r.status),
      r.base +
        " → " +
        r.status +
        " · " +
        (r.checks.map((x) => x.reason).join(", ") || r.reason) +
        " " +
        repeats.join(" "),
      btn("Graph", "graph" + i),
    ]);
  });
  return (
    box(
      flex(
        "<h2>Review findings</h2>",
        group(
          searchBar("Search findings"),
          '<select aria-label="Severity" id="category">' +
            opts(["All severities", "High", "Review", "Resolved"]) +
            "</select>",
        ),
      ) +
        "<p>High for failed checks or policy violations. Review for incomplete evidence. " +
        (run ? "" : "Run verification to compare requirements.") +
        "</p>",
    ) +
    '<div class="card">' +
    list
      .map(
        ([s, t, m, b]) =>
          '<div data-filter="' +
          s +
          '">' +
          row("<div>" + tag(s) + " <b>" + t + "</b><p>" + m + "</p></div>", b) +
          "</div>",
      )
      .join("") +
    zero +
    "</div>"
  );
}
function laboratory() {
  const pct = (v) => (v == null ? "Unavailable" : v + "%");
  const mem = (v) => (v ? (v / 1048576).toFixed(1) + " MiB" : "Unavailable");
  return (
    box(
      flex(
        "<h2>Isolated synthetic Git suite</h2>",
        group(
          btn("Settings · 48 trials", "campaign", "primary"),
          btn("Release · 48 trials", "release"),
        ),
      ) +
        "<p>Each suite contains eight cases · three workflows · two passes in reverse order. Release adds notes, artifact, license and scope checks. Download results before starting another run. Hand-selected rules can explain differences. The matched control may tie. No general productivity conclusion.</p>",
    ) +
    (!lab
      ? box("No measured trials yet. Start a run to compare workflows.")
      : '<div class="arms">' +
        lab.summary
          .map(
            (s) =>
              `<article class="card pad"><h2>${s.arm}</h2><strong>${pct(s.accuracy)}</strong> accuracy<progress aria-label="Accuracy" max="100" value="${s.accuracy}"></progress>${[
                ["False approvals", pct(s.falseApproval)],
                ["False blocks", pct(s.falseBlock)],
                ["Precision", pct(s.precision)],
                ["Recall", pct(s.recall)],
                ["Median", s.medianMs + " ms"],
                ["Peak RSS", mem(s.peakBytes)],
                ["Disagreements", s.disagreements],
                ["Errors", s.errors],
              ]
                .map(([k, v]) => flex(k, "<b>" + v + "</b>"))
                .join("")}</article>`,
          )
          .join("") +
        "</div>" +
        box(
          flex(
            "<h2>" +
              esc(lab.suite || "settings") +
              " · " +
              lab.rows.length +
              " trials · " +
              esc(lab.utc) +
              "</h2>",
            group(btn("JSON", "labjson"), btn("CSV", "labcsv")),
          ) +
            "<p>" +
            esc(lab.limitations) +
            " Errors count as blocks. JSON includes per-repeat and error-excluded metrics.</p>",
        ) +
        '<div class="card">' +
        lab.rows
          .map((r) =>
            row(
              "<div><b>" +
                esc(r.case) +
                "</b> · Pass " +
                r.repeat +
                " · " +
                r.arm +
                "<p>" +
                short(r.candidate) +
                " Expected " +
                (r.expected ? "approval" : "block") +
                " · " +
                r.reason +
                "</p></div>",
              group(
                r.elapsedMs + " ms",
                tag(r.approved ? "Approved" : "Blocked"),
              ),
            ),
          )
          .join("") +
        "</div>")
  );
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
          btn("Evidence graph", "graph" + i) +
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
          statusText(s) +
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
const files = filePanel;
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
  return (intake() +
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
        '<h2>Assertion group</h2><div id="group"></div><details><summary class="contract">Advanced JSON</summary>' +
        text(
          "JSON array",
          "rules",
          JSON.stringify(
            c.checks.filter((x) => r.checkIds.includes(x.id)),
            null,
            2,
          ),
        ) +
        '</details><h2>Add an assertion</h2><label>Type<select id="kind">' +
        types
          .map(
            (t, i) =>
              '<option value="' +
              t +
              '">' +
              [
                "Required file",
                "Prohibited file",
                "Required text",
                "Prohibited text",
                "Required configuration field",
                "JSON field value",
                "Protected file · unchanged",
                "Modification scope",
              ][i] +
              "</option>",
          )
          .join("") +
        '</select></label><div id="params"></div>' +
        btn("Append to group", "append") +
        '<p>Append each check before saving. An empty group stays Unverified.</p><div class="flex">' +
        btn("Save requirement", "store" + i, "primary") +
        btn("Cancel", "p2") +
        "</div>",
    );
  $("#kind").onchange = params;
  $("#rules").onchange = () => task(showRules);
  showRules();
  scrollTo(0, 0);
  params();
}
function showRules() {
  const list = JSON.parse(val("rules"));
  $("#group").innerHTML =
    list
      .map((a, i) =>
        row(
          "<code>" +
            esc([a.id, a.type, a.path, a.pointer].join(" ")) +
            "</code>",
          btn("Remove", "removeRule" + i),
        ),
      )
      .join("") || tag("Unmapped");
}
function params() {
  const t = $("#kind").value;
  $("#params").innerHTML =
    (t === "scope" ? "" : field("Relative file path", "path")) +
    (t.startsWith("json")
      ? field("JSON pointer, e.g. /app/theme", "pointer")
      : "") +
    (t === "jsonEquals"
      ? '<label>Value type<select id="scalar">' +
        opts(["Text", "Number", "True", "False", "Null"]) +
        "</select></label>" +
        field("Expected value", "value")
      : "") +
    (t.startsWith("text") ? field("Exact text", "literal") : "");
  if ($("#scalar"))
    $("#scalar").onchange = () =>
      ($("#value").parentElement.hidden = $("#scalar").selectedIndex > 1);
}
const trace = observations;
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
const risks = riskPanel;
function evidence() {
  return (
    box(
      (historyRows.length>1 ? btn(phrase(15),"side","primary") : "") + btn("Benchmark exports", "p6", "link") +
        "<h2>Completed reviews</h2><p>Application evidence only. Development logs live in docs/evidence. Most recent ten runs. Exports use aliases and omit file contents, paths and free text.</p>",
    ) +
    historyRows
      .map((r, i) =>
        box(
          flex(
            "<b>" + esc(r.utc) + " · " + r.gate + "</b>",
            '<div class="flex">' +
              btn(phrase(16), "brief" + i) + btn("Check JSON", "match" + i) + btn("JSON", "json" + i) +
              btn("Markdown", "md" + i) +
              btn("ZIP", "zip" + i) +
              "</div>",
          ) +
            "<code>" +
            r.base.slice(0, 8) +
            " → " +
            r.candidate.slice(0, 8) +
            " · " +
            r.id +
            '</code><details><summary class="contract">Preview sanitized report</summary><pre>' +
            esc(JSON.stringify(r, null, 2)) +
            "</pre></details>"+'<p id="match'+i+'" role="status"></p>',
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
    "</code>" +
    (guided
      ? tag(
          candidate === commits[1]
            ? "Unsafe"
            : candidate === commits[0]
              ? "Corrected"
              : "Custom",
        )
      : "");
  area.innerHTML =
    flex(
      "<div><h1>" +
        translate(n) +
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
      () => guidedBar() + coach() + signals() + blockers() + overview() + historyBlock(),
      explorer,
      () =>
        requirements() +
        (guided ? box(btn("Restore demo contract", "restore")) : ""),
      trace,
      () => guidedBar() + studio(),
      risks,
      laboratory,
      evidence,
    ][n]();
  filters();
  if ($("#filter"))
    $("#filter").onchange = $("#search").oninput = () => {
      let shown = 0;
      for (const el of document.querySelectorAll("details[data-state]")) {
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
      if (kind === "claims") {
        claims = (await api("claims", { raw })).claims;
        claimSource = "Imported";
        reset();
        auditView();
      } else if (kind === "import") {
        if (confirm("Replace the current contract?")) await save(raw);
      } else {
        log = (
          await api("events", {
            raw,
            persist: confirm(
              "Remember sanitized event IDs, times, links and approved labels on this device? Cancel imports for this session only.",
            ),
          })
        ).events;
        demoEvents = false;
        reset();
        render(3);
      }
    });
  f.click();
}
const val = (id) => $("#" + id).value;
async function act(k) {
  if(k.startsWith("tour"))k=k.slice(4);
  const i = Number(k.match(/-?\d+$/)?.[0]);
  if(k==="draft")return draftChecks();
  if(k==="acceptDraft"){
    if(!proposal||proposal.hash!==hash||proposal.repo!==repo||proposal.raw!==val("statements"))
      throw Error("Preview the current draft first.");
    await save(proposal.contract);
    proposal=null;
    return;
  }
  if(k.startsWith("replay")){
    const prior=historyRows[i];
    if(prior.hash!==hash||prior.repository!==repo)throw Error("Original contract unavailable.");
    if(!confirm("Load the recorded commit pair? Current session claims and events will be cleared. Approval is still required."))return;
    const pair={base:prior.base,candidate:prior.candidate,events:[],claims:[],hash};
    const fresh=await api("preview",pair);
    reset();
    base=prior.base;candidate=prior.candidate;
    claims=[];log=[];demoEvents=false;claimSource="Replay · checks only";
    preview=fresh;changes=fresh.changes;
    render(4);
    return;
  }
  if(k.startsWith("match")){
    const target=$("#match"+i), saved=historyRows[i], owner=repo;
    const picker=document.createElement("input");
    picker.type="file";
    picker.accept=".json";
    target.textContent="Choose the original JSON download. Comparison stays in this browser.";
    picker.oncancel=()=>target.textContent="Check cancelled.";
    picker.onchange=async()=>{
      const file=picker.files[0];
      if(!file || !target.isConnected)return;
      if(file.size>4*1024*1024){
        target.textContent="File exceeds the 4 MiB review limit.";return;
      }
      target.textContent="Comparing with the saved review…";
      try{
        const original=await api("report",{repo:owner,id:saved.id,format:"json"},true);
        const a=new Uint8Array(await original.arrayBuffer());
        const b=new Uint8Array(await file.arrayBuffer());
        const same=a.length===b.length && a.every((v,n)=>v===b[n]);
        target.textContent=same?"Exact match to this local review. This does not prove authorship.":"Different bytes. Check the selected run or re-download. Even formatting changes count.";
      }catch{
        target.textContent="Could not compare this file. Reopen Evidence Pack and try again.";
      }
    };
    picker.click();
    return;
  }
  if(k==="side")return compareView();
  if(k.startsWith("pair"))return compareView(0,i);
  if(k.startsWith("brief"))return showBrief(i);
  if(k==="onlyChanges"){
    const button=$('[data-act="onlyChanges"]');
    const hide=button.getAttribute("aria-pressed")!=="true";
    button.setAttribute("aria-pressed",String(hide));
    document.querySelectorAll('[data-change="Unchanged"]').forEach(el=>el.hidden=hide);
    button.innerHTML=hide?"Show all":phrase(17);
    return;
  }
  if(k==="printNow")return window.print();
  if(k==="standalone")return download(new Blob([standalone(printing.current,printing.prior)],{type:"text/html"}),"decisiontrace-review.html");
  if(k==="handoff")return download(new Blob([handoff(printing.current)],{type:"text/markdown"}),"review-checklist.md");
  if (k === "campaign" || k === "release") {
    notice.textContent = "Running paired trials in temporary repositories…";
    lab = await api("benchmark", {
      approved: true,
      suite: k === "release" ? "release" : "settings",
    });
    render(6);
    return;
  }
  if (k === "labjson" || k === "labcsv") {
    const csv = k === "labcsv";
    download(
      csv
        ? await api("csv", { utc: lab.utc }, true)
        : new Blob([JSON.stringify(lab, null, 2)]),
      "benchmark." + (csv ? "csv" : "json"),
    );
    return;
  }
  if (k === "forget") {
    if (
      confirm(
        "Clear this repository’s saved observations and current timeline? Frozen report metadata remains.",
      )
    ) {
      await api("forget", { approved: true });
      log = [];
      demoEvents = false;
      reset();
      render(3);
    }
    return;
  }
  if (k === "restore") {
    if (confirm("Replace this demo contract with the original checks?")) {
      await api("restore", { approved: true });
      await openRepo(repo);
      render(0);
    }
    return;
  }
  if (k === "claims") {
    upload("claims");
    return;
  }
  if (k === "audit") {
    auditView();
    return;
  }
  if (k.startsWith("graph")) {
    graph(i);
    return;
  }
  if (k === "unsafe" || k === "corrected") {
    const next = commits[k === "unsafe" ? 1 : 0];
    const data = await api("diff", {
      ...context(),
      base: commits[2],
      candidate: next,
    });
    candidate = next;
    base = commits[2];
    changes = data.changes;
    demoInputs();
    reset();
    render(0);
    return;
  }
  if (k.startsWith("removeRule")) {
    const rules = (await api("rules", { raw: val("rules") })).items;
    rules.splice(i, 1);
    $("#rules").value = JSON.stringify(rules, null, 2);
    showRules();
    return;
  }
  if (/^p\d/.test(k)) {
    if (i === 6) lab = (await api("lab")).last;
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
    if (guided) demoInputs();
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
    notice.textContent = "Verifying committed objects…";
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
      if ($("#" + key)) a[key] = val(key);
    if (a.type === "jsonEquals") {
      const kind = val("scalar");
      if (kind === "Number") {
        if (!val("value").trim() || !Number.isFinite(Number(val("value"))))
          throw Error("Enter a finite number");
        a.value = Number(val("value"));
      } else if (kind !== "Text")
        a.value = kind === "Null" ? null : kind === "True";
    }

    $("#rules").value = JSON.stringify(
      [...(await api("rules", { raw: val("rules") })).items, a],
      null,
      2,
    );
    showRules();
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
      const checks = (await api("rules", { raw: val("rules") })).items;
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
    if (
      d.checks.some((x) =>
        x.path?.split("/").some((p) => ["..", ".", ""].includes(p)),
      )
    )
      throw Error("Use a relative path without parent segments");
    await save(d);
  } else if (k === "policy") {
    const paths = (id) =>
      val(id)
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean);
    await save({ ...c, allow: paths("allow"), deny: paths("deny") });
  } else {
    const format = k.startsWith("md")
      ? "md"
      : k.startsWith("zip")
        ? "zip"
        : "json";
    download(
      await api("report", { id: historyRows[i].id, format }, true),
      "decisiontrace." + format,
    );
  }
}
$("nav").innerHTML = pages
  .map(
    (s, i) =>
      (({ 0: "Workspace", 4: "Verification", 6: "Insights" })[i]
        ? "<small>" +
          { 0: "Workspace", 4: "Verification", 6: "Insights" }[i] +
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
if (localStorage.getItem("collapsed")==="1" && innerWidth>800) document.body.classList.add("collapsed");
$("#menu").onclick=()=>{
  const collapsed=document.body.classList.toggle("collapsed");
  if(innerWidth>800)localStorage.setItem("collapsed",collapsed?"1":"0");
};
document.querySelectorAll("nav button").forEach((b, i) => {
  b.title = pages[i];
  b.setAttribute("aria-label", pages[i]);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && innerWidth <= 800)
    document.body.classList.remove("collapsed");
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  if (innerWidth <= 800) document.body.classList.remove("collapsed");
  task(() => act(b.dataset.act));
});
setup(demoOnly => task(async () => {
  roots = demoOnly ? ["demo"] : (await api("roots")).roots;
  try {
    await openRepo(roots[0]);
  } catch (error) {
    if (roots.length === 1) throw error;
    await openRepo("demo");
    render(1);
    throw error;
  }
  render();
}));

document.addEventListener("keydown",e=>{
  if(!e.altKey||e.ctrlKey||e.shiftKey||e.metaKey||e.repeat||busy||
    !/^[1-8]$/.test(e.key)||$("dialog[open]")||
    e.target.closest("input,textarea,select,[contenteditable]"))return;
  e.preventDefault();
  document.querySelectorAll("nav button")[Number(e.key)-1].click();
});
