import * as THREE from 'three';
import { createFarmer } from '../entities/FarmerMotion.js';
import { detailEarth } from '../assets/Earth.js';
import { createSkyDomeMaterial } from '../assets/ProceduralTextures.js';
import { batchModel } from '../assets/SurfaceDetail.js';
import { createPickupTruck } from '../entities/PickupTruck.js';
import { animalRig, animateAnimal } from '../entities/TeamMotion.js';

const { clamp } = THREE.MathUtils;

function makeMottledTexture(baseHex, accentA, accentB, repeat = 10) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * 256;
    const y = (Math.sin(i * 78.233) * 24634.6345 % 1 + 1) % 1 * 256;
    const r = 3 + (i % 9) * 1.4;
    ctx.fillStyle = i % 2 === 0 ? accentA : accentB;
    ctx.globalAlpha = 0.16;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

function makeTileRoofTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a63e1e';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = 'rgba(42, 12, 4, 0.28)';
    ctx.fillRect(0, y + 28, 256, 4);
    for (let x = 0; x < 256; x += 24) {
      ctx.fillStyle = (x + y) % 48 === 0 ? '#be4b27' : '#943519';
      ctx.fillRect(x + 2, y + 2, 20, 25);
      ctx.fillStyle = 'rgba(255, 190, 140, 0.14)';
      ctx.fillRect(x + 4, y + 2, 6, 24);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 2);
  return tex;
}

function makeRangoliTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  const cx = 128, cy = 128;
  const rings = [
    { r: 112, col: '#ff7018', n: 16, dot: 10 },
    { r: 82,  col: '#ffdf2b', n: 12, dot: 12 },
    { r: 52,  col: '#ec1c5f', n: 8,  dot: 12 },
  ];
  ctx.fillStyle = 'rgba(255, 250, 240, 0.9)';
  ctx.beginPath(); ctx.arc(cx, cy, 118, 0, Math.PI * 2); ctx.fill();
  for (const rg of rings) {
    ctx.fillStyle = rg.col;
    for (let i = 0; i < rg.n; i++) {
      const a = (i / rg.n) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rg.r, cy + Math.sin(a) * rg.r, rg.dot, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = '#d91f2a';
  ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGateBoardTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6c240c';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#ffcb47';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 86);
  ctx.fillStyle = '#ffe99f';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHETKARI GOTHA · शेतकरी गोठा', 256, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function groundObject(obj, targetY = 0) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (Number.isFinite(box.min.y)) obj.position.y += targetY - box.min.y;
}

/**
 * Open-World Traditional Maharashtra Farmer's Homestead ("Shetkari Wada / Gotha"):
 *  - Same farmer/rider character from the race (equipped Pheta & Nehru Bandi colors!)
 *  - Traditional farmhouse (Osari veranda, terracotta tiled roof, Tulsi Vrindavan)
 *  - Bullock & Cow Shed (Gotha), stone feeding manger (गव्हाण), water trough, hay stack
 *  - Diverse animals: Player's Racing Bulls (×2), Marwari Horse (×1), Desi Cows (×2), Playful Calves (×2)
 *  - Parked Sharyat Chhakda Cart + Decorated Pickup Tempo ready to drive to any race ground!
 *  - Interactive Feed, Water, Pet/Play & Depart-to-Race loop with happy hearts/splashes & Bond meter!
 */
export function buildFarmWorld(assets, scene, { loadout, profile, particles }) {
  const group = new THREE.Group();
  group.name = 'OpenWorldFarm';
  scene.add(group);

  const disposables = [];
  const track = (x) => { disposables.push(x); return x; };

  // Save/set warm lush daytime countryside atmosphere
  scene.background = new THREE.Color(0x9ec8e8);
  scene.fog = new THREE.FogExp2(0xdbe1d6, 0.0108);
  const sky = track(createSkyDomeMaterial(0x407abc, 0xf1dcc2, 0x7e9273,
    { sunPos:[42,62,34], sunColor:0xffefc2 }));
  group.add(new THREE.Mesh(track(new THREE.SphereGeometry(800,32,18)), sky));

  const hemi = new THREE.HemisphereLight(0xdff2ff, 0x5d6e3f, 1.05);
  const sun = new THREE.DirectionalLight(0xfff1d0, 2.2);
  sun.position.set(42, 62, 34);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -46;
  sun.shadow.camera.right = 46;
  sun.shadow.camera.top = 46;
  sun.shadow.camera.bottom = -46;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 160;
  group.add(hemi, sun);

  const mat = (color, roughness = 0.85, metalness = 0.05) =>
    track(new THREE.MeshStandardMaterial({ color, roughness, metalness }));

  const addBox = (parent, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), m);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // 1. Lush Textured Farmland Terrain + Red-Soil Courtyard + Country Road leading out!
  const grassTex = track(makeMottledTexture('#5e7c38', '#4b6b2b', '#779647', 16));
  const soilTex = track(makeMottledTexture('#a4633a', '#8c4c27', '#bb7d52', 6));
  const groundMat = track(new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96, metalness: 0.02 }));
  detailEarth(groundMat);
  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(240, 240)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const yardMat = track(new THREE.MeshStandardMaterial({ map: soilTex, roughness: 0.94, metalness: 0.02 }));
  detailEarth(yardMat);
  const yard = new THREE.Mesh(track(new THREE.CircleGeometry(21.5, 40)), yardMat);
  yard.rotation.x = -Math.PI / 2;
  yard.position.y = 0.02;
  yard.receiveShadow = true;
  group.add(yard);

  // Country dirt lane starting cleanly outside the courtyard toward Sharyat Maidan (+Z)
  const lane = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 92)), yardMat);
  lane.rotation.x = -Math.PI / 2;
  lane.position.set(0, 0.018, 66);
  lane.receiveShadow = true;
  group.add(lane);

  // Layered ridges with a broken basalt escarpment and hazy distant peaks.
  for (let k=0;k<3;k++) {
    const ridge = track(new THREE.BufferGeometry());
    const vertices = [], colors = [], faces = [];
    for (let i=0;i<=224;i++) {
      const angle = i*Math.PI/112;
      const a = angle + k*2.17;
      const r = 67+36*k+7*Math.sin(4*a);
      const h = 11+10*k + 4*Math.sin(a*5)+3*Math.sin(a*9)+Math.sin(21*a)+.48*Math.sin(47*a);
      for (const [j,dr,y] of [[0,-20,-1],[1,-2,h*.7],[2,0,h],[3,12,h*.95]]) {
        vertices.push(Math.cos(angle)*(r+dr),y,Math.sin(angle)*(r+dr));
        const color = new THREE.Color([0x50663c,0x68793e,0x695944,0x7c864b][j]);
        color.multiplyScalar(.78+.15*Math.sin(a*11)+.08*Math.cos(23*a));
        colors.push(color.r,color.g,color.b);
        const t=4*i+j;
        if (i<224 && j<3) faces.push(t,t+4,t+1,t+4,t+5,t+1);
      }
    }
    ridge.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    ridge.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    ridge.setIndex(faces);
    ridge.computeVertexNormals();
    group.add(new THREE.Mesh(ridge,track(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}))));
  }

  // 2. Traditional Maharashtra Farmhouse (Wada / घर) with Veranda (Osari) & Tulsi Vrindavan
  const house = new THREE.Group();
  house.position.set(-13.5, 0, -10.5);
  house.rotation.y = 0.25;
  const plinthMat = mat(0x6e6a64, 0.92);
  const wallMat = mat(0xf0e0c4, 0.88);
  const trimMat = mat(0x9d421e, 0.8);
  const tileRoofTex = track(makeTileRoofTexture());
  const roofMat = track(new THREE.MeshStandardMaterial({ map: tileRoofTex, roughness: 0.84 }));
  const woodMat = mat(0x6a3b1b, 0.84);
  const brassMat = mat(0xe6b635, 0.28, 0.84);

  addBox(house, 13.6, 0.75, 10.6, plinthMat, 0, 0.375, 0);
  addBox(house, 12.2, 4.1, 7.6, wallMat, 0, 2.8, -1.0);
  // Veranda (Osari) wooden pillars, front steps & festive doorstep Rangoli!
  addBox(house, 3.2, 0.38, 1.4, plinthMat, 0, 0.19, 5.7);
  const rangoliTex = track(makeRangoliTexture());
  const rangoli = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.75, 1.75)),
    track(new THREE.MeshBasicMaterial({ map: rangoliTex, transparent: true }))
  );
  rangoli.rotation.x = -Math.PI / 2;
  rangoli.position.set(0, 0.032, 7.15);
  house.add(rangoli);
  for (const px of [-5.5, -2.0, 2.0, 5.5]) {
    addBox(house, 0.32, 3.3, 0.32, woodMat, px, 2.4, 4.3);
  }
  // Ornate wooden main door, framed shuttered windows with brass bars & hanging Osari brass lantern!
  addBox(house, 1.75, 2.75, 0.18, trimMat, 0, 2.1, 2.81);
  addBox(house, 1.48, 2.52, 0.20, woodMat, 0, 2.06, 2.84);
  for (const sx of [-0.36, 0.36]) {
    const knocker = new THREE.Mesh(track(new THREE.SphereGeometry(0.06, 8, 6)), brassMat);
    knocker.position.set(sx, 2.0, 2.97);
    house.add(knocker);
  }
  for (const wx of [-3.5, 3.5]) {
    addBox(house, 1.46, 1.32, 0.18, trimMat, wx, 2.72, 2.81);
    addBox(house, 1.18, 1.06, 0.20, mat(0x2d2118, 0.55), wx, 2.72, 2.84);
    for (let b = -2; b <= 2; b++) {
      addBox(house, 0.04, 1.04, 0.04, brassMat, wx + b * 0.22, 2.72, 2.95);
    }
    addBox(house, 0.34, 1.24, 0.08, woodMat, wx - 0.86, 2.72, 2.91, 0, 0.3, 0);
    addBox(house, 0.34, 1.24, 0.08, woodMat, wx + 0.86, 2.72, 2.91, 0, -0.3, 0);
  }
  // Warm hanging brass porch lantern
  const lanternGlowMat = track(new THREE.MeshStandardMaterial({
    color: 0xffdf7a, emissive: 0xffa820, emissiveIntensity: 1.8, roughness: 0.2,
  }));
  addBox(house, 0.04, 0.55, 0.04, brassMat, 0, 3.85, 3.9);
  const lantern = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.18, 0.32, 8)), lanternGlowMat);
  lantern.position.set(0, 3.52, 3.9);
  house.add(lantern);

  // Cozy wooden Charpai (खाट) resting on the right veranda!
  const charpai = new THREE.Group();
  charpai.position.set(3.8, 0.76, 3.55);
  addBox(charpai, 1.85, 0.10, 0.92, mat(0xc49f66, 0.94), 0, 0.42, 0);
  for (const [lx, lz] of [[-0.86, -0.4], [0.86, -0.4], [-0.86, 0.4], [0.86, 0.4]]) {
    addBox(charpai, 0.09, 0.46, 0.09, woodMat, lx, 0.22, lz);
  }
  house.add(charpai);

  addBox(house, 12.26, 0.65, 7.66, trimMat, 0, 1.12, -1.0);
  // Sloped Terracotta Mangalore Tile Roof
  const roofL = addBox(house, 14.8, 0.32, 6.2, roofMat, 0, 5.55, -2.6, 0.42, 0, 0);
  const roofR = addBox(house, 14.8, 0.32, 6.2, roofMat, 0, 5.55, 1.9, -0.42, 0, 0);
  roofL.castShadow = roofR.castShadow = true;
  addBox(house, 15.0, 0.3, 0.45, trimMat, 0, 6.72, -0.35);
  // Saffron flag on rooftop
  addBox(house, 0.06, 2.0, 0.06, woodMat, 5.4, 7.6, -0.35);
  const wadaFlag = new THREE.Mesh(track(new THREE.PlaneGeometry(1.1, 0.62)), track(new THREE.MeshStandardMaterial({ color: 0xff6600, side: THREE.DoubleSide })));
  wadaFlag.position.set(5.95, 8.2, -0.35);
  house.add(wadaFlag);

  // Courtyard Tulsi Vrindavan with multi-cluster basil leaves & brass diya!
  const tulsi = new THREE.Group();
  tulsi.position.set(3.4, 0, 7.6);
  addBox(tulsi, 1.38, 0.26, 1.38, plinthMat, 0, 0.13, 0);
  addBox(tulsi, 0.96, 0.96, 0.96, mat(0xe8d0b0), 0, 0.72, 0);
  addBox(tulsi, 1.18, 0.16, 1.18, trimMat, 0, 1.24, 0);
  const leafDark = mat(0x23752f, 0.88);
  const leafLight = mat(0x3ca842, 0.86);
  for (const [bx, by, bz, br, bm] of [
    [0, 1.56, 0, 0.34, leafDark], [-0.22, 1.62, 0.16, 0.26, leafLight],
    [0.22, 1.60, -0.14, 0.25, leafLight], [0.16, 1.72, 0.18, 0.22, leafDark],
    [-0.14, 1.76, -0.16, 0.22, leafLight], [0, 1.88, 0, 0.19, leafLight],
  ]) {
    const cl = new THREE.Mesh(track(new THREE.DodecahedronGeometry(br, 1)), bm);
    cl.position.set(bx, by, bz);
    cl.castShadow = true;
    tulsi.add(cl);
  }
  const diya = new THREE.Mesh(track(new THREE.SphereGeometry(0.08, 8, 6)), lanternGlowMat);
  diya.position.set(0, 1.36, 0.56);
  tulsi.add(diya);
  house.add(tulsi);
  group.add(house);

  // 3. Open Bullock & Cow Shed (Gotha / गोठा)
  const gotha = new THREE.Group();
  gotha.position.set(13.2, 0, -9.0);
  gotha.rotation.y = -0.22;
  addBox(gotha, 14.0, 0.18, 9.0, mat(0x7c7468, 0.95), 0, 0.09, 0);
  for (const px of [-6.3, -2.1, 2.1, 6.3]) {
    addBox(gotha, 0.28, 3.8, 0.28, woodMat, px, 1.9, 3.9);
    addBox(gotha, 0.28, 4.3, 0.28, woodMat, px, 2.15, -3.9);
  }
  addBox(gotha, 15.0, 0.22, 10.2, mat(0x8e5630, 0.9), 0, 4.12, 0, 0.07, 0, 0);
  addBox(gotha, 13.4, 2.0, 0.22, mat(0xd8c3a2), 0, 1.1, -4.1);
  // Golden Hay Stack inside Gotha + Kadba Fodder Mound + Steel Milk Cans (दुधाचे कॅन)
  const hayTex = track(makeMottledTexture('#d8ae42', '#b98824', '#f2d068', 3));
  const hayMat = track(new THREE.MeshStandardMaterial({ map: hayTex, roughness: 0.95 }));
  const steelCanMat = mat(0xd0d7de, 0.25, 0.88);
  const clayPotMat = mat(0xaa5533, 0.86);
  for (let i = 0; i < 4; i++) {
    const bale = addBox(gotha, 1.5, 0.85, 0.95, hayMat, -4.6 + (i % 2) * 1.55, 0.58 + Math.floor(i / 2) * 0.82, -2.6);
    bale.rotation.y = (i % 2) * 0.08;
  }
  for (const [cx, cz] of [[4.8, 3.0], [5.4, 2.7], [5.15, 3.55]]) {
    const can = new THREE.Mesh(track(new THREE.CylinderGeometry(0.20, 0.24, 0.68, 12)), steelCanMat);
    can.position.set(cx, 0.52, cz);
    can.castShadow = true;
    gotha.add(can);
    const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.20, 0.18, 10)), steelCanMat);
    neck.position.set(cx, 0.94, cz);
    gotha.add(neck);
  }
  group.add(gotha);

  // Traditional Stone Farm Well (विहीर) with wooden pulley frame, rope, steel bucket & clay water pots (माठ)!
  const wellPos = new THREE.Vector3(-10.2, 0, 8.8);
  const well = new THREE.Group();
  well.position.copy(wellPos);
  const wellRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.55, 0.36, 10, 24)), plinthMat);
  wellRing.rotation.x = Math.PI / 2;
  wellRing.position.y = 0.56;
  wellRing.castShadow = true;
  well.add(wellRing);
  const wellWall = new THREE.Mesh(track(new THREE.CylinderGeometry(1.72, 1.78, 0.82, 24, 1, true)), plinthMat);
  wellWall.position.y = 0.41;
  wellWall.castShadow = true;
  well.add(wellWall);
  const wellWater = new THREE.Mesh(track(new THREE.CircleGeometry(1.38, 18)), mat(0x1f6e96, 0.15, 0.3));
  wellWater.rotation.x = -Math.PI / 2;
  wellWater.position.y = 0.34;
  well.add(wellWater);
  addBox(well, 0.18, 2.5, 0.18, woodMat, -1.65, 1.25, 0);
  addBox(well, 0.18, 2.5, 0.18, woodMat, 1.65, 1.25, 0);
  addBox(well, 3.6, 0.18, 0.20, woodMat, 0, 2.48, 0);
  const pulley = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12)), steelCanMat);
  pulley.rotation.x = Math.PI / 2;
  pulley.position.set(0, 2.18, 0);
  well.add(pulley);
  addBox(well, 0.03, 1.15, 0.03, mat(0xc49f66), 0, 1.56, 0);
  const wBucket = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.16, 0.34, 10)), steelCanMat);
  wBucket.position.set(0, 0.96, 0);
  well.add(wBucket);
  for (const [px, pz, pr] of [[2.25, 0.3, 0.28], [2.75, -0.1, 0.22]]) {
    const pot = new THREE.Mesh(track(new THREE.SphereGeometry(pr, 10, 8)), clayPotMat);
    pot.position.set(px, pr * 0.9, pz);
    pot.castShadow = true;
    well.add(pot);
  }
  group.add(well);

  // Stacked conical Kadba Fodder Pile (कडब्याची गंजी) beside the Gotha
  const kadbaPile = new THREE.Mesh(track(new THREE.ConeGeometry(2.4, 3.4, 12)), hayMat);
  kadbaPile.position.set(19.5, 1.7, -3.0);
  kadbaPile.castShadow = true;
  group.add(kadbaPile);

  // 4. Interactive Stations (Feeding Manger, Water Trough, Pickup Tempo!)
  const mangerPos = new THREE.Vector3(6.2, 0, -2.2);
  const manger = new THREE.Group();
  manger.position.copy(mangerPos);
  addBox(manger, 5.2, 0.72, 1.35, plinthMat, 0, 0.36, 0);
  const fodderMesh = addBox(manger, 4.7, 0.34, 0.95, hayMat, 0, 0.74, 0);
  group.add(manger);

  const waterPos = new THREE.Vector3(-4.2, 0, 2.0);
  const trough = new THREE.Group();
  trough.position.copy(waterPos);
  addBox(trough, 3.6, 0.76, 1.45, plinthMat, 0, 0.38, 0);
  const waterMat = track(new THREE.MeshStandardMaterial({ color: 0x2e88b8, roughness: 0.14, metalness: 0.35 }));
  const waterSurface = new THREE.Mesh(track(new THREE.PlaneGeometry(3.2, 1.05)), waterMat);
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.position.y = 0.77;
  trough.add(waterSurface);
  group.add(trough);

  // Parked Decorated Sharyat Pickup Tempo (walk up to go straight to Race Entry!)
  const pickupPos = new THREE.Vector3(10.8, 0, 8.2);
  const pickup = createPickupTruck({
    bodyColor: 0xf4f1ea,
    accentColor: new THREE.Color(loadout?.visuals?.pheta || '#ff6600').getHex(),
    bannerText: profile?.teamName || 'SHARYAT KING',
  });
  pickup.root.position.copy(pickupPos);
  pickup.root.rotation.y = -0.35;
  pickup.setRampOpen(1.0);
  group.add(pickup.root);

  // Parked Player Chhakda Cart beside the Gotha
  const parkedCart = assets.clone('chhakda_cart', true);
  assets.tintMaterials(parkedCart, {
    Cart_TeakWood: loadout?.visuals?.cartWood || '#6b3817',
    Cart_Saffron: loadout?.visuals?.pheta || '#ff6600',
    Cart_Crimson: loadout?.visuals?.cartRim || '#d41b17',
    Cart_Gold: loadout?.visuals?.cartHub || '#f0b829',
  });
  const cartJockey = parkedCart.getObjectByName('Jockey_Pivot');
  if (cartJockey) cartJockey.visible = false; // Farmer is walking around the farm!
  parkedCart.position.set(17.2, 0, 4.2);
  parkedCart.rotation.y = -0.6;
  groundObject(parkedCart, 0);
  group.add(parkedCart);

  // Subtle ground beacon rings highlighting interactive stations!
  const beaconRings = [];
  const addBeacon = (pos, colorHex, radius = 2.6) => {
    const ring = new THREE.Mesh(
      track(new THREE.RingGeometry(radius - 0.14, radius, 32)),
      track(new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.45, side: THREE.DoubleSide }))
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, 0.045, pos.z);
    group.add(ring);
    beaconRings.push({ ring, base: radius });
  };
  addBeacon(mangerPos, 0xffc83b, 3.0);
  addBeacon(waterPos, 0x38bdf8, 2.5);
  addBeacon(pickupPos, 0xff6600, 3.8);

  // Wooden "SHETKARI GOTHA" Welcome Arch Gate over the south country lane exit (z = 22)!
  const gateBoardTex = track(makeGateBoardTexture());
  addBox(group, 0.36, 4.6, 0.36, woodMat, -3.9, 2.3, 22);
  addBox(group, 0.36, 4.6, 0.36, woodMat, 3.9, 2.3, 22);
  addBox(group, 8.6, 0.32, 0.36, woodMat, 0, 4.5, 22);
  const gateBoard = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.8, 1.12, 0.16)),
    track(new THREE.MeshStandardMaterial({ map: gateBoardTex, roughness: 0.55 }))
  );
  gateBoard.position.set(0, 4.0, 22.02);
  gateBoard.castShadow = true;
  group.add(gateBoard);

  // Animated pecking Desi chickens & soaring village birds overhead!
  const hens = [];
  const henColors = [0xd95f18, 0xf2ede0, 0x5c341a, 0xc89a42];
  for (let i = 0; i < 4; i++) {
    const h = new THREE.Group();
    const hm = mat(henColors[i], 0.85);
    const body = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 8, 6)), hm);
    body.scale.set(0.85, 0.85, 1.25);
    body.position.y = 0.22;
    body.castShadow = true;
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.1, 7, 5)), hm);
    head.position.set(0, 0.36, 0.18);
    const comb = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.08, 0.08)), mat(0xd91c24));
    comb.position.set(0, 0.44, 0.19);
    h.add(body, head, comb);
    const hx = -5.5 + i * 2.1, hz = 6.2 + (i % 2) * 2.4;
    h.position.set(hx, 0, hz);
    group.add(h);
    hens.push({ group: h, homeX: hx, homeZ: hz, phase: i * 1.7 });
  }
  const birds = [];
  const birdMat = mat(0x2d2a28, 0.85);
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Group();
    const wingL = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.05, 0.22)), birdMat);
    const wingR = wingL.clone();
    wingL.position.x = -0.4; wingR.position.x = 0.4;
    b.add(wingL, wingR);
    group.add(b);
    birds.push({ group: b, wingL, wingR, r: 22 + i * 5.5, y: 17 + (i % 3) * 3.5, spd: 0.16 + i * 0.03, ph: i * 1.3 });
  }

  // Perimeter Wooden Farm Fence & Sugarcane Plot
  const fencePostMat = woodMat;
  for (let i = -24; i <= 24; i += 4) {
    if (Math.abs(i) < 4) continue;
    addBox(group, 0.22, 1.35, 0.22, fencePostMat, i, 0.675, 22);
    addBox(group, 0.22, 1.35, 0.22, fencePostMat, i, 0.675, -24);
  }
  for (let z = -22; z <= 22; z += 4) {
    addBox(group, 0.22, 1.35, 0.22, fencePostMat, -26, 0.675, z);
    addBox(group, 0.22, 1.35, 0.22, fencePostMat, 26, 0.675, z);
  }
  addBox(group, 22, 0.12, 0.12, fencePostMat, -15, 0.95, 22);
  addBox(group, 22, 0.12, 0.12, fencePostMat, 15, 0.95, 22);
  addBox(group, 52, 0.12, 0.12, fencePostMat, 0, 0.95, -24);
  addBox(group, 0.12, 0.12, 46, fencePostMat, -26, 0.95, -1);
  addBox(group, 0.12, 0.12, 46, fencePostMat, 26, 0.95, -1);

  // Lush Sugarcane Patch behind the Gotha
  const caneMat = mat(0x4b9432, 0.85);
  const caneGeo = track(new THREE.CylinderGeometry(0.06, 0.08, 3.1, 5));
  for (let x = -22; x <= -12; x += 1.6) {
    for (let z = 12; z <= 20; z += 1.6) {
      const stalk = new THREE.Mesh(caneGeo, caneMat);
      stalk.position.set(x + (Math.sin(z) * 0.2), 1.55, z + (Math.cos(x) * 0.2));
      stalk.rotation.z = Math.sin(x + z) * 0.06;
      stalk.castShadow = true;
      group.add(stalk);
    }
  }

  // Natural Banyan & Coconut Trees framing the homestead!
  const treeCoords = [
    ['banyan_tree', -21, -2, 1.15],
    ['banyan_tree', 22, -16, 1.05],
    ['coconut_palm', -7, -21, 1.1],
    ['coconut_palm', 4, -22, 1.0],
    ['coconut_palm', 21, 12, 1.12],
    ['coconut_palm', -22, 8, 1.0],
  ];
  for (const [key, tx, tz, sc] of treeCoords) {
    try {
      const t = assets.clone(key, false);
      t.position.set(tx, 0, tz);
      t.scale.setScalar(sc);
      t.rotation.y = tx * 0.37;
      groundObject(t, 0);
      group.add(t);
    } catch {}
  }

  // Distant village temple skyline beyond the farm
  try {
    const temple = assets.clone('village_temple', false);
    temple.position.set(-28, 0, -48);
    temple.scale.setScalar(1.3);
    groundObject(temple, 0);
    group.add(temple);
  } catch {}

  // 5. Same Farmer / Rider Character (controllable avatar!)
  const walker = createFarmer(assets, loadout?.visuals?.pheta || '#ff6600', loadout?.visuals?.vest || '#b81818');
  const farmer = walker.root;
  farmer.position.set(0, .025, 6.2);
  farmer.rotation.y = Math.PI;
  const velocity = new THREE.Vector2();
  group.add(farmer);

  // 6. Diverse Living Farm Animals!
  const animals = [];
  const spawnAnimal = ({ key, name, kind, x, z, yaw, scale = 1.0, colors = {}, wanderRadius = 7.5 }) => {
    const model = assets.clone(key, true);
    assets.tintMaterials(model, colors);
    batchModel(model, kind === 'horse' || kind === 'bull');
    model.scale.setScalar(scale);
    model.position.set(x, 0, z);
    model.rotation.y = yaw;
    group.add(model);
    const rig = animalRig(model, key === 'marwari_horse');
    animals.push({
      name,
      kind,
      model,
      rig,
      home: new THREE.Vector3(x, 0, z),
      target: new THREE.Vector3(x, 0, z),
      wanderRadius,
      state: 'idle', // 'idle' | 'walk' | 'feed' | 'drink' | 'play'
      timer: 1 + Math.random() * 4,
      joyTimer: 0,
      phase: Math.random(),
    });
  };

  // Player's Champion Racing Bull Pair
  spawnAnimal({
    key: 'khillar_bull', name: 'Sarja (Racing Bull)', kind: 'bull', x: 5.5, z: -6.2, yaw: 0.4, scale: 1.0,
    colors: {
      Bull_Coat: loadout?.visuals?.bullCoat || '#ede8de',
      Bull_Saffron: loadout?.visuals?.jhulColor || '#f76b0c',
      Bull_HornTip: loadout?.visuals?.hornTip || '#eb3012',
      Bull_Brass: loadout?.visuals?.brassColor || '#f2bd2e',
    },
  });
  spawnAnimal({
    key: 'khillar_bull', name: 'Raja (Racing Bull)', kind: 'bull', x: 8.6, z: -5.4, yaw: -0.5, scale: 1.0,
    colors: {
      Bull_Coat: loadout?.visuals?.bullCoat2 || '#e4ded2',
      Bull_Saffron: loadout?.visuals?.jhulColor || '#f76b0c',
      Bull_HornTip: loadout?.visuals?.hornTip || '#eb3012',
      Bull_Brass: loadout?.visuals?.brassColor || '#f2bd2e',
    },
  });
  // Player's Prized Marwari Horse
  spawnAnimal({
    key: 'marwari_horse', name: 'Marwari Horse', kind: 'horse', x: 2.2, z: 1.4, yaw: 0.85, scale: 1.02,
    colors: {
      Horse_Coat: loadout?.visuals?.horseCoat || '#7a3415',
      Horse_HarnessRed: loadout?.visuals?.jhulColor || '#f76b0c',
      Horse_Gold: loadout?.visuals?.brassColor || '#f2bd2e',
    },
    wanderRadius: 9.0,
  });
  // 2 Gentle Desi Cows (Gir / Sahiwal warm coats!)
  spawnAnimal({
    key: 'khillar_bull', name: 'Kapila (Desi Cow)', kind: 'cow', x: -7.5, z: -3.2, yaw: 1.2, scale: 0.88,
    colors: { Bull_Coat: '#c96f3a', Bull_Saffron: '#e8a234', Bull_HornTip: '#6b4423', Bull_Brass: '#d9b546' },
  });
  spawnAnimal({
    key: 'khillar_bull', name: 'Gauri (Desi Cow)', kind: 'cow', x: -10.8, z: 2.8, yaw: 0.3, scale: 0.86,
    colors: { Bull_Coat: '#efe4d0', Bull_Saffron: '#179647', Bull_HornTip: '#6b4423', Bull_Brass: '#d9b546' },
  });
  // 2 Cute Playful Calves!
  spawnAnimal({
    key: 'khillar_bull', name: 'Chintu (Calf)', kind: 'calf', x: -8.2, z: 0.2, yaw: -0.9, scale: 0.56,
    colors: { Bull_Coat: '#d98f58', Bull_Saffron: '#ff7700', Bull_HornTip: '#d98f58', Bull_Brass: '#f2bd2e' },
    wanderRadius: 8.5,
  });
  spawnAnimal({
    key: 'khillar_bull', name: 'Moti (Calf)', kind: 'calf', x: 1.8, z: -4.2, yaw: 2.1, scale: 0.52,
    colors: { Bull_Coat: '#f7f1e6', Bull_Saffron: '#e02479', Bull_HornTip: '#f7f1e6', Bull_Brass: '#f2bd2e' },
    wanderRadius: 8.5,
  });

  // A single instanced shadow pass anchors even moving animals with sun shadows off.
  const shade = new Uint8Array(64*64*4);
  for (let i=0;i<4096;i++) {
    const d = ((i%64-31.5)**2 + (Math.floor(i/64)-31.5)**2) / 1024;
    shade.set([255,255,255,Math.round(172*Math.max(0,1-d)**2)],i*4);
  }
  const shadeMap = track(new THREE.DataTexture(shade,64,64));
  shadeMap.magFilter = THREE.LinearFilter;
  shadeMap.needsUpdate = true;
  const shadowTargets = [[farmer,1.22,1.48], ...animals.map(a => [a.model,1.95*a.model.scale.x,3.25*a.model.scale.x]),
    [manger,6.7,3.1], [trough,5.7,3.1], [pickup.root,4.4,9], [parkedCart,3.6,5.3], [house,18,14], [gotha,22,13]];
  const contacts = track(new THREE.InstancedMesh(track(new THREE.PlaneGeometry().rotateX(-Math.PI/2)),
    track(new THREE.MeshBasicMaterial({map:shadeMap,color:0x29190e, transparent:true,depthWrite:false})),shadowTargets.length));
  const stamp = new THREE.Object3D();
  contacts.frustumCulled = false;
  group.add(contacts);

  // Lightweight obstacle boxes so farmer & animals walk cleanly around structures!
  const obstacles = [
    { minX: waterPos.x - 2.4, maxX: waterPos.x + 2.4, minZ: waterPos.z - 1.35, maxZ: waterPos.z + 1.35 },
    { minX: mangerPos.x - 3.1, maxX: mangerPos.x + 3.1, minZ: mangerPos.z - 1.25, maxZ: mangerPos.z + 1.25 },
    { minX: -20.5, maxX: -6.2, minZ: -16.0, maxZ: -4.8 }, // Farmhouse Wada
    { minX: 7.0, maxX: 14.5, minZ: 4.5, maxZ: 12.2 },     // Parked Pickup
    { minX: wellPos.x - 2.1, maxX: wellPos.x + 2.1, minZ: wellPos.z - 2.1, maxZ: wellPos.z + 2.1 }, // Stone Well
  ];
  function resolveCollisions(pos, pad = 0.55) {
    for (const o of obstacles) {
      const minX = o.minX - pad, maxX = o.maxX + pad;
      const minZ = o.minZ - pad, maxZ = o.maxZ + pad;
      if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
        const dL = pos.x - minX, dR = maxX - pos.x;
        const dB = pos.z - minZ, dF = maxZ - pos.z;
        const m = Math.min(dL, dR, dB, dF);
        if (m === dL) pos.x = minX;
        else if (m === dR) pos.x = maxX;
        else if (m === dB) pos.z = minZ;
        else pos.z = maxZ;
      }
    }
  }

  // Track farm happiness / bond & fodder level!
  const stats = profile.farm;
  let actionAnimTimer = 0;

  function spawnJoyFX(pos, colorHex, count = 12) {
    if (!particles) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 1.8;
      particles.spawnFX(
        pos.x + (Math.random() - 0.5) * 1.4,
        pos.y + 1.5 + Math.random() * 0.5,
        pos.z + (Math.random() - 0.5) * 1.4,
        Math.cos(a) * spd, 2.0 + Math.random() * 2.1, Math.sin(a) * spd,
        colorHex, 0.22, 0.65, 0.9 + Math.random() * 0.5, -1.6
      );
    }
  }

  function findNearestAnimal(maxDist = 5.2) {
    let best = null, bestD = maxDist * maxDist;
    for (const a of animals) {
      const d = a.model.position.distanceToSquared(farmer.position);
      if (d < bestD) { bestD = d; best = a; }
    }
    return best;
  }

  function getNearbyAction() {
    const p = farmer.position;
    if (p.distanceTo(mangerPos) < 4.8) return { id: 'feed', label: 'Feed Fodder (चारा घाला)' };
    if (p.distanceTo(waterPos) < 4.2) return { id: 'water', label: 'Give Fresh Water (पाणी पाजा)' };
    if (p.distanceTo(pickupPos) < 5.6) return { id: 'race', label: 'Board Pickup → Race!' };
    const near = findNearestAnimal(4.8);
    if (near) return { id: 'play', animal: near, label: `Play & Pet ${near.name}` };
    return null;
  }

  function performAction(forcedId = null) {
    const near = getNearbyAction();
    const id = forcedId || near?.id;
    if (!id) return null;

    if (id === 'feed') {
      stats.feedLevel = 1.0;
      stats.bond = Math.min(100, stats.bond + 6);
      actionAnimTimer = 1.1;
      // Call animals eagerly toward the feeding manger!
      animals.forEach((a, i) => {
        a.state = 'walk';
        a.target.set(mangerPos.x + (i - 3) * 1.15, 0, mangerPos.z + (i % 2 === 0 ? 2.1 : -2.1));
        a.joyTimer = 4.5;
        a.timer = 6.5;
      });
      spawnJoyFX(mangerPos, 0xffc83b, 18);
      return { id: 'feed', msg: '🌾 Fresh hay & sugarcane fed! Animals rushing to eat!' };
    }
    if (id === 'water') {
      stats.waterLevel = 1.0;
      stats.bond = Math.min(100, stats.bond + 5);
      actionAnimTimer = 0.9;
      animals.forEach((a, i) => {
        if (i % 2 === 0) {
          a.state = 'walk';
          a.target.set(waterPos.x + (Math.random() - 0.5) * 2.5, 0, waterPos.z + (i === 0 ? 2.0 : -2.0));
          a.joyTimer = 3.5;
          a.timer = 5.5;
        }
      });
      spawnJoyFX(waterPos, 0x38bdf8, 18);
      return { id: 'water', msg: '💧 Fresh well water filled! Animals cooled down!' };
    }
    if (id === 'play') {
      const targetAnimal = near?.animal || findNearestAnimal(18);
      if (targetAnimal) {
        targetAnimal.state = 'play';
        targetAnimal.joyTimer = 3.2;
        targetAnimal.timer = 3.2;
        const gained = Math.min(8, 100 - stats.bond);
        stats.bond += gained;
        actionAnimTimer = 1.0;
        spawnJoyFX(targetAnimal.model.position, 0xff4fa3, 18);
        return { id: 'play', msg: `🎉 Playing with ${targetAnimal.name}! Bond ${gained ? '+' + gained : '100%'}!` };
      }
    }
    if (id === 'race') {
      return { id: 'race', msg: '🛻 Loading animals into Pickup for Grand Entry!' };
    }
    return null;
  }

  return {
    group,
    farmer,
    animals,
    stats,
    pickupPos,
    mangerPos,
    waterPos,
    getNearbyAction,
    performAction,
    update(dt, elapsed, input = {}) {
      // Gentle fodder/water drain so farm stays interactive & alive
      stats.feedLevel = Math.max(0.2, stats.feedLevel - dt * 0.008);
      stats.waterLevel = Math.max(0.2, stats.waterLevel - dt * 0.006);
      fodderMesh.scale.y = 0.35 + stats.feedLevel * 0.9;
      fodderMesh.position.y = 0.62 + fodderMesh.scale.y * 0.14;

      wadaFlag.rotation.y = Math.sin(elapsed * 4.2) * 0.18;
      pickup.update(dt, 0, elapsed);
      for (let i = 0; i < beaconRings.length; i++) {
        const s = 1 + Math.sin(elapsed * 3.0 + i * 1.1) * 0.045;
        beaconRings[i].ring.scale.setScalar(s);
        beaconRings[i].ring.material.opacity = 0.28 + Math.sin(elapsed * 3.0 + i * 1.1) * 0.14;
      }
      for (const h of hens) {
        h.group.position.x = h.homeX + Math.sin(elapsed * 0.6 + h.phase) * 1.15;
        h.group.position.z = h.homeZ + Math.cos(elapsed * 0.45 + h.phase) * 0.85;
        h.group.rotation.y = Math.atan2(Math.cos(elapsed * 0.6 + h.phase) * 0.69, -Math.sin(elapsed * 0.45 + h.phase) * 0.38);
        h.group.rotation.x = Math.max(0, Math.sin(elapsed * 5.2 + h.phase)) * 0.32;
      }
      for (const bd of birds) {
        const a = elapsed * bd.spd + bd.ph;
        bd.group.position.set(Math.cos(a) * bd.r, bd.y + Math.sin(a * 2) * 1.2, Math.sin(a) * bd.r);
        bd.group.rotation.y = -a;
        const flap = Math.sin(elapsed * 6.5 + bd.ph) * 0.38;
        bd.wingL.rotation.z = flap;
        bd.wingR.rotation.z = -flap;
      }

      sky.uniforms.uTime.value = elapsed;
      const x = input.moveX || 0, z = input.moveZ || 0;
      const scale = (input.run ? 5.2 : 2.65) / Math.max(1, Math.hypot(x,z));
      const ease = 1 - Math.exp(-dt * (x || z ? 12 : 19));
      velocity.x += (x * scale - velocity.x) * ease;
      velocity.y += (z * scale - velocity.y) * ease;
      const startX = farmer.position.x, startZ = farmer.position.z;
      farmer.position.x = clamp(startX + velocity.x * dt, -23.5, 23.5);
      farmer.position.z = clamp(startZ + velocity.y * dt, -21, 20.5);
      resolveCollisions(farmer.position, .5);
      const distance = Math.hypot(farmer.position.x-startX, farmer.position.z-startZ);
      if (velocity.lengthSq() > .02) {
        const angle = Math.atan2(velocity.x, velocity.y) - farmer.rotation.y;
        farmer.rotation.y += Math.atan2(Math.sin(angle),Math.cos(angle)) * (1-Math.exp(-dt*14));
      }
      walker.update(dt, distance, Math.min(1,actionAnimTimer*3));
      if (actionAnimTimer > 0) actionAnimTimer = Math.max(0, actionAnimTimer - dt);

      // Update roaming / grazing / playing farm animals!
      for (const a of animals) {
        a.timer -= dt;
        if (a.joyTimer > 0) a.joyTimer = Math.max(0, a.joyTimer - dt);

        let speed = 0;
        if (a.state === 'walk') {
          const dx = a.target.x - a.model.position.x;
          const dz = a.target.z - a.model.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.45) {
            speed = a.joyTimer > 0 ? 3.2 : 1.45;
            a.model.position.x += (dx / dist) * speed * dt;
            a.model.position.z += (dz / dist) * speed * dt;
            resolveCollisions(a.model.position, 0.72);
            const gy = Math.atan2(dx, dz);
            let df = gy - a.model.rotation.y;
            while (df > Math.PI) df -= Math.PI * 2;
            while (df < -Math.PI) df += Math.PI * 2;
            a.model.rotation.y += df * Math.min(1, dt * 5);
          } else {
            a.state = a.joyTimer > 0 ? 'play' : 'idle';
            a.timer = 2.5 + Math.random() * 4;
          }
        } else if (a.timer <= 0) {
          if (Math.random() < 0.65) {
            a.state = 'walk';
            const ang = Math.random() * Math.PI * 2;
            const rad = 1.8 + Math.random() * a.wanderRadius;
            a.target.set(
              clamp(a.home.x + Math.cos(ang) * rad, -22, 22),
              0,
              clamp(a.home.z + Math.sin(ang) * rad, -20, 19)
            );
            a.timer = 6;
          } else {
            a.state = 'idle';
            a.timer = 2.5 + Math.random() * 3.5;
          }
        }
        const celebrating = a.state === 'play' || a.joyTimer > 0.5;
        animateAnimal(a.rig, speed, dt, elapsed, a.phase, false, celebrating);
        a.model.position.y = .025 + a.model.position.y*a.model.scale.y;
      }
      for (let i=0;i<shadowTargets.length;i++) {
        const [target,w,h] = shadowTargets[i];
        stamp.position.set(target.position.x-.13, .033, target.position.z-.09);
        stamp.rotation.y = target.rotation.y;
        stamp.scale.set(w,1,h);
        stamp.updateMatrix();
        contacts.setMatrixAt(i,stamp.matrix);
      }
      contacts.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      pickup.dispose();
      for (const d of disposables) d.dispose?.();
      sun.shadow.dispose();
      const mats = new Set();
      // The people, parked cart and animals own their tinted copies.
      // Scenery shares materials with the race and stays cached.
      for (const root of [farmer, parkedCart, ...animals.map(a => a.model)]) {
        root.traverse(ch => {
          if (ch.userData.batched) ch.geometry.dispose();
          if (ch.isMesh && ch.material) mats.add(ch.material);
        });
      }
      mats.forEach(m => m.dispose());
      if (group.parent) group.parent.remove(group);
    },
  };
}
