let page = 'home',
  opening = 'rush',
  state = null,
  paused = false,
  buttons = [],
  sparks = [],
  pressed = '',
  holdUntil = 0,
  lastFrame = 0,
  toast = '',
  toastTime = 0,
  musicCtx,
  beat = -1,
  archivePics = [],
  foodPics = [];
// 星币只解锁装扮，使用累计值，换装不扣币。首晚即使提前打烊也能挂上花灯。
const stalls = [
  { name: '星灯小串', need: 0, dark: '#622444', main: '#df5b42', light: '#ffcf63', motif: '灯火' },
  { name: '锦鲤花灯', need: 3, dark: '#832249', main: '#f64063', light: '#ffbaa9', motif: '落樱' },
  { name: '潮汐水母', need: 36, dark: '#16336f', main: '#019eba', light: '#70fff0', motif: '水泡' },
  { name: '玉兔望月', need: 68, dark: '#462577', main: '#9258d0', light: '#ffcaef', motif: '月华' },
  { name: '金麟游龙', need: 108, dark: '#742535', main: '#e6881f', light: '#fff279', motif: '金雨' },
];
function level(stars) {
  return stalls.filter((t) => stars >= t.need).length - 1;
}
let saved = {
    stars: 0,
    stall: 0,
    gift: false,
    quiet: false,
    seen: [],
    best: 0,
    bestCombo: 0,
    visits: 0,
    clears: 0,
    tip: false,
  },
  volatile = false,
  sticky = '',
  challenge = null;
try {
  let value = JSON.parse(localStorage.getItem('starlitFeast1'));
  if (value && Array.isArray(value.seen)) Object.assign(saved, value);
} catch {
  volatile = true;
}
if (!Number.isSafeInteger(saved.stars) || saved.stars < 0) saved.stars = 0;
if (!Number.isInteger(saved.stall) || saved.stall < 0 || saved.stall > level(saved.stars)) saved.stall = 0;
function save() {
  try {
    localStorage.setItem('starlitFeast1', JSON.stringify(saved));
  } catch {
    volatile = true;
  }
}
function today() {
  let a = new Date();
  return (a.getFullYear() * 10000 + (a.getMonth() + 1) * 100 + a.getDate()) >>> 0;
}
const host = 'https://zhuixunzhe.github.io/ai-playground/feast/';
function challengeFromHash(hash) {
  let m = /^#night=(\d{1,10})\.(\d{1,6})$/.exec(hash);
  return m && +m[1] > 0 && +m[1] <= 4294967295 && +m[2] <= 50000 ? { seed: +m[1], goal: +m[2] } : null;
}
challenge = challengeFromHash(location.hash);
function shareURL() {
  let seed = state?.seed || challenge?.seed || today();
  let target = page === 'result' && !state.practice ? state.points : challenge?.goal || 0;
  let url = location.protocol === 'file:' ? host : new URL('./', location.href).href;
  return url + '#night=' + seed + '.' + target;
}
function notify(s) {
  toast = s;
  toastTime = clock + 1.8;
}
function wake() {
  if (saved.quiet) return;
  try {
    if (!musicCtx) musicCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (musicCtx.state === 'suspended') musicCtx.resume().catch(() => {});
  } catch {
    saved.quiet = true;
    notify('此设备暂时无法播放音效');
  }
}
function tone(f, vol = 0.05, len = 0.16, delay = 0, type = 'sine') {
  if (saved.quiet || !musicCtx || document.hidden) return;
  let t = musicCtx.currentTime + delay,
    o = musicCtx.createOscillator(),
    g = musicCtx.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.009);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g);
  g.connect(musicCtx.destination);
  o.start(t);
  o.stop(t + len + 0.01);
}
function twinkle(ok = true) {
  (ok ? [523, 659, 784, 1046] : [310, 236, 186]).forEach((v, i) =>
    tone(v, 0.058, 0.26, 0.07 * i, 'triangle'),
  );
}
function puff(x, y, col, n = 15, force = 1) {
  for (let i = 0; i < n; i++) {
    let a = Math.random() * tau,
      d = (0.17 + Math.random()) * force;
    sparks.push({
      x,
      y,
      u: cos(a) * 175 * d,
      v: sin(a) * 153 * d - 65,
      f: 1,
      r: 3 + Math.random() * 6,
      col: i % 3 ? col : cream,
      i,
    });
  }
  if (sparks.length > 145) sparks.splice(0, sparks.length - 145);
}
function effects(dt) {
  for (let p of sparks) {
    p.x += p.u * dt;
    p.y += p.v * dt;
    p.v += 310 * dt;
    p.f -= dt * 1.22;
    c.globalAlpha = clamp(p.f * 2);
    if (p.i % 5 === 0) heart(p.x, p.y, p.r, p.col);
    else star(p.x, p.y, p.r, p.col, 4, p.f * 4);
  }
  c.globalAlpha = 1;
  sparks = sparks.filter((p) => p.f > 0);
}
// 食材、客人次序、盲格和反向订单只用局号生成。烟花等装饰随机数不会改变对局。
function deck(seed) {
  let random = rng(seed),
    next = (n) => floor(random() * n);
  let lineup = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  for (let i = 7; i > 0; i--) {
    let j = next(i + 1);
    [lineup[i], lineup[j]] = [lineup[j], lineup[i]];
  }
  let order = [...lineup.slice(0, 8), ...Array.from({ length: 3 }, () => next(8)), 8];
  return order.map((who, i) => {
    let len = [2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6][i];
    let list = Array.from({ length: len }, () => next(6));
    let mask = [2, 3, 5, 7, 8, 10, 11].includes(i) ? next(len) : -1;
    let flip = [4, 6, 8, 10, 11].includes(i),
      taste = mask >= 0 ? floor(list[mask] / 2) : -1;
    return { who, list, mask, flip, taste, patience: [18, 16, 17, 15, 16, 14, 13, 14, 15, 11, 14, 12][i] };
  });
}
function start(practice = false, seed = challenge?.seed || today()) {
  hidePopup();
  page = 'play';
  sparks = [];
  state = {
    practice,
    seed,
    orders: deck(seed),
    i: 0,
    served: 0,
    points: 0,
    lives: 3,
    streak: 0,
    maxStreak: 0,
    perfect: 0,
    unlocks: 0,
    earnings: 0,
    settled: false,
  };
  next();
  twinkle();
}
function next() {
  let s = state;
  if (s.i >= 12 || (!s.practice && s.lives <= 0)) {
    finish();
    return;
  }
  s.o = s.orders[s.i];
  s.remaining = s.o.patience;
  s.tray = [];
  s.react = null;
  s.pop = -1;
  s.alerts = 0;
  s.gauge = 0;
  s.lastPick = -10;
  s.flash = -1;
  s.enter = clock;
  s.shake = 0;
  buttons = [];
}
function selectFood(v) {
  if (page !== 'play' || paused || state.react) return;
  let s = state;
  if (s.tray.length >= s.o.list.length) {
    notify('签子满了，点出餐或撤一步');
    return;
  }
  s.tray.push(v);
  s.lastPick = clock;
  s.flash = v;
  let p = layout();
  puff(p.sx + (s.tray.length - 1) * p.step, p.skewerY, paint[floor(v / 2)], 7, 0.55);
  tone([523, 587, 659, 784, 880, 987][v], 0.084, 0.24, 0, 'triangle');
}
function undo() {
  let s = state;
  if (page !== 'play' || paused || s.react || !s.tray.length) return;
  s.tray.pop();
  s.gauge = 0;
  tone(310);
}
function answer(o) {
  let list = o.list.slice();
  return o.flip ? list.reverse() : list;
}
function grade(o, tray) {
  const expected = answer(o);
  let pos = o.flip ? o.list.length - 1 - o.mask : o.mask;
  if (tray.length !== expected.length) return { ok: false, error: -1 };
  for (let i = 0; i < expected.length; i++) {
    if (i === pos ? floor(tray[i] / 2) !== o.taste : tray[i] !== expected[i])
      return { ok: false, error: i };
  }
  return { ok: true };
}
// 后半夜只靠表情猜谜，犹豫四秒后自动点出可选口味，练习模式始终给提示。
function hinted(s) {
  return s.practice || s.i < 5 || s.o.patience - s.remaining > 4;
}
function hitZone(s) {
  return 0.5 + 0.5 * sin(s.gauge * 4.35 - PI / 2);
}
function submit(timeout = false) {
  if (page !== 'play' || paused || state.react) return;
  let s = state,
    o = s.o;
  if (!timeout && s.tray.length < o.list.length) {
    notify('还差 ' + (o.list.length - s.tray.length) + ' 份食材');
    return;
  }
  let { ok, error } = grade(o, s.tray);
  if (timeout) ok = false;
  let perfect = ok && abs(hitZone(s) - 0.5) <= 0.16;
  let details = '',
    score = 0,
    discovery = false,
    coins = 0,
    combo = false;
  if (ok) {
    s.served++;
    s.streak++;
    s.maxStreak = max(s.maxStreak, s.streak);
    if (perfect) s.perfect++;
    score =
      80 +
      o.list.length * 20 +
      min(5, s.streak - 1) * 20 +
      (perfect ? 80 : 0) +
      (s.practice ? 0 : floor((50 * s.remaining) / o.patience));
    s.points += score;
    combo = s.streak % 3 === 0;
    coins = s.practice ? 1 : 1 + Number(perfect) + (combo ? 2 : 0);
    s.earnings += coins;
    if (combo) {
      const { cx, cy } = layout();
      for (let side of [-1, 1]) puff(cx + side * 140, cy, side === 1 ? gold : rose, 28, 1.38);
      [1046, 1318, 1568, 2093].forEach((v, i) => tone(v, 0.06, 0.32, 0.32 + 0.085 * i, 'triangle'));
    }
    if (!saved.seen.includes(o.who)) {
      saved.seen.push(o.who);
      s.unlocks++;
      discovery = true;
      save();
    }
    details = discovery
      ? '手帐新客 · ' + guests[o.who][0]
      : s.streak + ' 连单　' + (perfect ? '金心 +80' : '继续保持');
    twinkle();
  } else {
    if (!s.practice) s.lives--;
    s.streak = 0;
    s.shake = 0.35;
    twinkle(false);
    let pos = o.flip ? o.list.length - o.mask - 1 : o.mask;
    details = timeout
      ? '客人等太久啦'
      : '第 ' + (error + 1) + ' 口要' + (error === pos ? tastes[o.taste] : treats[answer(o)[error]]);
  }
  s.react = { ok, error, score, perfect, details, timeout, coins, combo, life: ok ? 1.01 : 1.82 };
  buttons = [];
}
function finish() {
  let s = state;
  // 只在收摊时结算一笔，重开或半途退出不会带走未入账的星币。
  if (s.settled) return;
  s.settled = true;
  page = 'result';
  s.bonus = saved.gift ? 0 : 3;
  saved.gift = true;
  let before = level(saved.stars);
  saved.stars += s.bonus + s.earnings;
  let after = level(saved.stars);
  s.newStall = after > before ? after : 0;
  if (s.newStall) {
    saved.stall = after;
    [659, 784, 988, 1318, 1568, 1976].forEach((v, i) => tone(v, 0.08, 0.51, 0.25 + i * 0.11, 'triangle'));
  }
  s.ended = clock;
  s.record = !s.practice && s.points > saved.best;
  s.cleared = s.lives > 0 && s.i === 12;
  if (!s.practice) {
    saved.best = max(saved.best, s.points);
    saved.bestCombo = max(saved.bestCombo, s.maxStreak);
    saved.visits++;
    if (s.cleared) saved.clears++;
  }
  save();
  if (s.cleared || s.newStall) {
    twinkle();
    puff(wide ? 647 : 210, H * 0.24, gold, 70, 2.4);
  }
  buttons = [];
}
function update(dt) {
  if (paused) return;
  let s = state;
  if (page !== 'play') return;
  if (s.react) {
    s.shake = max(0, s.shake - dt);
    s.react.life -= dt;
    if (s.react.ok && s.react.life <= 0.65 && !s.react.spark) {
      let p = layout();
      puff(p.cx, p.cy - 30, s.react.perfect ? gold : mint, 24, 1.3);
      tone(970, 0.038, 0.21);
      s.react.spark = true;
    }
    if (s.react.life <= 0) {
      if (!s.practice || s.react.ok) s.i++;
      next();
    }
    return;
  }
  if (!s.practice) {
    s.remaining = max(0, s.remaining - dt);
    if (s.remaining <= 0) {
      submit(true);
      return;
    }
    let alarm = Math.ceil(s.remaining);
    if (alarm <= 4 && alarm !== s.alerts) {
      s.alerts = alarm;
      tone(410, 0.07, 0.08);
    }
  }
  if (s.tray.length === s.o.list.length) s.gauge += dt;
  let tick = floor(clock * 3.1);
  if (tick !== beat && !s.practice) {
    beat = tick;
    tone([196, 392, 294, 440, 247, 494, 330, 392][tick % 8], 0.013, 0.25);
  }
}
