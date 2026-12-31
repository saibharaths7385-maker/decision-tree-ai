// Run from the project root. Captures only an isolated synthetic fixture.
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dt-tour-'));
 const out=process.env.SHOTS;
 if(!out)throw Error('Set SHOTS to an empty folder');
 const server=spawn(process.env.PYTHON||'python',['app.py','--port','18971',...process.argv.slice(2)],{env:{...process.env,LOCALAPPDATA:dir},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',()=>reject(Error('server failed')))});
 browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 const p=await browser.newPage({viewport:{width:1440,height:810},reducedMotion:'reduce'});
 p.setDefaultTimeout(7500);
 const assert=require("node:assert/strict");
 const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 const click=key=>p.locator('[data-act="'+key+'"]').first().click();
 await p.goto('http://127.0.0.1:18971');
 if(process.argv.length>2){
   await p.click("#owner");
   await click("p1");
   const original=await p.inputValue("#root");
   await click("workspace1");
   await p.waitForFunction(id=>document.querySelector("#root").value!==id,original);
   await click("workspace0");
   await p.waitForFunction(id=>document.querySelector("#root").value===id,original);
   console.log("Approved workspace switch and return passed");
   await p.reload();
 }
 await p.selectOption('#welcomeLanguage','ar');
 await p.click('#fill');
 await p.click('#entry .primary');
 await p.waitForSelector('[data-act=preview]');
 assert.equal(await p.getAttribute('html','dir'),'rtl');
 await p.screenshot({path:path.join(out,'rtl.png')});
 await p.click('#preferences');
 await p.fill('#findLanguage','English');
 await p.selectOption('#language','en');
 await p.click('#closePrefs');
 for(let i=0;i<11;i++){
   await click('preview');
   await click('run');
   await p.waitForSelector('.tag.Blocked');
 }
 await click("p7");
 assert.equal(await p.locator(".historyLine").count(),10);
 await click("olderRuns");
 await p.waitForFunction(()=>document.querySelectorAll(".historyLine").length===11);
 console.log("11 real approvals, older cursor and comparable history passed");
 for(let n=1;n<=8;n++){
   await p.keyboard.press("Alt+"+n);
   await p.waitForFunction(i=>document.querySelector("nav .active")?.dataset.act==="p"+(i-1),n);
   const snapshot=await p.locator("main").ariaSnapshot();
   assert.match(snapshot,/heading/);
   console.log("view",n,"unnamed button entries",snapshot.split("\n").filter(line=>/^\s*- button$/.test(line)).length);
 }
 assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
