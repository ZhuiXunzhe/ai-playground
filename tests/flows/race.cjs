const { chromium } = require('playwright-core'),
  path = require('path'),
  fs = require('fs'),
  assert = require('assert');
const file = 'file://' + path.resolve('index.html');
const html = fs.readFileSync('index.html', 'utf8');
const raw = html.split('<script id="apex">')[1].split('</script>')[0];
const instrument = raw.replace(
  /resize\(\);\s*draw\(\);\s*requestAnimationFrame\(frame\);?\s*}\)\(\);\s*$/,
  'resize();draw();window.run=s=>eval(s);})();',
);
const batch = () => {
  function check(v, m) {
    if (!v) throw Error(m);
  }
  function go(dt) {
    for (let i = 0; i < dt * 120; i++) tick(1 / 120);
  }
  function drive() {
    let hits = 0;
    let old = 0;
    for (let n = 0; n < 50000 && screen !== 'result'; n++) {
      if (n % 17 === 0) {
        let d = point(player.d + 10).k * player.v ** 2 * 0.26;
        let err = d - player.x * 2.99 - player.vx * 0.64;
        keys.left = err < -2.96;
        keys.right = err > 2.96;
        keys.nitro = abs(d) < 7 && player.v > 49;
        keys.drift = abs(d) > 8 && abs(err) > 5;
        if (slot >= 0) useItem();
      }
      tick(1 / 120);
      if (!old && collision) hits++;
      old = collision;
      check(abs(player.x) < half && isFinite(player.v + player.d + player.n), 'invalid state');
    }
    check(
      screen === 'result' &&
        splits.length === laps &&
        abs(splits.reduce((a, b) => a + b) - time) < 0.01 &&
        rankings[position - 1] === player,
      'bad result',
    );
    check(fuelHits > 0 && jumps > 0, 'missed opening pads');
    return [track, choice, laps, +hard, Math.round(time * 100) / 100, position, fuelHits, jumps, hits];
  }
  let all = [];
  for (track = 0; track < 5; track++) {
    course();
    for (choice = 0; choice < 8; choice++)
      for (hard of [false, true]) {
        laps = ((choice + track) % 3) + 1;
        start();
        all.push(drive());
      }
  }
  track = 1;
  choice = 2;
  laps = 1;
  course();
  trial = true;
  hard = false;
  start();
  drive();
  start();
  check(ghost.length > 300, 'ghost');
  trial = false;
  itemRace = true;
  start();
  drive();
  check(itemCount >= 1, 'item');
  itemRace = false;
  tour = true;
  act('start');
  for (let k = 0; k < 5; k++) {
    check(stage === k, 'stage');
    drive();
    if (k < 4) act('next');
  }
  check(standings.reduce((a, b) => a + b) === 185, 'tour points');
  tour = false;
  act('garage');
  act('auto');
  act('start');
  go(4);
  check(player.v === 0, 'manual');
  keys.gas = true;
  go(2);
  check(player.v > 20, 'gas');
  keys.gas = false;
  keys.brake = true;
  go(2);
  check(player.v === 0, 'brake');
  auto = true;
  act('retry');
  go(5);
  keys.left = keys.drift = true;
  go(0.43);
  check(drifting, 'drift');
  keys.drift = keys.left = false;
  go(0.03);
  check(miniTurbo > 0, 'turbo');
  keys.nitro = true;
  go(0.04);
  check(boosting, 'double');
  pause();
  check(screen === 'pause', 'pause');
  act('resume');
  check(screen === 'race', 'resume');
  act('retry');
  check(screen === 'count' && time === 0 && lap === 1 && player.d === 0, 'reset');
  return all;
};
(async () => {
  let b = await chromium.launch({ channel: 'chrome' });
  try {
    let errors = [];
    let p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    p.on('pageerror', (err) => errors.push(err.message));
    await p.goto(file);
    await p.evaluate(() => {
      document.querySelector('canvas').replaceWith(document.createElement('canvas'));
      window.requestAnimationFrame = () => 1;
    });
    await p.addScriptTag({ content: instrument });
    let run = (s) => p.evaluate((s) => window.run(s), s);
    console.log(errors);
    let list = await run('(' + batch.toString() + ')()');
    fs.writeFileSync('results.json', JSON.stringify(list));
    console.log('passed', list.length, 'races and functional tests', list.slice(0, 2));
    console.log('errors', errors);
    for (let mode of [0, 1, 2, 3]) {
      await run(
        "act('garage');track=" +
          mode +
          ';course();' +
          ['', 'itemRace=true;', 'itemRace=false;trial=true;', 'trial=false;tour=true;'][mode] +
          "act('start');count=0;tick(.01);player.v=66;player.d=24;draw();void 0",
      );
      await p.screenshot({ path: 'mode' + mode + '.jpg', quality: 92 });
    }
    console.log('GL', await run('gl.getError()'));
    assert.equal(errors.length, 0);
  } finally {
    await b.close();
  }
  await require('./race-mobile.cjs')(html.replace(raw, () => instrument));
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
