import * as THREE from 'three';

/**
 * Generates realistic procedural PBR CanvasTextures (Color + Bump + Roughness)
 * for dirt tracks, hoof ruts, wet mud, terrain micro-detail, and PMREM sky env maps.
 */

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createTrackPBRTextures({
  baseHex = '#9b4b2a',
  rutHex = '#75331a',
  pebbleHex = '#b86a43',
  laneColor = '#f4f0e6',
  numLanes = 4,
  wet = false,
  seed = 42,
} = {}) {
  const w = 512;
  const h = 512;

  const colCanvas = document.createElement('canvas');
  colCanvas.width = w;
  colCanvas.height = h;
  const ctx = colCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d');

  const rand = seededRand(seed);

  // Base soil & neutral mid-height bump
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  // Organic earth mottling patches (natural uneven rural soil tone!)
  for (let i = 0; i < 65; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 22 + rand() * 68;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, rad);
    const col = rand() > 0.45 ? pebbleHex : rutHex;
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.14 + rand() * 0.16;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Longitudinal graded soil striations
  for (let i = 0; i < 95; i++) {
    const x = rand() * w;
    const width = 4 + rand() * 22;
    const isDark = rand() > 0.5;
    ctx.fillStyle = isDark ? rutHex : pebbleHex;
    ctx.globalAlpha = 0.07 + rand() * 0.13;
    ctx.fillRect(x, 0, width, h);

    bctx.fillStyle = isDark ? '#666666' : '#969696';
    bctx.globalAlpha = 0.14;
    bctx.fillRect(x, 0, width, h);
  }

  // Deep Chhakda wheel ruts & hoof imprints along every racing lane (inset inside natural earth shoulders!)
  const padX = w * 0.085;
  const usableW = w - padX * 2;
  for (let lane = 0; lane < numLanes; lane++) {
    const laneCenter = padX + ((lane + 0.5) / numLanes) * usableW;
    const wheelOff = (usableW / numLanes) * 0.24;

    ctx.fillStyle = rutHex;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(laneCenter - wheelOff - 4, 0, 8, h);
    ctx.fillRect(laneCenter + wheelOff - 4, 0, 8, h);

    bctx.fillStyle = '#383838';
    bctx.globalAlpha = 0.42;
    bctx.fillRect(laneCenter - wheelOff - 4, 0, 8, h);
    bctx.fillRect(laneCenter + wheelOff - 4, 0, 8, h);

    // Raised soil ridges flanking wheel grooves
    bctx.fillStyle = '#b4b4b4';
    bctx.globalAlpha = 0.28;
    bctx.fillRect(laneCenter - wheelOff - 7, 0, 3, h);
    bctx.fillRect(laneCenter + wheelOff + 4, 0, 3, h);

    // Hoofprints hammered into the track
    for (let k = 0; k < 64; k++) {
      const hx = laneCenter + (rand() - 0.5) * (usableW / numLanes) * 0.42;
      const hy = rand() * h;
      const rx = 3.2 + rand() * 2.6;
      const ry = 4.8 + rand() * 3.6;
      const rot = (rand() - 0.5) * 0.45;

      ctx.fillStyle = rutHex;
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.ellipse(hx, hy, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();

      bctx.fillStyle = '#303030';
      bctx.globalAlpha = 0.38;
      bctx.beginPath();
      bctx.ellipse(hx, hy, rx, ry, rot, 0, Math.PI * 2);
      bctx.fill();
    }
  }

  // Crisp soil grit & small pebbles for tactile PBR bump lighting
  for (let i = 0; i < 4800; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 1 + rand() * 2.6;
    const bright = rand() > 0.46;
    ctx.fillStyle = bright ? pebbleHex : rutHex;
    ctx.globalAlpha = 0.16 + rand() * 0.22;
    ctx.fillRect(x, y, r, r);

    bctx.fillStyle = bright ? '#d8d8d8' : '#404040';
    bctx.globalAlpha = 0.25;
    bctx.fillRect(x, y, r, r);
  }

  // Wet glistening monsoon mud pools
  if (wet) {
    for (let i = 0; i < 20; i++) {
      const px = padX + rand() * usableW;
      const py = rand() * h;
      const rx = 18 + rand() * 44;
      const ry = 28 + rand() * 72;
      const grad = ctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
      grad.addColorStop(0, 'rgba(22, 30, 40, 0.58)');
      grad.addColorStop(0.7, 'rgba(34, 28, 24, 0.30)');
      grad.addColorStop(1, 'rgba(34, 28, 24, 0)');
      ctx.globalAlpha = 1.0;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      bctx.globalAlpha = 0.55;
      bctx.fillStyle = '#505050';
      bctx.beginPath();
      bctx.ellipse(px, py, rx * 0.8, ry * 0.8, 0, 0, Math.PI * 2);
      bctx.fill();
    }
  }

  // Natural loose-earth feathered grass/soil shoulder along outer 8.5% left & right edges!
  const leftGrad = ctx.createLinearGradient(0, 0, padX, 0);
  leftGrad.addColorStop(0, 'rgba(54, 58, 30, 0.52)');
  leftGrad.addColorStop(0.55, 'rgba(72, 54, 34, 0.24)');
  leftGrad.addColorStop(1, 'rgba(72, 54, 34, 0)');
  ctx.globalAlpha = 1.0;
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, padX, h);

  const rightGrad = ctx.createLinearGradient(w, 0, w - padX, 0);
  rightGrad.addColorStop(0, 'rgba(54, 58, 30, 0.52)');
  rightGrad.addColorStop(0.55, 'rgba(72, 54, 34, 0.24)');
  rightGrad.addColorStop(1, 'rgba(72, 54, 34, 0)');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(w - padX, 0, padX, h);

  // Subtle wild dry-grass speckles encroaching naturally onto outer dirt shoulder
  for (let i = 0; i < 420; i++) {
    const onRight = rand() > 0.5;
    const gx = onRight ? w - rand() * (padX * 0.85) : rand() * (padX * 0.85);
    const gy = rand() * h;
    ctx.fillStyle = rand() > 0.45 ? '#5e6b32' : '#7b6a3b';
    ctx.globalAlpha = 0.22 + rand() * 0.28;
    ctx.fillRect(gx, gy, 2 + rand() * 4, 3 + rand() * 6);
  }

  // Authentic hand-sprinkled chalky white lime (Chuna) powder borders & dashed lane guides!
  const drawChunaStrip = (centerX, dashed) => {
    ctx.fillStyle = laneColor;
    for (let y = 0; y < h; y += 3) {
      if (dashed && (y % 64) > 30) continue;
      const wobble = Math.sin(y * 0.08 + centerX) * 1.6 + (rand() - 0.5) * 2.2;
      const width = dashed ? 3.2 + rand() * 1.8 : 5.5 + rand() * 2.6;
      ctx.globalAlpha = (dashed ? 0.36 : 0.62) + rand() * 0.22;
      ctx.fillRect(centerX + wobble - width * 0.5, y, width, 3.2);
    }
  };
  drawChunaStrip(padX + 4, false);
  drawChunaStrip(w - padX - 4, false);

  for (let lane = 1; lane < numLanes; lane++) {
    const x = padX + (lane / numLanes) * usableW;
    drawChunaStrip(x, true);
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.ClampToEdgeWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

export function createGroundDetailTextures(seed = 7) {
  const size = 256;
  const col = document.createElement('canvas');
  col.width = size;
  col.height = size;
  const ctx = col.getContext('2d');

  const bmp = document.createElement('canvas');
  bmp.width = size;
  bmp.height = size;
  const bctx = bmp.getContext('2d');

  const rand = seededRand(seed);

  ctx.fillStyle = '#d4d4d0';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Soft natural soil/meadow tone patches
  for (let i = 0; i < 48; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rad = 14 + rand() * 34;
    const v = 175 + Math.floor(rand() * 68);
    const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(0, `rgba(${v},${v},${Math.max(150, v - 8)},0.32)`);
    g.addColorStop(1, 'rgba(210,210,205,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Organic grass blades & earth micro-pebbles
  for (let i = 0; i < 3600; i++) {
    const v = 166 + Math.floor(rand() * 84);
    const x = rand() * size;
    const y = rand() * size;
    const isBlade = rand() > 0.55;
    ctx.fillStyle = `rgb(${v},${Math.min(255, v + (isBlade ? 8 : 0))},${Math.max(130, v - 10)})`;
    ctx.fillRect(x, y, isBlade ? 1.5 : 2 + rand() * 3.5, isBlade ? 4 + rand() * 5 : 2 + rand() * 3.5);

    const bv = 72 + Math.floor(rand() * 116);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 2.5, isBlade ? 5 : 2.5);
  }

  const map = new THREE.CanvasTexture(col);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(78, 78);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bmp);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(78, 78);

  return { map, bumpMap };
}

// One seamless, single-channel cloud field for every course. Only the
// sampling offset and lighting change during the race.
let cloudTexture;
function getCloudField() {
  if (cloudTexture) return cloudTexture;
  const size = 512;
  const pixels = new Uint8Array(size*size);
  const rand = seededRand(723);
  const smooth = x => x*x*(3-2*x);
  for (let cells=16, weight=128; cells<=128; cells*=2, weight/=2) {
    const lattice = Float32Array.from({length:cells*cells},rand);
    for (let y=0;y<size;y++) {
      const v = y*cells/size, j = Math.floor(v), f = smooth(v-j);
      const a = j*cells, b = ((j+1)%cells)*cells;
      for (let x=0;x<size;x++) {
        const u = x*cells/size, i = Math.floor(u), g = smooth(u-i);
        const next = (i+1)%cells;
        const top = lattice[a+i]*(1-g) + lattice[a+next]*g;
        const bottom = lattice[b+i]*(1-g) + lattice[b+next]*g;
        pixels[y*size+x] += Math.round((top*(1-f)+bottom*f)*weight);
      }
    }
  }
  cloudTexture = new THREE.DataTexture(pixels,size,size,THREE.RedFormat);
  cloudTexture.wrapS = cloudTexture.wrapT = THREE.RepeatWrapping;
  cloudTexture.generateMipmaps = true;
  cloudTexture.magFilter = THREE.LinearFilter;
  cloudTexture.minFilter = THREE.LinearMipmapLinearFilter;
  cloudTexture.needsUpdate = true;
  return cloudTexture;
}

export function createSkyDomeMaterial(topHex, horizonHex, bottomHex, opts = {}) {
  const sunVec = opts.sunPos ? new THREE.Vector3(...opts.sunPos).normalize() : new THREE.Vector3(0.5, 0.55, 0.4).normalize();
  const sunCol = new THREE.Color(opts.sunColor || '#fff2d0');
  const isNight = opts.isNight ? 1.0 : 0.0;
  const cloudCov = opts.isRainy ? 0.72 : opts.isNight ? 0.14 : 0.46;

  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(topHex) },
      uHorizon: { value: new THREE.Color(horizonHex) },
      uBottom: { value: new THREE.Color(bottomHex) },
      uSunDir: { value: sunVec },
      uSunColor: { value: sunCol },
      uTime: { value: 0 },
      uCloudCov: { value: cloudCov },
      uCloudField: { value: getCloudField() },
      uIsNight: { value: isNight },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz - cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uBottom;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uTime;
      uniform float uCloudCov;
      uniform float uIsNight;
      varying vec3 vWorldDir;

      uniform sampler2D uCloudField;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;
        vec3 col = h >= 0.0
          ? mix(uHorizon, uTop, pow(clamp(h*1.75, 0.0, 1.0), 0.57))
          : mix(uHorizon, uBottom, clamp(-h * 3.0, 0.0, 1.0));

        // Atmospheric Sun Mie Halo & Warm Horizon Scattering
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        if (uIsNight < 0.5) {
          col += uSunColor * pow(sunAmt, 14.0) * 0.34;
          col += uSunColor * pow(sunAmt, 160.0) * 0.65;
        } else {
          col += vec3(0.45, 0.58, 0.85) * pow(sunAmt, 28.0) * 0.16;
        }

        // Soft Drifting Natural Cumulus Clouds in Upper Sky Dome
        if (h > 0.03) {
          vec2 uv = dir.xz / (h + 0.18) * 1.45;
          uv += vec2(uTime * 0.009, uTime * 0.004);
          float n = texture2D(uCloudField, uv/16.0).r;
          float cloudMask = smoothstep(.91 - uCloudCov, 1.15 - uCloudCov, n);
          cloudMask *= smoothstep(0.03, 0.24, h);
          vec3 cloudCol = mix(uHorizon * 1.05, vec3(1.0, 0.98, 0.94), 0.65);
          cloudCol = mix(cloudCol, uSunColor, pow(sunAmt, 4.0) * 0.45);
          cloudCol *= mix(.68,1.42,smoothstep(.42,.75,n));
          if(uCloudCov > .65) cloudCol *= .45;
          if (uIsNight > 0.5) cloudCol = vec3(0.025, 0.038, 0.081);
          col = mix(col, cloudCol, cloudMask * (uIsNight > 0.5 ? 0.32 : 0.62));
        }

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Generates a realistic PMREM sky/sun reflection environment map for PBR brass,
 * copper, gold, iron rims, and wet mud puddles.
 */
export function buildSkyEnvironmentMap(renderer, atmosphere) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();

  const domeGeo = new THREE.SphereGeometry(50, 16, 12);
  const domeMat = createSkyDomeMaterial(atmosphere.skyTop, atmosphere.skyHorizon, atmosphere.skyBottom, atmosphere);
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  if (!atmosphere.isNight) {
    const sunDir = new THREE.Vector3(...atmosphere.sunPos).normalize();
    const sunGeo = new THREE.SphereGeometry(6, 10, 8);
    const sunMat = new THREE.MeshBasicMaterial({ color: atmosphere.sunColor });
    const sun = new THREE.Mesh(sunGeo, sunMat);
    sun.position.copy(sunDir).multiplyScalar(38);
    envScene.add(sun);
  }

  const rt = pmrem.fromScene(envScene, 0.04);
  envScene.traverse(child => {
    if (child.isMesh) { child.geometry.dispose(); child.material.dispose(); }
  });
  pmrem.dispose();
  return rt;
}
