const {test}=require('node:test');
const assert=require('node:assert/strict');
const {summary}=require('./vscode/extension.cjs');
const r={rows:[{id:"R1",status:"Failed",checks:[{text:"private"}]}],risks:[],candidate:"b".repeat(40),base:"a".repeat(40)};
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
