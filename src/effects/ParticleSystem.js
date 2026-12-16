import * as THREE from 'three';

// Draw only live particles. One point sprite per puff, with view-space
// sizing and a shared grainy translucent mask for powder and dust.
function createPlume(scene, capacity, mask) {
  const geo = new THREE.BufferGeometry();
  for (const name of ['position','color','sizeAlphaSpin']) {
    geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage));
  }
  geo.setDrawRange(0,0);
  const mat = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, toneMapped:false,
    uniforms:{ uMask:{value:mask}, uPixels:{value:1} },
    vertexShader:`
      attribute vec3 sizeAlphaSpin;
      attribute vec3 color;
      varying vec4 vColor;
      varying vec2 vRot;
      uniform float uPixels;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(sizeAlphaSpin.x*uPixels*projectionMatrix[1][1]/max(.2,-mv.z),1.,184.);
        vColor=vec4(color,sizeAlphaSpin.y*smoothstep(.8,4.,-mv.z));
        vRot=vec2(cos(sizeAlphaSpin.z),sin(sizeAlphaSpin.z));
      }`,
    fragmentShader:`
      uniform sampler2D uMask;
      varying vec4 vColor;
      varying vec2 vRot;
      void main(){
        vec2 uv = mat2(vRot.x,-vRot.y,vRot.y,vRot.x)*(gl_PointCoord-.5)+.5;
        gl_FragColor=vec4(vColor.rgb, vColor.a*texture2D(uMask,uv).r);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geo,mat);
  points.frustumCulled = false;
  points.renderOrder = 3;
  points.onBeforeRender = renderer => { mat.uniforms.uPixels.value = renderer.domElement.height * .5; };
  scene.add(points);
  return points;
}

function powderMask() {
  const size=128, pixels=new Uint8Array(size*size);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const u=x/64-1,v=y/64-1;
    const r=Math.sqrt(u*u+v*v)+.056*Math.sin(9*u+4*v)*Math.sin(13*v-3*u)+.025*Math.cos(25*u+13*v);
    const grain = .79+.1*Math.sin(16*u-8*v)+.1*Math.cos(36*v+12*u)+.14*Math.random();
    pixels[y*size+x]=Math.min(255, 255 * Math.pow(Math.max(0,1-r*r*1.23),2.6) * grain);
  }
  const map=new THREE.DataTexture(pixels,size,size,THREE.RedFormat);
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

/**
 * Pooled 3D particle system for:
 *  - Hoof & wheel dust plumes / monsoon mud splashes
 *  - Timed NITRO fiery saffron-gold flame & ember trails
 *  - Caps Lock jump landing shockwave rings
 *  - Victory Gulal (गुलाल) crimson-pink & saffron celebration clouds
 *  - Monsoon rain streaks
 */
export class ParticleSystem {
  constructor(scene, maxDust = 300, maxFX = 180) {
    this.scene = scene;
    this.maxDust = maxDust;
    this.maxFX = maxFX;

    this.enabled = true;
    this.cursor = this.fxCursor = 0;
    this.dustColor = new THREE.Color();
    const mask = powderMask();
    this.dustMesh = createPlume(scene,maxDust,mask);
    this.fxMesh = createPlume(scene,maxFX,mask);
    const particle = () => ({ active:false, pos:new THREE.Vector3(),vel:new THREE.Vector3(),color:new THREE.Color() });
    this.particles = Array.from({length:maxDust},particle);
    this.fxParticles = Array.from({length:maxFX},particle);

    // 3. Monsoon Rain Streaks
    this.rainEnabled = false;
    this.rainCount = 900;
    const rainPos = new Float32Array(this.rainCount * 2 * 3);
    this.rainSeeds = [];
    for (let i = 0; i < this.rainCount; i++) {
      this.rainSeeds.push({
        x: (Math.random() - 0.5) * 90,
        y: Math.random() * 45,
        z: (Math.random() - 0.5) * 90,
        speed: 28 + Math.random() * 14,
      });
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xc8dceb,
      transparent: true,
      opacity: 0.22,
    });
    this.rainLines = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    this.dustMesh.visible = this.fxMesh.visible = this.enabled;
    this.rainLines.visible = this.enabled && this.rainEnabled;
    if (!this.enabled) this.clear();
  }

  clear() {
    for (const p of this.particles) p.active = false;
    for (const p of this.fxParticles) p.active = false;
    this.dustMesh.geometry.setDrawRange(0,0);
    this.fxMesh.geometry.setDrawRange(0,0);
  }

  configureForPlayground(config) {
    this.clear();
    this.isWet = Boolean(config.surface.wet);
    this.dustColor.set(config.surface.dustColor).lerp(new THREE.Color(0xffe0ac),this.isWet ? .18 : .28);
    if (config.atmosphere.isNight) this.dustColor.multiplyScalar(.42);
    this.dustOpacity = this.isWet ? .72 : .38;
    this.rainEnabled = Boolean(config.props.rain);
    this.rainLines.visible = this.enabled && this.rainEnabled;
  }

  spawnDust(x, y, z, vx, vy, vz, intensity = 1.0) {
    if (!this.enabled) return;
    const p = this.particles[this.cursor];
    this.cursor = (this.cursor + 1) % this.maxDust;
    p.active = true;
    p.age = 0;
    p.life = this.isWet ? 0.45 + Math.random() * 0.25 : 0.72 + Math.random() * 0.50;
    p.pos.set(x, y, z);
    p.vel.set(
      vx + (Math.random() - 0.5) * 1.6,
      vy + (this.isWet ? 2.4 : 0.9) + Math.random() * 1.2,
      vz + (Math.random() - 0.5) * 1.6
    );
    p.color.copy(this.dustColor).multiplyScalar(.84+.3*Math.random());
    p.scale0 = (this.isWet ? 0.09 : 0.38) * intensity;
    p.scale1 = (this.isWet ? .37 : 2.65) * intensity * (.75+.46*Math.random());
    p.rot = Math.random() * Math.PI * 2;
  }

  spawnFX(x, y, z, vx, vy, vz, hexColor, scale0 = 0.28, scale1 = 1.1, life = 0.45, gravity = 1.2) {
    if (!this.enabled) return;
    const idx = this.fxCursor;
    this.fxCursor = (this.fxCursor + 1) % this.maxFX;
    const p = this.fxParticles[idx];
    p.active = true;
    p.age = 0;
    p.life = life;
    p.pos.set(x, y, z);
    p.vel.set(vx, vy, vz);
    p.scale0 = scale0;
    p.scale1 = scale1;
    p.gravity = gravity;
    p.color.setHex(hexColor);
    p.rot = Math.random()*Math.PI*2;
  }

  spawnNitroFlame(x, y, z, vx, vy, vz) {
    const palette = [0xff4500, 0xff8800, 0xffd226, 0xff2200];
    const col = palette[Math.floor(Math.random() * palette.length)];
    this.spawnFX(
      x + (Math.random() - 0.5) * 0.35,
      y + (Math.random() - 0.5) * 0.2,
      z + (Math.random() - 0.5) * 0.35,
      vx + (Math.random() - 0.5) * 1.8,
      vy + 1.0 + Math.random() * 1.4,
      vz + (Math.random() - 0.5) * 1.8,
      col,
      0.32,
      1.15,
      0.34 + Math.random() * 0.18,
      1.8
    );
  }

  spawnLandingBurst(x, y, z) {
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const spd = 2.5 + Math.random() * 2.2;
      this.spawnDust(
        x + Math.cos(ang) * 0.9,
        y + 0.18,
        z + Math.sin(ang) * 0.9,
        Math.cos(ang) * spd,
        0.9 + Math.random() * 0.8,
        Math.sin(ang) * spd,
        1.35
      );
    }
  }

  /** Joyous Maharashtra Victory GULAL (गुलाल) Powder Cloud Explosion! */
  spawnGulalCelebration(x, y, z) {
    const gulalColors = [0xff1476, 0xff5e00, 0xff2654, 0xffb800, 0xe81cff, 0xff4fa3];
    for (let i = 0; i < 64; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.8 + Math.random() * 6.5;
      const col = gulalColors[i % gulalColors.length];
      this.spawnFX(
        x + (Math.random() - 0.5) * 4.5,
        y + 1.4 + Math.random() * 1.8,
        z + (Math.random() - 0.5) * 4.5,
        Math.cos(ang) * spd,
        3.5 + Math.random() * 5.2,
        Math.sin(ang) * spd,
        col,
        0.52,
        2.6,
        1.6 + Math.random() * 1.1,
        -2.2
      );
    }
  }

  /**
   * Continuous Grand Gulal Shower over ALL carts, bulls, jockeys & cheering trackside crowds!
   */
  spawnGrandGulalShower(centerPos, racers = []) {
    const gulalColors = [0xff1476, 0xff2654, 0xff6600, 0xffc400, 0xe81cff, 0xff4fa3];

    // Shower directly onto EVERY racer team (bulls, horses, jockeys, carts!)
    for (const r of racers) {
      if (!r || !r.root) continue;
      const p = r.root.position;
      for (let i = 0; i < 6; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.2 + Math.random() * 3.4;
        this.spawnFX(
          p.x + (Math.random() - 0.5) * 3.0,
          p.y + 1.6 + Math.random() * 2.2,
          p.z + (Math.random() - 0.5) * 3.0,
          Math.cos(ang) * spd,
          2.2 + Math.random() * 3.8,
          Math.sin(ang) * spd,
          gulalColors[Math.floor(Math.random() * gulalColors.length)],
          0.42,
          2.2,
          1.35 + Math.random() * 0.85,
          -2.1
        );
      }
    }

    // Also toss festive Gulal clouds from BOTH cheering village crowd flanks!
    if (centerPos) {
      for (let k = 0; k < 10; k++) {
        const side = k % 2 === 0 ? -1 : 1;
        const ox = centerPos.x + side * (7.5 + Math.random() * 5.5) + (Math.random() - 0.5) * 14;
        const oz = centerPos.z + (Math.random() - 0.5) * 18;
        this.spawnFX(
          ox,
          centerPos.y + 1.8 + Math.random() * 2.4,
          oz,
          -side * (1.5 + Math.random() * 3.2),
          3.8 + Math.random() * 3.6,
          (Math.random() - 0.5) * 3.0,
          gulalColors[Math.floor(Math.random() * gulalColors.length)],
          0.55,
          2.8,
          1.55 + Math.random() * 0.9,
          -2.0
        );
      }
    }
  }

  _advance(dt, pool, mesh, fx) {
    const {position,color,sizeAlphaSpin} = mesh.geometry.attributes;
    let n=0;
    for (const p of pool) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {p.active=false; continue;}
      const t = p.age/p.life;
      p.vel.y += dt * (fx ? p.gravity : this.isWet ? -12 : .54);
      p.vel.multiplyScalar(1 - dt*(fx ? 1.4 : 1.2));
      p.pos.addScaledVector(p.vel,dt);
      if (!fx && !this.isWet) p.pos.x += .48*dt;
      const size = THREE.MathUtils.lerp(p.scale0,p.scale1,Math.sqrt(t));
      const alpha = (fx ? .89 : this.dustOpacity) * (1-t)**1.45;
      position.setXYZ(n,p.pos.x,p.pos.y,p.pos.z);
      color.setXYZ(n,p.color.r,p.color.g,p.color.b);
      sizeAlphaSpin.setXYZ(n,size,alpha,p.rot+t*1.37);
      n++;
    }
    mesh.geometry.setDrawRange(0,n);
    if (n) position.needsUpdate = color.needsUpdate = sizeAlphaSpin.needsUpdate = true;
  }

  update(dt, focusPosition) {
    if (!this.enabled) return;
    this._advance(dt,this.particles,this.dustMesh,false);
    this._advance(dt,this.fxParticles,this.fxMesh,true);

    if (this.rainEnabled && focusPosition) {
      const attr = this.rainGeo.attributes.position;
      const arr = attr.array;
      for (let i = 0; i < this.rainCount; i++) {
        const s = this.rainSeeds[i];
        s.y -= s.speed * dt;
        s.x -= 4.5 * dt;
        if (s.y < -2) {
          s.y = 38 + Math.random() * 8;
          s.x = (Math.random() - 0.5) * 90;
          s.z = (Math.random() - 0.5) * 90;
        }
        const wx = focusPosition.x + s.x;
        const wy = focusPosition.y + s.y;
        const wz = focusPosition.z + s.z;
        const idx = i * 6;
        arr[idx] = wx;
        arr[idx + 1] = wy;
        arr[idx + 2] = wz;
        arr[idx + 3] = wx - 0.105;
        arr[idx + 4] = wy - 0.68;
        arr[idx + 5] = wz;
      }
      attr.needsUpdate = true;
    }
  }
}
