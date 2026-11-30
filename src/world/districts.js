import * as THREE from 'three';
import { mulberry32 } from './noise.js';
import { PALETTE, InstancedField, treeGeometry } from './stylized.js';
import { DISTRICTS, districtAt } from '../data/layout.js';

/**
 * District dressing: each named district of the valley is scattered with its
 * own props so that it looks like what its name says, in the same flat-shaded
 * pastel style as the rest of the world.
 *
 *   warehouse  (Glycogen Warehouse District)   sheds, shipping containers, crate stacks, sacks on pallets, drums
 *   garden     (Pentose Phosphate Gardens)      greenhouses, raised flower beds, topiary, flowering trees
 *   orchard    (fructose end of the lane)       rows of apple trees, fields of corn stalks, hay bales, rail fences
 *   dairy      (galactose end of the lane)      milk cartons, milk churns, cows, white fences, hay bales
 *
 * Every builder returns vertex-coloured geometry standing on y=0 with height 1,
 * so a field instance's `scale` is its height in metres.
 */

const C = {
  wood: 0xb58a5c, woodDark: 0x8a6440, plank: 0xcfa878, burlap: 0xd9c39c, burlapDark: 0xb89f78,
  drums: [0x6f8fb8, 0xc96c5a, 0xe0b85a, 0x7fa37a],
  containers: [0xd96c5a, 0x5f8fb8, 0xe0a84a, 0x6fa87a, 0x9a8fc4],
  steel: 0xc3c6cc, steelDark: 0x9a9ea8, roof: 0x7d8fa8, door: 0x66707f, concrete: 0xd4d0c6, sign: 0xe0b85a,
  corn: 0x8cb85a, cornDark: 0x6a9a44, cob: 0xf2d35c, tassel: 0xd8c07a, straw: 0xe0c67a, strawDark: 0xb89a52,
  milk: 0xf7f6f1, milkBlue: 0x5f8fd6, milkRed: 0xd95a5a, churn: 0xc9ced6, churnDark: 0x9aa0aa,
  soil: 0x6b4e3a, hedge: 0x4f8a68, hedgeLight: 0x6aa876, glass: 0xcfe6f2, frame: 0xf4f1ea, pot: 0xd3906e,
  cow: 0xf4f0e8, cowSpot: 0x3a3330, cowPink: 0xe8a6b0, hoof: 0x4a403a,
  fenceWhite: 0xf2ede2,
  blossoms: [0xf26d8a, 0xf7c948, 0xff9d5c, 0xd98cf0, 0xfafafa, 0x7fb8f0]
};

// ---- small geometry helpers ---------------------------------------------------------------
const box = (w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
};
const cyl = (rt, rb, h, x = 0, y = 0, z = 0, seg = 12) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(x, y, z); return g; };
const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, det = 1) => { const g = new THREE.IcosahedronGeometry(r, det); g.scale(sx, sy, sz); g.translate(x, y, z); return g; };
const ring = (r, t, x, y, z) => { const g = new THREE.TorusGeometry(r, t, 6, 18); g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };

/** Colour every face of a geometry by its centroid; returns a non-indexed copy with a colour attribute. */
function paint(geo, fn) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i += 3) {
    c.set(fn((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3));
    for (let k = 0; k < 3; k++) { col[(i + k) * 3] = c.r; col[(i + k) * 3 + 1] = c.g; col[(i + k) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Merge parts: `{ geo, color }` gets one flat colour, a bare painted geometry keeps its own. */
function merge(parts) {
  const pos = [], nrm = [], col = [];
  for (const part of parts) {
    const src = part.geo || part;
    const g = src.index ? src.toNonIndexed() : src;
    const n = g.attributes.position.count;
    pos.push(...g.attributes.position.array);
    nrm.push(...g.attributes.normal.array);
    if (g.attributes.color && !part.geo) col.push(...g.attributes.color.array);
    else { const c = new THREE.Color(part.color ?? 0xffffff); for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

/** Stand on y=0 at height 1, and darken the vertex colours a little toward the ground. */
function unit(geo, shade = 0.22) {
  geo.computeBoundingBox();
  const b = geo.boundingBox, h = b.max.y - b.min.y;
  geo.translate(0, -b.min.y, 0);
  geo.scale(1 / h, 1 / h, 1 / h);
  const p = geo.attributes.position, c = geo.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const k = 1 - shade * (1 - THREE.MathUtils.clamp(p.getY(i) / 0.6, 0, 1));
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  geo.computeBoundingBox();
  return geo;
}
const tint = (hex, dl) => new THREE.Color(hex).offsetHSL(0, 0, dl).getHex();

// ---- warehouse ------------------------------------------------------------------------------
/** A stack of two to four wooden crates, one maybe set beside. */
export function crateStackGeometry(seed) {
  const rng = mulberry32(seed);
  const parts = [];
  const crate = (s, x, y, z, ry) => {
    parts.push({ geo: box(s, s, s, x, y + s / 2, z, ry), color: C.wood });
    for (const yy of [0.14, 0.86]) {
      parts.push({ geo: box(s * 1.03, s * 0.1, s * 1.03, x, y + s * yy, z, ry), color: C.plank });
    }
    for (const side of [-1, 1]) parts.push({ geo: box(s * 0.08, s * 0.98, s * 1.04, x + side * s * 0.46 * Math.cos(ry), y + s / 2, z - side * s * 0.46 * Math.sin(ry), ry), color: C.woodDark });
  };
  const n = 2 + Math.floor(rng() * 3);
  let y = 0;
  for (let i = 0; i < n; i++) {
    const s = 0.75 + rng() * 0.35;
    crate(s, (rng() - 0.5) * 0.15, y, (rng() - 0.5) * 0.15, (rng() - 0.5) * 0.5);
    y += s;
  }
  if (rng() < 0.6) crate(0.7 + rng() * 0.3, 0.95, 0, 0.25, rng() * 0.6);
  return unit(merge(parts));
}

/** A pallet with a heap of bulging sacks on it. */
export function palletSacksGeometry(seed) {
  const rng = mulberry32(seed);
  const parts = [];
  for (const x of [-0.42, 0, 0.42]) parts.push({ geo: box(0.1, 0.1, 1.0, x, 0.05, 0), color: C.woodDark });
  for (let i = 0; i < 5; i++) parts.push({ geo: box(1.1, 0.03, 0.14, 0, 0.115, -0.42 + i * 0.21), color: C.plank });
  const layers = 1 + Math.floor(rng() * 3);
  for (let l = 0; l < layers; l++) {
    const n = l === layers - 1 ? 1 + Math.floor(rng() * 2) : 2;
    for (let i = 0; i < n; i++) {
      const sack = ball(0.3, (n === 1 ? 0 : (i - 0.5) * 0.5) + (rng() - 0.5) * 0.08, 0.13 + 0.19 + l * 0.33, (rng() - 0.5) * 0.1, 1.0, 0.65, 1.45, 1);
      sack.rotateY((rng() - 0.5) * 0.4 + (l % 2) * Math.PI / 2);
      parts.push({ geo: sack, color: l % 2 ? C.burlapDark : C.burlap });
    }
  }
  return unit(merge(parts));
}

/** An oil drum with two rolled rims. */
export function drumGeometry(seed, color) {
  const parts = [{ geo: cyl(0.32, 0.32, 0.92, 0, 0.46, 0, 14), color }];
  for (const y of [0.26, 0.66]) parts.push({ geo: ring(0.33, 0.025, 0, y, 0), color: tint(color, -0.08) });
  parts.push({ geo: cyl(0.3, 0.3, 0.03, 0, 0.93, 0, 14), color: tint(color, -0.12) });
  return unit(merge(parts), 0.18);
}

/** A shipping container, ribbed sides, door bars on one end. */
export function containerGeometry(seed, color) {
  const parts = [{ geo: box(1.0, 0.43, 0.4), color }];
  for (let i = 0; i < 11; i++) {
    const x = -0.45 + i * 0.09;
    for (const z of [-0.205, 0.205]) parts.push({ geo: box(0.03, 0.4, 0.02, x, 0, z), color: tint(color, -0.07) });
  }
  for (const z of [-0.14, -0.05, 0.05, 0.14]) parts.push({ geo: box(0.02, 0.4, 0.025, 0.505, 0, z), color: tint(color, -0.12) });
  parts.push({ geo: box(1.02, 0.02, 0.42, 0, 0.215, 0), color: tint(color, -0.1) });
  return unit(merge(parts), 0.15);
}

/** A warehouse shed: steel-grey walls, slate roof, a roller door and a mustard sign strip. */
export function shedGeometry(seed) {
  const rng = mulberry32(seed);
  const parts = [{ geo: box(1.6, 0.64, 1.1, 0, 0.32, 0), color: rng() < 0.5 ? C.steel : C.concrete }];
  const shape = new THREE.Shape([new THREE.Vector2(-0.62, 0), new THREE.Vector2(0.62, 0), new THREE.Vector2(0, 0.34)]);
  const roof = new THREE.ExtrudeGeometry(shape, { depth: 1.72, bevelEnabled: false });
  roof.rotateY(Math.PI / 2);                 // extrusion ran along +z; now it runs along +x from 0
  roof.translate(-0.86, 0.64, 0);
  parts.push({ geo: roof, color: C.roof });
  parts.push({ geo: box(1.76, 0.03, 0.06, 0, 0.98, 0), color: tint(C.roof, -0.1) });
  parts.push({ geo: box(0.48, 0.46, 0.03, -0.3, 0.23, 0.555), color: C.door });
  for (let i = 1; i < 5; i++) parts.push({ geo: box(0.5, 0.012, 0.035, -0.3, i * 0.09, 0.555), color: tint(C.door, 0.08) });
  parts.push({ geo: box(0.3, 0.2, 0.03, 0.45, 0.4, 0.555), color: C.glass });
  parts.push({ geo: box(1.5, 0.08, 0.03, 0, 0.58, 0.56), color: C.sign });
  return unit(merge(parts), 0.12);
}

// ---- orchard --------------------------------------------------------------------------------
/** A corn stalk: thick stem, broad blades angling out, two cobs showing yellow above the husk, a tassel on top. */
export function cornStalkGeometry(seed) {
  const rng = mulberry32(seed);
  const parts = [{ geo: cyl(0.03, 0.045, 0.95, 0, 0.475, 0, 7), color: C.cornDark }];
  const n = 5 + Math.floor(rng() * 2);
  for (let k = 0; k < n; k++) {
    const leaf = box(0.55, 0.014, 0.13, 0.26, 0, 0);
    leaf.rotateZ(0.5 + rng() * 0.4);             // blade angles up and out
    leaf.rotateY(k * 2.1 + rng() * 0.8);
    leaf.translate(0, 0.14 + k * 0.13, 0);
    parts.push({ geo: leaf, color: k % 2 ? C.cornDark : C.corn });
  }
  for (const [y, a] of [[0.46, 0.4], [0.6, 2.9]]) {
    const cob = ball(0.075, 0.09, 0, 0, 1, 2.2, 1, 1);
    cob.rotateZ(-0.3);
    cob.rotateY(a);
    cob.translate(0, y, 0);
    parts.push(paint(cob, (x, yy) => (yy > 0.05 ? C.cob : C.cornDark)));
  }
  parts.push({ geo: cyl(0.0, 0.05, 0.2, 0, 1.03, 0, 6), color: C.tassel });
  for (let k = 0; k < 4; k++) { const t = box(0.2, 0.012, 0.016, 0.09, 0, 0); t.rotateZ(0.5); t.rotateY(k * 1.6); t.translate(0, 0.98, 0); parts.push({ geo: t, color: C.tassel }); }
  return unit(merge(parts), 0.3);
}

/** A round hay bale lying on its side. */
export function hayBaleGeometry(seed) {
  const body = cyl(0.45, 0.45, 0.95, 0, 0, 0, 16);
  body.rotateZ(Math.PI / 2);
  body.translate(0, 0.45, 0);
  const parts = [paint(body, (x) => (Math.abs(x) > 0.46 ? C.strawDark : C.straw))];
  for (const x of [-0.28, 0.28]) { const b = new THREE.TorusGeometry(0.455, 0.015, 5, 20); b.rotateY(Math.PI / 2); b.translate(x, 0.45, 0); parts.push({ geo: b, color: C.strawDark }); }
  return unit(merge(parts), 0.2);
}

/** A post-and-rail fence segment from x=0 to x=1 (scale it to the segment length). */
export function fenceGeometry(seed, color = C.woodDark) {
  const parts = [];
  for (const x of [0, 1]) parts.push({ geo: box(0.07, 0.5, 0.07, x, 0.25, 0), color });
  for (const y of [0.2, 0.42]) parts.push({ geo: box(1.02, 0.045, 0.03, 0.5, y, 0), color: tint(color, 0.06) });
  const g = merge(parts);
  g.computeBoundingBox();
  const h = g.boundingBox.max.y;
  g.scale(1 / h, 1 / h, 1 / h);     // height 1, so the segment is 2 units long: scale 1.1 gives 1.1 m tall and 2.2 m long
  return g;
}

// ---- dairy ----------------------------------------------------------------------------------
/** A milk carton: white gable-top box with a coloured band. */
export function milkCartonGeometry(seed, band = C.milkBlue) {
  const parts = [{ geo: box(0.5, 0.62, 0.5, 0, 0.31, 0), color: C.milk }];
  parts.push({ geo: box(0.51, 0.18, 0.51, 0, 0.3, 0), color: band });
  parts.push({ geo: box(0.2, 0.12, 0.51, 0, 0.3, 0), color: C.milk });
  const gable = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-0.25, 0), new THREE.Vector2(0.25, 0), new THREE.Vector2(0, 0.22)]), { depth: 0.5, bevelEnabled: false });
  gable.rotateY(Math.PI / 2);
  gable.translate(-0.25, 0.62, 0);
  parts.push({ geo: gable, color: C.milk });
  parts.push({ geo: box(0.5, 0.12, 0.035, 0, 0.9, 0), color: tint(C.milk, -0.05) });
  parts.push({ geo: box(0.1, 0.09, 0.04, 0.12, 0.9, 0), color: band });
  return unit(merge(parts), 0.1);
}

/** A steel milk churn with a lid and two handles. */
export function milkChurnGeometry(seed) {
  const parts = [
    { geo: cyl(0.28, 0.27, 0.6, 0, 0.3, 0, 14), color: C.churn },
    { geo: cyl(0.18, 0.28, 0.13, 0, 0.665, 0, 14), color: C.churn },
    { geo: cyl(0.18, 0.18, 0.16, 0, 0.81, 0, 14), color: tint(C.churn, -0.04) },
    { geo: cyl(0.21, 0.21, 0.06, 0, 0.92, 0, 14), color: C.churnDark },
    { geo: ring(0.285, 0.015, 0, 0.12, 0), color: C.churnDark },
    { geo: ring(0.285, 0.015, 0, 0.5, 0), color: C.churnDark }
  ];
  for (const s of [-1, 1]) { const h = new THREE.TorusGeometry(0.07, 0.015, 5, 10, Math.PI); h.rotateY(Math.PI / 2); h.translate(s * 0.27, 0.72, 0); parts.push({ geo: h, color: C.churnDark }); }
  return unit(merge(parts), 0.15);
}

/** A cow: boxy pastel body with dark patches, facing +x. */
export function cowGeometry(seed) {
  const rng = mulberry32(seed);
  const phase = rng() * 10;
  const spots = (x, y, z) => (Math.sin(x * 6.3 + phase) * Math.cos(z * 7.1 + y * 5.2 + phase * 0.7) > 0.3 ? C.cowSpot : C.cow);
  const parts = [paint(box(0.95, 0.46, 0.44, 0, 0.6, 0), spots), paint(box(0.3, 0.3, 0.28, 0.6, 0.72, 0), spots)];
  parts.push({ geo: box(0.14, 0.16, 0.22, 0.76, 0.64, 0), color: C.cowPink });
  for (const s of [-1, 1]) parts.push({ geo: box(0.08, 0.05, 0.16, 0.55, 0.86, s * 0.2, 0, 0, 0), color: C.cow });
  for (const [x, z] of [[-0.36, -0.15], [-0.36, 0.15], [0.34, -0.15], [0.34, 0.15]]) {
    parts.push({ geo: box(0.1, 0.38, 0.1, x, 0.19, z), color: C.cow });
    parts.push({ geo: box(0.11, 0.06, 0.11, x, 0.03, z), color: C.hoof });
  }
  parts.push({ geo: ball(0.13, -0.1, 0.36, 0, 1, 0.75, 1, 0), color: C.cowPink });
  parts.push({ geo: box(0.04, 0.3, 0.04, -0.49, 0.5, 0), color: C.cow });
  parts.push({ geo: ball(0.04, -0.49, 0.34, 0, 1, 1.4, 1, 0), color: C.cowSpot });
  return unit(merge(parts), 0.15);
}

// ---- garden ---------------------------------------------------------------------------------
/** A raised bed with two rows of big round blossoms. */
export function flowerBedGeometry(seed, colors) {
  const rng = mulberry32(seed);
  const parts = [];
  for (const [w, d, x, z] of [[1.04, 0.06, 0, -0.27], [1.04, 0.06, 0, 0.27], [0.06, 0.54, -0.5, 0], [0.06, 0.54, 0.5, 0]]) parts.push({ geo: box(w, 0.14, d, x, 0.07, z), color: C.wood });
  parts.push({ geo: box(0.96, 0.1, 0.48, 0, 0.08, 0), color: C.soil });
  for (let i = 0; i < 5; i++) for (const z of [-0.14, 0.14]) {
    const x = -0.4 + i * 0.2 + (rng() - 0.5) * 0.05;
    parts.push({ geo: cyl(0.012, 0.012, 0.16, x, 0.2, z, 5), color: C.hedgeLight });
    parts.push({ geo: ball(0.065 + rng() * 0.02, x, 0.3, z, 1, 0.85, 1, 0), color: colors[(i + (z > 0 ? 1 : 0)) % colors.length] });
    parts.push({ geo: ball(0.025, x, 0.33, z, 1, 1, 1, 0), color: C.cob });
  }
  return unit(merge(parts), 0.15);
}

/** Clipped topiary in a terracotta pot: a ball, a cone or two tiers. */
export function topiaryGeometry(seed, kind = 'ball') {
  const parts = [
    { geo: cyl(0.17, 0.13, 0.2, 0, 0.1, 0, 10), color: C.pot },
    { geo: cyl(0.03, 0.035, 0.3, 0, 0.3, 0, 6), color: PALETTE.trunkDark }
  ];
  if (kind === 'cone') parts.push({ geo: cyl(0.0, 0.3, 0.72, 0, 0.76, 0, 10), color: C.hedge });
  else if (kind === 'tiers') { parts.push({ geo: ball(0.27, 0, 0.6, 0, 1, 0.9, 1), color: C.hedge }); parts.push({ geo: ball(0.17, 0, 0.98, 0, 1, 0.9, 1), color: C.hedgeLight }); }
  else parts.push({ geo: ball(0.3, 0, 0.68, 0, 1, 0.95, 1), color: C.hedge });
  return unit(merge(parts), 0.25);
}

/** A greenhouse: pale glass walls and roof on a white frame. */
export function greenhouseGeometry(seed) {
  const parts = [{ geo: box(1.2, 0.6, 0.8, 0, 0.3, 0), color: C.glass }];
  for (const x of [-0.6, -0.2, 0.2, 0.6]) for (const z of [-0.4, 0.4]) parts.push({ geo: box(0.035, 0.62, 0.035, x, 0.31, z), color: C.frame });
  for (const z of [-0.4, 0.4]) parts.push({ geo: box(1.24, 0.035, 0.035, 0, 0.6, z), color: C.frame });
  for (const x of [-0.6, 0.6]) parts.push({ geo: box(0.035, 0.035, 0.84, x, 0.6, 0), color: C.frame });
  parts.push({ geo: box(1.24, 0.04, 0.84, 0, 0.02, 0), color: C.frame });
  const shape = new THREE.Shape([new THREE.Vector2(-0.42, 0), new THREE.Vector2(0.42, 0), new THREE.Vector2(0, 0.3)]);
  const roof = new THREE.ExtrudeGeometry(shape, { depth: 1.24, bevelEnabled: false });
  roof.rotateY(Math.PI / 2);
  roof.translate(-0.62, 0.6, 0);
  parts.push({ geo: roof, color: tint(C.glass, 0.04) });
  parts.push({ geo: box(1.26, 0.035, 0.04, 0, 0.9, 0), color: C.frame });
  for (const x of [-0.3, 0, 0.3]) for (const s of [-1, 1]) { const bar = box(0.03, 0.03, 0.5, x, 0, s * 0.21); bar.rotateX(s * 0.62); bar.translate(0, 0.75, 0); parts.push({ geo: bar, color: C.frame }); }
  parts.push({ geo: box(0.26, 0.5, 0.03, 0, 0.25, 0.41), color: tint(C.frame, -0.06) });
  return unit(merge(parts), 0.1);
}

// ---- scattering -------------------------------------------------------------------------------
/**
 * Dress every district. `isClear(x, z, margin)` keeps props off roads and
 * buildings, `onGround` keeps them on flat valley ground, `treePts` is the
 * list of trees already planted (large props keep away from them, and the
 * orchard adds its apple trees to it).
 */
export function buildDistricts(group, { rng, terrain, isClear, onGround, inLake, treePts }) {
  const fields = [];
  const clearings = [];   // {x, z, r}: corn fields and building footprints, where the meadow grass is not sown
  const F = (geo, cap, castShadow = true) => { const f = new InstancedField(geo, cap, undefined, { castShadow }); fields.push(f); return f; };
  const TAU = Math.PI * 2;
  const heightOk = (x, z) => { const y = terrain.heightAt(x, z); return y > -3 && y < 26 && terrain.slopeAt(x, z) < 0.5; };
  const ok = (d, x, z, margin) => districtAt(x, z) === d.theme && onGround(x, z) && !inLake(x, z) && isClear(x, z, margin) && heightOk(x, z);
  const spotIn = (d) => { const r = Math.sqrt(rng()) * d.radius, a = rng() * TAU; return { x: d.center.x + Math.cos(a) * r, z: d.center.z + Math.sin(a) * r }; };
  const farFrom = (pts, x, z, gap) => !pts.some((p) => Math.hypot(p.x - x, p.z - z) < gap);
  const used = [];     // big props, so that nothing is placed inside them

  /** Scatter `count` instances in district `d`, picking a field per instance. */
  function scatter(d, pick, count, { margin = 2, gap = 3, scale = [1, 1], tilt = 0, yaw = null, near = null, treeGap = 0, big = 0, tries = 25 } = {}) {
    const pts = [];
    let n = 0, t = 0;
    while (n < count && t < count * tries) {
      t++;
      const { x, z } = spotIn(d);
      if (!ok(d, x, z, margin) || !farFrom(pts, x, z, gap) || !farFrom(used, x, z, big ? big + 2 : 2)) continue;
      if (near) { const nr = terrain.distToNetwork(x, z); if (nr < near[0] || nr > near[1]) continue; }
      if (treeGap && !farFrom(treePts, x, z, treeGap)) continue;
      pts.push({ x, z });
      if (big) { used.push({ x, z, r: big }); clearings.push({ x, z, r: big * 0.8 }); }
      const s = scale[0] + rng() * (scale[1] - scale[0]);
      pick(n).add(x, terrain.heightAt(x, z) - 0.03, z, s, yaw ?? rng() * TAU, (rng() - 0.5) * tilt, (rng() - 0.5) * tilt);
      n++;
    }
    return pts;
  }

  /** A run of fence segments from a random start, stopping at the first obstacle. */
  function fenceRuns(d, field, runs, { len = 2.2, segs = [3, 7], margin = 1.3 } = {}) {
    for (let r = 0; r < runs; r++) {
      let start = null;
      for (let t = 0; t < 30 && !start; t++) { const p = spotIn(d); if (ok(d, p.x, p.z, margin)) start = p; }
      if (!start) continue;
      const a = rng() * TAU, n = segs[0] + Math.floor(rng() * (segs[1] - segs[0] + 1));
      for (let i = 0; i < n; i++) {
        const x0 = start.x + Math.cos(a) * i * len, z0 = start.z + Math.sin(a) * i * len;
        const x1 = x0 + Math.cos(a) * len, z1 = z0 + Math.sin(a) * len;
        if (!ok(d, x0, z0, margin) || !ok(d, x1, z1, margin) || !farFrom(used, (x0 + x1) / 2, (z0 + z1) / 2, 3)) break;
        const y = Math.min(terrain.heightAt(x0, z0), terrain.heightAt(x1, z1));
        field.add(x0, y - 0.05, z0, len / 2, -a);
      }
    }
  }

  for (const d of DISTRICTS) {
    let seed = 2000;
    if (d.theme === 'warehouse') {
      const sheds = F(shedGeometry(seed++), 6);
      const containers = C.containers.map((c) => F(containerGeometry(seed++, c), 8));
      const crates = [0, 1, 2].map(() => F(crateStackGeometry(seed++), 30));
      const pallets = [0, 1].map(() => F(palletSacksGeometry(seed++), 24));
      const drums = C.drums.map((c) => F(drumGeometry(seed++, c), 24));
      scatter(d, () => sheds, 5, { margin: 8, gap: 18, scale: [5, 6.5], big: 6, treeGap: 6 });
      // containers lie near the roads, a few stacked two high
      const cPts = scatter(d, (i) => containers[i % containers.length], 14, { margin: 4.5, gap: 7, scale: [2.4, 2.6], big: 3.5, treeGap: 4, near: [4, 26] });
      for (const [i, p] of cPts.entries()) if (rng() < 0.35) containers[(i + 2) % containers.length].add(p.x, terrain.heightAt(p.x, p.z) - 0.03 + 2.5, p.z, 2.5, 0);
      scatter(d, (i) => crates[i % 3], 45, { margin: 2.2, gap: 3.2, scale: [1.4, 2.6], near: [2.5, 40] });
      scatter(d, (i) => pallets[i % 2], 28, { margin: 2.2, gap: 3.2, scale: [1.3, 1.9], near: [2.5, 40] });
      const dPts = scatter(d, (i) => drums[i % drums.length], 30, { margin: 1.8, gap: 2.6, scale: [0.95, 1.1], tilt: 0.05 });
      for (const [i, p] of dPts.entries()) if (rng() < 0.5) { const a = rng() * TAU; const x = p.x + Math.cos(a) * 0.75, z = p.z + Math.sin(a) * 0.75; if (ok(d, x, z, 1.4)) drums[(i + 1) % drums.length].add(x, terrain.heightAt(x, z) - 0.03, z, 1.0, rng() * TAU); }
    } else if (d.theme === 'garden') {
      const houses = F(greenhouseGeometry(seed++), 6);
      const beds = C.blossoms.map((c, i) => F(flowerBedGeometry(seed++, [c, C.blossoms[(i + 2) % C.blossoms.length], C.blossoms[(i + 4) % C.blossoms.length]]), 30));
      const topiary = ['ball', 'cone', 'tiers', 'ball', 'cone'].map((k) => F(topiaryGeometry(seed++, k), 40));
      const fence = F(fenceGeometry(seed++, C.fenceWhite), 120);
      scatter(d, () => houses, 4, { margin: 8, gap: 24, scale: [4.6, 5.4], big: 5, treeGap: 5 });
      scatter(d, (i) => beds[i % beds.length], 70, { margin: 2.4, gap: 3.4, scale: [2.6, 3.2], near: [2, 45] });
      scatter(d, (i) => topiary[i % topiary.length], 90, { margin: 1.5, gap: 2.4, scale: [1.6, 2.6], near: [1.5, 50] });
      fenceRuns(d, fence, 14, { len: 2.2, segs: [3, 6] });
    } else if (d.theme === 'orchard') {
      const apples = [0xe0564a, 0xf0b84a].map((fruit, i) => F(treeGeometry('round', seed++, PALETTE.leaf[i + 1], null, { fruit }), 60));
      const corn = [0, 1, 2].map(() => F(cornStalkGeometry(seed++), 260, false));
      const bales = F(hayBaleGeometry(seed++), 20);
      const fence = F(fenceGeometry(seed++, C.woodDark), 120);
      // apple trees in rows
      for (let r = 0; r < 10; r++) {
        let c = null;
        for (let t = 0; t < 40 && !c; t++) { const p = spotIn(d); if (ok(d, p.x, p.z, 4)) c = p; }
        if (!c) continue;
        const a = rng() * TAU, rows = 2 + Math.floor(rng() * 2), cols = 3 + Math.floor(rng() * 3);
        for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
          const u = (i - (rows - 1) / 2) * 6, v = (j - (cols - 1) / 2) * 5.5;
          const x = c.x + Math.cos(a) * v - Math.sin(a) * u, z = c.z + Math.sin(a) * v + Math.cos(a) * u;
          if (!ok(d, x, z, 4) || !farFrom(treePts, x, z, 4) || !farFrom(used, x, z, 5)) continue;
          treePts.push({ x, z, y: terrain.heightAt(x, z), near: terrain.distToNetwork(x, z) });
          apples[(i + j) % 2].add(x, terrain.heightAt(x, z) - 0.1, z, 5.5 + rng() * 1.5, rng() * TAU, (rng() - 0.5) * 0.04);
        }
      }
      // corn fields: blocks of stalks in rows
      for (let f = 0; f < 5; f++) {
        let c = null;
        for (let t = 0; t < 40 && !c; t++) { const p = spotIn(d); if (ok(d, p.x, p.z, 4) && farFrom(treePts, p.x, p.z, 5)) c = p; }
        if (!c) continue;
        const a = rng() * TAU, rows = 6 + Math.floor(rng() * 4), cols = 7 + Math.floor(rng() * 5);
        used.push({ x: c.x, z: c.z, r: 5 });
        clearings.push({ x: c.x, z: c.z, r: Math.hypot(rows * 1.1, cols * 0.6) / 2 + 0.8 });
        for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
          const u = (i - (rows - 1) / 2) * 1.1, v = (j - (cols - 1) / 2) * 0.6;
          const x = c.x + Math.cos(a) * v - Math.sin(a) * u, z = c.z + Math.sin(a) * v + Math.cos(a) * u;
          if (!ok(d, x, z, 0.8) || !farFrom(treePts, x, z, 2.5)) continue;
          corn[(i * 3 + j) % 3].add(x, terrain.heightAt(x, z) - 0.03, z, 2.4 + rng() * 0.5, rng() * TAU, (rng() - 0.5) * 0.08);
        }
      }
      scatter(d, () => bales, 14, { margin: 2.5, gap: 4, scale: [1.3, 1.6], treeGap: 3, yaw: null });
      fenceRuns(d, fence, 12, { len: 2.4, segs: [3, 7] });
    } else if (d.theme === 'dairy') {
      const cartons = [C.milkBlue, C.milkRed, 0x6fa87a].map((b) => F(milkCartonGeometry(seed++, b), 30));
      const churns = F(milkChurnGeometry(seed++), 60);
      const cows = [0, 1].map(() => F(cowGeometry(seed++), 12));
      const bales = F(hayBaleGeometry(seed++), 16);
      const fence = F(fenceGeometry(seed++, C.fenceWhite), 140);
      scatter(d, (i) => cartons[i % 3], 40, { margin: 2.4, gap: 3.6, scale: [2.2, 3.6], tilt: 0.12, near: [2, 40] });
      const chPts = scatter(d, () => churns, 18, { margin: 1.6, gap: 3, scale: [1.0, 1.15] });
      for (const p of chPts) { const n = 1 + Math.floor(rng() * 3); for (let k = 0; k < n; k++) { const a = rng() * TAU; const x = p.x + Math.cos(a) * 0.7, z = p.z + Math.sin(a) * 0.7; if (ok(d, x, z, 1.3)) churns.add(x, terrain.heightAt(x, z) - 0.03, z, 1.0 + rng() * 0.12, rng() * TAU); } }
      scatter(d, (i) => cows[i % 2], 12, { margin: 3.2, gap: 5.5, scale: [1.45, 1.65], treeGap: 3 });
      scatter(d, () => bales, 10, { margin: 2.5, gap: 4, scale: [1.3, 1.6], treeGap: 3 });
      fenceRuns(d, fence, 16, { len: 2.2, segs: [3, 7] });
    }
  }
  for (const f of fields) group.add(f.finalize());
  return { clearings };
}
