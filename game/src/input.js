// input.js — keyboard and mouse state for the one game loop. Keys are held
// in a set; the loop asks what is down, and shot staging asks for silence.

export class Input {
  constructor(canvas) {
    this.down = new Set();
    this.pressed = new Set(); // edges: went down since the last frame
    this.mouse = { x: 0, y: 0, clicked: false, cx: 0, cy: 0 };
    this.anyKeyAt = -Infinity;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
      this.anyKeyAt = performance.now();
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.clicked = true;
      this.mouse.cx = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.cy = ((e.clientY - r.top) / r.height) * canvas.height;
      this.anyKeyAt = performance.now();
    });
  }

  held(...codes) {
    return codes.some((c) => this.down.has(c));
  }

  tapped(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
