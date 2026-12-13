const { chromium, webkit } = require('playwright-core'),
  serve = require('../../scripts/serve.cjs'),
  assert = require('node:assert/strict'),
  lib = require('../../games.json'),
  fs = require('node:fs'),
  { PNG } = require('pngjs'),
  jsQR = require('jsqr');
(async () => {
  const server = await serve(),
    url = 'http://127.0.0.1:' + server.address().port + '/';
  try {
    for (let type of [chromium, webkit]) {
      let b = await type.launch(type === chromium ? { channel: 'chrome' } : {});
      try {
        let errors = [],
          p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
        p.setDefaultTimeout(6500);
        p.on('pageerror', (e) => errors.push(e.message));
        await p.goto(url);
        await p.waitForSelector('#medals i');
        for (let [width, height] of [
          [320, 568],
          [390, 844],
          [412, 915],
          [768, 1024],
          [844, 390],
          [1280, 780],
        ]) {
          await p.setViewportSize({ width, height });
          await p.waitForTimeout(75);
          assert(
            await p.evaluate(
              () =>
                document.body.scrollWidth <= innerWidth &&
                [...document.querySelectorAll('.cover img')].every((i) => i.naturalWidth),
            ),
          );
          await p.screenshot({ path: type.name() + width + '.jpg', fullPage: true, quality: 91 });
        }
        await p.setViewportSize({ width: 390, height: 844 });
        for (let i = 0; i <= lib.length; i++) {
          await p.tap('[data-share="' + i + '"]');
          await p.waitForFunction(() => document.querySelector('#code').naturalWidth > 0);
          assert((await p.inputValue('#link')).endsWith('ai-playground/' + (i ? lib[i - 1].id + '/' : '')));
          await p.tap('dialog[open] .close');
        }
        for (let game of lib) {
          await p.tap('article.' + game.id + ' a.game');
          await p.waitForURL(url + game.id + '/index.html');
          await p.waitForTimeout(325);
          assert((await p.title()).includes(game.title.replace(' 2', '')));
          assert((await p.locator('canvas').count()) > 0);
          await p.screenshot({ path: type.name() + game.id + '.jpg', quality: 94 });
          await p.goto(url);
        }
        // 这是独立浏览器上下文里的固定存档样例，游玩进度由各游戏的流程测试验证。
        assert.equal(await p.innerText('#total'), '0 / ' + lib.length);
        await p.evaluate((lib) => {
          for (let g of lib) {
            let item = { [g.field]: [1] };
            if (g.id === 'race') item.record = { k: 120 };
            if (g.id === 'feast') item = { best: 182, visits: 1 };
            localStorage.setItem(g.storage, JSON.stringify(item));
          }
        }, lib);
        await p.reload();
        await p.tap('#passport');
        assert.equal(await p.innerText('#total'), lib.length + ' / ' + lib.length);
        let dl = p.waitForEvent('download');
        await p.tap('#souvenir');
        let target = type.name() + '-card.png';
        await (await dl).saveAs(target);
        const img = PNG.sync.read(fs.readFileSync(target));
        assert.equal(
          jsQR(img.data, img.width, img.height)?.data,
          'https://zhuixunzhe.github.io/ai-playground/',
        );
        await p.tap('#book .close');
        await p.goto(url + 'sea/#sea=old');
        await p.waitForURL('**/sea/classic/#sea=old');
        assert.deepEqual(errors, []);
        console.log(type.name(), '五个入口、六种视口、六组分享、护照纪念卡和旧链接均通过');
      } finally {
        await b.close();
      }
    }
  } finally {
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
