// Silent regression suite. No speakers, audio assets, network or browser storage.
import assert from 'node:assert/strict';
import { CareerProgress, SECOND_PLACE_MAX_MARGIN_SEC, evaluateLevelUnlock } from '../src/game/LevelSystem.js';
import { prizeCollection, podiumFor, PRIZES } from '../src/game/Prizes.js';
import { SharyatAudio } from '../src/audio/SharyatAudio.js';
import { REAL_DIALOGUES } from '../src/audio/RealDialogues.js';
import { fitButton } from '../src/ui/TouchLayout.js';
import { RenderResolution } from '../src/game/RenderResolution.js';
import { SettingsManager } from '../src/game/SettingsManager.js';

const storage = new Map();
globalThis.localStorage = { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v) };
const c = new CareerProgress();
assert.deepEqual(podiumFor(1),['thar','bullet','scooty']);
c.records[1] = {bestRank:2, bestTime:19, mode:'bailgada'};
assert.equal(prizeCollection(c.records).bullet,1);
assert.equal(c.recordResult(1,1,22,'bailgada').wonPrize,true);
assert.equal(c.recordResult(1,1,21,'ghodabail').wonPrize,false);
assert.equal(c.recordResult(1,3,23,'ghodabail').wonPrize,true);
assert.equal(c.recordResult(1,3,22,'ghodabail').wonPrize,false);
assert.equal(c.records[1].bestTime,21);
assert.equal(c.recordResult(22,4,34,'bailgada').wonPrize,false);
const saved = new CareerProgress();
const collection = prizeCollection(saved.records);
assert.deepEqual([collection.thar,collection.bullet,collection.scooty],[1,1,1]);
saved.resetCareer();
for(let i=1;i<=100;i++) {
  assert.equal(new Set(podiumFor(i)).size,3);
  for (const id of podiumFor(i)) assert.ok(PRIZES[id]);
  for(let place=1;place<=3;place++) {
    assert.equal(saved.recordResult(i,place,35,'ghodabail').wonPrize,true);
    assert.equal(saved.recordResult(i,place,34,'ghodabail').wonPrize,false);
  }
}
assert.equal(Object.values(prizeCollection(new CareerProgress().records)).reduce((a,b)=>a+b),300);

// Strict sequential level-unlock & 5.0s 2nd-place margin checks
assert.equal(SECOND_PLACE_MAX_MARGIN_SEC, 5.0);
const prog = new CareerProgress();
prog.resetCareer();
assert.equal(prog.highestUnlocked, 1);
assert.equal(prog.isUnlocked(1), true);
for (let lv = 2; lv <= 100; lv++) assert.equal(prog.isUnlocked(lv), false, `Lv ${lv} should start locked`);

// 3rd / 4th place never unlock
assert.equal(prog.recordResult(1, 3, 28, 'bailgada', 2.0).passed, false);
assert.equal(prog.recordResult(1, 4, 32, 'bailgada', 4.0).passed, false);
assert.equal(prog.highestUnlocked, 1);

// 2nd place with gap > 5.0s or missing/invalid margin stays locked
assert.equal(prog.recordResult(1, 2, 30.1, 'bailgada', 5.01).passed, false);
assert.equal(prog.recordResult(1, 2, 35.0, 'bailgada', 8.4).passed, false);
assert.equal(prog.recordResult(1, 2, 29.0, 'bailgada', null).passed, false);
assert.equal(prog.recordResult(1, 2, 29.0, 'bailgada', Number.NaN).passed, false);
assert.equal(prog.recordResult(1, 2, 29.0, 'bailgada', Number.POSITIVE_INFINITY).passed, false);
assert.equal(prog.isUnlocked(2), false);

// 2nd place exactly at 5.0s unlocks Lv 2!
const closeLv1 = prog.recordResult(1, 2, 30.0, 'bailgada', 5.0);
assert.equal(closeLv1.passed, true);
assert.equal(closeLv1.reason, 'close_second');
assert.equal(closeLv1.newlyUnlockedLevel, 2);
assert.equal(prog.highestUnlocked, 2);
assert.equal(prog.isUnlocked(2), true);
assert.equal(prog.isUnlocked(3), false);

// Sandbox win at Lv 25 must NOT skip locked levels 3..24
prog.setUnlockAll(true);
assert.equal(prog.isUnlocked(25), true);
assert.equal(prog.recordResult(25, 1, 24.0, 'ghodabail', 0).newlyUnlockedLevel, null);
assert.equal(prog.highestUnlocked, 2);
prog.setUnlockAll(false);
assert.equal(prog.isUnlocked(25), false);

// Win on Lv 2 unlocks Lv 3 cleanly and persists across reload
const winLv2 = prog.recordResult(2, 1, 25.0, 'ghodabail', 0);
assert.equal(winLv2.passed, true);
assert.equal(winLv2.reason, 'win');
assert.equal(winLv2.newlyUnlockedLevel, 3);
assert.equal(new CareerProgress().highestUnlocked, 3);

// Direct boundary helper checks + Lv 100 cap
assert.equal(evaluateLevelUnlock(1, 0).passed, true);
assert.equal(evaluateLevelUnlock(2, 0.01).passed, true);
assert.equal(evaluateLevelUnlock(2, 5.0).passed, true);
assert.equal(evaluateLevelUnlock(2, 5.001).passed, false);
assert.equal(evaluateLevelUnlock(2, -1).passed, false);
assert.equal(evaluateLevelUnlock(3, 0.1).passed, false);
prog.highestUnlocked = 100;
assert.equal(prog.recordResult(100, 2, 34.0, 'bailgada', 6.2).passed, false);
assert.equal(prog.recordResult(100, 2, 32.0, 'bailgada', 4.1).passed, true);
assert.equal(prog.recordResult(100, 1, 27.0, 'bailgada', 0).newlyUnlockedLevel, null);
assert.equal(prog.highestUnlocked, 100);
prog.resetCareer();
assert.equal(prog.highestUnlocked, 1);
assert.equal(prog.isUnlocked(2), false);

const settings = new SettingsManager(true);
assert.equal(settings.get('pixelRatioScale'),'auto');
const screen = new RenderResolution();
const renderer = { domElement:{style:{}},setDrawingBufferSize(w,h,d) { this.pixels=[Math.floor(w*d),Math.floor(h*d)]; } };
screen.configure(renderer,844,390,3,'auto');
assert.ok(renderer.pixels[0]>=1688);
for (let i=0;i<250;i++) screen.sample(renderer,.05);
assert.equal(screen.scale,1.5);
for (let i=0;i<1200;i++) screen.sample(renderer,1/60);
assert.equal(screen.scale,screen.max);
screen.configure(renderer,844,390,3,'native');
for (let i=0;i<150;i++) screen.sample(renderer,.07);
assert.deepEqual(renderer.pixels,[2532,1170]);
screen.configure(renderer,390,844,3,'native');
assert.deepEqual(renderer.pixels,[1170,2532]);
assert.equal(settings.get('shadowQuality'),'off');
settings.applyGraphicsPreset('high');
assert.equal(settings.get('shadowQuality'),'high');
assert.equal(settings.get('pixelRatioScale'),'native');
settings.applyGraphicsPreset('low');
assert.equal(settings.get('pixelRatioScale'),1);
settings.applyGraphicsPreset('medium');
assert.equal(settings.get('shadowQuality'),'off');
assert.equal(settings.get('pixelRatioScale'),'auto');
assert.equal(new SettingsManager(false).defaults.shadowQuality,'high');
settings.set('touchLayout', {'touch-jump': {size: 1.2, x:.1, y:.9}});
assert.deepEqual(new SettingsManager(true).get('touchLayout'),settings.get('touchLayout'));
settings.resetDefaults();
assert.deepEqual(new SettingsManager(true).get('touchLayout'),{});
for (const [width,height] of [[640,320],[390,844],[844,390],[1280,720]]) {
  const bounds = {left:14,right:width-14,top:107,bottom:height-14};
  const list = [];
  for (const [w,h] of [[126,60],[60,60],[64,64],[54,54],[45,36],[45,36],[44,44]]) {
    const b = fitButton(width,height,w,h,bounds,list);
    assert.ok(b.x>=bounds.left && b.x+w<=bounds.right && b.y>=bounds.top && b.y+h<=bounds.bottom);
    for(const a of list) assert.ok(a.x+a.w<=b.x || b.x+w<=a.x || a.y+a.h<=b.y || b.y+h<=a.y);
    list.push(b);
  }
}

// Test the real selection, async scheduling and ticker with inert Web Audio nodes.
const fakeGain = {setValueAtTime(){}, linearRampToValueAtTime(){}, exponentialRampToValueAtTime(){}, cancelScheduledValues(){}};
const engine = Object.assign(Object.create(SharyatAudio.prototype), {
  volumes:{voice:1,master:.9,crowd:.2}, muted:false, voicesEnabled:true, lastClipByCategory:{}, speechRequest:0, styleInputs:{},
  unlock(){}, playCrowdCheerSwell(){},
  ctx:{state:'running',currentTime:1, createGain:()=>({gain:fakeGain,connect(){}}),
    createBufferSource:()=>({connect(){},start(){},stop(){}})},
  _decodeDialogue:async()=>({duration:.05})
});
let events;
engine.onVoiceShout = (mr,speaker,meta)=>events.push({mr,id:meta.clipId});
const categories = [...new Set(REAL_DIALOGUES.flatMap(c=>c.categories)), 'jump','finishOther','obstacleHit'];
const starts = new Set();
for (let heat=0;heat<40;heat++) {
  events = [];
  engine.resetCommentary(true);
  engine.setRaceMode(heat%2 ? 'ghodabail' : 'bailgada');
  engine.realClipsOnly = heat%3 !== 0;
  for (let repeat=0;repeat<10;repeat++) {
    for (const category of ['start',...categories]) {
      // Each event in this exhaustion test follows a completed line.
      engine.ctx.currentTime += 15;
      engine.triggerMarathiVoice(category,true);
      await Promise.resolve();
    }
    engine.triggerHypeCall();
    await Promise.resolve();
  }
  starts.add(events[0].mr);
  // In recorded-only mode the horse clip is excluded for bull-only heats.
  assert.ok(events.length >= (heat%2 ? 16 : 15));
  if (engine.realClipsOnly) assert.ok(events.every(line=>line.id));
  assert.equal(new Set(events.map(line=>line.mr)).size,events.length);
  if (heat%2===0) assert.ok(!events.some(line=>line.id==='10_black_ghoda'));
}
assert.ok(starts.size>1);
events=[];
engine.resetCommentary(true);
const clip = REAL_DIALOGUES[0];
await Promise.all([engine.playRealDialogue(clip), engine.playRealDialogue(clip)]);
assert.equal(events.length,1);
engine.triggerMarathiVoice('nitro', true);
await Promise.resolve();
assert.equal(events.length,1,'Nitro cut off a voice line');
const pending = engine.playRealDialogue(REAL_DIALOGUES[1]);
engine.resetCommentary(true);
assert.equal(await pending,false);
assert.equal(events.length,1);
console.log('Passed 100 prize sets, 300 unique awards, save/reload, control placement, HD scaling and 40 commentary heats with no repeated lines.');
