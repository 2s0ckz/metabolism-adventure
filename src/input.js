// Keyboard, mouse and touch state. UI code can set `input.suspended = true`
// while a modal is open so the explorer stops moving.
//
// Touch: a finger that starts inside the joystick pad walks; any other finger
// drags to look. Pushing the joystick to its rim runs.
export class Input {
  constructor(canvas, { joystick = null } = {}) {
    this.keys = new Set();
    this.suspended = false;
    this.dragging = false;
    this.dragDX = 0;
    this.dragDY = 0;
    this.wheel = 0;
    this.pressed = new Set();
    this.listeners = {};
    this.canvas = canvas;
    this.pointerLockWanted = false;
    this.lockRefused = false;
    this.isTouch = window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;
    this.joy = { el: joystick, knob: joystick?.querySelector('.knob'), id: null, x: 0, z: 0, cx: 0, cy: 0, radius: 44 };
    this.lookTouch = { id: null, x: 0, y: 0 };

    window.addEventListener('keydown', (e) => {
      if (isTypingTarget(e.target)) return;
      const k = e.key.toLowerCase();
      if (['tab', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) || k === ' ') e.preventDefault();
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      this.emit('keydown', k, e);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => { this.keys.clear(); this.resetTouch(); });

    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0 && e.button !== 2) return;
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      if (this.pointerLockWanted && document.pointerLockElement !== canvas && !this.suspended && !this.lockRefused) {
        Promise.resolve().then(() => canvas.requestPointerLock({ unadjustedMovement: false })).catch(() => { this.lockRefused = true; });
      }
    });
    window.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === canvas) {
        this.dragDX += e.movementX;
        this.dragDY += e.movementY;
        return;
      }
      if (!this.dragging) return;
      this.dragDX += e.clientX - this.lastX;
      this.dragDY += e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    window.addEventListener('mouseup', () => { this.dragging = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => { this.wheel += e.deltaY; e.preventDefault(); }, { passive: false });

    // ---- touch ------------------------------------------------------------------
    const onStart = (e) => {
      for (const t of e.changedTouches) {
        if (this.joy.el && this.joy.id === null && this.inJoystick(t)) {
          const r = this.joy.el.getBoundingClientRect();
          this.joy.id = t.identifier;
          this.joy.cx = r.left + r.width / 2;
          this.joy.cy = r.top + r.height / 2;
          this.joy.radius = r.width / 2;
          this.joy.el.classList.add('active');
          this.moveJoystick(t);
        } else if (this.lookTouch.id === null) {
          this.lookTouch.id = t.identifier;
          this.lookTouch.x = t.clientX;
          this.lookTouch.y = t.clientY;
        }
      }
      if (e.target === canvas || this.joy.el?.contains(e.target)) e.preventDefault();
    };
    const onMove = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.joy.id) this.moveJoystick(t);
        else if (t.identifier === this.lookTouch.id) {
          this.dragDX += (t.clientX - this.lookTouch.x) * 1.6;
          this.dragDY += (t.clientY - this.lookTouch.y) * 1.6;
          this.lookTouch.x = t.clientX;
          this.lookTouch.y = t.clientY;
        }
      }
      if (this.joy.id !== null || this.lookTouch.id !== null) e.preventDefault();
    };
    const onEnd = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.joy.id) this.releaseJoystick();
        else if (t.identifier === this.lookTouch.id) this.lookTouch.id = null;
      }
    };
    for (const target of [canvas, joystick].filter(Boolean)) {
      target.addEventListener('touchstart', onStart, { passive: false });
    }
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);
  }

  inJoystick(t) {
    const r = this.joy.el.getBoundingClientRect();
    const pad = 24;
    return t.clientX >= r.left - pad && t.clientX <= r.right + pad && t.clientY >= r.top - pad && t.clientY <= r.bottom + pad;
  }
  moveJoystick(t) {
    let dx = t.clientX - this.joy.cx, dy = t.clientY - this.joy.cy;
    const len = Math.hypot(dx, dy);
    const max = this.joy.radius;
    if (len > max) { dx *= max / len; dy *= max / len; }
    this.joy.x = dx / max;
    this.joy.z = -dy / max;
    if (this.joy.knob) this.joy.knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  releaseJoystick() {
    this.joy.id = null; this.joy.x = 0; this.joy.z = 0;
    if (this.joy.knob) this.joy.knob.style.transform = '';
    this.joy.el?.classList.remove('active');
  }
  resetTouch() { this.releaseJoystick(); this.lookTouch.id = null; }

  get locked() { return document.pointerLockElement === this.canvas; }
  releasePointer() { if (this.locked) document.exitPointerLock?.(); }

  on(evt, fn) { (this.listeners[evt] ||= []).push(fn); }
  emit(evt, ...args) { for (const fn of this.listeners[evt] || []) fn(...args); }

  down(k) { return !this.suspended && this.keys.has(k); }

  /** True while the joystick is pushed to its rim (touch "run"). */
  get joystickRunning() { return Math.hypot(this.joy.x, this.joy.z) > 0.9; }

  /** Movement vector: x = strafe, z = forward (-1 .. 1), from WASD or the joystick. */
  moveAxis() {
    if (this.suspended) return { x: 0, z: 0 };
    let x = 0, z = 0;
    if (this.keys.has('w')) z += 1;
    if (this.keys.has('s')) z -= 1;
    if (this.keys.has('a')) x -= 1;
    if (this.keys.has('d')) x += 1;
    if (this.joy.id !== null) { x += this.joy.x; z += this.joy.z; }
    const len = Math.hypot(x, z);
    if (len < 0.12) return { x: 0, z: 0 };
    return len > 1 ? { x: x / len, z: z / len } : { x, z };
  }

  /** Arrow keys turn the view: x = turn right (+1) / left (-1), y = look up (+1) / down (-1). */
  turnAxis() {
    if (this.suspended) return { x: 0, y: 0 };
    let x = 0, y = 0;
    if (this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('arrowright')) x += 1;
    if (this.keys.has('arrowup')) y += 1;
    if (this.keys.has('arrowdown')) y -= 1;
    return { x, y };
  }

  consumeLook() {
    const r = { dx: this.dragDX, dy: this.dragDY, wheel: this.wheel };
    this.dragDX = 0; this.dragDY = 0; this.wheel = 0;
    return r;
  }

  endFrame() { this.pressed.clear(); }
}

function isTypingTarget(el) {
  return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
}
