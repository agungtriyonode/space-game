// Keyboard + mouse input, read once per frame. The world never sees DOM events:
// main.js polls this and hands the world a plain input snapshot.
import { KEYMAP, keyIn } from './keymap.js';

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered: cleared by takePressed()
  let mouse = { x: 0, y: 0, clicked: false, down: false };

  function onKeyDown(e) {
    if (keyIn(KEYMAP.afterburner, e.code) || keyIn(KEYMAP.thrustUp, e.code) || keyIn(KEYMAP.thrustDown, e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onMouseMove(e) {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  }
  function onMouseDown(e) {
    onMouseMove(e);
    mouse.down = true;
    mouse.clicked = true;
  }
  function onMouseUp() {
    mouse.down = false;
  }
  function onBlur() {
    keys.clear();
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  function down(action) {
    const list = KEYMAP[action];
    for (let i = 0; i < list.length; i += 1) if (keys.has(list[i])) return true;
    return false;
  }

  /** Thrust vector from WASD/arrows, normalised; {x, y} each in [-1, 1]. */
  function thrustVector() {
    let x = 0;
    let y = 0;
    if (down('thrustLeft')) x -= 1;
    if (down('thrustRight')) x += 1;
    if (down('thrustUp')) y -= 1;
    if (down('thrustDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.sqrt(2);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  /** Edge-triggered keys since the last call; also clears the mouse click flag. */
  function takePressed() {
    const out = new Set(pressed);
    pressed.clear();
    const click = mouse.clicked;
    mouse.clicked = false;
    return { keys: out, click, mouseX: mouse.x, mouseY: mouse.y };
  }

  function wasPressed(set, action) {
    const list = KEYMAP[action];
    for (let i = 0; i < list.length; i += 1) if (set.has(list[i])) return true;
    return false;
  }

  return { down, thrustVector, takePressed, wasPressed };
}
