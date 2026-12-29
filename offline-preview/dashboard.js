"use strict";
const $=s=>document.querySelector(s), E=decisionTrace(), el=$("article");
const pages=["Overview","Repository Explorer","Requirements","Decision Trace","Verification Studio","Regression & Risk","Benchmark Laboratory","Evidence Pack"];
const esc=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const btn=(label,action,primary=false)=>'<button data-action="'+esc(action)+'" class="'+(primary?'primary':'')+'">'+esc(label)+'</button> ';
const box=(title,body)=>'<section><h2>'+esc(title)+'</h2>'+body+'</section>';
const badge=s=>'<strong class="'+esc(s)+'">'+esc(s)+'</strong>';
const opts=(list,value)=>list.map(x=>'<option '+(x===value?'selected':'')+'>'+esc(x)+'</option>').join("");
const json=x=>JSON.stringify(x,null,2);
const short=x=>x.slice(0,9);
let repo="Demo",ctx,base,candidate,contract,claims=[],events=[],historyRows=[],report,preview,changes=[],bench,page=0,busy=false,selected=0;
async function api(op,data={}){
 const res=await fetch("/"+op,{method:"POST",headers:{"Content-Type":"application/json","X-Session":$('meta[name=session]').content},body:JSON.stringify({repo,...data})});
 if(!res.ok)throw Error(res.status===409?"Preview expired. Preview again.":"Request failed. Check revisions, repository limits and local session.");
 return res.json()
}
async function digest(x){
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(x)))),b=>b.toString(16).padStart(2,"0")).join("")
}
function invalidate(){preview=report=null;selected=0}
async function revisions(a,z){
 invalidate();base=a;candidate=z;changes=[];
 if(repo==="Demo"){
   claims=contract.requirements.map(r=>({requirementId:r.id,candidateRevision:z,claimedStatus:"Completed",source:"Synthetic"}));
   events=[{id:"DEMO",timestamp:"2025-01-01T12:00:00Z",action:"Update settings",file:"settings.json",source:"Synthetic",revision:z}]
 }
 changes=E.compare(...await api("changes",{base,candidate}))
}
async function openRepo(name){
 const next=await api("context",{repo:name});
 const c=E.validate(E.parse(localStorage.getItem("rules:"+name)||json(name==="Demo"?demoRules():{requirements:[],allow:[],deny:[]})));
 const records=await api("history",{repo:name});
 repo=name;ctx=next;contract=c;historyRows=records;claims=[];events=[];
 $("#repo").innerHTML=opts(ctx.repos,repo);
 await revisions(ctx.cases.Baseline||ctx.commits[1]||ctx.commits[0],ctx.cases.Unsafe||ctx.commits[0])
}
function graph(){
 if(!report?.rows.length)return "";
 let r=report.rows[selected],rule=contract.requirements[selected];
 return box("Requirement Evidence Graph",'<select aria-label="Requirement" id="pick">'+opts(report.rows.map(x=>x.id),r.id)+'</select><h3>'+esc(rule.title)+'</h3>'+
 (r.checks.map((x,i)=>{
 let a=rule.checks[i],links=events.filter(e=>e.revision===candidate&&(e.requirements?.includes(r.id)||x.path&&e.file===x.path));
 return '<div class="step">01 · '+esc(x.type)+' → '+esc(x.path||"Policy")+' '+esc(a.pointer)+'<br>Expected · '+esc(typeof a.value==="boolean"?String(a.value):a.value!==undefined?"Configured value (hidden)":x.type)+'</div>'+
 '<div class="step">02 · Advisory events · '+(links.map(e=>esc(e.id)+(e.requirements?.includes(r.id)?" (explicit)":" (file match)")).join(", ")||"No linked observation")+'</div>'+
 '<div class="step">03 · '+short(base)+' '+badge(x.before.status)+' · '+esc(x.before.reason)+'<br>04 · '+short(candidate)+' '+badge(x.after.status)+' · '+esc(x.after.reason)+'</div>'
 }).join("")||"No checks mapped. Add an assertion.")+
 '<div class="step">Outcome · '+badge(r.status)+' · '+esc(r.trend)+' · '+esc(r.audit)+'</div>'+
 (r.status==="Verified"?"":'<p>Review the indicated file or missing evidence, then verify the updated revision.</p>')+btn("Open trace","go3")+btn("Inspect risks","go5"))
}
function audit(){
 let counts={};
 for(let r of report?.rows||[])counts[r.audit]=(counts[r.audit]||0)+1;
 return box("Completion Claim Audit",'<p>'+claims.length+' supplied · Advisory only · '+esc(Object.entries(counts).map(x=>x.join(" ")).join(" · "))+'</p>'+
 contract.requirements.map((r,i)=>{
 let c=claims.find(x=>x.requirementId===r.id);
 return '<div class="line"><b>'+esc(r.id)+'</b>'+esc(c?c.claimedStatus+" · "+c.source:"No claim supplied")+' '+esc(report?.rows[i].audit||"Awaiting review")+(report?btn("Evidence","see"+i):"")+'</div>'
 }).join(""))
}
function scenario(){
 return repo==="Demo"?box("Synthetic demonstration",'<p>Inspect the claims, preview and approve each scenario, then compare the results in Evidence Pack. Uses the current rules.</p>'+btn("A · Unsafe","unsafe")+btn("B · Corrected","correct")+btn("Review claims","go3")+btn("Reset demo rules","reset")):""
}
function overview(){
 let rows=report?.rows||[],count=s=>rows.filter(r=>r.status===s).length;
 return '<p>Every AI Decision Must Be Accountable.</p>'+box(report?report.decision:"Ready for independent review",
 (report?'<p>'+esc(report.time)+' · '+report.ms.toFixed(2)+' ms · '+(report.decision==="Blocked"?"Resolve failed checks, incomplete evidence or policy violations.":"All mapped requirements passed and policy is clear.")+'</p>':"<p>Check committed changes against your requirements. Agent claims never determine approval.</p>")+btn("Preview verification","preview",true)+btn("View changes","go1"))+
 '<div class="grid">'+[["Changed files",changes.length],...["Verified","Failed","Unverified"].map(s=>[s,report?count(s):"—"]),["Regressions",report?rows.filter(r=>r.trend==="Regression").length:"—"],["Policy violations",report?.risks.length??"—"]].map(([k,n])=>'<div class="tile">'+esc(k)+'<b class="'+k.split(" ")[0]+'">'+n+'</b></div>').join("")+'</div>'+
 (rows.length?box("Verified coverage · "+Math.round(count("Verified")/rows.length*100)+"%",'<meter aria-label="Verified coverage" value="'+count("Verified")+'" max="'+rows.length+'"></meter>'+results()):"")+scenario()+graph()+past(3)
}
function results(){
 return (report?.rows||[]).map((r,i)=>'<div class="line"><b>'+esc(r.id)+'</b>'+badge(r.status)+esc(r.trend)+btn("Explain","see"+i)+'</div>').join("")
}
function explorer(){
 return box("Committed snapshots",'<p>Launch with python app.py "path to clone" to add an approved repository.</p>'+["base","candidate"].map((k,i)=>'<label>'+k+' <select id="'+k+'">'+opts(ctx.commits,i?candidate:base)+'</select></label>').join("")+btn("Compare","compare",true))+
 box(changes.length+" changed files",'<input id="filter" aria-label="Search" placeholder="Filter files"> <select aria-label="Change" id="kind">'+opts(["All","A","M","D","R"])+'</select>'+changes.map(x=>'<div class="line filterable" data-kind="'+x.type+'"><span>'+esc(x.type+" · "+(x.from?x.from+" → ":"")+x.path)+'</span>'+esc(contract.requirements.filter(r=>r.checks.some(a=>a.path===x.path)).map(r=>r.id).join(", "))+' '+esc(report?.risks.find(r=>r.path===x.path||r.path===x.from)?.reason)+'</div>').join(""))
}
function requirements(){
 return box("Verification contract",btn("Add requirement","new",true)+btn("Export rules","rules")+contract.requirements.map((r,i)=>'<div class="line"><span>'+esc(r.id+" · "+r.title+" · "+r.priority)+'</span>'+esc(r.checks.length||"Unmapped")+' '+btn("Edit","edit"+i)+btn("Delete","delete"+i)+'</div>').join(""))+
 box("Advanced contract import",'<p>Policy paths are exact. End a directory with /. Empty allow list permits all except prohibited or protected paths.</p><textarea id="raw" aria-label="Contract">'+esc(json(contract))+'</textarea>'+btn("Apply JSON","apply"))
}
function trace(){
 return audit()+box("Observable events · session only",'<input placeholder="Filter events" aria-label="Filter events" id="filter">'+events.map(e=>'<div class="step filterable">'+esc([e.timestamp,e.id,e.agent,e.source,e.action,e.file,e.revision,e.explanation,e.requirements?.join(", ")].filter(Boolean).join(" · "))+'</div>').join("")+'<p>Imported observations and explanations are advisory. Only paste sanitized data.</p><textarea aria-label="Claims and events" id="raw">'+esc(json({claims,events}))+'</textarea>'+btn("Import claims and events","import")+btn("Clear","clear"))
}
function studio(){
 return box("Verification approval",'<p>'+contract.requirements.length+' requirements · '+changes.length+' changes · '+claims.length+' claims</p>'+
 (preview?'<pre>'+esc(json(preview.body))+'</pre><p>Read listed committed files into this local browser and save a restricted summary. Single use · five minutes.</p>'+btn("Approve & run","run",true):btn("Preview verification","preview",true))+results())+graph()+audit()
}
function risk(){
 return report?box("Policy and regression findings",'<input id="filter" placeholder="Search findings" aria-label="Search findings">'+report.risks.map(x=>'<p class="Failed filterable">High · '+esc(x.reason+" · "+x.path)+'</p>').join("")+report.rows.map((r,i)=>'<div class="line filterable"><b>'+esc(r.id)+'</b>'+badge(r.old)+' → '+badge(r.status)+' '+esc(r.trend)+btn("Inspect","see"+i)+'</div>').join("")):box("No current review",btn("Open studio","go4"))
}
function laboratory(){
 return box("Benchmark Laboratory",'<p>Eight synthetic Git cases · three workflows · two passes in reverse order. Timings cover evaluation only. Memory unavailable. Additional rules may explain gains. No productivity inference.</p>'+btn("Run 48 trials","lab",true)+(bench?btn("CSV","csv")+btn("JSON","bench")+
 bench.summary.map(x=>'<section><h2>'+x.arm+'</h2><meter aria-label="Accuracy" value="'+(x.accuracy||0)+'"></meter>'+Object.entries(x).slice(1).map(([k,v])=>'<div class="line"><span>'+k+'</span>'+esc(v===null?"Unavailable":Number(v.toFixed(5)))+'</div>').join("")+'</section>').join("")+'<details><summary>Raw trials</summary><pre>'+esc(json(bench.rows))+'</pre></details>':""))
}
function past(n){
 return box("Recent reviews",historyRows.slice(0,n).map((r,i)=>'<details><summary>'+esc(r.time+" · "+short(r.candidate)+" · "+r.decision+" · "+r.rows.filter(x=>x.status==="Verified").length+"/"+r.rows.length+" verified")+'</summary><pre>'+esc(json(r))+'</pre>'+btn("JSON","json"+i)+btn("Markdown","md"+i)+'</details>').join("")||"No saved reviews")
}
function pack(){return box("Application evidence","Review the restricted local summary before sharing. Competition development records are separate. "+btn("Benchmark exports","go6"))+past(20)}
function render(){
 $("nav").innerHTML=pages.map((p,i)=>([0,4,6].includes(i)?'<small>'+({0:"WORKSPACE",4:"VERIFICATION",6:"INSIGHTS"})[i]+'</small>':"")+btn(p,"go"+i,i===page)).join("");
 $("#ref").textContent=(repo==="Demo"?"DEMO · ":"")+short(base)+" → "+short(candidate);
 $("#ref").title=base+" → "+candidate;
 el.innerHTML="<h1>"+pages[page]+"</h1>"+[overview,explorer,requirements,trace,studio,risk,laboratory,pack][page]()
}

let editing;
function field(name,value=""){return '<label>'+name+' <input class="'+name+'" value="'+esc(value)+'"></label>'}
function addCheck(a={type:"fileExists"}){
 let f=document.createElement("fieldset");
 f.innerHTML='<label>Assertion <select>'+opts(E.types,a.type)+'</select></label>'+field("path",a.path)+field("pointer",a.pointer)+field("value",a.value===undefined?"":a.type.startsWith("text")?a.value:JSON.stringify(a.value))+btn("Remove check","remove");
 const select=f.querySelector("select");
 function adjust(){
 let t=select.value;
 for(let k of ["path","pointer","value"])f.querySelector("."+k).parentNode.hidden=k==="path"?t==="scope":k==="pointer"?!t.startsWith("json"):!["textContains","textAbsent","jsonEquals","configuration"].includes(t)
 }
 select.onchange=adjust;adjust();$("#checks").append(f)
}
function editor(i){
 editing=i;let r=contract.requirements[i]||{checks:[{type:"fileExists"}]};
 el.innerHTML=box("Requirement builder",field("id",r.id)+field("title",r.title)+field("description",r.description)+'<label>Priority <select id="priority">'+opts(["Normal","High","Low"],r.priority)+'</select></label><p>Use /key for a JSON pointer. Enter JSON values for equality and an object for configuration. Use plain text for text checks.</p><div id="checks"></div>'+btn("Add check","add")+'<p>Contract-wide paths · one per line</p>'+["allow","deny"].map(k=>'<label>'+k+'<textarea id="'+k+'">'+esc(contract[k].join("\n"))+'</textarea></label>').join("")+btn("Save","save",true)+btn("Cancel","go2"));
 r.checks.forEach(addCheck)
}
function update(c){
 E.validate(c);
 if(/password|api[_-]?key|-----BEGIN |gh[pousr]_|authorization|secret|bearer /i.test(json(c)))throw Error("Remove sensitive fields before saving");
 localStorage.setItem("rules:"+repo,json(c));contract=c;invalidate();claims=[];events=[]
}
function save(){
 let c=structuredClone(contract);
 for(let k of ["allow","deny"])c[k]=$("#"+k).value.split("\n").filter(Boolean);
 let checks=Array.from(document.querySelectorAll("fieldset"),f=>{
 let a={type:f.querySelector("select").value};
 for(let k of ["path","pointer","value"]){
 let input=f.querySelector("."+k);
 if(!input.parentNode.hidden)a[k]=k==="value"&&!a.type.startsWith("text")?E.parse(input.value):input.value
 }
 return a
 });
 c.requirements[editing]={id:$(".id").value,title:$(".title").value,description:$(".description").value,priority:$("#priority").value,checks};update(c)
}
function importTrace(){
 let d=E.parse($("#raw").value),ids=new Set(),known=id=>contract.requirements.some(r=>r.id===id);
 if(!Array.isArray(d.claims)||!Array.isArray(d.events)||d.events.length>500)throw Error("Supply claims and events arrays");
 for(let c of d.claims){
 if(!known(c.requirementId)||ids.has(c.requirementId)||!["source","claimedStatus","candidateRevision"].every(k=>typeof c[k]==="string"&&c[k]))throw Error("Check claim IDs, source, status and revision");
 ids.add(c.requirementId)
 }
 ids.clear();
 for(let e of d.events){
 if(!["id","timestamp","action","source"].every(k=>typeof e[k]==="string"&&e[k])||ids.has(e.id)||!Number.isFinite(Date.parse(e.timestamp))||e.requirements&&(!Array.isArray(e.requirements)||!e.requirements.every(known)))throw Error("Check event IDs, timestamp, action, source and links");
 ids.add(e.id)
 }
 claims=d.claims;events=d.events.sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp));invalidate()
}
function download(name,s){
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([s],{type:"application/octet-stream"}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function action(k,target){
 let i=Number(k.match(/\d+$/)?.[0]);
 if(k.startsWith("go"))page=i;
 else if(k.startsWith("see")){page=4;selected=i}
 else if(k.startsWith("edit"))return editor(i);
 else if(k.startsWith("delete")){
 if(confirm("Delete requirement and clear session observations?")){let c=structuredClone(contract);c.requirements.splice(i,1);update(c)}
 }
 else if(k.startsWith("json"))return download("review.json",json(historyRows[i]));
 else if(k.startsWith("md"))return download("review.md","# DecisionTrace AI\n\n~~~json\n"+json(historyRows[i])+"\n~~~\n");
 else switch(k){
 case "unsafe":case "correct":await revisions(ctx.cases.Baseline,k==="unsafe"?ctx.cases.Unsafe:ctx.cases.Corrected);page=3;break;
 case "reset":if(confirm("Replace demo rules?")){update(demoRules());await revisions(ctx.cases.Baseline,ctx.cases.Unsafe)}break;
 case "compare":try{await revisions($("#base").value,$("#candidate").value)}finally{render()}break;
 case "new":return editor(contract.requirements.length);
 case "add":return addCheck();
 case "remove":return target.closest("fieldset").remove();
 case "save":save();break;
 case "apply":update(E.parse($("#raw").value));break;
 case "rules":return download("contract.json",json(contract));
 case "import":importTrace();break;
 case "clear":if(confirm("Clear session observations?")){events=[];claims=[];invalidate()}break;
 case "preview":{
 if(!contract.requirements.length)throw Error("Create a requirement first");
 const paths=[...new Set(contract.requirements.flatMap(r=>r.checks.map(a=>a.path)).filter(Boolean))];
 const body={base,candidate,paths,contract:await digest(contract),observations:await digest([claims,events])};
 preview={body,...await api("preview",body)};page=4;break
 }
 case "run":{
 const p=preview;invalidate();render();const start=performance.now();
 const [b,c]=await api("run",{...p.body,ticket:p.ticket});
 const result=E.review(contract,b,c,candidate,claims);
 const record={repo,base,candidate,contract:p.body.contract,time:new Date().toISOString(),ms:performance.now()-start,decision:result.decision,
 rows:result.rows.map(r=>({...r,checks:r.checks.map(({type,before,after})=>({type,before,after}))})),
 findings:result.risks.map(r=>r.reason),changed:result.changes.length,events:events.length,
 limitations:"Local client evaluation. Advisory claims. IDs included; review before sharing. File names, content and agent details withheld."};
 historyRows=await api("history",{save:record});report={...record,...result};page=0;break
 }
 case "lab":{
 const meta=await api("context",{repo:"Demo"});
 bench=lab(await api("lab",{repo:"Demo"}),meta.cases,()=>performance.now());break
 }
 case "bench":return download("benchmark.json",json(bench));
 case "csv":return download("benchmark.csv",csv(bench.rows));
 }
 render();if(k.startsWith("see"))el.querySelector("#pick")?.scrollIntoView();else window.scrollTo(0,0)
}
async function task(fn){
 if(busy)return;busy=true;$("#notice").textContent="Working locally…";el.inert=true;$("#repo").disabled=true;
 try{await fn();$("#notice").textContent=""}
 catch(e){$("#notice").textContent=e instanceof SyntaxError?"Invalid JSON. Check quotes and commas.":e.message;$("#repo").value=repo;if(ctx&&(!el.children.length||$("#notice").textContent.startsWith("Preview expired")))render();window.scrollTo(0,0)}
 finally{busy=false;el.inert=false;$("#repo").disabled=false}
}
document.addEventListener("click",e=>{let k=e.target.dataset.action;if(k)task(()=>action(k,e.target))});
document.addEventListener("input",e=>{
 if(["filter","kind"].includes(e.target.id))for(let node of document.querySelectorAll(".filterable")){
 let kind=$("#kind")?.value;
 node.style.display=node.textContent.toLowerCase().includes($("#filter").value.toLowerCase())&&(!kind||kind==="All"||kind===node.dataset.kind)?"":"none"
 }
});
document.addEventListener("change",e=>{
 if(e.target.id==="pick"){selected=e.target.selectedIndex;render();$("#pick").focus()}
 if(e.target.id==="repo")task(async()=>{try{await openRepo(e.target.value);page=0}finally{render()}})
});
for(let [id,cls] of [["theme","dark"],["menu","closed"]]){
 document.body.classList.toggle(cls,localStorage.getItem(cls)==="true");
 $("#"+id).onclick=()=>localStorage.setItem(cls,document.body.classList.toggle(cls))
}
task(async()=>{await openRepo("Demo");render()})
