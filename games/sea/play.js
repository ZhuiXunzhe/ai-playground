let trackLine = null,
  feedback = '',
  until = 0,
  latency = 0;
function dailyStage(seed) {
  let src = stages[(seed * 73 + Math.floor(seed / 100) * 17) % 30],
    s = JSON.parse(JSON.stringify(src));
  // 每日漂流以同一条航线作镜射变换，机关和碰撞体一起翻转。
  const flip = (p) => {
    p[0] = 360 - p[0];
    if (seed % 2) p[1] = 400 - p[1];
  };
  [
    s.way,
    s.rocks,
    ...s.paths,
    s.portal || [],
    s.targets.map((t) => t.p),
    [s.bonus, s.goal],
    s.anchor ? [s.anchor] : [],
  ].forEach((q) => q.forEach(flip));
  if (s.gate) {
    let [a, b, c, d, n] = s.gate,
      q = [a, b],
      v = [c, d];
    flip(q);
    flip(v);
    s.gate = [...q, ...v, n];
  }
  return s;
}
function start(n, daily = false) {
  musicOn = false;
  dayMode = daily;
  index = n;
  st = daily ? dailyStage(dayKey()) : stages[n];
  chapter = st.world;
  g = ready(st);
  help = false;
  until = 0;
  latency = 0;
  winAt = 0;
  shine = 0;
  visit = -1;
  stageStart = tide;
  if (scene !== st.world) scenery(st.world);
  display(
    'play',
    '<div class="hud"><div class="tag">' +
      (daily ? '每日漂流' : areas[st.world][0] + '　' + String(n + 1).padStart(2, '0')) +
      '</div><h2>' +
      st.name +
      '</h2><div class="meter"><b id="counter"></b><span id="energy"></span><span id="shell"></span></div><div class="bar"><div id="fill"></div></div></div><div class="artboard"></div><div class="word"></div><div class="foot">' +
      btn('atlas', '星图', 'map') +
      btn('undo', '撤销', 'undo') +
      btn('retry', '重来', 'retry') +
      btn('hint', '提示', 'help') +
      '</div>',
  );
  syncHud();
}
function worldPoint(p) {
  return [bounds.x + p[0] * bounds.z, bounds.y + p[1] * bounds.z];
}
function local(x, y) {
  return [limit((x - bounds.x) / bounds.z, 0, 360), limit((y - bounds.y) / bounds.z, 0, 400)];
}
function message(s, ttl = 2.1) {
  feedback = s;
  until = tide + ttl;
  syncHud();
}
function advice() {
  if (g.won) return ['月光已亮，海里有回音', ''];
  if (g.met) return ['等另一束光抵达', '你的回声正在游向星门'];
  if (tide < until) return [feedback, '从水母身边再画一道洋流'];
  if (help) return ['虚线是一条可行的航线', '航线从起点画起，扇贝需要另外绕行'];
  if (g.motion) return ['顺着水流，听听星星的声音', ''];
  if (g.lit.length === st.targets.length) return ['星光已集齐，游进弯月', '金色扇贝是额外奖励'];
  if (!st.targets.some((t, i) => t.side === g.i && !g.lit.includes(i)))
    return [st.echo ? '游向蓝色沙漏，留下回声' : '游进紫色星门，抵达另一侧', '越过之后重新起笔'];
  if (st.echo)
    return [
      g.i ? '画第二道洋流，与回声合奏' : '收集蓝星，游向蓝色沙漏',
      g.i ? '收齐粉星后进入弯月' : '回声会在下一次出发时重现',
    ];
  if (st.portal)
    return [
      g.i ? '收集星光，再游进弯月' : '收齐这侧星光，游入紫色星门',
      '水幕不能穿过 · ' + (g.i ? '从出口重新起笔' : '到达彼岸后重新起笔'),
    ];
  if (st.mirror)
    return [
      '从蓝色水母起笔，倒影收集粉星',
      st.ordered ? '按数字顺序收集 · 两边都要避开暗礁' : '倒影左右相反，两边都要避开暗礁',
    ];
  if (st.ordered)
    return [
      '按数字顺序点亮花朵，再游进弯月',
      !opened(st, g) ? '点亮前 ' + st.gate[4] + ' 朵花，光门就会消失' : '松手后水母才会出发',
    ];
  return [
    index === 0 ? '从水母起笔，穿过星星，游向弯月' : '收集星光，再游进弯月',
    index === 0 ? '按住画线，松手出发 · 也可以分几笔画' : '绕开暗礁 · 顺路捡起金色扇贝',
  ];
}
function syncHud() {
  let v = limit(1 - (g.cost[g.i] + (trackLine ? lengthOf(trackLine) : 0)) / st.quota[g.i]);
  $('#energy').textContent = '潮力 ' + Math.ceil(v * 100) + '%';
  $('#fill').style.width = v * 100 + '%';
  $('#counter').textContent = '✦ ' + g.lit.length + ' / ' + st.targets.length;
  $('#shell').textContent = g.bonus ? '贝 ✓' : '贝 ◇';
  $('#shell').style.color = g.bonus ? gold : '#e4ffff';
  $('[data-act=undo]').disabled = !g.history.length || g.won;
  $('[data-act=hint]').classList.toggle('active', help);
  let [a, b] = advice();
  $('.word').innerHTML = a + '<span>' + b + '</span>';
}
function scoreOf(s, g) {
  return 1 + Number(g.bonus) + Number(g.cost[0] + g.cost[1] <= s.par * 1.14);
}
function playEvent(k, value) {
  if (k === 'blocked') {
    message(value, 3);
    note(1, 1);
    ripple(...worldPoint(g.p), rose);
    return;
  }
  if (k === 'note') {
    let [x, y] = worldPoint(value.p);
    scatter(x, y, cream);
    ripple(x, y, teal);
    const [, pitch, voice] = stageNote(g.song[g.song.length - 1], g.song.length - 1);
    note(voice, pitch, 0.74, x / W);
    if (st.gate && st.gate[4] === g.lit.length) {
      message('光门打开了');
      chord(2);
    }
  } else if (k === 'pearl') {
    scatter(...worldPoint(value), gold, 18);
    note(3, 8);
    message('捡到了一枚扇贝');
  } else if (k === 'echo' || k === 'portal') {
    tailTime = -1;
    chord(3);
    scatter(...worldPoint(value), purple, 24);
    message(k === 'echo' ? '回到起点，去收集粉色星光' : '跃过星门，继续前行');
  } else if (k === 'win') {
    winAt = tide;
    shine = 4.8;
    chord(4);
    scatter(...worldPoint(g.p), gold, 52, 2.1);
    let rating = scoreOf(st, g);
    if (dayMode) {
      saved.daily = saved.day === dayKey() ? max(saved.daily, rating) : rating;
      saved.day = dayKey();
    } else {
      saved.scores[index] = max(saved.scores[index], rating);
      if (g.bonus && !saved.pearls.includes(index)) saved.pearls.push(index);
    }
    save();
    visit = index % 6 === 5 || st.echo ? 3 : [1, 2, 1, 3, 2][st.world];
    visitAt = tide;
  }
  syncHud();
}
function finish() {
  winAt = 0;
  let v = scoreOf(st, g);
  openBox(
    'VOYAGE　·　' + (dayMode ? '每日漂流' : String(index + 1).padStart(2, '0') + ' / 30'),
    st.name,
    '<div class="rewards">' +
      '✦'.repeat(v) +
      '✧'.repeat(3 - v) +
      '</div><p>' +
      [
        '每一小步，都能在海里留下光。',
        '花开的声音，只有你听见。',
        '走在不同的方向，也能彼此照亮。',
        '穿过漫长的水幕，有人在等你。',
        '昨天的你，也在为今天的你点灯。',
      ][st.world] +
      '</p><article>抵达 ✓　 拾贝 ' +
      (g.bonus ? '✓' : '◇') +
      '　 省力 ' +
      (g.cost[0] + g.cost[1] <= st.par * 1.14 ? '✓' : '◇') +
      '<small class="note">' +
      g.trails.length +
      ' 笔　·　航程 ' +
      round(g.cost[0] + g.cost[1]) +
      '　·　省力目标 ≤ ' +
      floor(st.par * 1.14) +
      '</small></article>' +
      btn('retry', '再来一次') +
      btn('song', '寄出旋律', 'mail') +
      '<div>' +
      btn(
        dayMode ? 'atlas' : index === 29 ? 'complete' : 'next',
        dayMode ? '回到星图' : index === 29 ? '旅途回顾' : '下一关　›',
        '',
        'primary',
      ) +
      '</div><small class="note">已抵达 ' +
      amount() +
      ' / 30　·　收藏 ' +
      earned() +
      ' 枚贝壳</small>',
  );
}
function marker(c, x, y, r, color = '#ffdf90', type = 'star', label = '') {
  c.save();
  c.translate(x, y);
  blob(c, 0, 0, 2.15 * r, color, 0.49);
  disk(c, 0, 0, r, '#0825537a', color + 'c4', 1.12);
  if (type === 'star') {
    glyph(c, 0, 0, r * 0.81, color);
    glyph(c, 0, 0, r * 0.51, '#ffffff');
  }
  if (type === 'flower') {
    for (let j = 0; j < 6; j++) {
      c.rotate(PI / 3);
      oval(c, 0, -r * 0.79, r * 0.26, r * 0.38, 0, color + 'ab');
    }
    disk(c, 0, 0, r * 0.68, '#172b5b');
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = 'white';
    c.font = 'bold ' + r * 0.88 + 'px Arial';
    c.fillText(label, 0, 1);
  }
  if (type === 'moon') {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(5, -14);
    c.bezierCurveTo(-19, -12, -11, 20, 11, 9);
    c.bezierCurveTo(1, 9, -4, -5, 5, -14);
    c.fill();
    glyph(c, 7, -4, 5, color);
  }
  if (type === 'echo') {
    ribbon(
      c,
      [
        [-9, -10],
        [9, -10],
        [-9, 10],
        [9, 10],
        [-9, -10],
      ],
      color,
      2,
    );
  }
  if (type === 'portal')
    for (let j = 0; j < 3; j++) {
      c.rotate(T / 3);
      c.beginPath();
      c.arc(0, 0, r * 0.67, tide * 1.4, tide * 1.4 + 1.52);
      stroke(c, color, 2.6);
      glyph(c, 0, r, 3, cream);
    }
  c.restore();
}
function seashell(c, p) {
  let [x, y] = p;
  c.save();
  c.translate(x, y + 1.4 * sin(tide * 2));
  blob(c, 0, 0, 24, gold, 0.73);
  for (let i = -2; i <= 2; i++) {
    c.save();
    c.rotate(i * 0.48);
    oval(c, 0, -3, 4.7, 10, 0, '#f9ba67');
    ribbon(
      c,
      [
        [0, 4],
        [0, -10],
      ],
      cream,
      0.82,
    );
    c.restore();
  }
  disk(c, 0, 4, 4, '#fffbe9');
  c.restore();
}
function drawPath(c, pts, col) {
  if (!pts || pts.length < 2) return;
  ribbon(c, pts, col + '22', 13);
  ribbon(c, pts, col + '77', 4.5);
  ribbon(c, pts, cream, 1.6);
}
function paintBoard(c) {
  const { x, y, z } = bounds,
    t = tide;
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (st.mirror) {
    c.setLineDash([2, 7]);
    ribbon(
      c,
      [
        [180, 8],
        [180, 392],
      ],
      '#e3faff58',
      1.2,
    );
    c.setLineDash([]);
  }
  for (const [x, y, r] of st.rocks) {
    c.save();
    c.translate(x, y);
    disk(c, 0, 0, r + 9, '#ff888809', '#ffb5b26a', 0.8);
    for (let j = 0; j < 10; j++) {
      c.rotate(T / 10);
      c.beginPath();
      c.moveTo(-r * 0.23, -r * 0.72);
      c.lineTo(0, -r * 1.13);
      c.lineTo(r * 0.27, -r * 0.75);
      c.fillStyle = '#bb7aa1';
      c.fill();
    }
    disk(c, 0, 0, r, fade(c, 0, -r, 0, r, ['#895678', '#392747', '#130f2f']), '#ff9a9c', 1.2);
    for (let j = 0; j < 5; j++)
      oval(c, r * 0.68 * sin(j * 4), r * 0.61 * cos(j * 3), r * 0.18, r * 0.13, j, '#fad1ec28');
    c.restore();
  }
  if (!opened(st, g)) {
    let [x, y, u, v] = st.gate,
      p = st.portal ? purple : gold;
    ribbon(
      c,
      [
        [x, y],
        [u, v],
      ],
      p + '38',
      13,
    );
    ribbon(
      c,
      [
        [x, y],
        [u, v],
      ],
      p,
      1.3,
    );
    for (let j = 0; j < 13; j++) {
      let q = (j / 13 + t * 0.07) % 1;
      glyph(c, lerp(x, u, q), lerp(y, v, q), 3, p);
    }
  }
  for (let path of g.trails) ribbon(c, path, '#8bf8ff6c', 2);
  if (help) {
    c.setLineDash([4, 6]);
    ribbon(c, st.paths[g.i], cream, 2.2);
    if (st.mirror) ribbon(c, st.paths[g.i].map(opposite), rose, 1.8);
    c.setLineDash([]);
  }
  if (st.portal) {
    for (let q of st.portal) marker(c, ...q, 21, '#e5a6ff', 'portal');
  }
  if (st.echo) {
    marker(c, ...st.anchor, 20, teal, 'echo');
    if (g.i) {
      c.globalAlpha = 0.54;
      bell(c, ...g.echoPath[min(g.echoPos, g.echoPath.length - 1)], 17, teal);
      c.globalAlpha = 1;
    }
  }
  if (!g.bonus) seashell(c, st.bonus);
  let isReady = g.lit.length === st.targets.length;
  marker(c, ...st.goal, isReady ? 27 + 2 * sin(t * 5) : 22, isReady ? '#fff39d' : '#d5deff', 'moon');
  let next = st.targets.findIndex((a, i) => a.side === g.i && !g.lit.includes(i));
  st.targets.forEach((a, i) => {
    let [x, y] = a.p,
      col =
        a.pink || (a.side && st.echo) ? rose : st.echo || st.mirror ? teal : st.ordered ? '#ffb1ba' : gold;
    if (g.lit.includes(i)) {
      glyph(c, x, y, 6, cream);
      if (st.world === 1)
        for (let j = 0; j < 8; j++)
          oval(c, x + 11 * cos((j * PI) / 4), y + 11 * sin((j * PI) / 4), 7, 4, (j * PI) / 4, '#ff95c1bd');
      return;
    }
    c.globalAlpha = a.side !== g.i ? 0.39 : st.ordered && next !== i ? 0.65 : 1;
    if (i === next && st.ordered) disk(c, x, y, 23 + sin(t * 4) * 2, null, cream, 1);
    marker(c, x, y, 16 + 1.4 * sin(t * 2 + i), col, st.ordered ? 'flower' : 'star', i + 1);
    c.globalAlpha = 1;
  });
  if (trackLine) {
    drawPath(c, trackLine, teal);
    if (st.mirror) drawPath(c, trackLine.map(opposite), rose);
    const tip = trackLine[trackLine.length - 1];
    disk(c, ...tip, 11, '#b0fff755', teal);
    if (st.mirror) disk(c, ...opposite(tip), 11, '#ffd8ee55', rose);
  }
  if (g.motion) drawPath(c, g.motion.pts.slice(g.motion.index - 1), teal);
  const pos = g.p,
    mirror = opposite(pos);
  if (st.mirror) bell(c, ...mirror, 17, rose);
  if (!g.motion && !g.met) {
    let v = (t * 0.84) % 1;
    c.globalAlpha = 1 - v;
    disk(c, ...pos, 22 + 14 * v, null, teal, 1.35);
    c.globalAlpha = 1;
    if (!trackLine && !g.history.length && !index && !dayMode) {
      let q = limit(((t - stageStart) % 3.3) / 2.3);
      c.globalAlpha = sin(q * PI);
      let u = st.way[1];
      disk(c, lerp(pos[0], u[0], q), lerp(pos[1], u[1], q), 8, '#ffffffe8', teal, 1.5);
      c.globalAlpha = 1;
    }
  }
  if (saved.buddy) {
    c.globalAlpha = 0.84;
    visitor(c, pos[0] - 29, pos[1] + 24, 19, saved.buddy);
    c.globalAlpha = 1;
  }
  bell(c, ...pos, 19, st.mirror ? teal : homeColor(), saved.wear, true);
  c.restore();
}
