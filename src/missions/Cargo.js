import * as THREE from 'three';
import { buildMolecule } from '../world/molecules.js';
import { nodeById } from '../graph.js';
import { NODE_POSITIONS, WORLD } from '../data/layout.js';

/**
 * The thing you carry on a delivery. A molecule sits on a glowing pad at the
 * start plaza; once picked up it floats in the explorer's hands (a child of
 * the camera). Each enzyme road transforms it into the product with a burst,
 * and the destination shows a delivery pad with a ghost of the product due.
 */
export class Cargo {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.pad = null;          // pick-up pad group (world)
    this.held = null;         // molecule group held in front of the camera
    this.heldId = null;
    this.dropoff = null;      // delivery pad group (world)
    this.bursts = [];
    this.time = 0;
    this.padMat = new THREE.MeshStandardMaterial({ color: 0xffcc4d, emissive: 0xffb020, emissiveIntensity: 1.2, roughness: 0.4, metalness: 0.2 });
  }

  // ---- placement helpers -----------------------------------------------------------
  padPosition(nodeId) {
    const p = NODE_POSITIONS[nodeId];
    const r = WORLD.plazaInner + 0.8;    // just inside the walkable ring, beside the pedestal
    return new THREE.Vector3(p.x + r, 0.45, p.z);
  }

  molecule(id, height) {
    const m = nodeById[id];
    return buildMolecule(m.smiles || 'C', { seed: m.id.length * 7 + m.name.length, height });
  }

  // ---- pick-up pad -------------------------------------------------------------------
  spawnAt(nodeId, metaboliteId) {
    if (this.pad) { this.scene.remove(this.pad); this.pad = null; }
    const g = new THREE.Group();
    g.position.copy(this.padPosition(nodeId));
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
    this.pad = g;
    this.padNode = nodeId;
    this.padId = metaboliteId;
  }

  canPickUp(playerPos) {
    return !!this.pad && !this.held && Math.hypot(playerPos.x - this.pad.position.x, playerPos.z - this.pad.position.z) < 3.2;
  }

  pickUp() {
    if (!this.pad) return null;
    const id = this.padId;
    this.scene.remove(this.pad);
    this.pad = null;
    this.hold(id);
    this.burst(this.camera.position.clone().add(new THREE.Vector3(0, -0.6, 0)), 0xffcc4d);
    return id;
  }

  // ---- held molecule --------------------------------------------------------------------
  hold(id) {
    if (this.held) this.camera.remove(this.held);
    const mol = this.molecule(id, 0.55);
    mol.position.set(0.52, -0.62, -1.35);
    mol.userData.pop = 1;              // scale punch on arrival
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
    this.held.userData.pop = 0.0001;   // grows in from nothing
    this.burst(worldPos, 0x9fe6c8);
  }

  canDeliver(playerPos, targetNode) {
    if (!this.held || !this.dropoff) return false;
    const p = NODE_POSITIONS[targetNode];
    return Math.hypot(playerPos.x - p.x, playerPos.z - p.z) < WORLD.arriveRadius;
  }

  deliver() {
    const id = this.heldId;
    if (this.held) { this.camera.remove(this.held); this.held = null; this.heldId = null; }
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
    // ghost of the product that is due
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
  burst(position, color, count = 60) {
    const pos = new Float32Array(count * 3), vel = [];
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).normalize().multiplyScalar(1.5 + Math.random() * 2.5);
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
    if (this.pad) { this.scene.remove(this.pad); this.pad = null; }
    if (this.held) { this.camera.remove(this.held); this.held = null; this.heldId = null; }
    if (this.dropoff) { this.scene.remove(this.dropoff); this.dropoff = null; }
  }

  update(dt) {
    this.time += dt;
    const t = this.time;
    for (const g of [this.pad, this.dropoff]) {
      if (!g) continue;
      g.userData.mol.rotation.y = t * 0.8;
      g.userData.mol.position.y = 0.9 + Math.sin(t * 2) * 0.12;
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
