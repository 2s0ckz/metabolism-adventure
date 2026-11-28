// Mission definitions. Delivery missions are validated against the reaction
// graph (each arrival must follow a valid, correctly directed, unblocked edge).
// Clinical missions switch on a deficiency and walk the player through
// investigation checkpoints with retrieval questions.

export const MISSIONS = [
  {
    id: 'm1-guided',
    title: 'First Delivery: Glucose to Pyruvate',
    type: 'delivery',
    guidance: 'full',
    start: 'glucose',
    target: 'pyruvate',
    requiredReactions: ['tpi'],
    description: 'Follow the glowing road down the valley through all ten glycolytic reactions, taking the DHAP fork so you pass triose phosphate isomerase. Arrows and a beacon show the next stop.',
    intro: 'Welcome to Glycolysis Valley. A courier job: carry a glucose molecule from the Glucose Fountain to Pyruvate Junction by every one of the ten glycolytic enzymes. At the aldolase fork, go by DHAP so you also walk the triose phosphate isomerase road. The route is lit for you this first time. Read the enzyme signs as you go; you will need them later.',
    questions: [
      { prompt: 'Which three glycolytic reactions are irreversible (and therefore need bypasses in gluconeogenesis)?',
        choices: ['Hexokinase, PFK-1, pyruvate kinase', 'Hexokinase, aldolase, enolase', 'PFK-1, GAPDH, pyruvate kinase', 'Phosphoglucose isomerase, PFK-1, enolase'],
        answer: 0,
        explain: 'The three one-way roads you walked are hexokinase/glucokinase, PFK-1 and pyruvate kinase. All three are highly exergonic and are the regulated steps.' },
      { prompt: 'Which enzyme catalyses the rate-limiting, committed step of glycolysis?',
        choices: ['Hexokinase', 'Phosphofructokinase-1', 'Pyruvate kinase', 'GAPDH'],
        answer: 1,
        explain: 'PFK-1 commits the sugar to glycolysis. It is activated by AMP and fructose-2,6-bisphosphate and inhibited by ATP and citrate.' }
    ]
  },
  {
    id: 'm2-unguided',
    title: 'Same Delivery, No Map Lights',
    type: 'delivery',
    guidance: 'none',
    start: 'glucose',
    target: 'pyruvate',
    requiredReactions: ['tpi'],
    unlockAfter: 'm1-guided',
    description: 'Repeat the glucose-to-pyruvate run from memory, all ten enzymes including the DHAP fork. No arrows, no beacon. Use landmarks, signs and the minimap.',
    intro: 'Same job, but the route lights are off. Every arrival is checked: if you walk to a plaza that has no enzyme from where you are, that is a wrong turn and you will have to go back. Remember the DHAP fork.',
    questions: [
      { prompt: 'Which glycolytic step produces NADH?',
        choices: ['Phosphoglycerate kinase', 'Enolase', 'Glyceraldehyde-3-phosphate dehydrogenase', 'Aldolase'],
        answer: 2,
        explain: 'GAPDH oxidises the aldehyde of GAP to an acyl phosphate, reducing NAD+ to NADH. That NADH must be re-oxidised (LDH or the shuttles) for glycolysis to continue.' },
      { prompt: 'Net ATP yield of glycolysis per glucose (to pyruvate)?',
        choices: ['1', '2', '4', '6'],
        answer: 1,
        explain: 'Two ATP invested (hexokinase, PFK-1), four made (phosphoglycerate kinase and pyruvate kinase, each twice). Net 2.' }
    ]
  },
  {
    id: 'm3-nadph',
    title: 'Fetch NADPH from the Gardens',
    type: 'delivery',
    guidance: 'hint',
    start: 'glucose',
    target: 'r5p',
    requiredReactions: ['g6pd'],
    unlockAfter: 'm2-unguided',
    description: 'Deliver glucose to Ribose-5-phosphate by way of the oxidative pentose phosphate branch. You must pass through the G6PD road.',
    intro: 'A dividing cell needs ribose for nucleotides and NADPH for its reductive chemistry. Take the eastern branch at the G6P crossroads. Press H for a hint if you are lost.',
    questions: [
      { prompt: 'How many NADPH are made per glucose-6-phosphate in the oxidative branch of the PPP?',
        choices: ['1', '2', '3', '4'],
        answer: 1,
        explain: 'One from G6PD, one from 6-phosphogluconate dehydrogenase.' },
      { prompt: 'Which enzyme of the non-oxidative branch requires thiamine (TPP)?',
        choices: ['Transaldolase', 'Ribulose-5-phosphate epimerase', 'Transketolase', '6-Phosphogluconolactonase'],
        answer: 2,
        explain: 'Transketolase is TPP-dependent. Its activity in red cells is used to assess thiamine status (e.g., Wernicke encephalopathy).' }
    ]
  },
  {
    id: 'm4-glycogen',
    title: 'Stock the Warehouse',
    type: 'delivery',
    guidance: 'none',
    start: 'glucose',
    target: 'glycogen',
    unlockAfter: 'm3-nadph',
    description: 'After a meal: carry glucose west into storage as glycogen.',
    intro: 'Insulin is up. The liver wants to put glucose away. Find the warehouse district west of the G6P crossroads.',
    questions: [
      { prompt: 'What is the activated glucose donor used by glycogen synthase?',
        choices: ['Glucose-1-phosphate', 'UDP-glucose', 'Glucose-6-phosphate', 'ADP-glucose'],
        answer: 1,
        explain: 'UDP-glucose, made by UDP-glucose pyrophosphorylase from G1P and UTP.' },
      { prompt: 'Which enzyme is missing in von Gierke disease (GSD type I), so that liver glycogen cannot raise blood glucose?',
        choices: ['Glycogen phosphorylase', 'Debranching enzyme', 'Glucose-6-phosphatase', 'Glycogen synthase'],
        answer: 2,
        explain: 'Without glucose-6-phosphatase, G6P from glycogenolysis and gluconeogenesis is trapped in the hepatocyte: severe fasting hypoglycaemia, lactic acidosis, hepatomegaly, hyperuricaemia, hyperlipidaemia.' }
    ]
  },
  {
    id: 'm5-mito',
    title: 'Through the Mitochondrial Gate',
    type: 'delivery',
    guidance: 'none',
    start: 'f16bp',
    target: 'acetylcoa',
    unlockAfter: 'm4-glycogen',
    description: 'From Fructose-1,6-bisphosphate down the valley and into the mitochondrion to Acetyl-CoA.',
    intro: 'Oxygen is plentiful. Finish glycolysis and take pyruvate through the gate to the pyruvate dehydrogenase furnace.',
    questions: [
      { prompt: 'Which set lists the five cofactors of the pyruvate dehydrogenase complex?',
        choices: ['TPP, lipoic acid, CoA, FAD, NAD+', 'Biotin, TPP, NADP+, FAD, CoA', 'PLP, lipoic acid, CoA, NAD+, ATP', 'TPP, biotin, CoA, FMN, NAD+'],
        answer: 0,
        explain: 'Tender Loving Care For Nancy: Thiamine pyrophosphate, Lipoic acid, CoA, FAD, NAD+. Same set as alpha-ketoglutarate dehydrogenase.' },
      { prompt: 'Arsenic poisoning inhibits PDH by binding which cofactor?',
        choices: ['Thiamine', 'Lipoic acid', 'FAD', 'Coenzyme A'],
        answer: 1,
        explain: 'Arsenite binds the dithiol of lipoic acid. Vomiting, rice-water stools, garlic breath, QT prolongation.' }
    ]
  },
  {
    id: 'm6-gng',
    title: 'The Way Back: Gluconeogenesis',
    type: 'delivery',
    guidance: 'hint',
    start: 'pyruvate',
    target: 'glucose',
    requiredReactions: ['pc', 'pepck', 'fbpase1', 'g6pase'],
    unlockAfter: 'm5-mito',
    description: 'Fasting liver: carry pyruvate back uphill to glucose. The three one-way roads cannot be walked backwards; find the bypasses.',
    intro: 'Glucagon is up and the brain needs glucose. Pyruvate kinase, PFK-1 and hexokinase are one-way. You need pyruvate carboxylase and PEPCK, fructose-1,6-bisphosphatase, and glucose-6-phosphatase. Press H if you need a hint.',
    questions: [
      { prompt: 'Why can muscle not release glucose into the blood from its glycogen?',
        choices: ['Muscle lacks glycogen phosphorylase', 'Muscle lacks glucose-6-phosphatase', 'Muscle lacks hexokinase', 'Muscle glycogen has no branches'],
        answer: 1,
        explain: 'Muscle has no glucose-6-phosphatase, so G6P cannot be dephosphorylated and exported. Muscle glycogen is for the muscle.' },
      { prompt: 'Pyruvate carboxylase requires which vitamin-derived cofactor?',
        choices: ['Biotin', 'Thiamine', 'Riboflavin', 'Pyridoxine'],
        answer: 0,
        explain: 'Biotin is the CO2 carrier for the carboxylases: pyruvate carboxylase, acetyl-CoA carboxylase, propionyl-CoA carboxylase.' }
    ]
  },

  // ---- Clinical mysteries ------------------------------------------------------
  {
    id: 'c1-g6pd',
    title: 'Clinical Mystery: Dark Urine After Antibiotics',
    type: 'clinical',
    deficiency: 'g6pd',
    start: 'glucose',
    unlockAfter: 'm2-unguided',
    description: 'A 24-year-old man develops back pain, jaundice and dark urine two days after starting a sulfonamide. Investigate the Pentose Phosphate Gardens.',
    intro: 'A 24-year-old man of Mediterranean ancestry is started on trimethoprim-sulfamethoxazole for a urinary infection. Two days later he has back pain, dark urine and yellow eyes. Haemoglobin has dropped and the smear shows bite cells. Something in the valley is broken. Walk to the G6P crossroads and look east.',
    checkpoints: [
      {
        at: 'g6p', title: 'Road closed',
        text: 'The road east from the G6P crossroads into the Pentose Phosphate Gardens is barricaded. The sign says G6PD.',
        question: { prompt: 'With G6PD blocked, which product is the red cell short of?',
          choices: ['ATP', 'NADPH', 'NADH', '2,3-BPG'], answer: 1,
          explain: 'G6PD makes the first NADPH of the oxidative branch. Red cells have no other significant NADPH source, so this is the critical loss.' }
      },
      {
        at: 'f6p', title: 'Where does the traffic go?',
        text: 'Glucose-6-phosphate is still being made upstream, but it cannot go east. Traffic continues down the valley and into the warehouse district. The accumulation itself is harmless; the missing product is the problem.',
        question: { prompt: 'Why does low NADPH cause haemolysis?',
          choices: ['NADPH is needed to make ATP for the Na+/K+ pump', 'NADPH keeps glutathione reduced; without it H2O2 oxidises haemoglobin', 'NADPH is needed for haem synthesis', 'NADPH maintains 2,3-BPG levels'],
          answer: 1,
          explain: 'Glutathione reductase uses NADPH to regenerate GSH. GSH lets glutathione peroxidase remove H2O2. Oxidised haemoglobin precipitates as Heinz bodies and the cell is damaged.' }
      },
      {
        at: 'r5p', title: 'The gardens are not empty',
        text: 'Surprisingly, ribose-5-phosphate is still being made here. You arrived via the reversible non-oxidative roads from F6P and GAP, exactly as the cell does. Nucleotide synthesis is not the patient\'s problem.',
        question: { prompt: 'Which of these is a classic trigger of haemolysis in G6PD deficiency?',
          choices: ['Fava beans', 'Vitamin C deficiency', 'Cold exposure', 'High-protein meals'],
          answer: 0,
          explain: 'Favism. Other triggers: sulfonamides, dapsone, primaquine, nitrofurantoin, infections, DKA.' }
      },
      {
        at: 'pyruvate', title: 'Debrief at the junction',
        text: 'You have traced the whole story: a closed oxidative branch, intact glycolysis, lost NADPH, and oxidative damage to haemoglobin.',
        question: { prompt: 'Which smear finding fits this patient?',
          choices: ['Echinocytes (burr cells)', 'Heinz bodies and bite cells', 'Target cells', 'Schistocytes only'],
          answer: 1,
          explain: 'Heinz bodies are precipitated oxidised haemoglobin; splenic macrophages remove them, leaving bite cells. Echinocytes point instead to pyruvate kinase deficiency.' }
      }
    ]
  },
  {
    id: 'c2-pkd',
    title: 'Clinical Mystery: The Newborn Who Stayed Yellow',
    type: 'clinical',
    deficiency: 'pkd',
    start: 'f16bp',
    unlockAfter: 'c1-g6pd',
    description: 'A neonate with prolonged jaundice, splenomegaly and echinocytes on the smear. Find the broken road near Pyruvate Junction.',
    intro: 'A 3-week-old has persistent jaundice and an enlarged spleen. Haemolytic anaemia is confirmed, Coombs negative, no Heinz bodies, but the smear shows spiky echinocytes. Walk down the valley from Fructose-1,6-bisphosphate and find where the road is closed.',
    checkpoints: [
      {
        at: 'pep', title: 'Dead end at the lighthouse',
        text: 'The one-way road from PEP to Pyruvate Junction is closed. Pyruvate kinase is missing. PEP and every intermediate behind it are piling up.',
        question: { prompt: 'Red cells depend entirely on glycolysis for energy. Which product is lost first when pyruvate kinase fails?',
          choices: ['NADPH', 'ATP', 'Lactate', 'Glutathione'], answer: 1,
          explain: 'Pyruvate kinase performs one of the two substrate-level phosphorylations. Without it, ATP falls, the Na+/K+ ATPase fails, cells stiffen and are trapped in the spleen.' }
      },
      {
        at: 'bpg23', title: 'The side loop is busy',
        text: 'With traffic backed up, more 1,3-BPG is diverted through this shunt. 2,3-BPG is high.',
        question: { prompt: 'What does raised 2,3-BPG do to the haemoglobin oxygen curve?',
          choices: ['Left shift, less O2 released to tissues', 'Right shift, more O2 released to tissues', 'No change', 'Converts haemoglobin to methaemoglobin'],
          answer: 1,
          explain: 'Right shift. Patients with pyruvate kinase deficiency tolerate their anaemia surprisingly well because of it.' }
      },
      {
        at: 'pyruvate', title: 'Quiet junction', crossBarrier: true,
        text: 'You climb over the barricade to look at the junction. Little pyruvate arrives here, and little lactate is made. Note what is absent: no Heinz bodies, because NADPH (from the gardens) is fine.',
        question: { prompt: 'Where are the damaged red cells destroyed in pyruvate kinase deficiency?',
          choices: ['Inside blood vessels (intravascular)', 'In the spleen (extravascular)', 'In the kidney', 'In the bone marrow'],
          answer: 1,
          explain: 'Extravascular haemolysis in the spleen: splenomegaly, indirect hyperbilirubinaemia, pigment gallstones. Splenectomy can help.' }
      }
    ]
  }
];

export function getMission(id) {
  return MISSIONS.find((m) => m.id === id);
}
