const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  path = require('node:path'),
  http = require('node:http');
const engines = require('playwright-core');
let serve = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html;charset=utf-8');
  res.end(fs.readFileSync('index.html'));
});
let results = [];
(async () => {
  await new Promise((ok) => serve.listen(0, '127.0.0.1', ok));
  const address = 'http://127.0.0.1:' + serve.address().port + '/cloud/';
  for (let name of ['chromium', 'webkit']) {
    let b = await engines[name].launch(name === 'chromium' ? { channel: 'chrome' } : {});
    try {
      const ctx = await b.newContext({
        hasTouch: true,
        isMobile: true,
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
      });
      let p = await ctx.newPage(),
        errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      p.setDefaultTimeout(4500);
      const tap = (key) => p.tap('[data-do="' + key + '"]:visible'),
        snap = (key) => p.screenshot({ path: name + key + '.jpg', scale: 'css', quality: 93 });
      await p.goto(address);
      await p.waitForFunction(() => clock > 0);
      await snap('home');
      assert(await p.isVisible('#lobby'));
      // 开始键是本页第一次手势，单独分析配乐通道，避免把按钮音当成背景音乐。
      assert(await p.evaluate(() => !ac));
      await tap('start');
      await p.waitForFunction(() => ac?.state === 'running' && player?.music && player.position >= 3);
      const readMusic = () =>
        p.evaluate(async () => {
          const bus = player.music,
            meter = ac.createAnalyser(),
            samples = new Float32Array(2048);
          bus.connect(meter);
          await new Promise((resolve) => setTimeout(resolve, 180));
          meter.getFloatTimeDomainData(samples);
          bus.disconnect(meter);
          return Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
        });
      const readyRms = await readMusic();
      assert(readyRms > 0.0005, '待飞时配乐没有输出 ' + readyRms);
      assert(await p.evaluate(() => mode === 'ready' && run.time === 0));
      // 两个滑杆独立渐变，必须等两路都进入目标范围。
      const checkLevels = (fx) =>
        p.waitForFunction(
          (target) =>
            Math.abs(player.music.gain.value - 0.76 * 0.63) < 0.001 &&
            Math.abs(player.effects.gain.value - target) < 0.001,
          fx,
        );
      await checkLevels(0.84);
      // 投递三连音期间再松绳，最后一声仍应清楚，结束后配乐应自行恢复。
      const sent = await p.evaluate(() => {
        eventFx('mail', run.p);
        eventFx('release', run.p);
        return ac.currentTime;
      });
      await p.waitForFunction((t) => ac.currentTime - t >= 0.15 && player.duck.gain.value < 0.45, sent);
      await p.waitForFunction(() => player.duck.gain.value > 0.98);
      const silent = async () =>
        assert(await p.evaluate(() => player.timer === null && !player.effects && !player.music));
      await p.evaluate(() => window.dispatchEvent(new Event('blur')));
      assert.equal(await p.evaluate(() => mode), 'paused');
      await silent();
      await p.evaluate(() => window.dispatchEvent(new Event('focus')));
      await silent();
      await tap('mixer');
      await silent();
      await p.tap('#sheet [data-do=close]');
      await tap('close');
      assert(await p.evaluate(() => mode === 'ready' && player.timer !== null));
      await tap('pause');
      await tap('menu');
      await tap('sound');
      await silent();
      await p.reload();
      await tap('tips');
      assert(await p.evaluate(() => profile.mute && !ac));
      await tap('close');
      await tap('sound');
      await tap('mixer');
      await snap('mixer');
      const adjust = async (key, n) => p.locator('[data-level=' + key + ']').fill(String(n));
      await adjust('music', 0);
      assert((await readMusic()) < 0.00001);
      assert(
        await p.evaluate(() => profile.music === 0 && profile.fx === 84 && player.effects.gain.value > 0),
      );
      await adjust('music', 76);
      await adjust('fx', 66);
      await checkLevels(0.66);
      await p.tap('#sheet [data-do=close]');
      await p.reload();
      assert(await p.evaluate(() => profile.fx === 66 && profile.music === 76));
      await tap('tips');
      await tap('close');
      await tap('next');
      assert.equal(await p.evaluate(() => player.theme), 1);
      await checkLevels(0.66);
      await snap('day');
      await tap('next');
      assert.equal(await p.evaluate(() => player.theme), 2);
      await snap('night');
      await tap('trips');
      await tap('stage0');
      await tap('start');
      assert.equal(await p.evaluate(() => mode), 'ready');
      const timer = await p.evaluate(() => player.timer);
      await p.touchscreen.tap(85, 517);
      await p.waitForFunction(() => run.time > 0.095);
      assert.equal(await p.evaluate(() => mode), 'flying');
      assert.equal(await p.evaluate(() => player.timer), timer);
      await tap('pause');
      await silent();
      assert.equal(await p.evaluate(() => mode), 'paused');
      await tap('close');
      assert.equal(await p.evaluate(() => mode), 'flying');
      await p.setViewportSize({ width: 844, height: 390 });
      await p.waitForFunction(() => mode === 'paused');
      await snap('pause');
      await tap('menu');
      await p.setViewportSize({ width: 320, height: 568 });
      await p.waitForTimeout(140);
      await snap('small');
      await tap('start');
      await p.keyboard.down('Space');
      await p.waitForFunction(() => prime(run));
      await p.keyboard.up('Space');
      await p.waitForFunction(() => run.perfect > 0);
      await snap('play');
      const finish = async () =>
        await p.evaluate(() => {
          // 用正式输入状态机自动放绳，不改动计时、位置、成绩。
          let free = () => {
            if (hold !== null) up(hold);
          };
          for (let i = 0; i < 8300 && !run.end; i++) {
            if (hold === null && aim(run) && aim(run).x - run.p.x <= 143) down('sim');
            if (run.latched && run.p.x - run.latched.x >= 30) free();
            advance(run, 1 / 120, eventFx);
          }
          return [run.end, awards(run), run.score, run.perfect, run.mail];
        });
      let first = await finish();
      console.log(name, '首局', first);
      assert.equal(first[0], 'ok');
      await snap('done');
      await tap('share');
      let url = await p.inputValue('#url');
      assert(url.includes('score=' + first[2]));
      await p.goto(url);
      assert((await p.textContent('#record')).includes(String(first[2])));
      await tap('wardrobe');
      await tap('skin1');
      assert.equal(await p.evaluate(() => profile.skin), 1);
      let all = [];
      for (let i = 0; i < 8; i++) {
        await tap('trips');
        await tap('stage' + i);
        await tap('start');
        let r = await finish();
        console.log(i + 1, r);
        assert.equal(r[0], 'ok');
        assert.equal(r[1], 3);
        all.push(r);
        await tap('menu');
      }
      await p.reload();
      assert.equal(await p.evaluate(() => points()), 24);
      await tap('start');
      await p.touchscreen.tap(163, 406);
      await p.evaluate(() => {
        for (let j = 0; j < 7500 && !run.end; j++) advance(run, 1 / 120, eventFx);
      });
      assert.equal(await p.evaluate(() => run.end), 'drop');
      await tap('start');
      assert(await p.evaluate(() => mode === 'ready' && run.time === 0));
      assert.deepEqual(errors, []);
      // 用正式曲谱与音色实际合成，检查每条邮路和叠加层均能输出，且满音量不削波。
      const tracks = await p.evaluate(async () => {
        const list = [];
        const rate = 22050;
        const bank = postInstruments(new OfflineAudioContext(2, rate, rate));
        for (let theme = 0; theme < 3; theme++) {
          // 额外播放一小节，覆盖曲尾回到第一拍时的延迟尾音。
          const score = postScores[theme],
            bars = score.notes.length + 1;
          const ctx = new OfflineAudioContext(2, Math.ceil((rate * bars * 240) / score.bpm), rate);
          const band = postBand(ctx, ctx.destination, bank, theme);
          for (let i = 0; i < bars * 16; i++) band.step(i, i * band.tick, true, true, true);
          const out = await ctx.startRendering();
          let peak = 0,
            squares = 0;
          for (let c = 0; c < 2; c++) {
            const data = out.getChannelData(c);
            for (let i = 0; i < data.length; i++) {
              peak = Math.max(peak, Math.abs(data[i]));
              squares += data[i] * data[i];
            }
          }
          const rms = Math.sqrt(squares / (2 * out.length));
          list.push({ theme, peak, rms });
        }
        return list;
      });
      assert(tracks.every((t) => t.peak < 1 && t.rms > 0.02));
      assert.equal(new Set(tracks.map((t) => t.rms.toFixed(4))).size, 3);
      console.log(name, '待飞配乐 RMS', readyRms, '飞行配乐', tracks);
      results.push({ name, first, all, errors, readyRms, tracks });
      console.log('ok', name);
    } finally {
      await b.close();
    }
  }
  fs.writeFileSync('results.json', JSON.stringify(results, null, 2));
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => serve.close());
