// Starlight Survey — keyboard and mouse. WASD or arrows fly the ship, Space scans,
// E docks at home (or harvests), P pauses, R restarts, M mutes, Enter confirms.
// Clicking a body targets it for the info panel; clicking the SCAN button scans.
import {
  KEY_BRAKE, KEY_CONFIRM, KEY_INTERACT, KEY_LEFT, KEY_MUTE, KEY_PAUSE,
  KEY_RESTART, KEY_RIGHT, KEY_SCAN, KEY_THRUST,
} from './config.js';

export function createInput(canvas, hooks) {
  const held = new Set();
  const pressed = new Set(); // keys hit since the last frame was read
  let mouse = { x: 0, y: 0, down: false, clicked: false };

  function codeOf(event) {
    return event.code;
  }
  function onKeyDown(event) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
    if (KEY_MUTE.includes(event.code)) hooks.onMute?.();
    if (KEY_PAUSE.includes(event.code)) hooks.onPause?.();
    if (KEY_RESTART.includes(event.code)) hooks.onRestart?.();
    if (KEY_CONFIRM.includes(event.code)) hooks.onConfirm?.();
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
  }
  function onMouseDown(event) {
    onMouseMove(event);
    mouse.down = true;
    mouse.clicked = true;
    hooks.onClick?.(mouse.x, mouse.y);
  }
  function onMouseUp() {
    mouse.down = false;
  }
  function onBlur() {
    held.clear();
    mouse.down = false;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('blur', onBlur);

  function any(list) {
    return list.some((c) => held.has(c));
  }
  function pressedAny(list) {
    return list.some((c) => pressed.has(c));
  }
  return {
    /** The ship controls for this frame; call once per frame. */
    read() {
      const state = {
        thrust: any(KEY_THRUST),
        brake: any(KEY_BRAKE),
        left: any(KEY_LEFT),
        right: any(KEY_RIGHT),
        scan: any(KEY_SCAN) || mouse.down,
        interact: pressedAny(KEY_INTERACT),
        confirm: pressedAny(KEY_CONFIRM),
        restart: pressedAny(KEY_RESTART),
        mouse: { ...mouse },
      };
      pressed.clear();
      mouse.clicked = false;
      return state;
    },
    /** The last click position, if the mouse was clicked since the last read. */
    clickPosition() {
      return mouse.clicked ? { x: mouse.x, y: mouse.y } : null;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
