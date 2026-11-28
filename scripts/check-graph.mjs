// Validates the biochemical graph and mission definitions without a browser.
// Run with:  node scripts/check-graph.mjs
import { METABOLITES, REACTIONS } from '../src/data/pathways.js';
import { NODE_POSITIONS } from '../src/data/layout.js';
import { MISSIONS } from '../src/data/missions.js';
import { DEFICIENCIES } from '../src/data/deficiencies.js';
import { validateGraph, shortestPath, routeVia, explainMove, nodeById, reactionById } from '../src/graph.js';

let failures = 0;
function check(cond, label) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}`);
  if (!cond) failures++;
}

console.log(`${METABOLITES.length} metabolites, ${REACTIONS.length} reactions, ${MISSIONS.length} missions`);

const problems = validateGraph(NODE_POSITIONS);
for (const p of problems) console.log('FAIL  ' + p);
failures += problems.length;

// Glycolysis: 9 hops on the shortest path (GAP branch of aldolase), 10 enzymes when routed via DHAP + TPI.
const glyc = shortestPath('glucose', 'pyruvate');
check(glyc && glyc.length === 10, `glucose -> pyruvate shortest path has 9 hops (${glyc ? glyc.join(' > ') : 'none'})`);
const glyc10 = routeVia('glucose', 'pyruvate', ['tpi']);
check(glyc10 && glyc10.length === 11, `glucose -> pyruvate via DHAP walks all 10 enzymes (${glyc10 ? glyc10.join(' > ') : 'none'})`);

// Irreversible steps cannot be walked backwards.
check(!explainMove('pyruvate', 'pep').ok && explainMove('pyruvate', 'pep').reason === 'irreversible', 'pyruvate -> PEP is refused (pyruvate kinase is one-way)');
check(!explainMove('f16bp', 'f6p', new Set(['fbpase1'])).ok, 'F1,6-BP -> F6P refused when FBPase is blocked');
check(explainMove('f16bp', 'f6p').ok && explainMove('f16bp', 'f6p').edges[0].id === 'fbpase1', 'F1,6-BP -> F6P goes via FBPase-1, not reverse PFK-1');
check(explainMove('g6p', 'glucose').edges[0]?.id === 'g6pase', 'G6P -> glucose goes via glucose-6-phosphatase');

// Gluconeogenesis needs the bypasses.
const gng = routeVia('pyruvate', 'glucose', ['pc', 'pepck', 'fbpase1', 'g6pase']);
check(gng && gng[0] === 'pyruvate' && gng[gng.length - 1] === 'glucose', `gluconeogenesis route exists (${gng ? gng.join(' > ') : 'none'})`);
const withoutBypasses = shortestPath('pyruvate', 'glucose', new Set(['pc', 'pepck', 'fbpase1', 'g6pase']));
check(withoutBypasses === null, 'no pyruvate -> glucose route exists without the four bypass enzymes');

// Deficiencies reference real reactions, and the PPP block still leaves a non-oxidative route to R5P.
for (const d of DEFICIENCIES) {
  for (const rid of d.blocks) check(!!reactionById[rid], `${d.name} blocks a real reaction (${rid})`);
  for (const nid of [...d.accumulates, ...d.reduced]) check(!!nodeById[nid], `${d.name} references real metabolite (${nid})`);
}
const g6pdBlocked = new Set(['g6pd']);
check(shortestPath('g6p', 'pgl6', g6pdBlocked) === null, 'with G6PD deficiency, G6P cannot reach 6-PGL');
const altR5p = shortestPath('g6p', 'r5p', g6pdBlocked);
check(altR5p !== null, `with G6PD deficiency, R5P is still reachable by the non-oxidative branch (${altR5p ? altR5p.join(' > ') : 'none'})`);

// Missions are coherent.
for (const m of MISSIONS) {
  check(!!nodeById[m.start], `mission ${m.id} start node exists`);
  if (m.type === 'delivery') {
    check(!!nodeById[m.target], `mission ${m.id} target node exists`);
    const route = routeVia(m.start, m.target, m.requiredReactions || []);
    check(route !== null, `mission ${m.id} is solvable (${route ? route.length - 1 : 'no'} hops)`);
    for (const q of m.questions || []) check(q.answer >= 0 && q.answer < q.choices.length, `mission ${m.id} question answer index valid`);
  } else if (m.type === 'clinical') {
    const d = DEFICIENCIES.find((x) => x.id === m.deficiency);
    check(!!d, `mission ${m.id} deficiency exists`);
    const blocked = new Set(d ? d.blocks : []);
    let cur = m.start;
    for (const cp of m.checkpoints) {
      check(!!nodeById[cp.at], `mission ${m.id} checkpoint node ${cp.at} exists`);
      const p = shortestPath(cur, cp.at, blocked);
      if (cp.crossBarrier) check(p === null, `mission ${m.id}: ${cur} -> ${cp.at} is cut off by ${d?.name} (player climbs the barricade)`);
      else check(p !== null, `mission ${m.id}: ${cur} -> ${cp.at} reachable with ${d?.name}`);
      cur = cp.at;
    }
  }
  if (m.unlockAfter) check(!!MISSIONS.find((x) => x.id === m.unlockAfter), `mission ${m.id} unlockAfter exists`);
}

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
