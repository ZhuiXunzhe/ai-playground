// 每小节四拍，数字是大调音阶，8、9、a、b、c 分别为高八度的 1 至 5。
// 每格十六分音符，短横线延音，句点休止。把整句写成谱，连击只增减配器，旋律不断拍。
const postScores = [
  {
    title: '橘子汽水',
    bpm: 120,
    key: 0,
    chords: 'F G Em Am F C Dm G F G Em Am Dm Em F G',
    notes: [
      '3-5-6--58---.765',
      '2--35--.7--58-7-',
      '5-3-2--35--.2-3-',
      '1-----..5-1-2-3-',
      '4-6-8--9a---.985',
      '3--58--.5---.3-1',
      '2-4-6--54--.3-2-',
      '5----...2-3-5-7-',
      '8--9a---.9856-8-',
      '7--58-7-9---.987',
      '5--79--7a--.9-7-',
      '8-----..6-7-8-a-',
      '9-8-6--48--.6-4-',
      '7-5-3--25--.3-2-',
      '1--34--56--.8-6-',
      '5-----..2-3-2-1-',
    ],
  },
  {
    title: '晴空回旋',
    bpm: 132,
    key: 2,
    chords: 'C Em F G Am Em Dm G F C G Am F C G C',
    notes: [
      '5--.3-5-8--.5-6-',
      '7---.5-33---.235',
      '6--.4-6-8--.6-8-',
      '9----...7-8-9---',
      'a--.8-9-8--.6-5-',
      '3---.5-72--.3-5-',
      '4-2-4--.6---8-6-',
      '5---..2-3-5-7-9-',
      'a---..8-6--58-6-',
      '5-3-5-8-3---.325',
      '2---..5-7--59-7-',
      '8---..6-8-9-a---',
      'b--.a-8-6--.4-6-',
      '5-3-1---.3-58---',
      '7--.5-7-9--.8-7-',
      '8-----..3-2-1---',
    ],
  },
  {
    title: '星轨夜班',
    bpm: 104,
    key: -2,
    chords: 'Am F C G Am F Dm Em Am Em F C Dm Am F G',
    notes: [
      '6---.8-59--.8-5-',
      '6----...3-4-6-8-',
      '7--58---.5-32--.',
      '5-----..2-3-5---',
      '6---.8-59--.a-8-',
      '6--56---..4-3-1-',
      '2---..4-6--.8-6-',
      '5----...3-5-7---',
      '8--.a---9--.8-6-',
      '7----...5-3-5-7-',
      '8--.a---8-6-5--.',
      '3-----..1-3-5---',
      '4---.6-28--.6-4-',
      '3---..1-6---.5-3',
      '4--36---8--.6-4-',
      '5----...2-5-7-5-',
    ],
  },
];

// 各组首音为贝斯，其余为电钢琴的开放排列，避免和低频鼓点挤在同一音区。
const postVoices = {
  C: [36, 52, 55, 59, 62],
  Dm: [38, 53, 57, 60, 64],
  Em: [40, 55, 59, 62, 67],
  F: [41, 52, 57, 60, 67],
  G: [43, 50, 55, 59, 64],
  Am: [45, 52, 55, 60, 64],
};

// 用短波表采样做音色，只在首次解锁时计算一次。音高、力度、起落包络再由音频线程处理。
function postInstruments(ctx) {
  // 旋律音色的泛音均低于 12 kHz，降低原始采样率可缩短手机首次按下时的计算。
  // 镲片、拍手包含高频噪声，保留设备的采样率。
  const rng = random(2137);
  function sample(sec, fn, stereo = false, rate = min(ctx.sampleRate, 24000)) {
    const buf = ctx.createBuffer(stereo ? 2 : 1, Math.ceil(rate * sec), rate);
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const data = buf.getChannelData(c);
      for (let i = 0; i < data.length; i++) {
        const t = i / rate;
        data[i] = fn(t, c ? 1 : -1) * min(1, t * 750, (sec - t) * 100);
      }
    }
    return buf;
  }
  // 主奏像口风琴，短促气头后逐渐带入颤音。电钢琴左右声道轻微离调，琴槌泛音比基音先消失。
  const lead = sample(
    1.7,
    (t, side) => {
      const p = TAU * 440 * t + 0.23 * sin(TAU * 5.2 * t) * min(1, t * 3);
      return (
        (0.54 * sin(p) +
          0.18 * sin(2 * p) +
          0.09 * sin(3 * p) +
          0.19 * sin(p + side * t * 6) +
          0.12 * sin(4 * p) +
          0.21 * sin(5 * p) * Math.exp(-22 * t)) *
        (0.77 + 0.23 * Math.exp(-6 * t))
      );
    },
    true,
  );
  const keys = sample(
    1.5,
    (t, side) => {
      const p = TAU * 261.63 * t * (1 + side * 0.00145);
      return (
        (0.74 * sin(p + 0.91 * Math.exp(-7 * t) * sin(2 * p)) +
          0.2 * sin(2 * p) +
          0.13 * sin(4.02 * p) * Math.exp(-5 * t)) *
        Math.exp(-2.65 * t)
      );
    },
    true,
  );
  const bass = sample(1.05, (t) => {
    const p = TAU * 82.41 * t;
    return (
      (0.68 * sin(p) + 0.35 * sin(2 * p) + 0.18 * sin(3 * p) + 0.16 * sin(4 * p) * Math.exp(-15 * t)) *
      Math.exp(-2.2 * t)
    );
  });
  const bell = sample(1.05, (t) => {
    const p = TAU * 880 * t;
    return (
      (0.68 * sin(p) + 0.27 * sin(p * 2.012) * Math.exp(-6 * t) + 0.15 * sin(p * 3.94) * Math.exp(-9 * t)) *
      Math.exp(-4 * t)
    );
  });
  // 长音铺底模拟弦群。以半音为单位变速时一起改变双声部的拍频，保留慢速起伏。
  const strings = sample(
    2.8,
    (t, side) => {
      const p = TAU * 349.23 * t;
      return (
        0.28 * sin(p) +
        0.22 * sin(p * 1.004 + side) +
        0.28 * sin(p * 0.996 + side * 1.8) +
        0.21 * sin(2.009 * p + side) +
        0.14 * sin(3 * p)
      );
    },
    true,
  );
  const kick = sample(
    0.33,
    (t) => sin(TAU * (51 * t + 3.55 * (1 - Math.exp(-46 * t)))) * Math.exp(-14 * t),
  );
  let last = 0;
  function brush() {
    const n = rng() * 2 - 1,
      high = n - last;
    last = n;
    return high * 0.5;
  }
  const hat = sample(0.16, (t) => brush() * Math.exp(-36 * t), false, ctx.sampleRate);
  const clap = sample(
    0.21,
    (t) => {
      const noise = (rng() - 0.5) * 0.7 + brush() * 0.54;
      const snap = t < 0.026 ? Math.exp(-95 * (t % 0.013)) : Math.exp(-23 * (t - 0.026));
      return noise * snap + 0.7 * sin(TAU * 187 * t) * Math.exp(-34 * t);
    },
    false,
    ctx.sampleRate,
  );
  return { lead, keys, bass, bell, kick, hat, clap, strings };
}

function postBand(ctx, output, instruments, theme) {
  const score = postScores[theme],
    chords = score.chords.split(' '),
    tick = 15 / score.bpm;
  const { lead, keys, bass, bell, kick, hat, clap, strings } = instruments;
  const echo = ctx.createDelay(1),
    send = ctx.createGain();
  echo.delayTime.value = 3 * tick;
  send.gain.value = theme === 2 ? 0.36 : 0.26;
  send.connect(echo).connect(output);
  function play(buf, at, speed, level, duration, attack = 0.004, wet = false) {
    const source = ctx.createBufferSource(),
      env = ctx.createGain();
    source.buffer = buf;
    source.playbackRate.value = speed;
    if (buf === lead) {
      source.playbackRate.setValueAtTime(speed * (duration > 0.3 ? 0.974 : 0.99), at);
      source.playbackRate.exponentialRampToValueAtTime(speed, at + 0.046);
    }
    const end = at + duration;
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level, at + attack);
    env.gain.setValueAtTime(level, end - min(buf === strings ? 0.48 : 0.11, duration * 0.4));
    env.gain.linearRampToValueAtTime(0, end);
    source.connect(env).connect(output);
    if (wet) env.connect(send);
    source.start(at);
    source.stop(end);
  }
  const pitch = (n) => 2 ** ((n + score.key) / 12);
  const drum = [
    [0, 6, 8, 14],
    [0, 4, 8, 12],
    [0, 7, 10],
  ][theme];
  // 只按音频时钟排拍，飞行帧率不会影响节奏。连击进入的高音与当前和弦共用同一谱面。
  function step(index, at, flying, combo, rainbow) {
    const b = floor(index / 16) % chords.length,
      i = index % 16,
      row = score.notes[b],
      chord = postVoices[chords[b]];
    const char = row[i],
      degree = parseInt(char, 16) - 1;
    if (Number.isFinite(degree)) {
      const note = 60 + [0, 2, 4, 5, 7, 9, 11][degree % 7] + 12 * floor(degree / 7);
      let n = 1;
      while (row[i + n] === '-') n++;
      play(lead, at, pitch(note - 69), i % 4 === 0 ? 0.14 : 0.121, n * tick * 0.99 + 0.054, 0.014, true);
      if (theme === 2 || rainbow)
        play(bell, at, pitch(note + 12 - 81), rainbow ? 0.055 : 0.032, 0.52, 0.004, true);
    }
    if (i === 0) {
      for (const note of chord.slice(1))
        play(strings, at, pitch(note - 65), theme === 2 ? 0.051 : 0.041, 17.7 * tick, 0.265);
    }
    if (i === 0 || i === 6 || i === 12) {
      const strum = theme === 2 ? 0.017 : 0.009;
      chord
        .slice(1)
        .forEach((note, j) =>
          play(
            keys,
            at + j * strum,
            pitch(note - 60),
            i === 0 ? 0.071 : 0.052,
            i === 0 ? 0.75 : 0.4,
            0.006,
          ),
        );
    }
    if (i === 0 || (flying && [6, 8, 14].includes(i))) {
      const shift = i === 6 ? 12 : i === 14 ? 7 : 0;
      play(
        bass,
        at,
        pitch(chord[0] + shift - 40),
        flying ? 0.181 : 0.106,
        i === 0 || i === 8 ? 0.46 : 0.21,
      );
    }
    if (!flying) return;
    if (drum.includes(i)) play(kick, at, 1, i % 4 ? 0.168 : 0.225, 0.29);
    if (i === 4 || i === 12) play(clap, at + 0.008, theme === 2 ? 0.86 : 1, 0.12, 0.21);
    if (i % 2 === 0 || (i === 15 && b % 2))
      play(hat, at + (i % 4 === 0 ? 0 : 0.013), i % 4 === 0 ? 1.2 : 0.9, i % 4 === 0 ? 0.058 : 0.111, 0.13);
    if ((combo || rainbow) && i % 2 === 0) {
      const degree = chord[[1, 2, 3, 4, 3, 2, 4, 2][i / 2]];
      play(bell, at, pitch(degree + 24 - 81), rainbow ? 0.077 : 0.051, 0.34, 0.005, true);
    }
  }
  return { tick, step };
}

// 全局只保留一个播放器。两条通道在暂停时一并摘掉，已安排的下一拍、回声和投递和弦都不会在恢复时漏出。
function postPlayer(ctx, energy) {
  const bank = postInstruments(ctx);
  const mix = { theme: -1, position: 0, music: null, effects: null, duck: null, timer: null };
  let duckUntil = 0;
  const master = ctx.createDynamicsCompressor();
  master.threshold.value = -6;
  master.knee.value = 5;
  master.ratio.value = 10;
  master.attack.value = 0.002;
  master.release.value = 0.14;
  master.connect(ctx.destination);
  function stop() {
    clearInterval(mix.timer);
    mix.timer = null;
    if (!mix.effects) return;
    for (const bus of [mix.music, mix.effects]) {
      if (ctx.state === 'running' && !document.hidden) {
        // 在下一段的起音之前做极短淡出，避免切换邮路时截断波形产生爆音。
        const now = ctx.currentTime;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setValueAtTime(bus.gain.value, now);
        bus.gain.linearRampToValueAtTime(0, now + 0.007);
        setTimeout(() => bus.disconnect(), 24);
      } else bus.disconnect();
    }
    mix.music = mix.effects = mix.duck = null;
  }
  function play(theme, music, fx) {
    // 在滑杆之后给配乐留出约 4 dB 的余量，旧存档也能听到新的平衡。
    const musicLevel = music * 0.63;
    if (mix.theme !== theme) {
      stop();
      mix.theme = theme;
      mix.position = 0;
    }
    if (!mix.effects) {
      mix.effects = ctx.createGain();
      mix.music = ctx.createGain();
      mix.duck = ctx.createGain();
      duckUntil = 0;
      mix.duck.connect(mix.music).connect(master);
      mix.effects.connect(master);
      mix.music.gain.value = musicLevel;
      mix.effects.gain.value = fx;
    } else {
      mix.music.gain.setTargetAtTime(musicLevel, ctx.currentTime, 0.009);
      mix.effects.gain.setTargetAtTime(fx, ctx.currentTime, 0.009);
    }
    if (mix.timer !== null) return;
    const band = postBand(ctx, mix.duck, bank, theme);
    let next = ctx.currentTime + 0.008;
    // 提前排约一拍的四分之一，只有调度线程负责读状态。长帧错过的音符直接略过，绝不补发一串。
    function schedule() {
      const now = ctx.currentTime;
      if (next < now - 0.02) {
        const skip = Math.ceil((now - next) / band.tick);
        next += skip * band.tick;
        mix.position += skip;
      }
      while (next < now + 0.125) {
        band.step(mix.position++, next, ...energy());
        next += band.tick;
      }
    }
    schedule();
    mix.timer = setInterval(schedule, 36);
  }
  function accent(delay) {
    // 同一串提示音只压低一次，后来的短音不能截掉投递和弦最后一拍。
    const gain = mix.duck.gain,
      now = ctx.currentTime,
      end = now + delay + 0.075;
    if (end <= duckUntil) return;
    duckUntil = end;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0.24, now, 0.0025);
    gain.setTargetAtTime(1, duckUntil, 0.085);
  }
  return Object.assign(mix, { play, stop, accent });
}
