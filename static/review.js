// Frozen report aliases are meaningful only within one contract.
export function comparable(a,b){
  return Boolean(a && b && a.id !== b.id && a.repository && a.hash && a.base &&
    a.repository===b.repository && a.base===b.base && a.hash===b.hash &&
    a.rows.length===b.rows.length && a.rows.every((r,i)=>r.id===b.rows[i].id));
}
const verified = report => report.rows.filter(r=>r.status==='Verified').length;
const audit = r => r.audit?.result || "No claim supplied";
export function transitions(a,b){
  if(!comparable(a,b))throw Error("Choose distinct reviews with the same repository, baseline and contract.");
  return b.rows.map((after,i)=>{
    const before=a.rows[i];
    let change="Unchanged";
    if(before.status!==after.status){
      change=after.status==="Verified"?"Now verified":after.status==="Unverified"?"Evidence needed":"Now failing";
    }else if(audit(before)!==audit(after))change="Claim changed";
    return {before,after,change};
  });
}
const safe=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
function score(r){
  return '<div class="proof-score"><small>'+safe(r.candidate.slice(0,10))+' · '+safe(r.gate)+'</small><strong>'+verified(r)+' / '+r.rows.length+' verified</strong><span>'+r.risks.length+(r.risks.length===1?' policy finding · ':' policy findings · ')+r.rows.filter(x=>audit(x)==="Contradicted claim").length+' contradicted claims</span></div>';
}
export function comparison(a,b){
  const pairs=transitions(a,b);
  const differences=pairs.filter(x=>x.change!=="Unchanged");
  return '<div class="proof-pair">'+score(a)+score(b)+'</div>'+
    '<p>'+differences.length+' requirement outcomes or claims changed · '+pairs.filter(x=>x.change==="Now verified").length+' newly verified. Check details can differ even when the outcome is unchanged.</p>'+
    pairs.map(({before,after,change})=>'<div class="proof-row" data-change="'+change+'"><b>'+safe(after.id)+' · '+change+'</b>'+
      [before,after].map(r=>'<div><strong>'+safe(r.status)+'</strong><br><small>'+safe(audit(r))+'</small></div>').join("")+'</div>').join("");
}
export function brief(r,prior){
  const rows=r.rows.map(x=>'<div class="proof-item"><b>'+safe(x.id)+' · '+safe(x.status)+'</b> · '+safe(audit(x))+
    (x.checks.length?x.checks.map(c=>'<p>'+safe(c.id)+' · '+safe(c.type)+' · '+safe(c.base)+' → '+safe(c.status)+' · '+safe(c.reason)+
      (c.status==="Verified"?"":" · "+safe(c.next||"Review supporting evidence."))+'</p>').join(""):'<p>No mapped assertions. Add a check.</p>')+'</div>').join("");
  return '<div class="proof"><small>DECISIONTRACE AI · '+(r.repository==="demo"?"SYNTHETIC DEMO":"LOCAL REVIEW")+'</small>'+
    '<h1>Review decision · '+safe(r.gate)+'</h1><p>'+safe(r.utc)+' · '+safe(r.elapsedMs)+' ms · '+safe(r.repository)+'</p>'+
    '<p>Baseline '+safe(r.base)+'<br>Candidate '+safe(r.candidate)+'<br>Contract '+safe(r.hash)+'<br>Run '+safe(r.id)+'</p>'+
    (prior?'<h2>Before and after</h2><p>Earlier selection · '+safe(prior.id)+' · '+safe(prior.candidate)+'</p>'+comparison(prior,r):score(r))+
    '<h2>Policy findings</h2>'+(r.risks.map(x=>'<p>'+safe(x.file)+' · '+safe(x.reason)+'</p>').join("")||'None recorded')+
    '<h2>Requirement evidence</h2>'+rows+'<p>'+safe(r.limitations)+'</p><small>Local snapshot. This is not a signed attestation.</small></div>';
}
export function standalone(r,prior){
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;;style-src &apos;unsafe-inline&apos;;base-uri &apos;none&apos;"><title>DecisionTrace review</title><style>body{max-width:860px;margin:4% auto;padding:0 4%;color:#162141;font:16px/1.5 system-ui;overflow-wrap:anywhere}h2,small{color:#5141ac}.proof-pair,.proof-row{display:flex;gap:1em;flex-wrap:wrap}.proof-row>*,.proof-score{flex:1;min-width:10em}.proof-item,.proof-row,.proof-score{padding:12px 0;border-bottom:1px solid #ccd;break-inside:avoid}.proof-score strong{display:block;font-size:1.4em}p{margin:6px 0}</style>'+brief(r,prior)+'</html>';
}
export function handoff(r){
  const lines=["## DecisionTrace review · "+r.gate, r.repository==="demo"?"Synthetic demonstration":"Local Git evidence",
    "", "Candidate "+r.candidate,"Baseline "+r.base,"Contract "+r.hash,"",
    verified(r)+"/"+r.rows.length+" verified · "+r.risks.length+" policy findings",""];
  for(const x of r.risks)lines.push("- [ ] Review "+x.file+" · "+x.reason);
  for(const row of r.rows){
    if(row.status!=="Verified")lines.push("- [ ] "+row.id+" · "+row.status+" · "+
      (row.checks.filter(c=>c.status!=="Verified").map(c=>c.id+" "+(c.next||c.reason)).join(" / ")||"Map a required assertion"));
    if(["Contradicted claim","Stale claim","Insufficient evidence","Unsupported claim format"].includes(audit(row)))
      lines.push("- [ ] Reconcile "+row.id+" · "+audit(row));
  }
  return lines.concat(["",r.limitations]).join("\n");
}

// Triage changes display order only. Never change report rows or gate decisions.
export function reviewQueue(report, requirements, filter = "open") {
  const rank = {High: 0, Normal: 1, Low: 2};
  return report.rows.map((row, index) => ({
    row, index, priority: requirements[index].priority || "Normal",
    contradicted: row.audit?.result === "Contradicted claim"
  })).filter(({row, contradicted}) => {
    if (filter === "claims") return contradicted;
    if (filter === "gaps") return row.status === "Unverified";
    if (filter === "regressions") return row.trend === "Regression";
    return row.status !== "Verified";
  }).sort((a,b) => Number(b.row.trend === "Regression") - Number(a.row.trend === "Regression")
    || rank[a.priority] - rank[b.priority]
    || Number(b.contradicted) - Number(a.contradicted) || a.index - b.index);
}

// Group only unresolved assertions. Multiple checks can point to one file.
export function fileFindings(report, requirements, checks) {
  const groups = new Map();
  for (const {row, index} of reviewQueue(report, requirements)) {
    for (const check of row.checks) {
      if (check.status === "Verified") continue;
      const position = /^C([1-9]\d*)$/.exec(check.id);
      const path = position && checks[Number(position[1])-1]?.path;
      if (!path) continue;
      if (!groups.has(path)) groups.set(path, new Map());
      const rows = groups.get(path);
      if (!rows.has(index)) rows.set(index, []);
      rows.get(index).push(check);
    }
  }
  return [...groups].sort((a,b)=>b[1].size-a[1].size);
}
