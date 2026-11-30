import * as THREE from 'three';
import { METABOLITES, REACTIONS, REGIONS, PATHWAY_LABELS } from '../data/pathways.js';
import { NODE_POSITIONS, COMPARTMENTS, REGION_PATCHES, WORLD, LAKE, CLOUD_ZONE, zoneAt } from '../data/layout.js';
import { nodeById, reactionsBetween } from '../graph.js';
import { makeLabel } from './labels.js';
import { buildLandmark, buildGate, structureMaterials } from './landmarks.js';
import { citrusMaterials } from './materials.js';
import { mergeColored, PALETTE } from './stylized.js';
import { buildMolecule } from './molecules.js';
import { Terrain, distToSegment } from './terrain.js';
import { buildLake } from './water.js';
import { buildVegetation } from './vegetation.js';
import { loadPBR } from './assets.js';

// subtle road tints per pathway, multiplied with the scanned gravel
const PATHWAY_COLORS = {
  glycolysis: 0xf4f0e8, gluconeogenesis: 0xc4d6e8, glycogen: 0xecd4a8, ppp: 0xd8c8ee,
  shunt: 0xeac2c2, anaerobic: 0xd0d6de, amino: 0xd0d6de, oxidative: 0xeac6ac, tca: 0xe8c0c8, anaplerosis: 0xd8c8a8,
  sugars: 0xeccad8
};
const HIGHLIGHT = 0xffcc4d;
const NEXT = 0x5ee0c1;
const BARRIER_TOP = 1.0;      // feet must be this high above the planks to clear a road-closed barricade
const BRIDGE_RISE = 2.7;      // how far a flyover walkway climbs above the walkway it crosses
const BRIDGE_HALF = 10;       // half-length of the ramp up to and down from the crossing
const ONE_WAY_GRACE = 4;      // metres past the plaza edge within which a one-way road still lets you back out
const RAIL_TOP = 1.09, RAIL_MID = 0.64, RAIL_BASE = 0.4;   // deck railing heights (world y), level with the walkway rails

/** Smooth bump profile, 1 at the centre, 0 with zero slope at ±half. */
function bump(d, half) {
  const u = Math.max(0, 1 - Math.abs(d) / half);
  return u * u * (3 - 2 * u);
}

/**
 * Plazas you can walk into but never out of once one-way roads are enforced:
 * every plaza from which no walkable sequence of roads leads back to glucose.
 * (With the TCA Kingdom built there are none; the set is kept data-driven so a
 * future stub world gets its "walk back" exit automatically.)
 */
function findTrapNodes() {
  const back = new Map();
  const add = (a, b) => { if (!back.has(a)) back.set(a, []); back.get(a).push(b); };
  for (const r of REACTIONS) {
    add(r.to, r.from);
    if (r.reversible) add(r.from, r.to);
  }
  const seen = new Set(['glucose']), stack = ['glucose'];
  while (stack.length) for (const n of back.get(stack.pop()) || []) if (!seen.has(n)) { seen.add(n); stack.push(n); }
  return new Set(METABOLITES.map((m) => m.id).filter((id) => !seen.has(id)));
}

export class World {
  constructor(scene, renderer, { sunDirection }) {
    this.scene = scene;
    this.renderer = renderer;
    this.sunDirection = sunDirection;
    this.nodes = new Map();
    this.edges = new Map();
    this.animated = [];
    this.blocked = new Set();
    this.highlighted = new Set();
    this.nextEdge = null;
    this.beaconNode = null;
    this.time = 0;
    this.obstacles = [];        // {x,z,r} footprints vegetation must avoid (buildings, gates)
    this.obstacleSources = [];
    this.trapNodes = findTrapNodes();   // plazas with no walkable way back (one-way roads only lead in)
    this.buildTerrain();
  }

  /** Loads scanned materials, then lays out roads, plazas, walls and vegetation. */
  async init() {
    this.M = structureMaterials();
    this.lake = buildLake(this.scene, LAKE, this.sunDirection, { hideInReflection: () => (this.vegetation ? [this.vegetation.group] : []) });
    this.buildRoads();
    this.buildNodes();
    this.buildCompartments();
    this.buildCliffGates();
    this.buildRegionTints();
    // building footprints are known once the landmark builders have run their async setup
    await new Promise((r) => setTimeout(r, 0));
        await new Promise((r) => setTimeout(r, 50));
    for (const { group, landmark } of this.obstacleSources) {
      for (const o of landmark.userData.obstacles || []) this.obstacles.push({ x: group.position.x + o.x, z: group.position.z + o.z, r: o.r });
    }
    // vegetation never grows where the land has dropped away into cloud
    this.vegetation = await buildVegetation(this.scene, this.renderer, this.terrain, (x, z, margin) => this.isClear(x, z, margin) && this.terrain.chasmAt(x, z) < 0.3, { sunDirection: this.sunDirection, zoneAt });
    return this;
  }

  // ---------------------------------------------------------------- terrain
  buildTerrain() {
    const nodes = Object.values(NODE_POSITIONS);
    const segments = REACTIONS.map((r) => ({ a: NODE_POSITIONS[r.from], b: NODE_POSITIONS[r.to] }));
    for (const c of COMPARTMENTS) {
      const n = 24;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        nodes.push({ x: c.center.x + Math.cos(a) * c.radius, z: c.center.z + Math.sin(a) * c.radius });
      }
    }
    this.terrain = new Terrain({ size: WORLD.size, network: { nodes, segments }, lake: LAKE, cloudZone: CLOUD_ZONE });
    this.scene.add(this.terrain.mesh);
  }

  heightAt(x, z) { return this.terrain.heightAt(x, z); }

  isClear(x, z, margin = 2) {
    for (const n of this.nodes.values()) if (Math.hypot(n.pos.x - x, n.pos.z - z) < WORLD.plazaRadius + 1.5 + margin) return false;
    for (const e of this.edges.values()) {
      const a = e.a.clone().add(e.offset), b = e.b.clone().add(e.offset);
      if (distToSegment(x, z, a, b) < e.width / 2 + 1.2 + margin) return false;
    }
    for (const c of COMPARTMENTS) {
      const d = Math.hypot(x - c.center.x, z - c.center.z);
      if (d > c.radius - 3.5 - margin && d < c.radius + 1.5 + margin) return false;
    }
    for (const o of this.obstacles) if (Math.hypot(x - o.x, z - o.z) < o.r + margin) return false;
    return true;
  }

  nodePos(id) {
    const p = NODE_POSITIONS[id];
    return new THREE.Vector3(p.x, 0, p.z);
  }

  // ---------------------------------------------------------------- roads
  buildRoads() {
    const M = this.M;
    this.crossings = this.walkwayCrossings();
    for (const r of REACTIONS) {
      const a = this.nodePos(r.from);
      const b = this.nodePos(r.to);
      const dir = b.clone().sub(a);
      const len = dir.length();
      dir.normalize();
      const right = new THREE.Vector3(-dir.z, 0, dir.x);
      const opposite = reactionsBetween(r.from, r.to).filter((o) => o.id !== r.id && o.from === r.to);
      const lane = opposite.length ? 1.8 : 0;
      const offset = right.clone().multiplyScalar(lane);
      const mid = a.clone().add(b).multiplyScalar(0.5).add(offset);
      const yaw = Math.atan2(dir.x, dir.z);
      const group = new THREE.Group();

      const width = r.pathway === 'glycolysis' ? WORLD.roadWidth + 1.0 : WORLD.roadWidth;
      const roadLen = len - WORLD.plazaRadius * 1.2;
      // roads that reach into the cloud zone are plank walkways with rails; the rest are sand roads with kerbs
      const walkway = zoneAt(a.x, a.z) === 'cloud' || zoneAt(b.x, b.z) === 'cloud';
      let color, roadMat, road, railEnds = null;
      if (walkway) {
        color = 0xffffff;
        roadMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
        // planks run under the decks; the railings start where the walkway has cleared the deck rim and any
        // neighbouring walkway that leaves the same deck at a narrow angle
        const plankStart = WORLD.plazaRadius * 0.6;                                   // distance of the plank end from each plaza centre
        const fromClear = this.railClearance(r.from, dir, dir, width, r.id);
        const toClear = this.railClearance(r.to, dir, dir.clone().negate(), width, r.id);
        const rails = {};
        for (const side of [-1, 1]) {
          rails[side] = {
            start: -roadLen / 2 + (Math.min(fromClear[side], len / 2) - plankStart),
            end: roadLen / 2 - (Math.min(toClear[side], len / 2) - plankStart)
          };
        }
        // where each rail starts and ends, in world space, so the deck railings can join them
        railEnds = {};
        for (const side of [-1, 1]) {
          const across = right.clone().multiplyScalar(-side * (width / 2 + 0.28));   // local +x is -right
          const at = (z) => mid.clone().add(dir.clone().multiplyScalar(z)).add(across);
          railEnds[side] = { from: at(rails[side].start), to: at(rails[side].end) };
        }
        // where another walkway crosses this one, one of the two climbs over the other on a little bridge:
        // the flyover's planks and rails rise in a smooth hump centred on the crossing, the lower walkway runs
        // straight underneath, and both keep their railings unbroken
        const crossings = this.crossings.byRoad.get(r.id) || [];
        const bumps = crossings.filter((c) => c.over).map((c) => ({ z: c.t - len / 2, h: BRIDGE_RISE, half: BRIDGE_HALF, legAt: c.radius + 1.0 }));
        road = new THREE.Mesh(this.walkwayGeometry(width, roadLen, roadLen, { rails, bumps }), roadMat);
        road.castShadow = true;
      } else {
        color = PATHWAY_COLORS[r.pathway] ?? 0xdddddd;
        roadMat = M.road.clone();
        roadMat.color.setHex(color);
        road = new THREE.Mesh(new THREE.BoxGeometry(width, 0.18, roadLen, 1, 1, 8), roadMat);
      }
      road.position.copy(mid);
      // overlapping walkways near a deck get a few millimetres of height between them so the planks never flicker
      road.position.y = 0.09 + (walkway ? (this.edges.size % 6) * 0.006 : 0);
      road.rotation.y = yaw;
      road.receiveShadow = true;
      group.add(road);

      if (!walkway) {
        for (const side of [-1, 1]) {
          const kerb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, roadLen), M.kerb);
          kerb.position.copy(mid).add(right.clone().multiplyScalar(side * (width / 2 + 0.16)));
          kerb.position.y = 0.15;
          kerb.rotation.y = yaw;
          kerb.receiveShadow = true;
          kerb.castShadow = true;
          group.add(kerb);
        }
      }

      // the flyover's hump, as a function of distance along the road from node a (for things placed on the planks)
      const bridges = walkway ? (this.crossings.byRoad.get(r.id) || []).filter((c) => c.over).map((c) => ({ t: c.t, h: BRIDGE_RISE, half: BRIDGE_HALF })) : [];
      const liftAt = (t) => bridges.reduce((s, b) => s + b.h * bump(t - b.t, b.half), 0);

      // painted direction markers
      const arrows = [];
      const arrowMat = new THREE.MeshStandardMaterial({ color: 0xbfb6a4, roughness: 0.95 });
      const usable = len - WORLD.plazaRadius * 2.4;
      const count = Math.max(1, Math.floor(usable / 6));
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        const pos = a.clone().add(dir.clone().multiplyScalar(WORLD.plazaRadius * 1.2 + usable * t)).add(offset);
        const arrow = this.makeArrow(arrowMat, r.reversible);
        arrow.position.copy(pos);
        arrow.position.y = 0.19 + liftAt(WORLD.plazaRadius * 1.2 + usable * t);
        arrow.rotation.y = yaw;
        group.add(arrow);
        arrows.push(arrow);
      }

      // enzyme sign on a timber post
      const subBits = [];
      if (r.inputs?.length) subBits.push(r.inputs.join(', ') + ' in');
      if (r.outputs?.length) subBits.push(r.outputs.join(', ') + ' out');
      const sign = makeLabel(r.enzyme, {
        fontSize: 34, scale: 0.0075, maxWidth: 700, sub: subBits.join(' · ') || undefined,
        bg: 'rgba(28, 32, 40, 0.84)', border: r.reversible ? 'rgba(94,224,193,0.9)' : 'rgba(255,140,140,0.9)', color: '#fff'
      });
      const midLift = liftAt(len / 2);
      sign.position.copy(mid).add(right.clone().multiplyScalar(width / 2 + 1.7));
      sign.position.y = 2.5 + midLift;
      group.add(sign);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.3, 0.16), M.planksDark);
      post.position.copy(sign.position);
      post.position.y = 1.15 + midLift;
      post.castShadow = true;
      group.add(post);

      const barrier = this.makeBarrier(r.enzyme);
      barrier.position.copy(mid);
      barrier.position.y = midLift;
      barrier.rotation.y = yaw;
      barrier.visible = false;
      group.add(barrier);

      const flowMat = new THREE.MeshStandardMaterial({ color: NEXT, emissive: NEXT, emissiveIntensity: 2.2, transparent: true, opacity: 0.95 });
      const flow = [];
      for (let i = 0; i < 6; i++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), flowMat);
        dot.visible = false;
        group.add(dot);
        flow.push(dot);
      }

      this.scene.add(group);
      this.edges.set(r.id, {
        data: r, a, b, dir, len, offset, group, road, roadMat, baseColor: color, arrows, barrier, flow, sign, yaw, width, mid, midLift,
        bridges, railEnds, underpasses: walkway ? (this.crossings.byRoad.get(r.id) || []).filter((c) => !c.over).map((c) => ({ t: c.t, half: c.radius })) : [],
        pile: null
      });
    }
    for (const c of this.crossings.points) this.obstacles.push({ x: c.x, z: c.z, r: c.radius + 1 });
  }

  /** Metres the walking surface is raised at (x, z): the hump of a flyover, counted only on the flyover's own road. */
  bridgeLift(x, z, roadId) {
    const e = roadId ? this.edges.get(roadId) : null;
    if (!e || !e.bridges.length) return 0;
    const t = (x - e.a.x - e.offset.x) * e.dir.x + (z - e.a.z - e.offset.z) * e.dir.z;
    return e.bridges.reduce((s, b) => s + b.h * bump(t - b.t, b.half), 0);
  }

  /**
   * True when (x, z) lies inside one of the crossing zones (flyover hump or
   * underpass) of the given road. Inside such a zone the explorer is on that
   * road alone, whatever other strips overlap it there.
   */
  inCrossingZone(roadId, x, z) {
    const e = roadId ? this.edges.get(roadId) : null;
    if (!e || (!e.bridges.length && !e.underpasses.length)) return false;
    const t = (x - e.a.x - e.offset.x) * e.dir.x + (z - e.a.z - e.offset.z) * e.dir.z;
    return e.bridges.some((b) => Math.abs(t - b.t) < b.half) || e.underpasses.some((u) => Math.abs(t - u.t) < u.half);
  }

  /**
   * Road-closed barricades are solid: a step that would carry the explorer
   * through one (the plane across the road at its midpoint) is stopped on the
   * near side, unless the feet are already above the barricade (a jump).
   * `onRoad` is the road the explorer is walking: at a crossing only that
   * road's barricade counts.
   */
  barrierCheck(px, pz, nx, nz, airY = 0, onRoad = null) {
    if (airY >= BARRIER_TOP) return { x: nx, z: nz };
    const atCrossing = this.inCrossingZone(onRoad, nx, nz);
    for (const id of this.blocked) {
      const e = this.edges.get(id);
      if (!e) continue;
      if (atCrossing && id !== onRoad) continue;
      const sP = (px - e.mid.x) * e.dir.x + (pz - e.mid.z) * e.dir.z;
      const sN = (nx - e.mid.x) * e.dir.x + (nz - e.mid.z) * e.dir.z;
      const lat = Math.abs(-(nx - e.mid.x) * e.dir.z + (nz - e.mid.z) * e.dir.x);
      if (lat > e.width / 2 + 0.6) continue;
      const crosses = (sP < 0) !== (sN < 0) || Math.abs(sN) < 0.45;
      if (!crosses) continue;
      const sideSign = sP < 0 ? -1 : 1;
      const keep = sideSign * Math.max(0.45, Math.abs(sP));
      return { x: nx + e.dir.x * (keep - sN), z: nz + e.dir.z * (keep - sN), blockedBy: e };
    }
    return { x: nx, z: nz };
  }

  /**
   * A plank walkway over the cloud: alternating boards across the width, a
   * pair of bearers underneath, and post-and-rail railings on both sides.
   * Built as one vertex-coloured geometry, centred, running along +z.
   */
  walkwayGeometry(width, length, railLength = length, { railStart = null, railEnd = null, rails = null, bumps = [] } = {}) {
    const parts = [];
    const wood = [0xcfa36c, 0xc2955f, 0xd8ad78, 0xb98a56];
    const dark = PALETTE.woodDark;
    const plankW = 0.62, gap = 0.06;
    // anything long that runs along the walkway is subdivided when there is a hump, so it follows the arch
    // instead of cutting straight through it as a chord
    const segs = (len) => (bumps.length ? Math.max(1, Math.ceil(len / 0.5)) : 1);
    const count = Math.floor(length / (plankW + gap));
    const start = -length / 2 + ((length - count * (plankW + gap)) / 2);
    for (let i = 0; i < count; i++) {
      const g = new THREE.BoxGeometry(width + 0.3, 0.14, plankW);
      g.translate((i % 3 === 0 ? 0.04 : -0.03), 0, start + i * (plankW + gap) + plankW / 2);
      parts.push({ geo: g, color: wood[(i * 7) % wood.length] });
    }
    for (const x of [-width / 2 + 0.3, width / 2 - 0.3]) {
      const beam = new THREE.BoxGeometry(0.22, 0.22, length, 1, 1, segs(length));
      beam.translate(x, -0.17, 0);
      parts.push({ geo: beam, color: dark });
    }
    // railings are shorter than the planks: each side's rail stops at the deck edge, or, on the side where a
    // neighbouring walkway leaves the same deck at a narrow angle and overlaps this one, where the two part.
    // Where another walkway crosses this one, each side's rail has a gap (`rails[side].gaps`: [{ z, half }])
    // whose ends are exactly where this rail meets the other walkway's rails, so the railings touch.
    for (const side of [-1, 1]) {
      const z0 = rails?.[side]?.start ?? railStart ?? -railLength / 2;
      const z1 = rails?.[side]?.end ?? railEnd ?? railLength / 2;
      let intervals = [[z0, z1]];
      for (const gap of rails?.[side]?.gaps || rails?.gaps || []) {
        const next = [];
        for (const [s, e] of intervals) {
          if (gap.z - gap.half > e || gap.z + gap.half < s) { next.push([s, e]); continue; }
          if (gap.z - gap.half > s) next.push([s, gap.z - gap.half]);
          if (gap.z + gap.half < e) next.push([gap.z + gap.half, e]);
        }
        intervals = next;
      }
      const x = side * (width / 2 + 0.28);
      for (const [s, e] of intervals) {
        const rl = e - s;
        if (rl <= 0.5) continue;
        const postEvery = 2.6, posts = Math.max(1, Math.round(rl / postEvery));
        for (let i = 0; i <= posts; i++) {
          const z = s + (i / posts) * rl;
          const post = new THREE.BoxGeometry(0.14, 1.05, 0.14);
          post.translate(x, 0.5, z);
          parts.push({ geo: post, color: dark });
        }
        const rail = new THREE.BoxGeometry(0.1, 0.08, rl, 1, 1, segs(rl));
        rail.translate(x, 1.0, (s + e) / 2);
        parts.push({ geo: rail, color: wood[0] });
        const mid = new THREE.BoxGeometry(0.06, 0.06, rl, 1, 1, segs(rl));
        mid.translate(x, 0.55, (s + e) / 2);
        parts.push({ geo: mid, color: dark });
      }
    }
    // a flyover: planks, bearers, posts and rails all rise together in a smooth hump over the crossing, and a
    // pair of trestle legs under the deck carry it (they stand on the lower walkway's verges, not its planks)
    if (bumps.length) {
      const rise = (z) => bumps.reduce((s, b) => s + b.h * bump(z - b.z, b.half), 0);
      for (const b of bumps) {
        for (const dz of [-(b.legAt || 4.5), b.legAt || 4.5]) for (const x of [-width / 2 + 0.3, width / 2 - 0.3]) {
          const h = rise(b.z + dz) - 0.2;
          if (h < 0.4) continue;
          const leg = new THREE.BoxGeometry(0.2, h, 0.2);
          leg.translate(x, -0.3 - h / 2, b.z + dz);
          parts.push({ geo: leg, color: dark });
        }
      }
      const merged = mergeColored(parts);
      const pos = merged.getAttribute('position');
      for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) + rise(pos.getZ(i)));
      pos.needsUpdate = true;
      merged.computeVertexNormals();
      merged.computeBoundingSphere();
      return merged;
    }
    return mergeColored(parts);
  }

  /**
   * Walkways that cross each other away from any shared plaza (there is one
   * such pair: PEPCK over PDH just past the cliff). For each crossing, the
   * point, and for each of the two roads: the distance along it to the crossing
   * (t), the other road's direction in this road's local frame (bx across,
   * bz along), the other road's rail offset (dB), the crossing's half-length
   * along this road (radius) and whether this road is the one that goes over
   * (the longer of the two becomes the flyover, a little bridge over the trunk).
   * Returns { points: [{x,z,radius}], byRoad: Map(id -> [{ t, bx, bz, dB, radius, over }]) }.
   */
  walkwayCrossings() {
    const roads = REACTIONS.filter((r) => zoneAt(NODE_POSITIONS[r.from].x, NODE_POSITIONS[r.from].z) === 'cloud' || zoneAt(NODE_POSITIONS[r.to].x, NODE_POSITIONS[r.to].z) === 'cloud')
      .map((r) => {
        const a = NODE_POSITIONS[r.from], b = NODE_POSITIONS[r.to];
        return { r, ax: a.x, az: a.z, bx: b.x, bz: b.z, w: r.pathway === 'glycolysis' ? WORLD.roadWidth + 1.0 : WORLD.roadWidth };
      });
    const points = [], byRoad = new Map();
    for (let i = 0; i < roads.length; i++) for (let j = i + 1; j < roads.length; j++) {
      const p = roads[i], q = roads[j];
      if (p.r.from === q.r.from || p.r.from === q.r.to || p.r.to === q.r.from || p.r.to === q.r.to) continue;
      const d1x = p.bx - p.ax, d1z = p.bz - p.az, d2x = q.bx - q.ax, d2z = q.bz - q.az;
      const den = d1x * d2z - d1z * d2x;
      if (Math.abs(den) < 1e-6) continue;
      const t = ((q.ax - p.ax) * d2z - (q.az - p.az) * d2x) / den;
      const u = ((q.ax - p.ax) * d1z - (q.az - p.az) * d1x) / den;
      if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue;
      const x = p.ax + d1x * t, z = p.az + d1z * t;
      const l1 = Math.hypot(d1x, d1z), l2 = Math.hypot(d2x, d2z);
      const sin = Math.abs(den) / (l1 * l2);
      // the other road's unit direction in this road's local frame: x across (local +x is the world direction (u.z, -u.x)), z along
      const local = (own, other) => {
        const ux = own.dx / own.l, uz = own.dz / own.l, vx = other.dx / other.l, vz = other.dz / other.l;
        return { bx: vx * uz - vz * ux, bz: vx * ux + vz * uz };
      };
      const P = { dx: d1x, dz: d1z, l: l1 }, Q = { dx: d2x, dz: d2z, l: l2 };
      const radius = (p.w / 2 + q.w / 2 + 0.56) / sin;
      const overRoad = l1 >= l2 ? p : q;    // the longer road (the bypass) flies over the shorter trunk
      const add = (road, tt, len, other, otherW) => {
        if (!byRoad.has(road.r.id)) byRoad.set(road.r.id, []);
        byRoad.get(road.r.id).push({ t: tt * len, ...local(road === p ? P : Q, other), dB: otherW / 2 + 0.28, radius, over: road === overRoad });
      };
      add(p, t, l1, Q, q.w);
      add(q, u, l2, P, p.w);
      points.push({ x, z, radius });
    }
    return { points, byRoad };
  }

  /**
   * How far from a plaza centre a walkway must run before the railing on each
   * side may start: past the deck rim, and on the side where another road
   * leaves the plaza at a narrow angle, past the point where that road has
   * moved clear. `dir` is this walkway's direction along its planks (from
   * node a to node b); `leaving` is the direction it leaves this plaza.
   * Returns { [-1]: metres, [1]: metres } keyed by the walkway's local side.
   */
  railClearance(nodeId, dir, leaving, width, selfId) {
    const p = NODE_POSITIONS[nodeId];
    const out = { [-1]: WORLD.plazaRadius + 1.1, [1]: WORLD.plazaRadius + 1.1 };
    for (const r of REACTIONS) {
      if (r.id === selfId || (r.from !== nodeId && r.to !== nodeId)) continue;
      const q = NODE_POSITIONS[r.from === nodeId ? r.to : r.from];
      const v = new THREE.Vector3(q.x - p.x, 0, q.z - p.z).normalize();
      const theta = Math.acos(THREE.MathUtils.clamp(leaving.dot(v), -1, 1));
      if (theta > Math.PI / 2 - 0.01) continue;
      const otherW = r.pathway === 'glycolysis' ? WORLD.roadWidth + 1.0 : WORLD.roadWidth;
      // the two inner rails (each 0.28 outside its planks) cross where the centrelines are this far apart:
      // the rail on this side starts exactly there, so the two rails meet in a V and run outward together
      const needed = (width / 2 + 0.28) + (otherW / 2 + 0.28);
      const sep = 2 * Math.sin(theta / 2);
      if (sep < 1e-3) continue;
      // which of this walkway's sides the other road lies on (local +x is the world direction (dir.z, -dir.x))
      const side = (v.x * dir.z - v.z * dir.x) >= 0 ? 1 : -1;
      out[side] = Math.max(out[side], needed / sep);
    }
    return out;
  }

  /** A round plank deck for a plaza over the cloud (radial boards), plus a wide lower platform for its building. */
  deckGeometry(radius) {
    const parts = [];
    const wood = [0xcfa36c, 0xc2955f, 0xd8ad78];
    const n = 28;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.92) / n) * Math.PI * 2;
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(Math.cos(a0) * radius, Math.sin(a0) * radius);
      shape.lineTo(Math.cos((a0 + a1) / 2) * radius * 1.01, Math.sin((a0 + a1) / 2) * radius * 1.01);
      shape.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
      shape.lineTo(0, 0);
      const g = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      parts.push({ geo: g, color: wood[i % wood.length] });
    }
    const rim = new THREE.TorusGeometry(radius, 0.14, 8, 64);
    rim.rotateX(Math.PI / 2);
    rim.translate(0, 0.18, 0);
    parts.push({ geo: rim, color: PALETTE.woodDark });
    return mergeColored(parts);
  }

  /**
   * A post-and-rail railing round the rim of a round deck (centre at the
   * origin, in the deck group's frame), matching the walkway rails, with an
   * opening wherever a walkway leaves the deck. Each gap is { a0, a1, p0, p1 }:
   * the angles (atan2(z, x)) between which the rail is left out, and the points
   * where the walkway's own rails start on each side of that opening; a short
   * connector runs from each end of the ring rail to its walkway rail so the
   * railings read as one continuous fence. Overlapping gaps merge.
   */
  railRing(radius, gaps, base = RAIL_BASE) {
    const TAU = Math.PI * 2;
    const dark = PALETTE.woodDark, wood = 0xcfa36c;
    // merge overlapping openings on the circle: each starts in [0, 2π) and may run past 2π; after the sweep,
    // an opening that runs past 2π swallows whatever it reaches at the start of the circle
    const norm = (a) => ((a % TAU) + TAU) % TAU;
    const list = gaps.map((g) => ({ s: norm(g.a0), e: norm(g.a0) + (g.a1 - g.a0), p0: g.p0, p1: g.p1 })).sort((a, b) => a.s - b.s);
    const openings = [];
    for (const g of list) {
      const last = openings[openings.length - 1];
      if (last && g.s <= last.e) { if (g.e > last.e) { last.e = g.e; last.p1 = g.p1; } } else openings.push({ ...g });
    }
    const tail = openings[openings.length - 1];
    while (openings.length > 1 && openings[0].s + TAU <= tail.e) {
      const first = openings.shift();
      if (first.e + TAU > tail.e) { tail.e = first.e + TAU; tail.p1 = first.p1; }
    }

    const parts = [];
    const post = (x, z, yaw) => {
      const g = new THREE.BoxGeometry(0.14, RAIL_TOP + 0.03 - base, 0.14);
      g.rotateY(yaw);
      g.translate(x, (RAIL_TOP + 0.03 + base) / 2, z);
      parts.push({ geo: g, color: dark });
    };
    const bar = (ax, az, bx, bz, y, w, color) => {
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
      if (l < 0.12) return;
      const g = new THREE.BoxGeometry(w, w * 0.8, l);
      g.rotateY(Math.atan2(dx, dz));
      g.translate((ax + bx) / 2, y, (az + bz) / 2);
      parts.push({ geo: g, color });
    };
    const arc = (a0, a1) => {
      const span = a1 - a0, len = radius * span;
      if (len < 0.5) return;
      const posts = Math.max(1, Math.round(len / 2.4));
      for (let i = 0; i <= posts; i++) {
        const a = a0 + (i / posts) * span;
        post(Math.cos(a) * radius, Math.sin(a) * radius, -a);
      }
      for (const [y, tube, color] of [[RAIL_TOP, 0.045, wood], [RAIL_MID, 0.032, dark]]) {
        const g = new THREE.TorusGeometry(radius, tube, 6, Math.max(4, Math.ceil(len / 0.4)), span);
        g.rotateZ(a0);
        g.rotateX(Math.PI / 2);
        g.translate(0, y, 0);
        parts.push({ geo: g, color });
      }
    };
    if (!openings.length) {
      arc(0, TAU);
    } else {
      for (let i = 0; i < openings.length; i++) {
        const g = openings[i], next = openings[(i + 1) % openings.length];
        const start = g.e, end = i + 1 < openings.length ? next.s : next.s + TAU;
        if (end - start < 1e-3) continue;
        arc(start, end);
        // connectors from the ring ends to the walkway rails that begin at this opening
        for (const [a, p] of [[start, g.p1], [end, next.p0]]) {
          const ex = Math.cos(a) * radius, ez = Math.sin(a) * radius;
          bar(ex, ez, p.x, p.z, RAIL_TOP, 0.1, wood);
          bar(ex, ez, p.x, p.z, RAIL_MID, 0.06, dark);
        }
      }
    }
    return mergeColored(parts);
  }

  makeArrow(material, reversible) {
    const g = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 3), material);
    cone.rotation.x = Math.PI / 2;
    cone.position.z = reversible ? 0.9 : 0;
    g.add(cone);
    if (reversible) {
      const back = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 3), material);
      back.rotation.x = -Math.PI / 2;
      back.position.z = -0.9;
      g.add(back, new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.1, 1.2), material));
    } else {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.1, 1.2), material);
      bar.position.z = -1.0;
      g.add(bar);
    }
    g.scale.set(0.85, 0.12, 0.85);
    return g;
  }

  makeBarrier(enzymeName) {
    const g = new THREE.Group();
    const stripe = new THREE.MeshStandardMaterial({ color: 0xd93a2f, roughness: 0.55 });
    const white = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.55 });
    for (let i = -2; i <= 2; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.3), i % 2 ? white : stripe);
      seg.position.set(i * 0.9, 1.1, 0);
      seg.castShadow = true;
      g.add(seg);
    }
    for (const x of [-2.3, 2.3]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.3, 0.2), this.M.ironDark);
      leg.position.set(x, 0.65, 0);
      g.add(leg);
    }
    const lamp = new THREE.PointLight(0xff3020, 6, 14, 2);
    lamp.position.set(0, 1.8, 0);
    g.add(lamp);
    g.userData.lamp = lamp;
    const label = makeLabel('ROAD CLOSED', { fontSize: 44, scale: 0.008, sub: enzymeName + ' deficient', bg: 'rgba(160, 20, 20, 0.92)', border: '#ffffff', color: '#fff', subColor: '#ffd6d6' });
    label.position.y = 3.4;
    g.add(label);
    return g;
  }

  // ---------------------------------------------------------------- plazas
  buildNodes() {
    const M = this.M;
    const ringGeo = new THREE.TorusGeometry(WORLD.plazaRadius + 0.3, 0.22, 10, 64);
    for (const m of METABOLITES) {
      const pos = this.nodePos(m.id);
      const region = REGIONS[m.region];
      const inCloud = zoneAt(pos.x, pos.z) === 'cloud';
      const theme = inCloud ? 'citrus' : 'candy';
      const M = theme === 'citrus' ? citrusMaterials() : this.M;
      const group = new THREE.Group();
      group.position.copy(pos);
      group.position.y = Math.min(0, this.terrain.heightAt(pos.x, pos.z, { walk: true }));

      if (inCloud) {
        // over the cloud the plaza is a round plank deck, on a wider platform that carries its building and gate
        const deck = new THREE.Mesh(this.deckGeometry(WORLD.plazaRadius + 0.5), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
        deck.position.y = 0.24;
        deck.receiveShadow = true;
        deck.castShadow = true;
        group.add(deck);
        group.userData.cloudPads = [];    // small plank pads for the building and the gate, added once their sides are known
      } else {
        const plaza = new THREE.Mesh(new THREE.CylinderGeometry(WORLD.plazaRadius, WORLD.plazaRadius + 0.5, 0.4, 48), M.cobble);
        plaza.position.y = 0.2;
        plaza.receiveShadow = true;
        plaza.castShadow = true;
        group.add(plaza);
      }

      // stone kerb ring with a thin metal inlay in the region colour
      const kerbMat = M.kerb;
      const kerb = new THREE.Mesh(new THREE.TorusGeometry(WORLD.plazaRadius + 0.35, 0.3, 10, 64), kerbMat);
      kerb.rotation.x = Math.PI / 2;
      kerb.position.y = 0.3;
      kerb.receiveShadow = true;
      group.add(kerb);
      // a thin weathered-bronze inlay carries the region colour without glowing
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshStandardMaterial({ color: new THREE.Color(region.color).lerp(new THREE.Color(0x5a5248), 0.6), roughness: 0.6, metalness: 0.7 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.6;
      ring.scale.set(1, 1, 0.2);
      group.add(ring);

      // buildings and gates go where there is clearance from every road
      const dirs = this.clearDirections(m.id, pos);
      const gateDir = m.gateway ? dirs.find((d) => d.ok(6.6, 3.2)) || dirs[0] : null;
      const away = dirs.find((d) => d.ok(10.5, 4.2) && (!gateDir || d.v.dot(gateDir.v) < 0.3)) || null;
      const landmark = buildLandmark(m.landmark, region.color, { smiles: m.smiles, seed: m.id.length * 7 + m.name.length, away: away ? { x: away.v.x, z: away.v.z } : null, theme });
      landmark.position.y = 0.4;
      group.add(landmark);
      this.animated.push(landmark);
      this.obstacleSources.push({ group, landmark });
      if (inCloud) {
        // railings round the deck rim, open wherever a walkway (or the stub to a pad) leaves it; each opening
        // remembers where the walkway's own rails begin so the two railings are joined up
        const railMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
        const deckRailR = WORLD.plazaRadius + 0.45;
        const gaps = [];
        const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
        // an opening spans the walkway's two rail lines where they cross the ring (lateral offsets `lats` from
        // the leaving direction `u`); its ends join the points `pts` where the walkway's rails begin, which on
        // the side of a V with a neighbouring walkway can be well beyond the rim
        const opening = (u, lats, pts) => {
          const th = Math.atan2(u.z, u.x);
          const d = pts.map((p) => ({ d: wrap(Math.atan2(p.z, p.x) - th), p })).sort((a, b) => a.d - b.d);
          const a = lats.map((l) => Math.asin(THREE.MathUtils.clamp(l / deckRailR, -1, 1))).sort((x, y) => x - y);
          gaps.push({ a0: th + a[0], a1: th + a[1], p0: d[0].p, p1: d[1].p });
        };
        for (const e of this.edges.values()) {
          if (!e.railEnds) continue;
          const end = e.data.from === m.id ? 'from' : e.data.to === m.id ? 'to' : null;
          if (!end) continue;
          const u = end === 'from' ? e.dir : e.dir.clone().negate();
          const laneLat = e.offset.x * -u.z + e.offset.z * u.x;     // lane offset across the leaving direction
          opening(u, [-1, 1].map((s) => laneLat + s * (e.width / 2 + 0.28)),
            [-1, 1].map((s) => ({ x: e.railEnds[s][end].x - pos.x, z: e.railEnds[s][end].z - pos.z })));
        }
        // over the cloud the building stands on its own small plank pad, reached by a stub of walkway from the deck
        const pad = (dir, dist, radius, railed) => {
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius - 0.3, 0.3, 28), M.planks);
          disc.position.set(dir.x * dist, 0.1, dir.z * dist);
          disc.receiveShadow = true;
          disc.castShadow = true;
          group.add(disc);
          const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.12, 8, 40), M.planksDark);
          rim.rotation.x = Math.PI / 2;
          rim.position.set(dir.x * dist, 0.26, dir.z * dist);
          group.add(rim);
          const gapLen = Math.max(0.5, dist - radius - WORLD.plazaRadius + 0.4);
          const stub = new THREE.Mesh(this.walkwayGeometry(2.2, gapLen + 1.0, gapLen - 0.6), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
          const mid = WORLD.plazaRadius + 0.1 + gapLen / 2;
          stub.position.set(dir.x * mid, 0.09, dir.z * mid);
          stub.rotation.y = Math.atan2(dir.x, dir.z);
          group.add(stub);
          const rt = { x: -dir.z, z: dir.x };
          if (railed) {
            const padGap = [];
            const r1 = deckRailR, r2 = radius - 0.15;
            const th = Math.atan2(dir.z, dir.x), thB = Math.atan2(-dir.z, -dir.x);
            if (dist < r1 + r2) {
              // the pad overlaps the deck: each ring opens over the arc that lies inside the other platform, and
              // the two fences meet at the points where the rings cross
              const t1 = Math.acos((dist * dist + r1 * r1 - r2 * r2) / (2 * dist * r1));
              const t2 = Math.acos((dist * dist + r2 * r2 - r1 * r1) / (2 * dist * r2));
              const meet = [th - t1, th + t1].map((a) => ({ x: Math.cos(a) * r1, z: Math.sin(a) * r1 }));
              gaps.push({ a0: th - t1, a1: th + t1, p0: meet[0], p1: meet[1] });
              const toPad = (p) => ({ x: p.x - dir.x * dist, z: p.z - dir.z * dist });
              // seen from the pad, the crossing point at th - t1 from the deck lies at thB + t2
              padGap.push({ a0: thB - t2, a1: thB + t2, p0: toPad(meet[1]), p1: toPad(meet[0]) });
            } else {
              // a real stub: its rails run from just inside the deck rim to just inside the pad rim; the deck ring
              // opens for them, and the pad's ring opens for them at the other end
              const s0 = WORLD.plazaRadius + 0.4, s1 = dist - radius + 0.2;
              opening(dir, [-1.38, 1.38], [-1, 1].map((s) => ({ x: dir.x * s0 + rt.x * s * 1.38, z: dir.z * s0 + rt.z * s * 1.38 })));
              const pts = [-1, 1].map((s) => ({ x: dir.x * (s1 - dist) + rt.x * s * 1.38, z: dir.z * (s1 - dist) + rt.z * s * 1.38 }))
                .map((p) => ({ d: wrap(Math.atan2(p.z, p.x) - thB), p })).sort((a, b) => a.d - b.d);
              padGap.push({ a0: thB + pts[0].d, a1: thB + pts[1].d, p0: pts[0].p, p1: pts[1].p });
            }
            const padRail = new THREE.Mesh(this.railRing(r2, padGap, 0.25), railMat);
            padRail.position.set(dir.x * dist, 0, dir.z * dist);
            padRail.name = 'padRail';
            padRail.castShadow = true;
            group.add(padRail);
          } else {
            // the gate pad sits on the deck rim and is wider than any railing could pass: open the ring for it
            const th = Math.atan2(dir.z, dir.x), half = Math.asin(Math.min(1, (radius - 0.2) / deckRailR));
            const at = (a) => ({ x: Math.cos(a) * deckRailR, z: Math.sin(a) * deckRailR });
            gaps.push({ a0: th - half, a1: th + half, p0: at(th - half), p1: at(th + half) });
          }
        };
        if (away) pad(away.v, 10.5, 6.2, true);
        if (m.gateway && gateDir) pad(gateDir.v, 6.6, 3.8, false);
        const deckRail = new THREE.Mesh(this.railRing(deckRailR, gaps), railMat);
        deckRail.name = 'deckRail';
        deckRail.castShadow = true;
        group.add(deckRail);
      }

      if (m.gateway && gateDir) {
        const gd = gateDir.v;
        const gate = buildGate(m.gateway);
        gate.position.set(gd.x * 6.6, 0.4, gd.z * 6.6);
        gate.rotation.y = Math.atan2(gd.x, gd.z);
        group.add(gate);
        const gateLabel = makeLabel(`→ ${m.gateway}`, { fontSize: 34, scale: 0.008, sub: 'coming in a future world', bg: 'rgba(60,64,80,0.9)', border: '#aab2c4', color: '#e7ecf5' });
        gateLabel.position.set(gd.x * 6.6, 7.2, gd.z * 6.6);
        group.add(gateLabel);
        this.obstacles.push({ x: pos.x + gd.x * 6.6, z: pos.z + gd.z * 6.6, r: 4 });
      }

      const sign = makeLabel(m.name, {
        fontSize: 54, scale: 0.0115, maxWidth: 900, sub: `${m.abbr} · ${region.name}`,
        bg: 'rgba(16, 20, 28, 0.9)', border: '#' + region.color.toString(16).padStart(6, '0'), color: '#fff'
      });
      sign.position.y = 10.5;
      group.add(sign);

      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(1.0, 2.6, 46, 20, 1, true),
        new THREE.MeshBasicMaterial({ color: HIGHLIGHT, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      beacon.position.y = 23;
      beacon.visible = false;
      group.add(beacon);
      const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(WORLD.plazaRadius + 1.3, 0.3, 8, 56), new THREE.MeshStandardMaterial({ color: HIGHLIGHT, emissive: HIGHLIGHT, emissiveIntensity: 2.5 }));
      beaconRing.rotation.x = Math.PI / 2;
      beaconRing.position.y = 0.45;
      beaconRing.visible = false;
      group.add(beaconRing);

      this.scene.add(group);
      this.nodes.set(m.id, { data: m, pos, group, ring, beacon, beaconRing, landmark, sign });
    }
  }

  /**
   * Candidate directions around a plaza, best clearance first. Each has
   * `ok(dist, radius)`: true when a footprint of that radius placed `dist`
   * out along the direction stays off every road, plaza and wall.
   */
  clearDirections(nodeId, pos) {
    const roads = [];
    for (const r of REACTIONS) {
      const a = NODE_POSITIONS[r.from], b = NODE_POSITIONS[r.to];
      const width = r.pathway === 'glycolysis' ? WORLD.roadWidth + 1.0 : WORLD.roadWidth;
      roads.push({ a, b, half: width / 2 + 0.8 });
    }
    const clearance = (x, z, radius) => {
      let min = Infinity;
      for (const rd of roads) min = Math.min(min, distToSegment(x, z, rd.a, rd.b) - rd.half - radius);
      for (const [id, p] of Object.entries(NODE_POSITIONS)) if (id !== nodeId) min = Math.min(min, Math.hypot(x - p.x, z - p.z) - WORLD.plazaRadius - radius);
      for (const c of COMPARTMENTS) {
        const d = Math.hypot(x - c.center.x, z - c.center.z);
        min = Math.min(min, Math.abs(d - c.radius) - 2 - radius);
      }
      return min;
    };
    const out = [];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const v = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const score = clearance(pos.x + v.x * 10.5, pos.z + v.z * 10.5, 4.2);
      out.push({ v, score, ok: (dist, radius) => clearance(pos.x + v.x * dist, pos.z + v.z * dist, radius) >= 0 });
    }
    return out.sort((p, q) => q.score - p.score);
  }

  // ---------------------------------------------------------------- walls
  buildCompartments() {
    const M = this.M;
    for (const c of COMPARTMENTS) {
      const centre = new THREE.Vector3(c.center.x, 0, c.center.z);
      const gates = [];
      for (const e of this.edges.values()) {
        for (const p of segmentCircle(e.a, e.b, centre, c.radius)) gates.push(p.add(e.offset));
      }
      const n = Math.round(c.radius * 2.2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        for (const [rad, mat, h, w] of [[c.radius, M.brickRed, 3.4, 1.1], [c.radius - 2.4, M.stone, 2.2, 0.8]]) {
          const p = new THREE.Vector3(centre.x + Math.cos(a) * rad, 0, centre.z + Math.sin(a) * rad);
          if (gates.some((g) => g.distanceTo(p) < 4.8)) continue;
          const seg = new THREE.Mesh(new THREE.BoxGeometry(2.6, h, w), mat);
          seg.position.copy(p);
          seg.position.y = h / 2;
          seg.rotation.y = -a + Math.PI / 2;
          seg.castShadow = true;
          seg.receiveShadow = true;
          this.scene.add(seg);
        }
      }
      for (const g of gates) this.scene.add(this.membraneArch(g, g.clone().sub(centre).normalize()));
    }
  }

  /** The inner-membrane arch: white pillars with tangerine caps and a sign. */
  membraneArch(position, dirOut) {
    const M = citrusMaterials();
    const arch = new THREE.Group();
    arch.position.copy(position);
    arch.rotation.y = Math.atan2(dirOut.x, dirOut.z);
    for (const x of [-3.4, 3.4]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.4, 1.1), M.brickWhite);
      pillar.position.set(x, 3.2, 0);
      pillar.castShadow = true;
      arch.add(pillar);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.1, 4), M.slate);
      cap.position.set(x, 7.6, 0);
      cap.rotation.y = Math.PI / 4;
      arch.add(cap);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.9, 1.3), M.brickRed);
    top.position.y = 6.6;
    top.castShadow = true;
    arch.add(top);
    const lbl = makeLabel('Mitochondrial membrane', { fontSize: 30, scale: 0.008, sub: 'the cliff edge · carrier proteins · double membrane', bg: 'rgba(120,70,30,0.9)', border: '#f4cf4e' });
    lbl.position.y = 8.6;
    arch.add(lbl);
    return arch;
  }

  /**
   * Where a road leaves the valley and heads out over the cloud, an arch marks
   * the inner membrane at the cliff edge, and a short run of cliff-side fence
   * either side of it.
   */
  buildCliffGates() {
    for (const e of this.edges.values()) {
      const a = e.a.clone().add(e.offset), b = e.b.clone().add(e.offset);
      const za = zoneAt(a.x, a.z) === 'cloud', zb = zoneAt(b.x, b.z) === 'cloud';
      if (za === zb) continue;
      // walk along the road to where the ground falls away
      let t0 = 0, t1 = 1;
      for (let i = 0; i < 24; i++) {
        const tm = (t0 + t1) / 2;
        const p = a.clone().lerp(b, tm);
        const over = this.terrain.chasmAt(p.x, p.z) > 0.5;
        if (over === zb) t1 = tm; else t0 = tm;
      }
      const p = a.clone().lerp(b, (t0 + t1) / 2);
      const dirOut = zb ? e.dir.clone() : e.dir.clone().negate();
      this.scene.add(this.membraneArch(p, dirOut));
      this.obstacles.push({ x: p.x, z: p.z, r: 4.5 });
    }
  }

  buildRegionTints() {
    for (const patch of REGION_PATCHES) {
      const region = REGIONS[patch.region];
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(patch.radius, 48),
        new THREE.MeshStandardMaterial({ color: region.color, transparent: true, opacity: 0.05, roughness: 1, depthWrite: false })
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(patch.center.x, 0.02, patch.center.z);
      this.scene.add(disc);
    }
  }

  // ---------------------------------------------------------------- state API
  setBlocked(reactionIds) {
    this.blocked = new Set(reactionIds);
    for (const [id, e] of this.edges) {
      const on = this.blocked.has(id);
      e.barrier.visible = on;
      if (on && !e.pile) { e.pile = this.makePile(e); e.group.add(e.pile); }
      if (e.pile) e.pile.visible = on;
      e.roadMat.color.setHex(on ? 0x8a5a5a : e.baseColor);
    }
  }

  /**
   * What accumulates behind a closed road: a heap of the substrate's molecules
   * on the planks just before the barricade, with a label. The substrate is the
   * reaction's `from` node (every closable road is irreversible).
   */
  makePile(e) {
    const g = new THREE.Group();
    const m = nodeById[e.data.from];
    const spots = [[0, 0, 0], [0.9, 0.5, 0], [-0.8, 0.7, 0.05], [0.3, -0.9, 0], [-0.4, -0.3, 0.55], [0.5, 0.4, 0.6], [-0.9, -0.8, 0], [0.1, 1.1, 0], [1.1, -0.4, 0.05], [-1.2, 0.1, 0]];
    const lateralMax = e.width / 2 - 0.35;
    spots.forEach(([lx, lz, ly], i) => {
      const mol = buildMolecule(m.smiles || 'CCO', { seed: i + 3, height: 0.85 });
      mol.position.set(THREE.MathUtils.clamp(lx, -lateralMax, lateralMax), ly, lz);
      mol.rotation.set(0, i * 1.7, 0);
      g.add(mol);
    });
    const label = makeLabel(`${m.name} piling up`, { fontSize: 28, scale: 0.006, sub: 'nothing can act on it: the enzyme beyond is out', bg: 'rgba(120, 60, 20, 0.88)', border: '#ffd6a0', color: '#fff', subColor: '#ffe6c6' });
    label.position.y = 1.7;
    g.add(label);
    // on the road, 4.5 m before the barricade on the substrate's side
    g.position.copy(e.mid).addScaledVector(e.dir, -4.5);
    g.position.y = 0.16 + e.midLift;
    g.rotation.y = e.yaw;
    return g;
  }

  setRoute(edgeIds, nextEdgeId) {
    this.highlighted = new Set(edgeIds);
    this.nextEdge = nextEdgeId;
    for (const [id, e] of this.edges) {
      const hi = this.highlighted.has(id);
      const next = id === nextEdgeId;
      e.roadMat.color.setHex(this.blocked.has(id) ? 0x8a5a5a : hi ? HIGHLIGHT : e.baseColor);
      e.roadMat.emissive.setHex(hi ? HIGHLIGHT : 0x000000);
      e.roadMat.emissiveIntensity = next ? 0.35 : hi ? 0.14 : 0;
      for (const d of e.flow) d.visible = next;
    }
  }

  setBeacon(nodeId) {
    if (this.beaconNode && this.nodes.has(this.beaconNode)) {
      const n = this.nodes.get(this.beaconNode);
      n.beacon.visible = false;
      n.beaconRing.visible = false;
    }
    this.beaconNode = nodeId;
    if (nodeId && this.nodes.has(nodeId)) {
      const n = this.nodes.get(nodeId);
      n.beacon.visible = true;
      n.beaconRing.visible = true;
    }
  }

  setQuality(q) { this.vegetation?.setQuality(q); }

  // ---------------------------------------------------------------- queries
  nearestNode(p, maxDist = Infinity) {
    let best = null, bestD = maxDist;
    for (const n of this.nodes.values()) {
      const d = Math.hypot(n.pos.x - p.x, n.pos.z - p.z);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best ? { node: best, dist: bestD } : null;
  }

  nearestEdge(p, maxDist = Infinity) {
    let best = null, bestD = maxDist;
    for (const e of this.edges.values()) {
      const a = e.a.clone().add(e.offset), b = e.b.clone().add(e.offset);
      const d = distToSegment(p.x, p.z, a, b);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best ? { edge: best, dist: bestD } : null;
  }

  /**
   * Project a point onto the walkable network (plaza rings and road strips).
   * Plazas are roundabouts: the landmark in the middle is kept clear.
   */
  clampToNetwork(x, z, prefer = null) {
    let best = null, bestD = Infinity;
    const plazaR = WORLD.plazaRadius + 0.2;
    const inner = WORLD.plazaInner;
    // at a bridge the two walkways are at different heights: whoever is on either of them inside the crossing
    // zone stays on it (held between its own rails) rather than stepping across to the other
    // The road the explorer was on last frame (`prefer`) keeps them: while they are still within its strip
    // (between the plazas) they stay on it even where another strip overlaps, and inside a bridge or underpass
    // zone they are held between its rails rather than stepping across to the other walkway. Every result
    // names the road or plaza it put them on, so a brush against a rail never loses track of the road.
    const pe = prefer ? this.edges.get(prefer) : null;
    if (pe) {
      const ax = pe.a.x + pe.offset.x, az = pe.a.z + pe.offset.z;
      const t = (x - ax) * pe.dir.x + (z - az) * pe.dir.z;
      const lat = -(x - ax) * pe.dir.z + (z - az) * pe.dir.x;
      const half = pe.width / 2 + 0.15;
      const zones = [...pe.bridges.map((b) => ({ t: b.t, half: b.half })), ...pe.underpasses];
      const inZone = zones.some((zn) => Math.abs(t - zn.t) < zn.half);
      const between = t > plazaR && t < pe.len - plazaR;
      if (between && ((inZone && Math.abs(lat) < pe.width / 2 + 2.5) || Math.abs(lat) <= half)) {
        const l = THREE.MathUtils.clamp(lat, -half, half);
        return { x: ax + pe.dir.x * t - pe.dir.z * l, z: az + pe.dir.z * t + pe.dir.x * l, onEdge: pe.data.id };
      }
    }
    for (const n of this.nodes.values()) {
      const dx = x - n.pos.x, dz = z - n.pos.z;
      const d = Math.hypot(dx, dz) || 1e-6;
      if (d <= plazaR) {
        if (d >= inner) return { x, z, onNode: n.data.id };
        return { x: n.pos.x + dx / d * inner, z: n.pos.z + dz / d * inner, onNode: n.data.id };
      }
      const over = d - plazaR;
      if (over < bestD) { bestD = over; best = { x: n.pos.x + dx / d * plazaR, z: n.pos.z + dz / d * plazaR, onNode: n.data.id }; }
    }
    for (const e of this.edges.values()) {
      const ax = e.a.x + e.offset.x, az = e.a.z + e.offset.z;
      const bx = e.b.x + e.offset.x, bz = e.b.z + e.offset.z;
      const abx = bx - ax, abz = bz - az;
      const len2 = abx * abx + abz * abz;
      let t = ((x - ax) * abx + (z - az) * abz) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = ax + abx * t, cz = az + abz * t;
      const lx = x - cx, lz = z - cz;
      const lat = Math.hypot(lx, lz) || 1e-6;
      const half = e.width / 2 + 0.15;
      if (lat <= half) {
        const insideLandmark = [...this.nodes.values()].find((n) => Math.hypot(x - n.pos.x, z - n.pos.z) < inner);
        if (!insideLandmark) return { x, z, onEdge: e.data.id };
        const dx = x - insideLandmark.pos.x, dz = z - insideLandmark.pos.z, d = Math.hypot(dx, dz) || 1e-6;
        return { x: insideLandmark.pos.x + dx / d * inner, z: insideLandmark.pos.z + dz / d * inner, onNode: insideLandmark.data.id };
      }
      const over = lat - half;
      if (over < bestD) { bestD = over; best = { x: cx + lx / lat * half, z: cz + lz / lat * half, onEdge: e.data.id }; }
    }
    return best || { x, z };
  }

  /**
   * One-way roads: an irreversible reaction cannot be walked against its arrow.
   * Given the current position and the intended next one, returns the intended
   * position, or, when the step would move backwards along a one-way road strip
   * (between the two plazas, past a short grace zone at the entrance where you
   * can still change your mind), the same step with its backward component
   * removed, plus the road that stopped it.
   */
  oneWayCheck(px, pz, nx, nz, onRoad = null) {
    const plazaR = WORLD.plazaRadius + 0.2;
    // at a bridge or underpass the other walkway's strip overlaps this one; only the road being walked counts
    const atCrossing = this.inCrossingZone(onRoad, nx, nz);
    for (const e of this.edges.values()) {
      if (e.data.reversible) continue;
      if (atCrossing && e.data.id !== onRoad) continue;
      const ax = e.a.x + e.offset.x, az = e.a.z + e.offset.z;
      const dx = e.dir.x, dz = e.dir.z;
      const tN = (nx - ax) * dx + (nz - az) * dz;
      const tP = (px - ax) * dx + (pz - az) * dz;
      // inside a plaza you are free, and while still within the first few metres of the road you may back out
      if (tN < plazaR || tN > e.len - plazaR || tP < plazaR + ONE_WAY_GRACE) continue;
      const lat = Math.abs(-(nx - ax) * dz + (nz - az) * dx);
      if (lat > e.width / 2 + 0.3) continue;                       // not on this strip
      if (tN < tP - 1e-4) {
        const back = tP - tN;
        return { x: nx + dx * back, z: nz + dz * back, blockedBy: e };
      }
    }
    return { x: nx, z: nz };
  }

  lakeDistance(p) {
    return Math.max(0, Math.hypot(p.x - LAKE.x, p.z - LAKE.z) - LAKE.r);
  }

  // ---------------------------------------------------------------- per frame
  update(dt, playerPos, cameraPos) {
    this.time += dt;
    const t = this.time;
    for (const obj of this.animated) obj.userData.animate?.(t);
    this.lake?.update(dt, cameraPos);
    this.vegetation?.update(dt, t, cameraPos);

    if (this.beaconNode && this.nodes.has(this.beaconNode)) {
      const n = this.nodes.get(this.beaconNode);
      n.beaconRing.scale.setScalar(1 + Math.sin(t * 3) * 0.08);
      n.beacon.material.opacity = 0.14 + Math.sin(t * 2) * 0.06;
    }
    if (this.nextEdge && this.edges.has(this.nextEdge)) {
      const e = this.edges.get(this.nextEdge);
      const start = WORLD.plazaRadius, usable = e.len - WORLD.plazaRadius * 2;
      e.flow.forEach((d, i) => {
        const f = ((t * 0.35 + i / e.flow.length) % 1);
        const along = start + usable * f;
        d.position.copy(e.a).add(e.dir.clone().multiplyScalar(along)).add(e.offset);
        d.position.y = 0.6 + Math.sin(f * Math.PI) * 0.4 + e.bridges.reduce((s, b) => s + b.h * bump(along - b.t, b.half), 0);
      });
    }
    for (const id of this.blocked) {
      const e = this.edges.get(id);
      if (e) e.barrier.userData.lamp.intensity = 4 + Math.sin(t * 6) * 3;
    }
    if (cameraPos) {
      this.signTimer = (this.signTimer || 0) + dt;
      if (this.signTimer > 0.1) {
        this.signTimer = 0;
        for (const e of this.edges.values()) {
          const d = cameraPos.distanceTo(e.sign.position);
          e.sign.material.opacity = 1 - smooth(38, 70, d);
          e.sign.visible = e.sign.material.opacity > 0.02;
        }
        for (const n of this.nodes.values()) {
          const d = cameraPos.distanceTo(n.group.position);
          n.sign.material.opacity = 1 - smooth(90, 150, d);
          n.sign.visible = n.sign.material.opacity > 0.02;
        }
      }
    }
  }
}

function smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

function segmentCircle(a, b, c, r) {
  const d = b.clone().sub(a);
  const f = a.clone().sub(c);
  const A = d.dot(d), B = 2 * f.dot(d), C = f.dot(f) - r * r;
  let disc = B * B - 4 * A * C;
  if (disc < 0) return [];
  disc = Math.sqrt(disc);
  const out = [];
  for (const t of [(-B - disc) / (2 * A), (-B + disc) / (2 * A)]) {
    if (t >= 0 && t <= 1) out.push(a.clone().add(d.clone().multiplyScalar(t)));
  }
  return out;
}

export { PATHWAY_COLORS, PATHWAY_LABELS, nodeById, loadPBR };
