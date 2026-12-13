const icons = {
  piano:
    'M2 4H22V20H2ZM7 5V13M12 5V13M17 5V13M6 13H8V5H6ZM11 13H13V5H11ZM16 13H18V5H16ZM7 13V20M12 13V20M17 13V20',
  home: 'M3 11 12 3 21 11V21H15V14H9V21H3Z',
  audio: 'M4 10H8L13 5V19L8 14H4ZM16 9Q19 12 16 15M19 6Q25 12 19 18',
  mute: 'M3 10H7L12 5V19L7 14H3ZM16 9L22 15M16 15L22 9',
  map: 'M2 5 9 2 15 5 22 2V19L15 22 9 19 2 22ZM9 2V19M15 5V22',
  ocean: 'M2 10Q5 6 9 10T16 10T22 10M2 16Q5 12 9 16T16 16T22 16M12 2V6M10 4H14',
  music: 'M9 18V6L20 3V15M9 10L20 7M9 18A3.3 2.7 0 1 1 8.99 17.98M20 15A3.3 2.7 0 1 1 19.99 14.98',
  pet: 'M3 12C3 0 21 0 21 12Q18 16 15 12Q12 16 9 12Q6 16 3 12ZM7 15Q4 17 7 20M12 15Q10 19 12 22M17 15Q14 18 17 20M9 9V10M15 9V10',
  mail: 'M2 5H22V20H2ZM2 6 12 14 22 6',
  undo: 'M8 5 3 10 8 15M4 10H14A6 6 0 0 1 14 22H11',
  retry: 'M5 7A9 9 0 1 1 3 15M5 2V8H11',
  help: 'M10 19H14M9 16Q9 14 6 11A7 7 0 1 1 18 11Q15 14 15 16ZM11 22H13',
  back: 'M15 5 8 12 15 19',
  next: 'M9 5 16 12 9 19',
  go: 'M6 3 21 12 6 21Z',
  pause: 'M8 5V19M16 5V19',
};
function icon(k) {
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65"><path d="' +
    icons[k] +
    '"/></svg>'
  );
}
function btn(action, label, ico = '', css = '') {
  return (
    '<button data-act="' + action + '" class="' + css + '">' + (ico ? icon(ico) : '') + label + '</button>'
  );
}
const screenEl = $('#screen'),
  shade = $('#shade'),
  panel = $('#panel'),
  online = document.documentElement.hasAttribute('data-arcade') && location.protocol !== 'file:';
const stateKey = 'starTide2.1';
let saved = {
    scores: Array(30).fill(0),
    performances: {},
    pianoSteps: {},
    lastPiano: null,
    pearls: [],
    name: '小澜',
    wear: 0,
    dye: 0,
    buddy: 0,
    find: [],
    mute: false,
    draft: [],
    day: '',
    daily: 0,
  },
  transient = false;
try {
  let raw = localStorage.getItem(stateKey);
  if (raw) Object.assign(saved, JSON.parse(raw));
} catch {
  transient = true;
}
let mode = 'home',
  index = 0,
  st,
  g,
  bounds,
  strokes = null,
  help = false,
  dayMode = false,
  stageStart = 0,
  petPos = null,
  lastPanel = '',
  popTimer,
  chapter = 0,
  winAt = 0,
  visit = -1,
  visitAt = -10,
  held = null,
  vortex = null,
  epoch = 0;
const touches = new Map(),
  homeColor = () => dyes[saved.dye],
  isWide = () => matchMedia('(orientation:landscape) and (max-height:620px)').matches;
const amount = () => saved.scores.filter(Boolean).length,
  earned = () => saved.pearls.length,
  stars = () => saved.scores.reduce((a, b) => a + b, 0);
const dayKey = () => {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};
function save() {
  try {
    localStorage.setItem(stateKey, JSON.stringify(saved));
  } catch {
    if (!transient) notify('浏览器无法保存进度，本次仍可继续');
    transient = true;
  }
}
function notify(s, ms = 1750) {
  const el = $('#toast');
  clearTimeout(popTimer);
  el.textContent = s;
  el.className = 'on';
  popTimer = setTimeout(() => (el.className = ''), ms);
}
function openBox(tag, title, html) {
  lastPanel = tag;
  shade.hidden = false;
  panel.innerHTML = '<div class="tag">' + tag + '</div><h2 id="panelTitle">' + title + '</h2>' + html;
  $('section').scrollTop = 0;
  $('section').focus({ preventScroll: true });
  cancelStroke();
}
function closeBox() {
  shade.hidden = true;
  panel.replaceChildren();
  lastPanel = '';
}
function display(which, html) {
  if (mode === 'piano' && which !== 'piano') piano.stop();
  closeBox();
  mode = which;
  epoch++;
  cancelStroke();
  touches.clear();
  held = null;
  tailTime = -1;
  $('#toast').className = '';
  screenEl.className = which;
  screenEl.innerHTML = html;
  $('#back').innerHTML =
    icon(which === 'home' ? 'back' : 'home') + (which === 'home' ? (online ? '游乐场' : '关于') : '首页');
  $('#back').setAttribute('aria-label', which === 'home' ? '返回或查看关于' : '返回首页');
  soundLabel();
  layout();
}
function soundLabel() {
  $('#audio').innerHTML = icon(saved.mute ? 'mute' : 'audio') + (saved.mute ? '静音' : '声音');
}
function layout() {
  if (mode === 'piano') return piano.resize();
  let b = $('.artboard')?.getBoundingClientRect();
  if (!b) return;
  if (mode === 'play') {
    const z = min(b.width / 360, b.height / 400);
    bounds = { x: b.left + (b.width - z * 360) / 2, y: b.top + (b.height - z * 400) / 2, z };
  } else bounds = { x: b.left + 8, y: b.top + 12, w: b.width - 16, h: b.height - 24 };
}
function fit() {
  let box = cv.getBoundingClientRect();
  const resized = W !== box.width || H !== box.height;
  W = box.width;
  H = box.height;
  if (!W || !H) return;
  D = min(devicePixelRatio || 1, 2, 1900 / max(W, H), sqrt((low ? 680000 : 1800000) / (W * H)));
  R = limit(min(W / 410, H / 730), 0.67, 1.64);
  cv.width = round(W * D);
  cv.height = round(H * D);
  ctx.setTransform(D, 0, 0, D, 0, 0);
  // 帧率降低时只调整画布像素密度。保留同一坐标系内正在绘制的洋流和多指手势。
  if (resized) {
    cancelStroke();
    touches.clear();
  }
  tailTime = -1;
  scenery(scene);
  layout();
}
function nextLevel() {
  const n = saved.scores.findIndex((n) => !n);
  return n < 0 ? 0 : n;
}
function home() {
  let k = nextLevel();
  dayMode = false;
  musicOn = false;
  visit = -1;
  shine = 0;
  if (scene !== floor(k / 6)) scenery(floor(k / 6));
  const selected = piano.lastSong();
  display(
    'home',
    '<div class="hero"><div class="tag">STAR TIDE Ⅱ</div><h1>晚安星海</h1><p>星海奇旅</p></div><div class="dock"><div class="welcome"></div>' +
      btn('pOpen', '跟弹钢琴<small>' + selected.title + '　›</small>', 'piano', 'primary pianoEntry') +
      btn(
        'start',
        (amount() ? '继续闯关' : '洋流闯关') + '<small>' + areas[scene][0] + '　›</small>',
        '',
        'start',
      ) +
      '<div class="shortcuts">' +
      btn('atlas', '星图', 'map') +
      btn('ocean', '自由海', 'ocean') +
      btn('music', '音乐盒', 'music') +
      btn('house', '家园', 'pet') +
      btn('letters', '来信', 'mail') +
      '</div></div>',
  );
  $('.welcome').textContent = transient
    ? '进度仅在本次打开期间保留'
    : saved.pianoSteps[selected.id]
      ? '从上次的音符继续，慢慢弹就好'
      : amount()
        ? saved.name + ' 和你，点亮了 ' + amount() + ' / 30 片星海'
        : '不用识谱，跟着亮起的琴键弹一首歌';
}
function atlas(k) {
  chapter = k;
  const data = areas[k];
  let nav = areas
    .map((a, i) => btn('tab' + i, ['浅湾', '花园', '镜海', '遗迹', '潮汐'][i], '', i === k ? 'active' : ''))
    .join('');
  let html = '<div class="chapters">' + nav + '</div><p>' + data[1] + '</p><div id="levels">';
  for (let j = 0; j < 6; j++) {
    let n = k * 6 + j,
      v = saved.scores[n];
    html += btn(
      'level' + n,
      '<span>' +
        String(n + 1).padStart(2, '0') +
        '　' +
        stages[n].name +
        '</span><b>' +
        '✦'.repeat(v) +
        '·'.repeat(3 - v) +
        (saved.pearls.includes(n) ? ' ◈' : '') +
        '</b>',
      '',
      n === nextLevel() ? 'active' : '',
    );
  }
  openBox(
    'ATLAS　·　' + stars() + ' / 90',
    data[0],
    html +
      '</div>' +
      btn('daily', '每日漂流' + (saved.day === dayKey() ? ' ✓' : ''), 'ocean') +
      btn('guide', '玩法说明', 'help') +
      '<small class="note">每关有三颗星，分别奖励抵达、拾贝和省下潮力。</small>',
  );
}
function guide() {
  openBox(
    'FIELD NOTES',
    '洋流手册',
    '<p>从水母头顶起笔，按住画出航线。松手后，它会顺着洋流前进。可以分段画，每一笔都会消耗潮力。</p><p>收齐星光后游进弯月。绕开暗礁和光门，试着顺路捡起金色扇贝。潮力耗尽可以撤销或重来，不限次数。</p><p>亮起数字的花要按顺序触碰。镜海的粉色星星只能由粉色倒影收集。紫色星门会把水母送到另一侧。最后一章需要先留下一段回声。</p>' +
      btn('atlas', '查看星图', 'map') +
      btn('close', '明白了', '', 'primary'),
  );
}
function house() {
  const n = earned(),
    v = amount(),
    needs = [0, 1, 3, 6, 10, 15],
    hats = [0, 2, 5, 10],
    companions = [0, 1, 3, 6];
  let swatches = dyes
    .map(
      (d, i) =>
        '<button aria-label="水母配色 ' +
        (i + 1) +
        '" data-act="dye' +
        i +
        '" class="chip ' +
        (i === saved.dye ? 'active' : n < needs[i] ? 'locked' : '') +
        '">' +
        (n < needs[i] ? needs[i] + ' 贝' : '<i style="--d:' + d + '"></i>') +
        '</button>',
    )
    .join('');
  let choose = (type, list, locks, value) =>
    list
      .map((s, i) =>
        btn(type + i, s + (v < locks[i] ? ' · ' + locks[i] + '关' : ''), '', i === value ? 'active' : ''),
      )
      .join('');
  openBox(
    'MY LAGOON　·　' + n + ' / 30',
    '星光家园',
    '<canvas width="600" height="240" id="preview" style="height:114px;width:100%;object-fit:contain"></canvas><div class="flex"><strong id="petName"></strong>' +
      btn('rename', '改名') +
      '</div><small class="note">拾贝解锁颜色，完成关卡带回饰品与伙伴。</small><div class="flex">' +
      swatches +
      '</div><label>头饰</label><div>' +
      choose('wear', ['素颜', '花朵', '皇冠', '光环'], hats, saved.wear) +
      '</div><label>陪伴</label><div>' +
      choose('buddy', ['独游', '海龟', '蝠鲼', '星鲸'], companions, saved.buddy) +
      '</div><h3>海底收藏</h3><p>' +
      areas
        .map(
          (a, i) =>
            ['月光贝', '珊瑚花', '琉璃镜', '星门石', '鲸歌谱'][i] +
            '　' +
            saved.pearls.filter((x) => floor(x / 6) === i).length +
            ' / 6',
        )
        .join('\n') +
      '</p><small class="note">自由海的秘密　' +
      saved.find.length +
      ' / 3　' +
      saved.find.map((i) => ['回声', '漩涡', '聚光'][i]).join(' · ') +
      '</small>' +
      btn('close', '回到海里', '', 'primary'),
  );
  $('#petName').textContent = saved.name;
  let c = $('#preview').getContext('2d');
  bell(c, 300, 97, 73, homeColor(), saved.wear);
  if (saved.buddy) visitor(c, 116, 143, 75, saved.buddy);
}
function change(key, i) {
  const n = { wear: [0, 2, 5, 10], buddy: [0, 1, 3, 6], dye: [0, 1, 3, 6, 10, 15] }[key][i],
    color = key === 'dye';
  if (n > (color ? earned() : amount())) {
    let text = color ? '收集 ' + n + ' 枚扇贝后解锁' : '完成 ' + n + ' 关后解锁';
    $('#petName').textContent = text;
    return;
  }
  saved[key] = i;
  save();
  house();
  note(0, 4);
}
function openOcean() {
  musicOn = false;
  display(
    'ocean',
    '<div class="word">在水里，慢慢画一个圈<span>长按唤起回声 · 双指聚光 · 划动引鱼</span></div><div class="foot">' +
      btn('scene', areas[scene][0], 'ocean') +
      btn('music', '音乐盒', 'music') +
      btn('house', '家园', 'pet') +
      '</div>',
  );
  visit = 1;
  visitAt = tide;
}
function secret(i, x, y) {
  if (!saved.find.includes(i)) {
    saved.find.push(i);
    save();
    notify('发现了「' + ['回声', '漩涡', '聚光'][i] + '」 · 已收入家园');
  }
  visit = [3, 2, 1][i];
  visitAt = tide;
  shine = 3;
  scatter(x, y, gold, 35, 2);
  chord(i);
}
function about() {
  openBox(
    'STAR TIDE Ⅱ',
    '晚安星海',
    '<p>送给每一个想在海里发一会儿呆的人。</p><p>进度和装扮由浏览器保存在这台设备上。音符和留言只会进入你主动生成的分享链接。</p>' +
      btn('guide', '怎么玩', 'help') +
      '<a href="https://zhuixunzhe.github.io/ai-playground/sea/classic/">初代星海 ↗</a>',
  );
}
