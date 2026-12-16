// Offline geometry and motion regression checks. No WebGL context is needed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { AssetManager } from '../src/assets/AssetManager.js';
import { FinishReplay } from '../src/game/FinishReplay.js';
import { SharyatRacer } from '../src/entities/SharyatRacer.js';
import { PlaygroundBuilder } from '../src/tracks/PlaygroundBuilder.js';
import { getLevelConfig, applySeasonToPlayground } from '../src/game/LevelSystem.js';

// The only canvas used by the rig is a cosmetic contact mask.
globalThis.document = { createElement: () => ({
  getContext:()=>({save(){}, restore(){}, translate(){}, scale(){}, fillRect(){},
    createRadialGradient:()=>({addColorStop(){}}) })
}) };
const assets = new AssetManager();
const models=['chhakda_cart','khillar_bull','marwari_horse'];
await Promise.all(models.flatMap(m=>[m,m+'_rival']).map(async key=>{
  const path=new URL('../public/models/'+key+'.glb', import.meta.url);
  const bytes = await readFile(path);
  const {scene} = await assets.loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  scene.userData.assetKey = key;
  assets.models.set(key,scene);
  const materials = new Set();
  scene.traverse(o=>{ if (o.isMesh) {
    assert.ok(o.geometry.attributes.color, key+' missing baked shading');
    materials.add(o.material.name);
  }});
  for (const term of ['Iris','Pupil','Eye_Highlight',...(key==='chhakda_cart'?['Nail']:[])]) {
    assert.ok([...materials].some(m=>m.includes(term)),key+' missing '+term);
  }
}));
const teams = ['bailgada','ghodabail'].flatMap(mode => [true,false].map(isPlayer =>
  new SharyatRacer({assets,mode,isPlayer,teamIndex:isPlayer ? 0 : 1})));
const builder = Object.create(PlaygroundBuilder.prototype);
builder.groundDetail = {map:null};
// Run the actual layout, road and hazard code without creating cosmetic assets.
for (const key of Object.getOwnPropertyNames(PlaygroundBuilder.prototype)) {
  if ((key.startsWith('_build') || key.startsWith('_place')) && key!=='_buildJumpHurdles') builder[key]=()=>({});
}
builder._buildTerrain=()=>({terrainMesh:new THREE.Group()});
builder._buildAtmosphere=()=>({lights:{sun:{shadow:{dispose(){}}}}});
const world = new THREE.Scene();
const input = {throttle:1,steer:0,brake:false,boost:false};
const toes = new THREE.Vector3();
for(let level=1;level<=100;level++) {
  const cfg=getLevelConfig(level);
  const config=applySeasonToPlayground(cfg.playground,cfg.season);
  let expected;
  for (const [natureDensity,isMobile] of [['high',false],['medium',true],['low',true]]) {
    const pg=builder.build(config,world,{level,natureDensity,isMobile});
    const lanes=pg.obstacles.map(o=>[o.lateral,o.type,o.raceDist,o.halfW,o.height]);
    if (expected) assert.deepEqual(lanes,expected,'Layout changed on level '+level);
    expected=lanes;
    if(level===1) assert.equal(lanes[0][0],-1.6);
    if(natureDensity==='high'){
      for (const racer of teams) {
        racer.reset(pg.track,0);
        for(let i=1;i<=245;i++) {
          if(i===70 && racer.isPlayer) assert.ok(racer.tryJump());
          if(i===170 && racer.isPlayer) assert.ok(racer.tryTriggerNitro());
          racer.update(1/60, pg.track, config.surface,input,'racing',i/60,
            [racer],null,cfg,pg.obstacles);
          if (i%12===0) {
            racer.root.updateMatrixWorld(true);
            for(const rig of [racer.leftRig,racer.rightRig]) {
              assert.equal(rig.legs.length,4);
              for (const leg of rig.legs) {
                leg.hoof.getWorldPosition(toes);
                assert.ok(Number.isFinite(toes.lengthSq()),'Invalid hoof transform');
              }
            }
            assert.ok(racer.reins.geometry.attributes.position.array.every(Number.isFinite));
          }
        }
        assert.ok(racer.distance>20 && (!racer.isPlayer || !racer.isAirborne) && racer.speed>0);
      }
    }
    if (level<=10 && natureDensity==='high') {
      const replay = new FinishReplay();
      const camera = new THREE.PerspectiveCamera(50, 16/9, .1, 200);
      const r = teams[level%2 ? 0 : 2];
      const track = pg.track;
      r.reset(track,0);
      r.distance = track.raceLength - 150;
      r.speed = 24;
      for(let i=1; i<1500 && !r.finished; i++) {
        r.update(1/60,track,config.surface,input,'racing',i/60,[r],null,cfg,[]);
        replay.record([r],i/60);
      }
      const time = r.finishTime;
      assert.ok(r.finished && time > 0 && replay.count > 240);
      assert.ok(replay.start(r,1));
      const angles = new Set();
      let frames = 0, held = 0;
      while(!replay.update(1/40, [r],track,camera)) {
        angles.add(replay.index);
        assert.ok(++frames < 350);
        assert.ok(Number.isFinite(camera.position.lengthSq()) && Number.isFinite(camera.fov));
        assert.equal(r.finishTime, time);
        if(replay.atLine) {
          held++;
          assert.ok(Math.abs(r.distance-track.raceLength)<.001, 'Missed finish stripe');
        }
      }
      assert.equal(angles.size,3);
      assert.ok(held>=50);
    }
    pg.dispose();
  }
}
teams.forEach(t=>t.dispose());
console.log('Passed 100 levels, 300 course layouts and 400 four-second motion checks and 10 slow-motion finishes with exact line holds.');
