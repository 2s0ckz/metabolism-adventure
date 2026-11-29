// Enzyme-deficiency disorders linked to reaction edges. A deficiency "blocks"
// the listed reactions (road closed) and annotates what accumulates upstream
// and what falls downstream.

export const DEFICIENCIES = [
  {
    id: 'g6pd',
    name: 'G6PD deficiency',
    blocks: ['g6pd'],
    inheritance: 'X-linked recessive; the most common human enzyme deficiency. Mediterranean, African and Asian ancestry; some protection against malaria.',
    mechanism: 'Reduced NADPH production in red cells. Without NADPH, glutathione reductase cannot regenerate reduced glutathione (GSH), so glutathione peroxidase cannot detoxify H2O2. Oxidised haemoglobin precipitates as Heinz bodies; splenic macrophages bite them out (bite cells); cells haemolyse.',
    accumulates: ['g6p'],
    reduced: ['pgl6', 'pg6', 'ru5p'],
    reducedProducts: ['NADPH', 'reduced glutathione (GSH)'],
    diversion: 'G6P that cannot enter the oxidative branch continues down glycolysis or into glycogen. Ribose-5-P can still be made by the reversible non-oxidative branch from F6P and GAP.',
    triggers: ['Oxidant drugs: sulfonamides, dapsone, primaquine, nitrofurantoin, high-dose aspirin', 'Fava beans (favism)', 'Infections (oxidative burst)', 'Diabetic ketoacidosis'],
    findings: ['Episodic haemolytic anaemia, often intravascular: back pain, dark urine (haemoglobinuria), jaundice', 'Heinz bodies (precipitated haemoglobin, seen with supravital stain)', 'Bite cells (degmacytes) after splenic removal of Heinz bodies', 'Normal between episodes; enzyme assay may be falsely normal right after haemolysis (young cells have more enzyme)']
  },
  {
    id: 'pkd',
    name: 'Pyruvate kinase deficiency',
    blocks: ['pk'],
    inheritance: 'Autosomal recessive. Most common enzyme defect of glycolysis causing haemolytic anaemia.',
    mechanism: 'Red cells have no mitochondria, so glycolysis is their only ATP source. Without pyruvate kinase the second substrate-level phosphorylation is lost, ATP falls, the Na+/K+ ATPase fails, cells become rigid and are removed by the spleen (extravascular haemolysis).',
    accumulates: ['pep', 'pg2', 'pg3', 'bpg23'],
    reduced: ['pyruvate', 'lactate'],
    reducedProducts: ['ATP'],
    diversion: 'Upstream intermediates back up. More 1,3-BPG is diverted through the Rapoport-Luebering shunt, so 2,3-BPG rises, right-shifting the oxygen dissociation curve. That improves oxygen delivery and makes the anaemia better tolerated than its haemoglobin level suggests.',
    triggers: ['Chronic, not episodic; worse with infection or pregnancy'],
    findings: ['Chronic haemolytic anaemia from birth; neonatal jaundice may need exchange transfusion', 'Extravascular haemolysis: splenomegaly, indirect hyperbilirubinaemia, gallstones', 'Echinocytes (burr cells) on the smear; no Heinz bodies', 'Raised 2,3-BPG with right-shifted O2 curve; patients tolerate anaemia relatively well']
  },
  {
    id: 'arsenic',
    name: 'Arsenic poisoning (arsenite)',
    blocks: ['pdh', 'akgdh'],
    inheritance: 'Acquired. Arsenite (trivalent arsenic) from contaminated well water, pesticides, ore smelting or deliberate poisoning.',
    mechanism: 'Arsenite binds the two thiol groups of lipoic acid, the swinging arm shared by pyruvate dehydrogenase and alpha-ketoglutarate dehydrogenase. Both complexes stop. Pyruvate cannot enter the mitochondrion as acetyl-CoA and the cycle stalls at alpha-ketoglutarate, so aerobic ATP production collapses and tissues turn to anaerobic glycolysis. (Arsenate, the pentavalent form, separately uncouples glycolysis by replacing phosphate at GAPDH.)',
    accumulates: ['pyruvate', 'lactate', 'akg'],
    reduced: ['acetylcoa', 'succinylcoa'],
    reducedProducts: ['acetyl-CoA', 'NADH from PDH and α-KGDH', 'ATP'],
    diversion: 'Pyruvate is pushed to lactate (lactic acidosis) and alanine. The cycle can still be primed from the oxaloacetate side (pyruvate carboxylase, then citrate synthase with whatever acetyl-CoA remains) as far as alpha-ketoglutarate, but no further. Glutamate transamination also backs up at alpha-ketoglutarate.',
    triggers: ['Acute ingestion: rice-water diarrhoea, vomiting, garlic breath, QT prolongation, hypotension', 'Chronic exposure: hyperpigmentation, hyperkeratosis, Mees lines on the nails, peripheral neuropathy, skin and lung cancer'],
    findings: ['Lactic acidosis with a raised anion gap', 'Encephalopathy and peripheral neuropathy (energy-starved neurons; the same picture as thiamine deficiency, which cripples the same two enzymes plus transketolase)', 'Treatment: chelation with dimercaprol (BAL), succimer or DMPS; dimercaprol provides competing thiols', 'Garlic odour on the breath']
  },
  {
    id: 'b12',
    name: 'Vitamin B12 (cobalamin) deficiency',
    blocks: ['mcm'],
    inheritance: 'Acquired: pernicious anaemia (autoimmune loss of intrinsic factor), strict vegan diet, gastrectomy or ileal disease (Crohn, resection), Diphyllobothrium latum, metformin and proton-pump inhibitors. Rarely inherited methylmalonic acidaemia (mutase or cobalamin-pathway defects).',
    mechanism: 'Methylmalonyl-CoA mutase needs adenosylcobalamin. Without it, propionyl-CoA from odd-chain fatty acids and the amino acids valine, isoleucine, methionine and threonine cannot enter the cycle as succinyl-CoA. Methylmalonyl-CoA accumulates and is hydrolysed to methylmalonic acid; the abnormal fatty acids built from it damage myelin. The other B12 enzyme, methionine synthase, fails too, trapping folate as methyl-THF: homocysteine rises and DNA synthesis slows (megaloblastic anaemia).',
    accumulates: ['methylmalonylcoa', 'propionylcoa'],
    reduced: ['succinylcoa'],
    reducedProducts: ['succinyl-CoA from odd-chain fuels', 'methionine and tetrahydrofolate (methionine synthase)'],
    diversion: 'The wheel keeps turning on glucose-derived acetyl-CoA, so energy metabolism is largely intact; the damage comes from what piles up upstream. Methylmalonic acid and homocysteine both rise (in folate deficiency only homocysteine rises, which is how the two are told apart).',
    triggers: ['Pernicious anaemia (anti-intrinsic-factor antibodies, atrophic gastritis)', 'Years of a vegan diet without supplements; liver stores last 3 to 5 years', 'Ileal resection or Crohn disease; gastric bypass', 'Chronic metformin or PPI use; nitrous oxide abuse (oxidises cobalamin)'],
    findings: ['Megaloblastic anaemia: macrocytes, hypersegmented neutrophils', 'Subacute combined degeneration: dorsal columns (vibration, proprioception) and lateral corticospinal tracts (spasticity); peripheral neuropathy, dementia', 'Raised methylmalonic acid AND homocysteine (folate deficiency: homocysteine only)', 'Giving folate corrects the anaemia but not the neurological damage, so B12 must be checked first']
  }
];

export function getDeficiency(id) {
  return DEFICIENCIES.find((d) => d.id === id);
}
