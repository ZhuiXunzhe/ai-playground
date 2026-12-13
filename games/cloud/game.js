const $ = (s) => document.querySelector(s),
  storeKey = 'cloudpost-v1',
  baseShare = 'https://zhuixunzhe.github.io/ai-playground/cloud/';
let profile = {
    stars: Array(8).fill(0),
    best: Array(8).fill(0),
    skin: 0,
    mute: false,
    music: 76,
    fx: 84,
    stage: 0,
  },
  noStore = false;
try {
  let value = JSON.parse(localStorage.getItem(storeKey));
  if (
    value &&
    value.best?.length === 8 &&
    value.stars?.length === 8 &&
    uniforms[value.skin] &&
    routes[value.stage]
  )
    Object.assign(profile, value);
} catch {
  noStore = true;
}
const search = new URLSearchParams(location.search),
  challenge = readChallenge(search);
function readChallenge(q) {
  if (!/^[1-8]$/.test(q.get('route')) || !/^\d{1,9}$/.test(q.get('seed'))) return null;
  return {
    stage: +q.get('route') - 1,
    seed: +q.get('seed'),
    score: /^\d{1,6}$/.test(q.get('score')) ? +q.get('score') : 0,
  };
}
const day = new Date(),
  daily = day.getFullYear() * 10000 + (day.getMonth() + 1) * 100 + day.getDate();
let stage = challenge?.stage ?? profile.stage,
  seed = challenge?.seed ?? daily,
  mode = 'menu',
  run = null,
  hold = null,
  dialog = '',
  isNarrow = false,
  cam = 0,
  toastTimer,
  feedbackTime = 0,
  fxPool = [],
  shake = 0,
  autopause = false,
  scheduled = 0,
  acc = 0,
  helped = false;
let ac, player;
function unavailable() {
  player?.stop();
  profile.mute = true;
  soundUI();
  toast('当前浏览器将静音运行');
}
function soundOn() {
  if (profile.mute || document.hidden || mode === 'paused') {
    player?.stop();
    return;
  }
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      player = postPlayer(ac, () =>
        mode === 'flying' ? [true, run.streak >= 2, run.aurora > 0] : [false, false, false],
      );
    }
    if (ac.state !== 'running') ac.resume().catch(unavailable);
    player.play(routes[stage][2], profile.music / 100, profile.fx / 100);
  } catch {
    unavailable();
  }
}
function chirp(hz, end, d = 0.115, volume = 0.055, t = 0, wave = 'sine') {
  if (!player?.effects || !profile.fx || document.hidden) return;
  if (!t) player.accent();
  let o = ac.createOscillator(),
    a = ac.createGain(),
    at = ac.currentTime + t;
  o.type = wave;
  o.frequency.setValueAtTime(hz, at);
  o.frequency.exponentialRampToValueAtTime(end, at + d);
  a.gain.setValueAtTime(0.0001, at);
  a.gain.linearRampToValueAtTime(volume * 2.9, at + 0.013);
  a.gain.exponentialRampToValueAtTime(0.0001, at + d);
  o.connect(a);
  a.connect(player.effects);
  o.start(at);
  o.stop(at + d + 0.01);
}
function save() {
  try {
    localStorage.setItem(storeKey, JSON.stringify(profile));
  } catch {
    if (!noStore) toast('暂时无法存档，成绩仅本次有效');
    noStore = true;
  }
}
function points() {
  return profile.stars.reduce((a, b) => a + b, 0);
}
function toast(msg) {
  clearTimeout(toastTimer);
  $('#toast').textContent = msg;
  $('#toast').style.opacity = 1;
  toastTimer = setTimeout(() => ($('#toast').style.opacity = 0), 2100);
}
function msg(str, d = 0.83) {
  $('#message').textContent = str;
  feedbackTime = d;
}
function stars(n) {
  return '★'.repeat(n) + '☆'.repeat(3 - n);
}
const isMatch = () => challenge && challenge.stage === stage && challenge.seed === seed;
function menu() {
  mode = 'menu';
  hold = null;
  dialog = '';
  $('#shade').hidden = true;
  $('#flight').hidden = true;
  $('header').hidden = false;
  $('#menu').hidden = false;
  $('#name').textContent = '0' + (stage + 1) + '　' + routes[stage][0];
  $('#stars').textContent = stars(profile.stars[stage]);
  $('#record').textContent =
    isMatch() && challenge.score
      ? '好友目标　' + challenge.score + ' 分'
      : profile.best[stage]
        ? '最佳 ' + profile.best[stage] + ' 分　·　邮路星章 ' + points() + '/24'
        : '长按挂钩，松手飞出　·　' + routes[stage][4] + ' 站';
  if (styleIndex !== routes[stage][2]) horizon(routes[stage][2]);
  soundUI();
  if (ac) soundOn();
}
function soundUI() {
  const speaker = $('header [data-do=sound]');
  speaker.setAttribute('aria-label', profile.mute ? '开启声音' : '静音');
  if ($('#master')) $('#master').textContent = profile.mute ? '开启声音' : '全部静音';
  speaker.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9H7L12 5V19L7 15H3Z ' +
    (profile.mute ? 'M16 9L22 15M16 15L22 9' : 'M16 9Q19 12 16 15M19 6Q25 12 19 18') +
    '"/></svg>';
}
function pick(n) {
  stage = (n + 8) % 8;
  profile.stage = stage;
  save();
  menu();
  if (!ac) soundOn();
  chirp(420 + stage * 27, 680, 0.15);
}
function start() {
  run = newRun(stage, seed);
  cam = 0;
  fxPool = [];
  feedbackTime = 0;
  shake = 0;
  acc = 0;
  hold = null;
  mode = 'ready';
  dialog = '';
  $('#menu').hidden = $('header').hidden = $('#shade').hidden = true;
  $('#flight').hidden = false;
  $('#bar').innerHTML =
    '<div></div>' +
    run.path.gates.map((g) => '<i style="left:' + (100 * g.x) / run.path.finish + '%"></i>').join('');
  soundOn();
  chirp(680, 910, 0.21);
  refreshHud();
}
function starsHint(l) {
  let p = makeRoute(l, seed);
  return (
    '送完 ' +
    p.gates.length +
    ' 站　·　完美松绳 ' +
    Math.ceil(p.hooks.length * 0.32) +
    ' 次<br>全程不掉落并收齐 ' +
    Math.ceil(p.tokens.length * 0.38) +
    ' 枚金章'
  );
}
const button = (k, name, cl = '') => '<button data-do="' + k + '" class="' + cl + '">' + name + '</button>';
function sheet(kind, title, html, sub = 'SKY EXPRESS') {
  dialog = kind;
  $('#sheet').innerHTML = '<div class="tag">' + sub + '</div><h2 id="title">' + title + '</h2>' + html;
  $('#shade').hidden = false;
  $('article').scrollTop = 0;
}
function close() {
  if (mode === 'paused') {
    if (dialog === 'mixer') return pauseSheet();
    mode = autopause ? 'ready' : 'flying';
    scheduled = performance.now();
    acc = 0;
    soundOn();
  } else if (mode === 'result') {
    if (dialog === 'share') return results();
    return menu();
  }
  dialog = '';
  $('#shade').hidden = true;
}
function pause() {
  if (mode !== 'flying' && mode !== 'ready') return;
  // 转屏或切后台时解除长按，不额外触发完美奖励。
  if (hold !== null) {
    run.down = false;
    run.latched = null;
  }
  hold = null;
  autopause = mode === 'ready';
  mode = 'paused';
  player?.stop();
  pauseSheet();
}
function pauseSheet() {
  sheet(
    'paused',
    '航线暂停',
    '<p>' +
      routes[stage][0] +
      '　·　已送达 ' +
      run.mail +
      ' / ' +
      run.path.gates.length +
      ' 站</p>' +
      button('close', '继续飞行', 'go') +
      '<div>' +
      button('start', '重新派送') +
      button('menu', '返回邮局') +
      '</div>' +
      button('mixer', '♫　声音设置'),
  );
}
function mixer() {
  const track = postScores[routes[stage][2]];
  const fader = (id, text) =>
    '<label class="fader">' +
    text +
    '<input type="range" min="0" max="100" data-level="' +
    id +
    '" value="' +
    profile[id] +
    '"><output>' +
    profile[id] +
    '%</output></label>';
  sheet(
    'mixer',
    '空中电台',
    '<p>♫　' +
      track.title +
      '　·　' +
      track.bpm +
      ' BPM</p>' +
      fader('music', '配乐') +
      fader('fx', '音效') +
      '<button data-do="sound" id="master"></button>' +
      button('close', mode === 'paused' ? '返回暂停' : '完成', 'go'),
    'SKY RADIO',
  );
  soundUI();
}
function tips() {
  sheet(
    'tips',
    '飞行手册',
    '<ol><li>点击「开始派送」，按住画面或空格键，绳索会自动抓住前方亮起的邮机。</li><li>飞到邮机正下方时，看到黄色「松手」就放开。接着再次按住，抓下一架邮机。错过挂点时要先松开再按。</li><li>飞过信箱上空会自动投递，贴近圆形信封可得精准加分。连续完美松绳四次触发彩虹磁场，吸入周围金章。</li><li>楼顶可以反弹。掉进楼缝会返回上一站，第三次掉落或超时则挑战结束。绿色环提速，紫色电云减速扣分。</li></ol><p>本邮路的三枚星章<br>' +
      starsHint(stage) +
      '</p>' +
      button('start', '试试手感', 'go'),
  );
}
function trips() {
  sheet(
    'trips',
    '城市邮路',
    '<p>邮路每日更新。每条路线最多获得三枚星章，集齐星章可换装。</p><div class="grid">' +
      routes
        .map(([n, d, t, span, m, limit], i) =>
          button(
            'stage' + i,
            '<span>0' +
              (i + 1) +
              ' ' +
              n +
              '</span><small>' +
              m +
              ' 站 · ' +
              limit +
              ' 秒</small><small>' +
              stars(profile.stars[i]) +
              '</small>',
            stage === i ? 'active' : '',
          ),
        )
        .join('') +
      '</div>' +
      button('start', '开始派送', 'go'),
    'ROUTES　·　' + points() + ' / 24',
  );
}
function wardrobe() {
  sheet(
    'wardrobe',
    '飞行衣橱',
    '<p>已获得 ' +
      points() +
      ' 枚星章。换装会同时改变飞行帽和围巾的配色。</p>' +
      uniforms
        .map(([name, t, light, n], i) =>
          button(
            'skin' + i,
            '<i style="background:' +
              t +
              '"></i>' +
              name +
              '<span>' +
              (i === profile.skin ? '已装备' : points() >= n ? '穿上' : '收集 ' + n + ' ★') +
              '</span>',
            'track ' + (i === profile.skin ? 'active' : ''),
          ),
        )
        .join(''),
  );
}
function results() {
  mode = 'result';
  hold = null;
  const g = run,
    success = g.end === 'ok',
    n = success ? awards(g) : 0;
  if (success) {
    profile.stars[stage] = max(profile.stars[stage], n);
    profile.best[stage] = max(profile.best[stage], g.score);
    save();
  }
  const target = isMatch() && challenge.score;
  let txt = success
    ? target
      ? g.score > target
        ? '领先好友 ' + (g.score - target) + ' 分'
        : g.score === target
          ? '追平好友！'
          : '还差 ' + (target - g.score) + ' 分'
      : '最佳 ' + profile.best[stage] + ' 分　·　共 ' + points() + ' 枚星章'
    : g.end === 'time'
      ? '试着连续完美松绳，保持高速。'
      : '按住挂钩，看到「松手」就放开。';
  sheet(
    'result',
    success ? '全站送达' : g.end === 'time' ? '派送超时' : '掉落三次',
    '<div class="big">' +
      g.score +
      '</div><div class="sheetStars">' +
      stars(n) +
      '</div><p>' +
      txt +
      '</p><div class="stats"><div>' +
      g.mail +
      '/' +
      g.path.gates.length +
      '<small>送达</small></div><div>' +
      g.bull +
      '<small>精准</small></div><div>' +
      g.perfect +
      '<small>完美</small></div><div>' +
      g.coins +
      '<small>金章</small></div></div><p>' +
      starsHint(stage) +
      '</p>' +
      button(
        success ? 'forward' : 'start',
        success ? (stage === 7 ? '重返第一站' : '下一条邮路') : '再来一次',
        'go',
      ) +
      '<div>' +
      button('menu', '邮局') +
      (success ? button('start', '重跑') : '') +
      button('share', '好友挑战') +
      '</div>',
    '0' + (stage + 1) + '　' + routes[stage][0] + '　·　' + g.time.toFixed(2) + ' s',
  );
}
function share() {
  let base = location.protocol === 'file:' ? baseShare : location.href.split(/[?#]/)[0];
  let score = mode === 'result' && run.end === 'ok' ? run.score : 0;
  // 未跑本日路线时不可把其他种子纪录误当作本局成绩。

  let url = base + '?route=' + (stage + 1) + '&seed=' + seed + (score ? '&score=' + score : '');
  sheet(
    'share',
    '好友挑战',
    '<p>' +
      routes[stage][0] +
      ' · ' +
      (score ? '挑战我的 ' + score + ' 分' : '约朋友跑一条相同的邮路') +
      '<br>链接会保留本局路线和挂点布局。</p><input aria-label="分享网址" id="url" readonly><p id="copyInfo"></p>' +
      button('copy', '复制链接', 'go') +
      (navigator.share ? button('native', '系统分享') : '') +
      '<div>' +
      button('close', '返回') +
      '</div>',
  );
  $('#url').value = url;
  $('#url').onclick = () => $('#url').select();
}
async function send(k) {
  let field = $('#url'),
    url = field.value;
  try {
    if (k === 'native') await navigator.share({ title: '飞鼠邮局 · 云端急递', url });
    else {
      await navigator.clipboard.writeText(url);
      if ($('#copyInfo')) $('#copyInfo').textContent = '已复制，粘贴到微信即可。';
    }
  } catch (err) {
    if (err.name !== 'AbortError' && $('#copyInfo')) {
      field.focus();
      field.select();
      field.setSelectionRange(0, url.length);
      $('#copyInfo').textContent = '请长按复制选中的链接。';
    }
  }
}
function act(k) {
  if (k === 'sound') {
    profile.mute = !profile.mute;
    save();
    soundUI();
    soundOn();
    chirp(510, 700);
    toast(profile.mute ? '已静音' : '声音已开启');
    return;
  }
  if (!['start', 'prev', 'next', 'forward', 'pause'].includes(k)) soundOn();
  let map = {
    mixer,
    pause,
    menu,
    tips,
    trips,
    wardrobe,
    close,
    share,
    start,
    prev: () => pick(stage - 1),
    next: () => pick(stage + 1),
    forward: () => {
      pick(stage + 1);
      start();
    },
    route: trips,
    copy: () => send(k),
    native: () => send(k),
  };
  if (map[k]) map[k]();
  if (k.startsWith('stage')) pick(+k.slice(-1));
  if (k.startsWith('skin')) {
    let i = +k.slice(-1);
    if (uniforms[i][3] > points()) toast('再收集 ' + (uniforms[i][3] - points()) + ' 枚星章即可解锁');
    else {
      profile.skin = i;
      save();
      close();
      chirp(430, 780);
    }
  }
}
function refreshHud() {
  const g = run,
    p = g.path,
    secs = Math.ceil(p.limit - g.time),
    ready = mode === 'ready';
  set('#score', '★ ' + String(g.score).padStart(5, '0'));
  set('#mail', '✉ ' + g.mail + '/' + p.gates.length);
  set('#secs', secs + ' s');
  $('#secs').classList.toggle('low', secs <= 5);
  $('#bar div').style.width = clamp(g.p.x / p.finish, 0, 1) * 100 + '%';
  [...$('#bar').querySelectorAll('i')].forEach((a, i) => a.classList.toggle('on', i < g.mail));
  let perfect = prime(g);
  let text = ready
    ? '按住屏幕，抓住邮机'
    : perfect
      ? '松手！向前飞'
      : g.latched
        ? '按住，等黄灯'
        : g.down
          ? '即将挂钩'
          : '按住再抓一次';
  set('#instruction', text);
  $('#instruction').classList.toggle('now', !!perfect);
  let details = ready
    ? p.desc
    : g.time < 4.5
      ? '按住挂钩　·　松手飞出'
      : g.streak > 1
        ? '连续完美 × ' + g.streak + '　·　金章 ' + g.coins
        : '救援余量 ' + max(0, 2 - g.fallen) + '　·　金章 ' + g.coins;
  if (g.aurora > 0) details = '彩虹磁场  ' + g.aurora.toFixed(1) + ' s　·　金章 ' + g.coins;
  set('#hint', details);
  $('#message').style.opacity = clamp(feedbackTime * 6, 0, 1);
}
function set(key, s) {
  const el = $(key);
  if (el.textContent !== s) el.textContent = s;
}
function spray(p, col, n, rate = 1) {
  for (let i = 0; i < n; i++) {
    let a = Math.random() * TAU,
      v = rate * (32 + Math.random() * 110);
    fxPool.push({
      x: p.x,
      y: p.y,
      u: v * cos(a),
      v: v * sin(a),
      time: 0.64,
      r: Math.random() * 5 + 2,
      col,
    });
  }
}
function eventFx(k, a) {
  if (k === 'hook') {
    spray(a, gold, 5);
    chirp(220, 660, 0.102, 0.036);
  }
  if (k === 'release') chirp(460, 230, 0.1, 0.023);
  if (k === 'late') {
    msg('再次按住挂钩');
    chirp(290, 135);
  }
  if (k === 'perfect') {
    spray(a, gold, 21);
    msg(run.streak >= 2 ? '完美松绳 × ' + run.streak : '完美松绳！');
    chirp(480, 660, 0.105);
    chirp(790, 990, 0.14, 0.05, 0.097);
  }
  if (k === 'aurora') {
    msg('四连！彩虹磁场');
    [524, 660, 784].forEach((f, i) => chirp(f, f, 0.24, 0.048, i * 0.082));
  }
  if (k === 'stamp') {
    spray(a, gold, 6);
    chirp(840 + 70 * (run.coins % 3), 1330, 0.095, 0.025);
  }
  if (k === 'bounce') {
    spray(a, milk, 9);
    chirp(150, 360, 0.14, 0.031);
  }
  if (k === 'ring') {
    spray(a, cyan, 14);
    chirp(330, 1040, 0.26, 0.08);
    msg('穿环加速  +100');
  }
  if (k === 'zap') {
    spray(a, '#d5acff', 18);
    shake = 0.32;
    chirp(197, 50, 0.24, 0.045, 0, 'triangle');
    msg('电云减速  −65');
  }
  if (k === 'rescue') {
    shake = 0.27;
    msg('飞鼠救援　剩 ' + max(0, 2 - run.fallen) + ' 次', 1.35);
    chirp(510, 97, 0.22);
  }
  if (k === 'mail' || k === 'bull') {
    spray(a, cyan, 24);
    msg(k === 'bull' ? '精准投递  +365' : '顺利送达  +220');
    [523, 659, 784].forEach((n, i) => chirp(n, n, 0.21, 0.054, i * 0.075));
  }
  if (k === 'end') {
    if (run.end === 'ok') [523, 659, 784, 1047].forEach((n, i) => chirp(n, n, 0.4, 0.066, i * 0.1));
    else chirp(410, 110, 0.57);
    results();
  }
}
function resize() {
  const old = isNarrow;
  W = innerWidth;
  H = innerHeight;
  isNarrow = matchMedia('(max-aspect-ratio:11/10)').matches;
  if (old !== isNarrow && mode === 'flying') pause();
  density = min(2, devicePixelRatio || 1, 1890 / max(W, H));
  c = can.getContext('2d', { alpha: false });
  can.width = round(W * density);
  can.height = round(H * density);
  c.setTransform(density, 0, 0, density, 0, 0);
  c.lineCap = c.lineJoin = 'round';
  // 超窄手机留出前方挂点的预判距离，横屏给状态栏和屋顶留出空间。
  const top = H < 550 ? 51 : 73;
  viewScale = min((H - top) / 542, W / 402);
  viewY = top + (H - top - 542 * viewScale) * 0.48;
  viewX = min(W * 0.264, 328 * viewScale);
  horizon(routes[stage][2]);
  if (mode === 'paused' || mode === 'result') drawRun(0);
  if (mode === 'menu' && dialog) {
    skyline(clock * 25, 0);
    hero();
  }
}
function drawRun(dt) {
  let g = run,
    p = g.p,
    route = g.path,
    ready = mode === 'ready';
  cam = p.x;
  skyline(cam, dt);
  if (viewY > 0) {
    const edge = viewY + viewScale * 546;
    rect(0, edge, W, H - edge, grad(edge, H - edge, ['#221d4200', '#141434a0']));
  }
  let sx = 0,
    sy = 0;
  if (shake > 0) {
    sx = sin(clock * 123) * shake * 11;
    sy = cos(clock * 108) * shake * 9;
  }
  c.save();
  c.translate(viewX - cam * viewScale + sx, viewY + sy);
  c.scale(viewScale, viewScale);
  const visible = (a, slack = 95) =>
    a.x >= p.x - viewX / viewScale - slack && a.x <= p.x + (W - viewX) / viewScale + slack;
  for (let r of route.roofs) if (visible(r, 275)) roof(r);
  for (let a of route.gates) if (visible(a)) dropStation(a);
  for (let a of route.rings) if (visible(a)) ring(a);
  for (let a of route.clouds) if (visible(a)) storm(a);
  for (let b of route.tokens)
    if (!b.got && visible(b)) {
      badge(b.x, b.y, 1 + 0.04 * sin(6 * clock + b.x));
      if (sin(6 * clock + b.y) > 0.8) spark(b.x + 9, b.y - 10, 5);
    }
  let h = g.latched || aim(g),
    active = prime(g),
    a = clamp(p.vy * 0.0014, -0.42, 0.34),
    y = p.y + (ready ? 3 * sin(3 * clock) : 0);
  if (h) {
    if (g.latched) {
      let q = clamp((p.x - h.x + 167) / 153, 0, 1);
      c.beginPath();
      c.arc(h.x, h.y, 34, -PI / 2, -PI / 2 + TAU * q);
      c.strokeStyle = active ? gold : cyan;
      c.lineWidth = 4.5;
      c.stroke();
      cord(p.x + 19 * cos(a), y + 19 * sin(a) - 2, h.x, h.y + 13, active ? gold : cyan, active);
      if (active) {
        let radius = 42 + sin(clock * 8) * 3;
        dot(p.x, y, radius, '#ffe45f49', gold, 3);
      }
    } else {
      c.setLineDash([4, 9]);
      c.lineDashOffset = -clock * 34;
      line(p.x + 19, y - 4, h.x, h.y + 13, milk, 2.75);
      c.setLineDash([]);
    }
  }
  for (let k of route.hooks) if (visible(k)) kite(k.x, k.y, 1, k === h, k.i <= g.used && k !== h);
  if (g.aurora > 0) {
    c.save();
    c.globalAlpha = clamp(g.aurora * 3, 0, 0.8);
    for (let j = 0; j < 5; j++) {
      c.beginPath();
      c.moveTo(p.x - 18, y + 14 - j * 6);
      c.bezierCurveTo(
        p.x - 46,
        y + 20 - j * 6,
        p.x - 89,
        y - 12 - j * 6,
        p.x - 142,
        y + 18 - j * 6 + sin(clock * 12) * 8,
      );
      c.lineWidth = 6.5;
      c.strokeStyle = [red, gold, milk, cyan, '#b28afa'][j];
      c.stroke();
    }
    dot(p.x, y, 41, null, milk, 1.7);
    c.restore();
  }
  if (g.burst > 0) {
    for (let j = 0; j < 6; j++) {
      let x = p.x - 34 - ((clock * 344 + j * 12) % 91),
        u = y + sin(j * 16) * 20;
      line(x, u, x - 42, u + 9, creamColor(j), 3);
    }
  }
  for (let f of fxPool) {
    f.time -= dt;
    f.x += f.u * dt;
    f.y += f.v * dt;
    f.v += 150 * dt;
    if (f.time > 0) spark(f.x, f.y, f.r * min(1, f.time * 3), f.col);
  }
  fxPool = fxPool.filter((f) => f.time > 0);
  let zoom = mode === 'ready' ? 1.2 : 1.065;
  courier(p.x, y, 0.406 * zoom, a, !!g.latched, g.burst > 0, profile.skin);
  c.restore();
  refreshHud();
}
function creamColor(j) {
  return j % 2 ? milk : gold;
}
function frame(now) {
  let dt = scheduled ? clamp((now - scheduled) * 0.001, 0, 0.09) : 0;
  scheduled = now;
  if (mode === 'menu' && !dialog) {
    clock += dt;
    skyline(clock * 25, dt);
    hero();
  } else if (mode === 'flying' || mode === 'ready') {
    clock += dt;
    feedbackTime = max(0, feedbackTime - dt);
    shake = max(0, shake - dt);
    if (mode === 'flying') {
      acc += dt;
      while (acc >= 1 / 120 && mode === 'flying') {
        acc -= 1 / 120;
        advance(run, 1 / 120, eventFx);
      }
    }
    drawRun(dt);
  }
  requestAnimationFrame(frame);
}
function down(id) {
  if (hold !== null || dialog || !['ready', 'flying'].includes(mode)) return;
  soundOn();
  mode = 'flying';
  hold = id;
  input(run, true, eventFx);
}
function up(id) {
  if (hold !== id) return;
  hold = null;
  if (mode === 'flying') input(run, false, eventFx);
}
can = $('#sky');
resize();
menu();
skyline(0, 0);
hero();
requestAnimationFrame(frame);
if (location.protocol === 'file:') $('#lobby').hidden = true;
document.addEventListener('input', (e) => {
  const level = e.target.dataset.level;
  if (!['music', 'fx'].includes(level)) return;
  profile[level] = Number(e.target.value);
  e.target.nextElementSibling.textContent = profile[level] + '%';
  soundOn();
  save();
});
document.addEventListener('change', (e) => {
  if (e.target.dataset.level === 'fx') chirp(510, 700);
});
document.addEventListener('click', (e) => {
  let v = e.target.closest('[data-do]');
  if (v) act(v.dataset.do);
});
can.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (e.button !== 0) return;
  can.setPointerCapture(e.pointerId);
  down(e.pointerId);
});
for (let k of ['pointercancel', 'lostpointercapture', 'pointerup'])
  can.addEventListener(k, (e) => up(e.pointerId));
can.oncontextmenu = (e) => e.preventDefault();
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target.tagName === 'INPUT') return;
  if (e.code === 'Escape') {
    dialog ? close() : pause();
    return;
  }
  if (e.code === 'KeyR' && !['menu', 'paused'].includes(mode) && dialog !== 'share') {
    start();
    return;
  }
  if (dialog) return;
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault();
    if (mode === 'menu') start();
    down('key');
  } else if (mode === 'menu' && e.code === 'ArrowRight') pick(stage + 1);
  else if (mode === 'menu' && e.code === 'ArrowLeft') pick(stage - 1);
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp') up('key');
});
window.addEventListener('resize', resize);
function background() {
  pause();
  player?.stop();
}
function foreground() {
  if (ac && !document.hidden && mode !== 'paused') soundOn();
}
window.addEventListener('blur', background);
window.addEventListener('focus', foreground);
window.addEventListener('pagehide', background);
window.addEventListener('pageshow', foreground);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) background();
  else foreground();
});
