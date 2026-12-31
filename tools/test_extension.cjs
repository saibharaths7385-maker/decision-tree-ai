const {test}=require('node:test');
const assert=require('node:assert/strict');
const {summary}=require('./vscode/extension.cjs');
const r={gate:"Blocked",rows:[{id:"R1",status:"Failed",checks:[{id:"C1",status:"Failed",text:"private"}]}],risks:[],candidate:"b".repeat(40),base:"a".repeat(40)};
test("review summary omits raw evidence",()=>{
 const text=summary(JSON.stringify(r));
 assert.match(text,/R1   Failed   1 checks/);
 assert.doesNotMatch(text,/private/);
});
test("ignore unsafe aliases and unsupported decisions",()=>{
 for(const row of [{id:"R1",status:"Complete",checks:[]},{id:"R1\npass",status:"Failed",checks:[]}])
   assert.throws(()=>summary(JSON.stringify({...r,rows:[row]})));
});
test("bound the editor input",()=>assert.throws(()=>summary(" ".repeat(4194305))));
test("reject invalid revision",()=>assert.throws(()=>summary(JSON.stringify({...r,candidate:"secret"}))));

function example(statuses, status, gate='Blocked', risks=[]) {
  const checks=statuses.map((state,i)=>({id:'C'+(i+1),status:state}));
  return JSON.stringify({...r,rows:[{id:'R1',checks,status}],gate,risks});
}
test('never verify an unmapped row',()=>{
  assert.throws(()=>summary(example([],'Verified','Approved')),/row/);
  assert.match(summary(example([],'Unverified')),/Unverified 1/);
});
test('failed check overrides missing evidence in either order',()=>{
  for(const values of [['Failed','Unverified'],['Unverified','Failed']])
    assert.match(summary(example(values,'Failed')),/Failed 1/);
});
test('reject inconsistent assertion summary',()=>{
  assert.throws(()=>summary(example(['Verified','Failed'],'Verified','Approved')),/row/);
});
test('policy findings block even when checks pass',()=>{
  assert.throws(()=>summary(example(['Verified'],'Verified','Approved',[{}])),/gate/);
  assert.match(summary(example(['Verified'],'Verified','Blocked',[{}])),/Policy findings 1/);
});
test('show approved only for complete passing evidence',()=>{
  assert.match(summary(example(['Verified'],'Verified','Approved')),/Reported decision Approved/);
});
test('reject duplicate escaped names in nested objects',()=>{
  assert.throws(()=>summary(JSON.stringify(r).replace('"text":','"te\\u0078t":0,"text":')),/duplicate/);
});
test('ignore braces and key-like literals in supplied text',()=>{
  const input={...r,note:'} "gate": "Approved" ['};
  assert.match(summary(JSON.stringify(input)),/decision Blocked/);
});
test('reject excessive nesting',()=>{
  assert.throws(()=>summary('['.repeat(33)+'0'+']'.repeat(33)),/depth/);
});
test('reject repeated check aliases within a requirement',()=>{
  assert.throws(()=>summary(example(['Verified','Verified'],'Verified','Approved').replace('C2','C1')),/check/);
});
