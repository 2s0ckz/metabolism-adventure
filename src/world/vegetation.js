import * as THREE from 'three';
import { mulberry32 } from './noise.js';
import { WIND } from './assets.js';
import { buildGrassField, buildFlowerField } from './grass.js';
import { PALETTE, treeGeometry, rockGeometry, shrubGeometry, InstancedField } from './stylized.js';

/**
 * The stylised meadow: pastel flat-shaded trees (round, tall and conifer, in
 * sage/mint greens with mustard, peach and coral accents), rocks, shrubs,
 * dense swaying grass and flower dots. Placement is deterministic.
 */
export async function buildVegetation(scene, renderer, terrain, isClear, { sunDirection, bounds = 250 } = {}) {
  const rng = mulberry32(99);
  const group = new THREE.Group();
  group.name = 'vegetation';
  scene.add(group);
  const lake = terrain.lake;
  const inLake = (x, z) => lake && Math.hypot(x - lake.x, z - lake.z) < lake.r + 3;
  const updaters = [];
  const tiers = { medium: [], high: [] };
  const spot = (spread = 1) => ({ x: (rng() * 2 - 1) * bounds * spread, z: (rng() * 2 - 1) * bounds * spread + 40 });

  // ---- grass and flowers ------------------------------------------------------------------
  const grass = buildGrassField({ terrain, isClear, sunDirection, budget: 230000 });
  group.add(grass.group);
  updaters.push((t, dt, cam) => grass.update(t, dt, cam));
  const flowers = buildFlowerField({ terrain, isClear, count: 7000 });
  group.add(flowers);
  tiers.medium.push(flowers);

  // ---- trees: a few species, several colour variants each, instanced ---------------------------
  const species = [];
  let seed = 100;
  for (const leaf of PALETTE.leaf) species.push({ geo: treeGeometry('round', seed++, leaf, rng() < 0.3 ? PALETTE.leafAccent[Math.floor(rng() * PALETTE.leafAccent.length)] : null), h: [8, 12], w: 1.0 });
  for (const leaf of PALETTE.leaf.slice(0, 3)) species.push({ geo: treeGeometry('tall', seed++, leaf), h: [11, 15], w: 0.5 });
  for (const leaf of PALETTE.conifer) species.push({ geo: treeGeometry('conifer', seed++, leaf), h: [9, 14], w: 0.8 });
  for (const acc of PALETTE.leafAccent) species.push({ geo: treeGeometry('round', seed++, acc), h: [7, 11], w: 0.35 });
  const fields = species.map((s) => ({ ...s, field: new InstancedField(s.geo, 220) }));
  const totalW = fields.reduce((a, f) => a + f.w, 0);
  const pick = () => { let r = rng() * totalW; for (const f of fields) { r -= f.w; if (r <= 0) return f; } return fields[0]; };
  const treePts = [];
  let n = 0, tries = 0;
  while (n < 520 && tries < 9000) {
    tries++;
    const { x, z } = spot(0.95);
    if (inLake(x, z) || !isClear(x, z, 6)) continue;
    const y = terrain.heightAt(x, z);
    if (y > 34 || terrain.slopeAt(x, z) > 0.85) continue;
    if (treePts.some((p) => Math.hypot(p.x - x, p.z - z) < 5.5)) continue;
    const near = terrain.distToNetwork(x, z);
    if (near < 28 && rng() < 0.5) continue;        // open meadow along the paths, woods beyond
    treePts.push({ x, z, y, near });
    const f = y > 14 && rng() < 0.6 ? fields.find((q) => q.geo === species.find((s) => s.h[0] === 9)?.geo) || pick() : pick();
    f.field.add(x, y - 0.1, z, f.h[0] + rng() * (f.h[1] - f.h[0]), rng() * Math.PI * 2, (rng() - 0.5) * 0.06);
    n++;
  }
  for (const f of fields) group.add(f.field.finalize());

  // ---- rocks -------------------------------------------------------------------------------------
  const rockFields = [0, 1, 2].map((i) => new InstancedField(rockGeometry(300 + i), 60));
  let k = 0; tries = 0;
  const rockPts = [];
  while (k < 110 && tries < 4000) {
    tries++;
    const { x, z } = spot(0.9);
    if (inLake(x, z) || !isClear(x, z, 3)) continue;
    if (rockPts.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) continue;
    const y = terrain.heightAt(x, z);
    rockPts.push({ x, z });
    const s = 0.7 + rng() * 2.2;
    rockFields[k % 3].add(x, y - s * 0.3, z, s, rng() * Math.PI * 2, (rng() - 0.5) * 0.5);
    k++;
  }
  for (const f of rockFields) group.add(f.finalize());

  // ---- shrubs ------------------------------------------------------------------------------------
  const shrubFields = PALETTE.shrub.map((c, i) => new InstancedField(shrubGeometry(400 + i, c), 160, undefined, { castShadow: false }));
  let s = 0; tries = 0;
  while (s < 420 && tries < 8000) {
    tries++;
    const { x, z } = spot(0.85);
    if (inLake(x, z) || !isClear(x, z, 1.8)) continue;
    const y = terrain.heightAt(x, z);
    if (y > 30) continue;
    shrubFields[s % shrubFields.length].add(x, y - 0.05, z, 0.9 + rng() * 1.4, rng() * Math.PI * 2);
    s++;
  }
  for (const f of shrubFields) group.add(f.finalize());

  // ---- drifting pollen / seeds ------------------------------------------------------------------------
  const pCount = 320;
  const pPos = new Float32Array(pCount * 3), pSeed = new Float32Array(pCount);
  for (let i = 0; i < pCount; i++) { pPos[i * 3] = (rng() * 2 - 1) * 140; pPos[i * 3 + 1] = 1 + rng() * 6; pPos[i * 3 + 2] = (rng() * 2 - 1) * 140 + 40; pSeed[i] = rng() * 100; }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  group.add(new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xfff6c8, size: 0.16, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })));
  updaters.push((t, dt) => {
    const arr = pGeo.attributes.position.array;
    for (let i = 0; i < pCount; i++) {
      const sd = pSeed[i];
      arr[i * 3] += Math.sin(t * 0.6 + sd) * dt * 0.8 + dt * 0.3;
      arr[i * 3 + 1] += Math.cos(t * 0.8 + sd * 1.3) * dt * 0.4;
      arr[i * 3 + 2] += Math.cos(t * 0.5 + sd) * dt * 0.6;
      if (arr[i * 3] > 150) arr[i * 3] = -150;
    }
    pGeo.attributes.position.needsUpdate = true;
  });

  return {
    group,
    treePositions: treePts,
    update(dt, time, cameraPos) { WIND.value = time; for (const u of updaters) u(time, dt, cameraPos); },
    setQuality(q) {
      grass.setQuality(q);
      for (const g of tiers.high) g.visible = q === 'high' || q === 'medium';
      for (const g of tiers.medium) g.visible = q !== 'low';
    }
  };
}
