import { MISSIONS } from '../data/missions.js';
import { getDeficiency } from '../data/deficiencies.js';
import { NODE_POSITIONS, WORLD } from '../data/layout.js';
import { YIELD_SPECIES } from '../data/pathways.js';
import { HUD } from '../ui/hud.js';
import { nodeById, reactionById, explainMove, routeVia, edgesForPath } from '../graph.js';
import { progress } from '../progress.js';
import { showDialog, askQuestion, showCustom, closeModal } from '../ui/modal.js';

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class MissionManager {
  constructor({ world, player, hud, sound, cargo, rig }) {
    this.world = world;
    this.player = player;
    this.hud = hud;
    this.sound = sound || { play() {} };
    this.cargo = cargo;      // the molecule you carry
    this.rig = rig;          // camera rig, so a mission can start you facing the pad
    this.active = null;       // { mission, current, visited, wrongTurns, startTime, doneReactions, checkpointIndex, correct, total }
    this.insideNode = null;   // node the player currently stands on
    this.hintTimer = 0;
    this.updateHud();
  }

  // ------------------------------------------------------------ unlock logic
  /** Every mission is open from the start; `unlockAfter` only orders the board and the "next up" hint. */
  isUnlocked() {
    return true;
  }

  statusOf(m) {
    if (!this.isUnlocked(m)) return { badge: 'Locked', cls: '' };
    const p = progress.get(m.id);
    if (!p) return { badge: 'New', cls: 'new' };
    const due = progress.daysUntilDue(m.id);
    if (due <= 0) return { badge: 'Due for review', cls: 'due' };
    return { badge: `Done ×${p.completions} · ${'★'.repeat(progress.mastery(m.id))}`, cls: 'done' };
  }

  // ------------------------------------------------------------ mission board
  async openBoard() {
    const rows = MISSIONS.map((m) => {
      const s = this.statusOf(m);
      const unlocked = this.isUnlocked(m);
      const p = progress.get(m.id);
      const meta = p ? (m.type === 'clinical' ? `Last run: ${p.lastRun?.correct ?? 0}/${p.lastRun?.total ?? 0} questions, ${fmtTime(p.lastRun?.timeSec ?? p.best.timeSec)} · ${new Date(p.last).toLocaleDateString()}` :
        `Best: ${p.best.wrongTurns} wrong turn${p.best.wrongTurns === 1 ? '' : 's'}, ${fmtTime(p.best.timeSec)} · last ${new Date(p.last).toLocaleDateString()}`) :
        (unlocked ? '' : `Unlocks after “${MISSIONS.find((x) => x.id === m.unlockAfter)?.title}”`);
      return `<div class="mission-item ${unlocked ? '' : 'locked'}">
        <div class="mi-title">${m.type === 'clinical' ? '<span class="badge clinical">Clinical</span> ' : ''}${m.title}</div>
        <div><span class="badge ${s.cls}">${s.badge}</span> ${unlocked ? `<button class="btn" style="margin:0 0 0 8px;padding:6px 12px" data-start="${m.id}">${p ? 'Replay' : 'Start'}</button>` : ''}</div>
        <div class="mi-desc">${m.description}</div>
        ${meta ? `<div class="mi-meta">${meta}</div>` : ''}
      </div>`;
    }).join('');
    const dueCount = MISSIONS.filter((m) => progress.get(m.id) && progress.daysUntilDue(m.id) <= 0).length;
    const el = showCustom(`<h2>Mission Board</h2>
      <p class="muted">Play any mission in any order; they are listed in a sensible sequence. ${dueCount ? `<b>${dueCount}</b> mission${dueCount > 1 ? 's are' : ' is'} due for a spaced review.` : 'Replaying old routes without guidance builds spatial memory.'}</p>
      <div class="mission-list">${rows}</div>
      <div class="btn-row"><button class="btn secondary" id="board-close">Close</button>
      ${this.active ? '<button class="btn secondary" id="board-abandon">Abandon current mission</button>' : ''}
      <button class="btn secondary" id="board-reset" title="Clear saved progress">Reset progress</button></div>`);
    el.querySelector('#board-close').addEventListener('click', closeModal);
    el.querySelector('#board-reset').addEventListener('click', () => {
      if (confirm('Clear all saved progress?')) { progress.reset(); closeModal(); this.openBoard(); }
    });
    el.querySelector('#board-abandon')?.addEventListener('click', () => { closeModal(); this.abandon(); });
    el.querySelectorAll('[data-start]').forEach((b) => b.addEventListener('click', () => { closeModal(); this.start(b.dataset.start); }));
  }

  // ------------------------------------------------------------ lifecycle
  async start(id) {
    const mission = MISSIONS.find((m) => m.id === id);
    if (!mission) return;
    if (this.active) this.cleanup();
    const def = mission.type === 'clinical' ? getDeficiency(mission.deficiency) : null;
    const blocked = new Set(def ? def.blocks : []);
    this.world.setBlocked(blocked);

    const clinical = mission.type === 'clinical';
    this.active = {
      mission, blocked, current: mission.start, visited: [mission.start], visitedSet: new Set([mission.start]),
      wrongTurns: 0, startTime: performance.now(), doneReactions: new Set(), checkpointIndex: 0, correct: 0, total: 0,
      log: [], phase: clinical ? 'investigate' : 'pickup', halves: null,
      ledger: {}     // ATP, NADH... made (+) and spent (−) by the roads walked so far
    };
    // a delivery starts with a molecule on a pad; a clinical case has no sample: you walk the map as the investigator
    this.cargo.clear();
    const pad = clinical ? null : this.cargo.spawnAt(mission.start, mission.start);
    if (mission.type === 'delivery') this.cargo.showDropoff(mission.target, mission.target);
    const p = NODE_POSITIONS[mission.start];
    this.hud.flashFade(() => {
      // spawn on the ring a couple of steps south of the centre, looking at the pad (or toward the first checkpoint)
      const x = p.x + WORLD.plazaInner + 0.9, z = p.z + 2.2;
      this.player.teleport(x, z);
      const look = pad ? pad.group.position : NODE_POSITIONS[mission.checkpoints?.[0]?.at] || p;
      if (this.rig) { this.rig.yaw = Math.atan2(-(look.x - x), -(look.z - z)); this.rig.pitch = pad ? -0.12 : 0; }
      this.insideNode = mission.start;
    });
    await showDialog(`<h2>${mission.title}</h2><p>${mission.intro}</p>` +
      (mission.type === 'delivery' ? `<p class="muted small">Start: <b>${nodeById[mission.start].name}</b> · Destination: <b>${nodeById[mission.target].name}</b>${mission.requiredReactions ? ` · Must use: ${mission.requiredReactions.map((r) => reactionById[r].enzyme).join(', ')}` : ''}</p><p class="small">Pick the molecule up from the glowing pad (<kbd>E</kbd>), walk it along the enzyme roads (each enzyme transforms what you carry), and set it down on the delivery pad at the destination.</p>` :
        `<p class="muted small">Active disorder: <b>${def.name}</b>. Roads closed: ${def.blocks.length ? def.blocks.map((r) => reactionById[r].enzyme).join(', ') : 'none; the fault lies off the enzyme roads'}.</p><p class="small">You are the investigator, not a molecule: follow the beacon from checkpoint to checkpoint, ${def.blocks.length ? 'read the barricade, and look at what piles up behind it and what runs dry beyond it. A barricade is solid; jump it with <kbd>Space</kbd>.' : 'and look at what is piling up and what is being drained even though every road is open.'}</p>`),
      [{ label: 'Go', value: true }]);
    this.sound.play('start');
    this.player.emote('Wave');
    this.refreshGuidance();
    this.updateHud();
  }

  abandon() {
    if (!this.active) return;
    this.cleanup();
    this.hud.toast('Mission abandoned. Free exploration.', 'info');
    this.updateHud();
  }

  cleanup() {
    this.world.setBlocked([]);
    this.world.setRoute([], null);
    this.world.setBeacon(null);
    this.cargo?.clear();
    this.hud.setPrompt(null);
    this.active = null;
  }

  /** What E / the touch button would do right now, or null. */
  interaction() {
    return this.missionInteraction() || this.returnInteraction();
  }

  /** At a dead-end plaza (one-way roads only lead in), offer the walk back to the last plaza of the main loop. */
  returnInteraction() {
    if (!this.insideNode || !this.world.trapNodes.has(this.insideNode) || !this.lastSafeNode) return null;
    return { kind: 'return', label: `Walk back to ${nodeById[this.lastSafeNode].name}` };
  }

  missionInteraction() {
    const a = this.active;
    if (!a || !this.cargo || a.mission.type === 'clinical') return null;
    const p = this.player.position;
    if (a.phase === 'pickup' || a.phase === 'choose' || a.phase === 'fetch') {
      const pad = this.cargo.nearestPad(p);
      if (pad) return { kind: 'pickup', pad, label: `Pick up ${nodeById[pad.id].name}` };
      return null;
    }
    if (a.phase !== 'carry') return null;
    if (a.mission.type === 'delivery' && this.cargo.heldId === 'f16bp' && this.insideNode === 'f16bp' && !a.halves) {
      return { kind: 'split', label: 'Split with aldolase' };
    }
    if (a.mission.type === 'delivery' && a.current === a.mission.target && this.cargo.heldId === a.mission.target && this.cargo.canDeliver(p, a.mission.target)) {
      const required = a.mission.requiredReactions || [];
      if (required.every((r) => a.doneReactions.has(r))) {
        const n = a.halves ? ` (${a.halves.delivered + 1} of 2)` : '';
        return { kind: 'deliver', label: `Deliver ${nodeById[a.mission.target].name}${n}` };
      }
    }
    return null;
  }

  /** Returns true when the key press was consumed by a pick-up, split or delivery. */
  interact() {
    const it = this.interaction();
    if (!it) return false;
    if (it.kind === 'return') {
      // the long way round: in the cell the carbons continue through the TCA cycle, which lies beyond this valley
      const to = this.lastSafeNode, q = NODE_POSITIONS[to];
      this.sound.play('ui');
      this.hud.flashFade(() => {
        this.player.teleport(q.x + WORLD.plazaInner + 0.9, q.z + 2.2);
        this.insideNode = to;
        if (this.active) this.active.current = to;
      });
      this.hud.toast(`You walk the long way back to <b>${nodeById[to].name}</b>: the one-way roads cannot be walked uphill.`, 'info', 4500);
      return true;
    }
    const a = this.active;
    const m = a.mission;
    if (it.kind === 'pickup') {
      const was = a.phase;
      const id = this.cargo.pickUpPad(it.pad);
      a.phase = 'carry';
      // you are logically at the pad's plaza, whatever you hold
      if (a.current !== it.pad.nodeId) { a.current = it.pad.nodeId; a.visited.push(a.current); a.visitedSet.add(a.current); }
      this.sound.play('pickup');
      if (was === 'pickup') {
        a.startTime = performance.now();
        if (m.type === 'delivery') this.hud.toast(`You are carrying <b>${nodeById[id].name}</b>. Follow the enzyme roads to <b>${nodeById[m.target].name}</b>.`, 'ok', 4500);
        else this.hud.toast(`Sample in hand: <b>${nodeById[id].name}</b>. Follow the beacon and watch what the enzymes do to it.`, 'ok', 4500);
      } else if (was === 'choose') {
        const other = this.cargo.pads[0];
        this.hud.toast(`You chose the <b>${nodeById[id].name}</b> fragment. Take the <b>${reactionById[id === 'gap' ? 'aldolase' : 'aldolase_dhap'].enzyme}</b> road that leads to ${nodeById[id].name}; the ${other ? nodeById[other.id].name : 'other'} fragment waits here for later.`, 'ok', 7000);
      } else {
        this.hud.toast(`Second fragment in hand: <b>${nodeById[id].name}</b>. Take it down its own road to <b>${nodeById[m.target].name}</b>.`, 'ok', 5000);
      }
      if (m.type === 'delivery') this.cargo.showDropoff(m.target, m.target);
      this.refreshGuidance();
      this.updateHud();
    } else if (it.kind === 'split') {
      // aldolase cleaves the hexose here at the junction; both trioses go down on pads, one per road
      this.cargo.dropHeld();
      this.cargo.spawnAt('f16bp', 'gap', 'gap');
      this.cargo.spawnAt('f16bp', 'dhap', 'dhap');
      a.halves = { delivered: 0 };
      a.phase = 'choose';
      this.sound.play('transform');
      this.player.emote('Yes');
      this.hud.toast(`<b>Aldolase split your fructose-1,6-bisphosphate.</b> Two three-carbon fragments lie at the junction: <b>GAP</b> by the GAP road and <b>DHAP</b> by the DHAP road. Pick one up and follow its road; you will come back for the other.`, 'info', 9000);
      this.refreshGuidance();
      this.updateHud();
    } else if (it.kind === 'deliver') {
      if (a.halves && a.halves.delivered === 0) {
        // first of two trioses: the other still lies at the junction
        a.halves.delivered = 1;
        this.cargo.deliver();
        a.phase = 'fetch';
        this.sound.play('checkpoint');
        const other = this.cargo.pads[0];
        this.hud.toast(`One <b>${nodeById[m.target].name}</b> delivered. The <b>${other ? nodeById[other.id].name : 'other'}</b> fragment is still lying at the ${nodeById.f16bp.name} junction. Go back and bring it down too.`, 'info', 8000);
        this.refreshGuidance();
        this.updateHud();
        return true;
      }
      a.phase = 'done';
      if (a.halves) a.halves.delivered = 2;
      this.cargo.deliver();
      this.completeDelivery();
    }
    return true;
  }

  // ------------------------------------------------------------ per-frame
  update(dt) {
    const near = this.world.nearestNode(this.player.position, WORLD.arriveRadius);
    const nodeId = near ? near.node.data.id : null;
    if (nodeId !== this.insideNode) {
      this.insideNode = nodeId;
      if (nodeId) this.onArrive(nodeId);
    }
    if (nodeId && !this.world.trapNodes.has(nodeId)) this.lastSafeNode = nodeId;
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.refreshGuidance();
    }
    if (this.active) {
      const t = (performance.now() - this.active.startTime) / 1000;
      const a = this.active;
      this.hud.setStats(a.mission.type === 'clinical' ? `Time ${fmtTime(t)} · Checkpoints ${a.checkpointIndex}/${a.mission.checkpoints.length}` : `Time ${fmtTime(t)} · Wrong turns ${a.wrongTurns}`);
    }
    const it = this.interaction();
    this.hud.setPrompt(it ? it.label : null);
    this.cargo?.update(dt);
  }

  onArrive(nodeId) {
    const a = this.active;
    if (!a) return;
    if (a.mission.type === 'delivery') this.arriveDelivery(nodeId);
    else this.arriveClinical(nodeId);
  }

  /** Empty-handed phases: nothing happens on the roads, you just walk to a pad. Returns true when handled. */
  arriveEmptyHanded(nodeId) {
    const a = this.active;
    if (a.phase === 'pickup') {
      if (nodeId !== a.mission.start) this.hud.toast(`Go back to <b>${nodeById[a.mission.start].name}</b> and pick up the molecule first.`, 'info', 3500);
      return true;
    }
    if (a.phase === 'choose' || a.phase === 'fetch') {
      const pad = this.cargo.pads[0];
      if (nodeId === 'f16bp') this.hud.toast(pad ? `Here ${a.phase === 'fetch' ? 'it is' : 'they are'}: pick up ${a.phase === 'fetch' ? `the <b>${nodeById[pad.id].name}</b> fragment` : 'a fragment'} (<kbd>E</kbd>).` : '', 'info', 3000);
      else this.hud.toast(`Your fragment${a.phase === 'fetch' ? '' : 's'} ${a.phase === 'fetch' ? 'is' : 'are'} back at the <b>${nodeById.f16bp.name}</b> junction.`, 'info', 3500);
      return true;
    }
    return a.phase === 'done';
  }

  /**
   * What walking a road does to the molecule in hand. The road's substrate and
   * product depend on the direction walked. Carrying the substrate: the enzyme
   * transforms it. Carrying the product already (a triose fragment leaving the
   * aldolase junction on its own road): it rides along unchanged. Anything else
   * is the wrong road for what you hold.
   */
  roadEffect(edge, from, to) {
    const forward = edge.from === from;
    const substrate = forward ? edge.from : edge.to;
    const product = forward ? edge.to : edge.from;
    const held = this.cargo.heldId;
    if (held === substrate) return { kind: 'transform', substrate, product };
    if (held === product) return { kind: 'carry', substrate, product };
    return { kind: 'mismatch', substrate, product };
  }

  // ------------------------------------------------------------ delivery
  arriveDelivery(nodeId) {
    const a = this.active;
    if (this.arriveEmptyHanded(nodeId)) return;
    if (nodeId === a.current) { this.refreshGuidance(); return; }
    const move = explainMove(a.current, nodeId, a.blocked);
    if (!move.ok) {
      a.wrongTurns++;
      this.sound.play(move.reason === 'blocked' ? 'blocked' : 'wrong');
      this.player.emote('No');
      this.hud.toast(`<b>Wrong turn.</b> ${move.message}<br><span class="muted small">Walk back to ${nodeById[a.current].name}.</span>`, 'bad', 6000);
      this.world.setBeacon(a.current);
      return;
    }
    const edge = move.edges[0];
    const eff = this.roadEffect(edge, a.current, nodeId);
    if (eff.kind === 'mismatch') {
      a.wrongTurns++;
      this.sound.play('wrong');
      this.player.emote('No');
      this.hud.toast(`<b>Wrong road for what you carry.</b> ${edge.enzyme} works on ${nodeById[eff.substrate].name} and leads to ${nodeById[eff.product].name}, but you are holding <b>${nodeById[this.cargo.heldId].name}</b>.<br><span class="muted small">Walk back to ${nodeById[a.current].name} and take the ${nodeById[this.cargo.heldId].name} road.</span>`, 'bad', 7000);
      this.world.setBeacon(a.current);
      return;
    }
    const prev = a.current;
    a.current = nodeId;
    a.visited.push(nodeId);
    a.visitedSet.add(nodeId);
    a.doneReactions.add(edge.id);
    a.log.push({ enzyme: edge.enzyme, from: prev, to: nodeId });
    const io = [edge.inputs?.length ? `${edge.inputs.join(', ')} in` : '', edge.outputs?.length ? `${edge.outputs.join(', ')} out` : ''].filter(Boolean).join(' · ');
    if (eff.kind === 'transform') {
      // the enzyme acts on what you carry, and the ledger takes what the road makes or spends
      this.cargo.transformTo(nodeId);
      this.sound.play('transform');
      const made = this.applyYields(edge, edge.from === prev);
      this.hud.toast(`⚗ <b>${edge.enzyme}</b> turned your ${nodeById[prev].name} into <b>${nodeById[nodeId].name}</b>${made ? `<br><span class="yield-line">${made}</span>` : ''}${io ? `<br><span class="muted small">${io}</span>` : ''}`, 'ok', 3500);
    } else {
      this.sound.play('checkpoint');
      this.hud.toast(`Your <b>${nodeById[nodeId].name}</b> fragment came down the ${edge.enzyme} road, as it should.`, 'ok', 3500);
    }

    // walking an aldolase road with the whole hexose: it splits on the way, the other triose is left at the junction
    if ((edge.id === 'aldolase' || edge.id === 'aldolase_dhap') && eff.kind === 'transform' && eff.substrate === 'f16bp' && !a.halves) {
      const other = edge.id === 'aldolase' ? 'dhap' : 'gap';
      a.halves = { delivered: 0 };
      this.cargo.spawnAt('f16bp', other, other);
      setTimeout(() => this.hud.toast(`<b>Aldolase split your sugar.</b> You carry the <b>${nodeById[nodeId].name}</b> half; the other three carbons, <b>${nodeById[other].name}</b>, were left at the ${nodeById.f16bp.name} junction. Deliver this half, then go back for the other: one hexose, two trioses.`, 'info', 9000), 1200);
    }

    const required = a.mission.requiredReactions || [];
    const missing = required.filter((r) => !a.doneReactions.has(r));
    if (nodeId === a.mission.target) {
      if (missing.length) {
        a.wrongTurns++;
        this.hud.toast(`You reached ${nodeById[nodeId].name}, but the job required the <b>${reactionById[missing[0]].enzyme}</b> road. Find a way round and come back.`, 'bad', 7000);
      } else {
        this.hud.toast(`Set the <b>${nodeById[nodeId].name}</b> down on the delivery pad (<kbd>E</kbd>).`, 'info', 5000);
      }
    }
    this.refreshGuidance();
    this.updateHud();
  }

  /**
   * Add what a road makes (+) or spends (−) to the run's ledger, with a spark
   * burst from the molecule in hand and a floating "+1 NADH". Walking a
   * reversible road against its listed direction inverts the yields (reverse
   * GAPDH on the way uphill consumes NADH). Returns the toast fragment.
   */
  applyYields(edge, forward) {
    const y = edge.yields;
    if (!y) return '';
    const a = this.active;
    const sign = forward ? 1 : -1;
    const parts = [];
    let spent = false, gained = false;
    for (const [k, v] of Object.entries(y)) {
      const n = v * sign;
      a.ledger[k] = (a.ledger[k] || 0) + n;
      if (a.ledger[k] === 0) delete a.ledger[k];
      const sp = YIELD_SPECIES[k];
      const label = `${n > 0 ? '+' : '−'}${Math.abs(n)} ${sp.label}`;
      parts.push(`<b style="color:${sp.ui}">${label}</b>`);
      this.cargo?.yieldBurst(sp.color, n > 0);
      setTimeout(() => this.hud.floatYield(label, sp.ui, n > 0), parts.length * 140);
      if (sp.energy) { if (n > 0) gained = true; else spent = true; }
    }
    if (spent) this.sound.play('spend');
    else if (gained) this.sound.play('gain');
    return parts.join(' · ');
  }

  refreshGuidance() {
    const a = this.active;
    if (!a) return;
    if (a.phase === 'pickup') { this.world.setRoute([], null); this.world.setBeacon(a.mission.start); return; }
    if (a.mission.type === 'clinical') {
      const cp = a.mission.checkpoints[a.checkpointIndex];
      this.world.setRoute([], null);
      this.world.setBeacon(cp ? cp.at : null);
      return;
    }
    if (a.phase === 'choose' || a.phase === 'fetch') { this.world.setRoute([], null); this.world.setBeacon('f16bp'); return; }
    // plan from what you hold: a fragment at the junction must leave by its own road
    const held = this.cargo.heldId;
    const from = held && held !== a.current ? held : a.current;
    let path = routeVia(from, a.mission.target, a.mission.requiredReactions || [], a.doneReactions, a.blocked);
    if (path && from !== a.current) path = [a.current, ...path];
    a.plannedPath = path;
    const edges = path ? edgesForPath(path, a.blocked) : [];
    if (a.mission.guidance === 'full') {
      this.world.setRoute(edges.map((e) => e.id), edges[0]?.id ?? null);
      this.world.setBeacon(path && path.length > 1 ? path[1] : a.mission.target);
    } else {
      this.world.setRoute([], null);
      this.world.setBeacon(a.mission.guidance === 'none' ? null : null);
    }
  }

  hint() {
    const a = this.active;
    if (!a || a.mission.type !== 'delivery' || a.mission.guidance === 'none') return;
    const path = a.plannedPath;
    if (!path || path.length < 2) return;
    const edges = edgesForPath(path, a.blocked);
    this.world.setRoute([edges[0].id], edges[0].id);
    this.world.setBeacon(path[1]);
    this.sound.play('hint');
    this.hud.toast(`Hint: take the <b>${edges[0].enzyme}</b> road to ${nodeById[path[1]].name}.`, 'info', 5000);
    this.hintTimer = 8;
    a.wrongTurns += 0; // hints are free in this prototype
  }

  async completeDelivery() {
    const a = this.active;
    const timeSec = (performance.now() - a.startTime) / 1000;
    const m = a.mission;
    this.world.setRoute([], null);
    this.world.setBeacon(null);
    this.sound.play('complete');
    this.player.emote('Dance');

    // the walked route, as a chain of reactions; a second leg (the other triose) starts a new chain
    let routeHtml = '', last = null;
    for (const step of a.log) {
      if (step.from !== last) routeHtml += `${routeHtml ? '<br>' : ''}<b>${nodeById[step.from].abbr}</b>`;
      routeHtml += `<span class="muted"> —${step.enzyme}→ </span><b>${nodeById[step.to].abbr}</b>`;
      last = step.to;
    }

    // the yield of the run: what the roads made and spent, and what that is worth in ATP
    const touched = Object.keys(a.ledger).length > 0;
    const yieldHtml = touched ? `<h3>Yield of this run</h3><div class="yield-grid">${HUD.yieldChips(a.ledger, [])}</div>
      <p class="muted small">${HUD.yieldNet(a.ledger) || (a.ledger.ATP < 0 ? 'Energy was invested and not yet repaid: the payoff comes further down the pathway.' : '')}${a.halves ? ' Both trioses were counted: everything below the aldolase split happens twice per glucose.' : ''}</p>` : '';

    await showDialog(`<h2>Delivered!</h2>
      <p>${nodeById[m.start].name} → ${nodeById[m.target].name} in ${a.log.length} reactions.${a.halves ? ` <b>Both halves delivered:</b> aldolase split the six-carbon sugar into two trioses, so one ${nodeById[m.start].name} gave two ${nodeById[m.target].name}.` : ''}</p>
      <div class="stat-grid"><div class="stat"><div class="v">${fmtTime(timeSec)}</div><div class="l">time</div></div>
      <div class="stat"><div class="v">${a.wrongTurns}</div><div class="l">wrong turns</div></div>
      <div class="stat"><div class="v">${a.log.length}</div><div class="l">reactions</div></div></div>
      <p class="small">${routeHtml}</p>
      ${yieldHtml}
      <p class="muted small">Now a couple of quick retrieval questions.</p>`, [{ label: 'Questions', value: true }]);

    let correct = 0;
    const qs = m.questions || [];
    for (const [i, q] of qs.entries()) {
      const r = await askQuestion(q, `<h2>Debrief ${i + 1}/${qs.length}</h2>`);
      if (r.correct) correct++;
    }
    progress.record(m.id, { wrongTurns: a.wrongTurns, timeSec, correct, total: qs.length });
    const next = MISSIONS.find((x) => x.unlockAfter === m.id);
    await showDialog(`<h2>Mission complete</h2>
      <p>Questions: <b>${correct}/${qs.length}</b> correct. Route mastery: ${'★'.repeat(progress.mastery(m.id)) || '☆'}</p>
      ${next ? `<p>Next up: <b>${next.title}</b>. ${next.description}</p>` : '<p>That was the last mission in the sequence. Every mission stays open on the board.</p>'}
      <p class="muted small">Routes come back on the Mission Board for spaced review. Walk them again without guidance to build the map in your head.</p>`,
      [{ label: next ? 'Open mission board' : 'Explore freely', value: !!next }]).then((open) => { this.cleanup(); this.updateHud(); if (open) this.openBoard(); });
  }

  // ------------------------------------------------------------ clinical
  /**
   * The investigator walks the map without a sample: nothing happens on the
   * roads, each checkpoint opens when its plaza is reached in order.
   */
  async arriveClinical(nodeId) {
    const a = this.active;
    if (a.phase === 'done') return;
    if (nodeId !== a.current) {
      a.current = nodeId;
      a.visited.push(nodeId);
      a.visitedSet.add(nodeId);
    }
    const cp = a.mission.checkpoints[a.checkpointIndex];
    if (!cp || cp.at !== nodeId) return;
    a.checkpointIndex++;
    this.world.setBeacon(null);
    this.sound.play('checkpoint');
    this.player.emote('Yes');
    await showDialog(`<h2>${cp.title}</h2><p>${cp.text}</p>`, [{ label: 'Investigate', value: true }]);
    const r = await askQuestion(cp.question, `<h2>${cp.title}</h2>`);
    a.total++;
    if (r.correct) a.correct++;
    if (a.checkpointIndex >= a.mission.checkpoints.length) {
      a.phase = 'done';
      await this.completeClinical();
    } else {
      this.refreshGuidance();
      this.updateHud();
    }
  }

  async completeClinical() {
    const a = this.active;
    const m = a.mission;
    const d = getDeficiency(m.deficiency);
    const timeSec = (performance.now() - a.startTime) / 1000;
    progress.record(m.id, { wrongTurns: a.wrongTurns, timeSec, correct: a.correct, total: a.total });
    const next = MISSIONS.find((x) => x.unlockAfter === m.id);
    this.sound.play('complete');
    this.player.emote('ThumbsUp');
    await showDialog(`<h2>Case debrief: ${d.name}</h2>
      <p class="muted">${d.inheritance}</p>
      <h3>Road closed</h3><p>${d.blocks.length ? d.blocks.map((r) => reactionById[r].enzyme).join(', ') : 'None: every enzyme road on the map is open'}</p>
      <h3>Mechanism</h3><p>${d.mechanism}</p>
      <h3>Accumulates upstream</h3><p>${d.accumulates.length ? d.accumulates.map((id) => nodeById[id].name).join(', ') : 'Nothing on this map'}</p>
      <h3>Reduced downstream</h3><p>${d.reduced.length ? `${d.reduced.map((id) => nodeById[id].name).join(', ')}; products: ` : 'Products: '}${d.reducedProducts.join(', ')}</p>
      <h3>Diversion</h3><p>${d.diversion}</p>
      <h3>Triggers</h3><ul>${d.triggers.map((t) => `<li>${t}</li>`).join('')}</ul>
      <h3>Clinical findings</h3><ul>${d.findings.map((t) => `<li>${t}</li>`).join('')}</ul>
      <div class="stat-grid"><div class="stat"><div class="v">${a.correct}/${a.total}</div><div class="l">questions</div></div>
      <div class="stat"><div class="v">${fmtTime(timeSec)}</div><div class="l">time</div></div>
      <div class="stat"><div class="v">${a.visitedSet.size}</div><div class="l">plazas visited</div></div></div>
      ${next ? `<p>Next up: <b>${next.title}</b>.</p>` : ''}`, [{ label: 'Close case', value: true }]);
    this.cleanup();
    this.updateHud();
  }

  // ------------------------------------------------------------ HUD
  updateHud() {
    const a = this.active;
    if (!a) {
      this.hud.setMission({ name: 'Free exploration', objective: 'Follow the reaction roads through Glycolysis Valley. Press <kbd>E</kbd> near a sign to read it, <kbd>Tab</kbd> for missions.' });
      this.hud.setLedger(null);
      return;
    }
    const m = a.mission;
    this.hud.setLedger(m.type === 'delivery' && a.phase !== 'pickup' ? a.ledger : null);
    if (m.type === 'delivery') {
      const route = [];
      for (const id of a.visited) route.push({ label: nodeById[id].name, state: id === a.current ? 'current' : 'done' });
      if (a.current !== m.target) route.push({ label: nodeById[m.target].name + ' (destination)', state: 'target' });
      const req = (m.requiredReactions || []).map((r) => `${a.doneReactions.has(r) ? '✔' : '○'} ${reactionById[r].enzyme}`).join(' · ');
      const half = a.halves ? ` (fragment ${Math.min(2, a.halves.delivered + 1)} of 2)` : '';
      const waiting = this.cargo?.pads[0];
      const carrying = a.phase === 'pickup' ? `Pick up the <b>${nodeById[m.start].name}</b> from the glowing pad.` :
        a.phase === 'choose' ? `Two fragments lie at the <b>${nodeById.f16bp.name}</b> junction. Pick up <b>GAP</b> or <b>DHAP</b> and take it down its own road.` :
        a.phase === 'fetch' ? `First fragment delivered. Go back to the <b>${nodeById.f16bp.name}</b> junction for the <b>${waiting ? nodeById[waiting.id].name : 'other'}</b> fragment.` :
        a.phase === 'carry' ? `Carrying: <b>${nodeById[this.cargo?.heldId || a.current].name}</b>${half} · deliver to <b>${nodeById[m.target].name}</b>.` :
        `Delivered to <b>${nodeById[m.target].name}</b>.`;
      this.hud.setMission({
        name: m.title,
        objective: `${carrying}${req ? `<br><span class="small">${req}</span>` : ''}`,
        route, showHint: m.guidance === 'hint' && a.phase === 'carry', showAbandon: true
      });
    } else {
      const route = m.checkpoints.map((cp, i) => ({ label: cp.title, state: i < a.checkpointIndex ? 'done' : i === a.checkpointIndex ? 'current' : undefined }));
      const cp = m.checkpoints[a.checkpointIndex];
      const closed = [...a.blocked].map((r) => reactionById[r].enzyme).join(', ');
      const objective = cp ? `Follow the beacon to <b>${nodeById[cp.at].name}</b>.<br><span class="small">${closed ? `Roads closed: ${closed}. Jump a barricade with <kbd>Space</kbd>.` : 'No road is closed in this case.'}</span>` : 'Case closed.';
      this.hud.setMission({ name: m.title, objective, route, showAbandon: true });
    }
  }

  /** State for the minimap. */
  mapState() {
    const a = this.active;
    return {
      highlighted: this.world.highlighted, blocked: this.world.blocked, beacon: this.world.beaconNode,
      visited: a ? a.visitedSet : new Set()
    };
  }
}

export { MISSIONS };
