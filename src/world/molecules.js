import * as THREE from 'three';
import { mulberry32 } from './noise.js';
import { nearCameraDiscard } from './assets.js';

/**
 * Ball-and-stick molecule sculptures generated from SMILES strings.
 * A small SMILES parser builds the atom graph (heavy atoms only), a 3D
 * force layout spreads it into a plausible shape (bond springs, 1-3 angle
 * springs, pairwise repulsion), and the result is rendered with instanced
 * enamel atoms (CPK colours) on bronze bonds.
 */

// CPK colours, softened toward the pastel palette
const CPK = { C: 0x5a5e66, O: 0xe07a6a, N: 0x6f8fd6, P: 0xe8a35c, S: 0xdccb5e, H: 0xf2f2f2 };
const RADIUS = { C: 0.34, O: 0.32, N: 0.32, P: 0.42, S: 0.4, H: 0.2 };

/** Minimal SMILES: organic atoms, bracket atoms, branches, ring closures, bond orders. */
export function parseSmiles(s) {
  const atoms = [], bonds = [];
  const stack = [];
  const rings = {};
  let prev = -1, order = 1, i = 0;
  const addAtom = (el) => {
    atoms.push({ el });
    const id = atoms.length - 1;
    if (prev >= 0) bonds.push({ a: prev, b: id, order });
    prev = id; order = 1;
    return id;
  };
  while (i < s.length) {
    const c = s[i];
    if (c === '(') { stack.push(prev); i++; }
    else if (c === ')') { prev = stack.pop(); i++; }
    else if (c === '=') { order = 2; i++; }
    else if (c === '#') { order = 3; i++; }
    else if (c === '-' || c === '/' || c === '\\') { order = 1; i++; }
    else if (c === '[') {
      const j = s.indexOf(']', i);
      const inner = s.slice(i + 1, j);
      const el = (inner.match(/[A-Z][a-z]?/) || ['C'])[0];
      addAtom(el);
      i = j + 1;
    } else if (/[0-9]/.test(c) || c === '%') {
      let num;
      if (c === '%') { num = s.slice(i + 1, i + 3); i += 3; } else { num = c; i++; }
      if (rings[num] !== undefined) { bonds.push({ a: rings[num], b: prev, order }); order = 1; delete rings[num]; }
      else rings[num] = prev;
    } else if (/[A-Z]/.test(c)) {
      let el = c;
      if (/[a-z]/.test(s[i + 1] || '') && ['Cl', 'Br'].includes(c + s[i + 1])) { el = c + s[i + 1]; i++; }
      addAtom(el);
      i++;
    } else if (/[a-z]/.test(c)) { addAtom(c.toUpperCase()); i++; }   // aromatic
    else i++;
  }
  return { atoms, bonds };
}

/** 3D force-directed layout; returns an array of Vector3 (bond length ~1). */
export function layout3D({ atoms, bonds }, seed = 1, iterations = 420) {
  const rng = mulberry32(seed);
  const n = atoms.length;
  const pos = atoms.map(() => new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(Math.cbrt(n) * 1.2));
  const adj = atoms.map(() => []);
  for (const b of bonds) { adj[b.a].push(b.b); adj[b.b].push(b.a); }
  // 1-3 pairs (share a neighbour) want to sit ~1.7 apart: roughly tetrahedral / trigonal angles
  const pairs13 = new Set();
  for (let c = 0; c < n; c++) for (const a of adj[c]) for (const b of adj[c]) if (a < b) pairs13.add(a * n + b);
  const f = atoms.map(() => new THREE.Vector3());
  const d = new THREE.Vector3();
  for (let it = 0; it < iterations; it++) {
    const step = 0.08 * (1 - it / iterations) + 0.01;
    for (const v of f) v.set(0, 0, 0);
    for (const b of bonds) {
      d.subVectors(pos[b.b], pos[b.a]);
      const L = d.length() || 1e-4;
      const target = b.order === 1 ? 1.0 : 0.9;
      d.multiplyScalar((L - target) / L * 0.5);
      f[b.a].add(d); f[b.b].sub(d);
    }
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
      d.subVectors(pos[b], pos[a]);
      const L = d.length() || 1e-4;
      const is13 = pairs13.has(a * n + b);
      if (is13) {
        d.multiplyScalar((L - 1.7) / L * 0.25);
        f[a].add(d); f[b].sub(d);
      } else if (L < 2.6) {
        d.multiplyScalar(-0.5 / (L * L * L));
        f[a].add(d); f[b].sub(d);
      }
    }
    for (let a = 0; a < n; a++) { f[a].clampLength(0, 0.6); pos[a].addScaledVector(f[a], step * 6); }
  }
  // centre and orient: largest extent along x, flattest along y
  const centre = new THREE.Vector3();
  for (const p of pos) centre.add(p);
  centre.divideScalar(n);
  for (const p of pos) p.sub(centre);
  return pos;
}

let bondMat = null;
const atomMats = {};
function materials() {
  if (!bondMat) {
    bondMat = nearCameraDiscard(new THREE.MeshStandardMaterial({ color: 0xa88a5c, roughness: 0.5, metalness: 0.6, flatShading: true }), 0.9);
    for (const [el, hex] of Object.entries(CPK)) {
      atomMats[el] = nearCameraDiscard(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55, metalness: 0.05, flatShading: true }), 0.9);
    }
  }
  return { bondMat, atomMats };
}

/**
 * Build a sculpture. `height` is the target height of the molecule in world
 * units; returns a Group with its base at y=0.
 */
export function buildMolecule(smiles, { seed = 1, height = 3 } = {}) {
  const graph = parseSmiles(smiles);
  const pos = layout3D(graph, seed);
  const { bondMat, atomMats } = materials();
  const g = new THREE.Group();

  // scale so the sculpture spans `height`; keep bonds chunky enough to read as metal
  const box = new THREE.Box3();
  for (const p of pos) box.expandByPoint(p);
  const size = box.getSize(new THREE.Vector3());
  const span = Math.max(size.x, size.y, size.z, 1);
  const k = height / span;

  // atoms, instanced per element
  const byEl = {};
  graph.atoms.forEach((a, i) => { (byEl[a.el] ||= []).push(i); });
  const dummy = new THREE.Object3D();
  for (const [el, ids] of Object.entries(byEl)) {
    const r = (RADIUS[el] || 0.3) * k * 1.0;
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(r, 2), atomMats[el] || atomMats.C, ids.length);
    ids.forEach((id, j) => {
      dummy.position.copy(pos[id]).multiplyScalar(k);
      dummy.scale.setScalar(1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      im.setMatrixAt(j, dummy.matrix);
    });
    im.castShadow = true;
    g.add(im);
  }
  // bonds: cylinders between atom centres; double bonds as two offset rods
  const rods = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (const b of graph.bonds) {
    const a = pos[b.a].clone().multiplyScalar(k), c = pos[b.b].clone().multiplyScalar(k);
    const dir = c.clone().sub(a);
    const len = dir.length();
    const mid = a.clone().add(c).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
    const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0.3, 0.9, 0.2)).normalize().multiplyScalar(0.07 * k * 2.2);
    if (b.order >= 2) { rods.push({ mid: mid.clone().add(side), q, len }); rods.push({ mid: mid.clone().sub(side), q, len }); }
    else rods.push({ mid, q, len });
  }
  const rodGeo = new THREE.CylinderGeometry(0.075 * k * 2.2, 0.075 * k * 2.2, 1, 10);
  const im = new THREE.InstancedMesh(rodGeo, bondMat, rods.length);
  rods.forEach((r, j) => {
    dummy.position.copy(r.mid);
    dummy.quaternion.copy(r.q);
    dummy.scale.set(1, r.len, 1);
    dummy.updateMatrix();
    im.setMatrixAt(j, dummy.matrix);
  });
  im.castShadow = true;
  g.add(im);

  // lift so the lowest atom sits at y = 0
  const minY = Math.min(...pos.map((p) => p.y * k)) - 0.35 * k;
  g.position.y = -minY;
  const holder = new THREE.Group();
  holder.add(g);
  holder.userData.atoms = graph.atoms.length;
  return holder;
}
