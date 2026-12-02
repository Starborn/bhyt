// ---- core pipeline (shared by page and node tests) ----
const LET='ABCDEFGH';
const WPUB=[[0,15.9,12.0,12.4,16.6,14.7,9.6,12.8],[15.9,0,14.3,12.3,9.3,10.2,9.6,7.9],[12.0,14.3,0,17.2,18.5,10.1,10.7,13.5],[12.4,12.3,17.2,0,9.9,15.7,9.9,9.9],[16.6,9.3,18.5,9.9,0,13.6,11.9,9.4],[14.7,10.2,10.1,15.7,13.6,0,9.3,9.2],[9.6,9.6,10.7,9.9,11.9,9.3,0,4.0],[12.8,7.9,13.5,9.9,9.4,9.2,4.0,0]];
const AVGPUB=[13.4,11.4,13.8,12.5,12.7,11.8,9.3,9.5];
// Fig 6A: per meditation cluster
const PUB=[
 {n:5, len:12.4,maj:9.4,min:3.0,pexp:80,padv:100,uniq:4.6,L:[0.8,0.4,1.4,1.8,2.0,3.0,1.4,1.6]},
 {n:11,len:9.9, maj:6.1,min:3.8,pexp:45,padv:82, uniq:3.3,L:[0.6,0.1,1.8,0.3,2.5,0.8,1.8,2.0]},
 {n:6, len:8.5, maj:2.3,min:6.2,pexp:0, padv:50, uniq:1.5,L:[0.5,1.3,0.0,0.2,0.2,0.2,2.8,3.3]},
 {n:7, len:7.4, maj:4.1,min:3.3,pexp:0, padv:43, uniq:2.9,L:[0.6,0.4,0.0,1.0,0.3,1.9,1.1,2.1]},
 {n:9, len:7.3, maj:3.6,min:3.8,pexp:56,padv:89, uniq:2.8,L:[0.2,0.1,0.4,1.1,0.3,1.3,1.3,2.4]},
 {n:13,len:5.2, maj:2.3,min:2.8,pexp:8, padv:15, uniq:2.2,L:[0.4,0.7,0.2,0.4,0.1,0.5,1.2,1.6]}];
const NEXP=[4,5,0,0,5,1], NADV=[5,9,3,3,8,2];

function rngOf(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function poisson(m,r){const L=Math.exp(-m);let k=0,p=1;do{k++;p*=r()}while(p>L);return k-1}
function collapse(w){let o='';for(const c of w)if(c!==o[o.length-1])o+=c;return o}
const isMaj=c=>'ABCDEF'.includes(c);

function synth(seed){
  const r=rngOf(seed),out=[];let id=0;
  PUB.forEach((c,ci)=>{for(let i=0;i<c.n;i++){
    const cnt=c.L.map(m=>poisson(m*1.12,r));if(cnt.reduce((a,b)=>a+b,0)===0)cnt[7]=1;
    let seq=[],last=-1;
    while(cnt.some(v=>v>0)){
      let opts=cnt.map((v,j)=>v>0&&j!==last?v:0),tot=opts.reduce((a,b)=>a+b,0);
      if(!tot){opts=cnt.slice();tot=opts.reduce((a,b)=>a+b,0)}
      let u=r()*tot,j=0;while(u>=opts[j]){u-=opts[j];j++}
      seq.push(LET[j]);cnt[j]--;last=j}
    if(ci===3||ci===4){const first=ci===3?'D':'F',second=ci===3?'F':'D';
      const pos=seq.map((c,k)=>c==='D'||c==='F'?k:-1).filter(k=>k>=0);
      const nf=seq.filter(c=>c===first).length;pos.forEach((k,q)=>seq[k]=q<nf?first:second)}
    const exp=i<NEXP[ci]?'Expert':i<NADV[ci]?'Advanced':'Standard';
    id++;out.push({id:'Syn'+String(id).padStart(2,'0'),word:collapse(seq.join('')),exp,ref:ci+1})}});
  return out}

function parseCorpus(txt){
  const rows=[];for(const raw of txt.split(/\r?\n/)){const l=raw.trim();if(!l||l.startsWith('#'))continue;
    const f=l.split(/[,;\t]/).map(s=>s.trim());let id,word,exp='',ref='';
    if(f.length===1){word=f[0];id='M'+(rows.length+1)}else{[id,word,exp='',ref='']=f}
    word=(word||'').toUpperCase().replace(/[^A-H]/g,'');if(!word)continue;
    const e=/^e/i.test(exp)?'Expert':/^a/i.test(exp)?'Advanced':/^s/i.test(exp)?'Standard':'';
    rows.push({id,word:collapse(word),exp:e,ref:ref&&!isNaN(+ref)?+ref:null})}
  return rows}

function perturb(rows,o,seed){
  const r=rngOf(seed);
  return rows.map(m=>{let w=[...m.word];
    if(o.mergeGH)w=w.map(c=>c==='H'?'G':c);
    if(o.dropMinor){w=w.filter(isMaj);if(!w.length)w=['G']}
    if(o.sub>0)w=w.map(c=>{if(r()<o.sub){let n;do{n=LET[Math.floor(r()*8)]}while(n===c);return n}return c});
    if(o.del>0){const k=w.filter(()=>r()>=o.del);w=k.length?k:[w[0]]}
    if(o.shuffle)for(let i=w.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[w[i],w[j]]=[w[j],w[i]]}
    return {...m,word:collapse(w.join(''))}})}

function weights(mode,noise,seed){
  let W=WPUB.map(r=>r.slice());
  if(mode==='uniform')W=W.map((r,i)=>r.map((v,j)=>i===j?0:1));
  if(noise>0){const r=rngOf(seed);for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){const f=1+(2*r()-1)*noise;W[i][j]*=f;W[j][i]=W[i][j]}}
  const A=W.map((r,i)=>r.reduce((s,v,j)=>j===i?s:s+v,0)/7);
  return {W,A}}

function lev(a,b,W,A){
  const ia=[...a].map(c=>LET.indexOf(c)),ib=[...b].map(c=>LET.indexOf(c)),m=ib.length;
  let prev=new Float64Array(m+1),cur=new Float64Array(m+1);
  for(let j=1;j<=m;j++)prev[j]=prev[j-1]+A[ib[j-1]];
  for(let i=1;i<=ia.length;i++){cur[0]=prev[0]+A[ia[i-1]];
    for(let j=1;j<=m;j++){const x=ia[i-1],y=ib[j-1];
      cur[j]=Math.min(prev[j]+A[x],cur[j-1]+A[y],prev[j-1]+(x===y?0:W[x][y]))}
    [prev,cur]=[cur,prev]}
  return prev[m]}

function distMatrix(rows,W,A){const n=rows.length,D=[...Array(n)].map(()=>new Float64Array(n));
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)D[i][j]=D[j][i]=lev(rows[i].word,rows[j].word,W,A);return D}

function jacobi(S){const n=S.length,a=S.map(r=>Float64Array.from(r)),v=[...Array(n)].map((_,i)=>{const r=new Float64Array(n);r[i]=1;return r});
  for(let sw=0;sw<80;sw++){let off=0;for(let p=0;p<n;p++)for(let q=p+1;q<n;q++)off+=a[p][q]*a[p][q];if(off<1e-18)break;
    for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){const apq=a[p][q];if(Math.abs(apq)<1e-15)continue;
      const th=(a[q][q]-a[p][p])/(2*apq),t=(th>=0?1:-1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c;
      for(let k=0;k<n;k++){const x=a[k][p],y=a[k][q];a[k][p]=c*x-s*y;a[k][q]=s*x+c*y}
      for(let k=0;k<n;k++){const x=a[p][k],y=a[q][k];a[p][k]=c*x-s*y;a[q][k]=s*x+c*y}
      for(let k=0;k<n;k++){const x=v[k][p],y=v[k][q];v[k][p]=c*x-s*y;v[k][q]=s*x+c*y}}}
  const idx=[...Array(n).keys()].sort((i,j)=>a[j][j]-a[i][i]);
  return {vals:idx.map(i=>a[i][i]),vecs:idx.map(i=>v.map(r=>r[i]))}}

// classical (Torgerson) MDS; returns coords (n x dims) and share of positive variance kept
function embed(D,dims){const n=D.length,D2=D.map(r=>Array.from(r,x=>x*x));
  const rm=D2.map(r=>r.reduce((a,b)=>a+b,0)/n),gm=rm.reduce((a,b)=>a+b,0)/n;
  const B=D2.map((r,i)=>r.map((x,j)=>-0.5*(x-rm[i]-rm[j]+gm)));
  const {vals,vecs}=jacobi(B),pos=vals.filter(x=>x>1e-9),k=Math.min(dims,pos.length);
  const X=[...Array(n)].map((_,i)=>Array.from({length:k},(_,d)=>vecs[d][i]*Math.sqrt(vals[d])));
  const tot=pos.reduce((a,b)=>a+b,0);return {X,expl:tot?pos.slice(0,k).reduce((a,b)=>a+b,0)/tot:1}}

function kmeans(X,k,nInit,r){const n=X.length,d=X[0].length,d2=(a,b)=>{let s=0;for(let i=0;i<d;i++){const t=a[i]-b[i];s+=t*t}return s};
  if(k>=n)return X.map((_,i)=>i);let best=null,bi=Infinity;
  for(let it=0;it<nInit;it++){const C=[X[Math.floor(r()*n)].slice()];
    while(C.length<k){const w=X.map(x=>Math.min(...C.map(c=>d2(x,c)))),t=w.reduce((a,b)=>a+b,0);let u=r()*t,j=0;while(j<n-1&&u>=w[j]){u-=w[j];j++}C.push(X[j].slice())}
    let lab=new Array(n).fill(-1);
    for(let s=0;s<100;s++){let ch=false;
      for(let i=0;i<n;i++){let bj=0,bd=Infinity;for(let j=0;j<k;j++){const v=d2(X[i],C[j]);if(v<bd){bd=v;bj=j}}if(lab[i]!==bj){lab[i]=bj;ch=true}}
      if(!ch)break;
      for(let j=0;j<k;j++){const m=X.filter((_,i)=>lab[i]===j);if(!m.length){C[j]=X[Math.floor(r()*n)].slice();continue}for(let q=0;q<d;q++)C[j][q]=m.reduce((a,x)=>a+x[q],0)/m.length}}
    const inert=X.reduce((a,x,i)=>a+d2(x,C[lab[i]]),0);if(inert<bi-1e-12){bi=inert;best=lab.slice()}}
  return best}

function silhouette(D,lab,idx){idx=idx||lab.map((_,i)=>i);const ks=[...new Set(idx.map(i=>lab[i]))];if(ks.length<2)return NaN;let s=0;
  for(const i of idx){const by={};for(const j of idx){if(j===i)continue;(by[lab[j]]=by[lab[j]]||[]).push(D[i][j])}
    const own=by[lab[i]];if(!own){continue}const a=own.reduce((x,y)=>x+y,0)/own.length;
    let b=Infinity;for(const k of ks)if(k!==lab[i]&&by[k])b=Math.min(b,by[k].reduce((x,y)=>x+y,0)/by[k].length);
    s+=Math.max(a,b)>0?(b-a)/Math.max(a,b):0}
  return s/idx.length}

function ari(x,y){const n=x.length,c2=v=>v*(v-1)/2,t={},a={},b={};
  for(let i=0;i<n;i++){const k=x[i]+'|'+y[i];t[k]=(t[k]||0)+1;a[x[i]]=(a[x[i]]||0)+1;b[y[i]]=(b[y[i]]||0)+1}
  const s=Object.values(t).reduce((p,v)=>p+c2(v),0),sa=Object.values(a).reduce((p,v)=>p+c2(v),0),sb=Object.values(b).reduce((p,v)=>p+c2(v),0),e=sa*sb/c2(n),mx=(sa+sb)/2;
  return mx===e?1:(s-e)/(mx-e)}

function permT(a,b,r,N=4000){const mean=v=>v.reduce((p,q)=>p+q,0)/v.length;if(a.length<2||b.length<2)return {diff:NaN,p:NaN};
  const obs=mean(a)-mean(b),all=a.concat(b),na=a.length;let c=0;
  for(let k=0;k<N;k++){for(let i=all.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[all[i],all[j]]=[all[j],all[i]]}
    if(Math.abs(mean(all.slice(0,na))-mean(all.slice(na)))>=Math.abs(obs)-1e-12)c++}
  return {diff:obs,p:(c+1)/(N+1)}}

function wordStats(w){const L=LET.split('').map(c=>[...w].filter(x=>x===c).length),maj=L.slice(0,6).reduce((a,b)=>a+b,0);
  return {len:w.length,maj,min:w.length-maj,pmaj:maj/w.length*100,uniq:L.slice(0,6).filter(v=>v>0).length,L}}

// full two-step pipeline
function run(rows,o){
  const {W,A}=weights(o.wmode,o.wnoise,o.seed+7);
  const D=distMatrix(rows,W,A),{X,expl}=embed(D,o.dims),r=rngOf(o.seed);
  let maj=kmeans(X,o.k1,o.nInit,r);
  const st=rows.map(m=>wordStats(m.word));
  const meanMaj=j=>{const v=st.filter((_,i)=>maj[i]===j);return v.reduce((a,s)=>a+s.maj,0)/(v.length||1)};
  const order=[...Array(o.k1).keys()].sort((p,q)=>meanMaj(q)-meanMaj(p));maj=maj.map(j=>order.indexOf(j));
  const silMaj=silhouette(D,maj);const subSil=[];let lab=new Array(rows.length).fill(0),next=0;
  for(let m=0;m<o.k1;m++){const idx=maj.map((v,i)=>v===m?i:-1).filter(i=>i>=0);
    let k=o.subFixed&&o.k1===2?[2,4][m]:null;
    let Xs;if(o.reembed){Xs=embed(idx.map(i=>idx.map(j=>D[i][j])),o.dims).X}else Xs=idx.map(i=>X[i]);
    let sub;
    if(!k){let bs=-2;for(let kk=2;kk<=Math.min(5,idx.length-1);kk++){const s0=kmeans(Xs,kk,Math.max(20,o.nInit>>2),r),lf=new Array(rows.length);idx.forEach((i,q)=>lf[i]=s0[q]);const s=silhouette(D,lf,idx);if(s>bs){bs=s;sub=s0;k=kk}}
      if(!sub){sub=idx.map(()=>0);k=1}}
    else sub=kmeans(Xs,Math.min(k,idx.length),o.nInit,r);
    const lf=new Array(rows.length);idx.forEach((i,q)=>lf[i]=sub[q]);subSil.push(k>1?silhouette(D,lf,idx):NaN);
    const ks=[...new Set(sub)],ml=s=>{const v=idx.filter((_,q)=>sub[q]===s);return v.reduce((a,i)=>a+st[i].len,0)/v.length};
    ks.sort((p,q)=>ml(q)-ml(p)).forEach(s=>{idx.forEach((i,q)=>{if(sub[q]===s)lab[i]=next});next++})}
  return {D,X,expl,maj,lab,silMaj,subSil,st,W,A,nClust:next}}

// best one-to-one relabelling of found clusters onto reference labels (1-based ref)
function matchTo(lab,ref){const ks=[...new Set(lab)].sort((a,b)=>a-b),rs=[...new Set(ref)].sort((a,b)=>a-b);
  const ov=(k,r)=>lab.filter((v,i)=>v===k&&ref[i]===r).length;let best=null,bs=-1;
  if(ks.length<=7&&rs.length<=7){const perm=(arr,l)=>l===0?[[]]:arr.flatMap((x,i)=>perm(arr.filter((_,j)=>j!==i),l-1).map(p=>[x,...p]));
    const take=Math.min(ks.length,rs.length);
    for(const p of perm(rs,take)){const s=p.reduce((a,r,i)=>a+ov(ks[i],r),0);if(s>bs){bs=s;best=p}}}
  const map={};ks.forEach((k,i)=>map[k]=best&&best[i]!=null?best[i]-1:100+k);return map}

if(typeof module!=='undefined')module.exports={LET,WPUB,AVGPUB,PUB,synth,parseCorpus,perturb,weights,lev,distMatrix,jacobi,embed,kmeans,silhouette,ari,permT,wordStats,run,matchTo,rngOf,collapse};
