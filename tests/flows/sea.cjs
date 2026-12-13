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
        const tap = (x) => p.tap('[data-act="' + x + '"]');
        for (const [width, height] of [
          [320, 568],
          [568, 320],
          [844, 390],
          [375, 667],
          [768, 1024],
          [1280, 780],
          [390, 844],
        ]) {
          await p.setViewportSize({ width, height });
          const visible = await p.evaluate(() => {
            const bounds = document.querySelector('.collection').getBoundingClientRect();
            const tracks = document.querySelector('.songList');
            return (
              bounds.left >= 0 &&
              bounds.right <= innerWidth + 1 &&
              bounds.bottom <= innerHeight + 1 &&
              tracks.clientHeight > 110 &&
              tracks.scrollWidth <= tracks.clientWidth + 1
            );
          });
          assert(visible, '曲库越界 ' + width);
          await p.screenshot({ path: engine + '-library-' + width + '.jpg', quality: 92, scale: 'css' });
        }
        // 旧进度仍在同一份存档里，旧音乐信经原链接打开，不向普通玩家展示旧入口。
        await p.evaluate(() =>
          localStorage.setItem(
            'starTide2.1',
            JSON.stringify({
              scores: [2, ...Array(29).fill(0)],
              wear: 1,
              dye: 2,
              name: '团子',
              draft: [[1, 2, 3]],
              pianoSteps: { jasmine: 1 },
              lastPiano: 'jasmine',
              performances: { canon: 1 },
            }),
          ),
        );
        await p.reload();
        assert.match(await p.innerText('.track .choose'), /继续 1\//);
        assert.doesNotMatch(await p.innerText('body'), /月光浅湾|洋流|自由海|家园|星图|音乐盒/);
        await tap('pSong7');
        await p.tap('.target');
        await p.reload();
        assert(
          await p.evaluate(
            () =>
              saved.pianoSteps.jasmine === 2 &&
              saved.name === '团子' &&
              saved.draft[0][1] === 2 &&
              saved.scores[0] === 2 &&
              saved.performances.canon === 1,
          ),
        );
        const legacy = Buffer.from(JSON.stringify([96, '044130', '', '星海 🌊 <回信>', ''])).toString(
          'base64url',
        );
        await p.goto(url + '?t=1#duo=' + legacy);
        assert.equal(await p.innerText('#greeting'), '星海 🌊 <回信>');
        await tap('listen');
        const [x, y] = await p.evaluate(() => spot(6, 5));
        await p.touchscreen.tap(x, y);
        assert(await p.evaluate(() => reply.length === 1));
        const letter = await p.evaluate(() => encodeSong('双人合奏✨'));
        await p.goto(url + '?t=2' + letter.slice(letter.indexOf('#')));
        await tap('listen');
        assert(
          await p.evaluate(
            () => layer.length === 2 && reply.length === 1 && receive.previous === '星海 🌊 <回信>',
          ),
        );
        await tap('send');
        const dl = p.waitForEvent('download');
        await tap('card');
        await (await dl).saveAs(engine + 'card.png');
        await p.tap('#close');
        await p.tap('#back');
        await p.waitForSelector('.songList');
        await p.goto(url + '?t=3#piano=invalid');
        await p.waitForSelector('.songList');
        await p.goto(url + '?t=4#sea=old');
        await p.waitForURL('**/classic/#sea=old');
        assert.equal(errors.length, 0);
        console.log(engine, '钢琴曲库、旧档保留、音乐信回赠、初代链接通过');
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
