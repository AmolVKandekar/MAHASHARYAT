// Run "npm run build" first. Test the offline game in an isolated browser
// profile without touching real saves, phone storage or system audio.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { preview } from 'vite';
import { chromium } from 'playwright-core';

mkdirSync('tools/results', {recursive:true});
const output = mkdtempSync('tools/results/test-');
const server = await preview({preview:{host:'127.0.0.1',port:5192,strictPort:true,open:false}});
const url = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({
    channel:process.env.BROWSER_CHANNEL || 'chrome', headless:true, args:['--mute-audio','--enable-gpu']
  });
  const page = await browser.newPage({
    viewport:{width:844,height:390}, isMobile:true, hasTouch:true, deviceScaleFactor:2, serviceWorkers:'block'
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  page.setDefaultTimeout(20000);
  const snap = name => page.screenshot({path:output+'/'+name+'.jpg',quality:92,scale:'css'});
  const tap = selector => page.locator(selector).tap();
  const loaded = () => page.locator('#loading-overlay').waitFor({state:'hidden',timeout:45000});
  console.log('Saving captures to', output);
  try {
    await page.goto(url);
    const film = page.locator('#studio-intro-overlay video');
    await page.waitForFunction(() => {
      const video = document.querySelector('#studio-intro-overlay video');
      return video && video.readyState >= 2 && video.style.opacity === '1' && !video.controls;
    });
    assert.match(await film.getAttribute('poster'), /^data:image/);
    await snap('intro');
    await loaded();
    await film.waitFor({state:'detached'});
    await snap('lobby');
    await tap('#lobby-btn-settings');
    await tap('[data-tab=sound]');
    await tap('#test-commentary');
    await page.locator('#settings-body [role=status]').filter({hasText:'Web Audio'}).waitFor();
    await snap('sound');
    await tap('[data-tab=vehicle]');
    await tap('#edit-layout');
    const slider = page.locator('#layout-size');
    const previous = await slider.inputValue();
    await slider.press('ArrowRight');
    assert.notEqual(await slider.inputValue(), previous);
    await tap('[data-edit=save]');
    await tap('#btn-close-settings');
    await tap('#lobby-open-farm');
    for (const action of ['feed','water','play']) await tap('#btn-farm-'+action);
    await page.locator('#farm-bond-pct').filter({hasText:'79%'}).waitFor();
    await snap('farm');
    await tap('#btn-farm-lobby');
    // Check that gameplay actually routes calls to the Capacitor API when
    // present. This test double cannot validate a physical speaker.
    await page.addInitScript(() => {
      window.playedLines = [];
      window.Capacitor = {isNativePlatform:()=>true, Plugins:{Commentary:{
        async play({id,volume}) {
          if (volume > 0) window.playedLines.push(id);
          return {durationMs:1600};
        },
        async setVolume(){}, async stop(){}
      }}};
    });
    await page.goto(url+'?skipIntro=1');
    await loaded();
    assert.match(await page.locator('#farm-summary').textContent(),/79%/);
    console.log('Intro, Web Audio, button size and saved bond passed');
    await tap('#lobby-open-farm');
    await tap('#btn-farm-race');
    await page.locator('#entry-phase-sub').filter({hasText:'UNLOADING'}).waitFor({timeout:35000});
    await page.waitForTimeout(2100);
    await snap('arrival');
    const countdown = page.locator('#countdown-banner');
    await countdown.waitFor();
    await countdown.waitFor({state:'hidden'});
    await page.waitForFunction(() => document.querySelector('#touch-jump').dataset.cue === 'jump');
    await tap('#touch-jump');
    await page.locator('#action-popup').filter({hasText:/CLEARED|LEAPT/}).waitFor({timeout:3000});
    console.log('Timed touch jump cleared the first obstacle');
    await snap('race');
    await tap('#touch-nitro');
    await tap('#btn-mobile-pause');
    await tap('#btn-pause-resume');
    await page.locator('.replaying').waitFor({timeout:125000});
    await snap('replay');
    await page.locator('#celeb-title').filter({hasText:'PHOTO FINISH'}).waitFor({timeout:35000});
    await snap('finish-line');
    await page.locator('#finish-modal').waitFor({timeout:30000});
    await snap('podium');
    const lines = await page.evaluate(() => window.playedLines);
    assert.ok(lines.includes('04_mahasangram') && lines.length >= 5,'Missing Android calls');
    assert.equal(new Set(lines).size,lines.length);
    console.log('Simulated Android calls without repetition',lines.length);
    const bounds = await page.locator('#btn-finish-lobby').boundingBox();
    assert.ok(bounds && bounds.y >= 0 && bounds.y + bounds.height <= 390,'Results actions cropped');
    console.log('Race, nitro, pause, replay and results passed', await page.locator('#finish-heading').textContent());
    await tap('#btn-finish-lobby');
    await page.locator('#lobby-btn-settings').waitFor();
    await tap('#lobby-open-levels');
    assert.equal(await page.locator('#chk-unlock-all,#chk-unlock-gear').count(),0);
    await page.locator('.five-jodi').first().scrollIntoViewIfNeeded();
    await snap('levels');
    await tap('#btn-close-levels');

    // Simulate a returning player in this disposable browser profile.
    await page.evaluate(() => localStorage.setItem('sharyat3d_career_v3',
      JSON.stringify({ highestUnlocked:19, records:{} })));
    await page.goto(url+'?view=race&lv=19&mode=ghodabail&season=rainy');
    await loaded();
    await countdown.waitFor({state:'hidden'});
    assert.equal(await page.locator('.rail-dot[id^=marker-ai]:visible').count(),4);
    assert.match(await page.locator('#hud-position').textContent(),/\/\s*5/);
    await snap('five-jodi');
    await page.locator('.replaying').waitFor({timeout:110000});
    await page.locator('#celeb-title').filter({hasText:'PHOTO FINISH'}).waitFor({timeout:35000});
    await snap('five-line');
    await page.locator('#finish-modal').waitFor({timeout:30000});
    const rows = page.locator('#finish-leaderboard .board-row');
    assert.equal(await rows.count(),5);
    assert.equal(await rows.filter({hasText:'Raiba - Shera'}).count(),1);
    const home = await page.locator('#btn-finish-lobby').boundingBox();
    assert.ok(home && home.y >= 0 && home.y+home.height <= 390,'Five-team buttons cropped');
    await snap('five-podium');
    console.log('Five-jodi rain, timing line, result rows and controls passed');
    await tap('#btn-finish-lobby');
    await page.locator('#lobby-btn-settings').waitFor();
    assert.deepEqual(errors,[]);
  } catch (error) {
    await snap('failure').catch(() => {});
    console.error('Game errors', errors);
    throw error;
  }
} finally {
  await browser?.close();
  await server.close();
}
