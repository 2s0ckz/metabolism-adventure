import * as THREE from 'three';
import { PALETTE, flat } from './stylized.js';

/**
 * Flat pastel materials for every structure: no photo textures anywhere, so
 * the buildings, plazas, roads and walls share the stylised look of the land.
 */
/**
 * The TCA Kingdom's citrus palette: white and cream walls, orange plaster,
 * lemon and tangerine roofs, lime-washed stone. Same material slots as the
 * valley set so every building type can be built in either style.
 */
let citrus = null;
export function citrusMaterials() {
  if (citrus) return citrus;
  const base = structureMaterials();
  citrus = {
    ...base,
    plaster: flat(0xfff5df, { discard: 0.9 }),
    plasterWarm: flat(0xffe3b8, { discard: 0.9 }),
    brickRed: flat(0xf2a85c, { discard: 0.9 }),      // orange plaster
    brickWhite: flat(0xfff8ea, { discard: 0.9 }),
    terracotta: flat(0xf0b070, { discard: 0.9 }),
    stone: flat(0xf3ecd8, { discard: 0.9 }),
    mossStone: flat(0xd6e09a, { discard: 0.9 }),
    roofTiles: flat(0xf4cf4e, { discard: 0.9 }),    // lemon
    slate: flat(0xee9a48, { discard: 0.9 }),         // tangerine
    planks: flat(0xd9b27a, { discard: 0.9 }),
    planksDark: flat(0xb98f5c, { discard: 0.9 }),
    cobble: new THREE.MeshStandardMaterial({ color: 0xf4ecdc, roughness: 0.95 }),
    kerb: flat(0xe8c27a)
  };
  return citrus;
}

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
