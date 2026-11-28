import * as THREE from 'three';
export { nearCameraDiscard } from './assets.js';

// Small helper textures from the three.js repository (MIT) via jsDelivr:
// water normals, lens flare sprites, the cloud noise and a particle disc.
export const ASSET_BASE = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/';

const loader = new THREE.TextureLoader();
const cache = new Map();

export function loadTexture(path, { repeat = 1, srgb = false, anisotropy = 8 } = {}) {
  const key = `${path}|${repeat}|${srgb}`;
  if (cache.has(key)) return cache.get(key);
  const tex = loader.load(ASSET_BASE + path);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = anisotropy;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}
