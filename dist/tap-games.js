import {isSlideGame,slideMove,slideHint} from './slide-games.js';
// Cable ports clockwise: north=1, east=2, south=4, west=8.
export const directions=[[-1,0,1,4],[0,1,2,8],[1,0,4,1],[0,-1,8,2]];
export const isToggle=level=>level.type==='lights'||level.type==='stars';
export const isTapGame=level=>isToggle(level)||level.type==='network'||isSlideGame(level);
export const rotateCable=mask=>((mask<<1)&15)|(mask>>3);
export function cableOrientations(mask){return [...new Set([mask,rotateCable(mask),rotateCable(rotateCable(mask)),rotateCable(rotateCable(rotateCable(mask)))])]}
export function tapMove(level,board,index){
 if(isSlideGame(level))return slideMove(level,board,index);
 const next=[...board],n=level.size,r=Math.floor(index/n),c=index%n;
 if(level.type==='network'){next[index]=rotateCable(next[index]);return next}
 if(level.type==='stars'){
  for(let i=0;i<next.length;i++)if(Math.floor(i/n)===r||i%n===c)next[i]^=1;
 }else{
  for(const [dr,dc] of [[0,0],[-1,0],[1,0],[0,-1],[0,1]])if(r+dr>=0&&r+dr<n&&c+dc>=0&&c+dc<n)next[(r+dr)*n+c+dc]^=1;
 }
 return next;
}
export function networkState(level,board){
 const n=level.size,source=level.source??0,powered=new Set([source]),queue=[source],loose=[];
 const neighbour=(i,dr,dc)=>{const r=Math.floor(i/n)+dr,c=i%n+dc;return r>=0&&r<n&&c>=0&&c<n?r*n+c:-1};
 for(let i=0;i<board.length;i++)if(directions.some(([dr,dc,port,opposite])=>{
  if(!(board[i]&port))return false;const j=neighbour(i,dr,dc);return j<0||!(board[j]&opposite);
 }))loose.push(i);
 while(queue.length){const i=queue.pop();for(const [dr,dc,port,opposite] of directions){
  const j=neighbour(i,dr,dc);
  if(j>=0&&(board[i]&port)&&(board[j]&opposite)&&!powered.has(j)){powered.add(j);queue.push(j)}
 }}
 return {powered,loose,complete:powered.size===board.length&&loose.length===0};
}
// Solve the current toggle board over GF(2). Free variables are set to zero.
// This gives a valid continuation, including after arbitrary player moves.
export function toggleSolution(level,board){
 const count=board.length,zero=Array(count).fill(0);
 const effects=zero.map((_,i)=>tapMove(level,zero,i));
 const matrix=board.map((v,r)=>[...effects.map(effect=>effect[r]),v]);
 const pivots=[];let row=0;
 for(let col=0;col<count&&row<count;col++){
  const pivot=matrix.findIndex((r,i)=>i>=row&&r[col]===1);if(pivot<0)continue;
  [matrix[row],matrix[pivot]]=[matrix[pivot],matrix[row]];
  for(let r=0;r<count;r++)if(r!==row&&matrix[r][col])for(let c=col;c<=count;c++)matrix[r][c]^=matrix[row][c];
  pivots.push(col);row++;
 }
 if(matrix.some(r=>r.slice(0,count).every(v=>v===0)&&r[count]===1))return null;
 return pivots.filter((col,r)=>matrix[r][count]===1);
}
export function hintMove(level,board){
 if(isSlideGame(level))return slideHint(level,board);
 if(level.type==='network'){
  if(networkState(level,board).complete)return null;
  const index=board.findIndex((v,i)=>v!==level.solution[i]);if(index<0)return null;
  const next=[...board];next[index]=level.solution[index];return {index,board:next};
 }
 if(isToggle(level)){
  const index=toggleSolution(level,board)?.[0];
  return index===undefined?null:{index,board:tapMove(level,board,index)};
 }
 const index=board.findIndex((v,i)=>v!==level.solution[i]&&!(i in (level.clues||{})));
 if(index<0)return null;
 const next=[...board];next[index]=level.solution[index];return {index,board:next};
}
