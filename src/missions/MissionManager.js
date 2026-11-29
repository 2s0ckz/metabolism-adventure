import { MISSIONS } from '../data/missions.js';
import { getDeficiency } from '../data/deficiencies.js';
import { NODE_POSITIONS, WORLD } from '../data/layout.js';
import { nodeById, reactionById, explainMove, routeVia, edgesForPath } from '../graph.js';
import { progress } from '../progress.js';
import { showDialog, askQuestion, showCustom, closeModal } from '../ui/modal.js';

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class MissionManager {
  constructor({ world, player, hud, sound, cargo }) {
    this.world = world;
    this.player = player;
    this.hud = hud;
    this.sound = sound || { play() {} };
    this.cargo = cargo;      // the molecule you carry on deliveries
    this.active = null;       // { mission, current, visited, wrongTurns, startTime, doneReactions, checkpointIndex, correct, total }
    this.insideNode = null;   // node the player currently stands on
    this.hintTimer = 0;
    this.updateHud();
  }

  // ------------------------------------------------------------ unlock logic
  isUnlocked(m) {
    return !m.unlockAfter || progress.isDone(m.unlockAfter);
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
      const meta = p ? `Best: ${p.best.wrongTurns} wrong turn${p.best.wrongTurns === 1 ? '' : 's'}, ${fmtTime(p.best.timeSec)} · last ${new Date(p.last).toLocaleDateString()}` :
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
      <p class="muted">Missions unlock in order. ${dueCount ? `<b>${dueCount}</b> mission${dueCount > 1 ? 's are' : ' is'} due for a spaced review.` : 'Replaying old routes without guidance builds spatial memory.'}</p>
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

    this.active = {
      mission, blocked, current: mission.start, visited: [mission.start], visitedSet: new Set([mission.start]),
      wrongTurns: 0, startTime: performance.now(), doneReactions: new Set(), checkpointIndex: 0, correct: 0, total: 0,
      log: [], phase: mission.type === 'delivery' ? 'pickup' : 'investigate'
    };
    if (mission.type === 'delivery' && this.cargo) {
      this.cargo.clear();
      this.cargo.spawnAt(mission.start, mission.start);
      this.cargo.showDropoff(mission.target, mission.target);
    }
    const p = NODE_POSITIONS[mission.start];
    this.hud.flashFade(() => {
      // spawn on the ring right beside the pick-up pad
      this.player.teleport(p.x + WORLD.plazaInner + 0.9, p.z + 2.2);
      this.insideNode = mission.start;
    });
    await showDialog(`<h2>${mission.title}</h2><p>${mission.intro}</p>` +
      (mission.type === 'delivery' ? `<p class="muted small">Start: <b>${nodeById[mission.start].name}</b> · Destination: <b>${nodeById[mission.target].name}</b>${mission.requiredReactions ? ` · Must use: ${mission.requiredReactions.map((r) => reactionById[r].enzyme).join(', ')}` : ''}</p><p class="small">Pick the molecule up from the glowing pad (<kbd>E</kbd>), walk it along the enzyme roads (each enzyme transforms what you carry), and set it down on the delivery pad at the destination.</p>` :
        `<p class="muted small">Active disorder: <b>${def.name}</b>. Roads closed: ${def.blocks.map((r) => reactionById[r].enzyme).join(', ')}.</p>`),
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
    const a = this.active;
    if (!a || a.mission.type !== 'delivery' || !this.cargo) return null;
    const p = this.player.position;
    if (a.phase === 'pickup' && this.cargo.canPickUp(p)) return { kind: 'pickup', label: `Pick up ${nodeById[a.mission.start].name}` };
    if (a.phase === 'fetch' && this.cargo.canPickUp(p)) return { kind: 'pickup2', label: `Pick up ${nodeById[a.halves.otherId].name}` };
    if (a.phase === 'carry' && a.current === a.mission.target && this.cargo.canDeliver(p, a.mission.target)) {
      const required = a.mission.requiredReactions || [];
      if (required.every((r) => a.doneReactions.has(r))) {
        const n = a.halves ? ` (${a.halves.delivered + 1} of 2)` : '';
        return { kind: 'deliver', label: `Deliver ${nodeById[a.mission.target].name}${n}` };
      }
    }
    return null;
  }

  /** Returns true when the key press was consumed by a pick-up or delivery. */
  interact() {
    const it = this.interaction();
    if (!it) return false;
    const a = this.active;
    if (it.kind === 'pickup') {
      this.cargo.pickUp();
      a.phase = 'carry';
      a.startTime = performance.now();
      this.sound.play('pickup');
      this.hud.toast(`You are carrying <b>${nodeById[a.mission.start].name}</b>. Follow the enzyme roads to <b>${nodeById[a.mission.target].name}</b>.`, 'ok', 4500);
      this.refreshGuidance();
      this.updateHud();
    } else if (it.kind === 'pickup2') {
      // the second triose: carry it down the same valley
      this.cargo.pickUp();
      a.phase = 'carry';
      a.current = a.halves.otherNode;
      a.visited.push(a.halves.otherNode);
      a.visitedSet.add(a.halves.otherNode);
      this.cargo.showDropoff(a.mission.target, a.mission.target);
      this.sound.play('pickup');
      this.hud.toast(`Second half in hand: <b>${nodeById[a.halves.otherId].name}</b>. Take it down to <b>${nodeById[a.mission.target].name}</b> as well.`, 'ok', 5000);
      this.refreshGuidance();
      this.updateHud();
    } else if (it.kind === 'deliver') {
      if (a.halves && a.halves.delivered === 0) {
        // first of two halves: go back for the other triose
        a.halves.delivered = 1;
        this.cargo.deliver();
        a.phase = 'fetch';
        this.sound.play('checkpoint');
        this.hud.toast(`One <b>${nodeById[a.mission.target].name}</b> delivered. The other half of your sugar is still waiting as <b>${nodeById[a.halves.otherId].name}</b> at the ${nodeById[a.halves.otherNode].name} plaza. Go back and fetch it.`, 'info', 8000);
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
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.refreshGuidance();
    }
    if (this.active) {
      const t = (performance.now() - this.active.startTime) / 1000;
      this.hud.setStats(`Time ${fmtTime(t)} · Wrong turns ${this.active.wrongTurns}`);
      const it = this.interaction();
      this.hud.setPrompt(it ? it.label : null);
    }
    this.cargo?.update(dt);
  }

  onArrive(nodeId) {
    const a = this.active;
    if (!a) return;
    if (a.mission.type === 'delivery') this.arriveDelivery(nodeId);
    else this.arriveClinical(nodeId);
  }

  // ------------------------------------------------------------ delivery
  arriveDelivery(nodeId) {
    const a = this.active;
    if (a.phase === 'pickup') {
      if (nodeId !== a.mission.start) this.hud.toast(`Go back to <b>${nodeById[a.mission.start].name}</b> and pick up the molecule first.`, 'info', 3500);
      return;
    }
    if (a.phase === 'fetch') {
      // empty-handed: the roads are just roads; the beacon marks where the other half waits
      if (nodeId === a.halves.otherNode) this.hud.toast(`Here it is: the <b>${nodeById[a.halves.otherId].name}</b> half. Pick it up.`, 'info', 3000);
      return;
    }
    if (a.phase === 'done') return;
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
    a.current = nodeId;
    a.visited.push(nodeId);
    a.visitedSet.add(nodeId);
    a.doneReactions.add(edge.id);
    a.log.push({ enzyme: edge.enzyme, from: a.visited[a.visited.length - 2], to: nodeId });
    // the enzyme acts on what you carry
    this.cargo?.transformTo(nodeId);
    this.sound.play('transform');
    const io = [edge.inputs?.length ? `${edge.inputs.join(', ')} in` : '', edge.outputs?.length ? `${edge.outputs.join(', ')} out` : ''].filter(Boolean).join(' · ');
    this.hud.toast(`⚗ <b>${edge.enzyme}</b> turned your ${nodeById[a.visited[a.visited.length - 2]].name} into <b>${nodeById[nodeId].name}</b>${io ? `<br><span class="muted small">${io}</span>` : ''}`, 'ok', 3500);

    // the aldolase fork splits the sugar in two: the other triose waits at its own plaza
    const forward = edge.from === a.visited[a.visited.length - 2];
    if ((edge.id === 'aldolase' || edge.id === 'aldolase_dhap') && forward && !a.halves && this.cargo) {
      const otherNode = edge.id === 'aldolase' ? 'dhap' : 'gap';
      a.halves = { delivered: 0, otherNode, otherId: otherNode };
      this.cargo.spawnAt(otherNode, otherNode);
      setTimeout(() => this.hud.toast(`<b>Aldolase split your sugar.</b> You carry the <b>${nodeById[nodeId].name}</b> half; the other three carbons went to the <b>${nodeById[otherNode].name}</b> plaza. Deliver this half, then come back for the other: one glucose, two trioses.`, 'info', 9000), 1200);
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

  refreshGuidance() {
    const a = this.active;
    if (!a) return;
    if (a.mission.type === 'clinical') {
      const cp = a.mission.checkpoints[a.checkpointIndex];
      this.world.setRoute([], null);
      this.world.setBeacon(cp ? cp.at : null);
      return;
    }
    const path = routeVia(a.current, a.mission.target, a.mission.requiredReactions || [], a.doneReactions, a.blocked);
    a.plannedPath = path;
    const edges = path ? edgesForPath(path, a.blocked) : [];
    if (a.phase === 'pickup') { this.world.setRoute([], null); this.world.setBeacon(a.mission.start); return; }
    if (a.phase === 'fetch') { this.world.setRoute([], null); this.world.setBeacon(a.halves.otherNode); return; }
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

    await showDialog(`<h2>Delivered!</h2>
      <p>${nodeById[m.start].name} → ${nodeById[m.target].name} in ${a.log.length} reactions.${a.halves ? ` <b>Both halves delivered:</b> aldolase split the six-carbon sugar into two trioses, so one ${nodeById[m.start].name} gave two ${nodeById[m.target].name}.` : ''}</p>
      <div class="stat-grid"><div class="stat"><div class="v">${fmtTime(timeSec)}</div><div class="l">time</div></div>
      <div class="stat"><div class="v">${a.wrongTurns}</div><div class="l">wrong turns</div></div>
      <div class="stat"><div class="v">${a.log.length}</div><div class="l">reactions</div></div></div>
      <p class="small">${routeHtml}</p>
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
      ${next ? `<p>Unlocked: <b>${next.title}</b>. ${next.description}</p>` : '<p>You have finished every mission in Glycolysis Valley.</p>'}
      <p class="muted small">Routes come back on the Mission Board for spaced review. Walk them again without guidance to build the map in your head.</p>`,
      [{ label: next ? 'Open mission board' : 'Explore freely', value: !!next }]).then((open) => { this.cleanup(); this.updateHud(); if (open) this.openBoard(); });
  }

  // ------------------------------------------------------------ clinical
  async arriveClinical(nodeId) {
    const a = this.active;
    const nextCp = a.mission.checkpoints[a.checkpointIndex];
    const allowedCrossing = nextCp && nextCp.crossBarrier && nextCp.at === nodeId;
    if (nodeId !== a.current) {
      const move = explainMove(a.current, nodeId, a.blocked);
      if (!move.ok && !allowedCrossing) {
        a.wrongTurns++;
        this.sound.play(move.reason === 'blocked' ? 'blocked' : 'wrong');
        this.hud.toast(`<b>${move.reason === 'blocked' ? 'Road closed.' : 'Wrong turn.'}</b> ${move.message}`, 'bad', 6000);
      } else if (move.ok) {
        a.doneReactions.add(move.edges[0].id);
      }
      a.current = nodeId;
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
      <h3>Road closed</h3><p>${d.blocks.map((r) => reactionById[r].enzyme).join(', ')}</p>
      <h3>Mechanism</h3><p>${d.mechanism}</p>
      <h3>Accumulates upstream</h3><p>${d.accumulates.map((id) => nodeById[id].name).join(', ')}</p>
      <h3>Reduced downstream</h3><p>${d.reduced.map((id) => nodeById[id].name).join(', ')}; products: ${d.reducedProducts.join(', ')}</p>
      <h3>Diversion</h3><p>${d.diversion}</p>
      <h3>Triggers</h3><ul>${d.triggers.map((t) => `<li>${t}</li>`).join('')}</ul>
      <h3>Clinical findings</h3><ul>${d.findings.map((t) => `<li>${t}</li>`).join('')}</ul>
      <div class="stat-grid"><div class="stat"><div class="v">${a.correct}/${a.total}</div><div class="l">questions</div></div>
      <div class="stat"><div class="v">${fmtTime(timeSec)}</div><div class="l">time</div></div>
      <div class="stat"><div class="v">${a.wrongTurns}</div><div class="l">closed roads hit</div></div></div>
      ${next ? `<p>Unlocked: <b>${next.title}</b>.</p>` : ''}`, [{ label: 'Close case', value: true }]);
    this.cleanup();
    this.updateHud();
  }

  // ------------------------------------------------------------ HUD
  updateHud() {
    const a = this.active;
    if (!a) {
      this.hud.setMission({ name: 'Free exploration', objective: 'Follow the reaction roads through Glycolysis Valley. Press <kbd>E</kbd> near a sign to read it, <kbd>Tab</kbd> for missions.' });
      return;
    }
    const m = a.mission;
    if (m.type === 'delivery') {
      const route = [];
      for (const id of a.visited) route.push({ label: nodeById[id].name, state: id === a.current ? 'current' : 'done' });
      if (a.current !== m.target) route.push({ label: nodeById[m.target].name + ' (destination)', state: 'target' });
      const req = (m.requiredReactions || []).map((r) => `${a.doneReactions.has(r) ? '✔' : '○'} ${reactionById[r].enzyme}`).join(' · ');
      const half = a.halves ? ` (half ${Math.min(2, a.halves.delivered + 1)} of 2)` : '';
      const carrying = a.phase === 'pickup' ? `Pick up the <b>${nodeById[m.start].name}</b> from the glowing pad.` :
        a.phase === 'fetch' ? `First half delivered. Go back to the <b>${nodeById[a.halves.otherNode].name}</b> plaza and pick up the <b>${nodeById[a.halves.otherId].name}</b> half.` :
        a.phase === 'carry' ? `Carrying: <b>${nodeById[this.cargo?.heldId || a.current].name}</b>${half} · deliver to <b>${nodeById[m.target].name}</b>.` :
        `Delivered to <b>${nodeById[m.target].name}</b>.`;
      this.hud.setMission({
        name: m.title,
        objective: `${carrying}${req ? `<br><span class="small">${req}</span>` : ''}`,
        route, showHint: m.guidance === 'hint' && a.phase === 'carry', showAbandon: true
      });
    } else {
      const route = m.checkpoints.map((cp, i) => ({ label: cp.title, state: i < a.checkpointIndex ? 'done' : i === a.checkpointIndex ? 'current' : undefined }));
      this.hud.setMission({ name: m.title, objective: `Investigate: follow the beacon to <b>${nodeById[m.checkpoints[a.checkpointIndex]?.at || m.start].name}</b>.`, route, showAbandon: true });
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
