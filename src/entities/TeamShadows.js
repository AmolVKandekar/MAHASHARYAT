import * as THREE from 'three';

// Project soft silhouettes onto the road with one draw per team. This path
// skips the second scene render on the balanced mobile preset.
let penumbra;
function shadowMap() {
  if (penumbra) return penumbra;
  const data = new Uint8Array(64*64*4);
  for (let i=0;i<4096;i++) {
    const radius = Math.hypot(i%64-31.5, (i>>6)-31.5)/32;
    const alpha = 1-THREE.MathUtils.smoothstep(radius,.31,.99);
    data.set([255,255,255,Math.round(255*alpha)],i*4);
  }
  penumbra = new THREE.DataTexture(data,64,64);
  penumbra.magFilter = penumbra.minFilter = THREE.LinearFilter;
  penumbra.needsUpdate = true;
  return penumbra;
}

export function mobileShadows(racer, config) {
  const [sx,sy,sz] = config.atmosphere.sunPos;
  const divisor = Math.max(1, sy, Math.hypot(sx,sz)*.88);
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry().rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({map:shadowMap(), color:0x241317, transparent:true,
      depthWrite:false, opacity:config.props.rain ? .125 : .27, polygonOffset:true,polygonOffsetFactor:-1}), 22);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.renderOrder = 2;
  racer.root.add(mesh);
  const stamp = new THREE.Object3D();
  const foot = new THREE.Vector3();
  const sides = [-1,1];
  let dx, dz, index;
  function ellipse(x,z,h,w,l,angle=0) {
    stamp.position.set(x+dx*(h+racer.jumpY),0,z+dz*(h+racer.jumpY));
    stamp.rotation.y=angle;
    stamp.scale.set(w,1,l);
    stamp.updateMatrix();
    mesh.setMatrixAt(index++,stamp.matrix);
  }
  return {
    update() {
      const {x,y,z} = racer.root.rotation;
      dx = (-sx*Math.cos(y)+sz*Math.sin(y))/divisor;
      dz = (-sx*Math.sin(y)-sz*Math.cos(y))/divisor;
      index=0;
      mesh.quaternion.copy(racer.root.quaternion).invert();
      stamp.rotation.set(x-racer.jumpPitch,y,0,'YXZ');
      mesh.quaternion.multiply(stamp.quaternion);
      stamp.rotation.set(0,0,0);
      mesh.position.set(0,.017-racer.jumpY,0);
      ellipse(0,-1.34,.61,2.08,1.94);
      ellipse(0,.07,.78,2.15,.39);
      for (const s of sides) ellipse(s*.87,-1.35,.44,.53,1.6);
      if (racer.jockey?.visible) {
        ellipse(0,-1.38,1.23,.95,1.13);
        ellipse(0,-1.21,2.1,.74,.74);
      }
      for (const rig of [racer.leftRig,racer.rightRig]) {
        if (!rig.model.visible) continue;
        const pos=rig.model.position;
        ellipse(pos.x,pos.z,1.04+pos.y,1.29,2.59);
        ellipse(pos.x,pos.z+.79,1.32+pos.y,.95,1.32);
        ellipse(pos.x,pos.z+1.18,1.43+pos.y,.72,.91);
        for (const {upper,lower,hoof} of rig.legs) {
          foot.copy(hoof.position).applyQuaternion(lower.quaternion).add(lower.position)
              .applyQuaternion(upper.quaternion).add(upper.position).add(pos);
          const vx = pos.x+upper.position.x+dx*.97-foot.x;
          const vz = pos.z+upper.position.z+dz*.97-foot.z;
          ellipse(foot.x+vx*.5-dx*.485,foot.z+vz*.5-dz*.485,.485,.29,Math.hypot(vx,vz)+.46,Math.atan2(vx,vz));
        }
      }
      mesh.count=index;
      mesh.instanceMatrix.needsUpdate=true;
    },
    dispose() { mesh.removeFromParent(); mesh.dispose(); mesh.material.dispose(); mesh.geometry.dispose(); },
  };
}
