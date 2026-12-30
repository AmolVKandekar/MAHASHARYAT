import * as THREE from 'three';

const TAU = Math.PI * 2;
const { clamp, smoothstep } = THREE.MathUtils;

export function animalRig(model, horse) {
  const legs = ['FL','FR','BL','BR'].map((id, i) => {
    const upper = model.getObjectByName('Leg_' + id);
    const lower = model.getObjectByName('Shin_' + id);
    const hoof = model.getObjectByName('Hoof_' + id);
    return {
      upper, lower, hoof, front: i < 2,
      a: lower.position.length(), b: hoof.position.length(),
      topAngle: Math.atan2(lower.position.z, -lower.position.y),
      bottomAngle: Math.atan2(hoof.position.z, -hoof.position.y),
      walkPhase: [0, .5, .25, .75][i],
      phase: (horse ? [0,.128,.49,.648] : [0,.175,.515,.709])[i],
    };
  });
  return { model, horse, legs, torso:model.getObjectByName('Body_Torso'), head:model.getObjectByName('Head_Pivot'),
    tail:model.getObjectByName('Tail_Pivot'), cycle:0, bit:new THREE.Vector3() };
}

export function animateAnimal(rig, speed, dt, time, offset, airborne, celebrating, turn = 0, jump = 0, vertical = 0, drawPose = true) {
  const { horse, model, legs, head, tail } = rig;
  const movement = smoothstep(speed, .02, .98);
  const gallop = smoothstep(speed, 2.2, 8);
  const stride = THREE.MathUtils.lerp(1.38 + speed*.23,
    (horse ? 2.2 : 1.96) + speed * (horse ? .242 : .226), gallop);
  rig.cycle = (rig.cycle + speed * dt / stride) % 1;
  if (!drawPose) return;
  model.userData.blink?.(Math.max(0, 1 - Math.abs((time + offset * 21) % 5.45 - 1.38)*9));
  const cycle = rig.cycle + offset;
  const swing = Math.sin(cycle*TAU);
  const idle = Math.sin(time*1.9 + offset*17);
  const run = clamp(speed/15, 0, 1);
  const tuck = airborne ? smoothstep(jump, 0, .52) : 0;
  const shift = -movement*(1-tuck)*(.062+run*.034+swing*.038);
  model.position.y = shift;
  // The rib cage expands at rest and rolls into a turn as the hooves alternate.
  if (rig.torso) {
    rig.torso.scale.x = 1 + idle*.009*(1-run);
    rig.torso.rotation.z = turn*.041 + swing*.014*movement;
    rig.torso.rotation.x = .018*Math.cos(cycle*TAU)*run;
  }
  head.rotation.x = idle*.042 + movement*(.042 + swing*.084) - tuck*(.12+vertical*.009);
  head.rotation.y = Math.sin(time*1.28+offset*24)*.052*(1-run) - turn*.135;
  head.rotation.z = .024*swing*movement + turn*.047;
  tail.rotation.x = .12 + run*.54 + .088*Math.cos(cycle*TAU*2);
  tail.rotation.z = .18*Math.sin(time*3.9+offset*12) - turn*.16;
  for (const leg of legs) {
    const { upper, lower, hoof, front, a, b } = leg;
    // The planted interval sweeps back by exactly the distance travelled.
    const reach = THREE.MathUtils.lerp(.375, Math.min(.44,.22+speed*.0125), gallop);
    const stance = 2*reach/stride;
    const t = (cycle + THREE.MathUtils.lerp(leg.walkPhase,leg.phase,gallop)) % 1;
    const flight = clamp((t-stance)/(1-stance),0,1);
    const swingLift = Math.sin(flight*Math.PI);
    let z = movement * (t < stance ? reach - t*stride : -reach*Math.cos(flight*Math.PI));
    let lift = swingLift*swingLift*movement*(.128+run*(front ? .32 : .28));
    if (airborne) {
      const descent = smoothstep(-vertical,0,7.5);
      z = THREE.MathUtils.lerp(z,front ? .19+.21*descent : -.32+.29*descent, tuck);
      lift = THREE.MathUtils.lerp(lift,front ? .47-.31*descent : .29+.052*descent,tuck);
    } else if (celebrating && front) {
      lift += .18*Math.max(0, Math.sin(time*7.2 + TAU*leg.phase*3));
      z += lift*.62;
    }
    const down = upper.position.y + shift - .095 - lift;
    const d = clamp(Math.hypot(z,down), Math.abs(a-b)+.001, a+b-.00001);
    const bend = (front ? 1 : -1)*Math.acos(clamp((a*a+b*b-d*d)/(2*a*b),-1,1));
    const angle = Math.atan2(z,down);
    const top = angle + (front ? 1 : -1)*Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1));
    const bottom = top + bend - (front ? Math.PI : -Math.PI);
    upper.rotation.x = leg.topAngle - top;
    lower.rotation.x = leg.bottomAngle - bottom - upper.rotation.x;
    hoof.rotation.x = -(lower.rotation.x+upper.rotation.x) + lift * (front ? .88 : .47);
  }
  rig.bit.set(Math.sign(model.position.x)*.131,horse ? -.273 : -.114,horse ? .482 : .448)
    .applyQuaternion(head.quaternion).add(head.position).add(model.position);
}

// A soft occlusion field still anchors the team when sun shadows are disabled.
let contactMap;
export function groundContact() {
  if (!contactMap) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 256;
    const ctx = c.getContext('2d');
    const spot = (x, y, w, h, opacity) => {
      ctx.save();
      ctx.translate(x, y); ctx.scale(w,h);
      const g = ctx.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'rgba(255,255,255,'+opacity+')');
      g.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    };
    spot(64,182,58,53,.61);
    for (const side of [-1,1]) {
      spot(64+side*21,88,33,74,.66);
      spot(64+side*31,184,7,18,.89);
      for (const z of [65,114]) spot(64+side*21,z,17,14,.38);
    }
    contactMap = new THREE.CanvasTexture(c);
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.55,5.6).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({map:contactMap, color:0x291615, transparent:true,
      depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1}));
  mesh.renderOrder = 1;
  return mesh;
}

export function makeReins() {
  const geo = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(2*17*6*3),3)
    .setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',positions);
  const idx=[];
  for(let side=0;side<2;side++) for(let j=0;j<16;j++) for(let k=0;k<6;k++) {
    const a=(side*17+j)*6;
    const b=a+k,c=a+(k+1)%6;
    idx.push(b,c,b+6,c,c+6,b+6);
  }
  geo.setIndex(idx);
  const reins = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color:0x4a2315,side:THREE.DoubleSide}));
  reins.frustumCulled = false;
  return reins;
}

const hand = new THREE.Vector3();
const reinCurve = Array.from({length:17}, (_,j) => Math.sin(Math.PI*j/16));
const reinWobble = Array.from({length:17}, (_,j) => .018*Math.sin(TAU*j/16));
const reinCross = Array.from({length:6}, (_,k) => ({
  x:.0055*Math.cos(k*TAU/6), y:.006*Math.sin(k*TAU/6),
}));
export function updateReins(racer) {
  const { grip, jockey, cart, reins, leftRig, rightRig } = racer;
  if (!grip) return;
  hand.copy(grip.position).applyQuaternion(jockey.quaternion).add(jockey.position).add(cart.position);
  const pos = reins.geometry.attributes.position;
  for (let side=0; side<2; side++) {
    const bit = side===0 ? leftRig.bit : rightRig.bit;
    const sign=side===0?1:-1;
    for (let j=0;j<=16;j++) {
      const t=j/16;
      const curve=reinCurve[j];
      const x=hand.x+(bit.x-hand.x)*t + sign*(.29*curve+reinWobble[j]);
      const y=hand.y+(bit.y-hand.y)*t - (.092-racer.speed*.0021)*curve;
      const z=hand.z+(bit.z-hand.z)*t;
      for (let k=0;k<6;k++) {
        pos.setXYZ((side*17+j)*6+k,x+reinCross[k].x,y+reinCross[k].y,z);
      }
    }
  }
  pos.needsUpdate = true;
}
