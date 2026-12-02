// Run: node tests/test.js   (Node 18 or later, no dependencies)
const c=require('../src/core.js'),fs=require('fs'),assert=require('assert');
const rows=c.parseCorpus(fs.readFileSync(__dirname+'/../data/supp_table4_words.csv','utf8'));
let n=0;const ok=(cond,msg)=>{assert(cond,msg);n++;console.log('ok',msg)};
ok(rows.length===51,'51 meditation words parsed');
const {A}=c.weights('pub',0,1);ok(A.every((v,i)=>Math.abs(+v.toFixed(1)-c.AVGPUB[i])<1e-9),'insertion/deletion costs equal published Fig. 4C Avg row');
for(let k=1;k<=6;k++){const s=rows.filter(r=>r.ref===k).map(r=>c.wordStats(r.word)),m=f=>+(s.reduce((a,x)=>a+f(x),0)/s.length).toFixed(1);
  ok(s.length===c.PUB[k-1].n&&m(x=>x.len)===c.PUB[k-1].len&&c.LET.split('').every((_,q)=>m(x=>x.L[q])===c.PUB[k-1].L[q]),`cluster ${k} word statistics equal Fig. 6A`)}
ok(c.lev('ABC','ABC',c.WPUB,A)===0,'edit distance of identical words is zero');
ok(Math.abs(c.lev('A','B',c.WPUB,A)-15.9)<1e-9,'substitution cost A to B equals 15.9');
const res=c.run(rows,{wmode:'pub',wnoise:0,seed:1,dims:10,k1:2,nInit:1000,subFixed:true,reembed:false}),ref=rows.map(r=>r.ref);
const sz=[0,0];res.maj.forEach(m=>sz[m]++);ok(sz[0]===16&&sz[1]===35,'major clusters of 16 and 35 meditations');
ok(Math.abs(res.silMaj-0.27)<0.005,'major-split silhouette 0.27');
ok(c.ari(res.maj,ref.map(x=>x<=2?0:1))===1,'major split identical to published');
ok(c.ari(res.lab,ref)>0.8,'six-cluster agreement with published above 0.8');
console.log(`\n${n} checks passed`);
