import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dressBanyan } from './Foliage.js';
import { batchModel } from './SurfaceDetail.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const MODEL_MANIFEST = {
  farmer: './models/farmer.glb',
  khillar_bull_race_rival: './models/khillar_bull_race_rival.glb',
  marwari_horse_race_rival: './models/marwari_horse_race_rival.glb',
  chhakda_cart_race_rival: './models/chhakda_cart_race_rival.glb',
  khillar_bull_rival: './models/khillar_bull_rival.glb',
  marwari_horse_rival: './models/marwari_horse_rival.glb',
  chhakda_cart_rival: './models/chhakda_cart_rival.glb',
  khillar_bull: './models/khillar_bull.glb',
  marwari_horse: './models/marwari_horse.glb',
  chhakda_cart: './models/chhakda_cart.glb',
  start_gate: './models/start_gate.glb',
  finish_arch: './models/finish_arch.glb',
  spectator_mandap: './models/spectator_mandap.glb',
  trackside_crowd_distant: './models/trackside_crowd_distant.glb',
  marathi_band_distant: './models/marathi_band_distant.glb',
  spectator_mandap_distant: './models/spectator_mandap_distant.glb',
  trackside_crowd_far: './models/trackside_crowd_far.glb',
  marathi_band_far: './models/marathi_band_far.glb',
  spectator_mandap_far: './models/spectator_mandap_far.glb',
  trackside_crowd: './models/trackside_crowd.glb',
  marathi_band: './models/marathi_band.glb',
  village_temple: './models/village_temple.glb',
  banyan_tree: './models/banyan_tree.glb',
  coconut_palm: './models/coconut_palm.glb',
  floodlight_tower: './models/floodlight_tower.glb',
  fort_bastion: './models/fort_bastion.glb',
};

const DOUBLE_SIDED_KEYWORDS = ['Flag', 'WaveFlag', 'Dhwaj', 'Frond', 'Valance', 'BackDrape'];

// Distant spectators are too small for limb motion. Bake their poses into
// one shared vertex-coloured batch per group, keeping the nearer rigs intact.
function distantBatch(root) {
  root.updateMatrixWorld(true);
  const parts = [];
  let material;
  root.traverse(node => {
    if (!node.isMesh) return;
    material = node.material;
    parts.push(node.geometry.applyMatrix4(node.matrixWorld));
  });
  const group = new THREE.Group();
  group.userData.assetKey = root.userData.assetKey;
  group.add(new THREE.Mesh(mergeGeometries(parts), material));
  return group;
}

export class AssetManager {
  constructor() {
    this.loader = new GLTFLoader();
    this.models = new Map();
  }

  async loadAll(onProgress) {
    const entries = Object.entries(MODEL_MANIFEST);
    let loaded = 0;

    await Promise.all(
      entries.map(async ([key, url]) => {
        const gltf = await this.loader.loadAsync(url);
        const root = gltf.scene;
        root.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            const isThin = DOUBLE_SIDED_KEYWORDS.some((kw) => child.name.includes(kw));
            if (isThin && child.material) {
              child.material.side = THREE.DoubleSide;
            }
          }
        });
        root.userData.assetKey = key;
        if (key === 'banyan_tree') dressBanyan(root);
        if (!key.endsWith('_rival') && !['farmer','khillar_bull','marwari_horse','chhakda_cart','banyan_tree','floodlight_tower'].includes(key)) {
          batchModel(root);
        }
        this.models.set(key, key.endsWith('_distant') ? distantBatch(root) : root);
        loaded += 1;
        if (onProgress) onProgress(loaded / entries.length, key);
      })
    );
  }

  clone(key, cloneMaterials = false) {
    const base = this.models.get(key);
    if (!base) {
      throw new Error(`AssetManager: model '${key}' not loaded`);
    }
    const copy = base.clone(true);
    const distant = this.models.get(key + '_far');
    if (distant) {
      const lod = new THREE.LOD();
      lod.userData.assetKey = key;
      lod.addLevel(copy, 0);
      lod.addLevel(distant.clone(true), key === 'spectator_mandap' ? 14 : 17, .12);
      const far = this.models.get(key + '_distant');
      if (far) lod.addLevel(far.clone(true), key === 'spectator_mandap' ? 56 : 38, .1);
      return lod;
    }
    if (cloneMaterials) {
      const matCache = new Map();
      copy.traverse((child) => {
        if (child.isMesh && child.material) {
          if (!matCache.has(child.material)) {
            matCache.set(child.material, child.material.clone());
          }
          child.material = matCache.get(child.material);
        }
      });
    }
    return copy;
  }

  tintMaterials(root, materialColorMap) {
    root.traverse((child) => {
      if (child.isMesh && child.material && child.material.name) {
        for (const [prefix, hex] of Object.entries(materialColorMap)) {
          if (child.material.name.startsWith(prefix)) {
            child.material.color.set(hex);
          }
        }
      }
    });
  }
}
