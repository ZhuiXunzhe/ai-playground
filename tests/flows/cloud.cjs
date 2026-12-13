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
      await tap('tips');
      await tap('close');
      await tap('next');
      await snap('day');
      await tap('next');
      await snap('night');
      await tap('trips');
      await tap('stage0');
      await tap('start');
      assert.equal(await p.evaluate(() => mode), 'ready');
      await p.touchscreen.tap(85, 517);
      await p.waitForFunction(() => run.time > 0.095);
      assert.equal(await p.evaluate(() => mode), 'flying');
      await tap('pause');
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
      results.push({ name, first, all, errors });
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
