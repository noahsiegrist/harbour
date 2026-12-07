import fs from 'node:fs';
const ships=JSON.parse(fs.readFileSync('dist/levels.json'));
const pictures=[['00100','01110','11111','00100','00100'],['01010','11111','11111','01110','00100'],['00100','01110','11111','01110','00100'],['11011','10001','10001','01010','00100']];
const names=['Sprout','A little heart','Sea diamond','The anchor'];
const levels=[];
for(let i=0;i<4;i++){
 levels.push({...ships[i],type:'bimaru',island:i});
 levels.push({id:`picture-${i+1}`,title:names[i],type:'nonogram',island:i,size:5,solution:pictures[i].join('').split('').map(v=>v==='1'?1:2)});
 const start=Array(16).fill(0);for(const p of [[0,5,14],[2,7,8,13],[0,3,6,8,14],[1,4,7,10,12,15]][i]){let r=Math.floor(p/4),c=p%4;for(const [dr,dc] of [[0,0],[-1,0],[1,0],[0,-1],[0,1]])if(r+dr>=0&&r+dr<4&&c+dc>=0&&c+dc<4)start[(r+dr)*4+c+dc]^=1}
 levels.push({id:`lights-${i+1}`,title:['Firefly evening','Lantern lane','After sunset','Goodnight, harbour'][i],type:'lights',island:i,size:4,start});
}
const titles=["Erster Schnee", "Tannenbaum", "Stille Nacht", "Winter am Kai", "Weihnachtswünsche", "Laternengasse", "Winterüberfahrt", "Ein kostbares Geschenk", "Nach dem Fest", "Heiligabend", "Sicherer Hafen", "Gute Nacht, Weihnachten"];
levels.forEach((level,i)=>{level.title=titles[i]});
fs.writeFileSync('dist/levels.json',JSON.stringify(levels,null,2)+'\n');
