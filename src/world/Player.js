import * as THREE from 'three';
import { Character } from './Character.js';

const WALK = 9;
const RUN = 16;
const GRAVITY = 22;
const JUMP_SPEED = 8.6;     // apex ≈ 1.7 m: enough to clear a road-closed barricade (1.3 m)

export class Player {
  constructor(scene, spawn, terrain, clamp = (x, z) => ({ x, z })) {
    this.terrain = terrain;
    this.clamp = clamp;   // keeps the explorer on roads and plazas; receives (x, z, prevX, prevZ, heightAboveGround)
    this.liftAt = null;   // optional (x, z) -> metres the walking surface is raised (a bridge over another walkway)
    this.group = new THREE.Group();
    this.group.position.set(spawn.x, terrain.heightAt(spawn.x, spawn.z, { walk: true }), spawn.z);
    this.heading = 0;        // yaw the character faces (0 = +z, south)
    this.speed = 0;
    this.groundY = this.group.position.y;
    this.airY = 0;           // height of the feet above the walking surface while jumping
    this.vy = 0;
    this.onLand = null;      // callback when a jump ends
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

  surfaceY(x, z) {
    return this.terrain.heightAt(x, z, { walk: true }) + (this.liftAt ? this.liftAt(x, z) : 0);
  }

  teleport(x, z) {
    this.groundY = this.surfaceY(x, z);
    this.group.position.set(x, this.groundY, z);
    this.speed = 0;
    this.airY = 0;
    this.vy = 0;
  }

  get airborne() { return this.airY > 0.001 || this.vy > 0; }

  /** A hop, from the ground only. Returns true when the jump started. */
  jump() {
    if (this.airborne) return false;
    this.vy = JUMP_SPEED;
    this.airY = 0.001;
    return true;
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
    const c = this.clamp(nx, nz, p.x, p.z, this.airY);
    // sliding along a kerb: if the clamp removed most of the motion, slow the animation too
    const moved = Math.hypot(c.x - p.x, c.z - p.z);
    const wanted = Math.hypot(nx - p.x, nz - p.z);
    if (wanted > 1e-4 && moved < wanted * 0.35) this.speed *= 0.9;
    p.x = c.x; p.z = c.z;

    // a jump: simple ballistic hop above the walking surface
    if (this.airborne) {
      this.vy -= GRAVITY * dt;
      this.airY += this.vy * dt;
      if (this.airY <= 0) { this.airY = 0; this.vy = 0; this.onLand?.(); }
    }
    this.groundY += (this.surfaceY(p.x, p.z) - this.groundY) * Math.min(1, dt * 14);   // walkways float over the cloud
    p.y = this.groundY + this.airY;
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
