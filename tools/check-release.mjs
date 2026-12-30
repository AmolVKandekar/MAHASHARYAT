// Validate the production files and render all voice styles without speaker output.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { REAL_DIALOGUES, VOICE_STYLES } from '../src/audio/RealDialogues.js';

const read = path => readFileSync(path,'utf8');
const app = JSON.parse(read('package.json'));
const html = read('dist/index.html');
const native = read('android/app/build.gradle');
assert.ok(native.includes('versionName "' + app.version + '"'));
assert.ok(read('desktop/Mahasharyat.cs').includes('AssemblyVersion("' + app.version + '.0")'));
assert.ok(read('desktop/app.manifest').includes('version="' + app.version + '.0"'));
assert.doesNotMatch(html,/chk-unlock|Unlock All 100|Unlock All Gear/);
// Other controls can share the same presentation as the development
// switches. Nothing else may disappear from the production HTML.
const controls = text => [...text.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const shipped = new Set(controls(html));
assert.deepEqual(controls(read('index.html')).filter(id=>!shipped.has(id)),
  ['chk-unlock-gear','chk-unlock-all']);
assert.ok(shipped.has('chk-real-only'),'Missing recorded voices setting');
assert.doesNotMatch(html,/(?:href|src)="https?:\/\//);
const modelNames = readdirSync('dist/models').filter(x=>x.endsWith('.glb'));
assert.equal(modelNames.length,26);
for (const name of modelNames) {
  const model = readFileSync('dist/models/'+name);
  assert.equal(model.toString('ascii',0,4),'glTF',name);
  assert.equal(model.readUInt32LE(8),model.length,name);
}
const sw = read('dist/sw.js');
for (const [,url] of sw.matchAll(/'(\.\/[^']*)'/g)) {
  assert.ok(existsSync('dist/'+url.slice(2)), 'Missing offline file '+url);
}
for (const file of readdirSync('dist/assets')) {
  if (/\.(js|css)$/.test(file)) assert.ok(html.includes(file), 'Stale Vite output '+file);
}
for (const orientation of ['landscape','portrait']) {
  const mp4 = readFileSync('dist/studio/DecoderSolution-'+orientation+'.mp4');
  assert.equal(mp4.toString('ascii',4,8),'ftyp');
}
assert.equal(REAL_DIALOGUES.length,16);
assert.equal(VOICE_STYLES.length,4);
assert.equal(new Set(REAL_DIALOGUES.map(d=>d.id)).size,16);
for (const d of REAL_DIALOGUES) {
  assert.match(d.id,/^(0[1-9]|1[0-6])_[a-z_]{1,48}$/);
  const path='audio/dialogues/'+d.id+'.wav';
  assert.ok(d.file.endsWith(path));
  const clip=readFileSync('dist/'+path);
  assert.ok(clip.equals(readFileSync('public/'+path)));
  assert.equal(clip.toString('ascii',0,4),'RIFF');
  assert.equal(clip.toString('ascii',8,12),'WAVE');
}
function checkPng(file,w,h) {
  const data = readFileSync('store-assets/'+file);
  assert.equal(data.toString('ascii',1,4),'PNG');
  const width=data.readUInt32BE(16), height=data.readUInt32BE(20);
  if (w) assert.deepEqual([width,height],[w,h],file);
  else assert.ok(width>=1280 && height>=720 && width/height<=2, file+' invalid landscape dimensions');
}
checkPng('playstore-icon-512.png',512,512);
checkPng('feature-graphic-1024x500.png',1024,500);
const shots = readdirSync('store-assets/screenshots').filter(x=>x.endsWith('.png'));
assert.ok(shots.length>=2);
for (const shot of shots) checkPng('screenshots/'+shot);
console.log('Verified v'+app.version+', '+modelNames.length+' models, two intros, release controls, offline files and '+shots.length+' store screenshots.');

const server = await createServer({server:{host:'127.0.0.1',port:5196,open:false,hmr:false,watch:null}});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome',headless:true,args:['--mute-audio']});
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.goto(server.resolvedUrls.local[0]+'tools/check-voices.html');
  const status = page.locator('pre');
  await status.filter({hasText:/PASS|FAIL/}).waitFor({timeout:120000});
  const result = await status.innerText();
  console.log(result);
  assert.match(result,/^PASS · 64 voice renders/);
} finally {
  await browser?.close();
  await server.close();
}
