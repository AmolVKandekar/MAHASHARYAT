// npm run build && npm run check:fps
// Normal runs leave the browser refresh cap in place. Use --uncapped to
// measure render headroom separately on a display limited to 60 Hz.
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const args = process.argv.slice(2);
const uncapped = args.includes('--uncapped');
const cases = [
  {name:'dry', level:1, mode:'bailgada', carts:3},
  {name:'rain', level:29, mode:'ghodabail', season:'rainy', carts:4},
  {name:'festival', level:19, mode:'ghodabail', season:'rainy', carts:5},
  {name:'night', level:28, mode:'bailgada', carts:5},
  {name:'desktop', level:10, mode:'bailgada', carts:5, desktop:true},
];
const chosen = args.filter(x=>!x.startsWith('--'));
const ms = Number(process.env.SAMPLE_MS || 10000);
const server = await preview({preview:{host:'127.0.0.1',port:5193,strictPort:true,open:false}});
mkdirSync('tools/results',{recursive:true});
const out = mkdtempSync('tools/results/fps-');
let browser;
try {
  browser = await chromium.launch({
    channel:process.env.BROWSER_CHANNEL || 'chrome',headless:true,
    args:['--mute-audio','--enable-gpu',...(uncapped?['--disable-frame-rate-limit','--disable-gpu-vsync']:[])],
  });
  console.log(uncapped ? 'Uncapped rendering throughput' : 'Normal browser refresh', out);
  const results = [];
  for (const {name,level,mode,season='auto',carts,desktop=false} of cases) {
    if (chosen.length && !chosen.includes(name)) continue;
    const viewport = desktop ? {width:1280,height:720} : {width:844,height:390};
    const page = await browser.newPage({
      viewport, deviceScaleFactor:desktop?1:3, hasTouch:!desktop, isMobile:!desktop, serviceWorkers:'block',
    });
    const errors = [];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',message=>{if(message.type()==='error') errors.push(message.text().slice(0,600));});
    const url = server.resolvedUrls.local[0] + '?view=race&lv='+level+'&mode='+mode+'&season='+season;
    await page.addInitScript(level => localStorage.setItem('sharyat3d_career_v3',
      JSON.stringify({ highestUnlocked:level, records:{} })),level);
    await page.goto(url);
    await page.locator('#loading-overlay').waitFor({state:'hidden',timeout:45000});
    // Unlock the actual mixer in an isolated profile. The browser mutes
    // speaker output, but the game continues processing the race sounds.
    await page.mouse.click(375,174);
    if (desktop) await page.keyboard.down('KeyW');
    await page.locator('#countdown-banner').waitFor({state:'hidden',timeout:15000});
    const positions = await page.locator('#hud-position').textContent();
    assert.equal(Number(positions.split('/')[1]),carts,'Unexpected number of jodi');
    assert.equal(await page.locator('.rail-dot[id^=marker-ai]:visible').count(), carts-1);
    const sample = await page.evaluate(async ms=>{
      const canvas = document.querySelector('#canvas-container canvas');
      const gl = canvas.getContext('webgl2');
      const gpu = gl.getExtension('WEBGL_debug_renderer_info');
      const renderer = gl.getParameter(gpu ? gpu.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
      // Count distinct rendered frames, independent of the in-game FPS text.
      const times = [], sizes = [];
      const begin = parseFloat(document.querySelector('#hud-timer').textContent);
      await new Promise((resolve, reject) => {
        function tick(t) {
          if (document.hidden || gl.isContextLost()) return reject(Error('Inactive tab or lost graphics context'));
          times.push(t);
          if (sizes.at(-1)?.width !== canvas.width) sizes.push({at:Math.round(t-times[0]),width:canvas.width,height:canvas.height});
          if (t-times[0] >= ms) resolve();
          else requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
      const end = parseFloat(document.querySelector('#hud-timer').textContent);
      return {times,sizes,renderer,begin,end};
    },ms);
    const {times,sizes,renderer,begin,end} = sample;
    const elapsed = times.at(-1)-times[0];
    const sorted = times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
    const frames = sorted.length;
    const round = x=>Number(x.toFixed(2));
    const result = {
      name, level, carts, uncapped, fps:round(frames*1000/elapsed), frames,
      p95:round(sorted[Math.floor(frames*.95)]), over25ms:sorted.filter(f=>f>25).length,
      size:sizes.at(-1).width+'×'+sizes.at(-1).height,
    };
    results.push(result);
    console.log(JSON.stringify(result));
    writeFileSync(out+'/'+name+'.json',JSON.stringify({...result,viewport,renderer,begin,end,sizes,times,errors}));
    await page.screenshot({path:out+'/'+name+'.jpg',quality:93,scale:'css'});
    assert.ok(end-begin >= ms*.88/1000,'Race did not advance in real time');
    assert.deepEqual(errors,[]);
    await page.close();
  }
  assert.ok(results.length,'No matching course');
  writeFileSync(out+'/summary.json',JSON.stringify(results,null,2));
} finally {
  await browser?.close();
  await server.close();
}
