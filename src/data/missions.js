// Mission definitions. Delivery missions are validated against the reaction
// graph (each arrival must follow a valid, correctly directed, unblocked edge).
// Clinical missions switch on a deficiency and walk the player, as an
// investigator rather than a molecule, through checkpoints with retrieval
// questions: find the closed road, see what piles up behind it and what runs
// dry beyond it. Barricades are solid; the player jumps over them.

export const MISSIONS = [
  {
    id: 'm1-guided',
    title: 'First Delivery: Glucose to Pyruvate',
    type: 'delivery',
    guidance: 'full',
    start: 'glucose',
    target: 'pyruvate',
    description: 'Follow the glowing road down the valley from glucose to pyruvate. Arrows and a beacon show the next stop. Aldolase splits your sugar in two, so you will deliver one half and then go back for the other.',
    intro: 'Welcome to Glycolysis Valley. A courier job: carry a glucose molecule from the Glucose Fountain to Pyruvate Junction along the glycolytic enzyme roads. One warning: at the aldolase fork the six-carbon sugar splits into two three-carbon halves, and the job is not done until both reach the junction. The route is lit for you this first time. Read the enzyme signs as you go; you will need them later.',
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
    unlockAfter: 'm1-guided',
    description: 'Repeat the glucose-to-pyruvate run from memory, both halves. No arrows, no beacon. Use landmarks, signs and the minimap.',
    intro: 'Same job, but the route lights are off. Every arrival is checked: if you walk to a plaza that has no enzyme from where you are, that is a wrong turn and you will have to go back.',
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
    description: 'From Fructose-1,6-bisphosphate down the valley and into the mitochondrion to Acetyl-CoA, both trioses.',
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
        text: 'Jump the barricade and look at the junction. Little pyruvate arrives here and little lactate is made; the PEP stays piled up behind you, where nothing can act on it. Note what is absent: no Heinz bodies, because NADPH (from the gardens) is fine.',
        question: { prompt: 'Where are the damaged red cells destroyed in pyruvate kinase deficiency?',
          choices: ['Inside blood vessels (intravascular)', 'In the spleen (extravascular)', 'In the kidney', 'In the bone marrow'],
          answer: 1,
          explain: 'Extravascular haemolysis in the spleen: splenomegaly, indirect hyperbilirubinaemia, pigment gallstones. Splenectomy can help.' }
      }
    ]
  },

  // ---- Clinical mysteries: the warehouse district ------------------------------------
  {
    id: 'c5-vongierke',
    title: 'Clinical Mystery: The Baby With the Doll Face',
    type: 'clinical',
    deficiency: 'vongierke',
    start: 'glycogen',
    unlockAfter: 'c2-pkd',
    description: 'A 4-month-old with a huge liver, round cheeks and a seizure after sleeping through a feed. Glucose 1.6, lactate 7, urate high. Start at the warehouse and find the road that will not open.',
    intro: 'A 4-month-old boy is brought in after a seizure at dawn, the first morning he slept through his night feed. Glucose 1.6 mmol/L, lactate 7, uric acid and triglycerides high. He has chubby cheeks, a thin frame and a liver that fills the abdomen. Glucagon was given and the glucose did not move. The warehouse is overflowing. Start there and follow the glucose toward the fountain.',
    checkpoints: [
      {
        at: 'g6p', title: 'The last road is closed',
        text: 'Glycogen is being broken down normally: phosphorylase works, G1P becomes G6P. But the one-way road from the G6P crossroads to the fountain, glucose-6-phosphatase, is barricaded. This is the only exit by which the liver can put glucose into the blood, and both glycogenolysis and gluconeogenesis end here.',
        question: { prompt: 'Why did glucagon fail to raise this baby\'s blood glucose?',
          choices: ['Glycogen phosphorylase is missing, so no G1P is released', 'G6P is made but cannot be dephosphorylated to free glucose', 'The liver has no glycogen left', 'Glucagon receptors are absent in infancy'], answer: 1,
          explain: 'Glucagon drives glycogenolysis to G6P perfectly well. Without glucose-6-phosphatase that G6P is trapped inside the hepatocyte, so no glucose reaches the blood and the glucagon test is flat even after a meal.' }
      },
      {
        at: 'glucose', title: 'A dry fountain', crossBarrier: true,
        text: 'Jump the barricade. Nothing arrives at the fountain from inside the liver: blood glucose depends entirely on the last feed. The brain, which lives on glucose, runs out within hours, hence the seizure at dawn.',
        question: { prompt: 'Which feature distinguishes von Gierke (GSD I) from Cori disease (GSD III, debranching enzyme)?',
          choices: ['Cori has no hepatomegaly', 'In Cori disease glucose still rises after glucagon in the fed state and lactate is normal', 'Von Gierke causes cardiomegaly', 'Cori disease never causes hypoglycaemia'], answer: 1,
          explain: 'In GSD III phosphorylase can still strip the outer branches and gluconeogenesis is intact, so the fed glucagon response is preserved, hypoglycaemia is milder and there is no lactic acidosis. Limit dextrin accumulates.' }
      },
      {
        at: 'lactate', title: 'Where the overflow goes',
        text: 'Walk down the valley to the cave. G6P that cannot leave the liver is pushed down glycolysis to pyruvate and on to lactate, whatever the oxygen supply. That is the lactic acidosis, and it worsens during fasting, exactly when the liver should be consuming lactate for gluconeogenesis instead.',
        question: { prompt: 'Why is the uric acid high?',
          choices: ['The kidney is damaged by glycogen', 'G6P is pushed through the pentose phosphate pathway toward purines, and lactate blocks urate excretion', 'Uric acid is made from lactate', 'Glucagon stimulates xanthine oxidase'], answer: 1,
          explain: 'Excess G6P flows into the oxidative pentose branch, making ribose-5-P and PRPP for purine synthesis; purine breakdown ends in urate. Falling hepatic ATP also degrades nucleotides. On top of that, lactate competes with urate for excretion in the proximal tubule.' }
      },
      {
        at: 'r5p', title: 'The gardens overflow too',
        text: 'Come back up to the observatory by the reversible roads. The gardens are busier than they should be: excess G6P makes NADPH as well as ribose, and NADPH with the surplus acetyl-CoA builds fatty acids. Triglycerides and VLDL rise, giving xanthomas and the fat that enlarges the liver still further.',
        question: { prompt: 'What is the mainstay of treatment?',
          choices: ['High-fructose feeds to bypass the block', 'Frequent daytime feeds and uncooked cornstarch overnight; avoid fructose and galactose', 'Enzyme replacement therapy', 'Glucagon injections before sleep'], answer: 1,
          explain: 'Keep glucose coming from outside: frequent feeds, slowly digested cornstarch at night, continuous overnight feeds in infancy. Fructose and galactose are avoided because they too enter at G6P and cannot get out. Long term, watch for hepatic adenomas and renal disease.' }
      }
    ]
  },
  {
    id: 'c6-mcardle',
    title: 'Clinical Mystery: Dark Urine After the Match',
    type: 'clinical',
    deficiency: 'mcardle',
    start: 'glycogen',
    unlockAfter: 'c5-vongierke',
    description: 'A 19-year-old whose legs cramp in the first minutes of a game and who passed cola-coloured urine afterwards. Creatine kinase 12,000. The warehouse is full but nothing comes out.',
    intro: 'A 19-year-old man has cramped and tired in the first minutes of every football match since school; if he pushes through, the pain eases and he can keep going. After last weekend\'s game he passed cola-coloured urine. Creatine kinase is 12,000, kidneys slightly injured, blood glucose normal. The warehouse district is well stocked. Start inside it and see what leaves.',
    checkpoints: [
      {
        at: 'g1p', title: 'A warehouse that will not open', crossBarrier: true,
        text: 'The road out of the warehouse, glycogen phosphorylase, is barricaded. Jump it to the silo: no glucose-1-phosphate is coming out. In this patient the barricade stands in muscle only; the liver has its own phosphorylase gene, so his blood glucose is fine. But a sprinting muscle fibre needs its own glycogen in the first minutes, before the circulation catches up.',
        question: { prompt: 'What explains the second wind he describes?',
          choices: ['Glycogen phosphorylase is slowly activated by exercise', 'Blood-borne glucose and fatty acids reach the muscle as blood flow rises, replacing the glycogen it cannot use', 'Lactate from the liver fuels the muscle', 'The cramp exhausts the pain fibres'], answer: 1,
          explain: 'After a few minutes of exercise, cardiac output and muscle blood flow rise and the fibre switches to glucose from the blood and fatty acids. The glycogen it could not mobilise is no longer needed. A gentle warm-up or sucrose before exercise bridges the gap.' }
      },
      {
        at: 'lactate', title: 'The flat lactate curve',
        text: 'Walk down the valley to the cave. Lactate is made from pyruvate, and pyruvate in a sprinting muscle comes from glycogen. With the warehouse shut there is no burst of lactate on exertion: in the ischaemic forearm test, squeezing a ball with the cuff inflated raises ammonia (from AMP deaminase) but lactate stays flat.',
        question: { prompt: 'What causes the dark urine after exertion?',
          choices: ['Haemoglobin from haemolysis', 'Myoglobin from rhabdomyolysis of ATP-starved fibres', 'Bilirubin from liver damage', 'Porphyrins'], answer: 1,
          explain: 'ATP runs out in the working fibre, the membrane fails, and myoglobin leaks into the blood and urine (positive dipstick for blood, no red cells on microscopy). Myoglobin can injure the kidney: acute kidney injury is the dangerous complication.' }
      },
      {
        at: 'glucose', title: 'The fountain still runs',
        text: 'Back at the fountain everything is as it should be: the liver\'s own phosphorylase works, so blood glucose holds up and there is never hypoglycaemia. Muscle can take that glucose up, which is why sugar before a match helps. (Muscle has no glucose-6-phosphatase either way, so its glycogen was never for export.)',
        question: { prompt: 'Which glycogen storage disease is the mild liver counterpart of McArdle?',
          choices: ['Pompe disease (GSD II)', 'Cori disease (GSD III)', 'Hers disease (GSD VI, liver phosphorylase)', 'Andersen disease (GSD IV)'], answer: 2,
          explain: 'Hers disease is the liver phosphorylase deficiency: mild fasting hypoglycaemia and hepatomegaly, good prognosis. Muscle and liver phosphorylase are different genes, so each disease spares the other organ.' }
      }
    ]
  },
  {
    id: 'c7-pompe',
    title: 'Clinical Mystery: The Floppy Baby With the Big Heart',
    type: 'clinical',
    deficiency: 'pompe',
    start: 'glycogen',
    unlockAfter: 'c6-mcardle',
    description: 'A 5-month-old with profound hypotonia, a huge heart on the X-ray and a thick tongue, yet a normal blood glucose. Every road on the map is open. Where is the glycogen going?',
    intro: 'A 5-month-old girl cannot hold her head up, feeds poorly and breathes fast. The chest X-ray shows a massive heart, the ECG a short PR interval with enormous QRS complexes, and her tongue is too big for her mouth. Blood glucose and lactate are normal. This is a glycogen storage disease, but on this map no road is closed. Start at the warehouse and walk the glycogen roads looking for the fault.',
    checkpoints: [
      {
        at: 'g1p', title: 'The road is open',
        text: 'Glycogen phosphorylase is working: G1P leaves the warehouse as it should, so blood glucose is normal and there is no fasting problem. The cytosolic machinery of glycogen is intact. The fault is in a compartment this map does not show: the lysosome, where a small share of glycogen is sent by autophagy to be digested by acid maltase.',
        question: { prompt: 'Which enzyme is deficient in Pompe disease?',
          choices: ['Lysosomal acid alpha-1,4-glucosidase (acid maltase)', 'Glycogen phosphorylase', 'Debranching enzyme', 'Glucose-6-phosphatase'], answer: 0,
          explain: 'Pompe disease is a lysosomal storage disease. Glycogen taken into lysosomes cannot be digested and accumulates in membrane-bound vacuoles, especially in heart and muscle.' }
      },
      {
        at: 'glucose', title: 'No hypoglycaemia',
        text: 'The fountain runs normally. Nothing about blood glucose is wrong in Pompe disease; the damage is mechanical, from cells stuffed with lysosomal glycogen. The heart is the organ that fails first in the infantile form.',
        question: { prompt: 'Which glycogen storage disease causes cardiomegaly?',
          choices: ['Von Gierke (GSD I)', 'Pompe (GSD II)', 'Cori (GSD III)', 'McArdle (GSD V)'], answer: 1,
          explain: 'Pompe trashes the pump: hypertrophic cardiomyopathy, heart failure, and death in the first two years without treatment. The others spare the heart.' }
      },
      {
        at: 'glycogen', title: 'Back at the warehouse',
        text: 'Everything you walked was normal; the glycogen that is killing this baby sits in lysosomes within the cardiac and skeletal muscle cells, PAS-positive and membrane-bound on biopsy. The lesson of this map: a storage disease can leave every enzyme road open.',
        question: { prompt: 'What is the treatment?',
          choices: ['Frequent feeds and cornstarch', 'Enzyme replacement with recombinant acid alpha-glucosidase', 'A ketogenic diet', 'Splenectomy'], answer: 1,
          explain: 'Alglucosidase alfa, infused, is taken up by the mannose-6-phosphate receptor into lysosomes. Started early it rescues the heart. Late-onset Pompe presents as a limb-girdle myopathy with respiratory failure.' }
      }
    ]
  },

  // ---- Clinical mysteries: Orchard and Dairy Lane ---------------------------------------
  {
    id: 'c8-hfi',
    title: 'Clinical Mystery: Sick After the First Fruit',
    type: 'clinical',
    deficiency: 'hfi',
    start: 'fructose',
    unlockAfter: 'c7-pompe',
    description: 'A 6-month-old who vomits, sweats and goes limp within an hour of fruit purée, with a low glucose, a big liver and a reducing sugar in the urine. Start at the orchard and follow the fructose road.',
    intro: 'A 6-month-old was thriving on breast milk. Since weaning onto fruit purée and sweetened cereal he vomits and becomes pale, sweaty and drowsy within an hour of eating; now he is jaundiced with a large liver, and today\'s glucose was 1.9 mmol/L. The urine is positive for reducing substances but the glucose dipstick is negative. Start at the fructose orchard and walk its road into the valley.',
    checkpoints: [
      {
        at: 'f1p', title: 'A phosphate trap',
        text: 'Fructokinase is working: fructose is being trapped as fructose-1-phosphate as fast as it arrives. The road onward, aldolase B, is barricaded, and F1P is heaped up here. Every molecule of it carries a phosphate the liver cannot get back.',
        question: { prompt: 'Which foods must this child avoid for life?',
          choices: ['Lactose and galactose', 'Fructose, sucrose and sorbitol', 'All carbohydrate', 'Protein'], answer: 1,
          explain: 'Fructose itself, sucrose (which is glucose plus fructose), and sorbitol (which the liver turns into fructose). Honey, fruit, table sugar, many medicines and infusions. Older patients avoid sweets instinctively and have remarkably good teeth.' }
      },
      {
        at: 'dhap', title: 'Nothing arrives, and the valley stalls', crossBarrier: true,
        text: 'Jump the barricade to the crystal. No trioses come from fructose, which would not matter on its own. What matters is behind you: with phosphate locked up in F1P, ATP cannot be regenerated. Glycogen phosphorylase needs free phosphate and gluconeogenesis needs ATP, so both stop and the liver can no longer put out glucose.',
        question: { prompt: 'Why does fructose cause hypoglycaemia in this child?',
          choices: ['Fructose inhibits insulin release', 'Trapped phosphate and falling ATP shut down glycogenolysis and gluconeogenesis', 'Fructose is converted to lactate', 'Aldolase A is also inhibited'], answer: 1,
          explain: 'The phosphate trap. Pi is sequestered as F1P, ATP falls, AMP is degraded to uric acid, and the two ways the liver makes glucose, phosphorylase (needs Pi) and gluconeogenesis (needs ATP), stall. Hypoglycaemia, hypophosphataemia and hyperuricaemia follow a fructose load.' }
      },
      {
        at: 'glycogen', title: 'A warehouse that cannot open',
        text: 'Walk up to the warehouse. It is full, but with no free phosphate the phosphorylase cannot work, so the glycogen might as well not be there. The picture, hypoglycaemia with hepatomegaly after a sugar load, is the mirror of von Gierke: there the exit road is missing; here the phosphate has been stolen.',
        question: { prompt: 'A healthy child has a reducing sugar in the urine that is not glucose, no symptoms and a normal liver. The likely diagnosis?',
          choices: ['Hereditary fructose intolerance', 'Essential fructosuria (fructokinase deficiency)', 'Classic galactosaemia', 'Von Gierke disease'], answer: 1,
          explain: 'Essential fructosuria: without fructokinase no F1P forms, nothing is trapped, and fructose is simply excreted. Benign. The dangerous disease is the one where the trap closes and cannot open.' }
      }
    ]
  },
  {
    id: 'c9-galactosaemia',
    title: 'Clinical Mystery: The Newborn With Cloudy Eyes',
    type: 'clinical',
    deficiency: 'galactosaemia',
    start: 'galactose',
    unlockAfter: 'c8-hfi',
    description: 'A 5-day-old with vomiting, jaundice, a big liver, cataracts and E. coli in the blood. Start at the dairy silo and follow the galactose road toward the warehouse.',
    intro: 'A 5-day-old girl, breastfed, has vomited since day 2 and is now jaundiced and lethargic with a large liver. Blood cultures are growing Escherichia coli. The ophthalmologist sees early cataracts. Urine reducing substances positive, glucose dipstick negative. The newborn screen is still pending. Start at the galactose silo and walk the dairy lane.',
    checkpoints: [
      {
        at: 'gal1p', title: 'Trapped at the windmill',
        text: 'Galactokinase is working: galactose from every feed is trapped as galactose-1-phosphate. The road on to glucose-1-phosphate, GALT, is barricaded and Gal-1-P is heaped up. It is directly toxic to liver, kidney and brain, and it ties up phosphate the way F1P does in fructose intolerance.',
        question: { prompt: 'Which enzyme is deficient in classic galactosaemia?',
          choices: ['Galactokinase', 'Galactose-1-phosphate uridyltransferase (GALT)', 'UDP-galactose 4-epimerase', 'Lactase'], answer: 1,
          explain: 'GALT. Autosomal recessive, on the newborn screen, but infants are often ill before the result returns. Galactokinase deficiency is the mild form with cataracts only.' }
      },
      {
        at: 'g1p', title: 'Nothing arrives at the silo', crossBarrier: true,
        text: 'Jump the barricade. No glucose-1-phosphate comes from galactose, which the body does not miss. Meanwhile the galactose backing up behind the windmill is being reduced by aldose reductase to galactitol, a sugar alcohol that cannot leave the lens and draws water in.',
        question: { prompt: 'What causes the cataracts?',
          choices: ['Galactose-1-phosphate deposits in the lens', 'Galactitol, made by aldose reductase, accumulates in the lens and pulls in water osmotically', 'Hyperbilirubinaemia stains the lens', 'E. coli endophthalmitis'], answer: 1,
          explain: 'Aldose reductase reduces excess galactose to galactitol (as it reduces glucose to sorbitol in diabetes). The lens has no way to clear it; osmotic swelling clouds the lens. Both galactose disorders share this.' }
      },
      {
        at: 'udpglc', title: 'The epimerase keeps up supplies',
        text: 'At the UDP-glucose silo the warehouse is running normally, and UDP-galactose for glycolipids, glycoproteins and milk can still be made from UDP-glucose by the 4-epimerase. So a galactose-free diet costs the body nothing; the problem was only ever what piled up.',
        question: { prompt: 'What is the management?',
          choices: ['Pancreatic enzyme supplements', 'Stop all galactose and lactose: soy-based formula, lifelong dairy exclusion', 'Enzyme replacement therapy', 'High-protein feeds'], answer: 1,
          explain: 'Remove lactose and galactose from the diet at once; the acute illness resolves. Even with a perfect diet, speech delay, learning difficulties and primary ovarian insufficiency are common later, from endogenous galactose production.' }
      }
    ]
  },
  {
    id: 'c10-galk',
    title: 'Clinical Mystery: Cataracts in a Well Baby',
    type: 'clinical',
    deficiency: 'galk',
    start: 'galactose',
    unlockAfter: 'c9-galactosaemia',
    description: 'A 3-month-old with bilateral cataracts and nothing else wrong: thriving, soft liver, normal bloods apart from galactose in the urine. Start at the dairy silo.',
    intro: 'A 3-month-old boy is referred because his parents noticed a white reflex in both eyes. He is thriving on formula, with a soft abdomen, normal liver function and normal bilirubin. The urine contains galactose. This is the dairy lane again, but a different road is closed. Start at the silo.',
    checkpoints: [
      {
        at: 'gal1p', title: 'The windmill stands idle', crossBarrier: true,
        text: 'The first road, galactokinase, is the one barricaded this time. Jump it: nothing is made here, so there is no galactose-1-phosphate, no phosphate trap and no poisoned liver. Behind the barricade free galactose builds up and spills into blood and urine.',
        question: { prompt: 'The lens damage in galactokinase deficiency comes from which molecule?',
          choices: ['Galactose-1-phosphate', 'Galactitol', 'UDP-galactose', 'Lactose'], answer: 1,
          explain: 'With no kinase to trap it, galactose is reduced by aldose reductase to galactitol, which is osmotically active in the lens. Cataracts are the only significant finding.' }
      },
      {
        at: 'g1p', title: 'The rest of the lane is quiet',
        text: 'GALT and the epimerase are intact, but with nothing arriving they have no work. Compare the previous case: here there is no vomiting, no jaundice, no hepatomegaly, no sepsis, no intellectual disability. The toxic molecule of classic galactosaemia is never made.',
        question: { prompt: 'How can galactokinase deficiency be distinguished clinically from classic galactosaemia?',
          choices: ['It causes hypoglycaemia; classic galactosaemia does not', 'It causes cataracts without liver disease, sepsis or developmental delay', 'It presents in adulthood', 'It is X-linked'], answer: 1,
          explain: 'Galactokinase deficiency: cataracts only, otherwise well. Classic galactosaemia (GALT): the same cataracts plus hepatic failure, jaundice, E. coli sepsis and intellectual disability. Both are autosomal recessive and both improve on a galactose-free diet.' }
      },
      {
        at: 'glucose', title: 'Aldose reductase elsewhere',
        text: 'Back at the fountain, think about glucose: the same enzyme that makes galactitol from galactose makes sorbitol from glucose when glucose is high. Tissues that have sorbitol dehydrogenase (liver, ovary, seminal vesicles) can clear it; tissues that lack it (lens, retina, kidney, Schwann cells) cannot.',
        question: { prompt: 'Which tissues are damaged by sorbitol accumulation in poorly controlled diabetes?',
          choices: ['Liver and spleen', 'Lens, retina, kidney and peripheral nerves (little or no sorbitol dehydrogenase)', 'Skeletal muscle', 'Bone marrow'], answer: 1,
          explain: 'Lens (cataracts), retina (retinopathy), kidney (nephropathy) and Schwann cells (neuropathy) take up glucose independently of insulin, make sorbitol with aldose reductase and cannot remove it: osmotic damage and NADPH depletion.' }
      }
    ]
  },
  {
    id: 'c11-fructosuria',
    title: 'Clinical Mystery: Sugar in the Urine, Nothing Wrong',
    type: 'clinical',
    deficiency: 'fructosuria',
    start: 'fructose',
    unlockAfter: 'c10-galk',
    description: 'A healthy 7-year-old whose routine urine test found a reducing sugar that is not glucose. A short walk from the orchard to settle whether this matters.',
    intro: 'A 7-year-old girl had a urine test at a school medical: positive for reducing substances, negative on the glucose dipstick. She is well, growing normally, eats fruit happily and has never had a hypoglycaemic episode. The same reducing-sugar result appeared in the fructose intolerance case; this child is nothing like that baby. Start at the orchard.',
    checkpoints: [
      {
        at: 'f1p', title: 'A trap that never closes', crossBarrier: true,
        text: 'Here it is fructokinase itself that is missing: jump the barricade and find the well empty. No fructose-1-phosphate is ever made, so there is nothing to pile up and no phosphate to steal. Fructose circulates, is filtered and appears in the urine, and that is the whole disease.',
        question: { prompt: 'What does this child need?',
          choices: ['A strict fructose-free diet', 'Nothing: essential fructosuria is benign', 'Enzyme replacement', 'Overnight cornstarch'], answer: 1,
          explain: 'Essential fructosuria needs no treatment. The only consequence is a false-positive reducing-sugar test, worth knowing about so that nobody is labelled diabetic or put on a needless diet.' }
      },
      {
        at: 'f6p', title: 'Hexokinase takes the overflow',
        text: 'Up at the fructose-6-phosphate tower: hexokinase in muscle and fat can phosphorylate fructose on carbon 6, slowly, so a little of it enters glycolysis here by the ordinary road, above PFK-1. The rest is lost in the urine. Nothing is trapped, nothing is damaged.',
        question: { prompt: 'Why does fructose normally bypass the main control point of glycolysis in the liver?',
          choices: ['It is phosphorylated by glucokinase', 'Aldolase B delivers it as trioses below PFK-1', 'It enters as glucose-6-phosphate', 'It is converted to glycogen directly'], answer: 1,
          explain: 'Fructokinase and aldolase B feed fructose in as DHAP and glyceraldehyde, downstream of PFK-1. That is why a fructose load is turned into fat and lactate so readily: it skips the step that insulin and ATP regulate.' }
      }
    ]
  },
  {
    id: 'c12-fbpase',
    title: 'Clinical Mystery: The Toddler Who Crashed With a Fever',
    type: 'clinical',
    deficiency: 'fbpase',
    start: 'lactate',
    unlockAfter: 'c11-fructosuria',
    description: 'A 2-year-old with a cold, off her food, found unrousable: glucose 1.4, lactate 11, ketones high, breathing deep and fast. The liver is only mildly enlarged. Start at the lactate cave and walk uphill.',
    intro: 'A 2-year-old girl had a cold and stopped eating. This morning she was unrousable. Glucose 1.4 mmol/L, lactate 11, ketones high, Kussmaul breathing. Her liver is a little enlarged. Between illnesses she is well, and after a meal glucagon raises her glucose normally. Her liver cannot make new glucose once its glycogen runs out. Start at the lactate cave and walk the uphill road toward the fountain.',
    checkpoints: [
      {
        at: 'f16bp', title: 'The uphill road is closed',
        text: 'From the cave you climbed through pyruvate, the carboxylase, PEPCK and the reversible roads to the F1,6-BP tower. The bypass road to F6P, fructose-1,6-bisphosphatase, is barricaded. Every gluconeogenic precursor (lactate, alanine, glycerol, the TCA intermediates) ends up stuck below this tower.',
        question: { prompt: 'Which enzyme is the rate-limiting step of gluconeogenesis?',
          choices: ['Pyruvate carboxylase', 'PEP carboxykinase', 'Fructose-1,6-bisphosphatase', 'Glucose-6-phosphatase'], answer: 2,
          explain: 'Fructose-1,6-bisphosphatase, the reciprocal of PFK-1: activated by ATP and citrate, inhibited by AMP and fructose-2,6-bisphosphate.' }
      },
      {
        at: 'f6p', title: 'Only glycogen gets past',
        text: 'Jump the barricade to the F6P tower. From here up, the roads are open, and G6P from glycogen still reaches the fountain. That is why she is well when fed and why glucagon works after a meal. Once the glycogen is spent, nothing more comes up the hill: the glucose falls while lactate, alanine and ketoacids pile up behind you.',
        question: { prompt: 'Which finding separates this from von Gierke disease?',
          choices: ['Hepatomegaly is more massive', 'Glucagon raises the glucose in the fed state, because glycogenolysis is intact', 'There is no lactic acidosis', 'Uric acid is normal'], answer: 1,
          explain: 'In von Gierke the shared final exit (glucose-6-phosphatase) is lost, so glucagon never works and the liver is enormous with glycogen. In FBPase deficiency only gluconeogenesis is lost: fed, the child is normal; fasting, she crashes with lactic acidosis and ketosis.' }
      },
      {
        at: 'glucose', title: 'What to avoid',
        text: 'At the fountain the lesson is practical: never let the glycogen run out (no long fasts, glucose early in any illness, cornstarch at night), and avoid fructose, which arrives as trioses below the barricade and whose F1P load ties up phosphate on top of everything else.',
        question: { prompt: 'Which precursors can no longer be converted to glucose in this child?',
          choices: ['Glycogen only', 'Lactate, alanine, glycerol and the TCA intermediates', 'Galactose only', 'Fatty acids'], answer: 1,
          explain: 'All the true gluconeogenic precursors enter at or below F1,6-BP. Galactose and glycogen enter above the block at G1P/G6P and are still fine. Fatty acids were never gluconeogenic in humans (acetyl-CoA cannot become glucose).' }
      }
    ]
  },

  // ---- TCA Kingdom ------------------------------------------------------------------
  {
    id: 'm7-wheel',
    title: 'First Turn of the Great Wheel',
    type: 'delivery',
    guidance: 'full',
    start: 'acetylcoa',
    target: 'oaa',
    unlockAfter: 'm5-mito',
    description: 'Over the cliff and onto the walkways: carry acetyl-CoA once round the citric acid cycle, from the furnace to oxaloacetate, with the route lit.',
    intro: 'Welcome to the Citric Acid Roundabout, high above the clouds inside the mitochondrion. The furnace has made acetyl-CoA. Carry it to the castle, where citrate synthase joins it to oxaloacetate, then follow the wheel clockwise through eight reactions until you are back at oxaloacetate. Watch the signs: three NADH, one FADH2 and one GTP are loaded on the way, and two carbons leave as CO2.',
    questions: [
      { prompt: 'Which enzyme is the rate-limiting step of the citric acid cycle?',
        choices: ['Citrate synthase', 'Isocitrate dehydrogenase', 'Alpha-ketoglutarate dehydrogenase', 'Succinate dehydrogenase'],
        answer: 1,
        explain: 'Isocitrate dehydrogenase. Activated by ADP and Ca2+, inhibited by ATP and NADH. (Citrate synthase and alpha-ketoglutarate dehydrogenase are regulated too, but ICDH sets the pace.)' },
      { prompt: 'Per turn of the cycle (one acetyl-CoA), what is loaded for the electron transport chain?',
        choices: ['2 NADH, 2 FADH2, 1 ATP', '3 NADH, 1 FADH2, 1 GTP', '4 NADH, 1 FADH2', '3 NADH, 2 FADH2, 2 GTP'],
        answer: 1,
        explain: 'NADH from isocitrate DH, alpha-KG DH and malate DH; FADH2 from succinate DH; GTP from succinyl-CoA synthetase. About 10 ATP per turn once the ETC has done its work.' }
    ]
  },
  {
    id: 'm8-dark-wheel',
    title: 'Round Again, Lights Out',
    type: 'delivery',
    guidance: 'none',
    start: 'citrate',
    target: 'malate',
    unlockAfter: 'm7-wheel',
    description: 'From the castle round the wheel to malate from memory: seven stops, no beacon, every arrival checked.',
    intro: 'Same wheel, lights off. Citrate to malate, the long way round. Two of the roads are one-way: if you reach a plaza with no enzyme from where you stand, you will have to walk back.',
    questions: [
      { prompt: 'Which TCA enzyme is also Complex II of the electron transport chain?',
        choices: ['Malate dehydrogenase', 'Succinate dehydrogenase', 'Fumarase', 'Aconitase'],
        answer: 1,
        explain: 'Succinate dehydrogenase sits in the inner membrane and passes electrons from FADH2 straight to coenzyme Q. The other cycle enzymes are in the matrix.' },
      { prompt: 'Which step of the cycle makes GTP by substrate-level phosphorylation?',
        choices: ['Succinyl-CoA synthetase', 'Isocitrate dehydrogenase', 'Citrate synthase', 'Malate dehydrogenase'],
        answer: 0,
        explain: 'Succinyl-CoA synthetase (succinate thiokinase) uses the thioester energy of succinyl-CoA to make GTP from GDP and Pi.' }
    ]
  },
  {
    id: 'm9-odd-chain',
    title: 'Odd-Chain Fuel Comes In',
    type: 'delivery',
    guidance: 'hint',
    start: 'propionylcoa',
    target: 'oaa',
    requiredReactions: ['pcc', 'mcm'],
    unlockAfter: 'm8-dark-wheel',
    description: 'Bring propionyl-CoA into the kingdom through the two vitamin-dependent enzymes and round the wheel to oxaloacetate: anaplerosis, the filling-up of the cycle.',
    intro: 'A fatty acid with an odd number of carbons has been burned down to its last three: propionyl-CoA, waiting at the silo at the far end of the walkways. Carboxylate it (biotin), rearrange it (vitamin B12), and it enters the wheel as succinyl-CoA. Finish the turn at oxaloacetate. This is anaplerosis: fuel that adds carbons to the cycle instead of burning away as CO2. Press H if you need a hint.',
    questions: [
      { prompt: 'Which two vitamins do propionyl-CoA carboxylase and methylmalonyl-CoA mutase need, respectively?',
        choices: ['Biotin and vitamin B12', 'Thiamine and biotin', 'Vitamin B6 and folate', 'Riboflavin and vitamin B12'],
        answer: 0,
        explain: 'Propionyl-CoA carboxylase is a biotin enzyme (like pyruvate carboxylase and acetyl-CoA carboxylase); methylmalonyl-CoA mutase is one of the two human B12 enzymes.' },
      { prompt: 'Which amino acids feed into succinyl-CoA by this road?',
        choices: ['Alanine, serine, glycine', 'Valine, isoleucine, methionine, threonine', 'Leucine, lysine', 'Phenylalanine, tyrosine'],
        answer: 1,
        explain: 'Valine, isoleucine, methionine and threonine (and odd-chain fatty acids, and cholesterol side chains) all pass through propionyl-CoA. Leucine and lysine are purely ketogenic.' }
    ]
  },
  {
    id: 'm10-nitrogen',
    title: 'Nitrogen Leaves the Kingdom',
    type: 'delivery',
    guidance: 'hint',
    start: 'glutamate',
    target: 'aspartate',
    unlockAfter: 'm9-odd-chain',
    description: 'Glutamate to aspartate: give up the amino group at alpha-ketoglutarate, ride the wheel to oxaloacetate, and take it on again. Transamination both ways.',
    intro: 'An amino group needs to reach the urea cycle. It arrives on glutamate at the ferry. Hand the carbon skeleton to the wheel as alpha-ketoglutarate, follow the cycle round to oxaloacetate, and let aspartate aminotransferase load the nitrogen back on. Aspartate then carries it out through the harbour toward the urea cycle.',
    questions: [
      { prompt: 'Which cofactor do all aminotransferases (ALT, AST) require?',
        choices: ['Thiamine pyrophosphate', 'Pyridoxal phosphate (vitamin B6)', 'Biotin', 'Tetrahydrofolate'],
        answer: 1,
        explain: 'PLP, from vitamin B6. Isoniazid depletes it; B6 deficiency lowers transaminase activity (and causes sideroblastic anaemia via ALA synthase).' },
      { prompt: 'Which nitrogen of urea comes from aspartate?',
        choices: ['Neither: both come from ammonia', 'The second one, added at argininosuccinate synthetase', 'The first one, via carbamoyl phosphate', 'Both of them'],
        answer: 1,
        explain: 'The first nitrogen enters as carbamoyl phosphate (from free ammonia, CPS-I). The second is delivered by aspartate when it condenses with citrulline. Fumarate is released back to the TCA cycle.' }
    ]
  },
  {
    id: 'c3-arsenic',
    title: 'Clinical Mystery: Garlic on the Breath',
    type: 'clinical',
    deficiency: 'arsenic',
    start: 'pyruvate',
    unlockAfter: 'm7-wheel',
    description: 'A farm worker with vomiting, rice-water diarrhoea, a garlic smell and a lactic acidosis. Two roads into the kingdom have been poisoned at once.',
    intro: 'A 41-year-old agricultural worker arrives with hours of vomiting, profuse watery diarrhoea and abdominal pain. His breath smells of garlic, his blood pressure is low, the ECG shows a long QT and the lactate is 9 mmol/L. The pesticide he was decanting contained arsenic. Start at Pyruvate Junction, follow the pyruvate dehydrogenase road over the cliff and find out why the furnace is cold.',
    checkpoints: [
      {
        at: 'acetylcoa', title: 'The furnace is cold', crossBarrier: true,
        text: 'The pyruvate dehydrogenase road is barricaded; jump it to reach the furnace. Nothing is being burned here: no pyruvate gets through, and the pyruvate piling up behind the barricade is being pushed to lactate and alanine instead. The barrier sign reads: lipoic acid bound by arsenite.',
        question: { prompt: 'Arsenite inactivates pyruvate dehydrogenase by binding which cofactor?',
          choices: ['Thiamine pyrophosphate', 'Lipoic acid', 'FAD', 'Coenzyme A'], answer: 1,
          explain: 'Arsenite bridges the two thiols of reduced lipoic acid, the swinging arm of the E2 subunit. Dimercaprol (BAL) works by offering competing thiols.' }
      },
      {
        at: 'akg', title: 'The wheel still half turns',
        text: 'Nothing came through the furnace, yet the wheel turns this far. In the patient it is primed from the other side, pyruvate carboxylase to oxaloacetate, and citrate synthase, aconitase and isocitrate dehydrogenase all still run. So the wheel turns as far as alpha-ketoglutarate, and here it stops. Look at the sign on the road ahead.',
        question: { prompt: 'Which second enzyme does arsenite poison, for the same reason as PDH?',
          choices: ['Succinate dehydrogenase', 'Alpha-ketoglutarate dehydrogenase', 'Malate dehydrogenase', 'Citrate synthase'], answer: 1,
          explain: 'Alpha-ketoglutarate dehydrogenase is built like PDH: E1 with TPP, E2 with lipoic acid, E3 with FAD. Both lipoic-acid enzymes stop. Thiamine deficiency hits the same pair (plus transketolase).' }
      },
      {
        at: 'succinylcoa', title: 'Nothing arrives at the forge', crossBarrier: true,
        text: 'Over the second barricade, the forge is idle. Succinyl-CoA, GTP and the second CO2 are not being made; the alpha-ketoglutarate backed up behind you leaks away as glutamate. Aerobic ATP production has collapsed in every tissue, and pyruvate is pouring into lactate back at the junction.',
        question: { prompt: 'What explains the raised anion-gap acidosis in this patient?',
          choices: ['Ketoacids from unrestrained fatty acid oxidation', 'Lactate, because pyruvate cannot be oxidised and tissues rely on anaerobic glycolysis', 'Methylmalonic acid', 'Loss of bicarbonate in the diarrhoea'], answer: 1,
          explain: 'With PDH and alpha-KGDH blocked, ATP must come from glycolysis, which needs NAD+ regenerated by lactate dehydrogenase. Lactate rises. (The diarrhoea causes a normal-gap acidosis on top.)' }
      }
    ]
  },
  {
    id: 'c4-b12',
    title: 'Clinical Mystery: Numb Feet and a Big Red Cell',
    type: 'clinical',
    deficiency: 'b12',
    start: 'propionylcoa',
    unlockAfter: 'c3-arsenic',
    description: 'A 68-year-old with fatigue, numb feet, an unsteady walk and an MCV of 118. Follow the propionyl-CoA road into the roundabout and find the road that is closed.',
    intro: 'A 68-year-old woman has months of fatigue, pins and needles in both feet and an unsteady gait in the dark. Haemoglobin 8.9, MCV 118, hypersegmented neutrophils on the film, anti-intrinsic-factor antibodies positive. Start at the propionyl-CoA silo outside the walls and follow its road toward the forge.',
    checkpoints: [
      {
        at: 'methylmalonylcoa', title: 'Carboxylated, then stuck',
        text: 'Propionyl-CoA carboxylase is working: biotin is fine, and propionyl-CoA is being carboxylated to methylmalonyl-CoA. But the road ahead to the forge is barricaded and methylmalonyl-CoA is piling up here. The mutase has no adenosylcobalamin.',
        question: { prompt: 'Which TWO human enzymes depend on vitamin B12?',
          choices: ['Methylmalonyl-CoA mutase and methionine synthase', 'Pyruvate carboxylase and propionyl-CoA carboxylase', 'Transketolase and pyruvate dehydrogenase', 'ALA synthase and AST'], answer: 0,
          explain: 'Methylmalonyl-CoA mutase (adenosylcobalamin) and methionine synthase (methylcobalamin). The second explains the megaloblastic anaemia and the folate trap; the first explains the raised methylmalonic acid and much of the neurological damage.' }
      },
      {
        at: 'succinylcoa', title: 'The forge runs on other fuel', crossBarrier: true,
        text: 'Jump the barricade into the forge. No succinyl-CoA arrives from methylmalonyl-CoA; what is here came round the wheel from alpha-ketoglutarate. Behind you the backed-up methylmalonyl-CoA is being hydrolysed to methylmalonic acid, which rises in blood and urine, and abnormal odd-chain fatty acids are being built into myelin.',
        question: { prompt: 'Which pair of laboratory results distinguishes B12 deficiency from folate deficiency?',
          choices: ['Homocysteine raised in both; methylmalonic acid raised only in B12 deficiency', 'Methylmalonic acid raised in both; homocysteine raised only in folate deficiency', 'Neither is raised in folate deficiency', 'Both are raised only in folate deficiency'], answer: 0,
          explain: 'Both deficiencies trap methionine synthase, so homocysteine rises in both. Only B12 deficiency blocks the mutase, so methylmalonic acid is the discriminating test.' }
      },
      {
        at: 'succinate', title: 'The wheel turns regardless',
        text: 'Succinyl-CoA synthetase still works on the succinyl-CoA that arrives from the other side of the wheel. Energy metabolism is largely intact; the harm is in what accumulates and in the marrow and nerves, not in the cycle itself.',
        question: { prompt: 'Why must B12 deficiency be excluded before treating a macrocytic anaemia with folate?',
          choices: ['Folate is toxic in B12 deficiency', 'Folate corrects the anaemia but lets the neurological damage of B12 deficiency progress', 'Folate blocks methylmalonyl-CoA mutase', 'Folate cannot be absorbed without intrinsic factor'], answer: 1,
          explain: 'Folate bypasses the methionine-synthase block enough to fix the blood picture, masking the deficiency while subacute combined degeneration of the cord continues. Check B12 first.' }
      }
    ]
  },

  // ---- Clinical mysteries: the cliff and the furnace ----------------------------------------
  {
    id: 'c13-pdhdef',
    title: 'Clinical Mystery: Lactic Acid From Birth',
    type: 'clinical',
    deficiency: 'pdhdef',
    start: 'pyruvate',
    unlockAfter: 'c4-b12',
    description: 'A floppy infant with a persistent lactic acidosis that gets worse with every feed, developmental delay and basal ganglia changes on MRI. The lactate to pyruvate ratio is normal. Start at Pyruvate Junction.',
    intro: 'A 9-month-old boy has been hypotonic and slow to develop since birth; his lactate runs at 6 to 8 mmol/L and climbs after carbohydrate feeds. MRI shows symmetrical changes in the basal ganglia and brainstem. Lactate and pyruvate are both high but their ratio is normal, and serum alanine is raised. Start at Pyruvate Junction and see where the pyruvate is going instead of into the mitochondrion.',
    checkpoints: [
      {
        at: 'lactate', title: 'Overflow to the cave',
        text: 'The road over the cliff to the furnace is barricaded, so pyruvate takes the only exits it has: to lactate here, and to alanine next door. Because the block is at pyruvate itself, lactate and pyruvate rise together and their ratio stays normal. (A respiratory-chain defect would raise NADH and push the ratio above 25.)',
        question: { prompt: 'A normal lactate to pyruvate ratio with both raised points to a defect in which enzyme?',
          choices: ['Complex I of the respiratory chain', 'Pyruvate dehydrogenase (or pyruvate carboxylase)', 'Lactate dehydrogenase', 'Cytochrome c oxidase'], answer: 1,
          explain: 'The ratio reflects the cytosolic NADH/NAD+ state. A block at PDH leaves it normal; respiratory-chain defects raise NADH and the ratio. It is the first branch point in working up a congenital lactic acidosis.' }
      },
      {
        at: 'alanine', title: 'The other exit',
        text: 'At the alanine ferry the surplus pyruvate is being transaminated and shipped out. High serum alanine is the other laboratory clue. Nothing here is harmful in itself; the harm is what is not happening over the cliff.',
        question: { prompt: 'What is the usual genetics of pyruvate dehydrogenase deficiency?',
          choices: ['Autosomal recessive E2 mutations', 'X-linked mutations of the E1-alpha subunit (PDHA1), symptomatic in both sexes', 'Mitochondrial DNA deletions', 'Autosomal dominant'], answer: 1,
          explain: 'PDHA1 on the X chromosome encodes E1-alpha. Boys are affected; heterozygous girls are often affected too because of skewed X-inactivation in the brain. Recessive E2, E3 and PDH-phosphatase defects are rarer.' }
      },
      {
        at: 'acetylcoa', title: 'A furnace with no pyruvate', crossBarrier: true,
        text: 'Jump the barricade to the furnace. Nothing arrives from glucose. The brain, which lives on glucose, is starved of aerobic ATP, which is why the basal ganglia and brainstem suffer (Leigh syndrome). But acetyl-CoA can arrive by other roads: fatty acids and ketone bodies. That is the treatment.',
        question: { prompt: 'Which diet is used, and which amino acids are the purely ketogenic ones it relies on?',
          choices: ['High-carbohydrate diet; alanine and glutamine', 'Ketogenic diet (high fat); leucine and lysine', 'Low-protein diet; valine and isoleucine', 'High-fructose diet; glycine and serine'], answer: 1,
          explain: 'A ketogenic diet supplies acetyl-CoA without passing through PDH. Leucine and lysine are the only purely ketogenic amino acids. Thiamine, lipoic acid and dichloroacetate (which inhibits PDH kinase, keeping the residual enzyme active) are added.' }
      }
    ]
  },
  {
    id: 'c14-thiamine',
    title: 'Clinical Mystery: Dextrose Before Thiamine',
    type: 'clinical',
    deficiency: 'thiamine',
    start: 'r5p',
    unlockAfter: 'c13-pdhdef',
    description: 'A 52-year-old who drinks heavily, admitted confused and unsteady; after a bag of dextrose his eyes will not move properly. Three roads on two worlds share one missing cofactor. Start at the observatory.',
    intro: 'A 52-year-old man with a long history of heavy drinking is brought in confused, staggering and vomiting. He is given intravenous dextrose. An hour later he has nystagmus and cannot abduct either eye, and his ataxia is worse. Thiamine is started at once. Thiamine pyrophosphate is the cofactor of three enzymes on this map. Start at the observatory in the gardens, where the first of them is.',
    checkpoints: [
      {
        at: 'gap', title: 'The transketolase road',
        text: 'The road from ribose-5-phosphate down to GAP, transketolase, is barricaded: it needs thiamine pyrophosphate. The gardens still get ribose by the oxidative branch, so this block is the least harmful of the three, but it gives us the diagnostic test: red-cell transketolase activity, and how much it rises when TPP is added in the tube.',
        question: { prompt: 'Which laboratory test confirms thiamine deficiency?',
          choices: ['Serum pyruvate dehydrogenase level', 'Red-cell transketolase activity, with its increase on adding thiamine pyrophosphate', 'Urinary methylmalonic acid', 'Serum lactate alone'], answer: 1,
          explain: 'Erythrocyte transketolase activity is low and rises by more than 25% when TPP is added in vitro. But never wait for it: give thiamine first.' }
      },
      {
        at: 'acetylcoa', title: 'The furnace, again', crossBarrier: true,
        text: 'Walk down the valley and jump the barricade on the pyruvate dehydrogenase road. E1 of the complex uses TPP to decarboxylate pyruvate; without it the furnace is cold and pyruvate goes to lactate. The dextrose made this worse: a glucose load drives pyruvate at the blocked road and consumes the last of the thiamine.',
        question: { prompt: 'Why must thiamine be given before (or with) glucose in a malnourished or alcohol-dependent patient?',
          choices: ['Glucose inactivates thiamine chemically', 'A glucose load consumes the remaining thiamine at pyruvate dehydrogenase and can precipitate Wernicke encephalopathy', 'Thiamine is needed to absorb glucose from the gut', 'Glucose causes refeeding hypophosphataemia, which blocks thiamine uptake'], answer: 1,
          explain: 'Metabolising a sudden glucose load needs TPP at PDH (and at the other dehydrogenases). In a depleted patient it tips the brain into acute energy failure: the mammillary bodies, periaqueductal grey and thalamus suffer. Thiamine first, then dextrose.' }
      },
      {
        at: 'succinylcoa', title: 'The wheel stops at the station', crossBarrier: true,
        text: 'Over the cliff the castle still makes citrate from whatever acetyl-CoA fat supplies, and the wheel turns as far as alpha-ketoglutarate. Its dehydrogenase is built like PDH and needs the same TPP, so jump the third barricade: the forge is idle, no succinyl-CoA, no GTP. Brain and heart, which cannot afford a stalled wheel, are the organs of beriberi.',
        question: { prompt: 'Which triad defines Wernicke encephalopathy?',
          choices: ['Confusion, ophthalmoplegia (or nystagmus), ataxia', 'Dementia, incontinence, gait apraxia', 'Confabulation, amnesia, neuropathy', 'Oedema, high-output heart failure, neuropathy'], answer: 0,
          explain: 'Wernicke: confusion, ocular signs, ataxia; reversible with thiamine. Korsakoff follows if untreated: amnesia with confabulation, largely permanent. Dry beriberi is the neuropathy; wet beriberi the high-output heart failure.' }
      }
    ]
  },
  {
    id: 'c15-b6',
    title: 'Clinical Mystery: Numb Feet on Isoniazid',
    type: 'clinical',
    deficiency: 'b6',
    start: 'pyruvate',
    unlockAfter: 'c14-thiamine',
    description: 'A 34-year-old on isoniazid for latent tuberculosis with burning feet, a seizure and a microcytic anaemia with ring sideroblasts. The transamination roads on both sides of the cliff are closed. Start at Pyruvate Junction.',
    intro: 'A 34-year-old woman, four months into isoniazid for latent tuberculosis, has burning, numb feet and had a brief seizure yesterday. Her haemoglobin is 9.4 with a low MCV, a high serum iron, and ring sideroblasts in the marrow. Nobody gave her pyridoxine. Pyridoxal phosphate is the cofactor of every transaminase. Start at Pyruvate Junction and walk the nitrogen roads.',
    checkpoints: [
      {
        at: 'alanine', title: 'The ferry is idle', crossBarrier: true,
        text: 'The alanine aminotransferase road is barricaded. Jump it: no amino group can be put on pyruvate or taken off alanine. ALT, like every transaminase, works by shuttling the amino group through pyridoxal phosphate; isoniazid binds PLP as a hydrazone and the kidney throws the complex away.',
        question: { prompt: 'How does isoniazid cause pyridoxine deficiency?',
          choices: ['It blocks absorption of vitamin B6 in the gut', 'It forms a hydrazone with pyridoxal phosphate, inactivating it and increasing its excretion', 'It induces hepatic breakdown of B6', 'It competes with B6 for the transaminase active site'], answer: 1,
          explain: 'Isoniazid is a hydrazide. It condenses with the aldehyde of pyridoxal phosphate; the product is inactive and excreted. Slow acetylators, who keep isoniazid longer, are most affected. Pyridoxine is given with isoniazid to prevent this.' }
      },
      {
        at: 'aspartate', title: 'The harbour with no cargo', crossBarrier: true,
        text: 'Cross back over the barricade, climb over the cliff to oxaloacetate and jump the second barricade to the harbour. The AST road is closed for the same reason. Less aspartate for the urea cycle, less nitrogen moved anywhere. In the marrow the same cofactor is missing from ALA synthase, the first enzyme of haem synthesis: iron keeps arriving but cannot be put into haem, and piles up in the mitochondria of red-cell precursors.',
        question: { prompt: 'What is the marrow finding of pyridoxine deficiency, and why?',
          choices: ['Megaloblasts, because DNA synthesis fails', 'Ring sideroblasts, because ALA synthase (PLP-dependent) cannot start haem synthesis and iron accumulates in mitochondria', 'Hypersegmented neutrophils', 'Aplasia'], answer: 1,
          explain: 'Sideroblastic anaemia: microcytic and hypochromic with a high serum iron and ferritin, and iron-laden mitochondria ringing the nucleus of erythroblasts. Also seen with lead and alcohol, and in X-linked ALAS2 mutations. It responds to pyridoxine.' }
      },
      {
        at: 'glutamate', title: 'Too much glutamate, too little GABA', crossBarrier: true,
        text: 'Back over the barricade, round the wheel to alpha-ketoglutarate and out to the glutamate ferry. Glutamate dehydrogenase does not need PLP, so this road is open and glutamate is plentiful. But glutamate decarboxylase, which turns glutamate into GABA in the brain, does need it. Less inhibitory transmitter, more excitation: the seizure.',
        question: { prompt: 'Which enzyme deficiency explains the seizure?',
          choices: ['Glutamate dehydrogenase', 'Glutamate decarboxylase, which makes GABA and needs pyridoxal phosphate', 'Glutamine synthetase', 'Tyrosine hydroxylase'], answer: 1,
          explain: 'GABA is made from glutamate by glutamate decarboxylase, a PLP enzyme. Pyridoxine deficiency therefore lowers GABA and provokes seizures; pyridoxine-dependent epilepsy in neonates is the inherited version, and isoniazid overdose is treated with large doses of pyridoxine.' }
      }
    ]
  },
  {
    id: 'c16-alcohol',
    title: 'Clinical Mystery: Found Confused After the Binge',
    type: 'clinical',
    deficiency: 'alcohol',
    start: 'pyruvate',
    unlockAfter: 'c15-b6',
    description: 'A 45-year-old who drank for two days and ate nothing, found confused with a glucose of 2.1 and a lactate of 6. No enzyme is missing; a flood of NADH has tilted the roads. Start at Pyruvate Junction.',
    intro: 'A 45-year-old man drank spirits for two days without eating and was found confused and sweaty at home. Glucose 2.1 mmol/L, lactate 6, mild ketosis, uric acid raised. He is not merely drunk: his liver, out of glycogen, is trying to make glucose and cannot. Alcohol dehydrogenase and aldehyde dehydrogenase have flooded the hepatocyte with NADH. Start at Pyruvate Junction and see which way the reversible roads are being pushed.',
    checkpoints: [
      {
        at: 'lactate', title: 'Everything runs downhill',
        text: 'With NADH high, lactate dehydrogenase runs hard toward lactate: pyruvate that should feed gluconeogenesis is converted to lactate instead. That is the lactic acidosis, and the lactate competes with urate for renal excretion, hence the high uric acid and the gout of heavy drinkers.',
        question: { prompt: 'What single change in the hepatocyte explains the hypoglycaemia, the lactic acidosis and the fatty liver of alcohol?',
          choices: ['Depletion of thiamine', 'A raised NADH/NAD+ ratio from alcohol dehydrogenase and aldehyde dehydrogenase', 'Inhibition of glucokinase by ethanol', 'Loss of glycogen synthase'], answer: 1,
          explain: 'Both steps of ethanol oxidation reduce NAD+ to NADH. The excess NADH drives every NAD-linked dehydrogenase backwards: pyruvate to lactate, oxaloacetate to malate, DHAP to glycerol-3-phosphate, and it inhibits beta-oxidation and the TCA cycle.' }
      },
      {
        at: 'oaa', title: 'The bridge is out', crossBarrier: true,
        text: 'Jump the barricade on the pyruvate carboxylase road and cross the cliff to oxaloacetate. The road here is marked closed not because the enzyme is missing but because it has no pyruvate to work on. And at the other barricade, malate dehydrogenase is running backwards: oxaloacetate is being turned into malate. With no oxaloacetate, PEPCK has nothing to make PEP from and gluconeogenesis from lactate and alanine is dead.',
        question: { prompt: 'Why does alcohol cause hypoglycaemia only in a fasted patient?',
          choices: ['Alcohol is only absorbed on an empty stomach', 'Fed, the liver still has glycogen, which does not need NAD+ to release glucose; fasted, it depends on gluconeogenesis, which the NADH excess blocks', 'Insulin is suppressed by food', 'Alcohol inhibits glycogen synthase'], answer: 1,
          explain: 'Glycogenolysis is unaffected by the redox state, so a fed drinker keeps a normal glucose. After 12 to 24 hours without food the liver must make glucose from lactate, alanine and glycerol, and every one of those routes needs an oxidised NAD-linked step that the NADH flood has reversed.' }
      },
      {
        at: 'dhap', title: 'Sidetrack to fat',
        text: 'Walk back out of the kingdom through PEPCK and up the valley to the DHAP crystal. Here the NADH excess pushes DHAP to glycerol-3-phosphate (a road off this map). Meanwhile fatty acids cannot be oxidised (that needs NAD+ too) and acetyl-CoA from ethanol goes to ketones and new fat. Glycerol-3-phosphate plus fatty acids is triglyceride: the fatty liver.',
        question: { prompt: 'Which drug blocks alcohol dehydrogenase and is used in methanol and ethylene glycol poisoning?',
          choices: ['Disulfiram', 'Fomepizole', 'Naltrexone', 'Acamprosate'], answer: 1,
          explain: 'Fomepizole (or ethanol itself) inhibits alcohol dehydrogenase so that methanol is not turned into formic acid, nor ethylene glycol into oxalate. Disulfiram blocks the next enzyme, aldehyde dehydrogenase, so acetaldehyde accumulates: the flushing, nausea and hypotension of the disulfiram reaction.' }
      }
    ]
  },
  {
    id: 'c17-biotin',
    title: 'Clinical Mystery: Rash, Hair Loss and Acid',
    type: 'clinical',
    deficiency: 'biotin',
    start: 'propionylcoa',
    unlockAfter: 'c16-alcohol',
    description: 'A 4-month-old with seizures, hypotonia, a scaly rash round the mouth and eyes, thinning hair, lactic acidosis and an organic aciduria. Two carboxylase roads, one on each side of the cliff, are closed at once. Start at the propionyl-CoA silo.',
    intro: 'A 4-month-old girl has had two seizures and is floppy. She has a red, scaly rash around her mouth, nose and eyes, her hair is falling out, and she breathes fast: lactate 8, ketones high, ammonia mildly raised, with propionic and 3-methylcrotonyl acids in the urine. Every carboxylase in her body is short of its cofactor. Start at the silo outside the walls and follow propionyl-CoA.',
    checkpoints: [
      {
        at: 'methylmalonylcoa', title: 'The first carboxylase is down', crossBarrier: true,
        text: 'Propionyl-CoA carboxylase is barricaded; jump it. Nothing is being carboxylated: biotin, the carbon-dioxide carrier, is missing. Propionyl-CoA backs up into propionic acid and methylcitrate. The enzyme is intact in this child; it is biotinidase that is missing, the enzyme that recycles biotin from biocytin when carboxylases are turned over, so the vitamin slowly ran out after birth.',
        question: { prompt: 'Which enzymes need biotin?',
          choices: ['The transaminases (ALT, AST)', 'The carboxylases: pyruvate carboxylase, acetyl-CoA carboxylase, propionyl-CoA carboxylase, 3-methylcrotonyl-CoA carboxylase', 'The dehydrogenase complexes (PDH, alpha-KGDH)', 'Methylmalonyl-CoA mutase and methionine synthase'], answer: 1,
          explain: 'Biotin carries activated CO2 for the ATP-dependent carboxylases. The 3-methylcrotonylglycine in her urine comes from the leucine pathway\'s carboxylase; the propionic acid from this one.' }
      },
      {
        at: 'oaa', title: 'The second carboxylase is down',
        text: 'Round the wheel to oxaloacetate. Looking back over the cliff, the pyruvate carboxylase road is barricaded too. No new oxaloacetate: the wheel cannot be topped up (anaplerosis) and gluconeogenesis cannot start, so she becomes hypoglycaemic when she fasts and pyruvate spills into lactate. Acetyl-CoA carboxylase, off this map, is the third casualty, so she cannot make fatty acids either, which is part of the skin and hair story.',
        question: { prompt: 'Why is there a lactic acidosis?',
          choices: ['Pyruvate dehydrogenase is inhibited by biotin deficiency', 'Pyruvate cannot be carboxylated to oxaloacetate, so it is diverted to lactate and the cycle is starved of oxaloacetate', 'Biotin is needed by lactate dehydrogenase', 'The rash causes tissue hypoxia'], answer: 1,
          explain: 'Pyruvate carboxylase is the anaplerotic enzyme. Without it pyruvate has fewer exits and more goes to lactate; with less oxaloacetate the cycle burns acetyl-CoA less well and ketones rise too.' }
      },
      {
        at: 'pyruvate', title: 'Back at the junction',
        text: 'Walk out through PEPCK and pyruvate kinase to the junction. Here the pile of pyruvate at the foot of the closed carboxylase road is the last piece of the picture. The treatment is almost absurdly simple: oral biotin, and the child recovers within days. Newborn screening finds most cases first.',
        question: { prompt: 'A bodybuilder who eats a dozen raw eggs a day develops the same rash and hair loss. Why?',
          choices: ['Cholesterol blocks biotin uptake', 'Avidin in raw egg white binds biotin tightly and prevents its absorption', 'Raw egg contains a biotinidase inhibitor', 'The protein load uses up biotin'], answer: 1,
          explain: 'Avidin, a glycoprotein of raw egg white, binds biotin almost irreversibly. Cooking denatures it. The same acquired deficiency is seen with long parenteral nutrition lacking biotin.' }
      }
    ]
  },

  // ---- Clinical mysteries: the organic acidaemias and the wheel -------------------------
  {
    id: 'c18-propionic',
    title: 'Clinical Mystery: The Newborn Who Stopped Feeding',
    type: 'clinical',
    deficiency: 'propionic',
    start: 'propionylcoa',
    unlockAfter: 'c17-biotin',
    description: 'A 3-day-old, well at birth, now vomiting and drifting into coma with a high anion gap, ketones, an ammonia of 400 and a low neutrophil count. Biotin is normal. Start at the propionyl-CoA silo.',
    intro: 'A 3-day-old boy fed well for a day, then began to vomit and is now floppy and barely rousable. pH 7.12 with a raised anion gap, ketones large, ammonia 400 micromol/L, glucose low, neutrophils and platelets low. Urine shows 3-hydroxypropionate and methylcitrate, and no methylmalonic acid. Serum biotin is normal. The propionyl-CoA silo is where every feed of protein ends up. Start there.',
    checkpoints: [
      {
        at: 'methylmalonylcoa', title: 'The carboxylase itself is missing', crossBarrier: true,
        text: 'Propionyl-CoA carboxylase is barricaded; jump it to the empty warehouse. This time the enzyme protein is defective (PCCA or PCCB), so biotin cannot help. Propionyl-CoA from the first protein feeds has nowhere to go: it becomes propionic acid, is shunted to 3-hydroxypropionate, and condenses with oxaloacetate to methylcitrate.',
        question: { prompt: 'Why is the ammonia high in propionic acidaemia?',
          choices: ['The urea cycle enzymes are also deficient', 'Propionyl-CoA inhibits N-acetylglutamate synthase, so carbamoyl phosphate synthetase I is not activated', 'Ammonia is a breakdown product of propionate', 'The liver is damaged by acidosis'], answer: 1,
          explain: 'Carbamoyl phosphate synthetase I needs N-acetylglutamate as an obligatory activator. Propionyl-CoA (and other acyl-CoAs) inhibit N-acetylglutamate synthase, so the urea cycle slows. Carglumic acid, an N-acetylglutamate analogue, is used to treat it.' }
      },
      {
        at: 'succinylcoa', title: 'The forge runs on glucose',
        text: 'The forge still works on succinyl-CoA that comes round the wheel from alpha-ketoglutarate; glucose-derived energy is intact. The trouble is what accumulates: propionyl-CoA sequesters coenzyme A, inhibits the urea cycle, and the propionic and methylcitric acids drive the ketoacidosis and depress the marrow.',
        question: { prompt: 'Which dietary precursors must be restricted?',
          choices: ['Leucine and lysine', 'Valine, odd-chain fatty acids, methionine, isoleucine, threonine', 'Phenylalanine and tyrosine', 'Galactose and fructose'], answer: 1,
          explain: 'VOMIT: valine, odd-chain fatty acids, methionine, isoleucine and threonine (plus the cholesterol side chain) all end as propionyl-CoA. A low-protein diet with a special formula, carnitine to excrete propionylcarnitine, and avoidance of fasting.' }
      },
      {
        at: 'citrate', title: 'Methylcitrate at the castle',
        text: 'At the castle, citrate synthase is not fussy: given propionyl-CoA instead of acetyl-CoA it makes methylcitrate, the marker acid in the urine, which also inhibits the wheel. Two conditions give this picture; the urine tells them apart.',
        question: { prompt: 'The same neonatal picture with methylmalonic acid in the urine would be which diagnosis?',
          choices: ['Propionic acidaemia', 'Methylmalonic acidaemia (mutase deficiency)', 'Biotinidase deficiency', 'Maple syrup urine disease'], answer: 1,
          explain: 'Propionic acidaemia: propionate and methylcitrate, no methylmalonate. Methylmalonic acidaemia: all of those plus methylmalonic acid, since the block is one step later. Biotinidase deficiency adds lactic acid and the leucine metabolites and responds to biotin.' }
      }
    ]
  },
  {
    id: 'c19-mma',
    title: 'Clinical Mystery: Methylmalonic Acid, Normal B12',
    type: 'clinical',
    deficiency: 'mma',
    start: 'propionylcoa',
    unlockAfter: 'c18-propionic',
    description: 'A 5-day-old with ketoacidosis, hyperammonaemia and a large peak of methylmalonic acid in the urine, but a normal B12 and no anaemia. Start at the propionyl-CoA silo and find the road the mutase cannot open.',
    intro: 'A 5-day-old girl is encephalopathic with a raised anion gap, ketones, ammonia 350 micromol/L and pancytopenia. Urine organic acids show a huge methylmalonic acid peak with methylcitrate. Serum B12 is normal, homocysteine normal, the blood film unremarkable. This is the same road the pernicious anaemia case closed, but the enzyme itself is missing. Start at the silo outside the walls.',
    checkpoints: [
      {
        at: 'methylmalonylcoa', title: 'Carboxylated, then stuck',
        text: 'Propionyl-CoA carboxylase works and methylmalonyl-CoA is heaped up at the warehouse; the mutase road to the forge is barricaded. The surplus is hydrolysed to methylmalonic acid, and since the warehouse is full, propionyl-CoA backs up behind it as well, so everything seen in propionic acidaemia happens here too, plus the methylmalonate.',
        question: { prompt: 'Which finding distinguishes inherited methylmalonic acidaemia from vitamin B12 deficiency?',
          choices: ['Methylmalonic acid is normal in B12 deficiency', 'Normal serum B12 and normal homocysteine, with no megaloblastic anaemia', 'Hyperammonaemia only occurs in B12 deficiency', 'Neurological signs only occur in B12 deficiency'], answer: 1,
          explain: 'B12 deficiency disables both B12 enzymes, so homocysteine rises and the anaemia is megaloblastic. A mutase defect spares methionine synthase: homocysteine and B12 are normal and there is no megaloblastosis. (Cobalamin-processing defects such as cblC raise both.)' }
      },
      {
        at: 'succinylcoa', title: 'The forge, by the other road', crossBarrier: true,
        text: 'Jump the barricade into the forge. Succinyl-CoA still arrives round the wheel from alpha-ketoglutarate, so energy metabolism is intact; the disease is the acid load and the coenzyme A sequestered behind you. Some patients have a mutase that is merely starved of adenosylcobalamin (cblA, cblB defects) and respond to hydroxocobalamin injections; a dead enzyme (mut0) does not.',
        question: { prompt: 'Why might a patient with methylmalonic acidaemia improve on pharmacological hydroxocobalamin despite a normal B12 level?',
          choices: ['Hydroxocobalamin chelates methylmalonic acid', 'The defect is in making adenosylcobalamin from B12 (cblA or cblB), and high doses push the residual pathway', 'Hydroxocobalamin activates propionyl-CoA carboxylase', 'It corrects the anaemia'], answer: 1,
          explain: 'The mutase needs adenosylcobalamin made inside the mitochondrion by the cblA and cblB proteins. Defects there respond to massive doses of hydroxocobalamin; a responsiveness trial is part of the work-up. Mutations in the mutase protein itself (mut0) do not respond.' }
      },
      {
        at: 'succinate', title: 'The wheel turns regardless',
        text: 'Succinyl-CoA synthetase works on whatever reaches it. The long-term damage of methylmalonic acidaemia is elsewhere: the kidney (tubulointerstitial nephritis, chronic kidney disease) and the basal ganglia (metabolic strokes of the globus pallidus during decompensation).',
        question: { prompt: 'What are the main long-term complications and treatments?',
          choices: ['Cardiomyopathy; treated with enzyme replacement', 'Chronic kidney disease and basal ganglia injury; low-protein diet, carnitine, hydroxocobalamin trial, liver or kidney transplant', 'Haemolysis; splenectomy', 'Cataracts; galactose-free diet'], answer: 1,
          explain: 'Restrict the VOMIT precursors, give carnitine, trial hydroxocobalamin, treat decompensations aggressively (glucose, stop protein, dialysis for ammonia). Liver transplantation supplies mutase; kidney transplantation treats the renal failure.' }
      }
    ]
  },
  {
    id: 'c20-otc',
    title: 'Clinical Mystery: Ammonia Drains the Wheel',
    type: 'clinical',
    deficiency: 'otc',
    start: 'glutamate',
    unlockAfter: 'c19-mma',
    description: 'A 2-day-old boy breathing fast, vomiting and slipping into coma with an ammonia of 900, no acidosis, orotic acid in the urine. The urea cycle is off this map; what it does to the wheel is not. Start at the glutamate ferry.',
    intro: 'A 2-day-old boy, the second son in a family where an uncle died in infancy, is vomiting, breathing fast and deeply, and is now comatose. Ammonia 900 micromol/L, pH 7.52 (respiratory alkalosis), glucose and lactate normal, urine orotic acid very high, plasma citrulline low. Ornithine transcarbamylase is missing. No road on this map is closed, yet the cycle is grinding to a halt. Start at the glutamate ferry.',
    checkpoints: [
      {
        at: 'akg', title: 'The station is being emptied',
        text: 'Follow the ferry road to alpha-ketoglutarate station. Nothing is barricaded; the plaza is simply being drained. Ammonia that cannot become urea is mopped up by glutamate dehydrogenase (alpha-ketoglutarate to glutamate) and then by glutamine synthetase (glutamate to glutamine). Every molecule of ammonia removed takes an alpha-ketoglutarate out of the wheel.',
        question: { prompt: 'How does hyperammonaemia damage the brain?',
          choices: ['Ammonia is directly cytotoxic to neurons', 'Ammonia depletes alpha-ketoglutarate, stalling the TCA cycle, while glutamine piles up in astrocytes and swells them: cerebral oedema', 'Ammonia precipitates in cerebral vessels', 'Ammonia blocks the sodium pump'], answer: 1,
          explain: 'Astrocytes trap ammonia as glutamine; the osmotic load swells them, and the drain on alpha-ketoglutarate starves the cycle of its intermediate. Cerebral oedema and energy failure are the result. Respiratory alkalosis is the clue: ammonia stimulates the respiratory centre.' }
      },
      {
        at: 'aspartate', title: 'The harbour, with carbamoyl phosphate going astray',
        text: 'Round the wheel to oxaloacetate and out to the aspartate harbour. Aspartate still carries the second nitrogen into the urea cycle, but the cycle is stopped at its second step. Carbamoyl phosphate, made in the mitochondrion and unable to meet ornithine, leaks into the cytosol and enters pyrimidine synthesis instead: orotic acid spills into the urine.',
        question: { prompt: 'Which finding separates OTC deficiency from carbamoyl phosphate synthetase I deficiency?',
          choices: ['Hyperammonaemia only occurs in OTC deficiency', 'Orotic aciduria: present in OTC deficiency, absent in CPS-I deficiency', 'Citrulline is high in OTC deficiency', 'CPS-I deficiency is X-linked'], answer: 1,
          explain: 'In CPS-I deficiency no carbamoyl phosphate is made, so there is nothing to spill into orotic acid. In OTC deficiency carbamoyl phosphate accumulates and is diverted. Both have low citrulline. OTC is X-linked; CPS-I is recessive. Orotic aciduria from UMP synthase deficiency has megaloblastic anaemia and a normal ammonia.' }
      },
      {
        at: 'fumarate', title: 'Fumarate from the urea cycle',
        text: 'At the well, remember that the urea cycle normally gives fumarate back to the wheel at every turn (argininosuccinate lyase). In this baby that return is gone too. The treatment is to stop protein, give glucose and lipid for calories, and excrete nitrogen by other routes: sodium benzoate (as hippurate) and phenylbutyrate (as phenylacetylglutamine), with dialysis if the ammonia will not fall.',
        question: { prompt: 'How do sodium benzoate and sodium phenylbutyrate lower ammonia?',
          choices: ['They activate ornithine transcarbamylase', 'They conjugate glycine and glutamine respectively into compounds excreted in the urine, carrying nitrogen out', 'They inhibit glutaminase in the gut', 'They chelate ammonia directly'], answer: 1,
          explain: 'Benzoate plus glycine gives hippurate; phenylacetate (from phenylbutyrate) plus glutamine gives phenylacetylglutamine. Both are excreted, removing one or two nitrogens each. Lactulose and rifaximin are the equivalents for hepatic encephalopathy.' }
      }
    ]
  },
  {
    id: 'c21-sdh',
    title: 'Clinical Mystery: The Family With the Neck Lumps',
    type: 'clinical',
    deficiency: 'sdh',
    start: 'succinylcoa',
    unlockAfter: 'c20-otc',
    description: 'A 28-year-old with spells of headache, sweating and palpitations, a blood pressure of 190/110, raised metanephrines and a father who had a carotid body tumour. The power station of the kingdom has been switched off in a tumour. Start at the forge.',
    intro: 'A 28-year-old woman has spells of pounding headache, drenching sweats and palpitations; in clinic her blood pressure is 190/110. Plasma normetanephrine is high and a CT shows a mass beside the aorta. Her father had a carotid body tumour at 35. Genetic testing finds a germline SDHB mutation. In the tumour the second copy is lost, and the power station of the wheel is gone. Start at the forge and walk to it.',
    checkpoints: [
      {
        at: 'succinate', title: 'The power station is down',
        text: 'The road on from the turbine, succinate dehydrogenase, is barricaded. This enzyme is also Complex II of the respiratory chain. In the tumour cell succinate piles up to many times its normal level, and succinate is not inert: it looks like alpha-ketoglutarate to a whole family of enzymes and jams them.',
        question: { prompt: 'How does accumulated succinate promote tumour growth?',
          choices: ['It is converted to a DNA-alkylating agent', 'It inhibits the alpha-ketoglutarate-dependent prolyl hydroxylases, so HIF-1-alpha is stabilised in normoxia (pseudohypoxia) and drives VEGF and glycolysis', 'It activates the insulin receptor', 'It depletes the cell of FAD'], answer: 1,
          explain: 'Prolyl hydroxylases use alpha-ketoglutarate to mark HIF-1-alpha for destruction by VHL. Succinate (and fumarate, and 2-hydroxyglutarate) competitively inhibit them. HIF accumulates, angiogenesis and glycolysis are switched on, and the same inhibition of TET and histone demethylases hypermethylates the genome. Succinate is an oncometabolite.' }
      },
      {
        at: 'fumarate', title: 'The well, by the other road', crossBarrier: true,
        text: 'Jump the barricade to the well. Fumarate still arrives here from the other direction (the urea cycle, tyrosine breakdown, malate), so the far side of the wheel is not empty. Lose fumarase instead, and fumarate becomes the oncometabolite: hereditary leiomyomatosis and renal cell cancer.',
        question: { prompt: 'Germline loss of fumarate hydratase causes which syndrome?',
          choices: ['Von Hippel-Lindau disease', 'Hereditary leiomyomatosis and renal cell cancer (cutaneous and uterine leiomyomas, papillary type 2 renal cell carcinoma)', 'Multiple endocrine neoplasia type 2', 'Neurofibromatosis type 1'], answer: 1,
          explain: 'HLRCC. Fumarate accumulates, inhibits the same dioxygenases and also succinates cysteine residues on proteins (including KEAP1, activating NRF2). An aggressive papillary renal cell carcinoma is the dangerous tumour.' }
      },
      {
        at: 'isocitrate', title: 'Where the rate is set',
        text: 'Walk round through malate, oxaloacetate and the castle to the isocitrate wheel. The rate-limiting enzyme, isocitrate dehydrogenase, has its own cancer story: a point mutation does not kill it but gives it a new activity, reducing alpha-ketoglutarate to 2-hydroxyglutarate, the third oncometabolite.',
        question: { prompt: 'Mutant IDH1 or IDH2 in gliomas and acute myeloid leukaemia produces which oncometabolite?',
          choices: ['Succinate', 'Fumarate', 'D-2-hydroxyglutarate', 'Citrate'], answer: 2,
          explain: 'Neomorphic IDH1 (R132) and IDH2 (R140, R172) mutations convert alpha-ketoglutarate to D-2-hydroxyglutarate, which inhibits TET2 and histone demethylases and blocks differentiation. IDH-mutant gliomas have a better prognosis; IDH inhibitors (ivosidenib, enasidenib) treat IDH-mutant AML.' }
      }
    ]
  }
];

export function getMission(id) {
  return MISSIONS.find((m) => m.id === id);
}
