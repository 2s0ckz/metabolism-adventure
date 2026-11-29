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
        at: 'pyruvate', title: 'Quiet junction',
        text: 'Jump the barricade and look at the junction. Little pyruvate arrives here and little lactate is made; the PEP stays piled up behind you, where nothing can act on it. Note what is absent: no Heinz bodies, because NADPH (from the gardens) is fine.',
        question: { prompt: 'Where are the damaged red cells destroyed in pyruvate kinase deficiency?',
          choices: ['Inside blood vessels (intravascular)', 'In the spleen (extravascular)', 'In the kidney', 'In the bone marrow'],
          answer: 1,
          explain: 'Extravascular haemolysis in the spleen: splenomegaly, indirect hyperbilirubinaemia, pigment gallstones. Splenectomy can help.' }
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
        at: 'acetylcoa', title: 'The furnace is cold',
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
        at: 'succinylcoa', title: 'Nothing arrives at the forge',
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
        at: 'succinylcoa', title: 'The forge runs on other fuel',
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
  }
];

export function getMission(id) {
  return MISSIONS.find((m) => m.id === id);
}
