// 首页按耳熟程度混排，曲目 ID 独立于显示次序，保留所有旧分享链接。
const library = (() => {
  const { songs } = pianoAudio;
  const groups = ['全部', '熟悉旋律', '古典', '童谣'];
  const editions = {
    jasmine: [1, '#9affdc', 'flower'],
    canon: [2, '#ecc3ff', 'moon'],
    farewell: [1, '#ffce87', 'sail'],
    spring: [2, '#b2ed8b', 'leaf'],
    newyear: [1, '#ffa3b0', 'spark'],
    twinkle: [3, '#ffe5a0', 'star'],
    joy: [2, '#ffab8b', 'sun'],
    birthday: [1, '#ffbde5', 'spark'],
    lullaby: [2, '#aac5ff', 'moon'],
    tigers: [3, '#ffd09a', 'sun'],
    home: [2, '#89ddff', 'sail'],
    jingle: [1, '#9effef', 'star'],
    susanna: [1, '#edbeff', 'flower'],
    bee: [3, '#ffdb89', 'leaf'],
    row: [3, '#84eafc', 'sail'],
    london: [3, '#aab6ff', 'moon'],
  };
  const order = Object.keys(editions);
  const motif = {
    flower:
      Array.from(
        { length: 6 },
        (_, i) => '<ellipse cx="16" cy="9.8" rx="3.5" ry="5.9" transform="rotate(' + i * 60 + ' 16 16)"/>',
      ).join('') + '<circle cx="16" cy="16" r="2"/>',
    moon: '<path d="M22 24A11 11 0 0 1 11 5a12 12 0 1 0 11 19Z"/><path d="m22 5 1.4 4 3.6 1.3-3.6 1.2L22 16l-1.4-4.5-4-1.2 4-1.3Z"/>',
    sail: '<path d="M4 22h24l-4 5H8Zm12-18v15H6Zm3 6 7 9h-7Z"/>',
    star: '<path d="M14 3Q14 15 3 16q11 1 11 13 2-12 12-13Q16 15 14 3Zm11 0q0 5-4 5 4 0 4 5 1-5 5-5-4 0-5-5Z"/>',
    sun: '<path d="M8 19a8 8 0 0 1 16 0M4 19h24M9 23h14m-10 4h6M16 4v3m-10 1 2 2m18-2-2 2M3 14l2 1m22 0 2-1"/>',
    leaf: '<path d="M6 29 23 9M10 24C-1 9 18 8 27 4c0 11-1 26-17 20Zm6-7v-5m0 5 6 .4"/>',
    spark: Array.from(
      { length: 8 },
      (_, i) => '<path d="M16 13V7m0-3V3" transform="rotate(' + i * 45 + ' 16 16)"/>',
    ).join(''),
  };
  let group = 0,
    box,
    lit = -1,
    current = -1,
    scroll = 0;
  function row(s) {
    const index = songs.indexOf(s),
      n = piano.resumeAt(s),
      done = saved.performances[s.id] > 0;
    const [, tint, shape] = editions[s.id] || [0, teal, 'star'];
    const marker = n ? '继续 ' + n + '/' + s.notes.length : done ? '已点亮' : '跟弹';
    return (
      '<div class="track" style="--tint:' +
      tint +
      '">' +
      '<button class="choose" data-act="pSong' +
      index +
      '" aria-label="' +
      marker +
      ' ' +
      s.title +
      '">' +
      '<span class="album"><svg aria-hidden="true" viewBox="0 0 32 32">' +
      motif[shape] +
      '</svg></span>' +
      '<span class="trackName"><b>' +
      s.title +
      '</b><small>' +
      s.subtitle +
      '</small></span>' +
      '<span class="startTune ' +
      (done || n ? 'marked' : '') +
      '">' +
      marker +
      icon('next') +
      '</span></button>' +
      '<button class="sample" data-act="preview' +
      index +
      '" aria-label="试听' +
      s.title +
      '" aria-pressed="false">' +
      icon('go') +
      '</button></div>'
    );
  }
  function filter(index) {
    piano.stop();
    group = index;
    for (const [i, b] of document.querySelectorAll('.filters button').entries())
      b.setAttribute('aria-pressed', String(i === group));
    const list = $('.songList');
    let picked = songs.filter((s) => !group || editions[s.id]?.[0] === group);
    const rank = (s) => (s.id === saved.lastPiano && piano.resumeAt(s) ? -2 : order.indexOf(s.id));
    list.innerHTML = picked
      .sort((a, b) => rank(a) - rank(b))
      .map(row)
      .join('');
    list.scrollTop = 0;
  }
  function open() {
    // 返回时把刚练习的曲子放到首行，下次打开也能从原来的音继续。
    const last = piano.lastSong();
    if (piano.resumeAt(last)) {
      scroll = 0;
      if (group && editions[last.id]?.[0] !== group) group = 0;
    }
    display(
      'home',
      '<div class="brand"><div class="title"><div class="tag">TIDAL PIANO</div>' +
        '<h1>晚安星海</h1><p>跟着亮起的琴键，弹一首喜欢的歌</p></div></div>' +
        '<div class="collection"><div class="listHead"><h2>' +
        icon('piano') +
        '钢琴曲库</h2>' +
        '<span class="progress">' +
        (transient ? '进度仅本次有效' : '✦　已点亮 ' + piano.solved() + ' / ' + songs.length + ' 首') +
        '</span></div>' +
        '<div class="filters" aria-label="曲目分类">' +
        groups.map((g, i) => btn('filter' + i, g)).join('') +
        '</div>' +
        '<div class="songList" tabindex="0" role="region" aria-label="选择一首歌"></div></div>',
    );
    filter(group);
    $('.songList').scrollTop = scroll;
    $('.songList').onscroll = (e) => {
      scroll = e.target.scrollTop;
    };
    fit();
  }
  function highlight(index) {
    if (current >= 0) {
      const old = $('[data-act=preview' + current + ']');
      if (old) {
        old.innerHTML = icon('go');
        old.setAttribute('aria-pressed', 'false');
        old.setAttribute('aria-label', '试听' + songs[current].title);
        old.parentElement.classList.remove('playing');
      }
    }
    current = index;
    lit = -1;
    if (index < 0) return;
    const button = $('[data-act=preview' + index + ']');
    button.innerHTML = icon('pause');
    button.setAttribute('aria-label', '停止试听' + songs[index].title);
    button.setAttribute('aria-pressed', 'true');
    button.parentElement.classList.add('playing');
  }
  function fit() {
    box = $('.brand')?.getBoundingClientRect();
    if (box) box.compact = $('.title').getBoundingClientRect().width < box.width * 0.8;
  }
  function center() {
    if (!box) return null;
    const { left, top, width: w, height: h } = box;
    const compact = box.compact;
    const r = min(w * (compact ? 0.1 : 0.16), h * (compact ? 0.21 : 0.121), 104);
    return {
      x: left + w * (compact ? 0.787 : 0.5) + r * 0.07 * sin(tide),
      y: top + h * (compact ? 0.39 : 0.555) + r * 0.064 * cos(tide * 1.8),
      r,
    };
  }
  function light(key) {
    lit = key;
    happy = 0.22;
  }
  // 白键沿弧线逐个铺开，试听时按当前曲目的真实键位点亮中央八键。
  function paint(c) {
    if (!box) return;
    const { left, top, width: w, height: h } = box,
      { x, y, r } = center(),
      t = tide;
    const wide = box.compact;
    c.save();
    const span = min(w * (wide ? 0.87 : 0.89), h * 1.8, 660);
    const size = span / 15;
    const baseX = left + w / 2,
      baseY = top + h * (wide ? 0.854 : 0.844);
    const curve = (i) => baseY - size * (0.012 * i * i + 0.28 * sin(i * 0.37 + t * 0.47));
    blob(c, x, y, r * 2.35, teal, 0.36);
    for (let j = 0; j < 3; j++) {
      const d = wide ? 1.43 + j * 0.09 : 1.6 + j * 0.41;
      bell(
        c,
        x + (j % 2 ? 1 : -1) * r * d,
        y + r * (0.37 * cos(t + j * 3.5) + 0.14 * j),
        r * (0.21 + j * 0.043),
        [rose, purple, gold][j],
      );
    }
    bell(c, x, y, r, homeColor(), saved.wear, true);
    for (let i = 0; i < 9; i++) {
      const angle = 2.76 + i * 0.41,
        rad = r * (1.44 + (i % 3) * 0.13);
      const X = x + cos(angle) * rad,
        Y = y + sin(angle) * rad * 0.77 + sin(t * 1.2 + i) * r * 0.08;
      glyph(c, X, Y, r * (0.061 + 0.041 * cos(t * 1.7 + i)), i % 2 ? cream : teal);
    }
    function key(i, black) {
      let pos = i - 7 + (black ? 0.5 : 0);
      const bright = !black && i === (current >= 0 ? lit + 4 : floor(t * 1.36) % 14);
      const X = baseX + size * pos,
        Y = curve(pos);
      c.save();
      c.translate(X, Y);
      c.rotate(Math.atan2(curve(pos + 0.5) - curve(pos - 0.5), size));
      c.scale(size, size);
      c.globalAlpha = limit((8.3 - abs(pos)) * 0.47);
      if (bright) blob(c, 0, -0.82, 2.3, gold, 0.86);
      const w = black ? 0.53 : 0.917,
        h = black ? 1.42 : 2.25,
        y = black ? -1.4 : -1.31;
      function cap(offset, col) {
        c.fillStyle = col;
        c.beginPath();
        if (c.roundRect) c.roundRect(-w / 2, y + offset, w, h, 0.115);
        else c.rect(-w / 2, y + offset, w, h);
        c.fill();
      }
      cap(black ? 0.16 : 0.21, black ? '#040e20' : bright ? '#d98b49' : '#5baac5');
      cap(
        bright ? 0.105 : 0,
        fade(
          c,
          0,
          y,
          0,
          y + h,
          black
            ? ['#06264a', '#204c75', '#08172d']
            : bright
              ? ['#ffc66c', '#fff8bb', '#ffcf75']
              : ['#7ac9ed', '#ecffff', '#b9effc'],
        ),
      );
      c.restore();
    }
    for (let i = 0; i < 15; i++) key(i, false);
    for (let i = 0; i < 14; i++) if (![2, 6].includes((i + 3) % 7)) key(i, true);
    c.restore();
  }
  return { open, fit, filter, highlight, center, light, paint };
})();
