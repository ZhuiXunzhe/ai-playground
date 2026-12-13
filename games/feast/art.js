const $ = (s) => document.querySelector(s),
  cv = $('canvas'),
  keys = $('#keys'),
  overlay = $('#overlay'),
  pop = $('section');
let c = cv.getContext('2d', { alpha: false }),
  W,
  H,
  wide,
  scale,
  left,
  topPad,
  sw,
  sh,
  dpr,
  backdrop,
  clock = 0;
const { PI, sin, cos, pow, min, max, round, floor, abs } = Math,
  tau = PI * 2,
  ink = '#41203d',
  cream = '#fff2ca',
  gold = '#ffcb46',
  rose = '#ff6b68',
  mint = '#69f3ce';
const clamp = (n, l = 0, r = 1) => max(l, min(r, n));
function rng(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function local(x, y, z = 1, a = 0) {
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  c.rotate(a);
}
function end() {
  c.restore();
}
function fill(f, l, w) {
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (l) {
    c.strokeStyle = l;
    c.lineWidth = w || 2;
    c.stroke();
  }
}
function path(str, f, l, w) {
  let p = new Path2D(str);
  if (f) {
    c.fillStyle = f;
    c.fill(p);
  }
  if (l) {
    c.lineWidth = w || 2;
    c.strokeStyle = l;
    c.stroke(p);
  }
}
function box(x, y, w, h, r, f, l, b) {
  c.beginPath();
  let t = min(r, w / 2, h / 2);
  c.moveTo(x + t, y);
  c.arcTo(x + w, y, x + w, y + h, t);
  c.arcTo(x + w, y + h, x, y + h, t);
  c.arcTo(x, y + h, x, y, t);
  c.arcTo(x, y, x + w, y, t);
  c.closePath();
  fill(f, l, b);
}
function disk(x, y, r, f, l, w) {
  ell(x, y, r, r, f, l, w);
}
function ell(x, y, a, b, f, l, w, t = 0) {
  c.beginPath();
  c.ellipse(x, y, a, b, t, 0, tau);
  fill(f, l, w);
}
function line(x, y, u, v, f, w) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  fill(null, f, w);
}
function grad(y, h, ...colors) {
  let g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function glow(x, y, r, col) {
  let g = c.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, col.slice(0, 7) + '00');
  disk(x, y, r, g);
}
function text(s, x, y, size, color = ink, weight = 800, outline, width = 3, align = 'center') {
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.font =
    weight + ' ' + size + 'px "Arial Rounded MT Bold","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  if (outline) {
    c.strokeStyle = outline;
    c.lineWidth = width;
    c.strokeText(s, x, y);
  }
  c.fillStyle = color;
  c.fillText(s, x, y);
}
function star(x, y, r, f = gold, n = 4, a = 0, l, w = 1.5) {
  c.beginPath();
  for (let i = 0; i <= 2 * n; i++) {
    let t = a + (PI * i) / n - PI / 2,
      d = i % 2 ? r * (n === 4 ? 0.32 : 0.58) : r;
    c.lineTo(x + d * cos(t), y + d * sin(t));
  }
  c.closePath();
  fill(f, l, w);
}
function heart(x, y, r, f = rose) {
  local(x, y, r / 10);
  path('M0 -5C-6 -16 -20 -3 0 10C20 -3 6 -16 0 -5Z', f);
  end();
}
function strings(x, y, r, side) {
  local(x, y, r);
  c.scale(side, 1);
  line(0, -80, 0, -23, '#4b243e', 2.4);
  glow(0, 0, 60, '#ff6d5f98');
  path('M-7 15L-8 47L8 47L7 15Z', '#ed5856', ink, 1.4);
  box(-10, -29, 20, 8, 1, ink);
  box(-10, 21, 20, 8, 1, ink);
  ell(0, 0, 21, 25, grad(-25, 50, '#ff8f56', '#ff4560', '#ef304b'), ink, 2.3);
  ell(0, 0, 15, 25, '#ff9958', '#b43843', 1.2);
  ell(0, 0, 7.6, 25, '#ffda72', '#f34e45', 1.2);
  for (let z of [-19, -13, 13, 19]) {
    let w = z > 15 || z < -15 ? 14 : 17;
    line(-w, z, w, z, '#c7444a', 1.3);
  }
  star(0, 0, 9, '#fff8aa');
  end();
}
function stand(x, y, z, palette) {
  local(x, y, z);
  let [dark, main, light] = palette;
  box(-77, 9, 154, 131, 0, '#432545');
  box(-63, 18, 126, 103, 0, grad(18, 103, '#ef5779', '#fba85a', '#42203f'));
  for (let i = 0; i < 6; i++) {
    box(-54 + i * 21, 28, 10, 39, 1, '#ffcb62');
    line(-51 + i * 21, 36, -51 + i * 21, 60, main, 1.7);
  }
  for (let i of [-1, 1]) box(i * 69 - 4, 1, 8, 115, 0, dark);
  for (let i = 0; i < 8; i++) {
    let u = i * 24 - 96;
    c.beginPath();
    c.moveTo(u * 0.7, -42);
    c.lineTo((u + 24) * 0.7, -42);
    c.lineTo(u + 24, 0);
    c.quadraticCurveTo(u + 12, 31, u, 0);
    c.closePath();
    fill(i % 2 ? main : light, dark, 2);
    disk(u + 12, -1, 2.5, cream);
  }
  box(-71, -48, 142, 8, 4, dark);
  box(-88, 90, 176, 14, 3, dark);
  for (let i of [-1, 1]) strings(i * 73, 32, 0.63, i);
  end();
}
function sky(x0, y0, w, h, mid, seed = 390) {
  let roll = rng(seed);
  local(x0, y0);
  box(0, 0, w, h, 0, grad(0, h, '#17194b', '#3d357e', '#bd5687', '#f38c6b', '#693065'));
  glow(w * 0.56, h * 0.51, w * 0.43, '#ff897e70');
  for (let i = 0; i < 160; i++) {
    let x = w * roll(),
      y = h * 0.62 * roll();
    (i % 13 ? disk : star)(x, y, roll() * (i % 13 ? 1.4 : 6) + 0.3, cream);
  }
  let moonX = w * 0.76;
  disk(moonX, h * 0.22, 32, '#ffdf9a');
  glow(moonX, h * 0.22, 83, '#ffd76266');
  disk(moonX - 8, h * 0.22 - 7, 27, '#453878');
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 52; i++) {
      let x = w * roll(),
        y = (0.32 + 0.33 * roll() + j * 0.1) * h,
        s = (6 + roll() * 22) * (1 + j * 0.4);
      box(x, y, s, h - y, 0, j ? '#4a2e61' : '#744378');
      if (i % 4 === 0) line(x + s / 2, y - 19, x + s / 2, y, j ? '#4a2e61' : '#744378', 1.6);
      for (let k = 0; k < 4; k++)
        if (roll() > 0.22) box(x + 2, y + k * 9 + 5, s * 0.25, 4, 0, i % 3 ? '#ffb778ad' : '#bd6b91');
    }
  for (let i = 0; i < 4; i++) {
    let x = roll() * w,
      y = h * (0.16 + 0.29 * roll()),
      r = 20 + roll() * 34;
    for (let k = 0; k < 25; k++) {
      let v = (k * tau) / 25,
        d = r * (0.4 + roll() * 0.65),
        f = i % 2 ? '#ffbe7e99' : '#8bd7e59c';
      line(x + cos(v) * d * 0.47, y + sin(v) * d * 0.47, x + cos(v) * d, y + sin(v) * d, f, 1.2);
      disk(x + cos(v) * d * 1.17, y + sin(v) * d * 1.17, 1.4, f);
    }
  }
  for (let i = -1; i < Math.ceil(w / 150) + 1; i++) {
    let x = i * 151 + roll() * 16,
      y = h * ((w / h < 0.72 ? 0.425 : 0.6) + roll() * 0.08);
    stand(x, y, 1.08, i % 2 ? ['#2a2244', '#d9536d', '#ffc26d'] : ['#282449', '#4c8da6', '#86ead5']);
  }
  c.beginPath();
  c.moveTo(-5, h * 0.01);
  c.quadraticCurveTo(w * 0.51, h * 0.32, w + 5, -h * 0.035);
  fill(null, '#321637', 3);
  for (let i = 0; i < 25; i++) {
    let u = i / 24,
      x = w * u,
      y = h * ((1 - u) ** 2 * 0.01 + 2 * u * (1 - u) * 0.32 - u * u * 0.035);
    line(x, y, x, y + 7, '#321637', 2);
    glow(x, y + 7, 20, '#ffd26aa8');
    disk(x, y + 7, 3.9, i % 4 ? '#ffe88a' : '#ff9e94');
  }
  // 屋檐间的灯火照亮远景，底色延展到外侧长屏。
  box(0, h * 0.795, w, h * 0.205, 0, grad(h * 0.795, h * 0.205, '#33203b00', '#27173f', '#131837'));
  for (let side of [-1, 1]) {
    let x = mid - x0 + side * min(171, w * 0.41);
    strings(x - side * 44, h * 0.11, 0.63, side);
  }
  end();
}
function counter(x, y, s, height = 250) {
  box(x, y, s, height, 0, grad(y, height, '#f5a266', '#c55d4c', '#6d2946'), ink, 3);
  for (let i = 1; i < 4; i++) {
    line(x, y + 25 * i, x + s, y + 25 * i, '#6a293d75', 2);
    line(x, y + 25 * i + 2, x + s, y + 25 * i + 2, '#ffc380', 1);
  }
  for (let i = 0; i < 52; i++) {
    let u = ((i * 123.42) % s) + x,
      v = y + ((i * 26.35) % 104);
    line(u, v, u + 9 + (i % 27), v, '#b95b4866', 1.7);
  }
  box(x, y + 86, s, 15, 2, '#b84e47', ink, 2);
}
let backgroundKey = '';
function sceneKey() {
  return page === 'play' ? 'market' + floor(state.i / 4) : 'menu';
}
function bg() {
  backgroundKey = sceneKey();
  let old = c;
  backdrop = document.createElement('canvas');
  backdrop.width = cv.width;
  backdrop.height = cv.height;
  c = backdrop.getContext('2d');
  setTransform();
  if (page === 'play') marketBackdrop(floor(state.i / 4));
  else sky(-left, -topPad, sw, sh, wide ? 218 : W / 2);
  if (wide) strings(439, 77, 1.18, 1);
  c = old;
}
function sparkle() {
  for (let i = 0; i < 45; i++) {
    let x = ((i * 107.95 + clock * 8) % sw) - left,
      y = sh * 0.78 - ((i * 67.4 + clock * (8 + (i % 12))) % (sh * 0.78)) - topPad;
    let r = 2.9 + sin(clock * 2 + i * 0.9) * 1.7;
    star(x, y, r, i % 2 ? '#fffeaaa1' : '#fff8c199', 4, clock * 0.4);
  }
}
// 招牌、手帐小图和场内挂灯共用同一套剪纸轮廓，保证换装预览与实景一致。
function ornament(id, x, y, z, side = 1, t = clock) {
  let { main, light } = stalls[id],
    wave = sin(t * 2.7 + side);
  local(x, y, z, 0.085 * wave);
  c.scale(-side, 1);
  glow(0, 0, 56, light + 'a8');
  line(0, -94, 0, -16, ink, 2.2);
  if (id === 0) {
    strings(0, 0, 1, 1);
    end();
    return;
  }
  line(0, 10, 0, 31, ink, 2);
  local(0, 24, 1, -wave * 0.16);
  path('M-4 2L-6 19Q0 23 6 19L4 2Z', main, ink, 2);
  line(0, 5, 0, 17, light, 2);
  disk(0, 1, 4, gold, ink, 1.5);
  end();
  disk(0, -22, 5, gold, ink, 1.5);
  if (id === 1) {
    // 摇尾的锦鲤
    local(-18, 3, 1, 0.22 * wave);
    path(
      'M2 -6Q-9 -18 -23 -15Q-19 -5 -13 -2Q-21 6 -19 15Q-4 13 3 4Z',
      grad(-15, 30, '#ffb027', main),
      ink,
      2.5,
    );
    path('M-5 -3L-15 -9M-6 1L-14 8', null, light, 2);
    end();
    path('M-12 -11Q-16 -29 2 -24L10 -12M-4 11Q-1 27 -16 19L-8 8', main, ink, 2.4);
    path(
      'M-25 2Q-15 -21 11 -19Q28 -16 27 -1Q35 2 27 6Q14 22 -10 14Z',
      grad(-19, 37, '#fff8d2', '#ffe797', '#ff8436'),
      ink,
      2.8,
    );
    path('M-22 2Q-14 -14 -1 -15Q-8 -11 -4 -4Q-15 -6 -10 5ZM6 -17Q22 -18 24 -7Q10 -11 9 3L5 -4Z', main);
    path('M-3 4Q-8 14 -17 6Q-14 0 -3 4', main, ink, 1.5);
    path('M4 -5Q0 3 5 9M-17 -4Q-16 0 -12 -1M-9 -9Q-9 -4 -4 -5', null, '#b93944', 1.4);
    disk(17, -2, 6, cream, ink, 1.5);
    disk(18, -2, 3.7, ink);
    disk(19, -3, 1.5, '#fff');
    ell(14, 6, 5, 2.4, '#ff8f7b');
    path('M27 5Q36 10 23 13T25 19', null, '#ffc353', 1.9);
    star(-3, -13, 4, '#fffca8');
  } else if (id === 2) {
    for (let j = -2; j <= 2; j++) {
      let u = j * 10,
        v = sin(t * 4 + j) * 4;
      c.beginPath();
      c.moveTo(u, 5);
      c.bezierCurveTo(u + v * 2, 12, u - v, 21, u + v, 30 - abs(j) * 4);
      fill(null, ink, 6);
      fill(null, j % 2 ? '#f8c2fb' : light, 3);
    }
    path(
      'M-30 5C-26 -34 25 -36 30 5Q31 17 20 10Q14 18 7 11Q1 20 -7 11Q-16 18 -21 10Q-32 16 -30 5Z',
      grad(-26, 40, '#f2ffff', light, main),
      ink,
      2.8,
    );
    path('M-21 -7Q-18 -17 -7 -18', null, '#fff', 3.4);
    for (let s of [-1, 1]) {
      ell(s * 12, 0, 2.9, 4, ink);
      ell(s * 19, 4, 4, 2, '#f995bf');
      disk(s * 22, -3, 2.3, cream);
    }
    path('M-4 2Q0 7 4 2', null, ink, 2);
    star(8, -15, 5, '#fff7bc');
  } else if (id === 3) {
    path(
      'M13 -27C-9 -14 3 10 26 7C8 38 -36 21 -29 -8Q-17 -34 13 -27Z',
      grad(-25, 50, cream, gold),
      ink,
      2.5,
    );
    for (let s of [-1, 1]) {
      ell(7 + s * 8, -16, 6, 14, '#fff5f3', ink, 2.4, 0.28 * s);
      ell(7 + s * 8, -16, 2.5, 8, '#ffafc9', null, 1, 0.28 * s);
    }
    ell(7, 2, 20, 16, grad(-15, 29, '#fff', '#f7d1fa'), ink, 2.4);
    for (let s of [-1, 1]) {
      disk(7 + s * 9, 2, 2.3, ink);
      ell(7 + s * 13, 6, 3, 1.8, rose);
      disk(7 + s * 10, 16, 4.7, cream, ink, 1.6);
    }
    path('M4 5Q7 10 10 5', null, ink, 1.7);
    star(-21, -7, 6, '#fffdf1');
    star(31, -11, 7, gold, 4, 0, ink, 1.5);
  } else {
    for (let s of [-1, 1]) {
      local(0, 0);
      c.scale(s, 1);
      path(
        'M12 -10Q9 -26 18 -31Q17 -22 25 -27Q25 -19 17 -15M14 -6Q29 -11 34 -19Q37 4 21 3',
        gold,
        ink,
        2.5,
      );
      path('M19 -3Q37 6 33 17L24 11L25 20L10 16Z', '#ff6249', ink, 2);
      end();
    }
    ell(0, -3, 23, 19, grad(-22, 40, '#fff582', '#ffad1f'), ink, 2.5);
    for (let s of [-1, 1]) {
      ell(s * 13, -3, 6, 7, cream, ink, 1.5);
      disk(s * 13, -2, 3.7, ink);
      disk(s * 14, -3, 1.4, 'white');
      line(s * 6, -9, s * 19, -13, '#b22e3c', 4);
      local(0, 0);
      c.scale(s, 1);
      path('M10 12C24 25 40 -6 28 -1T36 4', null, '#fff385', 2);
      end();
    }
    ell(0, 11, 16, 10, '#fff5b6', ink, 2.1);
    for (let s of [-1, 1]) disk(s * 6, 8, 2.1, ink);
    path('M-7 14Q0 20 7 14', null, ink, 2);
    star(0, -18, 7, rose, 4, 0, ink, 1.6);
  }
  end();
}
function starCoin(x, y, r) {
  local(x, y, r / 12);
  disk(0, 0, 12, '#fa8e1e', ink, 2);
  disk(0, -1.3, 10, gold, '#fff6aa', 1.6);
  star(0, -1, 8, '#fffbd3', 5, 0.06, '#dc730e', 1.3);
  end();
}
// 两种邻摊都有独立的招牌、食物和摊主，让画面缩小时仍能分辨出在卖什么。
function neighbor(x, y, z, side) {
  local(x, y, z);
  let color = side === 1 ? '#27879e' : '#ba354b',
    bright = side === 1 ? '#8cead8' : '#ff9763';
  stand(0, 0, 1, [ink, color, bright]);
  for (let k = -3; k <= 3; k++) {
    let a = k * 21;
    box(a - 6, 20, 12, 30, 2, '#ffdb7e', ink, 1.2);
    for (let j = 0; j < 3; j++) line(a - 2, 26 + j * 6, a + 2, 26 + j * 6, color, 2);
  }
  box(-57, -50, 114, 30, 11, ink, '#ffd578', 2);
  text(side === 1 ? '雪 顶 冰' : '丸 子 铺', 0, -34, 18, '#ffedb5');
  for (let i of [-1, 1]) star(i * 45, -36, 5, gold);
  face(side === 1 ? 5 : 4, 0, 74, 29, 'yum', 0, 1);
  box(-77, 89, 154, 28, 3, color, ink, 2);
  line(-79, 91, 79, 91, '#ffe6a4', 3);
  for (let i of [-1, 1]) {
    for (let n = 0; n < 3; n++) food(side === 1 ? 5 : 3, i * 40 + (n - 1) * 19, 81, 12, 0.07 * i);
    box(i * 40 - 26, 86, 52, 6, 2, cream, ink, 1.7);
  }
  end();
}
const marketPhases = [
  { name: '黄昏开市', sky: ['#8c406a', '#ff8a70', '#ffdd91'], roof: '#713a55', far: '#ae5163' },
  { name: '华灯初上', sky: ['#203171', '#775fbf', '#ffa990'], roof: '#3d255a', far: '#64487f' },
  { name: '烟花盛会', sky: ['#091744', '#243e86', '#a34891'], roof: '#231f48', far: '#433875' },
];
function streetMetrics() {
  let { cx, skewerY } = layout(),
    table = wide ? H - 81 : skewerY - 47;
  let height = table - 188,
    z = min(1, height / 253);
  return { cx, table, height, z };
}
function marketBackdrop(phase) {
  let { cx, table, height, z } = streetMetrics(),
    theme = marketPhases[phase];
  let roll = rng(1627),
    x0 = -left,
    horizon = table - height * 0.22;
  box(x0, -topPad, sw, sh, 0, grad(96, horizon - 96, ...theme.sky));
  let sunX = cx + 81,
    sunY = 191 + height * 0.16;
  glow(sunX, sunY, 100 * z, '#ffcf7da8');
  disk(sunX, sunY, 26 * z, phase ? '#fff4bc' : '#fff6cc');
  for (let i = 0; i < 20; i++) {
    let x = x0 + roll() * sw,
      y = 174 + roll() * height * 0.42;
    box(x, y, 18 + roll() * 56, 3 + roll() * 3, 4, phase ? '#e2dbff35' : '#fff4bb6b');
  }
  for (let layer = 0; layer < 2; layer++) {
    let color = layer ? theme.roof : theme.far;
    for (let x = x0; x < x0 + sw; x += 24) {
      let y = horizon - height * (0.17 + roll() * 0.32) * (layer ? 0.67 : 1);
      box(x, y, 26, table - y, 1, color);
      for (let k = 0; k < 3; k++)
        for (let j = 0; j < 5; j++)
          if (roll() < 0.63)
            box(x + 4 + k * 7, y + 5 + j * 7, 3.4, 3, 0, phase ? '#ffbf70ab' : '#ffce9e5e');
    }
  }
  // 重檐塔和巷子里层层向远处收拢的灯。
  for (let side of [-1, 1]) {
    local(cx + side * 103, horizon, z * 0.85);
    line(0, -130, 0, -179, theme.roof, 3);
    disk(0, -169, 4, gold);
    for (let j = 0; j < 4; j++) {
      local(0, -127 + j * 34, 0.76 + j * 0.12);
      box(-30, -5, 60, 45, 0, theme.roof);
      path('M0 -32Q-28 -5 -55 -14Q-47 0 -28 2H28Q47 0 55 -14Q26 -4 0 -32Z', theme.roof);
      path('M-50 -10Q-37 -2 -14 -4L14 -4Q37 -2 50 -10', null, phase ? '#ff8f55' : '#ffbb74', 2.8);
      for (let k = -2; k <= 2; k++) box(k * 11 - 3, 5, 6, 12, 1, phase ? '#ffe999' : '#f78f55');
      end();
    }
    end();
  }
  box(x0, horizon, sw, table - horizon, 0, grad(horizon, table - horizon, '#ffa565', '#553359'));
  for (let k = 0; k < 170; k++) {
    let x = x0 + roll() * sw,
      y = horizon + roll() * (table - horizon);
    line(x, y, x + roll() * 13, y, k % 2 ? '#ffc56a7a' : '#fe85a381', 1.6);
  }
  for (let side of [-1, 1]) {
    for (let k = 0; k < 3; k++)
      stand(cx + side * (96 + k * 60), table - 80 * z, 0.42, ['#2d1945', '#c1425d', '#fbb560']);
    for (let j = 0; j < sw / 148; j++) {
      let size = 0.51 + 0.26 * z;
      neighbor(cx + side * (164 + j * 143), table - size * 123, size, side);
    }
  }
  // 灯串在远景上方架空，不遮住订单内容。
  for (let k = 0; k < 2; k++) {
    let prev;
    for (let i = -18; i <= 18; i++) {
      let x = cx + i * 20 + 6 * k,
        y = 200 + height * (0.13 + 0.095 * k) - pow(i / 10, 2) * height * 0.19;
      if (prev) line(...prev, x, y, '#40223a', 1.8);
      prev = [x, y];
      line(x, y, x, y + 6, ink, 1.7);
      glow(x, y + 8, 12, '#ffa931bb');
      ell(x, y + 8, 4.3, 5.1, (i + k) % 3 ? '#ffe694' : '#fd8a7f');
    }
  }
}
function festivalBurst(x, y, r, t, col) {
  if (t >= 1) return;
  local(x, y, 1);
  c.globalAlpha = clamp((1 - t) * 2);
  glow(0, 0, r, col + '56');
  for (let i = 0; i < 19; i++) {
    let a = (tau * i) / 19,
      d = (1 - (1 - t) ** 3) * r * (i % 2 ? 0.68 : 1);
    let u = cos(a) * d,
      v = sin(a) * d + t * t * 15;
    line(u * 0.72, v * 0.72, u, v, i % 3 ? col : cream, 1.6);
    star(u * 1.09, v * 1.09, 2.6, col);
  }
  end();
}
function floatingLights(id, x, y, w, h, count) {
  for (let i = 0; i < count; i++) {
    let t = (clock * (0.08 + (i % 3) * 0.02) + i * 0.371) % 1;
    let a = x + ((i * 49.12) % w) + 5 * sin(t * 9 + i),
      b = y + h * (id === 1 ? t : 1 - t);
    let color = stalls[id].light;
    if (id === 1) ell(a, b, 5.6, 2.7, color, null, 0, 5 * t + i);
    else if (id === 2) {
      disk(a, b, 4 + (i % 3), '#76fef528', '#c3ffffab', 1);
      disk(a - 2, b - 2, 1.6, cream);
    } else if (id === 4) {
      local(a, b, 1, clock * 0.9 + i);
      box(-2, -4, 4, 8, 1, gold);
      line(0, -3, 0, 1, cream, 1.4);
      end();
    } else star(a, b, 1 + (i % 4), color, 4, t * PI);
  }
}
function lanterns(id, cx, y, d, z) {
  for (let side of [-1, 1]) {
    ornament(id, cx + side * d, y + 2 * sin(clock * 1.7 + side), z, side);
    floatingLights(id, cx + side * d - 38, y - 37, 76, 122, 7);
  }
}
function crowd(s) {
  let { cx, table, height, z } = streetMetrics(),
    phase = floor(s.i / 4),
    t = clock;
  for (let side of [-1, 1]) {
    if (phase === 2 || s.react?.combo) {
      let life = s.react?.combo ? 1.01 - s.react.life : (t + side * 0.53) % 1.86;
      festivalBurst(cx + side * 97, 195 + height * 0.15, 49 * z, life, side > 0 ? '#ffcf67' : '#ff8bce');
    } else if (phase === 1) {
      for (let j = 0; j < 3; j++) {
        let u = (1 + t * 0.083 + 0.36 * j + 0.12 * side) % 1;
        strings(cx + side * (81 + j * 30 + sin(t + j) * 10), table - u * height, 0.21, side);
      }
    }
    // 小食客一边踏步一边举应援棒，连单时一起跳。
    let n = min(4, 2 + phase);
    for (let i = n - 1; i >= 0; i--) {
      let id = (i + (side === 1 ? 2 : 6) + phase) % 8;
      let beat = abs(sin(t * 3.7 + i + side)),
        hop = beat * (s.react?.ok ? 18 : 3);
      let x = cx + side * (133 + (i % 2) * 50 + (i > 1 ? -12 : 0)) + 3 * sin(t * 1.8 + i);
      let y = table - 13 - hop - (i > 1 ? 29 : 0);
      let r = (i > 1 ? 15 : 20) * (0.55 + 0.45 * z);
      if (i === 1) {
        local(x + side * r, y, 1, side * (0.31 + 0.25 * sin(t * 4)));
        line(0, 0, 0, -37, ink, 5);
        line(0, -16, 0, -37, side === 1 ? mint : gold, 3);
        star(0, -38, 7, side === 1 ? mint : gold, 5, t, ink, 1.3);
        end();
      }
      face(id, x, y, r, s.react?.ok ? 'yum' : 'base', 0.1 * sin(t * 4 + i), clock, false);
    }
    // 近处的签筒。
    local(cx + side * 209, table + 5, z * 0.86);
    c.scale(-side, 1);
    for (let i = 0; i < 2; i++) {
      local(6 + i * 15, 0, 1, i ? 0.23 : -0.16);
      line(0, -77, 0, 0, '#a4483c', 4);
      line(0, -77, 0, 0, '#ffe193', 2);
      for (let j = 0; j < 3; j++) food((i * 3 + j + (side === 1 ? 3 : 0)) % 6, 0, -29 - j * 17, 10);
      end();
    }
    box(-6, -24, 36, 32, 6, stalls[saved.stall].main, ink, 2.4);
    line(-4, -20, 28, -20, gold, 3);
    star(12, -9, 7, cream);
    end();
  }
  lanterns(saved.stall, cx, 193 + min(43, height * 0.15), 166, 0.4 + 0.58 * z);
}
function grill(u, y, full) {
  local(u, y);
  box(-185, -35, 370, 70, 18, grad(-35, 70, '#270f29', '#4e1737', full ? '#e95527' : '#a42f29'), ink, 2.6);
  // 铁网上有暗炭和明火，火舌只贴着下沿，留出金区和食材轮廓。
  for (let k = -10; k <= 10; k++) {
    let x = k * 16,
      a = sin(k * 34 + clock * 5);
    ell(x, 23 + a * 2, 12, 6, k % 3 ? '#e63924' : '#ef722c', '#74222f', 2, k * 0.4);
    ell(x, 22 + a * 2, 7, 3, k % 2 ? gold : '#ff9160', null, 0, k * 0.4);
    line(x, -30, x, 29, '#291328a6', 3);
    if (k % 2 === 0) {
      local(x, 29, 1);
      c.scale(0.8, (full ? 0.91 : 0.59) + 0.21 * a);
      path('M-10 0Q-14 -9 -7 -18L-5 -10Q3 -18 1 -27Q15 -7 9 0Z', '#ff791e');
      path('M-5 0Q-7 -3 1 -14Q6 -5 5 0Z', '#fff17f');
      end();
    }
  }
  for (let i = 0; i < 18; i++) {
    let p = (clock * (0.4 + (i % 3) * 0.1) + i * 0.317) % 1;
    let x = ((i * 107) % 337) - 168 + sin(i + p * 8) * 4;
    c.globalAlpha = 1 - p;
    disk(x, 23 - p * 52, 1.7, cream);
    if (i % 3 === 0) {
      local(x, -10 - p * 21, 1, 0.2 * sin(i + clock * 3));
      path('M0 0C-9 -8 11 -12 0 -24', null, '#ffefda59', 2.8);
      end();
    }
  }
  end();
}
