const fs = require('fs');
let code = ['engine', 'levels'].map((n) => fs.readFileSync(n + '.js', 'utf8')).join('\n');
eval(
  code +
    `
let errors=[];
for(let [i,s] of stages.entries()){
 const g=ready(s),msgs=[];
 for(const q of s.paths){
 launch(s,g,q);for(let t=0;t<2200&&!g.won;t++)advance(s,g,(k,a)=>{if(k==='blocked')msgs.push(a+' '+g.p.map(Math.round))});
 }
 if(!g.won)errors.push([i+1,s.name,msgs,g.p.map(Math.round),g.lit])
}
console.log('参考航线',stages.length-errors.length,errors);if(errors.length)process.exitCode=1
`,
);
eval(
  code +
    `
function run(s,paths){let g=ready(s);for(let q of paths){if(!launch(s,g,q))return;for(let t=0;t<1800&&!g.won;t++)advance(s,g,()=>{})}
 return g.won&&g.bonus&&g.cost[0]+g.cost[1]<s.par*1.14
}
let missing=[];
for(let [i,s] of stages.entries()){
 let found=false;
 for(let [k,seg] of s.paths.entries())for(let j=1;j<seg.length;j++){
 let copy=s.paths.map(z=>z.slice());copy[k].splice(j,0,s.bonus);if(run(s,copy))found=true
 }
 if(!found||s.rocks.some(r=>dist(r,s.bonus)<r[2]+16)||s.way.some(q=>dist(q,s.bonus)<26))missing.push([i+1,s.bonus,found])
}
console.log('待调整扇贝',missing);if(missing.length)process.exitCode=1
`,
);
