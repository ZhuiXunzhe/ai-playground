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
    strings(x, h * 0.24, 1.04, side);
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
function bg() {
  let old = c;
  backdrop = document.createElement('canvas');
  backdrop.width = cv.width;
  backdrop.height = cv.height;
  c = backdrop.getContext('2d');
  setTransform();
  sky(-left, -topPad, sw, sh, wide ? 218 : W / 2);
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
