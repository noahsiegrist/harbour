import {slideGoal,validSlideBoard,iceSolution} from './slide-games.js';
import {isTapGame,isToggle,tapMove,networkState,cableOrientations} from './tap-games.js';
export const KEY='little-harbour:v1';
export function fresh(){return {version:1,current:null,levels:{}}}
export function initial(level){return isTapGame(level)?[...level.start]:Array.from({length:level.size**2},(_,i)=>Number(level.clues?.[i]||0))}
export function solved(level,board){return level.type==='ice'?board[level.goal]===1:level.type==='slide'?board.every((v,i)=>v===slideGoal[i]):level.type==='network'?networkState(level,board).complete:isToggle(level)?board.every(v=>v===0):board.every((v,i)=>(v===1)===(level.solution[i]===1))}
export function move(level,board,i,mode){if(isTapGame(level))return tapMove(level,board,i);const next=[...board];if(!(i in (level.clues||{})))next[i]=next[i]===mode?0:mode;return next}

export function validateSave(data,levels){if(!data||data.version!==1||!data.levels||typeof data.levels!=='object')throw Error('Das ist keine gültige Harbour-Spielstandsdatei.');const result=fresh();for(const l of levels){const s=data.levels[l.id];if(!s)continue;if(!Array.isArray(s.board)||s.board.length!==l.size**2||s.board.some(v=>!Number.isInteger(v)||v<0||v>(l.type==='network'?15:l.type==='slide'?8:(isToggle(l)||l.type==='ice')?1:2)))throw Error('Dieser Spielstand enthält ein ungültiges Spielfeld.');if(l.type==='slide'&&!validSlideBoard(s.board))throw Error('Dieser Spielstand enthält ein ungültiges Schieberätsel.');if(l.type==='ice'&&(s.board.filter(v=>v===1).length!==1||l.walls.includes(s.board.indexOf(1))))throw Error('Dieser Spielstand enthält eine ungültige Schneeballposition.');if(l.type==='network'&&s.board.some((v,i)=>!cableOrientations(l.start[i]).includes(v)))throw Error('Dieser Spielstand enthält veränderte Kabelstücke.');if(Object.entries(l.clues||{}).some(([i,v])=>s.board[i]!==v))throw Error('In diesem Spielstand wurde ein vorgegebenes Feld verändert.');result.levels[l.id]={board:s.board,stars:[1,2,3].includes(s.stars)?s.stars:0,moves:Number.isSafeInteger(s.moves)&&s.moves>=0?s.moves:0,hints:Number.isSafeInteger(s.hints)&&s.hints>=0?s.hints:0};}result.current=levels.some(l=>l.id===data.current)?data.current:null;return result}
export function runs(line){const out=[];let count=0;for(const v of [...line,0]){if(v===1)count++;else if(count){out.push(count);count=0}}return out.length?out:[0]}

// Check only visible puzzle rules, never the stored answer.
export function checkBimaru(level,board){
 const n=level.size,rows=Array(n).fill(0),cols=Array(n).fill(0),occupied=new Set();
 board.forEach((v,i)=>{if(v===1){occupied.add(i);rows[Math.floor(i/n)]++;cols[i%n]++}});
 for(let i=0;i<n;i++){
  if(rows[i]>level.rows[i])return `Zeile ${i+1} enthält zu viele Schiffsfelder.`;
  if(cols[i]>level.cols[i])return `Spalte ${i+1} enthält zu viele Schiffsfelder.`;
 }
 for(const i of occupied){const r=Math.floor(i/n),c=i%n;for(const dc of [-1,1])if(r+1<n&&c+dc>=0&&c+dc<n&&occupied.has((r+1)*n+c+dc))return `Schiffe dürfen sich nicht diagonal berühren. Prüfe die Zeilen ${r+1} und ${r+2}, Spalten ${c+1} und ${c+dc+1}.`}
 const remaining=new Set(occupied),sizes=[];
 while(remaining.size){const first=remaining.values().next().value,group=[],queue=[first];remaining.delete(first);while(queue.length){const i=queue.pop(),r=Math.floor(i/n),c=i%n;group.push(i);for(const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]]){const j=(r+dr)*n+c+dc;if(r+dr>=0&&r+dr<n&&c+dc>=0&&c+dc<n&&remaining.has(j)){remaining.delete(j);queue.push(j)}}}
  if(new Set(group.map(i=>Math.floor(i/n))).size>1&&new Set(group.map(i=>i%n)).size>1)return 'Schiffe müssen gerade sein, ohne Knicke oder Abzweigungen.';
  if(group.length>Math.max(...level.fleet))return `Ein Schiff ist zu lang. Das längste Schiff hat ${Math.max(...level.fleet)} Felder.`;
  sizes.push(group.length);
 }
 if(rows.some((v,i)=>v!==level.rows[i])||cols.some((v,i)=>v!==level.cols[i]))return 'Bisher kein Regelverstoss. Einige Zeilen oder Spalten sind noch nicht vollständig.';
 if(JSON.stringify(sizes.sort())!==JSON.stringify([...level.fleet].sort()))return `Die Zahlen stimmen, aber die Flotte nicht. Du brauchst Schiffe mit den Längen ${level.fleet.join(', ')}.`;
 return 'Alle Regeln erfüllt. Flotte gefunden!';
}

export function checkPuzzle(level,board){
 if(solved(level,board))return {errors:[],message:'Rätsel vollständig. Gut gelöst!'};
 if(level.type==='ice'){return {errors:[],message:iceSolution(level,board)?'Der Schneeball muss auf dem goldenen Ziel zum Stehen kommen. Er rutscht bis zum nächsten Hindernis.':'Von hier ist das Ziel nicht mehr erreichbar. Nutze Rückgängig oder Neustart.'}}
 if(level.type==='slide'){const errors=board.flatMap((v,i)=>v&&v!==slideGoal[i]?[i]:[]);return {errors,message:`${errors.length} Geschenke stehen noch nicht am richtigen Platz. Sortiere 1 bis 8; die Lücke gehört nach unten rechts.`}}
 if(level.type==='network'){
  const result=networkState(level,board);
  return {errors:result.loose,message:`${result.powered.size} von ${board.length} Lichtern verbunden. Markierte Kabelenden passen noch nicht zusammen.`};
 }
 if(level.type==='stars'){
  const errors=board.flatMap((v,i)=>v===1?[i]:[]);
  return {errors,message:`${errors.length} ${errors.length===1?'Stern leuchtet':'Sterne leuchten'} noch. Jeder Tipp schaltet eine ganze Zeile und Spalte um.`};
 }
 if(level.type==='lights'){
  const errors=board.flatMap((v,i)=>v===1?[i]:[]);
  return {errors,message:`${errors.length} ${errors.length===1?'Laterne leuchtet':'Laternen leuchten'} noch. Schalte alle Laternen aus, um das Rätsel zu lösen.`};
 }
 const errors=board.flatMap((v,i)=>v!==0&&v!==level.solution[i]?[i]:[]);
 if(!errors.length)return {errors,message:'Deine Markierungen sind bisher richtig. Das Rätsel ist aber noch nicht fertig.'};
 const rule=level.type==='bimaru'?checkBimaru(level,board):'';
 const explanation=rule&&!rule.startsWith('Bisher kein Regelverstoss')&&!rule.startsWith('Alle Regeln')?` ${rule}`:'';
 return {errors,message:`${errors.length} ${errors.length===1?'falsches Feld ist':'falsche Felder sind'} markiert. Korrigiere diese Markierungen.${explanation}`};
}
