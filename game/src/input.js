// Keyboard and mouse input. Keys are tracked by code; clicks are reported
// with canvas coordinates so the game can hit-test its own buttons.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let mouseX = 0;
  let mouseY = 0;
  let clickX = null;
  let clickY = null;
  const clickQueue = [];

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  function toCanvas(e) {
    const r = canvas.getBoundingClientRect();
    const sx = canvas.width / r.width;
    const sy = canvas.height / r.height;
    return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    mouseX = p.x;
    mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toCanvas(e);
    clickX = p.x;
    clickY = p.y;
    clickQueue.push({ x: p.x, y: p.y });
  });

  return {
    down(code) {
      return keys.has(code);
    },
    // True once, on the frame the key went down.
    wasPressed(code) {
      return pressed.has(code);
    },
    endFrame() {
      pressed.clear();
      clickX = null;
      clickY = null;
      clickQueue.length = 0;
    },
    mouse() {
      return { x: mouseX, y: mouseY };
    },
    // True once, on the frame the click landed inside the rect.
    clickedIn(rect) {
      for (const c of clickQueue) {
        if (c.x >= rect.x && c.x <= rect.x + rect.w && c.y >= rect.y && c.y <= rect.y + rect.h) return true;
      }
      return false;
    },
    anyClick() {
      return clickQueue.length > 0;
    },
  };
}
