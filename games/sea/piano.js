// 乐句提示、琴键判定、自动演奏都从同一份曲谱读取。玩家可以停下来找键，只有主动按对才记进度。
const piano = (() => {
  const { songs } = pianoAudio;
  const names = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
  // 八个白键的起点随曲目变化，简谱始终按 1=C 标记，中央 C 所在的八度不加点。
  const whitePitches = [0, 2, 4, 5, 7, 9, 11];
  const degree = (m) => whitePitches.indexOf(m % 12) + 1;
  const octave = (m) => (m < 60 ? 'low' : m >= 72 ? 'high' : '');
  const octaveNames = { low: '低音', '': '中音', high: '高音' };
  const label = (m) => octaveNames[octave(m)] + ' ' + degree(m) + ' ' + names[m % 12];
  let song, part, cursor, instrument, playback, staff, panels, keys, status, tools;
  const colors = ['#ff92ad', '#ffb276', '#ffe588', '#9bffb5', '#59ffea', '#76ccff', '#afa4ff', '#fc9bff'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let roll, offsets, position, travel, blooms;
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
    if (playback?.kind === 'preview') library.highlight(-1);
    playback = null;
    instrument?.stop();
  }
  function playHead() {
    return playback ? max(playback.first, playback.head) : min(cursor, song.notes.length - 1);
  }
  function keyboard(s) {
    return s.keys
      .map((m, i) => {
        const black = s.keys[i + 1] === m + 2;
        const key =
          '<button class="ivory" data-midi="' +
          m +
          '" aria-label="' +
          label(m) +
          '"><b class="' +
          octave(m) +
          '">' +
          degree(m) +
          '</b><small>' +
          names[m % 12] +
          '</small></button>';
        return (
          key +
          (black
            ? '<button class="ebony" style="left:' +
              (i + 1) * 12.5 +
              '%" data-midi="' +
              (m + 1) +
              '" aria-label="' +
              names[(m + 1) % 12] +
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
    blooms = [];
    // 长音留白、短音分开。压缩极端时值的视觉间距，避免长音占满屏幕或连音挤成一条。
    offsets = [0];
    for (const n of song.notes) offsets.push(offsets[offsets.length - 1] + limit(sqrt(n.d), 0.7, 1.5));
    position = offsets[cursor] - (reduced.matches ? 0 : 0.85);
    travel = { from: position, at: tide, duration: 0.55 };
    scenery(songs.indexOf(song) % palettes.length);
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
        '</div><div class="measureLabel"></div></div><div class="cue" role="status"></div>' +
        '<div class="melodyStaff" aria-hidden="true"><div class="roll"></div></div>' +
        '<div class="keyboard" role="group" aria-label="钢琴，数字 1 到 7 对应 Do 到 Si，上点高八度，下点低八度">' +
        keyboard(song) +
        '</div><div class="pianoActions"></div></div>',
    );
    roll = $('.roll');
    song.notes.forEach((n, i) => {
      const bar = document.createElement('i');
      const lane = song.keys.indexOf(n.m);
      bar.style.left = (lane + 0.5) * 12.5 + '%';
      bar.style.bottom = 'calc(var(--step) * ' + offsets[i] + ')';
      bar.style.height = 'calc(var(--step) * ' + (offsets[i + 1] - offsets[i]) * 0.7 + ')';
      roll.append(bar);
    });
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
    // 谱面与键盘共用宽度。只在布局变化时取尺寸，手机横放时减少同屏音符以保持间隔。
    $('.melodyStaff').style.setProperty(
      '--step',
      (staff.height < 120 ? 26 : staff.height < 200 ? 22 : 18) + '%',
    );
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
    const first = playback ? at : cursor;
    const end = playback ? playback.end : song.notes.length;
    for (let i = 0; i < roll.children.length; i++) {
      const bar = roll.children[i];
      // 只保留视口附近的音符，防止手机将整首曲子缓存成超长图层。
      bar.hidden = i < first || i >= end || i > first + 9;
      bar.className = i === first && next ? 'aim' : i === first + 1 && i < end ? 'ahead' : '';
    }
    moveRoll();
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
      const prev = song.notes[at - 1];
      const range = octave(n.m);
      const upcoming = song.notes[at + 1];
      if (prev?.m === n.m) status.textContent = '同一个键，再弹一次';
      else if (range && (!prev || octave(prev.m) !== range))
        status.textContent =
          range === 'low' ? '按金色键　·　下方的点表示低八度' : '按金色键　·　上方的点表示高八度';
      else if (!at) status.textContent = '按金色琴键，光条会等你';
      else if (!upcoming) status.textContent = '最后一个音啦';
      else status.innerHTML = '按金色琴键　·　<span>青色是下一音</span>';
      // 让读屏也能预告下一键，直接读出圆点代表的音区。
      const prompt = document.createElement('span');
      prompt.className = 'keyPrompt';
      prompt.textContent = '，当前 ' + label(n.m) + (upcoming ? '，下一键 ' + label(upcoming.m) : '');
      status.append(prompt);
    }
  }
  function sparkle(at, accent) {
    const lane = song.keys.indexOf(song.notes[at].m);
    blooms.push({ lane, at: tide, accent });
    if (blooms.length > 8) blooms.shift();
    if (!reduced.matches && accent) {
      const x = staff.left + ((lane + 0.5) * staff.width) / 8;
      ripple(x, staff.bottom, colors[lane], 0.6);
      scatter(x, staff.bottom, gold, 14, 1.04);
      shine = 1.15;
    }
    happy = 0.43;
  }
  function flash(midi, error = false) {
    const key = keys.find((k) => +k.dataset.midi === midi);
    if (!key) return;
    key.classList.toggle('miss', error);
    key.classList.remove('pressed');
    void key.offsetWidth;
    key.classList.add('pressed');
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
      status.textContent = '试试金色键　·　' + label(n.m);
      return;
    }
    const end = part[n.p].end === cursor + 1;
    sparkle(cursor, end);
    // 提前按对也立刻发声。连按时缩短追赶距离，不能让谱面落后手指好几拍。
    travel = {
      from: max(position, offsets[cursor] - 0.5),
      at: tide,
      duration: min(1.2, (n.d * 60) / song.bpm) / (1 + max(0, offsets[cursor] - position)),
    };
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
    if (mode !== 'piano' || !shade.hidden || playback || finished() || e.ctrlKey || e.altKey || e.metaKey)
      return;
    let midi;
    if (/^[1-7]$/.test(e.key)) {
      // 两端的白键同名、相差八度。数字跟随目标音区，字母和触摸始终精确对应实体键位。
      const target = song.notes[cursor].m;
      const digit = Number(e.key);
      midi = degree(target) === digit ? target : song.keys.find((m) => degree(m) === digit);
    } else {
      const index = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK'].indexOf(e.code);
      if (index >= 0) midi = song.keys[index];
    }
    if (midi !== undefined) {
      e.preventDefault();
      if (!e.repeat) press(midi);
    }
  }
  // 触摸节奏只用于练习，回放按曲谱原时值还原。声音走音频时钟，画面慢一帧也不会改变拍速。
  function launchPlayback(kind, automatic = false, length = song.notes.length) {
    if (saved.mute || !ac) {
      if (automatic) {
        controls();
        refresh();
      }
      notify('已静音，开启声音后可听伴奏回放');
      return;
    }
    if (!automatic) stop();
    const range = kind === 'phrase' ? part[song.notes[cursor].p] : { first: 0, end: length };
    const { first, end } = range;
    const start = song.notes[first].t;
    playback = {
      kind,
      first,
      end,
      head: first - 1,
      next: first,
      scheduled: start,
      beat: start,
      start,
      until: song.notes[end]?.t ?? song.duration,
      spb: (60 / song.bpm) * (kind === 'phrase' ? 1.2 : 1),
      at: clock() + (automatic ? 1.04 : 0.08),
      paused: false,
    };
    if (kind !== 'preview') {
      controls();
      refresh();
    }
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
      p.beat = p.start;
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
    if (p.kind === 'preview') {
      if (before !== p.head) library.light(song.keys.indexOf(song.notes[p.head].m));
      if (here >= p.until + 0.4 / p.spb) stop();
      return;
    }
    p.beat = here;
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
  // 试听走同一套钢琴和伴奏调度，只演奏开头两句，不更改上次练习曲和存档进度。
  function preview(index) {
    const track = songs[index];
    if (mode !== 'home' || !track) return;
    if (saved.mute || !ac) return notify('请先开启声音');
    const wasPlaying = playback && song === track;
    stop();
    if (wasPlaying) return;
    song = track;
    const end = song.notes.findIndex((n) => n.p >= 2);
    library.highlight(index);
    launchPlayback('preview', false, end > 0 ? end : song.notes.length);
  }
  function action(key) {
    if (key === 'pOpen') open();
    else if (key === 'pList') home();
    else if (key.startsWith('pSong')) {
      const target = songs[+key.slice(5)];
      if (target) open(target);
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
    if (playback?.kind === 'preview') return stop();
    if (playback && !playback.paused) pause();
    instrument?.stop();
  }
  function moveRoll() {
    let next;
    if (playback) {
      // 随音频时钟插值，使示范中的每一音都在发声时恰好接触琴键。暂停时 beat 也停止。
      const i = playHead();
      const n = song.notes[i];
      const progress = limit((playback.beat - n.t) / n.d, -0.8, 1);
      next = lerp(offsets[i], offsets[i + 1], progress);
    } else {
      // 跟弹的时钟最远只能走到待弹音，错音、等待都不会消费后面的音符。
      const progress = limit((tide - travel.at) / travel.duration);
      next = lerp(travel.from, offsets[cursor], progress);
    }
    if (position === next && roll.style.transform) return;
    position = next;
    roll.style.transform = 'translateY(calc(var(--step) * ' + position + '))';
  }
  function bloom(c, hit) {
    const age = tide - hit.at;
    if (age > 1.65) return;
    const w = staff.width / 8,
      h = staff.height,
      y = staff.bottom;
    const x = staff.left + (hit.lane + 0.5) * w,
      color = colors[hit.lane];
    const light = limit(1 - age / 0.85);
    if (light > 0) {
      c.globalAlpha = light;
      blob(c, x, y, w * 2.8, color, 0.85);
      c.fillStyle = fade(c, x, y, x, y - h, [color, color + '77', color + '00']);
      c.fillRect(x - w / 2, y - h, w, h);
      if (!reduced.matches) {
        const spread = w * (0.35 + 0.9 * (1 - light));
        oval(c, x, y - 2, spread, 3 * light, 0, cream);
        glyph(c, x, y - w * 0.23, w * 0.42 * light, '#ffffff');
      }
    }
    if (reduced.matches) return;
    // 气泡从刚按下的键向上浮，按键不同，光柱和泡壁的颜色也不同。
    const count = hit.accent ? 11 : low ? 4 : 7;
    for (let j = 0; j < count; j++) {
      const progress = (age - j * 0.026) / 1.38;
      if (progress <= 0 || progress >= 1) continue;
      const phase = j * 2.4 + hit.lane;
      const u = x + w * (sin(phase) * 0.42 + sin(progress * 7 + phase) * (0.18 + progress * 0.7));
      const v = y - h * (0.48 + 0.39 * cos(j * 4) ** 2) * progress;
      const r = min(9, w * 0.16) * (0.45 + (j % 4) * 0.24) * (1 + progress * 0.4);
      c.globalAlpha = limit((1 - progress) * 1.8);
      if (j % 4 === 0) glyph(c, u, v, r * 1.55, cream);
      else {
        c.globalCompositeOperation = 'source-over';
        disk(c, u, v, r, color + '67', color, 1.2);
        disk(c, u - r * 0.29, v - r * 0.37, r * 0.26, '#ffffff');
        c.globalCompositeOperation = 'screen';
      }
    }
  }
  function paint(c) {
    moveRoll();
    const { left, top, width, height } = staff;
    if (height <= 0) return;
    c.save();
    if (height > 125) {
      const r = min(height * 0.115, width * 0.088, 48);
      const x = left + width * (0.5 + 0.36 * sin(tide * 0.36 - 0.95));
      const y = top + height * 0.28 + r * 0.36 * sin(tide * 1.48);
      bell(c, x, y, r * (1 + happy * 0.31), homeColor(), saved.wear, true);
    }
    c.beginPath();
    c.rect(0, top, W, height);
    c.clip();
    c.globalCompositeOperation = 'screen';
    for (const hit of blooms) bloom(c, hit);
    c.restore();
  }
  return {
    fromLink,
    preview,
    resumeAt,
    solved,
    action,
    resize,
    tick,
    paint,
    stop,
    silence,
    lastSong,
    keydown,
  };
})();
