// Keep movement independent of the shot pointer so both thumbs can play.
export function bindTouch(game) {
  const stick = document.getElementById('stick');
  const thumb = stick.firstElementChild;
  let moving = null;
  const shots = new Map();

  function resetStick() {
    moving = null;
    game.stick.x = game.stick.z = 0;
    thumb.style.transform = '';
  }

  function move(e) {
    if (e.pointerId !== moving) return;
    const box = stick.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const z = e.clientY - box.top - box.height / 2;
    const radius = box.width * 0.32;
    const length = Math.hypot(x, z);
    const scale = length < 5 ? 0 : 1 / Math.max(length, radius);
    game.stick.x = x * scale;
    game.stick.z = z * scale;
    thumb.style.transform = `translate(${game.stick.x * radius}px,${game.stick.z * radius}px)`;
  }

  stick.onpointerdown = (e) => {
    if (moving !== null) return;
    moving = e.pointerId;
    stick.setPointerCapture(moving);
    move(e);
  };
  stick.onpointermove = move;
  stick.onlostpointercapture = (e) => {
    if (e.pointerId === moving) resetStick();
  };
  for (const btn of document.querySelectorAll('[data-action]')) {
    btn.onpointerdown = (e) => {
      e.preventDefault();
      if (shots.has(btn)) return;
      btn.setPointerCapture(e.pointerId);
      const code = game.keybinds[btn.dataset.action];
      shots.set(btn, { id: e.pointerId, code });
      btn.classList.add('pressed');
      game.pressKey(code);
    };
    btn.onlostpointercapture = (e) => {
      const shot = shots.get(btn);
      if (shot?.id !== e.pointerId) return;
      btn.classList.remove('pressed');
      shots.delete(btn);
      game.releaseKey(shot.code);
    };
    btn.onpointercancel = () => game.clearInput();
  }
  return () => {
    resetStick();
    for (const btn of shots.keys()) btn.classList.remove('pressed');
    shots.clear();
  };
}
