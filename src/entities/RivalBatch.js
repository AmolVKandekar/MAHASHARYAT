import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Rivals share a vertex-coloured finish across the whole team.
export function batchRival(root) {
  const meshes = [];
  root.traverse(node => {
    if (node.isMesh && node.userData.batched) meshes.push(node);
  });
  if (meshes.some(m => !m.material.isMeshLambertMaterial)) return;
  return batchParts(root, meshes);
}

// The player keeps separate materials for hair, tack, cloth and polished
// metal. Keep blinking eyes independent, and batch only like surfaces.
export function batchAnimal(root) {
  const byMaterial = new Map();
  root.traverse(node => {
    if (!node.userData.batched || node.material.name === 'eye') return;
    if (!byMaterial.has(node.material)) byMaterial.set(node.material,[]);
    byMaterial.get(node.material).push(node);
  });
  for (const parts of byMaterial.values()) {
    if (parts.length >= 3) batchParts(root,parts);
  }
}

// Vertices follow exactly one rigid joint. Limit uniform usage to leave
// room for the engine's lighting, camera and texture transforms.
function batchParts(root, meshes) {
  if (!meshes.length || meshes.length > 44) return;
  const joints = meshes.map(mesh => mesh.parent);
  const poses = joints.map(() => new THREE.Matrix4());
  const inverse = new THREE.Matrix4();
  const parts = meshes.map((mesh, i) => {
    const geometry = mesh.geometry;
    const ids = new Uint8Array(geometry.attributes.position.count).fill(i);
    geometry.setAttribute('jointId',new THREE.BufferAttribute(ids,1));
    return geometry;
  });
  const geometry = mergeGeometries(parts);
  if (!geometry) return;
  const material = meshes[0].material;
  const batch = new THREE.Mesh(geometry,material);
  batch.name = 'Articulated ' + material.name;
  batch.userData.batched = true;
  // The geometry starts in local joint space. Bound the cart, driver and
  // stretched legs across the entire stride, including the raised finish pose.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,1,0),4.5);
  material.customProgramCacheKey = () => 'rigid-' + poses.length;
  material.onBeforeCompile = shader => {
    shader.uniforms.teamParts = {value:poses};
    shader.vertexShader = `attribute float jointId;
      uniform mat4 teamParts[${poses.length}];\n` + shader.vertexShader
      .replace('#include <beginnormal_vertex>', `
        #include <beginnormal_vertex>
        mat4 partPose = teamParts[int(jointId)];
        objectNormal = mat3(partPose) * objectNormal;
      `)
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        transformed = (partPose * vec4(transformed, 1.)).xyz;
      `);
  };
  batch.onBeforeRender = () => {
    inverse.copy(root.matrixWorld).invert();
    for (let i = 0; i < poses.length; ++i) poses[i].multiplyMatrices(inverse, joints[i].matrixWorld);
  };
  for (const mesh of meshes) {
    mesh.removeFromParent();
    mesh.geometry.dispose();
  }
  for (const mat of new Set(meshes.map(m=>m.material))) if (mat !== material) mat.dispose();
  root.add(batch);
  return batch;
}
