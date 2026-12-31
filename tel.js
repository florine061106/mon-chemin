"use strict";
/* Version téléphone : fonctionne seule, sans compte ni service extérieur */
// Nouvelle version : cherchée à chaque ouverture, appliquée dès que l'app est au repos
if("serviceWorker"in navigator){const S=navigator.serviceWorker,avant=!!S.controller;let R=null,neuf=false;S.register("sw.js",{updateViaCache:"none"}).then(r=>R=r).catch(()=>{});
  const pose=()=>{if(neuf&&!busy()&&route()==="accueil"&&$("#sheet").hidden)location.reload()};
  S.addEventListener("controllerchange",()=>{if(avant){neuf=true;pose()}});
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){R?.update().catch(()=>{});pose()}})}
navigator.storage?.persist?.().catch(()=>{});
let INST=null;addEventListener("beforeinstallprompt",e=>{e.preventDefault();INST=e;if(route()==="accueil"&&!busy())render(true)});
const posee=()=>matchMedia("(display-mode:standalone)").matches||navigator.standalone===true;
function astuce(){if(posee()||pref("ast"))return"";const ios=/iPhone|iPad/.test(navigator.userAgent),and=/Android/.test(navigator.userAgent);if(!ios&&!and)return"";
  return`<div class="box" style="margin-top:0"><h3>Mets l'app sur ton écran d'accueil</h3><p style="margin-top:8px">${ios?"Dans Safari, touche le bouton Partager (le carré avec une flèche), puis « Sur l'écran d'accueil ».":INST?"Elle s'ouvrira en plein écran, comme une vraie app.":"Dans Chrome, touche les trois points en haut, puis « Ajouter à l'écran d'accueil »."} Fais-le avant de commencer à écrire dedans.</p><div class="row">${INST?`<button class="p" data-a="poser">Installer</button>`:""}<button data-a="astok">Plus tard</button></div></div>`}
Object.assign(ACT,{
  async poser(){const e=INST;INST=null;await e?.prompt();render(true)},astok(){setPref("ast",1);upd()},
  garder(){const a=document.createElement("a"),u=URL.createObjectURL(new Blob([copie()],{type:"application/json"}));a.href=u;a.download="mon-chemin-copie.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4);toast("Copie enregistrée dans tes téléchargements.")},
  async tout(b){const L=[...Array(20).keys()].map(i=>`d/a${pad(i)}.mp3`).concat([...Array(15).keys()].map(i=>`d/q${pad(i)}.json`),"d/v0.json","d/v1.json").concat(PA.map(k=>`d/p-${k}.mp3`),[...Array(12).keys()].map(i=>`d/w2-${i}.json`),[...new Set([...VOCA.flatMap(g=>g[1]).map(w=>w[5]),...PROMS.map(p=>p[1]+":"+p[2])])].map(VERS));b.disabled=true;let n=0;try{for(const f of L){b.textContent=`Je télécharge… ${Math.round(100*n++/L.length)} %`;const r=await fetch(f);if(!r.ok)throw 0;await r.arrayBuffer()}b.textContent="Tout est sur ton téléphone"}catch{b.disabled=false;b.textContent="Réessayer";toast("Le téléchargement s'est arrêté. Vérifie ta connexion.")}},
  gps(){if(!navigator.geolocation)return toast("Ton téléphone ne donne pas la position. Écris le nom de ta ville.");toast("Je cherche ta ville…");navigator.geolocation.getCurrentPosition(async p=>{const{latitude:a,longitude:o}=p.coords;try{const L=await charge("v0"),c=Math.cos(a*Math.PI/180);/* la plus grande ville à moins de 6 km, sinon la plus proche */let m=1e9,x=null;for(const e of L){let w=Math.abs(e.o-o);if(w>180)w=360-w;const d=(e.a-a)**2+(w*c)**2;if(d<.003){x=e;break}if(d<m){m=d;x=e}}VR=[x];ACT.ville(0)}catch{toast("La liste des villes n'a pas pu se charger.")}},()=>toast("Position refusée ou introuvable. Écris le nom de ta ville."),{timeout:12000})}
});
render();
