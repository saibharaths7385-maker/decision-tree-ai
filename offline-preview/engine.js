"use strict";
function decisionTrace(){
 const V="Verified",F="Failed",U="Unverified";
 const types=["fileExists","fileAbsent","textContains","textAbsent","jsonExists","jsonEquals","unchanged","scope","configuration"];
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 function requireThat(ok,message){if(!ok)throw Error(message)}
 function path(p){return typeof p==="string"&&p.length<=200&&!/[\\:\x00-\x1f]/.test(p)&&p.split("/").every(s=>s&&s!=="."&&s!==".."&&s.toLowerCase()!==".git")}
 function parse(s){
   // Validate duplicate object keys even when represented by escapes.
   const value=JSON.parse(s), stack=[];
   for(const [token] of s.matchAll(/"(?:\\.|[^"\\])*"\s*:?|[{}]/g)){
     if(token==="{")stack.push(new Set());
     else if(token==="}")stack.pop();
     else if(token.endsWith(":")){
       const key=JSON.parse(token.slice(0,-1)),keys=stack.at(-1);
       requireThat(!keys.has(key),"Duplicate JSON field");keys.add(key);
     }
   }
   return value
 }
 function validate(c){
   let ids=new Set(),count=0;
   function keys(x,list){requireThat(x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).every(k=>list.includes(k)),"Unexpected property")}
   keys(c,["requirements","allow","deny"]);
   for(let list of [c.allow,c.deny])requireThat(Array.isArray(list)&&list.length<=100&&list.every(p=>typeof p==="string"&&path(p.replace(/\/$/,""))),"Invalid policy path");
   requireThat(Array.isArray(c.requirements)&&c.requirements.length<=100,"Expected up to 100 requirements");
   for(let r of c.requirements){
     keys(r,["id","title","description","priority","checks"]);
     requireThat(typeof r.id==="string"&&/^[A-Za-z][\w-]{0,39}$/.test(r.id)&&!ids.has(r.id),"Invalid or duplicate ID");ids.add(r.id);
     requireThat(typeof r.title==="string"&&r.title.trim()&&r.title.length<=120&&typeof (r.description??"")==="string"&&["High","Normal","Low"].includes(r.priority)&&Array.isArray(r.checks),"Invalid title, priority or checks");
     for(let a of r.checks){
       const t=a.type;
       requireThat(++count<=150&&types.includes(t),"Invalid or excessive checks");
       keys(a,["type",...t==="scope"?[]:["path"],...t.startsWith("json")?["pointer"]:[],...["textContains","textAbsent","configuration","jsonEquals"].includes(t)?["value"]:[]]);
       requireThat(t==="scope"||path(a.path),"Use relative file paths");
       if(t.startsWith("text"))requireThat(typeof a.value==="string"&&a.value.length>0,"Enter text");
       if(t.startsWith("json"))requireThat(typeof a.pointer==="string"&&/^\/(?:[^~]|~[01])*$/.test(a.pointer),"Use a JSON pointer like /app/debug");
       const scalar=v=>v===null||["string","boolean"].includes(typeof v)||Number.isSafeInteger(v);
       if(t==="jsonEquals")requireThat(scalar(a.value),"Expected string, safe integer, boolean or null");
       if(t==="configuration")requireThat(a.value&&typeof a.value==="object"&&!Array.isArray(a.value)&&Object.keys(a.value).length>0&&Object.values(a.value).every(scalar),"Enter a flat JSON object")
     }
   }
   return c
 }
 function compare(b,c){
   const changes=[];
   for(let p of new Set([...Object.keys(b),...Object.keys(c)])){
     let type=!own(b,p)?"A":!own(c,p)?"D":b[p].oid!==c[p].oid?"M":"";
     if(type)changes.push({path:p,type})
   }
   for(let a of changes.filter(x=>x.type==="A")){
     let d=changes.find(x=>x.type==="D"&&b[x.path].oid===c[a.path].oid);
     if(d){a.type="R";a.from=d.path;d.type=""}
   }
   return changes.filter(x=>x.type)
 }
 function review(contract,b,c,revision,claims=[]){
   validate(contract);
   const changes=compare(b,c),risks=[];
   for(let x of changes)for(let p of [x.path,x.from].filter(Boolean)){
     const match=s=>s.endsWith("/")?p.startsWith(s):p===s;
     let reason=/(^|\/)(\.env(\.|$)|\.github\/workflows\/)|\.(pem|key)$/i.test(p)?"Protected":contract.deny.some(match)?"Prohibited":contract.allow.length&&!contract.allow.some(match)?"Outside scope":"";
     if(reason)risks.push({path:p,reason})
   }
   function check(a,tree){
     let t=a.type,p=a.path,exists=own(tree,p),s=exists?tree[p].text:null;
     const outcome=(ok,msg)=>({status:ok?V:F,reason:msg}), unknown=reason=>({status:U,reason});
     if(t==="scope")return outcome(tree===b||!risks.length,tree===b||!risks.length?"Scope clear":"Review restricted changes");
     if(t==="unchanged")return !own(b,p)?unknown("Missing reference file"):outcome(exists&&b[p].oid===tree[p].oid,exists&&b[p].oid===tree[p].oid?"Identical object":"Object changed or removed");
     if(t.startsWith("file"))return outcome(exists===(t==="fileExists"),exists?"File present":"File missing");
     if(typeof s!=="string")return unknown(exists?"Unsupported, sensitive or oversized file":"Missing evidence file");
     if(t.startsWith("text"))return outcome(s.includes(a.value)===(t==="textContains"),s.includes(a.value)?"Text present":"Text absent");
     let v;try{v=parse(s)}catch{return unknown("Invalid or ambiguous JSON. Repair and rerun.")}
     if(t==="configuration"){
       let ok=v!==null&&typeof v==="object"&&!Array.isArray(v)&&Object.entries(a.value).every(([k,val])=>own(v,k)&&v[k]===val);
       return outcome(ok,ok?"Settings match":"Check missing or different settings")
     }
     for(let part of a.pointer.slice(1).split("/")){
       let k=part.replace(/~1/g,"/").replace(/~0/g,"~");
       if(!v||typeof v!=="object"||!own(v,k)||(Array.isArray(v)&&!/^(0|[1-9]\d*)$/.test(k)))return outcome(false,"Field missing");
       v=v[k]
     }
     let ok=t==="jsonExists"||v===a.value;
     return outcome(ok,ok?"Field satisfies assertion":"Value or type differs. Review setting.")
   }
   const status=arr=>arr.some(x=>x.status===F)?F:arr.length&&arr.every(x=>x.status===V)?V:U;
   const rows=contract.requirements.map(r=>{
     let checks=r.checks.map(a=>({type:a.type,path:a.path,before:check(a,b),after:check(a,c)}));
     let old=status(checks.map(x=>x.before)),now=status(checks.map(x=>x.after));
     let trend=old===V&&now===F?"Regression":old===V&&now===U?"Lost coverage":old===F&&now===V?"Resolved":old===F&&now===F?"Persistent failure":"—";
     let claim=claims.find(x=>x.requirementId===r.id);
     let audit=!claim?"No claim supplied":claim.claimedStatus!=="Completed"||!(/^[a-f0-9]{40}$/.test(claim.candidateRevision))?"Unsupported claim format":claim.candidateRevision!==revision?"Stale claim":now===V?"Supported claim":now===F?"Contradicted claim":"Insufficient evidence";
     return {id:r.id,status:now,old,trend,checks,audit}
   });
   return {rows,changes,risks,decision:status(rows)===V&&!risks.length?"Approved":"Blocked"}
 }
 return {review,validate,parse,types,compare}
}
