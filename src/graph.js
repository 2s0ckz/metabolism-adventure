// Graph logic over the biochemistry data. No rendering code here, so this file
// also runs under plain Node for validation (see scripts/check-graph.mjs).
import { METABOLITES, REACTIONS } from './data/pathways.js';

export const nodeById = Object.fromEntries(METABOLITES.map((m) => [m.id, m]));
export const reactionById = Object.fromEntries(REACTIONS.map((r) => [r.id, r]));

/** Directed traversals leaving a node: {reaction, to, forward} */
export function outgoing(nodeId) {
  const out = [];
  for (const r of REACTIONS) {
    if (r.from === nodeId) out.push({ reaction: r, to: r.to, forward: true });
    else if (r.to === nodeId && r.reversible) out.push({ reaction: r, to: r.from, forward: false });
  }
  return out;
}

/** All reactions touching a pair of nodes, in either orientation. */
export function reactionsBetween(a, b) {
  return REACTIONS.filter((r) => (r.from === a && r.to === b) || (r.from === b && r.to === a));
}

/**
 * Decide whether a player standing at `from` may legitimately walk to `to`.
 * blocked: Set of reaction ids closed by an active deficiency.
 * Returns { ok, edges, reason, message }.
 */
export function explainMove(from, to, blocked = new Set()) {
  const fromNode = nodeById[from];
  const toNode = nodeById[to];
  const pair = reactionsBetween(from, to);
  if (pair.length === 0) {
    return { ok: false, reason: 'no-reaction', edges: [],
      message: `No enzyme converts ${fromNode.name} directly to ${toNode.name}.` };
  }
  const usable = pair.filter((r) => r.from === from || r.reversible);
  if (usable.length === 0) {
    const r = pair[0];
    let msg = `${r.enzyme} is one-way (${nodeById[r.from].abbr} → ${nodeById[r.to].abbr}). You cannot walk it backwards.`;
    const bypass = REACTIONS.filter((b) => b.bypassOf === r.id);
    if (bypass.length) msg += ` To go the other way, use the bypass: ${bypass.map((b) => b.enzyme).join(' then ')}.`;
    return { ok: false, reason: 'irreversible', edges: pair, message: msg };
  }
  const open = usable.filter((r) => !blocked.has(r.id));
  if (open.length === 0) {
    const r = usable[0];
    return { ok: false, reason: 'blocked', edges: usable,
      message: `Road closed: ${r.enzyme} is deficient. No traffic passes from ${fromNode.abbr} to ${toNode.abbr}.` };
  }
  return { ok: true, reason: 'ok', edges: open, message: `${open[0].enzyme}: ${fromNode.abbr} → ${toNode.abbr}` };
}

/** Breadth-first shortest path between nodes, honouring direction and blocks. */
export function shortestPath(from, to, blocked = new Set()) {
  if (from === to) return [from];
  const prev = new Map([[from, null]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    for (const { reaction, to: next } of outgoing(cur)) {
      if (blocked.has(reaction.id) || prev.has(next)) continue;
      prev.set(next, cur);
      if (next === to) {
        const path = [to];
        let p = cur;
        while (p !== null) { path.unshift(p); p = prev.get(p); }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

/**
 * Path from `from` to `to` that passes through the given reactions, in the
 * order listed, skipping any already done. Used for mission guidance.
 */
export function routeVia(from, to, requiredReactions = [], doneReactions = new Set(), blocked = new Set()) {
  let path = [from];
  let cur = from;
  for (const rid of requiredReactions) {
    if (doneReactions.has(rid)) continue;
    const r = reactionById[rid];
    if (!r) continue;
    const seg = shortestPath(cur, r.from, blocked);
    if (!seg) return null;
    path = path.concat(seg.slice(1));
    path.push(r.to);
    cur = r.to;
  }
  const tail = shortestPath(cur, to, blocked);
  if (!tail) return null;
  return path.concat(tail.slice(1));
}

/** Reaction edges along a node path (first usable per hop). */
export function edgesForPath(path, blocked = new Set()) {
  const edges = [];
  for (let i = 0; i < path.length - 1; i++) {
    const m = explainMove(path[i], path[i + 1], blocked);
    if (m.ok) edges.push(m.edges[0]);
  }
  return edges;
}

/** Structural sanity checks. Returns an array of problem strings. */
export function validateGraph(positions) {
  const problems = [];
  const ids = new Set();
  for (const m of METABOLITES) {
    if (ids.has(m.id)) problems.push(`duplicate metabolite id ${m.id}`);
    ids.add(m.id);
    if (positions && !positions[m.id]) problems.push(`metabolite ${m.id} has no layout position`);
  }
  const rids = new Set();
  for (const r of REACTIONS) {
    if (rids.has(r.id)) problems.push(`duplicate reaction id ${r.id}`);
    rids.add(r.id);
    if (!ids.has(r.from)) problems.push(`reaction ${r.id} from unknown node ${r.from}`);
    if (!ids.has(r.to)) problems.push(`reaction ${r.id} to unknown node ${r.to}`);
    if (r.bypassOf && !REACTIONS.find((b) => b.id === r.bypassOf)) problems.push(`reaction ${r.id} bypasses unknown reaction ${r.bypassOf}`);
    if (r.bypassOf) {
      const target = REACTIONS.find((b) => b.id === r.bypassOf);
      if (target && target.reversible) problems.push(`reaction ${r.id} claims to bypass reversible reaction ${target.id}`);
    }
  }
  if (positions) {
    for (const id of Object.keys(positions)) if (!ids.has(id)) problems.push(`layout position for unknown node ${id}`);
  }
  // Every node should be reachable from glucose, forwards or backwards.
  const seen = new Set(['glucose']);
  const q = ['glucose'];
  while (q.length) {
    const c = q.shift();
    for (const r of REACTIONS) {
      const n = r.from === c ? r.to : r.to === c ? r.from : null;
      if (n && !seen.has(n)) { seen.add(n); q.push(n); }
    }
  }
  for (const id of ids) if (!seen.has(id)) problems.push(`node ${id} is disconnected from the map`);
  return problems;
}
