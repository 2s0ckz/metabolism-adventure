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
  }
];

export function getDeficiency(id) {
  return DEFICIENCIES.find((d) => d.id === id);
}
