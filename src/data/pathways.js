// Biochemical connectivity for the Glycolysis Valley world.
// This file is pure data: metabolite nodes and enzyme-catalysed reaction edges.
// Visual coordinates live separately in layout.js so the biochemistry can be
// edited or validated without touching rendering.

export const REGIONS = {
  glycolysis: { id: 'glycolysis', name: 'Glycolysis Valley', color: 0x5fae63, uiColor: '#5fae63',
    blurb: 'The main road from glucose to pyruvate. Ten reactions, three of them one-way.' },
  glycogen: { id: 'glycogen', smiles: 'OCC1OC(OC2C(O)C(O)C(OC3C(O)C(O)C(OC4C(O)C(O)C(O)OC4CO)OC3CO)OC2CO)C(O)C(O)C1O', name: 'Glycogen Warehouse District', color: 0xd9a441, uiColor: '#d9a441',
    blurb: 'Where glucose is stored as glycogen and withdrawn again.' },
  ppp: { id: 'ppp', name: 'Pentose Phosphate Gardens', color: 0x9b7bd6, uiColor: '#9b7bd6',
    blurb: 'The oxidative branch makes NADPH; the non-oxidative branch makes ribose-5-phosphate.' },
  shunt: { id: 'shunt', name: 'Rapoport-Luebering Shunt', color: 0xe07a7a, uiColor: '#e07a7a',
    blurb: 'A red-cell side loop that makes 2,3-BPG, which lowers haemoglobin oxygen affinity.' },
  mito: { id: 'mito', name: 'Mitochondrial Cliff', color: 0xc8694a, uiColor: '#c8694a',
    blurb: 'The valley ends at the inner membrane, a cliff edge. Pyruvate crosses it and the roads carry on over the clouds.' },
  tca: { id: 'tca', name: 'Citric Acid Roundabout', color: 0xe0923a, uiColor: '#e0923a',
    blurb: 'High above the clouds, on plank walkways: the citric acid cycle, eight reactions in a ring that burn acetyl-CoA to CO2 and load NADH, FADH2 and GTP for the electron transport chain.' },
  frontier: { id: 'frontier', name: 'Frontier', color: 0x8a94a6, uiColor: '#8a94a6',
    blurb: 'Roads that lead to worlds not built yet.' },
  sugars: { id: 'sugars', name: 'Orchard and Dairy Lane', color: 0xc96b9a, uiColor: '#c96b9a',
    blurb: 'Where the other dietary sugars join the valley: fructose from fruit and sucrose, galactose from milk.' }
};

// compartment: 'cytosol' | 'mitochondrion' | 'er'
// gateway: name of a future world this node opens onto (rendered as a locked gate)
export const METABOLITES = [
  { id: 'glucose', smiles: 'OCC1OC(O)C(O)C(O)C1O', name: 'Glucose', abbr: 'Glc', region: 'glycolysis', compartment: 'cytosol',
    landmark: 'fountain',
    blurb: 'The hexose that fuels the valley. Enters cells by GLUT transporters (GLUT1 in RBCs and brain, GLUT2 in liver and beta cells, GLUT4 insulin-responsive in muscle and fat).' },
  { id: 'g6p', smiles: 'O=P(O)(O)OCC1OC(O)C(O)C(O)C1O', name: 'Glucose-6-phosphate', abbr: 'G6P', region: 'glycolysis', compartment: 'cytosol',
    landmark: 'crossroads',
    blurb: 'The great crossroads. Phosphorylation traps glucose inside the cell. From here: down the valley (glycolysis), west to storage (glycogen) or east to the pentose phosphate gardens.' },
  { id: 'f6p', smiles: 'O=P(O)(O)OCC1(O)OC(CO)C(O)C1O', name: 'Fructose-6-phosphate', abbr: 'F6P', region: 'glycolysis', compartment: 'cytosol',
    landmark: 'tower',
    blurb: 'An isomer of G6P. Also the entry point for fructose from the non-oxidative PPP, and the substrate of PFK-1, the committed step.' },
  { id: 'f16bp', smiles: 'O=P(O)(O)OCC1(O)OC(COP(=O)(O)O)C(O)C1O', name: 'Fructose-1,6-bisphosphate', abbr: 'F1,6-BP', region: 'glycolysis', compartment: 'cytosol',
    landmark: 'tower',
    blurb: 'Made by the rate-limiting enzyme PFK-1. Feeds forward to activate pyruvate kinase downstream.' },
  { id: 'dhap', smiles: 'OCC(=O)COP(=O)(O)O', name: 'Dihydroxyacetone phosphate', abbr: 'DHAP', region: 'glycolysis', compartment: 'cytosol',
    landmark: 'crystal',
    blurb: 'One of the two trioses from aldolase. Also links to glycerol-3-phosphate for triglyceride synthesis and the glycerol phosphate shuttle.' },
  { id: 'gap', smiles: 'O=CC(O)COP(=O)(O)O', name: 'Glyceraldehyde-3-phosphate', abbr: 'GAP', region: 'glycolysis', compartment: 'cytosol',
    landmark: 'crystal',
    blurb: 'The triose that continues down the valley. From here on, every step happens twice per glucose.' },
  { id: 'bpg13', smiles: 'O=C(OP(=O)(O)O)C(O)COP(=O)(O)O', name: '1,3-Bisphosphoglycerate', abbr: '1,3-BPG', region: 'glycolysis', compartment: 'cytosol',
    landmark: 'windmill',
    blurb: 'A high-energy acyl phosphate. Its phosphate is used to make ATP by substrate-level phosphorylation.' },
  { id: 'bpg23', smiles: 'OC(=O)C(OP(=O)(O)O)COP(=O)(O)O', name: '2,3-Bisphosphoglycerate', abbr: '2,3-BPG', region: 'shunt', compartment: 'cytosol',
    landmark: 'balloon',
    blurb: 'Made in red blood cells. Binds deoxyhaemoglobin, lowering O2 affinity (right shift). Rises in pyruvate kinase deficiency and at high altitude.' },
  { id: 'pg3', smiles: 'OC(=O)C(O)COP(=O)(O)O', name: '3-Phosphoglycerate', abbr: '3-PG', region: 'glycolysis', compartment: 'cytosol',
    landmark: 'windmill',
    blurb: 'First ATP of glycolysis is made on the way here. Also the branch point toward serine (and so glycine and cysteine) synthesis.' },
  { id: 'pg2', smiles: 'OC(=O)C(OP(=O)(O)O)CO', name: '2-Phosphoglycerate', abbr: '2-PG', region: 'glycolysis', compartment: 'cytosol',
    landmark: 'windmill',
    blurb: 'Phosphate moved from carbon 3 to carbon 2 by phosphoglycerate mutase.' },
  { id: 'pep', smiles: 'OC(=O)C(=C)OP(=O)(O)O', name: 'Phosphoenolpyruvate', abbr: 'PEP', region: 'glycolysis', compartment: 'cytosol',
    landmark: 'lighthouse',
    blurb: 'The highest-energy phosphate compound in the valley. Enolase (inhibited by fluoride) makes it by dehydration.' },
  { id: 'pyruvate', smiles: 'CC(=O)C(=O)O', name: 'Pyruvate', abbr: 'Pyr', region: 'glycolysis', compartment: 'cytosol',
    landmark: 'station',
    blurb: 'Pyruvate Junction: the end of glycolysis and a hub. To lactate (anaerobic), to alanine (ALT), into the mitochondrion toward acetyl-CoA (PDH) or oxaloacetate (pyruvate carboxylase).' },
  { id: 'lactate', smiles: 'CC(O)C(=O)O', name: 'Lactate', abbr: 'Lac', region: 'frontier', compartment: 'cytosol',
    landmark: 'harbor', gateway: 'Cori Cycle Crossing',
    blurb: 'Made when NAD+ must be regenerated without oxygen (RBCs, exercising muscle, hypoxia). Travels to the liver for the Cori cycle.' },
  { id: 'alanine', smiles: 'CC(N)C(=O)O', name: 'Alanine', abbr: 'Ala', region: 'frontier', compartment: 'cytosol',
    landmark: 'ferry', gateway: 'Amino Acid Islands',
    blurb: 'Pyruvate plus an amino group. Carries nitrogen from muscle to liver (alanine cycle).' },

  // Glycogen district
  { id: 'g1p', smiles: 'OCC1OC(OP(=O)(O)O)C(O)C(O)C1O', name: 'Glucose-1-phosphate', abbr: 'G1P', region: 'glycogen', compartment: 'cytosol',
    landmark: 'silo',
    blurb: 'The phosphate moved to carbon 1 by phosphoglucomutase. Both the first step of storage and the first product of breakdown.' },
  { id: 'udpglc', smiles: 'OCC1OC(OP(=O)(O)OP(=O)(O)OCC2OC(N3C=CC(=O)NC3=O)C(O)C2O)C(O)C(O)C1O', name: 'UDP-glucose', abbr: 'UDP-Glc', region: 'glycogen', compartment: 'cytosol',
    landmark: 'silo',
    blurb: 'Activated glucose. The donor used by glycogen synthase (and by galactose metabolism and glucuronidation).' },
  { id: 'glycogen', smiles: 'OCC1OC(OC2C(O)C(O)C(OC3C(O)C(O)C(OC4C(O)C(O)C(O)OC4CO)OC3CO)OC2CO)C(O)C(O)C1O', name: 'Glycogen', abbr: 'Glycogen', region: 'glycogen', compartment: 'cytosol',
    landmark: 'warehouse',
    blurb: 'Branched glucose polymer. Liver glycogen holds up blood glucose; muscle glycogen fuels the muscle itself (no glucose-6-phosphatase there).' },

  // Orchard and Dairy Lane: fructose and galactose join the valley
  { id: 'fructose', smiles: 'OCC1(O)OC(CO)C(O)C1O', name: 'Fructose', abbr: 'Fru', region: 'sugars', compartment: 'cytosol',
    landmark: 'garden',
    blurb: 'The fruit sugar, and half of sucrose. In the liver it is phosphorylated by fructokinase and split by aldolase B, entering glycolysis as trioses below PFK-1, so it bypasses the main control point.' },
  { id: 'f1p', smiles: 'OCC1OC(O)(COP(=O)(O)O)C(O)C1O', name: 'Fructose-1-phosphate', abbr: 'F1P', region: 'sugars', compartment: 'cytosol',
    landmark: 'well',
    blurb: 'Fructose trapped in the hepatocyte by fructokinase. Aldolase B splits it into DHAP and glyceraldehyde. When aldolase B is missing it piles up and takes the liver\'s phosphate with it.' },
  { id: 'galactose', smiles: 'OCC1OC(O)C(O)C(O)C1O', name: 'Galactose', abbr: 'Gal', region: 'sugars', compartment: 'cytosol',
    landmark: 'silo',
    blurb: 'The milk sugar, from lactose. Galactokinase traps it as galactose-1-phosphate. Excess galactose is reduced by aldose reductase to galactitol, which swells the lens.' },
  { id: 'gal1p', smiles: 'OCC1OC(OP(=O)(O)O)C(O)C(O)C1O', name: 'Galactose-1-phosphate', abbr: 'Gal-1-P', region: 'sugars', compartment: 'cytosol',
    landmark: 'windmill',
    blurb: 'Swaps its galactose onto UDP by uridyltransferase (GALT), giving UDP-galactose and glucose-1-phosphate; the 4-epimerase turns UDP-galactose into UDP-glucose. Accumulates, toxically, in classic galactosaemia.' },

  // Pentose phosphate gardens
  { id: 'pgl6', smiles: 'O=C1OC(COP(=O)(O)O)C(O)C(O)C1O', name: '6-Phosphogluconolactone', abbr: '6-PGL', region: 'ppp', compartment: 'cytosol',
    landmark: 'garden',
    blurb: 'First product of the oxidative branch, made by G6PD together with the first NADPH.' },
  { id: 'pg6', smiles: 'OC(=O)C(O)C(O)C(O)C(O)COP(=O)(O)O', name: '6-Phosphogluconate', abbr: '6-PG', region: 'ppp', compartment: 'cytosol',
    landmark: 'garden',
    blurb: 'Lactone opened by a lactonase. Next, decarboxylation makes a second NADPH.' },
  { id: 'ru5p', smiles: 'OCC(=O)C(O)C(O)COP(=O)(O)O', name: 'Ribulose-5-phosphate', abbr: 'Ru5P', region: 'ppp', compartment: 'cytosol',
    landmark: 'garden',
    blurb: 'End of the oxidative branch. Isomerised to ribose-5-P for nucleotides, or epimerised to xylulose-5-P.' },
  { id: 'r5p', smiles: 'O=CC(O)C(O)C(O)COP(=O)(O)O', name: 'Ribose-5-phosphate', abbr: 'R5P', region: 'ppp', compartment: 'cytosol',
    landmark: 'observatory', gateway: 'Nucleotide Harbor',
    blurb: 'The sugar of nucleotides (via PRPP). Cells that need ribose but little NADPH can make it from F6P and GAP using the reversible non-oxidative branch.' },
  { id: 'x5p', smiles: 'OCC(=O)C(O)C(O)COP(=O)(O)O', name: 'Xylulose-5-phosphate', abbr: 'X5P', region: 'ppp', compartment: 'cytosol',
    landmark: 'garden',
    blurb: 'The ketose partner used by transketolase (thiamine-dependent) in the non-oxidative branch.' },

  // Mitochondrial gateway
  { id: 'acetylcoa', smiles: 'CC(=O)SCCNC(=O)CCNC(=O)C(O)C(C)(C)COP(=O)(O)OP(=O)(O)O', name: 'Acetyl-CoA', abbr: 'Ac-CoA', region: 'mito', compartment: 'mitochondrion',
    landmark: 'furnace',
    blurb: 'Two carbons bound to coenzyme A. The common fuel of the TCA cycle, made from pyruvate, fatty acids and ketogenic amino acids. The furnace just past the cliff feeds the roundabout\'s great wheel.' },
  { id: 'oaa', smiles: 'OC(=O)CC(=O)C(=O)O', name: 'Oxaloacetate', abbr: 'OAA', region: 'tca', compartment: 'mitochondrion',
    landmark: 'bridge',
    blurb: 'Where the wheel closes. Made from pyruvate by biotin-dependent pyruvate carboxylase, or from malate by malate dehydrogenase. Condenses with acetyl-CoA to start another turn, or leaves (as malate or aspartate) to become PEP for gluconeogenesis.' },

  // Citric Acid Roundabout: the cycle, clockwise from the castle
  { id: 'citrate', smiles: 'OC(=O)CC(O)(CC(=O)O)C(=O)O', name: 'Citrate', abbr: 'Cit', region: 'tca', compartment: 'mitochondrion',
    landmark: 'castle',
    blurb: 'Castle of the Citric Acid Roundabout. Six carbons: acetyl-CoA plus oxaloacetate, joined by citrate synthase. Citrate also inhibits PFK-1, and when it leaves to the cytosol it carries acetyl units for fatty acid synthesis.' },
  { id: 'isocitrate', smiles: 'OC(C(CC(=O)O)C(=O)O)C(=O)O', name: 'Isocitrate', abbr: 'Isocit', region: 'tca', compartment: 'mitochondrion',
    landmark: 'wheel',
    blurb: 'Citrate rearranged by aconitase (via cis-aconitate) so that the hydroxyl sits on a carbon that can be oxidised. The great wheel turns here: the next step is the rate-limiting one.' },
  { id: 'akg', smiles: 'OC(=O)CCC(=O)C(=O)O', name: 'Alpha-ketoglutarate', abbr: 'α-KG', region: 'tca', compartment: 'mitochondrion',
    landmark: 'station',
    blurb: 'Five carbons, after the first CO2 has left. A major junction with amino acid metabolism: glutamate is one transamination away, so nitrogen enters and leaves the kingdom here.' },
  { id: 'succinylcoa', smiles: 'OC(=O)CCC(=O)SCCNC(=O)CCNC(=O)C(O)C(C)(C)COP(=O)(O)OP(=O)(O)O', name: 'Succinyl-CoA', abbr: 'Succ-CoA', region: 'tca', compartment: 'mitochondrion',
    landmark: 'forge',
    blurb: 'A high-energy thioester, four carbons left. The forge: succinyl-CoA plus glycine starts haem synthesis (ALA synthase, vitamin B6). Also the entry point for odd-chain fatty acids and several amino acids via methylmalonyl-CoA.' },
  { id: 'succinate', smiles: 'OC(=O)CCC(=O)O', name: 'Succinate', abbr: 'Succ', region: 'tca', compartment: 'mitochondrion',
    landmark: 'turbine',
    blurb: 'Symmetric four-carbon diacid. Its dehydrogenase is Complex II of the electron transport chain, bolted to the inner membrane: the power station of the kingdom.' },
  { id: 'fumarate', smiles: 'OC(=O)C=CC(=O)O', name: 'Fumarate', abbr: 'Fum', region: 'tca', compartment: 'mitochondrion',
    landmark: 'well',
    blurb: 'The trans double bond made by succinate dehydrogenase. Fumarase adds water across it. Fumarate also arrives from the urea cycle (argininosuccinate lyase) and from tyrosine and phenylalanine breakdown.' },
  { id: 'malate', smiles: 'OC(=O)CC(O)C(=O)O', name: 'Malate', abbr: 'Mal', region: 'tca', compartment: 'mitochondrion',
    landmark: 'windmill',
    blurb: 'Hydrated fumarate. Malate can leave the mitochondrion (malate-aspartate shuttle, gluconeogenesis) and is oxidised to oxaloacetate by malate dehydrogenase, a step pulled forward by citrate synthase.' },

  // Anaplerotic and amino-acid roads into and out of the kingdom
  { id: 'glutamate', smiles: 'NC(CCC(=O)O)C(=O)O', name: 'Glutamate', abbr: 'Glu', region: 'frontier', compartment: 'mitochondrion',
    landmark: 'ferry', gateway: 'Amino Acid Islands',
    blurb: 'Alpha-ketoglutarate with an amino group. The hub of nitrogen traffic: glutamate dehydrogenase and the transaminases move amino groups between glutamate and alpha-ketoglutarate.' },
  { id: 'aspartate', smiles: 'NC(CC(=O)O)C(=O)O', name: 'Aspartate', abbr: 'Asp', region: 'frontier', compartment: 'mitochondrion',
    landmark: 'harbor', gateway: 'Urea Cycle',
    blurb: 'Oxaloacetate with an amino group (AST). Carries the second nitrogen into the urea cycle, and is one half of the malate-aspartate shuttle that moves NADH equivalents across the membrane.' },
  { id: 'propionylcoa', smiles: 'CCC(=O)SCCNC(=O)CCNC(=O)C(O)C(C)(C)COP(=O)(O)OP(=O)(O)O', name: 'Propionyl-CoA', abbr: 'Prop-CoA', region: 'frontier', compartment: 'mitochondrion',
    landmark: 'silo', gateway: 'Fatty Acid Factory',
    blurb: 'Three carbons left over from odd-chain fatty acid oxidation, and from valine, isoleucine, methionine and threonine. Enters the kingdom as succinyl-CoA by way of two vitamin-dependent enzymes.' },
  { id: 'methylmalonylcoa', smiles: 'CC(C(=O)O)C(=O)SCCNC(=O)CCNC(=O)C(O)C(C)(C)COP(=O)(O)OP(=O)(O)O', name: 'Methylmalonyl-CoA', abbr: 'MM-CoA', region: 'tca', compartment: 'mitochondrion',
    landmark: 'warehouse',
    blurb: 'Propionyl-CoA with a carboxyl added by biotin. Rearranged to succinyl-CoA by methylmalonyl-CoA mutase, one of the two vitamin B12-dependent enzymes in humans. It piles up as methylmalonic acid when B12 is short.' }
];

// Each reaction is an edge from -> to. reversible: true means the enzyme runs in
// both directions in vivo; false means a one-way road. Multi-substrate reactions
// list co-substrates/co-products in `inputs`/`outputs` for display only.
export const REACTIONS = [
  // ---- Glycolysis: ten steps -------------------------------------------------
  { id: 'hk', enzyme: 'Hexokinase / Glucokinase', from: 'glucose', to: 'g6p', reversible: false, pathway: 'glycolysis',
    inputs: ['ATP'], outputs: ['ADP'], step: 1,
    notes: 'Irreversible. Hexokinase (most tissues): low Km, inhibited by G6P. Glucokinase (liver, beta cells): high Km, induced by insulin, not inhibited by G6P.',
    regulation: 'Hexokinase: feedback inhibition by G6P. Glucokinase: regulated by glucokinase regulatory protein in liver.' },
  { id: 'pgi', enzyme: 'Phosphoglucose isomerase', from: 'g6p', to: 'f6p', reversible: true, pathway: 'glycolysis', step: 2,
    notes: 'Aldose-ketose isomerisation. Freely reversible.' },
  { id: 'pfk1', enzyme: 'Phosphofructokinase-1 (PFK-1)', from: 'f6p', to: 'f16bp', reversible: false, pathway: 'glycolysis',
    inputs: ['ATP'], outputs: ['ADP'], step: 3, rateLimiting: true,
    notes: 'Irreversible, rate-limiting, committed step of glycolysis.',
    regulation: 'Activated by AMP and fructose-2,6-bisphosphate (fed state). Inhibited by ATP and citrate.' },
  { id: 'aldolase', enzyme: 'Aldolase A', from: 'f16bp', to: 'gap', reversible: true, pathway: 'glycolysis',
    outputs: ['DHAP'], step: 4,
    notes: 'Splits the six-carbon sugar into two trioses: GAP and DHAP.' },
  { id: 'aldolase_dhap', enzyme: 'Aldolase A', from: 'f16bp', to: 'dhap', reversible: true, pathway: 'glycolysis',
    outputs: ['GAP'], step: 4, twin: 'aldolase',
    notes: 'The other half of the aldolase split. DHAP must be isomerised to GAP to continue.' },
  { id: 'tpi', enzyme: 'Triose phosphate isomerase', from: 'dhap', to: 'gap', reversible: true, pathway: 'glycolysis', step: 5,
    notes: 'Near-equilibrium, catalytically perfect enzyme. Keeps all six carbons in play.' },
  { id: 'gapdh', enzyme: 'Glyceraldehyde-3-phosphate dehydrogenase', from: 'gap', to: 'bpg13', reversible: true, pathway: 'glycolysis',
    inputs: ['NAD+', 'Pi'], outputs: ['NADH'], step: 6,
    notes: 'The only oxidation in glycolysis. Makes NADH, which must be re-oxidised (shuttles or LDH) for glycolysis to continue.',
    regulation: 'Inhibited by arsenate (uncouples the step from ATP production).' },
  { id: 'pgk', enzyme: 'Phosphoglycerate kinase', from: 'bpg13', to: 'pg3', reversible: true, pathway: 'glycolysis',
    inputs: ['ADP'], outputs: ['ATP'], step: 7,
    notes: 'First substrate-level phosphorylation. Pays back the ATP invested.' },
  { id: 'pgm', enzyme: 'Phosphoglycerate mutase', from: 'pg3', to: 'pg2', reversible: true, pathway: 'glycolysis', step: 8,
    notes: 'Moves the phosphate from C3 to C2.' },
  { id: 'enolase', enzyme: 'Enolase', from: 'pg2', to: 'pep', reversible: true, pathway: 'glycolysis',
    outputs: ['H2O'], step: 9,
    notes: 'Dehydration creates the high-energy enol phosphate.',
    regulation: 'Inhibited by fluoride (why fluoride tubes stop glycolysis in blood samples).' },
  { id: 'pk', enzyme: 'Pyruvate kinase', from: 'pep', to: 'pyruvate', reversible: false, pathway: 'glycolysis',
    inputs: ['ADP'], outputs: ['ATP'], step: 10,
    notes: 'Irreversible. Second substrate-level phosphorylation. Deficiency causes chronic haemolytic anaemia.',
    regulation: 'Feed-forward activation by fructose-1,6-bisphosphate. Inhibited by ATP and alanine; liver isozyme inhibited by glucagon (PKA phosphorylation).' },

  // ---- Rapoport-Luebering shunt (RBC) ---------------------------------------
  { id: 'bpgm', enzyme: 'Bisphosphoglycerate mutase', from: 'bpg13', to: 'bpg23', reversible: false, pathway: 'shunt',
    notes: 'Red-cell side loop. Trades one ATP for 2,3-BPG, which right-shifts the haemoglobin curve.' },
  { id: 'bpgp', enzyme: '2,3-BPG phosphatase', from: 'bpg23', to: 'pg3', reversible: false, pathway: 'shunt',
    outputs: ['Pi'],
    notes: 'Returns the carbon skeleton to the main road as 3-phosphoglycerate.' },

  // ---- Gluconeogenesis bypasses (one-way roads in the opposite direction) ----
  { id: 'g6pase', enzyme: 'Glucose-6-phosphatase', from: 'g6p', to: 'glucose', reversible: false, pathway: 'gluconeogenesis',
    outputs: ['Pi'], compartment: 'er', bypassOf: 'hk',
    notes: 'Bypass of hexokinase. Only in liver (and kidney, intestine). Lives in the ER. Missing in von Gierke disease (GSD I) and absent from muscle, so muscle cannot export glucose.' },
  { id: 'fbpase1', enzyme: 'Fructose-1,6-bisphosphatase', from: 'f16bp', to: 'f6p', reversible: false, pathway: 'gluconeogenesis',
    outputs: ['Pi'], bypassOf: 'pfk1', rateLimiting: true,
    notes: 'Bypass of PFK-1. Rate-limiting step of gluconeogenesis.',
    regulation: 'Activated by ATP and citrate. Inhibited by AMP and fructose-2,6-bisphosphate (reciprocal to PFK-1).' },
  { id: 'pc', enzyme: 'Pyruvate carboxylase', from: 'pyruvate', to: 'oaa', reversible: false, pathway: 'gluconeogenesis',
    inputs: ['ATP', 'CO2', 'biotin'], outputs: ['ADP'], compartment: 'mitochondrion', bypassOf: 'pk',
    notes: 'First half of the pyruvate kinase bypass. Mitochondrial, biotin-dependent, anaplerotic for the TCA cycle too.',
    regulation: 'Requires acetyl-CoA as an allosteric activator.' },
  { id: 'pepck', enzyme: 'PEP carboxykinase (PEPCK)', from: 'oaa', to: 'pep', reversible: false, pathway: 'gluconeogenesis',
    inputs: ['GTP'], outputs: ['GDP', 'CO2'], bypassOf: 'pk',
    notes: 'Second half of the pyruvate kinase bypass. OAA leaves the mitochondrion as malate or aspartate before being converted to PEP in the cytosol.',
    regulation: 'Induced by glucagon and cortisol; repressed by insulin.' },

  // ---- Glycogen ------------------------------------------------------------
  { id: 'pgmutase', enzyme: 'Phosphoglucomutase', from: 'g6p', to: 'g1p', reversible: true, pathway: 'glycogen',
    notes: 'Reversible. Used both for storage and for withdrawal.' },
  { id: 'ugp', enzyme: 'UDP-glucose pyrophosphorylase', from: 'g1p', to: 'udpglc', reversible: false, pathway: 'glycogen',
    inputs: ['UTP'], outputs: ['PPi'],
    notes: 'Activation. Pyrophosphate hydrolysis pulls the reaction forward.' },
  { id: 'gys', enzyme: 'Glycogen synthase (+ branching enzyme)', from: 'udpglc', to: 'glycogen', reversible: false, pathway: 'glycogen',
    outputs: ['UDP'], rateLimiting: true,
    notes: 'Adds glucose in alpha-1,4 linkages; branching enzyme (4:6 transferase) makes alpha-1,6 branches.',
    regulation: 'Activated by insulin and G6P; inhibited by glucagon and epinephrine (phosphorylation).' },
  { id: 'gp', enzyme: 'Glycogen phosphorylase (+ debranching enzyme)', from: 'glycogen', to: 'g1p', reversible: false, pathway: 'glycogen',
    inputs: ['Pi'], rateLimiting: true,
    notes: 'Phosphorolysis releases G1P from chain ends; debranching enzyme handles branch points (releasing a little free glucose).',
    regulation: 'Activated by glucagon/epinephrine (phosphorylation), AMP (muscle), calcium. Inhibited by insulin, ATP, G6P.' },

  // ---- Fructose and galactose entry ------------------------------------------
  { id: 'fructokinase', enzyme: 'Fructokinase', from: 'fructose', to: 'f1p', reversible: false, pathway: 'sugars',
    inputs: ['ATP'], outputs: ['ADP'],
    notes: 'Liver, kidney and gut. Phosphorylates fructose on carbon 1 (hexokinase can do carbon 6, but slowly). Missing in essential fructosuria, which is benign.' },
  { id: 'aldolase_b', enzyme: 'Aldolase B (+ triose kinase)', from: 'f1p', to: 'dhap', reversible: false, pathway: 'sugars',
    outputs: ['glyceraldehyde → GAP (triose kinase)'],
    notes: 'Splits fructose-1-phosphate into DHAP and glyceraldehyde; triose kinase phosphorylates the glyceraldehyde to GAP. Fructose therefore enters glycolysis below PFK-1. Missing in hereditary fructose intolerance.' },
  { id: 'galk', enzyme: 'Galactokinase', from: 'galactose', to: 'gal1p', reversible: false, pathway: 'sugars',
    inputs: ['ATP'], outputs: ['ADP'],
    notes: 'Traps galactose as galactose-1-phosphate. Deficiency is mild: galactose spills over to galactitol and the only finding is infantile cataracts.' },
  { id: 'galt', enzyme: 'Galactose-1-phosphate uridyltransferase (GALT) + 4-epimerase', from: 'gal1p', to: 'g1p', reversible: false, pathway: 'sugars',
    inputs: ['UDP-glucose'], outputs: ['UDP-galactose'],
    notes: 'Simplified: GALT swaps galactose-1-P and UDP-glucose into glucose-1-P and UDP-galactose; UDP-galactose 4-epimerase then regenerates UDP-glucose, so the net effect is galactose-1-P becoming glucose-1-P. Missing in classic galactosaemia.' },

  // ---- Pentose phosphate pathway ---------------------------------------------
  { id: 'g6pd', enzyme: 'Glucose-6-phosphate dehydrogenase (G6PD)', from: 'g6p', to: 'pgl6', reversible: false, pathway: 'ppp',
    inputs: ['NADP+'], outputs: ['NADPH'], rateLimiting: true,
    notes: 'Irreversible, rate-limiting step of the oxidative branch. First NADPH is made here.',
    regulation: 'Inhibited by NADPH; induced by insulin.' },
  { id: 'lactonase', enzyme: '6-Phosphogluconolactonase', from: 'pgl6', to: 'pg6', reversible: false, pathway: 'ppp',
    inputs: ['H2O'],
    notes: 'Hydrolyses the lactone ring.' },
  { id: 'pgd', enzyme: '6-Phosphogluconate dehydrogenase', from: 'pg6', to: 'ru5p', reversible: false, pathway: 'ppp',
    inputs: ['NADP+'], outputs: ['NADPH', 'CO2'],
    notes: 'Oxidative decarboxylation. Second NADPH of the oxidative branch.' },
  { id: 'rpi', enzyme: 'Ribose-5-phosphate isomerase', from: 'ru5p', to: 'r5p', reversible: true, pathway: 'ppp',
    notes: 'Ketose to aldose. Supplies ribose for nucleotide synthesis.' },
  { id: 'rpe', enzyme: 'Ribulose-5-phosphate epimerase', from: 'ru5p', to: 'x5p', reversible: true, pathway: 'ppp',
    notes: 'Epimerises C3 to make the transketolase substrate.' },
  { id: 'tk', enzyme: 'Transketolase (non-oxidative branch)', from: 'r5p', to: 'gap', reversible: true, pathway: 'ppp',
    inputs: ['X5P', 'TPP (thiamine)'], outputs: ['sedoheptulose-7-P'],
    notes: 'Simplified: transketolase moves two carbons from X5P to R5P, giving GAP and S7P. The non-oxidative branch is fully reversible, so ribose can be made from glycolytic intermediates without NADPH.',
    regulation: 'Transketolase needs thiamine (TPP). RBC transketolase activity is used to assess thiamine status.' },
  { id: 'ta', enzyme: 'Transaldolase + transketolase', from: 'x5p', to: 'f6p', reversible: true, pathway: 'ppp',
    inputs: ['S7P / E4P'], outputs: ['GAP'],
    notes: 'Simplified: the remaining carbon shuffles (via sedoheptulose-7-P and erythrose-4-P) end with fructose-6-P and GAP re-entering the valley.' },

  // ---- Pyruvate crossroads -----------------------------------------------------
  { id: 'ldh', enzyme: 'Lactate dehydrogenase', from: 'pyruvate', to: 'lactate', reversible: true, pathway: 'anaerobic',
    inputs: ['NADH'], outputs: ['NAD+'],
    notes: 'Regenerates NAD+ so GAPDH can keep running without oxygen. Reversed in the liver (Cori cycle).' },
  { id: 'alt', enzyme: 'Alanine aminotransferase (ALT)', from: 'pyruvate', to: 'alanine', reversible: true, pathway: 'amino',
    inputs: ['glutamate'], outputs: ['alpha-ketoglutarate'],
    notes: 'Transamination, vitamin B6 dependent. Muscle exports nitrogen as alanine; liver turns it back into pyruvate for gluconeogenesis.' },
  { id: 'pdh', enzyme: 'Pyruvate dehydrogenase complex', from: 'pyruvate', to: 'acetylcoa', reversible: false, pathway: 'oxidative',
    inputs: ['NAD+', 'CoA', 'TPP', 'lipoic acid', 'FAD'], outputs: ['NADH', 'CO2'], compartment: 'mitochondrion', rateLimiting: true,
    notes: 'Irreversible. Pyruvate first crosses the inner membrane via the mitochondrial pyruvate carrier. Five cofactors: thiamine pyrophosphate, lipoic acid, CoA, FAD, NAD+ (the same set as alpha-ketoglutarate dehydrogenase).',
    regulation: 'Inhibited by acetyl-CoA, NADH and ATP; PDH kinase phosphorylates (inactivates) it; PDH phosphatase (Ca2+, insulin) activates it. Arsenic poisons lipoic acid.' },
  { id: 'cs', enzyme: 'Citrate synthase', from: 'acetylcoa', to: 'citrate', reversible: false, pathway: 'tca',
    inputs: ['oxaloacetate', 'H2O'], outputs: ['CoA'], step: 1,
    notes: 'First step of the TCA cycle. Condenses the two carbons of acetyl-CoA with the four of oxaloacetate. Irreversible; the thioester hydrolysis drives it.',
    regulation: 'Inhibited by ATP, NADH, succinyl-CoA and citrate itself. Rate depends mostly on oxaloacetate supply.' },
  { id: 'cs_oaa', enzyme: 'Citrate synthase', from: 'oaa', to: 'citrate', reversible: false, pathway: 'tca', twin: 'cs',
    inputs: ['acetyl-CoA'], outputs: ['CoA'], step: 1,
    notes: 'Oxaloacetate side of the citrate synthase reaction: the wheel closes and starts again.' },

  // ---- TCA Kingdom: the citric acid cycle ---------------------------------------
  { id: 'aconitase', enzyme: 'Aconitase', from: 'citrate', to: 'isocitrate', reversible: true, pathway: 'tca', step: 2,
    notes: 'Isomerisation via cis-aconitate (dehydration then rehydration). An iron-sulfur enzyme; its cytosolic form doubles as the iron-responsive-element binding protein.',
    regulation: 'Poisoned by fluoroacetate (converted to fluorocitrate, a suicide inhibitor).' },
  { id: 'icdh', enzyme: 'Isocitrate dehydrogenase', from: 'isocitrate', to: 'akg', reversible: false, pathway: 'tca',
    inputs: ['NAD+'], outputs: ['NADH', 'CO2'], step: 3, rateLimiting: true,
    notes: 'Irreversible, rate-limiting step of the cycle. Oxidative decarboxylation: the first NADH and the first CO2 of the turn.',
    regulation: 'Activated by ADP and Ca2+; inhibited by ATP and NADH.' },
  { id: 'akgdh', enzyme: 'Alpha-ketoglutarate dehydrogenase complex', from: 'akg', to: 'succinylcoa', reversible: false, pathway: 'tca',
    inputs: ['NAD+', 'CoA', 'TPP', 'lipoic acid', 'FAD'], outputs: ['NADH', 'CO2'], step: 4,
    notes: 'Irreversible. Same five cofactors and the same architecture as pyruvate dehydrogenase. Second NADH, second CO2: the two acetyl carbons are now paid out (though not these particular atoms).',
    regulation: 'Inhibited by succinyl-CoA, NADH and ATP; activated by Ca2+. Arsenite binds its lipoic acid.' },
  { id: 'scs', enzyme: 'Succinyl-CoA synthetase', from: 'succinylcoa', to: 'succinate', reversible: true, pathway: 'tca',
    inputs: ['GDP', 'Pi'], outputs: ['GTP', 'CoA'], step: 5,
    notes: 'Substrate-level phosphorylation: the thioester energy makes GTP (converted to ATP by nucleoside diphosphate kinase). The only direct high-energy phosphate made in the cycle.' },
  { id: 'sdh', enzyme: 'Succinate dehydrogenase (Complex II)', from: 'succinate', to: 'fumarate', reversible: true, pathway: 'tca',
    inputs: ['FAD'], outputs: ['FADH2'], step: 6,
    notes: 'The only cycle enzyme bound to the inner membrane; it is Complex II of the electron transport chain and passes electrons from FADH2 to coenzyme Q.',
    regulation: 'Inhibited competitively by malonate. Loss-of-function mutations cause hereditary paraganglioma and phaeochromocytoma.' },
  { id: 'fumarase', enzyme: 'Fumarase', from: 'fumarate', to: 'malate', reversible: true, pathway: 'tca',
    inputs: ['H2O'], step: 7,
    notes: 'Stereospecific hydration of the trans double bond to L-malate.' },
  { id: 'mdh', enzyme: 'Malate dehydrogenase', from: 'malate', to: 'oaa', reversible: true, pathway: 'tca',
    inputs: ['NAD+'], outputs: ['NADH'], step: 8,
    notes: 'Third NADH of the turn. The equilibrium favours malate; citrate synthase pulls it forward by removing oxaloacetate.' },

  // ---- Nitrogen and anaplerotic traffic ----------------------------------------------
  { id: 'gdh', enzyme: 'Glutamate dehydrogenase / transaminases', from: 'akg', to: 'glutamate', reversible: true, pathway: 'amino',
    inputs: ['NH4+ or an amino acid', 'NAD(P)H'], outputs: ['NAD(P)+'],
    notes: 'Alpha-ketoglutarate accepts an amino group to become glutamate (and gives it back). Glutamate dehydrogenase can run either way and is the main road by which ammonia enters or leaves carbon metabolism.',
    regulation: 'Glutamate dehydrogenase is activated by ADP, inhibited by GTP (fed, energy-rich). Hyperinsulinism-hyperammonaemia syndrome is a gain-of-function.' },
  { id: 'ast', enzyme: 'Aspartate aminotransferase (AST)', from: 'oaa', to: 'aspartate', reversible: true, pathway: 'amino',
    inputs: ['glutamate', 'PLP (vitamin B6)'], outputs: ['alpha-ketoglutarate'],
    notes: 'Transamination: oxaloacetate takes the amino group of glutamate. Aspartate carries nitrogen into the urea cycle and NADH equivalents across the membrane in the malate-aspartate shuttle.' },
  { id: 'pcc', enzyme: 'Propionyl-CoA carboxylase', from: 'propionylcoa', to: 'methylmalonylcoa', reversible: false, pathway: 'anaplerosis',
    inputs: ['ATP', 'CO2', 'biotin'], outputs: ['ADP', 'Pi'],
    notes: 'Biotin-dependent carboxylation (like pyruvate carboxylase and acetyl-CoA carboxylase). The product is first D-methylmalonyl-CoA, then epimerised to the L form.' },
  { id: 'mcm', enzyme: 'Methylmalonyl-CoA mutase', from: 'methylmalonylcoa', to: 'succinylcoa', reversible: false, pathway: 'anaplerosis',
    inputs: ['adenosylcobalamin (vitamin B12)'],
    notes: 'Carbon-skeleton rearrangement needing adenosylcobalamin. One of only two B12 enzymes in humans (the other is methionine synthase). Blocked in B12 deficiency and in methylmalonic acidaemia.',
    regulation: 'Nothing allosteric to speak of: supply of B12 is what limits it clinically.' }
];

// ---- Energy and reducing-power yields -----------------------------------------
// What each reaction makes (+) or spends (−) of the countable currencies, in the
// forward direction; walking a reversible road backwards inverts the sign. Only
// these are tallied on the delivery ledger; cofactors that are merely required
// (TPP, lipoic acid, biotin, PLP) stay in `inputs` for the signposts and do not count.
export const YIELD_SPECIES = {
  ATP:   { label: 'ATP',   ui: '#ffcc4d', color: 0xffcc4d, atp: 1,   energy: true },
  GTP:   { label: 'GTP',   ui: '#ffa94d', color: 0xffa94d, atp: 1,   energy: true },
  UTP:   { label: 'UTP',   ui: '#ff8f6b', color: 0xff8f6b, atp: 1,   energy: true },
  NADH:  { label: 'NADH',  ui: '#5ee0c1', color: 0x5ee0c1, atp: 2.5, energy: true },
  FADH2: { label: 'FADH2', ui: '#f0a05a', color: 0xf0a05a, atp: 1.5, energy: true },
  NADPH: { label: 'NADPH', ui: '#b48cf0', color: 0xb48cf0, atp: 0,   energy: true },
  CO2:   { label: 'CO2',   ui: '#c8ccd4', color: 0xc8ccd4, atp: 0,   energy: false }
};
export const YIELD_ORDER = ['ATP', 'GTP', 'UTP', 'NADH', 'FADH2', 'NADPH', 'CO2'];

const YIELDS = {
  hk: { ATP: -1 }, pfk1: { ATP: -1 }, gapdh: { NADH: 1 }, pgk: { ATP: 1 }, pk: { ATP: 1 },
  pc: { ATP: -1 }, pepck: { GTP: -1, CO2: 1 },
  ugp: { UTP: -1 },
  g6pd: { NADPH: 1 }, pgd: { NADPH: 1, CO2: 1 },
  ldh: { NADH: -1 },
  pdh: { NADH: 1, CO2: 1 }, icdh: { NADH: 1, CO2: 1 }, akgdh: { NADH: 1, CO2: 1 }, scs: { GTP: 1 }, sdh: { FADH2: 1 }, mdh: { NADH: 1 },
  pcc: { ATP: -1 },
  fructokinase: { ATP: -1 }, aldolase_b: { ATP: -1 }, galk: { ATP: -1 }
};
for (const r of REACTIONS) r.yields = YIELDS[r.id] || null;

/** ATP-equivalent of a ledger once the electron transport chain has oxidised the NADH and FADH2 (2.5 and 1.5 ATP each). */
export function atpEquivalent(ledger) {
  let sum = 0;
  for (const [k, n] of Object.entries(ledger)) sum += (YIELD_SPECIES[k]?.atp || 0) * n;
  return Math.round(sum * 10) / 10;
}

export const PATHWAY_LABELS = {
  glycolysis: 'Glycolysis', gluconeogenesis: 'Gluconeogenesis bypass', glycogen: 'Glycogen metabolism',
  ppp: 'Pentose phosphate pathway', shunt: 'Rapoport-Luebering shunt', anaerobic: 'Anaerobic glycolysis',
  amino: 'Amino acid metabolism', oxidative: 'Aerobic oxidation', tca: 'TCA cycle', anaplerosis: 'Anaplerotic entry',
  sugars: 'Fructose and galactose entry'
};
