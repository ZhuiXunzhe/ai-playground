const assert = require('node:assert/strict');

// 在真实页面点键并观察传给音源的音高、时间。示范和回放不得写入跟弹进度。
module.exports = async function testPiano(p, engine, url) {
  const tap = (id) => p.tap('[data-act="' + id + '"]');
  const snap = (id) => p.screenshot({ path: engine + '-piano-' + id + '.jpg', quality: 96, scale: 'css' });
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
  await p.tap('.ebony');
  assert.equal(await p.innerText('.measureLabel'), '第 1 / 6 句　·　0 / 42 音');
  await p.tap('.target');
  assert.match(await p.innerText('.cue'), /再弹一次/);
  await p.keyboard.press('1');
  assert.equal(await p.getAttribute('.target', 'data-midi'), '67');
  await p.reload();
  await tap('pSong0');
  assert.equal(await p.getAttribute('.target', 'data-midi'), '67');
  await tap('pPhrase');
  await p.waitForSelector('.sounding');
  await tap('pPause');
  assert.match(await p.innerText('.measureLabel'), /已暂停/);
  await tap('pPause');
  await tap('pStop');
  assert.equal(await p.evaluate(() => saved.pianoSteps.twinkle), 2);
  await tap('pList');
  assert.equal(await p.locator('.songList .choose').count(), count);
  await snap('list');
  await tap('pSong5');
  assert.match(await p.innerText('.piece button'), /卡农/);
  await tap('pDemo');
  await p.waitForSelector('.sounding');
  await p.tap('#audio');
  assert.match(await p.innerText('.measureLabel'), /已暂停/);
  await p.tap('#audio');
  await tap('pStop');
  await p.tap('#back');
  await p.goto(url + '?play=1#piano=twinkle');
  await p.waitForSelector('.target');
  await tap('pAgain');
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
        cue = $('.cue').getBoundingClientRect();
      return (
        staff.height > 40 &&
        staff.bottom <= cue.top + 1 &&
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
    else await p.keyboard.press(String(1 + first.keys.indexOf(n.m)));
    if (i === 3) await snap('playing');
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
    for (const [i, s] of pianoAudio.songs.entries()) {
      if (!i) continue;
      document.querySelector('[data-act=pList]').click();
      document.querySelector('[data-act=pSong' + i + ']').click();
      for (const n of s.notes) {
        const key = document.querySelector('.target');
        if (!key || +key.dataset.midi !== n.m) throw Error(s.title + ' 音高错误 ' + n.t);
        key.click();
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
  console.log(engine, count, '曲跟弹、错音、断点、单句示范、完整伴奏回放、静音和同曲分享通过');
};
