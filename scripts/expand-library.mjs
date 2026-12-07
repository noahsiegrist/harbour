import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {execFileSync} from 'node:child_process';
import {rotateCable,tapMove,toggleSolution} from '../dist/tap-games.js';
import {slideMove,iceSolution,slideSolution,slideGoal} from '../dist/slide-games.js';
const levels=JSON.parse(fs.readFileSync('dist/levels.json'));
const add=l=>{if(!levels.some(old=>old.id===l.id))levels.push(l)};
let seed=20261201;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};const pick=items=>items[Math.floor(random()*items.length)];
const dir=[[-1,0,1,4],[0,1,2,8],[1,0,4,1],[0,-1,8,2]];
function tree(n){const b=Array(n*n).fill(0),seen=new Set([0]);while(seen.size<b.length){const edges=[];for(const i of seen){const r=Math.floor(i/n),c=i%n;for(const [dr,dc,p,o] of dir)if(r+dr>=0&&r+dr<n&&c+dc>=0&&c+dc<n&&!seen.has((r+dr)*n+c+dc))edges.push([i,(r+dr)*n+c+dc,p,o])}const [i,j,p,o]=pick(edges);b[i]|=p;b[j]|=o;seen.add(j)}return b}
for(const type of ['lights','stars'])for(let i=levels.filter(l=>l.type===type).length;i<8;i++){
 const l={id:`${type}-${i+1}`,type,collection:type,order:i,size:4,title:(type==='lights'?['','','','','Schneefunkeln','Lichter im Wald','Die letzte Laterne','Winterruhe']:['','','','Polarlicht','Sternentanz','Frostiges Funkeln','Himmelsmuster','Die längste Nacht'])[i]};
 let b,answer;do{b=Array(16).fill(0);const positions=Array.from({length:16},(_,k)=>k);for(let k=positions.length-1;k>0;k--){const j=Math.floor(random()*(k+1));[positions[k],positions[j]]=[positions[j],positions[k]]}for(const index of positions.slice(0,Math.min(i+3,10)))b=tapMove(l,b,index);answer=toggleSolution(l,b)}while(answer.length<Math.min(3+i,7));
 add({...l,start:b});
}
for(let i=3;i<8;i++){const solution=tree(4);const start=solution.map(mask=>{for(let j=Math.floor(random()*4);j>0;j--)mask=rotateCable(mask);return mask});add({id:`network-${i+1}`,type:'network',collection:'network',order:i,size:4,source:0,title:['','','','Festbeleuchtung','Verzweigte Wünsche','Licht im Wald','Goldene Fenster','Die ganze Stadt'][i],start,solution})}
// Build an independent batch in a temporary directory, never overwrite released levels.
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'harbour-levels-'));try{
 fs.mkdirSync(path.join(temp,'dist'));execFileSync('python3',[path.resolve('scripts/generate.py')],{cwd:temp});
 const ships=JSON.parse(fs.readFileSync(path.join(temp,'dist/levels.json')));
 for(let i=4;i<8;i++)add({...ships[i],type:'bimaru',collection:'bimaru',order:i,title:['Eisbrecher','Nordwind','Schneeflotte','Heimathafen'][i-4]});
}finally{fs.rmSync(temp,{recursive:true,force:true})}
const pictures=[['00100','01110','01110','11111','00100'],['00100','00100','01110','01110','11111'],['10101','01110','11111','01110','10101'],['11111','10101','11111','10101','11111']];
for(let i=0;i<pictures.length;i++)add({id:`picture-${i+5}`,type:'nonogram',collection:'nonogram',order:i+4,title:['Weihnachtsglocke','Kerzenschein','Schneekristall','Ein Päckchen'][i],size:5,solution:pictures[i].join('').split('').map(v=>v==='1'?1:2)});
for(let i=0;i<8;i++){
 let solution=slideGoal.slice(),previous=-1;const l={type:'slide',size:3};
 do{
  solution=slideGoal.slice();previous=-1;
  for(let j=0;j<6+i*3;j++){
   const gap=solution.indexOf(0),options=solution.flatMap((v,k)=>k!==previous&&Math.abs(Math.floor(k/3)-Math.floor(gap/3))+Math.abs(k%3-gap%3)===1?[k]:[]);
   const index=pick(options);previous=gap;solution=slideMove(l,solution,index);
  }
 }while(slideSolution(solution).length<4+i);
 add({id:`slide-${i+1}`,type:'slide',collection:'slide',order:i,size:3,title:['Das erste Päckchen','Auf dem Gabentisch','Schleifentausch','Alles an seinen Platz','Die Geschenkewerkstatt','Bunte Überraschung','Kurz vor der Bescherung','Ordnung unterm Baum'][i],start:solution});
}
for(let i=0;i<8;i++){
 const size=5,minMoves=[2,3,4,4,5,5,6,7][i];let found;
 for(let attempt=0;attempt<10000&&!found;attempt++){
  const walls=[];while(walls.length<5+i%3){const w=Math.floor(random()*25);if(!walls.includes(w))walls.push(w)}
  const floor=Array.from({length:25},(_,j)=>j).filter(j=>!walls.includes(j));const start=Array(25).fill(0);start[pick(floor)]=1;
  const goal=pick(floor),l={type:'ice',size,walls,goal};const route=iceSolution(l,start);
  if(!route||route.length<minMoves||route.length>minMoves+2)continue;
  // Every stop reachable from the start must still have a route to the goal.
  const seen=new Set([start.indexOf(1)]),queue=[start];let safe=true;
  for(let head=0;head<queue.length&&safe;head++)for(let d=0;d<4;d++){
   const b=slideMove(l,queue[head],d),pos=b.indexOf(1);if(seen.has(pos))continue;
   seen.add(pos);if(!iceSolution(l,b)){safe=false;break}queue.push(b);
  }
  if(safe)found={...l,start};
 }
 if(!found)throw Error(`Could not generate safe ice level ${i+1}`);
 add({...found,id:`ice-${i+1}`,collection:'ice',order:i,title:['Die erste Rutschpartie','Um die Ecke','Frostige Wege','Der zugefrorene Teich','Zwischen den Felsen','Winterlabyrinth','Spuren im Eis','Heimweg im Schnee'][i]});
}
fs.writeFileSync('dist/levels.json',JSON.stringify(levels,null,2)+'\n');
console.log(Object.fromEntries([...new Set(levels.map(l=>l.type))].map(type=>[type,levels.filter(l=>l.type===type).length])));
