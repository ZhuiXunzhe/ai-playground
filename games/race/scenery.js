let chunks = [],
  worldTrack = -1,
  hills,
  fxMesh,
  streetSigns = [];
function vecAt(p, x = 0, y = 0, z = 0) {
  return [
    p.x + cos(p.yaw) * x + sin(p.yaw) * z,
    p.y + y + p.slope * z,
    p.z - sin(p.yaw) * x + cos(p.yaw) * z,
  ];
}
function atD(d, x, y) {
  let p = point(d, x);
  return [p.x, p.y + y, p.z];
}
function strip(a, b, x, X, y, Y, col, k = 0) {
  face(vecAt(a, x, y), vecAt(b, x, y), vecAt(b, X, Y), vecAt(a, X, Y), col, k);
}
function stripD(d, e, x, X, y, Y, col, k = 0) {
  face(atD(d, x, y), atD(e, x, Y), atD(e, X, Y), atD(d, X, y), col, k);
}
function block(p, x, y, z, w, h, d, col, k = 0) {
  box(...vecAt(p, x, y, z), w, h, d, col, k, p.yaw);
}
function lantern(p, x, y, z, r, col) {
  let a = vecAt(p, x, y, z);
  tube([a[0], a[1] - r, a[2]], [a[0], a[1] + r, a[2]], r * 0.82, r * 0.82, col, 1, 8);
}
function bloom(p, x, y, z, r, col) {
  let a = vecAt(p, x, y, z);
  let pt = (j, q) => [a[0] + cos((j * TAU) / 6) * q * r, a[1], a[2] + sin((j * TAU) / 6) * q * r];
  for (let j = 0; j < 6; j++) {
    let u = pt(j, 1),
      v = pt(j + 1, 1);
    tri(u, v, [a[0] + r * 0.26, a[1] + r * 0.79, a[2]], col);
    tri(u, v, [a[0], a[1] - r * 0.62, a[2]], col);
  }
}
function tree(p, s, h) {
  let x = (half + 2.6 + rand() * 2.7) * s;
  let a = (dx, y, z) => vecAt(p, x + dx, y, z);
  if (track === 3) {
    tube(a(0, -1, 0), a(0, h, 0), 0.32, 0.11, 0x4f3453, 0, 5, false);
    for (let j = 0; j < 3; j++) {
      let w = h * (0.301 - j * 0.049),
        y = h * (0.14 + j * 0.223);
      tube(a(0, y, 0), a(0, y + h * 0.49, 0), w, 0, 0x194663, 0, 7, false);
      tube(a(0, y + 0.48, 0), a(0, y + h * 0.5, 0), w * 0.967, 0, 0xc1ecff, 0, 7, false);
    }
  } else if (track === 1) {
    let lean = rand() * 2 - 1;
    for (let j = 0; j < 5; j++)
      tube(
        a(lean * (j / 5) ** 2, (j * h) / 5 - 0.15, 0),
        a(lean * ((j + 1) / 5) ** 2, ((j + 1) * h) / 5, 0),
        0.285 - 0.024 * j,
        0.27 - 0.024 * j,
        0x885534,
        0,
        6,
        false,
      );
    for (let j = 0; j < 12; j++) {
      let q = j * 2.399,
        l = h * (0.45 + rand() * 0.23),
        v = rand() * 1.4;
      let f = (u, w) =>
        a(
          lean + cos(q) * u * l - sin(q) * w,
          h + sin(PI * u) * l * 0.31 - u * v - abs(w) * 0.34,
          sin(q) * u * l + cos(q) * w,
        );
      for (let k of [-1, 1]) {
        let col = [0x1b9965, 0x67c950, 0x8fdb5d, 0x199060][j % 4];
        face(f(0, 0), f(0.42, 0.83 * k), f(0.72, 0.64 * k), f(1, 0), col);
        tri(f(0.42, 0.83 * k), f(0.79, 0.62 * k), f(0.55, 0), col);
      }
    }
  } else if (track === 2) {
    tube(a(0, -0.5, 0), a(0, h * 0.77, 0), 0.48, 0.34, 0x428471, 0, 8);
    for (let j of [-1, 1]) {
      let y = h * (j < 0 ? 0.47 : 0.31);
      beam(a(0, y, 0), a(j * 1.17, y + 0.26, 0), 0.41, 0x326954);
      tube(a(j * 1.17, y, 0), a(j * 1.17, y + h * 0.26, 0), 0.26, 0.23, 0x479479, 0, 7);
    }
  } else {
    tube(a(0, -0.4, 0), a(0, h * 0.83, 0), 0.42, 0.153, 0x552638, 0, 6, false);
    for (let j = 0; j < 11; j++) {
      let dx = 2.52 * cos(j * 2.4),
        z = 2.3 * sin(j * 2.4),
        y = h * (0.58 + rand() * 0.33);
      beam(a(0, h * 0.42, 0), a(dx, y, z), 0.22, 0x633d45);
      bloom(p, x + dx, y, z, 1.61 + rand() * 0.93, [0xffb9d6, 0xe95895, 0xff89ad, 0xffd7e6][j % 4]);
    }
  }
}
function landmark(p, s, i) {
  let x = s * (half + 10 + rand() * 8),
    v = (a, b, c) => vecAt(p, x + a, b, c);
  if (track === 0) {
    let h = 15 + rand() ** 2 * 85,
      w = 8 + rand() * 11,
      d = 8 + rand() * 16;
    let col = [0x282a55, 0x182844, 0x302653, 0x263b68][i % 4];
    block(p, x, h * 0.5 - 4, 0, w, h + 8, d, col, 5);
    block(p, x, h + 1, 0, w * 0.65, 2.04, d * 0.68, col);
    block(p, x, h - 0.7, 0, w + 0.1, 0.47, d + 0.16, i % 2 ? 0xff4376 : 0x78eeff, 1);
    block(p, x - s * w * 0.51, h * 0.48, -d * 0.484, 0.15, h * 0.92, 0.41, i % 2 ? 0x6785ff : 0xe63494, 1);
    if (i % 2 === 0) {
      beam(v(0, h, 0), v(0, h + 9, 0), 0.19, steel);
      lantern(p, x, h + 9, 0, 0.28, 0xff3366);
    }
  } else if (track === 1) {
    if (s > 0) {
      let h = 9 + rand() * 12;
      block(p, x, h / 2 - 2, 0, 11, h + 4, 11, i % 2 ? 0xfdf1d4 : 0xf9f7ff);
      block(p, x, h, 0, 11.5, 0.54, 11.5, 0x0098bd);
      for (let k = 0; k < (h - 3) / 3; k++)
        for (let j = -1; j <= 1; j++) {
          block(p, x - 5.56, 2.2 + k * 3, j * 3, 0.21, 1.68, 1.08, 0x1574ab);
          block(p, x + j * 3, 2.2 + k * 3, -5.6, 1.36, 1.76, 0.24, 0x15689f);
          block(p, x + j * 3, 3.22 + k * 3, -5.92, 1.93, 0.14, 0.92, i % 3 ? 0x2b9dfc : 0xe86b54, 1);
          block(p, x + j * 3, 1.28 + k * 3, -5.79, 1.69, 0.15, 0.76, 0xffffff);
        }
      block(p, x, 1.7, -5.97, 2.3, 3.4, 0.98, 0x0062ac);
      if (i % 2 === 0) {
        tube(v(0, h, 0), v(0, h + 3.35, 0), 3.8, 1.7, 0x1370c1, 0, 14);
        tube(v(0, h + 3.35, 0), v(0, h + 3.9, 0), 1.8, 0.1, 0x1fa8ed, 0, 14);
      }
    } else {
      const base = -p.y - 6;
      tube(v(0, base, 0), v(0, base + 0.94, 0), 2.2, 3.87, 0xf3fbff, 0, 6);
      beam(v(0, base, 0), v(0, base + 15, 0), 0.124, white);
      tri(v(0, base + 2, 0), v(-4, base + 2, -4), v(0, base + 14, 0), 0xff673c, 1);
      tri(v(0.2, base + 2, 0), v(3.1, base + 2, 4), v(0.2, base + 11, 0), 0xffffed, 1);
    }
  } else if (track === 2) {
    let h = 8 + rand() * 29,
      w = 6 + rand() * 5;
    for (let j = 0; j < 6; j++) {
      let u = (j / 6) * h,
        x0 = w * (1 - 0.066 * j);
      tube(
        v(0, u - (j === 0 ? 8 : 0), 0),
        v(0, u + h / 6 + 0.07, 0),
        x0,
        x0 * (j % 2 ? 0.81 : 1),
        [0x953f43, 0xc0593b, 0xed9151, 0xb24c36, 0xea7447, 0xffb464][j],
        9,
        9,
      );
    }
  } else if (track === 3) {
    for (let j = 0; j < 6; j++) {
      let y = 3 + rand() * 15;
      tube(
        v(j - 3, -6, j * 2 - 6),
        v(j * 1.8 - 4, y, j * 2 - 6),
        4,
        rand() * 1.62,
        [0x68c8e0, 0xa8edff, 0x9ab7ed][j % 3],
        0,
        5,
      );
    }
  } else {
    block(p, x, 2.2, 0, 9, 9, 11, 0x713444);
    for (let j = 0; j < 3; j++) {
      let h = 5 + j * 4;
      block(p, x, h + 1.4, 0, 8 - j, 3, 8 - j, 0xffce87, 1);
      for (let l = -3; l <= 3; l++)
        block(p, x + l * (1 - j * 0.12), h + 1.46, -4 + j * 0.5, 0.187, 3, 0.22, 0xa73139);
      for (let k of [-1, 1]) block(p, x + k * (4 - j * 0.5), h + 1.4, 0, 0.65, 3, 8.1, 0xb72739);
      tube(v(0, h + 2.86, 0), v(0, h + 5.85, 0), 9 - j, 3 - j * 0.68, 0x283358, 0, 4, true);
    }
  }
}
function gate(p, finish, special = false) {
  let a = (x, y, z = 0) => vecAt(p, x, y, z),
    col = finish ? 0x61ffed : route.accent;
  for (let s of [-1, 1]) {
    let X = s * (half + 0.65);
    block(p, X, 4.7, 0, 1.27, 10.9, 1.67, 0x1d2337);
    block(p, X, 4.7, -0.866, 0.283, 9.8, 0.12, col, 1);
    beam(a(X, 6.5), a(s * (half - 4), 10.13), 0.54, 0x36384b);
  }
  block(p, 0, 10, 0, half * 2 + 3, 2.56, 1.73, 0x161a34);
  for (let y of [8.79, 11.21]) block(p, 0, y, -0.96, half * 2 + 3, 0.11, 0.13, col, 1);
  for (let s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      let X = s * (half - 1.5 - i * 1.61);
      for (let k of [-1, 1])
        beam(a(X, 10 + k * 0.73, -1), a(X - s * 0.79, 10, -1), 0.18, i === 3 ? 0xff4c75 : col, 1);
    }
  streetSigns.push({ p: a(0, 10, -1.1), text: finish ? 'N E O N    /    A P E X' : route.en });
}
function bridge(p, i) {
  let a = (x, y, z) => vecAt(p, x, y, z);
  for (let s of [-1, 1]) {
    let x = s * (half + 1);
    if (track === 4) {
      block(p, x, 5, 0, 1.43, 11, 1.42, 0xe12b28);
      block(p, x, 1, 0, 1.62, 2, 1.57, dark);
      block(p, 0, 8.9, 0, 2 * half + 6, 0.61, 1, 0xda302d);
      block(p, 0, 10.44, 0, 2 * half + 8, 1.16, 1.38, 0xc63239);
      block(p, 0, 11.2, 0, 2 * half + 10, 0.59, 1.88, 0x2a2035);
      lantern(p, x * 0.73, 7.59, 0, 0.615, 0xff8627);
    } else {
      let col = track === 0 ? 0x553eb7 : 0xe8f5ff;
      beam(a(x, -3, 0), a(x * 0.58, 27, 0), 1.31, col);
      for (let j = 0; j < 6; j++) {
        let z = (j + 1) * 6;
        for (let q of [-1, 1]) beam(a(x * 0.59, 26 - j * 2.3, 0), a(x, 0, q * z), 0.092, route.accent, 1);
      }
      if (s === 1) block(p, 0, 26, 0, half * 1.36, 1.37, 1.32, col);
    }
  }
}
function balloon(p, x, y, col) {
  let a = (dx, h, z) => vecAt(p, x + dx, y + h, z);
  for (let j = 0; j < 14; j++) {
    let u = (k, h, r) => a(r * cos((k * TAU) / 14), h, r * sin((k * TAU) / 14)),
      q = j % 2 ? col : 0xffebba;
    let rings = [
      [0, 1.3],
      [7, 5.82],
      [10, 6.15],
      [13, 4.63],
      [15, 0.07],
    ];
    for (let i = 1; i < rings.length; i++) {
      let A = rings[i - 1],
        B = rings[i];
      face(u(j, ...A), u(j + 1, ...A), u(j + 1, ...B), u(j, ...B), q);
    }
  }
  block(p, x, y - 2.12, 0, 2, 1.61, 2, 0x83412c);
  beam(a(0, 0, 0), a(0, -2, 0), 0.31, 0xff9f45, 1);
}
function buildTrack() {
  chunks.forEach((ch) => {
    release(ch.mesh);
    release(ch.shades);
  });
  chunks = [];
  streetSigns = [];
  release(hills);
  worldTrack = track;
  seed = 92 + track;
  let ground = [0x273054, 0xf7cb83, 0xe29553, 0xe7f8ff, 0x64985d][track],
    asphalt = [0x222137, 0x444f65, 0x514450, 0x42516b, 0x473c56][track];
  let edge = [pink, 0x149ece, 0xf95313, 0x336cd8, 0xe75265][track];
  for (let j = 0; j < N; j += 24) {
    for (let i = j; i < min(N, j + 24); i++) {
      let p = node(i),
        b = node(i + 1),
        u = i / N,
        tunnel =
          (track === 0 && ((u > 0.3 && u < 0.385) || (u > 0.73 && u < 0.802))) ||
          (track === 3 && u > 0.49 && u < 0.579);
      strip(p, b, -half, half, 0, 0, tunnel ? 0x17172c : asphalt, 4);
      for (let s of [-1, 1]) {
        let m = half * s;
        let stripe = (x, X, y, Y, col, k = 0) => strip(p, b, x * s, X * s, y, Y, col, k);
        stripe(0.08, 0.18, 0.013, 0.013, track === 0 ? 0xbb8de3 : 0xffd367, 1);
        if (i % 4 === 0) stripe(half * 0.485, half * 0.485 + 0.19, 0.014, 0.014, 0xf5fbfe, 1);
        stripe(half - 1.41, half - 1.23, 0.015, 0.015, white, 1);
        stripe(half - 1.12, half, 0.02, 0.066, i % 4 < 2 ? edge : 0xffffff, 1);
        stripe(half, half + 0.04, 0.055, 1.18, tunnel ? 0x394569 : i % 12 < 6 ? 0x21335d : edge, 1);
        stripe(half, half + 0.54, 1.18, 1.18, white, 1);
        stripe(half - 0.025, half - 0.025, 0.21, 0.29, route.accent, 1);
        stripe(half - 0.025, half - 0.025, 0.98, 1.083, white, 1);
        let outer = (track === 1 && s < 0) || (track === 0 && !tunnel && u < 0.25);
        if (!outer) {
          stripe(half, half + 9, -0.05, -0.31, ground);
          stripe(half + 9, half + 35, -0.31, track === 3 ? 6 : -2.4, ground);
        }
        if (tunnel) {
          stripe(half + 1, half + 1, -0.05, 8.5, 0x171832);
          stripe(half + 1, half * 0.68, 8.5, 12.1, 0x232749);
          stripe(half * 0.68, 0, 12.1, 12.1, 0x101229);
          stripe(half + 0.84, half + 0.84, 3.27, 3.61, route.accent, 1);
          if (i % 4 === 0) {
            let a = vecAt(p, s * half, 1.2),
              b = vecAt(p, s * half, 8.28),
              d = vecAt(p, m * 0.673, 11.92);
            beam(a, b, 0.17, route.accent, 1);
            beam(b, d, 0.17, route.accent, 1);
            beam(d, vecAt(p, 0, 11.92), 0.17, route.accent, 1);
          }
        } else {
          if (i % 9 === 0) {
            let x = half * s + s * 0.85;
            if (track === 4) {
              block(p, x, 2.05, 0, 0.22, 5, 0.23, 0x442437);
              lantern(p, x, 4.23, 0, 0.61, 0xff9334);
            } else {
              beam(vecAt(p, x, -0.6), vecAt(p, x, 7.25), 0.14, steel);
              beam(vecAt(p, x, 7.25), vecAt(p, x - s * 3, 7.92), 0.14, steel);
              block(p, x - s * 3, 7.86, 0, 2.3, 0.16, 0.57, 0xfff4c7, 1);
            }
          }
          if (i % 6 === 1 && track !== 0 && (!outer || i % 12 === 1) && i > 12) tree(p, s, 5 + rand() * 5);
          if (i % 8 === 2 && track === 0 && (!outer || (s === 1 && i % 16 === 2)))
            landmark(p, s, (i / 8) | 0);
          if (i % 12 === 4 && track > 0 && i > 12 && abs(p.k) < 0.014 && (!outer || i % 36 === 4))
            landmark(p, s, (i / 12) | 0);
          if (i % 17 === 0 && track !== 4) {
            let x = s * (half + 0.91);
            block(p, x, 3.75, 0, 1.46, 6.83, 0.15, i % 2 ? edge : 0x1a2145, 1);
            for (let k = 0; k < 3; k++) {
              let y = 3.1 + k * 0.71;
              beam(vecAt(p, x - 0.57, y, -0.12), vecAt(p, x + 0.57, y + 0.46, -0.12), 0.137, white, 1);
            }
          }
        }
        if (i % 5 === 0 && s * p.k < -0.0058) {
          let a = (x, y) => vecAt(p, m + x, y, -0.19);
          block(p, m, 2.49, 0, 3.31, 2.23, 0.35, 0x15162e);
          for (let g of [-0.7, 0.7])
            for (let k of [-1, 1])
              beam(a(g + s * 0.413, 2.49 + k * 0.82), a(g - s * 0.45, 2.49), 0.222, gold, 1);
        }
      }
      if ((i === 4 || i === 8 || i === 12) && track !== 4) stands(p, track === 1 ? -1 : 1);
      if (i === 0 || i === floor(N * 0.54)) gate(p, i === 0);
      if (!tunnel && (((track === 0 || track === 1) && i % 146 === 38) || (track === 4 && i % 40 === 8)))
        bridge(p, i);
      if (i % 145 === 20 && track !== 0)
        balloon(
          p,
          (i % 2 ? 1 : -1) * (30 + rand() * 52),
          23 + rand() * 42,
          [pink, 0xff5533, 0xffd52d, cyan][i % 4],
        );
      if (i === 0)
        for (let f = -12; f < 12; f++)
          for (let q = 0; q < 2; q++)
            stripD(q, q + 1, f, f + 1, 0.037, 0.037, (f + q) % 2 ? white : dark, 1);
    }
    let mesh = upload();
    for (let i = j; i < min(N, j + 24); i++) roadShadow(node(i), i % 3 === 0 ? -1 : 1, i);
    chunks.push({ mesh, shades: upload(), pos: vector(node(j + 12)) });
  }
  // 赛道设施的可见几何与物理检测公用同一位置、宽度和长度。
  for (let pad of pads) {
    let { d, x, width: width, len } = pad,
      r = width / 2;
    for (let k = 0; k < 11; k++) {
      let q = d + k * 2;
      stripD(q, q + 2, x - r, x + r, 0.039, 0.039, 0x0450db, 1);
      for (let s of [-1, 1]) stripD(q, q + 2, x + s * (r - 0.33), x + s * r, 0.05, 0.05, 0x66ffff, 1);
    }
    for (let j = 0; j < 5; j++)
      for (let s of [-1, 1]) {
        let q = d + 4.08 * j + 0.5;
        face(
          atD(q, x + s * (r - 0.51), 0.083),
          atD(q + 1.64, x, 0.083),
          atD(q + 3.02, x, 0.083),
          atD(q + 1.38, x + s * (r - 0.51), 0.083),
          0x8effff,
          7,
        );
      }
  }
  for (let { d, x, len, width } of ramps) {
    let r = width / 2;
    for (let k = 0; k < 10; k++) {
      let q = d + (k * len) / 10,
        y = 0.044 + k * 0.165;
      stripD(q, q + len / 10, x - r, x + r, y, y + 0.165, 0x27243c);
      for (let s of [-1, 1]) {
        stripD(q, q + len / 10, x + s * (r - 0.47), x + s * r, y + 0.03, y + 0.195, 0xffb82e, 1);
        face(
          atD(q, x + s * r, 0),
          atD(q + len / 10, x + s * r, 0),
          atD(q + len / 10, x + s * r, y + 0.165),
          atD(q, x + s * r, y),
          0xff8133,
          1,
        );
        if (k % 2 === 0)
          face(
            atD(q, x + s * (r - 0.5), y + 0.055),
            atD(q + 1.3, x, y + 0.18),
            atD(q + 2.52, x, y + 0.3),
            atD(q + 1.22, x + s * (r - 0.5), y + 0.171),
            gold,
            1,
          );
      }
    }
  }
  chunks.push({ mesh: upload(), pos: null });
  face(
    [-2000, -6, -2000],
    [-2000, -6, 2600],
    [3000, -6, 2600],
    [3000, -6, -2000],
    track === 1 ? 0x0bb2ca : track === 0 ? 0x18235a : ground,
    track < 2 ? 6 : 0,
  );
  hills = upload();
}
let garageAngle = 0,
  spinRef = 0;
function environment() {
  for (let ch of chunks) {
    if (ch.pos) {
      let v = sub(ch.pos, eye);
      if (dot(v, v) > 510 * 510 || v[0] * basis[6] + v[1] * basis[7] + v[2] * basis[8] < -104) continue;
    }
    show(ch.mesh);
    if (ch.shades) show(ch.shades, [0, 0, 0], identity, 0.24);
  }
  show(hills);
}
function showroom() {
  let yaw = -2.24 + garageAngle + 0.132 * sin(t * 0.57),
    D = 8.29;
  let pos = [-sin(yaw) * D, 2.73, -cos(yaw) * D];
  // 展台借用起跑线附近的实景，置于高处使远景不穿入车身。
  let origin = atD(83, 0, 5.6);
  // 在竖屏里按画布宽度取景，车库的下半屏留给赛道和模式选择。
  let focus = portrait
    ? 2 * Math.atan((max(0.385, 219 / (H - 740)) * H) / 720)
    : everTouch && U < 0.87
      ? 0.75
      : 0.695;
  beginView(
    pos.map((x, i) => x + origin[i]),
    axes(yaw, -0.258),
    focus,
    portrait ? 0 : -0.375,
    portrait ? 1 - (2 * (H - 740) * 0.53) / H : everTouch && U < 0.87 ? 0.16 : 0.082,
    true,
  );
  environment();
  platform();
  show(platter, origin);
  needCar(choice);
  show(shadow, origin, identity, 0.64);
  drawCar(choice, origin, 0, 0, 0, 0.078);
  carLight(choice, origin, identity, false, 0, true);
}
function carLight(model, p, m, brake, jet, preview = false) {
  let [L, B, h] = shapes[model];
  let front = dot([m[6], m[7], m[8]], sub(eye, p)) > 0;
  for (let s of [-1, 1]) {
    let q = proj(
      transformPoint(
        p,
        m,
        s * B * 0.625,
        h - (front ? 0.235 : 0.17),
        front ? L / 2 + 0.065 : -L / 2 - 0.128,
      ),
    );
    if (!q || q[2] < 2 || q[2] > 78) continue;
    let l = H / (2 * fy * q[2]);
    c.save();
    c.globalCompositeOperation = 'lighter';
    glow(
      q[0],
      q[1],
      l * (front ? 0.63 : brake ? 0.94 : 0.54),
      front ? '#adfaff' : '#ff1f42',
      brake ? 0.87 : 0.59,
    );
    if (jet && !front) {
      let x = s * B * 0.69 * (model === 5 ? 0.62 : 1),
        a = proj(transformPoint(p, m, x, 0.318, -L / 2 - 0.18)),
        b = proj(transformPoint(p, m, x, 0.316, -L / 2 - jet * (1.12 + 0.25 * sin(57 * t + s))));
      if (a && b) {
        glow(a[0], a[1], l * 0.84, '#137aff', 0.87);
        for (let [r, f, col] of [
          [0.16, 1, '#147affb4'],
          [0.1, 0.845, '#3beeff'],
          [0.058, 0.56, white],
        ])
          poly(
            [
              [a[0] - l * r, a[1]],
              [a[0] + l * r, a[1]],
              [mix(a[0], b[0], f), mix(a[1], b[1], f)],
            ],
            col,
          );
      }
    }
    c.restore();
  }
}
function raceView() {
  let p = player,
    u = point(p.d, p.x),
    v = p.v / 90,
    back = [8.65, 11.68, 6.92][cameraMode] + cam * 0.82,
    up = [3.22, 5.4, 1.94][cameraMode] + cam * 0.39;
  let sum = point(p.d + 11),
    heading = u.yaw + angle(sum.yaw - u.yaw) * 0.26 + 0.025 * steer;
  let e = vecAt(u, -p.x * 0.099, up + air * 0.52, -back);
  e[1] = max(e[1], point(p.d - back).y + 1.4);
  e[0] += shake * 0.088 * sin(t * 79);
  e[1] += shake * 0.062 * cos(t * 88);
  beginView(
    e,
    axes(
      heading,
      Math.atan(u.slope) - [0.08, 0.142, 0.049][cameraMode] - (0.017 * air) / 5,
      -steer * v * (drifting ? 0.045 : 0.018),
    ),
    portrait
      ? 2 * Math.atan(max(0.76, ((0.493 + cam * 0.091 + v * 0.019) * H) / W))
      : 1.04 + cam * 0.18 + v * 0.045,
    0,
    portrait ? 0.09 : 0.101,
  );
  environment();
  drawPickups();
  for (let a of streetSigns) {
    let q = proj(a.p);
    if (q && q[2] < 147 && q[2] > 3)
      text(a.text, q[0], q[1], (H * 0.66) / (fy * q[2]), white, 'center', 900, true);
  }
  for (let a of bots) {
    if (a.finish) continue;
    let q = point(a.d, a.x),
      o = vector(q),
      pr = proj(o);
    if (!pr || pr[2] > 193 || pr[0] < -160 || pr[0] > W + 160) continue;
    let r = Math.atan(q.slope);
    needCar(a.model);
    show(shadow, o, axes(q.yaw, r), 0.63);
    o[1] += (a.air || rampLift(a.d, a.x)) + 0.035;
    drawCar(a.model, o, q.yaw + a.lean, r + (a.air ? a.vy * 0.011 : 0), a.d * 2.47, a.lean);
    if (pr[2] < 54 && pr[2] > 10) {
      let top = proj([o[0], o[1] + 2.29, o[2]]);
      if (top) {
        panel(top[0] - 33, top[1] - 14, 66, 27, '#0a122999', null, 4);
        text(a.name, top[0], top[1], 15, white, 'center');
      }
    }
    carLight(a.model, o, axes(q.yaw + a.lean, r), false, a.nitro > 0 ? 1.1 : 0);
  }
  let pos = vector(u),
    yaw = u.yaw + p.yaw,
    pitch = Math.atan(u.slope),
    lift = air || rampLift(p.d, p.x);
  for (let i = 1; i < skid.length; i++) {
    let a = skid[i - 1],
      b = skid[i];
    if (b.d - a.d > 3 || a.d < p.d - 20) continue;
    for (let s of [-1, 1]) {
      let aX = a.x - 1.36 * a.yaw + 0.82 * s,
        bX = b.x - 1.36 * b.yaw + 0.82 * s;
      face(
        atD(a.d - 1.52, aX - 0.14, 0.024),
        atD(a.d - 1.52, aX + 0.14, 0.024),
        atD(b.d - 1.52, bX + 0.14, 0.024),
        atD(b.d - 1.52, bX - 0.14, 0.024),
        0x090916,
        1,
      );
    }
  }
  if (verts.length) {
    fxMesh = upload(fxMesh);
    show(fxMesh);
  }
  needCar(choice);
  pos[1] += 0.023;
  show(shadow, pos, axes(yaw, pitch), 0.74 - 0.068 * lift);
  pos[1] += lift;
  pitch += jumpPitch + (lift > 0 && !air ? 0.092 : 0);
  drawCar(choice, pos, yaw, pitch, p.d * 2.47, steer, 1, -steer * 0.03);
  if (trial && ghost.length) {
    let f = time * 10,
      g = ghost[floor(f)],
      b = ghost[floor(f) + 1];
    if (g && b) {
      let a = g.map((x, i) => mix(x, b[i], f % 1)),
        q = point(a[0] / 10, a[1] / 100);
      q.y += a[3] / 100 + 0.048;
      if (abs(p.d - a[0] / 10) > 0.9)
        drawCar(choice, vector(q), q.yaw + a[2] / 100, Math.atan(q.slope), q.z * 2.5, 0, 0.18);
    }
  }
  let m = axes(yaw, pitch);
  carLight(choice, pos, m, down('brake'), boosting ? 2 : zoneTime > 0 ? 1.54 : miniTurbo > 0 ? 1.19 : 0);
  if (shield > 0) {
    let v = proj([pos[0], pos[1] + 0.65, pos[2]]);
    if (v) {
      let r = (H / (fy * v[2])) * 1.246;
      c.beginPath();
      c.arc(v[0], v[1], r, 0, TAU);
      c.fillStyle = '#23fcb725';
      c.fill();
      c.strokeStyle = '#43ffd7ac';
      c.lineWidth = 3;
      c.stroke();
    }
  }
  if ((drifting && !air) || collision > 0.34)
    for (let s of [-1, 1]) {
      let q = proj(transformPoint(pos, m, 0.91 * s, 0.19, -1.63));
      if (!q) continue;
      for (let i = 0; i < 14; i++) {
        let n = mod(time * 2.39 + i * 0.131, 1),
          x = q[0] + s * H * (n * 0.22) - steer * n * H * 0.22,
          y = q[1] + n * H * 0.207 + sin(i * 87) * H * 0.026;
        if (collision > 0.34) line(x, y, x + H * 0.044 * s, y + H * 0.052, gold, 3);
        else glow(x, y, (0.041 + n * 0.109) * H, '#c8dffe', 0.56 * (1 - n));
      }
    }
  let l = cam + 0.43 * clamp((v - 0.52) * 2);
  if (l > 0.05) {
    c.save();
    c.globalAlpha = clamp(l);
    for (let i = 0; i < 63; i++) {
      let a = i * 8.63,
        n = mod(time * (2 + cam) + i * 0.237, 1),
        r = 0.338 + n * 0.34,
        b = r + 0.19 * l * n;
      line(
        W * (0.5 + cos(a) * r),
        H * (0.4 + sin(a) * r),
        W * (0.5 + cos(a) * b),
        H * (0.4 + sin(a) * b),
        i % 3 ? '#91dcff80' : '#ffffffce',
        0.6 + n * 2.6,
      );
    }
    c.restore();
  }
  if (cam > 0.03) {
    c.save();
    c.globalAlpha = 0.57 * cam;
    for (let s of [-1, 1]) {
      let x = s < 0 ? 0 : W,
        g = c.createLinearGradient(x, 0, x - s * W * 0.18, 0);
      g.addColorStop(0, '#16cdff');
      g.addColorStop(1, '#007dff00');
      rect(x, 0, -s * W * 0.18, H, g);
    }
    c.restore();
  }
  if (flash > 0) {
    c.save();
    c.globalAlpha = flash;
    rect(0, 0, W, H, pink);
    c.restore();
  }
  if (track === 3 || track === 4)
    for (let i = 0; i < 55; i++) {
      let x = mod(i * 913 + t * 57, W),
        y = mod(i * 187 + time * (81 + i * 5), H);
      ellipse(x, y, 1 + (i % 4), 1.3, track === 4 ? '#ffb9edd6' : '#ffffffb3');
    }
}
// 起跑区看台和车队色块给发车提供尺度参照，远处不生成多余细节。
function stands(p, s) {
  let x = s * (half + 1.3);
  for (let j = 0; j < 6; j++) {
    let X = x + s * (1.8 + j * 1.21),
      Y = 1 + j * 0.71;
    block(p, X, Y * 0.5, 0, 1.35, Y + 1.8, 13, 0x2c3854);
    for (let k = 0; k < 12; k++) {
      let h = 0.65 + rand() * 0.3;
      block(
        p,
        X,
        Y + 1,
        k - 5.6,
        0.57,
        h,
        0.69,
        [0xff404e, 0x04cbef, 0xffdd52, 0xe975ff, 0xfdffff][floor(rand() * 5)],
        1,
      );
      block(p, X, Y + 1 + h * 0.5 + 0.15, k - 5.6, 0.36, 0.31, 0.36, 0xffc197);
    }
  }
  for (let j of [-6, 6]) block(p, x + s * 8, 4.7, j, 0.23, 10, 0.22, dark);
  block(p, x + s * 5.1, 9, 0, 9, 0.26, 13, 0x1f335b);
  block(p, x + s * 0.55, 9, 0, 0.32, 0.41, 13, route.accent, 1);
}
function roadShadow(p, s, i) {
  let x = half * s;
  if (i % 9 === 0) {
    let pt = (j, z) => vecAt(p, j, 0.025, z);
    face(pt(x, 0), pt(x + 0.35, 0.1), pt(x - 6.9 * s, 3.9), pt(x - 7.25 * s, 3.9), 0x0c1630, 1);
    face(
      pt(x - 7.1 * s, 3.8),
      pt(x - 7.2 * s, 4.23),
      pt(x - 10 * s, 4.23),
      pt(x - 10 * s, 3.8),
      0x0c1630,
      1,
    );
  }
  if ((track === 4 || track === 3 || track === 1) && i % 6 === 1) {
    for (let j = 0; j < 8; j++) {
      let X = x - s * (4 + rand() * 3),
        z = rand() * 3,
        v = 2 + rand() * 2;
      tri(
        vecAt(p, x, 0.028, 0.22),
        vecAt(p, X, 0.028, z),
        vecAt(p, X + s * v, 0.028, z - 1.8),
        0x112448,
        1,
      );
    }
  }
}
