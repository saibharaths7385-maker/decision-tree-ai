// Run from the project root. Captures only an isolated synthetic fixture.
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dt-tour-'));
 const out=process.env.SHOTS;
 if(!out)throw Error('Set SHOTS to an empty folder');
 const server=spawn(process.env.PYTHON||'python',['app.py','--port','18966'],{env:{...process.env,LOCALAPPDATA:dir},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',()=>reject(Error('server failed')))});
 browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 const p=await browser.newPage({viewport:{width:1440,height:810},reducedMotion:'reduce'});
 p.setDefaultTimeout(7500);
 const act=key=>p.locator('[data-act="'+key+'"]').first().click();
 const frames=[];
 async function capture(label){
   await p.waitForTimeout(400);
   const name=String(frames.length).padStart(2,'0');
   await p.screenshot({path:path.join(out,name+'.png')});
   fs.writeFileSync(path.join(out,name+'.txt'),label);
   frames.push(name);
 }
 await p.goto('http://127.0.0.1:18966');
 await p.click('#fill');
 await capture('Can an AI change pass review just because the agent says it is complete?');
 await p.click('#entry .primary');
 await p.waitForSelector('[data-act=unsafe]');
 await capture('DecisionTrace AI   /   Local verification on two real Git commits in a synthetic repository.');
 await act('touraudit');
 await capture('Four completion claims. Each one is advisory until the checks run.');
 await act('preview');
 await p.waitForSelector('[data-act=run]');
 await capture('Inspect the rules, then explicitly approve the read. No repository code runs.');
 await act('run');await p.waitForSelector('.tag.Blocked');
 await capture('Blocked   /   Only four requirements verified. A protected workflow also changed.');
 await act('audit');await p.waitForSelector('[data-act=graph1]');
 await capture('Two claims contradicted. Missing evidence stays separate from a proven failure.');
 await act('graph1');
 await p.locator('.flow').first().scrollIntoViewIfNeeded();
 await capture('Follow the login requirement to its assertion, file and before-and-after evidence.');
 await act('p0');await act('corrected');
 await p.waitForSelector('[data-act=tourpreview]');
 await capture('Switch to the corrected candidate. Keep the same baseline and contract.');
 await act('preview');await act('run');await p.waitForSelector('.tag.Approved');
 await capture('Approved   /   All nine requirements verified. No policy violations.');
 await act('tourpair1');
 await act('onlyChanges');
 await capture('Five requirements newly verified. Compare the actual evidence behind each decision.');
 await act('brief0');
 await capture('Take the evidence with you as a printable brief, offline report or PR checklist.');
 await act('p7');
 await capture('Check a downloaded JSON file against the saved local review. Even a one-byte edit counts.');
 await act('p6');await act('campaign');
 await p.waitForSelector('[data-act=labcsv]',{timeout:90000});
 await capture('Test the evaluator too. Compare 48 synthetic trials, including a matched-check control.');
 await act('p0');
 await capture('DecisionTrace AI   /   Review the evidence before trusting the claim.');
 console.log(frames.length,'captured views');
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
