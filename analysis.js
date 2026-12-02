// Full replication analysis on Supplementary Table 4 words. Usage: node analysis.js > results.json
const c=require('../src/core.js');const fs=require('fs');
const rows=c.parseCorpus(fs.readFileSync(__dirname+'/../data/supp_table4_words.csv','utf8')),ref=rows.map(r=>r.ref),refMaj=ref.map(x=>x<=2?0:1);
const base={wmode:'pub',wnoise:0,seed:1,dims:10,k1:2,nInit:1000,subFixed:true,reembed:false};
const out={};const mean=v=>v.reduce((a,b)=>a+b,0)/v.length,sd=v=>{const m=mean(v);return Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/(v.length-1))};
// 1. descriptive reproduction of Fig 6A
out.fig6a=[1,2,3,4,5,6].map(k=>{const s=rows.filter(r=>r.ref===k).map(r=>c.wordStats(r.word));return {cluster:k,n:s.length,len:mean(s.map(x=>x.len)),maj:mean(s.map(x=>x.maj)),min:mean(s.map(x=>x.min)),L:c.LET.split('').map((_,q)=>mean(s.map(x=>x.L[q])))}});
const st=rows.map(r=>c.wordStats(r.word));
out.byExperience=['Standard','Advanced','Expert'].map(e=>{const s=st.filter((_,i)=>rows[i].exp===e);return {e,n:s.length,len:mean(s.map(x=>x.len)),maj:mean(s.map(x=>x.maj)),uniq:mean(s.map(x=>x.uniq))}});
// 2. main replication
const D=c.distMatrix(rows,c.WPUB,c.weights('pub',0,1).A);
out.publishedLabels={silMajor:c.silhouette(D,refMaj),silSub:[c.silhouette(D,ref.map(x=>x-1),ref.map((x,i)=>x<=2?i:-1).filter(i=>i>=0)),c.silhouette(D,ref.map(x=>x-1),ref.map((x,i)=>x>2?i:-1).filter(i=>i>=0))]};
const variants={main:base,reembed:{...base,reembed:true},autoK:{...base,subFixed:false},uniformWeights:{...base,wmode:'uniform'},dims5:{...base,dims:5},dims20:{...base,dims:20}};
out.variants={};
for(const [k,o] of Object.entries(variants)){const r=c.run(rows,o),m=c.matchTo(r.lab,ref),sz=[0,0];r.maj.forEach(x=>sz[x]++);
  out.variants[k]={expl:r.expl,majorSizes:sz,silMajor:r.silMaj,silSub:r.subSil,ariMajor:c.ari(r.maj,refMaj),ari6:c.ari(r.lab,ref),nClusters:r.nClust,
   moved:rows.map((x,i)=>({id:x.id,word:x.word,pub:x.ref,found:m[r.lab[i]]+1})).filter(x=>x.pub!==x.found)}}
// 3. seed stability (20 k-means seeds)
const ss=[];for(let s=1;s<=20;s++){const r=c.run(rows,{...base,seed:s,nInit:300});ss.push([c.ari(r.maj,refMaj),c.ari(r.lab,ref)])}
out.seedStability={ariMajor:ss.map(x=>x[0]),ari6:ss.map(x=>x[1])};
// 4. hypothesis tests (permutation, two-sided and one-sided, 50000 perms)
const r0=c.rngOf(2026),E=rows.map((x,i)=>x.exp==='Expert'?i:-1).filter(i=>i>=0),O=rows.map((x,i)=>x.exp!=='Expert'?i:-1).filter(i=>i>=0);
function perm1(a,b,N=50000){const obs=mean(a)-mean(b),all=a.concat(b);let c2=0,c1=0;for(let k=0;k<N;k++){for(let i=all.length-1;i>0;i--){const j=Math.floor(r0()*(i+1));[all[i],all[j]]=[all[j],all[i]]}const d=mean(all.slice(0,a.length))-mean(all.slice(a.length));if(Math.abs(d)>=Math.abs(obs)-1e-12)c2++;if(d>=obs-1e-12)c1++}return {meanA:mean(a),meanB:mean(b),pTwo:(c2+1)/(N+1),pOne:(c1+1)/(N+1)}}
const ce=i=>st[i].L[2]+st[i].L[4],M1=ref.map((x,i)=>x<=2?i:-1).filter(i=>i>=0),M2=ref.map((x,i)=>x>2?i:-1).filter(i=>i>=0);
out.tests={expertLen:perm1(E.map(i=>st[i].len),O.map(i=>st[i].len)),expertMaj:perm1(E.map(i=>st[i].maj),O.map(i=>st[i].maj)),expertUniq:perm1(E.map(i=>st[i].uniq),O.map(i=>st[i].uniq)),
  majorCE:perm1(M1.map(ce),M2.map(ce)),majorLen:perm1(M1.map(i=>st[i].len),M2.map(i=>st[i].len))};
// 5. perturbation sweeps (20 repeats, 300 restarts), agreement with unperturbed main run
const main=c.run(rows,base);out.sweeps={};
const sweep=(name,levels,mk)=>{out.sweeps[name]=levels.map(l=>{const a2=[],a6=[],sil=[];for(let k=0;k<20;k++){const [P,o]=mk(l,k);const r=c.run(P,o);a2.push(c.ari(r.maj,main.maj));a6.push(c.ari(r.lab,main.lab));sil.push(r.silMaj)}
  return {level:l,ariMajor:mean(a2),ariMajorSD:sd(a2),ari6:mean(a6),ari6SD:sd(a6),silMajor:mean(sil)}})};
const fast={...base,nInit:300};
sweep('substitution',[0,0.05,0.1,0.2,0.3],(l,k)=>[c.perturb(rows,{sub:l},1000+k),{...fast,seed:50+k}]);
sweep('deletion',[0,0.05,0.1,0.2,0.3],(l,k)=>[c.perturb(rows,{del:l},2000+k),{...fast,seed:50+k}]);
sweep('weightNoise',[0,0.1,0.25,0.5],(l,k)=>[rows,{...fast,wnoise:l,seed:50+k}]);
out.recoding={};for(const f of ['mergeGH','dropMinor','shuffle']){const a2=[],a6=[];for(let k=0;k<20;k++){const r=c.run(c.perturb(rows,{[f]:true},3000+k),{...fast,seed:50+k});a2.push(c.ari(r.maj,main.maj));a6.push(c.ari(r.lab,main.lab))}out.recoding[f]={ariMajor:mean(a2),ariMajorSD:sd(a2),ari6:mean(a6),ari6SD:sd(a6)}}
console.log(JSON.stringify(out,(k,v)=>typeof v==='number'?+v.toFixed(4):v,1));
