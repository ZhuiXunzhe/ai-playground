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
        assert.equal(await p.innerText('#total'), '0 / ' + lib.length);
        // 真正走完第一关再从游戏内返回，避免样例存档掩盖键名不一致或漏存进度。
        await p.tap('article.echo a.game');
        await p.tap('#begin');
        for (const step of [1, 1, 4, 1, 1]) {
          await p.tap('[data-go=mv' + step + ']');
          await p.waitForTimeout(180);
        }
        await p.waitForSelector('.earned');
        await p.tap('#panel [data-go=next]');
        await p.tap('#back');
        await p.tap('#back');
        await p.waitForURL(url + 'index.html');
        assert.equal(await p.innerText('#total'), '1 / ' + lib.length);
        await p.tap('#passport');
        assert.match(await p.innerText('#missions a[href="echo/index.html"]'), /已盖章/);
        await p.tap('#book .close');
        await p.reload();
        assert.equal(await p.innerText('#total'), '1 / ' + lib.length);
        console.log(type.name(), '影子首关通关、回到游乐场盖章、刷新后保留进度通过');
        // 从同曲邀请跟弹并返回大厅。只靠演奏就能获得星海印章，原有闯关纪录不会被写入。
        await p.goto(url + 'sea/#piano=canon');
        await p.tap('#audio');
        await p.tap('.target');
        await p.tap('#back');
        await p.tap('#back');
        await p.waitForURL(url + 'index.html');
        assert.equal(await p.innerText('#total'), '1 / ' + lib.length);
        await p.goto(url + 'sea/#piano=canon');
        await p.waitForSelector('.target');
        await p.evaluate(() => {
          const count = pianoAudio.songs.find((s) => s.id === 'canon').notes.length;
          for (let i = 1; i < count; i++) document.querySelector('.target').click();
        });
        await p.waitForSelector('[data-act=pNext]');
        await p.tap('#back');
        await p.tap('#back');
        await p.waitForURL(url + 'index.html');
        assert.equal(await p.innerText('#total'), '2 / ' + lib.length);
        await p.tap('#passport');
        assert.match(await p.innerText('#missions a[href="sea/index.html"]'), /已盖章/);
        await p.tap('#book .close');
        // 其余印章使用测试样例，检查满章纪念卡与二维码。
        await p.evaluate((lib) => {
          for (let g of lib) {
            if (g.id === 'echo' || g.id === 'sea') continue;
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
