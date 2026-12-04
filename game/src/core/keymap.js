// Key bindings: one table maps physical keys to game actions, so the control
// scheme lives in exactly one place.
export const KEYMAP = {
  thrustUp: ['KeyW', 'ArrowUp'],
  thrustDown: ['KeyS', 'ArrowDown'],
  thrustLeft: ['KeyA', 'ArrowLeft'],
  thrustRight: ['KeyD', 'ArrowRight'],
  afterburner: ['Space'],
  scan: ['KeyE'],
  autopilotTarget: ['KeyT'],
  autopilotHome: ['KeyH'],
  restart: ['KeyR'],
  pause: ['KeyP', 'Escape'],
  confirm: ['Enter', 'NumpadEnter'],
  mute: ['KeyM'],
};

export function keyIn(list, code) {
  for (let i = 0; i < list.length; i += 1) if (list[i] === code) return true;
  return false;
}
