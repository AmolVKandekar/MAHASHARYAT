import * as THREE from 'three';
import { batchModel } from '../assets/SurfaceDetail.js';

const { clamp, smoothstep } = THREE.MathUtils;

// Advance the walk by the distance actually covered after collision handling.
export function createFarmer(assets, pheta, vest, close = true) {
  const root = assets.clone('farmer', true);
  assets.tintMaterials(root, { Jockey_Accent:pheta, Jockey_Vest:vest });
  batchModel(root, close);
  const joint = key => root.getObjectByName('Walk_' + key);
  const torso = joint('Torso');
  const legs = ['L','R'].map(side => ({
    hip: joint('Hip_'+side), knee:joint('Knee_'+side),
    foot:joint('Ankle_'+side), arm:joint('Shoulder_'+side),
  }));
  const body = torso.parent;
  let phase = 0, effort = 0, reach = 0, time = 0;
  function update(dt, distance, action = 0, leading = false) {
    time += dt;
    const speed = dt > 0 ? distance/dt : 0;
    const run = smoothstep(speed, 2.1, 5.1);
    const stride = 1.38 + run * 1.08;
    const moving = smoothstep(speed, .02, .65);
    effort += (moving-effort)*(1-Math.exp(-dt*16));
    reach += (action-reach)*(1-Math.exp(-dt*10));
    phase = (phase + distance/stride) % 1;
    const wave = Math.sin(phase*Math.PI*2);
    const drop = (.035 + .046*wave*wave)*effort + .06*reach;
    body.position.y = -drop;
    torso.rotation.set(.018 + run*.13 + reach*.32 + .012*Math.sin(time*2), wave*.095*effort, .034*wave*effort);
    root.userData.blink?.(Math.max(0,1-Math.abs(time%4.6-1.2)*10));
    for (let i=0; i<2; ++i) {
      const {hip,knee,foot,arm} = legs[i];
      const cycle = (phase + .5*i) % 1;
      const contact = .48 - .17*run;
      const swing = clamp((cycle-contact)/(1-contact),0,1);
      const lift = Math.sin(swing*Math.PI)**2 * effort;
      const z = effort*stride*(cycle < contact ? contact/2-cycle : -contact*.5*Math.cos(swing*Math.PI));
      const y = .815-drop-lift*(.135+run*.18);
      const a=.42, b=.395;
      const d = clamp(Math.hypot(y,z), .1, a+b-.0001);
      const bend = Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1));
      const angle = -Math.atan2(z,y) - Math.atan2(b*Math.sin(bend),a+b*Math.cos(bend));
      hip.rotation.x = angle+.048;
      knee.rotation.x = bend-.099;
      foot.rotation.x = -angle-bend + lift*.28;
      arm.rotation.x = leading && i===0 ? -1.02 : (i ? -1 : 1)*effort*(.34+.26*run)*Math.cos(phase*Math.PI*2) - reach*.91;
      arm.rotation.z = (i ? -1 : 1)*(.065+.033*Math.sin(time*1.7));
    }
  }
  update(0,0);
  return {root, update, hand: joint('Palm_L')};
}
