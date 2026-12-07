import fs from 'node:fs';
import {rotateCable,tapMove,toggleSolution} from '../dist/tap-games.js';
// New IDs are append-only. Re-running never changes an existing level or save.
const levels=JSON.parse(fs.readFileSync('dist/levels.json'));
function add(level){if(!levels.some(old=>old.id===level.id))levels.push(level)}
function tree(size,seed){
 const board=Array(size*size).fill(0),seen=new Set([0]);
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const queue=[0];
 while(queue.length){const i=queue.at(-1),r=Math.floor(i/size),c=i%size;
  const choices=[[-1,0,1,4],[0,1,2,8],[1,0,4,1],[0,-1,8,2]].filter(([dr,dc])=>r+dr>=0&&r+dr<size&&c+dc>=0&&c+dc<size&&!seen.has((r+dr)*size+c+dc));
  if(!choices.length){queue.pop();continue}
  const [dr,dc,port,opposite]=choices[Math.floor(random()*choices.length)],j=(r+dr)*size+c+dc;
  board[i]|=port;board[j]|=opposite;seen.add(j);queue.push(j);
 }
 return board;
}
for(let i=0;i<3;i++){
 const size=i===0?3:4,solution=tree(size,41+i*137);
 const start=solution.map((mask,index)=>{for(let j=0;j<(index*7+i+1)%4;j++)mask=rotateCable(mask);return mask});
 add({id:`network-${i+1}`,type:'network',collection:'network',order:i,size,source:0,title:['Der erste Funke','Am Weihnachtsbaum','Ein Meer aus Licht'][i],start,solution});
 const level={id:`stars-${i+1}`,type:'stars',collection:'stars',order:i,size:4,title:['Sternschnuppe','Wintersternbild','Mitternachtszauber'][i]};
 let board=Array(16).fill(0);for(const index of [[1,6,12],[0,5,7,10,15],[0,2,5,7,9,10,13,15]][i])board=tapMove(level,board,index);
 add({...level,start:board});
 console.log(`${level.title}: ${toggleSolution(level,board).length} taps to solve`);
}
fs.writeFileSync('dist/levels.json',JSON.stringify(levels,null,2)+'\n');
