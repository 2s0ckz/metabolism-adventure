import * as THREE from 'three';
import { buildMolecule } from '../world/molecules.js';
import { nodeById } from '../graph.js';
import { NODE_POSITIONS, WORLD } from '../data/layout.js';

/**
 * The molecule you carry. Molecules sit on glowing pads at plazas (a pad can be
 * placed on the side of the plaza that faces a given road); once picked up the
 * molecule floats in the explorer's hands as a child of the camera. Enzyme
 * roads transform it with a burst; the destination shows a delivery pad with a
 * ghost of the product due.
 */
export class Cargo {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.pads = [];           // { group, nodeId, id }
    this.held = null;
    this.heldId = null;
    this.dropoff = null;
    this.bursts = [];
    this.time = 0;
    this.padMat = new THREE.MeshStandardMaterial({ color: 0xffcc4d, emissive: 0xffb020, emissiveIntensity: 1.2, roughness: 0.4, metalness: 0.2 });
  }

  /** Pad position on the ring: toward `towardNode` if given, else east of the pedestal. */
  padPosition(nodeId, towardNode = null) {
    const p = NODE_POSITIONS[nodeId];
    const r = WORLD.plazaInner + 0.8;
    let dx = 1, dz = 0;
    if (towardNode && NODE_POSITIONS[towardNode]) {
      const q = NODE_POSITIONS[towardNode];
      const len = Math.hypot(q.x - p.x, q.z - p.z) || 1;
      dx = (q.x - p.x) / len; dz = (q.z - p.z) / len;
    }
    return new THREE.Vector3(p.x + dx * r, 0.45, p.z + dz * r);
  }

  molecule(id, height) {
    const m = nodeById[id];
    return buildMolecule(m.smiles || 'C', { seed: m.id.length * 7 + m.name.length, height });
  }

  // ---- pads -------------------------------------------------------------------------
  spawnAt(nodeId, metaboliteId, towardNode = null) {
    const g = new THREE.Group();
    g.position.copy(this.padPosition(nodeId, towardNode));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 10, 48), this.padMat);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.05, 40), new THREE.MeshBasicMaterial({ color: 0xffcc4d, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }));
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.02;
    g.add(disc);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.0, 14, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffcc4d, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    beam.position.y = 7;
    g.add(beam);
    const mol = this.molecule(metaboliteId, 1.3);
    mol.position.y = 0.9;
    g.add(mol);
    g.userData.mol = mol;
    this.scene.add(g);
    const pad = { group: g, nodeId, id: metaboliteId };
    this.pads.push(pad);
    return pad;
  }

  /** The closest pad within reach, or null. Only while the hands are empty. */
  nearestPad(playerPos, range = 3.2) {
    if (this.held) return null;
    let best = null, bestD = range;
    for (const pad of this.pads) {
      const d = Math.hypot(playerPos.x - pad.group.position.x, playerPos.z - pad.group.position.z);
      if (d < bestD) { bestD = d; best = pad; }
    }
    return best;
  }

  pickUpPad(pad) {
    this.scene.remove(pad.group);
    this.pads = this.pads.filter((p) => p !== pad);
    this.hold(pad.id);
    this.burst(this.camera.position.clone().add(new THREE.Vector3(0, -0.6, 0)), 0xffcc4d);
    return pad.id;
  }

  removePads() {
    for (const pad of this.pads) this.scene.remove(pad.group);
    this.pads = [];
  }

  // ---- held molecule --------------------------------------------------------------------
  hold(id) {
    if (this.held) this.camera.remove(this.held);
    const mol = this.molecule(id, 0.55);
    mol.position.set(0.52, -0.62, -1.35);
    mol.userData.pop = 1;
    this.camera.add(mol);
    this.held = mol;
    this.heldId = id;
  }

  /** The enzyme acted: swap the held molecule for the product with a burst. */
  transformTo(id) {
    if (!this.held) return;
    const worldPos = new THREE.Vector3();
    this.held.getWorldPosition(worldPos);
    this.hold(id);
    this.held.userData.pop = 0.0001;
    this.burst(worldPos, 0x9fe6c8);
  }

  /** Put the held molecule down (no pad). */
  dropHeld() {
    if (this.held) { this.camera.remove(this.held); this.held = null; this.heldId = null; }
  }

  canDeliver(playerPos, targetNode) {
    if (!this.held || !this.dropoff) return false;
    const p = NODE_POSITIONS[targetNode];
    return Math.hypot(playerPos.x - p.x, playerPos.z - p.z) < WORLD.arriveRadius;
  }

  deliver() {
    const id = this.heldId;
    this.dropHeld();
    if (this.dropoff) { this.burst(this.dropoff.position.clone().add(new THREE.Vector3(0, 1, 0)), 0xffcc4d, 90); this.scene.remove(this.dropoff); this.dropoff = null; }
    return id;
  }

  // ---- delivery pad -------------------------------------------------------------------------
  showDropoff(nodeId, metaboliteId) {
    if (this.dropoff) this.scene.remove(this.dropoff);
    const g = new THREE.Group();
    g.position.copy(this.padPosition(nodeId));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 10, 48), new THREE.MeshStandardMaterial({ color: 0x5ee0c1, emissive: 0x3fd0a8, emissiveIntensity: 1.2, roughness: 0.4 }));
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.0, 14, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x5ee0c1, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    beam.position.y = 7;
    g.add(beam);
    const ghost = this.molecule(metaboliteId, 1.3);
    ghost.traverse((o) => {
      if (o.isMesh || o.isInstancedMesh) {
        o.material = new THREE.MeshStandardMaterial({ color: 0x9fe6c8, emissive: 0x5ee0c1, emissiveIntensity: 0.5, transparent: true, opacity: 0.35, depthWrite: false });
      }
    });
    ghost.position.y = 0.9;
    g.add(ghost);
    g.userData.mol = ghost;
    this.scene.add(g);
    this.dropoff = g;
  }

  // ---- effects ----------------------------------------------------------------------------------
  /** Sparks in a currency's colour from the molecule in hand: rising when it is made, falling when it is spent. */
  yieldBurst(color, gain = true, count = 36) {
    const p = new THREE.Vector3();
    if (this.held) this.held.getWorldPosition(p);
    else { const d = new THREE.Vector3(); this.camera.getWorldDirection(d); p.copy(this.camera.position).add(d.multiplyScalar(1.4)); p.y -= 0.5; }
    this.burst(p, color, count, gain ? 3.2 : -1.2);
  }

  burst(position, color, count = 60, lift = 0) {
    const pos = new Float32Array(count * 3), vel = [];
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).normalize().multiplyScalar(1.5 + Math.random() * 2.5);
      if (lift) { v.x *= 0.45; v.z *= 0.45; v.y = lift + Math.random() * Math.abs(lift) * 0.6; }
      vel.push(v);
      pos[i * 3] = position.x; pos[i * 3 + 1] = position.y; pos[i * 3 + 2] = position.z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color, size: 0.16, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(geo, mat);
    this.scene.add(pts);
    this.bursts.push({ pts, vel, life: 0 });
  }

  clear() {
    this.removePads();
    this.dropHeld();
    if (this.dropoff) { this.scene.remove(this.dropoff); this.dropoff = null; }
  }

  update(dt) {
    this.time += dt;
    const t = this.time;
    for (const pad of this.pads) {
      pad.group.userData.mol.rotation.y = t * 0.8;
      pad.group.userData.mol.position.y = 0.9 + Math.sin(t * 2) * 0.12;
    }
    if (this.dropoff) {
      this.dropoff.userData.mol.rotation.y = t * 0.8;
      this.dropoff.userData.mol.position.y = 0.9 + Math.sin(t * 2) * 0.12;
    }
    if (this.held) {
      this.held.rotation.y = t * 0.6;
      this.held.position.y = -0.62 + Math.sin(t * 2.4) * 0.02;
      if (this.held.userData.pop < 1) {
        this.held.userData.pop = Math.min(1, this.held.userData.pop + dt * 2.5);
        const s = 1 + Math.sin(this.held.userData.pop * Math.PI) * 0.35;
        this.held.scale.setScalar(this.held.userData.pop * s);
      }
    }
    for (const b of this.bursts) {
      b.life += dt;
      const arr = b.pts.geometry.attributes.position.array;
      for (let i = 0; i < b.vel.length; i++) {
        arr[i * 3] += b.vel[i].x * dt; arr[i * 3 + 1] += (b.vel[i].y - b.life * 2) * dt; arr[i * 3 + 2] += b.vel[i].z * dt;
      }
      b.pts.geometry.attributes.position.needsUpdate = true;
      b.pts.material.opacity = Math.max(0, 1 - b.life / 0.9);
    }
    this.bursts = this.bursts.filter((b) => { if (b.life > 0.9) { this.scene.remove(b.pts); return false; } return true; });
  }
}
