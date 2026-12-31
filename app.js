"use strict";
const $=s=>document.querySelector(s),V=$("#v");
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0"),iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>{const d=new Date;d.setHours(0,0,0,0);return d},add=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const pd=s=>{const[a,b,c]=s.split("-");return new Date(+a,b-1,+c)},dif=(a,b)=>Math.round((a-b)/864e5);
const fd=(d,o={weekday:"long",day:"numeric",month:"long"})=>new Intl.DateTimeFormat("fr-FR",o).format(d);
const hij=(d,o={day:"numeric",month:"long",year:"numeric"})=>{try{return new Intl.DateTimeFormat("fr-FR-u-ca-islamic-umalqura",o).format(d).replace(/\s*(AH|H|ère.*|de l.hégire)\.?$/i,"")}catch{return""}};
const mob=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent));
function toast(t){const e=$("#toast");e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,4200)}
function sheet(h){$("#sheet>div").innerHTML=h+`<p style="margin-top:16px"><button data-a="closeSheet">Fermer</button></p>`;$("#sheet").hidden=false}

/* ---------- Capacités de la page ---------- */
const cap={};
const SEUL=!!window.SEUL; // version téléphone : sans Claude
async function use(n){if(n in cap)return cap[n];try{cap[n]=window.claude?.use?await window.claude.use(n):null}catch{cap[n]=null}return cap[n]}

/* ---------- Sauvegarde : base privée + copie locale ---------- */
const DB={m:{},dirty:{},ref:null,t:{},ready:false,
  get(k){return this.m[k]||(this.m[k]={})},
  // modifie un document puis l'enregistre
  up(k,f){const o=this.get(k);f(o);this.dirty[k]=(this.dirty[k]||0)+1;this.local();clearTimeout(this.t[k]);this.t[k]=setTimeout(()=>this.push(k),700)},
  local(){try{localStorage.setItem("chemin",JSON.stringify({m:this.m,d:Object.keys(this.dirty)}))}catch{}},
  async push(k){
    if(!this.ref||!this.ready)return;const n=this.dirty[k];if(!n)return;if(this.fly?.[k])return;(this.fly??={})[k]=1;
    try{await this.ref.doc(k).set(JSON.parse(JSON.stringify(this.m[k])));this.fly[k]=0;if(this.dirty[k]===n)delete this.dirty[k];else this.push(k);this.local()}
    catch(e){this.fly[k]=0;if(!this.warned){this.warned=1;toast("La sauvegarde en ligne ne répond pas. Tes données restent sur cet appareil.")}}
  },
  merge(a,b){for(const k in b){if(b[k]&&typeof b[k]==="object"&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==="object")this.merge(a[k],b[k]);else a[k]=b[k]}return a},
  async init(){
    try{const l=JSON.parse(localStorage.getItem("chemin")||"null");if(l){this.m=l.m||{};for(const k of l.d||[])this.dirty[k]=1}}catch{}
    const[db,u]=await Promise.all([use("db"),use("user")]);if(!db||!u)return;
    let id;try{id=await u.id()}catch{return}if(!id)return;
    const c=db.collection("data/users/"+id);this.ref={doc:k=>db.doc("data/users/"+id+"/"+k)};
    c.onSnapshot(s=>{
      let ch=false;
      for(const d of s.docs){const k=d.id,r=JSON.parse(JSON.stringify(d.data()||{}));
        if(this.dirty[k]){if(!this.ready)this.m[k]=this.merge(r,this.m[k]||{})}
        else if(JSON.stringify(this.m[k])!==JSON.stringify(r)){this.m[k]=r;ch=true}}
      if(!this.ready&&!s.metadata?.fromCache){this.ready=true;for(const k in this.dirty)this.push(k);migre();setTimeout(surprise,1200)}
      this.local();if(ch&&!busy())render(true);
    },()=>{});
  }};
const busy=()=>/TEXTAREA|INPUT|SELECT/.test(document.activeElement?.tagName||"")||AU.on||REC.on;
const pref=(k,d)=>DB.get("prefs")[k]??d,setPref=(k,v)=>DB.up("prefs",o=>o[k]=v);

/* ---------- Données du Coran ---------- */
const G=[0];SUR.forEach((s,i)=>G.push(G[i]+s[3]));   // G[s-1] = index global du verset 1
const gi=(s,v)=>G[s-1]+v-1,cacheF={};
async function chunk(n,F,g){let k=F.length-1;while(F[k]>g)k--;const p=`d/${n}${pad(k)}.json`;
  cacheF[p]??=fetch(p).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{delete cacheF[p];throw e});const o=(await cacheF[p])[g-F[k]];if(o.f&&(o.f.match(/"/g)||[]).length%2)o.f=o.f.replace(/"/g,"").replace(/\s+/g," ");return o}
const ay=(s,v)=>chunk("q",QF,gi(s,v)),tafs=(s,v)=>chunk("s",SF,gi(s,v));
const ayS=(s,a=1,b=SUR[s-1][3])=>Promise.all(Array.from({length:b-a+1},(_,i)=>ay(s,a+i)));
const sName=s=>SUR[s-1][0];
// Découpe un verset en mots, avec les règles de tajwid par groupe de caractères
function words(x){
  const a=x.a,R=Array(a.length).fill("");const mark=c=>/[\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED\u0610-\u061A]/.test(c);
  for(const[r,p,q]of x.t){let i=p;while(i>0&&mark(a[i]))i--;for(;i<q||(i<a.length&&mark(a[i]));i++)if(a[i]!==" "&&(!R[i]||i>=p))R[i]=r}
  const W=[];let i=0;for(const w of a.split(" ")){W.push({w,i,r:R.slice(i,i+w.length)});i+=w.length+1}
  return W;
}
const isW=w=>/[\u0621-\u064A\u0671]/.test(w);
function arH(x,s,v,o={}){
  let k=-1;const col=o.color??pref("tj",true);
  return words(x).map(({w,r})=>{
    if(!isW(w))return`<span class="mut">${w}</span>`;k++;
    let h="",i=0;while(i<w.length){let j=i;while(j<w.length&&r[j]===r[i])j++;const t=w.slice(i,j);h+=col&&r[i]?`<span class="t-${TJ[r[i]][2]}">${t}</span>`:t;i=j}
    const st=o.res?.[k];return`<span class="w ${st?st.st:""}" data-a="word:${s}:${v}:${k}">${h}</span>`}).join(" ");
}
const latin=l=>l.replace(/AA/g,"'").replace(/<[^>]+>/g,"");

/* ---------- Audio du récitateur ---------- */
const AU={el:new Audio,on:null,buf:{},tok:0};AU.el.preload="auto";
const aud=(s,v)=>AUD[s]?.find(x=>x[0]===v);
async function abuf(s,v){const a=aud(s,v);if(!a)return null;const p=`d/a${pad(a[1])}.mp3`;
  AU.buf[p]??=fetch(p).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).catch(e=>{delete AU.buf[p];throw e});
  return(await AU.buf[p]).slice(a[2],a[3])}
function stopA(){AU.tok++;AU.el.pause();if(AU.on){AU.on=null;AU.cb?.()}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function playList(s,L,{rep=1,rate=1,gap=false,loop=1,cb}={}){
  stopA();const t=++AU.tok;AU.cb=cb;
  try{for(let c=0;c<loop;c++)for(const v of L)for(let r=0;r<rep;r++){
    AU.on=[s,v,r+1,rep];cb?.();const b=await abuf(s,v);if(t!==AU.tok)return;if(!b)continue;
    const u=URL.createObjectURL(new Blob([b],{type:"audio/mpeg"}));AU.el.src=u;AU.el.playbackRate=rate;AU.el.preservesPitch=true;
    const t0=Date.now();await new Promise((ok,ko)=>{AU.el.onended=ok;AU.el.onerror=()=>ko(Error("audio"));AU.el.onpause=()=>{if(t!==AU.tok)ok()};AU.el.play().catch(ko)});
    URL.revokeObjectURL(u);if(t!==AU.tok)return;if(gap){AU.on=[s,v,r+1,rep,"toi"];cb?.();await wait((Date.now()-t0)*1.15);if(t!==AU.tok)return}
  }}catch(e){if(t===AU.tok)toast(e?.name==="NotAllowedError"?"Touche encore une fois Écouter pour autoriser le son.":"Le son n'a pas pu se charger. Vérifie ta connexion et réessaie.")}
  if(t===AU.tok){AU.on=null;cb?.()}
}
// Voix de synthèse : leçons (français) et mots isolés (arabe)
const say={on:null,rate:1};
function sayAr(t){const S=window.speechSynthesis;if(!S)return toast("Ton navigateur n'a pas de voix arabe.");
  const v=S.getVoices().find(v=>/^ar/i.test(v.lang));if(!v&&S.getVoices().length)return toast("Aucune voix arabe n'est installée sur cet appareil.");
  S.cancel();const u=new SpeechSynthesisUtterance(t);u.lang="ar-SA";if(v)u.voice=v;u.rate=.7;S.speak(u)}
async function stopSay(){say.on=null;say.tok=(say.tok||0)+1;try{speechSynthesis.cancel()}catch{}try{(await use("tts"))?.stop()}catch{}render(true)}
async function sayFr(id,ps){
  stopA();const k=say.tok=(say.tok||0)+1;say.on=id;render(true);
  const L=ps.map(p=>p.replace(/ﷺ/g,"que la paix soit sur lui").replace(/[*#]/g,"")).flatMap(p=>p.length<1800?[p]:p.match(/[^.!?]+[.!?]*/g));
  const t=await use("tts");let ok=false;
  if(t){try{await t.speak(L.map(text=>({text,language:"fr",rate:say.rate})));ok=true}catch(e){if(["viewer_stopped","stopped","replaced"].includes(e?.code))ok=true}}
  if(!ok&&k===say.tok&&window.speechSynthesis){speechSynthesis.cancel();
    for(const p of L){for(const q of p.match(/[^.!?:]+[.!?:]*/g)||[p]){if(k!==say.tok)return;await new Promise(r=>{const u=new SpeechSynthesisUtterance(q);u.lang="fr-FR";u.rate=say.rate;u.onend=u.onerror=r;speechSynthesis.speak(u)})}}}
  if(k===say.tok){say.on=null;render(true)}
}

/* ---------- Récitation : reconnaissance + enregistrement ---------- */
const REC={on:null,txt:"",res:{},rec:{}};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
async function micStart(){const st=await navigator.mediaDevices.getUserMedia({audio:true});const ch=[],m=new MediaRecorder(st);m.ondataavailable=e=>e.data.size&&ch.push(e.data);m.start();
  return{stop:()=>new Promise(r=>{m.onstop=()=>{st.getTracks().forEach(t=>t.stop());r(new Blob(ch,{type:m.mimeType}))};m.state==="inactive"?m.onstop():m.stop()})}}
const micErr=e=>e?.name==="NotFoundError"?"Aucun micro détecté.":SEUL?"Le micro est bloqué. Autorise-le pour ce site dans les réglages de ton téléphone.":"Le micro n'est pas disponible ici. Ouvre cette page dans Chrome ou Safari (pas dans l'appli Claude) et autorise le micro.";
async function recite(){
  if(REC.on)return finish();
  stopA();if(!SR)return toast("Ce navigateur ne sait pas reconnaître la voix. Utilise Chrome, Edge ou Safari.");
  const key=rk(),r=new SR;r.lang="ar-SA";r.continuous=true;r.interimResults=true;r.maxAlternatives=4;
  let fin=[],alt=[];REC.on={kind:"sr",key,r};REC.txt="";REC.err="";
  r.onresult=e=>{let live="";fin=[];alt=[];
    for(const x of e.results){const t=x[0].transcript.trim();if(x.isFinal){if(fin.length&&t.startsWith(fin.at(-1))&&fin.at(-1).length>3){fin[fin.length-1]=t;alt[alt.length-1]=[...x].map(q=>q.transcript)}else if(t&&t!==fin.at(-1)){fin.push(t);alt.push([...x].map(q=>q.transcript))}}else live+=" "+t}
    REC.txt=(fin.join(" ")+live).trim();const l=$("#live");if(l)l.textContent=REC.txt||"…"};
  r.onerror=e=>{if(e.error!=="no-speech"&&e.error!=="aborted")REC.err=e.error};
  r.onend=()=>{if(REC.on?.r===r)done()};
  const done=async()=>{const o=REC.on;REC.on=null;const blob=o.mic?await(await o.mic)?.stop?.().catch?.(()=>null):null;
    if(blob?.size)REC.rec[key]=blob;
    if(!REC.txt){toast(REC.err==="not-allowed"||REC.err==="service-not-allowed"?micErr():REC.err==="network"?"La reconnaissance vocale a besoin d'internet.":"Je n'ai rien entendu. Rapproche le micro et réessaie.");return render(true)}
    const ex=await expect();let best=compare(ex.map(x=>x.w),REC.txt);
    alt.forEach((A,i)=>A.slice(1).forEach(t=>{const c=[...fin];c[i]=t;const q=compare(ex.map(x=>x.w),c.join(" "));if(q.score>best.score)best=q}));
    best.words.forEach((w,i)=>Object.assign(w,ex[i]));best.heard=REC.txt;REC.res[key]=best;
    if(key.startsWith("T~"))DB.up("rec",o=>{const x=o[key.slice(2)]??={s:0};x.s=Math.max(x.s,best.score);x.d=iso(today())});else
    DB.up("hifz",h=>{const e=h.err??={};for(const w of best.words){const k=`${w.s}:${w.v}:${w.k}`;if(w.st!=="ok")e[k]=(e[k]||0)+1;else if(e[k]&&--e[k]<=0)delete e[k]}
      (h.log??={})[iso(new Date)]=Math.max(h.log?.[iso(new Date)]||0,best.score)});
    if(blob?.size)measure(key);render(true)};
  REC.on.done=done;
  try{r.start();if(!mob&&navigator.mediaDevices)REC.on.mic=micStart().catch(()=>null)}catch(e){REC.on=null;toast(micErr(e))}
  render(true);
}
function finish(){const o=REC.on;if(!o)return;if(o.kind==="sr"){try{o.r.stop()}catch{}setTimeout(()=>{if(REC.on===o)o.done()},2500);const b=$("#rb");if(b){b.disabled=true;b.textContent="Analyse…"}}else o.stop()}
async function record(){
  if(REC.on)return finish();stopA();const key=rk();
  try{const m=await micStart();REC.on={kind:"mic",key,stop:async()=>{REC.on=null;REC.rec[key]=await m.stop();await measure(key);render(true)}};render(true)}catch(e){toast(micErr(e))}
}
async function expect(){if(route().startsWith("h-")){const X=[];txt(route().slice(2)).ch.forEach((c,v)=>tokens(c[0].replace(/[،۝•]/g," ")).forEach((w,k)=>X.push({w,s:0,v,k})));return X}const X=[],[a,b]=rng();for(let v=a;v<=b;v++)tokens((await ay(st.s,v)).a).forEach((w,k)=>X.push({w,s:st.s,v,k}));return X}
async function measure(key){
  try{const C=new(window.AudioContext||window.webkitAudioContext);const a=await C.decodeAudioData(await REC.rec[key].arrayBuffer());let ref=0;
    if(key.startsWith("T~")){for(const q of await sons(key.slice(2))){if(!q){ref=0;break}const d=await C.decodeAudioData(q.slice(0));ref+=voiced(d.getChannelData(0),d.sampleRate)}}
    else{const[s,v,n]=key.split(":").map(Number);for(let x=v;x<v+n&&x<=SUR[s-1][3];x++){const b=await abuf(s,x);if(!b){ref=0;break}const d=await C.decodeAudioData(b);ref+=voiced(d.getChannelData(0),d.sampleRate)}}
    (REC.dur??={})[key]=[voiced(a.getChannelData(0),a.sampleRate),ref];C.close()}catch{}
}

/* ---------- IA ---------- */
const AIS="Tu aides une personne francophone qui débute totalement en islam (sunnite, sans préférence d'école). Écris en français simple, tutoie, phrases courtes, écriture neutre sans supposer si c'est un homme ou une femme. Chaque mot arabe employé est immédiatement traduit. N'invente jamais de hadith, de citation de savant ni de référence ; si tu n'es pas certain, dis-le. Signale les divergences entre écoles. Tu ne donnes pas de fatwa : pour un cas personnel, renvoie vers un imam. Format : paragraphes courts, listes avec « - », titres avec « ## », gras avec **. Pas de tableau, pas d'introduction ni de formule de politesse.\n\n";
const AI={};
const aiKey=k=>"ai-"+k.replace(/[^a-z0-9-]/gi,"-");
const aiGet=k=>AI[k]?.txt??DB.get(aiKey(k)).t;
async function ask(k,prompt,{web=false,json=false,keep=true}={}){
  if(AI[k]?.run)return;const o=AI[k]={run:true,txt:""};render(true);
  const s=await use("sample");
  if(!s){o.run=false;o.err="L'assistant n'est pas disponible ici. Ouvre la page depuis claude.ai en étant connecté.";return render(true)}
  try{
    const lim=web?await s.limits().catch(()=>({})):{};
    if(json){const v=await s.json(AIS+prompt);o.txt=JSON.stringify(v)}
    else{const r=await s(AIS+prompt,{...(web&&lim.webSearch?{webSearch:true}:{}),onText:({text})=>{o.txt=text;const e=document.getElementById("ai-"+k);if(e)e.innerHTML=md(text)}});o.txt=r.text;o.src=r.sources}
    if(keep)DB.up(aiKey(k),d=>{d.t=o.txt;d.d=iso(new Date);if(o.src?.length)d.s=o.src.map(x=>({url:x.url,title:x.title}))});
  }catch(e){o.txt="";o.err=e?.code==="not_granted"?"Tu as refusé l'accès à l'assistant. Recharge la page pour l'autoriser.":e?.code==="rate_limited"?"Trop de demandes d'un coup. Réessaie dans quelques minutes.":"La réponse n'est pas arrivée. Réessaie."}
  o.run=false;render(true);
}
function md(t){let l=false,h="";for(const x of esc(t).split("\n")){const y=x.replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").trim();const li=/^[-•] /.test(y);if(l&&!li)h+="</ul>";if(li&&!l)h+="<ul>";l=li;if(!y)continue;h+=li?`<li>${y.slice(2)}</li>`:/^#+ /.test(y)?`<h3 style="margin:16px 0 6px">${y.replace(/^#+ /,"")}</h3>`:`<p>${y}</p>`}return h+(l?"</ul>":"")}
function aiBox(k,btn,act,note=""){const o=AI[k],t=aiGet(k),src=o?.src??DB.get(aiKey(k)).s;if(SEUL&&!t)return"";
  return`<div>${o?.run||t?`<div class="box"><div id="ai-${k}" ${o?.run?'aria-busy="true"':""}>${t?md(t):'<p class="mut live">Je lis et je prépare la réponse…</p>'}</div>${src?.length?`<p class="s">Sources : ${src.filter(x=>/^https:\/\//.test(x.url)).map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title||x.url)}</a>`).join(" · ")}</p>`:""}<p class="s mut">Rédigé par l'IA${note?", "+note:""}. À vérifier avec une personne formée.</p></div>`:""}
  ${o?.err?`<p style="color:var(--red)">${esc(o.err)}</p>`:""}${o?.run||SEUL?"":`<button data-a="${act}">${t?"Refaire":btn}</button>`}</div>`}

/* ---------- Horaires de prière ---------- */
const PN=[["fajr","Fajr"],["dhuhr","Dhuhr"],["asr","'Asr"],["maghrib","Maghrib"],["isha","'Isha"]];
const METH=[["12","12° (calendriers proches de Musulmans de France)",12,12],["15","15°",15,15],["18","18° (calendriers proches de la Grande Mosquée de Paris)",18,18],["mwl","Ligue islamique mondiale (18° / 17°)",18,17],["egy","Égypte (19,5° / 17,5°)",19.5,17.5],["alg","Algérie (18° / 17°)",18,17],["mar","Maroc (19° / 17°)",19,17],["mak","Arabie saoudite (18,5°, puis 'Isha 90 min après Maghrib)",18.5,0,90],["sea","Asie du Sud-Est (20° / 18°)",20,18]];
const lieu=()=>pref("lieu",VIL[0]);
function times(d=new Date){const[,a,b]=lieu(),m=METH.find(x=>x[0]===pref("meth","12"))||METH[0];
  const p=new adhan.CalculationParameters("Other",m[2],m[3],m[4]?(numH(d)[0]===9?120:90):0);p.polarCircleResolution=adhan.PolarCircleResolution.AqrabBalad;p.madhab=pref("asr")==="h"?adhan.Madhab.Hanafi:adhan.Madhab.Shafi;p.highLatitudeRule=adhan.HighLatitudeRule.recommended(new adhan.Coordinates(a,b));
  const t=new adhan.PrayerTimes(new adhan.Coordinates(a,b),d,p),aj=pref("adj",{});const o={sunrise:t.sunrise};for(const[k]of PN)o[k]=new Date(+t[k]+(aj[k]||0)*6e4);return o}
// Fenêtres : [début, fin, repère]
function pTimes(d=today()){const t=times(d),u=times(add(d,1)),nuit=u.fajr-t.maghrib;return{fajr:[t.fajr,t.sunrise],dhuhr:[t.dhuhr,t.asr],asr:[t.asr,t.maghrib,new Date(+t.maghrib-18e5)],maghrib:[t.maghrib,t.isha],isha:[t.isha,new Date(+t.maghrib+nuit/2),u.fajr],lever:t.sunrise,tiers:new Date(+t.maghrib+nuit/3),dernier:new Date(+t.maghrib+nuit*2/3)}}
const hm=d=>new Intl.DateTimeFormat("fr-FR",{hour:"2-digit",minute:"2-digit",timeZone:lieu()[3]}).format(d);
function nextP(){const n=new Date,t=times();for(const[k,l]of PN)if(t[k]>n)return[k,l,t[k]];const u=times(add(n,1));return["fajr","Fajr",u.fajr]}
const pk=d=>"pri-"+iso(d).slice(0,7),pdone=d=>DB.get(pk(d))[iso(d).slice(8)]||{};
const left=d=>{const m=Math.max(0,Math.round((d-new Date)/6e4));return m>=60?`${Math.floor(m/60)} h ${pad(m%60)}`:`${m} min`};
const prChips=(d=today())=>{const o=pdone(d),t=times(d);return PN.map(([k,l])=>`<button class="chk" role="checkbox" aria-checked="${!!o[k]}" data-a="pr:${k}:${iso(d)}"><i>${o[k]?"✓":""}</i><span style="flex:1"><b>${l}</b></span><span>${hm(t[k])}</span></button>`).join("")};
/* ---------- Pas à pas ---------- */
const epi=id=>EP.find(e=>e.id===id);
const pasL=PAS.map((c,i)=>c[2].map((x,j)=>typeof x==="string"?{k:x,t:epi(x).t,a:"go:e-"+x,c:i}:{k:"x"+x[1].replace(/[^a-z0-9]/gi,""),t:x[0],a:x[1],c:i}));
const fait=x=>!!DB.get("lu")[x.k],suite=()=>pasL.flat().find(x=>!fait(x));
// Reprend ce qui avait été coché dans l'ancienne version (par jour)
function migre(){const p=DB.m.prog;if(!p||DB.get("prefs").mig||!DB.ready)return;
  DB.up("lu",o=>{for(const n in p)if(p[n]?.l&&OLDDAYS[n-1])o[OLDDAYS[n-1]]??=iso(new Date)});
  if(Object.values(p).some(x=>x?.n))DB.up("notes-ep",o=>{for(const n in p)if(p[n]?.n&&OLDDAYS[n-1])o[OLDDAYS[n-1]]=[o[OLDDAYS[n-1]],p[n].n].filter(Boolean).join("\n")});
  setPref("mig",1)}

/* ---------- Toute la sourate, par passage, ou un verset ---------- */
const unitDef=s=>SUR[s-1][3]<=11?"tout":"pas";
const unit=()=>st.unit||pref("unit",{})[st.s]||unitDef(st.s);
function rng(){const n=SUR[st.s-1][3],u=unit(),v=st.v;if(u==="tout")return[1,n];if(u==="lot"&&st.lot)return st.lot;if(u==="un")return[v,v];const a=Math.floor((v-1)/5)*5+1;return[a,Math.min(n,a+4)]}
const rk=()=>{if(route().startsWith("h-"))return"T~"+route().slice(2);const[a,b]=rng();return`${st.s}:${a}:${b-a+1}`};
const jk=()=>{const[a,b]=rng();return a===b?String(a):a+"-"+b};
const lab=()=>{const[a,b]=rng(),n=SUR[st.s-1][3];return a===b?`Verset ${a} sur ${n}`:unit()==="tout"?`Toute la sourate, ${n} versets`:`Versets ${a} à ${b} sur ${n}`};

/* ---------- Mémorisation ---------- */
const INT=[1,3,7,14,30,60],hv=()=>DB.get("hifz").v??{};
const due=()=>Object.entries(hv()).filter(([,x])=>x.n&&x.n<=iso(today())).map(([k])=>k).sort((a,b)=>{const[p,q]=a.split(":"),[r,t]=b.split(":");return p-r||q-t});
const sDone=s=>Object.keys(hv()).filter(k=>k.startsWith(s+":")&&hv()[k].n).length;

/* ---------- Vues ---------- */
const st={s:112,v:1,mode:"lire",span:1,more:40,rate:1,rep:3,gap:false,to:0,hide:false,dk:"sub",g:2,gi:0,wi:0,q:null,find:"",rub:"",cal:0,qq:""};
const li=(n,t,s,a,r="",ok=false)=>`<button class="li" data-a="${a}"><span class="no ${ok?"ok":""}">${n}</span><span><b>${t}</b><span class="s mut">${s}</span></span>${r}</button>`;
const seg=(a,L,c)=>`<div class="seg">${L.map(([k,l])=>`<button data-a="${a}:${k}" aria-pressed="${k===c}">${l}</button>`).join("")}</div>`;
const big=(ic,t,s,a)=>`<button class="big" data-a="${a}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><span><b>${t}</b><span>${s}</span></span></button>`;
const corrH=(R,bad)=>`<h2>Ta correction : ${R.score} %</h2><div class="bar"><i style="width:${R.score}%"></i></div>
  <p style="margin-top:12px">${bad.length?`${bad.length} mot${bad.length>1?"s":""} à reprendre.`:"Tous les mots ont été reconnus."}</p>
  ${bad.map(w=>{const o=(w.ops||[]).slice(0,3);return`<div style="border-bottom:1px solid var(--line);padding:12px 0"><div class="row sp"><span class="ar" style="font-size:30px;line-height:1.7">${w.w}</span><b style="color:${w.st==="near"?"var(--qalq)":"var(--red)"}">${w.st==="near"?"Presque":w.h?"Autre mot entendu":"Non entendu"}</b></div>${w.h?`<p style="margin:4px 0">J'ai entendu <span class="mini">${esc(w.h)}</span></p>`:`<p style="margin:4px 0">Mot sauté ou prononcé trop bas.</p>`}${w.st==="near"?o.map(([e,h])=>{const l=LET.find(q=>q[0]===e);return e?`<p style="margin:4px 0">Lettre <b class="mini">${e}</b>${h?` entendue comme <b class="mini">${h}</b>`:" non entendue"}.${l?` ${l[3]} : ${esc(l[4])}`:""}</p>`:`<p style="margin:4px 0">Son <b class="mini">${h}</b> ajouté en trop.</p>`}).join(""):""}${w.v?`<p style="margin:8px 0 0"><button data-a="modele:${w.v}">▶ Réécouter le verset ${w.v}</button></p>`:""}</div>`}).join("")}
  ${R.extra.length?`<p style="margin-top:12px">Mots en trop : <span class="mini">${esc(R.extra.join(" · "))}</span></p>`:""}`;
const compH=(du,ok)=>{const pct=du&&du[1]?du[0]/du[1]:0;return`<div class="box"><h3>Compare à l'oreille</h3><div class="row" style="margin:10px 0"><button data-a="me">▶ Moi</button>${ok?`<button data-a="ref">▶ Le récitateur</button><button data-a="ab">▶ L'un puis l'autre</button>`:""}</div>${du&&du[1]?`<p><b>${du[0].toFixed(1).replace(".",",")} s</b> pour toi, <b>${du[1].toFixed(1).replace(".",",")} s</b> pour le récitateur. ${pct<.65?"Tu vas nettement plus vite. Tu ne laisses sans doute pas durer assez certaines voyelles.":pct>1.5?"Tu prends plus de temps, c'est normal au début. Essaie d'enchaîner les mots sans coupure.":"Ton rythme est proche du sien."}</p>${pct<.65?`<button data-a="go:madd">Comprendre les voyelles longues</button>`:""}`:""}</div>`};
const IC={taj:'<path d="M12 3v11M9 6v5a3 3 0 0 0 6 0V6a3 3 0 0 0-6 0zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',coran:'<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',pr:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',pas:'<path d="M4 20h4v-5h4v-5h4V5h4"/>',pod:'<path d="M5 13v-1a7 7 0 0 1 14 0v1M4 13h3v6H4zM17 13h3v6h-3z"/>',dk:'<circle cx="12" cy="5" r="2"/><circle cx="6" cy="8" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="5" cy="14" r="2"/><circle cx="19" cy="14" r="2"/><path d="M12 22v-4"/><circle cx="9" cy="18" r="2"/><circle cx="15" cy="18" r="2"/>',note:'<path d="M5 4h10l4 4v12H5zM8 12h8M8 16h5"/>'};
const go2=(a,b)=>`<div class="row sp" style="margin-top:20px">${a}${b}</div>`;
const VIEW={
coran(){
  const D=due(),easy=ORD;
  return["Coran",`<h1>Quelle sourate ?</h1>${DB.get("liens").hifz?`<p style="margin-top:8px"><a class="btn" href="${esc(DB.get("liens").hifz)}" target="_blank" rel="noopener">Ouvrir Hifz</a></p>`:""}<label style="margin-top:14px">Chercher<input id="find" value="${esc(st.find)}" placeholder="Nom ou numéro" autocomplete="off"></label>
  <div id="list">${st.find?VIEW._sl(filtS()):`${D.length?`<h2>À réviser aujourd'hui</h2>${D.slice(0,4).map(k=>{const[s,v]=k.split(":");return li(v,`${sName(s)}, verset ${v}`,"Récite-le de mémoire",`open:${s}:${v}:reciter`)}).join("")}`:""}
  ${MAIT().length?`<h2>Mes sourates maîtrisées</h2><div class="row">${MAIT().map(s=>`<button class="pill" data-a="open:${s}:1:reciter">${esc(sName(s))}</button>`).join("")}</div><p style="margin-top:12px"><button class="p" data-a="quiz:sour">Faire un contrôle surprise</button></p>`:""}
  <h2>Pour commencer</h2><p>De la plus facile à la plus longue. C'est aussi l'ordre de ton programme et de la prière pas à pas.</p>${VIEW._sl(easy.map(i=>[i,SUR[i-1]]))}<h2>Toutes les sourates</h2>${VIEW._sl(SUR.map((s,i)=>[i+1,s]))}`}</div>`]},
_sl:L=>L.map(([i,s])=>{const d=sDone(i);return li(i,esc(s[0]),`${esc(s[2])} · ${s[3]} versets${d?` · ${d} appris`:""}`,`open:${i}:1:lire`,`<span class="mini">${s[1]}</span>`,d===s[3])}).join("")||`<p class="mut">Aucune sourate trouvée.</p>`,
async sourate(){
  const{s,mode}=st,S=SUR[s-1];st.v=Math.min(Math.max(1,st.v),S[3]);
  if(mode==="lire")return[S[0],await SM.lire(s,S)];
  const E=[["memo","Écouter"],["reciter","Réciter"],["etude","Comprendre"]],k=E.findIndex(x=>x[0]===mode),[a,b]=rng(),u=unit(),n=S[3];
  const h=`<button class="l" data-a="open:${s}:${a}:lire">Lire tout le texte</button>
  ${n>1?seg("unit",[["tout","Toute la sourate"],...(n>8?[["pas","Par 5 versets"]]:[]),["un","Un verset"]],u):""}
  <div class="row sp"><button data-a="v:-1" ${a<2||u==="tout"?"disabled":""} ${u==="tout"?'style="visibility:hidden"':""} aria-label="Avant">←</button><b>${lab()}</b><button data-a="v:1" ${b>=n||u==="tout"?"disabled":""} ${u==="tout"?'style="visibility:hidden"':""} aria-label="Après">→</button></div>
  <div class="steps">${E.map(([m,l],i)=>`<button data-a="mode:${m}" ${i===k?'aria-current="step"':""}><i>${i+1}</i>${l}</button>`).join("")}</div>`;
  const nx=k<2?`<button class="p" data-a="mode:${E[k+1][0]}">${k+2}. ${E[k+1][1]} →</button>`:b<n?`<button class="p" data-a="suiv">${u==="un"?"Verset suivant":"Passage suivant"} →</button>`:`<button class="p" data-a="open:${s}:1:lire">Terminer</button>`;
  return[S[0],h+await SM[mode](s,S)+go2(k?`<button data-a="mode:${E[k-1][0]}">← ${E[k-1][1]}</button>`:"<span></span>",nx)]},
priere(){
  const m=today(),n=new Date,T=pTimes(),q=adhan.Qibla(new adhan.Coordinates(lieu()[1],lieu()[2])),card=["nord","nord-est","est","sud-est","sud","sud-ouest","ouest","nord-ouest"][Math.round(q/45)%8],o=pdone(m),fri=m.getDay()===5;
  return["Prière",`<h1>Mes prières</h1><p style="margin:6px 0 10px">${fd(m)}, ${esc(lieu()[0])}. <button class="l" style="min-height:0;padding:0" data-a="go:reglages">Changer de ville</button></p>
  ${pause()?`<div class="box"><b>Pause de prière</b><p style="margin:6px 0 10px">Tes prières et tes jeûnes sont en pause.</p><button data-a="pause">Reprendre</button></div>`:`<p>Touche une prière pour savoir quand et comment la faire. Coche-la quand c'est fait.</p>`}
  ${PN.map(([k,l])=>{const f=FP[k],[a,b,ex]=T[k],now=n>=a&&n<b;return`<details class="pr ${now?"now":""}" data-k="${k}"><summary><button class="chk" role="checkbox" aria-checked="${!!o[k]}" aria-label="${l} faite" data-a="pr:${k}:${iso(m)}"><i>${o[k]?"✓":""}</i></button><span style="flex:1"><b>${l}</b> · ${f[0]}<br><span class="s">${now?`<b style="color:var(--red)">C'est l'heure, jusqu'à ${hm(b)}</b>`:`de ${hm(a)} à ${hm(b)}`}</span></span><b style="font-size:21px">${hm(a)}</b></summary>
  <dl class="fp"><div><dt>Obligatoire</dt><dd>${f[0]}. ${f[1]}.</dd></div><div><dt>Recommandé en plus</dt><dd>${f[2].join("<br>")}</dd></div><div><dt>Appel (adhan)</dt><dd>${hm(a)}. Tu peux prier dès ce moment.</dd></div><div><dt>Fin du temps</dt><dd>${hm(b)}${k==="isha"?` (milieu de la nuit), au plus tard ${hm(ex)} en cas d'empêchement`:k==="fajr"?" (lever du soleil)":k==="dhuhr"?" (début de 'Asr)":k==="asr"?` (coucher du soleil). Mieux vaut avant ${hm(ex)} environ`:" (début de 'Isha)"}</dd></div><div><dt>Meilleur moment</dt><dd>${f[3]}${k==="isha"?` Ici, jusqu'à ${hm(T.tiers)} environ.`:""}</dd></div><div><dt>À savoir</dt><dd>${f[4]}</dd></div></dl>${fri&&k==="dhuhr"?`<p><b>C'est vendredi :</b> la Jumu'a à la mosquée, 2 rak'at après le sermon.</p>`:""}<button class="p" data-a="guide:${f[0][0]}:">M'accompagner geste par geste</button></details>`}).join("")}
  <div class="box"><h3>Quand ne pas faire de prière libre</h3><p style="margin-top:6px">Pendant le lever du soleil (${hm(T.lever)} à ${hm(new Date(+T.lever+9e5))} environ), quand il est au plus haut (juste avant ${hm(T.dhuhr[0])}) et pendant son coucher (juste avant ${hm(T.maghrib[0])}). Une prière obligatoire oubliée, elle, se fait dès qu'on y pense, selon la majorité des savants.</p><p><b>Prière de nuit :</b> le dernier tiers commence vers ${hm(T.dernier)}.</p></div>
  <h2>Apprendre</h2>${li("1","Les ablutions","10 gestes, avant de prier","go:wudu")}${li("2","Prier geste par geste","Avec l'arabe, la phonétique et le sens","guide:2:")}${li("☾","Les prières facultatives","Tahajjud, witr, duha… pas à pas","go:facultatives")}${li("♡","Où mettre mes douas dans la prière","Le bon moment, geste par geste","go:placer")}${li("✓","Prier toute seule","Ce que je sais par cœur","go:seule")}${li("33","Mes routines de dhikr","Après la prière, matin, soir, coucher","go:routines")}${pause()?"":li("⏸","Je ne prie pas en ce moment","Règles, accouchement","pinfo")}
  <h2>La qibla</h2><div class="box"><div id="cmp" style="display:grid;place-items:center">${rose(q,0)}</div><p id="cmpt" style="text-align:center;max-width:none;margin:12px auto"><b>Vers le ${card}, ${Math.round(q)}°</b></p><div id="cmpa">${boussAide()}</div></div>
  <h2>Ma semaine</h2><div class="row" style="flex-wrap:nowrap;gap:6px">${Array.from({length:7},(_,i)=>{const d=add(m,i-6),c=PN.filter(([k])=>pdone(d)[k]).length;return`<button data-a="pday:${iso(d)}" style="flex:1;padding:8px 2px;text-align:center"><span class="s">${fd(d,{weekday:"short"})}</span><br><b>${c}/5</b><span class="bar" style="display:block;margin-top:6px"><i style="width:${c*20}%"></i></span></button>`}).join("")}</div><p class="s mut" style="margin-top:8px">Touche un jour pour corriger un oubli.</p>`]},
reglages(){return["Réglages",`<h1>Mes réglages</h1>${villeH()}
  <label>Méthode de calcul du Fajr et de 'Isha<select id="meth">${METH.map(x=>`<option value="${x[0]}" ${x[0]===pref("meth","12")?"selected":""}>${x[1]}</option>`).join("")}</select></label>
  <label>Heure de 'Asr<select id="asr"><option value="s">Malikite, shafi'ite, hanbalite</option><option value="h" ${pref("asr")==="h"?"selected":""}>Hanafite</option></select></label>
  <h2>Ma couleur</h2>${choixC()}<h2>Moi</h2><label>Mon prénom<input id="prenom" value="${esc(pref("prenom",""))}" autocomplete="off"></label><button class="chk" role="checkbox" aria-checked="${pref("surp",true)}" data-a="surp"><i>${pref("surp",true)?"✓":""}</i><span>Me proposer des quiz surprise en ouvrant l'app</span></button><h2>Ajuster à ma mosquée</h2><p>Si ta mosquée affiche une autre heure, ajoute ou enlève des minutes.</p><div class="g" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr))">${PN.map(([k,l])=>`<label>${l}<input id="adj-${k}" inputmode="numeric" value="${pref("adj",{})[k]||0}"></label>`).join("")}</div>
  <p class="s mut">Horaires calculés. L'horaire de ta mosquée est la référence, surtout pour le jeûne. Pour une alerte à l'heure de l'adhan, <a href="https://apps.apple.com/fr/app/id1460522683" target="_blank" rel="noopener">Mawaqit</a> est gratuite.</p><button class="p" data-a="go:priere">Voir mes horaires</button>${donnees()}<details style="margin-top:32px"><summary>À propos de l'app : sources des textes</summary><p class="s">Traduction du Coran : Muhammad Hamidullah (QuranEnc). Tafsir : Al-Mukhtasar, Centre Tafsir ; As-Saadi et Ibn Kathir en arabe (QUL, tafsir_api). Texte arabe : Tanzil. Couleurs du tajwid : cpfair/quran-tajweed, CC BY 4.0. Phonétique : quran-json, CC BY 4.0. Récitation : Saad Al-Ghamidi (VerseByVerseQuran.com). Hadiths : hadith-api. Horaires : bibliothèque Adhan. Villes : GeoNames, CC BY 4.0. Voix des paroles de la prière et des invocations : Hamad al-Duraihim (Hisn al-Muslim). Leçons rédigées avec l'aide d'une IA : fais-les relire à une personne formée en cas de doute.</p>${SEUL?"":"<claude-share><button>Partager la page</button></claude-share>"}</details>`]},
pas(){
  const A=pasL.flat(),k=A.filter(fait).length,n=suite();
  return["Pas à pas",`<h1>L'islam, pas à pas</h1><p style="margin-top:8px">Tout ce qu'il faut savoir pour débuter, dans l'ordre. Avance à ton rythme, sans date ni objectif.</p>${li("♪","Podcasts","Sur Spotify, et des chapitres à écouter ici","go:podcasts")}${li("?","Quiz","Me tester quand je veux","go:quizz")}
  ${n?`<div class="box" style="background:var(--cob);color:#fff"><span class="s">${k?"Ta prochaine étape":"Commence ici"}</span><h2 style="margin:4px 0 12px">${esc(n.t)}</h2><button data-a="${n.a}" style="background:#fff;color:var(--cob)">${k?"Continuer":"Commencer"}</button></div>`:`<div class="box"><b>Tu as terminé tout le parcours.</b></div>`}
  ${PAS.map((c,i)=>{const d=pasL[i].filter(fait).length,N=pasL[i].length;return`<details class="ch" ${n&&n.c===i?"open":""}><summary><span class="no ${d===N?"ok":""}" style="margin-right:12px">${d===N?"✓":i+1}</span><span style="flex:1"><b>${esc(c[0])}</b><br><span class="s mut">${esc(c[1])}</span></span><span class="s mut">${d}/${N}</span></summary>${pasL[i].map(x=>`<div class="row" style="flex-wrap:nowrap;border-top:1px solid var(--line)"><button class="chk" role="checkbox" aria-checked="${fait(x)}" aria-label="Fait : ${esc(x.t)}" style="width:auto" data-a="fait:${x.k}"><i>${fait(x)?"✓":""}</i></button><button class="l" style="flex:1;text-decoration:none;color:inherit" data-a="${x.a}">${esc(x.t)}</button><span aria-hidden="true">›</span></div>`).join("")}<button style="margin:12px 0" data-a="quiz:c${i}" ${c[2].some(x=>typeof x==="string")?"":"hidden"}>Me tester sur ce chapitre</button></details>`}).join("")}
  ${SEUL?"":`<h2>Une question ?</h2><label>Écris-la avec tes mots<textarea id="qq" placeholder="Exemple : est-ce que je peux prier assis ?">${esc(st.qq)}</textarea></label>${aiBox("question","Chercher la réponse","askq","à partir du web quand c'est possible")}`}`]},
podcasts(){return["Podcasts",`<h1>Podcasts</h1><p style="margin-top:8px">Choisis un thème. Tu y trouveras des podcasts à ouvrir sur Spotify, et des chapitres à écouter directement ici.</p><div class="g rubs">${RUB.filter(r=>r[0]!=="regles").map(([k,t,a])=>{const p=POD[k],c=EP.filter(e=>e.r===k).length;return`<button class="tile" data-a="go:r-${k}"><span class="mini">${a}</span><span><b>${t}</b><br><span class="s">${p.length} podcast${p.length>1?"s":""} · ${c} chapitres ici</span></span></button>`}).join("")}</div>`]},
rub(k){const r=RUB.find(x=>x[0]===k),E=EP.filter(e=>e.r===k);return[r[1],`<h1>${r[1]}</h1>
  ${POD[k]?`<h2>Sur Spotify</h2>${POD[k].map(p=>`<article class="pod"><h3>${esc(p[0])}</h3><p class="s mut" style="margin:2px 0 6px">${esc(p[1])}</p><p style="margin-bottom:10px">${esc(p[2])}</p><a class="btn" href="${esc(p[3])}" target="_blank" rel="noopener">▶ Écouter sur Spotify</a>${p[4].length?`${p[4].length>6?`<details style="margin-top:12px"><summary>Les ${p[4].length} épisodes</summary>`:`<div style="margin-top:12px">`}${p[4].map(c=>`<a class="cha" href="${esc(c[1])}" target="_blank" rel="noopener"><span>${esc(c[0])}</span><span class="s mut">${c[2]?c[2]+" min":"▶"}</span></a>`).join("")}${p[4].length>6?"</details>":"</div>"}`:""}</article>`).join("")}<p class="s mut">Choisis d'après leur présentation, pas après une écoute complète. Spotify peut demander un compte gratuit.</p>`:""}
  <h2>Chapitres à écouter ici</h2>${E.map(e=>{const on=say.on===e.id;return`<div class="row" style="flex-wrap:nowrap;border-bottom:1px solid var(--line);padding:8px 0"><button class="${on?"r":"p"} play" data-a="${on?"hush":"say:"+e.id}" aria-label="${on?"Arrêter":"Écouter"} ${esc(e.t)}">${on?"■":"▶"}</button><button class="l" style="flex:1;text-decoration:none;color:inherit" data-a="go:e-${e.id}"><b>${esc(e.t)}</b><br><span class="s mut">${Math.max(1,Math.round(e.p.join(" ").split(" ").length/140))} min${DB.get("lu")[e.id]?" · terminé":""}</span></button></div>`}).join("")}
  ${k==="hadith"?`<h2>À lire</h2>${li("40","Les 40 hadiths de Nawawi","Arabe et français","go:nawawi")}`:""}${k==="calendrier"?`<h2>Outil</h2>${li("☾","Le calendrier hégirien","Date du jour et prochaines fêtes","go:calendrier")}`:""}${k==="foi"?`<h2>À apprendre</h2>${li("99","Les 99 noms d'Allah","Arabe, phonétique, sens","go:noms")}`:""}`]},
async ep(id){
  const e=epi(id);if(!e)return VIEW.pas();const on=say.on===id,R=[],lk="long-"+id,x=pasL.flat(),i=x.findIndex(q=>q.k===id),nx=x[i+1];
  for(const r of e.v){const[s,v]=r.split(":"),[a,b]=(v+"-"+v).split("-").map(Number),X=await ayS(+s,a,Math.min(b,a+2));R.push(`<details><summary>${sName(+s)} ${r}</summary>${X.map((y,j)=>`<p class="ar" style="font-size:27px;margin:0;max-width:none">${arH(y,+s,a+j)}</p><p>${esc(y.f)}</p>`).join("")}${b>a+2?`<p class="s mut">La suite est dans la sourate.</p>`:""}<button data-a="learn:${s}:${a}">Étudier ce passage</button></details>`)}
  return[e.t,`<p class="mut" style="margin:0">${esc(PAS[x[i].c][0])}</p><h1>${esc(e.t)}</h1><div class="row" style="margin:16px 0"><button class="${on?"r":"p"}" data-a="${on?"hush":"say:"+id}">${on?"■ Arrêter":"▶ Écouter"}</button><button data-a="srate" aria-label="Vitesse de lecture">Vitesse ×${String(say.rate).replace(".",",")}</button></div>
  ${e.p.map(p=>`<p style="font-size:17px">${esc(p)}</p>`).join("")}
  ${e.a?`<div class="box"><h3>À essayer</h3><p style="margin-top:6px">${esc(e.a)}</p></div>`:""}
  ${/^noms[123]$/.test(id)?`<h2>Les noms de cette leçon</h2>${nomsH((+id[4]-1)*33,id[4]*33)}`:""}
  <h2>Les mots arabes</h2><dl>${e.w.map(voc).join("")}</dl>
  <h2>Pour aller plus loin</h2>${R.length?`<details><summary>Dans le Coran</summary>${R.join("")}</details>`:""}
  <details><summary>Me tester (${e.q.length} questions)</summary><button class="p" data-a="quiz:${id}">Commencer le quiz</button></details>
  ${SEUL&&!aiGet(lk)?"":`<details><summary>Version longue de cette leçon</summary>${aiBox(lk,"Préparer la version longue","long:"+id)}${aiGet(lk)&&!AI[lk]?.run?`<p style="margin-top:8px"><button data-a="${on?"hush":"sayl:"+id}">${on?"Arrêter":"▶ L'écouter"}</button></p>`:""}</details>`}
  <details ${DB.get("notes-ep")[id]?"open":""}><summary>Mes notes</summary><textarea id="note-ep-${id}" aria-label="Mes notes">${esc(DB.get("notes-ep")[id])}</textarea></details>
  <div style="margin-top:24px"><button class="p" style="width:100%" data-a="fini:${id}">${st.tk==="e:"+id?"J'ai compris, tâche suivante":nx?`J'ai compris, étape suivante : ${esc(nx.t)}`:"J'ai compris, terminer"}</button></div>`]},
wudu(){const[t,x]=WUDU[st.wi];return["Ablutions",`<h1>Les ablutions</h1>${pager("wi",st.wi,WUDU.length)}<div class="box"><h2 style="margin-top:0">${t}</h2><p style="font-size:19px">${x}</p></div>${pbtn("wi",st.wi,WUDU.length)}<h2>Tous les gestes</h2>${WUDU.map((w,i)=>li(i+1,w[0],w[1],"set:wi:"+i,"",i<st.wi)).join("")}<p class="s mut">Les gestes répétés 3 fois sont une sunna : une fois complète suffit.</p>${li("?","Ce qui annule le wudu","Leçon","go:e-annule")}${li("?","Ghusl et tayammum","Leçon","go:e-ghusl")}`]},
dhikr(){
  const x=DK.find(d=>d[0]===st.dk)||DK[2],k="dhikr-"+iso(new Date),c=DB.get(k),n=c[x[0]]||0,pc=Math.min(1,n/x[5]),R=92,C=2*Math.PI*R;let g="";
  return["Dhikr",`<h1>Dhikr</h1><p class="mut" style="margin-top:6px">Le dhikr, c'est « l'évocation » d'Allah. Touche le cercle pour compter.</p>${li("☾","Mes routines","Après la prière, matin, soir, coucher","go:routines")}${li("?","C'est quoi, le dhikr ?","Leçon à écouter","go:e-dhikr")}${li("?","C'est quoi, l'istighfar ?","Leçon à écouter","go:e-istighfar")}
  <div class="box" style="text-align:center"><p class="ard" style="font-size:${x[2].length>90?24:34}px">${x[2]}</p><p style="max-width:none"><b>${esc(x[3])}</b></p><p class="mut" style="max-width:none">${esc(x[4])}</p>
  <button data-a="tap" aria-label="Compter" style="background:none;padding:0;border-radius:50%;touch-action:manipulation"><svg width="210" height="210" viewBox="0 0 210 210"><circle cx="105" cy="105" r="${R}" fill="var(--cob)" stroke="var(--line)" stroke-width="12"/><circle id="ring" cx="105" cy="105" r="${R}" fill="none" stroke="var(--tur)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pc)}" transform="rotate(-90 105 105)"/><text id="cnt" x="105" y="118" text-anchor="middle" fill="#fff" font-size="52" font-weight="600">${n}</text><text x="105" y="146" text-anchor="middle" fill="#fff" font-size="16">sur ${x[5]}</text></svg></button>
  <div class="row" style="justify-content:center"><button data-a="untap">Enlever 1</button><button data-a="zero">Remettre à zéro</button><button class="p" data-a="dknext">Suivant</button></div><p class="s mut" style="max-width:none;margin-top:10px">Source : ${esc(x[6])}</p></div>
  ${DK.map(d=>{const m=c[d[0]]||0,h=d[1]!==g?`<h2>${g=d[1]}</h2>`:"";return h+li(m>=d[5]?"✓":d[5],esc(d[3].split(",")[0]),esc(d[4].split(".")[0]),"dk:"+d[0],m?`<span class="s">${m}/${d[5]}</span>`:"",m>=d[5])}).join("")}
  <h2>Récitation après la prière</h2>${li("255","Ayat al-Kursi","Le verset du Trône, 2:255","open:2:255:etude")}`]},
lettres(){return["Alphabet",`<h1>L'alphabet arabe</h1><p style="margin-top:8px">L'arabe s'écrit de droite à gauche. Le makhraj est l'endroit d'où sort le son. Travaille 3 ou 4 lettres par jour ; celles de la gorge et les lettres épaisses demandent le plus de temps.</p>${LET.map(l=>`<div class="row" style="border-bottom:1px solid var(--line);padding:10px 0;flex-wrap:nowrap"><span class="ar" style="font-size:42px;line-height:1.5;width:56px;text-align:center;flex:none">${l[0]}</span><span style="flex:1"><b>${esc(l[1])}</b> · ${esc(l[2])}<br><span class="s mut">${l[3]}. ${esc(l[4])}</span></span><button data-a="ar:${l[0]}" aria-label="Écouter ${esc(l[1])}">▶</button></div>`).join("")}<h2>Les trois voyelles courtes</h2><dl>${voc(["fatha","بَ","« a » bref, trait au-dessus"])}${voc(["damma","بُ","« ou » bref, petite boucle au-dessus"])}${voc(["kasra","بِ","« i » bref, trait en dessous"])}${voc(["soukoun","بْ","pas de voyelle, petit rond"])}${voc(["chadda","بَّ","lettre doublée"])}${voc(["tanwin","بًا","« an, oun, in » en fin de mot"])}</dl><p class="s mut">Le bouton ▶ utilise la voix arabe de ton appareil, si elle est installée. C'est une aide, pas un modèle de tajwid.</p>`]},
tajwid(){
  const F=[["Allonger une voyelle","C'est le madd. Certaines voyelles durent 2, 4 ou 6 temps.","madd",["madd_2","madd_muttasil","madd_munfasil","madd_246","madd_6"]],["Faire sonner le nez","C'est la ghunna. Un n ou un m doublé résonne dans le nez.","nasal",["ghunnah"]],["Faire rebondir une lettre","C'est la qalqala. Cinq lettres font un petit rebond.","qalq",["qalqalah"]],["Ne pas dire certaines lettres","Des lettres sont écrites mais ne s'entendent pas.","muet",["lam_shamsiyyah","hamzat_wasl","silent"]],["Quand le n change de son","Le n sans voyelle se cache, se fond ou devient m, selon la lettre qui suit.","idgham",["ikhfa","idghaam_ghunnah","idghaam_no_ghunnah","iqlab"]],["Quand le m change de son","Pareil pour le m sans voyelle, devant b ou m.","iqlab",["ikhfa_shafawi","idghaam_shafawi"]]];
  return["Tajwid",`<h1>Le tajwid</h1><p style="margin-top:8px">C'est l'art de bien prononcer le Coran : chaque lettre à sa place, chaque voyelle avec sa bonne durée. Tu n'as pas besoin de tout savoir pour commencer.</p>
  <h2>Commence ici</h2>${li("1","Les lettres arabes","D'où sort chaque son, comment le faire","go:lettres")}${li("2","Le madd : allonger une voyelle","La règle la plus fréquente, expliquée de zéro","go:madd")}${li("3","Écouter la leçon d'introduction","Le tajwid, c'est quoi ?","go:e-tajwidintro")}
  <h2>Les règles, une famille à la fois</h2><p>Chaque couleur est celle du texte dans l'app. Touche un mot coloré d'une sourate pour voir sa règle.</p>
  ${F.map(([t,d,c,R])=>`<details><summary><span style="flex:none;width:18px;height:18px;border-radius:5px;background:var(--${c});margin-right:12px"></span><span style="flex:1"><b>${t}</b><br><span class="s mut">${d}</span></span></summary>${c==="madd"?`<button class="p" data-a="go:madd" style="margin-bottom:8px">Comprendre le madd en 3 minutes</button>`:""}${R.map(k=>`<div style="border-top:1px solid var(--line);padding:12px 0"><h3 class="t-${TJ[k][2]}">${TJ[k][0]}</h3><p style="margin:6px 0">${TJ[k][3]}</p><p style="margin:0 0 6px"><b>Comment faire :</b> ${TJ[k][4]}</p><p><b>À éviter :</b> ${TJ[k][5]}</p><button data-a="exs:${k}">Voir et écouter des exemples</button><div id="ex-${k}"></div></div>`).join("")}</details>`).join("")}
  <h2>S'entraîner</h2>${li("▶","Réciter Al-Fatiha et me faire corriger","Le meilleur texte pour débuter","open:1:1:reciter")}`]},
madd(){
  const ec=(s,v,w,t)=>`<div class="row sp" style="border-top:1px solid var(--line);padding:8px 0"><span><span class="ar" style="font-size:32px;line-height:1.8">${w}</span><br><span class="s">${t}</span></span><button data-a="play1:${s}:${v}">▶ Écouter le verset</button></div>`;
  return["Le madd",`<h1>Le madd : allonger une voyelle</h1>
  <p style="font-size:18px;margin-top:10px">« Madd » veut dire « étirer ». C'est tout simple : tu fais durer une voyelle plus longtemps, comme quand tu dis « Ouiiii ! » ou « Oooh ».</p>
  <h2>Pourquoi c'est important</h2><p>En arabe, la durée change le sens du mot.</p><div class="box"><div class="row sp"><span class="ar" style="font-size:36px;line-height:1.7">قَتَلَ</span><span style="text-align:right"><b>qatala</b><br>il a tué</span></div><hr style="margin:8px 0"><div class="row sp"><span class="ar" style="font-size:36px;line-height:1.7">قَ<span class="t-madd">ا</span>تَلَ</span><span style="text-align:right"><b>q<span class="t-madd">aa</span>tala</b><br>il a combattu</span></div></div>
  <h2>Comment on le voit</h2><p>Une voyelle longue s'écrit avec l'une de ces trois lettres.</p><dl>${[["aa","قَا","a long : une fatha, puis un alif (ا)"],["ii","قِي","i long : une kasra, puis un ya (ي)"],["ou long","قُو","ou long : une damma, puis un waw (و)"]].map(voc).join("")}</dl><p style="margin-top:12px">Parfois l'alif est tout petit, posé au-dessus de la lettre : <span class="ar" style="font-size:30px;line-height:1.6">ٱلرَّحْمَٰنِ</span>. Il se prononce pareil : ar-Rahm<b>aa</b>n.</p>
  <h2>Combien de temps ?</h2><p>On compte en « temps ». Un temps, c'est à peu près le temps de plier un doigt. Touche les boutons pour entendre la durée, et dis « aaa » en même temps.</p>
  <h3 style="margin-top:18px">2 temps : le cas normal</h3><p>C'est le plus courant. Dès que tu vois une voyelle longue sans rien de spécial après, tu comptes 2.</p>${beats(2)}${ec(1,2,'ٱلْعَ<span class="t-madd">ٰ</span>لَمِينَ',"al-'aalamiin, « les mondes »")}
  <h3 style="margin-top:22px">4 ou 5 temps : il y a une vague</h3><p>Regarde s'il y a une petite vague au-dessus de la lettre : <span class="ar" style="font-size:32px;line-height:1.5">آ</span>. Elle te dit « allonge plus ». Elle apparaît quand la voyelle longue est suivie d'une hamza (ء), le petit coup de gorge.</p>${beats(4)}${ec(110,1,'جَ<span class="t-maddf">آ</span>ءَ',"jaaaa'a, « est venu » : la hamza est dans le même mot")}${ec(108,1,'إِنَّ<span class="t-madd">آ</span> أَعْطَيْنَٰكَ',"innaaaa a'taynaaka : la hamza est au début du mot suivant")}
  <h3 style="margin-top:22px">6 temps : le plus long</h3><p>Une vague aussi, mais la lettre d'après est doublée (signe ّ ) ou sans voyelle. Prends ton souffle avant.</p>${beats(6)}${ec(1,7,'ٱلضَّ<span class="t-maddf">آ</span>لِّينَ',"ad-daaaaaalliin, le dernier mot de la Fatiha")}
  <h3 style="margin-top:22px">À la fin d'un verset : tu choisis</h3><p>Quand tu t'arrêtes sur un mot comme <span class="ar" style="font-size:28px;line-height:1.6">ٱلرَّحِيمِ</span>, tu peux tenir la voyelle 2, 4 ou 6 temps. Garde la même durée partout dans ta récitation.</p>
  <div class="box"><h3>À retenir</h3><p style="margin-top:6px">Pas de vague : 2 temps. Une vague : 4 ou 5. Une vague puis une lettre doublée : 6.</p></div>
  <h2>À toi</h2><p>Écoute Al-Fatiha, puis récite en laissant durer les voyelles rouges.</p><button class="p" data-a="learn:1:1">M'entraîner sur Al-Fatiha</button>
  <p class="s mut" style="margin-top:18px">Ces durées suivent la lecture de Hafs, la plus répandue. D'autres lectures, comme Warsh au Maghreb, allongent parfois davantage.</p>`]},
noms(){return["99 noms",`<h1>Les plus beaux noms d'Allah</h1><p style="margin-top:8px">La liste la plus répandue, dans la version rapportée par at-Tirmidhi. Le sens français est toujours plus étroit que l'arabe.</p>${nomsH(0,99)}`]},
async nawawi(){const H=await(cacheF.naw??=fetch("nawawi.json").then(r=>r.json()));return["40 hadiths",`<h1>Les 40 hadiths de Nawawi</h1><p style="margin-top:8px">L'imam an-Nawawi (XIIIe siècle) a réuni 42 hadiths qui résument la religion. Un par semaine est un bon rythme.</p>${H.map((h,i)=>`<details id="nw${i+1}"><summary><span class="no ${DB.get("naw")[i+1]?"ok":""}" style="margin-right:12px">${i+1}</span>${HT[i]}</summary><p class="ard">${h.a}</p><p>${esc(h.f)}</p><div class="row" style="margin-bottom:10px"><button data-a="nw:${i+1}">${DB.get("naw")[i+1]?"✓ Lu":"Marquer comme lu"}</button></div>${aiBox("naw-"+(i+1),"M'expliquer ce hadith","nwx:"+(i+1))}</details>`).join("")}`]},
lexique(){const M={};EP.forEach(e=>e.w.forEach(w=>M[w[0].toLowerCase()]??=w));const f=(st.lx||"").toLowerCase();return["Lexique",`<h1>Lexique</h1><label style="margin-top:12px">Chercher un mot<input id="lx" value="${esc(st.lx)}" autocomplete="off"></label><dl id="lxl">${lex(f)}</dl>`]},
calendrier(){
  const t=today(),E=[[1,1,"Nouvel an hégirien"],[1,10,"Achoura"],[7,27,"Al-Isra wal-Mi'raj (date traditionnelle)"],[8,15,"Mi-Sha'ban"],[9,1,"Début du Ramadan"],[9,27,"27e nuit, à partir de la veille au soir"],[10,1,"Aïd al-Fitr"],[12,1,"Dix jours de dhul-hijja"],[12,9,"Jour de 'Arafat"],[12,10,"Aïd al-Adha"]];
  const num=numH,B=[13,14,15],bl=(m,j)=>B.includes(j)&&jOK({m,j}),pb=proch(SUN.find(x=>x[0]==="blancs"));
  const up=[];for(let i=0;i<356;i++){const d=add(t,i),[m,j]=num(d);for(const e of E)if(e[0]===m&&e[1]===j)up.push([d,e[2],i])}
  const f=new Date(t.getFullYear(),t.getMonth()+st.cal,1),o=(f.getDay()+6)%7,nb=new Date(f.getFullYear(),f.getMonth()+1,0).getDate();
  return["Calendrier",`<h1>${esc(hij(t))}</h1><p class="mut" style="margin-top:6px">${fd(t,{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</p>
  <div class="box"><h3>Les jours blancs</h3><p style="margin-top:6px">Les 13, 14 et 15 de chaque mois lunaire, quand la lune éclaire toute la nuit. Le Prophète ﷺ recommandait de les jeûner. Prochain : <b>${dansJ(pb)}</b>.</p><button class="chk" role="checkbox" aria-checked="${!!son().blancs}" data-a="sadopte:blancs"><i>${son().blancs?"✓":""}</i><span>Me le rappeler dans ma journée, et la veille</span></button></div>
  <div class="row sp"><button data-a="cal:-1" aria-label="Mois précédent">←</button><b>${fd(f,{month:"long",year:"numeric"})}</b><button data-a="cal:1" aria-label="Mois suivant">→</button></div>
  <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-top:10px;text-align:center">${"lun mar mer jeu ven sam dim".split(" ").map(x=>`<span class="s mut">${x}</span>`).join("")}${"<span></span>".repeat(o)}${Array.from({length:nb},(_,i)=>{const d=add(f,i),[m,j]=num(d),ev=E.find(e=>e[0]===m&&e[1]===j),n=+d===+t;return`<span style="border-radius:8px;padding:6px 0;background:${n?"var(--cob)":ev?"var(--tur)":bl(m,j)?"var(--butter)":"var(--soft)"};color:${n?"#fff":ev?"var(--bg)":"inherit"}" ${ev?`title="${ev[2]}"`:""}><b>${i+1}</b><br><span style="font-size:13px">${j}</span></span>`}).join("")}</div><p class="s mut" style="margin-top:8px">Grand chiffre : jour civil. Petit chiffre : jour hégirien. En jaune : les jours blancs.</p>
  <h2>Prochaines dates</h2>${up.map(([d,n,i])=>li(i,esc(n),fd(d,{weekday:"long",day:"numeric",month:"long",year:"numeric"}),"noop",`<span class="s mut">${i?`dans ${i} j`:"aujourd'hui"}</span>`)).join("")}<p class="s mut" style="margin-top:12px">Calcul selon le calendrier d'Umm al-Qura (Arabie saoudite). Un jour d'écart est possible selon l'observation de la lune et le pays.</p>${li("12","Les mois et les fêtes","Leçon","go:e-calendrier")}${li("★","Jours et nuits à ne pas manquer","Épisode","go:e-nuitsfortes")}`]},
async notes(){
  const N=[];for(const k in DB.m)if(/^n-\d+$/.test(k))for(const v in DB.m[k]){const x=DB.m[k][v];if(x.s||x.v||x.a||x.d||x.n||x.f?.length)N.push([+k.slice(2),v,x])}
  N.sort((a,b)=>a[0]-b[0]||parseInt(a[1])-parseInt(b[1]));const E=Object.entries(DB.get("notes-ep")).filter(x=>x[1]),L=N.filter(x=>x[2].a);
  const nm=(s,v)=>`${sName(s)}${v==="1-"+SUR[s-1][3]?"":v.includes("-")?`, versets ${v.replace("-"," à ")}`:`, verset ${v}`}`,ln=(t,x)=>x?`<span style="display:block;white-space:pre-wrap"><span class="mut">${t} : </span>${esc(x)}</span>`:"";
  return["Mes notes",`<h1>Mes notes</h1>${N.length+E.length?"":`<p style="margin-top:10px">Rien pour l'instant. Tes réponses aux petites questions de l'étape « Comprendre » et tes notes de leçons s'afficheront ici.</p><button class="p" data-a="learn:112:1">Commencer avec Al-Ikhlas</button>`}
  ${L.length?`<h2>Ce que j'ai décidé de faire</h2>${L.map(([s,v,x])=>`<button class="chk" role="checkbox" aria-checked="${!!x.ok}" data-a="tenu:${s}:${v}"><i>${x.ok?"✓":""}</i><span>${esc(x.a)}<br><span class="s mut">${nm(s,v)}</span></span></button>`).join("")}`:""}
  ${N.length?`<h2>Sur le Coran</h2>${N.map(([s,v,x])=>`<div style="border-bottom:1px solid var(--line);padding:12px 0"><b>${nm(s,v)}</b>${ln("Ce que je ressens",(x.f||[]).join(", "))}${ln("En une phrase",x.s)}${ln("Dans ma vie",x.v)}${ln("Ma demande",x.d)}${ln("Autres notes",x.n)}<button class="l" data-a="note:${s}:${v}">Relire et modifier</button></div>`).join("")}`:""}
  ${E.length?`<h2>Sur les leçons</h2>${E.map(([id,t])=>li("✎",esc(epi(id)?.t),esc(t),"go:e-"+id)).join("")}`:""}`]}
};
/* Modes d'une sourate */
const SM={
async lire(s,S){
  const a=Math.max(1,st.v-(st.v%20||20)+1),b=Math.min(S[3],a+st.more-1),X=await ayS(s,a,b),p=AU.on?.[0]===s,d=sDone(s),full=AUD[s]&&s!==2;let nv=1;while(nv<S[3]&&hv()[`${s}:${nv}`]?.n)nv++;if(d===S[3])nv=1;
  return`<div class="row sp"><div><h1>${esc(S[0])}</h1><span class="mut">${esc(S[2])} · ${S[3]} versets</span></div><span class="ar" style="font-size:36px;line-height:1.6">${S[1]}</span></div>
  <div class="row" style="margin:16px 0 6px"><button class="p" data-a="learn:${s}:${nv}">${d===S[3]?"Réviser cette sourate":d?"Continuer":"Apprendre cette sourate"}</button>${full?`<button class="${p?"r":""}" data-a="playS:${s}">${p?"■ Arrêter":"▶ Tout écouter"}</button>`:`<a class="btn" href="https://quran.com/fr/${s}" target="_blank" rel="noopener">▶ Écouter sur Quran.com</a>`}</div>
  <button class="chk box" style="padding:14px 18px;align-items:center" role="checkbox" aria-checked="${d===S[3]}" data-a="mait:${s}"><i>${d===S[3]?"✓":""}</i><span><b>Maîtrisée</b><br><span class="s mut">Je sais la réciter en entier. Tu auras des contrôles surprise dessus.</span></span></button>
  ${d&&d<S[3]?`<div class="bar" style="margin:10px 0"><i style="width:${d/S[3]*100}%"></i></div><p class="s mut">${d} verset${d>1?"s":""} appris sur ${S[3]}</p>`:""}
  <details><summary>Affichage</summary><div class="row"><button data-a="tj">Couleurs du tajwid : ${pref("tj",true)?"oui":"non"}</button><button data-a="ph">Phonétique : ${pref("ph",true)?"oui":"non"}</button></div><p class="s mut" style="margin-top:8px">Touche un mot coloré pour voir la règle.</p></details>
  ${s!==1&&s!==9&&a===1?`<p class="ar" style="text-align:center;max-width:none;margin:12px 0">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>`:""}
  ${a>1?`<button data-a="open:${s}:${a-1}:lire">Versets précédents</button>`:""}
  ${X.map((x,i)=>{const v=a+i,on=p&&AU.on[1]===v,h=hv()[`${s}:${v}`]?.n;return`<div id="ay${v}" style="padding:14px 0;border-bottom:1px solid var(--line);${on?"box-shadow:inset 4px 0 var(--red);padding-left:12px":""}"><p class="ar" style="margin:0;max-width:none">${arH(x,s,v)}</p>${pref("ph",true)?`<p class="s mut" style="margin:4px 0">${esc(latin(x.l))}</p>`:""}<p style="margin:0 0 6px">${esc(x.f)}</p><div class="row"><span class="no ${h?"ok":""}">${h?"✓":v}</span>${aud(s,v)?`<button data-a="play1:${s}:${v}">${on?"■":"▶"} Écouter</button>`:""}<button data-a="learn1:${s}:${v}">Seulement ce verset</button></div></div>`}).join("")}
  ${b<S[3]?`<p style="margin-top:16px"><button data-a="more">Afficher la suite (${S[3]-b} versets)</button></p>`:""}`},
async memo(s,S){
  const[a,b]=rng(),b2=Math.min(b,a+st.more-1),X=await ayS(s,a,b2),on=AU.on?.[0]===s?AU.on:null,A=Array.from({length:b-a+1},(_,i)=>a+i),has=A.every(v=>aud(s,v)),big=a===b?38:32;
  return`${has?`<button class="${on?"r":"p"}" style="width:100%;font-size:18px;min-height:56px" data-a="${on?"stop":"loop"}">${on?`■ Arrêter${on[4]?" · à toi de répéter":a<b?` · verset ${on[1]}`:` · ${on[2]} sur ${on[3]}`}`:`▶ Écouter ${st.rep} fois`}</button>`:`<a class="btn" style="width:100%;justify-content:center" href="https://quran.com/fr/${s}${a===b?"/"+a:""}" target="_blank" rel="noopener">▶ Écouter sur Quran.com</a>`}
  <div class="${st.hide?"hid":""}" style="text-align:center">${X.map((x,i)=>`<div style="padding:6px 0;${on&&on[1]===a+i&&a<b?"background:var(--soft);border-radius:14px":""}"><p class="ar" style="font-size:${big}px;max-width:none;margin:6px 0">${arH(x,s,a+i)}</p>${st.hide?"":`<p class="mut" style="max-width:none;margin:0">${esc(latin(x.l))}</p><p style="max-width:none;margin:0 0 6px">${esc(x.f)}</p>`}</div>`).join("")}${st.hide?`<p class="s mut" style="max-width:none">Récite, puis touche un mot pour le révéler.</p>`:""}</div>
  ${b2<b?`<button data-a="more">Afficher la suite</button>`:""}
  <button class="chk" role="checkbox" aria-checked="${st.hide}" data-a="hide"><i>${st.hide?"✓":""}</i><span>Cacher le texte pour m'entraîner de mémoire</span></button>
  ${has?`<h3 style="margin:14px 0 0">Vitesse</h3>${seg("rate",[["0.6","Lente"],["0.8","Douce"],["1","Normale"],["1.25","Rapide"]],String(st.rate))}
  <h3 style="margin:14px 0 0">Nombre d'écoutes</h3>${seg("rep",[["1","1"],["3","3"],["5","5"],["10","10"],["20","20"]],String(st.rep))}
  <button class="chk" role="checkbox" aria-checked="${st.gap}" data-a="gap"><i>${st.gap?"✓":""}</i><span>Me laisser un silence après chaque verset, pour que je répète</span></button>`:""}`},
async reciter(s,S){
  const[a,b]=rng(),key=rk(),X=await ayS(s,a,b),R=REC.res[key],on=REC.on?.key===key?REC.on:null,rec=REC.rec[key],du=REC.dur?.[key],by=v=>R?.words.filter(w=>w.v===v);
  const rules={};X.forEach((x,i)=>{for(const w of words(x)){if(!isW(w.w))continue;for(const r of new Set(w.r.filter(Boolean)))if(!/hamzat|silent/.test(r))(rules[r]??=[]).push(w.w)}});
  const bad=R?.words.filter(w=>w.st!=="ok")||[],pct=du&&du[1]?du[0]/du[1]:0,allA=X.every((_,i)=>aud(s,a+i)),kn=X.every((_,i)=>hv()[`${s}:${a+i}`]?.n);
  return`${on?"":`<div class="row"><button class="p" style="flex:2 1 240px;min-height:56px" data-a="recite">${R?"Réciter à nouveau":"Réciter et me faire corriger"}</button><button style="flex:1 1 160px" data-a="record">M'enregistrer</button></div>${SR?"":`<p class="s" style="color:var(--red);margin-top:8px">Ce navigateur ne reconnaît pas la voix. Ouvre la page dans Chrome, Edge ou Safari.</p>`}`}
  ${on?`<div class="box" style="text-align:center"><p class="live" style="max-width:none"><b>${on.kind==="sr"?"Je t'écoute, récite…":"Enregistrement en cours…"}</b></p><p id="live" class="ard" style="text-align:center">${esc(REC.txt)}</p><button id="rb" class="r" data-a="fin">J'ai terminé</button></div>`:""}
  <div class="${st.hide&&!R?"hid":""}" style="text-align:center;margin-top:8px">${X.map((x,i)=>`<p class="ar" style="font-size:${a===b?36:31}px;max-width:none;margin:8px 0">${arH(x,s,a+i,R?{res:by(a+i),color:false}:{})}</p>`).join("")}</div>
  <button class="chk" role="checkbox" aria-checked="${st.hide}" data-a="hide"><i>${st.hide?"✓":""}</i><span>Cacher le texte</span></button>
  ${R?corrH(R,bad):""}${R?`${bad.length?`<div style="margin-top:14px">${aiBox("fix-"+key.replace(/:/g,"-"),"M'expliquer comment corriger","fix")}</div>`:""}`:""}
  ${rec&&!on?compH(du,allA):""}
  <details><summary>Les règles de prononciation de ce texte</summary><p>L'app vérifie les mots et les lettres. Elle n'entend pas si une voyelle dure assez longtemps : écoute-toi, compare avec le récitateur, puis coche ce que tu réussis.</p>
  ${Object.entries(rules).sort((p,q)=>TJORD.indexOf(p[0])-TJORD.indexOf(q[0])).map(([r,w])=>{const c=(st.tc??={})[key+r];return`<details><summary><button class="chk" role="checkbox" aria-checked="${!!c}" data-a="tc:${r}" style="width:auto;padding:4px" aria-label="${esc(TJ[r][0])} réussi"><i>${c?"✓":""}</i></button><span class="t-${TJ[r][2]}" style="flex:1;margin-left:8px">${TJ[r][0]}</span><span class="s mut">${w.length} fois</span></summary><p class="ar" style="font-size:27px;max-width:none;margin:0">${[...new Set(w)].slice(0,8).join(" ، ")}</p><p>${TJ[r][3]} ${TJ[r][4]}</p>${/^madd/.test(r)?`<button data-a="go:madd">C'est quoi, un madd ?</button>`:""}</details>`}).join("")}
  <p style="margin-top:14px">Pour une vérification automatique : <a href="https://apps.apple.com/app/id6806614841" target="_blank" rel="noopener">Recite Quran</a> sur iPhone, <a href="https://play.google.com/store/apps/details?id=app.qari.ai" target="_blank" rel="noopener">QariAI</a> sur Android. Et une personne formée reste la meilleure oreille.</p></details>
  <div class="box"><button class="chk" role="checkbox" aria-checked="${kn}" data-a="know:${kn?"x":1}" style="align-items:center"><i>${kn?"✓":""}</i><span><b>${unit()==="tout"?"Sourate maîtrisée":a===b?"Verset maîtrisé":"Passage maîtrisé"}</b><br><span class="s mut">${kn?`Prochaine révision : ${dansJ(Math.max(0,dif(pd(hv()[`${s}:${a}`].n),today())))}`:"Coche quand tu sais le réciter sans regarder"}</span></span></button><div class="row"><button data-a="know:0">Le revoir demain</button></div></div>`},
async etude(s,S){
  const[a,b]=rng(),b2=Math.min(b,a+st.more-1),X=await ayS(s,a,b2),one=a===b,V=X.map((_,i)=>a+i),sav=V.every(v=>SAV[`${s}:${v}`])&&b2===b,k=jk(),nt=DB.get("n-"+s)[k]||{},ex=EX[one?`${s}:${a}`:""]||(one&&S[3]>1&&s!==2?null:null)||EX[s];
  const mo=v=>MOTS[`${s}:${v}`]?.split("|")||(()=>{try{return JSON.parse(aiGet(`mot-${s}-${v}`)||"null")}catch{return null}})(),miss=V.some(v=>!mo(v)),run=V.some(v=>AI[`mot-${s}-${v}`]?.run),er=V.map(v=>AI[`mot-${s}-${v}`]?.err).find(Boolean),num=v=>one?"":`<b style="color:var(--cobt)">${v}. </b>`;
  return`<h2 style="margin-top:12px">Ce que ça dit</h2>${X.map((x,i)=>`<div style="padding:6px 0"><p class="ar" style="font-size:${one?36:30}px;max-width:none;margin:0">${arH(x,s,a+i)}</p><p style="font-size:18px;margin:0">${num(a+i)}${esc(x.f)}</p></div>`).join("")}
  ${b2<b?`<button data-a="more">Afficher la suite (${b-b2} versets)</button>`:""}
  ${SEUL&&V.every(v=>!mo(v))?"":`<details><summary>Voir mot par mot</summary>${X.map((x,i)=>{const m=mo(a+i),W=tokens(x.a);return m&&m.length===W.length?`<div class="mm">${W.map((w,j)=>`<div><div class="ard">${w}</div><span>${esc(typeof m[j]==="string"?m[j]:"")}</span></div>`).join("")}</div>`:""}).join("<hr style='margin:8px 0'>")}${run?`<p class="live">Je traduis chaque mot…</p>`:miss&&!SEUL?`<button data-a="mot">Traduire chaque mot</button>`:""}${er?`<p style="color:var(--red)">${esc(er)}</p>`:""}</details>`}
  <h2>L'explication (tafsir)</h2>${X.map((x,i)=>x.m?`<p style="font-size:17px">${num(a+i)}${esc(x.m)}</p>`:"").join("")||"<p>Pas d'explication pour ce passage dans ce recueil.</p>"}<p class="s mut">Al-Mukhtasar, écrit par un groupe de savants du Centre Tafsir.</p>
  ${SEUL&&!sav&&!aiGet(savK())?"":`<h2>Les savants, en français</h2>`}${sav?`<h3>As-Saadi (1889-1957)</h3>${V.map(v=>`<p style="font-size:17px;margin-top:6px">${num(v)}${esc(SAV[`${s}:${v}`])}</p>`).join("")}<p class="s mut">Traduit de l'arabe et légèrement condensé par l'IA.</p>${SEUL&&!aiGet(savK())?"":`<details><summary>Lire aussi Ibn Kathir (XIVe siècle)</summary>${aiBox(savK(),"Traduire en français","sav","traduit du texte arabe")}</details>`}`:SEUL&&!aiGet(savK())?"":`<p>As-Saadi et Ibn Kathir ont commenté ce passage en arabe.</p>${aiBox(savK(),"Lire leur explication en français","sav","traduit du texte arabe")}`}
  <h2>À toi maintenant</h2><p>Cinq petites questions. Une phrase suffit, et tu peux en sauter. Il n'y a pas de mauvaise réponse : c'est pour toi seulement.</p>
  <div class="qj"><h3><i>1</i>Qu'est-ce que je ressens en le lisant ?</h3><p class="mut" style="margin:6px 0">Touche un ou plusieurs mots.</p><div class="row">${SENT.map((t,i)=>`<button class="pill" data-a="sent:${i}" aria-pressed="${!!nt.f?.includes(t)}">${t}</button>`).join("")}</div></div>
  ${QJ.map(([q,t,h,D],i)=>`<div class="qj"><h3><i>${i+2}</i>${t}</h3><p class="mut" style="margin:6px 0">${h}</p><div class="row" style="margin-bottom:8px">${D.map((d,j)=>`<button class="pill" data-a="deb:${q}:${j}">${d}</button>`).join("")}</div><textarea id="n${q}-${s}-${k}" aria-label="${t}">${esc(nt[q])}</textarea>${ex?`<details><summary>Voir un exemple</summary><p>« ${esc(ex[i])} »</p></details>`:""}</div>`).join("")}
  ${ex?"":`<div style="margin-top:14px">${aiBox(vieK(),"Je ne sais pas quoi écrire, montre-moi des exemples","vie")}</div>`}
  ${nt.n?`<label style="margin-top:14px">Mes autres notes<textarea id="nn-${s}-${k}">${esc(nt.n)}</textarea></label>`:""}
  <p class="s mut" style="margin-top:12px">Enregistré tout seul. Tu retrouves tout dans « Mes notes », sur l'accueil.</p>`}
};
const SENT=["Apaisement","Espoir","Gratitude","Crainte","Tristesse","Envie de changer","Admiration","Je ne comprends pas encore"];
// clé, question, aide, débuts de phrase à toucher
const QJ=[["s","En une phrase, qu'est-ce que ça dit ?","Comme si tu l'expliquais à un ami. Pas besoin de tout dire.",["Allah me dit que…","Ce passage parle de…"]],
["v","À quoi ça me fait penser dans ma vie ?","Une situation, une personne, une habitude, un souci du moment.",["En ce moment, je…","Ça me rappelle…","J'ai du mal à…"]],
["a","Qu'est-ce que je fais cette semaine ?","Une seule chose, petite et précise : quand, où, quoi.",["Cette semaine, je…","Chaque soir, je…","J'arrête de…"]],
["d","Qu'est-ce que je demande à Allah ?","Une phrase avec tes mots. Tu peux la redire en prosternation.",["Ô Allah, aide-moi à…","Ô Allah, pardonne-moi…","Ô Allah, merci pour…"]]];
/* Petits morceaux */
const savK=()=>"sf-"+st.s+"-"+jk(),vieK=()=>"ex-"+st.s+"-"+jk();
// Compter un allongement : un son tenu et des pastilles qui se remplissent
let ctx;function compter(n,b){const D=[...b.closest(".bt").querySelectorAll("i")];D.forEach(d=>d.className="");const T=.5;
  try{ctx??=new(window.AudioContext||window.webkitAudioContext);ctx.resume();const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type="triangle";o.frequency.value=220;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.25,t+.04);g.gain.setValueAtTime(.25,t+n*T-.06);g.gain.linearRampToValueAtTime(0,t+n*T);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+n*T)}catch{}
  D.forEach((d,i)=>setTimeout(()=>d.className="on",i*T*1000))}
const beats=n=>`<div class="bt row"><button data-a="beat:${n}">▶ Compter ${n} temps</button><span class="row" style="gap:6px">${"<i></i>".repeat(n)}</span></div>`;
const nz=x=>String(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f' -]/g,"");
const filtS=()=>SUR.map((s,j)=>[j+1,s]).filter(([j,s])=>nz(`${j}|${s[0]}|${s[2]}`).includes(nz(st.find))||s[1].includes(st.find));
const voc=w=>`<div><dt>${esc(w[0])}</dt><span class="row"><span class="mini">${w[1]}</span><button data-a="ar:${esc(w[1])}" aria-label="Écouter ${esc(w[0])}" style="padding:4px 12px">▶</button></span><dd>${esc(w[2])}</dd></div>`;
const nomsH=(a,b)=>`<div class="g">${NOMS.slice(a,b).map((n,i)=>{const k=a+i+1,o=DB.get("noms")[k];return`<button class="tile" data-a="nom:${k}" aria-pressed="${!!o}" style="${o?"background:var(--tur);color:var(--bg)":""}"><span class="mini" style="font-size:28px;${o?"color:inherit":""}">${n[1]}</span><span><b>${k}. ${n[0]}</b><br><span class="s">${n[2]}</span></span></button>`}).join("")}</div><p class="s mut" style="margin-top:10px">Touche un nom quand tu le connais.</p>`;
function lex(f){const M={};EP.forEach(e=>e.w.forEach(w=>M[w[0].toLowerCase()]??=w));return Object.values(M).filter(w=>!f||(w[0]+w[1]+w[2]).toLowerCase().includes(f)).sort((a,b)=>a[0].replace(/^['(]/,"").localeCompare(b[0].replace(/^['(]/,""),"fr")).map(voc).join("")||`<p class="mut">Aucun mot trouvé.</p>`}
const pager=(k,i,n)=>`<div class="row" style="gap:4px;margin:14px 0;flex-wrap:nowrap" aria-label="Étape ${i+1} sur ${n}">${Array.from({length:n},(_,j)=>`<span style="flex:1;height:6px;border-radius:3px;background:${j<=i?"var(--cob)":"var(--line)"}"></span>`).join("")}</div>`;
const pbtn=(k,i,n)=>`<div class="row sp"><button data-a="set:${k}:${i-1}" ${i?"":"disabled"}>Avant</button><span class="mut">${i+1} sur ${n}</span>${i<n-1?`<button class="p" data-a="set:${k}:${i+1}">Suivant</button>`:`<button data-a="set:${k}:0">Recommencer</button>`}</div>`;
function gsteps(n){const S=[[1,"niyya"],[1,"takbir"],[1,"ouverture"]];for(let r=1;r<=n;r++){S.push([r,"fatiha"]);if(r<3)S.push([r,"sourate"]);for(const k of["ruku","itidal","sujud1","jalsa","sujud2"])S.push([r,k]);if(r===2&&n>2)S.push([r,"tash1"])}S.push([n,"tash2"],[n,"salam"]);return S}
function fig(p){const G={debout:["M120 52V112M120 112L112 178M120 112L128 178M120 66L104 88L122 92M120 66L136 88L120 92",120,32],mains:["M120 52V112M120 112L112 178M120 112L128 178M120 64L96 72L98 44M120 64L144 72L142 44",120,32],ruku:["M96 100L160 98M160 98L158 178M106 102L150 132",74,102],sujud:["M88 156L140 116L170 172M170 172H196M100 146L104 176",74,164],assis:["M118 84V146M118 146L170 160L112 176M118 100L148 144",118,62]}[p];
  return`<svg viewBox="0 0 240 196" role="img" aria-label="Position : ${p}" style="display:block;width:min(100%,280px);margin:8px auto"><path d="M20 180H220" stroke="var(--tur)" stroke-width="8" stroke-linecap="round"/><path d="${G[0]}" fill="none" stroke="var(--cobt)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${G[1]}" cy="${G[2]}" r="15" fill="var(--cobt)"/></svg>`}
function rose(q,h){return`<svg width="230" height="230" viewBox="-115 -115 230 230" role="img" aria-label="Boussole, qibla à ${Math.round(q)} degrés"><circle r="108" fill="var(--bg)" stroke="var(--cobt)" stroke-width="3"/><g transform="rotate(${-h})">${["N","E","S","O"].map((t,i)=>`<text transform="rotate(${i*90}) translate(0 -80) rotate(${h-i*90})" dy="6" text-anchor="middle" font-size="17" font-weight="600" fill="${i?"var(--ink)":"var(--red)"}">${t}</text>`).join("")}${Array.from({length:36},(_,i)=>`<path d="M0 -106V-${i%9?100:97}" transform="rotate(${i*10})" stroke="var(--mut)" stroke-width="2"/>`).join("")}<g transform="rotate(${q})"><path d="M0 62L0 -48" stroke="var(--tur)" stroke-width="7" stroke-linecap="round"/><rect x="-15" y="-76" width="30" height="30" fill="light-dark(#101a3c,#000)"/><rect x="-15" y="-69" width="30" height="5" fill="#e0b13c"/></g></g><circle r="6" fill="var(--cobt)"/></svg>`}

/* ---------- Routage et rendu ---------- */
let hist=[],rn=0;
const route=()=>decodeURIComponent(location.hash.slice(1))||"accueil";
let derR=null,sens=1;
async function render(keep){
  const r=route(),n=++rn,y=scrollY;let f;
  const op=keep?[...V.querySelectorAll("details")].map(d=>d.open):null;
  if(/^s-\d+$/.test(r)){const s=+r.slice(2);if(s>=1&&s<=114)st.s=s;f=VIEW.sourate}
  else if(/^e-/.test(r))f=()=>VIEW.ep(r.slice(2));else if(/^r-/.test(r)&&RUB.some(x=>x[0]===r.slice(2)))f=()=>VIEW.rub(r.slice(2));
  else if(/^h-/.test(r))f=()=>VIEW.mem(r.slice(2));else if(/^rou-/.test(r)&&ROU[r.slice(4)])f=()=>VIEW.routine(r.slice(4));else if(/^pg-/.test(r)&&PD(r.slice(3)))f=()=>VIEW.unpg(r.slice(3));else if(/^let-[1-7]$/.test(r))f=()=>VIEW.lettre(+r.slice(4));else if(/^taj-/.test(r)&&TJ[r.slice(4)])f=()=>VIEW.regle(r.slice(4));else if(/^d-/.test(r)&&DOUA.some(x=>x[0]===r.slice(2)))f=()=>VIEW.uned(r.slice(2));else if(/^f-/.test(r)&&FAC.some(x=>x[0]===r.slice(2)))f=()=>VIEW.unef(r.slice(2));else f=VIEW[{savoir:"podcasts",programme:"pas",plus:"notes",applis:"notes"}[r]||r]&&r[0]!=="_"&&!["ep","rub","sourate","uned","unef","mem","lettre","regle","routine","unpg"].includes(r)?VIEW[{savoir:"podcasts",programme:"pas",plus:"notes",applis:"notes"}[r]||r]:VIEW.accueil;
  let o;try{o=await f()}catch(e){console.error(e);o=["Erreur",`<h1>Cette page n'a pas pu s'ouvrir</h1><p style="margin-top:10px">Vérifie ta connexion, puis réessaie.</p><button class="p" data-a="retry">Réessayer</button>`]}
  if(n!==rn)return;
  V.innerHTML=(typeof pageQ==="function"?pageQ(r,o[1]):o[1]).replace(/ ([?!:;»])(?=[\s<,.]|$)/g,"\u00a0$1").replace(/« /g,"«\u00a0");$("#ttl").textContent=o[0];
  if(!keep&&r!==derR){V.className="";const T=["accueil","coran","priere","pas","douas"];if(derR!=null&&!T.includes(r)||sens<0){void V.offsetWidth;V.className=sens<0?"ar0":"av"}}derR=r;sens=1;
  if(op)V.querySelectorAll("details").forEach((d,i)=>{if(op[i]!=null)d.open=op[i]});
  const tab=/^(s-|coran|toutes|hadiths|h-ha-|taj|madd|let)/.test(r)?"coran":/^(priere|guide|wudu|dhikr|rou-|routines|reglages|facultatives|f-|seule|placer|h-)/.test(r)?"priere":/^(douas|d-|carnet)/.test(r)?"douas":/^(pas|e-|frise|programmes|pg-|quiz|lexique|noms|calendrier|sunna|revue|podcasts|r-|nawawi|vocab|videos)/.test(r)?"pas":["accueil","bilan","promesses","rappels"].includes(r)?"accueil":"";
  document.querySelectorAll("#nav button").forEach(b=>b.dataset.a==="go:"+tab?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));
  $("#top").hidden=["accueil","coran","hadiths","priere","pas","douas"].includes(r);
  sync();barre();teinte();scrollTo(0,keep?y:0);if(st.ouv&&r==="priere"){const d=V.querySelector(`[data-k=${st.ouv}]`);st.ouv="";if(d){d.open=true;d.scrollIntoView({block:"center"})}}
}
function go(r){$("#sheet").hidden=true;if(route()===r)return render();hist.push(route());location.hash=r}
addEventListener("hashchange",()=>{$("#sheet").hidden=true;if(!/^s-/.test(route()))stopA();if(REC.on)finish();render()});
const upd=()=>render(true);
function openS(s,v,m,u){Object.assign(st,{s:+s,v:+v,more:m==="lire"?40:20,mode:m||st.mode,unit:u||(+s===2&&+v===255?"un":"")});if(m==="reciter"&&!u&&+v>1)st.unit="un";setPref("ls",+s);setPref("lv",+v);setPref("lm",st.mode);if(aud(+s,+v))abuf(+s,+v).catch(()=>{});go("s-"+s)}
const shuf=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
let lastTap=0;
const ACT={
  go,back(){sens=-1;const p=hist.pop();if(p!=null){location.hash=p;hist.length=hist.length}else go("accueil")},noop(){},retry:()=>render(),closeSheet(){$("#sheet").hidden=true},
  open:(s,v,m)=>openS(s,v,m),learn:(s,v)=>openS(s,v,"memo"),learn1:(s,v)=>openS(s,v,"memo","un"),unit(u){stopA();st.unit=u;const[a]=rng();st.v=u==="un"?Math.max(1,st.v):a;st.more=20;setPref("unit",{...pref("unit",{}),[st.s]:u});render()},suiv(){stopA();st.v=rng()[1]+1;if(unit()==="lot")st.unit="un";st.more=20;st.mode="memo";setPref("lv",st.v);render()},
  note(s,v){openS(s,parseInt(v),"etude",v==="1-"+SUR[s-1][3]?"tout":v.includes("-")?"pas":"un")},tenu(s,v){DB.up("n-"+s,o=>o[v].ok=o[v].ok?0:1);upd()},
  sent(i){const k=jk();DB.up("n-"+st.s,o=>{const f=(o[k]??={}).f??=[],x=SENT[i],p=f.indexOf(x);p<0?f.push(x):f.splice(p,1)});upd()},
  deb(q,i){const e=$(`#n${q}-${st.s}-${jk()}`);if(!e)return;const t=QJ.find(x=>x[0]===q)[3][i];if(!e.value.includes(t.slice(0,-1)))e.value=(e.value?e.value.trimEnd()+"\n":"")+t.slice(0,-1)+" ";e.dispatchEvent(new Event("input",{bubbles:true}));e.focus();e.selectionStart=e.value.length},
  beat(n,b){compter(+n,b)},rate(x){st.rate=+x;AU.el.playbackRate=+x;upd()},rep(x){st.rep=+x;upd()},
  fait(k){DB.up("lu",o=>o[k]?delete o[k]:o[k]=iso(new Date));upd()},
  fini(id){DB.up("lu",o=>o[id]=iso(new Date));if(say.on)stopSay();if(st.tk==="e:"+id)return ACT.tfini();const x=pasL.flat(),n=x[x.findIndex(q=>q.k===id)+1];if(!n)return go("pas");const[a,...b]=n.a.split(":");ACT[a](...b)},
mode(m){st.mode=m;setPref("lm",m);stopA();render()},v(d){stopA();const[a,b]=rng();if(unit()==="lot")st.unit="un";st.v=+d>0?b+1:Math.max(1,unit()==="un"?a-1:a-5);st.more=20;setPref("lv",st.v);render()},more(){st.more+=40;upd()},rub(k){st.rub=k||"";render(true)},
  tj(){setPref("tj",!pref("tj",true));upd()},ph(){setPref("ph",!pref("ph",true));upd()},
  play1:(s,v)=>AU.on?.[1]===+v&&AU.on[0]===+s?(stopA(),upd()):playList(+s,[+v],{rate:st.rate,cb:upd}),
  playS(s){s=+s;if(AU.on?.[0]===s){stopA();return upd()}playList(s,AUD[s].map(x=>x[0]).filter(v=>v>=(st.s===s&&route()==="s-"+s?st.v:1)),{rate:st.rate,cb(){upd();}})},
  stop(){stopA();upd()},loop(){const[a,b]=rng(),L=Array.from({length:b-a+1},(_,i)=>a+i).filter(v=>aud(st.s,v));playList(st.s,L,L.length>1?{loop:st.rep,rate:st.rate,gap:st.gap,cb:upd}:{rep:st.rep,rate:st.rate,gap:st.gap,cb:upd})},gap(){st.gap=!st.gap;upd()},hide(){st.hide=!st.hide;upd()},
  recite,record,fin:finish,
  me(){const b=REC.rec[rk()];stopA();AU.el.src=URL.createObjectURL(b);AU.el.playbackRate=1;AU.el.play().catch(()=>toast("Lecture impossible."))},
  ref(){if(route().startsWith("h-"))return joue(route().slice(2));const[a,b]=rng();playList(st.s,Array.from({length:b-a+1},(_,i)=>a+i),{cb:upd})},
  async ab(){const b=REC.rec[rk()];stopA();const t=AU.tok;AU.el.src=URL.createObjectURL(b);AU.el.playbackRate=1;AU.el.onended=()=>{if(t===AU.tok)ACT.ref()};AU.el.play().catch(()=>{})},
  tc(r){const k=rk()+r;(st.tc??={})[k]=!st.tc[k];upd()},
  know(ok){const s=st.s,[a,b]=rng(),av=sDone(s);let last;if(ok==="x"){DB.up("hifz",h=>{for(let v=a;v<=b;v++)delete h.v?.[`${s}:${v}`]});return upd()}DB.up("hifz",h=>{for(let v=a;v<=b;v++){const x=(h.v??={})[`${s}:${v}`]??={l:-1};x.l=+ok?Math.min(x.l+1,INT.length-1):0;x.n=last=iso(add(today(),INT[x.l]))}});
    toast(`${+ok?"Bravo. ":""}À réviser ${dansJ(dif(pd(last),today()))}.`);if(+ok){petales();if(sDone(s)===SUR[s-1][3]&&av<SUR[s-1][3])bravo(s)}upd()},
  async word(s,v,k,el){k=+k;
    if(st.hide&&el.closest(".hid")){el.classList.add("see");return}
    const x=await ay(+s,+v),w=words(x).filter(q=>isW(q.w))[k],R=[...new Set(w.r.filter(Boolean))],m=MOTS[`${s}:${v}`]?.split("|")[k]??(()=>{try{return JSON.parse(aiGet(`mot-${s}-${v}`))[k]}catch{}})();
    sheet(`<div class="row sp"><span class="ar" style="font-size:44px;line-height:1.7">${w.w}</span><button data-a="ar:${w.w}">Prononciation</button></div>${m?`<p style="font-size:19px"><b>${esc(m)}</b></p>`:`<p class="mut">Le sens du mot s'affiche après « Traduire chaque mot », dans Étudier.</p>`}${R.map(r=>`<h3 class="t-${TJ[r][2]}" style="margin-top:14px">${TJ[r][0]} <span class="mini">${TJ[r][1]}</span></h3><p style="margin:4px 0">${TJ[r][3]} ${TJ[r][4]}</p>`).join("")+(R.some(r=>/^madd/.test(r))?`<button data-a="go:madd">C'est quoi, un madd ?</button>`:"")||`<p>Pas de règle particulière dans ce mot : lettres et voyelles simples.</p>`}`)},
  ar:t=>sayAr(t),
  pr(k,d){const D=pd(d);DB.up(pk(D),o=>{const x=o[d.slice(8)]??={};x[k]?delete x[k]:x[k]=1});if(!$("#sheet").hidden)ACT.pday(d);upd()},
  pday(d){sheet(`<h3>${fd(pd(d))}</h3>${prChips(pd(d))}`)},
  guide(g,k){st.g=+g;st.gi=k?Math.max(0,gsteps(+g).findIndex(x=>x[1]===k)):0;go("guide")},g(n){st.g=+n;st.gi=0;upd()},set(k,i){st[k]=+i;render()},
  dk(k){st.dk=k;route()==="dhikr"?render():go("dhikr")},
  tap(){const n=Date.now();if(n-lastTap<90)return;lastTap=n;const x=DK.find(d=>d[0]===st.dk),k="dhikr-"+iso(new Date);DB.up(k,o=>o[x[0]]=(o[x[0]]||0)+1);const c=DB.get(k)[x[0]];$("#cnt").textContent=c;const C=2*Math.PI*92;$("#ring").setAttribute("stroke-dashoffset",C*(1-Math.min(1,c/x[5])));try{navigator.vibrate?.(c===x[5]?[60,40,60]:12)}catch{}if(c===x[5])toast(`${x[5]} fois : c'est complet.`)},
  untap(){DB.up("dhikr-"+iso(new Date),o=>o[st.dk]=Math.max(0,(o[st.dk]||0)-1));upd()},zero(){DB.up("dhikr-"+iso(new Date),o=>o[st.dk]=0);upd()},dknext(){st.dk=DK[(DK.findIndex(d=>d[0]===st.dk)+1)%DK.length][0];render()},
  say(id){sayFr(id,[epi(id).t+".",...epi(id).p,"À vivre aujourd'hui. "+(epi(id).a||"")])},sayl(id){sayFr(id,aiGet("long-"+id).split("\n").filter(Boolean))},hush:stopSay,srate(){const L=[.8,1,1.2,1.4];say.rate=L[(L.indexOf(say.rate)+1)%4];upd()},
  lu(id){DB.up("lu",o=>o[id]?delete o[id]:o[id]=iso(new Date));upd()},nom(k){DB.up("noms",o=>o[k]?delete o[k]:o[k]=1);upd()},nw(k){DB.up("naw",o=>o[k]?delete o[k]:o[k]=1);upd()},cal(d){st.cal+=+d;upd()},
  async exs(r){const E=$("#ex-"+r);E.innerHTML=`<p class="mut">Je cherche…</p>`;const o=[];for(const s of[1,112,113,114,108,103,110,111,106,105,107,99,97,95,94,93,101,102,104,109]){const X=await ayS(s);X.forEach((x,i)=>{if(o.length<6){const w=words(x).find(q=>q.r.includes(r));if(w)o.push([s,i+1,x,w])}});if(o.length>5)break}
    if(!o.length)for(const s of[2,36,67]){const X=await ayS(s);X.forEach((x,i)=>{if(o.length<6){const w=words(x).find(q=>q.r.includes(r));if(w)o.push([s,i+1,x,w])}});if(o.length>5)break}
    E.innerHTML=o.map(([s,v,x,w])=>`<div class="row sp" style="border-top:1px solid var(--line);padding:6px 0"><span class="s">${sName(s)} ${s}:${v}</span><span class="ar" style="font-size:28px;line-height:1.9">${w.w}</span>${aud(s,v)?`<button data-a="play1:${s}:${v}">Écouter le verset</button>`:""}</div>`).join("")||"<p>Pas d'exemple dans les sourates courtes.</p>"},
  /* demandes à l'IA */
  askq(){const q=$("#qq").value.trim();if(!q)return toast("Écris d'abord ta question.");st.qq=q;ask("question",`Question : """${q}"""\nRéponds en 250 mots maximum. Cite tes sources (verset avec numéro, recueil de hadith, site de référence). Si la question demande un avis personnel, explique les positions connues et renvoie vers un imam.`,{web:true,keep:false})},
  long(id){const e=epi(id);ask("long-"+id,`Écris la version longue (900 à 1100 mots) d'un épisode audio pour débutant intitulé « ${e.t} ». Pars de cette base et garde les mêmes faits :\n${e.p.join("\n")}\n\nAjoute du contexte, des détails établis, et distingue ce qui vient du Coran, d'un hadith authentique ou d'un récit traditionnel. Style oral, agréable à écouter.`,{web:true})},
  async mot(){const s=st.s,[a,b0]=rng(),b=Math.min(b0,a+st.more-1);for(let v=a;v<=b;v++){const k=`mot-${s}-${v}`;if(MOTS[`${s}:${v}`]||aiGet(k))continue;const x=await ay(s,v),W=tokens(x.a);
    await ask(k,`Traduis chaque mot de ce verset (${s}:${v}) en français, dans son sens ici. Traduction du verset : ${x.f}\nMots :\n${W.map((w,i)=>i+1+". "+w).join("\n")}\nRéponds uniquement avec un tableau JSON de ${W.length} chaînes courtes, dans le même ordre, une par mot.`,{json:true});if(AI[k]?.err)break}},
  async sav(){const s=st.s,[a,b0]=rng(),b=Math.min(b0,a+19),X=await ayS(s,a,b),T=await Promise.all(X.map((_,i)=>tafs(s,a+i)));let ik=[...new Set(T.map(t=>t.ik).filter(Boolean))],n="";const sa=[...new Set(T.map(t=>t.sa).filter(Boolean))];
    if(!ik.length)for(let q=a-1;q>=Math.max(1,a-12);q--){const u=await tafs(s,q);if(u.ik){ik=[u.ik];n=` (commentaire groupé, placé au verset ${q})`;break}}
    const C=(L,m)=>L.map((t,i)=>t.slice(0,Math.max(700,Math.floor(m/L.length)))).join("\n---\n");
    ask(savK(),`Sourate ${sName(s)}, ${lab()}.\n${X.map((x,i)=>`${a+i}. ${x.a} = ${x.f}`).join("\n")}\n\nCommentaire arabe d'As-Saadi : """${C(sa,a===b?2600:9000)}"""\n\nExtraits du commentaire arabe d'Ibn Kathir${n} : """${C(ik,a===b?2600:7000)}"""\n\nTraduis ces deux commentaires en français clair, pour quelqu'un qui ne lit pas l'arabe. Sois fidèle : n'ajoute rien, et ne condense que les chaînes de transmetteurs et les répétitions. Deux titres : « ## As-Saadi » et « ## Ibn Kathir ». ${a===b?"Ne garde que ce qui concerne CE verset.":"Écris un texte suivi pour tout le passage, en indiquant les numéros de versets entre parenthèses."} N'écris aucun mot en lettres arabes ; pour un terme important, donne la phonétique et sa traduction. Si un texte est vide ou coupé, dis-le en une phrase.`)},
  async vie(){const s=st.s,[a,b0]=rng(),b=Math.min(b0,a+19),X=await ayS(s,a,b);ask(vieK(),`Sourate ${sName(s)}, ${lab()} :\n${X.map((x,i)=>`${a+i}. ${x.f} (Tafsir Al-Mukhtasar : ${x.m.slice(0,500)})`).join("\n")}\n\nUne personne débutante doit répondre par écrit à quatre petites questions et ne sait pas quoi mettre. Donne pour chacune deux exemples de réponse très courts, à la première personne, simples et réalistes, fidèles au tafsir. Quatre titres exactement : « ## En une phrase », « ## Dans ma vie », « ## Ce que je fais cette semaine », « ## Ma demande à Allah ». 170 mots maximum.`)},
  fix(){const k=rk(),R=REC.res[k];ask("fix-"+k.replace(/:/g,"-"),`Une personne débutante a récité ${sName(st.s)}, ${lab()}. Une reconnaissance vocale automatique (qui peut se tromper et n'entend pas les voyelles courtes ni le tajwid) a donné :\n${R.words.filter(w=>w.st!=="ok").slice(0,15).map(w=>`- attendu « ${w.w} » (verset ${w.v}) ; entendu « ${w.h||"rien"} »`).join("\n")}\n\nPour chaque mot : ce qui a pu se passer, comment placer la langue, la gorge ou les lèvres, et un mini-exercice de répétition en syllabes écrites en phonétique française. Termine par l'ordre dans lequel travailler. Précise quand l'erreur peut venir de la machine. 300 mots maximum.`,{keep:false})},
  async nwx(i){const H=await cacheF.naw,h=H[i-1];ask("naw-"+i,`Hadith n° ${i} du recueil de Nawawi : """${h.f}"""\n\nExplique-le à un débutant : le contexte, le sens des mots importants (avec le terme arabe et sa traduction), ce que les savants en retiennent en général, et une application concrète. 250 mots maximum.`)}
};
document.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b||b.disabled)return;
  if(b.closest("summary"))e.preventDefault();
  const[k,...a]=b.dataset.a.split(":");ACT[k]?.(...a,b)});
document.addEventListener("keydown",e=>{if(e.key==="Escape")$("#sheet").hidden=true});
// Champs enregistrés pendant la frappe
document.addEventListener("input",e=>{const i=e.target.id,x=e.target.value;let m;
  if(i==="vq")chercheV(x);else if(i==="prenom")setPref("prenom",x);else if(i==="repere")setPref("repere",x);else if(i==="cdt")st.cdt=x;else if(m=i.match(/^rep-(.+)$/))DB.up("carnet",o=>o[m[1]].r=x);else if(m=i.match(/^dem-(.+)$/))DB.up("carnet",o=>o[m[1]].t=x);else if(i==="dmoi")st.dm=x;
  else if(i==="find"){st.find=x;if(x)$("#list").innerHTML=VIEW._sl(filtS());else render(true).then(()=>$("#find")?.focus())}
  else if(i==="lx"){st.lx=x;$("#lxl").innerHTML=lex(x.toLowerCase())}
  else if(i==="qq")st.qq=x;
  else if(m=i.match(/^note-ep-(.+)$/))DB.up("notes-ep",o=>o[m[1]]=x);
  else if(m=i.match(/^n([svadn])-(\d+)-(\d+(?:-\d+)?)$/))DB.up("n-"+m[2],o=>(o[m[3]]??={})[m[1]]=x)});
document.addEventListener("change",e=>{const i=e.target.id,x=e.target.value,r=()=>{e.target.blur();upd()};
  if(i==="meth"||i==="asr"){setPref(i,x);r()}
  else if(/^adj-/.test(i)){const n=parseInt(x)||0;setPref("adj",{...pref("adj",{}),[i.slice(4)]:Math.max(-60,Math.min(60,n))});r()}
  
});
let rw=innerWidth;addEventListener("resize",()=>{if(innerWidth!==rw){rw=innerWidth;if(route()==="accueil")upd()}});
setInterval(()=>{if(["accueil","priere"].includes(route())&&!busy()&&$("#sheet").hidden)upd()},60000);
st.s=pref("ls",112);

