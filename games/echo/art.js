const tau = Math.PI * 2,
  { sin, cos, abs, min, max, round, floor, pow } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  mix = (a, b, k) => a + (b - a) * k;
function seeded(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
let C,
  sky,
  W,
  H,
  D,
  scale,
  ox,
  oy,
  theme = 0,
  time = 0;
const worlds = [
  [
    '#33447f',
    '#9c93d7',
    '#ffb6a1',
    '#ffe3af',
    '#635a9a',
    '#9ef9af',
    '#62d5af',
    '#499198',
    '#1b4068',
    '#367186',
    '#2e5d81',
    '#087c70',
    '#56efbb',
    '#abe897',
  ],
  [
    '#192956',
    '#485ab6',
    '#a990ed',
    '#feb5b7',
    '#3c458e',
    '#c0dcfa',
    '#7492dc',
    '#7168b6',
    '#2a285f',
    '#52558f',
    '#363974',
    '#6050b0',
    '#b5a0fc',
    '#fcaff5',
  ],
  [
    '#0e4466',
    '#45aea5',
    '#ffbc99',
    '#ffe6bd',
    '#476581',
    '#ffdd94',
    '#ffa778',
    '#ba7574',
    '#443564',
    '#944e68',
    '#804569',
    '#ac475e',
    '#ff9d7b',
    '#ffe08c',
  ],
];
let colors = worlds[0];
function grad(x, y, u, v, ...s) {
  let g = C.createLinearGradient(x, y, u, v);
  s.forEach((f, i) => g.addColorStop(i / (s.length - 1), f));
  return g;
}
function shine(x, y, r, f, k = 1) {
  let g = C.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, f);
  g.addColorStop(1, f + '00');
  C.save();
  C.globalAlpha *= k;
  C.fillStyle = g;
  C.fillRect(x - r, y - r, r * 2, r * 2);
  C.restore();
}
function paint(f, b, w = 1) {
  if (f) {
    C.fillStyle = f;
    C.fill();
  }
  if (b) {
    C.strokeStyle = b;
    C.lineWidth = w;
    C.stroke();
  }
}
function oval(x, y, rx, ry, f, b, w, t = 0) {
  C.beginPath();
  C.ellipse(x, y, max(0.01, rx), max(0.01, ry), t, 0, tau);
  paint(f, b, w);
}
function rect(x, y, w, h, r, f, b, d) {
  C.beginPath();
  C.roundRect(x, y, w, h, r);
  paint(f, b, d);
}
function line(arr, f, w) {
  C.beginPath();
  C.moveTo(...arr[0]);
  for (let k = 1; k < arr.length; k++) C.lineTo(...arr[k]);
  paint(null, f, w);
}
function poly(arr, f, b, w) {
  C.beginPath();
  C.moveTo(...arr[0]);
  for (let k = 1; k < arr.length; k++) C.lineTo(...arr[k]);
  C.closePath();
  paint(f, b, w);
}
function star(x, y, r, f, n = 4, b = '', d = 1) {
  let a = [];
  for (let i = 0; i < n * 2; i++) {
    let t = (i * Math.PI) / n,
      s = i % 2 ? r * (n === 4 ? 0.33 : 0.54) : r;
    a.push([x + sin(t) * s, y - cos(t) * s]);
  }
  poly(a, f, b, d);
}
function cloud(x, y, s, light) {
  C.save();
  C.translate(x, y);
  C.scale(s, s);
  C.beginPath();
  C.moveTo(-142, 0);
  C.bezierCurveTo(-80, -8, -90, -36, -60, -31);
  C.bezierCurveTo(-34, -105, 15, -77, 24, -48);
  C.bezierCurveTo(72, -65, 67, -28, 81, -23);
  C.quadraticCurveTo(113, -19, 164, 3);
  C.quadraticCurveTo(0, 18, -142, 0);
  paint(grad(0, -62, 0, 5, light + 'db', light + '23'));
  oval(65, 16, 121, 2, light + '46');
  C.restore();
}
function pine(x, y, s, seed = 0, shade = false) {
  let [, , , , , , , , dark, , , leaf, lit, edge] = colors;
  C.save();
  C.translate(x, y);
  C.scale(s, s);
  rect(-4, -26, 8, 29, 2, '#66485f');
  for (let k = 0; k < 4; k++) {
    let l = 31 - k * 4,
      p = -k * 17 - 11;
    C.beginPath();
    C.moveTo(0, p - 55);
    C.quadraticCurveTo(-l * 0.6, p - 21, -l, p - 7);
    C.quadraticCurveTo(-l - 6, p, 0, p + 3);
    C.quadraticCurveTo(l + 6, p, l, p - 7);
    C.quadraticCurveTo(l * 0.5, p - 25, 0, p - 55);
    paint(grad(-l, p - 31, l, p, k === 3 ? edge : lit, leaf, dark));
    poly(
      [
        [0, p - 51],
        [4, p - 9],
        [l * 0.94, p - 5],
      ],
      '#05113f20',
    );
    oval(-l * 0.47, p - 18, 2.4, 7, lit + 'bb', null, 0, 0.44);
    if (k % 2) oval(l * 0.42, p - 15, 3, 3, '#ffeb9b');
  }
  C.restore();
}
function floating(x, y, s, k) {
  C.save();
  C.translate(x, y);
  C.scale(s, s);
  let g = grad(0, 0, 0, 109, colors[4], colors[4] + '30');
  poly(
    [
      [-77, 0],
      [79, 0],
      [54, 46],
      [40, 39],
      [18, 87],
      [0, 64],
      [-13, 112],
      [-34, 56],
      [-57, 49],
    ],
    g,
  );
  oval(0, 0, 78, 17, colors[4]);
  for (let i = 0; i < 6; i++) {
    let q = i * 21 - 53,
      h = 18 + 26 * (1 + sin(i * 43 + k));
    poly(
      [
        [q - 14, 0],
        [q, -h],
        [q + 14, 0],
      ],
      colors[4],
    );
  }
  C.fillStyle = grad(0, 0, 0, 196, '#a6ffff', '#8cb8fe00');
  C.fillRect(14, 4, 14, 196);
  C.restore();
}
// 渐变、群山与云层只在换景或视口变化时绘制，降低手机端持续耗电。
function backdrop() {
  let old = C;
  sky = document.createElement('canvas');
  sky.width = round(W * D);
  sky.height = round(H * D);
  C = sky.getContext('2d');
  C.scale(D, D);
  let [a, b, c, d, e] = colors,
    r = seeded(1022),
    s = min(H / 660, W / 520),
    x = W * 0.75,
    y = H * 0.27,
    R = min(W * 0.088, H * 0.123);
  C.fillStyle = grad(0, 0, 0, H, a, b, c, d, b, a);
  C.fillRect(0, 0, W, H);
  shine(x, y, R * 2.7, d, 0.7);
  oval(x, y, R, R, grad(x, y - R, x, y + R, '#fffce4', d + '99'));
  C.strokeStyle = '#ffffff50';
  C.lineWidth = 1;
  for (let i = 0; i < 2; i++)
    oval(x, y, R * (1.16 + i * 0.13), R * (1.16 + i * 0.13), null, '#fffdcc43', 1);
  for (let i = 0; i < 420; i++) {
    let x = W * r(),
      y = H * 0.43 * r();
    star(x, y, r() * 2.1, '#fffefcc4');
  }
  for (let i = 0; i < 15; i++) {
    C.globalAlpha = r() * 0.6 + 0.2;
    cloud(W * r(), H * (0.28 + 0.44 * r()), (0.36 + r() * 0.91) * s, d);
  }
  for (let j = 0; j < 3; j++) {
    C.globalAlpha = 0.17 + j * 0.09;
    C.beginPath();
    C.moveTo(0, H);
    for (let i = 0; i <= 220; i++) {
      let u = i / 220;
      C.lineTo(
        W * u,
        H *
          (0.67 +
            j * 0.113 -
            0.23 * abs(2 * u - 1) +
            0.073 * sin(15 * u + j * 9) +
            0.047 * cos(31 * u + j) +
            0.018 * sin(u * 81) +
            r() * 0.02),
      );
    }
    C.lineTo(W, H);
    paint(grad(0, H * 0.46, 0, H, e, a));
  }
  C.globalAlpha = 0.49;
  floating(W * 0.089, H * 0.27, s * 0.83, 4);
  floating(W * 0.92, H * 0.49, s * 0.62, 7);
  for (let i = 0; i < 19; i++) {
    C.globalAlpha = r() * 0.52 + 0.21;
    cloud(W * r(), H * (0.76 + 0.19 * r()), (0.56 + r() * 1.19) * s, '#ffe5fa');
  }
  C.globalAlpha = 1;
  C.fillStyle = grad(0, H * 0.55, 0, H, '#34346400', '#16244cab');
  C.fillRect(0, H * 0.55, W, H * 0.45);
  C = old;
}
function xy(p) {
  return [((p % L.w) - (L.w - 1) * 0.5) * 100, (floor(p / L.w) - (L.h - 1) * 0.5) * 72];
}
function island(i, z) {
  const [, , , , , light, col, side, dark, stone, deep, leaf, lit, edge] = colors;
  let r = seeded(178 * (i + 2));
  let broken = z === 'x' && v.f & L.bits[i],
    bridge = z === 'A',
    open = L.b[v.q[0]] === 'a';
  if (broken) {
    for (let k = 0; k < 6; k++) {
      let x = r() * 74 - 37,
        y = r() * 37 - 9 + sin(time * 1.7 + k) * 2;
      poly(
        [
          [x - 6, y],
          [x + 2, y - 5],
          [x + 7, y + 2],
          [x, y + 10],
        ],
        '#dbfaff96',
      );
    }
    return;
  }
  if (bridge) {
    let ready = open || v.q[L.d] === i;
    for (let k = 0; k < 5; k++) {
      let x = k * 19 - 47,
        y = ready ? -31 : -14 + sin(time * 2 + k) * 4;
      rect(x, y + 8, 17, 61, 4, ready ? '#926bdd' : '#392c72');
      rect(x, y, 17, 61, 4, ready ? '#dfb2ff' : '#7868ad', '#f2ddff85', 1);
    }
    if (!ready) {
      rect(-21, -23, 42, 46, 12, '#492567ce', '#ebb9ff', 1.9);
      C.beginPath();
      C.arc(0, -6, 6, Math.PI, tau);
      paint(null, '#fff3f7', 3.5);
      rect(-10, -6, 20, 14, 4, '#ffefff');
    } else {
      shine(0, 0, 53, '#f89aff', 0.85);
      poly(
        [
          [0, -13],
          [17, 0],
          [0, 13],
          [-17, 0],
        ],
        '#bf62f5',
        '#fff',
        2,
      );
    }
    return;
  }
  let edgeTile =
    i + L.w >= L.b.length || L.b[i + L.w] === '_' || L.b[i + L.w] === 'A' || L.b[i + L.w] === 'x';
  if (edgeTile) {
    let h = 37 + 51 * r();
    poly(
      [
        [-47, 13],
        [-47, 37 + h * 0.39],
        [-26, 37 + h * 0.42],
        [-7, 37 + h],
        [18, 37 + h * 0.45],
        [43, 37 + h * 0.34],
        [47, 18],
      ],
      grad(0, 31, 0, 38 + h, stone, dark),
    );
    poly(
      [
        [-20, 35],
        [-8, 35 + h],
        [17, 36 + h * 0.41],
        [26, 34],
      ],
      deep,
    );
    rect(-49, -18, 98, 89, 14, dark);
    rect(-47, -11, 94, 76, 12, grad(-43, 24, 40, 55, stone, deep));
    rect(-40, 53, 29, 5, 2, '#86d4d745');
  }
  let ice = z === 'x',
    wall = '#*'.includes(z);
  rect(-49, -29, 98, 77, 11, ice ? '#6390d7' : side);
  rect(-49, -35, 98, 74, 12, ice ? '#bbeaff' : wall ? leaf : dark);
  rect(
    -49,
    -36,
    98,
    70,
    12,
    ice
      ? grad(-30, -20, 20, 35, '#a1edff', '#6499fc')
      : wall
        ? grad(0, -35, 0, 28, leaf, side)
        : grad(-20, -33, 16, 36, light, col),
    ice ? '#edffff' : light + 'b5',
    1.65,
  );
  if (ice) {
    line(
      [
        [-37, -29],
        [-11, -9],
        [-21, 1],
        [3, 16],
        [6, 32],
      ],
      '#fff',
      2.6,
    );
    line(
      [
        [-11, -9],
        [11, -11],
        [24, -3],
        [46, -9],
      ],
      '#ecffff',
      2.1,
    );
  }
  if (edgeTile) {
    for (let k = 0; k < 5; k++) {
      let x = -39 + 18 * k,
        y = 36 + 8 * r();
      oval(x, y, 11, 5, leaf);
      oval(x, y - 3, 10, 4, lit);
    }
    if (i % 3 !== 0) {
      let x = -36 + r() * 52;
      C.beginPath();
      C.moveTo(x, 38);
      C.quadraticCurveTo(x + 10, 61, x - 4, 81);
      paint(null, leaf, 2.9);
      for (let j = 0; j < 5; j++)
        oval(
          x + sin(j * 0.77) * 3 + 5 * (j % 2 ? 1 : -1),
          46 + j * 7,
          5.2,
          3,
          j % 2 ? lit : edge,
          null,
          0,
          j % 2 ? -0.6 : 0.55,
        );
    }
  }
  for (let k = 0; k < 9; k++) {
    let x = r() * 80 - 40,
      y = r() * 53 - 27;
    if (!ice) oval(x, y, 1 + r() * 4, 0.8 + r() * 1.67, k % 2 ? '#fffdd457' : '#30597824');
  }
  if (z === '.' || z === 'S') {
    rect(-38, -27, 76, 53, 10, null, '#ebffe762', 1.5);
    for (let k = 0; k < 3; k++) oval(-34 + 5 * k, 24, 1.5, 4, leaf + '91', null, 0, k * 0.5 - 0.5);
    if (i % 3 === 1) star(-34, 19, 4, '#fff5bf', 5);
  }
  if (wall) {
    oval(0, 7, 43, 17, '#18385969');
    if (z === '#') {
      // 下排的树冠不能挡住上排的桥锁或目标。
      let small = playing && i >= L.w && !['#', '*'].includes(L.b[i - L.w]);
      pine(11, 8, (small ? 0.48 : 0.77) + r() * 0.09, i);
      pine(-20, 14, 0.39 + r() * 0.12, i);
    } else
      for (let j = -1; j < 2; j++) {
        let h = j === 0 ? (playing && i >= L.w ? 51 : 72) : 41;
        C.save();
        C.translate(j * 21, 8);
        C.rotate(j * 0.23);
        poly(
          [
            [-14, -h * 0.62],
            [0, -h],
            [14, -h * 0.62],
            [11, 0],
            [-11, 0],
          ],
          grad(-10, -h, 14, 3, '#fff1ff', '#7be7ff', '#6969f2'),
          '#fff2ff',
          1.4,
        );
        poly(
          [
            [0, -h],
            [0, 0],
            [11, 0],
            [14, -h * 0.62],
          ],
          '#6432cd5e',
        );
        line(
          [
            [-14, -h * 0.62],
            [0, -h * 0.43],
            [14, -h * 0.62],
          ],
          '#fffefdc9',
          1,
        );
        C.restore();
      }
    for (let j = 0; j < 6; j++) {
      let x = -33 + r() * 66;
      oval(x, 18, 9, 6, leaf);
      oval(x, 15, 8, 5, j % 2 ? edge : lit);
      if (j % 2) star(x, 12, 5, '#ffce8a', 5);
    }
  }
  if (z === 'o' && !(L.bits[i] & v.s)) {
    let y = -18 + sin(time * 3 + i) * 4;
    oval(0, 8, 15, 6, '#64404554');
    shine(0, y, 50, '#fff29d');
    star(0, y, 21, '#ff9e3e', 5, '#fffdcd', 2);
    star(-2, y - 4, 15, '#ffeb79', 5);
    star(-6, y - 7, 6, 'white');
  }
  if (z === 'a') {
    let lit = v.q[0] === i;
    oval(0, 2, 35, 24, lit ? '#fff6ff' : '#793bc5', '#f7dbff', 2.4);
    poly(
      [
        [0, -16],
        [22, 1],
        [0, 18],
        [-22, 1],
      ],
      lit ? '#bc52ef' : '#eeb2ff',
      lit ? '#c05df1' : '#fffefd',
      3,
    );
  }
  if (z === 'M') {
    oval(0, 4, 39, 25, '#395fb7', '#c8fffd', 3);
    oval(0, 3, 32, 20, '#2a3779', '#82c8fd', 1.5);
    C.beginPath();
    C.moveTo(6, -15);
    C.bezierCurveTo(-23, -15, -23, 23, 4, 18);
    C.quadraticCurveTo(16, 16, 18, 7);
    C.bezierCurveTo(-1, 12, -6, -8, 6, -15);
    paint('#abffff');
    star(11, -7, 6, '#e0ffff');
    shine(2, 2, 39, '#acefff', 0.37);
  }
  if (z === 'p') {
    oval(0, 0, 37, 26, '#1c4caa', '#d8ffff', 3);
    for (let n = 0; n < 3; n++) {
      C.beginPath();
      C.ellipse(0, 0, 30 - n * 7, 19 - 4 * n, 0, time * 3 + n, time * 3 + n + 4.2);
      paint(null, n % 2 ? '#fff' : '#4afffa', 3);
    }
    shine(0, 0, 49, '#74e9ff', 0.55);
  }
  if (z === 'G') {
    let bright = activeWin || v.s === L.all;
    oval(0, 1, 42, 24, '#dc853f', '#fff9c9', 3);
    oval(0, 0, 34, 18, '#ffcf62');
    C.beginPath();
    C.moveTo(-31, 0);
    C.lineTo(-31, -34);
    C.arc(0, -34, 31, Math.PI, tau);
    C.lineTo(31, 0);
    paint(grad(0, -62, 0, 0, '#ff9c52dd', '#fffa8f4a'), '#b05432', 13);
    paint(null, '#ffd172', 9);
    paint(null, '#fff5b1', 2.5);
    shine(0, -37, 65, '#ffcb58', bright ? 0.83 : 0.45);
    C.save();
    C.translate(0, -36);
    C.rotate(time * 0.28);
    for (let j = 0; j < 8; j++) {
      C.rotate(Math.PI / 4);
      rect(-1.6, -22, 3.2, 5, 1.6, '#fff4b9');
    }
    oval(0, 0, 13, 13, '#ffb526', '#fff9c4', 2.5);
    C.restore();
  }
}
function cat(x, y, r, ghost, direction, jump, joy = false) {
  C.save();
  C.translate(x, y);
  C.scale(r, r);
  oval(1, 5, 26 - jump * 0.3, 10, ghost ? '#22245852' : '#29235360');
  C.translate(0, -jump - 2 * sin(time * 3) * 0.75);
  let body = ghost ? '#363489' : '#fff7dc',
    shade = ghost ? '#191550' : '#e99779',
    lit = ghost ? '#a2f3fd' : '#fffbde',
    eye = ghost ? '#9bfaf9' : '#39294c',
    tip = ghost ? '#6ccdf7' : '#ff8c49',
    d = direction || 1;
  if (ghost) {
    C.globalAlpha = 0.88;
    shine(0, -29, 54, '#80ffff', 0.6);
  }
  C.lineCap = 'round';
  C.beginPath();
  C.moveTo(-8 * d, -4);
  C.bezierCurveTo(-34 * d, 0, -40 * d, -14, -35 * d, -21 + sin(time * 4) * 5);
  paint(null, shade, 11);
  paint(null, tip, 8);
  oval(0, -12, 19, 18, grad(0, -17, 0, 7, body, shade), ghost ? lit : '#b96e5e', 1.2);
  for (let k of [-1, 1]) oval(k * 12, 2, 7.2, 5.6, body, shade, 1.5);
  poly(
    [
      [-12, -16],
      [-23, -10],
      [-30, -4],
      [-14, -5],
      [7, -15],
    ],
    ghost ? '#89f6fb' : '#f76d3a',
  );
  rect(-20, -22, 40, 11, 5, ghost ? '#70edfb' : '#f65033');
  C.save();
  C.translate(0, -37 + sin(time * 3) * 1.1);
  C.rotate(d * 0.044 + sin(time * 2) * 0.032);
  for (let k of [-1, 1]) {
    C.save();
    C.scale(k, 1);
    C.beginPath();
    C.moveTo(7, -16);
    C.quadraticCurveTo(25, -37, 26, -26);
    C.lineTo(28, -4);
    C.closePath();
    paint(ghost ? body : k == 1 ? tip : body, ghost ? lit : shade, 2);
    poly(
      [
        [14, -14],
        [23, -24],
        [24, -10],
      ],
      ghost ? '#847dfb' : '#ffa192',
    );
    C.restore();
  }
  C.beginPath();
  C.moveTo(-29, 3);
  C.bezierCurveTo(-32, -27, 28, -31, 29, 2);
  C.bezierCurveTo(36, 31, -34, 29, -29, 3);
  paint(
    grad(-5, -19, 6, 23, ghost ? '#5752bb' : '#ffffff', body, body, ghost ? '#32266c' : '#ffe0ab'),
    ghost ? lit : shade,
    1.7,
  );
  if (ghost) star(0, -10, 6, lit, 4);
  else {
    for (let k = -1; k <= 1; k++)
      oval(k * 6, -14, 2.35, 5.7 - abs(k) * 1.3, k === 0 ? '#ffb562' : '#ffd49a');
  }
  for (let k of [-1, 1]) {
    let x = k * 12 + d * 1.8;
    if (joy || sin(time * 1.84 + (ghost ? 0 : 2)) > 0.993) {
      C.beginPath();
      C.arc(x, 6, 3.8, 3.38, 6.08);
      paint(null, eye, 2.6);
    } else {
      oval(x, 4, 3.2, 4.7, eye);
      oval(x - 1, 2.5, 1.15, 1.3, 'white');
    }
    oval(k * 19, 9, 4, 2.5, ghost ? '#8981fc' : '#ffa799');
  }
  C.beginPath();
  C.moveTo(-5, 10);
  C.quadraticCurveTo(-3, 14, 0, 10);
  C.quadraticCurveTo(3, 14, 5, 10);
  paint(null, eye, 1.45);
  C.restore();
  oval(0, -12, 4, 4, ghost ? '#65fffc' : '#ffba34', lit, 1);
  C.restore();
  C.globalAlpha = 1;
}
