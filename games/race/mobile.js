const hasLobby = () =>
  !WX && document.documentElement.hasAttribute('data-arcade') && location.protocol !== 'file:';
const touchHelp = [
  ['转向', '左手按方向，滑到另一侧可以反打。'],
  ['油门', '自动加速，左侧刹车。倒数结束前点亮起的小喷。'],
  ['漂移', '超过 65 km/h，转向时用右手按住漂移。'],
  ['出弯', '漂移半秒后松手，点小喷补速或点氮气双喷。'],
  ['跳台', '黄坡落地后点小喷。手动油门也能补喷。'],
  ['道具', '道具赛拾取补给，点右侧发光的道具。'],
];
// 左侧的触区相接，手指可以贴着屏幕反打。右侧把漂移放在拇指自然落点，喷射键沿内弧排布。
function controls() {
  const s = clamp(0.55 / U, 0.84, 1.12);
  const sx = 45 * s;
  function hit(id, x, y, a, b) {
    buttons.push({ id, x, y, a, b });
  }
  for (let i = 0; i < 2; i++) {
    const id = i ? 'right' : 'left',
      x = sx + i * 165 * s,
      y = H - 214 * s,
      held = down(id);
    hit(id, x, y - 5 * s, 165 * s, 176 * s);
    c.save();
    c.translate(x + 82 * s, y + 79 * s);
    c.scale(i ? s : -s, s);
    const border = [
      [-62, -75],
      [54, -75],
      [77, -52],
      [77, 52],
      [54, 75],
      [-62, 75],
      [-77, 60],
      [-77, -60],
    ];
    poly(border, held ? cyan : fade(-75, 150, ['#212f52cd', '#0a1430ad']), held ? white : '#aeeffeac', 4);
    poly(
      [
        [-33, -37],
        [-4, -37],
        [34, 0],
        [-4, 37],
        [-33, 37],
        [4, 0],
      ],
      held ? navy : white,
    );
    line(-29, 60, 29, 60, held ? navy : cyan, 4);
    c.restore();
  }
  const bx = sx + 10 * s,
    by = H - 332 * s;
  hit('brake', bx, by, 169 * s, 103 * s);
  panel(bx, by, 169 * s, 95 * s, down('brake') ? '#ff9c9e' : '#1b142edb', '#ffabad');
  text('刹车', bx + 84 * s, by + 47 * s, 30 * s, down('brake') ? navy : '#ffcfcb', 'center', 800);

  function disc(id, dx, dy, r, label, hint, color, on, fill) {
    const x = W - dx * s,
      y = H - dy * s;
    const lit = on || down(id);
    hit(id, x - r * s, y - r * s, 2 * r * s, 2 * r * s);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (lit) glow(0, 0, r * 1.5, color, 0.47);
    ellipse(0, 0, r, r, '#071027ac');
    ellipse(
      0,
      0,
      r - 7,
      r - 7,
      lit ? fade(-r, r * 2, [white, color, color]) : fade(-r, r * 2, ['#263555d9', '#081432a8']),
    );
    const arc = (rad, part, stroke, width) => {
      c.beginPath();
      c.arc(0, 0, rad, -PI / 2, TAU * clamp(part) - PI / 2);
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    };
    arc(r - 7, 1, lit ? white : color + 'a0', 3);
    if (fill > 0) arc(r - 4, fill, lit ? white : color, 7);
    const ink = lit ? navy : white;
    text(label, 0, hint ? 9 : -2, id === 'drift' ? 41 : id === 'item' ? 26 : 32, ink, 'center', 900, true);
    if (hint) text(hint, 0, -r * 0.36, 19, lit ? navy : color, 'center', 900, true);
    if (id === 'drift')
      for (let i = -1; i <= 1; i++) panel(i * 16 - 6, 45, 13, 12, lit ? navy : color, null, 5);
    c.restore();
  }
  const nitroReady = player.n >= 35 && !cool;
  const launchWindow = screen === 'count' && count < 0.37;
  const extra = perfect > 0 || launchWindow;
  disc('drift', 143, 142, 94, '漂移', 'DRIFT', gold, drifting, drifting ? driftTime / 0.36 : 0);
  disc(
    'nitro',
    135,
    318,
    68,
    cool > 0 && !boosting ? cool.toFixed(1) : '氮气',
    'N₂O',
    nitroReady || boosting ? cyan : muted,
    boosting,
    boosting ? boostTime / (choice === 2 ? 2.28 : 1.98) : cool ? 1 - cool / 2.75 : player.n / 35,
  );
  disc(
    'gas',
    324,
    135,
    70,
    auto || extra ? '小喷' : '油门',
    extra ? 'GO!' : auto ? 'JET' : 'GAS',
    extra ? gold : cyan,
    extra,
    launchWindow ? count / 0.37 : perfect / 0.42,
  );
  if (itemRace)
    disc(
      'item',
      312,
      298,
      65,
      slot >= 0 ? lootNames[slot] : shield > 0 ? '护盾' : slowField > 0 ? '慢时' : '道具',
      '',
      '#c7a9ff',
      slot >= 0,
      shield / 6 || slowField / 3.7,
    );
}
function tallGarage() {
  const a = cars[choice],
    body = bodyColor(choice),
    X = W / 2,
    base = H - 740,
    L = X - 326,
    R = X + 326,
    small = base < 610;
  rect(0, 0, W, base * 0.56, fade(0, base * 0.56, ['#030721f2', '#06082000']));
  rect(0, base - 158, W, H - base + 158, fade(base - 158, 230, ['#070c2100', '#080e27f9', '#080c21']));
  for (let i = 0; i < 3; i++) panel(L + 15 * i, 45, 16, 34, i === 2 ? pink : cyan, null, 9);
  text('夜弧疾驰', L + 58, 61, 38, white, 'left', 900, true);
  button('help', R - 327, 25, 100, 72, '玩法', false, 23);
  button('sound', R - 217, 25, 100, 72, quiet ? '静音' : '有声', false, 23);
  button('share', R - 107, 25, 107, 72, '分享', false, 23);
  if (!small) {
    text('NEON  APEX   /   WORLD  TOUR', L, 109, 19, cyan, 'left', 900, true);
    text(num(choice + 1) + '  /  08', R, 137, 24, white, 'right', 900, true);
  }
  let cy = base * 0.53;
  button('previous', L - 13, cy - 50, 80, 100, '‹', false, 54);
  button('forward', R - 67, cy - 50, 80, 100, '›', false, 54);
  if (base > 680) text('拖动车身旋转', X, cy + 186, 22, white, 'center', 500);
  let y = base - 48;
  text(a.name, L, y, 52, white, 'left', 900, true);
  text(small ? num(choice + 1) + ' / 08' : a.role, L + 125, y + 3, 24, body);
  button('sky', R - 313, y - 34, 143, 70, sunset ? '落日' : '原景', false, 24);
  button('paint', R - 160, y - 34, 160, 70, paintIndex ? '色号 ' + num(paintIndex) : '原厂色', false, 24);
  rect(R - 144, y - 12, 9, 24, body);
  ['极速', '加速', '操控', '氮气'].forEach((key, i) => {
    let x = L + i * 166,
      pct = [a.top / 335, a.power / 21, a.grip * 0.75, a.boost / 110][i];
    text(key, x, base + 43, 22, muted);
    text(
      [a.top, a.power, Math.round(a.grip * 75), '+' + a.boost][i],
      x + 143,
      base + 43,
      27,
      white,
      'right',
      800,
      true,
    );
    rect(x, base + 71, 143, 7, '#293356');
    rect(x, base + 71, 143 * pct, 7, body);
  });
  for (let i = 0; i < 8; i++) rect(X - 121 + i * 31, base + 105, 24, 5, i === choice ? cyan : '#364061');
  y = base + 156;
  text(
    '赛道   ' + num(track + 1) + '   /   05      ' + (distance / 1000).toFixed(2) + '  KM',
    L,
    y,
    21,
    muted,
  );
  text(route.name, L, y + 59, 42, white, 'left', 900, true);
  text(pads.length + ' 条加速带   ·   ' + ramps.length + ' 座跳台', L + 204, y + 64, 21, route.accent);
  mapTrack(R - 122, y - 21, 109, false);
  const row = (ids, names, y, active = -1) => {
    let step = 662 / names.length;
    names.forEach((s, i) => button(ids[i], L + i * step, y, step - 10, 75, s, i === active, 25));
  };
  row(
    routes.map((_, i) => 'route' + i),
    ['港湾', '海岛', '峡谷', '冰川', '樱山'],
    base + 262,
    track,
  );
  row(
    [0, 1, 2, 3].map((i) => 'raceMode' + i),
    ['竞速赛', '道具赛', '计时赛', '巡回杯'],
    base + 353,
    tour ? 3 : trial ? 2 : itemRace ? 1 : 0,
  );
  button('laps', L, base + 444, 152, 77, laps + ' 圈 ›', false, 25);
  button(
    'mode',
    L + 162,
    base + 444,
    231,
    77,
    trial ? '单人追影' : hard ? '挑战难度' : '标准难度',
    false,
    25,
  );
  button('auto', L + 403, base + 444, 249, 77, auto ? '自动油门  ✓' : '手动油门', false, 25);
  let goal = sameRace(),
    pb = record[keyOf()];
  text(
    goal
      ? '好友挑战  ·  目标时间'
      : tour
        ? '巡回杯  ·  首站最佳'
        : trial
          ? '追逐影子  ·  最佳'
          : itemRace
            ? '补给争夺  ·  最佳'
            : '个人最佳',
    L,
    base + 565,
    24,
    goal ? gold : muted,
  );
  text(
    goal ? clock(target.time) : pb ? clock(pb) : '--:--.--',
    R,
    base + 565,
    30,
    goal ? gold : white,
    'right',
    900,
    true,
  );
  if (hasLobby()) button('lobby', L, base + 611, 170, 98, '‹ 游乐场', false, 26);
  let dx = hasLobby() ? 183 : 0;
  button(
    'start',
    L + dx,
    base + 611,
    652 - dx,
    98,
    tour ? '开始巡回杯   ››' : goal ? '接受挑战   ››' : '开始比赛   ››',
    true,
    33,
  );
}
function tallHud() {
  let x = W / 2,
    p = player,
    y = H - 266,
    progress = clamp(p.d / total);
  rect(0, 0, W, 304, fade(0, 304, ['#040720ed', '#050b2600']));
  rect(0, H - 438, W, 438, fade(H - 438, 438, ['#04072000', '#050b26f3']));
  text(trial ? 'TT' : num(position), 37, 72, 74, position === 1 ? gold : white, 'left', 900, true);
  text(trial ? '计时' : '/ 06', 137, 85, 26, muted, 'left', 800, true);
  text('圈数   ' + lap + ' / ' + laps, 238, 48, 23, cyan);
  text(clock(time), 234, 92, 35, white, 'left', 800, true);
  let off = WX ? 96 : 0;
  button('camera', W - 265, 32 + off, 133, 80, '视角 ' + (cameraMode + 1), false, 23);
  button('pause', W - 120, 32 + off, 90, 80, 'Ⅱ', false, 29);
  rect(34, 138, W - 68, 6, '#5d6681');
  rect(34, 138, (W - 68) * progress, 6, cyan);
  for (let i = 1; i < laps; i++) rect(34 + ((W - 68) * i) / laps, 132, 3, 18, white);
  panel(28, 170, 216, 196, '#060c247c', null, 11);
  mapTrack(48, 187, 177, true);
  let label = sameRace()
    ? '目标 ' + clock(target.time)
    : tour
      ? '巡回杯 ' + (stage + 1) + ' / 5'
      : trial && ghost.length
        ? '追逐最佳纪录'
        : route.name;
  text(
    label + '  ·  ' + floor(progress * 100) + '%',
    W - 33,
    192 + off,
    25,
    sameRace() ? gold : white,
    'right',
  );
  if (chainLife > 0) {
    text('连击   × ' + chain, W - 38, 249 + off, 32, gold, 'right', 900, true);
    rect(W - 193, 278 + off, (158 * chainLife) / 3.4, 5, gold);
  }
  let k = point(p.d + max(50, p.v * 1.1)).k;
  if (abs(k) > 0.005 && screen === 'race') {
    panel(x - 97, H * 0.315 - 29, 194, 58, '#090d29c7');
    text(k > 0 ? '右弯   ›››' : '‹‹‹   左弯', x, H * 0.315, 28, gold, 'center', 900, true);
  }
  // 右拇指切换喷射和漂移时不遮住赛车，左右键可以连续滑动。
  let left = x - 334,
    right = x + 334;
  panel(x - 159, y - 170, 318, 179, '#04082095', null, 16);
  text(Math.round(p.v * 3.6), x - 9, y - 118, 83, boosting ? cyan : white, 'right', 900, true);
  text('G ' + gear, x + 5, y - 138, 25, cyan, 'left', 900, true);
  text('KM/H', x + 5, y - 102, 23, white, 'left', 800, true);
  text(raceStatus(p), x, y - 53, 24, drifting ? gold : white, 'center', 900);
  for (let i = 0; i < 30; i++)
    panel(x - 149 + i * 10, y - 23, 10, 15, i < p.n * 0.3 ? (i > 24 ? gold : cyan) : '#475375', null, 3);
  rect(x - 46, y - 25, 2, 20, white);
  function pad(id, X, Y, a, b, s, col = cyan, size = 31) {
    let hit = down(id) || (id === 'nitro' && boosting) || (id === 'drift' && drifting);
    buttons.push({ id, x: X, y: Y, a, b });
    panel(X, Y, a, b, hit ? col : '#090e27ba', col, 16);
    text(s, X + a / 2, Y + b * 0.5, size, hit ? navy : white, 'center', 900, true);
  }
  pad('left', left, y + 41, 147, 168, '‹', cyan, 83);
  pad('right', left + 156, y + 41, 147, 168, '›', cyan, 83);
  pad('drift', right - 310, y + 41, 150, 168, '漂移', gold, 35);
  pad('gas', right - 151, y + 41, 151, 168, '油门');
  pad('brake', left, y - 98, 161, 119, '刹车', '#ff999d', 29);
  pad(
    'nitro',
    right - 168,
    y - 98,
    168,
    119,
    boosting ? '喷射中' : cool > 0 ? '冷却' : '氮气 ' + floor(p.n),
    p.n >= 35 ? cyan : muted,
    28,
  );
  if (itemRace)
    button(
      'item',
      right - 181,
      y - 213,
      181,
      92,
      slot >= 0
        ? lootNames[slot] + ' ›'
        : shield > 0
          ? '护盾 ' + shield.toFixed(1)
          : slowField > 0
            ? '慢时 ' + slowField.toFixed(1)
            : '拾取补给',
      slot >= 0,
      25,
    );
  if (screen === 'count') {
    let n = Math.ceil(count);
    glow(x, H * 0.375, 184, '#2f0b4d', 0.91);
    text(n > 3 ? 'READY' : n, x, H * 0.36, n > 3 ? 80 : 146 + 26 * (count % 1), white, 'center', 900, true);
    panel(x - 300, H * 0.44 - 28, 600, 59, '#070d30e3');
    text(
      auto ? '自动加速  ·  左手转向，右手漂移' : '按住油门  ·  左手转向，右手漂移',
      x,
      H * 0.44,
      27,
      cyan,
      'center',
    );
  }
}
function tallModal() {
  rect(0, 0, W, H, '#040519ac');
  let x = W / 2,
    y = H / 2,
    l = x - 294,
    r = x + 294;
  const bg = (h) => panel(x - 327, y - h / 2, 654, h, '#0b122df9', '#646bae', 20);
  if (screen === 'pause') {
    bg(670);
    text('暂停比赛', x, y - 230, 48, white, 'center', 900, true);
    [
      ['resume', '继续驾驶'],
      ['retry', '重新开始'],
      ['garage', '返回车库'],
      ['sound', quiet ? '声音 关' : '声音 开'],
    ].forEach(([id, s], i) => button(id, l + 50, y - 140 + 110 * i, 488, 92, s, !i, 30));
    return;
  }
  if (screen === 'help') {
    bg(1000);
    text('驾驶指南', l, y - 419, 45, cyan, 'left', 900, true);
    touchHelp.forEach(([name, s], i) => {
      let z = y - 324 + i * 111;
      text(name, l, z, 27, gold);
      text(s, l, z + 47, 26, white, 'left', 500);
    });
    button('garage', l, y + 348, 588, 96, '回到车库', true, 30);
    return;
  }
  bg(1100);
  text(
    trial
      ? '计时完成'
      : tour
        ? stage === 4
          ? '总排名  #' + (standings.filter((v) => v > tourPoints).length + 1)
          : '巡回杯  ' + (stage + 1) + ' / 5'
        : position === 1
          ? '冠军冲线'
          : '比赛完成',
    l,
    y - 480,
    41,
    cyan,
    'left',
    900,
    true,
  );
  text(route.name + '  /  ' + car.name, r, y - 475, 24, muted, 'right');
  text(trial ? 'TT' : 'P' + position, l, y - 358, 102, white, 'left', 900, true);
  text(clock(finishTime), r, y - 365, 64, white, 'right', 900, true);
  text(result.isNew ? '★  个人最佳' : '最佳  ' + clock(best), r, y - 302, 26, gold, 'right');
  if (trial) {
    [
      ['加速带命中', fuelHits],
      ['飞跃跳台', jumps],
      ['最长连击', bestChain],
      ['漂移里程', Math.round(driftMeters) + ' m'],
      ['个人影子', result.noGhost ? '无法保存' : result.isNew ? '已刷新' : '保留最佳'],
    ].forEach(([s, v], i) => {
      text(s, l, y - 223 + i * 55, 28, muted);
      text(v, r, y - 223 + i * 55, 28, cyan, 'right');
    });
  } else {
    let list = tour ? rankings.slice().sort((a, b) => standings[b.id] - standings[a.id]) : rankings;
    list.forEach((o, i) => {
      let yy = y - 221 + i * 53;
      rect(l, yy - 23, 588, 47, o === player ? '#225567' : '#182444');
      text(num(i + 1) + '    ' + o.name, l + 19, yy, 27, o === player ? cyan : white);
      text(
        tour ? standings[o.id] + ' 分' : o.finish ? clock(o.finish) : floor((o.d / total) * 100) + '%',
        r - 16,
        yy,
        26,
        white,
        'right',
      );
    });
  }
  splits.forEach((s, i) => {
    text('第 ' + (i + 1) + ' 圈', l, y + 114 + i * 39, 25, muted);
    text(clock(s), r, y + 114 + i * 39, 26, s === min(...splits) ? cyan : white, 'right', 800, true);
  });
  let diff = sameRace() ? floor(finishTime * 100 + 0.0001) - Math.round(target.time * 100) : 0;
  text(
    sameRace()
      ? diff === 0
        ? '追平好友！'
        : (diff < 0 ? '领先好友 ' : '落后好友 ') + (abs(diff) / 100).toFixed(2) + ' 秒'
      : '加速带 ' + fuelHits + '   ·   飞跃 ' + jumps + '   ·   最高连击 ×' + bestChain,
    x,
    y + 256,
    26,
    sameRace() ? gold : cyan,
    'center',
  );
  button('garage', l, y + 308, 177, 85, '选车', false, 28);
  if (WX) button('share', l + 194, y + 308, 394, 85, '好友挑战', false, 28);
  else {
    button('share', l + 190, y + 308, 170, 85, '存战报', false, 27);
    button('invite', l + 373, y + 308, 215, 85, '分享挑战', false, 27);
  }
  button(
    tour && stage < 4 ? 'next' : 'retry',
    l,
    y + 411,
    588,
    94,
    tour ? (stage < 4 ? '下一站    ››' : '重赛巡回杯') : '再跑一场    ››',
    true,
    33,
  );
}
