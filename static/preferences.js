import { help, languages, words, guideWords, term } from "./languages.js";
const $ = id => document.getElementById(id);
let locale = localStorage.getItem("language") || "en";
if (!languages.some(([key])=>key===locale)) locale="en";
let labels=words(locale);
export const tech=i=>'<span data-tech="'+i+'">'+term(i,locale)+'</span>';
export const phrase=i=>'<span data-phrase="'+i+'">'+guideWords(locale)[i]+'</span>';
export const translate = i => labels[i];
const statuses=words("en").slice(31,36);
export function statusText(s){
  const i=statuses.indexOf(s);
  return i<0 ? s : labels[i+31];
}
function applyLanguage(code){
  locale=code;
  labels=words(code);
  $("guideHelp").replaceChildren(...help[code].split("|").map(text=>{
    const item=document.createElement("li");item.textContent=text;return item;
  }));
  document.querySelectorAll(".explain").forEach(el=>el.textContent=help[code].split("|")[2]);
  document.documentElement.lang=code;
  document.documentElement.dir=code==="ar"?"rtl":"ltr";
  localStorage.setItem("language",code);
  document.querySelectorAll(".locale").forEach(select=>select.value=code);
  document.querySelectorAll("[data-t]").forEach(node=>node.textContent=labels[node.dataset.t]);
  document.querySelectorAll("nav button").forEach((b,i)=>{
    b.lastChild.textContent=labels[i];
    b.title=labels[i];
    b.setAttribute("aria-label",labels[i]);
  });
  $("preferences").setAttribute("aria-label",labels[9]);
  $("theme").setAttribute("aria-label",labels[10]);
  document.querySelectorAll("[data-phrase]").forEach(el=>el.textContent=guideWords(code)[Number(el.dataset.phrase)]);
  document.querySelectorAll("[data-tech]").forEach(el=>el.textContent=term(Number(el.dataset.tech),code));
  $("loginError").textContent="";
  document.querySelectorAll("section h1").forEach(h=>{
    const active=[...document.querySelectorAll("nav button")].findIndex(b=>b.classList.contains("active"));
    if(active>=0 && languages.some(([key])=>words(key)[active]===h.textContent)) h.textContent=labels[active];
  });
  document.querySelectorAll(".tag").forEach(node=>{
    const key=statuses.find(s=>node.classList.contains(s));
    if(key) node.textContent=statusText(key);
  });
  for(const [action,i] of Object.entries({preview:26,run:27,unsafe:28,corrected:29,audit:30})){
    document.querySelectorAll('[data-act="'+action+'"]').forEach(b=>{
      if(action==="audit" && !b.closest(".guide"))return;
      b.textContent=(action==="unsafe"?"A · ":action==="corrected"?"B · ":"")+labels[i];
    });
  }
}
function audioControls(){
  let stream,context,frame,timer,generation=0;
  const status=$("micStatus"), select=$("devices");
  function stop(message=""){
    generation++;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach(t=>t.stop());
    context?.close().catch(()=>{});
    context=stream=null;
    $("level").value=0;
    $("startMic").disabled=false;
    $("stopMic").disabled=true;
    status.textContent=message;
  }
  async function start(){
    stop();
    if(!navigator.mediaDevices?.getUserMedia||!window.AudioContext){
      stop("Microphone unavailable. Open the local URL in a supported browser.");return;
    }
    const id=generation, device=select.value;
    $("startMic").disabled=true;
    $("stopMic").disabled=false;
    status.textContent="Waiting for microphone permission…";
    timer=setTimeout(()=>stop("Test timed out."),30000);
    try{
      context=new AudioContext();
      await context.resume();
      if(id!==generation)return;
      const input=await navigator.mediaDevices.getUserMedia({audio:device?{deviceId:{exact:device}}:true,video:false});
      if(id!==generation){input.getTracks().forEach(t=>t.stop());return}
      stream=input;
      stream.getAudioTracks()[0].onended=()=>{if(id===generation)stop("Microphone disconnected.")};
      const analyser=context.createAnalyser();
      context.createMediaStreamSource(stream).connect(analyser);
      const data=new Float32Array(analyser.fftSize);
      function draw(){
        if(id!==generation)return;
        analyser.getFloatTimeDomainData(data);
        $("level").value=Math.min(1,5*Math.sqrt(data.reduce((sum,x)=>sum+x*x,0)/data.length));
        frame=requestAnimationFrame(draw);
      }
      draw();
      status.textContent=term(46,locale);
      const devices=await navigator.mediaDevices.enumerateDevices();
      if(id!==generation)return;
      select.replaceChildren(new Option("Default",""));
      for(const d of devices.filter(d=>d.kind==="audioinput"&&d.deviceId))
        select.add(new Option(d.label||"Input "+select.length,d.deviceId));
      select.value=device;
    }catch(error){
      if(id===generation)stop(error.name==="NotAllowedError"?term(45,locale):"Input unavailable. Check the microphone and try again.");
    }
  }
  $("startMic").onclick=start;
  $("stopMic").onclick=()=>stop();
  $("language").addEventListener("change",()=>stop());
  select.onchange=()=>{if(stream)start()};
  navigator.mediaDevices?.addEventListener?.("devicechange",()=>{
    if(stream)stop("Audio devices changed. Recheck the selected microphone.");
    select.length=1;
  });
  $("settings").onclose=()=>stop();
  window.addEventListener("pagehide",()=>stop());
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
}
export function setup(enter){
  for(const select of document.querySelectorAll(".locale")){
    for(const [key,name] of languages)select.add(new Option(name,key));
    select.onchange=()=>applyLanguage(select.value);
  }
  $("findLanguage").oninput=e=>{
    const q=e.target.value.toLocaleLowerCase();
    for(const opt of $("language").options)opt.hidden=!((opt.text+" "+opt.value+" "+new Intl.DisplayNames(["en"],{type:"language"}).of(opt.value)).toLocaleLowerCase().includes(q));
  };
  applyLanguage(locale);
  const media=matchMedia("(prefers-color-scheme: dark)");
  const palette=$("palette");
  palette.value=localStorage.getItem("palette")||(localStorage.getItem("dark")==="1"?"dark":"system");
  function theme(){
    document.body.classList.toggle("dark",palette.value==="dark"||palette.value==="system"&&media.matches);
    localStorage.setItem("palette",palette.value);
  }
  palette.onchange=theme;
  media.onchange=theme;
  $("theme").onclick=()=>{palette.value=document.body.classList.contains("dark")?"light":"dark";theme()};
  theme();
  let size=Number(localStorage.getItem("textSize"))||100;
  function scale(value){
    size=Math.min(150,Math.max(80,value));
    document.documentElement.style.fontSize=size+"%";
    $("resetSize").textContent=size+"%";
    $("smaller").disabled=size<=80;
    $("larger").disabled=size>=150;
    localStorage.setItem("textSize",size);
  }
  scale(size);
  $("smaller").onclick=()=>scale(size-10);
  $("larger").onclick=()=>scale(size+10);
  $("resetSize").onclick=()=>scale(100);
  $("preferences").onclick=()=>$("settings").showModal();
  $("closePrefs").onclick=()=>$("settings").close();
  $("logout").onclick=()=>location.reload();
  function contrast(value){
    document.body.classList.toggle("contrast",value);
    $("contrast").setAttribute("aria-pressed",String(value));
    $("contrast").innerHTML=phrase(18)+" · "+(value?"On":"Off");
    localStorage.setItem("contrast",String(value));
  }
  contrast(localStorage.getItem("contrast")==="true");
  $("contrast").onclick=()=>contrast(!document.body.classList.contains("contrast"));
  audioControls();
  voiceNavigation();
  const welcome=$("welcome");
  welcome.oncancel=e=>e.preventDefault();
  welcome.showModal();
  function open(demo){
    $("entry").reset();
    welcome.close();
    document.body.classList.add("entered");
    enter(demo);
  }
  $("judge").onclick=()=>open("judge");
  $("exitDemo").onclick=()=>location.reload();
  $("defaults").onclick=()=>{
    if(!confirm("Reset display preferences and reload? Unsaved edits will be lost."))return;
    for(const key of ["language","palette","collapsed","textSize","contrast"])localStorage.removeItem(key);
    location.reload();
  };
  $("reveal").onclick=()=>{
    const show=$("pass").type==="password";
    $("pass").type=show?"text":"password";
    $("reveal").textContent=show?"Hide password":"Show password";
  };
  $("owner").onclick=()=>open(false);
  $("fill").onclick=()=>{$("username").value="judge";$("pass").value="trace"};
  $("entry").onsubmit=e=>{
    e.preventDefault();
    if($("username").value.trim()==="judge"&&$("pass").value==="trace")open(true);
    else $("loginError").textContent=labels[36];
  };
}

// Only navigate between existing views. Never send audio to a remote recognizer.
function voiceNavigation(){
  const button=$("voiceNav"), note=$("voiceNote");
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  let current, timeout, request=0;
  function stop(){
    request++;
    clearTimeout(timeout);
    const active=current;
    current=null;
    active?.abort();
    button.disabled=false;
    $("cancelVoice").hidden=true;
  }
  const cancel=()=>{stop();note.textContent=""};
  $("cancelVoice").onclick=cancel;
  $("settings").addEventListener("close",cancel);
  window.addEventListener("pagehide",cancel);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)cancel()});
  $("language").addEventListener("change",cancel);
  $("startMic").addEventListener("click",cancel);
  if(!Recognition?.available || !("processLocally" in Recognition.prototype)){
    button.hidden=true;
    note.textContent="Local speech is unavailable. Use the navigation menu or Alt + 1–8.";
    return;
  }
  button.onclick=async()=>{
    $("stopMic").click();
    stop();
    const attempt=request;
    const lang={en:"en-US",hi:"hi-IN",ta:"ta-IN",te:"te-IN",kn:"kn-IN",de:"de-DE",es:"es-ES",fr:"fr-FR",ml:"ml-IN",mr:"mr-IN",bn:"bn-IN",gu:"gu-IN",pa:"pa-IN",pt:"pt-BR",ja:"ja-JP",ko:"ko-KR",zh:"zh-CN",ar:"ar-SA"}[locale];
    button.disabled=true;
    $("cancelVoice").hidden=false;
    note.textContent="Checking for an installed offline language pack…";
    timeout=setTimeout(()=>{stop();note.textContent="Stopped. Try again."},12000);
    try{
      const available=await Recognition.available({langs:[lang],processLocally:true});
      if(attempt!==request)return;
      if(available!=="available")throw Error();
      const recognizer=new Recognition();
      current=recognizer;
      recognizer.processLocally=true;
      if(recognizer.processLocally!==true)throw Error();
      recognizer.lang=lang;
      recognizer.continuous=false;
      recognizer.onresult=e=>{
        if(request!==attempt)return;
        const clean=s=>s.trim().replace(/[.?!।]+$/u,"").toLocaleLowerCase(lang);
        const phrase=clean(e.results[0][0].transcript);
        const index=labels.slice(0,8).findIndex(title=>[clean(title),"open "+clean(title)].includes(phrase));
        stop();
        if(phrase==="stop listening")return;
        if(phrase==="switch to dark mode"||phrase==="switch to light mode"){
          $("palette").value=phrase.includes("dark")?"dark":"light";
          $("palette").dispatchEvent(new Event("change"));return;
        }
        if(["increase font size","decrease font size"].includes(phrase)){
          $(phrase.startsWith("increase")?"larger":"smaller").click();return;
        }
        if(phrase==="show failed requirements"){
          $("settings").close();
          document.dispatchEvent(new Event("show-failed"));return;
        }
        if(index<0){note.textContent="No section matched. Say a menu label exactly.";return}
        $("settings").close();
        document.querySelectorAll("nav button")[index].click();
      };
      recognizer.onerror=()=>{if(attempt===request){stop();note.textContent="Speech unavailable. Check permissions or use the keyboard."}};
      recognizer.onend=()=>{if(attempt===request){stop();note.textContent="No command received."}};
      note.textContent="Listening locally · say one menu label";
      recognizer.start();
    }catch{
      if(attempt===request){stop();note.textContent="No local speech pack available for this language. No audio sent."}
    }
  };
}
