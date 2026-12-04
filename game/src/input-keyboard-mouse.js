// Keyboard and mouse input. Keys drive the ship (W thrust, A/D turn,
// S brake, Shift boost), E or Space scans, M or Tab opens the star chart,
// and the mouse aims the scanner and plots routes by clicking a site.

export const ACTION_SCAN = 1;
export const ACTION_CHART = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_RESTART = 8;

/** Wire input listeners onto the canvas. Returns a small polling object. */
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 640, y: 360, down: false, clicked: false };
  let actions = 0;

  function press(code) {
    if (code === 'KeyE' || code === 'Space') actions |= ACTION_SCAN;
    if (code === 'KeyM' || code === 'Tab') actions |= ACTION_CHART;
    if (code === 'Enter' || code === 'Space') actions |= ACTION_CONFIRM;
    if (code === 'KeyR') actions |= ACTION_RESTART;
  }

  window.addEventListener('keydown', (event) => {
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (!keys.has(event.code)) press(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }
  canvas.addEventListener('pointermove', toCanvas);
  canvas.addEventListener('pointerdown', (event) => {
    toCanvas(event);
    mouse.down = true;
    mouse.clicked = true;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });

  return {
    /** The ship controls for this step, read fresh from the key set. */
    shipInput() {
      return {
        left: keys.has('KeyA') || keys.has('ArrowLeft'),
        right: keys.has('KeyD') || keys.has('ArrowRight'),
        thrust: keys.has('KeyW') || keys.has('ArrowUp'),
        brake: keys.has('KeyS') || keys.has('ArrowDown'),
        boost: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      };
    },
    /** Drain the one-shot actions pressed since the last call. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Mouse position in canvas pixels, plus a one-shot click flag. */
    mouseState() {
      const state = { x: mouse.x, y: mouse.y, down: mouse.down, clicked: mouse.clicked };
      mouse.clicked = false;
      return state;
    },
    /** Is any thrust key held? Used to leave the title screen. */
    anyKey() {
      return keys.size > 0;
    },
    /** Mouse position in world units, for scanner aim and route clicks. */
    worldMouse(camera) {
      return { x: mouse.x + camera.x, y: mouse.y + camera.y };
    },
    /** The scanner aim angle from the ship toward the mouse, in radians. */
    aimAngle(ship, camera) {
      return Math.atan2(mouse.y + camera.y - ship.y, mouse.x + camera.x - ship.x);
    },
  };
}

/** The control lines shown on the title screen and the chart footer. */
export const CONTROL_LINES = [
  'W / ↑  thrust      A D / ← →  turn      S / ↓  brake',
  'Shift  boost (extra fuel)      E / Space  scan site',
  'Mouse  aim scanner · click a site to plot its route',
  'M / Tab  star chart      R  restart expedition',
];
