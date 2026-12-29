function demoRules(health=true){
 const requirements=[["Theme","theme","dark"],["Login","login",true],["Debug","debug",false],...health?[["Health","ok",true]]:[]].map(([id,k,value])=>({
 id,title:"Check "+k,priority:"High",checks:[{type:"jsonEquals",pointer:"/"+k,value,path:id==="Health"?"health.json":"settings.json"}]}));
 return {requirements,allow:["settings.json","health.json"],deny:[".github/workflows/"]}
}
function lab(trees,hashes,clock){
 const truth={Corrected:true,Reordered:true,Wrong:false,Login:false,Debug:false,Workflow:false,Missing:false,Malformed:false};
 const engine=decisionTrace(),rules=demoRules(false),rows=[],summary=[];
 function settings(tree){
   let s=tree["settings.json"].text;
   if(typeof s!=="string")throw Error("Missing input");
   try{return engine.parse(s)}catch{return null}
 }
 const arms={
 Syntax:t=>settings(t)!==null,
 DecisionTrace:(t,name)=>engine.review(rules,trees.Baseline,t,hashes[name]).decision==="Approved",
 Matched:t=>{
   let v=settings(t);
   return !!v&&v.theme==="dark"&&v.login===true&&v.debug===false&&t[".github/workflows/check.yml"].oid===trees.Baseline[".github/workflows/check.yml"].oid
 }};
 for(let [name,expected] of Object.entries(truth))for(let repeat of [1,2]){
   let order=Object.keys(arms);
   if(repeat===2)order.reverse();
   for(let arm of order){
     let start=clock(),approved=null;
     try{approved=arms[arm](trees[name],name)}catch{}
     rows.push({name,arm,repeat,expected,approved,error:approved===null,ms:clock()-start,baseline:hashes.Baseline,candidate:hashes[name]})
   }
 }
 for(let arm of Object.keys(arms)){
   let all=rows.filter(x=>x.arm===arm),valid=all.filter(x=>!x.error);
   let tp=0,tn=0,fp=0,fn=0;
   for(let x of valid)x.expected?(x.approved?tn++:fp++):(x.approved?fn++:tp++);
   const ratio=(a,b)=>b?a/b:null;
   summary.push({arm,accuracy:ratio(tp+tn,valid.length),falseApproval:ratio(fn,tp+fn),falseBlock:ratio(fp,tn+fp),precision:ratio(tp,tp+fp),recall:ratio(tp,tp+fn),errors:all.length-valid.length,
     disagreements:all.filter((x,i)=>i%2&&x.approved!==all[i-1].approved).length,
     meanMs:ratio(valid.reduce((n,x)=>n+x.ms,0),valid.length)})
 }
 return {summary,rows}
}
function csv(rows){
 function cell(x){let s=String(x);return '"'+(/^\s*[=+\-@]/.test(s)?"'":"")+s.replaceAll('"','""')+'"'}
 return [Object.keys(rows[0]),...rows.map(x=>Object.values(x))].map(row=>row.map(cell).join(",")).join("\r\n")
}
