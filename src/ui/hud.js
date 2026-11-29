import { REGIONS, PATHWAY_LABELS } from '../data/pathways.js';
import { nodeById, reactionById, outgoing } from '../graph.js';
import { DEFICIENCIES } from '../data/deficiencies.js';

const $ = (id) => document.getElementById(id);

export class HUD {
  constructor() {
    this.el = {
      missionName: $('mission-name'), objective: $('mission-objective'), route: $('mission-route'),
      stats: $('mission-stats'), hint: $('btn-hint'), abandon: $('btn-abandon'), missions: $('btn-missions'),
      locName: $('location-name'), locDetail: $('location-detail'), toasts: $('toast-area'),
      inspect: $('inspect-card'), inspectContent: $('inspect-content'), minimapWrap: $('minimap-wrap')
    };
    this.el.inspect.querySelector('[data-close]').addEventListener('click', () => this.hideInspect());
    this.fade = document.createElement('div');
    this.fade.className = 'fade';
    document.body.appendChild(this.fade);
  }

  setMission({ name, objective, route = [], stats = '', showHint = false, showAbandon = false }) {
    this.el.missionName.textContent = name;
    this.el.objective.innerHTML = objective;
    this.el.route.innerHTML = '';
    for (const step of route) {
      const li = document.createElement('li');
      li.textContent = step.label;
      if (step.state) li.classList.add(step.state);
      this.el.route.appendChild(li);
    }
    this.el.stats.textContent = stats;
    this.el.hint.hidden = !showHint;
    this.el.abandon.hidden = !showAbandon;
    const tbHint = document.getElementById('tb-hint');
    if (tbHint) tbHint.hidden = !showHint;
  }

  setStats(text) { this.el.stats.textContent = text; }

  /** Action prompt above the location bar ("Pick up Glucose"), or null to hide. */
  setPrompt(text) {
    const el = document.getElementById('prompt');
    if (!el) return;
    if (!text) { el.hidden = true; return; }
    const html = `<kbd>E</kbd> ${text}`;
    if (el.innerHTML !== html) el.innerHTML = html;
    el.hidden = false;
    const tb = document.getElementById('tb-inspect');
    if (tb) tb.querySelector('span').textContent = text.split(' ')[0];
  }

  clearPromptLabel() {
    const tb = document.getElementById('tb-inspect');
    if (tb) tb.querySelector('span').textContent = 'Inspect';
  }

  setLocation(name, detail) {
    if (this.el.locName.textContent !== name) this.el.locName.textContent = name;
    if (this.el.locDetail.innerHTML !== detail) this.el.locDetail.innerHTML = detail;
  }

  toast(text, kind = 'info', ms = 3500) {
    const t = document.createElement('div');
    t.className = `toast ${kind}`;
    t.innerHTML = text;
    this.el.toasts.appendChild(t);
    while (this.el.toasts.children.length > 3) this.el.toasts.firstChild.remove();
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity 0.4s'; setTimeout(() => t.remove(), 400); }, ms);
  }

  flashFade(cb) {
    this.fade.classList.add('on');
    setTimeout(() => { cb && cb(); setTimeout(() => this.fade.classList.remove('on'), 120); }, 360);
  }

  toggleMinimap() { this.el.minimapWrap.classList.toggle('hidden'); }

  // ---- inspect card ---------------------------------------------------------
  showInspectNode(nodeId, blocked) {
    const m = nodeById[nodeId];
    const region = REGIONS[m.region];
    const outs = outgoing(nodeId);
    const defs = DEFICIENCIES.filter((d) => d.accumulates.includes(nodeId) || d.reduced.includes(nodeId));
    let html = `<h2>${m.name} <span class="muted small">(${m.abbr})</span></h2>
      <span class="tag region">${region.name}</span><span class="tag">${m.compartment}</span>
      <p>${m.blurb}</p>
      <h3>Roads from here</h3><ul>`;
    for (const o of outs) {
      const r = o.reaction;
      const isBlocked = blocked.has(r.id);
      html += `<li>${isBlocked ? '<span class="tag block">closed</span>' : ''}<b>${r.enzyme}</b> → ${nodeById[o.to].name}
        <span class="tag ${r.reversible ? 'rev' : 'irr'}">${r.reversible ? 'reversible' : 'one-way'}</span></li>`;
    }
    html += '</ul>';
    if (m.gateway) html += `<p class="muted">The gate here leads to <b>${m.gateway}</b>, a world not yet built.</p>`;
    if (defs.length) {
      html += '<h3>Clinical links</h3><ul>';
      for (const d of defs) html += `<li><b>${d.name}</b>: ${d.accumulates.includes(nodeId) ? 'accumulates' : 'reduced'}</li>`;
      html += '</ul>';
    }
    this.el.inspectContent.innerHTML = html;
    this.el.inspect.hidden = false;
  }

  showInspectEdge(reactionId, blocked) {
    const r = reactionById[reactionId];
    const from = nodeById[r.from], to = nodeById[r.to];
    const defs = DEFICIENCIES.filter((d) => d.blocks.includes(r.id));
    let html = `<h2>${r.enzyme}</h2>
      <span class="tag ${r.reversible ? 'rev' : 'irr'}">${r.reversible ? 'reversible' : 'one-way'}</span>
      <span class="tag">${PATHWAY_LABELS[r.pathway] || r.pathway}</span>
      ${r.rateLimiting ? '<span class="tag region">rate-limiting</span>' : ''}
      ${blocked.has(r.id) ? '<span class="tag block">road closed</span>' : ''}
      <p><b>${from.name}</b> ${r.reversible ? '⇌' : '→'} <b>${to.name}</b></p>`;
    if (r.inputs?.length || r.outputs?.length) {
      html += `<p class="muted small">${r.inputs?.length ? 'Uses: ' + r.inputs.join(', ') : ''}${r.inputs?.length && r.outputs?.length ? ' · ' : ''}${r.outputs?.length ? 'Makes: ' + r.outputs.join(', ') : ''}</p>`;
    }
    if (r.notes) html += `<p>${r.notes}</p>`;
    if (r.regulation) html += `<h3>Regulation</h3><p>${r.regulation}</p>`;
    if (r.bypassOf) html += `<p class="muted small">Bypasses the one-way ${reactionById[r.bypassOf].enzyme} road.</p>`;
    if (defs.length) {
      html += '<h3>Deficiency</h3>';
      for (const d of defs) html += `<p><b>${d.name}</b> (${d.inheritance.split('.')[0]}). ${d.findings[0]}.</p>`;
    }
    this.el.inspectContent.innerHTML = html;
    this.el.inspect.hidden = false;
  }

  hideInspect() { this.el.inspect.hidden = true; }
  get inspectOpen() { return !this.el.inspect.hidden; }
}
