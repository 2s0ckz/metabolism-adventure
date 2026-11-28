import * as THREE from 'three';
import { PALETTE, flat } from './stylized.js';

/**
 * Flat pastel materials for every structure: no photo textures anywhere, so
 * the buildings, plazas, roads and walls share the stylised look of the land.
 */
let shared = null;
export function structureMaterials() {
  if (shared) return shared;
  shared = {
    plaster: flat(PALETTE.plaster, { discard: 0.9 }),
    plasterWarm: flat(PALETTE.plasterWarm, { discard: 0.9 }),
    brickRed: flat(PALETTE.brick, { discard: 0.9 }),
    brickWhite: flat(PALETTE.plaster, { discard: 0.9 }),
    terracotta: flat(PALETTE.terracotta, { discard: 0.9 }),
    stone: flat(PALETTE.stone, { discard: 0.9 }),
    mossStone: flat(PALETTE.rockMoss, { discard: 0.9 }),
    roofTiles: flat(PALETTE.roofTile, { discard: 0.9 }),
    slate: flat(PALETTE.roofSlate, { discard: 0.9 }),
    planks: flat(PALETTE.wood, { discard: 0.9 }),
    planksDark: flat(PALETTE.woodDark, { discard: 0.9 }),
    cobble: new THREE.MeshStandardMaterial({ color: PALETTE.cobble, roughness: 0.95 }),
    road: new THREE.MeshStandardMaterial({ color: PALETTE.sand, roughness: 1 }),
    kerb: flat(PALETTE.stoneDark),
    metal: new THREE.MeshStandardMaterial({ color: PALETTE.metal, roughness: 0.4, metalness: 0.6, flatShading: true }),
    ironDark: new THREE.MeshStandardMaterial({ color: PALETTE.iron, roughness: 0.6, metalness: 0.5, flatShading: true }),
    glass: new THREE.MeshPhysicalMaterial({ color: PALETTE.glass, roughness: 0.1, metalness: 0, transmission: 0.7, thickness: 0.3, transparent: true })
  };
  return shared;
}
