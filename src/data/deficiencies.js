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
  },

  // ---- Glycogen storage diseases ---------------------------------------------------
  {
    id: 'vongierke',
    name: 'Von Gierke disease (glycogen storage disease type I)',
    blocks: ['g6pase'],
    inheritance: 'Autosomal recessive. Glucose-6-phosphatase (type Ia) or its ER transporter (type Ib, which adds neutropenia). The most severe of the glycogen storage diseases.',
    mechanism: 'Glycogenolysis and gluconeogenesis both end at glucose-6-phosphate, and only glucose-6-phosphatase can turn that into free glucose for the blood. Without it the liver cannot raise blood glucose at all: glycogen is broken down normally, G6P piles up, and the overflow is pushed down glycolysis to lactate, into the pentose phosphate pathway toward uric acid, and into fat synthesis.',
    accumulates: ['g6p', 'glycogen', 'lactate'],
    reduced: ['glucose'],
    reducedProducts: ['blood glucose (fasting hypoglycaemia within hours)'],
    diversion: 'G6P goes everywhere except out: down the valley to pyruvate and lactate (lactic acidosis), east into the gardens (ribose, purines, uric acid: hyperuricaemia) and on to acetyl-CoA for triglycerides and VLDL (hyperlipidaemia, xanthomas). Glycogen keeps being made and never leaves, so the liver and kidneys swell.',
    triggers: ['Fasting of more than a few hours, in infancy from about 3 months as feeds space out', 'Fructose or galactose also enter at G6P and cannot leave: they are avoided', 'Intercurrent illness with poor intake'],
    findings: ['Severe fasting hypoglycaemia with seizures; lactic acidosis; hyperuricaemia; hyperlipidaemia', 'Hepatomegaly and nephromegaly, doll-like face, growth failure', 'No rise in glucose after glucagon, even just after a meal (compare GSD III, where the outer branches still release glucose)', 'Treatment: frequent feeds and uncooked cornstarch overnight; long term, hepatic adenomas and renal disease']
  },
  {
    id: 'mcardle',
    name: 'McArdle disease (glycogen storage disease type V)',
    blocks: ['gp'],
    inheritance: 'Autosomal recessive. Loss of the muscle isoform of glycogen phosphorylase (myophosphorylase, PYGM). The liver isoform is a different gene (Hers disease, GSD VI, is the mild liver counterpart).',
    mechanism: 'Skeletal muscle cannot break down its own glycogen. In the first minutes of hard exercise, before the circulation delivers glucose and fatty acids, muscle normally runs on glycogen; here that fuel is locked away, ATP falls, the fibre cramps and breaks down.',
    accumulates: ['glycogen'],
    reduced: ['g1p', 'g6p', 'lactate'],
    reducedProducts: ['ATP in the first minutes of intense exercise', 'lactate (no rise on the ischaemic forearm test)'],
    diversion: 'Nothing leaves the warehouse. The muscle is normal at rest and once blood-borne glucose and fatty acids arrive (the second wind). The liver is unaffected, so blood glucose is normal and there is no hypoglycaemia.',
    triggers: ['Intense or isometric exercise: sprinting, lifting, carrying', 'Statins and anaesthesia can tip the muscle into rhabdomyolysis'],
    findings: ['Exercise-induced cramps, fatigue and weakness from adolescence, easing after a few minutes (second wind)', 'Dark urine after exertion: myoglobinuria from rhabdomyolysis, with raised creatine kinase; risk of acute kidney injury', 'Ischaemic forearm exercise test: lactate stays flat while ammonia rises normally', 'Normal blood glucose, normal liver; sucrose before exercise or a steady warm-up helps']
  },
  {
    id: 'pompe',
    name: 'Pompe disease (glycogen storage disease type II)',
    blocks: [],
    inheritance: 'Autosomal recessive. Lysosomal acid alpha-1,4-glucosidase (acid maltase, GAA). A lysosomal storage disease that happens to store glycogen.',
    mechanism: 'A small share of glycogen is taken into lysosomes by autophagy and digested there by acid maltase. Without the enzyme, glycogen fills the lysosomes of heart, skeletal muscle and liver until the cells fail. The cytosolic enzymes of glycogen synthesis and breakdown, and gluconeogenesis, are all normal, so blood glucose is normal and no road on this map is closed.',
    accumulates: ['glycogen'],
    reduced: [],
    reducedProducts: ['nothing in the cytosolic pathway; the damage is structural, from lysosomes bloated with glycogen'],
    diversion: 'None. The warehouse district runs as usual. The glycogen that matters is in the lysosome, off the map, in heart and muscle.',
    triggers: ['None dietary: the course is set from birth in the infantile form', 'Late-onset forms present with limb-girdle weakness and respiratory failure in adults'],
    findings: ['Infantile: hypotonia (floppy baby), feeding difficulty, macroglossia, massive cardiomegaly with heart failure; death in the first two years untreated', 'Normal blood glucose, no hypoglycaemia, no lactic acidosis', 'Muscle biopsy: PAS-positive glycogen inside lysosomes (membrane-bound vacuoles)', 'Treatment: enzyme replacement with recombinant acid alpha-glucosidase (alglucosidase alfa)']
  },

  // ---- Fructose and galactose -----------------------------------------------------------
  {
    id: 'hfi',
    name: 'Hereditary fructose intolerance (aldolase B deficiency)',
    blocks: ['aldolase_b'],
    inheritance: 'Autosomal recessive. Aldolase B (ALDOB), the liver, kidney and intestinal isoform. Aldolase A of glycolysis is intact.',
    mechanism: 'Fructokinase keeps trapping dietary fructose as fructose-1-phosphate, but aldolase B cannot split it. F1P piles up and ties up the liver\'s phosphate: ATP cannot be regenerated, glycogen phosphorylase (which needs Pi) and gluconeogenesis (which needs ATP) stall, and the liver cannot put out glucose. Falling ATP also degrades AMP to uric acid.',
    accumulates: ['f1p'],
    reduced: ['dhap'],
    reducedProducts: ['free phosphate and ATP in the hepatocyte (trapped in F1P)', 'glucose output: glycogenolysis and gluconeogenesis both inhibited'],
    diversion: 'Fructose that escapes the liver spills into the urine as a reducing sugar. Nothing from fructose reaches the trioses, but the real damage is the phosphate trap, which shuts the warehouse and the uphill road.',
    triggers: ['Fructose, sucrose (table sugar, fruit, honey) and sorbitol; first on weaning from breast milk or lactose formula', 'Intravenous fructose or sorbitol', 'Older patients develop a lifelong aversion to sweets'],
    findings: ['Vomiting, sweating, lethargy and hypoglycaemia within an hour of fructose; jaundice, hepatomegaly, failure to thrive, proximal renal tubular dysfunction', 'Urine positive for reducing substances but negative on the glucose-oxidase dipstick (the sugar is fructose)', 'Hypophosphataemia and hyperuricaemia during attacks', 'Treatment: strict exclusion of fructose, sucrose and sorbitol; the liver recovers']
  },
  {
    id: 'fructosuria',
    name: 'Essential fructosuria (fructokinase deficiency)',
    blocks: ['fructokinase'],
    inheritance: 'Autosomal recessive. Fructokinase (ketohexokinase, KHK). Benign and usually found by accident.',
    mechanism: 'Fructose cannot be trapped as fructose-1-phosphate, so nothing accumulates inside the cell. Hexokinase phosphorylates some of it slowly to fructose-6-phosphate; the rest circulates and is passed in the urine.',
    accumulates: ['fructose'],
    reduced: ['f1p'],
    reducedProducts: ['nothing that matters: fructose is a minor fuel and the body simply excretes it'],
    diversion: 'Hexokinase takes the overflow slowly through fructose-6-phosphate, the ordinary glycolytic road. No phosphate is trapped because the first step never runs.',
    triggers: ['Dietary fructose and sucrose produce fructose in blood and urine, without symptoms'],
    findings: ['Asymptomatic: a healthy child with a reducing sugar in the urine that is not glucose', 'No hypoglycaemia, no liver disease, no need for treatment', 'The contrast with hereditary fructose intolerance is the whole lesson: a trap that cannot open (HFI) is dangerous; a trap that never closes (fructosuria) is harmless']
  },
  {
    id: 'galactosaemia',
    name: 'Classic galactosaemia (GALT deficiency)',
    blocks: ['galt'],
    inheritance: 'Autosomal recessive. Galactose-1-phosphate uridyltransferase (GALT). Detected on newborn screening, but symptoms start within days of the first milk feeds, often before the result is back.',
    mechanism: 'Galactokinase keeps trapping galactose as galactose-1-phosphate, which GALT cannot pass on. Galactose-1-phosphate is toxic to liver, kidney and brain and ties up phosphate; the galactose that backs up is reduced by aldose reductase to galactitol, which cannot leave the lens and draws in water.',
    accumulates: ['gal1p', 'galactose'],
    reduced: ['g1p'],
    reducedProducts: ['glucose-1-phosphate from galactose (unimportant); the harm is from what accumulates'],
    diversion: 'Galactose to galactitol in lens and nerve; galactose and galactose-1-phosphate spill into urine and blood. Glucose metabolism itself is untouched, and UDP-galactose for glycolipids and lactose can still be made from UDP-glucose by the 4-epimerase.',
    triggers: ['Lactose: breast milk and standard infant formula, from the first feeds', 'Later, any dairy'],
    findings: ['Neonate: vomiting, poor feeding, jaundice, hepatomegaly, hypoglycaemia, failure to thrive; cataracts; intellectual disability if untreated', 'Escherichia coli neonatal sepsis is a classic presentation', 'Urine positive for reducing substances, negative on the glucose dipstick', 'Treatment: exclude galactose and lactose (soy formula). Even so, ovarian failure and learning difficulties are common later']
  },
  {
    id: 'galk',
    name: 'Galactokinase deficiency',
    blocks: ['galk'],
    inheritance: 'Autosomal recessive. Galactokinase (GALK1). The mild galactose disorder.',
    mechanism: 'Galactose cannot be phosphorylated, so no galactose-1-phosphate forms and there is no phosphate trap or hepatotoxicity. The free galactose that accumulates is reduced by aldose reductase to galactitol, an alcohol that is trapped in the lens and pulls in water.',
    accumulates: ['galactose'],
    reduced: ['gal1p'],
    reducedProducts: ['nothing essential: galactose is a dispensable fuel'],
    diversion: 'Galactose to galactitol (aldose reductase, NADPH) in the lens; galactosuria. Beyond that the map is untouched: the warehouse and the valley never see the difference.',
    triggers: ['Milk and dairy'],
    findings: ['Infantile cataracts, often the only finding; the infant is otherwise well', 'Galactosaemia and galactosuria without liver disease, sepsis or intellectual disability', 'Picked up on newborn screening or when the cataracts are noticed; a lactose-free diet clears the problem', 'Same mechanism as the sorbitol damage of diabetes: aldose reductase makes a sugar alcohol the lens cannot clear']
  },

  // ---- Gluconeogenesis and pyruvate --------------------------------------------------------------
  {
    id: 'fbpase',
    name: 'Fructose-1,6-bisphosphatase deficiency',
    blocks: ['fbpase1'],
    inheritance: 'Autosomal recessive. The rate-limiting enzyme of gluconeogenesis (FBP1).',
    mechanism: 'Gluconeogenesis cannot get past fructose-1,6-bisphosphate, so none of lactate, alanine, glycerol or the TCA intermediates can be made into glucose. Glycogen breakdown is normal, so a fed child is fine; once liver glycogen runs out (overnight, or quickly with fever and poor intake) the glucose falls while the gluconeogenic precursors back up as lactate and ketoacids.',
    accumulates: ['f16bp', 'lactate', 'pyruvate'],
    reduced: ['f6p', 'g6p', 'glucose'],
    reducedProducts: ['glucose from gluconeogenesis (glycogenolysis is intact)'],
    diversion: 'Lactate, alanine and glycerol pile up in the blood; fatty acids go to ketones. Fructose makes it worse, since fructose enters as trioses that also cannot climb the hill and the F1P load ties up phosphate.',
    triggers: ['Fasting once liver glycogen is spent; infections with poor intake; the neonatal period', 'Fructose, sucrose and sorbitol loads'],
    findings: ['Episodic hypoglycaemia with severe lactic acidosis, ketosis and hyperventilation, typically with an intercurrent illness', 'Glucose rises after glucagon in the fed state (glycogen is intact), unlike von Gierke disease; mild hepatomegaly from fat, not glycogen', 'Normal between episodes', 'Treatment: avoid prolonged fasting and fructose; glucose in an episode; cornstarch overnight']
  },
  {
    id: 'pdhdef',
    name: 'Pyruvate dehydrogenase complex deficiency',
    blocks: ['pdh'],
    inheritance: 'Most often X-linked (the E1-alpha subunit, PDHA1), yet symptomatic in both sexes; rarer autosomal recessive forms affect E2, E3 and the regulatory phosphatase.',
    mechanism: 'Pyruvate cannot be oxidised to acetyl-CoA, so glucose cannot feed the TCA cycle. Pyruvate is diverted to lactate and alanine, and the brain, which lives on glucose, is starved of aerobic ATP. Because the block is upstream of the respiratory chain, the lactate to pyruvate ratio stays normal (both rise together).',
    accumulates: ['pyruvate', 'lactate', 'alanine'],
    reduced: ['acetylcoa'],
    reducedProducts: ['acetyl-CoA from glucose', 'NADH and ATP from glucose oxidation'],
    diversion: 'Pyruvate to lactate (lactic acidosis) and to alanine (raised serum alanine). Acetyl-CoA can still come from fatty acids and ketone bodies, which is the basis of treatment: a ketogenic diet, with lysine and leucine as the purely ketogenic amino acids.',
    triggers: ['Carbohydrate loads worsen the acidosis', 'Intercurrent illness'],
    findings: ['Infancy or early childhood: lactic acidosis, hypotonia, developmental delay, seizures; Leigh syndrome changes in the basal ganglia and brainstem; facial dysmorphism in some', 'Lactate and pyruvate both high with a normal ratio (under 25); serum alanine high', 'Treatment: ketogenic diet (high fat, lysine and leucine), thiamine (E1 cofactor), lipoic acid, dichloroacetate to keep the complex dephosphorylated', 'Contrast thiamine deficiency and arsenic, which hit the same enzyme by way of its cofactors']
  },
  {
    id: 'thiamine',
    name: 'Thiamine (vitamin B1) deficiency',
    blocks: ['pdh', 'akgdh', 'tk'],
    inheritance: 'Acquired. Alcohol use disorder (poor intake, poor absorption, poor storage), malnutrition, hyperemesis, bariatric surgery, refeeding, diets of polished rice.',
    mechanism: 'Thiamine pyrophosphate is the cofactor of the dehydrogenase complexes that decarboxylate alpha-keto acids (pyruvate dehydrogenase, alpha-ketoglutarate dehydrogenase, branched-chain ketoacid dehydrogenase) and of transketolase. Without it glucose cannot be burned aerobically, the cycle stalls at alpha-ketoglutarate, and the non-oxidative pentose branch stops. Tissues that run on glucose (brain, heart, nerve) fail first.',
    accumulates: ['pyruvate', 'lactate', 'akg'],
    reduced: ['acetylcoa', 'succinylcoa'],
    reducedProducts: ['ATP in brain and heart', 'transketolase flux (the red-cell transketolase assay is the diagnostic test)'],
    diversion: 'Pyruvate to lactate; alpha-ketoglutarate to glutamate. A glucose load drives pyruvate into the blocked road and uses up the last thiamine, which is why glucose given before thiamine can precipitate Wernicke encephalopathy.',
    triggers: ['Alcohol with poor diet; vomiting; starvation and then refeeding', 'Intravenous dextrose given to a thiamine-depleted patient without thiamine first'],
    findings: ['Wernicke encephalopathy: confusion, ophthalmoplegia and nystagmus, ataxia (mammillary bodies, periaqueductal grey). Reversible if thiamine is given promptly', 'Korsakoff syndrome: anterograde and retrograde amnesia with confabulation, largely irreversible', 'Dry beriberi: symmetrical peripheral neuropathy; wet beriberi: high-output heart failure and oedema', 'Diagnosis: red-cell transketolase activity rises when TPP is added in vitro; treat first, test later']
  },
  {
    id: 'b6',
    name: 'Vitamin B6 (pyridoxine) deficiency, isoniazid-induced',
    blocks: ['alt', 'ast'],
    inheritance: 'Acquired. Isoniazid (which binds pyridoxal phosphate and is excreted with it), alcohol, oral contraceptives, penicillamine; dietary deficiency is rare on its own.',
    mechanism: 'Pyridoxal phosphate is the cofactor of every transaminase (ALT, AST and the rest), of glutamate decarboxylase (which makes GABA), of ALA synthase (the first step of haem) and of the tryptophan to niacin road. Without it amino groups cannot be moved on and off carbon skeletons, the inhibitory transmitter runs short, and haem synthesis in the marrow fails while iron keeps arriving.',
    accumulates: [],
    reduced: ['alanine', 'aspartate'],
    reducedProducts: ['transamination (ALT and AST)', 'GABA (glutamate decarboxylase)', 'haem (ALA synthase): sideroblastic anaemia', 'niacin from tryptophan'],
    diversion: 'Nitrogen traffic between pyruvate, oxaloacetate and glutamate slows on both sides of the cliff; the carbon skeletons themselves keep moving. Glutamate accumulates relative to GABA in the brain.',
    triggers: ['Isoniazid without pyridoxine supplementation, especially in slow acetylators', 'Neonates with pyridoxine-dependent epilepsy present with seizures that stop only with pyridoxine'],
    findings: ['Peripheral neuropathy (burning, numb feet), glossitis, cheilosis, seborrhoeic dermatitis', 'Seizures and irritability from GABA deficiency; convulsions in infants', 'Sideroblastic anaemia: microcytic, hypochromic, ring sideroblasts, high serum iron', 'Prevention: give pyridoxine with isoniazid']
  },
  {
    id: 'alcohol',
    name: 'Alcoholic hypoglycaemia and lactic acidosis (NADH excess)',
    blocks: ['pc', 'mdh'],
    inheritance: 'Acquired. Heavy drinking with little food, so liver glycogen is gone and the liver is trying to make glucose from lactate, alanine and glycerol.',
    mechanism: 'Alcohol dehydrogenase and aldehyde dehydrogenase both pour NADH into the hepatocyte. No enzyme is missing, but the NADH flood tilts the reversible roads: pyruvate is driven to lactate (so pyruvate carboxylase has nothing to work on), oxaloacetate is driven to malate (so malate dehydrogenase runs the wrong way for gluconeogenesis), and DHAP is driven to glycerol-3-phosphate. The barricades mark the two roads that gluconeogenesis needs and cannot use.',
    accumulates: ['lactate', 'malate'],
    reduced: ['oaa', 'pep', 'glucose'],
    reducedProducts: ['glucose from lactate and alanine (gluconeogenesis)', 'NAD+ for glycolysis and fatty acid oxidation'],
    diversion: 'Pyruvate to lactate (lactic acidosis, and the lactate competes with urate for excretion: gout). Oxaloacetate to malate. DHAP to glycerol-3-phosphate, which with the fatty acids that cannot be oxidised makes triglyceride: fatty liver. Acetyl-CoA from ethanol goes to ketones.',
    triggers: ['Binge drinking without eating; chronic drinkers with depleted glycogen', 'Children who drink spirits'],
    findings: ['Hypoglycaemia hours after drinking in a fasted patient: confusion that looks like intoxication', 'Lactic acidosis with a raised anion gap; mild ketosis; hyperuricaemia', 'Hepatic steatosis, the first and reversible stage of alcoholic liver disease', 'Fomepizole and ethanol block alcohol dehydrogenase in methanol and ethylene glycol poisoning; disulfiram blocks aldehyde dehydrogenase']
  },
  {
    id: 'biotin',
    name: 'Biotinidase deficiency (multiple carboxylase deficiency)',
    blocks: ['pc', 'pcc'],
    inheritance: 'Autosomal recessive; on the newborn screen. Biotinidase recycles biotin from biocytin when carboxylases are turned over; without it the vitamin runs out. Holocarboxylase synthetase deficiency gives the same picture earlier, and avidin in raw egg white binds dietary biotin.',
    mechanism: 'Biotin is the carbon-dioxide carrier of the four carboxylases: pyruvate carboxylase (gluconeogenesis and anaplerosis), acetyl-CoA carboxylase (fatty acid synthesis), propionyl-CoA carboxylase (odd-chain and amino-acid entry) and 3-methylcrotonyl-CoA carboxylase (leucine). All fail together.',
    accumulates: ['pyruvate', 'lactate', 'propionylcoa'],
    reduced: ['oaa', 'methylmalonylcoa'],
    reducedProducts: ['oxaloacetate for gluconeogenesis and to keep the cycle filled', 'malonyl-CoA for fatty acid synthesis', 'methylmalonyl-CoA from propionyl-CoA'],
    diversion: 'Pyruvate to lactate; propionyl-CoA to propionic acid and methylcitrate; leucine to 3-methylcrotonylglycine. Organic aciduria with lactic acidosis and mild hyperammonaemia.',
    triggers: ['Presents in the first months as biotin stores run out; worse with illness', 'Raw egg whites in quantity (avidin), long-term parenteral nutrition without biotin'],
    findings: ['Seizures, hypotonia, developmental delay, ataxia; hearing and optic nerve damage if untreated', 'Alopecia and a scaly periorificial dermatitis, like a severe nappy rash round the mouth and eyes', 'Lactic acidosis, ketoacidosis, organic aciduria, hyperammonaemia', 'Treatment: oral biotin, with a dramatic response']
  },

  // ---- Organic acidaemias, ammonia and the wheel -------------------------------------------
  {
    id: 'propionic',
    name: 'Propionic acidaemia',
    blocks: ['pcc'],
    inheritance: 'Autosomal recessive. Propionyl-CoA carboxylase (PCCA or PCCB). Biotin itself is normal, so biotin does not help.',
    mechanism: 'Propionyl-CoA from valine, odd-chain fatty acids, methionine, isoleucine, threonine (and the cholesterol side chain) cannot be carboxylated to methylmalonyl-CoA. It piles up as propionic acid and condenses with oxaloacetate into methylcitrate, ties up coenzyme A, and inhibits N-acetylglutamate synthase, so the urea cycle slows and ammonia rises.',
    accumulates: ['propionylcoa'],
    reduced: ['methylmalonylcoa', 'succinylcoa'],
    reducedProducts: ['succinyl-CoA from odd-chain fuels (anaplerosis)', 'free coenzyme A', 'N-acetylglutamate, the activator of carbamoyl phosphate synthetase I'],
    diversion: 'Propionyl-CoA to propionic acid, 3-hydroxypropionate and methylcitrate in the urine; propionylcarnitine in the blood (the newborn-screen marker). The wheel keeps turning on acetyl-CoA from glucose.',
    triggers: ['The first protein feeds in the newborn period', 'Catabolic stress: fasting, infection, surgery'],
    findings: ['Neonate, days 2 to 5: poor feeding, vomiting, lethargy, hypotonia progressing to coma', 'Metabolic acidosis with a raised anion gap, ketosis, hyperammonaemia, hypoglycaemia; neutropenia and thrombocytopenia from marrow suppression', 'No methylmalonic acid in the urine, which separates it from methylmalonic acidaemia', 'Treatment: low-protein diet restricting the VOMIT precursors, carnitine, carglumic acid for the ammonia; liver transplant in some']
  },
  {
    id: 'mma',
    name: 'Methylmalonic acidaemia (inherited mutase deficiency)',
    blocks: ['mcm'],
    inheritance: 'Autosomal recessive. Methylmalonyl-CoA mutase (MMUT, "mut0" or "mut-") or one of the cobalamin-processing genes (cblA, cblB) that make adenosylcobalamin for it. Vitamin B12 levels are normal.',
    mechanism: 'Propionyl-CoA is carboxylated normally, but methylmalonyl-CoA cannot be rearranged into succinyl-CoA. It is hydrolysed to methylmalonic acid, and the propionyl-CoA behind it backs up too, so the picture is propionic acidaemia plus methylmalonic acid: ketoacidosis, hyperammonaemia (N-acetylglutamate synthase inhibited), coenzyme A sequestration.',
    accumulates: ['methylmalonylcoa', 'propionylcoa'],
    reduced: ['succinylcoa'],
    reducedProducts: ['succinyl-CoA from odd-chain fuels (anaplerosis)', 'free coenzyme A'],
    diversion: 'Methylmalonyl-CoA to methylmalonic acid; propionyl-CoA to propionic acid and methylcitrate. Energy metabolism from glucose is intact. The kidney and the basal ganglia bear the long-term damage.',
    triggers: ['Protein feeds in the first week of life', 'Fasting and infection'],
    findings: ['Neonate: vomiting, lethargy, hypotonia, encephalopathy; metabolic acidosis with a raised anion gap, ketosis, hyperammonaemia, hypoglycaemia, cytopenias', 'Urine methylmalonic acid high with a normal serum B12 and no anaemia; homocysteine is normal unless the defect is in cobalamin processing (cblC)', 'Some cobalamin-processing variants respond to hydroxocobalamin; mut0 does not', 'Long term: chronic kidney disease and metabolic strokes of the globus pallidus. Treatment: low-protein diet, carnitine, hydroxocobalamin trial, liver or kidney transplant']
  },
  {
    id: 'otc',
    name: 'Hyperammonaemia (ornithine transcarbamylase deficiency)',
    blocks: [],
    inheritance: 'X-linked, the most common urea cycle defect; boys present in the first days, carrier girls can present at any age with a protein load. The enzyme is in the urea cycle, off this map; what shows up here is what ammonia does to the wheel.',
    mechanism: 'Ammonia that cannot be made into urea is mopped up by glutamate dehydrogenase (alpha-ketoglutarate to glutamate) and glutamine synthetase (glutamate to glutamine). That drains alpha-ketoglutarate out of the citric acid cycle, so the wheel runs dry and aerobic ATP falls, worst in astrocytes, which swell with glutamine: cerebral oedema. No road is closed; a plaza is being emptied.',
    accumulates: ['glutamate'],
    reduced: ['akg'],
    reducedProducts: ['alpha-ketoglutarate for the cycle (drained to glutamate and glutamine)', 'NADH and ATP in the brain', 'urea'],
    diversion: 'Carbamoyl phosphate that cannot enter the urea cycle leaks into the cytosol and feeds pyrimidine synthesis: orotic acid spills into the urine. Citrulline is low (it is OTC\'s product). Glutamine is high.',
    triggers: ['The first protein feeds; a high-protein meal; catabolic stress (illness, surgery, steroids); valproate'],
    findings: ['Neonatal boy, day 2 to 3: poor feeding, vomiting, lethargy, hyperventilation, seizures, coma; ammonia far above 200 micromol/L', 'Respiratory alkalosis (ammonia stimulates breathing), no acidosis, normal glucose: unlike the organic acidaemias', 'Orotic aciduria with low citrulline; compare CPS-I deficiency (no orotic acid) and orotic aciduria from UMP synthase deficiency (megaloblastic anaemia, no hyperammonaemia)', 'Treatment: stop protein, glucose and lipid for calories, sodium benzoate and phenylbutyrate to excrete nitrogen, dialysis if severe; lactulose and rifaximin for the hepatic kind']
  },
  {
    id: 'sdh',
    name: 'Succinate dehydrogenase loss (hereditary paraganglioma-phaeochromocytoma)',
    blocks: ['sdh'],
    inheritance: 'Autosomal dominant germline mutation in SDHB, SDHC, SDHD or SDHA with somatic loss of the second allele in the tumour: a classic tumour suppressor. SDHD shows paternal transmission (imprinting); SDHB tumours are the most likely to metastasise.',
    mechanism: 'Succinate dehydrogenase is both step six of the cycle and Complex II of the respiratory chain. Losing it in a cell piles up succinate, which inhibits the alpha-ketoglutarate-dependent dioxygenases: the prolyl hydroxylases that mark HIF-1-alpha for destruction, and the TET and histone demethylases that keep the genome in order. HIF is stabilised in a cell with plenty of oxygen (pseudohypoxia) and drives VEGF and glycolysis; DNA is hypermethylated. Succinate is an oncometabolite.',
    accumulates: ['succinate'],
    reduced: ['fumarate'],
    reducedProducts: ['FADH2 electrons into coenzyme Q (Complex II)', 'HIF-1-alpha degradation (prolyl hydroxylase inhibited)'],
    diversion: 'The cell switches to glycolysis and glutamine-fed reductive carboxylation. Fumarate and malate still come from the urea cycle and transamination, so the far side of the wheel is not empty, just no longer fed from succinate.',
    triggers: ['Tumours arise in adulthood: paragangliomas of the head and neck (carotid body) and the sympathetic chain, phaeochromocytomas, gastrointestinal stromal tumours, renal cell carcinoma'],
    findings: ['Episodic headache, palpitations, sweating and hypertension from catecholamine-secreting tumours; raised plasma metanephrines', 'Family history of carotid body tumours or phaeochromocytoma, often young and multifocal', 'Loss of SDHB immunostaining in the tumour; germline testing of the family', 'Cousins: fumarate hydratase loss (hereditary leiomyomatosis and renal cell cancer; fumarate is the oncometabolite) and IDH1/2 gain-of-function (2-hydroxyglutarate in gliomas and AML)']
  }
];

export function getDeficiency(id) {
  return DEFICIENCIES.find((d) => d.id === id);
}
