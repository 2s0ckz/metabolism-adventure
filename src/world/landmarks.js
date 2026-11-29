import * as THREE from 'three';
import { loadModel, placeModel } from './assets.js';
import { buildMolecule } from './molecules.js';
import { flattenMaterials } from './stylized.js';
import { structureMaterials, citrusMaterials } from './materials.js';
import { candyCaneGeometry, vegetationMaterial } from './stylized.js';
export { structureMaterials };

/**
 * Every plaza has a molecule statue at its centre: a ball-and-stick sculpture
 * of the metabolite generated from its structure, on a stone pedestal, dressed
 * with scanned props. Distinctive buildings (tower, lighthouse, windmill,
 * station, furnace, castle…) stand just outside the plaza ring on the side
 * away from the roads, so each stop still has its own skyline.
 */

const mesh = (geo, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

/** Scanned props keep their silhouettes but are flattened to single pastel colours. */
async function prop(g, id, opts) {
  const t = await loadModel(id);
  if (!t) return null;
  flattenMaterials(t);
  const m = placeModel(t, opts);
  g.add(m);
  return m;
}

const paint = (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.75, metalness: 0.05 });

/**
 * type: landmark style; molecule: { smiles, seed }; away: unit vector (x,z)
 * pointing away from the roads. Returns a Group; `userData.obstacles` lists
 * footprints {x,z,r} (relative to the plaza) for the vegetation to avoid.
 */
export function buildLandmark(type, accentIn, { smiles, seed = 1, away = null, theme = 'candy' } = {}) {
  const g = new THREE.Group();
  const anim = [];
  g.userData.animate = (t) => { for (const f of anim) f(t); };
  g.userData.obstacles = [];
  const OUT = 10.5;                      // distance of the building from the plaza centre
  const ox = away ? away.x * OUT : 0, oz = away ? away.z * OUT : 0;
  const faceIn = away ? Math.atan2(-away.x, -away.z) : 0;   // yaw so the building faces the plaza

  (async () => {
    const M = theme === 'citrus' ? citrusMaterials() : structureMaterials();

    // candy country: a pair of candy-cane posts flank every valley plaza
    if (theme === 'candy') {
      for (const a of [Math.PI * 0.15, Math.PI * 1.15]) {
        const cane = new THREE.Mesh(candyCaneGeometry(seed + a * 10), vegetationMaterial);
        cane.position.set(Math.cos(a) * 2.3, 0, Math.sin(a) * 2.3);
        cane.scale.setScalar(2.2);
        cane.rotation.y = -a + Math.PI / 2;
        cane.castShadow = true;
        g.add(cane);
      }
    }

    // ---- the statue -------------------------------------------------------------------
    const nAtoms = smiles ? (smiles.replace(/[^A-Z]/g, '').length) : 10;
    const statueH = THREE.MathUtils.clamp(2.2 + nAtoms * 0.06, 2.6, 4.6);
    g.add(mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.35, 32), M.stone, 0, 0.17, 0));
    g.add(mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.8, 24), M.stone, 0, 0.75, 0));
    g.add(mesh(new THREE.CylinderGeometry(1.3, 1.1, 0.18, 24), M.stone, 0, 1.24, 0));
    if (smiles) {
      const mol = buildMolecule(smiles, { seed, height: statueH });
      mol.position.y = 1.4;
      g.add(mol);
      anim.push((t) => { mol.rotation.y = t * 0.12; });
    }

    // ---- plaza dressing by type -------------------------------------------------------------
    const lampAt = (a, r = 2.15, id = 'street_lamp_01') => prop(g, id, { height: 4.0, x: Math.cos(a) * r, z: Math.sin(a) * r, rotationY: -a });
    const benchAt = (a, r = 2.0) => prop(g, 'painted_wooden_bench', { height: 1.0, x: Math.cos(a) * r, z: Math.sin(a) * r, rotationY: -a - Math.PI / 2 });
    switch (type) {
      case 'fountain': {
        // the statue stands in a pool
        g.add(mesh(new THREE.TorusGeometry(2.4, 0.3, 10, 40), M.stone, 0, 0.3, 0).rotateX(Math.PI / 2));
        g.add(mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.25, 40), new THREE.MeshPhysicalMaterial({ color: 0x2f6f8a, roughness: 0.08, transmission: 0.4, thickness: 0.6, transparent: true, opacity: 0.9 }), 0, 0.4, 0));
        lampAt(Math.PI * 0.25, 2.3); lampAt(Math.PI * 1.25, 2.3);
        break;
      }
      case 'crossroads': { for (let i = 0; i < 4; i++) lampAt(i * Math.PI / 2 + Math.PI / 4); benchAt(0); benchAt(Math.PI); break; }
      case 'tower': { prop(g, 'wooden_lantern_01', { height: 0.55, x: 2.2, y: 0.9, z: 1.2 }); g.add(mesh(new THREE.BoxGeometry(0.16, 0.9, 0.16), M.planksDark, 2.2, 0.45, 1.2)); break; }
      case 'crystal': {
        prop(g, 'boulder_01', { height: 1.2, x: 2.0, z: -1.4, y: -0.1, rotationY: 1 });
        prop(g, 'fern_02', { height: 0.9, x: -2.0, z: 1.4 });
        prop(g, 'fern_02', { height: 0.8, x: 1.9, z: 1.7, rotationY: 2 });
        break;
      }
      case 'windmill': { prop(g, 'wooden_crate_01', { height: 0.5, x: 2.2, z: 0.9, rotationY: 0.5 }); break; }
      case 'balloon': { prop(g, 'wooden_barrels_01', { height: 1.0, x: 2.0, z: 0.4, rotationY: 1.2 }); prop(g, 'wooden_bucket_01', { height: 0.45, x: -2.0, z: 1.4 }); break; }
      case 'lighthouse': { lampAt(Math.PI * 0.5, 2.2, 'street_lamp_02'); break; }
      case 'station': { benchAt(Math.PI * 0.5); benchAt(Math.PI * 1.5); prop(g, 'wooden_crate_01', { height: 0.5, x: -2.4, z: 0.4, rotationY: 0.3 }); break; }
      case 'harbor': case 'ferry': {
        prop(g, 'wooden_crate_01', { height: 0.5, x: 2.2, z: 0.9, rotationY: 0.4 });
        prop(g, 'wooden_crate_01', { height: 0.5, x: 2.2, y: 0.5, z: 0.9, rotationY: 1.1 });
        prop(g, 'wooden_barrels_01', { height: 1.0, x: -1.0, z: 2.3, rotationY: 2.0 });
        break;
      }
      case 'silo': { prop(g, 'wine_barrel_01', { height: 0.9, x: -2.2, z: 1.0 }); prop(g, 'wooden_crate_01', { height: 0.5, x: 2.2, z: 0.8 }); break; }
      case 'warehouse': { prop(g, 'wooden_barrels_01', { height: 1.0, x: -2.1, z: 1.2, rotationY: 0.3 }); prop(g, 'wooden_crate_02', { height: 0.6, x: 2.2, z: 1.0, rotationY: 0.6 }); break; }
      case 'garden': {
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + 0.5;
          prop(g, 'planter_box_01', { height: 0.5, x: Math.cos(a) * 2.0, z: Math.sin(a) * 2.0, rotationY: -a });
          prop(g, 'flower_gazania', { height: 0.5, x: Math.cos(a) * 2.0, y: 0.45, z: Math.sin(a) * 2.0, rotationY: a });
        }
        break;
      }
      case 'observatory': { lampAt(Math.PI * 1.3, 2.2, 'street_lamp_02'); break; }
      case 'furnace': { prop(g, 'stone_fire_pit', { height: 0.5, x: -2.2, z: 1.4 }); prop(g, 'wooden_crate_01', { height: 0.5, x: 2.2, z: -1.0, rotationY: 0.9 }); break; }
      case 'bridge': { prop(g, 'wooden_lantern_01', { height: 0.55, x: 2.3, y: 0.9, z: 0 }); g.add(mesh(new THREE.BoxGeometry(0.16, 0.9, 0.16), M.planksDark, 2.3, 0.45, 0)); break; }
      case 'castle': { lampAt(Math.PI * 0.75); lampAt(Math.PI * 1.75); break; }
      case 'wheel': { prop(g, 'wooden_bucket_01', { height: 0.45, x: 2.1, z: 1.2 }); prop(g, 'wooden_crate_01', { height: 0.5, x: -2.2, z: 0.6, rotationY: 0.4 }); break; }
      case 'forge': { prop(g, 'barrel_stove', { height: 1.2, x: -2.2, z: 1.0, rotationY: 0.4 }); prop(g, 'wooden_crate_02', { height: 0.6, x: 2.2, z: 0.8, rotationY: 0.9 }); break; }
      case 'turbine': { lampAt(Math.PI * 0.25, 2.2, 'street_lamp_02'); lampAt(Math.PI * 1.25, 2.2, 'street_lamp_02'); break; }
      case 'well': { prop(g, 'wooden_bucket_01', { height: 0.45, x: 2.0, z: -1.0 }); benchAt(Math.PI * 0.5); break; }
      default: break;
    }

    // ---- the building outside the ring (skipped when no side is clear of roads) ------------------
    const b = away ? buildStructure(type, M, anim) : null;
    if (b) {
      b.position.set(ox, 0, oz);
      b.rotation.y = faceIn;
      g.add(b);
      g.userData.obstacles.push({ x: ox, z: oz, r: b.userData.radius || 5 });
    }
  })();
  return g;
}

/** Larger structures that give each stop a silhouette. Faces +z toward the plaza. */
function buildStructure(type, M, anim) {
  const s = new THREE.Group();
  s.userData.radius = 5;
  switch (type) {
    case 'tower': {
      s.add(mesh(new THREE.CylinderGeometry(1.8, 2.1, 7.5, 20), M.brickRed, 0, 3.75, 0));
      s.add(mesh(new THREE.ConeGeometry(2.4, 2.4, 20), M.roofTiles, 0, 8.7, 0));
      s.add(mesh(new THREE.BoxGeometry(0.7, 1.0, 0.12), M.ironDark, 0, 5.2, 1.95));
      prop(s, 'large_castle_door', { height: 2.5, z: 2.0 });
      prop(s, 'wooden_lantern_01', { height: 0.6, x: 1.3, y: 3.0, z: 1.9 });
      break;
    }
    case 'windmill': {
      s.add(mesh(new THREE.CylinderGeometry(1.4, 1.9, 6, 18), M.stone, 0, 3, 0));
      s.add(mesh(new THREE.ConeGeometry(1.7, 1.6, 18), M.roofTiles, 0, 6.8, 0));
      const hub = new THREE.Group();
      hub.position.set(0, 5.4, 1.6);
      for (let i = 0; i < 4; i++) {
        const pivot = new THREE.Group();
        pivot.rotation.z = (i / 4) * Math.PI * 2;
        pivot.add(mesh(new THREE.BoxGeometry(0.3, 3.6, 0.08), M.planks, 0, 1.8, 0));
        pivot.add(mesh(new THREE.BoxGeometry(0.75, 2.8, 0.03), M.planks, 0.38, 2.1, 0.04));
        hub.add(pivot);
      }
      s.add(hub);
      anim.push((t) => { hub.rotation.z = t * 0.6; });
      break;
    }
    case 'balloon': {
      s.add(mesh(new THREE.BoxGeometry(3.6, 2.6, 3.0), M.planks, 0, 1.3, 0));
      const roof = mesh(new THREE.CylinderGeometry(1.9, 1.9, 3.8, 3, 1), M.slate, 0, 3.25, 0);
      roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.scale.set(1, 1, 0.55);
      s.add(roof);
      prop(s, 'wooden_lantern_01', { height: 0.55, x: 0, y: 2.1, z: 1.6 });
      s.userData.radius = 4;
      break;
    }
    case 'lighthouse': {
      s.add(mesh(new THREE.CylinderGeometry(1.1, 1.6, 9, 20), M.plaster, 0, 4.5, 0));
      for (let i = 0; i < 3; i++) s.add(mesh(new THREE.CylinderGeometry(1.27 - i * 0.08, 1.33 - i * 0.08, 1.0, 20), paint(0x9c2f2f), 0, 1.6 + i * 2.8, 0));
      s.add(mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.3, 20), M.ironDark, 0, 9.15, 0));
      s.add(mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.3, 20), new THREE.MeshStandardMaterial({ color: 0xffe9b0, emissive: 0xffd080, emissiveIntensity: 3, roughness: 0.2 }), 0, 9.95, 0));
      s.add(mesh(new THREE.CylinderGeometry(0.98, 0.98, 1.4, 20, 1, true), M.glass, 0, 9.95, 0));
      s.add(mesh(new THREE.ConeGeometry(1.25, 1.0, 20), M.ironDark, 0, 11.1, 0));
      const light = new THREE.PointLight(0xffe0a0, 12, 40, 2);
      light.position.set(0, 9.95, 0);
      s.add(light);
      const beam = mesh(new THREE.ConeGeometry(0.3, 13, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }), 6.5, 9.95, 0);
      beam.rotation.z = Math.PI / 2;
      const pivot = new THREE.Group(); pivot.add(beam); s.add(pivot);
      anim.push((t) => { pivot.rotation.y = t * 0.7; });
      prop(s, 'large_castle_door', { height: 2.2, z: 1.55 });
      break;
    }
    case 'station': {
      s.add(mesh(new THREE.BoxGeometry(8, 0.5, 2.8), M.cobble, 0, 0.25, 2.4));
      for (const x of [-3.2, 3.2]) s.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 4, 10), M.ironDark, x, 2.5, 2.4));
      s.add(mesh(new THREE.BoxGeometry(8.6, 0.2, 3.6), M.slate, 0, 4.55, 2.4));
      s.add(mesh(new THREE.BoxGeometry(2.8, 6.4, 2.8), M.brickRed, 0, 3.2, -0.4));
      s.add(mesh(new THREE.ConeGeometry(2.2, 1.7, 4), M.slate, 0, 7.2, -0.4));
      const face = mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.1, 28), new THREE.MeshStandardMaterial({ color: 0xf2ead8, emissive: 0xfff0d0, emissiveIntensity: 0.3 }), 0, 5.0, 1.05);
      face.rotation.x = Math.PI / 2;
      s.add(face);
      const hand = mesh(new THREE.BoxGeometry(0.05, 0.6, 0.03), M.ironDark, 0, 5.2, 1.12);
      s.add(hand);
      anim.push((t) => { hand.rotation.z = -t * 0.3; hand.position.x = Math.sin(t * 0.3) * 0.25; hand.position.y = 5.0 + Math.cos(t * 0.3) * 0.25; });
      prop(s, 'painted_wooden_bench', { height: 1.0, x: -2.0, z: 2.4, rotationY: Math.PI });
      prop(s, 'painted_wooden_bench', { height: 1.0, x: 2.0, z: 2.4, rotationY: Math.PI });
      s.userData.radius = 6;
      break;
    }
    case 'harbor': { prop(s, 'modular_wooden_pier', { scale: 0.6, x: 0, y: -0.6, z: 0, rotationY: Math.PI }); prop(s, 'wooden_lantern_01', { height: 0.55, x: 1.2, y: 2.6, z: 2.5 }); s.add(mesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), M.planksDark, 1.2, 1.3, 2.5)); s.userData.radius = 6; break; }
    case 'ferry': { prop(s, 'modular_wooden_pier', { scale: 0.45, x: 0, y: -0.55, z: 0, rotationY: Math.PI }); prop(s, 'street_lamp_02', { height: 4.0, x: 1.6, z: 2.6 }); s.userData.radius = 5; break; }
    case 'silo': {
      s.add(mesh(new THREE.CylinderGeometry(1.9, 1.9, 5.2, 20), M.plaster, 0, 2.6, 0));
      s.add(mesh(new THREE.SphereGeometry(1.95, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.slate, 0, 5.2, 0));
      s.add(mesh(new THREE.BoxGeometry(1.0, 1.5, 0.1), M.ironDark, 0, 0.75, 1.9));
      prop(s, 'wooden_crate_01', { height: 0.5, x: 2.6, z: 1.2, rotationY: 0.2 });
      break;
    }
    case 'warehouse': {
      s.add(mesh(new THREE.BoxGeometry(6.4, 3.6, 4.6), M.planks, 0, 1.8, 0));
      const roof = mesh(new THREE.CylinderGeometry(2.8, 2.8, 6.8, 3, 1), M.slate, 0, 4.7, 0);
      roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.scale.set(1, 1, 0.55);
      s.add(roof);
      prop(s, 'large_castle_door', { height: 2.6, z: 2.32 });
      prop(s, 'wooden_barrels_01', { height: 1.0, x: -3.0, z: 3.0, rotationY: 0.3 });
      prop(s, 'wooden_crate_02', { height: 0.6, x: 3.0, z: 3.0, rotationY: 0.6 });
      s.userData.radius = 6;
      break;
    }
    case 'garden': {
      prop(s, 'painted_wooden_bench', { height: 1.0, x: 0, z: 1.5, rotationY: 0 });
      prop(s, 'shrub_03', { height: 1.3, x: -2.2, z: -0.5, rotationY: 1 });
      prop(s, 'shrub_03', { height: 1.2, x: 2.2, z: -0.4, rotationY: 2.4 });
      prop(s, 'street_lamp_02', { height: 3.8, x: 0, z: -1.5 });
      s.userData.radius = 4;
      break;
    }
    case 'observatory': {
      s.add(mesh(new THREE.CylinderGeometry(2.4, 2.8, 3.8, 24), M.stone, 0, 1.9, 0));
      s.add(mesh(new THREE.SphereGeometry(2.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.plaster, 0, 3.8, 0));
      s.add(mesh(new THREE.BoxGeometry(0.55, 2.6, 0.55), M.ironDark, 0, 5.0, 1.0));
      const scope = mesh(new THREE.CylinderGeometry(0.25, 0.3, 3.0, 12), M.metal, 0, 5.6, 1.5);
      scope.rotation.x = -0.9;
      s.add(scope);
      break;
    }
    case 'furnace': {
      s.add(mesh(new THREE.BoxGeometry(3.8, 3.8, 3.8), M.brickRed, 0, 1.9, 0));
      s.add(mesh(new THREE.CylinderGeometry(0.5, 0.6, 3.2, 10), M.ironDark, 1.1, 5.2, -0.9));
      const fireMat = new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff5a00, emissiveIntensity: 2.5 });
      s.add(mesh(new THREE.BoxGeometry(1.6, 1.3, 0.2), fireMat, 0, 1.2, 1.95));
      s.add(mesh(new THREE.BoxGeometry(1.9, 1.6, 0.1), M.ironDark, 0, 1.2, 1.88));
      const glow = new THREE.PointLight(0xff7a2a, 14, 24, 2);
      glow.position.set(0, 1.5, 2.8);
      s.add(glow);
      prop(s, 'barrel_stove', { height: 1.3, x: 2.8, z: 1.6, rotationY: 0.7 });
      const n = 36, pos = new Float32Array(n * 3), seed = new Float32Array(n);
      for (let i = 0; i < n; i++) seed[i] = Math.random();
      const sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      s.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0x6a6a6a, size: 1.4, transparent: true, opacity: 0.3, depthWrite: false })));
      anim.push((t) => {
        fireMat.emissiveIntensity = 2.2 + Math.sin(t * 7) * 0.6 + Math.sin(t * 13) * 0.3;
        glow.intensity = 12 + Math.sin(t * 9) * 4;
        for (let i = 0; i < n; i++) {
          const f = (t * 0.18 + seed[i]) % 1;
          pos[i * 3] = 1.1 + Math.sin(t + i) * f * 1.2; pos[i * 3 + 2] = -0.9 + Math.cos(t * 0.7 + i) * f; pos[i * 3 + 1] = 6.8 + f * 7;
        }
        sg.attributes.position.needsUpdate = true;
      });
      break;
    }
    case 'bridge': {
      s.add(mesh(new THREE.TorusGeometry(3.0, 0.5, 10, 24, Math.PI), M.mossStone, 0, 0.3, 0));
      s.add(mesh(new THREE.BoxGeometry(7.2, 0.4, 2.0), M.stone, 0, 3.6, 0));
      for (let i = -2; i <= 2; i++) s.add(mesh(new THREE.BoxGeometry(0.2, 0.9, 0.2), M.ironDark, i * 1.6, 4.25, 0.9));
      s.userData.radius = 5;
      break;
    }
    case 'castle': {
      for (const [x, z] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) {
        s.add(mesh(new THREE.CylinderGeometry(0.9, 1.0, 5.4, 14), M.brickRed, x, 2.7, z));
        s.add(mesh(new THREE.ConeGeometry(1.15, 1.6, 14), M.slate, x, 6.2, z));
      }
      s.add(mesh(new THREE.BoxGeometry(4.4, 3.6, 4.4), M.brickRed, 0, 1.8, 0));
      prop(s, 'large_castle_door', { height: 2.5, z: 2.22 });
      prop(s, 'wooden_lantern_01', { height: 0.55, x: 1.6, y: 2.8, z: 2.25 });
      s.userData.radius = 6;
      break;
    }
    case 'wheel': {
      // the great wheel of the cycle: a wooden water wheel between two stone piers, turning slowly
      for (const x of [-1.6, 1.6]) s.add(mesh(new THREE.BoxGeometry(0.9, 3.2, 1.6), M.stone, x, 1.6, 0));
      s.add(mesh(new THREE.BoxGeometry(5.2, 0.6, 2.6), M.mossStone, 0, 0.3, 0));
      const hub = new THREE.Group();
      hub.position.set(0, 3.2, 0);
      hub.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 3.8, 10), M.ironDark, 0, 0, 0));
      hub.children[0].rotation.z = Math.PI / 2;
      for (const x of [-0.9, 0.9]) {
        const rim = mesh(new THREE.TorusGeometry(2.6, 0.14, 8, 36), M.planksDark, x, 0, 0);
        rim.rotation.y = Math.PI / 2;
        hub.add(rim);
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const spoke = mesh(new THREE.BoxGeometry(0.12, 2.5, 0.12), M.planks, 0, Math.cos(a) * 1.25, Math.sin(a) * 1.25);
        spoke.rotation.x = -a;
        hub.add(spoke);
        const paddle = mesh(new THREE.BoxGeometry(1.9, 0.9, 0.08), M.planks, 0, Math.cos(a) * 2.5, Math.sin(a) * 2.5);
        paddle.rotation.x = -a;
        hub.add(paddle);
      }
      s.add(hub);
      anim.push((t) => { hub.rotation.x = -t * 0.35; });
      s.userData.radius = 5;
      break;
    }
    case 'forge': {
      // the smithy where haem is forged from succinyl-CoA: stone hearth, chimney, anvil, warm glow
      s.add(mesh(new THREE.BoxGeometry(4.6, 3.0, 3.6), M.stone, 0, 1.5, 0));
      const roof = mesh(new THREE.CylinderGeometry(2.4, 2.4, 5.2, 3, 1), M.roofTiles, 0, 3.9, 0);
      roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.scale.set(1, 1, 0.5);
      s.add(roof);
      s.add(mesh(new THREE.BoxGeometry(0.9, 3.2, 0.9), M.brickRed, 1.5, 4.6, -1.0));
      const hearth = new THREE.MeshStandardMaterial({ color: 0xff8a3a, emissive: 0xff6a10, emissiveIntensity: 2.2 });
      s.add(mesh(new THREE.BoxGeometry(1.4, 1.1, 0.2), hearth, -0.6, 1.0, 1.85));
      s.add(mesh(new THREE.BoxGeometry(1.7, 1.4, 0.1), M.ironDark, -0.6, 1.0, 1.78));
      s.add(mesh(new THREE.BoxGeometry(1.0, 0.5, 0.5), M.ironDark, 1.6, 0.95, 2.6));
      s.add(mesh(new THREE.BoxGeometry(0.5, 0.7, 0.5), M.planksDark, 1.6, 0.35, 2.6));
      const glow = new THREE.PointLight(0xff8a3a, 10, 20, 2);
      glow.position.set(-0.6, 1.3, 2.6);
      s.add(glow);
      anim.push((t) => { hearth.emissiveIntensity = 1.9 + Math.sin(t * 6) * 0.5 + Math.sin(t * 11) * 0.25; glow.intensity = 9 + Math.sin(t * 8) * 3; });
      s.userData.radius = 5;
      break;
    }
    case 'turbine': {
      // Complex II power station: brick base, iron mast, spinning rings and a cold electric light
      s.add(mesh(new THREE.BoxGeometry(4.2, 2.6, 4.2), M.brickRed, 0, 1.3, 0));
      s.add(mesh(new THREE.BoxGeometry(4.6, 0.3, 4.6), M.slate, 0, 2.75, 0));
      s.add(mesh(new THREE.CylinderGeometry(0.35, 0.5, 7.5, 8), M.ironDark, 0, 6.5, 0));
      const rings = new THREE.Group();
      rings.position.y = 8.4;
      for (let i = 0; i < 3; i++) {
        const r = mesh(new THREE.TorusGeometry(1.6 - i * 0.35, 0.08, 8, 32), M.metal, 0, i * 0.9, 0);
        r.rotation.x = Math.PI / 2;
        rings.add(r);
      }
      s.add(rings);
      const bulb = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, emissive: 0x7ac8ff, emissiveIntensity: 2.5, roughness: 0.2 });
      s.add(mesh(new THREE.SphereGeometry(0.55, 14, 10), bulb, 0, 10.6, 0));
      const light = new THREE.PointLight(0x8fd0ff, 10, 30, 2);
      light.position.set(0, 10.4, 0);
      s.add(light);
      for (const x of [-1.5, 1.5]) s.add(mesh(new THREE.BoxGeometry(0.5, 2.2, 0.5), M.ironDark, x, 3.9, -1.5));
      anim.push((t) => { rings.rotation.y = t * 1.2; rings.children[1].rotation.z = t * 0.8; bulb.emissiveIntensity = 2.2 + Math.sin(t * 17) * 0.5 + Math.sin(t * 29) * 0.3; light.intensity = 9 + Math.sin(t * 21) * 3; });
      s.userData.radius = 5;
      break;
    }
    case 'well': {
      // fumarase adds water: a stone well with a little tiled roof and a bucket on a rope
      s.add(mesh(new THREE.CylinderGeometry(1.5, 1.6, 1.2, 18), M.mossStone, 0, 0.6, 0));
      s.add(mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.2, 18), new THREE.MeshStandardMaterial({ color: 0x6fb6d6, roughness: 0.1, metalness: 0.2 }), 0, 1.1, 0));
      for (const x of [-1.2, 1.2]) s.add(mesh(new THREE.BoxGeometry(0.22, 3.2, 0.22), M.planksDark, x, 2.4, 0));
      s.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.6, 8), M.planksDark, 0, 3.2, 0)).rotation.z = Math.PI / 2;
      s.children[s.children.length - 1].rotation.z = Math.PI / 2;
      const roof = mesh(new THREE.ConeGeometry(2.2, 1.4, 4), M.roofTiles, 0, 4.6, 0);
      roof.rotation.y = Math.PI / 4;
      s.add(roof);
      const bucket = mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.4, 10), M.ironDark, 0, 2.2, 0);
      s.add(bucket);
      anim.push((t) => { bucket.position.y = 2.0 + Math.sin(t * 0.9) * 0.6; });
      s.userData.radius = 4;
      break;
    }
    default: return null;
  }
  return s;
}

/** A locked gate marking a road to a world that is not built yet. */
export function buildGate(label) {
  const g = new THREE.Group();
  (async () => {
    const M = structureMaterials();
    g.add(mesh(new THREE.BoxGeometry(1.0, 5.4, 1.0), M.brickWhite, -2.9, 2.7, 0));
    g.add(mesh(new THREE.BoxGeometry(1.0, 5.4, 1.0), M.brickWhite, 2.9, 2.7, 0));
    g.add(mesh(new THREE.ConeGeometry(0.8, 0.8, 4), M.slate, -2.9, 5.8, 0));
    g.add(mesh(new THREE.ConeGeometry(0.8, 0.8, 4), M.slate, 2.9, 5.8, 0));
    prop(g, 'large_iron_gate', { height: 4.6, x: 0, z: 0 });
    prop(g, 'wooden_lantern_01', { height: 0.55, x: -2.9, y: 4.6, z: 0.7 });
    prop(g, 'wooden_lantern_01', { height: 0.55, x: 2.9, y: 4.6, z: 0.7 });
  })();
  g.userData.label = label;
  return g;
}
