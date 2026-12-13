// 跟弹与回放共用一份主旋律。数字是拍长，小写 g a b 属于低一组，c d e 属于高一组。
const pianoAudio = (() => {
  const midi = {
    g: 55,
    a: 57,
    b: 59,
    C: 60,
    D: 62,
    E: 64,
    F: 65,
    G: 67,
    A: 69,
    B: 71,
    c: 72,
    d: 74,
    e: 76,
  };
  const leftHand = new Map();
  function score(id, title, subtitle, bpm, first, phrases, chords, meter) {
    const white = Object.values(midi);
    const keys = white.slice(white.indexOf(midi[first]), white.indexOf(midi[first]) + 8);
    const notes = [];
    let t = 0;
    phrases.forEach((line, p) => {
      for (const word of line.split(' ')) {
        const m = midi[word[0]],
          d = word.length > 1 ? Number(word.slice(1)) : 1;
        notes.push({ m, t, d, p });
        t += d;
      }
    });
    leftHand.set(id, arrange(id, chords.split(' '), t, meter));
    return { id, title, subtitle, bpm, keys, notes, duration: t };
  }

  // 使用开放排列，把根音和三音拉开，给左手在手机小扬声器上留出清晰的音区。
  const voicings = {
    C: [36, 43, 52, 55, 60],
    Ce: [40, 48, 55, 60, 64],
    Cg: [43, 48, 52, 55, 60],
    Dm: [38, 45, 53, 57, 62],
    Em: [40, 47, 55, 59, 64],
    Am: [33, 45, 52, 60, 64],
    F: [41, 48, 53, 57, 60],
    G: [31, 43, 50, 59, 62],
    G7: [31, 43, 53, 59, 62],
    Gb: [35, 43, 50, 55, 59],
    G4: [31, 43, 50, 60, 62],
    D7: [38, 45, 54, 60, 62],
  };
  // 先唱弱起，再让低音落在第一个重拍。手动划分的跟弹乐句不必和换和弦的位置一致。
  function arrange(id, progression, end, { beats = 2, pickup = 0 } = {}) {
    const events = [];
    const largo = id === 'canon' || id === 'home' || id === 'farewell';
    for (let i = 0; i < progression.length; i++) {
      const last = i === progression.length - 1;
      // 这两首三拍子在末小节第二拍才回到主音，终止和弦也跟着晚一拍。
      const resolve = last && (id === 'newyear' || id === 'lullaby');
      const start = pickup + beats * i + (resolve ? 1 : 0);
      const pitches = voicings[progression[i]];
      function add(offset, index, length, gain) {
        if (start + offset < end)
          events.push({ t: start + offset, m: pitches[index], d: length, amp: gain });
      }
      // 收束时轻轻滚奏，留出最后的共鸣。伴奏音都保留独立起拍，便于分片预排。
      if (last) {
        add(0, 0, 2.4, 0.56);
        add(0.0625, 1, 2.1, 0.35);
        add(0.125, 2, 2, 0.38);
        add(0.1875, 3, 1.8, 0.3);
        continue;
      }
      if (id === 'row') {
        // 六八拍的两个重音一高一低，划到三连音时不与主旋律争拍。
        add(0, 0, 1.4, 0.55);
        add(1, 2, 0.54, 0.26);
        add(1.5, 1, 1.25, 0.43);
        add(2.5, 3, 0.48, 0.26);
      } else if (id === 'lullaby') {
        add(0, 0, 2.7, 0.49);
        add(0.5, 1, 1.9, 0.3);
        add(1, 2, 1.4, 0.37);
        add(1.5, 3, 1.1, 0.23);
        add(2, 2, 0.9, 0.27);
        add(2.5, 1, 0.7, 0.24);
      } else if (beats === 3) {
        add(0, 0, 2.4, 0.57);
        add(1, 1, 0.95, 0.39);
        add(1, 2, 0.91, 0.29);
        add(2, 2, 0.65, 0.28);
        if (i % 2 === 0) add(2, 3, 0.66, 0.2);
      } else if (['jingle', 'tigers', 'bee', 'susanna'].includes(id)) {
        add(0, i % 2 === 0 ? 0 : 1, 0.92, 0.5);
        add(1, 2, 0.66, 0.38);
        add(1, 3, 0.63, 0.24);
      } else if (id === 'spring') {
        add(0, 0, 0.68, 0.54);
        add(0, 2, 0.52, 0.29);
        add(0.5, 1, 0.36, 0.36);
        add(1, 2, 0.47, 0.41);
        add(1.5, 1, 0.33, 0.34);
      } else if (id === 'joy' || id === 'london') {
        add(0, 0, 1.77, 0.51);
        add(0.5, 1, 1.25, 0.32);
        add(1, 2, 0.86, 0.37);
        if (i % 2 === 0) add(1, 3, 0.9, 0.24);
      } else {
        const swell = largo && i >= progression.length / 2 ? 1.12 : 1;
        add(0, 0, 2.2, 0.58 * swell);
        add(0.5, 1, 1.55, 0.41);
        add(1, 2, 1.24, 0.43 * swell);
        add(1.5, i % 4 === 3 ? 1 : 3, 0.86, 0.32);
        if (largo && i % 4 === 2) add(1.75, 4, 0.68, 0.19);
      }
    }
    return events;
  }
  const songs = [
    score(
      'twinkle',
      '小星星',
      '法国童谣 · 星光分解和弦',
      98,
      'C',
      [
        'C C G G A A G2',
        'F F E E D D C2',
        'G G F F E E D2',
        'G G F F E E D2',
        'C C G G A A G2',
        'F F E E D D C2',
      ],
      'C Ce F Cg Dm Ce G7 C Ce F C G Em F Ce G Am Em F Cg Dm Ce G7 C',
    ),
    score(
      'joy',
      '欢乐颂',
      '贝多芬 · 第九交响曲主题节选',
      108,
      'C',
      ['E E F G G F E D', 'C C D E E1.5 D0.5 D2', 'E E F G G F E D', 'C C D E D1.5 C0.5 C2'],
      'C G7 C G Am C D7 G C G7 C G Am Ce G7 C',
    ),
    score(
      'tigers',
      '两只老虎',
      '法国童谣 · 轻快跳音版',
      110,
      'C',
      [
        'C D E C C D E C',
        'E F G2 E F G2',
        'G0.5 A0.5 G0.5 F0.5 E C',
        'G0.5 A0.5 G0.5 F0.5 E C',
        'C G C2 C G C2',
      ],
      'C C Am C C G C G G7 C G7 C C C G C',
    ),
    score(
      'birthday',
      '生日快乐',
      '三拍子 · 送给特别的人',
      96,
      'g',
      ['g0.75 g0.25 a g C b2', 'g0.75 g0.25 a g D C2', 'g0.75 g0.25 G E C b a', 'F0.75 F0.25 E C D C2'],
      'C G7 G7 C C F G7 C',
      { beats: 3, pickup: 1 },
    ),
    score(
      'jingle',
      '铃儿响叮当',
      '节日舞步 · 副歌节选',
      142,
      'C',
      [
        'E E E2 E E E2',
        'E G C D E4',
        'F F F F F E E E0.5 E0.5',
        'E D D E D2 G2',
        'E E E2 E E E2',
        'E G C D E4',
        'F F F F F E E E0.5 E0.5',
        'G G F D C4',
      ],
      'C C C C C G C C F F F C G4 C D7 G C C Am C C G C C F F F C G4 G7 C C',
    ),
    score(
      'canon',
      '卡农',
      '帕赫贝尔 · 八白键主题改编',
      108,
      'E',
      ['e2 d2 c2 B2', 'A2 G2 A2 B2', 'c2 B2 A2 G2', 'F2 E2 F2 d2 c2'],
      'C Gb Am Em F Ce F G C Gb Am Em F Ce Dm G7 C',
    ),
    score(
      'home',
      '念故乡',
      '德沃夏克 · 新世界交响曲慢板节选',
      78,
      'C',
      [
        'E1.5 G0.5 G2 E1.5 D0.5 C2',
        'D1.5 E0.5 G1.5 E0.5 D4',
        'E1.5 G0.5 G2 E1.5 D0.5 C2',
        'D1.5 E0.5 D1.5 C0.5 C4',
      ],
      'C Cg Am F Dm Cg G4 G C Ce Am F Dm G7 C C',
    ),
    score(
      'jasmine',
      '茉莉花',
      '江苏民歌 · 五声旋律节选',
      88,
      'C',
      [
        'E E0.5 G0.5 A0.5 c0.5 c0.5 A0.5',
        'G G0.5 A0.5 G2',
        'E E0.5 G0.5 A0.5 c0.5 c0.5 A0.5',
        'G G0.5 A0.5 G2',
        'G G G E0.5 G0.5 A A G2',
        'E E0.5 G0.5 A0.5 c0.5 c0.5 A0.5',
        'G G0.5 A0.5 G2',
      ],
      'C F Cg C Am F G4 C Ce Am F C Am F G4 C',
    ),
    score(
      'farewell',
      '送别',
      '奥德威 · 八白键主题改编',
      82,
      'C',
      [
        'G E0.5 G0.5 c2 A c G2',
        'G C0.5 D0.5 E D0.5 C0.5 D4',
        'G E0.5 G0.5 c1.5 B0.5 A c G2',
        'G D0.5 E0.5 F D C4',
      ],
      'C Ce F Cg C Am D7 G C Am F Ce G G7 Cg C',
    ),
    score(
      'newyear',
      '新年好',
      '节日舞曲 · 三拍子',
      116,
      'g',
      [
        'C0.5 C0.5 C g E0.5 E0.5 E C',
        'C0.5 E0.5 G G F0.5 E0.5 D2',
        'D0.5 E0.5 F F E0.5 D0.5 E C',
        'C0.5 E0.5 D g b0.5 D0.5 C2',
      ],
      'C Ce C G7 Dm C G7 C',
      { beats: 3 },
    ),
    score(
      'spring',
      '四季·春',
      '维瓦尔第 · 协奏曲主题改编',
      94,
      'C',
      [
        'C0.5 E0.5 E0.5 E0.5 D0.25 C0.25 G1.5',
        'G0.25 F0.25 E0.5 E0.5 E0.5 D0.25 C0.25 G1.5',
        'G0.25 F0.25 E0.5 F0.5 G0.5 F0.5 E0.5 D0.5',
        'C0.5 D0.5 E D C2',
      ],
      'C G C G Ce Cg G7 C',
      { pickup: 0.5 },
    ),
    score(
      'lullaby',
      '摇篮曲',
      '勃拉姆斯 · 睡前慢板节选',
      76,
      'C',
      [
        'E0.5 E0.5 G2 E0.5 E0.5 G2',
        'E0.5 G0.5 c B A A G',
        'D0.5 E0.5 F2 D0.5 D0.5 E F',
        'D0.5 F0.5 B A G B c2',
      ],
      'C Ce F Cg G7 Dm G7 C',
      { beats: 3, pickup: 1 },
    ),
    score(
      'susanna',
      '哦，苏珊娜',
      '福斯特 · 民谣主题节选',
      126,
      'C',
      ['C0.5 D0.5 E G G A G E', 'C1.5 D0.5 E E D C D3', 'C0.5 D0.5 E G G A G E', 'C1.5 D0.5 E E D D C3'],
      'C Am Cg C Am Dm G G7 C Am C Ce Am G7 Cg C',
      { pickup: 1 },
    ),
    score(
      'bee',
      '小蜜蜂',
      '德国童谣 · 跳音练习',
      136,
      'C',
      [
        'G E E2 F D D2',
        'C D E F G G G2',
        'G F E D C E G2',
        'G F E D C E G2',
        'G E E2 F D D2',
        'C E G G C4',
      ],
      'C C G G C F Cg C G7 C C C G7 Em Am C C C G G7 C G7 Cg C',
    ),
    score(
      'london',
      '伦敦桥',
      '英国童谣 · 附点节奏',
      120,
      'C',
      ['G1.5 A0.5 G F E F G2', 'D E F2 E F G2', 'G1.5 A0.5 G F E F G2', 'D2 G2 E2 C2'],
      'C G7 C Cg Dm G7 Ce C Am G7 C Cg Dm G7 Ce C',
    ),
    score(
      'row',
      '划船歌',
      '英语童谣 · 六八拍摇曳',
      114,
      'C',
      [
        'C1.5 C1.5 C D0.5 E1.5',
        'E D0.5 E F0.5 G3',
        'c0.5 c0.5 c0.5 G0.5 G0.5 G0.5',
        'E0.5 E0.5 E0.5 C0.5 C0.5 C0.5',
        'G F0.5 E D0.5 C3',
      ],
      'C C Ce Cg Am C G7 C',
      { beats: 3 },
    ),
  ];
  // 以 24 kHz 预制少量琴弦，邻近三个半音共用一组波形。每次击键只需启动一个采样声部，
  // 不在点击回调中申请一整排泛音振荡器。每根弦含两个衰减速度略异的同音分量。
  function makeString(ctx, m) {
    const rate = 24000,
      length = rate * 4,
      buffer = ctx.createBuffer(1, length, rate),
      x = buffer.getChannelData(0);
    const fundamental = 440 * 2 ** ((m - 69) / 12),
      high = Math.min(1, Math.max(0, (m - 33) / 45));
    const spectrum = [
      0.66 + high * 0.46,
      0.87 - high * 0.49,
      0.48 - high * 0.24,
      0.28,
      0.21,
      0.13,
      0.073,
      0.026,
      0.052,
      0.072,
      0.049,
      0.048,
      0.036,
      0.032,
      0.019,
      0.011,
      0.009,
      0.017,
      0.014,
      0.012,
    ];
    const stretch = 0.00011 + 0.00039 * high ** 3;
    for (let j = 0; j < spectrum.length; j++) {
      const k = j + 1,
        f = fundamental * k * Math.sqrt(1 + stretch * (k * k - 1));
      if (f > 8500) break;
      const phase = 1.24 * Math.cos(k * 2.19) + k * 0.52;
      const power = spectrum[j] / (1 + (f / 3600) ** 2);
      for (let voice = 0; voice < 2; voice++) {
        const decay = voice
          ? 0.71 + 0.8 * high + 0.14 * j + 0.00032 * f
          : 3.6 + high + j * 0.51 + 0.0022 * f;
        const w = (2 * Math.PI * f * (voice ? 1.00097 : 1)) / rate,
          damp = Math.exp(-decay / rate);
        const a = 2 * Math.cos(w) * damp,
          b = damp * damp;
        let now = power * (voice ? 0.54 : 0.46) * Math.sin(phase),
          prev = (power * (voice ? 0.54 : 0.46) * Math.sin(phase - w)) / damp;
        const last = Math.min(length, Math.ceil((9 * rate) / decay));
        // 衰减正弦的二阶差分递推，避免在每个采样点计算超越函数。
        for (let i = 0; i < last; i++) {
          x[i] += now;
          const next = a * now - b * prev;
          prev = now;
          now = next;
        }
      }
    }
    let seed = 7829 + m,
      noise = 0,
      peak = 0.01;
    const attack = rate * (0.0049 - high * 0.0032);
    for (let i = 0; i < length; i++) {
      if (i < 4000) {
        seed = (Math.imul(1664525, seed) + 1013904223) | 0;
        noise = 0.63 * noise + (0.37 * seed) / 2147483648;
        x[i] +=
          (0.29 * noise + 0.16 * Math.sin(i * 0.041) + 0.08 * Math.sin(i * 0.067)) * Math.exp(-i / 480);
      }
      x[i] *= Math.min(1, i / attack, (length - 1 - i) / 900);
      peak = Math.max(peak, Math.abs(x[i]));
    }
    for (let i = 0; i < length; i++) x[i] /= peak;
    return buffer;
  }

  // 早期反射与短混响共用一份立体声脉冲。左右声道时差使耳机中也有空间感。
  function room(ctx) {
    const rate = ctx.sampleRate,
      ir = ctx.createBuffer(2, Math.ceil(rate * 0.93), rate);
    let seed = 775468;
    for (let j = 0; j < 2; j++) {
      const x = ir.getChannelData(j);
      let s = 0;
      for (let i = Math.floor(0.021 * rate); i < x.length; i++) {
        seed = (Math.imul(1664525, seed) + 1013904223) | 0;
        s = 0.61 * s + (0.39 * seed) / 2147483648;
        x[i] = s * (1.8 / Math.sqrt(rate)) * Math.exp((-6.4 * i) / rate);
      }
      x[Math.round((0.0127 + j * 0.0049) * rate)] += 0.12;
      x[Math.round((0.038 - j * 0.0063) * rate)] -= 0.085;
      x[Math.round((0.051 + j * 0.007) * rate)] += 0.066;
    }
    return ir;
  }

  function create(ctx, output) {
    const samples = new Map();
    let impulse, group;
    const curve = Float32Array.from({ length: 2049 }, (_, i) => {
      // 输入先留出 6 dB 余量，映射时恢复原响度，避免和弦峰值碰到 WaveShaper 的硬截断。
      const x = i / 512 - 2;
      return Math.abs(x) <= 0.66
        ? x
        : Math.sign(x) * (0.66 + 0.34 * Math.tanh((Math.abs(x) - 0.66) / 0.34));
    });
    function channel() {
      const main = ctx.createGain(),
        left = ctx.createBiquadFilter(),
        wet = ctx.createConvolver(),
        peak = ctx.createWaveShaper(),
        master = ctx.createGain();
      main.gain.value = 0.5;
      left.type = 'lowpass';
      left.frequency.value = 3100;
      left.Q.value = -2;
      left.connect(main);
      wet.normalize = false;
      wet.buffer = impulse || (impulse = room(ctx));
      peak.curve = curve;
      main.connect(peak);
      main.connect(wet);
      wet.connect(peak);
      peak.connect(master);
      master.connect(output);
      return { main, left, master, playing: new Set() };
    }
    function strike(m, when, duration, gain, back) {
      if (!group) group = channel();
      const g = group;
      const anchor = 3 * Math.round(m / 3);
      if (!samples.has(anchor)) samples.set(anchor, makeString(ctx, anchor));
      const start = Math.max(ctx.currentTime, when),
        source = ctx.createBufferSource(),
        env = ctx.createGain();
      source.buffer = samples.get(anchor);
      const ratio = 2 ** ((m - anchor) / 12);
      source.playbackRate.value = ratio;
      const hold = Math.min(3.3, Math.max(0.08, duration) * 0.95 + 0.055),
        release = back ? 0.53 : 0.45;
      const level = gain * (0.94 + 0.05 * Math.min(1, duration));
      env.gain.setValueAtTime(level, start);
      env.gain.setValueAtTime(level, start + hold);
      env.gain.exponentialRampToValueAtTime(0.0001, start + hold + release);
      source.connect(env);
      let node = env;
      if (ctx.createStereoPanner) {
        node = ctx.createStereoPanner();
        node.pan.value = Math.max(-0.37, Math.min(0.31, (m - 58) * 0.012));
        env.connect(node);
      }
      node.connect(back ? g.left : g.main);
      g.playing.add(source);
      source.onended = () => g.playing.delete(source);
      source.start(start);
      source.stop(start + hold + release + 0.01);
    }
    function play(midi, whenSeconds, durationSeconds) {
      strike(midi, whenSeconds, durationSeconds, 0.91, false);
    }
    function backing(song, fromBeat, toBeat, atSeconds, secondsPerBeat) {
      for (const { t, m, d, amp } of leftHand.get(song.id)) {
        if (t >= fromBeat && t < toBeat)
          strike(m, atSeconds + (t - fromBeat) * secondsPerBeat, d * secondsPerBeat, amp, true);
      }
    }
    function stop() {
      if (!group) return;
      const old = group,
        t = ctx.currentTime;
      group = null;
      // 旧组整体淡出，连同房间尾音一起静音。下一次按键接入新组，不受上一次淡出的影响。
      old.master.gain.setValueAtTime(1, t);
      old.master.gain.linearRampToValueAtTime(0, t + 0.018);
      for (const src of old.playing) src.stop(t + 0.02);
    }
    return { play, backing, stop };
  }
  return { songs, create };
})();
