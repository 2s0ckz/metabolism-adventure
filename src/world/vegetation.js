import * as THREE from 'three';
import { mulberry32 } from './noise.js';
import { WIND } from './assets.js';
import { buildGrassField, buildFlowerField } from './grass.js';
import { PALETTE, treeGeometry, rockGeometry, shrubGeometry, lollipopGeometry, gumdropGeometry, cloudPuffGeometry, InstancedField, vegetationMaterial } from './stylized.js';

/**
 * The stylised flora, chosen by zone. Glycolysis Valley is candy country: the
 * pastel meadow trees are joined by lollipop trees, cotton-candy trees and
 * gumdrop shrubs. The TCA Kingdom is citrus country on a sky island: orange,
 * lemon and lime trees, and a sea of cloud puffs where the ground falls away.
 * Placement is deterministic.
 */
export async function buildVegetation(scene, renderer, terrain, isClear, { sunDirection, bounds = 250, zoneAt = () => 'valley' } = {}) {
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

  // ---- trees: species per zone, several colour variants each, instanced --------------------------
  const makeSpecies = () => {
    const valley = [], kingdom = [];
    let seed = 100;
    for (const leaf of PALETTE.leaf) valley.push({ geo: treeGeometry('round', seed++, leaf, rng() < 0.3 ? PALETTE.leafAccent[Math.floor(rng() * PALETTE.leafAccent.length)] : null), h: [8, 12], w: 1.0 });
    for (const leaf of PALETTE.leaf.slice(0, 3)) valley.push({ geo: treeGeometry('tall', seed++, leaf), h: [11, 15], w: 0.5 });
    for (const leaf of PALETTE.conifer) valley.push({ geo: treeGeometry('conifer', seed++, leaf), h: [9, 14], w: 0.8 });
    for (const acc of PALETTE.leafAccent) valley.push({ geo: treeGeometry('round', seed++, acc), h: [7, 11], w: 0.35 });
    // candy: cotton-candy trees (pink and blue fluff on pale sticks) and lollipop trees
    for (const c of [PALETTE.cottonPink, PALETTE.cottonBlue, PALETTE.cottonPink]) valley.push({ geo: treeGeometry('round', seed++, c, null, { trunkColor: PALETTE.cottonStick, straight: true }), h: [7, 10], w: 0.45 });
    for (const [i, c] of PALETTE.candy.entries()) valley.push({ geo: lollipopGeometry(seed++, c, i % 2 ? PALETTE.candyWhite : PALETTE.candy[(i + 2) % PALETTE.candy.length]), h: [6, 9], w: 0.3, lollipop: true });
    // citrus: dark glossy leaves hung with oranges, lemons and limes
    for (const leaf of PALETTE.citrusLeaf) {
      kingdom.push({ geo: treeGeometry('round', seed++, leaf, null, { fruit: PALETTE.orange }), h: [7, 10], w: 1.0 });
      kingdom.push({ geo: treeGeometry('round', seed++, leaf, null, { fruit: PALETTE.lemon }), h: [7, 10], w: 0.8 });
    }
    kingdom.push({ geo: treeGeometry('round', seed++, PALETTE.citrusLeaf[1], null, { fruit: PALETTE.lime }), h: [6, 9], w: 0.4 });
    kingdom.push({ geo: treeGeometry('tall', seed++, PALETTE.citrusLeaf[0]), h: [11, 14], w: 0.3 });
    return { valley, kingdom };
  };
  const species = makeSpecies();
  const fieldsFor = (list) => {
    const fields = list.map((s) => ({ ...s, field: new InstancedField(s.geo, 220) }));
    const totalW = fields.reduce((a, f) => a + f.w, 0);
    const pick = () => { let r = rng() * totalW; for (const f of fields) { r -= f.w; if (r <= 0) return f; } return fields[0]; };
    return { fields, pick };
  };
  const valleyF = fieldsFor(species.valley), kingdomF = fieldsFor(species.kingdom);
  const treePts = [];
  let n = 0, tries = 0;
  while (n < 600 && tries < 11000) {
    tries++;
    const { x, z } = spot(0.95);
    if (inLake(x, z) || !isClear(x, z, 6)) continue;
    const y = terrain.heightAt(x, z);
    if (y > 34 || y < -3 || terrain.slopeAt(x, z) > 0.85) continue;
    if (treePts.some((p) => Math.hypot(p.x - x, p.z - z) < 5.5)) continue;
    const near = terrain.distToNetwork(x, z);
    if (near < 28 && rng() < 0.5) continue;        // open meadow along the paths, woods beyond
    treePts.push({ x, z, y, near });
    const zone = zoneAt(x, z);
    const F = zone === 'kingdom' ? kingdomF : valleyF;
    let f = F.pick();
    if (zone === 'valley' && y > 14 && rng() < 0.6) f = F.fields.find((q) => q.h[0] === 9) || f;     // conifers on the heights
    if (f.lollipop && near > 40) f = F.pick();                                                          // lollipops stay near the paths
    f.field.add(x, y - 0.1, z, f.h[0] + rng() * (f.h[1] - f.h[0]), rng() * Math.PI * 2, f.lollipop ? 0 : (rng() - 0.5) * 0.06);
    n++;
  }
  for (const f of [...valleyF.fields, ...kingdomF.fields]) group.add(f.field.finalize());

  // ---- rocks (valley) ---------------------------------------------------------------------------------
  const rockFields = [0, 1, 2].map((i) => new InstancedField(rockGeometry(300 + i), 60));
  let k = 0; tries = 0;
  const rockPts = [];
  while (k < 110 && tries < 4000) {
    tries++;
    const { x, z } = spot(0.9);
    if (inLake(x, z) || !isClear(x, z, 3) || zoneAt(x, z) !== 'valley') continue;
    if (rockPts.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) continue;
    const y = terrain.heightAt(x, z);
    if (y < -3) continue;
    rockPts.push({ x, z });
    const s = 0.7 + rng() * 2.2;
    rockFields[k % 3].add(x, y - s * 0.3, z, s, rng() * Math.PI * 2, (rng() - 0.5) * 0.5);
    k++;
  }
  for (const f of rockFields) group.add(f.finalize());

  // ---- shrubs: leafy ones everywhere, gumdrops in the valley --------------------------------------------
  const shrubFields = PALETTE.shrub.map((c, i) => new InstancedField(shrubGeometry(400 + i, c), 160, undefined, { castShadow: false }));
  const gumFields = PALETTE.candy.map((c, i) => new InstancedField(gumdropGeometry(500 + i, c), 70, undefined, { castShadow: false }));
  let s = 0; tries = 0;
  while (s < 520 && tries < 9000) {
    tries++;
    const { x, z } = spot(0.85);
    if (inLake(x, z) || !isClear(x, z, 1.8)) continue;
    const y = terrain.heightAt(x, z);
    if (y > 30 || y < -3) continue;
    const zone = zoneAt(x, z);
    if (zone === 'valley' && rng() < 0.4) gumFields[s % gumFields.length].add(x, y - 0.03, z, 1.0 + rng() * 1.3, rng() * Math.PI * 2);
    else shrubFields[s % shrubFields.length].add(x, y - 0.05, z, 0.9 + rng() * 1.4, rng() * Math.PI * 2);
    s++;
  }
  for (const f of [...shrubFields, ...gumFields]) group.add(f.finalize());

  // ---- the cloud sea around the sky island --------------------------------------------------------------
  if (terrain.island) {
    const sea = buildCloudSea(terrain, rng);
    group.add(sea.group);
    updaters.push((t) => sea.update(t));
  }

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

/**
 * Where the land has fallen away south-east of the valley: a flat white sea of
 * cloud a little below ground level, with hundreds of soft puffs drifting on it
 * and a few rising past the island's rim.
 */
function buildCloudSea(terrain, rng) {
  const group = new THREE.Group();
  group.name = 'cloud-sea';
  const isl = terrain.island;
  // the sea surface: a big soft disc, slightly below the island so the rim reads as a cliff into cloud
  const seaMat = new THREE.MeshStandardMaterial({ color: 0xe3e9f6, roughness: 1, metalness: 0 });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(300, 64), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(isl.x + 40, -11.5, isl.z + 40);
  sea.receiveShadow = true;
  group.add(sea);
  // puffs sit on the surface wherever the chasm is deep
  const puffs = [0, 1, 2, 3].map((i) => new InstancedField(cloudPuffGeometry(700 + i), 260, vegetationMaterial, { castShadow: false }));
  let n = 0, tries = 0, i = 0;
  while (n < 900 && tries < 20000) {
    tries++;
    const x = isl.x - 120 + rng() * 300, z = isl.z - 110 + rng() * 240;
    const ch = terrain.chasmAt(x, z);
    if (ch < 0.55) continue;
    const s = 7 + rng() * 13;
    puffs[i++ % 4].add(x, -9 + rng() * 5 - s * 0.05, z, s, rng() * Math.PI * 2);
    n++;
  }
  // a bank of bigger puffs lapping over the island's rim, high enough to show above the edge from inside the walls
  tries = 0;
  while (n < 1150 && tries < 8000) {
    tries++;
    const a = rng() * Math.PI * 2, r = isl.r + 4 + rng() * 16;
    const x = isl.x + Math.cos(a) * r, z = isl.z + Math.sin(a) * r;
    if (terrain.chasmAt(x, z) < 0.25) continue;
    const s = 9 + rng() * 9;
    puffs[i++ % 4].add(x, -4 + rng() * 4, z, s, rng() * Math.PI * 2);
    n++;
  }
  for (const p of puffs) group.add(p.finalize());
  const base = puffs.map((p) => p.mesh.position.y);
  return {
    group,
    update(t) {
      // the whole sea breathes slowly; the four puff sets bob out of phase
      for (let k = 0; k < puffs.length; k++) puffs[k].mesh.position.y = base[k] + Math.sin(t * 0.25 + k * 1.6) * 0.5;
      sea.position.y = -11.5 + Math.sin(t * 0.2) * 0.2;
    }
  };
}
