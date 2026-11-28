import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { loadTexture } from './textures.js';

/**
 * Reflective, animated lake surface. The planar reflection re-renders the
 * scene, so it is only used when the camera is near the lake (a plain water
 * material takes over at a distance) and vegetation is left out of it.
 */
export function buildLake(scene, lake, sunDirection, { waterLevel = -0.7, hideInReflection = () => [] } = {}) {
  const geo = new THREE.CircleGeometry(lake.r + 10, 64);
  const water = new Water(geo, {
    textureWidth: 384,
    textureHeight: 384,
    waterNormals: loadTexture('textures/waternormals.jpg'),
    sunDirection: sunDirection.clone(),
    sunColor: 0xfff4dc,
    waterColor: 0x5fb0c4,   // pastel turquoise
    distortionScale: 1.6,
    fog: true
  });
  water.rotation.x = -Math.PI / 2;
  water.position.set(lake.x, waterLevel, lake.z);
  water.material.uniforms.size.value = 6;
  scene.add(water);

  // The addon renders its planar reflection inside onBeforeRender; wrap it so
  // expensive geometry (grass, trees) is hidden for that pass only.
  const reflect = water.onBeforeRender;
  water.onBeforeRender = function (...args) {
    const hidden = hideInReflection().filter((o) => o.visible);
    for (const o of hidden) o.visible = false;
    reflect.apply(this, args);
    for (const o of hidden) o.visible = true;
  };

  const cheap = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x7fc4d6, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92 }));
  cheap.rotation.x = -Math.PI / 2;
  cheap.position.copy(water.position);
  cheap.visible = false;
  scene.add(cheap);

  const centre = new THREE.Vector3(lake.x, waterLevel, lake.z);
  return {
    mesh: water,
    update(dt, cameraPos) {
      water.material.uniforms.time.value += dt * 0.55;
      const near = cameraPos ? cameraPos.distanceTo(centre) < lake.r + 110 : true;
      water.visible = near;
      cheap.visible = !near;
    }
  };
}
