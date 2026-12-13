const ink = '#25223c',
  milk = '#fff4d4',
  gold = '#ffce45',
  cyan = '#51efdf',
  red = '#ff5342';
const horizons = [
  [
    '#9859ad',
    '#f88483',
    '#ffbd73',
    '#ffe39a',
    '#fa9e68',
    '#d87874',
    '#875380',
    '#48375c',
    '#373654',
    '#ffc9a6',
  ],
  [
    '#228cd7',
    '#51ceea',
    '#94ece5',
    '#ffefa8',
    '#73d2ce',
    '#42afc3',
    '#3b85ab',
    '#345e8a',
    '#293e69',
    '#fffde0',
  ],
  [
    '#1f1f60',
    '#483691',
    '#b461ac',
    '#ff927a',
    '#a25b96',
    '#684988',
    '#403675',
    '#322459',
    '#201c44',
    '#ffdda0',
  ],
];
let c,
  can,
  W,
  H,
  density,
  viewScale,
  viewX,
  viewY,
  sky,
  panes = [],
  clock = 0,
  styleIndex = 0;
const shapes = new Map();
function paint(p, col, line, w) {
  if (col) {
    c.fillStyle = col;
    c.fill(p);
  }
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = w || 1;
    c.stroke(p);
  }
}
function P(str, col, line, w) {
  let p = shapes.get(str);
  if (!p) {
    p = new Path2D(str);
    shapes.set(str, p);
  }
  paint(p, col, line, w);
}
function rect(x, y, w, h, f) {
  c.fillStyle = f;
  c.fillRect(x, y, w, h);
}
function box(x, y, w, h, r, f, s, t = 1) {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  paint(p, f, s, t);
}
function oval(x, y, w, h, f, s, t = 1, a = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, a, 0, TAU);
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (s) {
    c.lineWidth = t;
    c.strokeStyle = s;
    c.stroke();
  }
}
function dot(x, y, r, f, s, t) {
  oval(x, y, r, r, f, s, t);
}
function path(verts, col, s, t = 1) {
  c.beginPath();
  for (let i = 0; i < verts.length; i += 2) c.lineTo(verts[i], verts[i + 1]);
  if (col) {
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }
  if (s) {
    c.lineWidth = t;
    c.strokeStyle = s;
    c.stroke();
  }
}
function line(x, y, u, v, f, t = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.strokeStyle = f;
  c.lineWidth = t;
  c.stroke();
}
function grad(y, h, stops) {
  let g = c.createLinearGradient(0, y, 0, y + h);
  stops.forEach((f, i) => g.addColorStop(i / (stops.length - 1), f));
  return g;
}
function glow(x, y, r, f) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, f + 'd0');
  g.addColorStop(1, f + '00');
  rect(x - r, y - r, r * 2, r * 2, g);
}
function spark(x, y, r, f = milk) {
  path(
    [
      x,
      y - r,
      x + r * 0.21,
      y - r * 0.21,
      x + r * 0.7,
      y,
      x + r * 0.21,
      y + r * 0.21,
      x,
      y + r,
      x - r * 0.21,
      y + r * 0.21,
      x - r * 0.7,
      y,
      x - r * 0.21,
      y - r * 0.21,
    ],
    f,
  );
}
function label(str, x, y, size, col = milk, stroke = null, width = 3, align = 'center') {
  c.font = '900 ' + size + 'px Arial,"PingFang SC","Microsoft YaHei",sans-serif';
  c.textAlign = align;
  c.textBaseline = 'middle';
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.strokeText(str, x, y);
  }
  c.fillStyle = col;
  c.fillText(str, x, y);
}
function local(x, y, s = 1, a = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
}
function envelope(x, y, s, a = 0) {
  local(x, y, s, a);
  box(-14, -10, 28, 20, 3, milk, ink, 2);
  path([-12, 8, 0, -2, 12, 8], null, '#fab172', 1.4);
  path([-13, -7, 0, 2, 13, -7], null, ink, 1.6);
  dot(0, 2, 3.3, red, ink, 1.1);
  c.restore();
}
function badge(x, y, s, col = gold) {
  local(x, y, s);
  dot(0, 1.5, 12, '#ca6618', ink, 2);
  dot(0, -1, 12, col, ink, 1.7);
  dot(0, -1, 9, '#ff9f2f', '#fffbce', 1.3);
  P('M0 -8 L2 -4 L7 -3 L4 0 L4 5 L0 3 L-4 5 L-4 0 L-7 -3 L-2 -4Z', '#fff8b9');
  c.restore();
}
// 飞鼠身上围巾、帆布包、护目镜和扑动的尾巴分层绘制。
function courier(x, y, s, a, hanging, fast, uniform) {
  const [, trim, light] = uniforms[uniform],
    t = clock,
    tilt = sin(7 * t);
  local(x, y, s, a);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (fast) {
    glow(-25, 0, 96, '#ffed67');
  }
  c.save();
  c.translate(-29, 32);
  c.rotate(0.16 * tilt + (fast ? 0.27 : 0));
  P(
    'M4 10 C-27 31 -80 12 -89 -19 C-94 -46 -60 -59 -44 -38 C-34 -26 -43 -15 -48 -12 Q-21 -15 -7 -2Z',
    '#dc733a',
    ink,
    4.6,
  );
  P(
    'M-87 -22 C-93 -42 -61 -58 -46 -37 C-39 -27 -45 -16 -49 -14 L-55 -21 L-59 -11 L-67 -19 L-77 -11Z',
    milk,
  );
  P('M-87 -26 Q-79 -51 -55 -39', null, '#fff8e5', 3);
  P('M-78 -2 Q-48 24 -9 4 Q-47 33 -78 -2', '#a94735');
  c.restore();
  // 速度改变围巾飘带长度，丝带用两条不同相位的三次曲线勾勒。
  c.save();
  c.translate(-26, 7);
  c.scale(fast ? 1.37 : 1, 1);
  c.beginPath();
  c.moveTo(5, -1);
  c.bezierCurveTo(-20, -22, -41, 18 + tilt * 11, -76, tilt * 15 - 9);
  c.lineTo(-64, tilt * 15 + 8);
  c.lineTo(-81, tilt * 15 + 17);
  c.bezierCurveTo(-49, 26 + tilt * 11, -15, 2, 4, 15);
  c.closePath();
  c.fillStyle = trim;
  c.fill();
  c.strokeStyle = ink;
  c.lineWidth = 4;
  c.stroke();
  line(-55, 5 + tilt * 14, -52, 16 + tilt * 14, light, 3.2);
  c.restore();
  local(-31, 35, 1, 0.28 * sin(t * 6));
  oval(-10, 6, 15, 8, '#8b472d', ink, 4, -0.37);
  c.restore();
  local(12, 38, 1, 0.18 * cos(t * 6));
  oval(-3, 9, 11, 15, '#ea8645', ink, 4, 0.37);
  oval(0, 14, 6, 7, milk);
  c.restore();
  P('M-19 11 Q-40 51 -6 51 C14 53 32 27 30 9Z', '#ff9b44', ink, 4);
  oval(9, 31, 13, 17, milk, null, 0, 0.39);
  local(-37, 10, 1, -0.23);
  box(-24, -20, 45, 51, 7, '#c97932', ink, 4.5);
  box(-18, -21, 42, 46, 6, '#ffb946', ink, 3.6);
  rect(-2, -19, 9, 42, '#f88936');
  rect(-16, -5, 38, 8, '#fff1ac');
  box(-9, -6, 23, 18, 3, '#ffe597', ink, 2);
  envelope(2, 3, 0.58);
  c.restore();
  P('M22 6 Q40 5 50 -14 C63 -21 70 -5 60 9 Q48 29 25 30Z', '#fbb059', ink, 4);
  oval(56, -5, 9, 10, milk, ink, 3.6, 0.3);
  line(55, -12, 56, -8, ink, 2);
  // 两层松鼠耳朵。
  for (let e of [-1, 1]) {
    local(2 + e * 31, -45, 1, e * 0.42);
    oval(0, -3, 14, 19, '#e6843d', ink, 4.6);
    oval(0, -3, 8, 13, '#f7b291');
    c.restore();
  }
  P(
    'M-37 -10 Q-43 -46 -13 -55 Q30 -71 45 -31 Q46 -14 53 -9 Q63 20 12 20 Q-20 25 -37 1Z',
    '#f69840',
    ink,
    4.5,
  );
  P(
    'M-29 0 Q-28 -29 -12 -32 Q2 -36 13 -20 Q29 -45 42 -23 Q43 -11 51 -7 Q59 17 11 18 Q-20 22 -29 0Z',
    '#ffedbd',
  );
  oval(-13, 0, 8, 5, '#ff9d7d');
  oval(44, -3, 6, 4, '#ff9d7d');
  if (sin(t * 1.8) < -0.985 || fast) {
    P('M-10 -9 Q-4 -19 3 -10 M30 -12 Q36 -21 40 -13', null, ink, 3.8);
  } else {
    oval(-3, -11, 4.3, 6.7, ink);
    oval(35, -14, 4.1, 6.1, ink);
    dot(-1, -13, 1.5, milk);
    dot(37, -16, 1.5, milk);
  }
  oval(18, -7, 4, 2.7, ink);
  P('M9 -1 Q18 4 28 -2 C25 12 14 13 9 -1Z', '#893746', ink, 2.5);
  P('M14 5 Q17 1 24 5 Q20 10 14 5', '#ff9680');
  // 复古飞行帽。
  P('M-41 -17 Q-48 -50 -16 -61 Q18 -76 41 -50 L21 -39 Q-4 -47 -22 -26 L-27 -14Z', trim, ink, 4.4);
  P('M-36 -38 Q-32 -53 -10 -58', null, light, 5);
  P('M-10 -61 Q-1 -48 -3 -38', null, ink, 2.8);
  P('M3 -44 Q31 -66 55 -51 Q59 -42 42 -39 L23 -40Z', light, ink, 4);
  P('M-43 -30 L-21 -40 L-11 -29 L-37 -18Z', '#643d41', ink, 3);
  local(-25, -27, 1, 0.4);
  oval(0, 0, 15, 16, '#faad45', ink, 4);
  oval(0, 0, 11, 11, '#585071', ink, 2);
  oval(1, -2, 8, 8, '#4ae4ea');
  line(-3, -4, 2, -7, milk, 2.8);
  c.restore();
  P('M-22 11 Q2 20 27 13 Q37 21 26 27 Q4 34 -23 25 Q-32 18 -22 11Z', trim, ink, 3.7);
  line(-16, 18, 5, 22, light, 2.9);
  oval(-20, 28, 10, 10, '#ffa554', ink, 3, 0.3);
  if (!hanging) line(60, -7, 64, -11, '#8e4b39', 1.2);
  c.restore();
}
function makeCanvas(w, h, d = 1) {
  const a = document.createElement('canvas');
  a.width = round(w * d);
  a.height = round(h * d);
  let b = a.getContext('2d');
  b.scale(d, d);
  b.lineCap = b.lineJoin = 'round';
  return b;
}
function cloud(x, y, s, base, edge) {
  local(x, y, s);
  P(
    'M-100 13 C-97 2 -84 -4 -64 -3 Q-57 -31 -27 -21 C-11 -63 40 -57 53 -12 Q76 -18 84 4 Q108 5 114 14Z',
    base,
  );
  P(
    'M-84 0 Q-79 -3 -64 -3 Q-58 -31 -27 -21 C-11 -63 40 -57 53 -12 Q21 -40 7 -25 C-3 -41 -22 -13 -26 -8 Q-49 -20 -59 -4Z',
    edge,
  );
  box(-115, 20, 168, 5, 3, base);
  box(48, 27, 38, 4, 2, base);
  c.restore();
}
function horizon(id) {
  styleIndex = id;
  const save = c,
    p = horizons[id],
    rnd = random(2342);
  sky = c = makeCanvas(W, H, density);
  rect(0, 0, W, H, grad(0, H * 0.85, [p[0], p[1], p[2], p[3]]));
  const sz = min(W, H) * 0.198,
    x = W * 0.286,
    y = H * 0.426;
  glow(x, y, sz * 2.12, id === 2 ? '#f2c1de' : '#fff593');
  dot(x, y, sz, '#fff6b9');
  dot(x, y, sz * 1.08, null, '#fffbd749', 1.8);
  if (id === 2)
    for (let i = 0; i < 110; i++) spark(W * rnd(), H * rnd() * 0.59, 1 + rnd() * 2, '#fff9deab');
  for (let i = 0; i < 64; i++) {
    let u = rnd() * W,
      v = H * rnd() * 0.69;
    box(u, v, (0.03 + rnd() * 0.14) * W, 0.6 + rnd() * 1.3, 1, '#ffeecc40');
  }
  c.globalAlpha = 0.7;
  for (let j = 0; j < 10; j++) {
    cloud(
      (rnd() + (j % 2 ? -0.15 : 0.13)) * W,
      (0.26 + rnd() * 0.41) * H,
      ((0.18 + rnd() * 0.68) * min(W, H)) / 430,
      id === 2 ? '#efacd2' : '#fff1cf',
      '#fffddd',
    );
  }
  c.globalAlpha = 1;
  panes = [];
  for (let layer = 0; layer < 4; layer++) {
    let scale = max(0.5, min(1.55, H / 570)),
      dp = min(2, density * scale);
    let b = (c = makeCanvas(1460, 730, dp));
    let i = 0;
    for (let u = 0; u < 1460;) {
      let w = round((24 + rnd() * 59) * (0.8 + layer * 0.16));
      w = min(1460 - u, w);
      let y = round(243 + layer * 61 + rnd() * 107 + 24 * sin(u * 0.012 + layer)),
        col = p[4 + layer],
        tint = p[5 + layer];
      if (i % 8 === 3) y -= layer < 2 ? 98 : 68;
      rect(u, y, w, 750, col);
      rect(u + w * 0.71, y, w * 0.29, 750, tint);
      rect(u, y, w, layer ? 2 : 1, p[9] + '96');
      if (w > 24) {
        rect(u + w * 0.21, y - 10, w * 0.5, 10, col);
        rect(u + w * 0.52, y - 13, w * 0.17, 13, tint);
        if (i % 3 === 0) {
          line(u + w * 0.44, y, u + w * 0.44, y - 40, col, 2.3);
          dot(u + w * 0.44, y - 40, 2.1, red);
        }
        if (!layer && i % 7 === 2) {
          path([u, y, u + w / 2, y - 63, u + w, y], col);
          line(u + w / 2, y - 42, u + w / 2, y - 91, col, 2);
        }
        let h = layer > 1 ? 9 : 5,
          first = u + 4;
        for (let a = first; a < u + w * 0.7 - h * 0.62; a += h + 3) {
          for (let v = y + 9; v < min(690, y + 225); v += h + 4) {
            let light = rnd() < 0.38;
            rect(a, v, h * 0.72, h * 0.71, light ? p[9] + (layer > 1 ? 'c3' : '72') : tint + '95');
          }
        }
        if (i % 6 === 2 && layer >= 2) {
          let v = y + 20;
          box(u + w * 0.6, v, 16, 68, 4, tint);
          box(u + w * 0.6 + 2, v + 2, 12, 64, 3, i % 4 === 2 ? red : '#1bd4c6');
          for (let j = 0; j < 5; j++) dot(u + w * 0.6 + 8, v + 9 + j * 12, 2.6, milk);
        }
      }
      u += w;
      i++;
    }
    panes.push(b.canvas);
  }
  c = save;
}
function skyline(cam, dt) {
  c.drawImage(sky.canvas, 0, 0, W, H);
  let p = horizons[styleIndex],
    sc = H / 570;
  for (let j = 0; j < 7; j++) {
    let m = min(W, H) / 600;
    let u = ((((j * 355 + clock * 3.7 - cam * 0.011) % (W + 240)) + W + 240) % (W + 240)) - 120;
    c.globalAlpha = 0.65;
    cloud(
      u,
      H * (0.2 + (j % 5) * 0.097),
      (0.3 + 0.08 * (j % 3)) * m,
      styleIndex === 2 ? '#be8fbb' : '#ffddbd',
      '#fff8c9',
    );
  }
  c.globalAlpha = 1;
  let step = sc * 1460;
  for (let i = 0; i < 4; i++) {
    let offset = (cam * [0.07, 0.16, 0.25, 0.47][i] * sc) % step;
    if (offset < 0) offset += step;
    for (let j = -offset; j < W; j += step) c.drawImage(panes[i], j, 0, step + 0.5, 730 * sc);
    if (i === 0)
      radioTower(
        ((((W * 0.78 - cam * 0.135 * sc) % (W + 150)) + W + 150) % (W + 150)) - 53,
        H * 0.56,
        sc * 0.79,
        p,
      );
  }
  for (let j = 0; j < 5; j++) {
    let x = W + 100 - ((clock * 19 + j * 38) % (W + 100)),
      y = H * 0.38 + 29 * sin(j * 16) + 9 * sin(clock + j * 3);
    local(x, y, min(W, H) / 550);
    let k = -7 * sin(6 * clock + j * 3);
    path([-9, k, 0, 1, 8, k], null, p[6], 1.8);
    c.restore();
  }
}
function radioTower(x, y, s, p) {
  local(x, y, s);
  let col = p[6];
  for (let i = -1; i <= 1; i += 2) {
    line(i * 9, -75, i * 41, 122, col, 6);
    line(i * 8, -91, i * 11, 122, col, 4);
    for (let k = 0; k < 7; k++) {
      let h = k * 27 - 65;
      path([i * (10 + k * 4), h, i * 9, h + 14, i * (14 + k * 4), h + 27], null, col, 2);
    }
  }
  box(-27, -84, 54, 16, 4, col);
  box(-23, -80, 46, 4, 0, p[9]);
  box(-17, -98, 34, 14, 3, col);
  line(0, -152, 0, -82, col, 5);
  line(0, -177, 0, -123, col, 2);
  dot(0, -177, 4, red);
  for (let i = 0; i < 3; i++) rect(-3, -147 + i * 15, 6, 7, p[9]);
  box(-31, 0, 62, 10, 3, col);
  c.restore();
}
function balloon(x, y, s) {
  local(x, y, s, 0.09 * sin(clock * 2));
  line(-9, 19, -5, 30, ink, 1);
  line(9, 19, 5, 30, ink, 1);
  box(-6, 28, 12, 10, 2, '#ae6634', ink, 1.4);
  P('M-8 22 C-39 -8 -17 -27 0 -27 C24 -27 33 -2 8 22Z', milk, ink, 2);
  P('M-8 21 C-21 3 -16 -24 0 -26 C19 -25 19 6 8 21Z', red);
  P('M-5 22 Q-14 -9 0 -26 Q12 -6 5 22Z', '#ffce60');
  box(-9, 18, 18, 5, 2, '#603350', ink, 1.4);
  c.restore();
}
function roof(r) {
  let { x, width: w, y, i, station } = r;
  local(x, y);
  const col = horizons[styleIndex];
  box(4, 1, w - 8, 310, 2, col[8], ink, 3);
  rect(6, 16, w - 12, 300, col[7]);
  rect(w * 0.71, 15, w * 0.28, 300, col[8]);
  for (let xx = 16; xx < w - 24; xx += 26)
    for (let j = 0; j < 6; j++) {
      let yy = 43 + j * 36;
      box(xx, yy, 17, 24, 2, floor(xx * 9 + j * 4.21 + i) % 3 === 1 ? col[9] : col[8], ink, 1.3);
      line(xx, yy + 10, xx + 18, yy + 10, ink, 2);
    }
  // 屋顶两端斜纹标出可反弹区域。
  for (let u = 13; u < w - 14; u += 27) {
    line(u, -11, u, 0, ink, 1.85);
  }
  line(12, -11, w - 15, -11, ink, 2);
  box(-4, 0, w + 8, 14, 4, station ? cyan : '#f9a25a', ink, 3.2);
  for (let xx = 6; xx < w - 16; xx += 20)
    path([xx, 2, xx + 9, 2, xx + 4, 12, xx - 5, 12], station ? '#0da9a0' : '#f67539');
  box(-2, 1, w + 4, 3, 1, milk);
  if (station) {
    box(9, 23, w - 18, 9, 3, cyan, ink, 2);
  } else {
    for (let u of [w * 0.39, w * 0.51, w * 0.63]) {
      path([u - 7, -5, u, -12, u + 7, -5], null, milk, 2.7);
    }
  }
  c.restore();
}
function kite(x, y, r, lit, done) {
  local(x, y, r, 0.055 * sin(clock * 3 + x));
  if (lit) glow(0, 0, 51, gold);
  c.globalAlpha = done ? 0.44 : 1;
  for (let i of [-1, 1]) {
    local(17 * i, -9, 1);
    line(0, -3, 0, 11, ink, 3);
    oval(0, -5, 5 + abs(cos(clock * 21)) * 10, 2.8, milk, ink, 1.45);
    box(-5, -2, 10, 9, 2, '#f78333', ink, 2);
    c.restore();
  }
  box(-15, -11, 30, 21, 7, lit ? gold : '#fff6cf', ink, 2.5);
  box(-11, -6, 22, 10, 5, ink);
  for (let i of [-1, 1]) dot(i * 4, -1, 2.2, lit ? milk : cyan);
  dot(0, 13, 6, ink);
  dot(0, 13, 3, done ? '#a7b2d4' : gold);
  if (lit) {
    c.setLineDash([3, 6]);
    dot(0, 0, 31 + 2 * sin(clock * 8), null, '#fffde5', 1.9);
    c.setLineDash([]);
  }
  c.restore();
}
function cord(x, y, u, v, col, active = false) {
  line(x, y, u, v, ink, 5.3);
  line(x, y, u, v, col, 3);
  c.setLineDash([3, 12]);
  c.lineDashOffset = -clock * 28;
  line(x, y, u, v, milk, 2);
  c.setLineDash([]);
  c.lineDashOffset = 0;
  if (active)
    for (let i = 1; i < 5; i++) {
      let q = (i * 0.2 + clock * 1.75) % 1;
      spark(lerp(x, u, q), lerp(y, v, q), 5);
    }
}
function dropStation(g) {
  local(g.x, 411);
  let open = !g.ok;
  box(-5, -84, 10, 84, 3, milk, ink, 2.7);
  box(-26, -87, 52, 45, 8, open ? red : cyan, ink, 3);
  box(-17, -78, 34, 7, 3, ink);
  if (open) envelope(0, -56, 0.52);
  else path([-9, -59, -3, -54, 11, -66], null, ink, 4);
  if (open) {
    const f = grad(-206, 131, ['#fffab000', cyan + '71', '#fffabe00']);
    rect(-27, -206, 54, 131, f);
    c.setLineDash([6, 7]);
    line(0, -258, 0, -97, milk, 2.2);
    c.setLineDash([]);
    let y = -136 + 4 * sin(clock * 5);
    dot(0, y, 31, null, '#ffe75a', 4);
    dot(0, y, 29, '#1b2f59', milk, 2);
    envelope(0, y, 1.35, 0.08);
    let w = -256;
    box(-27, w - 12, 54, 26, 10, ink, milk, 1.8);
    label('第 ' + g.id + ' 站', 0, w + 1, 13);
  }
  c.restore();
}
function ring(a) {
  if (a.got) return;
  local(a.x, a.y, 1, 0.19);
  glow(0, 0, 62, cyan);
  oval(0, 0, 20, 46, '#ffffff44', ink, 9);
  oval(0, 0, 20, 46, null, cyan, 5);
  oval(0, 0, 22, 49, null, milk, 1.3);
  for (let j = 0; j < 2; j++) path([-10 + 13 * j, -10, 13 * j, 0, -10 + 13 * j, 10], null, ink, 4);
  c.restore();
}
function storm(a) {
  if (a.hit) return;
  local(a.x, a.y, 1);
  glow(0, 0, 43, '#ec51bf');
  P('M-30 15 Q-42 1 -26 -9 Q-23 -26 -9 -22 Q8 -39 21 -16 Q41 -8 31 12Z', '#4c3662', ink, 3);
  path([-5, 8, 7, 8, 2, 18, 11, 18, -7, 35, -2, 24, -12, 24], gold, ink, 2);
  for (let i of [-1, 1]) line(i * 13, -9, i * 5, -4, milk, 3);
  c.restore();
}
function hero(cover = false) {
  let base = min(W, H),
    x = W * (cover ? 0.51 : isNarrow ? 0.54 : 0.655),
    y = H * (cover ? 0.48 : isNarrow ? 0.463 : 0.47);
  y += base * 0.016 * sin(clock * 2.45);
  let r = base * (cover ? 0.0033 : isNarrow ? 0.00233 : 0.00282);
  let dx = x + r * (cover ? 118 : isNarrow ? 133 : 104),
    dy = y - r * (cover ? 89 : isNarrow ? 99 : 83);
  if (isNarrow && !cover) dy = max(dy, H * 0.298);
  c.save();
  let scale = ((cover ? 1.26 : 0.93) * base) / 450;
  balloon(
    W * (cover ? 0.123 : isNarrow ? 0.15 : 0.092),
    H * (cover ? 0.425 : isNarrow ? 0.409 : 0.518) + 9 * cos(clock),
    scale,
  );
  for (let i = 0; i < 5; i++) {
    let k = -0.45 + i * 0.45;
    let u = x + r * (i * 38 - 78),
      v = y + r * (106 - 16 * abs(k - 0.45)) + sin(clock * 3 + i) * 5;
    if (i === 2) envelope(u, v, r * 1.08, 0.15 * sin(clock));
    else badge(u, v, r * 0.72);
  }
  for (let i = 0; i < 20; i++) {
    let u = (((i * 147 + W - clock * (13 + i)) % W) + W) % W,
      v = (0.18 + ((i * 7) % 15) * 0.038) * H;
    spark(u, v, (2 + 2 * sin(clock * 3 + i)) * r, '#fff9df');
  }
  let a = -0.18 + 0.11 * sin(clock * 2.4);
  for (let i = 0; i < 4; i++) {
    let u = x - r * (123 + i * 6),
      v = y + r * (i * 13 - 18);
    line(u - r * (12 + 9 * i), v + 3, u, v, '#fff9d7', r * 1.9);
  }
  cord(x + r * (55 * cos(a) + 6 * sin(a)), y + r * (55 * sin(a) - 6 * cos(a)), dx, dy + 10 * r, gold, true);
  kite(dx, dy, r * 1.27, true, false);
  courier(x, y, r, a, true, false, profile.skin);
  c.restore();
}
