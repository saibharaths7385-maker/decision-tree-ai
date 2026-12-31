import {test} from 'node:test';
import assert from 'node:assert/strict';
import {comparable,transitions,standalone,handoff} from '../static/review.js';
const a={id:"a",repository:"demo",hash:"contract",base:"base",candidate:"first",gate:"Blocked",risks:[],
  rows:[{id:"R1",status:"Failed",checks:[],audit:{result:"Contradicted claim"}}]};
const b={...a,id:"b",candidate:"second",gate:"Approved",rows:[{id:"R1",status:"Verified",checks:[]}]};
for(const field of ["repository","hash","base","id","rows"]){
  test("reject mismatched or repeated "+field,()=>{
    const other={...b,[field]:field==="rows"?[{id:"R2"}]:field==="id"?a.id:"another"};
    assert.equal(comparable(a,other),false);
    assert.throws(()=>transitions(a,other));
  });
}
test("compare identical rules and reverse direction",()=>{
  assert.equal(transitions(a,b)[0].change,"Now verified");
  assert.equal(transitions(b,a)[0].change,"Now failing");
});
test("missing evidence remains distinct from failure",()=>{
  const unknown={...b,rows:[{...b.rows[0],status:"Unverified"}]};
  assert.equal(transitions(a,unknown)[0].change,"Evidence needed");
});
test("claims do not determine verification changes",()=>{
  const altered={...a,id:"other",rows:[{...a.rows[0],audit:{result:"Stale claim"}}]};
  assert.equal(transitions(a,altered)[0].change,"Claim changed");
});
test("offline report escapes markup and ignores extra properties",()=>{
  const html=standalone({...a,private:"DO_NOT_EXPORT",risks:[{reason:"<script>unsafe</script>"}]});
  assert.ok(html.includes("&lt;script&gt;"));
  assert.doesNotMatch(html,/<script|DO_NOT_EXPORT/);
});
test("review checklist separates contradictory claims and passing changes",()=>{
  assert.match(handoff(a),/Contradicted claim/);
  assert.doesNotMatch(handoff(b),/\[ \]/);
});

import {languages,words,guideWords} from '../static/languages.js';
for(const [key,name] of languages){
  test(name+" has every navigation and guide label",()=>{
    for(const list of [words,guideWords]){
      assert.equal(list(key).length,list("en").length);
      assert.ok(list(key).every(label=>label.trim().length>0));
    }
  });
}

import {term,technical} from '../static/languages.js';
test("technical labels cover every supported locale without empty cells",()=>{
  assert.equal(new Set(technical.map(r=>r[0])).size,technical.length);
  for (const row of technical){
    assert.equal(row.length,languages.length);
    assert.ok(row.every(cell=>cell.trim()&&!/[<>]/.test(cell)));
  }
  assert.equal(term(27,'es'),'Revisar antes de ejecutar');
  assert.equal(term(27,'en'),'Review before execution');
});

import {reviewQueue} from "../static/review.js";
test("findings prioritize regressions and preserve the report",()=>{
 const rows=[
   {status:"Verified"},
   {status:"Unverified"},
   {status:"Failed",trend:"Regression"},
   {status:"Failed",audit:{result:"Contradicted claim"}}
 ];
 const requirements=["Normal","Low","Low","High"].map(priority=>({priority}));
 const before=JSON.stringify(rows);
 const indices=filter=>reviewQueue({rows},requirements,filter).map(x=>x.index);
 assert.deepEqual(indices("open"),[2,3,1]);
 assert.deepEqual(indices("claims"),[3]);
 assert.deepEqual(indices("regressions"),[2]);
 assert.deepEqual(indices("gaps"),[1]);
 assert.equal(JSON.stringify(rows),before);
});

import {fileFindings} from "../static/review.js";
test("file view ranks distinct requirements and excludes passing and unmapped checks",()=>{
  const fail=id=>({id,status:"Failed"});
  const rows=[
    {status:"Failed",checks:[fail("C1"),fail("C2"),fail("C2"),fail("C4")]},
    {status:"Unverified",checks:[{id:"C2",status:"Unverified"},{id:"C3",status:"Verified"}]},
    {status:"Unverified",checks:[]}
  ];
  const groups=fileFindings({rows},rows,["a","b","c",null].map(path=>({path})));
  assert.deepEqual(groups.map(([path,map])=>[path,map.size]),[["b",2],["a",1]]);
  assert.equal(groups[0][1].get(1)[0].status,"Unverified");
});

import {guidance,compareReplay} from '../static/review.js';
for(const [reason,type,expected] of [
 ["Typed value mismatch","jsonEquals","exact type"],
 ["Required field missing","jsonExists","JSON pointer"],
 ["Malformed JSON","jsonEquals","syntax"],
 ["Required file missing","fileExists","regular file"],
 ["Unexpected file","fileAbsent","prohibited file"],
 ["Mode or object differs","unchanged","file mode"],
 ["Literal rule failed","textContains","Add the required"],
 ["Literal rule failed","textAbsent","Remove the prohibited"],
 ["Unsupported encoding","textAbsent","UTF-8"],
 ["Unsupported file type","fileExists","without following"],
 ["Unsupported baseline","unchanged","baseline object"],
 ["Policy violation","scope","protected files"],
 ["unknown secret","unknown","input limits"]
]){
 test("remedy for "+type+" "+reason,()=>{
   const s=guidance({id:"R4",checks:[{status:"Failed",reason,id:"C1",observed:"secret"}]},[{type,path:"secret"}]);
   assert.ok(s.includes(expected)&&s.includes("R4 C1")&&s.includes("approval"));
   assert.ok(!s.includes("secret"));
 });
}
test("missing mapping cannot prompt a repair to code",()=>assert.match(guidance({checks:[]},[]),/Map an assertion/));
test("no correction for successful check",()=>assert.equal(guidance({checks:[{status:"Verified"}]},[]),""));
test("claim correction uses no supplied prose",()=>{
 const s=guidance({id:"sensitive",checks:[],audit:{result:"Contradicted claim",explanation:"sensitive"}},[]);
 assert.ok(!s.includes("sensitive")&&s.includes("Reconcile"));
});
test("stale claim even on verified check",()=>assert.match(guidance({checks:[{status:"Verified"}],audit:{result:"Stale claim"}},[]),/revision/));
const recorded={...a,rows:[{id:"R1",status:"Failed",checks:[{id:"C1",status:"Failed",reason:"Unexpected file"}]}]};
for(const [name,change,result] of [
 ["timing",r=>r.elapsedMs=900,"Reproduced"],
 ["memory",r=>r.rows[0].checks[0].repeat=true,"Reproduced"],
 ["claim",r=>r.rows[0].audit={result:"Stale claim"},"Reproduced"],
 ["rule",r=>r.hash="other","Stale contract"],
 ["candidate",r=>r.candidate="other","Revision unavailable"],
 ["base",r=>r.base="other","Revision unavailable"],
 ["repository",r=>r.repository="other","Revision unavailable"],
 ["empty",r=>r.rows=[],"Missing evidence"],
 ["no checks",r=>r.rows[0].checks=[],"Missing evidence"],
 ["unsupported",r=>r.rows[0].checks[0].status="Unverified","Missing evidence"],
 ["missing reason",r=>delete r.rows[0].checks[0].reason,"Missing evidence"],
 ["reason changed",r=>r.rows[0].checks[0].reason="Other","Different result"],
 ["different policy",r=>r.risks.push({file:"F1"}),"Different result"],
 ["different decision",r=>r.gate="Approved","Different result"],
 ["changed observation",r=>r.rows[0].checks[0].observed=false,"Different result"]
])test("replay checks "+name,()=>{
 const copy=structuredClone(recorded);
 change(copy);
 assert.equal(compareReplay(recorded,copy),result);
});
import {help} from "../static/languages.js";
test("each locale has an offline three-step guide",()=>{
  for(const [key] of languages){
    assert.equal(help[key].split("|").filter(Boolean).length,3);
    assert.ok(term(57,key));
  }
});
