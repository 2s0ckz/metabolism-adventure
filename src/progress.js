// Player progress persisted in localStorage: completions, best runs, and when
// each mission was last done (used for spaced "due for review" prompts).
const KEY = 'metabolism-adventure.progress.v1';
const REVIEW_INTERVALS_DAYS = [1, 3, 7, 14, 30]; // spacing grows with each completion

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || { missions: {} }; }
  catch { return { missions: {} }; }
}
function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
}

export const progress = {
  state: load(),

  get(id) { return this.state.missions[id] || null; },

  record(id, { wrongTurns = 0, timeSec = 0, correct = 0, total = 0 }) {
    const m = this.state.missions[id] || { completions: 0 };
    m.completions += 1;
    m.last = new Date().toISOString();
    m.lastRun = { wrongTurns, timeSec, correct, total };
    if (!m.best || wrongTurns < m.best.wrongTurns || (wrongTurns === m.best.wrongTurns && timeSec < m.best.timeSec)) {
      m.best = { wrongTurns, timeSec };
    }
    this.state.missions[id] = m;
    save(this.state);
  },

  isDone(id) { return !!this.get(id)?.completions; },

  /** Days until this mission is due for review; <= 0 means due now. */
  daysUntilDue(id) {
    const m = this.get(id);
    if (!m) return null;
    const interval = REVIEW_INTERVALS_DAYS[Math.min(m.completions - 1, REVIEW_INTERVALS_DAYS.length - 1)];
    const due = new Date(m.last).getTime() + interval * 86400e3;
    return (due - Date.now()) / 86400e3;
  },

  /** 0..3 stars: based on best wrong-turn count. */
  mastery(id) {
    const m = this.get(id);
    if (!m) return 0;
    if (m.best.wrongTurns === 0 && m.completions >= 2) return 3;
    if (m.best.wrongTurns === 0) return 2;
    return 1;
  },

  reset() { this.state = { missions: {} }; save(this.state); }
};
