import {transitions,comparable,comparison,brief,standalone,handoff,reviewQueue,fileFindings,guidance,compareReplay} from "./review.js";
import {setup, translate, statusText, phrase, tech} from "./preferences.js";
import {help} from "./languages.js";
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
let replayTarget=null, replayResult=null, step=0;
const tourSteps=[
 "Read the supplied completion claims. Verification is still required.",
 "Inspect the original requirements and their assertions.",
 "Review the committed file changes, including policy findings.",
 "Check the unsafe preview below. Choose Approve & run to proceed.",
 "Inspect the blocked review, claim discrepancies and policy findings.",
 "Trace an unresolved requirement from its rule to candidate evidence.",
 "Review the correction instructions. Copying them never applies a change.",
 "Inspect the corrected revision against the original baseline.",
 "Review the corrected preview. Choose Approve & run again.",
 "Compare the two decisions and the changed requirements.",
 "Download the corrected evidence using JSON, Markdown or ZIP."
];
function tourBar(){
  const panel=$("#tour");
  panel.hidden=!step;
  if(!step){panel.replaceChildren();return}
  const wait=step===4||step===9;
  panel.innerHTML=flex("<b>JUDGE DEMO · SYNTHETIC · "+step+" / 11</b>",
    group(btn(tech(60),"judgeStart"),btn("Exit guide","judgeExit")))+
    '<progress max="11" value="'+step+'" aria-label="Demo progress"></progress>'+
    flex("<p>"+tourSteps[step-1]+"</p>",group(step>1?btn(tech(59),"judgeBack"):"",
    wait?"":step===11?btn("Finish","judgeExit","primary"):btn(tech(58),"judgeNext","primary")));
  panel.focus();
  scrollTo(0,0);
}
async function tour(n){
  if(!guided || repo!=="demo")throw Error("Open the synthetic fixture first.");
  if(n!==4 && n!==9)preview=null;
  if(n===1 || (n<=7 && candidate!==commits[1]))await act("unsafe");
  if(n===8 && candidate!==commits[0])await act("corrected");
  if(n>=5 && n<=7 && !run)n=4;
  if(n===1)auditView();
  if(n===2)render(2);
  if(n===3||n===8)render(1);
  if(n===4||n===9)await act("preview");
  if(n===5)render(0);
  if(n===6||n===7){
    const i=run.rows.findIndex(x=>x.status!=="Verified");
    if(i>=0){graph(i);if(n===6)area.querySelector(".correction")?.setAttribute("hidden","")}else render(0);
  }
  if(n===10){
    const i=historyRows.findIndex(r=>r.candidate===commits[1]&&comparable(r,run));
    if(i<0)throw Error("Restart the demo to create comparable reviews.");
    compareView(0,i);
  }
  if(n===11)render(7);
  step=n;
  tourBar();
}
function agentPanel(left,right){
  const side=r=>{
    const agents=[...new Set((r.agents||[]).map(a=>[a.source,a.model||"Unknown model",a.effort||"Unknown effort"].join(" · ")))];
    return '<div><h3>'+short(r.candidate)+'</h3><p>'+esc(agents.join(" / ")||"No supplied events")+
      '</p><p>'+r.suppliedClaims+' claims · '+(r.claimSummary?.["Contradicted claim"]||0)+' contradicted · '+
      count(r,"Verified")+' verified</p></div>';
  };
  return '<h2>Agent comparison</h2><p>Self-reported event metadata only. Attribution is unverified. These results describe commits, not model performance.</p><div class="proof-pair">'+side(left)+side(right)+'</div>';
}
function coverage(){
  const groups=c.requirements.map((r,i)=>{
    const n=r.checkIds.length;
    return btn(esc(r.id)+" · "+n+" "+(n===1?"check":"checks")+" · "+
      (run?esc(statusText(run.rows[i].status)):n?"Mapped":"Unmapped"),(run?"graph":"edit")+i,n?"":"gap");
  });
  const mapped=c.requirements.filter(r=>r.checkIds.length).length;
  return '<details class="card pad"><summary>Requirement coverage · '+mapped+' / '+groups.length+' mapped</summary>'+
    '<p>Counts describe assertion mappings. Select a requirement to review it. Unmapped changes may still be subject to policy.</p>'+
    '<meter aria-label="Mapped requirements" value="'+mapped+'" max="'+Math.max(groups.length,1)+'"></meter>'+
    '<div class="flex">'+groups.join("")+'</div></details>';
}
function timeline(){
  if(!historyRows.length)return "";
  return '<details class="card pad"><summary>Revision timeline · '+historyRows.length+' reviews</summary><p>Review order, newest first. Arrows indicate compared commits, not ancestry.</p>'+
    historyRows.map((r,i)=>'<div class="row">'+btn(short(r.base)+' → '+short(r.candidate),"brief"+i)+
    '<small>'+esc(new Date(r.utc).toLocaleString(document.documentElement.lang))+'</small>'+tag(r.gate)+'</div>').join("")+'</details>';
}
let endHistory=false;

function health(){
  if(!historyRows.length)return "";
  return box('<h2>'+tech(62)+'</h2><p>Loaded runs for the selected repository. Choose one contract and baseline. Counts reflect the row filters. Policy and time cover the whole run.</p>'+
    '<div class="flex"><label>Reference review<select id="reference">'+historyRows.map((r,i)=>'<option value="'+i+'">'+esc(r.utc.slice(0,19)+" · "+r.hash.slice(0,8))+'</option>').join("")+
    '</select></label><label>From UTC<input type="date" id="fromDay"></label><label>Through UTC<input type="date" id="toDay"></label>'+
    '<label>Requirement alias<input id="alias" placeholder="R1"></label><label>Status<select id="state">'+opts(["All",...statuses],"All")+
    '</select></label></div><div id="series" aria-live="polite"></div>');
}
function plot(){
  const anchor=historyRows[Number(val("reference"))];
  const list=historyRows.filter(r=>(anchor===r||comparable(anchor,r))&&
    (!val("fromDay")||r.utc.slice(0,10)>=val("fromDay"))&&(!val("toDay")||r.utc.slice(0,10)<=val("toDay")));
  const lines=list.map(r=>{
    const rows=r.rows.filter(x=>(!val("alias")||x.id===val("alias").trim().toUpperCase())&&
      (val("state")==="All"||x.status===val("state")));
    if(!rows.length)return "";
    const number=f=>rows.filter(f).length;
    return '<div class="historyLine"><b>'+esc(new Date(r.utc).toLocaleString(document.documentElement.lang))+' · '+short(r.candidate)+'</b>'+
      '<div class="flex">'+statuses.map(s=>{const n=number(x=>x.status===s);
        return '<span>'+esc(statusText(s))+' '+n+' <meter aria-label="'+s+'" max="'+rows.length+'" value="'+n+'"></meter></span>'}).join("")+
      '</div><small>'+number(x=>x.trend==="Regression")+' regressions · '+number(x=>x.trend==="Resolved")+' resolved · '+
      number(x=>x.checks.some(y=>y.repeat))+' repeated · '+number(x=>x.audit?.result==="Contradicted claim")+' contradicted · '+
      r.risks.length+' policy · '+r.elapsedMs+' ms</small></div>';
  }).filter(Boolean);
  $("#series").innerHTML=lines.length?"<p>"+lines.length+" matching reviews</p>"+lines.join(""):"No matching reviews.";
}

function reset() {
  replayTarget=replayResult=null;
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
  endHistory=historyRows.length<10;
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
function guidedBar(compact=false) {
  if (!guided) return "";
  return `<div class="guide flex between"><div class="flex"><small>DEMO</small>${btn("A · Unsafe", "unsafe", candidate === commits[1] ? "chosen" : "")}${btn("B · Corrected", "corrected", candidate === commits[0] ? "chosen" : "")}</div>${compact ? "" : btn("Review supplied claims →", "audit", "link")}</div>`;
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
       agentPanel(earlier,latest)+comparison(earlier,latest):"<p role='status'>Choose two distinct reviews with the same repository, baseline and contract. A rule change requires a fresh review of both commits.</p>"));
  $("#older").onchange=$("#newer").onchange=()=>compareView(Number(val("newer")),Number(val("older")));
  if(valid)$("#older").dataset.pair=String(j);
  scrollTo(0,0);
}
let printing;
function showBrief(i){
  const current=historyRows[i],prior=historyRows[$("#older")?.dataset.pair];
  printing={current,prior};
  area.innerHTML=flex(btn("Evidence pack","p7"),group(btn(tech(35),"printNow","primary"),btn("Offline HTML","standalone"),btn("PR checklist","handoff")))+brief(current,prior);
  scrollTo(0,0);
}

function historyBlock(){
  if(!historyRows.length)return "";
  return box(flex("<h2>"+phrase(9)+"</h2>",btn("Compare & export","p7","link"))+
    "<p>Recent local decisions, newest first. Each bar shows the share verified on that run. Rules and baselines may differ.</p>"+
    historyRows.map((r,i)=>{
      const passed=count(r,"Verified"), total=r.rows.length;
      const replayable=r.hash===hash && r.repository===repo;
      return '<div class="timeline-entry">'+group(short(r.candidate),tag(r.gate),esc(new Date(r.utc).toLocaleString()))+
        '<div><meter aria-label="Verified requirements" value="'+passed+'" max="'+Math.max(1,total)+'"></meter> '+
        passed+'/'+total+' verified · '+r.risks.length+' policy findings</div>'+
        group(btn("Brief","brief"+i),replayable?btn(phrase(10),"replay"+i):"<small>Stale contract</small>")+'</div>';
    }).join(""));
}
function intake(){
  return box('<details><summary class="contract">'+phrase(11)+'</summary>'+
    '<p>One statement per line. Use paths without spaces. Keep credentials out. This parser requires exact English patterns.</p>'+
    '<pre>Require file guide.md\nForbid file debug.log\nKeep LICENSE unchanged\nSet /login in settings.json to true\nEnsure README.md contains "Setup"\nguide.md must exist\ndebug.log must be absent\nLICENSE must remain unchanged\nREADME.md must contain "Setup"\nREADME.md must not contain "TODO"\nsettings.json /login must exist\nsettings.json /debug must equal false</pre>'+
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
function fileQueue(){
  const groups=fileFindings(run,c.requirements,c.checks);
  return '<p>Unresolved checks grouped by contract path. Checks without a file stay in the main list.</p>'+
    groups.map(([path,rows],i)=>
      '<details class="file-group" '+(i===0?'open':'')+'><summary><code>'+esc(path)+
      '</code> · '+rows.size+' '+(rows.size===1?'requirement':'requirements')+'</summary>'+
      [...rows].map(([index,checks])=>
        '<button class="issue" data-act="graph'+index+'"><span aria-hidden="true">↳</span><span><b>'+
        esc(c.requirements[index].title)+'</b>'+
        checks.map(x=>'<small>'+esc([x.id,statusText(x.status),x.reason].join(" · "))+'</small>').join("")+
        '</span><span aria-hidden="true">→</span></button>').join("")+'</details>').join("");
}
function queueRows(filter="open"){
  if(filter==="files")return fileQueue();
  const rows=reviewQueue(run,c.requirements,filter);
  const policy=filter==="open" ? run.risks.map(risk=>
    '<button class="issue" data-act="p5"><span class="severity danger">!</span><span><b>'+
      esc(risk.reason)+'</b><small>'+esc(risk.file)+' · Inspect file policy</small></span><span aria-hidden="true">→</span></button>').join(''):"";
  return policy + rows.map(({row:r,index:i,priority,contradicted})=>{
    const req=c.requirements[i];
    const check=r.checks.find(x=>x.status===r.status);
    return '<button class="issue" data-act="graph'+i+'"><span class="severity '+(r.status==="Failed"?"danger":"missing")+'">'+
      (r.status==="Failed"?"×":"?")+'</span><span><b>'+esc(req.title)+'</b><small>'+
      esc([req.id,priority,r.trend,check?.reason||"No mapped assertion",contradicted?"Contradicted claim":null].filter(Boolean).join(" · "))+
      '</small></span><span aria-hidden="true">→</span></button>';
  }).join("") || '<p class="empty-focus">'+(run.gate==="Approved"?"All checks passed. No policy violations.":"No matching findings.")+'</p>';
}
function approvedPanel(){
  const index=previousIndex(0);
  const prior=historyRows[index];
  const gained=prior?transitions(prior,run).flatMap(({change},i)=>change==="Now verified"?[i]:[]):[];
  const rows=gained.length?gained:run.rows.map((_,i)=>i);
  return '<div class="card focus-panel">'+
    flex('<h2>'+tech(32)+'</h2>',btn(tech(1),"audit","link"))+
    (prior?'<div class="delta">'+short(prior.candidate)+' → '+short(run.candidate)+
      '<p>'+gained.length+' '+tech(56)+' · '+prior.risks.length+' → '+run.risks.length+' policy findings</p></div>':"")+
    '<div id="queueRows">'+rows.map(i=>{
      const req=c.requirements[i];
      return '<button class="issue" data-act="graph'+i+'"><span class="severity success">✓</span>'+
        '<span><b>'+esc(req.title)+'</b><small>'+esc(req.id)+' · '+
        (gained.length?esc(statusText(prior.rows[i].status))+" → ":"")+esc(statusText(run.rows[i].status))+
        '</small></span><span aria-hidden="true">→</span></button>';
    }).join("")+'</div><div class="flex report-tools">'+
    btn(phrase(16),"brief0","primary")+(prior?btn(phrase(15),"pair"+index):"")+'</div></div>';
}
function focusPanel(){
  if(run.gate==="Approved")return approvedPanel();
  const filters=[["open",tech(47)],["regressions",tech(48)],["gaps",statusText("Unverified")],["claims",tech(49)]];
  const fileCount=fileFindings(run,c.requirements,c.checks).length;
  if(fileCount) filters.push(["files","By file"]);
  return '<div class="card focus-panel"><div class="flex between"><h2>'+tech(2)+'</h2>'+
    btn(tech(1)+" →","audit","link")+'</div>'+
    '<div class="queue-tabs" role="group" aria-label="Filter findings">'+
    filters.map(([id,label])=>'<button data-queue="'+id+'" aria-pressed="'+(id==="open")+'">'+label+
      ' <b>'+(id==="files"?fileCount:reviewQueue(run,c.requirements,id).length+(id==="open"?run.risks.length:0))+'</b></button>').join("")+
    '</div><div id="queueRows" aria-live="polite">'+queueRows()+'</div></div>';
}
function launchPanel(){
  return '<div class="launch-panel card"><div class="launch-intro"><small>LOCAL REVIEW</small>'+
    '<h2>'+tech(27)+'</h2><p>Check the selected commits against your requirements. Preview the rules before authorizing a read.</p>'+
    group(btn("Explore changes","p1"),btn("Configure requirements","p2"))+'</div>'+
    '<div class="snapshot">'+[[tech(50),changes.length,"p1"],[translate(2),c.requirements.length,"p2"],[tech(51),c.checks.length,"p4"]].map(([name,n,key])=>
      '<button data-act="'+key+'"><strong>'+n+'</strong>'+name+' <span aria-hidden="true">→</span></button>').join("")+'</div></div>';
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
    control + '<p class="explain">'+esc(help[document.documentElement.lang].split("|")[2])+'</p>'+
    box(
      '<label>Requirement<select id="pick">' +
        requirementOptions(i) +
        "</select></label>" +
        group(
          btn("View actions", "p3"),
          btn("Inspect risks", "p5"),
          btn(tech(1), "audit"),
        ) +
        (guidance(r,c.checks)?'<div class="correction"><h2>Suggested correction</h2><p>Based on check results and supplied claim status. Aliases follow contract order.</p><pre>'+esc(guidance(r,c.checks))+'</pre>'+btn(tech(61),"fix"+i)+'<span role="status" id="copyState"></span></div>':"")+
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
          btn(tech(24), "claims"),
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
        const related=run?.rows.flatMap((r,index)=>{
          const checks=r.checks.filter(check=>keys.includes(c.checks[Number(check.id.slice(1))-1]?.id));
          if(!checks.length)return [];
          const label=esc(c.requirements[index].id)+" · "+checks.map(x=>esc(x.id+" "+x.base+" → "+x.status)).join(", ");
          return [btn(label+" · "+esc(r.trend||"Inspect evidence"),"graph"+index)];
        })||[];
        const via=run?.inferredImports?.filter(edge=>edge.file==="F"+(i+1))||[];
        const inferred=via.length?"<p>Possible import from "+esc(via.map(e=>e.check).join(", "))+" · inferred from source text, no effect on verification</p>":"";
        const impact=related.length?'<details><summary>Direct evidence · '+related.length+' requirements</summary>'+related.join("")+'</details>':"";
        return `<div data-filter="${kinds[m.kind]}">${row("<div>" + tag(kinds[m.kind]) + " <code>F" + (i + 1) + " · " + esc(m.paths.join(" → ")) + "</code><p>Mapped " + esc(req.join(", ") || "None") + "</p></div>", m.risk ? tag(m.risk) : "Allowed")}${impact}${inferred}</div>`;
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
          btn(tech(25), "events"),
          btn(tech(26), "forget"),
          btn(tech(1), "audit", "primary"),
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
            esc(m.paths.join(" → "))+" · Separate the change or request explicit policy review before resubmitting.",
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
        "<h2>"+tech(2)+"</h2>",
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
                [tech(36), pct(s.falseApproval)],
                [tech(37), pct(s.falseBlock)],
                [tech(38), pct(s.precision)],
                [tech(39), pct(s.recall)],
                [tech(40), s.medianMs + " ms"],
                ["Peak RSS", mem(s.peakBytes)],
                ["Disagreements", s.disagreements],
                [tech(41), s.errors],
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
    "<h2>"+tech(3)+"</h2>",
    '<div class="flex"><input type="search" id="search" placeholder="Search results" aria-label="Search results"><select id="filter" aria-label="Filter status">' +
      opts(["All statuses", ...statuses]) +
      "</select></div>",
  );
  return (
    '<div class="card"><div class="pad">' +
    top +
    '</div><summary class="head"><span>ID</span><span>Requirement</span><span>'+tech(9)+'</span><span>Change</span></summary>' +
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
          btn(tech(0), "graph" + i) +
          "</div></details>"
        );
      })
      .join("") +
    '<p class="pad" hidden id="none">No matching results.</p></div>'
  );
}
function overview() {
  if (!run) return launchPanel()+files();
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
    flex("<h2>"+tech(4)+"</h2>", tag(run.gate)) +
    '<p class="outcome">'+(run.gate==="Blocked"?tech(31):tech(32))+'</p>'+

    '<div class="split"><div class="ring"><svg viewBox="0 0 120 120">' +
    ring +
    "</svg><div><strong>" +
    Math.round((100 * counts[0]) / run.rows.length) +
    '%</strong><br><small>'+statusText('Verified')+'</small></div></div><div class="legend">' +
    statuses
      .map(
        (s, i) =>
          '<button data-filter-outcome="'+s+'"><svg width="16" height="11"><circle cx="5" cy="6" r="4" fill="' +
          colors[i] +
          '"/></svg>' +
          statusText(s) +
          "<b>" +
          counts[i] +
          "</b></button>",
      )
      .join("") +
    "</div></div></div>";
  const risks =
    '<div class="card pad">' +
    flex("<h2>"+tech(5)+"</h2>", btn("Inspect risks →", "p5", "link")) +
    [
      [tech(50), changes.length],
      [tech(48), run.rows.filter((x) => x.trend === "Regression").length],
      [tech(52), run.risks.length],
      [tech(53), run.elapsedMs + " ms"],
    ]
      .map(([k, v]) => '<div class="riskline">' + k + "<b>" + v + "</b></div>")
      .join("") +
    "</div>";
  return '<div class="review-grid"><div class="score-stack">'+summary+risks+'</div>'+focusPanel()+'</div>'+table();

}
const files = filePanel;
function explorer() {
  return (
    (roots.length>1?box("<h2>Approved workspaces</h2><p>Switching clears the active preview. Each workspace keeps its own history.</p>"+group(...roots.map((key,index)=>btn(esc(key)+(key===repo?" · current":""),"workspace"+index)))):"")+
    box(
      '<h2>'+tech(6)+'</h2><p>Start with python app.py "path to repository" to add a local root. Only committed files are evaluated.</p><label>Repository<select id="root">' +
        opts(roots, repo) +
        '</select></label><div class="fields">' +
        ["Baseline", "Candidate"]
          .map(
            (s, i) =>
              "<label>" +
              tech(8+i) +
              '<select class="mono" id="rev' +
              i +
              '">' +
              opts(commits, i ? candidate : base) +
              "</select></label>",
          )
          .join("") +
        "</div>" +
        btn(tech(7), "compare", "primary"),
    ) + files()
  );
}
function requirements() {
  return coverage()+(intake() +
    box(
      flex(
        "<h2>" + esc(c.id) + " · v" + c.revision + "</h2>",
        '<div class="flex">' +
          btn(tech(16), "import") +
          btn(tech(17), "export") +
          btn(tech(18), "edit-1", "primary") +
          "</div>",
      ) +
        '<p>One path per line. End directory prefixes with /. Empty allow list blocks all changes.</p><div class="fields">' +
        text(tech(10), "allow", c.allow.join("\n")) +
        text(tech(11), "deny", c.deny.join("\n")) +
        "</div>" +
        btn(tech(12), "policy"),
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
            btn(tech(13), "edit" + i) +
            btn(tech(14), "del" + i) +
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
        '<h2>'+tech(20)+'</h2><div id="group"></div><details><summary class="contract">Advanced JSON</summary>' +
        text(
          "JSON array",
          "rules",
          JSON.stringify(
            c.checks.filter((x) => r.checkIds.includes(x.id)),
            null,
            2,
          ),
        ) +
        '</details><h2>'+tech(21)+'</h2><label>Type<select id="kind">' +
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
        btn(tech(22), "append") +
        '<p>Append each check before saving. An empty group stays Unverified.</p><div class="flex">' +
        btn(tech(19), "store" + i, "primary") +
        btn(tech(15), "p2") +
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
          btn(tech(23), "removeRule" + i),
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
      "<h2>"+tech(27)+"</h2><p>" +
        c.checks.length +
        " assertions · " +
        changes.filter((x) => x.risk).length +
        " policy violations · " +
        log.length +
        " advisory events</p><code>" +
        hash +
        "</code><p>"+tech(28)+"</p>" +
        (preview
          ? btn("Approve & run", "run", "primary")
          : btn("Preview verification", "preview", "primary")) +
        '<details><summary class="contract">'+tech(30)+'</summary><pre>' +
        esc(JSON.stringify(c, null, 2)) +
        "</pre></details>",
    ) +
    '<div class="card"><h2 class="pad">'+tech(29)+'</h2>' +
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
    box('<h2>Supplied test results</h2><p>Advisory only · candidate '+short(candidate)+'. Upload a JSON envelope with revision, format (pytest, junit or ci) and report. Only case counts are displayed. No identity or origin validation.</p><input id="testFile" aria-label="Supplied test report" type="file" accept=".json"><p id="supplied" role="status"></p>')+
    timeline()+health()+
    (!endHistory&&historyRows.length>=10&&historyRows.length<50?btn("Load older reviews","olderRuns"):"")+box(
      (historyRows.length?btn("Delete review history","purge"):"")+(historyRows.length>1 ? btn(phrase(15),"side","primary") : "") + btn("Benchmark exports", "p6", "link") +
        "<h2>"+tech(33)+"</h2><p>Application evidence only. Development logs live in docs/evidence. Ten runs per page, up to fifty loaded. Exports use aliases and omit file contents, paths and free text.</p>",
    ) +
    historyRows
      .map((r, i) =>
        box(
          flex(
            "<b>" + esc(r.utc) + " · " + r.gate + "</b>",
            '<div class="flex">' +
              btn(phrase(16), "brief" + i) + btn(tech(34), "match" + i) + btn("JSON", "json" + i) +
              btn("PDF","pdf"+i)+btn("Markdown", "md" + i) +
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
      () => '<div class="tour-strip">'+guidedBar(!run&&candidate===commits[1])+coach()+'</div>'+(replayResult?box("<h2>Replay · "+replayResult.result+"</h2><p>"+replayResult.scope+"</p>"+btn("Download comparison","replayDownload")):"")+overview()+historyBlock(),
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
  if($("#testFile"))$("#testFile").onchange=e=>task(async()=>{
    const file=e.target.files[0], output=$("#supplied");
    output.textContent="";
    if(!file)return;
    if(file.size>262144)throw Error("Use a report under 256 KiB");
    const info=await api("supplied",{candidate,raw:await file.text()});
    output.textContent="Supplied "+info.format+" · "+Object.entries(info.counts).map(([name,n])=>n+" "+name).join(" · ");
  });
  if($("#series")){
    for(const el of area.querySelectorAll("#reference,#fromDay,#toDay,#alias,#state"))el.oninput=plot;
    plot();
  }
  for(const button of area.querySelectorAll("[data-queue]")){
    button.onclick=()=>{
      for(const tab of area.querySelectorAll("[data-queue]")) tab.setAttribute("aria-pressed",String(tab===button));
      $("#queueRows").innerHTML=queueRows(button.dataset.queue);
    };
  }
  for(const button of area.querySelectorAll("[data-filter-outcome]")){
    button.onclick=()=>{
      $("#search").value="";
      $("#filter").value=button.dataset.filterOutcome;
      $("#filter").onchange();
      $("#filter").focus();
      $("#filter").scrollIntoView({block:"center"});
    };
  }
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
  if(k==="olderRuns"){
    const more=await api("older",{before:historyRows.at(-1).id});
    historyRows.push(...more.history);
    endHistory=more.history.length<10;
    render(7);return;
  }
  if(k==="purge"){
    if(confirm("Delete all saved reviews and failure history for this repository? This cannot be undone. Events and the contract are retained.")){
      await api("purge",{approved:true,hash});
      historyRows=[];reset();render(7);
    }
    return;
  }
  if(k==="judgeExit"){preview=null;step=0;tourBar();render(0);return}
  if(k==="judgeStart")return tour(1);
  if(k==="judgeBack")return tour(step-1);
  if(k==="judgeNext")return tour(step+1);
  if(step && !/^(run|fix[0-9]+|json[0-9]+|md[0-9]+|zip[0-9]+)$/.test(k)){step=0;tourBar()}
  if(k.startsWith("tour"))k=k.slice(4);
  const i = Number(k.match(/-?\d+$/)?.[0]);
  if(k==="replayDownload"&&replayResult)return download(new Blob([JSON.stringify(replayResult,null,2)],{type:"application/json"}),"replay.json");
  if(k.startsWith("fix")){
    try{await navigator.clipboard.writeText(guidance(run.rows[i],c.checks));$("#copyState").textContent=" Copied"}
    catch{$("#copyState").textContent=" Select and copy the text above manually."}
    return;
  }
  if(k.startsWith("workspace")){
    if(roots[i]!==repo)await openRepo(roots[i]);
    render(1); return;
  }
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
    let fresh;
    try{fresh=await api("preview",pair)}
    catch(error){throw Error("Replay execution error · check revision availability. "+error.message)}
    reset();
    replayTarget=prior;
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
    replayTarget=replayResult=null;
    preview = await api("preview", context());
    changes = preview.changes;
    render(4);
  } else if (k === "run") {
    const approval = preview.approval;
    preview = null;
    render(4);
    notice.textContent = "Verifying committed objects…";
    run = await api("run", { ...context(), approval, approved: true });
    if(replayTarget){
      replayResult={result:compareReplay(replayTarget,run),scope:"Checks and policy only. Supplied claims, repeat counts and timing excluded.",before:replayTarget,after:run};
      replayTarget=null;
    }
    if(historyRows.length>=10)endHistory=false;
    historyRows = [run, ...historyRows].slice(0, 10);
    if(step===4||step===9)return tour(step+1);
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
    const format = k.startsWith("pdf")?"pdf":k.startsWith("md")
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
    if(demoOnly==="judge"){render(0);return tour(1)}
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

// Search local view names and the active contract only. No execution actions.
const launcher = $("#launcher");
const findText = $("#findText");
function findMatches(){
  const query = findText.value.trim().toLocaleLowerCase();
  const entries = pages.map((name,i)=>({
    title:translate(i), keyword:name, hint:"Alt + "+(i+1), key:"p"+i
  })).concat(c.requirements.map((req,i)=>({
    title:req.title, keyword:req.id, hint:req.id+(run?" · "+statusText(run.rows[i].status):""),
    key:(run?"graph":"edit")+i
  })));
  const results=entries.filter(x=>(x.title+" "+x.keyword).toLocaleLowerCase().includes(query));
  $("#findRows").innerHTML=results.map(x=>btn("<span>"+esc(x.title)+"</span><small>"+esc(x.hint)+"</small>",x.key)).join("");
  $("#findCount").textContent=results.length?results.length+" matches · ↑ ↓ to move · Enter to open":"No matches. Try another title or ID.";
}
function openFind(){
  if (busy || !c || $("dialog[open]") || !document.body.classList.contains("entered")) return;
  findText.value="";
  findMatches();
  launcher.showModal();
  findText.focus();
}
$("#find").onclick=openFind;
$("#closeFind").onclick=()=>launcher.close();
findText.oninput=findMatches;
launcher.addEventListener("click",e=>{
  if(e.target.closest("[data-act]")) launcher.close();
});
launcher.addEventListener("close",()=>{
  $("#findRows").replaceChildren();
  findText.value="";
});
launcher.onkeydown=e=>{
  const choices=[...$("#findRows").querySelectorAll("button")];
  if(!choices.length)return;
  if(e.key==="Enter"&&e.target===findText && !e.isComposing){
    e.preventDefault();
    choices[0].click();
  }else if(e.key==="ArrowUp"||e.key==="ArrowDown"){
    e.preventDefault();
    const index=choices.indexOf(document.activeElement);
    const target=index<0?(e.key==="ArrowUp"?choices.length-1:0):index+(e.key==="ArrowUp"?-1:1);
    (choices[target]||findText).focus();
  }
};
document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"&&!e.altKey&&!e.isComposing){
    e.preventDefault();
    if(launcher.open)launcher.close();else openFind();
  }
});

document.addEventListener("show-failed",()=>{
  if(busy||!run||!document.body.classList.contains("entered"))return;
  step=0;
  tourBar();
  render(0);
  $('[data-filter-outcome="Failed"]')?.click();
});
