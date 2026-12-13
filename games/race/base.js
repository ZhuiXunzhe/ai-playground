'use strict';
const WX = typeof wx !== 'undefined' && typeof wx.createCanvas === 'function',
  canvas = WX ? wx.createCanvas() : document.querySelector('canvas'),
  hudCanvas = WX ? wx.createCanvas() : document.createElement('canvas'),
  c = hudCanvas.getContext('2d');
const gl = canvas.getContext('webgl', {
  antialias: true,
  alpha: false,
  depth: true,
  preserveDrawingBuffer: false,
});
if (!gl) {
  let error = '请开启 WebGL 图形加速，或换用支持 WebGL 的浏览器';
  if (WX) wx.showModal({ title: '夜弧疾驰', content: error });
  else document.body.textContent = error;
  return;
}
const PI = Math.PI,
  TAU = 2 * PI,
  { sin, cos, abs, sqrt, atan2, floor, max, min, exp } = Math,
  clamp = (n, l = 0, h = 1) => max(l, min(n, h)),
  mix = (a, b, p) => a + (b - a) * p,
  mod = (n, d) => ((n % d) + d) % d,
  angle = (n) => mod(n + PI, TAU) - PI;
let seed = 58;
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const cyan = '#53ffe9',
  pink = '#ff3978',
  gold = '#ffe561',
  white = '#f4f7ff',
  muted = '#a5b2d6',
  navy = '#10122d';
const cars = [
  {
    name: '潮汐',
    code: 'TIDAL  /  01',
    role: '灵巧型',
    desc: '抓地稳定，适合初次上路',
    top: 268,
    power: 17,
    grip: 1.26,
    boost: 67,
    paint: ['#bdfff9', '#31eddf', '#008f9d', '#075070', '#0b273e'],
  },
  {
    name: '焰隼',
    code: 'FALCON  /  02',
    role: '极速型',
    desc: '长直道优势，入弯记得收油',
    top: 314,
    power: 12,
    grip: 0.9,
    boost: 61,
    paint: ['#ffe6ae', '#ff8936', '#f34323', '#ad183a', '#500e36'],
  },
  {
    name: '脉冲',
    code: 'PULSE  /  03',
    role: '爆发型',
    desc: '出弯喷射强劲，连续滑行蓄能',
    top: 282,
    power: 20,
    grip: 1.02,
    boost: 97,
    paint: ['#fff0ff', '#ed9fff', '#a14efe', '#572eb0', '#251951'],
  },
  {
    name: '曜金',
    code: 'AURUM',
    role: '复古肌肉',
    desc: '宽体长引擎盖，直道后劲强',
    top: 306,
    power: 15,
    grip: 0.96,
    boost: 78,
    paint: ['#fff7bb', '#ffd128', '#ffa026', '#973607', '#451829'],
  },
  {
    name: '雪豹',
    code: 'LYNX',
    role: '拉力掀背',
    desc: '短轴距，连续急弯精准切线',
    top: 263,
    power: 21,
    grip: 1.31,
    boost: 82,
    paint: ['#ffffff', '#e5f1ff', '#88bafa', '#374093', '#111b31'],
  },
  {
    name: '赤霄',
    code: 'VANTA',
    role: '开放座舱',
    desc: '独立轮拱，低重心高速过弯',
    top: 296,
    power: 18,
    grip: 1.17,
    boost: 76,
    paint: ['#ffdfed', '#fa174f', '#c60c48', '#920731', '#490835'],
  },
  {
    name: '逐风',
    code: 'KITE',
    role: '耐力原型',
    desc: '座舱前移，双鳍导流尾翼',
    top: 324,
    power: 13,
    grip: 0.95,
    boost: 70,
    paint: ['#eaffb7', '#a6fa25', '#67bb12', '#246728', '#0a2b33'],
  },
  {
    name: '长夜',
    code: 'ECLIPSE',
    role: '宽体猎装',
    desc: '低趴长车顶，极强加速爆发',
    top: 289,
    power: 19,
    grip: 1.09,
    boost: 105,
    paint: ['#8993b7', '#455079', '#283659', '#191b38', '#11102a'],
  },
];
let w,
  h,
  dpr,
  W,
  H,
  U,
  portrait,
  sideways,
  t = 0,
  screen = 'garage',
  choice = 0,
  hard = false,
  auto = true,
  quiet = false,
  record = {},
  buttons = [],
  keys = {},
  fingers = {},
  everTouch = WX || navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches;
// 松手早于下一帧时，短促的喷射点击仍要进入一次物理判定。
const taps = new Set();
function releaseControls() {
  keys = {};
  fingers = {};
  turning = null;
  taps.clear();
}
let insetX = 0,
  insetY = 0;
const routes = [
  {
    name: '流光港',
    en: 'LUMEN BAY',
    label: '霓虹跨海桥 · 高速灯廊',
    accent: '#41fbf2',
    sky: [0x100f4e, 0xff7793, 0x604781],
    half: 13,
    grade: 10,
    knots: [
      [0, 0],
      [0, 370],
      [108, 565],
      [328, 588],
      [474, 457],
      [681, 474],
      [827, 637],
      [1040, 636],
      [1154, 447],
      [1080, 280],
      [850, 236],
      [730, 114],
      [770, -89],
      [628, -253],
      [417, -199],
      [300, -57],
      [125, -164],
      [15, -116],
    ],
  },
  {
    name: '风帆群岛',
    en: 'AZURE KEYS',
    label: '珊瑚海岸 · 棕榈长堤',
    accent: '#36ffe1',
    sky: [0x017cde, 0xfff8db, 0x9ed9ee],
    half: 14.3,
    grade: 15,
    knots: [
      [0, 0],
      [0, 305],
      [110, 445],
      [405, 515],
      [553, 406],
      [542, 236],
      [757, 167],
      [947, 243],
      [1063, 147],
      [1042, -28],
      [823, -164],
      [485, -225],
      [269, -136],
      [104, -174],
      [12, -119],
    ],
  },
  {
    name: '赤岩回廊',
    en: 'EMBER RIDGE',
    label: '红砂峡谷 · 飞跃断崖',
    accent: '#ffae52',
    sky: [0x6351ad, 0xffd288, 0xf3ac71],
    half: 13.6,
    grade: 28,
    knots: [
      [0, 0],
      [0, 301],
      [-139, 506],
      [-87, 683],
      [137, 748],
      [321, 562],
      [502, 658],
      [692, 610],
      [732, 421],
      [520, 281],
      [552, 137],
      [822, 163],
      [943, 31],
      [840, -165],
      [498, -275],
      [240, -126],
      [75, -157],
      [0, -112],
    ],
  },
  {
    name: '极光雪岭',
    en: 'POLAR SKY',
    label: '针叶雪林 · 极光冰谷',
    accent: '#83eaff',
    sky: [0x101148, 0xb1effb, 0x7790ba],
    half: 12.6,
    grade: 34,
    knots: [
      [0, 0],
      [0, 310],
      [157, 478],
      [367, 417],
      [572, 565],
      [853, 542],
      [959, 365],
      [850, 253],
      [682, 287],
      [546, 176],
      [634, 23],
      [912, -90],
      [869, -267],
      [582, -368],
      [365, -302],
      [309, -90],
      [199, 43],
      [76, -118],
      [-10, -120],
    ],
  },
  {
    name: '花见山道',
    en: 'BLOOM PASS',
    label: '樱林山门 · 连续回头弯',
    accent: '#ff95be',
    sky: [0x6641ad, 0xffdbc8, 0xe6add1],
    half: 12.15,
    grade: 21,
    knots: [
      [0, 0],
      [0, 256],
      [134, 377],
      [308, 277],
      [252, 92],
      [332, -8],
      [481, 20],
      [530, 294],
      [695, 439],
      [876, 312],
      [757, 123],
      [856, -59],
      [773, -248],
      [534, -269],
      [313, -198],
      [151, -296],
      [0, -209],
    ],
  },
];
// 每一排补给箱只触发一次。AI 拿到自己的补给，不会让玩家看到空白判定。
let itemRace = false,
  slot = -1,
  shield = 0,
  slowField = 0,
  pickups = [],
  taken = -1,
  lootMeshes = [],
  itemCount = 0;
const lootNames = ['星涡', '护盾', '慢时场', '满充'],
  lootColors = [0x35ddff, 0x49ef9c, 0xcd60ff, 0xffae26];
function makePickups() {
  pickups = [];
  for (let j = 0; j < 10; j++) {
    let d = j === 0 ? 60 : Math.round(((j + 0.5) * distance) / 10);
    while (j > 0 && (ramps.some((q) => abs(q.d - d) < 84) || pads.some((q) => abs(q.d - d) < 32))) d += 31;
    if (d > distance - 28) continue;
    for (let k = -1; k <= 1; k++) pickups.push({ d, x: k * half * 0.54, type: mod(j + track + k, 4) });
  }
}
function lootTick(dt, prev) {
  shield = max(0, shield - dt);
  slowField = max(0, slowField - dt);
  if (!itemRace) return;
  for (let a of pickups) {
    let at = a.d + floor(player.d / distance) * distance;
    if (
      at > prev &&
      at <= player.d &&
      at !== taken &&
      air < 1.2 &&
      abs(player.x - a.x) < 2.66 &&
      slot < 0
    ) {
      taken = at;
      slot = a.type;
      itemCount++;
      notice('获得 ' + lootNames[slot] + (everTouch ? '    点击使用' : '    V 使用'), 1.2);
      tone(740, 1480, 0.23, 0.072);
    }
  }
}
function useItem() {
  if (screen !== 'race' || slot < 0 || !itemRace) return;
  if (slot === 0) {
    zoneTime = 3.25;
    player.v = min(player.v + 19, (car.top + car.boost) / 3.6);
  }
  if (slot === 1) shield = 6;
  if (slot === 2) slowField = 3.7;
  if (slot === 3) {
    player.n = 100;
    cool = 0;
    miniTurbo = 1.25;
  }
  comboUp(['星涡推进', '六秒护盾', '对手减速', '氮气满充'][slot]);
  slot = -1;
}
function drawPickups() {
  if (!itemRace) return;
  if (!lootMeshes.length) {
    for (let col of lootColors) {
      box(0, 0, 0, 1.55, 1.55, 1.55, col, 2);
      for (let s of [-1, 1]) {
        box(0, 0, s * 0.797, 1.25, 1.25, 0.04, 0x212355, 1);
        box(s * 0.797, 0, 0, 0.04, 1.25, 1.25, 0x212355, 1);
        for (let q of [-1, 1]) {
          beam([0, 0.42 * q, 0.843 * s], [0.34 * q, 0, 0.843 * s], 0.08, col, 1);
          beam([0, 0.42 * q, 0.843 * s], [-0.34 * q, 0, 0.843 * s], 0.08, col, 1);
          beam([0.843 * s, 0.42 * q, 0], [0.843 * s, 0, 0.34 * q], 0.08, col, 1);
          beam([0.843 * s, 0.42 * q, 0], [0.843 * s, 0, -0.34 * q], 0.08, col, 1);
        }
      }
      lootMeshes.push(upload());
    }
  }
  for (let a of pickups) {
    let f = mod(a.d - player.d + 6, distance) - 6;
    if (f > 190 || f < -3 || player.d + f > total) continue;
    if (abs(player.d + f - taken) < 0.1 && abs(a.x - player.x) < 3) continue;
    let p = atD(a.d, a.x, 1.28 + 0.16 * sin(time * 3 + a.x));
    show(lootMeshes[a.type], p, axes(time * 1.76, 0.13, 0.08));
  }
}

let sunset = false,
  track = 1,
  laps = 2,
  trial = false,
  cameraMode = 0,
  paintIndex = 0,
  tour = false,
  tourPoints = 0,
  stage = 0,
  standings = [],
  tourOrder = [],
  tourHistory = [];
let road = [],
  distance = 0,
  N = 0,
  step = 0,
  knots,
  total,
  half,
  route,
  pads = [],
  ramps = [],
  bound,
  zoneTime = 0,
  air = 0,
  airV = 0,
  jumpPitch = 0,
  lastRamp = -1,
  lastPad = -1,
  chain = 0,
  chainLife = 0,
  draft = 0,
  draftTime = 0,
  launch = false,
  fuelHits = 0,
  jumps = 0,
  bestChain = 0,
  driftMeters = 0,
  perfect = 0,
  ghost = [],
  trace = [],
  ghostKey = '',
  splitDelta = 0;
const node = (i) => road[mod(i, N)];
function spline(i, f, k) {
  let a = knots[mod(i - 1, knots.length)][k],
    b = knots[i][k],
    d = knots[(i + 1) % knots.length][k],
    e = knots[(i + 2) % knots.length][k];
  return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a)));
}
// 绕赛道采样等距离的截面。高度由闭合谐波给出，接缝处坡度连续。
function course() {
  route = routes[track];
  knots = route.knots;
  half = route.half;
  let dense = [];
  road = [];
  distance = 0;
  for (let j = 0; j <= knots.length * 100; j++) {
    let i = floor(j / 100) % knots.length,
      f = (j % 100) / 100,
      x = spline(i, f, 0),
      z = spline(i, f, 1);
    if (j) distance += Math.hypot(x - dense[j - 1].x, z - dense[j - 1].z);
    dense.push({ x, z, d: distance });
  }
  N = Math.round(distance / 3.6);
  step = distance / N;
  total = laps * distance;
  for (let i = 0, j = 1; i < N; i++) {
    let d = i * step;
    while (dense[j].d < d) j++;
    let a = dense[j - 1],
      b = dense[j],
      f = (d - a.d) / (b.d - a.d),
      u = (i / N) * TAU;
    road.push({
      x: mix(a.x, b.x, f),
      z: mix(a.z, b.z, f),
      y:
        route.grade *
        (0.65 - 0.54 * cos(u * 2) + 0.34 * sin(3 * u) + 0.17 * sin(5 * u) - 0.11 * sin(7 * u)),
    });
  }
  road.forEach((p, i) => {
    let a = node(i - 1),
      b = node(i + 1);
    p.yaw = atan2(b.x - a.x, b.z - a.z);
    p.r = cos(p.yaw);
    p.s = sin(p.yaw);
    p.slope = (b.y - a.y) / (step * 2);
  });
  road.forEach((p, i) => (p.k = angle(node(i + 3).yaw - node(i - 3).yaw) / (6 * step)));
  let xs = road.map((p) => p.x),
    zs = road.map((p) => p.z);
  bound = [min(...xs), max(...zs), max(...xs) - min(...xs), max(...zs) - min(...zs)];
  // 每条赛道有独立加速路线，跳台入口保留旁路。
  pads = [];
  ramps = [];
  const lanes = [
    [0, 1, -1, 0, -1, 1, 0, 1, -1, 1, 0, -1],
    [0, -1, 0, 1, -1, 1, -1, 0, -1, 0, 1, 1],
    [0, 1, 0, -1, 0, -1, 1, 1, -1, 1, -1, 0],
    [0, -1, 1, 1, 0, -1, 1, 0, -1, 0, -1, 1],
    [0, 0, 1, -1, 1, -1, 0, 1, -1, -1, 1, 0],
  ][track];
  for (let i = 0; i < lanes.length; i++) {
    let d = i === 0 ? 98 : Math.round(((i + 0.4) * N) / 12) * step,
      x = lanes[i] * half * 0.5;
    pads.push({ d, x, width: i ? 6.8 : 11, len: 22 });
    if (i === 0 || i === 5 || i === 9 || (track === 2 && i === 7))
      ramps.push({ d: d + 36, x, width: i ? 7.8 : 10, len: 17 });
  }
}
function point(d, x = 0) {
  let u = mod(d, distance) / step,
    i = floor(u),
    f = u - i,
    a = node(i),
    b = node(i + 1),
    yaw = a.yaw + angle(b.yaw - a.yaw) * f;
  return {
    x: mix(a.x, b.x, f) + cos(yaw) * x,
    y: mix(a.y, b.y, f),
    z: mix(a.z, b.z, f) - sin(yaw) * x,
    yaw,
    k: mix(a.k, b.k, f),
    slope: mix(a.slope, b.slope, f),
  };
}
function keyOf() {
  return [track, choice, laps, trial ? 'T' : (itemRace ? 'I' : 'R') + (hard ? 'H' : 'S')].join('_');
}
function comboUp(msg) {
  chain = chainLife > 0 ? chain + 1 : 1;
  bestChain = max(chain, bestChain);
  chainLife = 3.4;
  notice(msg + (chain > 1 ? '   × ' + chain : ''), 0.86);
  tone(300 + chain * 34, 950, 0.3, 0.065, 'triangle');
}
function rampLift(d, x) {
  for (let r of ramps) {
    let q = mod(d, distance) - r.d;
    if (q >= 0 && q <= r.len && abs(x - r.x) < r.width * 0.5) return (q / r.len) * 1.65;
  }
  return 0;
}
function features(p, dt, prev) {
  zoneTime = max(0, zoneTime - dt);
  chainLife = max(0, chainLife - dt);
  perfect = max(0, perfect - dt);
  let d = mod(p.d, distance),
    cycle = floor(p.d / distance);
  for (let z of pads) {
    let id = z.d + cycle * distance;
    if (
      lastPad !== id &&
      d >= z.d &&
      d < z.d + z.len &&
      abs(p.x - z.x) < z.width * 0.5 + 0.34 &&
      air === 0
    ) {
      lastPad = id;
      zoneTime = 1.58;
      p.v = min(p.v + 12, (car.top + car.boost) / 3.6);
      p.n = min(100, p.n + 14);
      fuelHits++;
      comboUp(boosting ? '氮气叠加' : '踏板加速');
    }
  }
  if (air > 0) {
    airV -= 24 * dt;
    air += airV * dt;
    jumpPitch = airV * 0.012;
    if (air <= 0) {
      air = airV = jumpPitch = 0;
      shake = 0.4;
      miniTurbo = 1.26;
      perfect = 0.36;
      comboUp('落地喷射');
    }
  } else {
    for (let r of ramps) {
      let edge = cycle * distance + r.d + r.len;
      if (edge > prev && p.d >= edge && abs(p.x - r.x) < r.width / 2) {
        air = 1.65;
        airV = clamp(p.v * 0.147, 3, 13);
        lastRamp = edge;
        jumps++;
        tone(210, 700, 0.39, 0.075);
        break;
      }
    }
  }
  let follow = bots.some((b) => !b.finish && b.d > p.d + 4 && b.d < p.d + 30 && abs(p.x - b.x) < 2.6);
  draft = clamp(draft + (follow ? 1 : -0.65) * dt);
  if (draft >= 1 && draftTime <= 0) {
    draft = 0;
    draftTime = 3;
    zoneTime = max(zoneTime, 1.2);
    comboUp('尾流超越');
  }
  draftTime = max(0, draftTime - dt);
  if (trial && floor(time * 10) >= trace.length)
    trace.push([
      Math.round(p.d * 10),
      Math.round(p.x * 100),
      Math.round(p.yaw * 100),
      Math.round((air || rampLift(p.d, p.x)) * 100),
    ]);
}

const storage = 'neonApex_v2';
try {
  let s = WX ? wx.getStorageSync(storage) : localStorage.getItem(storage);
  if (s) {
    let v = JSON.parse(s);
    record = v.record || {};
    quiet = !!v.quiet;
    choice = v.choice || 0;
    sunset = !!v.sunset;
    track = v.track || 0;
    laps = v.laps || 2;
    cameraMode = v.cameraMode || 0;
    paintIndex = v.paintIndex || 0;
    hard = !!v.hard;
    auto = v.auto !== false;
  }
} catch (e) {}
function save() {
  try {
    const v = JSON.stringify({
      record,
      choice,
      quiet,
      hard,
      auto,
      track,
      laps,
      cameraMode,
      paintIndex,
      sunset,
    });
    if (WX) wx.setStorageSync(storage, v);
    else localStorage.setItem(storage, v);
  } catch (e) {
    notice('纪录仅本次有效');
  }
}
function resize() {
  let info = WX ? (wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()) : null;
  // 始终先在物理屏幕上扣除刘海和手势条，再决定是否换轴。锁定竖屏的浏览器也能横握。
  const box = WX
    ? { width: info.windowWidth, height: info.windowHeight }
    : document.body.getBoundingClientRect();
  if (box.width <= 0 || box.height <= 0) return;
  const rotated = !WX && everTouch && box.height > box.width;
  const tall = !rotated && box.height > box.width * 1.05;
  if (sideways !== undefined && (sideways !== rotated || portrait !== tall)) {
    releaseControls();
    if (screen === 'race' || screen === 'count') {
      pausedFrom = screen;
      screen = 'pause';
      motor();
    }
  }
  sideways = rotated;
  portrait = tall;
  w = rotated ? box.height : box.width;
  h = rotated ? box.width : box.height;
  if (!WX) {
    insetX = box.left;
    insetY = box.top;
    const stage = canvas.parentElement;
    stage.classList.toggle('sideways', rotated);
    stage.style.width = w + 'px';
    stage.style.height = h + 'px';
  }
  dpr = min(
    WX ? info.pixelRatio : devicePixelRatio || 1,
    2,
    1920 / max(w, h),
    Math.sqrt((everTouch ? 1330000 : 2400000) / (w * h)),
  );
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  U = portrait ? min(w / 720, h / 1200) : min(w / 1280, h / 720);
  W = w / U;
  H = h / U;
  hudCanvas.width = canvas.width;
  hudCanvas.height = canvas.height;
  gl.viewport(0, 0, canvas.width, canvas.height);
}
function transform() {
  let a = U * dpr;
  c.setTransform(a, 0, 0, a, 0, 0);
}
function poly(pts, col, stroke, l = 1) {
  c.beginPath();
  for (let i = 0; i < pts.length; i++) {
    let p = pts[i];
    if (i) c.lineTo(p[0], p[1]);
    else c.moveTo(p[0], p[1]);
  }
  c.closePath();
  if (col) {
    c.fillStyle = col;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = l;
    c.stroke();
  }
}
function rect(x, y, a, b, col) {
  c.fillStyle = col;
  c.fillRect(x, y, a, b);
}
function ellipse(x, y, rx, ry, col) {
  c.beginPath();
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  c.arc(0, 0, 1, 0, TAU);
  c.fillStyle = col;
  c.fill();
  c.restore();
}
function line(x, y, xx, yy, col, l = 2) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(xx, yy);
  c.strokeStyle = col;
  c.lineWidth = l;
  c.stroke();
}
function fade(y, d, cols) {
  let g = c.createLinearGradient(0, y, 0, y + d);
  cols.forEach((a, i) => g.addColorStop(i / (cols.length - 1), a));
  return g;
}
function glow(x, y, r, col, a) {
  c.save();
  c.globalAlpha *= a;
  let g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, col + '00');
  rect(x - r, y - r, r * 2, r * 2, g);
  c.restore();
}
function text(s, x, y, size, color = white, align = 'left', weight = 700, italic = false) {
  c.font =
    (italic ? 'italic ' : '') + weight + ' ' + size + 'px Arial,"PingFang SC","Microsoft YaHei",sans-serif';
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(String(s), x, y);
}
function panel(x, y, a, b, col, edge, sl = 11) {
  poly(
    [
      [x + sl, y],
      [x + a, y],
      [x + a - sl, y + b],
      [x, y + b],
    ],
    col,
    edge,
    1.6,
  );
}
function num(v) {
  return ('0' + v).slice(-2);
}
function clock(v) {
  let cs = floor(v * 100 + 0.0001),
    minutes = floor(cs / 6000);
  return (
    (minutes < 100 ? num(minutes) : String(minutes)) + ':' + num(floor(cs / 100) % 60) + '.' + num(cs % 100)
  );
}
function button(id, x, y, a, b, s, active = false, size = 23) {
  buttons.push({ id, x, y, a, b });
  let on = down(id);
  panel(x, y, a, b, on ? white : active ? cyan : '#121732eb', active ? null : '#53618d', min(14, b * 0.19));
  text(s, x + a / 2, y + b * 0.51, size, active || on ? '#07172c' : white, 'center', 800);
}
function down(id) {
  return !!keys[id] || Object.keys(fingers).some((i) => fingers[i] === id);
}
let toast = '',
  toastEnd = 0;
function notice(msg, d = 1.5) {
  toast = msg;
  toastEnd = t + d;
}
let car,
  player,
  bots,
  count,
  time,
  lap,
  lapStart,
  splits,
  best,
  position,
  flash,
  shake,
  boosting,
  drifting,
  driftTime,
  boostTime,
  miniTurbo,
  cool,
  skid,
  result,
  pausedFrom,
  rankings,
  steer,
  combo,
  collision,
  finishTime,
  cam,
  gear,
  prevCount;
let soundCtx,
  engine,
  gain,
  noAudio = false;
function unlock() {
  if (quiet || noAudio) return;
  try {
    if (!soundCtx) {
      soundCtx = WX
        ? wx.createWebAudioContext
          ? wx.createWebAudioContext()
          : null
        : new (window.AudioContext || window.webkitAudioContext)();
      if (!soundCtx) return;
      engine = soundCtx.createOscillator();
      gain = soundCtx.createGain();
      engine.type = 'triangle';
      gain.gain.value = 0;
      engine.connect(gain);
      gain.connect(soundCtx.destination);
      engine.start();
    }
    if (soundCtx.resume && soundCtx.state === 'suspended') soundCtx.resume();
  } catch (e) {
    soundCtx = null;
    noAudio = true;
    notice('设备不支持合成音频');
  }
}
function tone(f, end, d = 0.1, vol = 0.06, type = 'sine', delay = 0) {
  if (!soundCtx || quiet) return;
  try {
    let ctx = soundCtx,
      n = ctx.currentTime + delay,
      o = ctx.createOscillator(),
      a = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, n);
    o.frequency.exponentialRampToValueAtTime(end, n + d);
    a.gain.setValueAtTime(vol, n);
    a.gain.exponentialRampToValueAtTime(0.0001, n + d);
    o.connect(a);
    a.connect(ctx.destination);
    o.start(n);
    o.stop(n + d + 0.02);
  } catch (e) {
    noAudio = true;
    engine.stop();
    soundCtx = null;
    notice('当前设备使用静音模式');
  }
}
// 音乐以比赛计时为基准，不预排整首音轨，暂停不会积压节拍。
let beat = -1;
function score() {
  const n = floor(time * 8.8);
  if (n === beat) return;
  beat = n;
  let i = n % 16,
    bass = [55, 65.406, 49, 43.654][floor(n / 32) % 4];
  if (i % 4 === 0) tone(155, 36, 0.22, 0.134, 'sine');
  if (i % 8 === 4) {
    tone(184, 88, 0.13, 0.042, 'triangle');
    tone(780, 180, 0.09, 0.015, 'sawtooth');
  }
  if (i % 2 === 0) tone(6820, 3060, 0.042, 0.007, 'square');
  if ([0, 3, 6, 8, 10, 14].includes(i)) tone(bass * 2, bass * (i === 14 ? 3 : 2), 0.244, 0.042, 'triangle');
  if (time > 7 && (i % 2 === 1 || boosting)) {
    let note = bass * [4, 6, 8, 12, 8, 6, 12, 16][floor(i * 0.5)];
    tone(note, note, 0.21, 0.018, 'triangle');
    if (boosting || lap === 2) tone(note * 2, note * 2, 0.24, 0.008, 'sine', 0.065);
  }
}

function motor() {
  if (player) gear = min(6, 1 + floor((player.v * 3.6) / 53));
  if (!soundCtx || !gain) return;
  let on = screen === 'race' && !quiet;
  gain.gain.value = on ? 0.028 + (down('gas') || auto ? 0.015 : 0) : 0;
  if (on) {
    score();
    let v = player.v * 3.6;
    engine.frequency.value = 60 + v * 0.32 + (v % 53) * 1.5 + (boosting ? 38 : 0) + sin(t * 49) * 2;
  }
}
const rivals = ['遥光', '疾雨', '雾灯', '北辰', '微澜'];
function start() {
  releaseControls();
  car = cars[choice];
  slot = taken = -1;
  shield = slowField = itemCount = 0;
  makePickups();
  total = laps * distance;
  ghostKey = keyOf();
  trace = [];
  ghost = [];
  if (trial) {
    try {
      let raw = WX ? wx.getStorageSync(storage + ghostKey) : localStorage.getItem(storage + ghostKey);
      if (raw) ghost = JSON.parse(raw);
    } catch (e) {}
  }
  zoneTime =
    air =
    airV =
    jumpPitch =
    chain =
    chainLife =
    draft =
    draftTime =
    fuelHits =
    jumps =
    bestChain =
    driftMeters =
    perfect =
      0;
  lastRamp = lastPad = -1;
  launch = false;
  beat = -1;
  time = lapStart = 0;
  lap = 1;
  splits = [];
  position = trial ? 1 : 6;
  player = { id: 5, d: 0, x: 2.4, v: 0, vx: 0, n: 50, yaw: 0, name: '你', model: choice };
  bots = trial
    ? []
    : rivals.map((name, i) => ({
        name,
        id: i,
        d: 7 + (4 - i) * 10,
        x: i % 2 ? 5.2 : -4.7,
        v: 0,
        model: (choice + i + 1) % cars.length,
        pace: (hard ? 1.07 : 0.996) - i * (hard ? 0.035 : 0.037),
        hit: 0,
        nitro: 0,
        air: 0,
        vy: 0,
        lean: 0,
      }));
  count = 3.25;
  prevCount = 4;
  boosting = drifting = false;
  cam = shake = flash = boostTime = driftTime = miniTurbo = cool = collision = steer = combo = 0;
  skid = [];
  screen = 'count';
  toastEnd = 0;
  result = null;
  best = record[keyOf()] || 0;
  gear = 1;
  save();
}
function bump(side, big) {
  if (collision > 0) return;
  if (shield > 0) {
    collision = 0.22;
    notice('护盾抵消碰撞', 0.49);
    return;
  }
  collision = 0.67;
  player.v *= big ? 0.69 : 0.82;
  player.vx = side * (big ? 6 : 4);
  shake = 1;
  flash = 0.45;
  zoneTime = 0;
  chainLife = 0;
  boostTime = 0;
  miniTurbo = 0;
  notice(big ? '护栏碰撞   /   减速' : '擦碰   /   调整路线', 0.75);
  tone(130, 25, 0.26, 0.16, 'sawtooth');
}
function rank() {
  return 1 + bots.filter((b) => (b.finish ? b.finish <= time : b.d > player.d)).length;
}
function endRace() {
  screen = 'result';
  position = rank();
  finishTime = time;
  let isNew = !best || time < best;
  result = { isNew, old: best };
  if (isNew) {
    record[keyOf()] = time;
    save();
    if (trial)
      try {
        let data = JSON.stringify(trace);
        if (WX) wx.setStorageSync(storage + ghostKey, data);
        else localStorage.setItem(storage + ghostKey, data);
      } catch (e) {
        ghost = [];
        result.noGhost = true;
      }
  }
  rankings = [player, ...bots].sort((a, b) =>
    a.finish && b.finish ? a.finish - b.finish || a.id - b.id : b.d - a.d,
  );
  if (tour) {
    rankings.forEach((r, i) => (standings[r.id] += [12, 9, 7, 5, 3, 1][i]));
    tourHistory.push(position);
    tourPoints = standings[5];
  }
  releaseControls();
  toastEnd = 0;
  [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.5, 0.1, 'triangle', i * 0.115));
}
function tick(dt) {
  t += dt;
  const gasPressed = down('gas') || taps.has('gas'),
    nitroPressed = down('nitro') || taps.has('nitro');
  taps.clear();
  if (screen === 'count') {
    count -= dt;
    let n = Math.ceil(count);
    if (n !== prevCount) {
      prevCount = n;
      tone(n > 0 ? 480 : 960, n > 0 ? 480 : 1440, n > 0 ? 0.16 : 0.52, 0.11, 'triangle');
    }
    if (count < 0.37 && gasPressed) launch = true;
    if (count <= 0) {
      screen = 'race';
      player.v = launch ? 17 : gasPressed || auto ? 8 : 0;
      if (launch) {
        miniTurbo = 0.88;
        comboUp('完美起跑');
      } else notice('起跑  /  GO!', 0.8);
    }
    return;
  }
  if (screen !== 'race') return;
  let p = player,
    prev = p.d;
  time += dt;
  collision = max(0, collision - dt);
  shake = max(0, shake - dt * 2.7);
  flash = max(0, flash - dt * 2);
  cool = max(0, cool - dt);
  miniTurbo = max(0, miniTurbo - dt);
  const turn = Number(down('right')) - Number(down('left')),
    gas = auto || gasPressed,
    brake = down('brake'),
    k = point(p.d + 5).k;
  steer = mix(steer, turn, 1 - exp(-dt * (turn ? 10 : 13)));
  if (nitroPressed && p.n >= 35 && boostTime <= 0 && cool === 0 && p.v > 6 && !brake) {
    boostTime = choice === 2 ? 2.28 : 1.98;
    p.n -= 35;
    cool = 2.75;
    shake = 0.21;
    tone(140, 980, 0.77, 0.09, 'triangle');
    comboUp(miniTurbo > 0 ? '双喷加速' : '氮气爆发');
  }
  if (brake) boostTime = miniTurbo = zoneTime = 0;
  boosting = boostTime > 0;
  boostTime = max(0, boostTime - dt);
  let slide = !air && down('drift') && p.v > 18 && (abs(steer) > 0.17 || (drifting && abs(p.vx) > 1.6));
  if (slide) {
    if (!drifting) tone(700, 200, 0.36, 0.022, 'sawtooth');
    driftTime += dt;
    combo += dt * p.v;
    driftMeters += dt * p.v;
    p.n = clamp(p.n + dt * (choice === 2 ? 30 : 25), 0, 100);
  } else if (drifting) {
    if (driftTime > 0.36 && air === 0) {
      miniTurbo = clamp(driftTime * 0.64, 0.43, 1.25);
      perfect = 0.42;
      comboUp(boosting ? '双喷出弯' : '漂移小喷  ' + Math.round(combo) + ' m');
      tone(230, 700, 0.42, 0.06, 'triangle');
    }
    combo = driftTime = 0;
  }
  drifting = slide;
  if (perfect > 0 && gasPressed && !brake) {
    perfect = 0;
    miniTurbo += 0.58;
    comboUp('完美衔接');
  }
  let cap =
    (car.top +
      (boosting ? car.boost : zoneTime > 0 ? 59 : miniTurbo > 0 ? 39 : 0) +
      (boosting && (zoneTime > 0 || miniTurbo > 0) ? 24 : 0)) /
    3.6;
  let acc = brake
    ? -38
    : boosting
      ? 42
      : zoneTime > 0
        ? 34
        : miniTurbo > 0
          ? 26
          : gas
            ? car.power * (1 - 0.57 * clamp(p.v / cap))
            : -7;
  if (slide) acc -= 9.5;
  if (abs(p.x) > half - 2) acc -= clamp((p.v - 19) * 0.9, 0, 26);
  if (p.v > cap) acc = min(acc, -19);
  p.v = clamp(p.v + acc * dt, 0, (car.top + car.boost + 24) / 3.6);
  // 横向速度保留漂移惯性，切弯时反打可以提前收住车尾。
  let pro = hard && !trial;
  let force = clamp((k * p.v * p.v * (pro ? 0.216 : 0.149)) / car.grip, -(pro ? 16 : 12), pro ? 16 : 12);
  let lateral = steer * (slide ? 18.8 : 15.4) * car.grip * clamp(p.v / 24) - force * (slide ? 0.65 : 1);
  p.vx = mix(p.vx, lateral, 1 - exp(-dt * (air ? 2 : slide ? 3.9 : track === 3 ? 6.3 : 8.5) * car.grip));
  p.x += p.vx * dt;
  p.yaw = mix(p.yaw, steer * (slide ? 0.55 : 0.105) * clamp(p.v / 22), 1 - exp(-dt * 7));
  p.d += p.v * dt * (1 - 0.035 * abs(steer));
  p.n = min(100, p.n + dt * (p.v > 8 ? 1.8 : 0));
  if (abs(p.x) > half - 1.16) {
    bump(-Math.sign(p.x), true);
    p.vx = -Math.sign(p.x) * 8;
    p.x = Math.sign(p.x) * (half - 1.34);
  }
  features(p, dt, prev);
  lootTick(dt, prev);
  for (let b of bots) {
    if (b.finish) continue;
    let a = point(b.d + 32),
      v = (75 - min(26, abs(a.k) * 1600)) * b.pace + sin(time * 0.92 + b.id) * 2.9;
    // 领跑电脑在落后时适度提速，保留不同车手之间的速度差。
    v += clamp((p.d - b.d) * 0.043, -4, hard ? 15 : 10) * (1 - b.id * 0.13);
    // 挑战组的目标速度按所选车型分级。争夺踏板时仍要为前车留出空间。
    if (hard) v += 10.8 + clamp((car.top - 280) * 0.205, -4, 7);
    b.nitro = max(0, b.nitro - dt);
    if (b.nitro > 0) v += hard ? 17 : 12;
    if (b.air > 0) {
      b.vy -= 24 * dt;
      b.air += dt * b.vy;
      if (b.air <= 0) {
        b.air = 0;
        b.nitro = max(1, b.nitro);
      }
    }

    if (itemRace) {
      if (slowField > 0) v *= 0.61;
      for (let j = 0; j < pickups.length; j += 3) {
        let d = mod(b.d, distance) - pickups[j].d;
        if (d > 0 && d < 117 && abs(b.x) < 9) v += 7;
      }
    }
    let lane = sin(b.d * 0.009 + b.id * 2.7) * 6.7 + cos(b.id * 10) * 1.1;
    let ahead = null,
      sd = 156;
    for (let z of pads) {
      let gap = mod(z.d - b.d + 20, distance) - 20;
      if (gap < sd) {
        ahead = z;
        sd = gap;
      }
      if (gap < 0 && gap >= -20 && abs(b.x - z.x) < z.width * 0.5) b.nitro = 1.56;
    }
    if (ahead && (hard || b.id % 2 === 0))
      lane = mix(lane, ahead.x + 1.62 * ((b.id % 3) - 1), clamp((152 - sd) / 88));
    for (let r of ramps) {
      let d = mod(b.d, distance) - r.d - r.len;
      if (d < 0 && d >= -b.v * dt - 0.004 && abs(b.x - r.x) < r.width * 0.5 && b.air === 0) {
        b.air = 1.65;
        b.vy = min(13, b.v * 0.146);
      }
    }
    for (let o of bots) {
      if (o !== b && o.d > b.d && o.d - b.d < 13 && abs(o.x - b.x) < 2.1) {
        lane = o.x > 0 ? -3.9 : 3.9;
        v = min(v, o.v + 1);
      }
    }
    b.hit = max(0, b.hit - dt);
    b.v += clamp(v - b.v, -21 * dt, (b.nitro > 0 ? 30 : (hard ? 18.6 : 14.6) - 0.56 * b.id) * dt);
    b.lean = mix(b.lean, clamp((lane - b.x) * 0.04, -0.17, 0.17), dt * 6);
    b.x += clamp(lane - b.x, -6.3 * dt, 6.3 * dt);
    b.d += b.v * dt;
    if (b.d >= total) {
      b.finish = time - (b.d - total) / b.v;
      b.d = total;
      continue;
    }
    let diff = mod(b.d - p.d + distance / 2, distance) - distance / 2;
    if (abs(air - b.air) < 1.3 && abs(diff) < 4.25 && abs(p.x - b.x) < 2.04 && !b.hit) {
      let side = p.x >= b.x ? 1 : -1;
      b.hit = 0.95;
      b.x = clamp(b.x - side * 1.62, 2 - half, half - 2);
      p.x = clamp(p.x + side * 0.67, 1.2 - half, half - 1.2);
      if (diff < 0) b.v *= 0.78;
      else bump(side, false);
    }
  }
  position = rank();
  if (p.d >= distance * lap) {
    let exact = time - (p.d - distance * lap) / max(0.1, (p.d - prev) / dt);
    splits.push(exact - lapStart);
    lapStart = exact;
    if (lap === laps) {
      p.finish = time = exact;
      p.d = total;
      endRace();
      return;
    }
    lap++;
    notice((lap === laps ? '最后一圈' : '下一圈') + '  /  ' + clock(splits[0]), 2);
    tone(660, 1080, 0.4);
  }
  cam = mix(cam, boosting ? 1 : zoneTime > 0 ? 0.84 : miniTurbo > 0 ? 0.52 : 0, 1 - exp(-dt * 7));
  if (slide && (!skid.length || p.d - skid[skid.length - 1].d > 1.55))
    skid.push({ d: p.d, x: p.x, yaw: p.yaw });
  while (skid.length && skid[0].d < p.d - 65) skid.shift();
}
