import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const levels=JSON.parse(fs.readFileSync(new URL('../dist/levels.json',import.meta.url)));
// Enumerate whole ships independently of the generator's row-based search.
function solutions(level){
 const n=level.size, found=new Map();
 function visit(k,cells,blocked,rows,cols){
  if(k===level.fleet.length){
   if(rows.some((v,i)=>v!==level.rows[i])||cols.some((v,i)=>v!==level.cols[i]))return;
   if(Object.entries(level.clues).some(([i,v])=>cells.has(Number(i))!==(v===1)))return;
   const key=[...cells].sort((a,b)=>a-b).join(',');found.set(key,[...cells]);return;
  }
  const length=level.fleet[k];
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)for(const [dr,dc] of length===1?[[0,1]]:[[0,1],[1,0]]){
   const ship=Array.from({length},(_,i)=>[r+dr*i,c+dc*i]);
   if(ship.some(([r,c])=>r>=n||c>=n||blocked.has(r*n+c)))continue;
   const rr=[...rows],cc=[...cols];for(const [r,c] of ship){rr[r]++;cc[c]++}
   if(rr.some((v,i)=>v>level.rows[i])||cc.some((v,i)=>v>level.cols[i]))continue;
   const next=new Set(cells),boundary=new Set(blocked);
   for(const [r,c] of ship){next.add(r*n+c);for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)if(r+dr>=0&&r+dr<n&&c+dc>=0&&c+dc<n)boundary.add((r+dr)*n+c+dc)}
   visit(k+1,next,boundary,rr,cc);
  }
 }
 visit(0,new Set(),new Set(),Array(n).fill(0),Array(n).fill(0));return [...found.values()];
}
for(const level of levels.filter(l=>l.type==='bimaru'))test(`${level.title}: displayed clues permit exactly one legal fleet`,()=>{const boards=solutions(level);assert.equal(boards.length,1,JSON.stringify(boards));assert.deepEqual([...boards[0]].sort((a,b)=>a-b),level.solution.flatMap((v,i)=>v===1?[i]:[]))});
test('uniqueness checker detects an ambiguous puzzle',()=>{const puzzle={size:3,fleet:[1,1],rows:[1,0,1],cols:[1,0,1],clues:{}};assert.equal(solutions(puzzle).length,2)});
