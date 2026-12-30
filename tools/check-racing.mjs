// Offline geometry and motion regression checks. No WebGL context is needed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { AssetManager } from '../src/assets/AssetManager.js';
import { createFarmer } from '../src/entities/FarmerMotion.js';
import { batchRival } from '../src/entities/RivalBatch.js';
import { FIVE_JODI_LEVELS, getGridLanes, MAX_TEAMS } from '../src/game/Grid.js';
import { mobileShadows } from '../src/entities/TeamShadows.js';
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
await Promise.all(models.flatMap(m=>[m,m+'_rival',m+'_race_rival']).concat('farmer').map(async key=>{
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
  if (key.endsWith('_race_rival')) return;
  for (const term of ['Iris','Pupil','Eye_Highlight',...(key==='chhakda_cart'?['Nail']:[])]) {
    assert.ok([...materials].some(m=>m.includes(term)),key+' missing '+term);
  }
}));
const farmer = createFarmer(assets,0xdd6600,0xffffee);
const palm = new THREE.Vector3();
for (const pace of [0,1.5,4.8,0]) {
  for (let frame=0;frame<90;frame++) {
    farmer.update(1/60,pace/60,pace===0 ? 1 : 0,pace===1.5);
    farmer.hand.getWorldPosition(palm);
    assert.ok(palm.toArray().every(Number.isFinite));
    assert.ok(farmer.root.getObjectByName('Walk_Ankle_L').rotation.toArray().slice(0,3).every(Number.isFinite));
  }
}
const teams = ['bailgada','ghodabail'].flatMap(mode => [true,false].map(isPlayer =>
  new SharyatRacer({assets,mode,isPlayer,teamIndex:isPlayer ? 0 : 1})));
const five = [teams[0],...Array.from({length:4},(_,i)=>new SharyatRacer({
  assets, mode:'bailgada',isPlayer:false,teamIndex:i+1,lightRivals:true
}))];
assert.equal(new Set(five.map(r=>r.team.name)).size,MAX_TEAMS);
for (const rival of five.slice(1)) {
  const mesh = batchRival(rival.root);
  assert.ok(mesh?.geometry.attributes.jointId,'Missing rigid team batch');
  assert.equal(mesh.geometry.attributes.position.count,mesh.geometry.attributes.jointId.count);
  const shader = {uniforms:{},vertexShader:''};
  mesh.material.onBeforeCompile(shader);
  rival.root.updateMatrixWorld(true);
  mesh.onBeforeRender();
  const poses = shader.uniforms.teamParts.value;
  assert.ok(poses.length>=30 && poses.every(m=>m.elements.every(Number.isFinite)));
  assert.ok(mesh.geometry.attributes.jointId.array.every(i=>i<poses.length));
}
const fiveTracks = new Set();
const builder = Object.create(PlaygroundBuilder.prototype);
builder.groundDetail = {map:null};
// Run the actual layout, road and hazard code without creating cosmetic assets.
for (const key of Object.getOwnPropertyNames(PlaygroundBuilder.prototype)) {
  if ((key.startsWith('_build') || key.startsWith('_place')) && !['_buildJumpHurdles','_buildCloudSea'].includes(key)) builder[key]=()=>({});
}
builder._buildTerrain=()=>({terrainMesh:new THREE.Group()});
builder._buildAtmosphere=()=>({lights:{sun:{shadow:{dispose(){}}}}});
const world = new THREE.Scene();
const input = {throttle:1,steer:0,brake:false,boost:false};
const toes = new THREE.Vector3();
for(let level=1;level<=100;level++) {
  const cfg=getLevelConfig(level);
  const config=applySeasonToPlayground(cfg.playground,cfg.season);
  assert.equal(cfg.rivalCount,FIVE_JODI_LEVELS.includes(level) ? 4 : level>=21?3:2);
  const grid = getGridLanes(cfg.rivalCount);
  assert.equal(grid.length,cfg.rivalCount+1);
  for (let i=0;i<grid.length;i++) {
    assert.ok(Math.abs(grid[i])<=config.layout.halfWidth-1.85);
    for (const earlier of grid.slice(0,i)) assert.ok(Math.abs(earlier-grid[i])>=2.55);
  }
  if (grid.length===5) fiveTracks.add(config.id);
  if (level===1) {
    const shadow = mobileShadows(teams[0],config);
    shadow.update();
    const mesh = teams[0].root.children.at(-1);
    assert.ok(mesh.isInstancedMesh && mesh.count >= 18 && mesh.instanceMatrix.array.every(Number.isFinite));
    mesh.removeFromParent();
    shadow.dispose();
  }
  let expected;
  for (const [natureDensity,isMobile] of [['high',false],['medium',true],['low',true]]) {
    const pg=builder.build(config,world,{level,natureDensity,isMobile,fastGround:natureDensity!=='high',numLanes:grid.length});
    if (config.props.cloudSea) {
      const cloud = pg.group.children.find(m=>m.isInstancedMesh && m.count===42);
      assert.ok(cloud,'Missing cloud layer');
      const before=cloud.instanceMatrix.array[12];
      pg.update(1,1/60);
      assert.ok(cloud.instanceMatrix.array.every(Number.isFinite));
      assert.notEqual(cloud.instanceMatrix.array[12],before);
    }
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
    if (natureDensity==='high' && grid.length===5) {
      // Walk the ring buffer past capacity with five distinct positions.
      // A four-cart stride would overwrite the first team on every new frame.
      const replay = new FinishReplay();
      for (let i=0;i<five.length;i++) five[i].reset(pg.track,grid[i]);
      for (let n=1; n<=300; n++) {
        five.forEach((r,i)=>{ r.distance=pg.track.raceLength-(300-n)*.35-i*2; r.speed=21; });
        replay.record(five,n/60);
      }
      five[0].finishTime=5;
      assert.ok(replay.start(five[0],five.length));
      for (const p of [0,.3,.7,1]) {
        replay.seek(five,pg.track,p);
        five.forEach((r,i)=>{
          assert.ok(Math.abs(five[0].distance-r.distance-2*i)<1e-6);
          assert.equal(r.lateral,grid[i]);
          assert.ok(r.root.position.toArray().every(Number.isFinite));
        });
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
assert.equal(fiveTracks.size,10);
console.log('Passed five-jodi grids and replays on '+FIVE_JODI_LEVELS.length+' levels across all ten grounds.');
five.slice(1).forEach(t=>t.dispose());
teams.forEach(t=>t.dispose());
console.log('Passed 100 levels, 300 course layouts and 400 four-second motion checks and 10 slow-motion finishes with exact line holds.');
