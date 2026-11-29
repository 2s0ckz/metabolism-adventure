import * as THREE from 'three';
import { Character } from './Character.js';

const WALK = 9;
const RUN = 16;

export class Player {
  constructor(scene, spawn, terrain, clamp = (x, z) => ({ x, z })) {
    this.terrain = terrain;
    this.clamp = clamp;   // keeps the explorer on roads and plazas
    this.group = new THREE.Group();
    this.group.position.set(spawn.x, terrain.heightAt(spawn.x, spawn.z, { walk: true }), spawn.z);
    this.heading = 0;        // yaw the character faces (0 = +z, south)
    this.speed = 0;
    this.bounds = 272;       // the kingdom's south-east islets reach z ≈ 265
    this.character = new Character();
    this.group.add(this.character.group);

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.8, 18), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;
    this.group.add(shadow);

    scene.add(this.group);
  }

  get position() { return this.group.position; }
  get running() { return this.speed > WALK + 2; }

  teleport(x, z) {
    this.group.position.set(x, this.terrain.heightAt(x, z, { walk: true }), z);
    this.speed = 0;
  }

  emote(name) { this.character.emote(name); }

  /** In first person the body is hidden (the camera sits at eye height). */
  setFirstPerson(on) { this.character.group.visible = !on; }

  /** axis: {x,z} camera-relative; camYaw: camera yaw in radians */
  update(dt, axis, camYaw, running) {
    const moving = axis.x !== 0 || axis.z !== 0;
    const target = moving ? (running ? RUN : WALK) : 0;
    this.speed += (target - this.speed) * Math.min(1, dt * 10);

    if (moving) {
      const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
      const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
      const dx = fx * axis.z + rx * axis.x;
      const dz = fz * axis.z + rz * axis.x;
      const desired = Math.atan2(dx, dz);
      this.heading = lerpAngle(this.heading, desired, Math.min(1, dt * 12));
    }
    const p = this.group.position;
    const nx = THREE.MathUtils.clamp(p.x + Math.sin(this.heading) * this.speed * dt, -this.bounds, this.bounds);
    const nz = THREE.MathUtils.clamp(p.z + Math.cos(this.heading) * this.speed * dt, -this.bounds, this.bounds);
    const c = this.clamp(nx, nz, p.x, p.z);
    // sliding along a kerb: if the clamp removed most of the motion, slow the animation too
    const moved = Math.hypot(c.x - p.x, c.z - p.z);
    const wanted = Math.hypot(nx - p.x, nz - p.z);
    if (wanted > 1e-4 && moved < wanted * 0.35) this.speed *= 0.9;
    p.x = c.x; p.z = c.z;
    p.y += (this.terrain.heightAt(p.x, p.z, { walk: true }) - p.y) * Math.min(1, dt * 14);   // walkways float over the cloud
    this.group.rotation.y = this.heading;

    const state = this.speed < 0.6 ? 'Idle' : this.speed > WALK + 2 ? 'Running' : 'Walking';
    this.character.setMotion(state);
    this.character.update(dt, state === 'Running' ? this.speed / RUN : this.speed / WALK);
  }
}

function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
