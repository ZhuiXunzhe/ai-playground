// 固定步长模拟。距离、挂点和奖励均使用路线坐标，屏幕比例不改变关卡。
const clamp = (n, a, b) => Math.min(b, Math.max(a, n)),
  lerp = (a, b, q) => a + (b - a) * q,
  { sin, cos, atan2, hypot, abs, max, min, floor, round, PI } = Math,
  TAU = PI * 2;
function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
const routes = [
  ['橘子日落', '把第一封信送到海湾。', 0, 3, 3, 18],
  ['薄荷列车', '穿过喷气环，抢在末班车之前。', 1, 4, 3, 20],
  ['月光派对', '远离放电云，守住你的连击。', 2, 5, 3, 24],
  ['落霞群岛', '沿着高低交错的邮路飞翔。', 0, 4, 5, 31],
  ['晴空风场', '留意上下移动的风筝。', 1, 5, 5, 33],
  ['午夜霓虹', '在电云和高楼间穿针引线。', 2, 5, 6, 35],
  ['晚风航线', '用连续完美松绳穿过群岛。', 0, 6, 6, 39],
  ['群星之上', '越过最长的跨海邮路。', 2, 7, 7, 52],
];
const uniforms = [
  ['日落橙', '#ff6535', '#ffa835', 0],
  ['清泉绿', '#00bfa2', '#91ffe6', 2],
  ['莓果粉', '#fa548e', '#ffc4da', 5],
  ['银河紫', '#7364f5', '#bbbdff', 9],
  ['星光金', '#ffb523', '#fff8a3', 15],
];
function makeRoute(stage, seed) {
  const rand = random(seed),
    [name, desc, theme, span, count, limit] = routes[stage];
  let hooks = [],
    tokens = [],
    roofs = [],
    gates = [],
    rings = [],
    clouds = [],
    x = 145;
  for (let i = 0; i < count * span; i++) {
    let u = stage >= 3 ? 85 : stage === 0 ? 14 : 45;
    let base = 112 + u * (rand() - 0.5) * 1.42;
    let hook = { x, y: base, base, i, move: stage >= 4 && i % 3 === 1 ? 37 : 0 };
    hooks.push(hook);
    let y = base + 203;
    for (let j = 0; j < 3; j++)
      tokens.push({ x: x + j * 37 - 41, y: y - 12 + 17 * sin(j * 1.65), got: false });
    let delivery = (i + 1) % span === 0,
      roof = delivery ? 411 : 462 + rand() * 47;
    let end = x + 83;
    if (delivery) {
      gates.push({ x: end, id: gates.length + 1, y: 279, ok: false });
      for (let j = 1; j <= 2; j++) tokens.push({ x: end + 38 * j, y: y - 27 - j * 26, got: false });
    } else if (stage > 0 && i % 3 === 1) rings.push({ x: end, y: base + 162, got: false });
    if (!delivery && stage >= 2 && i % 3 === 2)
      clouds.push({ x: end + 29, y: stage >= 4 && i % 2 ? 130 : 382, hit: false });
    roofs.push({ x: x - 100, width: delivery ? 261 : 135 + rand() * 67, y: roof, i, station: delivery });
    x += stage === 0 ? 256 : stage < 4 ? 247 + rand() * 48 : 254 + rand() * 61;
  }
  return {
    theme,
    stage,
    seed,
    name,
    desc,
    limit,
    hooks,
    tokens,
    roofs,
    gates,
    rings,
    clouds,
    finish: gates[gates.length - 1].x,
  };
}
function newRun(stage, seed) {
  const path = makeRoute(stage, seed);
  return {
    path,
    p: { x: 0, y: 300, vx: 169, vy: 16 },
    time: 0,
    score: 0,
    streak: 0,
    maxStreak: 0,
    perfect: 0,
    coins: 0,
    mail: 0,
    bull: 0,
    down: false,
    latched: null,
    used: -1,
    held: 0,
    hitTimer: 0,
    fallen: 0,
    bounces: 0,
    burst: 0,
    end: '',
    rope: 201,
    comboAge: 0,
    aurora: 0,
    rush: 0,
  };
}
function aim(g) {
  // 后方和刚松开的挂点不再参与选择，提前按住也能接力。
  const p = g.p;
  for (const h of g.path.hooks) {
    let dx = h.x - p.x;
    if (h.i <= g.used || dx < -37) continue;
    if (dx > 254) return null;
    if (dx > -17 || p.vy < 50) return h;
  }
  return null;
}
function lock(g, fx) {
  let h = aim(g);
  if (!h) return;
  g.latched = h;
  g.held = 0;
  g.used = h.i;
  const p = g.p;
  g.rope = clamp(hypot(p.x - h.x, p.y - h.y) * 0.92, 133, 262);
  fx('hook', h);
}
function prime(g) {
  return (
    g.latched &&
    g.held > 0.08 &&
    g.p.x >= g.latched.x - 14 &&
    g.p.x <= g.latched.x + [114, 102, 95, 90, 83, 80, 77, 73][g.path.stage]
  );
}
function input(g, on, fx) {
  if (g.end || g.down === on) return;
  g.down = on;
  if (on) {
    lock(g, fx);
    return;
  }
  if (!g.latched) return;
  const p = g.p;
  if (prime(g)) {
    g.streak++;
    g.maxStreak = max(g.maxStreak, g.streak);
    g.perfect++;
    g.score += 60 + min(8, g.streak) * 15;
    p.vx = clamp(p.vx + 80, 230, 370);
    p.vy = clamp(p.vy - 118, -257, -146);
    g.burst = 0.38;
    fx('perfect', p);
    if (g.streak % 4 === 0) {
      g.aurora = 1.88;
      g.rush++;
      fx('aurora', p);
    }
  } else {
    g.streak = 0;
    p.vy = clamp(p.vy - 37, -227, 405);
    fx('release', p);
  }
  g.latched = null;
}
function advance(g, dt, fx) {
  if (g.end) return;
  g.time += dt;
  g.aurora = max(0, g.aurora - dt);
  g.burst = max(0, g.burst - dt);
  g.hitTimer = max(0, g.hitTimer - dt);
  g.comboAge = max(0, g.comboAge - dt);
  let p = g.p,
    path = g.path;
  for (let h of path.hooks) h.y = h.base + sin(g.time * 2.37 + h.i) * h.move;
  if (g.down && !g.latched) lock(g, fx);
  const h = g.latched;
  let ax = (174 - p.vx) * 0.8,
    ay = 603;
  if (h) {
    g.held += dt;
    const dx = h.x - p.x,
      dy = h.y - p.y,
      d = hypot(dx, dy) || 1,
      v = (p.vx * dx + p.vy * dy) / d;
    // 张力只拉不推，绳端收短和径向阻尼可避免低帧率下爆振。
    g.rope = lerp(g.rope, 166, 1 - Math.exp(-dt * 2.5));
    const force = clamp((d - g.rope) * 32 - v * 5, 0, 1880);
    ax += (force * dx) / d + 106;
    ay += (force * dy) / d;
    if (p.x - h.x > 103 || g.held > 1.28) {
      g.latched = null;
      g.streak = 0;
      g.down = false;
      fx('late', p);
    }
  }
  p.vx = clamp(p.vx + ax * dt, 117, g.burst ? 378 : 298);
  p.vy = clamp(p.vy + ay * dt, -385, 510);
  let yOld = p.y;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (p.y < 72) {
    p.y = 72;
    p.vy = max(0, p.vy);
  }
  for (const token of path.tokens) {
    if (!token.got && hypot(p.x - token.x, p.y - token.y) < (g.aurora ? 82 : 38)) {
      token.got = true;
      g.coins++;
      g.score += 20;
      fx('stamp', token);
    }
  }
  for (let a of path.rings) {
    if (!a.got && abs(p.x - a.x) < 21 && abs(p.y - a.y) < 53) {
      a.got = true;
      g.burst = 0.69;
      p.vx = 368;
      g.score += 100;
      fx('ring', a);
    }
  }
  for (let a of path.clouds) {
    if (!a.hit && hypot(p.x - a.x, p.y - a.y) < 42) {
      a.hit = true;
      g.score = max(0, g.score - 65);
      g.streak = 0;
      g.burst = 0;
      p.vx = 120;
      p.vy = min(p.vy, -72);
      g.aurora = 0;
      g.hitTimer = 0.55;
      fx('zap', a);
    }
  }
  for (const r of path.roofs) {
    if (p.x <= r.x || p.x >= r.x + r.width) continue;
    if (p.y >= r.y - 18 && p.vy > 0 && yOld < r.y + 12) {
      p.y = r.y - 18;
      p.vy = -293;
      p.vx = max(p.vx, 183);
      g.streak = 0;
      g.bounces++;
      fx('bounce', p);
    }
  }
  // 站点下方设气垫，投递窗口的中段才可获得精准奖励。
  for (const a of path.gates) {
    if (!a.ok && p.x >= a.x && p.y <= a.y + 120 && p.x < a.x + 45) {
      a.ok = true;
      g.mail++;
      let exact = abs(p.y - a.y) < 48;
      if (exact) g.bull++;
      g.score += exact ? 365 : 220;
      fx(exact ? 'bull' : 'mail', a);
    }
  }
  if (p.y > 546 || path.gates.some((a) => !a.ok && p.x >= a.x + 45)) {
    g.fallen++;
    g.aurora = 0;
    g.streak = 0;
    g.burst = 0;
    g.hitTimer = 0.65;
    g.latched = null;
    g.down = false;
    fx('rescue', p);
    const x = g.mail ? path.gates[g.mail - 1].x + 12 : 0;
    p.x = x;
    p.y = 270;
    p.vx = 178;
    p.vy = -88;
    g.used = path.hooks.filter((h) => h.x < x - 25).length - 1;
    if (g.fallen > 2) g.end = 'drop';
  }
  if (p.x > path.finish + 4 && g.mail === path.gates.length) {
    g.end = 'ok';
    g.score += round(max(0, path.limit - g.time) * 24);
  } else if (g.time >= path.limit) g.end = 'time';
  if (g.end) fx('end', p);
}
function awards(g) {
  let goal = max(2, Math.ceil(g.path.hooks.length * 0.32));
  return (
    (g.end === 'ok' ? 1 : 0) +
    (g.perfect >= goal ? 1 : 0) +
    (g.coins >= Math.ceil(g.path.tokens.length * 0.38) && !g.fallen ? 1 : 0)
  );
}
