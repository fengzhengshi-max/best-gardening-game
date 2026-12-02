// Sprout Hollow — input.js
// One file, one job: keyboard + mouse state for the garden.
// The game polls this each frame; clicks are queued so none is lost.

export function createInput(canvas) {
  const input = {
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicks: [],          // {x, y} consumed by the game each frame
    keys: new Set(),     // currently held keys (lowercase)
    pressed: [],         // keys pressed since last poll (lowercase)
  };

  function toLocal(e) {
    const r = canvas.getBoundingClientRect();
    const sx = canvas.width / r.width;
    const sy = canvas.height / r.height;
    return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
  }

  canvas.addEventListener("mousemove", (e) => {
    const p = toLocal(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener("mousedown", (e) => {
    const p = toLocal(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.clicks.push(p);
  });
  window.addEventListener("mouseup", () => { input.mouseDown = false; });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
      e.preventDefault();
    }
    if (!e.repeat) input.pressed.push(k);
    input.keys.add(k);
  });
  window.addEventListener("keyup", (e) => {
    input.keys.delete(e.key.toLowerCase());
  });

  // Drain the queues after the game has read them this frame.
  input.endFrame = function endFrame() {
    input.clicks.length = 0;
    input.pressed.length = 0;
  };

  return input;
}
