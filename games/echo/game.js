const $ = (s) => document.querySelector(s),
  canvas = $('#air'),
  context = canvas.getContext('2d', { alpha: false }),
  app = $('#app'),
  veil = $('#veil'),
  panel = $('#panel');
const icon = {
  left: 'M14 5L7 12 14 19',
  music: 'M9 17V6L20 4V15M9 9L20 7M9 17a3.2 2.7 0 1 0 .01 .01M20 15a3.2 2.7 0 1 0 .01 .01',
  mute: 'M4 4L20 20M10 17a3 3 0 1 1-.01-.01M10 17V10M10 6V4L19 3V11',
  guide: 'M8 8A4 4 0 1 1 14 11L12 13V14M12 18V18.2M12 2A10 10 0 1 1 11.99 2',
  paw: 'M5 16Q12 6 19 16Q22 22 15 21Q12 20 9 21Q2 22 5 16ZM5 10A1.4 2 0 1 1 4.99 10M10 7A1.4 2.2 0 1 1 9.99 7M15 7A1.4 2.2 0 1 1 14.99 7M20 10A1.4 2 0 1 1 19.99 10',
  restart: 'M4 10A8.2 8.2 0 1 1 5 17M3 4V11H10',
  undo: 'M8 5L3 10 8 15M4 10H14A5.5 5.5 0 1 1 14 21H10',
  select: 'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  hint: 'M15 17Q15 15 18 12A7 7 0 1 0 6 12Q9 15 9 17ZM10 21H14',
  link: 'M8 11L16 6M8 13L16 18M5 9A3 3 0 1 1 4.99 9M19 2A3 3 0 1 1 18.99 2M19 16A3 3 0 1 1 18.99 16',
  arrow: 'M5 13L12 6 19 13M12 6V20',
};
const svg = (key, angle = 0) =>
  '<svg viewBox="0 0 24 24" style="transform:rotate(' +
  angle +
  'deg)" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' +
  icon[key] +
  '"/></svg>';
const button = (key, s, main = false) =>
  '<button data-go="' + key + '"' + (main ? ' class="main"' : '') + '>' + s + '</button>';
let data = { paths: {}, best: Array(18).fill(0), sound: true, last: 0 },
  memory = false;
try {
  let old = JSON.parse(localStorage.getItem('echo_partner_v1'));
  if (Array.isArray(old?.best) && old.best.length === 18) {
    data.best = old.best.map((n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0));
    data.sound = old.sound !== false;
    if (old.paths && typeof old.paths === 'object')
      for (let k = 0; k < 18; k++) {
        let route = old.paths[k];
        if (typeof route === 'string' && route.length <= 300) data.paths[k] = route;
      }
    if (Number.isInteger(old.last)) data.last = clamp(old.last, 0, 17);
  }
} catch {
  memory = true;
}
const params = new URLSearchParams(location.search),
  challenge = Number(params.get('level')) - 1,
  target = Number(params.get('steps')),
  seenChallenge = Number.isInteger(challenge) && challenge >= 0 && challenge < 18;
let level = seenChallenge ? challenge : data.last,
  playing = false,
  activeWin = false,
  L,
  v,
  states = [],
  keys = [],
  par = 0,
  elapsed = 0,
  last = 0,
  lastMove = -2,
  former = null,
  dir = 1,
  burst = [],
  wobble = 0,
  promptMove = -1,
  queue = [],
  hintText = '',
  nonce = 0,
  completion = null,
  sparkles = [],
  preview = false,
  focusBack = null;
let ac = null,
  out = null,
  hover = null,
  toastTimer;
const chapters = ['霞光群岛', '星夜森林', '余晖港口'],
  best = (n) => data.best[n] || 0,
  complete = () => data.best.filter((x) => x > 0).length;
const numbered = (n) => String(n + 1).padStart(2, '0'),
  challenging = () => challenge === level && Number.isInteger(target) && target >= par && target <= 9999;
const starsFor = (n, limit) => (!n ? 0 : n <= limit ? 3 : n <= limit + 3 ? 2 : 1);
function save() {
  try {
    localStorage.setItem('echo_partner_v1', JSON.stringify(data));
  } catch {
    if (!memory) notify('浏览器未开放存储，本次仍可游玩');
    memory = true;
  }
}
function audio() {
  if (!data.sound) return;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain();
      out.gain.value = 0.21;
      out.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    data.sound = false;
    soundIcon();
    notify('浏览器未开放音频');
  }
}
function tone(note, l = 0.2, delay = 0, vol = 0.34, type = 'sine') {
  if (!data.sound || !ac || document.hidden) return;
  const o = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime + delay;
  o.type = type;
  o.frequency.value = 440 * 2 ** ((note - 69) / 12);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.014);
  g.gain.exponentialRampToValueAtTime(0.0001, t + l);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + l + 0.01);
}
function soundIcon() {
  $('#music').innerHTML = svg(data.sound ? 'music' : 'mute');
  $('#music').setAttribute('aria-label', data.sound ? '关闭声音' : '开启声音');
}
function notify(message, ms = 1550) {
  clearTimeout(toastTimer);
  $('#toast').textContent = message;
  $('#toast').classList.toggle('on', !!message);
  toastTimer = setTimeout(() => $('#toast').classList.remove('on'), ms);
}
function resize() {
  const b = canvas.getBoundingClientRect();
  W = b.width;
  H = b.height;
  if (!W || !H) return;
  D = min(window.devicePixelRatio || 1.5, 2, 2020 / max(W, H));
  C = context;
  canvas.width = round(W * D);
  canvas.height = round(H * D);
  C.setTransform(D, 0, 0, D, 0, 0);
  C.lineJoin = 'round';
  C.lineCap = 'round';
  sparkles = [];
  let r = seeded(179);
  for (let j = 0; j < 54; j++) sparkles.push([W * r(), H * r(), 0.85 + 2.9 * r(), r() * tau]);
  backdrop();
  layout();
}
function layout() {
  if (!L) return;
  let wide = matchMedia('(orientation:landscape) and (max-height:620px)').matches,
    rect = app.getBoundingClientRect(),
    a = rect.top,
    b = rect.bottom,
    l = rect.left,
    r = rect.right;
  if (preview) {
    a = H * 0.015;
    b = H * 0.975;
    l = W * 0.025;
    r = W * 0.975;
  } else if (wide) {
    r = l + rect.width * 0.559;
    a += playing ? 48 : 10;
    b -= 6;
  } else {
    a = $(playing ? '#hud' : '#title').getBoundingClientRect().bottom + 6;
    b = $(playing ? '#banner' : '#entry').getBoundingClientRect().top - 6;
    l += 9;
    r -= 9;
  }
  const vw = L.w * 100 + 4,
    vh = L.h * 72 + 139;
  scale = min((r - l) / vw, max(115, b - a) / vh, preview ? 4 : 1.31);
  ox = (l + r) * 0.5;
  oy = (a + b) * 0.5 - 18 * scale;
}
function demo() {
  // 起始页展示同一套棋盘和角色。不会以演示状态写入本地通关进度。
  let b = ['#.*..G#', '..o...*', '*.M..o.', '.#...#.'];
  L = { w: 7, h: 4, b: b.join(''), d: 4, bits: { 9: 1, 19: 2 }, all: 3, goal: 5, moon: 16 };
  v = { q: [15, 16, 17, 18, 11], s: 0, f: 0 };
}
function resetState() {
  activeWin = false;
  completion = null;
  queue = [];
  burst = [];
  former = null;
  lastMove = -2;
  states = [];
  keys = [];
  dir = 1;
  promptMove = -1;
  wobble = 0;
  hintText = '';
  nonce++;
  notify('');
}
function showHome() {
  closePanel();
  resetState();
  playing = false;
  theme = floor(level / 6);
  colors = worlds[theme];
  demo();
  app.className = '';
  $('#play').hidden = true;
  $('#entry').hidden = $('#title').hidden = false;
  $('#back').innerHTML = svg('left') + (location.protocol === 'file:' ? '游戏介绍' : '游乐场');
  let invited = challenging() && target >= optimal[level],
    first = complete() === 0 && level === 0;
  $('#progress').textContent = invited
    ? '好友在第 ' + (level + 1) + ' 关用了 ' + target + ' 步'
    : complete()
      ? '穿过 ' + complete() + ' / 18 座岛屿　·　' + (memory ? '进度仅本次' : '本机已保存')
      : '白猫进日门 · 影子踩月台';
  $('#begin').innerHTML =
    (invited ? '接受挑战' : first ? '开始旅程' : complete() === 18 ? '再玩一关' : '继续旅程') +
    '<small>' +
    numbered(level) +
    '　' +
    levels[level][0] +
    ' ›</small>';
  resize();
}
function start(k) {
  closePanel();
  resetState();
  playing = true;
  level = k;
  theme = floor(k / 6);
  colors = worlds[theme];
  L = parse(k);
  v = fresh(L);
  par = optimal[k];
  data.last = k;
  save();
  app.className = 'play';
  $('#back').innerHTML = svg('left') + '首页';
  $('#play').hidden = false;
  $('#entry').hidden = $('#title').hidden = true;
  $('#number').textContent = chapters[theme] + '　' + numbered(k) + ' / 18';
  $('#levelName').textContent = L.title;
  hud();
  resize();
  tone(67, 0.41);
  tone(74, 0.45, 0.13);
}
const moveLabel = ['上', '右', '下', '左', '等一步'];
function suggestion() {
  if (activeWin) return '日月同步，搭档集合！';
  if (hintText) return hintText;
  if (L.b[v.q[0]] === 'a') return '紫桥已开启，现在可以跨过去。';
  if (L.b[v.q[L.d]] === 'G' && v.s !== L.all) return '日门还缺星光，先收齐金色星片。';
  if (L.b[v.q[L.d]] === 'G' && v.q.includes(L.moon)) return '在日门原地等，影子正前往月台。';
  if (L.b[v.q[L.d]] === 'G') return '先踩月亮，再用 ' + L.d + ' 步回到日门。';
  if (!level && keys.join('') === '11') return '踩到月亮了！点中间的爪印，等一步。';
  if (!level && keys.join('') === '114') return '再向右走两步，影子就会抵达月亮。';
  if (v.q[L.d] === L.moon && v.s === L.all) return '现在用 ' + L.d + ' 步去日门，原地等也算一步。';
  if (level === 0 && keys.length === 1) return '再向右走一步，站上蓝色月亮。';
  if (level === 0 && states.length) return '白猫进金色日门，影子要同时踩在月亮上。';
  return L.tip;
}
function hud() {
  let count = L.mask.filter((i) => v.s & L.bits[i]).length;
  $('.stats').innerHTML =
    '<span>步数 <strong>' +
    states.length +
    '</strong> / ' +
    par +
    '</span>' +
    (L.mask.length ? '<span>星片 <strong>' + count + '/' + L.mask.length + '</strong></span>' : '') +
    '<span>影子慢 <i>' +
    L.d +
    '</i> 步</span>';
  let q = Array(L.d).fill(4).concat(keys).slice(-L.d);
  $('#queue').innerHTML =
    '<b>影子下步</b>' +
    q.map((i) => '<i class="' + (i === 4 ? 'wait' : '') + '">' + moves[i][0] + '</i>').join('');
  $('#clue').textContent = suggestion();
  $('[data-go=undo]').disabled = !states.length;
  layout();
}
function posAt(i) {
  let [x, y] = xy(i);
  return [ox + x * scale, oy + y * scale];
}
function puff(i, col, count = 18) {
  let [x, y] = xy(i);
  for (let n = 0; n < count; n++) {
    let a = Math.random() * tau,
      k = Math.random() * 72 + 26;
    burst.push({
      x,
      y: y - 15,
      u: k * cos(a),
      v: k * sin(a) - 60,
      r: 2 + Math.random() * 6,
      col,
      t: time,
      max: 0.36 + 0.52 * Math.random(),
    });
  }
}
function attempt(n) {
  if (!playing || !veil.hidden || activeWin) return;
  if (time - lastMove < 0.138) {
    if (queue.length < 2) queue.push(n);
    return;
  }
  move(n);
}
function move(n) {
  let next = step(L, v, n),
    p = v.q[L.d];
  if (!next) {
    let [_, dx, dy] = moves[n],
      to = p + dx + dy * L.w,
      z = L.b[to];
    wobble = time + 0.2;
    tone(39, 0.19, 0, 0.36, 'triangle');
    if (!queue.length)
      notify(z === 'A' ? '影子踩住紫菱形时才能过桥' : z === 'x' ? '冰裂开了，试试撤销' : '路被挡住了', 880);
    queue = [];
    return;
  }
  notify('');
  nonce++;
  former = v;
  states.push(v);
  keys.push(n);
  lastMove = time;
  v = next;
  hintText = '';
  promptMove = -1;
  if (n === 1 || n === 3) dir = n === 1 ? 1 : -1;
  tone([69, 72, 74, 67, 62][n], 0.21, 0, 0.25);
  if (former.q[0] !== v.q[0]) tone(55 + (v.q[0] % 4) * 2, 0.24, 0.09, 0.18);
  let dest = v.q[L.d];
  if (v.s !== former.s) {
    puff(dest, '#ffff8a');
    tone(81, 0.5, 0.09);
    tone(86, 0.55, 0.19);
  }
  if (v.f !== former.f) {
    puff(p, '#96f4ff');
    tone(90, 0.22, 0, 0.13);
  }
  if (n !== 4 && L.b[dest] === 'p') {
    puff(dest, '#85fbff');
    puff(
      L.ports.find((j) => j !== dest),
      '#85fbff',
    );
    tone(74, 0.4, 0.04);
    tone(86, 0.5, 0.18);
  }
  if (L.b[v.q[0]] === 'a' && former.q[0] !== v.q[0]) {
    puff(v.q[0], '#f6b3ff');
    tone(78, 0.39, 0.12);
  }
  if (won(L, v)) {
    activeWin = true;
    queue = [];
    puff(L.moon, '#c0ffff', 40);
    puff(L.goal, '#fff68f', 50);
    let record = best(level);
    if (!record || record >= states.length) {
      data.best[level] = states.length;
      data.paths[level] = states.length <= 300 ? keys.join('') : '';
    }
    data.last = level === 17 ? data.best.findIndex((n) => !n) : level + 1;
    if (data.last < 0) data.last = 0;
    save();
    [64, 67, 71, 76, 79, 83].forEach((n, i) => tone(n, 0.82, 0.11 * i, 0.4));
    completion = { at: time + 0.86, record };
  }
  hud();
}
function undo() {
  if (!states.length || activeWin) return;
  nonce++;
  queue = [];
  v = states.pop();
  keys.pop();
  promptMove = -1;
  hintText = '';
  former = null;
  burst = [];
  lastMove = -2;
  hud();
  tone(57, 0.27);
}
function helpMove() {
  if (activeWin) return;
  queue = [];
  let token = ++nonce;
  const remaining = optimalRoutes[level];
  let path;
  if (keys.every((n, i) => n === remaining[i])) path = remaining.slice(keys.length);
  else path = solve(L, v);
  if (token !== nonce) return;
  promptMove = path?.[0] ?? -1;
  hintText = path
    ? '下一步 ' +
      moves[promptMove][0] +
      '　' +
      (promptMove === 4 ? '原地等' : '向' + moveLabel[promptMove] + '走') +
      ' · 还需 ' +
      path.length +
      ' 步'
    : '冰路已断，请撤销几步再试。';
  hud();
  tone(83, 0.3);
}
function openPanel(title, html, label = 'AFTERPAWS') {
  playback = null;
  if (veil.hidden) focusBack = document.activeElement;
  veil.hidden = false;
  queue = [];
  hover = null;
  panel.innerHTML = '<div class="en">' + label + '</div><h3 id="head">' + title + '</h3>' + html;
  $('section').scrollTop = 0;
  $('#close').focus({ preventScroll: true });
}
function closePanel() {
  if (veil.hidden) return;
  playback = null;
  veil.hidden = true;
  panel.replaceChildren();
  if (focusBack?.isConnected) focusBack.focus({ preventScroll: true });
}
function levelsMenu() {
  let all = data.best.reduce((sum, b, i) => sum + starsFor(b, optimal[i]), 0);
  openPanel(
    '岛屿航线',
    '<p>自由选关　·　' +
      complete() +
      ' / 18 已过　·　★ ' +
      all +
      ' / 54</p><div id="levels">' +
      levels
        .map(([name], k) => {
          let rank = starsFor(best(k), optimal[k]);
          return (
            '<button class="' +
            (k === level ? 'active' : '') +
            '" data-go="level' +
            k +
            '">' +
            numbered(k) +
            ' ' +
            name +
            '<span>' +
            '★'.repeat(rank) +
            '☆'.repeat(3 - rank) +
            '</span></button>'
          );
        })
        .join('') +
      '</div><div class="muted">到达得一星，最优步数 +3 以内得两星，最短解得三星。<br>收集 6、12、18 座岛可解锁星光发饰。</div>',
  );
}
function guide() {
  openPanel(
    '让日月同时亮起',
    '<div class="tutorial"><b>① 带白猫穿过云岛</b>滑动屏幕、点相邻格或用方向键移动。收齐星片后，白猫走进金色日门。<b>② 影子会重复你走过的路</b>影子慢 3～5 步。先踩月亮，再在规定步数内到日门。点中间的爪印或按空格可原地等，影子会前进。<b>③ 看清下一步</b>轨迹上的光圈是影子下一站。压住紫菱形即可过桥。薄冰离开后会碎，蓝色漩涡成对传送。<b>键盘</b>方向键或 WASD 移动，Z 撤销，R 重来，H 提示。</div><div class="row">' +
      button('close', '记住了', true) +
      '</div>',
    'HOW TO PLAY',
  );
}
function result(record) {
  winRecord = record;
  let steps = states.length,
    n = starsFor(steps, par),
    lastLevel = level === 17;
  let text = challenging()
    ? target === steps
      ? '与好友打成平手'
      : target > steps
        ? '比好友少 ' + (target - steps) + ' 步'
        : '比好友多 ' + (steps - target) + ' 步'
    : steps === par
      ? '找到了最短路线！'
      : !record || record > steps
        ? '刷新个人纪录'
        : '搭档，又见面啦';
  if (!record && [6, 12, 18].includes(complete())) text += ' · 解锁星光发饰';
  openPanel(
    lastLevel && complete() === 18 ? '十八座云岛，再次相遇' : '日月同步！',
    '<div class="earned">' +
      '★'.repeat(n) +
      '☆'.repeat(3 - n) +
      '</div><p>' +
      text +
      '</p><p>本次 <b>' +
      steps +
      '</b> 步　·　最优 <b>' +
      par +
      '</b> 步　·　个人最佳 <b>' +
      best(level) +
      '</b> 步</p><div class="row">' +
      button('restart', '重新挑战') +
      button('share', '分享成绩') +
      '</div><div class="row">' +
      button('trace', '看我的回放') +
      (friendTrace() ? button('friend', '看好友回放') : '') +
      '</div><div class="row">' +
      button(lastLevel ? 'select' : 'next', lastLevel ? '回看航线' : '下一关　›', true) +
      '</div>',
    numbered(level) + '　' + L.title,
  );
}
function share() {
  const url =
    location.protocol === 'file:'
      ? new URL('https://zhuixunzhe.github.io/ai-playground/echo/')
      : new URL(location.origin + location.pathname);
  url.searchParams.set('level', level + 1);
  if (best(level)) url.searchParams.set('steps', best(level));
  const recorded = decodeTrace(level, data.paths[level]);
  if (recorded && recorded.length === best(level) + 1) url.searchParams.set('path', data.paths[level]);
  let message = best(level)
    ? '我用 ' + best(level) + ' 步通过了「' + levels[level][0] + '」，来试试！'
    : '来玩「影子搭档」第 ' + (level + 1) + ' 关吧！';
  openPanel(
    '给朋友的挑战',
    '<p>' +
      message +
      '</p><div class="muted">对方打开后可进入同一关，挑战你的个人最佳。' +
      (url.searchParams.has('path') ? '链接含最佳路线，通关后可看回放。' : '') +
      '</div><input id="link" readonly aria-label="挑战链接"><div class="row">' +
      button('copy', '复制链接', true) +
      (navigator.share ? button('send', '系统分享') : '') +
      '</div><div id="copyState" role="status"></div>' +
      (activeWin && level < 17 ? '<div class="row">' + button('next', '下一关　›') + '</div>' : ''),
    'FRIEND CHALLENGE',
  );
  $('#link').value = url.href;
  $('#link').onclick = () => $('#link').select();
  $('[data-go=copy]').onclick = async () => {
    const el = $('#copyState'),
      link = $('#link');
    try {
      await navigator.clipboard.writeText(url.href);
      el.textContent = '已复制，粘贴给朋友就能玩。';
    } catch {
      link.focus();
      link.select();
      link.setSelectionRange(0, link.value.length);
      el.textContent = '长按选中的网址即可复制。';
    }
  };
  if (navigator.share)
    $('[data-go=send]').onclick = async () => {
      try {
        await navigator.share({ title: '影子搭档', text: message, url: url.href });
      } catch (e) {
        if (e.name !== 'AbortError' && $('#copyState')) $('#copyState').textContent = '请复制链接分享。';
      }
    };
}
function command(id) {
  if (!id) return;
  audio();
  if (id.startsWith('level')) {
    start(+id.slice(5));
    return;
  }
  if (id.startsWith('mv')) {
    attempt(+id.slice(2));
    return;
  }
  switch (id) {
    case 'begin':
      start(level);
      break;
    case 'next':
      start((level + 1) % 18);
      break;
    case 'restart':
      start(level);
      break;
    case 'select':
      levelsMenu();
      break;
    case 'share':
      share();
      break;
    case 'trace':
      playTrace(false);
      break;
    case 'friend':
      playTrace(true);
      break;
    case 'toResult':
      result(winRecord);
      break;
    case 'toggle':
    case 'advance':
    case 'prev':
      traceControl(id);
      break;
    case 'hint':
      helpMove();
      break;
    case 'undo':
      undo();
      break;
    case 'close':
      closePanel();
      if (activeWin) showHome();
      break;
    case 'guide':
      guide();
      break;
    case 'home':
      showHome();
      break;
  }
}
function setup() {
  for (let [id, label] of [
    ['undo', '撤销'],
    ['restart', '重来'],
    ['hint', '提示'],
    ['select', '选关'],
  ])
    for (let el of document.querySelectorAll('[data-go=' + id + ']')) el.innerHTML = svg(id) + label;
  $('[data-go=share]').innerHTML = svg('link') + '邀请搭档';
  $('.pad').innerHTML = moves
    .map(
      (m, n) =>
        '<button data-go="mv' +
        n +
        '" aria-label="' +
        moveLabel[n] +
        '">' +
        (n === 4 ? svg('paw') + '等待' : svg('arrow', 90 * n)) +
        '</button>',
    )
    .join('');
  soundIcon();
  $('#guide').innerHTML = svg('guide');
  $('#music').onclick = () => {
    data.sound = !data.sound;
    soundIcon();
    save();
    if (data.sound) {
      audio();
      if (out) out.gain.value = 0.21;
      tone(74);
    } else if (out) out.gain.value = 0;
  };
  $('#back').onclick = () => {
    if (playing) {
      level = data.last;
      showHome();
    } else if (location.protocol === 'file:') guide();
    else location.assign('../index.html');
  };
  $('#guide').onclick = guide;
  $('#begin').onclick = () => command('begin');
  $('#close').onclick = () => command('close');
  document.addEventListener('click', (e) => {
    if (e.target === veil) command('close');
    else command(e.target.closest('[data-go]')?.dataset.go);
  });
  const map = {
    ArrowUp: 0,
    KeyW: 0,
    ArrowRight: 1,
    KeyD: 1,
    ArrowDown: 2,
    KeyS: 2,
    ArrowLeft: 3,
    KeyA: 3,
    Space: 4,
  };
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.code === 'Escape') {
      if (!veil.hidden) command('close');
      else if (playing) showHome();
      return;
    }
    if (!veil.hidden) return;
    if (e.code === 'Enter' && !playing) {
      e.preventDefault();
      command('begin');
      return;
    }
    if (!playing) return;
    if (e.code in map) {
      e.preventDefault();
      if (!e.repeat) command('mv' + map[e.code]);
    } else if (e.code === 'KeyZ') command('undo');
    else if (e.code === 'KeyR') command('restart');
    else if (e.code === 'KeyH') command('hint');
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (!playing || activeWin || !veil.hidden || hover) return;
    audio();
    canvas.setPointerCapture(e.pointerId);
    hover = [e.pointerId, e.clientX, e.clientY];
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!hover || e.pointerId !== hover[0]) return;
    let dx = e.clientX - hover[1],
      dy = e.clientY - hover[2];
    hover = null;
    if (!playing || activeWin || !veil.hidden) return;
    if (Math.hypot(dx, dy) >= 16) {
      attempt(abs(dx) > abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
      return;
    }
    let p = v.q[L.d],
      x = round((e.clientX - ox) / scale / 100 + (L.w - 1) * 0.5),
      y = round((e.clientY - oy) / scale / 72 + (L.h - 1) * 0.5);
    if (x < 0 || x >= L.w || y < 0 || y >= L.h) return;
    let j = moves.findIndex(([_, a, b]) => a + (p % L.w) === x && b + floor(p / L.w) === y);
    if (j >= 0) attempt(j);
    else notify('点白猫相邻的格子，或向想去的方向滑动。');
  });
  for (let event of ['pointercancel', 'lostpointercapture'])
    canvas.addEventListener(event, (e) => {
      if (e.pointerId === hover?.[0]) hover = null;
    });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      queue = [];
      hover = null;
      ac?.suspend();
    } else if (data.sound) ac?.resume();
  });
}
function heroAt(i, ghost) {
  let p = xy(v.q[i]),
    f = clamp((time - lastMove) / 0.19),
    t = 1 - (1 - f) ** 2,
    jump = 0;
  if (former && f < 1) {
    let prev = xy(former.q[i]),
      jumpSize = former.q[i] === v.q[i] ? 6 : 19;
    if (abs(prev[0] - p[0]) + abs(prev[1] - p[1]) < 160) {
      p = p.map((n, k) => mix(prev[k], n, t));
      jump = sin(f * Math.PI) * jumpSize;
    } else {
      if (f < 0.5) p = prev;
      C.globalAlpha = abs(f - 0.5) * 2;
      jump = sin(f * Math.PI) * 12;
    }
  }
  let same = v.q[0] === v.q[L.d];
  if (same) p[0] += ghost ? -21 : 16;
  let protectedAbove = playing && ['a', 'A', 'G', 'M', 'o', 'p'].includes(L.b[v.q[i] - L.w]);
  if (protectedAbove) p[1] += 12;
  let r = playing ? (same ? 0.92 : protectedAbove ? 0.91 : 1.09) : preview ? 1.99 : 1.56;
  if (!playing) {
    p = xy(ghost ? 16 : 18);
    p[1] += sin(time * 1.5) * 4;
  }
  cat(p[0], p[1], r, ghost, ghost ? 1 : playing ? dir : -1, jump, activeWin);
  if (!ghost && complete() >= 6) {
    let x = p[0] - 17 * r,
      y = p[1] - 56 * r - jump;
    star(x, y, 8 * r, complete() >= 12 ? '#ffb846' : '#ff96b8', 5, '#fffee0', 1.7);
    if (complete() === 18) for (let n of [-1, 1]) star(x + n * 12, y + 2, 4 * r, '#fffda8');
  }
  C.globalAlpha = 1;
}
function draw() {
  C = context;
  C.setTransform(D, 0, 0, D, 0, 0);
  C.drawImage(sky, 0, 0, W, H);
  for (let [x, y, r, k] of sparkles) {
    C.globalAlpha = 0.39 + 0.3 * sin(time * 1.3 + k);
    star(x + 8 * sin(time * 0.44 + k), (y + H - ((time * r * 1.6) % H)) % H, r * 1.23, '#fffbe3');
  }
  C.globalAlpha = 1;
  C.save();
  C.translate(ox + max(0, wobble - time) * 19 * sin(time * 83), oy + (playing ? 0 : 5 * sin(time * 1.6)));
  C.scale(scale, scale);
  let start = floor(L.w / 2);
  C.save();
  C.globalAlpha = 0.62;
  for (let j = 0; j < 3; j++) {
    let x = (j - 1) * L.w * 41 + sin(time * 0.8 + j) * 7,
      y = L.h * 36 + 20;
    let g = grad(x, y, x, y + 146, '#a4fff8', '#98ddff00');
    C.fillStyle = g;
    C.fillRect(x, y, 20 + j * 8, 154);
    for (let k = 0; k < 7; k++) {
      let v = y + ((time * 67 + k * 43) % 118);
      line(
        [
          [x + 3 + k * 3, v],
          [x + 3 + k * 3, v + 18],
        ],
        '#fff7c873',
        1.4,
      );
    }
  }
  C.restore();
  for (let i = 0; i < L.b.length; i++) {
    let z = L.b[i];
    if (z === '_') continue;
    let [x, y] = xy(i);
    C.save();
    C.translate(x, y);
    island(i, z);
    C.restore();
  }
  if (playing) {
    // 接近目标时保留侧边标记，避免角色遮住倒数第二排的机关。
    for (let [i, tint] of [
      [L.goal, '#f49238'],
      [L.moon, '#285fb9'],
    ]) {
      let [u, v0] = xy(i);
      let hot = (i === L.goal && v.q[L.d] === i) || (i === L.moon && v.q[0] === i);
      rect(u - 33, v0 + 20, 66, 11, 5.5, tint, hot ? '#ffffbb' : '#fffffe9e', hot ? 3 : 1.3);
      if (hot) star(u, v0 + 25, 10, '#fffed1');
    }
    // 显示接下来几步，传送点之间不画横穿整座岛的连线。
    C.setLineDash([6, 7]);
    C.lineDashOffset = -time * 17;
    for (let j = 1; j <= L.d; j++) {
      let a = xy(v.q[j - 1]),
        b = xy(v.q[j]);
      if (abs(a[0] - b[0]) + abs(a[1] - b[1]) < 160) line([a, b], '#efffffcd', 3.4);
    }
    C.setLineDash([]);
    let [x, y] = xy(v.q[1]);
    oval(x, y, 35, 24, null, '#cdffff', 2.5 + sin(time * 4));
    if (promptMove >= 0) {
      let [u, v0] = xy(v.q[L.d]),
        [_, dx, dy] = moves[promptMove];
      oval(u + dx * 100, v0 + dy * 72, 42, 29, '#fbffa455', '#fff8b2', 4 + 1.4 * sin(time * 5));
    }
  } else {
    // 两只猫之间连接一条星光回放轨迹。
    C.beginPath();
    C.moveTo(-96, -58);
    C.quadraticCurveTo(0, -133, 96, -58);
    C.setLineDash([4, 10]);
    C.lineDashOffset = -time * 14;
    paint(null, '#fff2c8', 3);
    C.setLineDash([]);
    for (let k = 0; k < 3; k++)
      star(0, -98, 18 - k * 3, ['#ffab21', '#ffd445', '#ffffbc'][k], 5, '#fff8b6', 1);
  }
  let a = v.q[0],
    b = v.q[L.d];
  if (playing && a > b) {
    heroAt(L.d, false);
    heroAt(0, true);
  } else {
    heroAt(0, true);
    heroAt(L.d, false);
  }
  for (let q of burst) {
    let age = time - q.t,
      f = age / q.max;
    if (f >= 1) continue;
    C.globalAlpha = 1 - f;
    star(q.x + q.u * age, q.y + q.v * age + 108 * age * age, q.r, q.col);
  }
  burst = burst.filter((q) => time - q.t < q.max);
  C.restore();
}
// 只接受五个动作组成的完整过关录像。回放不调用玩家移动接口，以免把别人的路线写进个人纪录。
function decodeTrace(k, raw) {
  if (typeof raw !== 'string' || !/^[0-4]{1,300}$/.test(raw)) return null;
  let spec = parse(k),
    state = fresh(spec),
    seq = [state];
  for (let c of raw) {
    if (won(spec, state)) return null;
    state = step(spec, state, Number(c));
    if (!state) return null;
    seq.push(state);
  }
  return won(spec, state) ? seq : null;
}
function friendTrace() {
  if (!challenging()) return null;
  let path = decodeTrace(level, params.get('path'));
  return path && path.length - 1 === target ? path : null;
}
let playback = null,
  winRecord = 0;
function playTrace(friend) {
  const steps = friend ? friendTrace() : [...states, v];
  if (!steps) return;
  const title = friend ? '搭档的旅程' : '我的旅程';
  openPanel(
    title,
    '<canvas id="memory" width="720" height="508" style="display:block;width:100%;border-radius:18px"></canvas><p id="readout"></p><div class="row">' +
      button('prev', '上一步') +
      button('toggle', '暂停') +
      button('advance', '下一步') +
      '</div><div class="row">' +
      button('toResult', '回到结算', true) +
      '</div>',
    'AFTERPAWS　/　回放',
  );
  playback = { steps, at: 0, prev: 0, changed: -2, pause: false, deadline: time + 0.65, drawn: -1 };
  paintTrace();
}
function traceControl(action) {
  const r = playback;
  if (!r || !$('#memory')) return;
  if (action === 'toggle') {
    if (r.at === r.steps.length - 1) {
      r.at = 0;
      r.prev = 0;
      r.pause = false;
      r.changed = -2;
    } else r.pause = !r.pause;
    r.deadline = time + 0.54;
  } else {
    r.pause = true;
    r.prev = r.at;
    r.at = clamp(r.at + (action === 'prev' ? -1 : 1), 0, r.steps.length - 1);
    r.changed = time;
  }
  paintTrace();
}
function paintTrace() {
  const r = playback,
    c = $('#memory');
  if (!r || !c) return;
  if (!r.pause && time >= r.deadline) {
    r.prev = r.at;
    r.at = min(r.steps.length - 1, r.at + 1);
    r.changed = time;
    r.deadline = time + 0.52;
    if (r.at === r.steps.length - 1) r.pause = true;
    tone(r.pause ? 79 : 64 + (r.at % 4) * 3, 0.26, 0, 0.21);
  }
  if (r.drawn !== r.at) {
    $('#readout').textContent =
      '第 ' +
      r.at +
      ' / ' +
      (r.steps.length - 1) +
      ' 步' +
      (r.at === r.steps.length - 1 ? '　日月同步！' : '');
    r.drawn = r.at;
    $('[data-go=prev]').disabled = !r.at;
    $('[data-go=advance]').disabled = r.at === r.steps.length - 1;
  }
  const label = r.at === r.steps.length - 1 ? '重播' : r.pause ? '播放' : '暂停',
    button = $('[data-go=toggle]');
  if (button.textContent !== label) button.textContent = label;
  // 暂借主场景画笔绘制独立小窗，归还时保持结算局面、存档和步数不变。
  const old = [C, v, former, lastMove, dir, activeWin];
  try {
    C = c.getContext('2d');
    v = r.steps[r.at];
    former = r.steps[r.prev];
    lastMove = r.changed;
    activeWin = r.at === r.steps.length - 1;
    dir = v.q[L.d] % L.w < former.q[L.d] % L.w ? -1 : 1;
    C.save();
    C.lineJoin = 'round';
    C.lineCap = 'round';
    C.drawImage(sky, 0, 0, c.width, c.height);
    C.translate(c.width / 2, c.height / 2 - 9);
    let s = min(694 / (L.w * 100), 493 / (L.h * 72 + 102));
    C.scale(s, s);
    for (let i = 0; i < L.b.length; i++) {
      C.save();
      C.translate(...xy(i));
      island(i, L.b[i]);
      C.restore();
    }
    C.setLineDash([6, 7]);
    line(v.q.map(xy), '#edffffcc', 3);
    C.setLineDash([]);
    heroAt(0, true);
    heroAt(L.d, false);
    C.restore();
  } finally {
    [C, v, former, lastMove, dir, activeWin] = old;
  }
}

function frame(ms) {
  time += last ? clamp((ms - last) / 1000, 0, 0.09) : 0.01;
  last = ms;
  if (veil.hidden) {
    if (queue.length && !activeWin && time - lastMove >= 0.16) move(queue.shift());
    if (completion && time > completion.at) {
      let r = completion.record;
      completion = null;
      result(r);
    }
    draw();
  } else if (playback && $('#memory')) paintTrace();
  requestAnimationFrame(frame);
}
// 预计算的关卡最优解随构建写入，手机无需为显示目标步数进行全图求解。
const optimalRoutes = /*ROUTES*/ [],
  optimal = optimalRoutes.map((q) => q.length);
setup();
showHome();
requestAnimationFrame(frame);
