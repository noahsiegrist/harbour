import {chromium} from '@playwright/test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {rotateCable,toggleSolution} from '../dist/tap-games.js';import {iceSolution,slideSolution} from '../dist/slide-games.js';
const levels=JSON.parse(fs.readFileSync('dist/levels.json'));const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium'});
try{
 const page=await browser.newPage({viewport:{width:412,height:740},deviceScaleFactor:2.625,isMobile:true,hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.GAME_URL || 'http://localhost:5173');await page.locator('.game-library').first().waitFor();
 assert.deepEqual(await page.locator('.library>.game-library [data-game]').evaluateAll(els=>els.map(el=>el.dataset.game)),['slide','lights','network','stars','ice']);
 assert.equal(await page.locator('.classics').getAttribute('open'),null);
 await page.screenshot({path:'.playwright-mcp/library.png',scale:'css',fullPage:true});
 const readBoard=async id=>await page.evaluate(id=>JSON.parse(localStorage.getItem('little-harbour:v1')).levels[id].board,id);
 for(const variant of ['ice','ice-expert','slide','lights','network','stars','bimaru','nonogram']){
  const type=variant==='ice-expert'?'ice':variant;
  if(['bimaru','nonogram'].includes(type))await page.locator('.classics summary').tap();
  await page.locator(`[data-game="${type}"]`).tap();const ls=levels.filter(l=>l.type===type&&Boolean(l.challenge)===(variant==='ice-expert')),l=ls[0];
  if(type==='ice'){assert.equal(await page.locator('.level-row').first().getAttribute('data-level'),'ice-expert-1');assert.equal(await page.locator('[data-level="ice-1"]').isEnabled(),true);assert.equal(await page.locator('[data-level="ice-expert-1"]').isEnabled(),true)}
  assert.equal(await page.locator('.level-row').count(),levels.filter(l=>l.type===type).length);
  assert.equal(await page.locator(`[data-level="${ls[1].id}"]`).isDisabled(),true);
  await page.locator(`[data-level="${l.id}"]`).tap();
  for(const width of [393,412])for(const height of [740,915]){
   await page.setViewportSize({width,height});await page.evaluate(()=>{window.scrollTo(0,0);return document.fonts.ready});
   const m=await page.evaluate(()=>({over:document.documentElement.scrollWidth>innerWidth,bottom:document.querySelector('.check-btn').getBoundingClientRect().bottom,min:Math.min(...[...document.querySelectorAll('.cell')].map(c=>c.getBoundingClientRect().width))}));
   assert.equal(m.over,false,type);assert.ok(m.bottom<=height,`${type}: check below fold ${m.bottom}`);assert.ok(m.min>=44,`${type}: touch cells too small`);
  }
  await page.setViewportSize({width:412,height:740});await page.getByRole('button',{name:'Spielregeln',exact:true}).tap();await page.getByRole('button',{name:'Verstanden',exact:true}).tap();
  let index=type==='ice'?iceSolution(l,l.start)[0]:type==='slide'?slideSolution(l.start)[0]:0;
  let action=()=>page.locator(type==='ice'?`[data-direction="${index}"]`:`[data-cell="${index}"]`).tap();
  // For paper games choose an editable cell.
  if(['bimaru','nonogram'].includes(type))index=Array.from({length:l.size**2},(_,i)=>i).find(i=>!(i in (l.clues||{})));
  await action();const moved=await readBoard(l.id);assert.notDeepEqual(moved,l.start||Array.from({length:l.size**2},(_,i)=>l.clues?.[i]||0));
  await page.getByRole('button',{name:'Rückgängig',exact:true}).tap();
  await action();const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('little-harbour:v1')));await page.reload();
  await page.locator('.continue-game').tap();assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('little-harbour:v1'))),before);
  await page.getByRole('button',{name:'Rätsel prüfen',exact:true}).tap();assert.ok((await page.locator('.status').innerText()).length>15);
  if(['ice','slide'].includes(type)){
   // Undo history is intentionally per visit; restart exercises the confirmation flow.
   page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Neustart',exact:true}).tap();
   assert.deepEqual(await readBoard(l.id),l.start);
   if(type==='ice'){
    const dir=iceSolution(l,l.start)[0],box=await page.locator('.ice-board').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+[0,60,0,-60][dir],y+[-60,0,60,0][dir]);await page.mouse.up();
    assert.notDeepEqual(await readBoard(l.id),l.start,'swipe must move the snowball');await page.getByRole('button',{name:'Rückgängig',exact:true}).tap();
   }
   await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:`.playwright-mcp/${type}.png`,scale:'css'});
   await page.getByRole('button',{name:'Tipp',exact:true}).tap();
  }
  let b=await readBoard(l.id);
  if(type==='ice'||type==='slide')for(const i of type==='ice'?iceSolution(l,b):slideSolution(b))await page.locator(type==='ice'?`[data-direction="${i}"]`:`[data-cell="${i}"]`).tap();
  else if(type==='lights'||type==='stars')for(const i of toggleSolution(l,b))await page.locator(`[data-cell="${i}"]`).tap();
  else if(type==='network')for(let i=0;i<b.length;i++)while(b[i]!==l.solution[i]&&!await page.locator('.win').count()){await page.locator(`[data-cell="${i}"]`).tap();b[i]=rotateCable(b[i])}
  else for(let i=0;i<b.length;i++)if(!(i in (l.clues||{}))&&(b[i]===1)!==(l.solution[i]===1)){await page.locator(`[data-cell="${i}"]`).tap()}
  await page.getByRole('heading',{name:'Ein kleines Glück!',exact:true}).waitFor();
  await page.getByRole('button',{name:'Zurück zur Reise',exact:true}).tap();assert.equal(await page.locator(`[data-level="${ls[1].id}"]`).isEnabled(),true);
  await page.getByRole('button',{name:'Zurück zur Reise',exact:true}).tap();
 }
 assert.deepEqual(errors,[]);console.log('Library browser checks passed: priority ordering, expert ice campaign, all 7 game wins, independent unlocks, touch, swipe, undo, hints, checks, save/reload, Pixel 8a layout.');
}finally{await browser.close()}
