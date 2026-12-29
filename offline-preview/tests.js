function testSuite(){
 const E=decisionTrace(),V="Verified",F="Failed",U="Unverified",rev="a".repeat(40),passed=[];
 function eq(name,a,b){if(a!==b)throw Error(name+" got "+a+" expected "+b);passed.push(name)}
 function reject(name,f){let bad=false;try{f()}catch{bad=true}eq(name,bad,true)}
 const tree=text=>text===undefined?{}:{file:{text,oid:String(text)}};
 const rule=checks=>({requirements:[{id:"Req",title:"Example",priority:"High",checks}],allow:[],deny:[]});
 function row(checks,text,base=text,claims=[]){return E.review(rule(checks),tree(base),tree(text),rev,claims).rows[0]}
 const a=(type,value,pointer)=>({type,path:"file",...value===undefined?{}:{value},...pointer?{pointer}:{}});
 for(let [type,value,pointer,input,expected] of [
 ["fileExists",undefined,null,"",V],["fileExists",undefined,null,undefined,F],
 ["fileAbsent",undefined,null,"",F],["fileAbsent",undefined,null,undefined,V],
 ["textContains","foo",null,"foobar",V],["textContains","foo",null,"bar",F],
 ["textAbsent","foo",null,"bar",V],["textAbsent","foo",null,"foo",F],
 ["jsonExists",undefined,"/x",'{"x":null}',V],["jsonExists",undefined,"/x","{}",F],
 ["jsonEquals",null,"/x",'{"x":null}',V],["jsonEquals",false,"/x",'{"x":0}',F],
 ["jsonEquals",0,"/x",'{"x":0}',V],["jsonEquals","","/x",'{"x":""}',V],
 ["jsonEquals",true,"/x/0",'{"x":[true]}',V],["jsonEquals",true,"/a~1b",'{"a/b":true}',V],
 ["jsonEquals",true,"/x","{",U],["jsonEquals",true,"/x",undefined,U],
 ["configuration",{x:false},null,'{"x":false}',V],["configuration",{x:0},null,'{"x":false}',F],
 ["unchanged",undefined,null,"a",V],["jsonExists",undefined,"/length","[]",F],
 ["jsonExists",undefined,"/x",'{"x":1,"x":2}',U],["textAbsent","a",null,null,U]
 ])eq(type+" "+input+" "+String(value),row([a(type,value,pointer)],input).status,expected);
 let checks=[a("textContains","ok")];
 eq("unmapped",row([],"ok").status,U);
 eq("changed",row([a("unchanged")],"b","a").status,F);
 eq("regression",row(checks,"bad","ok").trend,"Regression");
 eq("resolved",row(checks,"ok","bad").trend,"Resolved");
 eq("lost",row(checks,null,"ok").trend,"Lost coverage");
 eq("persistent",row(checks,"bad","bad").trend,"Persistent failure");
 eq("failure dominates",row([...checks,a("jsonExists",undefined,"/x")],"bad").status,F);
 for(let [input,status,hash,expected] of [["ok","Completed",rev,"Supported claim"],["bad","Completed",rev,"Contradicted claim"],[null,"Completed",rev,"Insufficient evidence"],["ok","Completed","b".repeat(40),"Stale claim"],["ok","Done",rev,"Unsupported claim format"]]){
 eq(expected,row(checks,input,input,[{requirementId:"Req",claimedStatus:status,candidateRevision:hash}]).audit,expected)}
 eq("no claim",row(checks,"ok").audit,"No claim supplied");
 for(let p of ["../bad","/root","a\\b","a/./b",".git/config"])reject(p,()=>E.validate(rule([{type:"fileExists",path:p}])));
 reject("unknown",()=>E.validate(rule([a("exec")])));
 reject("pointer",()=>E.validate(rule([a("jsonExists",undefined,"x")])));
 reject("escaped duplicate",()=>E.parse('{"a":1,"\\u0061":2}'));
 let r=rule(checks);r.requirements.push(r.requirements[0]);reject("duplicate id",()=>E.validate(r));
 let s=rule([{type:"scope"}]);s.allow=["file"];s.deny=["file"];
 eq("deny wins",E.review(s,{},tree("a"),rev).decision,"Blocked");
 eq("protected",E.review(rule(checks),tree("ok"),{...tree("ok"),".env":{oid:"b"}},rev).risks.length,1);
 eq("rename",E.compare(tree("ok"),{other:tree("ok").file})[0].from,"file");
 eq("CSV injection",csv([{x:"=test"}]).includes("'="),true);
 const cases={},hashes={};
 for(let name of ["Baseline","Corrected","Reordered","Login","Debug","Workflow","Malformed","Missing","Wrong"]){
 let obj={theme:["Wrong","Baseline"].includes(name)?"light":"dark",login:name!=="Login",debug:name==="Debug"};
 if(name==="Missing")delete obj.login;
 let text=name==="Malformed"?"{":JSON.stringify(obj,name==="Reordered"?["login","debug","theme"]:undefined);
 cases[name]={"settings.json":{text,oid:text},".github/workflows/check.yml":{oid:name==="Workflow"?"new":"old"}};
 hashes[name]=rev
 }
 let b=lab(cases,hashes,Date.now);
 eq("trial count",b.rows.length,48);
 eq("syntax false approvals",b.summary[0].falseApproval,5/6);
 eq("engine accuracy",b.summary[1].accuracy,1);
 eq("matched accuracy",b.summary[2].accuracy,1);
 eq("repeatability",b.summary[1].disagreements,0);
 eq("operational errors",lab({},hashes,Date.now).summary[0].errors,16);
 eq("zero denominator",lab({},hashes,Date.now).summary[0].precision,null);
 return {passed,metrics:b.summary.map(({meanMs,...x})=>x)}
}

if(typeof require!=="undefined"){
 const fs=require("node:fs");
 const result=new Function(fs.readFileSync("engine.js","utf8")+"\n"+fs.readFileSync("lab.js","utf8")+"\nreturn ("+testSuite.toString()+")()")();
 console.log(result.passed.length,"checks passed",result.metrics)
}
