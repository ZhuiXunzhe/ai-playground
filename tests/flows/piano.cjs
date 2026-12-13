const assert = require('node:assert/strict');

// 在真实页面点键并观察传给音源的音高、时间。示范和回放不得写入跟弹进度。
module.exports = async function testPiano(p, engine, url) {
  const tap = (id) => p.tap('[data-act="' + id + '"]');
  const snap = (id) => p.screenshot({ path: engine + '-piano-' + id + '.jpg', quality: 96, scale: 'css' });
  const landed = () =>
    p.waitForFunction(() => {
      const head = $('.aim').getBoundingClientRect();
      return Math.abs(head.bottom - $('.keyboard').getBoundingClientRect().top) < 0.5;
    });
  const position = () => p.locator('.roll').evaluate((el) => el.getBoundingClientRect().top);
  async function checkPaused() {
    const frozen = await position();
    await p.waitForTimeout(250);
    assert.equal(await position(), frozen, '暂停时光条仍在移动');
  }
  // 用三种不同的起始音独立核对数字、唱名和实际渲染的圆点方向。
  async function checkNotation(expected) {
    const actual = await p.locator('.ivory').evaluateAll((keys) =>
      keys.map((key) => {
        const digit = key.querySelector('b');
        const dot = getComputedStyle(digit, '::before');
        const mark =
          dot.content === 'none'
            ? ''
            : parseFloat(dot.top) < 0
              ? '+'
              : parseFloat(dot.bottom) < 0
                ? '-'
                : '?';
        return mark + digit.textContent + key.querySelector('small').textContent;
      }),
    );
    assert.deepEqual(actual, expected.split(' '));
  }
  await p.goto(url);
  const count = await p.evaluate(() => pianoAudio.songs.length);
  assert(count >= 15);
  assert.equal(await p.locator('.songList .choose').count(), count);
  assert.match(await p.locator('.choose').first().innerText(), /茉莉花/);
  await snap('library');
  // 试听从曲库就能听到，切换分类要停止，不能改变跟弹进度。
  await tap('preview7');
  await p.waitForSelector('.playing .sample[aria-pressed=true]');
  await p.waitForFunction(() => happy > 0);
  await tap('filter2');
  assert.equal(await p.locator('.playing').count(), 0);
  assert(await p.locator('[data-act=pSong5]').isVisible());
  assert.equal(await p.locator('[data-act=pSong7]').count(), 0);
  await tap('filter0');
  assert(
    await p.evaluate(
      () =>
        !saved.lastPiano &&
        !Object.keys(saved.performances).length &&
        !Object.keys(saved.pianoSteps).length,
    ),
  );
  await tap('pSong0');
  await checkNotation('1Do 2Re 3Mi 4Fa 5Sol 6La 7Si +1Do');
  await landed();
  const resting = await position();
  await p.tap('.ebony');
  await p.waitForTimeout(800);
  assert(Math.abs((await position()) - resting) < 0.5, '错音或等待时光条越过了琴键');
  assert.equal(await p.innerText('.measureLabel'), '第 1 / 6 句　·　0 / 42 音');
  await p.tap('.target');
  assert.match(await p.innerText('.cue'), /再弹一次/);
  await p.waitForFunction(
    (start) =>
      $('.roll').getBoundingClientRect().top > start + 1 &&
      $('.aim').getBoundingClientRect().bottom < $('.keyboard').getBoundingClientRect().top - 2,
    resting,
  );
  await landed();
  assert.notEqual(await position(), resting);
  await p.keyboard.press('1');
  assert.equal(await p.getAttribute('.target', 'data-midi'), '67');
  await p.reload();
  await tap('pSong0');
  assert.equal(await p.getAttribute('.target', 'data-midi'), '67');
  await tap('pPhrase');
  await p.waitForSelector('.sounding');
  await tap('pPause');
  assert.match(await p.innerText('.measureLabel'), /已暂停/);
  await checkPaused();
  await tap('pPause');
  await tap('pStop');
  assert.equal(await p.evaluate(() => saved.pianoSteps.twinkle), 2);
  await tap('pList');
  assert.equal(await p.locator('.songList .choose').count(), count);
  await snap('list');
  await tap('pSong3');
  await checkNotation('-5Sol -6La -7Si 1Do 2Re 3Mi 4Fa 5Sol');
  assert.match(await p.textContent('.keyPrompt'), /低音 5 Sol/);
  await p.tap('[data-midi="67"]');
  assert.match(await p.innerText('.cue'), /低音 5 Sol/);
  assert.equal(await p.getAttribute('.target', 'data-midi'), '55');
  await p.keyboard.press('5');
  await p.keyboard.press('a');
  assert.equal(await p.getAttribute('.target', 'data-midi'), '57');
  await tap('pAgain');
  await tap('pList');
  await tap('pSong5');
  assert.match(await p.innerText('.piece button'), /卡农/);
  await checkNotation('3Mi 4Fa 5Sol 6La 7Si +1Do +2Re +3Mi');
  await p.keyboard.press('a');
  assert.match(await p.innerText('.cue'), /高音 3 Mi/);
  assert.equal(await p.getAttribute('.target', 'data-midi'), '76');
  for (const digit of '321') await p.keyboard.press(digit);
  assert.equal(await p.getAttribute('.target', 'data-midi'), '71');
  await tap('pAgain');
  await tap('pDemo');
  await p.waitForSelector('.sounding');
  await p.tap('#audio');
  assert.match(await p.innerText('.measureLabel'), /已暂停/);
  await checkPaused();
  await p.tap('#audio');
  await tap('pStop');
  await p.tap('#back');
  await p.goto(url + '?play=1#piano=twinkle');
  await p.waitForSelector('.target');
  await tap('pAgain');
  await landed();
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [844, 390],
    [1280, 780],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(170);
    const ok = await p.evaluate(() => {
      const staff = $('.melodyStaff').getBoundingClientRect(),
        cue = $('.cue').getBoundingClientRect(),
        key = $('.target').getBoundingClientRect(),
        head = $('.aim').getBoundingClientRect(),
        next = $('.ahead').getBoundingClientRect();
      const center = (r) => r.left + r.width / 2;
      return (
        staff.height > 40 &&
        cue.bottom <= staff.top + 1 &&
        Math.abs(head.bottom - key.top) < 1 &&
        Math.abs(center(key) - center(head)) < 1 &&
        Math.abs(center(next) - center(key)) < 1 &&
        next.top >= staff.top &&
        next.bottom < head.top - 1 &&
        [...document.querySelectorAll('#safe button')].every((el) => {
          const r = el.getBoundingClientRect();
          return r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
        })
      );
    });
    assert(ok, '琴键和操作区越界 ' + width);
    await snap(width);
  }
  const first = await p.evaluate(() => pianoAudio.songs[0]);
  // 本次页面尚未创建钢琴音源，记录实际调度请求且继续调用原合成器播放。
  await p.evaluate(() => {
    const create = pianoAudio.create;
    window.trackNotes = [];
    window.bass = [];
    pianoAudio.create = (ctx, dest) => {
      const voice = create(ctx, dest);
      return {
        ...voice,
        play(...args) {
          trackNotes.push(args);
          voice.play(...args);
        },
        backing(song, from, to, at, spb) {
          bass.push([from, to, at, spb]);
          voice.backing(song, from, to, at, spb);
        },
      };
    };
  });
  // 第一段模拟指尖，后续按真实键盘输入。对照已知开头，避免让同一份程序自己证明旋律。
  assert.deepEqual(
    first.notes.slice(0, 7).map((n) => n.m),
    [60, 60, 67, 67, 69, 69, 67],
  );
  for (const [i, n] of first.notes.entries()) {
    if (i < 7) await p.tap('[data-midi="' + n.m + '"]');
    else await p.keyboard.press(await p.innerText('.target b'));
    if (i === 3) await snap('playing');
    if (i === 5) {
      // 第一乐句最后的 Sol 尚未弹，下一句的 Fa 就应在上面。跨句后这个光条接着落下。
      await landed();
      const preview = await p.evaluate(() => {
        const bar = $('.ahead').getBoundingClientRect();
        const fa = $('[data-midi="65"]').getBoundingClientRect();
        return (
          bar.top >= $('.melodyStaff').getBoundingClientRect().top &&
          bar.bottom < $('.aim').getBoundingClientRect().top &&
          Math.abs(bar.left + bar.width / 2 - fa.left - fa.width / 2) < 1
        );
      });
      assert(preview, '未显示跨乐句的下一键');
      await snap('boundary');
    }
    if (i === 6) {
      assert.equal(await p.getAttribute('.target', 'data-midi'), '65');
      await landed();
    }
  }
  const correct = first.notes.map((n) => n.m);
  assert.deepEqual(await p.evaluate(() => trackNotes.map((n) => n[0])), correct);
  assert.equal(await p.evaluate(() => saved.performances.twinkle), 1);
  await p.waitForSelector('.sounding');
  await snap('recital');
  await p.waitForSelector('[data-act=pNext]', { timeout: 40000 });
  const replay = await p.evaluate(() => ({
    notes: trackNotes.slice(pianoAudio.songs[0].notes.length),
    bass,
  }));
  assert.deepEqual(
    replay.notes.map((n) => n[0]),
    correct,
  );
  for (const [i, n] of replay.notes.entries())
    assert(
      Math.abs(n[1] - replay.notes[0][1] - (first.notes[i].t * 60) / first.bpm) < 0.09,
      '回放节奏偏移',
    );
  assert(replay.bass.length > 0);
  assert.equal(replay.bass[0][0], 0);
  assert.equal(replay.bass.at(-1)[1], first.duration);
  assert.equal(await p.evaluate(() => saved.performances.twinkle), 1);
  await snap('success');
  await tap('pInvite');
  assert.equal(
    await p.inputValue('#tuneLink'),
    'https://zhuixunzhe.github.io/ai-playground/sea/#piano=twinkle',
  );
  await p.tap('#close');
  await tap('pNext');
  assert.match(await p.innerText('.piece button'), /欢乐颂/);
  await p.tap('#audio');
  // 其余曲目在静音下遍历全部乐句，避免同时合成几百个声音。不可由示范直接解锁。
  assert.deepEqual(await p.evaluate(() => Object.keys(saved.performances)), ['twinkle']);
  const done = await p.evaluate(() => {
    const center = (el) => {
      const box = el.getBoundingClientRect();
      return box.left + box.width / 2;
    };
    // 用独立的音高表逐音输入，覆盖八度跳进和同一数字在两端的情况。
    const digits = {
      55: 5,
      57: 6,
      59: 7,
      60: 1,
      62: 2,
      64: 3,
      65: 4,
      67: 5,
      69: 6,
      71: 7,
      72: 1,
      74: 2,
      76: 3,
    };
    for (const [i, s] of pianoAudio.songs.entries()) {
      if (!i) continue;
      document.querySelector('[data-act=pList]').click();
      document.querySelector('[data-act=pSong' + i + ']').click();
      for (const [index, n] of s.notes.entries()) {
        const key = document.querySelector('.target');
        if (!key || +key.dataset.midi !== n.m) throw Error(s.title + ' 音高错误 ' + n.t);
        assertLane($('.aim'), key);
        const upcoming = s.notes[index + 1];
        if (upcoming) assertLane($('.ahead'), $('[data-midi="' + upcoming.m + '"]'));
        else if ($('.ahead')) throw Error('结尾多出预告音');
        function assertLane(bar, target) {
          if (!bar || bar.hidden || Math.abs(center(bar) - center(target)) > 1)
            throw Error(s.title + ' 光条偏离琴键 ' + n.t);
        }
        const digit = String(digits[n.m]);
        if (key.querySelector('b').textContent !== digit) throw Error(s.title + ' 简谱数字错误 ' + n.t);
        document.body.dispatchEvent(
          new KeyboardEvent('keydown', { key: digit, code: 'Digit' + digit, bubbles: true }),
        );
      }
      if (!document.querySelector('[data-act=pNext]')) throw Error(s.title + ' 未结束');
    }
    return Object.values(saved.performances);
  });
  assert.deepEqual(done, Array(count).fill(1));
  await p.tap('#audio');
  await p.tap('#back');
  await p.reload();
  assert.equal(await p.evaluate(() => Object.keys(saved.performances).length), count);
  assert.equal(await p.locator('.track .marked').count(), count);
  console.log(
    engine,
    count,
    '曲跟弹、简谱与八度、数字键、光条对位、跨句预告、错音等待、断点、单句示范、完整伴奏回放、静音和同曲分享通过',
  );
};
