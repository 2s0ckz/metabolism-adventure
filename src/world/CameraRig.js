import * as THREE from 'three';

/**
 * First-person camera at the explorer's eye height. Turn with the captured
 * mouse, by dragging, or with the arrow keys; gentle head bob while walking.
 */
export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.mode = 'first';
    this.yaw = Math.PI;      // 0 = looking north (-z), PI = south down the valley
    this.pitch = 0.0;        // 0 = level, + = up
    this.eyeHeight = 1.72;
    this.bob = 0;
    this.sensitivity = 0.0028;
    this.keyTurnSpeed = 1.9;   // radians per second with the arrow keys
  }

  snapTo() { /* nothing to settle: the camera is bolted to the explorer */ }

  /** Direction the explorer faces, as a heading (atan2 of x, z). */
  get facingHeading() { return this.yaw + Math.PI; }

  update(dt, playerPos, look, moving, keyTurn = { x: 0, y: 0 }, speed = 0) {
    this.yaw -= look.dx * this.sensitivity + keyTurn.x * this.keyTurnSpeed * dt;
    this.pitch = THREE.MathUtils.clamp(this.pitch - look.dy * this.sensitivity + keyTurn.y * this.keyTurnSpeed * 0.6 * dt, -1.25, 1.25);
    this.bob += dt * (moving ? 7 + speed * 0.35 : 0);
    const amp = Math.min(1, speed / 9);
    const bobY = moving ? Math.sin(this.bob) * 0.045 * amp : 0;
    const bobX = moving ? Math.cos(this.bob * 0.5) * 0.025 * amp : 0;
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const eye = new THREE.Vector3(playerPos.x, playerPos.y + this.eyeHeight + bobY, playerPos.z).addScaledVector(right, bobX);
    this.camera.position.lerp(eye, Math.min(1, dt * 30));
    const fwd = new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    this.camera.lookAt(this.camera.position.clone().add(fwd));
  }
}
