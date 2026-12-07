export const isSlideGame=level=>level.type==='ice'||level.type==='slide';
export const slideGoal=[1,2,3,4,5,6,7,8,0];
export const iceDirections=[[-1,0],[0,1],[1,0],[0,-1]];
export function slideMove(level,board,index){
 const next=[...board],n=level.size;
 if(level.type==='ice'){
  if(!iceDirections[index])return next;
  const [dr,dc]=iceDirections[index],start=board.indexOf(1);let r=Math.floor(start/n),c=start%n;
  while(r+dr>=0&&r+dr<n&&c+dc>=0&&c+dc<n&&!level.walls.includes((r+dr)*n+c+dc)){r+=dr;c+=dc}
  next[start]=0;next[r*n+c]=1;return next;
 }
 const empty=board.indexOf(0);
 if(Math.abs(Math.floor(index/n)-Math.floor(empty/n))+Math.abs(index%n-empty%n)===1)[next[index],next[empty]]=[next[empty],next[index]];
 return next;
}
export function iceSolution(level,board){
 const start=board.indexOf(1),queue=[{position:start,path:[]}],seen=new Set([start]);
 for(let head=0;head<queue.length;head++){
  const {position,path}=queue[head];if(position===level.goal)return path;
  const b=Array(level.size**2).fill(0);b[position]=1;
  for(let dir=0;dir<4;dir++){
   const to=slideMove(level,b,dir).indexOf(1);
   if(!seen.has(to)){seen.add(to);queue.push({position:to,path:[...path,dir]})}
  }
 }
 return null;
}
export function validSlideBoard(board){
 if(board.length!==9||new Set(board).size!==9||board.some(v=>!Number.isInteger(v)||v<0||v>8))return false;
 const tiles=board.filter(Boolean);let inversions=0;
 for(let i=0;i<tiles.length;i++)for(let j=i+1;j<tiles.length;j++)if(tiles[i]>tiles[j])inversions++;
 return inversions%2===0;
}
// A* with Manhattan distance. The heap keeps hint search responsive on 3×3 boards.
export function slideSolution(board){
 if(!validSlideBoard(board))return null;
 const key=b=>b.join(''),goal=key(slideGoal),heap=[],best=new Map([[key(board),0]]);
 const distance=b=>b.reduce((sum,v,i)=>sum+(v?Math.abs(Math.floor(i/3)-Math.floor((v-1)/3))+Math.abs(i%3-(v-1)%3):0),0);
 const push=node=>{heap.push(node);let i=heap.length-1;while(i>0){const parent=(i-1)>>1;if(heap[parent].score<=node.score)break;heap[i]=heap[parent];i=parent}heap[i]=node};
 const pop=()=>{const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let child=i*2+1;if(child+1<heap.length&&heap[child+1].score<heap[child].score)child++;if(heap[child].score>=last.score)break;heap[i]=heap[child];i=child}heap[i]=last}return first};
 push({board,path:[],score:distance(board)});
 while(heap.length){
  const node=pop(),id=key(node.board);if(node.path.length!==best.get(id))continue;if(id===goal)return node.path;
  const gap=node.board.indexOf(0),r=Math.floor(gap/3),c=gap%3;
  for(const [dr,dc] of iceDirections){
   if(r+dr<0||r+dr>=3||c+dc<0||c+dc>=3)continue;
   const index=(r+dr)*3+c+dc,next=slideMove({type:'slide',size:3},node.board,index),nextKey=key(next),cost=node.path.length+1;
   if(cost>=(best.get(nextKey)??Infinity))continue;
   best.set(nextKey,cost);push({board:next,path:[...node.path,index],score:cost+distance(next)});
  }
 }
 return null;
}
export function slideHint(level,board){
 const path=level.type==='ice'?iceSolution(level,board):slideSolution(board);
 return path?.length?{index:path[0],board:slideMove(level,board,path[0])}:null;
}
