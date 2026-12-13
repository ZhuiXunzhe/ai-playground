const dyes = [teal, '#ff9fc4', '#a6b5ff', '#ffcc83', '#c7ffab', '#ff9d76'];
let tendrils = [],
  tailTime = -1,
  happy = 0;
function bell(c, x, y, r, color, wear = 0, main = false, tilt = 0) {
  const t = tide,
    b = sin(t * 2.78),
    pulse = main && happy > 0;
  c.save();
  c.translate(x, y);
  c.rotate(0.055 * sin(t * 1.9) + tilt);
  c.scale(r / 60, r / 60);
  c.lineCap = 'round';
  c.globalCompositeOperation = 'screen';
  blob(c, 0, -4, 134, color, 0.31);
  // 触须以分段约束跟随伞缘。保留上一帧的世界坐标，转弯时触须会滞后。
  let n = main && !low ? 15 : 7,
    now = Math.min(0.04, Math.max(0.001, t - tailTime)),
    reset = t - tailTime > 0.14;
  for (let i = 0; i < n; i++) {
    let q = (i / (n - 1) - 0.5) * 2,
      l = 72 + (1 - abs(q)) * 76 + 19 * cos(i * 4),
      pts = [],
      N = main ? 18 : 10;
    let strand = tendrils[i] || (tendrils[i] = []),
      prev;
    for (let j = 0; j <= N; j++) {
      let k = j / N,
        u =
          q * 47 +
          k * (sin(t * 2 - k * 6 + i) * 13 + cos(k * 11 - t * 2.3 + i * 5) * 8 + 18 * sin(t - k * 3)),
        v = 4 + k * l;
      if (main) {
        let p = strand[j],
          aim = [x + (u * r) / 60, y + (v * r) / 60];
        if (!j || reset || !p || dist(aim, p) > r * 3) p = aim;
        else {
          let follow = 1 - expDecay(11 - 7 * k, now);
          p = [lerp(p[0], aim[0], follow), lerp(p[1], aim[1], follow)];
          let stretch = (r * l) / 60 / N / max(0.01, dist(prev, p));
          if (stretch < 1) p = [lerp(prev[0], p[0], stretch), lerp(prev[1], p[1], stretch)];
        }
        strand[j] = p;
        prev = p;
        u = ((p[0] - x) * 60) / r;
        v = ((p[1] - y) * 60) / r;
      }
      pts.push([u, v]);
    }
    let f = fade(c, 0, 0, 0, l, [color + 'fa', i % 3 ? color + 'a9' : cream + 'ee', color + '00']);
    ribbon(c, pts, f, i % 3 === 0 ? 4.8 : 1.25);
    if (i % 3 === 0)
      for (let j = 4; j < N; j += 4) {
        let [u, v] = pts[j];
        disk(c, u, v, 1.46, cream);
        blob(c, u, v, 6, color, 0.73);
      }
  }
  if (main) tailTime = t;
  c.scale(1 + 0.067 * b, 1 - 0.062 * b);
  c.globalCompositeOperation = 'source-over';
  let g = fade(c, 0, -60, 0, 25, [color, '#55bbdc', color + 'eb', '#7d62cb']);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-60, 8);
  c.bezierCurveTo(-61, -81, 59, -81, 60, 8);
  for (let i = 0; i < 6; i++) c.quadraticCurveTo(50 - 20 * i, 26, 40 - i * 20, 8);
  c.closePath();
  c.fill();
  stroke(c, '#fffeedfa', 1.4);
  c.save();
  c.clip();
  blob(c, -9, -25, 77, color, 0.96);
  blob(c, 4, 17, 56, '#fafcff', 0.38);
  for (let i = -2; i <= 2; i++) {
    c.beginPath();
    c.moveTo(0, -59);
    c.quadraticCurveTo(i * 22, -52, i * 20, 10);
    stroke(c, '#ffffff54', 0.93);
  }
  for (let j = 0; j < 41; j++)
    disk(c, sin(78 * j) * 58, -27 + 26 * cos(j * 7), 0.58 + (j % 4) * 0.21, '#ffffff89');
  c.beginPath();
  c.moveTo(-42, -26);
  c.quadraticCurveTo(-35, -43, -21, -46);
  stroke(c, '#ffffffc9', 5.5);
  disk(c, -13, -49, 2.65, '#fff');
  glyph(c, 31, -28, 5, cream);
  c.restore();
  for (let a of [-1, 1]) {
    oval(c, 23 * a, 0.2, 6, 3, 0.08 * a, '#ff94aaa8');
    if (pulse) {
      c.beginPath();
      c.arc(15 * a, -5, 4, PI + 0.3, 2 * PI - 0.3);
      stroke(c, '#222345', 2.35);
    } else {
      let shut = sin(t * 1.42) > 0.991;
      oval(c, a * 15, -8, 3.1, shut ? 0.7 : 4.8, 0, '#242249');
      if (!shut) disk(c, a * 15 - 0.55, -10, 1.06, 'white');
    }
  }
  c.beginPath();
  c.arc(0, -6, pulse ? 6.3 : 4.35, 0.26, PI - 0.26);
  stroke(c, '#29254c', 1.88);
  if (wear === 1) {
    c.translate(27, -48);
    c.rotate(0.42);
    for (let i = 0; i < 6; i++) {
      c.rotate(PI / 3);
      oval(c, 0, -8, 5, 8, 0, '#ffb6d4');
    }
    disk(c, 0, 0, 5, '#fff095');
  } else if (wear === 2) {
    c.beginPath();
    c.moveTo(-19, -53);
    c.lineTo(-25, -78);
    c.lineTo(-11, -69);
    c.lineTo(0, -87);
    c.lineTo(11, -69);
    c.lineTo(25, -78);
    c.lineTo(19, -53);
    c.closePath();
    c.fillStyle = fade(c, 0, -85, 0, -52, [cream, '#ffaa49']);
    c.fill();
    stroke(c, cream, 1.7);
    glyph(c, 0, -66, 7, rose);
  } else if (wear === 3) {
    c.beginPath();
    c.ellipse(0, -73, 37, 7, -0.09, 0, T);
    stroke(c, cream, 2.5);
    glyph(c, -35, -68, 9, cream);
    blob(c, 0, -71, 51, gold, 0.45);
  }
  c.restore();
}
function visitor(c, x, y, r, kind, t = tide) {
  c.save();
  c.translate(x, y);
  c.rotate(sin(t * 1.87) * 0.098);
  c.scale(r / 130, r / 130);
  if (kind === 1) {
    // 海龟的前后鳍相位相反，背甲纹路跟随身体倾斜。
    for (let s of [-1, 1]) {
      oval(c, -20, s * 50, 18, 44, s * (-0.8 + 0.52 * sin(t * 3)), teal);
      oval(c, 42, s * 38, 12, 22, s * (-0.94 + 0.35 * cos(t * 3)), teal);
    }
    oval(c, -58, 0, 29, 21, 0, '#9ff3d8');
    disk(c, -70, -5, 4, '#182546');
    oval(c, 0, 0, 62, 46, 0, cream);
    oval(c, 0, 0, 57, 42, 0, '#178985');
    for (let i = 0; i < 7; i++) {
      let a = (i * T) / 6;
      oval(
        c,
        i ? cos(a) * 36 : 0,
        i ? sin(a) * 26 : 0,
        i ? 15 : 18,
        i ? 10 : 14,
        a + PI * 0.5,
        i % 2 ? '#5ad7ae' : '#90f3b3',
      );
    }
  } else if (kind === 2) {
    c.beginPath();
    c.moveTo(-52, 0);
    c.quadraticCurveTo(90, -15, 163, 25 * sin(t * 3));
    stroke(c, purple, 3);
    let h = 67 + 25 * sin(t * 3);
    c.beginPath();
    c.moveTo(-64, 0);
    c.quadraticCurveTo(-51, -38, 46, -h);
    c.quadraticCurveTo(-8, -15, 75, 0);
    c.quadraticCurveTo(-8, 15, 46, h);
    c.quadraticCurveTo(-51, 38, -64, 0);
    c.fillStyle = fade(c, -60, 0, 80, 0, [teal, '#847bdc']);
    c.fill();
    stroke(c, '#e6edff', 2);
    for (let a of [-1, 1]) disk(c, -43, 12 * a, 3, '#212747');
  } else {
    let k = 29 * sin(t * 2);
    c.beginPath();
    c.moveTo(-154, 4);
    c.bezierCurveTo(-165, -63, -88, -75, 2, -42);
    c.bezierCurveTo(72, -17, 80, 18, 132, k);
    c.quadraticCurveTo(144, k - 43, 192, k - 37);
    c.quadraticCurveTo(159, k - 23, 154, k);
    c.quadraticCurveTo(176, k + 5, 187, k + 39);
    c.quadraticCurveTo(151, k + 41, 132, k + 12);
    c.bezierCurveTo(60, 58, -133, 91, -154, 4);
    c.fillStyle = fade(c, 0, -61, 0, 62, ['#72faff', '#4b70cb', '#9d9aff', '#fff1dc']);
    c.fill();
    stroke(c, '#e8ffff', 1.5);
    c.save();
    c.clip();
    for (let i = 0; i < 143; i++)
      glyph(c, 145 * sin(i * 378), 62 * cos(i * 57), (i % 5) * 0.73, '#ffffdeaa');
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(-156, 6 + i * 5);
      c.quadraticCurveTo(-100, 44 + i * 6, 46, 26 + i * 7);
      stroke(c, '#f4ffff88', 1.32);
    }
    c.restore();
    c.beginPath();
    c.moveTo(-51, 18);
    c.quadraticCurveTo(-23, 84, 45, 83 + 12 * sin(t * 2));
    c.quadraticCurveTo(20, 35, -14, 13);
    c.fill();
    stroke(c, '#ddf6ff', 1.4);
    disk(c, -102, 1, 5, '#222658');
    disk(c, -103, 0, 1.8, 'white');
  }
  c.restore();
}
