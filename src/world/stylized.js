import * as THREE from 'three';
import { mulberry32 } from './noise.js';
import { nearCameraDiscard } from './assets.js';

/**
 * Stylised, flat-shaded models in a pastel palette: the art direction of the
 * whole world. Trees are blob canopies on bent trunks, rocks are jittered
 * polyhedra, shrubs are blob clusters. Everything is instanced per species.
 */

export const PALETTE = {
  skyFog: 0xdfe8f2,
  meadow: 0x9fc37a, meadowLight: 0xbfd98c, meadowDry: 0xd3cf8e, meadowDeep: 0x7fae66,
  sand: 0xe4d4b0, sandDark: 0xcdb98e,
  rock: 0xb3b0c0, rockDark: 0x8d8aa0, rockMoss: 0xa3b592,
  trunk: 0x8a6a4e, trunkDark: 0x6f553e,
  leaf: [0x8fc27a, 0x7db36f, 0xa7cf86, 0x6fa86a, 0xb9d68f],   // sage to mint greens
  leafAccent: [0xe8a26a, 0xe6c35f, 0xe07a66, 0xf0b07a, 0xd97a8a], // mustard, peach, coral
  conifer: [0x5f9a72, 0x6ea880, 0x4f8a68],
  shrub: [0x8cbb7c, 0x9fc78a, 0x7fae70],
  plaster: 0xf1e8d6, plasterWarm: 0xf3dcc0, terracotta: 0xd3906e, brick: 0xc98a72,
  roofSlate: 0x7d8fa8, roofTile: 0xd98d6a, wood: 0xa07a56, woodDark: 0x7e5f44,
  stone: 0xcfc8bb, stoneDark: 0xa8a197, cobble: 0xd7d0c2, iron: 0x5a5f6b, metal: 0xaab0bb,
  water: 0x7fc4d6, glass: 0xd6ecf5,
  // candy country (Glycolysis Valley)
  candy: [0xf6a3c6, 0xa9dff0, 0xfbe28a, 0xb8e8b0, 0xd9b8f2, 0xffb787],   // strawberry, blueberry, lemon drop, mint, grape, orange cream
  candyWhite: 0xfdf8f2, candyRed: 0xe85c6e, cottonPink: 0xf7bfdc, cottonBlue: 0xbfdcf4, cottonStick: 0xf3ecd8,
  // citrus country (TCA Kingdom)
  citrusLeaf: [0x6fae6a, 0x7fbc72, 0x5f9e62], orange: 0xf49a3c, lemon: 0xf5d64a, lime: 0xb8d34a,
  cloud: 0xfff3e0, cloudShade: 0xe6ad7e,     // golden-hour cloud: warm white on top, peach-gold underneath
  cone: 0xe3b36e, coneDark: 0xb98a4a, scoops: [0xf6b8cf, 0xfff3d6, 0xb9e3c4, 0xd7c6ef],
  citrus: {
    lemon: { rind: 0xf4d23c, pulp: 0xfbe88a }, orange: { rind: 0xf4912e, pulp: 0xfbb455 },
    lime: { rind: 0xa8cf3a, pulp: 0xd6ec7e }, grapefruit: { rind: 0xf2a06a, pulp: 0xf37f8d }
  }
};

const matCache = new Map();
/** Flat-shaded pastel material (cached by colour). */
export function flat(hex, { roughness = 0.9, metalness = 0, emissive = 0x000000, discard = 0 } = {}) {
  const key = `${hex}|${roughness}|${metalness}|${emissive}|${discard}`;
  if (!matCache.has(key)) {
    const m = new THREE.MeshStandardMaterial({ color: hex, roughness, metalness, emissive, flatShading: true });
    if (discard > 0) nearCameraDiscard(m, discard);
    matCache.set(key, m);
  }
  return matCache.get(key);
}

const mesh = (geo, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

function jitter(geo, rng, amount, yScale = 1) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    p.setXYZ(i, p.getX(i) + (rng() - 0.5) * amount, p.getY(i) * yScale + (rng() - 0.5) * amount, p.getZ(i) + (rng() - 0.5) * amount);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Merge non-indexed geometries, carrying vertex colours. */
export function mergeColored(parts) {
  const pos = [], nrm = [], col = [];
  for (const { geo, color } of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    pos.push(...g.attributes.position.array);
    nrm.push(...g.attributes.normal.array);
    for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

/** Darken vertex colours toward the bottom of the canopy for a soft shaded look. */
function shadeByHeight(geo, minY, maxY, amount = 0.35) {
  const p = geo.attributes.position, c = geo.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const t = THREE.MathUtils.clamp((p.getY(i) - minY) / (maxY - minY), 0, 1);
    const k = 1 - amount * (1 - t);
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  return geo;
}

/**
 * A stylised tree: bent tapered trunk, canopy of 4-7 jittered blobs.
 * kind: 'round' | 'tall' | 'conifer'. Returns geometry with vertex colours, base at y=0, height ~1.
 */
export function treeGeometry(kind, seed, leafColor, accent = null, { fruit = null, trunkColor = PALETTE.trunk, straight = false } = {}) {
  const rng = mulberry32(seed);
  const parts = [];
  const trunkH = kind === 'tall' ? 0.42 : kind === 'conifer' ? 0.22 : 0.32;
  const trunk = new THREE.CylinderGeometry(straight ? 0.03 : 0.035, straight ? 0.035 : 0.07, trunkH, 7, 3);
  trunk.translate(0, trunkH / 2, 0);
  if (!straight) {
    const p = trunk.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) / trunkH; p.setX(i, p.getX(i) + t * t * 0.05); }
    trunk.computeVertexNormals();
  }
  parts.push({ geo: trunk, color: trunkColor });
  if (kind === 'conifer') {
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const r = 0.3 - i * 0.055, h = 0.3;
      const cone = new THREE.ConeGeometry(r, h, 7);
      jitter(cone, rng, 0.02);
      cone.translate(0, trunkH + 0.1 + i * 0.19, 0);
      parts.push({ geo: cone, color: leafColor });
    }
  } else {
    const blobs = kind === 'tall' ? 5 : 4 + Math.floor(rng() * 3);
    const spread = kind === 'tall' ? 0.16 : 0.26;
    for (let i = 0; i < blobs; i++) {
      const r = (kind === 'tall' ? 0.16 : 0.2) + rng() * 0.12;
      const blob = new THREE.IcosahedronGeometry(r, 1);
      jitter(blob, rng, r * 0.35, 0.85);
      const a = rng() * Math.PI * 2, d = i === 0 ? 0 : rng() * spread;
      const y = trunkH + (kind === 'tall' ? 0.1 + i * 0.12 : 0.12 + rng() * 0.22);
      blob.translate(Math.cos(a) * d, y, Math.sin(a) * d);
      const c = accent && i === blobs - 1 ? accent : leafColor;
      parts.push({ geo: blob, color: new THREE.Color(c).offsetHSL((rng() - 0.5) * 0.02, 0, (rng() - 0.5) * 0.06).getHex() });
      // citrus: a few fruit hanging on the outside of each blob
      if (fruit) {
        const nf = 2 + Math.floor(rng() * 3);
        for (let f = 0; f < nf; f++) {
          const u = rng() * Math.PI * 2, v = (rng() - 0.3) * 1.6;
          const fx = Math.cos(a) * d + Math.cos(u) * Math.cos(v) * r * 0.95;
          const fy = y + Math.sin(v) * r * 0.8;
          const fz = Math.sin(a) * d + Math.sin(u) * Math.cos(v) * r * 0.95;
          const ball = new THREE.IcosahedronGeometry(0.032 + rng() * 0.012, 0);
          ball.translate(fx, fy, fz);
          parts.push({ geo: ball, color: fruit });
        }
      }
    }
  }
  const geo = mergeColored(parts);
  geo.computeBoundingBox();
  const h = geo.boundingBox.max.y - geo.boundingBox.min.y;
  geo.scale(1 / h, 1 / h, 1 / h);
  geo.translate(0, -geo.boundingBox.min.y / h, 0);
  geo.computeBoundingBox();
  shadeByHeight(geo, 0.2, 1, 0.3);
  return geo;
}

export function rockGeometry(seed) {
  const rng = mulberry32(seed);
  const g = new THREE.DodecahedronGeometry(1, 1);
  jitter(g, rng, 0.3, 0.7);
  const geo = mergeColored([{ geo: g, color: PALETTE.rock }]);
  shadeByHeight(geo, -0.7, 0.7, 0.3);
  return geo;
}

export function shrubGeometry(seed, color) {
  const rng = mulberry32(seed);
  const parts = [];
  const n = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const r = 0.3 + rng() * 0.25;
    const blob = new THREE.IcosahedronGeometry(r, 1);
    jitter(blob, rng, r * 0.3, 0.7);
    blob.translate((rng() - 0.5) * 0.6, r * 0.5, (rng() - 0.5) * 0.6);
    parts.push({ geo: blob, color: new THREE.Color(color).offsetHSL(0, 0, (rng() - 0.5) * 0.08).getHex() });
  }
  const geo = mergeColored(parts);
  shadeByHeight(geo, 0, 0.8, 0.35);
  return geo;
}

/** Colour every face of a non-indexed geometry by a function of its centroid. */
function colorFaces(geo, fn) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position, n = p.count;
  const col = new Float32Array(n * 3);
  const c = new THREE.Color();
  for (let i = 0; i < n; i += 3) {
    const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    c.set(fn(cx, cy, cz));
    for (let k = 0; k < 3; k++) { col[(i + k) * 3] = c.r; col[(i + k) * 3 + 1] = c.g; col[(i + k) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** A lollipop tree: a straight white stick and a big glossy spiral-striped ball. Height ~1. */
export function lollipopGeometry(seed, color, stripe = PALETTE.candyWhite) {
  const rng = mulberry32(seed);
  const stickH = 0.55, r = 0.2 + rng() * 0.05;
  const stick = new THREE.CylinderGeometry(0.016, 0.02, stickH, 7);
  stick.translate(0, stickH / 2, 0);
  const head = new THREE.IcosahedronGeometry(r, 2);
  head.translate(0, stickH + r * 0.9, 0);
  const twist = 7 + rng() * 3, phase = rng() * Math.PI * 2;
  const headC = colorFaces(head, (x, y, z) => {
    const ang = Math.atan2(z, x);
    const band = (ang + (y - stickH) * twist + phase) % (Math.PI * 2 / 3);
    return band < Math.PI * 2 / 3 * 0.42 ? stripe : color;
  });
  const geo = mergeColored([{ geo: stick, color: PALETTE.candyWhite }]);
  const out = mergeColored([{ geo: stick, color: PALETTE.candyWhite }, { geo: headC, color: 0xffffff }]);
  // keep the per-face stripe colours on the head
  const col = out.attributes.color, hc = headC.attributes.color, off = geo.attributes.position.count;
  for (let i = 0; i < hc.count; i++) col.setXYZ(off + i, hc.getX(i), hc.getY(i), hc.getZ(i));
  out.computeBoundingBox();
  const h = out.boundingBox.max.y;
  out.scale(1 / h, 1 / h, 1 / h);
  return out;
}

/** A gumdrop: a squat sugared dome. Base at y=0, height ~0.8. */
export function gumdropGeometry(seed, color) {
  const rng = mulberry32(seed);
  const g = new THREE.SphereGeometry(0.5, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.55);
  g.scale(1, 0.95, 1);
  jitter(g, rng, 0.03, 1);
  const base = new THREE.CylinderGeometry(0.42, 0.46, 0.08, 12);
  base.translate(0, 0.04, 0);
  const geo = mergeColored([{ geo: g, color }, { geo: base, color }]);
  // sugar crystals: lighter toward the top
  const p = geo.attributes.position, c = geo.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const t = THREE.MathUtils.clamp(p.getY(i) / 0.5, 0, 1);
    const k = 0.78 + t * 0.32;
    c.setXYZ(i, Math.min(1, c.getX(i) * k + t * 0.12), Math.min(1, c.getY(i) * k + t * 0.12), Math.min(1, c.getZ(i) * k + t * 0.12));
  }
  return geo;
}

/** A candy-cane post: red and white stripes, hooked at the top. Base at y=0, height ~1. */
export function candyCaneGeometry(seed, color = PALETTE.candyRed) {
  const rng = mulberry32(seed);
  const stem = new THREE.CylinderGeometry(0.045, 0.05, 0.78, 10, 12);
  stem.translate(0, 0.39, 0);
  const hook = new THREE.TorusGeometry(0.13, 0.045, 8, 18, Math.PI);
  hook.translate(0.13, 0.78, 0);
  const phase = rng() * 2;
  const paint = (x, y, z) => ((y * 9 + Math.atan2(z, x) * 0.6 + phase) % 1.2) < 0.55 ? color : PALETTE.candyWhite;
  const stemC = colorFaces(stem, paint);
  const hookC = colorFaces(hook, (x, y, z) => paint(x, y + x * 2.2, z));
  const out = mergeColored([{ geo: stemC, color: 0xffffff }, { geo: hookC, color: 0xffffff }]);
  const col = out.attributes.color;
  let k = 0;
  for (const part of [stemC, hookC]) { const pc = part.attributes.color; for (let i = 0; i < pc.count; i++, k++) col.setXYZ(k, pc.getX(i), pc.getY(i), pc.getZ(i)); }
  return out;
}

/** Copy per-face colours from coloured parts into a merged geometry (mergeColored gives each part one flat colour). */
function mergeKeepingColors(parts) {
  const out = mergeColored(parts.map((g) => ({ geo: g, color: 0xffffff })));
  const col = out.attributes.color;
  let k = 0;
  for (const g of parts) { const pc = g.attributes.color; for (let i = 0; i < pc.count; i++, k++) col.setXYZ(k, pc.getX(i), pc.getY(i), pc.getZ(i)); }
  return out;
}

/** An upside-down ice-cream cone: waffle cone point up, its scoop squashed on the ground beneath. Base at y=0, height ~1. */
export function iceCreamConeGeometry(seed, scoopColor) {
  const rng = mulberry32(seed);
  const cone = new THREE.ConeGeometry(0.34, 1.0, 14, 6);
  cone.translate(0, 0.5 + 0.12, 0);
  const waffle = colorFaces(cone, (x, y, z) => {
    const u = Math.atan2(z, x) * 5, v = y * 9;
    const line = Math.abs(((u + v) % 1.2) - 0.6) < 0.1 || Math.abs(((u - v) % 1.2) - 0.6) < 0.1;
    return line ? PALETTE.coneDark : PALETTE.cone;
  });
  const scoop = new THREE.SphereGeometry(0.42, 14, 9);
  scoop.scale(1.15, 0.5, 1.15);
  jitter(scoop, rng, 0.025, 1);
  scoop.translate(0, 0.14, 0);
  const scoopC = colorFaces(scoop, (x, y) => new THREE.Color(scoopColor).offsetHSL(0, 0, (y - 0.1) * 0.5).getHex());
  const drip = new THREE.SphereGeometry(0.1, 8, 6);
  drip.scale(1, 0.5, 1);
  drip.translate(0.5, 0.04, 0.2);
  const dripC = colorFaces(drip, () => scoopColor);
  return mergeKeepingColors([waffle, scoopC, dripC]);
}

/**
 * A half citrus slice, the kind that sits on the rim of a glass: a semicircle
 * standing on its flat cut edge. Coloured rind with darker pores, a pale pith
 * band, five pulp wedges with pale membranes between them and a juice
 * highlight in each. Flat edge on y=0 along x, arc up to y=1, thickness 0.16
 * along z.
 */
export function citrusHalfGeometry(seed, { rind, pulp }) {
  const rng = mulberry32(seed);
  const T = 0.16;
  // built flat first (half-disc on the +x side of the xz plane, thickness along y), coloured, then stood up
  const half = new THREE.CylinderGeometry(1, 1, T, 40, 1, false, 0, Math.PI);
  const wedges = 5, W = Math.PI / wedges;
  const pulpC = new THREE.Color(pulp);
  const pale = pulpC.clone().lerp(new THREE.Color(0xfff8e6), 0.8).getHex();
  const pith = 0xfff6dc;
  const rindDark = new THREE.Color(rind).offsetHSL(0, 0.05, -0.16).getHex();
  const jitterA = rng() * 0.1;
  const g = colorFaces(half, (x, y, z) => {
    const r = Math.hypot(x, z);
    const ang = Math.atan2(z, x) + Math.PI / 2;                 // 0 at one end of the cut, π at the other
    if (Math.abs(y) < T * 0.45) {                                // the curved side: rind with pores
      const pore = ((ang * 11 + jitterA) % 1) < 0.14 && ((y * 30 + 100) % 1) < 0.5;
      return pore ? rindDark : rind;
    }
    if (r > 0.9) return (((ang * 14) % 1) < 0.1 && r < 0.96) ? rindDark : rind;
    if (r > 0.8) return pith;
    if (x < 0.07) return pith;                                     // pith band along the cut edge
    const wi = Math.min(wedges - 1, Math.floor(ang / W)), local = ang - wi * W;
    if (local < 0.06 || local > W - 0.06 || r < 0.1) return pale;  // membranes and the core
    // a glossy highlight toward the outer end of each wedge
    const hx = 0.58 * Math.cos(wi * W + W * 0.55 - Math.PI / 2), hz = 0.58 * Math.sin(wi * W + W * 0.55 - Math.PI / 2);
    if (Math.hypot(x - hx, z - hz) < 0.075) return 0xfffdf4;
    return pulpC.clone().offsetHSL(0, 0, (r - 0.45) * -0.1).getHex();
  });
  const cut = new THREE.BoxGeometry(0.02, T, 2.0);
  cut.translate(0.01, 0, 0);
  const cutC = colorFaces(cut, () => pith);
  const out = mergeKeepingColors([g, cutC]);
  out.rotateX(Math.PI / 2);     // disc into the x-y plane, thickness along z
  out.rotateZ(Math.PI / 2);     // arc up, flat cut edge along x at y=0
  out.computeBoundingBox();
  return out;
}

/** Flat slices for lying on the cloud: the same half slice is used; kept for compatibility. */
export const citrusSliceGeometry = citrusHalfGeometry;

/**
 * A solid, puffy cumulus for the cloud sea: a cluster of smooth spheres (no
 * jitter, smooth normals), a wide base and a heaped top. Warm white above,
 * peach-gold underneath. Width ~1; `userData.top` is the height of the crown.
 */
export function cloudPuffGeometry(seed) {
  const rng = mulberry32(seed);
  const parts = [];
  const sphere = (r, x, y, z) => { const s = new THREE.SphereGeometry(r, 20, 14); s.scale(1, 0.88, 1); s.translate(x, y, z); return s; };
  // base ring
  const ring = 5 + Math.floor(rng() * 3);
  for (let i = 0; i < ring; i++) {
    const a = (i / ring) * Math.PI * 2 + rng() * 0.5, d = 0.24 + rng() * 0.14;
    const r = 0.2 + rng() * 0.1;
    parts.push({ geo: sphere(r, Math.cos(a) * d, r * 0.55, Math.sin(a) * d * 0.7), color: PALETTE.cloud });
  }
  // centre and crown
  parts.push({ geo: sphere(0.34 + rng() * 0.08, 0, 0.3, 0), color: PALETTE.cloud });
  const crown = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < crown; i++) {
    const a = rng() * Math.PI * 2, d = 0.08 + rng() * 0.16, r = 0.16 + rng() * 0.1;
    parts.push({ geo: sphere(r, Math.cos(a) * d, 0.5 + rng() * 0.14, Math.sin(a) * d * 0.7), color: PALETTE.cloud });
  }
  const geo = mergeColored(parts);
  geo.computeBoundingBox();
  const top = geo.boundingBox.max.y;
  const p = geo.attributes.position, c = geo.attributes.color, shade = new THREE.Color(PALETTE.cloudShade), white = new THREE.Color(PALETTE.cloud);
  for (let i = 0; i < p.count; i++) {
    const t = THREE.MathUtils.clamp((p.getY(i) + 0.05) / top, 0, 1);
    const k = shade.clone().lerp(white, Math.pow(t, 1.3));
    c.setXYZ(i, k.r, k.g, k.b);
  }
  geo.userData.top = top;
  return geo;
}

/** Smooth-shaded material for the clouds: soft rounded shading, a touch of self-light so they stay bright in shadow. */
export const cloudMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, emissive: 0x3a2e24, emissiveIntensity: 0.35 });

/** Shared vertex-colour flat material for all stylised vegetation. */
export const vegetationMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0 });
nearCameraDiscard(vegetationMaterial, 2.0);

/**
 * Instanced field of one geometry. add(x, y, z, scale, yaw) then finalize().
 */
export class InstancedField {
  constructor(geo, capacity, material = vegetationMaterial, { castShadow = true } = {}) {
    this.mesh = new THREE.InstancedMesh(geo, material, capacity);
    this.mesh.castShadow = castShadow;
    this.mesh.receiveShadow = true;
    this.count = 0;
    this._d = new THREE.Object3D();
  }
  add(x, y, z, scale = 1, yaw = 0, tilt = 0, roll = null) {
    if (this.count >= this.mesh.instanceMatrix.count) return;
    this._d.position.set(x, y, z);
    this._d.rotation.set(tilt, yaw, roll ?? tilt * 0.5);
    this._d.scale.setScalar(scale);
    this._d.updateMatrix();
    this.mesh.setMatrixAt(this.count++, this._d.matrix);
  }
  finalize() {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.computeBoundingSphere();
    return this.mesh;
  }
}

/** Replace a scanned prop's photo materials with flat pastel colours sampled from its textures. */
export function flattenMaterials(root, { lighten = 0.12, desaturate = 0.35 } = {}) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const out = mats.map((m) => {
      if (m.userData.flat) return m.userData.flat;
      if (m.alphaTest > 0 || m.transparent) return m;        // leaf cards keep their cut-out map
      let color = new THREE.Color(m.color || 0xffffff);
      if (m.map && m.map.image && m.map.image.width) {
        const avg = averageColor(m.map.image);
        if (avg) color = avg;
      }
      const hsl = {};
      color.getHSL(hsl);
      color.setHSL(hsl.h, hsl.s * (1 - desaturate), Math.min(0.92, hsl.l * (1 - lighten) + lighten));
      const f = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: m.metalness > 0.5 ? 0.3 : 0, flatShading: true });
      nearCameraDiscard(f, 1.1);     // the camera never gets a face full of lamp post or planter
      m.userData.flat = f;
      return f;
    });
    o.material = out.length === 1 ? out[0] : out;
  });
}

function averageColor(image) {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 16;
    const ctx = c.getContext('2d');
    ctx.drawImage(image, 0, 0, 16, 16);
    const d = ctx.getImageData(0, 0, 16, 16).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 10) continue; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    if (!n) return null;
    return new THREE.Color(r / n / 255, g / n / 255, b / n / 255).convertSRGBToLinear();
  } catch { return null; }
}
