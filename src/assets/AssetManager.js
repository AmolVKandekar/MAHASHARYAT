import { dressBanyan } from './Foliage.js';
import { batchModel } from './SurfaceDetail.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const MODEL_MANIFEST = {
  khillar_bull_rival: './models/khillar_bull_rival.glb',
  marwari_horse_rival: './models/marwari_horse_rival.glb',
  chhakda_cart_rival: './models/chhakda_cart_rival.glb',
  khillar_bull: './models/khillar_bull.glb',
  marwari_horse: './models/marwari_horse.glb',
  chhakda_cart: './models/chhakda_cart.glb',
  start_gate: './models/start_gate.glb',
  finish_arch: './models/finish_arch.glb',
  spectator_mandap: './models/spectator_mandap.glb',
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
        if (!key.endsWith('_rival') && !['khillar_bull','marwari_horse','chhakda_cart','banyan_tree','floodlight_tower'].includes(key)) {
          batchModel(root);
        }
        this.models.set(key, root);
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
