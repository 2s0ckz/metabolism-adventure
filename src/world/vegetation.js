import * as THREE from 'three';
import { mulberry32 } from './noise.js';
import { WIND } from './assets.js';
import { buildGrassField, buildFlowerField } from './grass.js';
import { PALETTE, treeGeometry, rockGeometry, shrubGeometry, lollipopGeometry, gumdropGeometry, candyCaneGeometry, iceCreamConeGeometry, citrusHalfGeometry, cloudPuffGeometry, cloudMaterial, InstancedField, vegetationMaterial } from './stylized.js';
import { districtAt } from '../data/layout.js';
import { buildDistricts } from './districts.js';

/**
 * The stylised flora, chosen by zone. Glycolysis Valley is candy country: the
 * pastel meadow trees are joined by lollipop trees, cotton-candy trees and
 * gumdrop shrubs, with candy canes jutting out of the grass and upside-down
 * ice-cream cones standing in the meadow. Inside a themed district (the
 * warehouse district, the pentose gardens, the orchard and the dairy) the
 * candy stays out and the district's own props take over (districts.js). The
 * Citric Acid Roundabout, beyond the cliff, is a sea of golden-hour cloud with
 * nothing on it but the plank walkways and the odd giant citrus slice.
 * Placement is deterministic.
 */
export async function buildVegetation(scene, renderer, terrain, isClear, { sunDirection, bounds = 250, zoneAt = () => 'valley' } = {}) {
  const rng = mulberry32(99);
  const group = new THREE.Group();
  group.name = 'vegetation';
  scene.add(group);
  const lake = terrain.lake;
  const inLake = (x, z) => lake && Math.hypot(x - lake.x, z - lake.z) < lake.r + 3;
  const onGround = (x, z) => zoneAt(x, z) === 'valley' && terrain.chasmAt(x, z) < 0.05;
  const updaters = [];
  const tiers = { medium: [], high: [] };
  const spot = (spread = 1) => ({ x: (rng() * 2 - 1) * bounds * spread, z: (rng() * 2 - 1) * bounds * spread + 40 });

  // ---- trees: meadow species plus candy species, instanced ---------------------------------------
  const species = [];
  let seed = 100;
  for (const leaf of PALETTE.leaf) species.push({ geo: treeGeometry('round', seed++, leaf, rng() < 0.3 ? PALETTE.leafAccent[Math.floor(rng() * PALETTE.leafAccent.length)] : null), h: [8, 12], w: 1.0 });
  for (const leaf of PALETTE.leaf.slice(0, 3)) species.push({ geo: treeGeometry('tall', seed++, leaf), h: [11, 15], w: 0.5 });
  for (const leaf of PALETTE.conifer) species.push({ geo: treeGeometry('conifer', seed++, leaf), h: [9, 14], w: 0.8 });
  for (const acc of PALETTE.leafAccent) species.push({ geo: treeGeometry('round', seed++, acc), h: [7, 11], w: 0.35, flowering: true });
  // candy: cotton-candy trees (pink and blue fluff on pale sticks) and lollipop trees
  for (const c of [PALETTE.cottonPink, PALETTE.cottonBlue, PALETTE.cottonPink]) species.push({ geo: treeGeometry('round', seed++, c, null, { trunkColor: PALETTE.cottonStick, straight: true }), h: [7, 10], w: 0.45, candy: true });
  for (const [i, c] of PALETTE.candy.entries()) species.push({ geo: lollipopGeometry(seed++, c, i % 2 ? PALETTE.candyWhite : PALETTE.candy[(i + 2) % PALETTE.candy.length]), h: [6, 9], w: 0.3, lollipop: true, candy: true });
  const fields = species.map((s) => ({ ...s, field: new InstancedField(s.geo, 220) }));
  const totalW = fields.reduce((a, f) => a + f.w, 0);
  const pick = () => { let r = rng() * totalW; for (const f of fields) { r -= f.w; if (r <= 0) return f; } return fields[0]; };
  const pickWhere = (test) => { for (let i = 0; i < 12; i++) { const f = pick(); if (test(f)) return f; } return fields[0]; };
  // how thickly the ordinary trees grow inside each themed district (the district adds its own)
  const treeShare = { warehouse: 0.12, garden: 0.55, orchard: 0.2, dairy: 0.4 };
  const treePts = [];
  let n = 0, tries = 0;
  while (n < 520 && tries < 11000) {
    tries++;
    const { x, z } = spot(0.95);
    if (!onGround(x, z) || inLake(x, z) || !isClear(x, z, 6)) continue;
    const y = terrain.heightAt(x, z);
    if (y > 34 || y < -3 || terrain.slopeAt(x, z) > 0.85) continue;
    if (treePts.some((p) => Math.hypot(p.x - x, p.z - z) < 5.5)) continue;
    const near = terrain.distToNetwork(x, z);
    if (near < 28 && rng() < 0.5) continue;        // open meadow along the paths, woods beyond
    const district = districtAt(x, z);
    if (district && rng() > treeShare[district]) continue;
    treePts.push({ x, z, y, near });
    let f = pick();
    if (y > 14 && rng() < 0.6) f = fields.find((q) => q.h[0] === 9) || f;     // conifers on the heights
    if (f.lollipop && near > 40) f = pick();                                   // lollipops stay near the paths
    if (district === 'garden') f = pickWhere((q) => q.flowering || !q.candy);  // the gardens flower; no candy in any district
    else if (district) f = pickWhere((q) => !q.candy);
    f.field.add(x, y - 0.1, z, f.h[0] + rng() * (f.h[1] - f.h[0]), rng() * Math.PI * 2, f.lollipop ? 0 : (rng() - 0.5) * 0.06);
    n++;
  }
  for (const f of fields) group.add(f.field.finalize());

  // ---- rocks ---------------------------------------------------------------------------------------
  const rockFields = [0, 1, 2].map((i) => new InstancedField(rockGeometry(300 + i), 60));
  let k = 0; tries = 0;
  const rockPts = [];
  while (k < 110 && tries < 4000) {
    tries++;
    const { x, z } = spot(0.9);
    if (!onGround(x, z) || inLake(x, z) || !isClear(x, z, 3)) continue;
    if (rockPts.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) continue;
    const y = terrain.heightAt(x, z);
    if (y < -3) continue;
    rockPts.push({ x, z });
    const s = 0.7 + rng() * 2.2;
    rockFields[k % 3].add(x, y - s * 0.3, z, s, rng() * Math.PI * 2, (rng() - 0.5) * 0.5);
    k++;
  }
  for (const f of rockFields) group.add(f.finalize());

  // ---- shrubs: leafy ones and gumdrops ---------------------------------------------------------------
  const shrubFields = PALETTE.shrub.map((c, i) => new InstancedField(shrubGeometry(400 + i, c), 160, undefined, { castShadow: false }));
  const gumFields = PALETTE.candy.map((c, i) => new InstancedField(gumdropGeometry(500 + i, c), 70, undefined, { castShadow: false }));
  let s = 0; tries = 0;
  while (s < 520 && tries < 9000) {
    tries++;
    const { x, z } = spot(0.85);
    if (!onGround(x, z) || inLake(x, z) || !isClear(x, z, 1.8)) continue;
    const y = terrain.heightAt(x, z);
    if (y > 30 || y < -3) continue;
    const district = districtAt(x, z);
    if (district === 'warehouse' && rng() < 0.85) continue;      // a yard, not a meadow
    if (!district && rng() < 0.4) gumFields[s % gumFields.length].add(x, y - 0.03, z, 1.0 + rng() * 1.3, rng() * Math.PI * 2);
    else shrubFields[s % shrubFields.length].add(x, y - 0.05, z, 0.9 + rng() * 1.4, rng() * Math.PI * 2);
    s++;
  }
  for (const f of [...shrubFields, ...gumFields]) group.add(f.finalize());

  // ---- candy canes jutting out of the grass at odd angles, near the paths -------------------------------
  const caneFields = [PALETTE.candyRed, PALETTE.candyRed, 0x3fb6a0, 0xf29a3c].map((c, i) => new InstancedField(candyCaneGeometry(600 + i, c), 120));
  let cn = 0; tries = 0;
  const canePts = [];
  while (cn < 300 && tries < 12000) {
    tries++;
    const { x, z } = spot(0.8);
    if (!onGround(x, z) || inLake(x, z) || !isClear(x, z, 1.2) || districtAt(x, z)) continue;
    const near = terrain.distToNetwork(x, z);
    if (near < 4 || near > 55) continue;
    if (canePts.some((p) => Math.hypot(p.x - x, p.z - z) < 4)) continue;
    const y = terrain.heightAt(x, z);
    if (y > 24 || y < -3) continue;
    canePts.push({ x, z });
    const sz = 1.6 + rng() * 1.8;
    caneFields[cn % caneFields.length].add(x, y - 0.15, z, sz, rng() * Math.PI * 2, (rng() - 0.5) * 0.7);
    cn++;
  }
  for (const f of caneFields) group.add(f.finalize());

  // ---- upside-down ice-cream cones standing in the meadow ---------------------------------------------
  const coneFields = PALETTE.scoops.map((c, i) => new InstancedField(iceCreamConeGeometry(650 + i, c), 30));
  let ic = 0; tries = 0;
  const conePts = [];
  while (ic < 60 && tries < 12000) {
    tries++;
    const { x, z } = spot(0.85);
    if (!onGround(x, z) || inLake(x, z) || !isClear(x, z, 4) || districtAt(x, z)) continue;
    const near = terrain.distToNetwork(x, z);
    if (near < 7 || near > 70) continue;
    if (conePts.some((p) => Math.hypot(p.x - x, p.z - z) < 14) || treePts.some((p) => Math.hypot(p.x - x, p.z - z) < 5)) continue;
    const y = terrain.heightAt(x, z);
    if (y > 24 || y < -3 || terrain.slopeAt(x, z) > 0.6) continue;
    conePts.push({ x, z });
    // leaning up to 30 degrees, each its own way
    const lean = rng() * 0.52, dir = rng() * Math.PI * 2;
    coneFields[ic % coneFields.length].add(x, y - 0.05, z, 5 + rng() * 4.5, rng() * Math.PI * 2, Math.cos(dir) * lean, Math.sin(dir) * lean);
    ic++;
  }
  for (const f of coneFields) group.add(f.finalize());

  // ---- the themed districts: warehouse yard, gardens, orchard, dairy ----------------------------------------
  const { clearings } = buildDistricts(group, { rng, terrain, isClear, onGround, inLake, treePts });

  // ---- grass and flowers ------------------------------------------------------------------
  // only on flat valley ground: on the cliff face the analytic height and the coarser terrain mesh
  // disagree by metres, so anything seated there floats or sinks. The warehouse yard is mostly bare
  // ground with grass only in patches, and corn fields and building footprints are left clear.
  const yardPatch = (x, z) => Math.sin(x * 0.31 + 1.7) * Math.cos(z * 0.27) > 0.55;
  const inClearing = (x, z) => clearings.some((c) => Math.hypot(c.x - x, c.z - z) < c.r);
  const isMeadow = (x, z, margin) => isClear(x, z, margin) && onGround(x, z) && terrain.chasmAt(x, z) < 0.01
    && (districtAt(x, z) !== 'warehouse' || yardPatch(x, z)) && !inClearing(x, z);
  const grass = buildGrassField({ terrain, isClear: isMeadow, sunDirection, budget: 230000 });
  group.add(grass.group);
  updaters.push((t, dt, cam) => grass.update(t, dt, cam));
  const flowers = buildFlowerField({ terrain, isClear: isMeadow, count: 7000 });
  group.add(flowers);
  tiers.medium.push(flowers);

  // ---- the sea of cloud beyond the cliff, with citrus slices resting on it -------------------------------
  if (terrain.cloudZone) {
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
 * Beyond the cliff: a sea of golden-hour cloud just below the walkways. Big
 * puffy clouds crowd the whole zone (kept off the walkways themselves), a
 * flat cloud floor hides the drop beneath, and giant citrus slices lie about on
 * top of the puffs. The sea breathes slowly.
 */
function buildCloudSea(terrain, rng) {
  const group = new THREE.Group();
  group.name = 'cloud-sea';
  const cz = terrain.cloudZone;
  // the floor: a wide warm disc a little below walkway level
  const seaMat = new THREE.MeshStandardMaterial({ color: 0xf9ebdc, roughness: 1, metalness: 0 });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(360, 64), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(cz.x + 150, -4.5, cz.z + 150);
  sea.receiveShadow = true;
  group.add(sea);

  const sample = () => ({ x: cz.x - 30 + rng() * 300, z: cz.z - 30 + rng() * 300 });
  // puffs: dense, solid cumulus, never on the walkways
  const puffGeos = [0, 1, 2, 3].map((i) => cloudPuffGeometry(700 + i));
  const puffs = puffGeos.map((geo) => new InstancedField(geo, 560, cloudMaterial, { castShadow: false }));
  for (const p of puffs) p.mesh.receiveShadow = false;
  const puffPts = [];
  let n = 0, tries = 0, i = 0;
  while (n < 2100 && tries < 40000) {
    tries++;
    const { x, z } = sample();
    const ch = terrain.chasmAt(x, z);
    if (ch < 0.35) continue;
    const dNet = terrain.distToNetwork(x, z);
    // small puffs lap at the walkways, bigger ones roll away into the distance; tops sit around deck level
    let s, y;
    if (dNet < 22) { s = 5 + rng() * 4; y = -4.5 - s * 0.7; }
    else if (dNet < 45) { s = 9 + rng() * 7; y = -5 - s * 0.65; }
    else { s = 12 + rng() * 12; y = -5 - s * 0.5; }
    if (dNet < 5 + s * 0.45) continue;                       // leave the walkways and decks clear
    if (puffPts.some((p) => Math.hypot(p.x - x, p.z - z) < s * 0.3)) continue;
    const k = i++ % 4;
    puffPts.push({ x, z, s, y, top: y + s * puffGeos[k].userData.top, dNet });
    puffs[k].add(x, y, z, s, rng() * Math.PI * 2);
    n++;
  }
  // a line of clouds piled against the cliff below the valley's edge
  tries = 0;
  while (n < 2180 && tries < 4000) {
    tries++;
    const along = rng();
    const x = along < 0.5 ? cz.x + 8 + rng() * 10 : cz.x + 10 + rng() * 260;
    const z = along < 0.5 ? cz.z + 10 + rng() * 260 : cz.z + 8 + rng() * 10;
    if (terrain.chasmAt(x, z) < 0.3 || terrain.distToNetwork(x, z) < 9) continue;
    const s = 7 + rng() * 6;
    puffs[i++ % 4].add(x, -6 - s * 0.6, z, s, rng() * Math.PI * 2);
    n++;
  }
  for (const p of puffs) group.add(p.finalize());

  // citrus half-slices nestled on the cloud tops: lots of them, most standing on their cut edge, some lying down
  const kinds = Object.entries(PALETTE.citrus);
  const slices = kinds.map(([name, cols], k) => new InstancedField(citrusHalfGeometry(800 + k, cols), 90, vegetationMaterial));
  let sc = 0; tries = 0;
  const seats = puffPts.filter((p) => p.s >= 6 && p.dNet > 6.5 && p.dNet < 110);
  while (sc < 340 && tries < 6000 && seats.length) {
    tries++;
    const seat = seats[Math.floor(rng() * seats.length)];
    if (seat.used) continue;
    seat.used = true;
    const r = THREE.MathUtils.clamp(seat.s * 0.38, 2.4, 6.5);
    const ox = (rng() - 0.5) * seat.s * 0.2, oz = (rng() - 0.5) * seat.s * 0.2;
    const field = slices[sc % slices.length];
    const lying = rng() < 0.28;
    if (lying) field.add(seat.x + ox, seat.top - r * 0.08, seat.z + oz, r, rng() * Math.PI * 2, Math.PI / 2 + (rng() - 0.5) * 0.3, (rng() - 0.5) * 0.2);
    else field.add(seat.x + ox, seat.top - r * 0.18, seat.z + oz, r, rng() * Math.PI * 2, (rng() - 0.5) * 0.3, (rng() - 0.5) * 0.35);
    sc++;
  }
  for (const f of slices) group.add(f.finalize());

  const base = puffs.map((p) => p.mesh.position.y);
  return {
    group,
    update(t) {
      for (let k = 0; k < puffs.length; k++) puffs[k].mesh.position.y = base[k] + Math.sin(t * 0.22 + k * 1.6) * 0.45;
      sea.position.y = -4.5 + Math.sin(t * 0.2) * 0.15;
    }
  };
}
