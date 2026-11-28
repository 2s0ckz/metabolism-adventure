import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { Lensflare, LensflareElement } from 'three/addons/objects/Lensflare.js';
import { loadTexture } from './textures.js';

/**
 * Golden-hour atmosphere: a physically based sky (Preetham), a drifting
 * procedural cloud layer, warm low sun with long soft shadows, image-based
 * lighting generated from the sky, a lens flare and distance haze.
 * Returns { sun, sunDirection, update }.
 */
export function setupSky(scene, renderer, { elevation = 34, azimuth = 150, shadowSize = 2048 } = {}) {
  const sky = new Sky();
  sky.scale.setScalar(450000);
  scene.add(sky);
  const u = sky.material.uniforms;
  u.turbidity.value = 3.2;
  u.rayleigh.value = 0.9;
  u.mieCoefficient.value = 0.008;
  u.mieDirectionalG.value = 0.8;

  const phi = THREE.MathUtils.degToRad(90 - elevation);
  const theta = THREE.MathUtils.degToRad(azimuth);
  const sunDirection = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
  u.sunPosition.value.copy(sunDirection);

  // image-based lighting from the sky itself
  const pmrem = new THREE.PMREMGenerator(renderer);
  const skyScene = new THREE.Scene();
  skyScene.add(sky.clone());
  const envTarget = pmrem.fromScene(skyScene, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.7;
  pmrem.dispose();

  // sun
  const sun = new THREE.DirectionalLight(0xfff3e2, 2.5);   // softer sun, more fill: gentle shadows
  sun.position.copy(sunDirection).multiplyScalar(220);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  const s = 110;
  sun.shadow.camera.left = -s; sun.shadow.camera.right = s;
  sun.shadow.camera.top = s; sun.shadow.camera.bottom = -s;
  sun.shadow.camera.near = 20; sun.shadow.camera.far = 520;
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.7;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight(0xcfe0f5, 0x8a9a5e, 0.8);
  scene.add(hemi);

  // procedural clouds on a large dome
  const cloudTex = loadTexture('textures/lava/cloud.png', { repeat: 1 });
  const cloudMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, fog: false,
    uniforms: { tCloud: { value: cloudTex }, time: { value: 0 }, sunDir: { value: sunDirection.clone() } },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tCloud; uniform float time; uniform vec3 sunDir;
      varying vec3 vDir;
      void main() {
        if (vDir.y < 0.02) discard;
        // project the dome onto a flat cloud plane
        vec2 p = vDir.xz / (vDir.y + 0.18);
        float t = time * 0.004;
        float a = texture2D(tCloud, p * 0.55 + vec2(t, t * 0.4)).r;
        float b = texture2D(tCloud, p * 1.7 + vec2(-t * 1.6, t * 0.9)).r;
        float c = texture2D(tCloud, p * 0.23 + vec2(t * 0.5, -t * 0.3)).r;
        float d = (a * 0.55 + b * 0.25 + c * 0.45) / 1.25;
        float cover = smoothstep(0.57, 0.78, d);
        float horizon = smoothstep(0.03, 0.25, vDir.y);
        float sunLit = pow(max(dot(normalize(vDir), sunDir), 0.0), 6.0);
        vec3 base = mix(vec3(0.70, 0.68, 0.70), vec3(1.0, 0.96, 0.90), 0.35 + 0.6 * (1.0 - d));
        vec3 col = base + vec3(1.0, 0.72, 0.42) * sunLit * 0.7;
        gl_FragColor = vec4(col, cover * horizon * 0.62);
      }`
  });
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(800, 48, 24), cloudMat);
  clouds.renderOrder = -1;
  scene.add(clouds);

  // lens flare
  const flare0 = loadTexture('textures/lensflare/lensflare0.png');
  const flare3 = loadTexture('textures/lensflare/lensflare3.png');
  const lensflare = new Lensflare();
  lensflare.addElement(new LensflareElement(flare0, 420, 0, new THREE.Color(0xffe2b8)));
  lensflare.addElement(new LensflareElement(flare3, 60, 0.6));
  lensflare.addElement(new LensflareElement(flare3, 70, 0.7));
  lensflare.addElement(new LensflareElement(flare3, 120, 0.9));
  lensflare.addElement(new LensflareElement(flare3, 70, 1.0));
  const flareHolder = new THREE.Object3D();
  flareHolder.add(lensflare);
  scene.add(flareHolder);

  scene.fog = new THREE.FogExp2(0xd6e2ee, 0.0021);   // pale pastel haze

  return {
    sun, sunDirection, sky,
    update(playerPos, cameraPos, dt = 0.016) {
      sun.position.copy(playerPos).addScaledVector(sunDirection, 220);
      sun.target.position.copy(playerPos);
      flareHolder.position.copy(cameraPos).addScaledVector(sunDirection, 1500);
      clouds.position.copy(cameraPos);
      cloudMat.uniforms.time.value += dt;
    }
  };
}
