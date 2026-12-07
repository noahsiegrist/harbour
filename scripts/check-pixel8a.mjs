import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium'});
try {
 const page=await browser.newPage({viewport:{width:412,height:740},deviceScaleFactor:2.625,isMobile:true,hasTouch:true});
 await page.goto('http://localhost:5173');
 await page.locator('.game-library').first().waitFor();
 const openLevel=async id=>{const type=id==='harbour-001'?'bimaru':id==='picture-1'?'nonogram':'lights';if(type!=='lights')await page.locator('.classics summary').tap();await page.locator(`[data-game="${type}"]`).tap();await page.locator(`[data-level="${id}"]`).tap()};
 for(const width of [393,412])for(const height of [740,820,915]){
  await page.setViewportSize({width,height});
  for(const id of ['harbour-001','picture-1','lights-1']){
   await openLevel(id);
   await page.evaluate(()=>document.fonts.ready);
   const layout=await page.evaluate(()=>{
    const cells=[...document.querySelectorAll('.cell')].map(el=>el.getBoundingClientRect());
    const check=document.querySelector('.check-btn').getBoundingClientRect();
    return {scrollY,overflow:document.documentElement.scrollWidth>innerWidth,checkBottom:check.bottom,minCell:Math.min(...cells.map(r=>Math.min(r.width,r.height))),checkHeight:check.height};
   });
   assert.equal(layout.scrollY,0);
   assert.equal(layout.overflow,false,`${id} ${width}×${height}: horizontal overflow`);
   assert.ok(layout.checkBottom<=height,`${id} ${width}×${height}: check button below viewport (${layout.checkBottom})`);
   assert.ok(layout.minCell>=44,`${id}: cell too small (${layout.minCell})`);
   assert.ok(layout.checkHeight>=48);
   if(width===412&&height===740&&id==='harbour-001')await page.screenshot({path:'.playwright-mcp/pixel8a.png'});
   await page.getByRole('button',{name:'Rätsel prüfen',exact:true}).tap();
   await page.getByRole('button',{name:'Zurück zur Reise'}).tap();await page.getByRole('button',{name:'Zurück zur Reise'}).tap();
  }
 }
 await page.setViewportSize({width:412,height:740});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 // Enlarged text may scroll vertically, but must remain readable and usable.
 await openLevel('harbour-001');
 await page.addStyleTag({content:'html{font-size:20px}'});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.getByRole('button',{name:'Spielregeln'}).tap();
 await page.getByRole('button',{name:'Verstanden'}).tap();
 console.log('Pixel 8a layout checks passed: 393/412 CSS px, 740/820/915 heights, touch controls, no horizontal overflow, visible check button, enlarged text.');
} finally {await browser.close()}
