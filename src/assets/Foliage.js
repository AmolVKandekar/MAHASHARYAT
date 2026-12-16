import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Layered sprays of leaves on crossed, tilted planes. A shared cutout atlas
// gives the distant treeline a broken outline without modelling every leaf.
let crown, leaves;
function createAtlas() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  let state = 733;
  const rnd = () => (state = (1664525*state + 1013904223)>>>0)/4294967296;
  for (let k = 0; k < 136; k++) {
    const a = rnd()*6.283, r = Math.sqrt(rnd());
    const x = 256 + 206*r*Math.cos(a), y = 260 + 186*r*Math.sin(a);
    const tone = 0.34 + 0.45*(1-y/512) + rnd()*.26;
    ctx.strokeStyle = '#38331d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(252,380);
    ctx.quadraticCurveTo(x, y+65, x, y);
    ctx.stroke();
    for (let n=0;n<135;n++) {
      const t=rnd()*6.283, l=Math.sqrt(rnd());
      const dx=Math.cos(t)*l*52, dy=Math.sin(t)*l*43;
      const v = tone*(.63+rnd()*.54 - dy*.007);
      ctx.fillStyle='rgb('+Math.round(112*v)+','+Math.round(144*v)+','+Math.round(59*v)+')';
      ctx.beginPath();
      ctx.ellipse(x+dx,y+dy,4+rnd()*9,2+rnd()*3,t+.6*rnd(),0,Math.PI*2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function treeCrown() {
  if (!crown) {
    const planes = [];
    for (let i=0;i<3;i++) {
      const geo=new THREE.PlaneGeometry(5.8,5.15);
      geo.rotateX(i===1 ? -.48 : .22);
      geo.rotateY(i*Math.PI/3);
      planes.push(geo);
    }
    crown=mergeGeometries(planes);
    leaves=new THREE.MeshBasicMaterial({map:createAtlas(),side:THREE.DoubleSide,alphaTest:.39});
  }
  return {geometry:crown,material:leaves};
}

export function dressBanyan(root) {
  const remove=[];
  root.traverse(n=>{
    if (n.isMesh && n.material.name.startsWith('Banyan_Leaf')) remove.push(n);
    if (n.isMesh && n.material.name==='Banyan_Bark') n.material.color.set(0x604633);
  });
  remove.forEach(n=>n.removeFromParent());
  const { geometry,material } = treeCrown();
  const clusters = [];
  for (let i=0;i<8;i++) {
    const a=i*2.4, r=i<6?2.27:.62;
    const part=geometry.clone();
    part.scale(1.17,.91,1.17).rotateY(a).translate(Math.sin(a)*r,i<6?5.57+.35*Math.sin(a*3):7.1,Math.cos(a)*r);
    clusters.push(part);
  }
  const canopy = new THREE.Mesh(mergeGeometries(clusters),material);
  root.add(canopy);
}
