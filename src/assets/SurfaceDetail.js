import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// These are tiled in model space, so grain travels with each moving limb.
function grain(kind) {
  const w = 256, data = new Uint8Array(w * w * 4);
  let seed = 168;
  const rand = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  const field = Float32Array.from({length: w * w}, rand);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const i = y*w+x;
    let value;
    if (kind === 'wood') {
      const band = y * Math.PI/4 + 1.6 * Math.sin(x * Math.PI/128) + 0.7 * Math.cos(y * Math.PI/32);
      value = 203 + 28 * Math.sin(band) + 17 * field[i];
    } else if (kind === 'cloth') {
      value = 191 + 39 * ((x+y)%2) + 24 * field[i];
    } else {
      const k = (y + Math.round(3 * Math.sin(x * Math.PI / 64))) & 255;
      const p = k*w+x;
      value = 207 + 18*field[p] + 12*field[k*w+((x+1)&255)] + 16*field[k*w+((x+2)&255)];
    }
    data.set([value,value,value,255],i*4);
  }
  const t = new THREE.DataTexture(data,w,w);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

const maps = {};
function surface(name, racer) {
  if (!racer) return 'static';
  if (/Iris|Pupil|_Eye$|Sclera|Highlight/.test(name)) return 'eye';
  if (/Brass|Gold|Iron/.test(name)) return 'polished';
  if (/Skin|Lips|Crease|Snout|Lid|Ear/.test(name)) return 'skin';
  if (/Wood/.test(name)) return 'wood';
  if (/Saffron|FestivalRed|Jockey_|H_Lower|H_Shirt|Saddle/.test(name)) return 'cloth';
  return 'coat';
}

// One batch per surface per pivot. Keep the original animation hierarchy and
// bake the selected inventory palette before removing Blender material slots.
export function batchModel(root, racer = false) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const parents = new Set();
  root.traverse(node => { if (node.isMesh) parents.add(node.parent); });
  const materials = new Map();
  for (const parent of parents) {
    const buckets = new Map();
    for (const source of parent.children.slice()) {
      if (!source.isMesh || source.children.length || source.material.map) continue;
      const name = source.material.name;
      const type = surface(name, racer);
      if (!buckets.has(type)) buckets.set(type, []);
      const geo = source.geometry.clone();
      const ambient = geo.attributes.color;
      const local = new THREE.Matrix4().multiplyMatrices(inverse,source.matrixWorld);
      for (const attr of Object.keys(geo.attributes)) {
        if (attr !== 'position' && attr !== 'normal') geo.deleteAttribute(attr);
      }
      const count = geo.attributes.position.count;
      const colors = new Float32Array(count*3);
      const uv = new Float32Array(count*2);
      const base = source.material.color;
      const p = new THREE.Vector3();
      const animal = name === 'Bull_Coat' || name === 'Horse_Coat';
      for (let i = 0; i < count; i++) {
        p.fromBufferAttribute(geo.attributes.position, i).applyMatrix4(local);
        const {x,y,z} = p;
        // Warm dust at ground level, darker neck and joint creases.
        let light = 0.75 + 0.25 * THREE.MathUtils.smoothstep(y,0,1.4);
        if (animal) {
          const collar = Math.exp(-13*(z-.61)**2);
          light *= .90 - .33*collar + .077*Math.sin(z*17 + y*5) + .045*Math.sin(33*y+15*x);
        } else if (!racer) light *= .84 + .10*Math.sin(5*x + 8*z + y*3);
        if (ambient) light *= ambient.getX(i);
        if (type==='eye') light = name==='Eye_Highlight' ? 3.5 : 1.08;
        const dust = animal ? .34*(1-THREE.MathUtils.smoothstep(y,.11,.6)) : 0;
        colors[3*i] = base.r * light;
        colors[3*i+1] = base.g * light * (1 - dust*.6);
        colors[3*i+2] = base.b * light * (1 - dust);
        const scale = type==='skin' ? 6.4 : type==='cloth' ? 4.2 : 2.4;
        uv[2*i] = (z+.77*x) * (type==='wood'? .8:scale);
        uv[2*i+1] = (y+.29*x) * scale;
      }
      geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
      geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
      geo.applyMatrix4(source.matrix);
      buckets.get(type).push(geo);
      parent.remove(source);
    }
    for (const [type, parts] of buckets) {
      const geometry = parts.length===1 ? parts[0] : mergeGeometries(parts,false);
      if (!materials.has(type)) {
        const params = { vertexColors:true, side:THREE.DoubleSide };
        if (racer) {
          const polished = type==='polished';
          if (!polished && type!=='eye') {
            params.map = maps[type] ??= grain(type);
            if (type==='skin' || type==='coat') {
              params.bumpMap = params.map;
              params.bumpScale = type==='skin' ? .19 : .25;
            }
          }
          params.roughness = type==='eye' ? .16 : polished ? .33 : type==='cloth' ? .94 : type==='skin' ? .56 : .74;
          params.metalness = polished ? .47 : 0;
        }
        const mat = racer ? new THREE.MeshStandardMaterial(params) : new THREE.MeshLambertMaterial(params);
        mat.name = type;
        materials.set(type, mat);
      }
      const mesh = new THREE.Mesh(geometry,materials.get(type));
      mesh.castShadow = racer || !/crowd|mandap|band/i.test(root.userData.assetKey);
      mesh.receiveShadow = racer;
      mesh.userData.batched = true;
      if (type==='eye') {
        // glTF may store a whole character under a rotated Blender object.
        // Blink in its local up direction, not along that object's Y axis.
        const toModel = new THREE.Matrix4().multiplyMatrices(inverse,parent.matrixWorld);
        const fromModel = toModel.clone().invert();
        const attr = geometry.attributes.position;
        const v = new THREE.Vector3(), rest = attr.array.slice();
        const delta = new Float32Array(rest.length);
        let lo=Infinity, hi=-Infinity;
        for (let i=0;i<attr.count;i++) {
          v.fromBufferAttribute(attr,i).applyMatrix4(toModel);
          lo=Math.min(lo,v.y); hi=Math.max(hi,v.y);
        }
        for (let i=0;i<attr.count;i++) {
          v.fromBufferAttribute(attr,i).applyMatrix4(toModel);
          v.y=(lo+hi)*.5;
          v.applyMatrix4(fromModel);
          delta[3*i]=v.x-rest[3*i]; delta[3*i+1]=v.y-rest[3*i+1]; delta[3*i+2]=v.z-rest[3*i+2];
        }
        let last=0;
        root.userData.blink = amount=>{
          if (amount===last) return;
          for(let i=0;i<rest.length;i++) attr.array[i]=rest[i]+delta[i]*amount;
          attr.needsUpdate=true;
          last=amount;
        };
      }
      parent.add(mesh);
    }
  }
}
