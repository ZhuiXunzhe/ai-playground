const $ = (s) => document.querySelector(s),
  cv = $('#water'),
  ctx = cv.getContext('2d', { alpha: false });
const { PI, sin, cos, min, max, sqrt, abs, floor, round, atan2 } = Math,
  T = PI * 2;
let W = 0,
  H = 0,
  R = 1,
  D = 1,
  far,
  near,
  bio = [],
  fish = [],
  bubbles = [],
  rings = [],
  particles = [],
  tide = 0,
  scene = 0,
  low = false,
  shine = 0;
const teal = '#89fff0',
  cream = '#fff4cf',
  gold = '#ffdb86',
  rose = '#ff9ebb',
  purple = '#b6a8ff';
function rand(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function surface() {
  let b = document.createElement('canvas');
  b.width = round(W * D);
  b.height = round(H * D);
  let c = b.getContext('2d');
  c.scale(D, D);
  return c;
}
function fade(c, x, y, u, v, colors) {
  let f = c.createLinearGradient(x, y, u, v);
  colors.forEach((z, i) => f.addColorStop(i / (colors.length - 1), z));
  return f;
}
function blob(c, x, y, r, color, alpha = 1) {
  if (r <= 0) return;
  let g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(0.28, color + '70');
  g.addColorStop(1, color + '00');
  let a = c.globalAlpha;
  c.globalAlpha *= alpha;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.globalAlpha = a;
}
function disk(c, x, y, r, f, line, w = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, T);
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = w;
    c.stroke();
  }
}
function oval(c, x, y, w, h, a, f) {
  c.fillStyle = f;
  c.beginPath();
  c.ellipse(x, y, w, h, a, 0, T);
  c.fill();
}
function stroke(c, f, w = 1) {
  c.lineWidth = w;
  c.strokeStyle = f;
  c.stroke();
}
function glyph(c, x, y, r, color, n = 4) {
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    let a = -PI / 2 + (i * T) / n;
    if (!i) c.moveTo(x, y - r);
    else
      c.quadraticCurveTo(
        x + cos(a - PI / n) * r * 0.28,
        y + sin(a - PI / n) * r * 0.28,
        x + r * cos(a),
        y + r * sin(a),
      );
  }
  c.fillStyle = color;
  c.fill();
}
function ribbon(c, pts, color, width) {
  if (pts.length < 2) return;
  c.beginPath();
  c.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]);
  stroke(c, color, width);
}
function reef(c, x, y, size, a, z, seed) {
  const roll = rand(seed);
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.lineCap = 'round';
  function sprig(x, y, l, a, d) {
    let u = x + l * sin(a),
      v = y - l * cos(a);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + sin(a - 0.26) * l * 0.52, y - cos(a) * l * 0.55, u, v);
    stroke(c, d > 2 ? z : aColor, l * 0.23 + 1);
    if (d > 0) {
      sprig(u, v, l * (0.55 + roll() * 0.31), a - 0.19 - roll() * 0.68, d - 1);
      sprig(u, v, l * (0.59 + roll() * 0.26), a + 0.19 + roll() * 0.62, d - 1);
    } else {
      disk(c, u, v, 1.35, '#fff6d2');
      if (roll() > 0.7) blob(c, u, v, 7, aColor, 0.64);
    }
  }
  let aColor = a;
  for (let i = 0; i < 4; i++) sprig(0, 0, 25 + roll() * 19, (i - 1.5) * 0.52, 4);
  c.restore();
}
function kelp(c, x, y, h, col, rr) {
  for (let i = 0; i < 10; i++) {
    let a = (rr() - 0.5) * 1.6,
      f = h * (0.33 + 0.67 * rr()),
      k = h * (0.04 + rr() * 0.09);
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(k * 1.8, -f * 0.46, -k * 1.7, -f * 0.63, 0, -f);
    c.bezierCurveTo(k * 0.18, -f * 0.58, k * 2.45, -f * 0.42, 0, 0);
    c.fillStyle = fade(c, 0, 0, 0, -f, ['#021633', col]);
    c.fill();
    c.restore();
  }
}
function scenery(id) {
  scene = id;
  let [, , accent, top, mid, deep, leaf, petal] = areas[id],
    rr = rand(380 + id),
    c = (far = surface());
  near = surface();
  let s = R;
  c.fillStyle = fade(c, 0, 0, 0, H, [top, mid, deep, '#030d25']);
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'screen';
  blob(c, W * 0.46, -H * 0.11, H * 0.84, accent, 0.82);
  blob(c, W * 0.51, H * 0.49, H * 0.52, leaf, 0.24);
  for (let i = 0; i < 34; i++) {
    let x = W * (0.1 + 0.82 * rr()),
      l = (0.03 + rr() * 0.14) * W;
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + l, 0);
    c.lineTo(x * 1.78 - W * 0.54 + l * 2, H * 0.85);
    c.lineTo(x * 1.78 - W * 0.54, H * 0.85);
    c.fillStyle = fade(c, 0, 0, 0, H * 0.85, [accent + '19', accent + '07', accent + '00']);
    c.fill();
  }
  // 水面以细长不规则反光铺底，近处水纹逐帧按波传播作横向折射。
  for (let i = 0; i < 1350; i++) {
    let x = rr() * W,
      v = rr() ** 2,
      y = H * 0.15 * v + sin(x * 0.038 + v * 11) * s * 4;
    oval(
      c,
      x,
      y,
      s * (3 + rr() * 26),
      s * (0.4 + rr() * 1.8),
      0.08 * sin(x * 0.03 + y * 0.07),
      rr() < 0.62 ? '#e0fffc27' : leaf + '22',
    );
  }
  for (let i = 0; i < (W * H) / 165; i++) {
    let x = rr() * W,
      y = rr() * H;
    disk(c, x, y, (0.12 + rr() * 0.65) * s, rr() > 0.3 ? '#caffff55' : cream + '6b');
  }
  c.globalCompositeOperation = 'source-over';
  // 岩壁轮廓分三层，世界中的遗迹、晶体和珊瑚直接参与构图。
  for (let k = 0; k < 3; k++) {
    c.fillStyle = [mid + '57', deep + '96', '#051332d0'][k];
    c.beginPath();
    c.moveTo(0, H);
    for (let j = 0; j <= 300; j++) {
      let x = j / 300,
        edge = abs(2 * x - 1);
      let h =
        H *
        (0.77 +
          0.088 * k -
          0.41 * edge ** 3 +
          sin(x * 12 + k * 3) * 0.053 +
          sin(x * 41 + k) * 0.023 +
          sin(x * 115 + 3 * k) * 0.009 +
          rr() * 0.009);
      c.lineTo(x * W, h);
    }
    c.lineTo(W, H);
    c.fill();
  }
  for (let side of [-1, 1]) {
    c.save();
    if (side === 1) {
      c.translate(W, 0);
      c.scale(-1, 1);
    }
    if (id === 3) {
      for (let j = 0; j < 4; j++) {
        let x = W * (0.02 + j * 0.065),
          w = (31 * s) / (j * 0.38 + 1),
          y = H * (0.24 + j * 0.15 + 0.07 * rr());
        c.fillStyle = fade(c, x, 0, x + w, 0, ['#0b2846', '#276565', '#153a4a']);
        c.fillRect(x, y, w, H - y);
        c.fillRect(x - w * 0.3, y - w * 0.35, w * 1.6, w * 0.42);
        c.fillRect(x - w * 0.12, y + w * 0.18, w * 1.24, w * 0.14);
        for (let i = 0; i < 3; i++) {
          c.fillStyle = '#dbf5af42';
          c.fillRect(x + w * (0.21 + 0.25 * i), y + w * 0.7, w * 0.054, w * 4);
        }
        glyph(c, x + w * 0.5, y + w * 0.53, w * 0.16, gold);
        blob(c, x + w * 0.5, y + w * 0.52, 28 * s, gold, 0.38);
      }
    }
    if (id === 2 || id === 4) {
      for (let j = 0; j < 15; j++) {
        let x = rr() * 0.23 * W,
          y = H * (0.7 + rr() * 0.33),
          a = (0.04 + rr() * 0.31) * H,
          b = a * 0.17;
        c.save();
        c.translate(x, y);
        c.rotate(rr() * 0.72 - 0.14);
        c.fillStyle = fade(c, 0, -a, 0, 0, [accent + '99', leaf + '34', deep]);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(-b, -a * 0.72);
        c.lineTo(0, -a);
        c.lineTo(b, -a * 0.75);
        c.lineTo(b, 0);
        c.fill();
        c.beginPath();
        c.moveTo(0, -a);
        c.lineTo(1, 0);
        c.lineTo(b, -a * 0.75);
        c.fillStyle = accent + '33';
        c.fill();
        c.restore();
      }
    }
    for (let j = 0; j < 8; j++) {
      let x = W * rr() * 0.24,
        y = H * (0.63 + rr() * 0.38);
      c.globalAlpha = 0.28 + 0.23 * rr();
      reef(c, x, y, (0.22 + rr() * 0.51) * s, petal, leaf, rr() * 1e5);
    }
    c.restore();
  }
  c = near;
  for (let side of [-1, 1]) {
    c.save();
    if (side === 1) {
      c.translate(W, 0);
      c.scale(-1, 1);
    }
    for (let i = 0; i < 24; i++) {
      let f = i / 24,
        x = W * f * 0.56,
        y = H * (0.72 + 0.31 * Math.sqrt(f) + 0.05 * rr()),
        l = (0.2 + 0.64 * rr()) * s;
      if (i % 4 === 0) kelp(c, x, y, 75 * l, leaf, rr);
      if (i < 13 && i % 3 === 1) reef(c, x, y, l, i % 2 ? petal : leaf, mid, rr() * 9e4);
      oval(
        c,
        x,
        y + 10 * s,
        l * 68,
        l * 36,
        0.17,
        fade(c, 0, y - l * 23, 0, y + 32 * s, [mid, deep, '#020c24']),
      );
      for (let j = 0; j < 15; j++) {
        let u = x + sin(j * 44) * l * 41,
          v = y - l * (rr() * 18 + 5);
        if (j % 5 === 0) {
          blob(c, u, v, l * 24, petal, 0.6);
          disk(c, u, v, l * 3, cream);
        } else
          oval(
            c,
            u,
            v,
            l * (4 + rr() * 6),
            l * (1 + rr() * 3),
            -0.6 + rr(),
            j % 2 ? leaf + '9b' : accent + '85',
          );
      }
    }
    kelp(c, 0, H, 199 * s, '#108599', rr);
    reef(c, -13 * s, H * 0.86, s * (id === 1 ? 1.79 : 1.23), petal, leaf, 717 + side);
    reef(c, W * 0.095, H * 0.97, s * 0.91, leaf, mid, 930 + side);
    c.restore();
  }
  bio = Array.from({ length: 136 }, () => [rr() * W, rr() * H, rr() * T, rr() * 2 + 0.4]);
  fish = Array.from({ length: 30 }, (_, i) => ({
    x: rr() * W,
    y: rr() * H,
    u: 0,
    v: 0,
    k: i % 3,
    r: (3 + rr() * 6) * s,
    phase: rr() * T,
  }));
  bubbles = Array.from({ length: 43 }, () => [rr() * W, rr() * H, (1 + rr() * 6) * s, rr() * T]);
}
function ripple(x, y, col = teal, k = 1) {
  rings.push({ x, y, col, k, time: 0 });
  if (rings.length > 22) rings.shift();
}
function scatter(x, y, col, n = 15, v = 1) {
  for (let i = 0; i < n; i++) {
    let a = Math.random() * T,
      u = (0.22 + Math.random()) * v * R;
    particles.push({
      x,
      y,
      u: cos(a) * 90 * u,
      v: sin(a) * 90 * u,
      r: 1 + Math.random() * 4,
      l: 1,
      col,
      i,
    });
  }
  if (particles.length > 240) particles.splice(0, particles.length - 240);
}
function fauna(c, dt, center) {
  const cols = areas[scene],
    num = low ? 16 : fish.length;
  for (let i = 0; i < num; i++) {
    let f = fish[i],
      k = f.k,
      p = f.phase;
    let x = W * (0.51 + 0.41 * sin(0.194 * tide + k * 2.15)) + R * 86 * cos(p + tide * 0.34),
      y = H * (0.28 + k * 0.19 + sin(tide * 0.45 + p * 0.37 + k) * 0.087) + R * 45 * sin(p);
    let dx = (x - f.x) * 1.28,
      dy = (y - f.y) * 1.45;
    // 群体趋同，同时避开水母和指尖，双指靠近时靠拢指间。
    for (let j = k; j < num; j += 3) {
      let g = fish[j],
        a = f.x - g.x,
        b = f.y - g.y,
        d = a * a + b * b;
      if (d < 34 * 34 * R * R && j !== i) {
        dx += (a * 220 * R * R) / (d + 1);
        dy += (b * 220 * R * R) / (d + 1);
      }
    }
    for (let p of [center, ...touches.values()]) {
      if (!p) continue;
      let a = f.x - p.x,
        b = f.y - p.y,
        d = Math.hypot(a, b) || 1;
      if (d < 100 * R) {
        let k = (3 * (100 * R - d)) / d;
        dx += a * k;
        dy += b * k;
      }
    }
    if (vortex) {
      let a = f.x - vortex.x,
        b = f.y - vortex.y,
        l = limit(vortex.life);
      dx = lerp(dx, -a * 2 - b * vortex.spin, l);
      dy = lerp(dy, -b * 2 + a * vortex.spin, l);
    }
    f.u = lerp(f.u, dx, dt * 2.9);
    f.v = lerp(f.v, dy, dt * 2.9);
    f.x += f.u * dt;
    f.y += f.v * dt;
    c.save();
    c.translate(f.x, f.y);
    c.rotate(atan2(f.v, f.u));
    let r = f.r;
    c.globalAlpha = mode === 'play' ? 0.31 : 0.67;
    c.fillStyle = k === 0 ? cols[2] : k === 1 ? cols[6] : cols[7];
    let color = c.fillStyle;
    oval(c, 0, 0, r, r * 0.39, 0, color);
    c.beginPath();
    c.moveTo(-r * 0.67, 0);
    let d = sin(tide * 11 + p) * r * 0.24;
    c.lineTo(-r * 1.48, -r * 0.54 + d);
    c.lineTo(-r * 1.45, r * 0.54 + d);
    c.fill();
    disk(c, r * 0.43, -r * 0.06, r * 0.113, '#163157');
    c.restore();
  }
}
function aurora(c, t, a) {
  c.save();
  c.globalCompositeOperation = 'screen';
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 132; i++) {
      let u = i / 132,
        h = H * (0.16 + 0.071 * sin(u * 6 + t * 0.53 + j) + 0.071 * cos(u * 9 - t * 0.65) + j * 0.09);
      c.globalAlpha = a * (0.5 + 0.26 * cos(i * 0.7 + t)) * (0.72 + 0.28 * sin(i * 3.9));
      c.fillStyle = fade(c, 0, h - H * 0.26, 0, h, [teal + '00', j ? purple : teal, '#bcffe100']);
      c.fillRect(u * W, h - H * 0.26, W / 120, H * 0.26);
    }
  c.restore();
}
function ocean(c, dt, center) {
  c.drawImage(far.canvas, 0, 0, W, H);
  let t = tide;
  // 珊瑚花园有上浮的小花，镜海有左右交错的晶光。
  if (scene === 1) {
    for (let i = 0; i < (low ? 12 : 26); i++) {
      let x = (i * 73 + 26 * sin(t * 0.82 + i)) % W,
        y = H - ((t * (8 + (i % 4)) + i * 191) % H);
      c.save();
      c.translate(x, y);
      c.rotate(t * 0.5 + i);
      for (let k = 0; k < 5; k++) {
        c.rotate(T / 5);
        oval(c, 0, 3 * R, 2 * R, 3.8 * R, 0, '#ffa7b256');
      }
      disk(c, 0, 0, 1.5 * R, cream);
      c.restore();
    }
  }
  if (scene === 2) {
    for (let i = 0; i < 23; i++) {
      let x = W * 0.5 + sin(t * 0.21 + i * 5.42) * W * 0.47,
        y = (t * 11 + i * 177) % H;
      glyph(c, x, y, 4 * R, '#e0e5ff99');
      glyph(c, W - x, y, 4 * R, '#ffadf1b5');
    }
  }
  if (!low)
    for (let j = 0; j < 33; j++) {
      let y = (H * 0.134 * j) / 33,
        dx = R * (6 * sin(j * 0.44 + t * 1.6) + 4 * cos(j * 0.71 - t));
      c.drawImage(far.canvas, 0, y * D, W * D, H * 0.0043 * D, dx - 10 * R, y, W + 20 * R, H * 0.0043);
    }
  if (scene === 4 || shine > 0) aurora(c, t, shine > 0 ? limit(shine) : 0.56);
  c.save();
  c.globalCompositeOperation = 'screen';
  for (let [u, v, p, r] of bio) {
    let x = u + sin(p + t * 0.6) * 12 * R,
      y = (v + H - ((t * (3 + r) * R) % H)) % H;
    c.globalAlpha = 0.42 + 0.38 * sin(t * 1.6 + p);
    if (r > 1.98) glyph(c, x, y, 2 * r * R, cream);
    else disk(c, x, y, r * 0.65 * R, teal);
  }
  for (let [u, v, r, p] of bubbles) {
    let x = u + cos(t + p) * 11 * R,
      y = (v + H - ((t * (10 + p * 3) * R) % H)) % H;
    c.globalAlpha = 0.28;
    disk(c, x, y, r, '#96eaff20', '#c5ffff', 0.78);
    disk(c, x - r * 0.34, y - r * 0.43, r * 0.22, cream);
  }
  c.restore();
  fauna(c, dt, center);
  c.drawImage(near.canvas, -6 * R + sin(t * 0.39) * 4 * R, cos(t * 0.62) * 3 * R, W + 12 * R, H + 5 * R);
  if (mode === 'play') {
    c.fillStyle = '#00062465';
    c.fillRect(0, 0, W, H);
  }
}
function after(c, dt) {
  c.save();
  c.globalCompositeOperation = 'screen';
  for (let f of rings) {
    f.time += dt * 1.16;
    let r = R * (7 + 110 * f.time * f.k);
    c.globalAlpha = limit(1 - f.time) * 0.84;
    disk(c, f.x, f.y, r, null, f.col, 1.3 * R);
    disk(c, f.x, f.y, r * 0.83, null, f.col + 'aa', 0.65 * R);
  }
  rings = rings.filter((f) => f.time < 1);
  if (vortex) {
    let { x, y, spin, life } = vortex;
    for (let i = 0; i < 84; i++) {
      let a = i * 2.4 + spin * tide * 1.7,
        r = (i % 21) * R * 5;
      c.globalAlpha = limit(life) * 0.72;
      disk(c, x + cos(a) * r, y + sin(a) * r, 1.6 * R, i % 3 ? teal : cream);
    }
    vortex.life -= dt;
    if (vortex.life < 0) vortex = null;
  }
  for (let f of particles) {
    f.l -= dt * 0.74;
    f.x += f.u * dt;
    f.y += f.v * dt;
    f.v -= dt * 11;
    f.u *= expDecay(1.45, dt);
    f.v *= expDecay(1.45, dt);
    c.globalAlpha = limit(f.l);
    glyph(c, f.x, f.y, f.r * R * (1 + limit(f.l)), f.col, f.i % 3 ? 4 : 5);
  }
  particles = particles.filter((f) => f.l > 0);
  c.restore();
  shine = max(0, shine - dt);
}
const expDecay = (k, dt) => Math.exp(-k * dt);
