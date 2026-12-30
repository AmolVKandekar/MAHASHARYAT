import * as THREE from 'three';
import { detailEarth, poolTexture } from '../assets/Earth.js';
import { treeCrown } from '../assets/Foliage.js';
import { placeShops } from './Fairground.js';
import { courseSeed } from './CourseSeeds.js';
import { TrackPath } from './TrackMath.js';
import {
  createTrackPBRTextures,
  createGroundDetailTextures,
  createSkyDomeMaterial,
  buildSkyEnvironmentMap,
} from '../assets/ProceduralTextures.js';

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function fbm2(x, z) {
  // 5-octave domain-warped organic FBM for natural rolling Deccan & Sahyadri countryside hills
  const wx = x + Math.sin(z * 0.008) * 18.0;
  const wz = z + Math.cos(x * 0.009) * 18.0;
  return (
    Math.sin(wx * 0.0095 + wz * 0.0075) * 0.44 +
    Math.cos(wx * 0.019 - wz * 0.016) * 0.27 +
    Math.sin(wx * 0.039 + wz * 0.033) * 0.16 +
    Math.cos(wx * 0.078 - wz * 0.068) * 0.08 +
    Math.sin(wx * 0.145 + wz * 0.125) * 0.05
  );
}

/**
 * Builds a realistic 3D Sharyat Playground with PBR bump textures, PMREM sky reflections,
 * dense cheering trackside village crowds, live animated Marathi Band troupes,
 * and Blender 5.3 architecture & nature models.
 */
export class PlaygroundBuilder {
  constructor(assetManager, renderer) {
    this.assets = assetManager;
    this.renderer = renderer;
    this.groundDetail = createGroundDetailTextures(19);
  }

  build(config, scene, options = {}) {
    const crowdMultiplier = options.crowdMultiplier ?? 1.0;
    const numLanes = options.numLanes ?? 3;
    const level = options.level ?? 1;
    this.isMobile = Boolean(options.isMobile);
    this.fastGround = Boolean(options.fastGround);
    this.shadowQuality = options.shadowQuality || (this.isMobile ? 'medium' : 'high');
    this.natureDensity = options.natureDensity || (this.isMobile ? 'medium' : 'high');
    const lengthScale = options.trackLengthScale ?? 1.0;

    const group = new THREE.Group();
    group.name = `Playground_${config.id}`;

    // Dynamic road shape challenge by level + user customizable Track Length Scale!
    const isShortKnockout = level > 1 && level % 5 === 0 && !config.layout.isClosed;
    const extraCurve = level >= 4 ? Math.min(34, (level - 3) * 0.46) : 0;
    const baseLen = config.layout.length ?? 700;
    const scaledLen = Math.round(baseLen * lengthScale);
    const layoutWithChallenge = {
      ...config.layout,
      extraCurve,
      radiusX: config.layout.radiusX ? Math.round(config.layout.radiusX * Math.sqrt(lengthScale)) : undefined,
      radiusZ: config.layout.radiusZ ? Math.round(config.layout.radiusZ * Math.sqrt(lengthScale)) : undefined,
      length: isShortKnockout
        ? Math.max(360, Math.round(scaledLen * 0.65))
        : scaledLen,
    };

    const track = new TrackPath(layoutWithChallenge);
    const rand = seededRand(config.index * 9973 + level * 131 + 17);
    const disposables = [];
    const animatedFlags = [];
    const animatedWater = [];
    const animatedClouds = [];
    const animatedPeople = [];
    const animatedBand = [];
    const obstacles = [];

    // 1. Atmosphere, Procedural Cloud Sky Dome, PMREM Environment Map, Fog, Following Sun Light
    const { lights, envRT, skyMat, sunOffset } = this._buildAtmosphere(config, track, scene, group, disposables);

    // 2. Sculpted Realistic Biome Terrain + Distant Sahyadri Mountain Ridge Ring
    const { terrainMesh, sampleTerrainY } = this._buildTerrain(config, track, disposables);
    group.add(terrainMesh);

    // 3. Natural Earth-Skirted PBR Dirt Track Ribbon + Rustic Bamboo & Jute Rope Fence
    this._buildTrackRibbon(config, track, numLanes, group, disposables);
    this._buildSideRailings(config, track, group, disposables, rand);

    // 4. Water Features (Canal / River / Ocean / Monsoon Puddles)
    if (config.props.waterType) {
      this._buildWater(config, track, group, disposables, animatedWater);
    }

    // 5. Sea of Clouds below Raigad Fort Plateau
    if (config.props.cloudSea) {
      this._buildCloudSea(track, group, disposables, animatedClouds, rand);
    }

    // 6. Blender GLB Start Gate & Finish Arch
    this._placeTrackGates(config, track, group);

    // 7. Live Animated Marathi Band Troupes (Dhol, Halgi, Tasha, Tutari!) along the track
    this._placeMarathiBands(config, track, sampleTerrainY, group, animatedBand);

    // 8. Dense Realistic Cheering Trackside Village Crowds along BOTH berms!
    this._placeTracksideCrowds(config, track, sampleTerrainY, crowdMultiplier, group, animatedPeople, rand);

    // 9. Blender GLB Mandaps, Temples, Bastions, Floodlights, Banyans & Palms
    this._placeBlenderProps(config, track, sampleTerrainY, group, disposables, rand);
    this._placeShops(config,track,sampleTerrainY,group,disposables,numLanes===5);

    // 9b. Lush Natural Countryside Grass, Wildflowers, Organic Neem/Mango Trees & Village Landmarks!
    this._buildNaturalGrassAndShrubs(config, track, sampleTerrainY, group, disposables, rand);
    this._buildNaturalCountrysideTrees(config, track, sampleTerrainY, group, disposables, rand);
    this._buildRuralLandmarks(config, track, sampleTerrainY, group, disposables, rand);

    // 10. Cultural Animated Saffron Bhagwa Flags + Overhead Festival Buntings
    this._buildWavingFlags(config, track, group, disposables, animatedFlags);
    this._buildOverheadBuntings(config, track, group, disposables);

    // 10b. Realistic Track Difficulties: Road Holes (खड्डे), Stones (दगड), Logs & Hay Bales!
    this._buildJumpHurdles(config, track, level, group, disposables, obstacles, seededRand(courseSeed(level, config.index)));

    // 11. Biome Specialties: Natural Leafy Sugarcane Plantations & Basalt Boulders
    if (config.props.sugarcane) {
      this._buildSugarcaneFields(track, sampleTerrainY, group, disposables, rand);
    }
    if (config.props.boulders > 0) {
      this._buildBoulders(config, track, sampleTerrainY, group, disposables, rand);
    }

    // Freeze local transforms on stationary scenery. Otherwise Three.js
    // rebuilds thousands of matrices per frame, even on hidden LOD branches.
    group.updateMatrixWorld(true);
    group.traverse(node => { node.matrixAutoUpdate = false; });
    for (const {mesh} of [...animatedFlags, ...animatedWater]) mesh.matrixAutoUpdate = true;
    for (const {node} of [...animatedPeople,...animatedBand]) node.matrixAutoUpdate = true;
    if (lights.sun) {
      lights.sun.matrixAutoUpdate = true;
      if (lights.sun.target) lights.sun.target.matrixAutoUpdate = true;
    }

    const zones = [];
    const far = this.isMobile ? 122 : this.fastGround ? 147 : 174;
    for (const node of group.children) {
      if (node.isInstancedMesh) disposables.push(node);
      const key = node.userData.assetKey;
      // Avoid drawing high-density crowds that only occupy a few pixels.
      if (this.fastGround && node.isLOD && node.levels.length === 3) {
        node.levels[2].distance = key === 'spectator_mandap' ? 39 : 30;
      }
      if (key || node.userData.roadside) {
        const range = key === 'spectator_mandap' ? far*1.2 :
          key === 'trackside_crowd' || key === 'marathi_band' ? far :
          node.userData.roadside ? far : 320;
        zones.push({node,range});
      }
    }
    scene.add(group);

    return {
      config,
      track,
      group,
      lights,
      skyMat,
      fog: scene.fog,
      obstacles,
      sampleTerrainY,
      update: (time, dt, beatPulse = 0, focusPos = null, cameraPosition = focusPos) => {
        if (cameraPosition) {
          for (const {node,range} of zones) {
            const limit = range + (node.visible ? 12 : 0);
            const distance = node.position.distanceToSquared(cameraPosition);
            node.visible = distance < limit*limit && (!node.userData.overhead || distance > 5*5);
          }
        }
        // Gentle drifting sky clouds in procedural atmospheric sky dome!
        if (skyMat && skyMat.uniforms && skyMat.uniforms.uTime) {
          skyMat.uniforms.uTime.value = time;
        }
        // Keep high-resolution crisp sun shadows centered smoothly on the player across 800m tracks!
        if (focusPos && lights.sun && sunOffset) {
          lights.sun.position.set(
            focusPos.x + sunOffset.x,
            focusPos.y + sunOffset.y,
            focusPos.z + sunOffset.z
          );
          lights.sun.target.position.copy(focusPos);
          lights.sun.target.updateMatrixWorld();
        }
        // Animate saffron flags waving in the breeze
        for (let i = 0; i < animatedFlags.length; i++) {
          const f = animatedFlags[i];
          if (!f.mesh.visible) continue;
          f.mesh.rotation.y = f.baseYaw + Math.sin(time * 4.5 + f.phase) * 0.22;
          f.mesh.rotation.z = Math.sin(time * 6.2 + f.phase) * 0.06;
        }
        // Subtle water shimmer
        for (const w of animatedWater) {
          w.mesh.position.y = w.baseY + Math.sin(time * 1.4 + w.phase) * 0.07;
        }
        // Drifting cloud sea below Raigad Fort
        if (animatedClouds.length) {
          const instances = animatedClouds[0].mesh.instanceMatrix;
          for (let i=0; i<animatedClouds.length; i++) {
            const c = animatedClouds[i];
            instances.array[16*i+12] = c.baseX + Math.sin(time*.08 + c.phase)*14;
          }
          instances.needsUpdate = true;
        }
        // Animate cheering trackside people bouncing & swaying to the excitement!
        const excitement = 0.055 + beatPulse * 0.095;
        for (let i = 0; i < animatedPeople.length; i++) {
          const p = animatedPeople[i];
          if (!p.cluster.visible || !p.cluster.levels[0].object.visible) continue;
          const bounce = Math.max(0, Math.sin(time * 5.2 + p.phase)) * excitement*.38;
          p.node.position.y = p.baseY + bounce;
          p.node.rotation.z = Math.sin(time * 3.8 + p.phase) * 0.028;
        }
        // Animate Marathi Band musicians drumming & swaying in exact sync with the live beat!
        for (let i = 0; i < animatedBand.length; i++) {
          const b = animatedBand[i];
          if (!b.cluster.visible || !b.cluster.levels[0].object.visible) continue;
          const hit = Math.max(beatPulse, Math.abs(Math.sin(time * 6.8 + b.phase)) * 0.5);
          b.node.position.y = b.baseY + hit * 0.09;
          b.node.rotation.x = Math.sin(time * 7.5 + b.phase) * 0.08 * (0.5 + hit);
          b.node.rotation.z = Math.cos(time * 4.2 + b.phase) * 0.06;
        }
      },
      dispose: () => {
        scene.remove(group);
        lights.sun.shadow.dispose();
        if (envRT) {
          scene.environment = null;
          envRT.dispose();
        }
        for (const item of disposables) {
          if (item && typeof item.dispose === 'function') {
            item.dispose();
          }
        }
      },
    };
  }

  _buildAtmosphere(config, track, scene, group, disposables) {
    const atm = config.atmosphere;
    const night = atm.isNight, wet = config.props.rain;
    const sunset = config.activeSeason?.id === 'sunset' || (config.index === 4 && !wet);
    const haze = night ? 0x344462 : wet ? 0xa3adb3 : sunset ? 0xedaf86 : 0xc8d5d7;
    scene.fog = new THREE.FogExp2(haze, Math.max(atm.fogDensity, night ? .005 : wet ? .0066 : .0048));
    scene.background = new THREE.Color(atm.skyHorizon);

    // Realistic PMREM Sky/Sun reflection map for PBR brass, iron, wet mud & coats
    let envRT = null;
    if (this.renderer) {
      envRT = buildSkyEnvironmentMap(this.renderer, atm);
      scene.environment = envRT.texture;
      scene.environmentIntensity = night ? .19 : wet ? .37 : .38;
    }

    const skyGeo = new THREE.SphereGeometry(1280, 32, 20);
    const skyMat = createSkyDomeMaterial(atm.skyTop, haze, atm.skyBottom, {
      sunPos: atm.sunPos,
      sunColor: atm.sunColor,
      isNight: atm.isNight,
      isRainy: config.props.rain,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    // Fill only pixels that survive the opaque depth test.
    skyMesh.renderOrder = 6;
    skyMesh.position.copy(track.center);
    group.add(skyMesh);
    disposables.push(skyGeo, skyMat);

    if (atm.isNight) {
      const starCount = 900;
      const starPositions = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(0.12 + Math.random() * 0.88);
        const r = 1050;
        starPositions[i * 3] = track.center.x + r * Math.sin(phi) * Math.cos(theta);
        starPositions[i * 3 + 1] = r * Math.cos(phi);
        starPositions[i * 3 + 2] = track.center.z + r * Math.sin(phi) * Math.sin(theta);
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      const starMat = new THREE.PointsMaterial({ color: 0xeaf0ff, size: 3.0, sizeAttenuation: true, fog: false });
      group.add(new THREE.Points(starGeo, starMat));
      disposables.push(starGeo, starMat);
    }

    const hemi = new THREE.HemisphereLight(night ? 0xaec9f2 : wet ? 0xd5e4ef : 0xc3ddff,
      night ? 0x57516a : wet ? 0x736c65 : 0xa07a5a, night ? 1.14 : wet ? 1.27 : .94);
    group.add(hemi);

    const sunOffset = new THREE.Vector3(...atm.sunPos).normalize().multiplyScalar(180);
    const sun = new THREE.DirectionalLight(night ? 0xffefda : wet ? 0xe1eaff : sunset ? 0xffbd86 : atm.sunColor,
      night ? 1.76 : wet ? 1.48 : sunset ? 2.52 : 2.95);
    sun.position.copy(track.center).add(sunOffset);
    sun.target.position.copy(track.center);
    const shadowMapSizes = { off: 0, low: 512, medium: 768, high: 1024 };
    const shadowRes = shadowMapSizes[this.shadowQuality] ?? 1024;
    sun.castShadow = shadowRes > 0;
    if (shadowRes > 0) {
      sun.shadow.mapSize.set(shadowRes, shadowRes);
    }
    sun.shadow.camera.near = 15;
    sun.shadow.camera.far = 420;
    const d = this.isMobile ? 13 : 17;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.00012;
    sun.shadow.normalBias = .029;
    sun.shadow.intensity = wet ? .41 : night ? .5 : .82;
    group.add(sun);
    group.add(sun.target);

    return { lights: { sun, hemi }, envRT, skyMat, sunOffset };
  }

  _buildTerrain(config, track, disposables) {
    const tCfg = config.terrain;
    const spanX = track.bounds.max.x - track.bounds.min.x;
    const spanZ = track.bounds.max.z - track.bounds.min.z;
    const maxExtent = Math.max(spanX, spanZ, 520);
    const size = Math.max(1220, Math.round(maxExtent + 520));
    // Both sizes use the same full-resolution track and berm ribbons.
    const segs = this.isMobile || this.fastGround ? 116 : 160;

    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);
    geo.translate(track.center.x, 0, track.center.z);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const cInner = new THREE.Color(tCfg.colorInner);
    const cMid = new THREE.Color(tCfg.colorMid);
    const cOuter = new THREE.Color(tCfg.colorOuter);
    // The darkest wet clays can lose all colour in a deep shadow. Blend
    // a little reflected sky / grass light into the baked colour there.
    const bounce = new THREE.Color(config.props.rain ? 0x87794b : 0x7b7356);
    const cRidge = new THREE.Color(tCfg.biome === 'konkan_coast' ? '#3d6342' : '#5e564a');
    const tmpCol = new THREE.Color();

    const hw = track.halfWidth;
    const biome = tCfg.biome;
    const ridgeStart = size * 0.30;
    const ridgeFull = size * 0.48;

    const computeHeightAndColor = (x, z) => {
      const info = track.nearestTrackInfo(x, z);
      const d = info.dist;
      const lat = info.signedLateral;
      const n = fbm2(x, z);
      const n2 = fbm2(x * 1.9 + 73, z * 1.9 - 41);

      let y = info.trackY;

      if (d <= hw + 0.6) {
        y = info.trackY - 0.14;
        tmpCol.copy(cInner);
      } else {
        const edge = d - (hw + 0.6);
        const bermT = THREE.MathUtils.clamp(edge / 10.5, 0, 1);
        const bermProfile = THREE.MathUtils.smoothstep(bermT, 0.06, 0.43) *
          (1 - THREE.MathUtils.smoothstep(bermT, 0.63, 1)) * tCfg.bermHeight * 0.38;

        let macroY = 0;
        if (biome === 'sahyadri_valley') {
          const valleyEdge = THREE.MathUtils.smoothstep(d, 54, 210);
          const rawPeak = (0.7 + 0.6 * Math.abs(n)) * (tCfg.hillAmp * 1.25) * valleyEdge * valleyEdge;
          macroY = Math.floor(rawPeak / 7.0) * 7.0 + (rawPeak % 7.0) * 0.48 + n2 * 1.8;
        } else if (biome === 'fort_plateau') {
          const drop = THREE.MathUtils.smoothstep(d, 40, 105);
          macroY = -drop * 52.0 + n * 3.0 * drop + (1 - drop) * n * 1.25;
        } else if (biome === 'riverbank') {
          const rightBlend = THREE.MathUtils.smoothstep(lat, hw + 2, hw + 44);
          const leftBlend = THREE.MathUtils.smoothstep(-lat, hw + 2, hw + 115);
          macroY = -rightBlend * 5.0 + leftBlend * (7.5 + n * 6.0) + n2 * 0.45;
        } else if (biome === 'konkan_coast') {
          const seaBlend = THREE.MathUtils.smoothstep(lat, hw + 2, hw + 46);
          const hillBlend = THREE.MathUtils.smoothstep(-lat, hw + 2, hw + 130);
          macroY = -seaBlend * 5.6 + hillBlend * (tCfg.hillAmp * 1.25 * (0.72 + 0.5 * n)) + n2 * 0.5;
        } else if (biome === 'sugarcane_valley') {
          const canalDist = Math.abs(lat - (hw + 20));
          const canalDip = canalDist < 8.5 ? -Math.cos((canalDist / 8.5) * Math.PI * 0.5) * 2.8 : 0;
          const farHills = THREE.MathUtils.smoothstep(d, 95, 250) * (tCfg.hillAmp * 1.8 * (1.1 + n));
          macroY = canalDip + farHills + n2 * 0.55;
        } else if (biome === 'night_stadium') {
          const bowl = THREE.MathUtils.smoothstep(d, hw + 2, hw + 32) * (1 - THREE.MathUtils.smoothstep(d, hw + 44, hw + 96));
          macroY = bowl * 6.2 + n * 0.85;
        } else {
          const hillBlend = THREE.MathUtils.smoothstep(d, 20, 165);
          macroY = hillBlend * (tCfg.hillAmp * 1.25 * (0.62 + 0.68 * n)) + n2 * 0.75 * hillBlend;
        }

        // Majestic Distant Sahyadri Mountain Ridge Ring around horizon (never a flat synthetic cutoff!)
        const rx = x - track.center.x;
        const rz = z - track.center.z;
        const radFromCenter = Math.sqrt(rx * rx + rz * rz);
        const ridgeBlend = THREE.MathUtils.smoothstep(radFromCenter, ridgeStart, ridgeFull);
        let distantRidge = 0;
        if (ridgeBlend > 0.001 && biome !== 'fort_plateau') {
          const allowRidge = !(biome === 'konkan_coast' && lat > hw + 10) && !(biome === 'riverbank' && lat > hw + 25);
          if (allowRidge) {
            const ridgeWave = Math.abs(Math.sin(Math.atan2(rz, rx) * 5.0 + n * 2.2));
            distantRidge = ridgeBlend * ridgeBlend * (26.0 + ridgeWave * 38.0 + Math.max(0, n) * 18.0);
          }
        }

        const transition = THREE.MathUtils.smoothstep(d, hw + 0.6, hw + 11.0);
        y = info.trackY + bermProfile + (macroY + distantRidge) * transition;

        const colMix = THREE.MathUtils.clamp((d - hw) / 68, 0, 1);
        if (colMix < 0.45) {
          tmpCol.copy(cInner).lerp(cMid, colMix / 0.45);
        } else {
          tmpCol.copy(cMid).lerp(cOuter, (colMix - 0.45) / 0.55);
        }
        if (distantRidge > 8) {
          tmpCol.lerp(cRidge, THREE.MathUtils.clamp((distantRidge - 8) / 36, 0, 0.72));
        }
        if (biome === 'konkan_coast' && lat > hw + 4) {
          tmpCol.lerp(cOuter, THREE.MathUtils.smoothstep(lat, hw + 4, hw + 24));
        }
        // Organic sunlit grass/earth hue & brightness variation
        tmpCol.offsetHSL(n2 * 0.018, n * 0.04, n * 0.055 + n2 * 0.025);
      }

      if (this.fastGround && (config.props.rain || config.atmosphere.isNight)) {
        const light = Math.max(tmpCol.r,tmpCol.g,tmpCol.b);
        tmpCol.lerp(bounce, Math.max(0, .28 - light*1.6));
      }
      return { y, r: tmpCol.r, g: tmpCol.g, b: tmpCol.b };
    };

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const res = computeHeightAndColor(vx, vz);
      pos.setY(i, res.y);
      colors[i * 3] = res.r;
      colors[i * 3 + 1] = res.g;
      colors[i * 3 + 2] = res.b;
    }

    // Lower the grid vertices supporting the entire road, including corners
    // on the outside of bends. The two finer berm ribbons close the cut.
    const step = size / segs;
    const span = hw + Math.SQRT2 * step + 0.5;
    const x0 = pos.getX(0), z0 = pos.getZ(0);
    for (const { point } of track.samples) {
      const xMin = Math.max(0, Math.ceil((point.x - x0 - span) / step));
      const xMax = Math.min(segs, Math.floor((point.x - x0 + span) / step));
      const zMin = Math.max(0, Math.ceil((point.z - z0 - span) / step));
      const zMax = Math.min(segs, Math.floor((point.z - z0 + span) / step));
      for (let z = zMin; z <= zMax; z++) {
        for (let x = xMin; x <= xMax; x++) {
          const i = z * (segs + 1) + x;
          const dx = pos.getX(i) - point.x, dz = pos.getZ(i) - point.z;
          if (dx * dx + dz * dz <= span * span) pos.setY(i, Math.min(pos.getY(i), point.y - 0.19));
        }
      }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = this.fastGround ? new THREE.MeshLambertMaterial({
      map: this.groundDetail.map, vertexColors:true, color:0xffffff,
    }) : new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.groundDetail.map,
      bumpMap: this.groundDetail.bumpMap,
      bumpScale: 0.28,
      roughness: config.surface.wet ? 0.55 : 0.94,
      metalness: 0.02,
    });

    detailEarth(mat, { wet:config.props.rain, night:config.atmosphere.isNight });
    const terrainMesh = new THREE.Mesh(geo, mat);
    terrainMesh.renderOrder = 4;
    terrainMesh.receiveShadow = true;
    disposables.push(geo, mat);

    // Interpolate on the very triangles used for distant prop placement.
    const gridY = (x, z) => {
      const u = THREE.MathUtils.clamp((x - x0) / step, 0, segs - 0.0001);
      const v = THREE.MathUtils.clamp((z - z0) / step, 0, segs - 0.0001);
      const i = Math.floor(u), j = Math.floor(v), k = j * (segs + 1) + i;
      const f = u - i, g = v - j;
      const b = pos.getY(k + segs + 1), d = pos.getY(k + 1);
      return f + g <= 1 ? pos.getY(k) * (1 - f - g) + d * f + b * g
        : pos.getY(k + segs + 2) * (f + g - 1) + d * (1 - g) + b * (1 - f);
    };
    const outer = Math.max(19, 2.65 * step);
    const sampleTerrainY = (x, z) => {
      const edge = track.nearestTrackInfo(x, z).dist - hw;
      const ground = gridY(x, z);
      if (edge >= outer) return ground;
      const y = computeHeightAndColor(x, z).y;
      return THREE.MathUtils.lerp(y, ground, THREE.MathUtils.smoothstep(edge, outer * 0.65, outer));
    };
    const edges = [0.55, 1.1, 1.8, 2.6, 3.8, 5.6, 8, 11, 14, outer * 0.82, outer, outer + 1.5];
    const bermPos = [], bermUV = [], bermColors = [], indices = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < track.samples.length; i++) {
        const s = track.samples[i];
        for (let j = 0; j < edges.length; j++) {
          const edge = edges[j];
          const x = s.point.x + s.right.x * side * (hw + edge);
          const z = s.point.z + s.right.z * side * (hw + edge);
          const p = computeHeightAndColor(x, z);
          const k = bermPos.length / 3;
          const y = j === 0 ? s.point.y - 0.12 : sampleTerrainY(x,z);
          bermPos.push(x, y - (j === edges.length - 1 ? 0.35 : 0), z);
          bermUV.push((x - x0) / size, 1 - (z - z0) / size);
          const shade = 0.78 + 0.14 * Math.sin(s.dist * 0.51 + j * 0.82) + 0.13 * Math.sin(s.dist * 0.26 - j);
          bermColors.push(p.r * shade, p.g * shade, p.b * shade);
          if (j && i) {
            const a = k - edges.length - 1;
            if (side === 1) indices.push(a, a + 1, k - 1, a + 1, k, k - 1);
            else indices.push(a, k - 1, a + 1, a + 1, k - 1, k);
          }
        }
      }
    }
    const berm = new THREE.BufferGeometry();
    berm.setAttribute('position', new THREE.Float32BufferAttribute(bermPos, 3));
    berm.setAttribute('uv', new THREE.Float32BufferAttribute(bermUV, 2));
    berm.setAttribute('color', new THREE.Float32BufferAttribute(bermColors, 3));
    berm.setIndex(indices);
    berm.computeVertexNormals();
    const shoulders = new THREE.Mesh(berm, mat);
    shoulders.renderOrder = 3;
    shoulders.receiveShadow = true;
    terrainMesh.add(shoulders);
    disposables.push(berm);
    return { terrainMesh, sampleTerrainY };
  }

  _buildTrackRibbon(config, track, numLanes, group, disposables) {
    const sCfg = config.surface;
    const { map: trackTex, bumpMap: trackBump } = createTrackPBRTextures({
      baseHex: sCfg.baseHex,
      rutHex: sCfg.rutHex,
      pebbleHex: sCfg.pebbleHex,
      laneColor: sCfg.laneColor,
      numLanes,
      wet: sCfg.wet,
      seed: config.index * 31 + 5,
    });
    if (this.fastGround) trackTex.anisotropy = 4;
    const repeatY = Math.round(track.totalLength / 15);
    trackTex.repeat.set(1, repeatY);
    trackBump.repeat.set(1, repeatY);
    disposables.push(trackTex, trackBump);

    // 4-column natural earth-skirted cross-section: outer shoulders slope smoothly down into terrain!
    const hw = track.halfWidth;
    const skirtW = 1.95;
    const samples = track.samples;
    const n = samples.length;

    const positions = new Float32Array(n * 4 * 3);
    const uvs = new Float32Array(n * 4 * 2);
    const indices = [];

    const colOffsets = [
      { lat: -(hw + skirtW), dy: -0.22, u: 0.0 },
      { lat: -hw,            dy:  0.045, u: 0.085 },
      { lat:  hw,            dy:  0.045, u: 0.915 },
      { lat:  (hw + skirtW), dy: -0.22, u: 1.0 },
    ];

    for (let i = 0; i < n; i++) {
      const s = samples[i];
      const baseV = i * 4;
      for (let c = 0; c < 4; c++) {
        const spec = colOffsets[c];
        const pt = s.point.clone().addScaledVector(s.right, spec.lat);
        const vi = baseV + c;
        positions[vi * 3] = pt.x;
        positions[vi * 3 + 1] = pt.y + spec.dy;
        positions[vi * 3 + 2] = pt.z;
        uvs[vi * 2] = spec.u;
        uvs[vi * 2 + 1] = s.u;
      }

      if (i < n - 1) {
        for (let c = 0; c < 3; c++) {
          const a = baseV + c;
          const b = baseV + c + 1;
          const d = baseV + 4 + c;
          const e = baseV + 4 + c + 1;
          indices.push(a, b, d, b, e, d);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    // Use the soil field's packed normals instead of three height samples
    // and a per-pixel environment lookup on the frame-rate preset.
    const mat = this.fastGround ? new THREE.MeshPhongMaterial({
      map:trackTex, specular:sCfg.wet ? 0x555e65 : 0x242220,
      shininess:sCfg.wet ? 46 : 7, side:THREE.DoubleSide,
    }) : new THREE.MeshStandardMaterial({
      map: trackTex,
      bumpMap: trackBump,
      bumpScale: sCfg.wet ? 0.14 : 0.30,
      roughness: sCfg.roughness,
      metalness: 0,
      side: THREE.DoubleSide,
    });

    detailEarth(mat, { road:true, wet:sCfg.wet, night:config.atmosphere.isNight });
    const ribbon = new THREE.Mesh(geo, mat);
    ribbon.renderOrder = 2;
    ribbon.receiveShadow = true;
    group.add(ribbon);
    disposables.push(geo, mat);

    const stripGeo = new THREE.PlaneGeometry(hw * 2 - 0.6, 1.25);
    stripGeo.rotateX(-Math.PI / 2);
    const startStripMat = new THREE.MeshStandardMaterial({ color: 0xf7f3e8, roughness: 0.92, transparent: true, opacity: 0.88 });
    // Two rows of chequers and a thin gold timing mark down the centre.
    const pixels = new Uint8Array(32 * 32 * 4);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const edge = y < 2 || y > 29 || y === 15 || y === 16;
      const dark = (x < 16) !== (y < 16);
      pixels.set(edge ? [255,198,43,255] : dark ? [30,28,33,255] : [250,240,216,255], (y*32+x)*4);
    }
    const checks = new THREE.DataTexture(pixels,32,32);
    checks.colorSpace = THREE.SRGBColorSpace;
    checks.wrapS = THREE.RepeatWrapping;
    checks.repeat.x = Math.round((hw*2-.6)/1.25);
    checks.generateMipmaps = true;
    checks.minFilter = THREE.LinearMipmapLinearFilter;
    checks.needsUpdate = true;
    disposables.push(checks);
    const finStripMat = new THREE.MeshStandardMaterial({ map:checks, roughness:.85, transparent:true, opacity:.95 });
    disposables.push(stripGeo, startStripMat, finStripMat);

    const startTf = track.getWorldTransform(track.startDist, 0);
    const startStrip = new THREE.Mesh(stripGeo, startStripMat);
    startStrip.position.copy(startTf.position).add(new THREE.Vector3(0, 0.085, 0));
    startStrip.rotation.set(startTf.pitch, startTf.yaw, 0, 'YXZ');
    if (!track.isClosed) group.add(startStrip);

    const finDist = track.finishDist;
    const finTf = track.getWorldTransform(finDist, 0);
    const finStrip = new THREE.Mesh(stripGeo, finStripMat);
    finStrip.position.copy(finTf.position).add(new THREE.Vector3(0, 0.09, 0));
    finStrip.rotation.set(finTf.pitch, finTf.yaw, 0, 'YXZ');
    group.add(finStrip);
  }

  _buildSideRailings(config, track, group, disposables, rand) {
    // Authentic natural Maharashtra village bamboo stakes (बांबू खांब) + twin jute ropes (दोरी)!
    const hw = track.halfWidth + 0.72;
    const step = 9.5;
    const count = Math.floor(track.totalLength / step);

    const postGeo = new THREE.CylinderGeometry(0.055, 0.075, 1.28, 6);
    const postMat = new THREE.MeshStandardMaterial({
      color: config.terrain.biome === 'fort_plateau' ? 0x6b6052 : 0x9e8256,
      roughness: 0.90,
    });
    const ropeGeo = new THREE.CylinderGeometry(0.022, 0.022, step + 0.35, 5);
    ropeGeo.rotateX(Math.PI * 0.5);
    const ropeMat = new THREE.MeshStandardMaterial({
      color: config.terrain.biome === 'fort_plateau' ? 0x877b6a : 0xc5a876,
      roughness: 0.94,
    });
    disposables.push(postGeo, postMat, ropeGeo, ropeMat);

    const totalInstances = count * 2;
    const posts = new THREE.InstancedMesh(postGeo, postMat, totalInstances);
    const topRopes = new THREE.InstancedMesh(ropeGeo, ropeMat, totalInstances);
    const midRopes = new THREE.InstancedMesh(ropeGeo, ropeMat, totalInstances);
    posts.castShadow = !this.isMobile;

    const dummy = new THREE.Object3D();
    let idx = 0;

    for (let i = 0; i < count; i++) {
      const dist = i * step + 2;
      if (dist >= track.totalLength - 2) break;
      const tf = track.getWorldTransform(dist, 0);
      for (const side of [-1, 1]) {
        const jitterLat = (rand() - 0.5) * 0.14;
        const p = tf.position.clone().addScaledVector(tf.right, side * (hw + jitterLat));
        const hScale = 0.90 + rand() * 0.22;
        dummy.position.set(p.x, p.y + 0.54 * hScale, p.z);
        dummy.rotation.set((rand() - 0.5) * 0.08, tf.yaw, (rand() - 0.5) * 0.08);
        dummy.scale.set(1, hScale, 1);
        dummy.updateMatrix();
        posts.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(p.x, p.y + 0.96, p.z);
        dummy.rotation.set(0, tf.yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        topRopes.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(p.x, p.y + 0.56, p.z);
        dummy.updateMatrix();
        midRopes.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    }

    posts.count = idx;
    topRopes.count = idx;
    midRopes.count = idx;
    group.add(posts, topRopes, midRopes);
  }

  _buildWater(config, track, group, disposables, animatedWater) {
    const type = config.props.waterType;
    if (type === 'river' || type === 'ocean') {
      const span = Math.max(track.bounds.max.z - track.bounds.min.z, track.totalLength);
      const wGeo = new THREE.PlaneGeometry(780, Math.max(1080, span + 540), 14, 14);
      wGeo.rotateX(-Math.PI / 2);
      const isOcean = type === 'ocean';
      const wMat = new THREE.MeshStandardMaterial({
        color: isOcean ? 0x16809e : 0x26799c,
        roughness: 0.10,
        metalness: 0.42,
        transparent: true,
        opacity: 0.90,
      });
      const water = new THREE.Mesh(wGeo, wMat);
      const baseY = isOcean ? -1.4 : -1.2;
      water.position.set(track.center.x - 395, baseY, track.center.z);
      water.receiveShadow = true;
      group.add(water);
      disposables.push(wGeo, wMat);
      animatedWater.push({ mesh: water, baseY, phase: 0 });
    } else if (type === 'canal') {
      const hw = track.halfWidth;
      const samples = track.samples;
      const n = samples.length;
      const positions = new Float32Array(n * 2 * 3);
      const indices = [];
      for (let i = 0; i < n; i++) {
        const s = samples[i];
        const p1 = s.point.clone().addScaledVector(s.right, hw + 15.5);
        const p2 = s.point.clone().addScaledVector(s.right, hw + 24.5);
        const vi = i * 2;
        positions[vi * 3] = p1.x;
        positions[vi * 3 + 1] = s.point.y - 1.35;
        positions[vi * 3 + 2] = p1.z;
        positions[(vi + 1) * 3] = p2.x;
        positions[(vi + 1) * 3 + 1] = s.point.y - 1.35;
        positions[(vi + 1) * 3 + 2] = p2.z;
        if (i < n - 1) {
          indices.push(vi, vi + 1, vi + 2, vi + 1, vi + 3, vi + 2);
        }
      }
      const cGeo = new THREE.BufferGeometry();
      cGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      cGeo.setIndex(indices);
      cGeo.computeVertexNormals();
      const cMat = new THREE.MeshStandardMaterial({
        color: 0x257891,
        roughness: 0.12,
        metalness: 0.34,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      });
      const canal = new THREE.Mesh(cGeo, cMat);
      group.add(canal);
      disposables.push(cGeo, cMat);
      animatedWater.push({ mesh: canal, baseY: 0, phase: 1.2 });
    } else if (type === 'puddles') {
      const pGeo = new THREE.PlaneGeometry(5.9,5.2);
      pGeo.rotateX(-Math.PI / 2);
      const puddle = poolTexture();
      const pMat = new THREE.MeshStandardMaterial({
        map:puddle, color:0xe7edf0, roughness:.11, metalness:.1,
        transparent:true, opacity:.62, depthWrite:false,
        polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
      });
      disposables.push(pGeo, pMat, puddle);
      const puddleCount = Math.min(28, Math.max(16, Math.round(track.totalLength / 28)));
      const puddles = new THREE.InstancedMesh(pGeo, pMat, puddleCount);
      const pud = new THREE.Object3D();
      group.add(puddles);
      for (let i = 0; i < puddleCount; i++) {
        const d = 28 + (i / puddleCount) * (track.totalLength - 56);
        const lat = ((i % 3) - 1) * 4.4;
        const tf = track.getWorldTransform(d, lat);
        pud.position.copy(tf.position).add(new THREE.Vector3(0, 0.068, 0));
        pud.scale.set(0.68 + (i % 3) * 0.22, 1, .7 + (i % 2) * 0.48);
        pud.rotation.set(tf.pitch, tf.yaw, 0, 'YXZ');
        pud.updateMatrix();
        puddles.setMatrixAt(i,pud.matrix);
      }
    }
  }

  _buildCloudSea(track, group, disposables, animatedClouds, rand) {
    const cloudGeo = new THREE.SphereGeometry(18, 12, 8);
    const cloudMat = this.fastGround ? new THREE.MeshLambertMaterial({
      color:0xfff3e2, transparent:true, opacity:.74,
    }) : new THREE.MeshStandardMaterial({
      color: 0xfff3e2,
      roughness: 0.95,
      transparent: true,
      opacity: 0.74,
    });
    disposables.push(cloudGeo, cloudMat);

    const mesh = new THREE.InstancedMesh(cloudGeo, cloudMat, 42);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const puff = new THREE.Object3D();
    for (let i = 0; i < mesh.count; i++) {
      const ang = (i / mesh.count) * Math.PI * 2 + rand() * 0.2;
      const dist = 78 + rand() * 195;
      const cx = track.center.x + Math.cos(ang) * dist;
      const cz = track.center.z + Math.sin(ang) * (dist * 1.25);
      const cy = -18 - rand() * 14;
      puff.position.set(cx, cy, cz);
      puff.scale.set(1.6 + rand() * 2.2, 0.36 + rand() * 0.22, 1.4 + rand() * 2.0);
      puff.updateMatrix();
      mesh.setMatrixAt(i, puff.matrix);
      animatedClouds.push({mesh, baseX:cx, phase:rand()*Math.PI*2});
    }
    mesh.computeBoundingSphere();
    mesh.boundingSphere.radius += 14; // cover the whole drift cycle
    group.add(mesh);
  }

  _placeTrackGates(config, track, group) {
    const scaleW = track.halfWidth / 8.5;

    // A circuit uses one shared start/finish gate at the timing line.
    if (!track.isClosed) {
      const startGate = this.assets.clone('start_gate');
      const stf = track.getWorldTransform(track.startDist, 0);
      startGate.position.copy(stf.position);
      startGate.rotation.y = stf.yaw;
      startGate.scale.set(scaleW, 1, 1);
      group.add(startGate);
    }
    const finDist = track.finishDist;
    const finishArch = this.assets.clone('finish_arch');
    const ftf = track.getWorldTransform(finDist, 0);
    finishArch.position.copy(ftf.position);
    finishArch.rotation.y = ftf.yaw;
    finishArch.scale.set(scaleW, 1, 1);
    group.add(finishArch);
  }

  _placeMarathiBands(config, track, sampleTerrainY, group, animatedBand) {
    const hw = track.halfWidth;
    const bandSpots = [
      // Right next to Start Gate (visible right in the Home Lobby & Launch!)
      { dist: track.startDist + 9, side: -1 },
      // Early-mid countryside cheering band!
      { dist: track.startDist + track.raceLength * 0.34, side: 1 },
      // Late-stretch final-sprint band!
      { dist: track.startDist + track.raceLength * 0.68, side: -1 },
      // Right at the Finish Kaman welcoming the champion!
      { dist: (track.isClosed ? track.totalLength - 22 : track.finishDist - 9), side: 1 },
    ];

    const hasRightWater = config.props.waterType === 'river' || config.props.waterType === 'ocean';

    bandSpots.forEach((spot, idx) => {
      const side = hasRightWater ? -1 : spot.side;
      const tf = track.getWorldTransform(spot.dist, side * (hw + 3.4));
      const y = sampleTerrainY(tf.position.x, tf.position.z);
      const band = this.assets.clone('marathi_band');
      band.position.set(tf.position.x, y - 0.04, tf.position.z);
      band.rotation.y = tf.yaw + (side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      group.add(band);

      // Register all 4 individual musicians for live beat-synced animation!
      ['Band_DholPlayer', 'Band_HalgiPlayer', 'Band_TashaPlayer', 'Band_TutariPlayer'].forEach((name, mIdx) => {
        const node = band.getObjectByName(name);
        if (node) {
          animatedBand.push({ cluster: band, node, baseY: node.position.y, phase: idx * 1.7 + mIdx * 0.85 });
        }
      });
    });
  }

  _placeTracksideCrowds(config, track, sampleTerrainY, crowdMultiplier, group, animatedPeople, rand) {
    const hw = track.halfWidth;
    const hasRightWater = config.props.waterType === 'river' || config.props.waterType === 'ocean';
    // Dense realistic cheering Maharashtra villagers lining both sides of the longer 700-820m track!
    const baseStep = config.props.flagDensity === 'ultra' ? 28 : 36;
    const step = Math.max(14, baseStep / crowdMultiplier);

    let clusterIdx = 0;
    for (let dist = track.startDist + 14; dist < track.totalLength - 18; dist += step) {
      for (const side of [-1, 1]) {
        if (hasRightWater && side > 0 && clusterIdx % 2 === 1) continue;
        const latOff = side * (hw + 2.4 + rand() * 1.4);
        const tf = track.getWorldTransform(dist + (rand() - 0.5) * 4, latOff);
        const y = sampleTerrainY(tf.position.x, tf.position.z);
        if (Math.abs(y-tf.position.y) > 2.5) continue;

        const crowd = this.assets.clone('trackside_crowd');
        crowd.position.set(tf.position.x, y - 0.05, tf.position.z);
        crowd.rotation.y = tf.yaw + (side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        // Fit the whole distant silhouette to the verge. Closer people
        // stand on individual foot positions and retain animated pivots.
        crowd.updateMatrixWorld(true);
        for (const { object } of crowd.levels) {
          if (object.userData.assetKey.endsWith('_distant')) {
            const l = crowd.localToWorld(new THREE.Vector3(-2.6,0,0));
            const r = crowd.localToWorld(new THREE.Vector3(2.6,0,0));
            object.rotation.z = Math.atan2(sampleTerrainY(r.x,r.z)-sampleTerrainY(l.x,l.z),5.2);
            continue;
          }
          for (let v=0;v<6;v++) {
            const person = object.getObjectByName('Villager_' + v + '_Anim');
            if (!person) continue;
            const feet = person.getWorldPosition(new THREE.Vector3());
            person.position.y += sampleTerrainY(feet.x,feet.z) - y + .03;
          }
        }
        group.add(crowd);

        // Animate the near figures only.
        for (let v = 0; v < 6; v++) {
          const vNode = crowd.getObjectByName(`Villager_${v}_Anim`);
          if (vNode) {
            animatedPeople.push({
              cluster: crowd, node: vNode,
              baseY: vNode.position.y,
              phase: clusterIdx * 0.9 + v * 1.15,
            });
          }
        }
        clusterIdx++;
      }
    }
  }

  _placeShops(...args) {
    placeShops(this.assets, ...args);
  }

  _placeBlenderProps(config, track, sampleTerrainY, group, disposables, rand) {
    const pCfg = config.props;
    const hw = track.halfWidth;
    const hasRightWater = pCfg.waterType === 'river' || pCfg.waterType === 'ocean';

    // 1. Spectator Mandaps / Shamiana Tents facing inward
    const mCount = pCfg.mandaps;
    for (let i = 0; i < mCount; i++) {
      const t = (i + 0.5) / mCount;
      const dist = track.isClosed
        ? t * track.totalLength
        : track.startDist + 18 + t * (track.raceLength - 36);
      const side = hasRightWater ? -1 : i % 2 === 0 ? -1 : 1;
      const offset = side * (hw + 7.4);
      const tf = track.getWorldTransform(dist, offset);
      const y = sampleTerrainY(tf.position.x, tf.position.z);

      const mandap = this.assets.clone('spectator_mandap');
      mandap.position.set(tf.position.x, y - 0.15, tf.position.z);
      mandap.rotation.y = tf.yaw + (side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      group.add(mandap);
    }

    // 2. Maharashtra Village Temples
    for (let i = 0; i < pCfg.temples; i++) {
      const dist = track.isClosed
        ? track.totalLength * (0.25 + i * 0.5)
        : track.startDist + track.raceLength * (0.38 + i * 0.36);
      const side = hasRightWater ? -1 : i % 2 === 0 ? -1 : 1;
      const offset = side * (hw + 26 + rand() * 10);
      const tf = track.getWorldTransform(dist, offset);
      const y = sampleTerrainY(tf.position.x, tf.position.z);

      const temple = this.assets.clone('village_temple');
      temple.position.set(tf.position.x, y - 0.3, tf.position.z);
      temple.rotation.y = tf.yaw + (side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      temple.scale.setScalar(1.25);
      group.add(temple);
    }

    // 3. Maratha Fort Bastions
    for (let i = 0; i < pCfg.bastions; i++) {
      const t = (i + 0.4) / pCfg.bastions;
      const dist = track.isClosed
        ? t * track.totalLength
        : track.startDist + t * track.raceLength;
      const side = i % 2 === 0 ? -1 : 1;
      const offset = side * (hw + (config.terrain.biome === 'fort_plateau' ? 22 : 34));
      const tf = track.getWorldTransform(dist, offset);
      const y = sampleTerrainY(tf.position.x, tf.position.z);

      const bastion = this.assets.clone('fort_bastion');
      bastion.position.set(tf.position.x, y - 0.5, tf.position.z);
      bastion.rotation.y = rand() * Math.PI * 2;
      bastion.scale.setScalar(config.terrain.biome === 'fort_plateau' ? 1.15 : 1.45);
      group.add(bastion);
    }

    // 4. Floodlight Towers + Soft Volumetric Beams (Baramati Night Arena)
    if (pCfg.floodlights > 0) {
      const coneGeo = new THREE.ConeGeometry(8.5, 22, 24, 1, true);
      const coneMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: new THREE.Color(0xfff1cc) } },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vViewDir = normalize(-mvPos.xyz);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            float edge = pow(abs(dot(vNormal, vViewDir)), 1.6);
            float vertical = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
            float alpha = edge * vertical * 0.16;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
      });
      disposables.push(coneGeo, coneMat);

      for (let i = 0; i < pCfg.floodlights; i++) {
        const dist = (i / pCfg.floodlights) * track.totalLength;
        const side = i % 2 === 0 ? 1 : -1;
        const tf = track.getWorldTransform(dist, side * (hw + 12.5));
        const y = sampleTerrainY(tf.position.x, tf.position.z);

        const tower = this.assets.clone('floodlight_tower');
        tower.position.set(tf.position.x, y - 0.2, tf.position.z);
        tower.rotation.y = tf.yaw + (side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        group.add(tower);

        const cone = new THREE.Mesh(coneGeo, coneMat);
        const trackCenter = track.getWorldTransform(dist, 0).position;
        const lampPos = new THREE.Vector3(tf.position.x, y + 16.2, tf.position.z);
        const mid = lampPos.clone().lerp(trackCenter, 0.5);
        cone.position.copy(mid);
        cone.lookAt(trackCenter);
        cone.rotateX(-Math.PI * 0.5);
        group.add(cone);

        if (i % 8 === 0) {
          const pl = new THREE.PointLight(0xffe2b6, 95, 56, 1.5);
          pl.position.set(trackCenter.x, trackCenter.y + 13.5, trackCenter.z);
          group.add(pl);
        }
      }
    }

    // 5. Banyan Trees
    for (let i = 0; i < pCfg.banyans; i++) {
      const dist = rand() * track.totalLength;
      const side = hasRightWater ? -1 : rand() > 0.5 ? 1 : -1;
      const offset = side * (hw + 17 + rand() * 38);
      const tf = track.getWorldTransform(dist, offset);
      const y = sampleTerrainY(tf.position.x, tf.position.z);
      if (y < -2.0) continue;

      const tree = this.assets.clone('banyan_tree');
      tree.position.set(tf.position.x, y - 0.25, tf.position.z);
      tree.rotation.y = rand() * Math.PI * 2;
      tree.scale.setScalar(0.85 + rand() * 0.55);
      group.add(tree);
    }

    // 6. Coconut Palms
    for (let i = 0; i < pCfg.palms; i++) {
      const dist = rand() * track.totalLength;
      const side = hasRightWater
        ? rand() > 0.28 ? -1 : 1
        : rand() > 0.5 ? 1 : -1;
      const maxOff = side > 0 && hasRightWater ? 14 : 34;
      const offset = side * (hw + 6.0 + rand() * maxOff);
      const tf = track.getWorldTransform(dist, offset);
      const y = sampleTerrainY(tf.position.x, tf.position.z);
      if (y < -1.0) continue;

      const palm = this.assets.clone('coconut_palm');
      palm.position.set(tf.position.x, y - 0.15, tf.position.z);
      palm.rotation.y = rand() * Math.PI * 2;
      palm.scale.setScalar(0.82 + rand() * 0.45);
      group.add(palm);
    }
  }

  /**
   * Lush natural Maharashtra wild grass tufts, roadside bushes & marigold wildflowers
   * built with a shared instanced mesh per vegetation type.
   */
  _buildNaturalGrassAndShrubs(config, track, sampleTerrainY, group, disposables, rand) {
    const hw = track.halfWidth;
    const biome = config.terrain.biome;
    const hasRightWater = config.props.waterType === 'river' || config.props.waterType === 'ocean';

    // 1. Slender natural 5-blade curved wild grass tuft geometry (delicate fine blades, no chunky quads!)
    const bladeVerts = [];
    const bladeIdx = [];
    let vOff = 0;
    for (let b = 0; b < 5; b++) {
      const ang = (b / 5) * Math.PI * 2 + b * 0.37;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const px = -sin * 0.048;
      const pz = cos * 0.048;
      const ox = cos * 0.14;
      const oz = sin * 0.14;
      const h = 0.36 + (b % 3) * 0.11;
      const lean = 0.18 + (b % 2) * 0.10;
      // 3-vert slender arched triangle blade tapering cleanly to a fine tip!
      bladeVerts.push(
        ox - px, 0, oz - pz,
        ox + px, 0, oz + pz,
        ox + cos * lean, h, oz + sin * lean
      );
      bladeIdx.push(vOff, vOff + 1, vOff + 2);
      vOff += 3;
    }
    const grassGeo = new THREE.BufferGeometry();
    grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(bladeVerts, 3));
    grassGeo.setIndex(bladeIdx);

    const isDry = biome === 'red_deccan' || biome === 'deccan_arid' || biome === 'riverbank';
    const isLush = biome === 'sugarcane_valley' || biome === 'konkan_coast' || biome === 'monsoon_mud';
    const grassBase = isLush ? 0x3b7a2c : isDry ? 0x7a7d3a : 0x4f7432;
    // Dark roots and warm tips give the verge depth without extra draw calls.
    const bladeColors = bladeIdx.flatMap(i => i % 3 === 2 ? [1.37, 1.25, 0.86] : [0.38, 0.31, 0.23]);
    grassGeo.setAttribute('color', new THREE.Float32BufferAttribute(bladeColors, 3));
    // A blade is a single two-sided sheet. Baked colour prevents the
    // reverse side from turning black as the chase camera moves past.
    const grassMat = new THREE.MeshBasicMaterial({
      color: config.atmosphere.isNight ? 0x68759a : 0xffffff,
      vertexColors: true,
      side: THREE.DoubleSide,
    });
    disposables.push(grassGeo, grassMat);

    const densityMult = this.natureDensity === 'low' ? 0.35 : this.natureDensity === 'high' ? 1.15 : 0.72;
    const grassCount = Math.round((this.isMobile ? 3000 : 5900) * densityMult);
    const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
    const dummy = new THREE.Object3D();
    const cTmp = new THREE.Color();
    const baseC = new THREE.Color(grassBase);
    let gPlaced = 0;

    for (let i = 0; i < grassCount; i++) {
      const dist = rand() * track.totalLength;
      const side = hasRightWater ? (rand() > 0.22 ? -1 : 1) : (rand() > 0.5 ? 1 : -1);
      // Concentrate the detail along the part of the verge visible at racing speed.
      const nearShoulder = rand() < 0.8;
      const maxLat = nearShoulder ? 5 : side > 0 && hasRightWater ? 8.5 : 82;
      const offset = side * (hw + 1.45 + rand() * maxLat);
      const tf = track.getWorldTransform(dist, offset);
      const y = sampleTerrainY(tf.position.x, tf.position.z);
      if (y < -0.6) continue;

      const sx = 0.75 + rand() * 0.75;
      const sy = 0.65 + rand() * 0.75;
      dummy.position.set(tf.position.x, y - 0.04, tf.position.z);
      dummy.rotation.set((rand() - 0.5) * 0.16, rand() * Math.PI * 2, (rand() - 0.5) * 0.16);
      dummy.scale.set(sx, sy, sx);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(gPlaced, dummy.matrix);

      cTmp.copy(baseC).offsetHSL((rand() - 0.5) * 0.04, (rand() - 0.5) * 0.10, (rand() - 0.5) * 0.09);
      grassMesh.setColorAt(gPlaced, cTmp);
      gPlaced++;
    }
    grassMesh.count = gPlaced;
    grassMesh.instanceMatrix.needsUpdate = true;
    if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
    group.add(grassMesh);

    // 2. Natural Organic Countryside Bushes & Wildflower Shrubs (Icosahedron low-poly organic clumps!)
    const bushGeo = treeCrown().geometry.clone().scale(.36,.36,.36);
    const bushMat = treeCrown().material.clone();
    const flowerGeo = new THREE.DodecahedronGeometry(0.18, 0);
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
    disposables.push(bushGeo, bushMat, flowerGeo, flowerMat);

    const bushCount = Math.round((this.isMobile ? 160 : 280) * densityMult);
    const bushMesh = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
    const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, bushCount);
    const bushBase = new THREE.Color(isLush ? 0x2c6324 : isDry ? 0x5c692c : 0x3b6329);
    const flowerPalette = [new THREE.Color(0xff9a1f), new THREE.Color(0xffd23f), new THREE.Color(0xfff4d6), new THREE.Color(0xe85a4f)];
    let bPlaced = 0;
    let fPlaced = 0;

    for (let i = 0; i < bushCount; i++) {
      const dist = rand() * track.totalLength;
      const side = hasRightWater ? -1 : (rand() > 0.5 ? 1 : -1);
      const offset = side * (hw + 4.8 + rand() * 68);
      const tf = track.getWorldTransform(dist, offset);
      const y = sampleTerrainY(tf.position.x, tf.position.z);
      if (y < -0.5) continue;

      const s = 0.65 + rand() * 1.25;
      dummy.position.set(tf.position.x, y + s * 0.35, tf.position.z);
      dummy.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
      dummy.scale.set(s * (1.1 + rand() * 0.4), s * (0.58 + rand() * 0.25), s * (1.0 + rand() * 0.35));
      dummy.updateMatrix();
      bushMesh.setMatrixAt(bPlaced, dummy.matrix);

      cTmp.copy(bushBase).offsetHSL((rand() - 0.5) * 0.05, (rand() - 0.5) * 0.12, (rand() - 0.5) * 0.10);
      bushMesh.setColorAt(bPlaced, cTmp.lerp(new THREE.Color(0xd0d988),.62));
      bPlaced++;

      // Scatter village wildflowers on 55% of shrubs!
      if (rand() < 0.55) {
        dummy.position.set(
          tf.position.x + (rand() - 0.5) * s * 0.8,
          y + s * 0.68,
          tf.position.z + (rand() - 0.5) * s * 0.8
        );
        dummy.scale.setScalar(0.8 + rand() * 0.7);
        dummy.updateMatrix();
        flowerMesh.setMatrixAt(fPlaced, dummy.matrix);
        flowerMesh.setColorAt(fPlaced, flowerPalette[Math.floor(rand() * flowerPalette.length)]);
        fPlaced++;
      }
    }
    bushMesh.count = bPlaced;
    flowerMesh.count = fPlaced;
    if (bushMesh.instanceColor) bushMesh.instanceColor.needsUpdate = true;
    if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
    group.add(bushMesh, flowerMesh);
  }

  /**
   * Lush organic Maharashtra countryside Neem, Mango & Acacia trees carpeting the
   * 700-820m hills & farm borders (InstancedMesh: gnarled trunks + 3-puff multi-tinted canopies!).
   */
  _buildNaturalCountrysideTrees(config, track, sampleTerrainY, group, disposables, rand) {
    if (config.terrain.biome === 'night_stadium') return;
    const hw = track.halfWidth;
    const hasRightWater = config.props.waterType === 'river' || config.props.waterType === 'ocean';
    const densityMult = this.natureDensity === 'low' ? 0.38 : this.natureDensity === 'high' ? 1.15 : 0.72;
    const treeCount = Math.round((this.isMobile ? 48 : 86) * densityMult);

    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.34, 4.4, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3926, roughness: 0.94 });
    const {geometry: canopyGeo, material: canopyMat} = treeCrown();
    disposables.push(trunkGeo, trunkMat);

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount * 3);
    canopies.receiveShadow = false;

    const dummy = new THREE.Object3D();
    const isDry = config.terrain.biome === 'red_deccan' || config.terrain.biome === 'deccan_arid';
    const baseLeaf = new THREE.Color(config.atmosphere.isNight ? 0x657180 : config.props.rain ?
      0x94aaba : isDry ? 0xffe6b3 : 0xc9f3dc);
    const cTmp = new THREE.Color();

    let tIdx = 0;
    let cIdx = 0;
    for (let i = 0; i < treeCount; i++) {
      const dist = rand() * track.totalLength;
      const side = hasRightWater ? -1 : (rand() > 0.5 ? 1 : -1);
      const offset = side * (hw + 22 + rand() * 115);
      const tf = track.getWorldTransform(dist, offset);
      const y = sampleTerrainY(tf.position.x, tf.position.z);
      if (y < -1.5) continue;

      const scale = 0.78 + rand() * 0.85;
      const leanX = (rand() - 0.5) * 0.14;
      const leanZ = (rand() - 0.5) * 0.14;

      dummy.position.set(tf.position.x, y + 2.0 * scale, tf.position.z);
      dummy.rotation.set(leanX, rand() * Math.PI * 2, leanZ);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(tIdx++, dummy.matrix);

      // 3 overlapping organic foliage puffs forming a wide natural Indian Neem/Mango crown!
      const puffs = [
        [0, 4.4, 0, 1.18, 0.76, 1.12],
        [-1.35, 3.7, 0.6, 0.88, 0.65, 0.85],
        [1.25, 3.85, -0.55, 0.92, 0.68, 0.88],
      ];
      for (const [px, py, pz, sx, sy, sz] of puffs) {
        dummy.position.set(
          tf.position.x + px * scale,
          y + py * scale,
          tf.position.z + pz * scale
        );
        dummy.rotation.set(rand() * 0.6, rand() * Math.PI * 2, rand() * 0.6);
        dummy.scale.set(sx * scale, sy * scale, sz * scale);
        dummy.updateMatrix();
        canopies.setMatrixAt(cIdx, dummy.matrix);

        cTmp.copy(baseLeaf).offsetHSL((rand() - 0.5) * 0.055, (rand() - 0.5) * 0.12, (rand() - 0.5) * 0.11);
        canopies.setColorAt(cIdx, cTmp.multiplyScalar(.82+rand()*.51));
        cIdx++;
      }
    }

    trunks.count = tIdx;
    canopies.count = cIdx;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    group.add(trunks, canopies);
  }

  /**
   * Authentic rural Maharashtra farm haystacks (गवताची गंजी) & 100m roadside stone distance markers!
   */
  _buildRuralLandmarks(config, track, sampleTerrainY, group, disposables, rand) {
    const hw = track.halfWidth;
    const hasRightWater = config.props.waterType === 'river' || config.props.waterType === 'ocean';

    // 1. White-washed Rural Stone Distance Milestones every 100m along the long track!
    const stoneGeo = new THREE.BoxGeometry(0.36, 0.78, 0.18);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.88 });
    const capGeo = new THREE.BoxGeometry(0.38, 0.22, 0.20);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xff6a00, roughness: 0.72 });
    disposables.push(stoneGeo, stoneMat, capGeo, capMat);

    for (let d = 100; d < track.raceLength - 40; d += 100) {
      const side = hasRightWater ? -1 : 1;
      const tf = track.getWorldTransform(track.startDist + d, side * (hw + 2.3));
      const y = sampleTerrainY(tf.position.x, tf.position.z);
      const st = new THREE.Mesh(stoneGeo, stoneMat);
      st.position.set(tf.position.x, y + 0.36, tf.position.z);
      st.rotation.y = tf.yaw;
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(tf.position.x, y + 0.76, tf.position.z);
      cap.rotation.y = tf.yaw;
      group.add(st, cap);
    }

    // 2. Traditional Conical Village Haystacks (गवताची गंजी) in surrounding farmlands!
    if (config.terrain.biome === 'night_stadium' || config.terrain.biome === 'fort_plateau') return;
    const hayBaseGeo = new THREE.CylinderGeometry(1.75, 2.05, 1.4, 10);
    const hayTopGeo = new THREE.ConeGeometry(1.88, 2.25, 10);
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xc29b4d, roughness: 0.96 });
    disposables.push(hayBaseGeo, hayTopGeo, hayMat);

    const hayCount = 10;
    const bases = new THREE.InstancedMesh(hayBaseGeo, hayMat, hayCount);
    const tops = new THREE.InstancedMesh(hayTopGeo, hayMat, hayCount);
    const dummy = new THREE.Object3D();
    let placed = 0;

    for (let i = 0; i < hayCount; i++) {
      const dist = 45 + rand() * (track.totalLength - 90);
      const side = hasRightWater ? -1 : (rand() > 0.5 ? 1 : -1);
      const offset = side * (hw + 32 + rand() * 58);
      const tf = track.getWorldTransform(dist, offset);
      const y = sampleTerrainY(tf.position.x, tf.position.z);
      if (y < -0.5) continue;

      const sc = 0.8 + rand() * 0.55;
      dummy.position.set(tf.position.x, y + 0.65 * sc, tf.position.z);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      bases.setMatrixAt(placed, dummy.matrix);

      dummy.position.y = y + 2.42 * sc;
      dummy.updateMatrix();
      tops.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    bases.count = placed;
    tops.count = placed;
    group.add(bases, tops);
  }

  _buildWavingFlags(config, track, group, disposables, animatedFlags) {
    const step =
      config.props.flagDensity === 'ultra' ? 24 : config.props.flagDensity === 'high' ? 32 : 42;
    const hw = track.halfWidth + 2.15;

    const poleGeo = new THREE.CylinderGeometry(0.04, 0.055, 4.4, 6);
    const poleMat = new THREE.MeshLambertMaterial({ color: 0xdec89c });
    const poles = new THREE.InstancedMesh(poleGeo,poleMat,2*Math.ceil(track.totalLength/step));
    const post = new THREE.Matrix4();
    group.add(poles);

    const flagShape = new THREE.Shape();
    flagShape.moveTo(0, 0);
    flagShape.lineTo(1.75, 0.42);
    flagShape.lineTo(0, 0.92);
    flagShape.closePath();
    const flagGeo = new THREE.ShapeGeometry(flagShape);

    const flagMats = [
      new THREE.MeshStandardMaterial({ color: 0xff6600, roughness: 0.55, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: 0xe61c24, roughness: 0.55, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: 0xffb300, roughness: 0.55, side: THREE.DoubleSide }),
    ];
    disposables.push(poleGeo, poleMat, flagGeo, ...flagMats);

    let idx = 0;
    for (let dist = 12; dist < track.totalLength - 12; dist += step) {
      const tf = track.getWorldTransform(dist, 0);
      for (const side of [-1, 1]) {
        const p = tf.position.clone().addScaledVector(tf.right, side * hw);
        poles.setMatrixAt(idx,post.makeTranslation(p.x,p.y+2.2,p.z));
        const fMat = flagMats[idx % flagMats.length];
        const flag = new THREE.Mesh(flagGeo, fMat);
        flag.userData.roadside = true;
        flag.position.set(p.x, p.y + 3.45, p.z);
        const baseYaw = tf.yaw + (side > 0 ? 0.3 : -0.3);
        flag.rotation.y = baseYaw;
        group.add(flag);

        animatedFlags.push({ mesh: flag, baseYaw, phase: idx * 0.7 });
        idx++;
      }
    }
    poles.count = idx;
  }

  _buildOverheadBuntings(config, track, group, disposables) {
    // Festive overhead triangular bunting garlands strung across the track every ~65m!
    const hw = track.halfWidth + 1.9;
    const triGeo = new THREE.BufferGeometry();
    triGeo.setAttribute('position',new THREE.Float32BufferAttribute(
      [-.27,.26,0, .27,.26,0, .04,-.29,.065],3));
    triGeo.computeVertexNormals();
    const pennantMat = new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
    const colors = [0xff6a00,0xffc815,0xe61c34,0xf7f5ed].map(c=>new THREE.Color(c));
    const matrix = new THREE.Matrix4();
    const ropeMat = new THREE.LineBasicMaterial({ color: 0xffe4b5, transparent: true, opacity: 0.55 });
    disposables.push(triGeo, ropeMat, pennantMat);

    for (let dist = track.startDist + 72; dist < track.totalLength - 55; dist += 96) {
      const tf = track.getWorldTransform(dist, 0);
      const pts = [];
      const nSegs = 14;
      const pennants = new THREE.InstancedMesh(triGeo,pennantMat,nSegs-1);
      pennants.position.copy(tf.position);
      pennants.position.y += 7;
      pennants.userData.roadside = pennants.userData.overhead = true;
      group.add(pennants);
      for (let k = 0; k <= nSegs; k++) {
        const t = k / nSegs;
        const lat = -hw + t * (hw * 2);
        const sag = Math.sin(t * Math.PI) * 1.15;
        const p = tf.position.clone().addScaledVector(tf.right, lat);
        p.y += 8.15 - sag;
        pts.push(p);
        if (k > 0 && k < nSegs) {
          matrix.makeRotationY(tf.yaw);
          matrix.setPosition(p.x-pennants.position.x,p.y-pennants.position.y-.26,p.z-pennants.position.z);
          pennants.setMatrixAt(k-1,matrix);
          pennants.setColorAt(k-1,colors[(k+Math.round(dist))%colors.length]);
        }
      }
      const ropeGeo = new THREE.BufferGeometry().setFromPoints(pts);
      disposables.push(ropeGeo);
      group.add(new THREE.Line(ropeGeo, ropeMat));
    }
  }

  _buildJumpHurdles(config, track, level, group, disposables, obstacles, rand) {
    // Realistic rural Maharashtra track difficulties scaling up from Level 1 to Level 100:
    //  1) Road Holes / Potholes (खड्डे) — dark mud/water crater with raised soil lip
    //  2) Jagged Track Stones / Rocks (दगड) — cluster of Deccan basalt stones on the lane
    //  3) Fallen Timber Logs (लाकूड)
    //  4) Bound Golden Hay Bales
    // Press Caps Lock to LEAP right over them (+18% NITRO + Crowd Roar) or steer smoothly around!
    const hayGeo = new THREE.BoxGeometry(3.2, 0.72, 0.78);
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xd9a843, roughness: 0.92 });
    const bandGeo = new THREE.BoxGeometry(3.26, 0.14, 0.82);
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xe63612, roughness: 0.65 });

    const logGeo = new THREE.CylinderGeometry(0.30, 0.32, 3.4, 10);
    logGeo.rotateZ(Math.PI * 0.5);
    const logMat = new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.88 });

    // Road Hole / Pothole Crater (dark pit + raised outer mud lip!)
    const holeRimGeo = new THREE.TorusGeometry(1.55, 0.22, 8, 18);
    holeRimGeo.rotateX(Math.PI * 0.5);
    const rimPos = holeRimGeo.attributes.position;
    for (let i=0;i<rimPos.count;i++) {
      const x=rimPos.getX(i),z=rimPos.getZ(i),angle=Math.atan2(z,x);
      const variance=1+.058*Math.sin(angle*5)+.036*Math.cos(angle*8);
      rimPos.setXYZ(i,x*variance,rimPos.getY(i)*(.81+.32*Math.sin(angle*7)),z*variance);
    }
    holeRimGeo.computeVertexNormals();
    const holeRimMat = new THREE.MeshStandardMaterial({ color: 0x856045, map:this.groundDetail.map, roughness: 0.94 });
    const holePitGeo = new THREE.CircleGeometry(1.55, 18);
    holePitGeo.rotateX(-Math.PI * 0.5);
    const holePitMat = new THREE.MeshStandardMaterial({
      color: config.surface.wet ? 0x141514 : 0x261810,
      roughness: 0.96,
      metalness: 0.02,
    });

    // Jagged Basalt Track Stones cluster!
    const stoneGeo = new THREE.DodecahedronGeometry(0.46, 0);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4f4944, roughness: 0.92 });

    const postGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.95, 6);
    const postMat = new THREE.MeshStandardMaterial({ color: 0xffd226, roughness: 0.55 });

    disposables.push(
      hayGeo, hayMat, bandGeo, bandMat,
      logGeo, logMat,
      holeRimGeo, holeRimMat, holePitGeo, holePitMat,
      stoneGeo, stoneMat, postGeo, postMat
    );

    // Hazard count scales gracefully across the longer 680-820m tracks & Level 1 -> Level 100!
    const baseCount = Math.max(8, Math.floor(track.raceLength / 62));
    const levelExtra = Math.floor((level / 100) * 14);
    const totalHazards = Math.min(28, baseCount + levelExtra);
    const laneChoices = [-4.6, -1.6, +1.6, +4.6];
    const types = ['road_hole', 'track_stones', 'wood_log', 'hay_bale'];

    for (let i = 0; i < totalHazards; i++) {
      const distAlongRace = 36 + ((i + 0.35) / totalHazards) * (track.raceLength - 70);
      const trackDist = track.startDist + distAlongRace;
      const lateral = laneChoices[Math.floor(rand() * laneChoices.length)];
      const tf = track.getWorldTransform(trackDist, lateral);
      const hType = types[(i + level + config.index) % types.length];

      const hGroup = new THREE.Group();
      hGroup.userData.roadside = true;
      hGroup.position.copy(tf.position);
      hGroup.rotation.set(tf.pitch, tf.yaw, 0, 'YXZ');

      let halfW = 1.75;
      let height = 0.68;

      if (hType === 'road_hole') {
        const rim = new THREE.Mesh(holeRimGeo, holeRimMat);
        rim.position.y = 0.08;
        rim.scale.set(1.15, 0.65, 0.85);
        const pit = new THREE.Mesh(holePitGeo, holePitMat);
        pit.position.y = 0.075;
        pit.scale.set(1.15, 1.0, 0.85);
        hGroup.add(rim, pit);
        halfW = 1.85;
        height = 0.55;
      } else if (hType === 'track_stones') {
        // Realistic cluster of 5 jagged rocks protruding from the dirt road!
        const rockOffsets = [
          [-0.95, 0.28, -0.15, 1.05],
          [-0.35, 0.38,  0.18, 1.25],
          [ 0.25, 0.34, -0.10, 1.15],
          [ 0.88, 0.26,  0.12, 0.95],
          [ 0.00, 0.22,  0.34, 0.80],
        ];
        for (const [rx, ry, rz, sc] of rockOffsets) {
          const rock = new THREE.Mesh(stoneGeo, stoneMat);
          rock.position.set(rx, ry, rz);
          rock.scale.set(sc * 1.1, sc * 0.85, sc);
          rock.rotation.set(rand() * 3, rand() * 3, rand() * 3);
          rock.castShadow = true;
          rock.receiveShadow = true;
          hGroup.add(rock);
        }
        halfW = 1.65;
        height = 0.66;
      } else if (hType === 'wood_log') {
        const log = new THREE.Mesh(logGeo, logMat);
        log.position.y = 0.32;
        log.castShadow = true;
        log.receiveShadow = true;
        hGroup.add(log);
        for (const sgn of [-1, 1]) {
          const stake = new THREE.Mesh(postGeo, postMat);
          stake.position.set(sgn * 1.78, 0.48, 0);
          hGroup.add(stake);
        }
        halfW = 1.82;
        height = 0.66;
      } else {
        const bale = new THREE.Mesh(hayGeo, hayMat);
        bale.position.y = 0.36;
        bale.castShadow = true;
        bale.receiveShadow = true;
        const stripe = new THREE.Mesh(bandGeo, bandMat);
        stripe.position.y = 0.44;
        hGroup.add(bale, stripe);
        for (const sgn of [-1, 1]) {
          const stake = new THREE.Mesh(postGeo, postMat);
          stake.position.set(sgn * 1.72, 0.48, 0);
          hGroup.add(stake);
        }
        halfW = 1.75;
        height = 0.72;
      }

      group.add(hGroup);
      obstacles.push({
        raceDist: distAlongRace,
        lateral,
        halfW,
        height,
        type: hType,
        resolvedBy: new Set(),
      });
    }
  }

  _buildSugarcaneFields(track, sampleTerrainY, group, disposables, rand) {
    // Natural arching multi-blade leafy sugarcane tufts (no toy cones!)
    const stalkGeo = new THREE.CylinderGeometry(0.048, 0.072, 3.6, 5);
    const stalkMat = new THREE.MeshStandardMaterial({ color: 0x4c8a32, roughness: 0.78 });

    // Build natural arching 3-blade leafy crown geometry
    const lv = [];
    const ln = [];
    const li = [];
    let vo = 0;
    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2;
      const cx = Math.cos(a);
      const sx = Math.sin(a);
      const px = -sx * 0.14;
      const pz = cx * 0.14;
      // Arched blade from stalk top outward & drooping slightly
      lv.push(
        px, 0, pz,
        -px, 0, -pz,
        cx * 0.95 - px * 0.4, 0.65, sx * 0.95 - pz * 0.4,
        cx * 0.95 + px * 0.4, 0.65, sx * 0.95 + pz * 0.4,
        cx * 1.55, 0.25, sx * 1.55
      );
      for (let k = 0; k < 5; k++) ln.push(0, 1, 0);
      li.push(vo, vo + 1, vo + 2, vo, vo + 2, vo + 3, vo + 3, vo + 2, vo + 4);
      vo += 5;
    }
    const leafGeo = new THREE.BufferGeometry();
    leafGeo.setAttribute('position', new THREE.Float32BufferAttribute(lv, 3));
    leafGeo.setAttribute('normal', new THREE.Float32BufferAttribute(ln, 3));
    leafGeo.setIndex(li);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4d9932, roughness: 0.78, side: THREE.DoubleSide });
    disposables.push(stalkGeo, stalkMat, leafGeo, leafMat);

    const maxStalks = this.isMobile ? 950 : 1600;
    const stalks = new THREE.InstancedMesh(stalkGeo, stalkMat, maxStalks);
    const tops = new THREE.InstancedMesh(leafGeo, leafMat, maxStalks);
    const dummy = new THREE.Object3D();
    const hw = track.halfWidth;
    let count = 0;

    for (let i = 0; i < maxStalks; i++) {
      const dist = 16 + rand() * (track.totalLength - 32);
      const side = rand() > 0.35 ? -1 : 1;
      const offset = side > 0 ? hw + 28 + rand() * 42 : -(hw + 12 + rand() * 56);
      const tf = track.getWorldTransform(dist, offset);
      const y = sampleTerrainY(tf.position.x, tf.position.z);
      if (y < -0.8) continue;

      const hScale = 0.78 + rand() * 0.58;
      dummy.position.set(tf.position.x, y + 1.8 * hScale, tf.position.z);
      dummy.rotation.set((rand() - 0.5) * 0.16, rand() * Math.PI * 2, (rand() - 0.5) * 0.16);
      dummy.scale.set(1, hScale, 1);
      dummy.updateMatrix();
      stalks.setMatrixAt(count, dummy.matrix);

      dummy.position.y = y + 3.45 * hScale;
      dummy.scale.set(0.85 + rand() * 0.45, 0.85 + rand() * 0.35, 0.85 + rand() * 0.45);
      dummy.updateMatrix();
      tops.setMatrixAt(count, dummy.matrix);
      count++;
    }

    stalks.count = count;
    tops.count = count;
    group.add(stalks, tops);
  }

  _buildBoulders(config, track, sampleTerrainY, group, disposables, rand) {
    const geo = new THREE.DodecahedronGeometry(1.4, 1);
    const mat = new THREE.MeshStandardMaterial({
      color: config.terrain.biome === 'deccan_arid' ? 0x5d5349 : 0x4b4642,
      roughness: 0.94,
    });
    disposables.push(geo, mat);

    const mesh = new THREE.InstancedMesh(geo, mat, config.props.boulders);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const hw = track.halfWidth;
    let count = 0;

    for (let i = 0; i < config.props.boulders; i++) {
      const dist = rand() * track.totalLength;
      const side = rand() > 0.5 ? 1 : -1;
      const tf = track.getWorldTransform(dist, side * (hw + 15 + rand() * 45));
      const y = sampleTerrainY(tf.position.x, tf.position.z);
      if (y < -3) continue;

      const sx = 0.7 + rand() * 2.2;
      const sy = 0.5 + rand() * 1.4;
      const sz = 0.7 + rand() * 2.0;
      dummy.position.set(tf.position.x, y + sy * 0.45, tf.position.z);
      dummy.rotation.set(rand() * 2, rand() * 6, rand() * 2);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(count++, dummy.matrix);
    }

    mesh.count = count;
    group.add(mesh);
  }
}
