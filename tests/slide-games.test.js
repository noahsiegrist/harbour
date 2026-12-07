import test from 'node:test';import assert from 'node:assert/strict';
import {slideMove,slideSolution,iceSolution,validSlideBoard} from '../dist/slide-games.js';
import {move,solved,initial,validateSave,checkPuzzle} from '../dist/model.js';
test('ice slides to a wall or boundary, not stopping at a goal in passing',()=>{
 const l={type:'ice',size:4,walls:[7],goal:2,start:[1,...Array(15).fill(0)]};
 assert.deepEqual(slideMove(l,l.start,1),[0,0,0,1,...Array(12).fill(0)]);
 assert.equal(solved(l,slideMove(l,l.start,1)),false);
 assert.deepEqual(slideMove(l,l.start,0),l.start);
 const b=Array(16).fill(0);b[4]=1;assert.equal(slideMove(l,b,1)[6],1);
 assert.equal(solved({...l,goal:6},slideMove(l,b,1)),true);
});
test('gift tiles only move into adjacent gaps without row wrapping',()=>{
 const l={type:'slide',size:3,start:[1,2,3,4,5,6,7,0,8]};
 assert.deepEqual(move(l,l.start,8),[1,2,3,4,5,6,7,8,0]);
 assert.deepEqual(move(l,l.start,3),l.start);
 assert.deepEqual(slideMove(l,[1,2,0,3,4,5,6,7,8],3),[1,2,0,3,4,5,6,7,8]);
 assert.deepEqual(slideSolution(l.start),[8]);
 assert.equal(solved(l,move(l,l.start,8)),true);
});
test('ice hints find routes or report dead ends without inventing moves',()=>{
 const l={type:'ice',size:3,walls:[],goal:8};const b=[1,0,0,0,0,0,0,0,0];
 assert.equal(iceSolution(l,b).length,2);
 assert.equal(iceSolution({...l,goal:4},b),null);
});
test('saved slide boards reject duplicate pieces and impossible permutations',()=>{
 assert.equal(validSlideBoard([1,2,3,4,5,6,7,8,0]),true);
 assert.equal(validSlideBoard([2,1,3,4,5,6,7,8,0]),false);
 assert.equal(validSlideBoard([1,1,3,4,5,6,7,8,0]),false);
 const l={id:'ice-test',type:'ice',size:3,walls:[4],goal:8,start:[1,0,0,0,0,0,0,0,0]};
 const save={version:1,levels:{[l.id]:{board:[0,0,0,0,1,0,0,0,0]}}};
 assert.throws(()=>validateSave(save,[l]));
 assert.ok(checkPuzzle(l,initial(l)).message.length>0);
});

test('published levels remain solvable, including expert ice routes',async()=>{
 const {readFile}=await import('node:fs/promises');const levels=JSON.parse(await readFile(new URL('../dist/levels.json',import.meta.url)));
 for(const type of ['bimaru','nonogram','lights','network','stars','ice','slide'])assert.equal(levels.filter(l=>l.type===type).length,type==='ice'?16:8,type);
 assert.equal(new Set(levels.map(l=>l.id)).size,64);
 for(const l of levels.filter(l=>['ice','slide'].includes(l.type))){
  assert.equal(solved(l,l.start),false,l.id);
  const route=l.type==='ice'?iceSolution(l,l.start):slideSolution(l.start);assert.ok(route?.length,l.id);
  if(l.challenge){assert.equal(route.length,l.minimumMoves,l.id);assert.ok(route.length>=10,l.id)}
  let b=initial(l);for(const index of route)b=move(l,b,index);assert.equal(solved(l,b),true,l.id);
  if(l.type==='ice'){
   const seen=new Set([l.start.indexOf(1)]),queue=[l.start];
   for(let head=0;head<queue.length;head++)for(let direction=0;direction<4;direction++){
    const next=move(l,queue[head],direction),pos=next.indexOf(1);
    if(!seen.has(pos)){assert.ok(iceSolution(l,next),`${l.id}: dead end at ${pos}`);seen.add(pos);queue.push(next)}
   }
  }
  const save={version:1,current:l.id,levels:{[l.id]:{board:b,stars:3,moves:route.length,hints:0}}};assert.deepEqual(validateSave(save,levels),save);
 }
});
