"use strict";
/* ---------- Ordre des sourates : des plus faciles aux plus longues, le même partout ---------- */
const ORD=[1,112,108,103,110,113,114,111,106,105,109,107];
const APRES=[104,102,97,95,94,93,99,101,100,98,96,92,91,90,87,86,85,89,88,84,83,82,81,80,79,78,67,36,55,56,32,18];
const LETG=[["ا ل ه ب ك ر","Allahu akbar"],["س م ن ح د","al-hamdu lillah, subhana"],["ع ي ت ذ","a'udhu, na'budu, iyyaka"],["ق ص ط","as-sirata l-mustaqim"],["غ ض ظ","ghayri l-maghdub, al-'Azim"],["ش ف ج ز","ash-shaytan, ghfir li"],["و خ ث ء","wa, Al-Kawthar, khalaq"]];
const XS={lam_shamsiyyah:1,madd_2:1,madd_246:1,madd_6:1,hamzat_wasl:1,qalqalah:112,madd_munfasil:108,ghunnah:103,madd_muttasil:110,ikhfa:113,idghaam_ghunnah:111,idghaam_shafawi:106,silent:106,ikhfa_shafawi:105,idghaam_no_ghunnah:107,iqlab:104};

/* ---------- Tous les textes à savoir par cœur ---------- */
const DN={takbir:["Le takbir","Pour ouvrir la prière et changer de geste"],ouverture:["L'invocation d'ouverture","Debout, juste après le premier takbir"],refuge:["La demande de protection","Juste avant Al-Fatiha"],ruku:["Les mots de l'inclinaison","Penchée, 3 fois"],sami:["Les mots du redressement","En te relevant de l'inclinaison"],sujud:["Les mots de la prosternation","Front au sol, 3 fois"],jalsa:["Les mots de l'assise","Assise entre les deux prosternations"],tashahhud:["Le tashahhud","Assise, à la 2e rak'a et à la dernière"],salat:["La prière sur le Prophète ﷺ","Dernière assise, après le tashahhud"],salam:["Le salut final","Pour terminer, à droite puis à gauche"],qunut:["Le qunut","Debout, dans la dernière rak'a du witr"]};
const DKN={ist:["Demander pardon","Dès que la prière est finie, 3 fois"],salam:["La paix","Après la prière, après « Astaghfiru Llah »"],cent:["Compléter la centaine","Après les 33 subhanallah, hamdulillah, allahu akbar"],hawl:["La force vient de Lui","Quand quelque chose te dépasse"],bih:["Subhana Llahi wa bihamdih","100 fois dans la journée, d'un coup ou non"],sayyid:["La plus belle demande de pardon","Une fois le matin, une fois le soir"],bismi:["La protection du jour","3 fois le matin, 3 fois le soir"],dorm:["Au coucher","Dans ton lit, sur le côté droit"],rev:["Au réveil","Dès que tu ouvres les yeux"],mang:["Avant de manger","Avant la première bouchée"],sort:["En sortant de chez toi","Sur le pas de la porte"],wce:["En entrant aux toilettes","Avant d'entrer, du pied gauche"],wcs:["En sortant des toilettes","Une fois dehors, du pied droit"],voy:["En voyage","Une fois installée dans le véhicule"],ift:["À la rupture du jeûne","Après ta première gorgée"]};
function txt(key){const[k,r]=key.split(".");let o;
  if(DN[k])o={t:DN[k][0],q:DN[k][1],ch:k==="qunut"?CHK.qunut:CHK[k]||[DUA[k]],src:"Prière"};
  else if(/^pr-/.test(k)){const p=PRD.find(x=>x[0]===k);o={t:p[2],q:p[3],ch:p[4],src:p[5]}}
  else if(/^dk-/.test(k)){const d=DK.find(x=>x[0]===k.slice(3)),n=DKN[d[0]];o={t:n[0],q:n[1],ch:[[d[2],d[3],d[4]]],src:d[6]}}
  else{const d=DOUA.find(x=>x[0]===k.slice(2));o={t:d[2],q:d[3],ch:d[5],src:d[6]}}
  if(r){const[a,b]=r.split("-").map(Number);o.n=o.ch.length;o.ch=o.ch.slice(a,b);o.part=a===0?"première partie":b>=o.n?"dernière partie":"suite"}
  o.k=k;return o}
const sait=k=>!!DB.get("par")[k]?.n;
const sue=s=>sDone(s)===SUR[s-1][3];

/* ---------- Le parcours ---------- */
const PH=[["Comprendre et prononcer","Tu découvres l'islam, les lettres, et tes premiers mots de prière.",["e:mots e:shahada l:1 h:takbir","e:piliers l:2 h:ruku h:sujud p:foi.0","e:allah e:tahara w l:3 h:sami","e:noms5 w l:4 h:jalsa h:dk-wce a:siwak","e:tajwidintro l:5 h:refuge e:horaires h:d-pluie q"]],
["Al-Fatiha, le cœur de la prière","Tu apprends la sourate que l'on récite dans chaque rak'a.",["s:1:1-2 x:lam_shamsiyyah l:6 e:conditions","s:1:3-5 x:madd_2 l:7 h:dk-mang a:manger","s:1:6-7 x:madd_6 e:annule h:d-wudufin","r:1 x:madd_246 e:adhan h:d-adhan q"]],
["Ma première prière","Tu assembles tout : les gestes, les mots et tes premières sourates.",["s:112:1-4 x:qalqalah h:salam g:2","h:tashahhud.0-2 r:112 p:coran.0.0 e:invalide","h:tashahhud.2-5 g:2 x:hamzat_wasl","h:tashahhud s:108:1-3 x:madd_munfasil p:coran.0.1","h:salat.0-2 e:statuts g:2 h:dk-dorm a:dormir","h:salat.2-4 s:103:1-3 x:ghunnah h:dk-rev","h:salat h:ouverture.0-2 g:2 e:foi6","h:ouverture s:110:1-3 x:madd_muttasil q"]],
["Toutes mes prières, avec leurs douas","Tu passes à 3 et 4 rak'at, et tu places tes demandes au bon moment.",["g:4 e:rawatib a:rf t:facultatives","t:placer h:pr-ruku s:113:1-5 x:ikhfa","h:dk-ist h:dk-salam g:3 a:dhikr e:doua","h:pr-sujud s:114:1-6 e:jumua a:kahf","h:pr-itidal h:pr-jalsa g:2 h:d-tout","h:pr-refuge s:111:1-5 x:idghaam_ghunnah","h:pr-zalamtu e:mosquee h:d-mosquee g:2","h:pr-aide g:4 e:voyage h:dk-voy q","h:qunut.0-3 t:f-witr e:femmes a:witr","h:qunut t:seule g:2 q"]]];
const COR={jumua:"a:salven",ghusl:"h:dk-wcs",sawm:"h:dk-ift a:lunjeu",jeune2:"a:blancs",famille:"h:d-parents",mariage:"h:d-famille",argent:"h:d-dette",funerailles:"h:d-deuil h:d-cimetiere",tawba:"h:d-pardon a:istighfar",adam:"h:dk-sayyid",musa:"h:d-difficile h:d-besoin",ayyub:"h:d-peur",zakariya:"h:d-enfant",yusuf:"h:d-souci",ibrahim:"h:d-confiance",nuitsfortes:"h:d-efface",calendrier:"h:d-lune",akhlaq:"h:d-colere h:d-service a:sourire",etudier:"h:d-savoir",coran:"a:page",qadar:"h:d-choix",dawud:"h:d-merci",halal:"h:d-invite",sunna:"h:dk-sort a:salam",kabair:"h:d-coeur",anges:"h:d-protege",nuh:"h:d-apluie h:d-troppluie",hudsalih:"h:d-vent h:d-tonnerre",idees:"h:d-assemblee",hajj:"h:dk-bih",zakat:"h:d-habit",prophetes:"h:dk-hawl",barzakh:"h:d-malade h:d-guerir",mecque:"h:dk-bismi",noms1:"h:dk-cent",lut:"h:d-eternue",jugement:"h:d-cauchemar"};
const EM=t=>{const[k,a,b]=t.split(":");return k==="h"?2+txt(a).ch.length:{e:4,l:5,w:5,x:5,s:8,r:5,g:+a>2?10:8,p:/\.\d$/.test(a)&&/^coran/.test(a)?3:10,q:3,a:1,n:2,t:4}[k]||3};
const PARC=(()=>{const P=[];PH.forEach((p,i)=>p[2].forEach(s=>P.push([i,s.split(" ")])));
  const U=new Set(P.flatMap(x=>x[1])),L=PAS.flatMap(c=>c[2]).filter(x=>typeof x==="string"&&!U.has("e:"+x)).map(x=>"e:"+x),S=[],D=[];
  for(const s of[...ORD.slice(8),"k",...APRES]){if(s==="k"){S.push("s:2:255-255","r2:2:255");continue}const n=SUR[s-1][3];if(n<=5){S.push(`s:${s}:1-${n}`);continue}const c=Math.ceil(n/5),m=Math.ceil(n/c);for(let a=1;a<=n;a+=m)S.push(`s:${s}:${a}-${Math.min(n,a+m-1)}`);if(n<=11)S.push("r:"+s)}
  const X={106:["x:idghaam_shafawi"],105:["x:ikhfa_shafawi"],107:["x:idghaam_no_ghunnah","x:silent"],104:["x:iqlab"]},pn={};let nn=0;
  for(let i=0;i<S.length;i++){const T=[S[i]],e=L[i],s=+S[i].split(":")[1];if(e)T.push(e);const add=t=>{if(t&&!U.has(t)&&T.reduce((a,x)=>a+EM(x),0)+EM(t)<=25){T.push(t);U.add(t);return true}};
    if(e)(COR[e.slice(2)]||"").split(" ").filter(Boolean).forEach(t=>D.push(t));for(let j=0,c=0;j<D.length&&c<2;)if(add(D[j])){D.splice(j,1);c++}else j++;
    if(X[s]?.length&&add(X[s][0]))X[s].shift();if(nn<33&&add("n:"+nn))nn++;
    if(i%5===4)add("q:"+i);else if(i%5===2)add("g:"+(i%2?4:2)+":"+i);else if(i%2===0&&e){const r=epi(e.slice(2)).r;if(POD[r]){pn[r]=(pn[r]??-1)+1;add(`p:${r}.${pn[r]%POD[r].length}:${i}`)}}
    P.push([4,T])}
  return P})();
PH.push(["Grandir et réviser","Tu connais ta prière. Tu continues avec de nouvelles sourates, des douas et des leçons.",[]]);

const qd=(a,b)=>`${a===b?`verset ${a}`:`versets ${a} à ${b}`}`;
function tache(t){const[k,a,b]=t.split(":"),m=EM(t);let o={m};
  if(k==="e")o={...o,t:epi(a).t,s:"Leçon à écouter ou à lire",a:"go:e-"+a,d:!!DB.get("lu")[a]};
  if(k==="l")o={...o,t:`Prononcer ${LETG[a-1][0].split(" ").length} lettres`,s:`Tu les entends dans « ${LETG[a-1][1]} »`,a:"go:let-"+a};
  if(k==="w")o={...o,t:"Faire les ablutions, geste par geste",s:"On se purifie avant de prier",a:"go:wudu"};
  if(k==="x")o={...o,t:"Tajwid : "+TJ[a][0].replace(/ \(.*/,"").toLowerCase(),s:`Pour bien réciter ${sName(XS[a])}`,a:"go:taj-"+a};
  if(k==="h"){const x=txt(a);o={...o,t:"Par cœur : "+x.t.replace(/^./,c=>c.toLowerCase())+(x.part?`, ${x.part}`:""),s:x.q,a:"go:h-"+a,d:sait(x.k)||sait(a)}}
  if(k==="s"){const[p,q]=b.split("-").map(Number),n=SUR[a-1][3];o={...o,t:+a===2?"Apprendre Ayat al-Kursi":`Apprendre ${sName(a)}${q-p+1===n?"":", "+qd(p,q)}`,s:+a===1?"Tu la récites dans chaque rak'a":+a===2?"À réciter après chaque prière et au coucher":ORD.includes(+a)?"Pour la réciter après Al-Fatiha":"Une sourate de plus pour tes prières",a:`lot:${a}:${p}:${q}`,d:Array.from({length:q-p+1},(_,i)=>hv()[`${a}:${p+i}`]?.n).every(Boolean)}}
  if(k==="r")o={...o,t:`Réciter ${sName(a)} et te faire corriger`,s:"Pour l'ancrer avant de la dire en prière",a:`open:${a}:1:reciter`};
  if(k==="r2")o={...o,t:"Réciter Ayat al-Kursi et te faire corriger",s:"Pour l'ancrer dans ta mémoire",a:"open:2:255:reciter",m:5};
  if(k==="g")o={...o,t:`Faire une prière de ${a} rak'at`,s:{2:"Avec ce que tu as déjà appris",3:"Comme Maghrib",4:"Comme Dhuhr, 'Asr et 'Isha"}[a],a:`guide:${a}:`};
  if(k==="q")o={...o,t:"Un petit quiz",s:"Sur tes leçons et tes sourates",a:"quiz:surprise"};
  if(k==="n"){const L=NOMS.slice(a*3,a*3+3);o={...o,t:"Trois noms d'Allah",s:L.map(x=>x[0]).join(", "),a:"trois:"+a,d:L.every((_,i)=>DB.get("noms")[a*3+i+1])}}
  if(k==="a"){const x=SUN.find(x=>x[0]===a);o={...o,t:"Adopter une sunna : "+x[2].replace(/^./,c=>c.toLowerCase()),s:"Elle s'ajoutera à tes journées si tu la coches",a:"go:sunna",d:!!son()[a]}}
  if(k==="t")o={...o,...{placer:{t:"Où mettre mes douas dans la prière",s:"Le bon moment, geste par geste"},facultatives:{t:"Découvrir les prières facultatives",s:"Tahajjud, witr, duha…"},"f-witr":{t:"Le witr, pas à pas",s:"La prière qui ferme la soirée"},seule:{t:"Voir ce que je sais déjà",s:"Ta prière, morceau par morceau"}}[a],a:"go:"+a};
  if(k==="p"){const[r,i,j]=a.split("."),p=POD[r][i],e=j!=null?p[4][j]:null;o={...o,t:"Podcast : "+(e?e[0]:p[0]),s:e?"Son explication en 2 ou 3 minutes, sur Spotify":"Environ 10 minutes sur Spotify. Arrête-toi quand tu veux.",a:`pod:${r}:${i}:${j??""}`}}
  o.id=t;return o}

// État : {i: étape, t: tâches cochées, f: jour où l'étape a été finie}
function prog(){const o=DB.get("prgm");let i=o.i||0,t=o.t||{},f=o.f||"";const neuf=o.i==null||(f&&f<iso(today()));if(f&&f<iso(today())){i++;t={};f=""}
  if(neuf)while(i<PARC.length-1&&PARC[i][1].every(x=>tache(x).d))i++;
  i=Math.min(i,PARC.length-1);const T=PARC[i][1].map(x=>{const y=tache(x);y.d=!!(y.d||t[x]);return y});
  const R=revs(),rf=o.r===iso(today());if(R.length||rf)T.unshift({id:"rev",t:"Réviser ce que tu as appris",s:R.length?R.map(x=>x.t).join(", "):"C'est fait pour aujourd'hui",m:5,a:"revoir",d:rf||!R.length});
  return{i,t,f,T,p:PARC[i][0],ok:T.every(x=>x.d)}}
function sync(){const p=prog();if(p.ok&&!p.f)DB.up("prgm",o=>{o.i=p.i;o.t=p.t;o.f=iso(today())});return p}
function coche(id,v=true){const p=prog();DB.up("prgm",o=>{o.i=p.i;o.t={...p.t};o.f=v?p.f:"";if(id==="rev")o.r=v?iso(today()):"";else if(v)o.t[id]=1;else delete o.t[id]})}
const revs=()=>{const o={};for(const k of due()){const[s,v]=k.split(":");(o[s]??=[]).push(+v)}const A=Object.entries(o).map(([s,v])=>({s:+s,v,t:sName(s)})),B=Object.entries(DB.get("par")).filter(([k,x])=>x?.n&&!k.includes(".")&&x.n<=iso(today())).map(([k])=>({h:k,t:txt(k).t}));const R=[];while((A.length||B.length)&&R.length<4){if(A.length)R.push(A.shift());if(B.length&&R.length<4)R.push(B.shift())}return R};

/* ---------- Les sunnas ---------- */
const numH=d=>{const p=Object.fromEntries(new Intl.DateTimeFormat("en-u-ca-islamic-umalqura",{day:"numeric",month:"numeric"}).formatToParts(d).map(x=>[x.type,+x.value]));return[p.month,p.day]};
const ctxJ=d=>{const[m,j]=numH(d);return{w:d.getDay(),m,j}};
const jOK=c=>c.m!==9&&!(c.m===10&&c.j===1)&&!(c.m===12&&c.j>9&&c.j<14);
const TJR=()=>true,VEN=c=>c.w===5;
// [clé, groupe, titre, comment, source, quand, lien, 1 = suspendue pendant les règles, 1 = jeûne]
const SUN=[
["siwak","Chaque jour","Me brosser les dents avant de prier","Avec un siwak (petit bâton de bois) ou une brosse à dents, surtout avant la prière et au réveil.","al-Bukhari et Muslim",TJR],
["manger","Chaque jour","Dire « Bismillah » et manger de la main droite","Commence par le nom d'Allah, mange ce qui est devant toi, et dis « Al-hamdu lillah » à la fin.","al-Bukhari et Muslim",TJR,"go:h-dk-mang"],
["salam","Chaque jour","Saluer la première","Dis « As-salamu 'alaykum » aux musulmans que tu croises et en rentrant chez toi.","Muslim",TJR],
["sourire","Chaque jour","Offrir un sourire ou un service","« Ton sourire à ton frère est une aumône. » Un geste gentil par jour suffit.","at-Tirmidhi",TJR],
["rf","Chaque jour","Prier 2 rak'at avant Fajr","Courtes, juste après l'adhan et avant la prière obligatoire.","Muslim",TJR,"fac:rawatib",1],
["raw","Chaque jour","Prier les 12 rak'at autour des cinq prières","2 avant Fajr, 4 avant Dhuhr et 2 après, 2 après Maghrib, 2 après 'Isha.","Muslim",TJR,"fac:rawatib",1],
["duha","Chaque jour","Prier la duha","2 rak'at en milieu de matinée.","Muslim",TJR,"fac:duha",1],
["witr","Chaque jour","Finir la soirée par le witr","1 ou 3 rak'at après 'Isha.","al-Bukhari et Muslim",TJR,"fac:witr",1],
["tahajjud","Chaque jour","Me lever pour le tahajjud","2 rak'at avant l'aube, même courtes.","al-Bukhari et Muslim",TJR,"fac:tahajjud",1],
["dhikr","Chaque jour","Faire le dhikr après chaque prière","33 « Subhana Llah », 33 « Al-hamdu lillah », 33 « Allahu akbar ».","Muslim",TJR,"dk:ist",1],
["istighfar","Chaque jour","Demander pardon 100 fois","« Astaghfiru Llah », d'un coup ou dans la journée.","Muslim",TJR,"dk:ist"],
["matsoir","Chaque jour","Dire les invocations du matin et du soir","Après Fajr et après 'Asr. Commence par une seule.","Abu Dawud et at-Tirmidhi",TJR,"dk:bismi"],
["dormir","Chaque jour","Dormir sur le côté droit, avec mes ablutions","Fais tes ablutions, allonge-toi à droite et dis l'invocation du coucher.","al-Bukhari et Muslim",TJR,"go:h-dk-dorm"],
["page","Chaque jour","Lire ou écouter une page du Coran","Peu, mais chaque jour : c'est ce qu'Allah aime le plus.","al-Bukhari et Muslim",TJR,"go:coran"],
["lunjeu","Chaque semaine","Jeûner le lundi et le jeudi","Les œuvres sont présentées à Allah ces deux jours. Tu peux n'en choisir qu'un.","at-Tirmidhi",c=>(c.w===1||c.w===4)&&jOK(c),"go:e-sawm",1,1],
["ghuslven","Chaque semaine","Me laver et bien m'habiller le vendredi","Avant la prière de Jumu'a, ou simplement pour honorer ce jour.","al-Bukhari et Muslim",VEN,"go:e-jumua"],
["kahf","Chaque semaine","Lire sourate Al-Kahf le vendredi","En entier, ou en l'écoutant. Du jeudi soir au vendredi au coucher du soleil.","al-Hakim, degré discuté entre savants",VEN,"open:18:1:lire"],
["salven","Chaque semaine","Prier beaucoup sur le Prophète ﷺ le vendredi","« Allahumma salli 'ala Muhammad », autant que tu veux.","Abu Dawud",VEN,"dk:salw"],
["heureven","Chaque semaine","Faire mes douas à la fin du vendredi","Dans l'heure avant Maghrib : on y cherche le moment où l'invocation est exaucée.","Abu Dawud",VEN,"go:doua-pas"],
["blancs","Chaque mois","Jeûner les jours blancs","Les 13, 14 et 15 du mois lunaire, quand la lune est pleine.","Abu Dawud et an-Nasa'i",c=>c.j>12&&c.j<16&&jOK(c),"go:calendrier",1,1],
["shawwal","Chaque année","Jeûner 6 jours après Ramadan","Pendant le mois de shawwal, à la suite ou séparés.","Muslim",c=>c.m===10&&c.j>1,"go:e-nuitsfortes",1,1],
["arafa","Chaque année","Jeûner le jour de 'Arafat","Le 9 dhul-hijja, si tu n'es pas au hajj.","Muslim",c=>c.m===12&&c.j===9,"go:e-nuitsfortes",1,1],
["achoura","Chaque année","Jeûner Achoura","Le 10 muharram, avec le 9 si possible.","Muslim",c=>c.m===1&&(c.j===9||c.j===10),"go:e-nuitsfortes",1,1],
["chaban","Chaque année","Jeûner un peu plus en cha'ban","Le mois juste avant Ramadan. Choisis quelques jours, pas les tout derniers.","al-Bukhari et Muslim",c=>c.m===8&&c.j<28&&c.w===1,"go:e-nuitsfortes",1,1]];
const son=()=>({blancs:1,...DB.get("sunna").on});
const suj=()=>DB.get("sunna").j?.[iso(today())]||{};
const pause=()=>!!pref("pause");
const duJour=(d=today())=>{const c=ctxJ(d),o=son();let L=SUN.filter(x=>o[x[0]]&&x[5](c)&&!(pause()&&x[7]));const F=L.filter(x=>x[8]);return F.length>1?L.filter(x=>!x[8]||x===F.at(-1)):L};
const proch=x=>{for(let i=0;i<60;i++)if(x[5](ctxJ(add(today(),i))))return i;return null};
const dansJ=i=>i==null?"":i===0?"aujourd'hui":i===1?"demain":`dans ${i} jours`;

/* ---------- Accueil ---------- */
const FACJ=()=>{const T=pTimes(),[a]=nuit();return[["rf","Avant Fajr",hm(T.fajr[0]),"rawatib"],["duha","Duha",hm(new Date(+T.lever+12e5)),"duha"],["witr","Witr",hm(T.isha[0]),"witr"],["taha","Tahajjud",hm(a),"tahajjud"]]};
function cartePrieres(){const m=today(),n=new Date,T=pTimes(),o=pdone(m),[nk,nl,nt]=nextP(),cur=PN.find(([k])=>n>=T[k][0]&&n<T[k][1]);
  if(pause())return`<section class="box"><div class="row sp"><h2 style="margin:0">Pause de prière</h2><button data-a="pause">Reprendre</button></div><p style="margin:8px 0 0">Tu n'as rien à rattraper pour les prières. Tu peux faire du dhikr, des douas, écouter le Coran et suivre tes leçons.</p></section>`;
  const col=(k,l,h,a,c)=>`<div class="${c?"now":""}"><button class="pt" data-a="${a}"><b>${l}</b><span>${h}</span></button><button class="pc" role="checkbox" aria-checked="${!!o[k]}" aria-label="${l} faite" data-a="pr:${k}:${iso(m)}"><i>${o[k]?"✓":""}</i></button></div>`;
  return`<section aria-label="Mes prières"><div class="hp"><div class="nxt"><div><span>${cur?"C'est l'heure de":"Prochaine prière"}</span><b>${cur?cur[1]:nl}</b></div><div style="text-align:right"><span>${cur?"jusqu'à":"dans "+left(nt)}</span><div class="h">${hm(cur?T[cur[0]][1]:nt)}</div></div></div>
  <div class="pg">${PN.map(([k,l])=>col(k,l,hm(T[k][0]),"voirpr:"+k,cur?.[0]===k)).join("")}</div></div>
  <div class="pf"><h3>Facultatives, si tu veux</h3><div class="pg f">${FACJ().map(([k,l,h,f])=>col(k,l,h,"fac:"+f)).join("")}</div><button class="l vl" data-a="go:reglages">Horaires de ${esc(lieu()[0])}, changer</button></div></section>`}
const ligne=(x,i,on)=>`<div class="tk ${x.d?"ok":""}"><button class="chk" role="checkbox" aria-checked="${x.d}" aria-label="Fait : ${esc(x.t)}" data-a="tcoche:${i}"><i>${x.d?"✓":""}</i></button><button class="tb" data-a="tache:${i}"><span><b>${esc(x.t)}</b><span class="s mut">${esc(x.s)}</span></span><span class="s mut">${x.m} min</span></button></div>`;
const EVC=["pluie","vent","tonnerre","adhan","colere","souci","difficile","malade"],EVN=["Il pleut","Il y a du vent","Il y a de l'orage","L'adhan se termine","Je suis en colère","Je suis triste","J'ai un examen","J'ai mal"];
const PIECES=()=>[["takbir"],["ouverture"],["refuge"],[1],["ruku"],["sami"],["sujud"],["jalsa"],["sourate"],["tashahhud"],["salat"],["salam"]].map(([k])=>k===1?["Al-Fatiha","À chaque rak'a",sue(1),"open:1:1:memo"]:k==="sourate"?["Une première sourate","Après Al-Fatiha, dans les 2 premières rak'at",ORD.slice(1).some(sue)||MAIT().some(s=>s>1),"open:112:1:memo"]:[DN[k][0],DN[k][1],sait(k),"go:h-"+k]);
Object.assign(VIEW,{
async accueil(){st.tk=null;const p=prog(),nm=pref("prenom","").trim(),D=duJour(),J=suj(),R=p.T.filter(x=>!x.d).reduce((a,x)=>a+x.m,0),dem=pause()?null:duJour(add(today(),1)).find(x=>x[8]),P=PIECES(),k=P.filter(x=>x[2]).length;
  const r=VJ[dif(today(),new Date(2026,0,1))%VJ.length],[s,v]=r.split(":").map(Number),x=await ay(s,v);
  return["Mon chemin",`<div class="row sp" style="margin:14px 2px 22px;flex-wrap:nowrap"><h1 style="overflow-wrap:anywhere">Salam${nm?" "+esc(nm):""}</h1><button class="l" style="flex:none" data-a="go:reglages">Réglages</button></div>${typeof astuce==="function"?astuce():""}${cartePrieres()}
  <div class="tit"><h2>Aujourd'hui</h2>${p.ok?"":`<span class="mut">${R} min</span>`}</div>${p.ok?`<div class="box"><h3>C'est tout pour aujourd'hui</h3><p style="margin-top:6px">Tu as fini ton programme. Demain, la suite t'attendra ici.</p><button data-a="encore">J'ai encore envie d'apprendre</button></div>`:""}
  <div>${p.T.map(ligne).join("")}</div>${p.ok?"":`<button class="p" style="width:100%;margin-top:16px" data-a="demarrer">${p.T.some(x=>x.d)?"Continuer":"Commencer"}</button>`}
  <h2>Mes sunnas du jour</h2>${D.length?D.map(x=>`<div class="tk ${J[x[0]]?"ok":""}"><button class="chk" role="checkbox" aria-checked="${!!J[x[0]]}" aria-label="Fait : ${esc(x[2])}" data-a="sfait:${x[0]}"><i>${J[x[0]]?"✓":""}</i></button><button class="tb" data-a="sinfo:${x[0]}"><span><b>${x[8]?"Jeûner aujourd'hui":esc(x[2])}</b><span class="s mut">${x[8]?`${x[0]==="blancs"?"C'est un jour blanc. ":""}Tu romps ton jeûne à ${hm(times().maghrib)}`:esc(x[3].split(". ")[0].replace(/\.$/,""))}</span></span></button></div>`).join(""):`<p>Choisis les sunnas que tu veux faire : elles viendront s'ajouter ici le bon jour.</p>`}
  ${dem?`<div class="box"><b>Demain, tu peux jeûner</b><p style="margin-top:4px">${dem[0]==="blancs"?"C'est un des jours blancs. ":""}Aie l'intention ce soir et mange avant ${hm(times(add(today(),1)).fajr)}.</p></div>`:""}<p style="margin-top:12px"><button data-a="go:sunna">Choisir mes sunnas</button></p>
  <h2>Il se passe quelque chose ?</h2><div class="scr">${EVC.map((e,i)=>`<button class="pill" data-a="dou:${e}">${EVN[i]}</button>`).join("")}<button class="pill" data-a="go:douas">Autre chose</button></div>
  <h2>Mon but : prier toute seule</h2><button class="box but" data-a="go:seule"><span class="bar"><i style="width:${k/P.length*100}%"></i></span><span><b>${k} sur ${P.length}</b> morceaux de la prière connus par cœur</span></button>
  <h2>Raccourcis</h2><div class="apps"><button data-a="go:sunna"><i style="background:#2c8a57"><svg viewBox="0 0 24 24" aria-hidden="true">${HI2.sunna}</svg></i>Sunnas</button><button data-a="go:tajwid"><i style="background:#d0601c"><svg viewBox="0 0 24 24" aria-hidden="true">${IC.taj}</svg></i>Tajwid</button><button data-a="go:dhikr"><i style="background:#1f7fae"><svg viewBox="0 0 24 24" aria-hidden="true">${IC.dk}</svg></i>Dhikr</button><button data-a="go:quizz"><i style="background:#7a4fd0"><svg viewBox="0 0 24 24" aria-hidden="true">${HI2.quiz}</svg></i>Quiz</button><button data-a="go:carnet"><i style="background:#d42a67"><svg viewBox="0 0 24 24" aria-hidden="true">${HI2.carnet}</svg></i>Carnet</button><button data-a="go:podcasts"><i style="background:#17858c"><svg viewBox="0 0 24 24" aria-hidden="true">${IC.pod}</svg></i>Podcasts</button><button data-a="go:calendrier"><i style="background:#44508f"><svg viewBox="0 0 24 24" aria-hidden="true">${HI2.cal}</svg></i>Jours blancs</button><button data-a="go:notes"><i style="background:#a8720a"><svg viewBox="0 0 24 24" aria-hidden="true">${IC.note}</svg></i>Mes notes</button></div>
  <h2>Un verset pour toi</h2><div class="box"><p class="ar" style="margin:0;max-width:none;text-align:center">${arH(x,s,v,{color:false})}</p><p style="font-size:19px;text-align:center;max-width:none">${esc(x.f)}</p><p style="text-align:center;max-width:none"><button data-a="open:${s}:${v}:etude:un">Comprendre ce verset</button></p><p class="s mut" style="text-align:center;max-width:none">${sName(s)}, ${r}</p></div>`]},
sunna(){const o=son(),J=suj();return["Mes sunnas",`<h1>Mes sunnas</h1><p style="margin-top:8px">Une sunna est une habitude du Prophète ﷺ. Elle n'est pas obligatoire : tu gagnes à la faire, tu n'es pas en faute si tu ne la fais pas.</p><p><b>Coche celles que tu veux faire.</b> Elles s'ajoutent à ta journée, au bon moment. Commence par une ou deux.</p>
  ${[...new Set(SUN.map(x=>x[1]))].map(g=>`<h2>${g}</h2>${SUN.filter(x=>x[1]===g).map(x=>{const on=!!o[x[0]],i=g==="Chaque jour"?null:proch(x);return`<div class="tk"><button class="chk" role="checkbox" aria-checked="${on}" aria-label="${esc(x[2])}" data-a="sadopte:${x[0]}"><i>${on?"✓":""}</i></button><button class="tb" data-a="sinfo:${x[0]}"><span><b>${esc(x[2])}</b><span class="s mut">${esc(x[3])}</span></span>${i!=null?`<span class="s" style="color:var(--cobt);font-weight:600">${dansJ(i)}</span>`:""}</button></div>`}).join("")}`).join("")}
  <p class="s mut" style="margin-top:20px">Les jours lunaires sont calculés : ta mosquée peut avoir un jour d'écart. Le jeûne facultatif ne convient pas à tout le monde : si tu es enceinte, malade ou sous traitement, demande d'abord à ton médecin.</p>`]},
/* ----- Apprendre un texte par cœur ----- */
mem(key){const x=txt(key),i=st.hk===key?st.hi||0:0,E=["Lire et comprendre","Un mot sur deux caché","De mémoire"];st.hk=key;st.hi=i;
  const ch=x.ch.map((c,n)=>`<div class="mc"><p class="ard" style="text-align:center;font-size:31px">${i?`<span class="cch" data-a="vu">${c[0]}</span>`:c[0]}</p>
   ${i<2?`<p class="ph">${i?c[1].split(" ").map((w,j)=>j%2?`<span class="cch" data-a="vu">${esc(w)}</span>`:esc(w)).join(" "):esc(c[1])}</p>`:`<p class="ph"><span class="cch" data-a="vu">${esc(c[1])}</span></p>`}<p class="mut">${esc(c[2])}</p>${i<2?`<button data-a="ar:${c[0]}">▶ Entendre</button>`:""}</div>`).join("");
  return[x.t,`<h1>${esc(x.t)}</h1><p style="margin-top:6px"><b>Quand :</b> ${esc(x.q)}</p>${pager("",i,3)}<h2 style="margin-top:0">${E[i]}</h2><p>${["Lis chaque phrase à voix haute, trois fois. Regarde bien ce qu'elle veut dire.","Dis la phrase en entier. Touche un mot caché seulement si tu bloques.","Lis le sens en français et dis l'arabe à voix haute. Touche la ligne pour vérifier."][i]}</p>${ch}
  ${i<2?`<div class="row sp"><button data-a="set:hi:${i-1}" ${i?"":"disabled"}>Avant</button><button class="p" data-a="set:hi:${i+1}">Suivant</button></div>`:`<div class="row sp"><button data-a="set:hi:0">Pas encore, je recommence</button><button class="p" data-a="su:${key}">Je la sais par cœur</button></div>`}
  ${x.src&&x.src!=="Prière"?`<p class="s mut" style="margin-top:16px">Source : ${esc(x.src)}</p>`:""}<p class="s mut" style="margin-top:8px">« Entendre » utilise la voix arabe de ton appareil. Pour le Coran, tu as la voix d'un vrai récitateur.</p>`]},
seule(){const P=PIECES(),k=P.filter(x=>x[2]).length,A=Object.keys(DB.get("par")).filter(x=>!x.includes(".")&&!DN[x]&&sait(x));
  return["Prier toute seule",`<h1>Prier toute seule</h1><p style="margin-top:8px">Quand tous les morceaux sont cochés, tu n'as plus besoin de l'app pour prier : elle devient un simple rappel.</p><div class="bar" style="margin:14px 0 6px"><i style="width:${k/P.length*100}%"></i></div><p><b>${k} sur ${P.length}</b></p>${P.map((x,i)=>li(x[2]?"✓":i+1,esc(x[0]),esc(x[1]),x[3],"",x[2])).join("")}
  <p style="margin-top:18px"><button class="p" data-a="nu">M'entraîner avec le texte caché</button></p>
  <div class="box"><h3>Et en attendant ?</h3><p style="margin-top:6px">Prie dès maintenant, avec ce que tu sais, en gardant l'app ouverte à côté. Le Prophète ﷺ a dit à un homme qui n'arrivait pas encore à apprendre le Coran de dire : « Subhana Llah, al-hamdu lillah, la ilaha illa Llah, Allahu akbar, la hawla wa la quwwata illa billah » (Abu Dawud).</p></div>
  <h2>Mes sourates, dans l'ordre</h2>${ORD.map(s=>li(sue(s)?"✓":s,sName(s),`${SUR[s-1][3]} versets`,`open:${s}:1:memo`,"",sue(s))).join("")}
  ${A.length?`<h2>Mes autres invocations</h2>${A.map(x=>li("✓",esc(txt(x).t),esc(txt(x).q),"go:h-"+x,"",true)).join("")}`:""}`]},
placer(){const G=["ouverture","ruku","itidal","sujud1","jalsa","tash2","salam"],W={ouverture:"Rien à demander ici : tu loues Allah.",ruku:"Ici, on glorifie surtout Allah.",itidal:"Tu Le remercies.",sujud1:"Le meilleur endroit pour demander. Parle-Lui de ce que tu veux.",jalsa:"Une demande courte.",tash2:"Le deuxième grand moment pour demander, avant de saluer.",salam:"La prière est finie, tu restes assise un instant."};
  const base={ouverture:["ouverture"],ruku:["ruku"],itidal:["sami"],sujud1:["sujud"],jalsa:["jalsa"],tash2:["tashahhud","salat"],salam:["salam"]};
  return["Mes douas dans la prière",`<h1>Où mettre mes douas dans la prière</h1><p style="margin-top:8px">Dans chaque geste, tu dis d'abord les mots de base. Ensuite seulement, si tu veux, tu ajoutes une doua. Les ajouts sont facultatifs : ta prière est complète sans eux.</p>
  <div class="box"><h3>Les deux grands moments</h3><p style="margin-top:6px"><b>1. En prosternation</b>, après tes 3 « Subhana Rabbiya l-A'la ».<br><b>2. Assise à la fin</b>, après la prière sur le Prophète ﷺ, juste avant « As-salamu 'alaykum ».</p></div>
  ${G.map((g,i)=>`<details class="ch"><summary><span class="no" style="margin-right:12px">${i+1}</span><span style="flex:1"><b>${g==="ouverture"?"Debout, au début":g==="salam"?"Après le salut":POS[g][0].replace("Première prosternation","Les prosternations")}</b><br><span class="s mut">${W[g]}</span></span></summary>${fig(POS[g][1])}<h3>D'abord, les mots de base</h3>${base[g].map(k=>li(sait(k)?"✓":"1",DN[k][0],esc((CHK[k]||[DUA[k]])[0][1]),"go:h-"+k,"",sait(k))).join("")}${ajouts(g)}</details>`).join("")}
  <h2>Avec mes mots à moi ?</h2><p>Oui, surtout en prosternation. Beaucoup de savants acceptent qu'on demande dans sa langue quand on ne connaît pas l'arabe, en particulier dans les prières facultatives. D'autres préfèrent l'arabe dans les prières obligatoires. Si tu veux éviter la question, demande en français juste après le salut.</p>
  <h2>Et les douas du Coran ?</h2><p>Dis-les assise, avant le salut. On évite de réciter le Coran en inclinaison et en prosternation. Beaucoup de savants acceptent quand même ces douas si ton intention est de demander, pas de réciter.</p>
  <h2>Et celles de la pluie, du repas, du voyage ?</h2><p>Elles se disent en dehors de la prière, au moment où la chose arrive.</p><p><button data-a="go:douas">Voir toutes les situations</button></p>`]},
lettre(i){const L=LETG[i-1],A=L[0].split(" ");return["Lettres",`<h1>Les lettres</h1><p style="margin-top:8px">Tu les entends dans « ${esc(L[1])} ». Dis chaque lettre 5 fois à voix haute.</p>${A.map(c=>{const l=LET.find(x=>x[0]===c);return`<div class="box"><div class="row" style="flex-wrap:nowrap;gap:16px"><span class="ar" style="font-size:58px;line-height:1.5;flex:none">${c}</span><span style="flex:1"><b>${esc(l[1])}</b> · ${esc(l[2])}<br><span class="mut">${l[3]}. ${esc(l[4])}</span></span><button data-a="ar:${c}" aria-label="Écouter ${esc(l[1])}">▶</button></div><p class="mut" style="margin:6px 0 0">Avec les voyelles a, i, ou :</p><p class="ard" style="font-size:32px;text-align:center;word-spacing:18px">${c==="ا"?"أَ إِ أُ":`${c}َ ${c}ِ ${c}ُ`}</p></div>`}).join("")}<button data-a="go:lettres">Tout l'alphabet</button>`]},
async regle(k){const r=TJ[k],s=XS[k];setTimeout(()=>{if(route()==="taj-"+k)ACT.exs(k)},60);return["Tajwid",`<h1 class="t-${r[2]}">${r[0]}</h1><p style="margin-top:4px"><span class="mini">${r[1]}</span></p><p style="font-size:18px">${r[3]}</p><div class="box"><h3>Comment faire</h3><p style="margin-top:6px">${r[4]}</p><h3>À éviter</h3><p style="margin-top:6px">${r[5]}</p></div>${/^madd/.test(k)?`<button data-a="go:madd">Comprendre le madd en 3 minutes</button>`:""}<h2>Écoute et répète</h2><div id="ex-${k}"></div><p style="margin-top:16px"><button data-a="open:${s}:1:memo">Réécouter ${sName(s)}</button></p>`]},
/* ----- Révision ----- */
async revue(){const q=st.rv;if(!q||!q.L.length)return["Révision",`<h1>Rien à réviser</h1><p style="margin-top:8px">Tout ce que tu as appris est encore frais.</p>`];const c=q.L[q.i];if(!c)return["Révision",`<h1>Révision finie</h1><p style="margin-top:8px">Ce que tu savais reviendra plus tard, le reste dès demain.</p>`];
  let b;if(c.s){const X=await Promise.all(c.v.map(v=>ay(c.s,v)));b=X.map((x,i)=>`<p class="ar" style="text-align:center;max-width:none;margin:0">${arH(x,c.s,c.v[i])}</p>`).join("")}else b=txt(c.h).ch.map(z=>`<p class="ard" style="text-align:center">${z[0]}</p><p class="ph">${esc(z[1])}</p>`).join("");
  const x=c.h&&txt(c.h);return["Révision",`${pager("",q.i,q.L.length)}<h1>${esc(c.t)}</h1><p style="margin-top:8px">${c.s?(c.v.length===SUR[c.s-1][3]?"Récite-la en entier":"Récite "+(c.v.length>1?`les versets ${c.v[0]} à ${c.v.at(-1)}`:`le verset ${c.v[0]}`)):esc(x.q)+". Dis-la à voix haute"}, sans regarder.</p>${q.see?`<div class="box">${b}</div><div class="row sp"><button data-a="rvn:0">À revoir</button><button class="p" data-a="rvn:1">Je la savais</button></div>`:`${x?`<div class="box"><p>${esc(x.ch.map(z=>z[2]).join(" "))}</p></div>`:""}<button class="p" style="width:100%" data-a="rvs">Vérifier</button>`}`]},
/* ----- La prière guidée ----- */
async guide(){
  const S=gsteps(st.g);st.gi=Math.min(st.gi,S.length-1);const[r,k]=S[st.gi],p=POS[k],nu=st.nu;let ks=p[3],ch="";
  if(k==="sourate"){const A=[...new Set([...ORD.slice(1),...MAIT()])].filter(s=>sue(s)&&s>1&&SUR[s-1][3]<21),auto=(A.length>1?A.slice(-2):A.length?[A[0],A[0]]:[112,112]).sort((a,b)=>a-b),s=(st.ps??={})[r]||auto[r-1];ks=["@"+s];
    ch=`<p class="mut">${A.length?"Choisis parmi celles que tu connais :":"Tu n'en connais pas encore par cœur : lis celle-ci, la plus facile."}</p><div class="row" style="margin-bottom:12px">${(A.length?A:[112]).map(x=>`<button class="pill" data-a="ps:${r}:${x}" aria-pressed="${x===s}">${sName(x)}</button>`).join("")}</div>`}
  const du=await Promise.all(ks.map(async d=>{const s=d[0]==="@"&&+d.slice(1),ok=s?sue(s):sait(d),cache=nu||ok;let h,b;
    if(s){const X=await ayS(s);h=`<h3>${sName(s)}</h3>`;b=`<p class="ar" style="max-width:none;margin:0">${X.map((x,i)=>arH(x,s,i+1)).join(" ۝ ")}</p><p class="s">${X.map(x=>latin(x.l)).join(". ")}</p><p class="mut">${X.map(x=>esc(x.f)).join(". ")}</p><div class="row"><button data-a="playS:${s}">${AU.on?.[0]===s?"Arrêter":"Écouter"}</button><button data-a="open:${s}:1:memo">${ok?"La réviser":"L'apprendre"}</button></div>`}
    else{const x=DUA[d];h=`<h3>${DN[d][0]}</h3>`;b=`<p class="ard">${x[0]}</p><p><b>${x[1]}</b></p><p class="mut">${x[2]}</p><button data-a="go:h-${d}">${ok?"La réviser":"L'apprendre par cœur"}</button>`}
    return cache?`${h}<details class="kn"><summary>${ok?"Tu la connais. ":""}Voir les mots</summary>${b}</details>`:h+b}));
  return["Prière pas à pas",`<h1>La prière, pas à pas</h1>${seg("g",[[2,"2 rak'at"],[3,"3 rak'at"],[4,"4 rak'at"]].map(([a,b])=>[String(a),b]),String(st.g))}<p class="s mut">${{2:"Fajr, ou toute prière facultative",3:"Maghrib",4:"Dhuhr, 'Asr et 'Isha"}[st.g]}. Une rak'a est une unité de prière.</p><button class="chk" role="checkbox" aria-checked="${!!nu}" data-a="nus"><i>${nu?"✓":""}</i><span>Cacher les textes, pour m'entraîner</span></button>${pager("gi",st.gi,S.length)}
  <div class="box"><div class="row sp"><h2 style="margin:0">${p[0]}</h2><span class="s mut">Rak'a ${r}</span></div>${fig(p[1])}<p>${k==="sourate"?"Récite une sourate courte. L'idéal est de suivre l'ordre du Coran d'une rak'a à l'autre.":p[2]}</p>${ch}${du.join("<hr>")}</div>${ajouts(k,1)}${pbtn("gi",st.gi,S.length)}
  <p class="s mut" style="margin-top:20px">Les écoles diffèrent sur des détails : place des mains, basmala à voix haute, doigt levé. Les gestes montrés ici sont valables chez les sunnites ; suis ta mosquée pour les finesses.</p>`]}
});
// Douas facultatives d'un geste
function ajouts(g,box){if(g==="sujud2")g="sujud1";const L=PRD.filter(p=>p[1]===g),X=g==="tash2"?["tout","coeur","parents"]:g==="sujud1"?["coeur","souci"]:[];if(!L.length&&!X.length)return"";
  const h=L.map(p=>li(sait(p[0])?"✓":"+",esc(p[2].split(" : ").at(-1).replace(/^./,c=>c.toUpperCase())),esc(p[4][0][1]),"go:h-"+p[0],"",sait(p[0]))).join("")+X.map(x=>{const d=DOUA.find(y=>y[0]===x);return li(sait("d-"+x)?"✓":"+",esc(d[2]),esc(d[5][0][1]),"go:h-d-"+x,"",sait("d-"+x))}).join("")+(g==="sujud1"||g==="tash2"?li("♡","Mes demandes à moi","Ce que j'ai écrit dans mon carnet","go:carnet"):"");
  return box?`<details style="margin-bottom:16px"><summary>Ajouter une doua ici, si tu veux</summary>${h}</details>`:`<h3 style="margin-top:18px">Ensuite, si tu veux</h3>${h}`}
const OUT={C:"Oui. Ces mots viennent du Coran : dis-la assise, après la prière sur le Prophète ﷺ et juste avant le salut final.",S:"Oui. En prosternation, après tes 3 « Subhana Rabbiya l-A'la », ou assise juste avant le salut final.",I:"Elle a sa propre prière : tu fais 2 rak'at, tu salues, puis tu la dis.",H:"Non. Elle se dit en dehors de la prière, au moment où la chose arrive."};
HI2.carnet='<path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6zM6 3v18M3.500 8H6M3.500 12H6M3.500 16H6M12.500 14.500s-3-1.700-3-3.700a1.600 1.600 0 0 1 3-.8 1.600 1.600 0 0 1 3 .8c0 2-3 3.700-3 3.700z"/>';HI2.cal='<rect x="3.500" y="5" width="17" height="15.500" rx="3"/><path d="M3.500 10h17M8 3v4M16 3v4"/><path d="M14.500 17a2.600 2.600 0 1 1-2.200-4.200 2.200 2.200 0 0 0 2.200 4.200z"/>';HI2.sunna='<path d="M12 21V11M12 14c-5 0-7-3-7-7 4 0 7 2 7 7zM12 11c0-4 2-7 7-8 0 5-2 8-7 8z"/>';

/* ---------- Barre de la tâche en cours ---------- */
function barre(){const b=$("#tb"),x=st.tk&&prog().T.find(t=>t.id===st.tk);b.hidden=!x||route()==="accueil";document.body.classList.toggle("hastb",!b.hidden);if(!b.hidden)b.innerHTML=`<div><span><span class="s">Ma tâche du jour</span><b>${esc(x.t)}</b></span><button class="p" data-a="tfini">${x.d?"Suite":"C'est fait"}</button></div>`}
function lance(id){const p=prog(),x=id?p.T.find(t=>t.id===id):p.T.find(t=>!t.d);if(!x)return go("accueil");st.tk=x.id;st.hk="";st.nu=0;const[a,...b]=x.a.split(":");$("#sheet").hidden=true;ACT[a](...b);barre()}
Object.assign(ACT,{
  tache(i){lance(prog().T[i].id)},demarrer(){lance()},
  tcoche(i){const x=prog().T[i];if(x.d){coche(x.id,false);if(prog().T[i]?.d)toast("Celle-ci est déjà apprise : elle reste cochée.")}else coche(x.id);const p=sync();if(p.ok&&!x.d)petales();upd()},
  tfini(){const id=st.tk;if(!id)return go("accueil");coche(id);const p=sync();stopA();if(say.on)stopSay();if(p.ok){st.tk=null;petales();return go("accueil")}lance()},
  encore(){DB.up("prgm",o=>{let i=prog().i+1;while(i<PARC.length-1&&PARC[i][1].every(x=>tache(x).d))i++;o.i=Math.min(i,PARC.length-1);o.t={};o.f=""});render()},
  lot(s,a,b){a=+a;b=+b;const n=SUR[s-1][3];if(b-a+1===n)return openS(s,1,"memo","tout");if(a===b)return openS(s,a,"memo","un");st.lot=[a,b];openS(s,a,"memo","lot")},
  revoir(){st.rv={L:revs(),i:0,see:false};go("revue")},rvs(){st.rv.see=true;render()},
  rvn(ok){ok=+ok;const q=st.rv,c=q.L[q.i],up=x=>{x.l=ok?Math.min((x.l??-1)+1,INT.length-1):0;x.n=iso(add(today(),INT[x.l]))};
    if(c.s)DB.up("hifz",h=>c.v.forEach(v=>up(h.v[`${c.s}:${v}`])));else DB.up("par",o=>up(o[c.h]));q.i++;q.see=false;if(q.i>=q.L.length)DB.up("prgm",o=>{o.r=iso(today())});render()},
  vu(el){el.classList.toggle("cch")},
  su(key){const k=txt(key).k;DB.up("par",o=>{const x=o[key]??={l:-1};x.l=Math.min(x.l+1,INT.length-1);x.n=iso(add(today(),INT[x.l]));if(!key.includes("."))for(const j in o)if(j.startsWith(k+"."))delete o[j]});petales();if(st.tk==="h:"+key)return ACT.tfini();toast("Bravo. Je te la ferai réviser de temps en temps.");ACT.back()},
  sadopte(k){const v=!son()[k];DB.up("sunna",o=>(o.on??={})[k]=v?1:0);if(v){const x=SUN.find(x=>x[0]===k),i=proch(x);toast(i===0?"Ajoutée à ta journée.":`Elle apparaîtra dans ta journée ${dansJ(i)}.`)}upd()},
  sfait(k){const t=iso(today()),v=!suj()[k];DB.up("sunna",o=>{const j=o.j??={};for(const d in j)if(d<iso(add(today(),-40)))delete j[d];v?(j[t]??={})[k]=1:delete j[t][k]});const pk2={rf:"rf",duha:"duha",witr:"witr",tahajjud:"taha"}[k];if(pk2&&!!pdone(today())[pk2]!==v)DB.up(pk(today()),o=>{const x=o[t.slice(8)]??={};v?x[pk2]=1:delete x[pk2]});upd()},
  sinfo(k){const x=SUN.find(x=>x[0]===k),i=x[1]==="Chaque jour"?null:proch(x);sheet(`<h2 style="margin-top:0">${esc(x[2])}</h2><p>${esc(x[3])}</p>${x[8]?`<p>Aie l'intention la veille, mange un peu avant Fajr, puis ne mange et ne bois rien jusqu'à Maghrib. Tu peux arrêter un jeûne facultatif si tu te sens mal.</p>`:""}${i!=null?`<p><b>Prochaine fois : ${dansJ(i)}</b></p>`:""}<p class="s mut">Source : ${esc(x[4])}</p>${x[6]?`<button class="p" data-a="${x[6]}">M'expliquer</button>`:""}`)},
  pause(){const v=!pause();setPref("pause",v);$("#sheet").hidden=true;upd()},
  pinfo(){sheet(`<h2 style="margin-top:0">Je ne prie pas en ce moment</h2><p>Pendant les règles ou après un accouchement, on ne prie pas et on ne jeûne pas. Les prières ne se rattrapent pas, les jours de Ramadan oui.</p><p>Je mets en pause tes prières et tes jeûnes jusqu'à ce que tu reprennes. Toi seule vois ce réglage.</p><div class="row"><button class="p" data-a="pause">Mettre en pause</button><button data-a="go:e-femmes">En savoir plus</button></div>`)},
  async voirpr(k){st.ouv=k;go("priere")},
  pod(r,i,j){const p=POD[r][i],e=j!==""&&p[4][j],E=EP.filter(x=>x.r===r).slice(0,3);if(route()==="accueil")go("r-"+r);sheet(`<h2 style="margin-top:0">${esc(e?e[0]:p[0])}</h2><p class="mut">${esc(p[1])}</p><p>${esc(p[2])}</p>${e?"":`<p>Écoute une dizaine de minutes, puis reviens ici. La prochaine fois, tu continueras où tu t'es arrêtée.</p>`}<a class="btn" style="background:var(--cob);color:#fff" href="${esc(e?e[1]:p[3])}" target="_blank" rel="noopener">▶ Ouvrir dans Spotify</a><p style="margin-top:14px"><button data-a="tfini">Je l'ai écouté</button></p>`)},
  trois(a){a=+a;sheet(`<h2 style="margin-top:0">Trois noms d'Allah</h2><p>Dis chaque nom, puis utilise-le dans une demande : « Ya ${esc(NOMS[a*3][0].replace(/^A[a-z]*-/,""))}… »</p>${NOMS.slice(a*3,a*3+3).map(n=>`<div class="box" style="text-align:center"><p class="ard" style="font-size:36px">${n[1]}</p><p style="max-width:none"><b>${esc(n[0])}</b><br>${esc(n[2])}</p></div>`).join("")}<button class="p" data-a="noms3:${a}">Je les connais</button>`)},
  noms3(a){a=+a;DB.up("noms",o=>{for(let i=1;i<4;i++)o[a*3+i]=1});$("#sheet").hidden=true;if(st.tk)ACT.tfini();else upd()},
  ps(r,s){(st.ps??={})[r]=+s;upd()},nus(){st.nu=!st.nu;upd()},nu(){st.nu=1;ACT.guide(2,"")}
});
/* ---------- Couleur au choix ---------- */
const COUL=[["rose","Rose","#d42a67"],["sauge","Vert","#26794f"],["lilas","Violet","#7a4fd0"],["ciel","Bleu","#1b6ecb"]];
const teinte=()=>{document.documentElement.dataset.c=pref("coul","rose")};
const choixC=()=>`<div class="coul">${COUL.map(([k,n,c])=>`<button data-a="coul:${k}" aria-pressed="${pref("coul","rose")===k}"><i style="background:${c}"></i>${n}</button>`).join("")}</div>`;
ACT.coul=k=>{setPref("coul",k);teinte();upd()};
/* ---------- Boussole et qibla ---------- */
const qib=()=>adhan.Qibla(new adhan.Coordinates(lieu()[1],lieu()[2]));
// Position du soleil : [azimut depuis le nord, hauteur], en degrés
function soleil(d,la,lo){const r=Math.PI/180,n=d/864e5+2440587.5-2451545,g=(357.529+.98560028*n)*r,l=(280.459+.98564736*n+1.915*Math.sin(g)+.02*Math.sin(2*g))*r,e=23.439*r,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),dc=Math.asin(Math.sin(e)*Math.sin(l)),h=(280.46061837+360.98564736629*n+lo)*r-ra,p=la*r;
  const al=Math.asin(Math.sin(p)*Math.sin(dc)+Math.cos(p)*Math.cos(dc)*Math.cos(h)),az=Math.atan2(-Math.sin(h),Math.tan(dc)*Math.cos(p)-Math.sin(p)*Math.cos(h));return[(az/r+360)%360,al/r]}
const tourne=d=>Math.abs(d)<8?"La qibla est droit devant toi.":`Tourne-toi ${Math.abs(d)>172?"complètement, dos à lui":`de ${Math.round(Math.abs(d))}° vers la ${d>0?"droite":"gauche"} (${Math.abs(d)<35?"un tout petit peu":Math.abs(d)<65?"la moitié d'un quart de tour":Math.abs(d)<115?"un quart de tour":"un peu plus d'un quart de tour"})`}.`;
function boussAide(){const q=Math.round(qib()),[az,al]=soleil(new Date,lieu()[1],lieu()[2]),d=((q-az+540)%360)-180;
  return`${st.bouss==="non"?`<p><b>La boussole ne peut pas marcher ici.</b> ${SEUL?"Le capteur est absent, ou tu as refusé l'accès.":"L'application Claude et les ordinateurs ne donnent pas accès au capteur."} Utilise une de ces façons :</p>`:st.bouss==="encore"?`<p><b>Touche encore une fois le bouton</b> pour lancer la boussole.</p>`:""}
  ${st.bouss==="non"?"":`<p style="text-align:center;max-width:none"><button class="p" data-a="compass">Lancer la boussole</button></p>${SEUL?"":`<p class="s mut">Elle marche seulement dans le navigateur de ton téléphone (Safari ou Chrome), pas dans l'application Claude.</p>`}`}
  <details ${st.bouss==="non"?"open":""}><summary>Avec la boussole de ton téléphone</summary><p>Ouvre l'application Boussole, pose le téléphone à plat, puis tourne-toi jusqu'à lire :</p><p style="font:700 44px/1.1 var(--rnd);color:var(--cobt);text-align:center;max-width:none">${q}°</p><p>Tu es alors face à la qibla. Éloigne-toi des objets en métal.</p></details>
  <details ${st.bouss==="non"&&al>6?"open":""}><summary>Avec le soleil</summary>${al>6?`<p>Mets-toi face au soleil, sans le regarder directement. ${tourne(d)}</p><p class="s mut">Calculé pour maintenant, à ${esc(lieu()[0])}.</p>`:`<p>Le soleil est couché ou trop bas en ce moment. Reviens en journée : je te dirai de combien tourner à partir de lui.</p>`}</details>
  <details><summary>Avec le site de Google</summary><p>Qibla Finder montre la direction avec le capteur de ton téléphone. Il te demandera ta position.</p><a class="btn" href="https://qiblafinder.withgoogle.com/" target="_blank" rel="noopener">Ouvrir Qibla Finder</a></details>
  <label style="margin-top:18px">Mon repère chez moi<input id="repere" value="${esc(pref("repere",""))}" placeholder="Exemple : face à l'armoire de ma chambre" autocomplete="off"></label><p class="s mut">Une fois la direction trouvée, note-la ici. Tu n'auras plus à la chercher.</p>`}
let PERM=null;use("permissions").then(p=>PERM=p);
function ecoute(ms){return new Promise(ok=>{let vu=false,t=0;const q=qib(),E=["deviceorientationabsolute","deviceorientation"],fin=()=>E.forEach(n=>removeEventListener(n,h));
  const h=e=>{let a=e.webkitCompassHeading??(e.alpha!=null&&(e.absolute||e.type==="deviceorientationabsolute")?360-e.alpha:null);if(a==null||a<0)return;if(e.webkitCompassHeading==null)a+=screen.orientation?.angle||0;a=(a+360)%360;
    if(!vu){vu=true;st.bouss="oui";ok(true)}if(Date.now()-t<60)return;t=Date.now();const c=$("#cmp");if(!c)return fin();c.innerHTML=rose(q,a);const d=((q-a+540)%360)-180;
    $("#cmpt").innerHTML=Math.abs(d)<5?`<b style="color:var(--tur)">Tu es face à la qibla</b>`:`<b>Tourne-toi de ${Math.round(Math.abs(d))}° vers la ${d>0?"droite":"gauche"}</b><br><span class="s">Téléphone à plat, loin des objets métalliques.</span>`};
  E.forEach(n=>addEventListener(n,h));setTimeout(()=>{if(!vu){fin();ok(false)}},ms)})}
ACT.compass=async()=>{
  const maj=x=>{st.bouss=x;const e=$("#cmpa");if(e)e.innerHTML=boussAide().replace(/ ([?!:;»])/g,"\u00a0$1")},ask=[window.DeviceOrientationEvent,window.DeviceMotionEvent].find(x=>x?.requestPermission);
  // iPhone : la demande doit partir directement du toucher, avant toute attente
  const direct=async()=>{if(ask){let r;try{r=await ask.requestPermission()}catch{return false}if(r!=="granted")return false}return ecoute(1500)};
  if(await direct())return;
  let s="";try{s=await PERM?.state?.("motion")}catch{}
  if(!PERM||s==="unavailable"||s==="denied")return maj("non");
  if(st.bouss==="encore")return maj("non");
  try{await PERM.request(["motion"])}catch{return maj("non")}
  if(ask)return maj("encore");
  maj(await ecoute(2000)?"oui":"non")};
/* ---------- Villes du monde ---------- */
const PAYS=(()=>{try{const d=new Intl.DisplayNames("fr",{type:"region"});return c=>d.of(c)}catch{return c=>c}})();
const nv=s=>s.toLowerCase().replace(/œ/g,"oe").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim().replace(/^st(e?) /,(_,e)=>"saint"+e+" ");
const VDB={};
function charge(f){return VDB[f]??=fetch(`d/${f}.json`).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(j=>j.c.split("\n").map(l=>{const x=l.split("|");return{n:x[0],c:x[1],r:x[2],a:+x[3],o:+x[4],z:j.tz[x[5]],k:nv(x[0]),x:x[6]?x[6].split(","):[]}})).catch(e=>{delete VDB[f];throw e})}
function trouve(L,q){const[v,...p]=q.split(","),k=nv(v),P=nv(p.join(" "));const T=[[],[],[],[]];
  for(const e of L){if(P&&!nv(PAYS(e.c)+" "+e.r).includes(P))continue;let s=-1,d="";
    if(e.k===k)s=0;else if(e.k.startsWith(k))s=2;
    if(s!==0&&e.x.length){const m=e.x.find(a=>nv(a)===k);if(m){s=1;d=m}else if(s<0){const m2=k.length>3&&e.x.find(a=>nv(a).startsWith(k));if(m2){s=3;d=m2}}}
    if(s<0&&k.length>3&&(" "+e.k).includes(" "+k))s=3;
    if(s>=0&&T[s].length<12)T[s].push({...e,d})}
  // les villes très peuplées connues sous ce nom passent avant les homonymes (les listes sont triées par population)
  const A=[...T[0],...T[1]],i=new Map(L.map((e,j)=>[e.n+e.a,j]));A.sort((a,b)=>i.get(a.n+a.a)-i.get(b.n+b.a));return[...A,...T[2],...T[3]].slice(0,8)}
let vt=0,VR=[];
async function chercheV(q){const t=++vt,B=$("#vr");if(!B)return;if(nv(q).length<2){B.innerHTML="";return}
  if(!B.innerHTML)B.innerHTML=`<p class="mut">Je cherche…</p>`;await wait(140);if(t!==vt)return;
  try{let R=trouve(await charge("v0"),q);if(R.length<4&&nv(q).length>2){const S=trouve(await charge("v1"),q);R=[...R,...S].slice(0,8)}
    if(t!==vt||!$("#vr"))return;VR=R;$("#vr").innerHTML=R.length?R.map((e,i)=>`<button class="li" data-a="ville:${i}"><span class="no"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12z"/><circle cx="12" cy="9" r="2.500"/></svg></span><span><b>${esc(e.d||e.n)}</b><span class="s mut">${esc([e.d?e.n:"",e.r,PAYS(e.c)].filter(Boolean).join(", "))}</span></span></button>`).join(""):`<p>Je ne trouve pas cette ville. Vérifie l'orthographe, ou choisis la grande ville la plus proche : les horaires seront presque les mêmes.</p>`}
  catch{if(t===vt&&$("#vr"))$("#vr").innerHTML=`<p>La liste des villes n'a pas pu se charger. Vérifie ta connexion et réessaie.</p>`}}
// Méthode habituelle selon le pays
const MP={FR:"12",MC:"12",MA:"mar",EH:"mar",DZ:"alg",TN:"18",EG:"egy",LY:"egy",SD:"egy",SY:"egy",LB:"egy",SA:"mak",YE:"mak",QA:"mak",BH:"mak",US:"15",CA:"15",PK:"18",IN:"18",BD:"18",AF:"18",ID:"sea",MY:"sea",SG:"sea",BN:"sea"};
const villeH=()=>`<div class="box" style="margin-top:18px"><span class="s mut">Ma ville</span><h2 style="margin:2px 0 14px">${esc(lieu()[0])}${lieu()[4]?`<span class="s mut" style="font:400 17px var(--sys)">, ${esc(PAYS(lieu()[4]))}</span>`:""}</h2><label style="margin:0">Changer de ville<input id="vq" type="search" placeholder="Écris le nom, n'importe où dans le monde" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></label><div id="vr" aria-live="polite"></div>${SEUL?`<p style="margin-top:14px"><button data-a="gps">Trouver ma ville toute seule</button></p>`:""}</div>`;
ACT.ville=i=>{const e=VR[i],old=lieu()[4]||(lieu()[3]==="Europe/Paris"?"FR":""),m=MP[e.c]||"mwl";document.activeElement?.blur();setPref("lieu",[e.d||e.n,e.a,e.o,e.z,e.c]);if(e.c!==old)setPref("meth",m);VR=[];st.bouss="";render();
  toast(`C'est noté : ${e.d||e.n}.${e.c!==old?" J'ai aussi choisi la méthode de calcul habituelle là-bas.":""}`)};
/* ---------- Mes données : emporter, remettre ---------- */
const copie=()=>JSON.stringify({chemin:1,m:DB.m});
const donnees=()=>`<h2>Mes données</h2>${SEUL?`<p>Tout ce que tu écris reste sur ce téléphone, nulle part ailleurs. Si tu effaces l'app ou les données du navigateur, tout disparaît : garde une copie de temps en temps.</p><div class="row"><button data-a="garder">Enregistrer une copie</button><button data-a="tout">Tout garder pour l'utiliser sans Internet</button></div><label style="margin-top:20px">Remettre mes données<textarea id="coller" placeholder="Colle ici le texte copié depuis l'ancienne version"></textarea></label><div class="row"><button class="p" data-a="remettre">Remettre</button><label class="btn" style="margin:0">Choisir une copie enregistrée<input type="file" id="fcop" accept=".json,application/json,text/plain" style="position:absolute;opacity:0;width:1px;height:1px;min-height:0"></label></div>`:`<p>Pour passer sur la version de ton téléphone : copie tes données ici, puis colle-les là-bas, dans Réglages.</p><button data-a="copier">Copier mes données</button><div id="cop"></div>`}`;
Object.assign(ACT,{
  async copier(){const t=copie();$("#cop").innerHTML=`<textarea id="copt" readonly aria-label="Mes données" style="margin-top:12px;font-size:16px"></textarea>`;const e=$("#copt");e.value=t;let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch{e.focus();e.select();try{ok=document.execCommand("copy")}catch{}}toast(ok?"Copié. Colle-le dans la version de ton téléphone.":"Appuie longtemps sur le texte, puis Tout sélectionner et Copier.")},
  remettre(t){t=typeof t==="string"?t:$("#coller").value;let o;try{o=JSON.parse(t)}catch{}if(!o||o.chemin!==1||typeof o.m!=="object")return toast("Ce n'est pas une copie de Mon chemin. Recopie le texte en entier.");
    for(const k in o.m)if(/^[a-z][\w-]*$/.test(k)&&o.m[k]&&typeof o.m[k]==="object")DB.up(k,d=>DB.merge(d,o.m[k]));document.activeElement?.blur();teinte();toast("Tes données sont là.");go("accueil")}
});
document.addEventListener("change",async e=>{if(e.target.id==="fcop"&&e.target.files[0])ACT.remettre(await e.target.files[0].text())});
DB.init().then(()=>{if(!DB.ref)setTimeout(surprise,1500)});render();
