import * as THREE from 'three';

function makeBannerTexture(text, bgHex = '#b51f00', fgHex = '#ffe999') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, c.width, 0);
  grad.addColorStop(0, '#8e1600');
  grad.addColorStop(0.5, bgHex);
  grad.addColorStop(1, '#8e1600');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#ffd15c';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
  ctx.fillStyle = fgHex;
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 4;
  ctx.fillText(String(text || 'SHARYAT KING').slice(0, 22).toUpperCase(), c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlateTexture(text = 'MH 12 · SR 01') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f5c518';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#141414';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 250, 58);
  ctx.fillStyle = '#121212';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWoodDeckTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6f3e1d';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    const y = i * 32;
    ctx.fillStyle = i % 2 === 0 ? '#784421' : '#653719';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = '#3b1f0d';
    ctx.fillRect(0, y + 30, 256, 2);
    for (let j = 0; j < 20; j++) {
      ctx.fillStyle = 'rgba(40, 18, 6, 0.16)';
      ctx.fillRect(((i * 37 + j * 19) % 240), y + (j % 28), 32, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  return tex;
}

/**
 * Builds a realistic, sculpted Maharashtra Bolero-style Sharyat Pickup Tempo (open-bed cattle carrier):
 *  - Beveled extruded cab silhouette with sloped hood, raked windshield & curved roofline
 *  - Recessed glass windows, wipers, wing mirrors, side steps, door handles & panel lines
 *  - Curved front bull-bar with marigold garland, chrome grille, multi-element headlights & MH plate
 *  - Flared wheel arches, deep tread tires, alloy rims with 6 lug nuts, chassis rails & rear axle
 *  - Textured teak-plank deck, arched cattle-carrier cage with rolled tarpaulin & rope ties
 *  - Hinged wooden tailgate ramp (`rampPivot`) with angled side rails & traction cleats
 *
 * Forward direction is +Z (tailgate ramp opens backward toward -Z).
 */
export function createPickupTruck({
  bodyColor = 0xf4f2ed,
  accentColor = 0xff6600,
  bannerText = 'SHARYAT KING',
  plateText = 'MH 12 · SR 01',
  nightLights = false,
} = {}) {
  const root = new THREE.Group();
  root.name = 'SharyatPickupTruck';

  const disposables = [];
  const track = (x) => { disposables.push(x); return x; };

  const bodyMat = track(new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.28, metalness: 0.22 }));
  const accentMat = track(new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.34, metalness: 0.18 }));
  const trimBlackMat = track(new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.72, metalness: 0.2 }));
  const steelMat = track(new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.42, metalness: 0.68 }));
  const chromeMat = track(new THREE.MeshStandardMaterial({ color: 0xe3e8ee, roughness: 0.18, metalness: 0.92 }));
  const glassMat = track(new THREE.MeshStandardMaterial({ color: 0x0e2238, roughness: 0.06, metalness: 0.78 }));
  const tireMat = track(new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.92, metalness: 0.05 }));
  const tarpMat = track(new THREE.MeshStandardMaterial({ color: 0x1e5c8e, roughness: 0.88 }));
  const ropeMat = track(new THREE.MeshStandardMaterial({ color: 0xc29e65, roughness: 0.92 }));
  const marigoldMat = track(new THREE.MeshStandardMaterial({ color: 0xffa800, roughness: 0.68 }));
  const redFlowerMat = track(new THREE.MeshStandardMaterial({ color: 0xd91c2b, roughness: 0.68 }));
  const amberMat = track(new THREE.MeshStandardMaterial({
    color: 0xff9b1a, emissive: 0xff7700, emissiveIntensity: nightLights ? 2.2 : 0.45, roughness: 0.22,
  }));
  const lampMat = track(new THREE.MeshStandardMaterial({
    color: 0xfff8dc, emissive: 0xffe49c, emissiveIntensity: nightLights ? 3.2 : 0.65, roughness: 0.12,
  }));
  const tailMat = track(new THREE.MeshStandardMaterial({
    color: 0xc91824, emissive: 0xff2230, emissiveIntensity: nightLights ? 2.0 : 0.35, roughness: 0.26,
  }));
  const sunStripMat = track(new THREE.MeshStandardMaterial({ color: 0x08131f, roughness: 0.25, metalness: 0.4 }));
  const wheelWellMat = track(new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.96, metalness: 0.05 }));
  const glassSheenMat = track(new THREE.MeshStandardMaterial({
    color: 0xd9ecff, roughness: 0.05, metalness: 0.45, transparent: true, opacity: 0.16, depthWrite: false,
  }));
  const brassMat = track(new THREE.MeshStandardMaterial({ color: 0xe6b83a, roughness: 0.26, metalness: 0.85 }));
  const lemonMat = track(new THREE.MeshStandardMaterial({ color: 0xf4df1f, roughness: 0.5 }));
  const chiliMat = track(new THREE.MeshStandardMaterial({ color: 0x1c7a26, roughness: 0.55 }));
  const hayBedMat = track(new THREE.MeshStandardMaterial({ color: 0xd7b047, roughness: 0.94 }));
  const reflectorRedMat = track(new THREE.MeshStandardMaterial({ color: 0xe3242b, emissive: 0x770000, emissiveIntensity: nightLights ? 1.2 : 0.2, roughness: 0.3 }));
  const reflectorWhiteMat = track(new THREE.MeshStandardMaterial({ color: 0xf2f2f2, emissive: 0x444444, emissiveIntensity: nightLights ? 0.6 : 0.08, roughness: 0.35 }));
  const woodTex = track(makeWoodDeckTexture());
  const woodMat = track(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.84 }));
  const railWoodMat = track(new THREE.MeshStandardMaterial({ color: 0x6a3818, roughness: 0.82 }));
  const bannerTex = track(makeBannerTexture(bannerText, '#b82400', '#ffe999'));
  const bannerMat = track(new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.48 }));
  const plateTex = track(makePlateTexture(plateText));
  const plateMat = track(new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.45 }));
  const flagMat = track(new THREE.MeshStandardMaterial({
    color: 0xff6600, emissive: 0x551800, emissiveIntensity: 0.22, side: THREE.DoubleSide, roughness: 0.62,
  }));

  const addBox = (parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const addCyl = (parent, rt, rb, h, seg, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(track(new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const deckY = 0.82;

  // Underbody twin chassis ladder-frame rails + rear axle differential & mudflaps
  for (const sx of [-0.52, 0.52]) {
    addBox(root, 0.14, 0.18, 5.75, steelMat, sx, 0.58, -0.30);
    addBox(root, 0.34, 0.34, 0.05, trimBlackMat, sx > 0 ? 1.04 : -1.04, 0.34, -2.50); // Rear mudflap
    addBox(root, 0.32, 0.30, 0.05, trimBlackMat, sx > 0 ? 1.04 : -1.04, 0.32, 1.44);  // Front mudflap
  }
  addCyl(root, 0.075, 0.075, 2.08, 10, steelMat, 0, 0.44, -1.92, 0, 0, Math.PI / 2);
  addCyl(root, 0.065, 0.065, 2.04, 10, steelMat, 0, 0.44, 1.96, 0, 0, Math.PI / 2);
  const diff = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 10, 8)), steelMat);
  diff.position.set(0, 0.44, -1.92);
  root.add(diff);

  // Sculpted Bolero-style cab + hood profile extruded along X axis!
  // 2D shape uses (z, y) coords rotated onto YZ plane so +Z is front nose!
  const cabShape = new THREE.Shape();
  cabShape.moveTo(0.46, 0.72);   // rear cab floor
  cabShape.lineTo(2.74, 0.72);   // front lower apron
  cabShape.lineTo(2.78, 1.24);   // front nose grille top
  cabShape.quadraticCurveTo(2.74, 1.38, 2.55, 1.42); // rounded hood front edge
  cabShape.lineTo(1.74, 1.50);   // sloped bonnet / cowl
  cabShape.lineTo(1.40, 2.26);   // raked A-pillar / windshield
  cabShape.quadraticCurveTo(1.32, 2.38, 1.14, 2.38); // rounded front roof brow
  cabShape.lineTo(0.56, 2.38);   // flat cab roof
  cabShape.quadraticCurveTo(0.44, 2.36, 0.44, 2.20); // rear roof corner
  cabShape.closePath();

  const cabGeo = track(new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.88,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 3,
  }));
  // Extrude is in XY -> rotate so X becomes +Z (front), depth centers on X=0!
  // Resulting outer bounds: X in [-0.98, +0.98], rear Z ~ 0.405, front nose Z ~ 2.815, roof Y ~ 2.415
  cabGeo.translate(0, 0, -0.94);
  cabGeo.rotateY(-Math.PI / 2);
  const cabMesh = new THREE.Mesh(cabGeo, bodyMat);
  cabMesh.castShadow = true;
  cabMesh.receiveShadow = true;
  root.add(cabMesh);

  // Sporty side accent stripe hugging both cab flanks (flush outside X = ±0.98)
  for (const side of [-1, 1]) {
    addBox(root, 0.025, 0.14, 2.34, accentMat, side * 0.986, 1.02, 1.60);
    addBox(root, 0.028, 0.03, 2.34, steelMat, side * 0.989, 1.11, 1.60);
  }
  // Subtle hood power-bulge & black cowl vent cleanly above hood bevel (~1.455..1.535)
  addBox(root, 1.12, 0.055, 0.80, bodyMat, 0, 1.525, 2.18, 0.095, 0, 0);
  addBox(root, 1.46, 0.035, 0.12, trimBlackMat, 0, 1.555, 1.73);

  // Sloped front windshield with dark rubber surround, sun-strip & dual wipers!
  // Line (1.74,1.50)->(1.40,2.26), angle = -0.4206 rad, outward bevel shift (+0.035) -> center (1.602, 1.894)
  const wsPitch = -0.4206;
  addBox(root, 1.76, 0.74, 0.04, trimBlackMat, 0, 1.90, 1.615, wsPitch, 0, 0);
  addBox(root, 1.66, 0.64, 0.044, glassMat, 0, 1.90, 1.622, wsPitch, 0, 0);
  addBox(root, 1.66, 0.10, 0.048, sunStripMat, 0, 2.14, 1.515, wsPitch, 0, 0);
  // Subtle translucent specular glass sheen across windshield (no opaque stripe!)
  addBox(root, 0.24, 0.56, 0.048, glassSheenMat, -0.38, 1.90, 1.624, wsPitch, 0, 0.26);
  addBox(root, 0.10, 0.50, 0.048, glassSheenMat, 0.04, 1.90, 1.624, wsPitch, 0, 0.26);
  // Dual wiper arms & blades resting proud of lower windshield edge
  for (const wx of [-0.34, 0.30]) {
    addBox(root, 0.48, 0.028, 0.032, trimBlackMat, wx, 1.69, 1.755, wsPitch, 0, 0.16);
    addBox(root, 0.045, 0.045, 0.05, steelMat, wx - 0.18, 1.64, 1.77, wsPitch, 0, 0);
  }

  // Sculpted trapezoid cab side windows matching the raked A-pillar + doors, mirrors & steps!
  const sideWinTrimShape = new THREE.Shape();
  sideWinTrimShape.moveTo(0.54, 1.56);
  sideWinTrimShape.lineTo(1.62, 1.56);
  sideWinTrimShape.lineTo(1.36, 2.22);
  sideWinTrimShape.lineTo(0.54, 2.22);
  sideWinTrimShape.closePath();
  const sideWinTrimGeo = track(new THREE.ExtrudeGeometry(sideWinTrimShape, { depth: 0.018, bevelEnabled: false }));
  sideWinTrimGeo.rotateY(-Math.PI / 2);

  const sideWinGlassShape = new THREE.Shape();
  sideWinGlassShape.moveTo(0.59, 1.61);
  sideWinGlassShape.lineTo(1.56, 1.61);
  sideWinGlassShape.lineTo(1.32, 2.16);
  sideWinGlassShape.lineTo(0.59, 2.16);
  sideWinGlassShape.closePath();
  const sideWinGlassGeo = track(new THREE.ExtrudeGeometry(sideWinGlassShape, { depth: 0.022, bevelEnabled: false }));
  sideWinGlassGeo.rotateY(-Math.PI / 2);

  const wheelWellGeo = track(new THREE.CylinderGeometry(0.49, 0.49, 0.09, 18, 1, false, 0, Math.PI));
  wheelWellGeo.rotateZ(Math.PI / 2);

  for (const side of [-1, 1]) {
    const wx = side > 0 ? 0.996 : -0.978;
    const wTrim = new THREE.Mesh(sideWinTrimGeo, trimBlackMat);
    wTrim.position.set(wx, 0, 0);
    root.add(wTrim);

    const gx = side > 0 ? 1.003 : -0.981;
    const wGlass = new THREE.Mesh(sideWinGlassGeo, glassMat);
    wGlass.position.set(gx, 0, 0);
    root.add(wGlass);

    // Subtle quarter-glass divider bar
    addBox(root, 0.026, 0.56, 0.045, trimBlackMat, side * 0.998, 1.88, 1.32);

    // Door panel crease, vertical door seams & black door handle
    addBox(root, 0.024, 0.032, 0.98, steelMat, side * 0.988, 1.44, 0.98);
    addBox(root, 0.018, 0.72, 0.025, trimBlackMat, side * 0.988, 1.24, 0.52);
    addBox(root, 0.018, 0.64, 0.025, trimBlackMat, side * 0.988, 1.20, 1.52);
    addBox(root, 0.045, 0.055, 0.17, trimBlackMat, side * 1.002, 1.39, 0.70);

    // Wing mirror on bracket stalk
    addBox(root, 0.20, 0.035, 0.04, trimBlackMat, side * 1.08, 1.66, 1.44);
    addBox(root, 0.10, 0.25, 0.14, trimBlackMat, side * 1.18, 1.72, 1.42);
    addBox(root, 0.08, 0.20, 0.02, glassMat, side * 1.18, 1.72, 1.345);

    // Cab steel running board / side footstep
    addBox(root, 0.22, 0.06, 1.04, steelMat, side * 1.06, 0.54, 1.02);
    addBox(root, 0.23, 0.025, 0.98, chromeMat, side * 1.07, 0.57, 1.02);

    // Flared sculpted dark wheel-arch fenders + inner wheel-well backing (front + rear)
    for (const fz of [1.96, -1.92]) {
      const arch = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.49, 0.072, 8, 20, Math.PI)),
        trimBlackMat
      );
      arch.position.set(side * 1.03, 0.46, fz);
      arch.rotation.y = Math.PI / 2;
      arch.castShadow = true;
      root.add(arch);

      const well = new THREE.Mesh(wheelWellGeo, wheelWellMat);
      well.position.set(side * 0.96, 0.45, fz);
      root.add(well);
    }
  }

  // Front chrome 5-slot Bolero grille, multi-element headlights, amber corners, bumper, fog lamps & MH plate!
  // Cab front nose outer face sits at Z = 2.815
  addBox(root, 1.24, 0.36, 0.08, trimBlackMat, 0, 1.15, 2.81);
  addBox(root, 1.28, 0.03, 0.09, chromeMat, 0, 1.33, 2.82);
  addBox(root, 1.28, 0.03, 0.09, chromeMat, 0, 0.97, 2.82);
  for (let i = -2; i <= 2; i++) {
    addBox(root, 0.06, 0.31, 0.095, chromeMat, i * 0.21, 1.15, 2.828);
  }
  addBox(root, 0.20, 0.09, 0.098, chromeMat, 0, 1.15, 2.835);
  addBox(root, 0.14, 0.045, 0.10, accentMat, 0, 1.15, 2.837);

  for (const sx of [-0.77, 0.77]) {
    addBox(root, 0.31, 0.24, 0.09, trimBlackMat, sx, 1.15, 2.805);
    addBox(root, 0.27, 0.20, 0.095, chromeMat, sx, 1.15, 2.812);
    addBox(root, 0.18, 0.14, 0.105, lampMat, sx - Math.sign(sx) * 0.03, 1.15, 2.818);
    addBox(root, 0.08, 0.14, 0.105, amberMat, sx + Math.sign(sx) * 0.105, 1.15, 2.816);
  }

  // Sculpted front bumper with lower air-dam, twin fog lamps, unobstructed MH plate & chrome Bull-Bar!
  addBox(root, 2.10, 0.26, 0.26, trimBlackMat, 0, 0.72, 2.84);
  addBox(root, 0.92, 0.08, 0.06, wheelWellMat, 0, 0.62, 2.95);
  addBox(root, 1.98, 0.04, 0.08, chromeMat, 0, 0.59, 2.95);
  for (const sx of [-0.78, 0.78]) {
    addCyl(root, 0.06, 0.06, 0.05, 12, chromeMat, sx, 0.72, 2.96, Math.PI / 2, 0, 0);
    addCyl(root, 0.046, 0.046, 0.058, 12, lampMat, sx, 0.72, 2.965, Math.PI / 2, 0, 0);
  }
  const frontPlate = new THREE.Mesh(track(new THREE.PlaneGeometry(0.56, 0.145)), plateMat);
  frontPlate.position.set(0, 0.74, 2.978);
  root.add(frontPlate);
  // Chrome Bull-Bar tubes framing the grille cleanly without blocking the headlights
  for (const sx of [-0.56, 0.56]) {
    addCyl(root, 0.034, 0.034, 0.58, 8, chromeMat, sx, 1.07, 2.96, 0.12, 0, 0);
  }
  addCyl(root, 0.034, 0.034, 1.20, 8, chromeMat, 0, 1.33, 2.93, 0, 0, Math.PI / 2);
  addCyl(root, 0.03, 0.03, 1.16, 8, chromeMat, 0, 0.96, 2.98, 0, 0, Math.PI / 2);
  // Twin front tow hooks & bolted skid-plate under bumper
  addBox(root, 1.02, 0.05, 0.28, steelMat, 0, 0.54, 2.74, -0.22, 0, 0);
  for (const sx of [-0.46, 0.46]) {
    addBox(root, 0.06, 0.09, 0.10, accentMat, sx, 0.56, 2.94);
  }
  // Iconic Maharashtra hanging Nimbu-Mirchi (लिंबू-मिरची) charm hanging cleanly clear of MH plate!
  addCyl(root, 0.008, 0.008, 0.24, 4, ropeMat, 0.42, 0.85, 2.99);
  const lemon = new THREE.Mesh(track(new THREE.SphereGeometry(0.04, 8, 6)), lemonMat);
  lemon.position.set(0.42, 0.73, 2.99);
  root.add(lemon);
  for (let c = 0; c < 3; c++) {
    const ch = new THREE.Mesh(track(new THREE.ConeGeometry(0.015, 0.075, 5)), chiliMat);
    ch.position.set(0.42 + (c - 1) * 0.025, 0.66 - (c === 1 ? 0.02 : 0), 2.99);
    ch.rotation.z = (c - 1) * 0.25 + Math.PI;
    root.add(ch);
  }

  // Cab roof carrier rack + twin chrome air-horns + radio whip antenna + 3 amber marker lamps + owner board!
  addBox(root, 1.82, 0.08, 0.96, steelMat, 0, 2.46, 0.92);
  addBox(root, 1.78, 0.34, 0.08, bannerMat, 0, 2.63, 1.34);
  for (const lx of [-0.58, 0, 0.58]) {
    addBox(root, 0.14, 0.075, 0.10, amberMat, lx, 2.47, 1.43);
  }
  for (const hx of [-0.74, -0.60]) {
    addCyl(root, 0.045, 0.022, 0.44, 8, chromeMat, hx, 2.52, 1.12, Math.PI / 2, 0, 0);
  }
  addCyl(root, 0.008, 0.012, 0.68, 5, steelMat, 0.88, 2.74, 1.24, -0.18, 0, 0);

  // Underbody diesel fuel tank (right), curved exhaust tailpipe (left) & spare tire mounted beneath rear deck!
  addBox(root, 0.44, 0.30, 0.96, steelMat, 0.80, 0.54, -0.58);
  addCyl(root, 0.036, 0.036, 0.05, 8, chromeMat, 1.03, 0.58, -0.58, 0, 0, Math.PI / 2);
  addCyl(root, 0.038, 0.038, 1.2, 8, steelMat, -0.78, 0.42, -2.56, Math.PI / 2, 0, 0);
  addCyl(root, 0.042, 0.038, 0.28, 8, chromeMat, -0.90, 0.40, -3.14, 0.25, 0, Math.PI / 2);
  const spareTire = new THREE.Mesh(track(new THREE.CylinderGeometry(0.40, 0.40, 0.22, 16)), tireMat);
  spareTire.position.set(0, 0.46, -2.64);
  root.add(spareTire);

  // Night headlight beams + soft lens spill!
  if (nightLights) {
    const beamGeo = track(new THREE.ConeGeometry(1.9, 9.6, 14, 1, true));
    beamGeo.rotateX(-Math.PI / 2);
    const beamMat = track(new THREE.MeshBasicMaterial({
      color: 0xffe8a6, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false,
    }));
    for (const sx of [-0.74, 0.74]) {
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(sx, 1.06, 7.62);
      root.add(beam);
    }
  }

  // Rear Cargo Deck (textured teak planks + steel cross-cleats!)
  // Front headboard sits cleanly at z = 0.34 (behind cab rear face at z = 0.405!) so zero white cab pokes inside!
  addBox(root, 2.18, 0.10, 3.68, woodMat, 0, deckY - 0.04, -1.46);
  for (let i = 0; i < 7; i++) {
    addBox(root, 2.08, 0.025, 0.07, steelMat, 0, deckY + 0.02, -3.02 + i * 0.52);
  }

  // Side Cargo Panels + Tall Arched Steel & Teak Cattle-Carrier Cage!
  for (const side of [-1, 1]) {
    const sx = side * 1.09;
    addBox(root, 0.09, 0.58, 3.66, bodyMat, sx, deckY + 0.28, -1.46);
    addBox(root, 0.11, 0.12, 3.68, accentMat, sx, deckY + 0.52, -1.46);
    // Vertical steel stanchions
    for (const pz of [0.34, -0.56, -1.46, -2.36, -3.26]) {
      addBox(root, 0.07, 1.72, 0.07, steelMat, sx, deckY + 0.92, pz);
    }
    // Teak horizontal cattle rails + criss-cross rope ties
    for (const ry of [0.84, 1.24, 1.62]) {
      addBox(root, 0.055, 0.10, 3.64, railWoodMat, sx * 0.98, deckY + ry, -1.46);
    }
    addBox(root, 0.08, 0.08, 3.68, steelMat, sx, deckY + 1.80, -1.46);
    // Subtle rope cross-lash along rails
    for (const rz of [-0.56, -1.46, -2.36]) {
      addCyl(root, 0.018, 0.018, 0.95, 6, ropeMat, sx * 1.01, deckY + 1.24, rz, 0.58, 0, 0);
    }
    // Team / Owner vinyl banner + side amber marker dots along cargo panels!
    const banner = new THREE.Mesh(track(new THREE.PlaneGeometry(3.2, 0.44)), bannerMat);
    banner.position.set(side * 1.15, deckY + 0.28, -1.46);
    banner.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(banner);
    for (const mz of [0.12, -1.46, -3.04]) {
      addBox(root, 0.03, 0.055, 0.11, amberMat, side * 1.145, deckY - 0.01, mz);
    }
  }
  // Authentic cargo-bed fodder bundle (कडबा) & coiled rope tucked near headboard
  addCyl(root, 0.18, 0.18, 0.72, 8, hayBedMat, -0.68, deckY + 0.18, -0.02, 0, 0.15, Math.PI / 2);
  const ropeCoil = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.04, 6, 12)), ropeMat);
  ropeCoil.position.set(0.76, deckY + 0.06, -0.04);
  ropeCoil.rotation.x = Math.PI / 2;
  root.add(ropeCoil);
  // Solid teak headboard cleanly behind cab + rolled blue tarpaulin (`ताडपत्री`) tied on top!
  addBox(root, 2.22, 1.80, 0.10, railWoodMat, 0, deckY + 0.90, 0.34);
  addBox(root, 2.26, 0.11, 0.12, accentMat, 0, deckY + 1.82, 0.34);
  addCyl(root, 0.19, 0.19, 2.10, 10, tarpMat, 0, deckY + 2.00, 0.24, 0, 0, Math.PI / 2);
  // 2 Arched overhead steel bow bars connecting left/right cage
  for (const bz of [-0.96, -2.22]) {
    const bow = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.09, 0.032, 6, 16, Math.PI)),
      steelMat
    );
    bow.position.set(0, deckY + 1.78, bz);
    bow.scale.set(1, 0.36, 1);
    root.add(bow);
  }

  // Rear bumper, brake lamps, red/white chevron safety reflector tape & rear MH license plate
  addBox(root, 2.16, 0.18, 0.18, steelMat, 0, 0.62, -3.32);
  for (let i = -4; i <= 4; i++) {
    if (Math.abs(i) < 2) continue;
    addBox(root, 0.13, 0.055, 0.02, i % 2 === 0 ? reflectorRedMat : reflectorWhiteMat, i * 0.21, 0.56, -3.415);
  }
  addBox(root, 0.28, 0.16, 0.08, tailMat, -0.84, 0.72, -3.36);
  addBox(root, 0.28, 0.16, 0.08, tailMat, 0.84, 0.72, -3.36);
  const rearPlate = new THREE.Mesh(track(new THREE.PlaneGeometry(0.50, 0.13)), plateMat);
  rearPlate.position.set(0, 0.62, -3.42);
  rearPlate.rotation.y = Math.PI;
  root.add(rearPlate);

  // Festive Marigold & Red Rose Garlands (`हार / तोरण`) across bull-bar & cage top rails!
  const garlandGeo = track(new THREE.SphereGeometry(0.064, 8, 6));
  for (let i = -6; i <= 6; i++) {
    const f = new THREE.Mesh(garlandGeo, i % 2 === 0 ? marigoldMat : redFlowerMat);
    f.position.set(i * 0.095, 1.34 - Math.cos(i * 0.42) * 0.075, 2.97);
    root.add(f);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const f = new THREE.Mesh(garlandGeo, i % 3 === 0 ? redFlowerMat : marigoldMat);
      f.position.set(side * 1.11, deckY + 1.82 - (i % 2) * 0.05, 0.18 - i * 0.37);
      root.add(f);
    }
  }

  // Waving Tapered Cloth Bhagwa Saffron Pennant Flags with Brass Kalash Finials!
  const flags = [];
  const pennantShape = new THREE.Shape();
  pennantShape.moveTo(0, -0.22);
  pennantShape.lineTo(0.84, -0.02);
  pennantShape.lineTo(0.62, 0.04);
  pennantShape.lineTo(0.84, 0.20);
  pennantShape.lineTo(0, 0.24);
  pennantShape.closePath();
  const flagGeo = track(new THREE.ShapeGeometry(pennantShape));
  const finialGeo = track(new THREE.SphereGeometry(0.042, 8, 6));
  const addFlag = (x, y, z, h, sc = 1) => {
    addCyl(root, 0.02, 0.025, h, 6, chromeMat, x, y + h / 2, z);
    const finial = new THREE.Mesh(finialGeo, brassMat);
    finial.position.set(x, y + h + 0.02, z);
    root.add(finial);
    const cloth = new THREE.Mesh(flagGeo, flagMat);
    cloth.position.set(x, y + h - 0.20, z);
    cloth.rotation.y = Math.PI / 2;
    cloth.scale.setScalar(sc);
    root.add(cloth);
    flags.push(cloth);
  };
  addFlag(0.95, 1.44, 2.48, 0.88, 0.84);
  addFlag(-1.09, deckY + 1.80, -3.26, 1.16, 1.0);
  addFlag(1.09, deckY + 1.80, -3.26, 1.16, 1.0);

  // Articulated Wooden Rear Tailgate Ramp (hinged flush at rear deck edge z = -3.30) + steel safety chains!
  const rampPivot = new THREE.Group();
  rampPivot.position.set(0, deckY - 0.02, -3.30);
  const rampLen = 2.75;
  addBox(rampPivot, 2.04, 0.09, rampLen, woodMat, 0, -0.02, -rampLen / 2);
  for (let i = 0; i < 7; i++) {
    addBox(rampPivot, 1.94, 0.038, 0.07, steelMat, 0, 0.035, -0.22 - i * 0.39);
  }
  addBox(rampPivot, 0.08, 0.36, rampLen, steelMat, -1.02, 0.15, -rampLen / 2);
  addBox(rampPivot, 0.08, 0.36, rampLen, steelMat, 1.02, 0.15, -rampLen / 2);
  const rampChains = [];
  for (const sx of [-1.03, 1.03]) {
    const ch = addCyl(root, 0.015, 0.015, 1.0, 5, steelMat, sx, deckY + 0.5, -3.5);
    rampChains.push({ mesh: ch, sx });
  }
  const closedAngle = Math.PI * 0.49;
  const openAngle = -Math.asin(Math.min(0.9, (deckY - 0.02) / rampLen));
  rampPivot.rotation.x = closedAngle;
  root.add(rampPivot);
  const updateChains = (ang) => {
    const midLen = 1.65;
    const tipY = (deckY - 0.02) + Math.sin(ang) * midLen;
    const tipZ = -3.30 - Math.cos(ang) * midLen;
    const topY = deckY + 1.08;
    const topZ = -3.26;
    const dy = tipY - topY, dz = tipZ - topZ;
    const dist = Math.hypot(dy, dz);
    for (const { mesh, sx } of rampChains) {
      mesh.position.set(sx, (tipY + topY) / 2, (tipZ + topZ) / 2);
      mesh.scale.set(1, Math.max(0.05, dist), 1);
      mesh.rotation.set(Math.atan2(dz, dy), 0, 0);
      mesh.visible = ang < closedAngle - 0.25;
    }
  };
  updateChains(closedAngle);

  // 4 Realistic Sculpted Tires (rubber tread ring + alloy deep-dish rim + hubcap + 6 lug nuts!)
  const wheels = [];
  const tireGeo = track(new THREE.CylinderGeometry(0.43, 0.43, 0.28, 22));
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = track(new THREE.CylinderGeometry(0.26, 0.26, 0.295, 16));
  rimGeo.rotateZ(Math.PI / 2);
  const hubGeo = track(new THREE.CylinderGeometry(0.10, 0.11, 0.32, 10));
  hubGeo.rotateZ(Math.PI / 2);
  const lugGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 0.31, 6));
  lugGeo.rotateZ(Math.PI / 2);

  for (const [wx, wy, wz] of [
    [-1.06, 0.43, 1.96], [1.06, 0.43, 1.96],
    [-1.06, 0.43, -1.92], [1.06, 0.43, -1.92],
  ]) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    const hub = new THREE.Mesh(hubGeo, steelMat);
    const spokeA = new THREE.Mesh(track(new THREE.BoxGeometry(0.30, 0.06, 0.44)), accentMat);
    const spokeB = new THREE.Mesh(track(new THREE.BoxGeometry(0.30, 0.44, 0.06)), accentMat);
    wg.add(tire, rim, hub, spokeA, spokeB);
    for (let l = 0; l < 6; l++) {
      const ang = (l / 6) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, steelMat);
      lug.position.set(0, Math.sin(ang) * 0.17, Math.cos(ang) * 0.17);
      wg.add(lug);
    }
    root.add(wg);
    wheels.push(wg);
  }

  return {
    root,
    deckY,
    rampPivot,
    rampLen,
    wheels,
    flags,
    closedAngle,
    openAngle,
    setRampOpen(amount) {
      const t = THREE.MathUtils.clamp(amount, 0, 1);
      const ang = THREE.MathUtils.lerp(closedAngle, openAngle, t);
      rampPivot.rotation.x = ang;
      updateChains(ang);
    },
    update(dt, speed, elapsed) {
      if (speed !== 0) {
        const dAng = (speed * dt) / 0.43;
        for (const w of wheels) w.rotation.x += dAng;
      }
      for (let i = 0; i < flags.length; i++) {
        flags[i].rotation.y = Math.PI / 2 + Math.sin(elapsed * 7.5 + i * 1.4) * (0.14 + Math.min(0.25, Math.abs(speed) * 0.02));
      }
    },
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
