import * as THREE from 'three';
import { Noise2D, smoothstep } from './noise.js';
import { PALETTE } from './stylized.js';

/**
 * Heightfield terrain in flat pastel colours: meadow greens with soft
 * patches, a worn sand verge beside the roads, lilac-grey rock on cliffs and
 * ridges, sand on the lake shore. The area around the road network stays flat
 * so plazas and roads sit level; a lake is carved where layout.js asks.
 */
export class Terrain {
  constructor({ size, segments = 220, network, lake, island = null, center = { x: 0, z: 40 } }) {
    this.size = size;
    this.network = network;
    this.lake = lake;
    this.island = island;     // { x, z, r }: the sky island; beyond it the south-east drops into cloud
    this.center = center;
    this.noise = new Noise2D(2026);
    this.detail = new Noise2D(7);
    this.mesh = this.build(segments);
  }

  distToNetwork(x, z) {
    let d = Infinity;
    for (const n of this.network.nodes) d = Math.min(d, Math.hypot(n.x - x, n.z - z));
    for (const s of this.network.segments) d = Math.min(d, distToSegment(x, z, s.a, s.b));
    return d;
  }

  /** 1 in the region of the cloud sea (south-east of the valley, beyond the island's rim), whether or not a causeway keeps the land there. */
  seaRegionAt(x, z) {
    if (!this.island) return 0;
    const dIsland = Math.hypot(x - this.island.x, z - this.island.z);
    return smoothstep(14, 30, x) * smoothstep(112, 130, z) * smoothstep(this.island.r - 2, this.island.r + 12, dIsland);
  }

  /** 0 on solid ground, 1 where the land has fallen away into the cloud sea (sea region, away from roads and plazas). */
  chasmAt(x, z, dNet = this.distToNetwork(x, z)) {
    return this.seaRegionAt(x, z) * smoothstep(12, 26, dNet);
  }

  /** 1 on the sky island (inside its rim), 0 elsewhere. */
  islandAt(x, z) {
    if (!this.island) return 0;
    return smoothstep(this.island.r + 4, this.island.r - 10, Math.hypot(x - this.island.x, z - this.island.z));
  }

  heightAt(x, z) {
    const dNet = this.distToNetwork(x, z);
    const flat = smoothstep(11, 40, dNet);
    const rolling = (this.noise.fbm(x * 0.014, z * 0.014, 4) * 0.5 + 0.5) * 11 - 1;
    const dCenter = Math.hypot(x - this.center.x, z - this.center.z);
    // ridges only far from the centre AND well away from any road or plaza, so the kingdom in the south-east sits level
    const far = smoothstep(130, 230, dCenter) * smoothstep(28, 80, dNet) * (1 - this.islandAt(x, z)) * (1 - this.seaRegionAt(x, z));
    const ridge = (Math.abs(this.noise.fbm(x * 0.006 + 9, z * 0.006 - 4, 3)) * 48 + 14) * far;
    let h = flat * rolling + ridge;
    if (this.lake) {
      const dl = Math.hypot(x - this.lake.x, z - this.lake.z) - this.lake.r;
      const inside = smoothstep(4, -14, dl);
      h = h * (1 - inside) + (-7) * inside;
      if (dl > -2 && dl < 10) h -= smoothstep(10, -2, dl) * 0.6;
    }
    // the cloud sea: the ground drops away beneath the clouds, leaving the roads as causeways
    const chasm = this.chasmAt(x, z, dNet);
    if (chasm > 0) h = h * (1 - chasm) + (-46 + this.noise.fbm(x * 0.03, z * 0.03, 2) * 6) * chasm;
    return h;
  }

  slopeAt(x, z) {
    const e = 1.5;
    const dx = this.heightAt(x + e, z) - this.heightAt(x - e, z);
    const dz = this.heightAt(x, z + e) - this.heightAt(x, z - e);
    return Math.hypot(dx, dz) / (2 * e);
  }

  build(segments) {
    const geo = new THREE.PlaneGeometry(this.size, this.size, segments, segments);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const meadow = new THREE.Color(PALETTE.meadow), light = new THREE.Color(PALETTE.meadowLight);
    const dry = new THREE.Color(PALETTE.meadowDry), deep = new THREE.Color(PALETTE.meadowDeep);
    const sandC = new THREE.Color(PALETTE.sand), sandDark = new THREE.Color(PALETTE.sandDark);
    const rockC = new THREE.Color(PALETTE.rock), lakebed = new THREE.Color(0x8fb0a0);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = this.heightAt(x, z);
      pos.setY(i, h);
      const slope = this.slopeAt(x, z);
      const dNet = this.distToNetwork(x, z);
      const tint = this.detail.fbm(x * 0.05, z * 0.05, 2) * 0.5 + 0.5;
      const broad = this.detail.fbm(x * 0.012 + 3, z * 0.012, 2) * 0.5 + 0.5;
      c.copy(meadow).lerp(light, tint * 0.6).lerp(dry, smoothstep(0.55, 0.85, broad) * 0.7);
      if (dNet < 16) c.lerp(deep, 0.25 * (1 - dNet / 16));
      c.lerp(sandDark, smoothstep(3.0, 1.2, dNet) * 0.8);
      c.lerp(rockC, Math.min(1, smoothstep(0.75, 1.3, slope) + smoothstep(38, 56, h) * 0.7));
      // the sky island is citrus country: a brighter lime-and-cream turf
      const isl = this.islandAt(x, z);
      if (isl > 0) c.lerp(new THREE.Color(0xc9dc8a), isl * 0.45).lerp(new THREE.Color(0xf0e6b8), isl * smoothstep(0.5, 0.9, tint) * 0.2);
      // cliff faces and the floor of the cloud sea are pale, so what shows between the clouds reads as haze
      const ch = this.chasmAt(x, z, dNet);
      if (ch > 0) c.lerp(new THREE.Color(0xb4c2da), smoothstep(0.1, 0.8, ch));
      if (this.lake) {
        const dl = Math.hypot(x - this.lake.x, z - this.lake.z) - this.lake.r;
        c.lerp(sandC, smoothstep(9, -1, dl));
        if (dl < -3) c.lerp(lakebed, smoothstep(-3, -12, dl));
      }
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
    const mesh = new THREE.Mesh(geo, material);
    mesh.receiveShadow = true;
    mesh.name = 'terrain';
    return mesh;
  }
}

export function distToSegment(px, pz, a, b) {
  const abx = b.x - a.x, abz = b.z - a.z;
  const apx = px - a.x, apz = pz - a.z;
  const len2 = abx * abx + abz * abz;
  let t = len2 ? (apx * abx + apz * abz) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (a.x + abx * t), pz - (a.z + abz * t));
}
