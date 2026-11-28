import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Photoscanned CC0 assets from Poly Haven (https://polyhaven.com, CC0 1.0),
 * streamed at runtime from their CDN at 1k resolution. Nothing is bundled.
 *
 * - loadModel(id)      -> cached glTF scene template
 * - loadPBR(id, opts)  -> MeshStandardMaterial with diffuse / normal / roughness maps
 * - InstancedModel     -> draws one scanned model many times (one InstancedMesh per sub-mesh)
 * - progress           -> loading counters for the start screen
 */
export const PH_BASE = 'https://dl.polyhaven.org/file/ph-assets/';
export const PH_API = 'https://api.polyhaven.com/files/';

export const progress = { total: 0, done: 0, listeners: [], failed: [] };
function tick(ok, id) {
  progress.done++;
  if (!ok) progress.failed.push(id);
  for (const fn of progress.listeners) fn(progress);
}

// Poly Haven glTF files reference "textures/x.jpg" and "x.bin" relatively, but
// the files actually live under Models/jpg/<res>/ and Models/gltf/8k/. The API
// lists the real URL for each relative name, so route every request through it.
const fileMap = new Map();
const manager = new THREE.LoadingManager();
manager.setURLModifier((url) => {
  const name = url.split('/').slice(-2).join('/');       // "textures/x.jpg" or "<id>/x.bin"
  const base = url.split('/').pop();
  return fileMap.get(name) || fileMap.get(base) || url;
});
const gltfLoader = new GLTFLoader(manager);
const texLoader = new THREE.TextureLoader();
texLoader.setCrossOrigin('anonymous');
const modelCache = new Map();
const matCache = new Map();

export function modelUrl(id, res = '1k') {
  return `${PH_BASE}Models/gltf/${res}/${id}/${id}_${res}.gltf`;
}

/** Load a scanned model once; returns the glTF scene (treat as a template). */
export function loadModel(id, res = '1k') {
  if (modelCache.has(id)) return modelCache.get(id);
  progress.total++;
  const p = new Promise(async (resolve) => {
    let url = modelUrl(id, res);
    try {
      const info = await (await fetch(PH_API + id)).json();
      const entry = info.gltf?.[res]?.gltf;
      if (entry) {
        url = entry.url;
        for (const [rel, f] of Object.entries(entry.include || {})) {
          fileMap.set(rel, f.url);
          fileMap.set(rel.split('/').pop(), f.url);
        }
      }
    } catch (e) { console.warn('Asset index failed for', id, e); }
    gltfLoader.load(url, (gltf) => {
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          fixMaterial(o.material);
        }
      });
      tick(true, id);
      resolve(gltf.scene);
    }, undefined, (err) => {
      console.warn('Model failed:', id, err?.message || err);
      tick(false, id);
      resolve(null);
    });
  });
  modelCache.set(id, p);
  return p;
}

/** Leaf cards and the like: cut-out alpha instead of sorted transparency. */
export function fixMaterial(m) {
  if (!m) return;
  const mats = Array.isArray(m) ? m : [m];
  for (const mat of mats) {
    if (mat.transparent || mat.alphaTest > 0 || (mat.map && mat.map.format === THREE.RGBAFormat && mat.opacity < 1)) {
      mat.transparent = false;
      mat.alphaTest = 0.45;
      mat.depthWrite = true;
      mat.side = THREE.DoubleSide;
    }
    if ('envMapIntensity' in mat) mat.envMapIntensity = 0.6;
    if (mat.map) mat.map.anisotropy = 8;
  }
}

/**
 * PBR material from a Poly Haven texture set. Uses the API to find which maps
 * exist (diffuse, nor_gl, arm or rough). `repeat` tiles the maps.
 */
export async function loadPBR(id, { repeat = 1, res = '1k', color = 0xffffff, roughness = 1, extra = {} } = {}) {
  const key = `${id}|${repeat}|${res}|${color}`;
  if (matCache.has(key)) return matCache.get(key);
  progress.total++;
  const p = (async () => {
    const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
    try {
      const info = await (await fetch(PH_API + id)).json();
      const url = (k) => info[k]?.[res]?.jpg?.url;
      const tex = (u, srgb) => {
        if (!u) return null;
        const t = texLoader.load(u);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(repeat, repeat);
        t.anisotropy = 8;
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      mat.map = tex(url('Diffuse'), true);
      mat.normalMap = tex(url('nor_gl'));
      if (url('arm')) { const arm = tex(url('arm')); mat.roughnessMap = arm; mat.metalnessMap = arm; mat.metalness = 1; }
      else if (url('Rough')) mat.roughnessMap = tex(url('Rough'));
      mat.needsUpdate = true;
      tick(true, id);
    } catch (e) {
      console.warn('Texture set failed:', id, e);
      tick(false, id);
    }
    return mat;
  })();
  matCache.set(key, p);
  return p;
}

/** Height of a model template (y extent). */
export function modelSize(template) {
  const box = new THREE.Box3().setFromObject(template);
  return { box, size: box.getSize(new THREE.Vector3()) };
}

/** Shared wind clock for swaying vegetation (seconds). */
export const WIND = { value: 0 };

/** Patch a material so vertices sway with the wind, more toward the top. */
export function addSway(material, amount, minY, height) {
  const m = material.clone();
  m.userData.sway = amount;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    prev?.(shader, renderer);
    shader.uniforms.uWind = WIND;
    shader.uniforms.uSway = { value: amount };
    shader.uniforms.uMinY = { value: minY };
    shader.uniforms.uH = { value: Math.max(height, 0.01) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWind, uSway, uMinY, uH;')
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        {
          #ifdef USE_INSTANCING
            vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          #else
            vec4 wp = vec4(0.0);
          #endif
          float h = clamp((position.y - uMinY) / uH, 0.0, 1.0);
          float g = sin(uWind * 1.4 + wp.x * 0.25 + wp.z * 0.2) * 0.6 + sin(uWind * 2.9 + wp.z * 0.7 + wp.x * 0.1) * 0.4;
          transformed.x += g * h * h * uSway;
          transformed.z += cos(uWind * 1.1 + wp.x * 0.3) * h * h * uSway * 0.5;
        }`);
  };
  m.customProgramCacheKey = () => (material.customProgramCacheKey?.() || '') + 'sway' + amount.toFixed(3) + minY.toFixed(2) + height.toFixed(2);
  return m;
}

/**
 * Draws one scanned model many times. Each sub-mesh becomes an InstancedMesh;
 * the model is normalised so its base sits at y=0 and its height equals
 * `height` (or `scale` is applied directly).
 *
 * split: true treats every sub-mesh as a separate variant (Poly Haven plant
 * sets are rows of tufts); `add()` then places one random tuft per call,
 * centred on its own footprint, instead of the whole row.
 */
export class InstancedModel {
  constructor(template, count, { height = null, scale = 1, castShadow = true, receiveShadow = true, nearDiscard = 0, split = false, sway = 0, tint = null, emissive = null, seed = 1 } = {}) {
    this.group = new THREE.Group();
    this.meshes = [];
    this.variants = [];
    this.count = 0;
    this.capacity = count;
    this.split = split;
    this.rng = mulberry(seed);
    const { box, size } = modelSize(template);
    const items = [];
    template.traverse((o) => { if (o.isMesh) items.push(o); });

    // reference height for normalisation: the tallest part when splitting
    let refH = size.y;
    const variantBoxes = items.map((o) => { o.geometry.computeBoundingBox(); return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); });
    if (split) refH = Math.max(...variantBoxes.map((b) => b.max.y - b.min.y));
    const k = height ? height / refH : scale;
    this.scale = k;

    items.forEach((o, i) => {
      const vb = split ? variantBoxes[i] : box;
      const cx = split ? (vb.min.x + vb.max.x) / 2 : 0;
      const cz = split ? (vb.min.z + vb.max.z) / 2 : 0;
      const norm = new THREE.Matrix4().makeTranslation(-cx * k, -vb.min.y * k, -cz * k).multiply(new THREE.Matrix4().makeScale(k, k, k));
      let material = o.material;
      if (tint || sway > 0 || emissive) {
        const mats = Array.isArray(material) ? material : [material];
        const gb = o.geometry.boundingBox;
        material = mats.map((m) => {
          let mm = sway > 0 ? addSway(m, sway, gb.min.y, gb.max.y - gb.min.y) : m.clone();
          if (tint) mm.color.multiply(new THREE.Color(tint));
          if (emissive && mm.emissive) mm.emissive.setHex(emissive);   // lifts the shadowed backs of leaf cards
          return mm;
        });
        if (material.length === 1) material = material[0];
      }
      const cap = split ? Math.ceil(count / items.length * 1.6) + 8 : count;
      const im = new THREE.InstancedMesh(o.geometry, material, cap);
      im.castShadow = castShadow;
      im.receiveShadow = receiveShadow;
      im.frustumCulled = false;
      im.userData.local = norm.multiply(o.matrixWorld);
      im.userData.n = 0;
      if (nearDiscard > 0) for (const m of (Array.isArray(material) ? material : [material])) nearCameraDiscard(m, nearDiscard);
      this.meshes.push(im);
      this.group.add(im);
    });
  }

  /** matrix: world transform of the model's origin (position/rotation/scale). */
  add(matrix) {
    if (this.count >= this.capacity) return;
    const tmp = new THREE.Matrix4();
    if (this.split) {
      const im = this.meshes[Math.floor(this.rng() * this.meshes.length)];
      if (im.userData.n >= im.instanceMatrix.count) return;
      tmp.multiplyMatrices(matrix, im.userData.local);
      im.setMatrixAt(im.userData.n++, tmp);
    } else {
      for (const im of this.meshes) {
        tmp.multiplyMatrices(matrix, im.userData.local);
        im.setMatrixAt(this.count, tmp);
      }
    }
    this.count++;
  }

  finalize() {
    for (const im of this.meshes) {
      im.count = this.split ? im.userData.n : this.count;
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      im.frustumCulled = true;
    }
  }
}

function mulberry(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A single placed copy of a template, normalised to a height, base at y=0. */
export function placeModel(template, { height = null, scale = 1, rotationY = 0, x = 0, y = 0, z = 0 } = {}) {
  const clone = template.clone(true);
  const { box, size } = modelSize(template);
  const k = height ? height / size.y : scale;
  const holder = new THREE.Group();
  clone.scale.setScalar(k);
  clone.position.y = -box.min.y * k;
  holder.add(clone);
  holder.position.set(x, y, z);
  holder.rotation.y = rotationY;
  return holder;
}

export function nearCameraDiscard(material, radius = 4.5) {
  if (material.userData.ncd) return material;
  material.userData.ncd = radius;
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>\n  if (length(vViewPosition) < ${radius.toFixed(1)}) discard;`);
  };
  material.customProgramCacheKey = () => 'ncd' + radius.toFixed(1);
  material.needsUpdate = true;
  return material;
}
