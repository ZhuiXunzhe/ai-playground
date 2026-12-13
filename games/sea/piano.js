// 乐句提示、琴键判定、自动演奏都从同一份曲谱读取。玩家可以停下来找键，只有主动按对才记进度。
const piano = (() => {
  const { songs } = pianoAudio;
  const names = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
  let song, part, cursor, instrument, playback, staff, panels, keys, status, tools;
  let glowAt, glowX, glowY, pulseAt, noteKey;
  const lookup = (id) => songs.find((s) => s.id === id);
  const lastSong = () => lookup(saved.lastPiano) || songs[0];
  const finished = () => cursor === song.notes.length;
  const solved = () => songs.filter((s) => saved.performances[s.id] > 0).length;
  const clock = () => ac.currentTime;
  function resumeAt(s) {
    const n = saved.pianoSteps[s.id];
    return Number.isInteger(n) && n >= 0 && n < s.notes.length ? n : 0;
  }
  function sound() {
    if (saved.mute || !ac || !bus) return null;
    return (instrument ||= pianoAudio.create(ac, bus));
  }
  function stop() {
    playback = null;
    instrument?.stop();
  }
  function playHead() {
    return playback ? max(playback.first, playback.head) : min(cursor, song.notes.length - 1);
  }
  function keyboard(s) {
    const label = (m) => names[m % 12];
    return s.keys
      .map((m, i) => {
        const black = s.keys[i + 1] === m + 2;
        const key =
          '<button class="ivory" data-midi="' +
          m +
          '" aria-label="' +
          (i + 1) +
          ' ' +
          label(m) +
          '"><b class="' +
          (m >= 72 ? 'high' : m < 60 ? 'low' : '') +
          '">' +
          label(m) +
          '</b><small>' +
          (i + 1) +
          '</small></button>';
        return (
          key +
          (black
            ? '<button class="ebony" style="left:' +
              (i + 1) * 12.5 +
              '%" data-midi="' +
              (m + 1) +
              '" aria-label="' +
              label(m + 1) +
              '"></button>'
            : '')
        );
      })
      .join('');
  }
  function open(s = lastSong()) {
    stop();
    musicOn = false;
    visit = -1;
    song = s;
    cursor = resumeAt(song);
    saved.lastPiano = song.id;
    save();
    part = [];
    song.notes.forEach((n, i) => {
      const row = (part[n.p] ||= { first: i, end: i });
      row.end = i + 1;
    });
    glowAt = pulseAt = -10;
    glowX = glowY = noteKey = null;
    scenery(songs.indexOf(song) % areas.length);
    display(
      'piano',
      '<div class="recital"><div class="piece"><button data-act="pList" aria-label="换曲，当前曲目' +
        song.title +
        '">' +
        '<span>' +
        song.title +
        '</span><small>换曲 ⌄</small></button>' +
        '<div class="measures">' +
        part.map(() => '<span><i></i></span>').join('') +
        '</div><div class="measureLabel"></div></div><div class="melodyStaff" aria-hidden="true"></div>' +
        '<div class="cue" role="status"></div><div class="keyboard" aria-label="钢琴，键盘数字 1 到 8">' +
        keyboard(song) +
        '</div><div class="pianoActions"></div></div>',
    );
    panels = $('.measures');
    status = $('.cue');
    tools = $('.pianoActions');
    keys = [...document.querySelectorAll('[data-midi]')];
    for (const key of keys) {
      // 指尖刚落下就响。保留键盘或辅助功能产生的 click，忽略触摸后的合成 click。
      key.onpointerdown = (e) => {
        if (e.button === 0) {
          e.preventDefault();
          press(+key.dataset.midi);
        }
      };
      key.onclick = (e) => {
        if (e.detail === 0) press(+key.dataset.midi);
      };
    }
    controls();
    refresh();
    resize();
  }
  function resize() {
    staff = $('.melodyStaff').getBoundingClientRect();
    glowX = glowY = null;
  }
  function controls() {
    if (playback) {
      tools.innerHTML =
        btn('pPause', playback.paused ? '继续听' : '暂停', playback.paused ? 'go' : 'pause') +
        btn('pStop', finished() ? '结束回放' : '回到跟弹', '', 'primary') +
        (finished() ? btn('pInvite', '分享') : btn('pList', '换曲'));
    } else if (finished()) {
      tools.innerHTML =
        btn('pReplay', '再听', 'go') +
        btn('pNext', '下一曲', '', 'primary') +
        btn('pAgain', '重弹') +
        btn('pInvite', '分享');
    } else {
      tools.innerHTML =
        btn('pPhrase', '听本句', 'music') + btn('pDemo', '听全曲', 'go') + btn('pAgain', '重弹', 'retry');
    }
  }
  function refresh() {
    const at = playHead(),
      n = song.notes[at],
      idx = n.p;
    const total = playback ? max(0, playback.head + 1) : cursor;
    for (let i = 0; i < part.length; i++) {
      const f = part[i];
      panels.children[i].firstElementChild.style.transform =
        'scaleX(' + limit((total - f.first) / (f.end - f.first)) + ')';
    }
    const title = playback
      ? playback.paused
        ? '已暂停'
        : playback.kind === 'replay'
          ? '伴奏回放'
          : '示范'
      : finished()
        ? '演奏完成'
        : '第 ' + (idx + 1) + ' / ' + part.length + ' 句';
    $('.measureLabel').textContent = title + '　·　' + total + ' / ' + song.notes.length + ' 音';
    const next = !playback && !finished();
    for (const k of keys) {
      const m = +k.dataset.midi,
        focus = n.m === m && next;
      k.classList.toggle('target', focus);
      k.classList.toggle('sounding', !!playback && playback.head >= 0 && n.m === m);
      k.setAttribute('aria-current', String(focus));
      k.disabled = !next;
    }
    if (playback) {
      status.textContent = playback.paused
        ? '暂停中，旋律在这里等你'
        : playback.kind === 'replay'
          ? '弹完啦！听听配上伴奏的旋律'
          : playback.kind === 'phrase'
            ? '听这一句，看琴键亮起的顺序'
            : '先听一遍，再慢慢弹';
    } else if (finished()) {
      status.textContent =
        '✦　已点亮 ' + solved() + ' / ' + songs.length + ' 首　·　' + (online ? '护照已盖章' : '演奏完成');
      if (transient) status.textContent = '演奏完成 · 进度仅在本次打开期间保留';
    } else {
      const prev = song.notes[at - 1],
        repeat = prev && prev.m === n.m;
      status.textContent =
        (repeat ? '再弹一次　' : at ? '下一个音　' : '按金色琴键　') +
        names[n.m % 12] +
        ' · ' +
        (song.keys.indexOf(n.m) + 1);
    }
  }
  function sparkle(at, accent) {
    const [x, y] = point(at);
    glowAt = tide;
    ripple(x, y, accent ? gold : teal, 0.45);
    scatter(x, y, accent ? gold : teal, accent ? 23 : 8, accent ? 1.04 : 0.52);
    happy = 0.43;
    if (accent) shine = 1.15;
  }
  function flash(midi, error = false) {
    const key = keys.find((k) => +k.dataset.midi === midi);
    if (!key) return;
    key.classList.toggle('miss', error);
    key.classList.remove('pressed');
    void key.offsetWidth;
    key.classList.add('pressed');
    if (!error) {
      noteKey = key.getBoundingClientRect();
      pulseAt = tide;
    }
  }
  function press(midi) {
    if (mode !== 'piano' || !shade.hidden || playback || finished()) return;
    audio();
    const n = song.notes[cursor],
      correct = midi === n.m;
    // 错音给很短的回声，不扣分、不跳过曲谱上的音。
    sound()?.play(midi, ac.currentTime, correct ? limit((0.92 * n.d * 60) / song.bpm, 0.26, 1.5) : 0.16);
    flash(midi, !correct);
    if (!correct) {
      status.textContent = '没关系，试试亮着的 ' + names[n.m % 12];
      return;
    }
    const end = part[n.p].end === cursor + 1;
    sparkle(cursor, end);
    cursor++;
    saved.pianoSteps[song.id] = finished() ? 0 : cursor;
    if (finished()) {
      saved.performances[song.id] = (saved.performances[song.id] || 0) + 1;
      launchPlayback('replay', true);
      visit = 3;
      visitAt = tide - 0.5;
      shine = 3.5;
    } else refresh();
    save();
  }
  function keydown(e) {
    if (mode !== 'piano' || !shade.hidden || e.ctrlKey || e.altKey || e.metaKey) return;
    const i = '12345678'.indexOf(e.key);
    const index =
      i >= 0 ? i : ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK'].indexOf(e.code);
    if (index >= 0) {
      e.preventDefault();
      if (!e.repeat) press(song.keys[index]);
    }
  }
  // 触摸节奏只用于练习，回放按曲谱原时值还原。声音走音频时钟，画面慢一帧也不会改变拍速。
  function launchPlayback(kind, automatic = false) {
    if (saved.mute || !ac) {
      if (automatic) {
        controls();
        refresh();
      }
      notify('已静音，开启声音后可听伴奏回放');
      return;
    }
    if (!automatic) stop();
    const range = kind === 'phrase' ? part[song.notes[cursor].p] : { first: 0, end: song.notes.length };
    const { first, end } = range;
    const start = song.notes[first].t;
    playback = {
      kind,
      first,
      end,
      head: first - 1,
      next: first,
      scheduled: start,
      start,
      until: song.notes[end]?.t ?? song.duration,
      spb: (60 / song.bpm) * (kind === 'phrase' ? 1.2 : 1),
      at: clock() + (automatic ? 1.04 : 0.08),
      paused: false,
    };
    controls();
    refresh();
    tick();
  }
  function pause() {
    const p = playback;
    if (!p) return;
    if (!p.paused) {
      p.paused = true;
      instrument?.stop();
    } else {
      if (saved.mute || !ac) return notify('请先开启声音');
      // 续播从当前音的起点起，既能听清余音也不会漏掉下一个键。
      p.paused = false;
      p.next = max(p.first, p.head);
      p.head = p.next - 1;
      p.start = p.scheduled = song.notes[p.next].t;
      p.at = clock() + 0.06;
    }
    controls();
    refresh();
  }
  function returnToKeys() {
    stop();
    controls();
    refresh();
  }
  function tick() {
    const p = playback;
    if (!p || p.paused) return;
    const now = clock(),
      here = p.start + (now - p.at) / p.spb,
      voice = sound();
    const ahead = min(p.until, here + 0.32 / p.spb);
    if (p.scheduled < ahead) {
      const from = max(p.scheduled, here - 0.06 / p.spb);
      if (from < ahead) voice?.backing(song, from, ahead, p.at + (from - p.start) * p.spb, p.spb);
      p.scheduled = ahead;
    }
    while (p.next < p.end && song.notes[p.next].t < ahead) {
      const n = song.notes[p.next++],
        at = p.at + (n.t - p.start) * p.spb;
      if (at >= now - 0.08) voice?.play(n.m, max(now, at), n.d * p.spb * 0.96);
    }
    let before = p.head;
    while (p.head + 1 < p.end && song.notes[p.head + 1].t <= here) p.head++;
    if (before !== p.head) {
      flash(song.notes[p.head].m);
      sparkle(p.head, part[song.notes[p.head].p].end === p.head + 1);
      refresh();
    }
    if (here >= p.until + 0.52 / p.spb) {
      playback = null;
      controls();
      refresh();
    }
  }
  function list() {
    if (playback && !playback.paused) pause();
    openBox(
      'TIDAL PIANO',
      '星海曲集',
      '<p>已点亮 ' +
        solved() +
        ' / ' +
        songs.length +
        ' 首　·　选一首跟着光弹奏</p><div class="songList">' +
        songs
          .map((s, i) => {
            const n = resumeAt(s);
            return btn(
              'pSong' + i,
              '<span class="disc">' +
                (saved.performances[s.id] ? '✦' : String(i + 1).padStart(2, '0')) +
                '</span><span><b>' +
                s.title +
                '</b><small>' +
                s.subtitle +
                '</small></span><em>' +
                (n
                  ? '继续 ' + n + '/' + s.notes.length
                  : saved.performances[s.id]
                    ? '已点亮'
                    : '共 ' + s.notes.length + ' 音') +
                '</em> ›',
              '',
              s === song ? 'active' : '',
            );
          })
          .join('') +
        '</div>',
    );
  }
  function action(key) {
    if (key === 'pOpen') open();
    else if (key === 'pList') list();
    else if (key.startsWith('pSong')) {
      const target = songs[+key.slice(5)];
      if (target === song && !finished()) closeBox();
      else if (target) open(target);
    } else if (key === 'pInvite') invite();
    else if (key === 'pCopy') copyInvite();
    else if (key === 'pPause') pause();
    else if (key === 'pStop') returnToKeys();
    else if (key === 'pDemo') launchPlayback('demo');
    else if (key === 'pPhrase') launchPlayback('phrase');
    else if (key === 'pReplay') launchPlayback('replay');
    else if (key === 'pNext') open(songs[(songs.indexOf(song) + 1) % songs.length]);
    else if (key === 'pAgain') {
      saved.pianoSteps[song.id] = 0;
      open(song);
    }
  }
  // 同曲邀请只带内置曲目的标识，避免把玩家的音乐信、演奏进度或本地路径一起转发。
  function invite() {
    if (playback && !playback.paused) pause();
    openBox(
      'TIDAL PIANO',
      '送一首《' + song.title + '》',
      '<p>朋友打开就能听完整编曲，也能跟着琴键弹。</p><input id="tuneLink" readonly aria-label="同曲邀请网址">' +
        btn('pCopy', '复制链接', '', 'primary') +
        '<small class="note" id="copied" role="status">只分享曲目，不包含个人存档。</small>',
    );
    const link = $('#tuneLink');
    link.value = 'https://zhuixunzhe.github.io/ai-playground/sea/#piano=' + song.id;
    link.onclick = () => link.select();
  }
  async function copyInvite() {
    const link = $('#tuneLink'),
      msg = $('#copied');
    try {
      await navigator.clipboard.writeText(link.value);
      msg.textContent = '已复制，可发给朋友一起弹。';
    } catch {
      link.focus();
      link.select();
      msg.textContent = '请长按复制选中的网址。';
    }
  }
  function fromLink(id) {
    const s = lookup(id);
    if (s) open(s);
    else notify('没有找到这首曲子，试试曲集里的其他歌吧');
  }
  function silence() {
    if (playback && !playback.paused) pause();
    instrument?.stop();
  }
  // 曲谱在同一句中固定位置，从左到右读。音高决定星点高度，琴键号码始终与实际键位一致。
  function point(at) {
    const n = song.notes[at],
      row = part[n.p],
      span = row.end - row.first;
    const dx = min(staff.width / span, 94);
    return [
      staff.left + staff.width / 2 + (at - row.first - (span - 1) * 0.5) * dx,
      staff.top + staff.height * (0.644 - (song.keys.indexOf(n.m) - 3.5) * 0.044),
    ];
  }
  function paint(c, dt) {
    const cur = playHead(),
      row = part[song.notes[cur].p],
      atEnd = finished() && !playback;
    const r = min(23, (staff.width / (row.end - row.first)) * 0.344, staff.height * 0.118);
    const [x, y] = point(cur),
      t = tide;
    const h = staff.height;
    c.save();
    c.lineCap = 'round';
    let glint = limit(1 - (t - pulseAt) * 2.4);
    if (glint > 0 && noteKey) {
      const center = noteKey.left + noteKey.width / 2;
      blob(c, center, noteKey.top, min(200, noteKey.width * 1.8), gold, glint * 0.9);
      const g = fade(c, 0, noteKey.top, 0, noteKey.top - h * 0.86, [gold + '66', teal + '00']);
      c.fillStyle = g;
      c.fillRect(noteKey.left, noteKey.top - h * 0.86, noteKey.width, h * 0.86);
    }
    const left = point(row.first)[0],
      right = point(row.end - 1)[0];
    const arrived = playback ? playback.head : cursor - 1;
    for (let j = 0; j < 3; j++) {
      c.beginPath();
      for (let i = 0; i <= 60; i++) {
        let v = i / 60,
          u = lerp(left - 2 * r, right + 2 * r, v);
        const b =
          staff.top + staff.height * (0.67 + 0.059 * (j - 1) + 0.033 * sin(t * 0.62 + v * 8 + j * 0.31));
        if (i) c.lineTo(u, b);
        else c.moveTo(u, b);
      }
      stroke(c, '#b2fffe36', 0.87);
    }
    for (let i = row.first + 1; i < row.end; i++) {
      const [a, b] = point(i - 1),
        [u, v] = point(i);
      c.beginPath();
      c.moveTo(a, b);
      c.bezierCurveTo((a + u) / 2, b, (a + u) / 2, v, u, v);
      stroke(c, i <= arrived ? teal : '#ccf7ff99', max(1.3, r * 0.111));
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold ' + max(10, r * 0.94) + 'px system-ui';
    for (let i = row.first; i < row.end; i++) {
      const [a, b] = point(i),
        lit = i <= arrived,
        target = i === cur && !atEnd;
      const tone = song.notes[i].m,
        size = target ? r * 1.1 : r;
      const col = target ? gold : lit ? teal : '#caf3ff';
      if (target || lit) blob(c, a, b, size * 2.7, col, target ? 0.86 : 0.33);
      if (target) {
        disk(c, a, b, size * (1.26 + 0.08 * sin(t * 5)), null, '#fff5c9bd', 1.2);
        glyph(c, a + r * 0.9, b - r * 0.89, r * 0.46, cream);
      }
      disk(
        c,
        a,
        b,
        size,
        target ? '#ffdb88' : lit ? '#9af6e4' : '#092753cf',
        target || lit ? cream : '#cdeeffa6',
        1.25,
      );
      if (lit && !target) glyph(c, a, b, size * 0.65, '#0c5269', 5);
      else {
        c.fillStyle = target ? '#472629' : '#eafcff';
        c.fillText(song.keys.indexOf(tone) + 1, a, b + 0.45);
      }
    }
    // 水母跟着已演奏的旋律游动，当前目标的星光与键盘用相同的颜色。
    if (h > 82) {
      const s = min(h * 0.114, staff.width * 0.094, 52);
      const cx = limit(x, staff.left + s * 1.3, staff.right - s * 1.3);
      const cy = staff.top + h * 0.214 + sin(t * 1.72) * s * 0.15;
      const k = 1 - expDecay(8, dt);
      glowX = lerp(glowX ?? cx, cx, k);
      glowY = lerp(glowY ?? cy, cy, k);
      if (!atEnd) {
        c.setLineDash([1.4, 6]);
        c.beginPath();
        c.moveTo(glowX, glowY + s * 0.1);
        c.lineTo(x, y - r * 1.35);
        stroke(c, '#fff2b694', 1.45);
        c.setLineDash([]);
      }
      const swell = 1 + max(0, 1 - 4 * (t - glowAt)) * 0.16;
      bell(c, glowX, glowY, s * swell, homeColor(), saved.wear, true);
      if (h > 210) {
        const side = cx > staff.left + staff.width / 2 ? 1 : -1;
        for (let j = 1; j <= 2; j++)
          bell(
            c,
            glowX + side * (s * (1.55 + j * 0.79)) * -1,
            glowY + s * 0.36 * sin(t + j * 3),
            s * (0.49 - j * 0.092),
            dyes[j],
          );
      }
    }
    c.restore();
  }
  return { fromLink, action, resize, tick, paint, stop, silence, lastSong, keydown };
})();
