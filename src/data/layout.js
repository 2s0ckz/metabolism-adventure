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

  // Orchard and Dairy Lane (west): galactose comes in north of the warehouse
  // district and joins at G1P; fructose comes in below PFK-1 and joins at DHAP
  galactose: { x: -66, z: -98 },
  gal1p:     { x: -38, z: -86 },
  fructose:  { x: -58, z: -16 },
  f1p:       { x: -34, z: -4 },

  // Pentose Phosphate Gardens (east)
  pgl6:     { x: 30,  z: -48 },
  pg6:      { x: 58,  z: -42 },
  ru5p:     { x: 84,  z: -32 },
  r5p:      { x: 106, z: -14 },
  x5p:      { x: 68,  z: -8 },

  // Mitochondrial Gateway (south-east), just inside the wall
  acetylcoa: { x: 52, z: 138 },

  // TCA Kingdom: the cycle is a ring of eight plazas, clockwise from the castle,
  // around a centre at (66, 200) with radius 40
  citrate:     { x: 80,  z: 162 },
  isocitrate:  { x: 104, z: 186 },
  akg:         { x: 102, z: 217 },
  succinylcoa: { x: 80,  z: 238 },
  succinate:   { x: 49,  z: 236 },
  fumarate:    { x: 28,  z: 214 },
  malate:      { x: 28,  z: 186 },
  oaa:         { x: 49,  z: 164 },

  // roads in and out of the kingdom
  glutamate:        { x: 140, z: 232 },
  aspartate:        { x: 14,  z: 180 },
  methylmalonylcoa: { x: 100, z: 258 },
  propionylcoa:     { x: 136, z: 258 }
};

// Compartment boundaries drawn as walls (none at present: the mitochondrion is
// the cloud zone below, entered over a cliff rather than through a wall).
export const COMPARTMENTS = [];

// A lake south-west of the valley; Lactate's cave and the Alanine ferry sit on its shore.
export const LAKE = { x: -66, z: 160, r: 36 };

// The Citric Acid Roundabout lies above the clouds. South-east of Pyruvate
// Junction the valley ends at a cliff (the mitochondrial membrane) and the land
// falls away; from there on the roads are wooden plank walkways over a sea of
// golden cloud, with nothing around but cloud and the odd citrus slice.
// The cloud zone is the corner x > CLOUD_ZONE.x, z > CLOUD_ZONE.z, with edges
// `fade` metres wide where the cliff drops.
export const CLOUD_ZONE = { x: 22, z: 124, fade: 14 };

/** 'cloud' beyond the cliff (the roundabout), 'valley' everywhere else: picks flora, walkways and building style. */
export function zoneAt(x, z) {
  return x > CLOUD_ZONE.x && z > CLOUD_ZONE.z ? 'cloud' : 'valley';
}

// Ground tint patches per region (purely decorative).
export const REGION_PATCHES = [
  { region: 'glycolysis', center: { x: 2, z: 30 }, radius: 60 },
  { region: 'glycolysis', center: { x: 0, z: -40 }, radius: 34 },
  { region: 'glycolysis', center: { x: 2, z: 110 }, radius: 36 },
  { region: 'glycogen', center: { x: -60, z: -60 }, radius: 40 },
  { region: 'sugars', center: { x: -52, z: -94 }, radius: 24 },
  { region: 'sugars', center: { x: -46, z: -10 }, radius: 22 },
  { region: 'ppp', center: { x: 72, z: -26 }, radius: 48 },
  { region: 'shunt', center: { x: 34, z: 50 }, radius: 14 },
  { region: 'frontier', center: { x: -34, z: 132 }, radius: 18 },
  { region: 'tca', center: { x: 66, z: 200 }, radius: 62 }
];

// Themed districts: inside each circle the candy flora gives way to the
// district's own props, so a place looks like what its name says. Where two
// overlap the smaller wins (the dairy sits inside the warehouse district's
// circle). See src/world/districts.js for what each theme scatters.
export const DISTRICTS = [
  { theme: 'warehouse', center: { x: -58, z: -60 }, radius: 34 },   // Glycogen Warehouse District
  { theme: 'garden',    center: { x: 72,  z: -28 }, radius: 48 },   // Pentose Phosphate Gardens
  { theme: 'orchard',   center: { x: -46, z: -8 },  radius: 24 },   // fructose end of Orchard and Dairy Lane
  { theme: 'dairy',     center: { x: -52, z: -94 }, radius: 24 }    // galactose end of Orchard and Dairy Lane
];

/** The theme of the district at a point, or null in open candy country. */
export function districtAt(x, z) {
  let best = null;
  for (const d of DISTRICTS) {
    if (Math.hypot(x - d.center.x, z - d.center.z) < d.radius && (!best || d.radius < best.radius)) best = d;
  }
  return best ? best.theme : null;
}

export const WORLD = {
  size: 560,           // ground plane size
  plazaRadius: 5.2,    // radius of a metabolite plaza
  plazaInner: 3.0,     // landmark footprint in the middle; the walkable part is the ring around it
  arriveRadius: 6.2,   // distance at which the player "arrives" at a node
  roadWidth: 2.6,
  spawn: { x: 0, z: -74 }   // on the Glucose plaza ring
};
