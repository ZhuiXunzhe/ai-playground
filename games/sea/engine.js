const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  lerp = (a, b, t) => a + (b - a) * t,
  limit = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b)),
  opposite = (p) => [360 - p[0], p[1]];
function lengthOf(q) {
  let s = 0;
  for (let i = 1; i < q.length; i++) s += dist(q[i - 1], q[i]);
  return s;
}
function gap(p, seg) {
  const [x, y, u, v] = seg,
    dx = u - x,
    dy = v - y;
  const f = limit(((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(p[0] - x - f * dx, p[1] - y - f * dy);
}
function ready(stage) {
  return {
    i: 0,
    p: stage.way[0].slice(),
    lit: [],
    bonus: false,
    cost: [0, 0],
    history: [],
    trails: [],
    won: false,
    song: [],
    echoPath: [],
    echoPos: 0,
    met: false,
  };
}
// 固定空间步长重采样，快划和低帧率都不能直接穿过暗礁。速度向量受到局部流向牵引和水阻。
function current(line) {
  let [x, y] = line[0],
    vx = 0,
    vy = 0,
    pts = [[x, y]],
    j = 1;
  const n = lengthOf(line);
  if (n < 5) return [];
  let marched = 0;
  for (let step = 0; step < Math.ceil(n / 1.65) + 24; step++) {
    marched = Math.min(marched + 1.65, n);
    while (j < line.length - 1 && dist(line[j - 1], line[j]) < marched) {
      marched -= dist(line[j - 1], line[j]);
      j++;
    }
    const a = line[j - 1],
      b = line[j],
      l = dist(a, b),
      u = limit(marched / (l || 1));
    vx = 0.54 * vx + 0.28 * (lerp(a[0], b[0], u) - x);
    vy = 0.54 * vy + 0.28 * (lerp(a[1], b[1], u) - y);
    x += vx;
    y += vy;
    pts.push([x, y]);
    if (j === line.length - 1 && u === 1 && Math.hypot(vx, vy) < 0.13) break;
  }
  pts.push(line[line.length - 1]);
  return pts;
}
function opened(s, g) {
  return !s.gate || g.lit.length >= s.gate[4];
}
function blocked(s, g, p) {
  if (s.rocks.some((a) => dist(a, p) < a[2] + 9)) return '碰到暗礁了，给水母留点空间';
  if (!opened(s, g) && gap(p, s.gate) < 8)
    return s.portal ? '水幕挡住了路，试试紫色星门' : '先让花朵绽放，光门就会打开';
  return '';
}
function launch(s, g, route) {
  if (g.won || g.motion || route.length < 2 || dist(route[0], g.p) > 0.01) return false;
  let pts = current(route);
  if (!pts.length) return false;
  let budget = s.quota[g.i] - g.cost[g.i];
  if (budget < 4) return false;
  // 只在一次新的有效出发时保留快照，让撤销也能还原门、收藏和回声。
  const { history, motion, ...state } = g;
  g.history.push(JSON.stringify(state));
  if (g.history.length > 24) g.history.shift();
  g.trails.push([g.p]);
  g.motion = { pts, index: 1, budget };
  return true;
}
function undo(g) {
  if (!g.history.length) return false;
  Object.assign(g, JSON.parse(g.history.pop()), { motion: null });
  return true;
}
function swim(s, g, emit) {
  let m = g.motion;
  if (!m) return;
  let p = m.pts[m.index++],
    d = dist(p, g.p),
    tr = g.trails[g.trails.length - 1];
  if (d > m.budget + 0.01) {
    g.motion = null;
    emit('blocked', '潮力用完了，撤销上一笔或重来');
    return;
  }
  let why = blocked(s, g, p) || (s.mirror && blocked(s, g, opposite(p)));
  if (why) {
    g.motion = null;
    emit('blocked', why);
    return;
  }
  g.cost[g.i] += d;
  m.budget -= d;
  g.p = p;
  tr.push(p);
  if (s.echo) {
    if (!g.i) g.echoPath.push(p);
    else g.echoPos = Math.min(g.echoPath.length - 1, g.echoPos + 1);
  }
  if (!g.bonus && dist(p, s.bonus) < 19) {
    g.bonus = true;
    emit('pearl', p);
  }
  const left = s.targets.filter((a, i) => a.side === g.i && !g.lit.includes(i));
  for (const t of left) {
    const a = t.pink ? opposite(p) : p;
    if (dist(t.p, a) < 20) {
      let i = s.targets.indexOf(t);
      g.lit.push(i);
      g.song.push([Math.round(t.p[0]), Math.round(t.p[1])]);
      emit('note', t);
    }
    if (s.ordered) break;
  }
  if (s.portal && !g.i && dist(s.portal[0], p) < 15) {
    if (s.targets.some((t, i) => !t.side && !g.lit.includes(i))) {
      g.motion = null;
      emit('blocked', '先收齐这一侧的星光');
      return;
    }
    g.i = 1;
    g.p = s.portal[1].slice();
    g.motion = null;
    emit('portal', g.p);
    return;
  }
  if (
    s.echo &&
    !g.i &&
    dist(p, s.anchor) < 18 &&
    g.lit.length === s.targets.filter((t) => !t.side).length
  ) {
    g.i = 1;
    g.p = s.way[0].slice();
    g.motion = null;
    emit('echo', g.p);
    return;
  }
  if (g.lit.length === s.targets.length && dist(g.p, s.goal) < 21 && (!s.echo || g.i)) {
    g.motion = null;
    g.met = true;
    if (!s.echo || g.echoPos >= g.echoPath.length - 1) {
      g.won = true;
      emit('win', g.p);
    }
    return;
  }
  if (m.index >= m.pts.length) {
    g.motion = null;
    emit('rest', g.p);
  }
}
function advance(s, g, emit) {
  if (g.met && !g.won) {
    if (++g.echoPos >= g.echoPath.length - 1) {
      g.won = true;
      emit('win', g.p);
    }
    return;
  }
  if (g.motion) swim(s, g, emit);
}
