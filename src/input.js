// Keyboard and mouse state. UI code can call `input.suspended = true` while a
// modal is open so the character stops moving.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.suspended = false;
    this.dragging = false;
    this.dragDX = 0;
    this.dragDY = 0;
    this.wheel = 0;
    this.pressed = new Set(); // keys pressed this frame (consumed by update())
    this.listeners = {};

    window.addEventListener('keydown', (e) => {
      if (isTypingTarget(e.target)) return;
      const k = e.key.toLowerCase();
      if (['tab', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) || k === ' ') e.preventDefault();
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      this.emit('keydown', k, e);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());

    this.canvas = canvas;
    this.pointerLockWanted = false;
    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0 && e.button !== 2) return;
      // dragging always turns the view; capturing the pointer (when the browser allows it) makes it free-look
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      if (this.pointerLockWanted && document.pointerLockElement !== canvas && !this.suspended && !this.lockRefused) {
        // with an options object the browser returns a promise we can catch; embedded pages refuse capture and dragging still works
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

    // touch: single finger drag looks around
    canvas.addEventListener('touchstart', (e) => { const t = e.touches[0]; this.dragging = true; this.lastX = t.clientX; this.lastY = t.clientY; }, { passive: true });
    canvas.addEventListener('touchmove', (e) => { const t = e.touches[0]; this.dragDX += t.clientX - this.lastX; this.dragDY += t.clientY - this.lastY; this.lastX = t.clientX; this.lastY = t.clientY; }, { passive: true });
    canvas.addEventListener('touchend', () => { this.dragging = false; });
  }

  get locked() { return document.pointerLockElement === this.canvas; }
  releasePointer() { if (this.locked) document.exitPointerLock?.(); }

  on(evt, fn) { (this.listeners[evt] ||= []).push(fn); }
  emit(evt, ...args) { for (const fn of this.listeners[evt] || []) fn(...args); }

  down(k) { return !this.suspended && this.keys.has(k); }

  /** Movement vector from WASD: x = strafe, z = forward (-1 .. 1). */
  moveAxis() {
    if (this.suspended) return { x: 0, z: 0 };
    let x = 0, z = 0;
    if (this.keys.has('w')) z += 1;
    if (this.keys.has('s')) z -= 1;
    if (this.keys.has('a')) x -= 1;
    if (this.keys.has('d')) x += 1;
    const len = Math.hypot(x, z);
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

  /** Consume accumulated drag / wheel deltas. */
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
