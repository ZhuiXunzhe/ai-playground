const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  { execFileSync } = require('node:child_process'),
  { PNG } = require('pngjs'),
  jsQR = require('jsqr');
const base = path.resolve(__dirname, '..'),
  load = (p) => fs.readFileSync(path.join(base, p), 'utf8'),
  catalog = JSON.parse(load('games.json'));
const homepage = load('docs/index.html');
for (const id of ['home', ...catalog.map((g) => g.id)]) {
  const img = PNG.sync.read(fs.readFileSync(path.join(base, 'docs/assets/' + id + '-qr.png')));
  assert.equal(
    jsQR(img.data, img.width, img.height)?.data,
    'https://zhuixunzhe.github.io/ai-playground/' + (id === 'home' ? '' : id + '/'),
  );
  if (id === 'home') continue;
  let file = 'docs/' + id + '/index.html',
    html = load(file);
  assert(homepage.includes('href="' + id + '/index.html"') && homepage.includes('assets/' + id + '.webp'));
  assert(!html.includes('/*ROUTES*/') && !html.includes('/*GAME*/'));
  assert(!/<script[^>]+src=/i.test(html), file);
  for (const [, js] of html.matchAll(/<script(?![^>]*application\/json)[^>]*>([\s\S]*?)<\/script>/g))
    new Function(js);
}
console.log('游戏入口、脚本、二维码通过');
const api = require('../scripts/echo-rules.cjs')();
let sum = 0;
for (let i = 0; i < api.levels.length; i++) {
  const L = api.parse(i),
    q = api.solve(L);
  let state = api.fresh(L);
  for (let cmd of q) {
    state = api.step(L, state, cmd);
    assert(state);
  }
  assert(api.won(L, state));
  sum += q.length;
}
console.log('影子搭档', api.levels.length, '关最短解累计', sum, '步');
execFileSync(process.execPath, ['simulations.cjs'], {
  cwd: path.join(base, 'games/sea'),
  stdio: 'inherit',
});
const { routes, newRun, aim, input, advance } = new Function(
  load('games/cloud/logic.js') + '\nreturn {routes,newRun,aim,input,advance}',
)();
let count = 0;
for (let j = 0; j < routes.length; j++)
  for (let k = 0; k < 20; k++) {
    const r = newRun(j, k + 32),
      event = () => {};
    let delay = 0;
    for (let i = 0; i < 9000 && !r.end; i++) {
      if (!r.latched && aim(r) && aim(r).x - r.p.x < delay) input(r, true, event);
      if (r.latched && r.p.x - r.latched.x >= 30) {
        input(r, false, event);
        delay = 143;
      }
      advance(r, 1 / 120, event);
    }
    assert.equal(r.end, 'ok');
    count++;
  }
console.log('云端急递模拟成功', count, '局');

// 所有曲目都必须能在当前八个白键上弹出，乐句边界要和音频调度使用同一条时间线。
const { songs } = new Function(load('games/sea/piano-audio.js') + '\nreturn pianoAudio;')();
const names = new Set();
for (const song of songs) {
  assert(!names.has(song.id));
  names.add(song.id);
  assert.equal(song.keys.length, 8);
  let t = 0,
    part = 0;
  for (const note of song.notes) {
    assert(song.keys.includes(note.m), song.title + ' 有琴键以外的音符');
    assert(note.p === part || note.p === part + 1);
    assert(note.d > 0 && note.t === t);
    t += note.d;
    part = note.p;
  }
  assert.equal(song.duration, t);
}
console.log(
  '星海跟弹曲谱',
  songs.length,
  '首',
  songs.reduce((n, s) => n + s.notes.length, 0),
  '音',
);
