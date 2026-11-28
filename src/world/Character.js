import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ASSET_BASE } from './textures.js';

// Realistic rigged human from the three.js examples (MIT): Idle / Walk / Run.
const MODEL_URL = ASSET_BASE + 'models/gltf/Soldier.glb';
const TARGET_HEIGHT = 2.5;
const CLIP = { Idle: 'Idle', Walking: 'Walk', Running: 'Run' };

/**
 * Animated explorer. Falls back to a simple primitive figure if the download
 * fails. `setMotion` crossfades between locomotion states; `emote` is a hook
 * for one-shot reactions (this model has none, so it is a no-op).
 */
export class Character {
  constructor(onReady) {
    this.group = new THREE.Group();
    this.mixer = null;
    this.actions = {};
    this.current = null;
    this.state = 'Idle';
    this.emoting = false;
    this.ready = false;
    this.buildFallback();
    new GLTFLoader().load(MODEL_URL, (gltf) => {
      this.group.remove(this.fallback);
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const h = box.max.y - box.min.y;
      const k = TARGET_HEIGHT / h;
      model.scale.setScalar(k);
      model.position.y = -box.min.y * k;
      model.rotation.y = Math.PI; // the soldier faces -z; our forward is +z
      model.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = false;
          o.frustumCulled = false;
          if (o.material) { o.material.envMapIntensity = 0.7; o.material.roughness = Math.min(1, (o.material.roughness ?? 0.8) + 0.1); }
        }
      });
      this.group.add(model);
      this.mixer = new THREE.AnimationMixer(model);
      for (const clip of gltf.animations) this.actions[clip.name] = this.mixer.clipAction(clip);
      this.current = this.actions[CLIP.Idle];
      this.current?.play();
      this.ready = true;
      onReady?.();
    }, undefined, (err) => { console.warn('Character model failed to load, using fallback', err); });
  }

  buildFallback() {
    const g = new THREE.Group();
    const coat = new THREE.MeshStandardMaterial({ color: 0x4a5a6a, roughness: 0.8 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.9, 6, 12), coat);
    body.position.y = 1.2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd9b48f }));
    head.position.y = 2.15;
    for (const m of [body, head]) m.castShadow = true;
    g.add(body, head);
    this.fallback = g;
    this.group.add(g);
  }

  fadeTo(name, duration = 0.3) {
    const next = this.actions[name];
    if (!next || next === this.current) return;
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(duration).play();
    if (this.current) this.current.fadeOut(duration);
    this.current = next;
  }

  /** 'Idle' | 'Walking' | 'Running' */
  setMotion(state) {
    this.state = state;
    if (!this.ready) return;
    this.fadeTo(CLIP[state] || CLIP.Idle, 0.25);
  }

  emote() { /* no emote clips on this model */ }

  update(dt, speedFactor = 1) {
    if (this.mixer) {
      if (this.current && this.state !== 'Idle') this.current.setEffectiveTimeScale(THREE.MathUtils.clamp(speedFactor, 0.6, 1.4));
      this.mixer.update(dt);
    }
  }
}
