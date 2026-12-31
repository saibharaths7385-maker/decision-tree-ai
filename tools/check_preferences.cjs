// Optional development dependency: Playwright and Chromium. No live audio.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dt-ui-'));
 const url='http://127.0.0.1:18965';
 const server=spawn(process.env.PYTHON||'python',['app.py','--port','18965'],{env:{...process.env,LOCALAPPDATA:dir},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',()=>reject(Error('server failed')))});
 browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--use-fake-device-for-media-stream']});
 const context=await browser.newContext({permissions:['microphone']});
 const p=await context.newPage(), errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(m.type()==='error')console.log(m.text())});
 p.setDefaultTimeout(4500);
 const click=s=>p.click(s), shot=name=>process.env.SHOTS?p.screenshot({path:path.join(process.env.SHOTS,name+'.png')}):null;
 await p.goto(url);
 await p.waitForSelector('#welcome[open]');
 await shot('entry');
 await click('#fill');await p.fill('#pass','wrong');await click('#entry .primary');
 assert.ok(await p.textContent('#loginError'));
 for(const code of ['ml','mr','bn','gu','pa','ja','zh','pt','ko','ar','hi','kn','ta','te','es','de','fr','en']){
   await p.selectOption('#welcomeLanguage',code);
   assert.equal(await p.getAttribute('html','lang'),code);
   assert.equal(await p.getAttribute('html','dir'),code==='ar'?'rtl':'ltr');
   assert.equal(await p.locator('#guideHelp li').count(),3);
   if(code==='ar')await shot("arabic");
 }
 async function login(){await click('#fill');await click('#entry .primary');await p.waitForSelector('[data-act=preview]')}
 await login();
 await shot("home");
 await p.keyboard.press('Control+k');
 await p.fill("#findText","requirements");
 await p.keyboard.press("Enter");
 await p.waitForSelector("#allow");
 for(let i=0;i<8;i++){await click('nav [data-act=p'+i+']');await p.waitForSelector('section h1')}
 await click('nav [data-act=p0]');
 await click('#preferences');
 await p.selectOption('#palette','dark');
 await click('#contrast');
 assert.equal(await p.getAttribute('#contrast','aria-pressed'),'true');
 await click('#contrast');
 await click('#larger');
 await p.selectOption('#language','te');
 await click('#startMic');
 await p.waitForFunction(()=>document.getElementById('level').value>0);
 await shot('settings');
 await click('#stopMic');
 await click('#startMic');
 await p.waitForFunction(()=>document.getElementById('level').value>0);
 await click('#closePrefs');
 await p.waitForFunction(()=>document.getElementById('stopMic').disabled);
 await p.reload();await login();
 assert.equal(await p.getAttribute('html','lang'),'te');
 assert.equal(await p.textContent('#resetSize'),'110%');
 assert.ok(await p.evaluate(()=>document.body.classList.contains('dark')));
 await click('#preferences');
 await p.selectOption('#language','en');
 await context.clearPermissions(); await context.grantPermissions(['geolocation'],{origin:url});
 await click('#startMic');
 await p.waitForFunction(()=>document.getElementById('micStatus').textContent.includes('denied'));
 await p.selectOption('#language','en');
 await click('#resetSize');await p.selectOption('#palette','light');await click('#closePrefs');
 for(const [scenario,gate] of [['unsafe','Blocked'],['corrected','Approved']]){
   await click('[data-act='+scenario+']');
   await click('[data-act=preview]');
   await click('[data-act=run]');
   await p.waitForSelector('.tag.'+gate);
   await shot(scenario);
   if(scenario==='corrected'){
     assert.equal(await p.locator('.severity.success').count(),5);
     assert.ok((await p.textContent('.delta')).includes('5 Newly verified'));
   }
   if(scenario==='unsafe'){
     await click('[data-queue=files]');
     assert.match(await p.textContent('.file-group summary'),/settings.json · 3 requirements/);
     assert.equal(await p.locator('.file-group[open] .issue').count(),3);
     await p.locator('.file-group[open] .issue').first().click();
     await p.waitForSelector('#pick');
     await click('nav [data-act=p0]');
     await click('[data-queue=claims]');
     assert.equal(await p.locator('.issue').count(),2);
     await click('[data-queue=gaps]');
     assert.equal(await p.locator('.issue').count(),2);
     await click('[data-filter-outcome=Failed]');
     assert.equal(await p.locator('details[data-state]:visible').count(),3);
     await p.keyboard.press('Control+k');
     await p.fill('#findText','REQ-02');
     await p.keyboard.press('Enter');
     await p.waitForSelector('#pick');
     assert.equal(await p.locator('#pick').evaluate(el=>el.selectedIndex),1);
     await click('nav [data-act=p0]');
     await click('#theme');
     await shot('night');
     await p.setViewportSize({width:360,height:810});
     await shot('mobile');
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
     await p.setViewportSize({width:1280,height:720});
     await click('#theme');
   }
   console.log(scenario,gate);
 }
 await click('[data-act^=tourpair]');
 await p.waitForSelector('.proof-row');
 assert.equal(await p.locator('.proof-row').count(),9);
 await shot('comparison');
 await click('[data-act=onlyChanges]');
 assert.equal(await p.locator('.proof-row:visible').count(),5);
 await click('[data-act=brief0]');
 await p.waitForSelector('.proof');
 await shot('brief');
 const pdf=await p.pdf({format:'A4',printBackground:true});
 assert.ok(pdf.length>5000);
 if(process.env.SHOTS)fs.writeFileSync(path.join(process.env.SHOTS,'brief.pdf'),pdf);
 for(const action of ['standalone','handoff']){
   const [item]=await Promise.all([p.waitForEvent('download'),click('[data-act='+action+']')]);
   const contents=fs.readFileSync(await item.path(),'utf8');
   assert.ok(contents.includes('Approved'));
   assert.ok(!contents.includes('settings.json'));
   if(action==='standalone')assert.ok(contents.includes('Before and after')&&!contents.includes('<script'));
 }
 await click('nav [data-act=p7]');
 const [json]=await Promise.all([p.waitForEvent('download'),click('[data-act=json0]')]);
 const original=fs.readFileSync(await json.path());
 const [summary]=await Promise.all([p.waitForEvent('download'),click('[data-act=pdf0]')]);
 const report=fs.readFileSync(await summary.path());
 assert.ok(report.toString().startsWith("%PDF-1.4"));
 if(process.env.SHOTS)fs.writeFileSync(path.join(process.env.SHOTS,'summary.pdf'),report);
 await p.setInputFiles('#testFile',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({revision:JSON.parse(original).candidate,format:'ci',report:['failed']}))});
 await p.waitForFunction(()=>document.querySelector('#supplied').textContent.includes('1 failed'));
 for(const changed of [false,true]){
   const [chooser]=await Promise.all([p.waitForEvent('filechooser'),click('[data-act=match0]')]);
   await chooser.setFiles({name:'decisiontrace.json',mimeType:'application/json',buffer:changed?Buffer.concat([original,Buffer.from(' ')]):original});
   await p.waitForFunction(expected=>document.querySelector('#match0').textContent.includes(expected),changed?'Different bytes':'Exact match');
 }
 await click('[data-act=side]');
 await p.selectOption('#older','0');
 await p.waitForSelector('section [role=status]');
 assert.equal(await p.locator('.proof-row').count(),0);
 await click('nav [data-act=p0]');
 for(const width of [360,768,1024,1366,1440]){
   await p.setViewportSize({width,height:840});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width));
 }
 await p.setViewportSize({width:360,height:820});
 await click('#preferences');
 for(let i=0;i<5;i++)await click('#larger');
 assert.equal(await p.textContent('#resetSize'),'150%');
 await click('#closePrefs');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'150% mobile overflow');
 await click('#preferences');
 for(let i=0;i<7;i++)await click('#smaller');
 assert.equal(await p.textContent('#resetSize'),'80%');
 await click('#resetSize');await click('#closePrefs');
 await p.setViewportSize({width:1366,height:850});
 await p.once('dialog',d=>d.accept());
 await click('[data-act=replay1]');
 await p.waitForSelector('[data-act=run]');
 await click('[data-act=run]');
 await p.waitForSelector('.tag.Blocked');
 await p.waitForSelector("[data-act=replayDownload]");
 await p.keyboard.press('Alt+3');
 await p.getByText('Draft checks from acceptance statements').click();
 await p.fill('#statements','settings.json /theme must exist\nLICENSE must be absent');
 await click('[data-act=draft]');
 await p.waitForSelector('[data-act=acceptDraft]');
 await shot('draft');
 await p.fill('#statements','a must exist');
 assert.equal(await p.locator('[data-act=acceptDraft]').count(),0);
 await click('[data-act=draft]');
 await click('[data-act=acceptDraft]');
 await p.getByText('Draft-1',{exact:true}).waitFor();
 await p.keyboard.press('Alt+1');
 await p.getByText('Stale contract').first().waitFor();
 await click('#preferences');await click('#logout');await p.waitForSelector('#welcome[open]');
 // Inject a recognizer test double to check event handling without recording voices.
 await p.addInitScript(()=>{
   window.voiceCalls=[];
   class LocalTest {
     get processLocally(){return this.local}
     set processLocally(v){this.local=v}
     static async available(opts){window.voiceCalls.push(opts);return window.pack||"available"}
     start(){window.currentVoice=this}
     abort(){this.stopped=true}
   }
   Object.defineProperty(window,"SpeechRecognition",{value:LocalTest,configurable:true});
 });
 await p.reload();
 await login();
 await click("#preferences");
 await click("#settings details summary");
 const listen=async(phrase)=>{
   await click("#voiceNav");
   await p.waitForFunction(()=>window.currentVoice&&!window.currentVoice.stopped);
   return p.evaluate(transcript=>{
     const voice=window.currentVoice;
     if(!voice.processLocally)throw Error("Unexpected remote fallback");
     voice.onresult({results:[[{transcript}]]});
     return voice.stopped;
   },phrase);
 };
 assert.equal(await listen("Approve & run"),true);
 assert.equal(await p.locator("#settings").isVisible(),true);
 assert.equal(await listen("Requirements."),true);
 await p.waitForSelector("#allow");
 await click("#preferences");
 await p.selectOption("#language","es");
 assert.equal(await p.locator("#allow").evaluate(node=>node.parentElement.textContent.trim().startsWith("Rutas permitidas")),true);
 await listen("Verificación");
 await p.waitForSelector('[data-tech="27"]');
 assert.equal(await p.textContent('[data-tech="27"]'),"Revisar antes de ejecutar");
 await click("#preferences");
 await p.evaluate(()=>window.pack="unavailable");
 await click("#voiceNav");
 await p.waitForFunction(()=>document.querySelector("#voiceNote").textContent.includes("No local speech pack"));
 assert.ok(await p.evaluate(()=>window.voiceCalls.every(call=>call.processLocally)));
 console.log("Simulated recognition: reject approval, local-only routing, English and Spanish navigation and missing pack passed");
 assert.deepEqual(errors,[]);console.log('Browser checks passed');
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1})
