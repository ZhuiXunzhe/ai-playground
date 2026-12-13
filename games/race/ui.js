function mapTrack(x, y, size, live) {
  let [L, T, a, b] = bound,
    ratio = size / max(a, b),
    path = (p) => [x + (p.x - L) * ratio, y + (T - p.z) * ratio];
  c.beginPath();
  for (let i = 0; i < N; i += 4) {
    let v = path(node(i));
    if (!i) c.moveTo(...v);
    else c.lineTo(...v);
  }
  c.closePath();
  c.lineJoin = 'round';
  c.strokeStyle = '#050822';
  c.lineWidth = live ? 8 : 6;
  c.stroke();
  c.strokeStyle = live ? white : route.accent;
  c.lineWidth = live ? 3 : 2.6;
  c.stroke();
  if (live) {
    for (let q of pads) ellipse(...path(point(q.d)), 2.7, 2.7, cyan);
    for (let b of bots) {
      let p = path(point(b.d));
      ellipse(...p, 5, 5, pink);
    }
    let pos = point(player.d),
      v = path(pos);
    c.save();
    c.translate(...v);
    c.rotate(pos.yaw);
    poly(
      [
        [0, -12],
        [9, 9],
        [0, 5],
        [-9, 9],
      ],
      gold,
      navy,
      2,
    );
    c.restore();
  } else ellipse(...path(point(0)), 4, 4, gold);
}
function garage() {
  showroom();
  if (portrait) return tallGarage();
  const compact = everTouch && U < 0.87;
  let m = WX ? 64 : 48,
    bx = W * 0.611,
    bw = W - bx - m,
    a = cars[choice],
    y = (H - 648) / 2,
    body = bodyColor(choice);
  rect(0, 0, W, 215, fade(0, 215, ['#04081af3', '#0d103b00']));
  rect(0, H - 255, W, 255, fade(H - 255, 255, ['#090e2600', '#080b23fc', '#050617']));
  for (let i = 0; i < 3; i++) panel(m + i * 17, y + 13, 19, 35, i === 2 ? pink : cyan, null, 10);
  text('夜弧疾驰', m + 66, y + 30, 42, white, 'left', 900, true);
  text('N E O N    A P E X     //     W O R L D    T O U R', m + 3, y + 76, 15, cyan, 'left', 900, true);
  text('0' + (choice + 1) + '   /   08', bx - 51, y + 34, 20, white, 'right', 800, true);
  let ww = bx - m - 38;
  if (compact) {
    button('sky', bx - 392, H - 272, 157, 68, sunset ? '落日光线' : '原景光线', false, 24);
    button(
      'paint',
      bx - 225,
      H - 272,
      181,
      68,
      '车漆  ' + (paintIndex ? num(paintIndex) : '原厂'),
      false,
      24,
    );
    rect(bx - 209, H - 254, 10, 30, body);
  } else {
    panel(m, H - 224, 237, 41, '#06092099');
    text(
      everTouch ? '拖动看车  ·  点下方换车' : '拖动车身旋转   ·   ←  → 换车',
      m + 14,
      H - 202,
      16,
      white,
    );
    button('sky', bx - 365, H - 228, 138, 43, sunset ? '落日光线' : '原景光线', false, 17);
    button(
      'paint',
      bx - 217,
      H - 228,
      170,
      43,
      '车漆   ' + (paintIndex ? num(paintIndex) : '原厂'),
      false,
      18,
    );
    rect(bx - 202, H - 218, 8, 23, body);
  }
  for (let i = 0; i < 8; i++) {
    let x = m + (i * ww) / 8,
      y = H - (compact ? 191 : 171),
      v = ww / 8 - 6,
      col = i === choice ? body : cars[i].paint[1];
    buttons.push({ id: 'select' + i, x, y, a: v, b: 81 });
    panel(x, y, v, 79, i === choice ? '#e8f6ff' : '#17203b', i === choice ? cyan : '#445073', 7);
    let [L, B, h, T, R, F, A, Z, b, q, r] = shapes[i];
    c.save();
    c.translate(x + v * 0.5, y + 38);
    let scale = (v - 17) / 5;
    c.scale(scale, scale);
    poly(
      [
        [-L / 2, -0.15],
        [-L / 2, -h],
        [R, -h],
        [A, -T],
        [Z, -T],
        [F, -h],
        [L / 2, -h + 0.19],
        [L / 2, 0],
        [-L / 2, 0],
      ],
      col,
      '#131734',
      0.055,
    );
    poly(
      [
        [R + 0.18, -h],
        [A, -T + 0.05],
        [Z, -T + 0.05],
        [F - 0.12, -h],
      ],
      navy,
    );
    for (let z of [-q, q]) {
      ellipse(z, -r * 0.39, r, r, '#070c1c');
      ellipse(z, -r * 0.39, r * 0.48, r * 0.48, '#8f9dba');
    }
    c.restore();
    text(cars[i].name, x + v * 0.5, y + 60, compact ? 22 : 18, i === choice ? navy : white, 'center');
  }
  let actions = [
    ['help', '玩法'],
    ['sound', quiet ? '声音 关' : '声音 开'],
    ['share', '分享游戏'],
  ];
  if (!WX) actions.push(['full', document.fullscreenElement ? '退出全屏' : '全屏']);
  if (hasLobby()) actions.push(['lobby', '游乐场']);
  if (compact) {
    const step = ww / actions.length;
    actions.forEach(([id, s], i) => button(id, m + i * step, H - 96, step - 8, 71, s, false, 23));
  } else actions.forEach(([id, s], i) => button(id, m + i * 121, H - 76, 113, 43, s, false, 17));
  let top = y;
  panel(bx - 10, top - 8, bw + 27, 669, '#091028f5', '#52658a', 14);
  let x = bx + 19,
    wid = bw - 35;
  if (compact) {
    text(a.name, x, y + 36, 40, white, 'left', 900, true);
    text(a.role, x + 120, y + 39, 24, body);
    text(num(choice + 1) + ' / 08', x + wid, y + 39, 22, muted, 'right');
    let step = wid / 4;
    ['极速', '加速', '操控', '氮气'].forEach((key, i) => {
      let xx = x + i * step,
        val = [a.top, a.power, Math.round(a.grip * 75), '+' + a.boost][i];
      text(key, xx, y + 93, 21, muted);
      text(val, xx + step - 6, y + 130, 28, white, 'right', 800, true);
      rect(xx, y + 154, step - 9, 6, '#293356');
      rect(xx, y + 154, (step - 9) * [a.top / 335, a.power / 21, a.grip * 0.75, a.boost / 110][i], 6, body);
    });
    text(route.name, x, y + 207, 33, white, 'left', 900, true);
    text(
      (distance / 1000).toFixed(2) + ' KM  ·  ' + pads.length + ' 加速带  ·  ' + ramps.length + ' 跳台',
      x,
      y + 253,
      20,
      route.accent,
    );
    mapTrack(x + wid - 100, y + 181, 95, false);
    let rw = wid / 5;
    ['港湾', '海岛', '峡谷', '冰川', '樱山'].forEach((s, i) =>
      button('route' + i, x + rw * i, y + 288, rw - 3, 69, s, i === track, 24),
    );
    ['竞速赛', '道具赛', '计时赛', '巡回杯'].forEach((s, i) =>
      button(
        'raceMode' + i,
        x + (i * wid) / 4,
        y + 369,
        wid / 4 - 3,
        69,
        s,
        i === (tour ? 3 : trial ? 2 : itemRace ? 1 : 0),
        23,
      ),
    );
    button('laps', x, y + 450, wid * 0.23, 69, laps + ' 圈 ›', false, 24);
    button(
      'mode',
      x + wid * 0.24,
      y + 450,
      wid * 0.34,
      69,
      trial ? '追影' : hard ? '挑战' : '标准',
      false,
      24,
    );
    button('auto', x + wid * 0.59, y + 450, wid * 0.41, 69, auto ? '自动油门 ✓' : '手动油门', false, 23);
    let pb = record[keyOf()];
    text(sameRace() ? '好友目标' : '个人最佳', x, y + 550, 22, muted);
    text(
      sameRace() ? clock(target.time) : pb ? clock(pb) : '--:--.--',
      x + wid,
      y + 550,
      25,
      sameRace() ? gold : white,
      'right',
      800,
      true,
    );
    button(
      'start',
      x,
      y + 576,
      wid,
      75,
      tour ? '开始巡回杯   ››' : sameRace() ? '接受挑战   ››' : '开始比赛   ››',
      true,
      30,
    );
    return;
  }
  text(a.name, x, top + 41, 45, white, 'left', 900, true);
  text(a.code.split(' ')[0], x + 120, top + 37, 22, body, 'left', 900, true);
  text(a.role, x + wid, top + 40, 18, muted, 'right');
  let stats = [
    ['极速', a.top + ' km/h', a.top / 335],
    ['加速', a.power + ' m/s²', a.power / 21],
    ['操控', Math.round(a.grip * 75), a.grip * 0.75],
    ['氮气', '+' + a.boost + ' km/h', a.boost / 110],
  ];
  stats.forEach(([name, val, v], i) => {
    let y = top + 91 + floor(i / 2) * 56,
      X = x + (i % 2) * (wid * 0.5 + 7),
      width = wid * 0.5 - 11;
    text(name, X, y, 17, muted);
    text(val, X + width, y, 18, white, 'right', 800, true);
    rect(X, y + 16, width, 5, '#33405a');
    rect(X, y + 16, width * v, 5, body);
  });
  line(x, y + 187, x + wid, y + 187, '#38435d', 1);
  text('赛道    /   ' + num(track + 1) + '    ·    05', x, y + 213, 16, muted);
  text(route.name, x, y + 255, 32, white, 'left', 900);
  text(route.label, x, y + 291, 17, muted);
  mapTrack(x + wid - 134, y + 212, 122, false);
  let rw = wid / 5;
  routes.forEach((r, i) => {
    let X = x + rw * i,
      Y = y + 329;
    buttons.push({ id: 'route' + i, x: X, y: Y, a: rw, b: 55 });
    panel(X, Y, rw - 4, 52, i === track ? route.accent : '#1b2746', null, 6);
    text(
      ['港湾', '海岛', '峡谷', '冰川', '樱山'][i],
      X + rw / 2 - 2,
      Y + 26,
      18,
      i === track ? navy : white,
      'center',
    );
  });
  text(
    tour
      ? '五站积分赛    ·    从当前赛道出发'
      : trial
        ? '单人计时    ·    与最佳纪录的影子赛跑'
        : itemRace
          ? '抢补给箱    ·    V 或点按使用道具'
          : (distance / 1000).toFixed(2) +
            ' KM    ·    ' +
            pads.length +
            ' 条加速带    ·    ' +
            ramps.length +
            ' 处跳台',
    x,
    y + 403,
    16,
    muted,
  );
  ['竞速赛', '道具赛', '计时赛', '巡回杯'].forEach((s, i) =>
    button(
      'raceMode' + i,
      x + (i * wid) / 4,
      y + 427,
      wid / 4 - 3,
      44,
      s,
      i === (tour ? 3 : trial ? 2 : itemRace ? 1 : 0),
      17,
    ),
  );
  button('laps', x, y + 483, wid * 0.225, 44, laps + ' 圈 ›', false, 17);
  button(
    'mode',
    x + wid * 0.236,
    y + 483,
    wid * 0.35,
    44,
    trial ? '单人追影' : hard ? '难度 · 挑战' : '难度 · 标准',
    false,
    16,
  );
  button('auto', x + wid * 0.598, y + 483, wid * 0.402, 44, auto ? '自动油门 ON' : '手动油门', false, 17);
  let best = record[keyOf()];
  text(sameRace() ? '好友目标' : tour ? '首站最佳' : '个人最佳', x, y + 551, 17, muted);
  text(
    sameRace() ? clock(target.time) : best ? clock(best) : '--:--.--',
    x + wid,
    y + 551,
    19,
    sameRace() ? gold : white,
    'right',
    800,
    true,
  );
  button(
    'start',
    x - 3,
    y + 580,
    wid + 6,
    63,
    tour ? '开 始 巡 回 杯    ››' : '开 始 比 赛    ››',
    true,
    25,
  );
}
function controls() {
  let m = 58,
    y = H - 168;
  function ctl(id, x, y, w, h, title, hint, clr) {
    let hit = down(id) && !(id === 'nitro' && !boosting),
      active = (id === 'nitro' && boosting) || (id === 'drift' && drifting);
    buttons.push({ id, x, y, a: w, b: h });
    panel(x, y, w, h, hit || active ? clr : '#0b102aac', clr, 14);
    text(
      title,
      x + w * 0.5,
      y + h * (everTouch ? 0.5 : 0.423),
      title.length === 1 ? 51 : 26,
      hit || active ? navy : white,
      'center',
      900,
      true,
    );
    if (!everTouch) text(hint, x + w * 0.5, y + h * 0.79, 15, hit || active ? navy : clr, 'center');
  }
  ctl('left', m, y, 128, 120, '‹', 'A', cyan);
  ctl('right', m + 139, y, 128, 120, '›', 'D', cyan);
  ctl('brake', W - m - 372, y + 18, 108, 102, '刹车', 'S', '#ff898c');
  ctl('drift', W - m - 252, y, 120, 120, '漂移', 'SPACE', gold);
  ctl('gas', W - m - 120, y - 9, 120, 129, '油门', 'W', cyan);
  ctl(
    'nitro',
    W - m - 223,
    y - 104,
    212,
    80,
    boosting ? '喷射中' : cool > 0 ? '冷却中' : '氮气',
    'SHIFT',
    boosting || player.n >= 35 ? cyan : '#8896b6',
  );
}
function raceStatus(p) {
  return air
    ? '腾空 ' + air.toFixed(1) + 'm'
    : zoneTime > 0
      ? '加速带'
      : draft > 0.3
        ? '吸尾流'
        : down('brake')
          ? '制动中'
          : drifting
            ? '漂移 ' + Math.round(combo) + ' m'
            : boosting
              ? '氮气喷射'
              : miniTurbo > 0
                ? '出弯喷射'
                : abs(p.x) > half - 2
                  ? '路肩减速'
                  : cool > 0
                    ? '冷却 ' + cool.toFixed(1)
                    : p.n >= 35
                      ? '氮气就绪'
                      : '漂移充能';
}
function hud() {
  if (portrait) return tallHud();
  let p = player,
    margin = 57,
    Y = 32;
  panel(margin, Y, 191, 86, '#090e26d9');
  text(
    trial ? 'TT' : num(position),
    margin + 18,
    Y + 43,
    56,
    position === 1 ? gold : white,
    'left',
    900,
    true,
  );
  text(trial ? '计时' : '/ 06', margin + 99, Y + 52, 26, muted, 'left', 800, true);
  panel(margin + 182, Y, 208, 86, '#161834db');
  text('圈数   ' + lap + ' / ' + laps, margin + 214, Y + 23, 19, cyan);
  text(clock(time), margin + 212, Y + 57, 30, white, 'left', 800, true);
  panel(margin, Y + 94, 214, 174, '#040b2380', null, 10);
  mapTrack(margin + 18, Y + 108, 179, true);
  button('camera', W - (WX ? 495 : 296), Y + 3, 132, 73, '视角 ' + (cameraMode + 1), false, 22);
  if (tour || trial) {
    panel(margin + 214, Y + 97, 155, 42, '#101530be');
    text(
      tour ? '巡回杯  ' + (stage + 1) + ' / 5' : ghost.length ? '追逐最佳纪录' : '首次计时',
      margin + 290,
      Y + 118,
      18,
      gold,
      'center',
    );
  }
  if (chainLife > 0) {
    panel(W - 245, Y + 98, 191, 49, '#0a0e22ba');
    text('连击   × ' + chain, W - 150, Y + 121, 22, gold, 'center', 900, true);
    rect(W - 241, Y + 146, (180 * chainLife) / 3.4, 3, gold);
  }
  button('pause', W - (WX ? 352 : 151), Y + 3, 94, 73, 'Ⅱ', false, 25);
  let x = W / 2,
    y = H - 47;
  panel(x - 184, y - 93, 368, 130, '#080e29de', '#414b70', 22);
  text(Math.round(p.v * 3.6), x - 19, y - 46, 74, boosting ? cyan : white, 'right', 900, true);
  text('KM/H', x - 3, y - 31, 18, muted, 'left', 700, true);
  text('G ' + gear, x - 3, y - 64, 19, cyan, 'left', 900, true);
  for (let i = 0; i < 30; i++) {
    panel(x - 151 + 10 * i, y + 6, 10, 15, i < p.n * 0.3 ? (i > 24 ? gold : cyan) : '#353e60', null, 3);
  }
  rect(x - 47, y + 5, 2, 19, white);
  text('N₂O  ' + floor(p.n) + '%', x + 146, y - 31, 17, cyan, 'right');
  if (screen !== 'count') {
    let status = raceStatus(p);
    text(status, x + 146, y - 63, 16, drifting ? gold : cyan, 'right', 900, true);
  }
  let progress = clamp(p.d / total);
  rect(W * 0.38, 42, W * 0.24, 4, '#727296');
  rect(W * 0.38, 42, W * 0.24 * progress, 4, cyan);
  for (let i = 1; i < laps; i++) rect(W * (0.38 + (0.24 * i) / laps), 37, 2, 14, white);
  text(
    (sameRace() ? '目标 ' + clock(target.time) : route.name) +
      '    /    ' +
      Math.round(progress * 100) +
      '%',
    W * 0.5,
    71,
    17,
    sameRace() ? gold : white,
    'center',
  );
  let k = point(p.d + max(50, p.v * 1.1)).k;
  if (abs(k) > 0.005 && screen === 'race') {
    let xx = W / 2;
    panel(xx - 84, 104, 168, 49, '#090d29cc');
    text(k > 0 ? '右弯   ›››' : '‹‹‹   左弯', xx, 129, 23, gold, 'center', 900, true);
  }
  if (itemRace) {
    let value =
      shield > 0
        ? '护盾 ' + shield.toFixed(1)
        : slowField > 0
          ? '慢时 ' + slowField.toFixed(1)
          : '拾取补给';
    button(
      'item',
      W - 247,
      H - 371,
      195,
      78,
      slot >= 0 ? lootNames[slot] + (everTouch ? ' · 使用' : '  [ V ]') : value,
      slot >= 0,
      23,
    );
  }
  if (!everTouch) {
    panel(46, H - 96, 373, 59, '#050a21a1');
    text('A / D  转向      空格  漂移      Shift  氮气', 65, H - 66, 17, white);
    button('touch', W - 200, H - 89, 148, 45, '触控面板', false, 16);
  } else controls();
  if (screen === 'count') {
    let n = Math.ceil(count);
    glow(W / 2, H * 0.404, 171, '#2f0b4d', 0.86);
    text(
      n > 3 ? 'READY' : n,
      W / 2,
      H * 0.395,
      n > 3 ? 64 : 122 + 26 * (count % 1),
      white,
      'center',
      900,
      true,
    );
    panel(W / 2 - 234, H * 0.497, 468, 44, '#090e2bdc');
    text(
      auto ? '自动油门已开   ·   转向时按住漂移' : '按住油门起步   ·   转向时按住漂移',
      W / 2,
      H * 0.527,
      20,
      cyan,
      'center',
    );
  }
}
function modal() {
  if (portrait) return tallModal();
  rect(0, 0, W, H, '#040519ba');
  let x = W / 2,
    y = H / 2;
  if (screen === 'result') {
    if (position <= 3 || trial)
      for (let j = 0; j < 74; j++) {
        c.save();
        c.translate(mod(j * 373 + t * 72, W), mod(j * 137 + t * (60 + 7 * (j % 8)), H));
        c.rotate(j + t * 2.7);
        rect(0, 0, 6, 14, [gold, pink, cyan][j % 3]);
        c.restore();
      }
    panel(x - 467, y - 301, 934, 604, '#0c1230f5', '#696baf', 33);
    text(
      trial
        ? '计时完成'
        : tour
          ? stage === 4
            ? '巡回总排名   #' + (standings.filter((v) => v > tourPoints).length + 1)
            : '巡回杯  ' + (stage + 1) + ' / 5'
          : position === 1
            ? '冠军冲线'
            : '比赛完成',
      x - 397,
      y - 225,
      41,
      cyan,
      'left',
      900,
      true,
    );
    text(
      trial ? 'TT' : tour && stage === 4 ? '本站 P' + position : 'P' + position,
      x - 405,
      y - 102,
      tour && stage === 4 ? 71 : 134,
      white,
      'left',
      900,
      true,
    );
    text(
      route.name +
        '  /  ' +
        car.name +
        '  /  ' +
        (trial ? '计时' : itemRace ? '道具' : hard ? '挑战' : '标准'),
      x - 397,
      y + 3,
      20,
      muted,
    );
    text(clock(finishTime), x - 397, y + 64, 51, white, 'left', 900, true);
    text(result.isNew ? '★  个人最佳' : '最佳  ' + clock(best), x - 397, y + 117, 22, gold);
    if (trial) {
      [
        ['加速带命中', fuelHits],
        ['飞跃跳台', jumps],
        ['最长连击', bestChain],
        ['漂移里程', Math.round(driftMeters) + ' m'],
        ['个人影子', result.noGhost ? '空间不足' : result.isNew ? '已刷新' : '保留最佳'],
      ].forEach(([s, v], i) => {
        text(s, x + 8, y - 210 + i * 55, 21, muted);
        text(v, x + 379, y - 210 + i * 55, 23, cyan, 'right');
      });
    } else {
      text(tour ? '车手  /  巡回积分' : '车手', x + 9, y - 231, 19, muted);
      text(tour ? '累计得分' : '时间 / 进度', x + 392, y - 231, 18, muted, 'right');
      (tour ? rankings.slice().sort((a, b) => standings[b.id] - standings[a.id]) : rankings).forEach(
        (o, i) => {
          let yy = y - 181 + i * 42;
          rect(x, yy - 17, 398, 37, o === player ? '#255666' : '#1b2343');
          text(num(i + 1) + '    ' + o.name, x + 12, yy, 19, o === player ? cyan : white);
          text(
            tour
              ? standings[o.id] + ' 分'
              : o.finish
                ? clock(o.finish)
                : Math.floor((o.d / total) * 100) + '%',
            x + 382,
            yy,
            19,
            white,
            'right',
          );
        },
      );
    }
    splits.forEach((s, i) =>
      text(
        'LAP  ' + (i + 1) + '    ' + clock(s),
        x + 6,
        y + 79 + i * 32,
        20,
        s === min(...splits) ? cyan : muted,
      ),
    );
    if (!sameRace())
      text(
        (tour ? '总分 ' + tourPoints + '    ' : itemRace ? '补给 ' + itemCount + '    ' : '') +
          '加速带 ' +
          fuelHits +
          '    飞跃 ' +
          jumps +
          '    最高连击 ×' +
          bestChain,
        x - 397,
        y + 153,
        17,
        cyan,
      );
    if (sameRace()) {
      let diff = floor(finishTime * 100 + 0.0001) - Math.round(target.time * 100);
      text(
        diff === 0
          ? '追平好友！'
          : (diff < 0 ? '领先好友 ' : '落后好友 ') + (abs(diff) / 100).toFixed(2) + ' 秒',
        x - 397,
        y + 153,
        19,
        cyan,
      );
    }
    button('garage', x - 402, y + 189, 177, 68, '返回选车', false, 20);
    if (WX) button('share', x - 208, y + 189, 312, 68, '发起好友挑战');
    else {
      button('share', x - 213, y + 189, 138, 68, '存战报', false, 20);
      button('invite', x - 63, y + 189, 177, 68, '分享挑战', false, 20);
    }
    button(
      tour && stage < 4 ? 'next' : 'retry',
      x + 128,
      y + 189,
      274,
      68,
      tour ? (stage < 4 ? '下一站    ››' : '重赛巡回杯') : '再跑一场    ››',
      true,
    );
  } else if (screen === 'pause') {
    panel(x - 270, y - 239, 540, 478, '#0b112ef5', '#5b6795');
    text('暂停比赛', x, y - 174, 38, white, 'center');
    button('resume', x - 184, y - 108, 368, 64, '继续驾驶', true);
    button('retry', x - 184, y - 31, 368, 60, '重新开始');
    button('garage', x - 184, y + 44, 368, 57, '返回选车');
    button('sound', x - 184, y + 119, 368, 54, quiet ? '声音 关' : '声音 开');
  } else {
    panel(x - 421, y - 282, 842, 564, '#0c1230f5', '#696baf', 30);
    text('驾驶指南', x - 346, y - 213, 37, cyan);
    text(route.name + '    /    ' + laps + ' 圈', x + 343, y - 211, 20, muted, 'right');
    let rows = everTouch
      ? touchHelp
      : [
          ['方向', 'A / D 或 ← → 转向，C 切视角，Esc 暂停'],
          ['油门', 'W / ↑ 加速，S / ↓ 刹车，可在车库切换自动油门'],
          ['漂移', '超过 65 km/h，转向时按空格，滑行蓄氮'],
          ['喷射', '漂移 0.36 秒后松开可小喷，Shift 消耗 35% 氮气'],
          ['连击', '蓝色踏板加速，黄坡飞跃，落地时点 W 追加喷射'],
          ['道具', '道具赛驶过补给箱，按 V 或点右侧道具按钮使用'],
        ];
    rows.forEach(([name, s], i) => {
      let z = y - 141 + i * 49;
      text(name, x - 345, z, 21, gold);
      text(s, x - 244, z, 20, white, 'left', 500);
    });
    button('garage', x - 160, y + 171, 320, 66, '回到车库', true);
  }
}
function draw() {
  transform();
  c.clearRect(0, 0, W + 1, H + 1);
  buttons = [];
  if (worldTrack !== track) buildTrack();
  c.lineJoin = 'round';
  if (screen === 'garage' || screen === 'help') garage();
  else {
    raceView();
    if (screen === 'race' || screen === 'count') hud();
  }
  if (['pause', 'result', 'help'].includes(screen)) {
    buttons = [];
    modal();
  }
  if (toastEnd > t) {
    let x = W / 2,
      y = screen === 'race' ? (portrait ? H * 0.24 : H * 0.275) : H * 0.1;
    panel(x - 258, y - 26, 516, 52, '#060824ec');
    text(toast, x, y, portrait ? 26 : 22, white, 'center', 800, true);
  }
  hudDraw();
}
