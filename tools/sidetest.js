// 左右公平測試：同樣兩隊在每張 2 對 2 地圖左右對調各打一次，兩邊的勝場應該差不多。跑約五分鐘，請放到背景。node tools/sidetest.js
const cp=require('child_process');if(!process.env.P){Promise.all([0,1,2,3].map(i=>new Promise(r=>cp.execFile('node',[__filename],{env:{...process.env,P:String(i+1)}},(e,o)=>r(JSON.parse(o)))))).then(L=>{const T={};for(const l of L)for(const k in l)T[k]=(T[k]||0)+l[k];console.log(T)});return}
const SF=require('./load')();const ids=SF.ROSTER.map(r=>r.id),T={};const ST=SF.fits('duo');
for(let i=0;i<300;i++){const sd=5e6+i*4+ +process.env.P,p=SF.U.shuffle(ids,SF.U.rng(sd)).slice(0,4),st=ST[i%3].id;for(const sw of [0,1]){// 同樣兩隊，左右對調
 const q=sw?[p[1],p[0],p[3],p[2]]:p;const w=new SF.World({mode:'duo',stage:st,seed:sd,players:q.map((id,t)=>({id,team:t%2,ai:{lv:2}}))});SF.attachAI(w);let n=0;while(!w.rules.over&&n++<20000){w.step(SF.aiInputs(w));w.ev.length=0}const k=st+':'+w.rules.winner;T[k]=(T[k]||0)+1}}
process.stdout.write(JSON.stringify(T));
