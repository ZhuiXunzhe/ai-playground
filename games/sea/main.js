function home() {
  // 从同曲邀请回到曲库后刷新，也应留在曲库，不再自动跳进最初的邀请曲目。
  if (mode !== 'home' && location.hash.startsWith('#piano='))
    history.replaceState(null, '', location.href.split('#')[0]);
  musicOn = false;
  visit = -1;
  shine = 0;
  if (scene !== 0) scenery(0);
  library.open();
}
function back() {
  if (!shade.hidden) return closeBox();
  if (mode !== 'home') home();
  else if (online) location.href = '../index.html';
}
function act(key) {
  audio();
  if (key.startsWith('preview')) return piano.preview(+key.slice(7));
  if (key.startsWith('filter')) return library.filter(+key.slice(6));
  if (key.startsWith('p')) return piano.action(key);
  if (mode !== 'music' && !receive) return;
  switch (key) {
    case 'listen':
      music();
      break;
    case 'voice':
      instrument = (instrument + 1) % 5;
      note(instrument, 4);
      refreshMusic();
      break;
    case 'example': {
      let row = reply;
      if (row.length > 39) {
        notify('先留出 8 个音符的位置');
        break;
      }
      let p = Math.floor(Math.random() * 4);
      for (let j = 0; j < 8; j++) row.push([j * 2, (p + [0, 3, 5, 4, 2, 4, 1, 0][j]) % 9, instrument]);
      musicOn = true;
      beat = -1;
      stepAt = tide;
      refreshMusic();
      break;
    }
    case 'clear':
      reply.length = 0;
      refreshMusic();
      break;
    case 'del':
      reply.pop();
      refreshMusic();
      break;
    case 'toggle':
      musicOn = !musicOn;
      stepAt = tide;
      refreshMusic();
      break;
    case 'send':
      sendPanel();
      break;
    case 'copy':
    case 'share':
    case 'card':
      ship(key);
      break;
  }
}
document.addEventListener('click', (e) => {
  let b = e.target.closest('[data-act]');
  if (b) act(b.dataset.act);
});
$('#back').onclick = back;
$('#audio').onclick = () => {
  if (!saved.mute) piano.silence();
  saved.mute = !saved.mute;
  if (!saved.mute) audio();
  if (bus) bus.gain.value = saved.mute ? 0 : 0.55;
  soundLabel();
  save();
};
$('#close').onclick = closeBox;
shade.onclick = (e) => {
  if (e.target === shade) closeBox();
};
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!shade.hidden) closeBox();
    else if (mode !== 'home') home();
    else piano.stop();
    return;
  }
  if (!shade.hidden || e.target.closest('input,textarea')) return;
  if (mode === 'piano') return piano.keydown(e);
  if (mode === 'music' && e.code === 'Space' && !e.target.closest('button')) act('toggle');
});
function cancelStroke() {
  strokes = activeFinger = null;
  touches.clear();
}
// 旧音乐信仍可用手指续写，曲库中的触摸则交给原生滚动处理。
cv.onpointerdown = (e) => {
  if (mode !== 'music' || !shade.hidden || activeFinger !== null) return;
  audio();
  cv.setPointerCapture?.(e.pointerId);
  activeFinger = e.pointerId;
  strokes = new Set();
  cv.onpointermove(e);
};
cv.onpointermove = (e) => {
  if (e.pointerId !== activeFinger) return;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  addTone(e.clientX, e.clientY);
};
cv.onpointerup =
  cv.onpointercancel =
  cv.onlostpointercapture =
    (e) => {
      if (e.pointerId === activeFinger) cancelStroke();
    };
let last = 0,
  measure = 0,
  slow = 0,
  resizeId;
addEventListener('resize', () => {
  cancelAnimationFrame(resizeId);
  resizeId = requestAnimationFrame(fit);
});
document.addEventListener('visibilitychange', () => {
  last = 0;
  touches.clear();
  cancelStroke();
  if (document.hidden) piano.silence();
  if (document.hidden && ac) ac.suspend().catch(() => {});
  else if (!document.hidden && ac && !saved.mute) ac.resume().catch(() => {});
});
function frame(ms) {
  let dt = last ? limit((ms - last) / 1000, 0, 0.05) : 0;
  last = ms;
  if (!low && dt > 0) {
    if (dt > 0.037) slow++;
    if (++measure === 100) {
      if (slow > 45) {
        low = true;
        fit();
      }
      slow = measure = 0;
    }
  }
  let paused = !shade.hidden;
  if (!paused) {
    tide += dt;
    happy = max(0, happy - dt);
    if (mode === 'music') songTick();
    else piano.tick();
  }
  if (!paused || ms % 240 < 28) paint(paused ? 0 : dt);
  requestAnimationFrame(frame);
}
function paint(dt) {
  const t = tide,
    c = ctx;
  ocean(c, dt, mode === 'home' ? library.center() : null);
  if (mode === 'music') boardMusic(c);
  if (mode === 'home') library.paint(c);
  let f = (t - visitAt) / 8;
  if (visit > 0 && f >= 0 && f < 1) {
    let r = min(W * 0.36, H * 0.33) * (visit === 3 ? 1 : 0.65);
    visitor(c, lerp(W + 1.6 * r, -1.54 * r, f), H * (0.58 - 0.14 * sin(f * PI)), r, visit);
  }
  // 庆祝时让鲸鱼游过谱面后方，保留每个音符的可读性。
  if (mode === 'piano') piano.paint(c, dt);
  after(c, dt);
}
function init() {
  if (online && location.hash.startsWith('#sea=')) {
    location.replace('./classic/' + location.hash);
    return;
  }
  fit();
  home();
  paint(0);
  if (location.hash.startsWith('#piano=')) piano.fromLink(location.hash.slice(7));
  else if (location.hash.startsWith('#duo=')) {
    receive = checkGift(location.hash.slice(5));
    if (receive) letters();
    else notify('音乐信不完整，请检查原链接');
  }
  requestAnimationFrame(frame);
}
init();
