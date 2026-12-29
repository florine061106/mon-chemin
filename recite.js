// Comparaison entre le verset attendu et ce que la reconnaissance vocale a entendu.
// Fonctions pures : testables sans navigateur.
const DIAC=/[\u0610-\u061A\u064B-\u065F\u06D6-\u06DC\u06DF-\u06E6\u06E8-\u06ED\u0640\u08F0-\u08F2\uFEFF]/g;
const LNOM={"الٓمٓ":"الف لام ميم","الٓمٓصٓ":"الف لام ميم صاد","الٓر":"الف لام را","الٓمٓر":"الف لام ميم را","كٓهيعٓصٓ":"كاف ها يا عين صاد","طه":"طا ها","طسٓمٓ":"طا سين ميم","طسٓ":"طا سين","يسٓ":"يا سين","صٓ":"صاد","حمٓ":"حا ميم","عٓسٓقٓ":"عين سين قاف","قٓ":"قاف","نٓ":"نون"};
// Squelette : lettres seules, sans voyelles ni alif (l'écriture coranique et l'écriture courante diffèrent sur l'alif).
function sk(w){
  return w.replace(/إِۦ/g,"ي").replace(/\u0648\u0670/g,"").replace(/\u06E7/g,"ي").replace(/[\u0670\u0671\u0622\u0623\u0625\u0627\u0621\u0654]/g,"").replace(DIAC,"")
    .replace(/[ىیئ]/g,"ي").replace(/ؤ/g,"و").replace(/ة/g,"ه").replace(/[^\u0621-\u064A]/g,"").replace(/(.)\1+/g,"$1");
}
function lev(a,b){
  const d=Array.from({length:a.length+1},(_,i)=>[i]);
  for(let j=0;j<=b.length;j++)d[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]!==b[j-1]));
  const ops=[];let i=a.length,j=b.length;
  while(i||j){
    if(i&&j&&d[i][j]===d[i-1][j-1]+(a[i-1]!==b[j-1])){if(a[i-1]!==b[j-1])ops.unshift([a[i-1],b[j-1]]);i--;j--}
    else if(i&&d[i][j]===d[i-1][j]+1){ops.unshift([a[i-1],""]);i--}
    else{ops.unshift(["",b[j-1]]);j--}
  }
  return{n:d[a.length][b.length],ops};
}
const tokens=a=>a.split(/\s+/).filter(x=>/[\u0621-\u064A\u0671]/.test(x));
function cost(a,b){if(a===b)return 0;const m=Math.max(a.length,b.length);return m?lev(a,b).n/m:0}
// exp : mots attendus ; heard : texte entendu -> un verdict par mot + mots en trop
function compare(exp,heard){
  const E=exp.map(w=>LNOM[w]?sk(LNOM[w].replace(/\s/g,"")):sk(w)),HT=tokens(heard),H=HT.map(sk),n=E.length,m=H.length;
  const D=Array.from({length:n+1},()=>Array(m+1).fill(Infinity)),B=Array.from({length:n+1},()=>Array(m+1));
  D[0][0]=0;
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const c=D[i][j];if(c===Infinity)continue;
    const put=(a,b,x,op)=>{if((op==="s"&&x>.3)||(op==="j"&&x>.5))return;if(a<=n&&b<=m&&c+x<D[a][b]-1e-9){D[a][b]=c+x;B[a][b]=[i,j,op]}};
    if(i<n&&j<m)put(i+1,j+1,cost(E[i],H[j])*1.3,"m");
    for(let k=2;k<=5&&i<n&&j+k<=m;k++)put(i+1,j+k,cost(E[i],H.slice(j,j+k).join("").replace(/(.)\1+/g,"$1"))*1.3+.02,"j");
    if(i+1<n&&j<m)put(i+2,j+1,cost((E[i]+E[i+1]).replace(/(.)\1+/g,"$1"),H[j])*2.6+.02,"s");
    if(i<n)put(i+1,j,.8,"d");
    if(j<m)put(i,j+1,.6,"x");
  }
  const R=exp.map(w=>({w,st:"miss",h:""})),extra=[];let i=n,j=m;
  while(i||j){
    const[a,b,op]=B[i][j],h=HT.slice(b,j).join(" ");
    if(op==="x")extra.unshift(h);
    else if(op!=="d"){
      const e=E.slice(a,i).join("").replace(/(.)\1+/g,"$1"),g=H.slice(b,j).join("").replace(/(.)\1+/g,"$1"),c=cost(e,g);
      for(let q=a;q<i;q++){R[q].h=h;R[q].st=c===0?"ok":c<=.5?"near":"miss";if(c>0)R[q].ops=lev(e,g).ops}
    }
    i=a;j=b;
  }
  return{words:R,extra,score:n?Math.round(100*R.reduce((s,x)=>s+(x.st==="ok"?1:x.st==="near"?.5:0),0)/n):0};
}
// Durée réellement parlée, silences de début et de fin retirés
function voiced(data,rate){
  const f=Math.round(rate*.02),e=[];
  for(let i=0;i+f<=data.length;i+=f){let s=0;for(let k=0;k<f;k++)s+=data[i+k]*data[i+k];e.push(Math.sqrt(s/f))}
  const t=Math.max(...e,0)*.08;let a=e.findIndex(x=>x>t),b=e.length-1;while(b>a&&e[b]<=t)b--;
  return a<0?0:(b-a+1)*.02;
}
if(typeof module!=="undefined")module.exports={sk,compare,tokens,voiced,lev};
