// 长、半宽、肩高、顶高、座舱起止、车顶起止、座舱半宽、轴距的一半、轮胎半径、尾翼高度
const shapes = [
  [4.38, 1.05, 0.86, 1.35, -1.87, 1.23, -0.78, 0.44, 0.76, 1.4, 0.398, 1.06],
  [4.64, 1.13, 0.77, 1.16, -2, 1.38, -0.89, 0.29, 0.69, 1.51, 0.394, 1.27],
  [4.46, 1.12, 0.8, 1.22, -2, 1.29, -0.76, 0.56, 0.61, 1.44, 0.397, 1.08],
  [4.87, 1.09, 0.95, 1.38, -1.92, 0.86, -0.96, 0.08, 0.81, 1.59, 0.419, 0],
  [3.99, 1.02, 0.97, 1.56, -1.84, 1.19, -1.51, 0.58, 0.79, 1.26, 0.414, 1.61],
  [4.32, 1.06, 0.63, 0.904, -1.24, 1.08, -0.34, 0.16, 0.46, 1.46, 0.419, 1.02],
  [4.91, 1.18, 0.73, 1.095, -1.96, 1.61, -0.57, 0.79, 0.498, 1.58, 0.4, 1.21],
  [4.75, 1.12, 0.91, 1.306, -2.17, 1.13, -1.51, 0.38, 0.765, 1.55, 0.41, 1.44],
];
const skins = ['#f8fbff', '#dd163e', '#31b4ff', '#ffcb35', '#292947'],
  dark = 0x0d101a,
  steel = 0x434a62;
let models = [],
  parts = [],
  tyres = [],
  shadow,
  platter;
function bodyColor(i) {
  return i === choice && paintIndex ? skins[paintIndex - 1] : cars[i].paint[1];
}
function buildCar(i) {
  const [length, b, h, T, rear, front, a, z, w, base, r, wing] = shapes[i],
    l = length / 2,
    paint = bodyColor(i),
    accent = [0xffdb4f, 0x151b2b, 0x84fffd, 0x221a23, 0xec123b, 0xffffff, 0x131932, 0xff5e17][i];
  const led = 0xe4ffff,
    red = 0xff153a,
    isOpen = i === 5;
  let bodyW = isOpen ? 0.66 : b;
  // 纵向截面在轮拱和前后悬处收放，反射条带随法线变化。
  let slices = [];
  for (let j = 0; j <= 26; j++) {
    let u = j / 26,
      q = (2 * u - 1) * l,
      e = abs(2 * u - 1),
      wheel = Math.exp(-(((abs(q) - base) / 0.46) ** 2));
    let wide = bodyW * (0.955 + 0.034 * wheel - 0.094 * e ** 8),
      y = h - (u > 0.5 && i !== 3 ? 0.195 : 0.065) * e ** 4 + 0.015 * sin(u * PI);
    let s = [];
    for (let [X, Y] of [
      [0, y],
      [0.57, y - 0.005],
      [0.79, y + 0.029 * wheel],
      [0.932, y + 0.089 * wheel - 0.029],
      [1, y + 0.04 * wheel - 0.115],
      [0.985, 0.414],
      [0.926, 0.195],
      [0.84, 0.146],
      [0, 0.147],
    ])
      s.push([X * wide, Y, q]);
    slices.push(s);
  }
  for (let j = 0; j < 26; j++)
    for (let s of [-1, 1]) {
      let section = (a, k) => [s * slices[a][k][0], slices[a][k][1], slices[a][k][2]];
      for (let k = 0; k < 8; k++)
        face(
          section(j, k),
          section(j, k + 1),
          section(j + 1, k + 1),
          section(j + 1, k),
          k >= 6 ? dark : paint,
          2,
        );
      if ([1, 3, 4, 7].includes(i)) {
        let stripe = (j, x) => [s * x, slices[j][0][1] + 0.006, slices[j][0][2]];
        let u = i === 4 ? 0.36 : 0.045;
        face(stripe(j, u), stripe(j, u + 0.168), stripe(j + 1, u + 0.168), stripe(j + 1, u), accent, 2);
      }
    }
  for (let end of [0, 26]) {
    let k = slices[end];
    for (let j = 0; j < 7; j++)
      face(
        k[j],
        k[j + 1],
        [-k[j + 1][0], k[j + 1][1], k[j + 1][2]],
        [-k[j][0], k[j][1], k[j][2]],
        paint,
        2,
      );
  }
  // 弧形座舱。敞篷、耐力车和掀背用不同的顶线与尾窗。
  const cp = (s, j, u) => {
    let vals = [
      [rear, h - 0.028, min(b * 0.86, w + 0.165)],
      [mix(rear, a, 0.62), mix(h, T, 0.72), w + 0.09],
      [a, T - 0.02, w],
      [mix(a, z, 0.48), T + 0.016, w - 0.015],
      [z, T - 0.026, w],
      [mix(z, front, 0.47), mix(h, T, 0.61), w + 0.073],
      [front, h - 0.022, min(b * 0.86, w + 0.19)],
    ][j];
    return [s * vals[2] * u, vals[1] + 0.045 * (1 - u * u), vals[0]];
  };
  for (let s of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      for (let v = 0; v < 5; v++) {
        let roof = j === 2 || j === 3,
          metal = roof && ![2, 5, 6, 7].includes(i);
        face(
          cp(s, j, v / 5),
          cp(s, j, (v + 1) / 5),
          cp(s, j + 1, (v + 1) / 5),
          cp(s, j + 1, v / 5),
          metal ? paint : dark,
          metal ? 2 : 3,
        );
      }
      const bottom = (j) => [s * min(b * 0.895, w + 0.19), h - 0.028, cp(s, j, 1)[2]];
      face(
        cp(s, j, 1),
        cp(s, j + 1, 1),
        bottom(j + 1),
        bottom(j),
        j < 2 && ![4, 7].includes(i) ? paint : dark,
        j < 2 && ![4, 7].includes(i) ? 2 : 3,
      );
      beam(cp(s, j, 1), cp(s, j + 1, 1), 0.034, paint, 2);
      if (j === 2 && i !== 6) beam(cp(s, j, 1), bottom(j), 0.051, dark);
    }
    if (!isOpen) {
      for (let q of [-base, base]) {
        tube([s * (b - 0.23), r, q], [s * (b + 0.013), r, q], r + 0.032, r + 0.021, dark, 0, 22);
      }
      let X = b * 0.984;
      // 两层侧裙、独立进气道、后视镜与车门分缝
      box(s * X, 0.198, 0, 0.114, 0.109, base * 1.57, dark, 2);
      box(s * (X + 0.036), 0.228, 0, 0.061, 0.024, 1.775, accent, 1);
      face(
        [s * X, 0.34, -0.8],
        [s * (X + 0.022), h - 0.128, -0.965],
        [s * (X - 0.013), h - 0.208, 0.43],
        [s * (X + 0.018), 0.48, -0.44],
        i === 3 || i === 4 ? accent : dark,
        2,
      );
      beam([s * (X + 0.032), 0.36, -0.7], [s * X, h - 0.167, 0.59], 0.021, paint, 2);
      box(s * b * 0.974, h - 0.083, -0.45, 0.031, 0.036, 0.21, steel, 8);
      beam([s * 0.84, h + 0.011, front - 0.36], [s * (b + 0.113), h + 0.157, front - 0.38], 0.026, dark);
      box(s * (b + 0.113), h + 0.174, front - 0.36, 0.26, 0.106, 0.15, paint, 2, -0.23 * s);
      box(s * (b + 0.113), h + 0.165, front - 0.45, 0.215, 0.068, 0.018, steel, 8);
    }
    for (let q of [-base, base]) {
      let L = 10;
      for (let m = 0; m < L; m++) {
        let rim = (j, ex, d) => [
          s * (b + d),
          r + (r + ex) * sin((PI * j) / L),
          q + (r + ex) * cos((PI * j) / L),
        ];
        face(
          rim(m, 0.022, 0.029),
          rim(m, 0.079, 0.029),
          rim(m + 1, 0.079, 0.029),
          rim(m + 1, 0.022, 0.029),
          isOpen ? dark : paint,
          2,
        );
        face(
          rim(m, 0.079, 0.029),
          rim(m, 0.052, -0.36),
          rim(m + 1, 0.052, -0.36),
          rim(m + 1, 0.079, 0.029),
          isOpen ? dark : paint,
          2,
        );
      }
      if (isOpen)
        for (let v of [-1, 1]) beam([s * 0.38, 0.36, q + v * 0.42], [s * 0.92, 0.45, q], 0.06, steel, 8);
    }
    if (i === 6) {
      face([s * 0.64, h, -l], [s * 0.68, 1.11, -2.13], [s * 0.69, T, -0.53], [s * 0.78, h, 0.17], paint, 2);
    }
  }
  if (isOpen) {
    tube([0, 0.82, -0.8], [0, 1.16, -0.8], 0.32, 0.22, dark, 2, 12);
    box(0, 0.25, l, 2.18, 0.13, 0.36, dark, 2);
    box(0, 0.342, l, 0.96, 0.06, 0.39, paint, 2);
  }
  for (let s of [-1, 1]) {
    // 灯腔、贯穿灯组、扩散器、散热槽、双层分流唇
    let w = bodyW,
      frontY = h - (i === 3 ? 0.13 : 0.235),
      backY = h - 0.195;
    function detail(a, b, c, d, e, f, col, k = 2) {
      box(a * s, b, c, d, e, f, col, k);
    }
    detail(w * 0.636, frontY - 0.052, l + 0.007, w * 0.46, 0.161, 0.045, dark);
    if (i === 3 || i === 4) {
      for (let k of [0.515, 0.771]) {
        tube(
          [s * w * k, frontY - 0.056, l],
          [s * w * k, frontY - 0.056, l + 0.048],
          0.108,
          0.097,
          dark,
          2,
          16,
        );
        tube(
          [s * w * k, frontY - 0.056, l + 0.047],
          [s * w * k, frontY - 0.056, l + 0.061],
          0.081,
          0.08,
          led,
          1,
          16,
        );
      }
    } else {
      for (let k = 0; k < 3; k++)
        detail(
          w * (0.49 + 0.144 * k),
          frontY - 0.076 + 0.024 * k,
          l + 0.038,
          w * 0.125,
          0.059,
          0.019,
          led,
          1,
        );
      detail(w * 0.682, frontY + 0.01, l + 0.035, w * 0.36, 0.019, 0.021, led, 1);
    }
    detail(w * 0.717, 0.336, l + 0.021, w * 0.264, 0.145, 0.069, dark);
    detail(w * 0.72, 0.354, l + 0.068, w * 0.226, 0.024, 0.018, accent, 1);
    detail(w * 0.65, backY, -l - 0.032, w * 0.49, 0.168, 0.078, dark);
    if (i === 1 || i === 3 || i === 5) {
      for (let v of [0.51, 0.776]) {
        tube([w * v * s, backY, -l], [w * v * s, backY, -l - 0.084], 0.082, 0.094, red, 1, 18);
        tube([w * v * s, backY, -l - 0.084], [w * v * s, backY, -l - 0.094], 0.05, 0.05, dark, 1, 15);
      }
    } else if (i === 2 || i === 7) {
      for (let j = 0; j < 4; j++)
        beam(
          [s * w * (0.36 + j * 0.13), backY - 0.048, -l - 0.084],
          [s * w * (0.44 + j * 0.13), backY + 0.053, -l - 0.084],
          0.034,
          red,
          1,
        );
    } else {
      detail(0.655 * w, backY + 0.036, -l - 0.08, w * 0.443, 0.052, 0.02, red, 1);
      detail(0.76 * w, backY - 0.035, -l - 0.08, w * 0.235, 0.04, 0.02, red, 1);
    }
    for (let k = 0; k < 4; k++) detail(w * (0.115 + 0.13 * k), 0.184, -l - 0.034, 0.029, 0.156, 0.23, dark);
    for (let j = 0; j < (i === 3 || i === 7 ? 2 : 1); j++) {
      let X = (0.69 - j * 0.195) * w * s;
      tube([X, 0.314, -l], [X, 0.314, -l - 0.144], 0.103, 0.101, steel, 8, 16);
      tube([X, 0.314, -l - 0.147], [X, 0.314, -l - 0.155], 0.078, 0.078, dark, 1, 16);
    }
    if (wing) {
      beam([s * w * 0.58, h - 0.074, -l + 0.378], [s * w * 0.61, wing, -l + 0.117], 0.058, dark);
      box(s * b * 0.987, wing, -l + 0.114, 0.048, 0.21, 0.413, paint, 2);
    }
    if (i !== 4)
      for (let k = 0; k < 4; k++)
        box(s * 0.478, h + 0.02, -l + 0.465 + k * 0.072, 0.305, 0.033, 0.024, dark);
  }
  if (i === 3 || i === 6) {
    for (let j = 0; j < 5; j++)
      for (let s of [-1, 1])
        box(s * 0.525, h - 0.057 - j * 0.011, 1.57 + j * 0.078, 0.326, 0.035, 0.032, dark);
  }
  box(0, 0.33, l + 0.019, bodyW * 0.899, 0.205, 0.048, dark);
  for (let j = -5; j <= 5; j++) box(j * 0.067, 0.332, l + 0.046, 0.013, 0.14, 0.022, steel);
  box(0, 0.172, l - 0.024, bodyW * 1.956, 0.079, 0.319, dark, 2);
  box(0, 0.198, l + 0.144, bodyW * 1.62, 0.019, 0.027, accent, 1);
  box(0, 0.345, -l - 0.025, bodyW * 1.65, 0.226, 0.113, dark);
  box(0, 0.414, -l - 0.091, 0.39, 0.12, 0.017, 0xf7f5fc, 1);
  for (let i = -2; i <= 2; i++) box(i * 0.063, 0.417, -l - 0.105, 0.039, 0.077, 0.017, dark);
  box(0, h - 0.161, -l - 0.071, bodyW * 1.118, 0.023, 0.016, red, 1);
  if (wing) {
    box(0, wing, -l + 0.105, b * 2, 0.073, 0.311, dark, 2);
    box(0, wing + 0.014, -l - 0.053, b * 1.968, 0.024, 0.025, accent, 1);
  }
  if (i === 4) {
    box(0, T + 0.073, 0, 0.468, 0.12, 0.396, paint, 2);
    for (let k of [-0.4, -0.13, 0.13, 0.4])
      tube([k, 0.79, l], [k, 0.79, l + 0.134], 0.124, 0.134, led, 1, 16);
  }
  if (i === 3) box(0, h + 0.043, 1.295, 0.66, 0.12, 0.51, dark, 2);
  return upload();
}
function buildWheel(i) {
  let r = shapes[i][10],
    outer = i === 3 ? 0xf7df8e : i === 4 ? 0xe4edf9 : i === 2 ? 0x84dbee : 0x97a5c0;
  tube([-0.154, 0, 0], [0.154, 0, 0], r, r, 0x10121a, 0, 28);
  for (let s of [-1, 1]) {
    let x = (d) => [s * d, 0, 0];
    tube(x(0.15), x(0.191), r, r - 0.041, 0x171a23, 0, 28);
    tube(x(0.193), x(0.201), r * 0.781, r * 0.746, outer, 8, 28);
    tube(x(0.201), x(0.207), r * 0.695, r * 0.699, dark, 0, 28);
    tube(x(0.209), x(0.215), r * 0.542, r * 0.533, 0x515664, 0, 18);
    box(s * 0.219, 0, 0.164, 0.024, 0.269, 0.091, 0xf53b28);
    const count = [6, 5, 9, 5, 10, 6, 8, 7][i];
    for (let j = 0; j < count; j++) {
      let q = (j * TAU) / count;
      let p = (d, a) => [s * 0.242, d * cos(a + q), d * sin(a + q)];
      face(p(0.035, -0.28), p(0.035, 0.32), p(r * 0.74, 0.223), p(r * 0.74, 0.064), outer, 8);
      if (count < 7)
        face(p(0.091, -0.085), p(0.12, 0.025), p(r * 0.7, -0.09), p(r * 0.7, -0.167), outer, 8);
    }
    tube(x(0.236), x(0.252), 0.09, 0.073, dark, 2, 10);
    tube(x(0.252), x(0.264), 0.049, 0.049, outer, 8, 9);
  }
  return upload();
}
function needCar(i) {
  if (!models[i] || parts[i] !== bodyColor(i)) {
    release(models[i]);
    models[i] = buildCar(i);
    parts[i] = bodyColor(i);
  }
  if (!tyres[i]) tyres[i] = buildWheel(i);
  if (!shadow) {
    for (let j = 0; j < 26; j++) {
      let p = (a) => [1.313 * cos(a), 0.015, 2.526 * sin(a)];
      tri([0, 0.015, 0], p((TAU * j) / 26), p((TAU * (j + 1)) / 26), 0x090c1a, 1);
    }
    shadow = upload();
  }
}
function transformPoint(center, m, x, y, z) {
  return center.map((n, i) => n + m[i] * x + m[i + 3] * y + m[i + 6] * z);
}
function drawCar(i, center, yaw, pitch, spin, turn, alpha = 1, roll = 0) {
  needCar(i);
  let m = axes(yaw, pitch, roll),
    [len, b, , , , , , , , q, r] = shapes[i];
  show(models[i], center, m, alpha);
  for (let s of [-1, 1])
    for (let d of [-1, 1]) {
      let p = transformPoint(center, m, s * (b - 0.157), r, d * q);
      show(tyres[i], p, axes(yaw + (d === 1 ? turn * 0.34 : 0), pitch + spin, 0), alpha);
    }
}
function platform() {
  if (platter) return;
  tube([0, -0.35, 0], [0, -0.024, 0], 5.3, 5.3, 0x343554, 2, 96);
  for (let j = 0; j < 160; j++) {
    let a = (j / 160) * TAU,
      b = a + TAU / 160,
      p = (s, r) => [cos(s) * r, -0.018, sin(s) * r];
    for (let r of [3.08, 3.26, 4.93]) {
      let w = r === 3.26 ? 0.075 : 0.019;
      face(p(a, r), p(a, r + w), p(b, r + w), p(b, r), j % 20 < 3 ? 0xff4863 : 0x62ebff, 1);
    }
  }
  platter = upload();
}
