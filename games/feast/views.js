function setTransform() {
  c.setTransform(dpr * scale, 0, 0, dpr * scale, left * dpr * scale, topPad * dpr * scale);
  c.lineJoin = 'round';
  c.lineCap = 'round';
}
function resize() {
  let bounds = $('#safe').getBoundingClientRect(),
    w = bounds.width,
    h = bounds.height;
  if (w < 1 || h < 1) return;
  wide = w / h >= 1.16;
  W = wide ? 886 : 420;
  H = wide ? clamp((h * W) / w, 464, 656) : clamp((h * W) / w, 718, 973);
  scale = min(w / W, h / H);
  sw = innerWidth / scale;
  sh = innerHeight / scale;
  left = (bounds.left + (w - scale * W) / 2) / scale;
  topPad = (bounds.top + (h - scale * H) / 2) / scale;
  dpr = min(2, devicePixelRatio || 1, 2048 / max(innerWidth, innerHeight));
  cv.width = round(innerWidth * dpr);
  cv.height = round(innerHeight * dpr);
  setTransform();
  bg();
  buttons = [];
  keySig = '';
  render(0);
}
function hit(id, label, x, y, w, h) {
  buttons.push({ id, label, x: x - w / 2, y: y - h / 2, w, h });
}
function button(id, label, x, y, w, h, col = cream, size = 18) {
  hit(id, label, x, y, w, h);
  let down = pressed === id && holdUntil > clock ? 3 : 0,
    r = min(20, h / 2);
  box(x - w / 2, y - h / 2 + 5, w, h, r, '#7b3948', ink, 3.4);
  box(x - w / 2, y - h / 2 + down, w, h, r, col, ink, 3.1);
  line(
    x - w / 2 + r * 0.86,
    y - h / 2 + 5 + down,
    x + w / 2 - r * 0.86,
    y - h / 2 + 5 + down,
    '#ffffff6c',
    2.1,
  );
  text(label, x, y + 1 + down, size, ink, 900);
}
function roundButton(id, x, y, icon, label) {
  hit(id, label, x, y, 50, 49);
  local(x, y, pressed === id && holdUntil > clock ? 0.89 : 1);
  disk(0, 3, 20, '#8e4552', ink, 2.4);
  disk(0, 0, 20, cream, ink, 2.5);
  if (icon === 'music') {
    path('M-11 -4L-6 -4L0 -10V10L-6 4H-11Z', ink);
    if (saved.quiet) {
      line(5, -4, 12, 4, ink, 2.5);
      line(5, 4, 12, -4, ink, 2.5);
    } else {
      path('M4 -5Q10 0 4 5M8 -9Q17 0 8 9', null, ink, 2.3);
    }
  } else if (icon === 'pause') {
    box(-8, -10, 6, 20, 2, ink);
    box(2, -10, 6, 20, 2, ink);
  } else if (icon === 'back') {
    path('M1 -9L-8 0L1 9M-7 0H10', null, ink, 3.3);
  } else text(icon, 0, 1, 24, ink, 900);
  end();
}
function mark(x, y, z = 1) {
  local(x, y, z, -0.048);
  box(-151, -6, 302, 68, 16, '#b64443', ink, 4);
  box(-146, -11, 292, 66, 14, '#ff604f', ink, 2.5);
  for (let i = 0; i < 14; i++) {
    disk(-129 + i * 20, 46, 2.6, i % 2 ? gold : cream);
  }
  let words = '怪兽夜市';
  for (let layer = 0; layer < 3; layer++)
    for (let i = 0; i < 4; i++) {
      local((i - 1.5) * 66, -6 + sin(i * 3.4) * 5, 1, (i - 1.5) * 0.058);
      let fillColor = i < 2 ? '#fff3c6' : '#ffe253';
      text(
        words[i],
        0,
        layer === 0 ? 5 : 0,
        63,
        layer === 0 ? '#ac4a3c' : fillColor,
        1000,
        [ink, ink, fillColor][layer],
        [11, 8, 1.7][layer],
      );
      end();
    }
  for (let i of [-1, 1]) star(i * 154, -6, 15, '#ffec70', 5, i * 0.22, ink, 3);
  box(-81, 58, 162, 25, 12, ink);
  text('星 灯 小 串  ·  12 单', 0, 71, 13, '#ffe481');
  end();
}
function mainMenu() {
  let x = wide ? 661 : 210,
    by = wide ? H * 0.625 : H - 172;
  let sceneY = wide ? H * 0.565 : clamp(H * 0.476, 322, H - 315);
  lanterns(
    saved.stall,
    wide ? 213 : 210,
    wide ? sceneY - 164 : min(sceneY - 110, H * 0.29),
    165,
    wide ? 1.13 : 0.96,
  );
  group(wide ? 213 : 210, sceneY, wide ? min(1.16, H / 430) : min(1.04, (H - 385) / 337));
  if (wide) {
    box(432, 65, 454, H - 87, 30, '#181b47a6', '#ffc868a3', 2);
  }
  mark(x, wide ? H * 0.274 : min(132, H * 0.154), wide ? min(1.06, H / 500) : 1.02);
  let message = challenge?.goal
    ? '好友挑战　' + challenge.goal + ' 分'
    : challenge
      ? '好友同局　12 单挑战'
      : saved.best
        ? '夜市最高　' + saved.best + ' 分'
        : '读表情，串美味，卡准金心赚小费';
  box(x - 152, by - 78, 304, 34, 17, '#2b183df5', '#ffa95e', 1.6);
  text(message, x, by - 61, 15, '#fff0c5');
  button('rush', challenge ? '应战开摊　›' : '开摊营业　›', x, by, 316, 66, gold, 26);
  star(x - 123, by, 12, '#ff7754', 4, 0.14, ink, 1.6);
  star(x + 123, by, 12, '#ff7754', 4, 0.14, ink, 1.6);
  let row = by + 76;
  button('practice', '练习', x - 111, row, 94, 50, cream, 17);
  button('book', '手帐 ' + saved.seen.length + '/9', x, row, 112, 50, '#bbf3df', 16);
  button('share', '约战', x + 111, row, 94, 50, '#ffbdb2', 17);
  let footer = challenge
    ? '退出好友挑战'
    : volatile
      ? '进度仅保留在当前页面'
      : '每晚换一套订单  ·  点约战邀请朋友';
  text(footer, x, by + 126, 14, cream, 700, ink, 4);
  if (challenge) hit('daily', footer, x, by + 126, 225, 42);
  if (location.protocol !== 'file:') button('lobby', '‹ 游乐场', 61, 30, 94, 39, cream, 15);
  button('stall', '我的摊位  ' + saved.stars, 205, 30, 154, 39, stalls[saved.stall].light, 15);
  starCoin(145, 30, 10);
  roundButton('help', W - 92, 30, '?', '玩法说明');
  roundButton('sound', W - 34, 30, 'music', saved.quiet ? '开启声音' : '关闭声音');
}
function layout() {
  let cx = wide ? 218 : 210,
    u = wide ? 661 : 210;
  let bottom = H - 45;
  let gridH = wide ? min(108, (H - 283) / 2) : min(105, H * 0.123);
  let y2 = bottom - 47 - gridH / 2,
    y1 = y2 - gridH - 12,
    skewerY = y1 - gridH / 2 - 62;
  let cy = wide ? H * 0.63 : (skewerY + 117) * 0.5;
  let len = state?.o.list.length || 2,
    step = min(55, 308 / (len - 0.01));
  return { cx, cy, u, bottom, gridH, y1, y2, skewerY, sx: u - ((len - 1) * step) / 2, step };
}
function hud() {
  let s = state,
    cx = wide ? 218 : 210;
  box(cx - 202, 9, 404, 55, 19, '#261b44ee', '#f6b17b', 2);
  text((s.practice ? '练 ' : '') + (s.i + 1) + ' / 12 单', cx - 150, 36, 15, '#ffe699');
  text(s.points + ' 分', cx - 48, 36, 20, cream);
  if (!s.practice) {
    for (let j = 0; j < 3; j++) heart(cx + 28 + j * 24, 36, 10, j < s.lives ? '#ff6b73' : '#7c5069');
  } else text('不限时', cx + 53, 36, 15, mint);
  starCoin(cx + 107, 36, 10);
  text(s.earnings, cx + 129, 36, 16, gold);
  roundButton('pause', cx + 166, 34, 'pause', '暂停');
  let y = 73;
  box(cx - 181, y, 362, 9, 5, '#302044', ink, 1);
  let frac = s.practice ? 1 : s.remaining / s.o.patience;
  if (frac > 0.003) box(cx - 181, y, 362 * frac, 9, 5, frac < 0.28 ? rose : mint);
  if (!s.practice && frac < 0.32) {
    box(cx - 149, y - 16, 298, 17, 8, '#5a1d38');
    text('还有 ' + Math.ceil(s.remaining) + ' 秒', cx, y - 6, 13, '#ffdb66');
  }
}
function ticket(p) {
  let s = state,
    o = s.o,
    react = s.react,
    n = o.list.length,
    hidden = o.mask >= 0;
  let x = p.cx;
  let y = wide ? 147 : 139;
  let w = 372;
  local(x, y);
  path('M-13 36L9 61L20 36Z', cream, ink, 3);
  box(-w / 2, -47, w, 93, 17, cream, ink, 3);
  let order = o.flip ? '倒着串  ←' : '照着串  →';
  text(
    react ? react.details : order,
    -169,
    -26,
    react ? 16 : 15,
    react ? (react.ok ? '#12826a' : '#d73843') : o.flip ? '#c43541' : ink,
    850,
    null,
    null,
    'left',
  );
  if (!react) {
    let phase = marketPhases[floor(s.i / 4)];
    let banner = (s.i % 4 === 0 && clock - s.enter < 2) || s.streak < 1;
    let status = banner ? phase.name : s.streak + ' 连单';
    box(-57, -39, 91, 26, 13, banner ? '#ffdbc1' : s.streak >= 3 ? '#fa6d44' : '#ffca59');
    text(status, -11, -25, 14, ink);
    let msg = hidden ? (hinted(s) ? '？ 选' + tastes[o.taste] + '类' : '？ 看表情') : guests[o.who][0];
    box(49, -39, 123, 26, 13, hidden ? (hinted(s) ? paint[o.taste] : '#e2c3f1') : gold);
    text(msg, 110, -25, 14);
  } else {
    text(
      react.ok ? '+' + react.score + ' 分' : s.practice ? '再试一次' : '失去一心',
      164,
      -25,
      17,
      ink,
      900,
      null,
      null,
      'right',
    );
  }
  let dx = min(61, 337 / n);
  for (let j = 0; j < n; j++) {
    let k = o.flip ? n - 1 - j : j,
      a = (j - (n - 1) / 2) * dx;
    let mask = j === o.mask;
    if (!react && s.tray.length === k) {
      disk(a, 13, 25, '#ffd867', ink, 1.4);
    } else disk(a, 13, 24, '#f3dbb1');
    if (mask) {
      disk(a, 13, 19, hinted(s) ? paint[o.taste] : '#e2c3f1', ink, 2);
      text('?', a, 14, 26);
    } else food(o.list[j], a, 13, 21, -0.07);
    if (k < s.tray.length) {
      disk(a + 17, 28, 9, react && react.error === k ? rose : mint, ink, 1.6);
      text(react && react.error === k ? '×' : k + 1, a + 17, 29, 12, ink, 900);
    }
  }
  end();
}
function paintGame() {
  let p = layout(),
    s = state,
    o = s.o,
    react = s.react,
    full = s.tray.length === o.list.length,
    { cx, cy, u, bottom, gridH, y1, y2, skewerY, sx, step } = p;
  let mood = react ? (react.ok ? 'yum' : 'oops') : o.mask >= 0 ? ['love', 'heat', 'cold'][o.taste] : 'base';
  let d = wide ? min(110, (H - 220) * 0.4) : min(93, (skewerY - 252) * 0.53);
  let tableY = wide ? H - 81 : skewerY - 47;
  // 给长耳朵和皇冠预留空间，短屏时不会被订单盖住。
  let head = [1.28, 1.55, 1.26, 1.12, 1.25, 1.55, 1.28, 1.1, 1.42][o.who];
  d = min(d, (tableY - 198) / (head + 0.82));
  // 接近方屏的平板竖向余量很大，仍让客人靠在桌沿，避免浮在半空。
  let fy = max((tableY + 188) / 2 + 19, tableY - d * 0.82);
  let dx = sin(clock * 75) * s.shake * 13;
  let bob = react?.ok ? sin(clamp((1 - react.life) * 2.1) * PI) * 12 : 0;
  let entering = pow(1 - clamp((clock - s.enter) / 0.28), 2);
  let shownY = fy + 2 * sin(clock * 4) - bob + entering * d * 0.82;
  crowd(s);
  face(
    o.who,
    cx + dx,
    shownY,
    d,
    mood,
    0.055 * sin(clock * 1.8),
    clock,
    wide || d <= 63 || Boolean(react?.ok),
  );
  counter(-left, tableY, sw, H + topPad);
  if (!wide && d > 63 && !react?.ok && entering < 0.15) {
    for (let i of [-1, 1]) {
      let xx = cx + i * min(69, d * 0.75);
      ell(xx, tableY - 7, 21, 14, guests[o.who][1], ink, 2.6);
      ell(xx, tableY - 4, 8, 5, '#fd8f927e');
    }
  }
  if (wide) {
    plate(83, tableY + 50, 54, [
      [4, 0],
      [2, 3, 1],
    ]);
    plate(365, tableY + 50, 54, [
      [3, 1],
      [5, 4, 2],
    ]);
    text(guests[o.who][0], cx, tableY + 27, 19, cream, 900, ink, 4);
    text(marketPhases[floor(s.i / 4)].name, cx, tableY + 58, 16, gold, 800, ink, 4);
  }
  let theme = stalls[saved.stall];
  if (wide) {
    box(u - 217, 9, 431, H - 16, 25, theme.dark, ink, 3);
    text(theme.name, u - 137, 39, 21, cream, 900, ink, 3);
    text(s.practice ? '不扣心　不限时' : '还剩 ' + Math.ceil(s.remaining) + ' 秒', u + 52, 39, 16, cream);
    roundButton('sound', u + 174, 38, 'music', '声音开关');
    // 平板右栏的空余高度随宽高比变化，足够时才展开收摊目标卡。
    const space = skewerY - 110;
    if (space >= 56) {
      const y = 61 + space / 2;
      const total = saved.stars + s.earnings + (saved.gift ? 0 : 3);
      const goal = stalls[level(saved.stars) + 1];
      box(u - 193, 61, 386, space, 17, '#241638bb', theme.light, 1.4);
      if (space >= 94) {
        local(u - 136, y);
        c.beginPath();
        c.rect(-53, -space / 2 + 1, 106, space - 2);
        c.clip();
        ornament(saved.stall, 0, 0, min(space / 96, 1.28));
        end();
      } else starCoin(u - 151, y, 19);
      let status = !goal
        ? '全套灯饰已收集'
        : total >= goal.need
          ? '收摊解锁「' + goal.name + '」'
          : '离「' + goal.name + '」还差 ' + (goal.need - total) + ' 币';
      text(status, u + 39, y - (space >= 94 ? 21 : 0), 18, theme.light);
      if (space >= 94) {
        text(
          s.practice ? '成功出餐每单 +1 星币' : '再连对 ' + (3 - (s.streak % 3)) + ' 单，额外 +2 星币',
          u + 39,
          y + 9,
          15,
          cream,
        );
        box(u - 69, y + 25, 216, 6, 3, '#100f27');
        let pct = goal ? clamp(total / goal.need) : 1;
        if (pct > 0) box(u - 69, y + 25, 216 * pct, 6, 3, gold);
      }
    }
  }
  box(
    u - 202,
    skewerY - 44,
    404,
    H - skewerY + 90,
    24,
    grad(skewerY - 44, H - skewerY, theme.main, theme.dark, '#331936'),
    theme.light,
    3,
  );
  for (let side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      let y = skewerY - 16 + (i * (H - skewerY)) / 12;
      star(u + side * 193, y, 3.6, sin(clock * 4 + i) > 0 ? cream : theme.light);
    }
  }
  grill(u, skewerY, full);
  line(u - 165, skewerY, u + 166, skewerY, '#e9b376', 6);
  line(u - 164, skewerY - 2, u + 164, skewerY - 2, '#fff2be', 1.5);
  for (let i = 0; i < o.list.length; i++) {
    let x = sx + step * i;
    if (i < s.tray.length) {
      if (react?.ok) continue;
      let q = i === s.tray.length - 1 ? clamp((clock - s.lastPick) / 0.2) : 1;
      food(s.tray[i], x, skewerY - 12 * sin(PI * q), 26, -0.09 + 0.055 * sin(i + clock * 3));
    } else {
      disk(x, skewerY, 19, '#804653', '#b66b66', 1.7);
      text(i + 1, x, skewerY + 1, 15, '#ffd494');
    }
  }
  if (react?.ok) {
    let t = 1.01 - react.life;
    let zoom = 1 + 0.12 * sin(clamp(t * 3) * PI);
    local(u, skewerY, zoom);
    box(-140, -26, 280, 52, 20, react.combo ? '#ffe25a' : '#ffefd4', ink, 2.6);
    starCoin(-111, 0, 15);
    text('+' + react.coins + ' 星币', -51, 1, 20, '#b33a2e');
    line(1, -13, 1, 13, '#efad62', 2);
    text(s.streak + ' 连单' + (react.combo ? '！' : ''), 66, 1, react.combo ? 22 : 19, ink);
    end();
  }
  if (full && !react) {
    let meterY = skewerY + 37;
    box(u - 96, meterY - 6, 192, 12, 6, '#462036', '#eecbbc', 1.5);
    box(u - 30.72, meterY - 6, 61.44, 12, 5, gold);
    let hx = u - 96 + hitZone(s) * 192;
    star(hx, meterY, 10, cream, 5, 0, ink, 1.5);
  }
  for (let j = 0; j < 6; j++) {
    let x = u + ((j % 3) - 1) * 125,
      y = j < 3 ? y1 : y2,
      category = floor(j / 2),
      col = paint[category];
    let active = clock - s.lastPick < 0.14 && s.flash === j ? 3 : 0,
      r = min(30, gridH * 0.34);
    hit('f' + j, treats[j] + tastes[category], x, y, 121, gridH + 5);
    box(x - 59, y - gridH / 2 + 4, 118, gridH, 16, col, ink, 2.6);
    let paper = saved.stall ? grad(y - gridH / 2, gridH, '#fff9df', theme.light) : cream;
    box(x - 59, y - gridH / 2 + active, 118, gridH, 16, paper, ink, 2.6);
    let yy = y + gridH / 2 - 14 + active;
    box(x - 51, yy - 12, 102, 21, 9, col);
    text(treats[j] + ' · ' + tastes[category], x, yy, 14);
    food(j, x, y - 12 + active, r, 0.14 * sin(clock * 2 + j));
    if (
      !full &&
      o.mask >= 0 &&
      hinted(s) &&
      !react &&
      s.tray.length === (o.flip ? o.list.length - 1 - o.mask : o.mask) &&
      o.taste === category
    )
      star(x + 35, y - 17, 10, gold, 4, clock, ink, 1.3);
    if (wide) text(j + 1, x - 44, y - gridH / 2 + 14, 12, '#a66a69');
  }
  button('undo', '撤一步', u - 131, bottom, 112, 54, cream, 17);
  let btnText = react
    ? react.ok
      ? s.practice
        ? '满意收下！'
        : react.combo
          ? react.perfect
            ? '连单 +2　金心 +1'
            : '连单奖励  +2 星币'
          : react.perfect
            ? '金心奖励  +1 星币'
            : '满意收下！'
      : react.details
    : full
      ? '出餐  ·  金区 +80'
      : '出餐　' + s.tray.length + ' / ' + o.list.length;
  button('serve', btnText, u + 63, bottom, 239, 54, full ? gold : '#e5b184', react ? 16 : 19);
  ticket(p);
  hud();
  if (react) {
    // 签子飞向嘴边，连续到达的食材用不同起飞时刻保留串上的顺序。
    if (react.ok) {
      // 星币沿画面边缘飞到计数器，避开中央表情和积分提示。
      for (let i = 0; i < react.coins; i++) {
        let t = (1.01 - react.life - 0.1 - i * 0.06) / 0.62;
        if (t <= 0 || t >= 1) continue;
        let start = wide ? u - 122 : u + 130;
        let edge = wide ? cx + 215 : cx + 193;
        let x = start + (edge - start) * clamp(t * 3) - (edge - cx - 107) * pow(t, 6);
        let y = skewerY + (36 - skewerY) * t;
        starCoin(x, y, 8 + 4 * sin(t * PI));
      }
      for (let [i, id] of s.tray.entries()) {
        let t = clamp((1.01 - react.life - i * 0.039) / 0.31),
          q = 1 - pow(1 - t, 1.7),
          x = sx + i * step;
        if (t < 1)
          food(
            id,
            x + (cx - x) * q,
            skewerY + (fy + 5 - skewerY) * q - sin(t * PI) * 55,
            27 * (1 - t * 0.76),
            t * 3.5,
          );
      }
    }
    let z = react.combo
      ? s.streak === 12
        ? '十二连！大满贯'
        : '连单大爆发！'
      : react.ok
        ? react.perfect
          ? '金心出餐！'
          : '好吃！'
        : react.timeout
          ? '客人走啦'
          : '串错了';
    local(cx, tableY - 24, 1 + 0.12 * sin(clamp((1 - react.life) * 3) * PI), -0.05);
    text(z, 0, 0, 27, react.ok ? '#ffe694' : '#ffb2a0', 900, ink, 6);
    end();
  }
}
function paintResult() {
  let s = state,
    x = W / 2,
    y = H / 2,
    r = min(1, H / 559);
  if (wide) {
    x = 642;
    lanterns(saved.stall, 201, H * 0.595 - 164, 161, 1);
    group(201, H * 0.595, 1);
  } else {
    let space = y - 252;
    face(s.o.who, 210, space - 22, min(95, space * 0.53), s.cleared ? 'yum' : 'oops');
    box(0, y + 226, 420, H - y - 226 + topPad, 0, grad(y + 225, H - y - 225, '#23163800', '#180f39da'));
  }
  local(x, y, r);
  box(-185, -246, 370, 499, 26, '#ce6747', ink, 4);
  box(-185, -252, 370, 493, 26, cream, ink, 4);
  let honor = s.practice
    ? '练习结束'
    : !s.cleared
      ? '今晚打烊'
      : s.perfect >= 7
        ? '夜市金牌掌勺'
        : s.served === 12
          ? '星灯串串王'
          : '收摊大吉！';
  text(honor, 0, -222, 26);
  if (s.cleared) for (let side of [-1, 1]) star(side * 106, -224, 11, gold, 5, clock * 0.8, ink, 1.6);
  text(s.points + ' 分', 0, -174, 38, '#f46845', 900, ink, 3);
  let note = s.practice ? '练习成绩不计入纪录' : s.record ? '刷新纪录！' : '历史最高 ' + saved.best + ' 分';
  if (challenge?.goal && !s.practice) {
    let diff = s.points - challenge.goal;
    note =
      (diff === 0 ? '打成平手' : (diff < 0 ? '还差 ' : '领先 ') + abs(diff) + ' 分') +
      (s.record ? '　刷新纪录！' : '');
  }
  text(note, 0, -139, 15, '#aa493f');
  box(-157, -121, 314, 55, 16, '#ffd79d', ink, 2);
  [
    [s.served + '/12', '满意'],
    [s.maxStreak, '连单'],
    [s.perfect, '金心'],
    ['+' + s.unlocks, '新客'],
  ].forEach(([v, k], i) => {
    text(v, -112 + 76 * i, -102, 18);
    text(k, -112 + 76 * i, -79, 13);
  });
  // 用一张收据区分本局所得、累计进度和当前装扮。
  let current = stalls[saved.stall],
    next = stalls[level(saved.stars) + 1];
  box(-157, -51, 314, 160, 18, grad(-51, 160, current.dark, '#231e48'), ink, 2.5);
  starCoin(-131, -30, 12);
  text(
    '本局 +' + (s.earnings + s.bonus) + (s.bonus ? '  含首摊 +3' : '') + '　累计 ' + saved.stars + ' 星币',
    13,
    -30,
    15,
    cream,
  );
  local(-107, 29);
  c.beginPath();
  c.rect(-48, -43, 96, 87);
  c.clip();
  ornament(saved.stall, 0, -2, 1, 1);
  end();
  let label = s.newStall === saved.stall && s.newStall ? '新装已换上' : '当前摊位';
  text(label + ' · ' + current.name, 39, 5, 16, current.light);
  text(
    next ? '再攒 ' + (next.need - saved.stars) + ' 币解锁「' + next.name + '」' : '全套灯饰收集完成！',
    39,
    34,
    14,
    cream,
  );
  let earned = s.earnings + s.bonus;
  let pct = next ? (saved.stars - earned + earned * clamp((clock - s.ended) * 1.6)) / next.need : 1;
  box(-50, 49, 183, 10, 5, '#110b2b');
  if (pct > 0) box(-50, 49, 183 * pct, 10, 5, gold);
  text(volatile ? '仅保留本次进度  ·  查看摊位 ›' : '已自动入账  ·  查看摊位与换装  ›', 0, 86, 15, gold);
  end();
  hit('stall', '摊位奖励与换装', x, y + 29 * r, 314 * r, 160 * r);
  button('again', '同局再战　›', x, y + r * 146, 305 * r, 48 * r, gold, 20 * r);
  button('home', '首页', x - 109 * r, y + r * 207, 86 * r, 44 * r, cream, 16 * r);
  button('book', '手帐', x - 9 * r, y + r * 207, 94 * r, 44 * r, mint, 16 * r);
  button('share', '约战', x + 100 * r, y + r * 207, 103 * r, 44 * r, '#ffbdb2', 16 * r);
}
function render(dt) {
  buttons = [];
  if (sceneKey() !== backgroundKey) bg();
  c.drawImage(backdrop, -left, -topPad, sw, sh);
  sparkle();
  if (page === 'home') mainMenu();
  else if (page === 'play') paintGame();
  else paintResult();
  effects(dt);
  if (toastTime > clock) {
    let y = H * 0.54;
    box(W / 2 - 155, y - 22, 310, 44, 22, '#301836ed');
    text(toast, W / 2, y, 16, cream);
  }
  placeButtons();
}
