import * as THREE from 'three';
import { mulberry32, Noise2D } from './noise.js';

/**
 * Stylised meadow grass. Each instance is a clump of seven curved, tapered
 * blades with their own height, lean, twist and colour; clumps are packed
 * densely enough that the ground disappears (densest along the paths where
 * the player walks, thinning with distance). The shader bends blades in
 * layered wind, shades them dark at the root and bright at the tip, lights
 * them against the sun with a back-lit glow, and adds golden patches.
 * Clumps are chunked for frustum culling; lower quality halves each chunk.
 */
export function buildGrassField({ terrain, isClear, sunDirection, bounds = 200, seed = 5, budget = 1500000 }) {
  const rng = mulberry32(seed);
  const patchNoise = new Noise2D(31);
  const group = new THREE.Group();
  group.name = 'grass';

  // ---- clump geometry: 7 blades, 3 segments each ----------------------------------------
  const BLADES = 7, SEG = 3;
  const pos = [], uvs = [], info = [], idx = [];
  let base = 0;
  for (let b = 0; b < BLADES; b++) {
    const a = rng() * Math.PI * 2;
    const r = b === 0 ? 0 : 0.08 + rng() * 0.2;
    const ox = Math.cos(a) * r, oz = Math.sin(a) * r;
    const yaw = rng() * Math.PI * 2;
    const hf = 0.65 + rng() * 0.7;                 // height factor
    const wf = 0.8 + rng() * 0.5;                  // width factor
    const curve = 0.15 + rng() * 0.5;              // how much the blade arcs
    const rand = rng();
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let k = 0; k <= SEG; k++) {
      const h = k / SEG;
      const w = 0.075 * wf * (1 - h * h * 0.92);
      const verts = k < SEG ? [[-w, h], [w, h]] : [[0, 1]];
      for (const [x, hh] of verts) {
        // blade lies in the plane facing `yaw`; it is bent along +facing in the shader
        pos.push(ox + x * c, hh * hf, oz + x * s);
        uvs.push(x < 0 ? 0 : 1, hh);
        info.push(c, s, curve, rand);
      }
    }
    for (let k = 0; k < SEG - 1; k++) {
      const q = base + k * 2;
      idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
    }
    const t = base + (SEG - 1) * 2;
    idx.push(t, t + 1, t + 2);
    base += SEG * 2 + 1;
  }
  const clump = new THREE.BufferGeometry();
  clump.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  clump.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  clump.setAttribute('aBlade', new THREE.Float32BufferAttribute(info, 4));
  clump.setIndex(idx);

  // ---- material -------------------------------------------------------------------------------
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    time: { value: 0 },
    sunDir: { value: sunDirection.clone().normalize() },
    rootColor: { value: new THREE.Color(0x3f6a33) },
    baseColor: { value: new THREE.Color(0x76ad52) },
    tipColor: { value: new THREE.Color(0xcfe69a) },
    goldColor: { value: new THREE.Color(0xe6dca4) }
  }]);
  const material = new THREE.ShaderMaterial({
    uniforms, fog: true, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      #include <common>
      #include <fog_pars_vertex>
      attribute vec4 aBlade;                       // facing cos, facing sin, curve, random
      attribute vec3 aOffset; attribute vec4 aInst; // scale, yaw, gold, bright
      uniform float time;
      varying float vH, vGold, vBright, vSun, vBack;
      uniform vec3 sunDir;
      void main() {
        float h = uv.y;
        float scale = aInst.x, yaw = aInst.y;
        float c = cos(yaw), s = sin(yaw);
        vec3 p = position;
        // static arc: the blade bends over along its facing direction, more at the tip
        vec2 facing = vec2(aBlade.x, aBlade.y);
        float arc = h * h * aBlade.z * 0.9;
        p.xz += facing * arc * position.y;
        p.y -= h * h * aBlade.z * 0.25 * position.y;
        // wind: slow swell, ripples, flutter; phase per clump and per blade
        float ph = aBlade.w * 6.2831 + aOffset.x * 0.07 + aOffset.z * 0.05;
        float gust = sin(time * 1.25 + aOffset.x * 0.06 + aOffset.z * 0.045) * 0.55
                   + sin(time * 2.4 + ph) * 0.3
                   + sin(time * 4.3 + ph * 1.7) * 0.12;
        p.x += gust * h * h * 0.35;
        p.z += cos(time * 1.05 + ph * 0.6) * h * h * 0.18;
        // clump yaw + scale, then world
        p.xz = vec2(c * p.x - s * p.z, s * p.x + c * p.z) * scale;
        p.y *= scale;
        vec3 wp = aOffset + p;
        // lighting from a blade normal that tilts with the arc
        vec3 n = normalize(vec3(-facing.y * 0.7, 0.6 + arc, facing.x * 0.7));
        n.xz = vec2(c * n.x - s * n.z, s * n.x + c * n.z);
        vSun = max(dot(n, sunDir), 0.0);
        vec3 toCam = normalize(cameraPosition - wp);
        vBack = pow(max(dot(-toCam, sunDir), 0.0), 3.0);
        vH = h; vGold = aInst.z; vBright = aInst.w;
        vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <fog_pars_fragment>
      uniform vec3 rootColor, baseColor, tipColor, goldColor;
      varying float vH, vGold, vBright, vSun, vBack;
      void main() {
        float h = clamp(vH, 0.0, 1.0);
        vec3 col = mix(rootColor, baseColor, smoothstep(0.0, 0.35, h));
        col = mix(col, tipColor, smoothstep(0.3, 1.0, h));
        col = mix(col, goldColor * (0.7 + 0.4 * h), clamp(vGold, 0.0, 1.0));
        col *= 0.85 + 0.3 * vBright;
        // root shadow, sun lighting, translucent back-light at the tips
        float ao = 0.5 + 0.5 * h;
        float light = ao * (0.62 + 0.4 * vSun) + vBack * h * 0.4;
        gl_FragColor = vec4(col * light, 1.0);
        #include <fog_fragment>
      }`
  });

  // ---- scatter: density by distance to the paths ---------------------------------------------------
  const CHUNK = 28;
  const chunks = new Map();
  let placed = 0, tries = 0;
  const maxTries = budget * 4;
  const inLake = (x, z) => terrain.lake && Math.hypot(x - terrain.lake.x, z - terrain.lake.z) < terrain.lake.r + 2;
  while (placed < budget && tries < maxTries) {
    tries++;
    const x = (rng() * 2 - 1) * bounds, z = (rng() * 2 - 1) * bounds + 40;
    const dNet = terrain.distToNetwork(x, z);
    if (dNet > 75) continue;
    // keep probability: ~1 within 14 units of a path, falling to ~0.07 at 75
    const keep = dNet < 14 ? 1 : dNet < 32 ? 0.32 : 0.05 + 0.15 * (1 - (dNet - 32) / 43);
    if (rng() > keep) continue;
    if (!isClear(x, z, 0.05)) continue;
    const y = terrain.heightAt(x, z);
    if (y > 26 || terrain.slopeAt(x, z) > 0.95 || inLake(x, z)) continue;
    const key = Math.floor(x / CHUNK) + ':' + Math.floor(z / CHUNK);
    let c = chunks.get(key);
    if (!c) { c = { off: [], inst: [] }; chunks.set(key, c); }
    c.off.push(x, y - 0.04, z);
    const patch = patchNoise.fbm(x * 0.03, z * 0.03, 2) * 0.5 + 0.5;
    const fine = patchNoise.fbm(x * 0.4 + 7, z * 0.4, 1) * 0.5 + 0.5;
    const scale = 0.5 + rng() * 0.35 + patch * 0.35 + (dNet < 14 ? 0.05 : 0);
    const gold = THREE.MathUtils.smoothstep(patch, 0.56, 0.86) * (0.55 + rng() * 0.45);
    c.inst.push(scale, rng() * Math.PI * 2, gold, fine);
    placed++;
  }
  const meshes = [];
  for (const c of chunks.values()) {
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = clump.index;
    geo.attributes.position = clump.attributes.position;
    geo.attributes.uv = clump.attributes.uv;
    geo.attributes.aBlade = clump.attributes.aBlade;
    geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(new Float32Array(c.off), 3));
    geo.setAttribute('aInst', new THREE.InstancedBufferAttribute(new Float32Array(c.inst), 4));
    geo.instanceCount = c.off.length / 3;
    geo.userData.full = geo.instanceCount;
    const b = new THREE.Box3();
    for (let i = 0; i < c.off.length; i += 3) b.expandByPoint(new THREE.Vector3(c.off[i], c.off[i + 1], c.off[i + 2]));
    b.max.y += 1.8;
    geo.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
    const mesh = new THREE.Mesh(geo, material);
    mesh.frustumCulled = true;
    group.add(mesh);
    meshes.push(mesh);
  }

  let qualityFactor = 0.85;
  const lodTimer = { t: 0 };
  return {
    group,
    clumps: placed,
    blades: placed * BLADES,
    /** Wind time plus distance LOD: chunks far from the camera draw fewer clumps. */
    update(time, dt = 0.016, cameraPos = null) {
      uniforms.time.value = time;
      if (!cameraPos) return;
      lodTimer.t += dt;
      if (lodTimer.t < 0.2) return;
      lodTimer.t = 0;
      for (const m of meshes) {
        const d = cameraPos.distanceTo(m.geometry.boundingSphere.center) - m.geometry.boundingSphere.radius;
        const lod = d < 30 ? 1 : d < 60 ? 0.55 : d < 100 ? 0.3 : 0.15;
        m.geometry.instanceCount = Math.max(1, Math.floor(m.geometry.userData.full * lod * qualityFactor));
      }
    },
    setQuality(q) { qualityFactor = q === 'high' ? 1 : q === 'medium' ? 0.85 : 0.45; }
  };
}

/**
 * Bright flower dots: a thin stem with a small coloured head, instanced with
 * per-instance colours.
 */
export function buildFlowerField({ terrain, isClear, count = 7000, bounds = 170, nearNetwork = 55, seed = 9 }) {
  const rng = mulberry32(seed);
  const stem = new THREE.CylinderGeometry(0.012, 0.016, 0.6, 4);
  stem.translate(0, 0.3, 0);
  const head = new THREE.SphereGeometry(0.065, 7, 5);
  head.scale(1, 0.7, 1);
  head.translate(0, 0.62, 0);
  const geo = mergeSimple([stem, head]);
  const col = new Float32Array(geo.attributes.position.count * 3);
  for (let i = 0; i < geo.attributes.position.count; i++) {
    const isHead = geo.attributes.position.getY(i) > 0.55;
    col[i * 3] = isHead ? 1 : 0.3; col[i * 3 + 1] = isHead ? 1 : 0.55; col[i * 3 + 2] = isHead ? 1 : 0.2;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const palette = [0xffffff, 0xffffff, 0x6f8dff, 0xff6b9a, 0xffd84d, 0xff4d4d, 0xc48bff];
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x222222 });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const colors = new Float32Array(count * 3);
  const dummy = new THREE.Object3D();
  let n = 0, tries = 0;
  while (n < count && tries < count * 8) {
    tries++;
    const x = (rng() * 2 - 1) * bounds, z = (rng() * 2 - 1) * bounds + 40;
    if (terrain.distToNetwork(x, z) > nearNetwork || !isClear(x, z, 0.3)) continue;
    const y = terrain.heightAt(x, z);
    if (y > 16 || (terrain.lake && Math.hypot(x - terrain.lake.x, z - terrain.lake.z) < terrain.lake.r + 2)) continue;
    dummy.position.set(x, y, z);
    dummy.rotation.set((rng() - 0.5) * 0.4, rng() * Math.PI, (rng() - 0.5) * 0.4);
    dummy.scale.setScalar(0.9 + rng() * 0.9);
    dummy.updateMatrix();
    mesh.setMatrixAt(n, dummy.matrix);
    const c = new THREE.Color(palette[Math.floor(rng() * palette.length)]);
    colors[n * 3] = c.r; colors[n * 3 + 1] = c.g; colors[n * 3 + 2] = c.b;
    n++;
  }
  mesh.count = n;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
  mesh.castShadow = false;
  return mesh;
}

function mergeSimple(geos) {
  const p = [], nrm = [], uv = [];
  for (const g of geos) {
    const ng = g.index ? g.toNonIndexed() : g;
    p.push(...ng.attributes.position.array);
    nrm.push(...ng.attributes.normal.array);
    if (ng.attributes.uv) uv.push(...ng.attributes.uv.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  if (uv.length) out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}
