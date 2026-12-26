// Keyboard and pointer input: held keys give a movement vector, one-shot presses are queued as
// named actions and taken once per frame by the loop.

const MOVE = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
const ACTIONS = {
  KeyE: 'use', KeyM: 'map', Tab: 'map', KeyP: 'pause', Escape: 'pause',
  Enter: 'confirm', Space: 'confirm', KeyR: 'restart',
};

export function createInput(target, onFirstGesture) {
  const held = new Set();
  const queue = new Set();
  const gesture = () => onFirstGesture && onFirstGesture();

  window.addEventListener('keydown', (e) => {
    if (MOVE[e.code]) held.add(e.code);
    else if (ACTIONS[e.code]) {
      if (!e.repeat) queue.add(ACTIONS[e.code]);
    } else return;
    e.preventDefault();
    gesture();
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());
  target.addEventListener('pointerdown', () => {
    queue.add('confirm');
    gesture();
  });

  return {
    direction() {
      let x = 0;
      let y = 0;
      for (const code of held) {
        x += MOVE[code][0];
        y += MOVE[code][1];
      }
      return { x: Math.sign(x), y: Math.sign(y) };
    },
    take(name) {
      const had = queue.has(name);
      queue.delete(name);
      return had;
    },
    clear() {
      queue.clear();
    },
  };
}
