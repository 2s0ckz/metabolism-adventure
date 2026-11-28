// Visual coordinates for the overworld (x east, z south; y is ground level).
// Keep this stable across missions so spatial memory can form. Nothing in here
// affects biochemical connectivity; see pathways.js for that.

export const NODE_POSITIONS = {
  // Glycolysis Valley, running north -> south
  glucose:  { x: 0,   z: -78 },
  g6p:      { x: 0,   z: -52 },
  f6p:      { x: 0,   z: -28 },
  f16bp:    { x: 0,   z: -6 },
  dhap:     { x: -18, z: 12 },
  gap:      { x: 10,  z: 16 },
  bpg13:    { x: 10,  z: 38 },
  bpg23:    { x: 32,  z: 50 },
  pg3:      { x: 10,  z: 62 },
  pg2:      { x: 10,  z: 84 },
  pep:      { x: 10,  z: 106 },
  pyruvate: { x: 0,   z: 130 },
  lactate:  { x: -30, z: 148 },
  alanine:  { x: -40, z: 124 },

  // Glycogen Warehouse District (west)
  g1p:      { x: -30, z: -58 },
  udpglc:   { x: -58, z: -64 },
  glycogen: { x: -86, z: -58 },

  // Pentose Phosphate Gardens (east)
  pgl6:     { x: 30,  z: -48 },
  pg6:      { x: 58,  z: -42 },
  ru5p:     { x: 84,  z: -32 },
  r5p:      { x: 106, z: -14 },
  x5p:      { x: 68,  z: -8 },

  // Mitochondrial Gateway (south-east)
  acetylcoa: { x: 50, z: 150 },
  oaa:       { x: 26, z: 162 },
  citrate:   { x: 48, z: 176 }
};

// Compartment boundaries drawn as walls. Roads that cross a wall get a gate.
export const COMPARTMENTS = [
  { id: 'mito', name: 'Mitochondrion', center: { x: 42, z: 160 }, radius: 32, color: 0xa2543a }
];

// A lake south-west of the valley; Lactate's cave and the Alanine ferry sit on its shore.
export const LAKE = { x: -66, z: 160, r: 36 };

// Ground tint patches per region (purely decorative).
export const REGION_PATCHES = [
  { region: 'glycolysis', center: { x: 2, z: 30 }, radius: 60 },
  { region: 'glycolysis', center: { x: 0, z: -40 }, radius: 34 },
  { region: 'glycolysis', center: { x: 2, z: 110 }, radius: 36 },
  { region: 'glycogen', center: { x: -60, z: -60 }, radius: 40 },
  { region: 'ppp', center: { x: 72, z: -26 }, radius: 48 },
  { region: 'shunt', center: { x: 34, z: 50 }, radius: 14 },
  { region: 'frontier', center: { x: -34, z: 132 }, radius: 18 }
];

export const WORLD = {
  size: 560,           // ground plane size
  plazaRadius: 5.2,    // radius of a metabolite plaza
  plazaInner: 3.0,     // landmark footprint in the middle; the walkable part is the ring around it
  arriveRadius: 6.2,   // distance at which the player "arrives" at a node
  roadWidth: 2.6,
  spawn: { x: 0, z: -74 }   // on the Glucose plaza ring
};
