import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const stalls = [
  ['अमृततुल्य चहा', '#b22917', '#ffd34e'],
  ['उसाचा रस', '#12604b', '#bae347'],
  ['गरम वडापाव', '#df4815', '#ffd96a'],
  ['फुलांचे हार', '#9b1e5a', '#ffa723'],
];

// One shared sheet for the four shopfronts. The bottom strip is plain
// white so the rest of the stall can share the sign's material.
function shopSigns() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0,0,1024,1024);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  stalls.forEach(([name,base,accent], i) => {
    const y = i * 224;
    ctx.fillStyle = base;
    ctx.fillRect(0,y,1024,224);
    ctx.lineWidth = 9;
    ctx.strokeStyle = accent;
    ctx.strokeRect(13,y+13,998,198);
    ctx.fillStyle = '#fff7d5';
    ctx.font = 'bold 127px "Noto Sans Devanagari", "Nirmala UI", sans-serif';
    ctx.fillText(name,512,y+125,822);
    for (const x of [54,970]) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(x,y+112,18,0,Math.PI*2);
      ctx.fill();
    }
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Bake the canopy, lettering, merchandise and vendor into one reusable mesh.
function booth(index, people) {
  const [,base,accent] = stalls[index];
  const parts = [];
  function add(geo, tint, x,y,z, rx=0,ry=0,rz=0, sign=false) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const n = g.attributes.position.count;
    const colors = new Float32Array(n*3);
    const c = new THREE.Color(tint);
    const uv = g.attributes.uv;
    const coords = new Float32Array(n*2);
    for (let i=0;i<n;i++) {
      c.toArray(colors,i*3);
      coords[i*2] = sign ? .005 + uv.getX(i)*.99 : .5;
      coords[i*2+1] = sign ? 1-(index*224+4+(1-uv.getY(i))*216)/1024 : .055;
    }
    g.setAttribute('uv',new THREE.BufferAttribute(coords,2));
    if (!g.attributes.color) g.setAttribute('color',new THREE.BufferAttribute(colors,3));
    parts.push(g);
  }
  const box = (w,h,d,...params) => add(new THREE.BoxGeometry(w,h,d),...params);
  const pot = (r,h,...params) => add(new THREE.CylinderGeometry(r,r*.78,h,8),...params);
  const wood = 0x92502c;
  box(4.15,2.6,.08,wood,0,1.05,-.86);
  for (const x of [-2,2]) for (const z of [-.88,1.03]) box(.105,3.55,.105,wood,x,1.13,z);
  box(4.1,1.35,.69,base,0,.31,.84);
  box(4.32,.115,.86,0xffcf89,0,1,.82);
  box(4.12,.075,.035,accent,0,.75,1.2);
  for (let j=0;j<10;j++) {
    const color = j%2 ? base : 0xffedbd;
    const x = (j-4.5)*.47;
    box(.473,.085,2.93,color,x,2.94,.07,.13);
    box(.473,.27,.06,color,x,2.64,1.51);
  }
  box(4.09,.83,.09,base,0,2.15,1.1);
  add(new THREE.PlaneGeometry(4.08,.82),0xffffff,0,2.15,1.15,0,0,0,true);
  // Side lettering is visible to the approaching racers on both verges.
  for (const side of [-1,1]) {
    add(new THREE.PlaneGeometry(2.56,.55),0xffffff,side*2.06,2.32,.14,0,side*Math.PI/2,0,true);
  }
  for (const x of [-1.36,1.36]) {
    if (index===0) {
      pot(.235,.43,0xb8b4a4,x,1.28,.81);
      pot(.26,.045,0x61422e,x,1.52,.81);
      for (let i=0;i<4;i++) pot(.077,.16,0xe5d8bc,x-.36+i*.24,1.14,1.07);
    } else if (index===1) {
      pot(.24,.35,wood,x,1.23,.81);
      for (let k=-2;k<=2;k++) pot(.04,.94,k%2?0x96b735:0xcedd60,x+k*.088,1.61,.81,0,0,k*-.14);
    } else if (index===2) {
      box(.94,.092,.53,0xa8afb0,x,1.12,.85);
      for (let k=0;k<8;k++) add(new THREE.IcosahedronGeometry(.121),k%2 ? 0xffb447 : 0xffda8b,
        x+(k%4-1.5)*.214,1.25,.75+.21*Math.floor(k/4));
    } else {
      for (let k=0;k<3;k++) add(new THREE.TorusGeometry(.22,.061,4,12,Math.PI),
        k%2?0xffb107:0xff5c0c,x-.5+k*.5,1.76,1.22,0,0,Math.PI);
      pot(.29,.24,accent,x,1.18,.85);
    }
  }
  // Use the existing standing villager pose from the game's Blender crowd.
  const seller = people.getObjectByName('Villager_4_Anim');
  seller?.traverse(node => {
    if (!node.isMesh) return;
    const g = node.geometry.clone().applyMatrix4(node.matrixWorld);
    // Different cloth colours for each shop. Leave the skin and jewellery alone.
    const cloth = new THREE.Color([0x198d6b,0xd65438,0x246db2,0xb63e82][index]);
    const color = g.attributes.color;
    for (let i=0; i<(color?.count || 0); i++) {
      const green = color.getY(i);
      if (green > color.getX(i)*1.5 && green > color.getZ(i)*1.35) {
        color.setXYZ(i,cloth.r,cloth.g,cloth.b);
      }
    }
    g.computeBoundingBox();
    const center = g.boundingBox.getCenter(new THREE.Vector3());
    g.translate(-center.x,-g.boundingBox.min.y,-center.z);
    add(g,0xffffff,0,0,.04,0,index%2 ? .18 : -.17);
  });
  return mergeGeometries(parts);
}

export function placeShops(assets, config, track, sampleY, group, disposables, largeHeat) {
  const people = assets.models.get('trackside_crowd_far');
  people.updateMatrixWorld(true);
  const map = shopSigns();
  const material = new THREE.MeshLambertMaterial({map,vertexColors:true,side:THREE.DoubleSide});
  const models = stalls.map((_,i)=>booth(i,people));
  disposables.push(map, material, ...models);

  const oneSide = ['river','ocean'].includes(config.props.waterType);
  const gaps = new Map([
    ['spectator_mandap',11], ['marathi_band',5.5], ['banyan_tree',4.5],
    ['coconut_palm',3.2], ['floodlight_tower',4.5], ['village_temple',8],
  ]);
  const spaces = group.children.filter(c=>gaps.has(c.userData.assetKey))
    .map(c=>({point:c.position,radius:gaps.get(c.userData.assetKey)}));
  const n = Math.max(6,Math.round(track.raceLength/(largeHeat ? 44 : 61)));
  let placed = 0;
  for (let i=0;i<=n;i++) {
    const center = track.startDist + 19 + (track.raceLength-38)*i/n;
    const side = oneSide || i%2 ? -1 : 1;
    // Move along the shoulder to find room beside tents and band troupes.
    for (const step of [0,8,-8,16,-16]) {
      const d = center+step;
      if (d < track.startDist+7 || d > track.finishDist-7) continue;
      const pair = [-2.48,2.48].map(offset=>track.getWorldTransform(d+offset,side*(track.halfWidth+5.58)));
      if (!pair.every(({position:p})=> {
        const roadHeight = p.y;
        p.y = sampleY(p.x,p.z);
        return Math.abs(p.y-roadHeight) < 2.5 && spaces.every(({point:q,radius})=>(p.x-q.x)**2+(p.z-q.z)**2>radius*radius);
      })) continue;
      for (const {position,yaw} of pair) {
        const k = (placed+config.index-1)%models.length;
        const shop = new THREE.Mesh(models[k],material);
        shop.name = stalls[k][0];
        shop.userData.roadside = true;
        shop.userData.shop = true;
        shop.position.copy(position);
        shop.rotation.y = yaw + side * Math.PI/2;
        group.add(shop);
        spaces.push({point:shop.position,radius:5});
        placed++;
      }
      break;
    }
  }
}
