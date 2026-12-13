const assert = require('node:assert/strict'),
  fs = require('fs'),
  path = require('path'),
  pw = require('playwright-core');
const server = require('http')
  .createServer((req, res) => {
    res.setHeader('Content-Type', 'text/html;charset=utf-8');
    res.end(fs.readFileSync('index.html'));
  })
  .listen(0, '127.0.0.1');
(async () => {
  try {
    for (let engine of ['chromium', 'webkit']) {
      const browser = await pw[engine].launch(engine === 'chromium' ? { channel: 'chrome' } : {});
      try {
        const page = await browser.newPage({
          viewport: { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
          deviceScaleFactor: 2,
          ...(engine === 'chromium' ? { permissions: ['clipboard-read', 'clipboard-write'] } : {}),
        });
        page.setDefaultTimeout(7000);
        let errs = [];
        page.on('pageerror', (e) => {
          errs.push(e.message);
          console.error(e);
        });
        const url = 'http://127.0.0.1:' + server.address().port + '/echo/';
        await page.goto(url);
        assert.equal(await page.locator('#back').innerText(), '游乐场');
        await page.tap('#guide');
        await page.tap('#close');
        await page.tap('#begin');
        await page.tap('[data-go=mv1]');
        await page.waitForTimeout(180);
        await page.tap('[data-go=undo]');
        assert.equal(await page.evaluate(() => states.length), 0);
        await page.tap('[data-go=hint]');
        assert.equal(await page.evaluate(() => promptMove), 1);
        for (let i of [1, 1, 4, 1, 1]) {
          await page.tap('[data-go=mv' + i + ']');
          await page.waitForTimeout(180);
        }
        await page.waitForSelector('.earned');
        assert.equal(await page.evaluate(() => best(0)), 5);
        await page.tap('[data-go=trace]');
        await page.tap('[data-go=toggle]');
        await page.tap('[data-go=advance]');
        assert.equal(await page.evaluate(() => playback.at), 1);
        await page.tap('[data-go=toResult]');
        assert.equal(await page.evaluate(() => states.length), 5);
        await page.tap('#panel [data-go=share]');
        let link = await page.inputValue('#link');
        console.log(engine, 'challenge', link, await page.evaluate(() => data));
        assert(link.endsWith('?level=1&steps=5&path=11411'));
        if (engine === 'chromium') {
          await page.tap('#panel [data-go=copy]');
          await page.waitForSelector('#copyState:text("已复制")');
          assert.equal(link, await page.evaluate(() => navigator.clipboard.readText()));
        }
        await page.goto(link);
        assert.match(await page.innerText('#begin'), /接受挑战/);
        await page.tap('#begin');
        assert.equal(await page.evaluate(() => friendTrace().length), 6);
        await page.evaluate(() => {
          for (let n of optimalRoutes[0]) move(n);
        });
        await page.tap('[data-go=friend]');
        await page.waitForTimeout(400);
        await page.screenshot({ path: engine + '-trace.jpg', quality: 95, scale: 'css' });
        await page.tap('[data-go=toResult]');
        await page.tap('#panel [data-go=restart]');
        await page.setViewportSize({ width: 844, height: 390 });
        await page.waitForTimeout(350);
        await page.keyboard.press('d');
        await page.waitForTimeout(260);
        assert.equal(await page.evaluate(() => states.length), 1);
        await page.tap('[data-go=restart]');
        assert.equal(await page.evaluate(() => states.length), 0);
        await page.tap('#controls [data-go=select]');
        await page.tap('[data-go=level17]');
        await page.waitForTimeout(250);
        assert.equal(await page.evaluate(() => level), 17);
        await page.screenshot({ path: engine + '-18.jpg', quality: 95, scale: 'css' });
        let run = await page.evaluate(() => {
          let results = [];
          for (let i = 0; i < 18; i++) {
            start(i);
            for (let n of optimalRoutes[i]) move(n);
            draw();
            if (!activeWin || !won(L, v) || !best(i) || states.length !== par) throw Error('未通关' + i);
            results.push([L.title, states.length]);
          }
          return results;
        });
        console.log(
          engine,
          'verified',
          run.length,
          'stages. Total optimal steps',
          run.reduce((a, r) => a + r[1], 0),
        );
        await page.reload();
        assert.equal(await page.evaluate(() => complete()), 18);
        await page.goto('file://' + path.resolve('index.html'));
        await page.tap('#begin');
        await page.waitForTimeout(220);
        assert(await page.locator('.pad').isVisible());
        assert.deepEqual(errs, []);
        console.log(engine, 'PASS');
      } finally {
        await browser.close();
      }
    }
  } finally {
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
