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
