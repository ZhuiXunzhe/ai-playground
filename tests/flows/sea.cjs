const pw = require('playwright-core'),
  assert = require('assert'),
  path = require('path'),
  fs = require('fs'),
  http = require('http');
const server = http
  .createServer((q, r) => {
    if (q.url.includes('classic')) {
      r.end('original game');
      return;
    }
    r.setHeader('Content-Type', 'text/html;charset=utf-8');
    r.end(fs.readFileSync('index.html'));
  })
  .listen(0, '127.0.0.1');
(async () => {
  try {
    await new Promise((r) => server.once('listening', r));
    const url = 'http://localhost:' + server.address().port + '/sea/';
    for (let engine of ['chromium', 'webkit']) {
      let b = await pw[engine].launch(engine === 'webkit' ? {} : { channel: 'chrome' });
      try {
        let opts = {
          viewport: { width: 390, height: 844 },
          hasTouch: true,
          isMobile: true,
          deviceScaleFactor: 1.6,
        };
        let p = await b.newPage(opts),
          errors = [];
        p.on('pageerror', (e) => {
          console.error(e);
          errors.push(e.message);
        });
        p.setDefaultTimeout(5000);
        await require('./piano.cjs')(p, engine, url);
        await p.goto(url);
        let tap = (x) => p.tap('[data-act="' + x + '"]'),
          get = (s) => p.evaluate((s) => eval(s), s),
          snap = async (n) => p.screenshot({ path: engine + n + '.jpg', quality: 96, scale: 'css' });
        for (let [width, height] of [
          [320, 568],
          [568, 320],
          [844, 390],
          [375, 667],
          [390, 844],
        ]) {
          await p.setViewportSize({ width, height });
          await p.waitForTimeout(130);
          for (let task of ['house', 'atlas', 'music', 'ocean', 'start']) {
            await get('home();act("' + task + '")');
            const out = await p.evaluate(() => {
              let els = [...document.querySelectorAll(shade.hidden ? 'button' : 'section button')];
              return els
                .filter(
                  (el) =>
                    el.offsetWidth > 0 &&
                    (el.getBoundingClientRect().left < -1 ||
                      el.getBoundingClientRect().right > innerWidth + 1),
                )
                .map((el) => el.outerHTML.slice(0, 90));
            });
            if (out.length) console.log('off screen', engine, width, task, out);
            if (width === 390 && (task === 'house' || task === 'atlas')) await snap(task);
          }
        }
        await get('home()');
        await tap('start');
        let coords = await get('st.way.map(worldPoint)');
        for (let xy of coords) await p.touchscreen.tap(...xy);
        assert.equal(await get('g.lit.length'), 0);
        console.log('tap bypass rejected', engine);
        let run = async (q) => {
          let a = q[0];
          await p.mouse.move(...a);
          await p.mouse.down();
          // 在画线过程中触发降采样，首关仍须用原笔迹抵达终点。
          await get('low=false; measure=99; slow=56');
          await p.waitForFunction(() => low);
          assert(await get('!!trackLine && touches.size===1'));
          for (let pt of q.slice(1)) await p.mouse.move(...pt, { steps: 8 });
          await p.mouse.up();
        };
        await run(coords);
        assert(await get('!!g.motion || g.won'), '松手后未形成洋流');
        await p.waitForFunction(() => g.won);
        await p.waitForSelector('#panelTitle', { timeout: 6500 });
        await snap('end');
        const notes = await get('g.song.map(stageNote)');
        await tap('song');
        assert.deepEqual(await get('layer'), notes);
        let u = await get('encodeSong("星海 🌊 <回信>")');
        await p.goto(url + '?t=1' + u.slice(u.indexOf('#')));
        await tap('listen');
        let [x, y] = await get('spot(6,5)');
        await p.touchscreen.tap(x, y);
        assert(await get('locked&&reply.length===1'));
        let v = await get('encodeSong("双人合奏✨")');
        await p.goto(url + '?t=2' + v.slice(v.indexOf('#')));
        await tap('listen');
        assert(await get('layer.length===2&&reply.length===1&&receive.previous==="星海 🌊 <回信>"'));
        await tap('send');
        let dl = p.waitForEvent('download');
        await tap('card');
        await (await dl).saveAs(engine + 'card.png');
        await p.tap('#close');
        await p.tap('#back');
        await tap('house');
        await tap('rename');
        await p.fill('#newname', '团子');
        await tap('okname');
        await tap('buddy1');
        await p.reload();
        assert(await get('saved.name==="团子"&&saved.buddy===1&&saved.scores[0]>0'));
        await get('home()');
        await tap('ocean');
        await p.mouse.move(170, 290);
        await p.mouse.down();
        await p.waitForTimeout(1050);
        await p.mouse.up();
        assert(await get('saved.find.includes(0)'));
        await p.mouse.move(268, 320);
        await p.mouse.down();
        for (let j = 0; j < 30; j++) {
          let a = (j * Math.PI) / 14;
          await p.mouse.move(198 + 70 * Math.cos(a), 320 + 70 * Math.sin(a));
        }
        await p.mouse.up();
        assert(await get('saved.find.includes(1)'));
        await p.goto(url + '?t=4#sea=old');
        await p.waitForURL('**/classic/#sea=old');
        assert.equal(errors.length, 0);
        console.log(engine, 'OK, clear, playback, duo, storage, hold/circle, classic');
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
