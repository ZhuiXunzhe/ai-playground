function back() {
  if (wonPending()) {
    home();
    return;
  }
  if (mode === 'home') {
    if (online) location.href = '../index.html';
    else about();
  } else home();
}
const wonPending = () => mode === 'play' && g.won;
function close() {
  closeBox();
  if (wonPending()) home();
}
function act(key) {
  audio();
  if (/^p[A-Z]/.test(key)) return piano.action(key);
  if (/^level\d+$/.test(key)) return start(+key.slice(5));
  if (/^tab\d+$/.test(key)) return atlas(+key.slice(3));
  for (let name of ['wear', 'dye', 'buddy'])
    if (key.startsWith(name)) return change(name, +key.slice(name.length));
  switch (key) {
    case 'close':
      close();
      break;
    case 'about':
      about();
      break;
    case 'guide':
      guide();
      break;
    case 'start':
      start(nextLevel());
      break;
    case 'daily':
      start(0, true);
      break;
    case 'atlas':
      atlas(mode === 'play' ? st.world : floor(nextLevel() / 6));
      break;
    case 'next':
      start((index + 1) % 30);
      break;
    case 'complete':
      openBox(
        'STARDUST',
        '星海的尽头',
        '<p>你点亮了 ' +
          amount() +
          ' / 30 片星海，带回 ' +
          earned() +
          ' 枚扇贝。<br>无论走了多远，都有一盏灯等你回来。</p>' +
          btn('atlas', '查看旅程') +
          btn('ocean', '去自由海', '', 'primary'),
      );
      break;
    case 'undo':
      if (undo(g)) {
        cancelStroke();
        tailTime = -1;
        until = 0;
        syncHud();
        note(3, 3);
      }
      break;
    case 'retry':
      start(index, dayMode);
      break;
    case 'hint':
      help = !help;
      until = 0;
      syncHud();
      break;
    case 'ocean':
      openOcean();
      break;
    case 'scene':
      scenery((scene + 1) % 5);
      openOcean();
      break;
    case 'house':
      house();
      break;
    case 'rename':
      openBox(
        'NAME',
        '给水母起名',
        '<input id="newname" aria-label="名字" maxlength="10"><p>名字只保存在当前浏览器。</p>' +
          btn('okname', '保存名字', '', 'primary'),
      );
      $('#newname').value = saved.name;
      break;
    case 'okname':
      saved.name = $('#newname').value.trim() || '小澜';
      save();
      if (mode === 'home') home();
      house();
      break;
    case 'music':
      music();
      break;
    case 'letters':
      letters();
      break;
    case 'listen':
      music('in');
      break;
    case 'song':
      music('stage');
      break;
    case 'voice':
      instrument = (instrument + 1) % 5;
      note(instrument, 4);
      refreshMusic();
      break;
    case 'speed':
      tempo = tempo === 120 ? 72 : tempo + 24;
      refreshMusic();
      break;
    case 'example': {
      let row = locked ? reply : layer;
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
      (locked ? reply : layer).length = 0;
      refreshMusic();
      break;
    case 'del':
      (locked ? reply : layer).pop();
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
  if (mode === 'piano' && !saved.mute) piano.silence();
  saved.mute = !saved.mute;
  if (!saved.mute) {
    audio();
    if (mode !== 'piano') note(0, 5);
  }
  if (bus) bus.gain.value = saved.mute ? 0 : 0.55;
  soundLabel();
  save();
};
$('#close').onclick = close;
shade.onclick = (e) => {
  if (e.target === shade) close();
};
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!shade.hidden) close();
    else if (mode !== 'home') home();
    return;
  }
  if (mode === 'piano') return piano.keydown(e);
  if (e.target.closest('input,textarea,button') || !shade.hidden) return;
  if (mode === 'play' && (e.code === 'KeyZ' || e.code === 'Backspace')) act('undo');
  if (mode === 'play' && e.code === 'KeyR') act('retry');
  if (mode === 'music' && e.code === 'Space') act('toggle');
  if (mode === 'home' && e.key === 'Enter') act('pOpen');
});
function cancelStroke() {
  trackLine = null;
  strokes = null;
  held = null;
}
function trace(x, y) {
  let p = local(x, y),
    prev = trackLine[trackLine.length - 1];
  let d = dist(prev, p);
  if (d < 2.2) return;
  let left = st.quota[g.i] - g.cost[g.i] - lengthOf(trackLine);
  if (left <= 0.01) return;
  if (left < d) p = [lerp(prev[0], p[0], left / d), lerp(prev[1], p[1], left / d)];
  trackLine.push(p);
  syncHud();
}
cv.onpointerdown = (e) => {
  if (mode === 'piano' || !shade.hidden) return;
  audio();
  if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId);
  let x = e.clientX,
    y = e.clientY;
  touches.set(e.pointerId, { x, y });
  if (mode === 'ocean' && touches.size === 2) {
    let [a, b] = [...touches.values()];
    held = { two: true, span: Math.hypot(a.x - b.x, a.y - b.y) };
    return;
  }
  if (touches.size > 1) return;
  held = { id: e.pointerId, x, y, start: tide, last: tide, points: [[x, y]], distance: 0 };
  if (mode === 'play') {
    if (g.motion || g.won || g.met) return;
    let p = local(x, y);
    if (dist(p, g.p) > max(42, 23 / bounds.z)) {
      held = null;
      ripple(...worldPoint(g.p));
      message('要从水母身边开始画线哦');
      return;
    }
    if (st.quota[g.i] - g.cost[g.i] < 5) {
      held = null;
      message('潮力用尽，试试撤销或重来');
      return;
    }
    trackLine = [g.p];
    help = false;
    until = 0;
    syncHud();
    return;
  }
  if (mode === 'music') {
    strokes = new Set();
    addTone(x, y);
    return;
  }
  ripple(x, y);
  note(0, limit(floor((1 - y / H) * 9), 0, 8), 0.57, x / W);
  if (petPos && Math.hypot(x - petPos.x, y - petPos.y) < petPos.r * 1.6) {
    happy = 1.4;
    scatter(x, y, rose, 13);
    note(3, 7);
    if (mode === 'home') notify(saved.name + ' 喜欢你的轻抚', 1100);
  }
};
cv.onpointermove = (e) => {
  if (!touches.has(e.pointerId) || !held) return;
  let x = e.clientX,
    y = e.clientY,
    old = touches.get(e.pointerId);
  touches.set(e.pointerId, { x, y });
  if (held.two) {
    if (touches.size !== 2) return;
    let [a, b] = [...touches.values()];
    if (!held.trigger && held.span - Math.hypot(a.x - b.x, a.y - b.y) > 32) {
      let u = (a.x + b.x) / 2,
        v = (a.y + b.y) / 2;
      held.trigger = true;
      vortex = { x: u, y: v, spin: 0, life: 3.2 };
      secret(2, u, v);
    }
    return;
  }
  if (e.pointerId !== held.id) return;
  if (mode === 'play') {
    if (trackLine) trace(x, y);
    return;
  }
  if (mode === 'music') {
    if (strokes) addTone(x, y);
    return;
  }
  held.distance += Math.hypot(x - old.x, y - old.y);
  if (tide - held.last > 0.045) {
    held.last = tide;
    ripple(x, y, teal, 0.47);
    scatter(x, y, teal, 2, 0.31);
    for (let f of fish)
      if (Math.hypot(x - f.x, y - f.y) < 100) {
        f.u += limit((x - old.x) * 3, -65, 65);
        f.v += limit((y - old.y) * 3, -65, 65);
      }
  }
  if (mode === 'ocean' && !held.trigger) {
    let a = held.points,
      last = a[a.length - 1];
    if (dist(last, [x, y]) < 6) return;
    a.push([x, y]);
    if (a.length > 75) a.shift();
    // 累积绕中心的有向角，来回涂抹不会被误识别成画圈。
    if (a.length > 10 && held.distance > 145) {
      let u = a.reduce((s, p) => s + p[0], 0) / a.length,
        v = a.reduce((s, p) => s + p[1], 0) / a.length,
        sum = 0;
      for (let i = 1; i < a.length; i++) {
        let b = a[i - 1][0] - u,
          d = a[i - 1][1] - v,
          c = a[i][0] - u,
          f = a[i][1] - v;
        sum += atan2(b * f - d * c, b * c + d * f);
      }
      if (abs(sum) > 5.15 && dist([x, y], a[0]) < 95) {
        vortex = { x: u, y: v, spin: Math.sign(sum) * 3.2, life: 4 };
        held.trigger = true;
        secret(1, u, v);
      }
    }
  }
};
function up(e) {
  touches.delete(e.pointerId);
  if (!held) return;
  if (held.two) {
    held = null;
    return;
  }
  if (e.pointerId !== held.id) return;
  if (mode === 'play' && trackLine) {
    if (e.type === 'pointerup') {
      trace(e.clientX, e.clientY);
      if (!launch(st, g, trackLine)) message('按住水母，向星光画出一条线');
    }
    cancelStroke();
    syncHud();
  } else cancelStroke();
}
cv.onpointerup = cv.onpointercancel = cv.onlostpointercapture = up;
cv.oncontextmenu = (e) => e.preventDefault();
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
  if (document.hidden && mode === 'piano') piano.silence();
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
    if (mode === 'play') {
      latency += dt * 131;
      while (latency >= 1) {
        advance(st, g, playEvent);
        latency--;
      }
      if (until && tide >= until) {
        until = 0;
        syncHud();
      }
      if (winAt && tide - winAt > 2.35) finish();
    }
    if (
      mode === 'ocean' &&
      held &&
      !held.two &&
      !held.trigger &&
      held.distance < 15 &&
      tide - held.start > 0.65
    ) {
      held.trigger = true;
      ripple(held.x, held.y, gold, 2.2);
      secret(0, held.x, held.y);
    }
    if (mode === 'piano') piano.tick();
    else songTick();
  }
  if (!paused || ms % 240 < 28) paint(paused ? 0 : dt);
  requestAnimationFrame(frame);
}
function paint(dt) {
  let t = tide,
    c = ctx,
    narrow = isWide(),
    px = narrow ? 0.277 * W : 0.5 * W,
    py = narrow ? 0.43 * H : 0.445 * H;
  petPos = null;
  if (mode === 'home' || mode === 'ocean') {
    let r = min(W * 0.165, H * 0.091, 114);
    let x = px + sin(t * 0.83) * r * 0.22,
      y = py + r * 0.119 * cos(t * 1.6);
    if (mode === 'ocean' && touches.size) {
      let q = [...touches.values()][0];
      x = lerp(x, q.x, 0.33);
      y = lerp(y, q.y, 0.37);
    }
    petPos = { x, y, r };
  }
  ocean(c, dt, petPos);
  if (mode === 'play') paintBoard(c);
  if (mode === 'music') boardMusic(c);
  if (petPos) {
    let { x, y, r } = petPos;
    for (let i = 0; i < 5; i++) {
      let p = i * 1.46 + 0.42 * t;
      bell(
        c,
        x + cos(p) * r * 2.22,
        y + r * (0.26 + sin(p) * 1.45),
        r * (0.16 + 0.068 * sin(p)),
        dyes[i + 1],
      );
    }
    if (saved.buddy) visitor(c, x - r * 1.48, y + r * 0.92, r * 0.92, saved.buddy);
    bell(c, x, y, r, homeColor(), saved.wear, true);
  }
  let f = (t - visitAt) / (mode === 'play' ? 3.3 : 8);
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
    else notify('音乐信不完整，可以重新创作一首');
  }
  requestAnimationFrame(frame);
}
init();
