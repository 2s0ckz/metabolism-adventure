import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/**
 * Cinematic post-processing: ambient occlusion, depth of field, soft bloom,
 * filmic tone mapping, then a colour grade (desaturation, contrast, warm
 * highlights / cool shadows, vignette, film grain).
 * Quality: 'high' (everything), 'medium' (bloom + grade), 'low' (grade only).
 */
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    saturation: { value: 0.98 },
    contrast: { value: 0.95 },
    lift: { value: 0.025 },
    warm: { value: new THREE.Vector3(1.03, 1.0, 0.96) },   // highlight tint
    cool: { value: new THREE.Vector3(0.95, 0.98, 1.05) },   // shadow tint
    vignette: { value: 0.18 },
    grain: { value: 0.006 },
    wash: { value: 0.04 },                                  // pastel fade toward a pale sky tint
    washColor: { value: new THREE.Vector3(0.92, 0.95, 1.0) }
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float time, saturation, contrast, lift, vignette, grain, wash;
    uniform vec3 warm, cool, washColor;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(luma), c, saturation);
      c = (c - 0.5) * contrast + 0.5 + lift;
      c = mix(c, washColor, wash);                       // soft pastel fade
      float l2 = clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);
      c *= mix(cool, warm, smoothstep(0.15, 0.85, l2));
      vec2 d = vUv - 0.5;
      c *= 1.0 - vignette * smoothstep(0.25, 0.95, dot(d, d) * 2.2);
      c += (hash(vUv * 1000.0 + fract(time) * 17.0) - 0.5) * grain;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`
};

export function setupPostFX(renderer, scene, camera) {
  const size = renderer.getSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));

  const gtao = new GTAOPass(scene, camera, size.x, size.y);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1, thickness: 1, scale: 1.1, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, radiusExponent: 1, rings: 2, samples: 12 });
  gtao.blendIntensity = 0.8;
  // The AO pass re-renders the scene for depth and normals and would treat every
  // sign sprite and particle as a solid slab (a dark box floating behind the
  // sign), so hide them for that pass only.
  const gtaoRender = gtao.render.bind(gtao);
  gtao.render = (...args) => {
    const hidden = [];
    scene.traverse((o) => { if ((o.isSprite || o.isPoints) && o.visible) { o.visible = false; hidden.push(o); } });
    gtaoRender(...args);
    for (const o of hidden) o.visible = true;
  };
  composer.addPass(gtao);

  // Depth of field was tried and dropped: it softens the distance, which hurts navigation.
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.2, 0.3, 0.92);   // tight glow on the sun and lamps only
  composer.addPass(bloom);

  composer.addPass(new OutputPass());

  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);

  // 'high' re-renders the scene for AO and depth of field, which the dense
  // scanned vegetation makes expensive; 'medium' is the default.
  let quality = 'medium';
  gtao.enabled = false;
  const api = {
    composer, grade,
    get quality() { return quality; },
    setQuality(q) {
      quality = q;
      gtao.enabled = q === 'high';
      bloom.enabled = q !== 'low';
    },
    cycleQuality() {
      api.setQuality(quality === 'high' ? 'medium' : quality === 'medium' ? 'low' : 'high');
      return quality;
    },
    setFocus() { /* no depth of field any more */ },
    resize(w, h) {
      composer.setSize(w, h);
      gtao.setSize(w, h);
      bloom.setSize(w, h);
    },
    render(dt) {
      grade.uniforms.time.value += dt || 0.016;
      composer.render();
    }
  };
  return api;
}
