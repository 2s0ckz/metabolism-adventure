import * as THREE from 'three';
import { modelSize } from './assets.js';

/**
 * Impostor trees. A photoscanned tree is far too dense (1-2 million triangles)
 * to scatter by the hundred, so at start-up it is rendered once from several
 * directions into an atlas; distant trees are then drawn as camera-facing
 * cards that pick the atlas view matching the viewing angle. This is the same
 * technique AAA engines use for far vegetation.
 */
export function bakeImpostor(renderer, template, { views = 8, cell = 512, sunDirection, height = null } = {}) {
  const { box, size } = modelSize(template);
  const k = height ? height / size.y : 1;
  // a tree seen diagonally is as wide as its footprint's diagonal, so size the
  // cell by that; otherwise the canopy gets clipped at the sides of some views
  const w = Math.hypot(size.x, size.z) * k * 1.06, h = size.y * k * 1.06;
  const span = Math.max(w, h);

  const scene = new THREE.Scene();
  const model = template.clone(true);
  model.scale.setScalar(k);
  model.position.set(-(box.min.x + box.max.x) / 2 * k, -box.min.y * k, -(box.min.z + box.max.z) / 2 * k);
  scene.add(model);
  scene.add(new THREE.HemisphereLight(0xe6eef8, 0x7a7a60, 1.4));
  const sun = new THREE.DirectionalLight(0xfff3e4, 1.9);
  sun.position.copy(sunDirection || new THREE.Vector3(0.5, 0.8, 0.3)).multiplyScalar(50);
  scene.add(sun);

  const cols = Math.ceil(views / 2), rows = 2;
  const rt = new THREE.WebGLRenderTarget(cell * cols, cell * rows, { format: THREE.RGBAFormat, type: THREE.HalfFloatType, depthBuffer: true });
  rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
  rt.texture.generateMipmaps = false;
  rt.texture.minFilter = THREE.LinearFilter;

  const cam = new THREE.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 0.1, span * 4);
  const prevTarget = renderer.getRenderTarget();
  const prevTone = renderer.toneMapping;
  const prevClear = new THREE.Color();
  renderer.getClearColor(prevClear);
  const prevAlpha = renderer.getClearAlpha();
  const prevShadow = renderer.shadowMap.enabled;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  for (let i = 0; i < views; i++) {
    const a = (i / views) * Math.PI * 2;
    cam.position.set(Math.sin(a) * span * 2, span / 2, Math.cos(a) * span * 2);
    cam.lookAt(0, span / 2, 0);   // the cell covers 0..span vertically, so nothing clips at the crown
    const cx = (i % cols) * cell, cy = Math.floor(i / cols) * cell;
    renderer.setViewport(cx, cy, cell, cell);
    renderer.setScissor(cx, cy, cell, cell);
    renderer.setScissorTest(true);
    renderer.render(scene, cam);
  }
  renderer.setScissorTest(false);
  renderer.setRenderTarget(prevTarget);
  renderer.setClearColor(prevClear, prevAlpha);
  renderer.toneMapping = prevTone;
  renderer.shadowMap.enabled = prevShadow;
  const s = renderer.getSize(new THREE.Vector2());
  renderer.setViewport(0, 0, s.x, s.y);

  return { texture: rt.texture, views, cols, rows, span, height: h };
}

/** Instanced camera-facing cards using a baked atlas. */
export class ImpostorField {
  constructor(atlas, count, { sunDirection } = {}) {
    const geo = new THREE.PlaneGeometry(atlas.span, atlas.span);
    geo.translate(0, atlas.span / 2, 0);
    const yaw = new Float32Array(count);
    const scale = new Float32Array(count);
    const tint = new Float32Array(count * 3).fill(1);
    geo.setAttribute('aYaw', new THREE.InstancedBufferAttribute(yaw, 1));
    geo.setAttribute('aScale', new THREE.InstancedBufferAttribute(scale, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3));
    this.yaw = yaw; this.scale = scale; this.tint = tint;

    const mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
        tAtlas: { value: null },
        views: { value: atlas.views }, cols: { value: atlas.cols }, rows: { value: atlas.rows },
        sunDir: { value: (sunDirection || new THREE.Vector3(0.5, 0.8, 0.3)).clone().normalize() },
        time: { value: 0 }
      }]),
      vertexShader: /* glsl */`
        #include <common>
        #include <fog_pars_vertex>
        attribute float aYaw; attribute float aScale; attribute vec3 aTint;
        uniform float views, cols, rows, time;
        varying vec2 vUv; varying float vLight; varying vec3 vTint;
        uniform vec3 sunDir;
        void main() {
          vec3 ipos = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          vec3 toCam = cameraPosition - ipos;
          vec2 d = normalize(toCam.xz);
          float ang = atan(d.x, d.y) + aYaw;        // world yaw of the viewing direction
          float f = fract(ang / 6.2831853 + 0.5 + 0.5 / views);
          float idx = floor(f * views);
          float col = mod(idx, cols), row = floor(idx / cols);
          vUv = vec2((uv.x + col) / cols, (uv.y + row) / rows);
          vec3 right = vec3(d.y, 0.0, -d.x);
          float sway = sin(time * 0.9 + ipos.x * 0.3 + ipos.z * 0.2) * 0.02 * position.y;
          vec3 wp = ipos + right * (position.x * aScale + sway) + vec3(0.0, position.y * aScale, 0.0);
          // the side facing the camera is brighter when the sun is behind the camera
          vLight = 0.8 + 0.3 * max(dot(normalize(vec3(d.x, 0.35, d.y)), sunDir), 0.0);
          vTint = aTint;
          vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */`
        #include <common>
        #include <fog_pars_fragment>
        uniform sampler2D tAtlas;
        varying vec2 vUv; varying float vLight; varying vec3 vTint;
        void main() {
          vec4 c = texture2D(tAtlas, vUv);
          if (c.a < 0.5) discard;
          // tint shifts the leaf colour (green -> gold / red) while keeping the trunk dark
          float leafy = smoothstep(0.08, 0.3, c.g - c.r * 0.6);
          vec3 col = mix(c.rgb, c.rgb * vTint * 1.15, leafy);
          gl_FragColor = vec4(col * vLight, 1.0);
          #include <fog_fragment>
        }`,
      fog: true,
      side: THREE.DoubleSide
    });
    mat.uniforms.tAtlas.value = atlas.texture;   // render-target textures must not go through merge()
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.mat = mat;
    this.count = 0;
    this.capacity = count;
    this._m = new THREE.Matrix4();
  }

  add(x, y, z, scale = 1, yaw = Math.random() * Math.PI * 2, tint = 0xffffff) {
    if (this.count >= this.capacity) return;
    this._m.makeTranslation(x, y, z);
    this.mesh.setMatrixAt(this.count, this._m);
    this.yaw[this.count] = yaw;
    this.scale[this.count] = scale;
    const c = new THREE.Color(tint);
    this.tint[this.count * 3] = c.r; this.tint[this.count * 3 + 1] = c.g; this.tint[this.count * 3 + 2] = c.b;
    this.count++;
  }

  finalize() {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.geometry.attributes.aYaw.needsUpdate = true;
    this.mesh.geometry.attributes.aScale.needsUpdate = true;
    this.mesh.geometry.attributes.aTint.needsUpdate = true;
  }

  update(time) { this.mat.uniforms.time.value = time; }
}
