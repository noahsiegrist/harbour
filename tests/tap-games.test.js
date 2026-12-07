import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,move,solved,validateSave,checkPuzzle} from '../dist/model.js';
import {networkState,rotateCable,hintMove} from '../dist/tap-games.js';

test('Sternenwende flips a whole row and column, with the intersection only once',()=>{
 const l={type:'stars',size:4,start:Array(16).fill(0)};
 const board=move(l,initial(l),5);
 assert.deepEqual(board,[0,1,0,0,1,1,1,1,0,1,0,0,0,1,0,0]);
 assert.deepEqual(move(l,board,5),l.start);
 assert.equal(solved(l,board),false);assert.equal(solved(l,l.start),true);
});
test('cables rotate clockwise and only reciprocal connections carry power',()=>{
 assert.equal(rotateCable(3),6);assert.equal(rotateCable(9),3);
 const l={type:'network',size:2,source:0,start:[6,8,3,8],solution:[6,8,3,8]};
 assert.equal(solved(l,l.start),true);
 assert.deepEqual([...networkState(l,[6,8,3,1]).powered].sort(),[0,1,2]);
 assert.deepEqual(networkState(l,[6,8,3,1]).loose,[2,3]);
 assert.equal(solved(l,[6,8,3,1]),false);
 assert.equal(solved(l,[2,8,2,8]),false,'separate connected pairs are not a complete network');
 // A different valid arrangement is accepted, not compared to a hidden answer.
 assert.equal(solved(l,[6,12,1,1]),true);
});
test('hints solve toggle games from the current board, including player mistakes',()=>{
 for(const type of ['lights','stars']){
  const l={type,size:4};let b=Array(16).fill(0);
  for(const i of [0,5,8,13,15])b=move(l,b,i);
  for(let count=0;count<16&&!solved(l,b);count++){
   const hint=hintMove(l,b);assert.ok(hint);assert.deepEqual(hint.board,move(l,b,hint.index));b=hint.board;
  }
  assert.equal(solved(l,b),true);
 }
});
test('new game saves accept playable state and reject changed cable shapes',()=>{
 const l={id:'network-test',type:'network',size:2,source:0,start:[6,8,3,8],solution:[6,8,3,8]};
 const save={version:1,current:l.id,levels:{[l.id]:{board:[12,1,6,2],moves:4,hints:0,stars:0}}};
 assert.deepEqual(validateSave(save,[l]),save);
 save.levels[l.id].board[0]=1;
 assert.throws(()=>validateSave(save,[l]));
 assert.match(checkPuzzle(l,[6,8,3,1]).message,/Kabel/);
 assert.deepEqual(checkPuzzle({type:'stars',size:2},[0,1,0,0]).errors,[1]);
});

test('all published bonus levels start unsolved and can be completed with legal moves',async()=>{
 const {readFile}=await import('node:fs/promises');const levels=JSON.parse(await readFile(new URL('../dist/levels.json',import.meta.url)));
 const bonus=levels.filter(l=>['network','stars'].includes(l.type));assert.equal(bonus.length,16);
 for(const l of bonus){
  let b=initial(l);assert.equal(solved(l,b),false,l.id);
  for(let steps=0;steps<64&&!solved(l,b);steps++){
   const hint=hintMove(l,b);assert.ok(hint,l.id);
   if(l.type==='network'){
    let rotated=b[hint.index],reachable=false;
    for(let turn=0;turn<4;turn++){if(rotated===hint.board[hint.index])reachable=true;rotated=rotateCable(rotated)}
    assert.ok(reachable,'hint must only rotate the existing cable shape');
   }
   b=hint.board;
  }
  assert.equal(solved(l,b),true,l.id);
  const save={version:1,current:l.id,levels:{[l.id]:{board:b,stars:1,moves:10,hints:4}}};
  assert.deepEqual(validateSave(save,levels),save);
 }
});
