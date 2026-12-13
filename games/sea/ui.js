const icons = {
  piano:
    'M2 4H22V20H2ZM7 5V13M12 5V13M17 5V13M6 13H8V5H6ZM11 13H13V5H11ZM16 13H18V5H16ZM7 13V20M12 13V20M17 13V20',
  home: 'M3 11 12 3 21 11V21H15V14H9V21H3Z',
  audio: 'M4 10H8L13 5V19L8 14H4ZM16 9Q19 12 16 15M19 6Q25 12 19 18',
  mute: 'M3 10H7L12 5V19L7 14H3ZM16 9L22 15M16 15L22 9',
  music: 'M9 18V6L20 3V15M9 10L20 7M9 18A3.3 2.7 0 1 1 8.99 17.98M20 15A3.3 2.7 0 1 1 19.99 14.98',
  mail: 'M2 5H22V20H2ZM2 6 12 14 22 6',
  retry: 'M5 7A9 9 0 1 1 3 15M5 2V8H11',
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
    performances: {},
    pianoSteps: {},
    lastPiano: null,
    wear: 0,
    dye: 0,
    mute: false,
  },
  transient = false;
try {
  let raw = localStorage.getItem(stateKey);
  if (raw) Object.assign(saved, JSON.parse(raw));
} catch {
  transient = true;
}
let mode = 'home',
  bounds,
  strokes,
  popTimer,
  visit = -1,
  visitAt = -10,
  activeFinger = null;
const touches = new Map(),
  homeColor = () => dyes[saved.dye] || teal;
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
  shade.hidden = false;
  panel.innerHTML = '<div class="tag">' + tag + '</div><h2 id="panelTitle">' + title + '</h2>' + html;
  $('section').scrollTop = 0;
  $('section').focus({ preventScroll: true });
  cancelStroke();
}
function closeBox() {
  shade.hidden = true;
  panel.replaceChildren();
}
function display(which, html) {
  if (which !== 'piano') piano.stop();
  closeBox();
  mode = which;
  cancelStroke();
  touches.clear();
  tailTime = -1;
  $('#toast').className = '';
  screenEl.className = which;
  screenEl.innerHTML = html;
  const isHome = mode === 'home';
  const label = isHome ? '游乐场' : '曲库';
  $('#back').hidden = isHome && !online;
  $('#back').innerHTML = icon('back') + label;
  $('#back').setAttribute('aria-label', '返回' + label);
  soundLabel();
  layout();
}
function soundLabel() {
  $('#audio').innerHTML = icon(saved.mute ? 'mute' : 'audio') + (saved.mute ? '静音' : '声音');
}
function layout() {
  if (mode === 'piano') return piano.resize();
  if (mode === 'home') return library.fit();
  const b = $('.artboard').getBoundingClientRect();
  bounds = { x: b.left + 8, y: b.top + 12, w: b.width - 16, h: b.height - 24 };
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
  // 帧率降低时只调整画布像素密度。保留正在演奏的音符。
  if (resized) {
    cancelStroke();
    touches.clear();
  }
  tailTime = -1;
  scenery(scene);
  layout();
}
