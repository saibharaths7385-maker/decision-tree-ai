// Run from the project root. Captures only an isolated synthetic fixture.
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dt-tour-'));
 const out=process.env.SHOTS;
 if(!out)throw Error('Set SHOTS to an empty folder');
 const server=spawn(process.env.PYTHON||'python',['app.py','--port','18968'],{env:{...process.env,LOCALAPPDATA:dir},stdio:['ignore','pipe','inherit']});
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
 await p.goto('http://127.0.0.1:18968');
 const start=Date.now();
 await p.click('#judge');
 for(let i=1;i<=11;i++){
   await p.waitForFunction(i=>document.querySelector('#tour').innerText.includes(i+' / 11'),i);
   if([1,5,7,10].includes(i))await p.screenshot({path:path.join(out,'judge'+i+'.png')});
   if(i===7){
     await click('fix1');
     await p.waitForSelector('#copyState:not(:empty)');
   }
   if(i===5)await p.waitForSelector('.tag.Blocked');
   if(i===10)await p.waitForSelector('#older');
   if(i===11){
     const [file]=await Promise.all([p.waitForEvent('download'),click('json0')]);
     assert.equal(JSON.parse(fs.readFileSync(await file.path())).gate,'Approved');
     break;
   }
   await click(i===4||i===9?'run':'judgeNext');
 }
 console.log("Automated journey ms",Date.now()-start);
 assert.equal(await p.locator('.historyLine').count(),2);
 await p.selectOption('#state','Failed');
 assert.equal(await p.locator('.historyLine').count(),1);
 await click('judgeExit');
 for(const width of [320,360,390,768,1024,1280,1366,1440,1920]){
   await p.setViewportSize({width,height:850});
   for(let i=1;i<=8;i++){
     await p.keyboard.press('Alt+'+i);
     await p.waitForFunction(i=>document.querySelector('nav .active')?.dataset.act==='p'+(i-1),i);
     const size=await p.evaluate(()=>document.documentElement.scrollWidth);
     if(size>width+1)console.log('overflow',width,i,size);
   }
 }
 for(const zoom of [1,1.25,1.5,2]){
   await p.evaluate(x=>document.body.style.zoom=x,zoom);
   assert.ok(await p.locator('#reference').isVisible());
 }
 assert.deepEqual(errors,[]);
 console.log("Judge and history passed, 72 view checks, CSS zoom on Evidence Pack");
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
