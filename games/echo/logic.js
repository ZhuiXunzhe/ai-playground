const levels = [
  // 同步基础，月台与日门同时亮起。星片改变最短路，等待不会耗费真实时间。
  ['初次相遇', 3, '先走到月亮，再等一步，向右进日门。', ['#..*#', 'S.M.G', '*..##']],
  ['一步之遥', 3, '按中间的爪印原地等，影子也会前进。', ['##.o.', '..#MG', 'S...*']],
  ['星光绕道', 3, '星片要由白猫拾取，收齐后再去日门。', ['.o.#.', '.*.MG', 'S...#']],
  ['天台漫步', 4, '月亮是影子的终点，想好最后四步。', ['.o..##', '..#..G', 'S#....', '....M*']],
  ['回声栈道', 4, '影子踩着紫色菱形时，你能进入紫桥。', ['#.*#o.', 'Sa..A.', '.#.*#G', '..*#M.']],
  ['等风来', 3, '离开菱形后数三步，第四步跨入紫桥。', ['#o.*#', '...AG', 'S#a#M', '....*']],
  ['花园守夜', 4, '星星藏在桥那头。必要时原地等一等。', ['*..#.o', 'S..A..', '#a.#G#', '..*M..']],
  ['折返山谷', 4, '先让影子开桥，再带着它返回。', ['#..o#.#', '..#*#..', 'S.a..A.', '#.*#G#o', '.*.M...']],
  ['双重奏', 4, '每次进入紫桥，都要让影子重新压住开关。', ['*..#..*', 'S.aA.a.', '..#*##A', 'o.#.MG.']],
  ['薄冰之上', 3, '冰块离开后会碎。影子的记忆不会消失。', ['..o.##', 'S#*x.M', '.x.x#G', '*o.#..']],
  ['未寄出的信', 4, '只有脚下的冰块会裂，先计划回来的路。', ['#o..x.#', '..#*#.o', 'S.x..x.', '*x#M..G']],
  [
    '琉璃森林',
    4,
    '回忆会穿过裂缝，白猫却不能走回头路。',
    ['.o.#.o', 'xx.#..', '..a.A.', 'S#x*#M', '*...G.'],
  ],
  ['星河渡口', 3, '踩入蓝色漩涡会瞬间跳至另一个漩涡。', ['.o##p.', '..*.MG', 'S.p#..']],
  ['半颗月亮', 4, '影子记住你出现在彼岸的位置。', ['*o.*..G', '..p##..', 'S*#o#M.', '..x..p#']],
  ['双城列车', 4, '把闪现也算作一步，影子会跟随传送。', ['#..o#.G', 'S.a.#M.', '.#p##A#', 'o..*p..']],
  ['千层海', 4, '碎冰、折跃和桥，可以分开想。', ['Sx..#o.', '.#.A.a.', 'o#.#.#p', '..a#x#*', '*xp#GM.']],
  [
    '落日之前',
    4,
    '星光比日落更早出现。试着分别访问两座岛。',
    ['.o.*.o.', 'x#.A.#.', 'S.a#.xM', '.*.#p#G', '..p#..*'],
  ],
  [
    '归来的你',
    5,
    '最后一次，与五步前的自己在月光下重逢。',
    ['*o.#o..', 'x#p#.#x', 'S.a.A..', 'x#.##MG', 'o..*p.*'],
  ],
];
const moves = [
  ['↑', 0, -1],
  ['→', 1, 0],
  ['↓', 0, 1],
  ['←', -1, 0],
  ['等', 0, 0],
];
function parse(k) {
  const [title, d, tip, rows] = levels[k],
    w = rows[0].length,
    h = rows.length,
    b = rows.join(''),
    ports = [],
    bits = {},
    mask = [],
    ice = [];
  if (rows.some((r) => r.length !== w)) throw Error(title + '地图宽度');
  for (let i = 0; i < b.length; i++) {
    if (b[i] === 'p') ports.push(i);
    if (b[i] === 'o') {
      bits[i] = 1 << mask.length;
      mask.push(i);
    }
    if (b[i] === 'x') {
      bits[i] = 1 << ice.length;
      ice.push(i);
    }
  }
  return {
    title,
    d,
    tip,
    w,
    h,
    b,
    ports,
    bits,
    mask,
    ice,
    start: b.indexOf('S'),
    goal: b.indexOf('G'),
    moon: b.indexOf('M'),
    all: (1 << mask.length) - 1,
  };
}
function fresh(L) {
  return { q: Array(L.d + 1).fill(L.start), s: 0, f: 0 };
}
function won(L, v) {
  return v.q[0] === L.moon && v.q[L.d] === L.goal && v.s === L.all;
}
function step(L, v, n) {
  const [_, dx, dy] = moves[n],
    p = v.q[L.d],
    x = (p % L.w) + dx,
    y = Math.floor(p / L.w) + dy;
  if (x < 0 || y < 0 || x >= L.w || y >= L.h) return null;
  let b = x + y * L.w,
    z = L.b[b];
  if ('#*_'.includes(z)) return null;
  if (n !== 4 && z === 'A' && L.b[v.q[0]] !== 'a') return null;
  if (z === 'x' && v.f & L.bits[b]) return null;
  if (z === 'p' && n !== 4) b = L.ports[0] === b ? L.ports[1] : L.ports[0];
  return {
    q: v.q.slice(1).concat(b),
    s: v.s | (z === 'o' ? L.bits[b] : 0),
    f: v.f | (n !== 4 && L.b[p] === 'x' ? L.bits[p] : 0),
  };
}
// 只记下回放队列、已点亮星片与碎冰状态。宽度优先搜索的首个答案恰好是最短解。
// 数字键避免频繁拼接字符串，棋盘尺寸和延迟限制保证编码精度。
function code(L, v) {
  let id = (v.f << 3) + v.s;
  for (let j = 0; j <= L.d; j++) id = id * L.b.length + v.q[j];
  return id;
}
function solve(L, v = fresh(L)) {
  const seen = new Set([code(L, v)]),
    states = [v],
    parents = [-1],
    last = [-1];
  for (let i = 0; i < states.length; i++) {
    if (won(L, states[i])) {
      let path = [];
      while (i > 0) {
        path.push(last[i]);
        i = parents[i];
      }
      return path.reverse();
    }
    for (let j = 0; j < 5; j++) {
      const b = step(L, states[i], j);
      if (!b) continue;
      const key = code(L, b);
      if (seen.has(key)) continue;
      seen.add(key);
      states.push(b);
      last.push(j);
      parents.push(i);
    }
    states[i] = null;
  }
  return null;
}
