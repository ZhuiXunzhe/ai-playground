let draftMode = true,
  ac,
  bus,
  reverb,
  ambient = 0,
  musicOn = false,
  stepAt = 0,
  beat = -1,
  layer = [],
  reply = [],
  locked = false,
  instrument = 0,
  tempo = 96,
  receive = null,
  giftText = '';
const voices = ['水母琴', '鲸低音', '鱼群', '风铃', '浪鼓'],
  scale = [48, 50, 52, 55, 57, 60, 62, 64, 67];
function audio() {
  if (saved.mute) return;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      bus = ac.createGain();
      bus.gain.value = 0.55;
      bus.connect(ac.destination);
      reverb = ac.createDelay();
      reverb.delayTime.value = 0.29;
      let wet = ac.createGain();
      wet.gain.value = 0.21;
      reverb.connect(wet);
      wet.connect(bus);
      wet.connect(reverb);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    saved.mute = true;
    soundLabel();
    notify('此环境暂不能播放声音');
  }
}
function note(v, k, amp = 0.62, pan = 0.5, delay = 0) {
  if (!ac || saved.mute || document.hidden) return;
  let when = ac.currentTime + delay,
    d = [1.85, 2.42, 0.43, 1.65, 0.32][v],
    f = 440 * 2 ** ((scale[k] - 69) / 12) * [1, 0.5, 2, 2.005, 0.54][v];
  for (let j = 0; j < (low ? 1 : 2); j++) {
    let a = ac.createGain(),
      o = ac.createOscillator(),
      pitch = f * (j ? (v === 3 ? 3.01 : 2) : 1);
    o.type = (v === 1 || v === 2) && !j ? 'triangle' : 'sine';
    o.frequency.setValueAtTime(pitch, when);
    if (v === 4) o.frequency.exponentialRampToValueAtTime(37, when + 0.22);
    a.gain.setValueAtTime(0.0001, when);
    a.gain.exponentialRampToValueAtTime(amp * (j ? 0.045 : 0.18), when + (v === 1 ? 0.11 : 0.019));
    a.gain.exponentialRampToValueAtTime(0.0001, when + d);
    o.connect(a);
    let out = a;
    if (ac.createStereoPanner) {
      out = ac.createStereoPanner();
      out.pan.value = limit(pan) * 1.5 - 0.75;
      a.connect(out);
    }
    out.connect(bus);
    out.connect(reverb);
    o.start(when);
    o.stop(when + d + 0.05);
  }
}
function chord(i) {
  [0, 2, 3, 5, 7].forEach((n, k) =>
    note(k % 2 ? 3 : 0, min(8, n + (i % 2)), 0.54, 0.25 + 0.1 * k, k * 0.135),
  );
}
function songTick() {
  if (mode !== 'music') {
    if (tide > ambient) {
      ambient = tide + 4.3;
      note(1, [0, 3, 2, 4][floor(tide / 4.3) % 4], 0.19);
      note(0, 5, 0.11, 0.62, 1.2);
    }
    return;
  }
  if (musicOn && tide >= stepAt) {
    beat = (beat + 1) % 16;
    stepAt = tide + 30 / tempo;
    for (let [i, k, v] of [...layer, ...reply])
      if (i === beat) {
        note(v, k, 0.7, i / 15);
        let p = spot(i, k);
        scatter(...p, dyes[v], 4, 0.29);
      }
    if (beat === 0 && reply.length && layer.length) shine = 2;
  }
}
function checkGift(raw) {
  try {
    let obj = JSON.parse(decodeURIComponent(escape(atob(raw.replace(/-/g, '+').replace(/_/g, '/')))));
    if (!Array.isArray(obj) || obj.length !== 5) return null;
    let [speed, s1, s2, word, previous] = obj;
    if (
      ![72, 96, 120].includes(speed) ||
      ![s1, s2].every((s) => typeof s === 'string' && /^([0-9a-f][0-8][0-4]){0,48}$/.test(s)) ||
      !s1 ||
      ![word, previous].every((s) => typeof s === 'string' && s.length <= 45)
    )
      return null;
    const read = (s) => (s.match(/.../g) || []).map((trio) => trio.split('').map((n) => parseInt(n, 16)));
    return { speed, first: read(s1), answer: read(s2), word, previous };
  } catch {
    return null;
  }
}
// 链接的片段只保存两轨音符与显式填写的留言，不带昵称或本地收藏。
function encodeSong(text) {
  let encode = (a) => a.map((q) => q.map((n) => n.toString(16)).join('')).join('');
  const data = JSON.stringify([tempo, encode(layer), encode(reply), text, locked ? giftText : '']);
  let token = btoa(unescape(encodeURIComponent(data)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  let root =
    location.protocol === 'file:'
      ? 'https://zhuixunzhe.github.io/ai-playground/sea/'
      : location.href.split(/[?#]/)[0];
  return root + '#duo=' + token;
}
// 洋流碰星的即时音高必须和寄给好友的音乐信一致。
function stageNote([x, y], i) {
  return [i * 2, round(8 - y * 0.019), i % 2 ? 2 : 0];
}
function music(src = 'draft') {
  draftMode = src === 'draft';
  locked = src === 'in';
  giftText = locked ? receive.word : '';
  if (locked) {
    layer = receive.first.map((a) => a.slice());
    reply = receive.answer.map((a) => a.slice());
    tempo = receive.speed;
    instrument = 2;
  } else {
    layer = src === 'stage' ? g.song.map(stageNote) : saved.draft.map((a) => a.slice());
    reply = [];
    instrument = 0;
    tempo = src === 'stage' ? 96 : saved.tempo || 96;
  }
  display(
    'music',
    '<div class="subhead"><div class="tag">OCEAN SOUND LAB</div><h2>' +
      (locked ? '星海合奏' : '海洋音乐盒') +
      '</h2><p>' +
      (locked ? '金圈是朋友的音符，点空处加上你的声音' : '点按或滑动谱曲 · 左右是节拍，上下是音高') +
      '</p></div><div class="artboard"></div><div class="musictools">' +
      btn('voice', '水母琴') +
      btn('speed', '96 BPM') +
      btn('example', '灵感') +
      '</div><div class="foot">' +
      btn('toggle', '播放') +
      btn('del', '撤销') +
      btn('clear', '清空') +
      btn('send', '寄出', 'mail', 'primary') +
      '</div>',
  );
  beat = -1;
  musicOn = locked || src === 'stage';
  stepAt = tide + 0.3;
  refreshMusic();
}
function refreshMusic() {
  $('[data-act=voice]').textContent = voices[instrument] + ' ›';
  $('[data-act=speed]').textContent = tempo + ' BPM';
  $('[data-act=speed]').disabled = locked;
  $('[data-act=toggle]').innerHTML = icon(musicOn ? 'pause' : 'go') + (musicOn ? '暂停' : '播放');
  $('[data-act=del]').disabled = !(locked ? reply : layer).length;
  if (draftMode) {
    saved.draft = layer.map((n) => n.slice());
    saved.tempo = tempo;
    save();
  }
}
function spot(i, k) {
  let { x, y, w, h } = bounds;
  return [x + (w * (i + 0.5)) / 16, y + (h * (8.5 - k)) / 9];
}
function addTone(x, y) {
  let { x: l, y: a, w, h } = bounds,
    i = floor(((x - l) / w) * 16),
    k = 8 - floor(((y - a) / h) * 9);
  if (i < 0 || i >= 16 || k < 0 || k > 8 || strokes.has(i * 9 + k)) return;
  strokes.add(i * 9 + k);
  let row = locked ? reply : layer,
    j = row.findIndex((v) => v[0] === i && v[1] === k);
  if (j !== -1) row.splice(j, 1);
  else if (row.length >= 48) {
    notify('这一轨已满 48 个音符');
    return;
  } else {
    row.push([i, k, instrument]);
    note(instrument, k, 0.6, i / 15);
    ripple(...spot(i, k), dyes[instrument], 0.44);
  }
  refreshMusic();
}
function boardMusic(c) {
  let { x, y, w, h } = bounds,
    a = w / 16,
    b = h / 9,
    r = min(a * 0.38, b * 0.38, 15);
  c.save();
  c.fillStyle = '#0613357c';
  c.fillRect(x, y, w, h);
  for (let i = 0; i < 16; i++)
    for (let k = 0; k < 9; k++) {
      let [u, v] = spot(i, k);
      disk(c, u, v, i % 4 === 0 ? 2.35 : 1.45, i % 4 ? '#cef4ff77' : '#ffe2bbae');
      if (!k && i % 4 === 0)
        ribbon(
          c,
          [
            [u - a / 2, y],
            [u - a / 2, y + h],
          ],
          '#daffff52',
          0.85,
        );
    }
  if (beat >= 0) {
    let u = x + a * (beat + limit(1 - ((stepAt - tide) * tempo) / 30));
    c.fillStyle = fade(c, u - 2 * a, 0, u, 0, ['#a0ffff00', '#91fff534']);
    c.fillRect(u - 2 * a, y, 2 * a, h);
    ribbon(
      c,
      [
        [u, y],
        [u, y + h],
      ],
      cream,
      1.3,
    );
  }
  for (let row of [layer, reply]) {
    for (let [i, k, v] of row) {
      let [u, p] = spot(i, k),
        col = dyes[v];
      if (i === beat) blob(c, u, p, r * 4, col, 0.67);
      if (row === layer && locked) disk(c, u, p, r + 3, null, gold, 1.8);
      disk(c, u, p, r, col + 'cb', cream, 0.95);
      glyph(c, u, p, r * 0.7, '#fff');
    }
  }
  c.restore();
}
function letters() {
  if (!receive) {
    openBox(
      'SEA MAIL',
      '星海来信',
      '<p>先在音乐盒里点出一段旋律，写下想说的话，再把链接发给朋友。对方可以加一轨旋律，回赠一首二重奏。</p>' +
        btn('music', '写一封音乐信', 'music', 'primary') +
        '<div>' +
        btn('about', '关于与初代星海') +
        '</div>',
    );
    return;
  }
  openBox(
    'SEA MAIL',
    receive.answer.length ? '收到一首合奏' : '有人寄来一片海',
    '<article><p id="greeting"></p></article>' +
      btn('listen', '听一听，加入合奏', 'music', 'primary') +
      '<small class="note">启用声音，点空白格添加自己的音符。</small>',
  );
  $('#greeting').textContent =
    [receive.previous, receive.word].filter(Boolean).join('\n') || '海风从远方捎来一首歌。';
}
function sendPanel() {
  if (!layer.length) return notify('先点几颗星，写一小段旋律');
  openBox(
    'SEA MAIL',
    locked ? '寄回这首合奏' : '寄一片星海',
    '<p>对方可以打开链接听歌，再加一轨旋律。</p><textarea maxlength="42" id="words" aria-label="留言" rows="2"></textarea><small class="note">链接含音符和留言，请只发给想分享的人。</small><div class="flex">' +
      btn('copy', '复制链接', '', 'primary') +
      (navigator.share ? btn('share', '系统分享') : '') +
      btn('card', '存纪念卡') +
      '</div><div id="copyResult"></div>',
  );
  $('#words').value = locked ? '两个人的旋律，刚刚好。' : '有一片会唱歌的海，想送给你。';
}
async function ship(action) {
  let word = $('#words').value,
    link = encodeSong(word);
  if (action === 'card') {
    let c = document.createElement('canvas');
    c.width = 900;
    c.height = 1200;
    let a = c.getContext('2d');
    a.drawImage(far.canvas, 0, 0, 900, 1200);
    a.drawImage(near.canvas, 0, 0, 900, 1200);
    a.textAlign = 'center';
    a.fillStyle = cream;
    a.font = '25px Avenir, sans-serif';
    a.fillText('S T A R   T I D E   Ⅱ', 450, 126);
    a.font = '62px "Songti SC",serif';
    a.fillText(reply.length ? '两个人的星海' : '一封星海来信', 450, 222);
    bell(a, reply.length ? 310 : 450, 465, 128, teal);
    if (reply.length) bell(a, 592, 490, 122, rose);
    for (let [i, k, v] of [...layer, ...reply]) {
      let x = 95 + 47 * i,
        y = 900 - 40 * k;
      blob(a, x, y, 27, dyes[v], 0.99);
      glyph(a, x, y, 11, cream);
    }
    a.fillStyle = 'white';
    a.font = '32px "Songti SC",serif';
    let letters = Array.from(word);
    for (let i = 0; i < letters.length; i += 18)
      a.fillText(letters.slice(i, i + 18).join(''), 450, 975 + (45 * i) / 18, 755);
    let aTag = document.createElement('a');
    aTag.href = c.toDataURL('image/png');
    aTag.download = '星海来信.png';
    aTag.click();
    $('#copyResult').innerHTML = '<small class="note">图片只展示纪念卡，想让好友听歌请另发链接。</small>';
    return;
  }
  try {
    if (action === 'share') await navigator.share({ title: '晚安星海 · 听听这封音乐信', url: link });
    else {
      await navigator.clipboard.writeText(link);
      if ($('#copyResult')) $('#copyResult').textContent = '已复制，粘贴到微信即可。';
    }
  } catch (e) {
    if (e.name === 'AbortError' || !$('#copyResult')) return;
    $('#copyResult').innerHTML =
      '<small class="note">长按网址即可复制</small><input readonly aria-label="音乐信链接">';
    let box = $('#copyResult input');
    box.value = link;
    box.select();
  }
}
