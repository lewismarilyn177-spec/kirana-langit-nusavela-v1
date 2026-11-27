// Keyboard + mouse controls: the pointer steers pitch and roll, keys drive throttle and camera.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pointerActive = false;
    this.pointerX = 0;
    this.pointerY = 0;
    this.taps = [];
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keys.add(event.code);
      this.taps.push(event.code);
      if (['ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    canvas.addEventListener('mousedown', () => {
      this.pointerActive = true;
      canvas.requestPointerLock?.();
    });
    window.addEventListener('mouseup', () => { this.pointerActive = false; });
    window.addEventListener('mousemove', (event) => {
      if (!this.pointerActive) return;
      this.pointerX += event.movementX / 400;
      this.pointerY += event.movementY / 400;
    });
    window.addEventListener('blur', () => this.keys.clear());
  }

  /** Pitch (nose down positive) and roll axes in -1..1, from pointer plus arrows. */
  steer() {
    let roll = this.pointerX;
    let pitch = this.pointerY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) roll -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) roll += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) pitch -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) pitch += 1;
    return { pitch: clamp(pitch, -1, 1), roll: clamp(roll, -1, 1) };
  }

  throttleAxis() {
    let axis = 0;
    if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) axis += 1;
    if (this.keys.has('ControlLeft') || this.keys.has('ControlRight')) axis -= 1;
    return axis;
  }

  flaps() { return this.keys.has('KeyF'); }

  brake() { return this.keys.has('KeyB'); }

  /** True once per physical key press, for toggles and menu actions. */
  pressed(code) {
    const at = this.taps.indexOf(code);
    if (at === -1) return false;
    this.taps.splice(at, 1);
    return true;
  }

  settle() {
    this.pointerX = relax(this.pointerX);
    this.pointerY = relax(this.pointerY);
  }
}

function clamp(value, low, high) { return value < low ? low : value > high ? high : value; }

function relax(value) { return Math.abs(value) < 0.02 ? 0 : value * 0.9; }
