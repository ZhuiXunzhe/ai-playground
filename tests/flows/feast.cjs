const fs = require('fs'),
  path = require('path'),
  assert = require('assert/strict');
const { chromium, webkit } = require('playwright-core');
const original = fs.readFileSync('index.html', 'utf8');
const test = original.replace(/\}\)\(\);\s*<\/script>/, 'window.run=s=>eval(s);})();</script>');
const mobile = 'http://localhost:31348/ai-playground/feast/';
const file = 'file://' + path.resolve('index.html');
async function verify(engine) {
  let name = engine.name(),
    b = await engine.launch(engine === chromium ? { channel: 'chrome' } : {});
  try {
    let p = await b.newPage({ isMobile: true, hasTouch: true, viewport: { width: 320, height: 568 } });
    p.setDefaultTimeout(6000);
    let errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const run = (s) => p.evaluate((s) => window.run(s), s);
    const tap = (id) => p.tap('[data-id="' + id + '"]'),
      dialog = (id) => p.tap('[data-do="' + id + '"]');
    await p.goto(file);
    await tap('practice');
    await dialog('begin');
    await tap('f0');
    await tap('undo');
    await tap('pause');
    await dialog('quit');
    await tap('share');
    assert(
      (await p.inputValue('#overlay input')).startsWith(
        'https://zhuixunzhe.github.io/ai-playground/feast/#night=',
      ),
    );
    await dialog('close');
    await p.route('http://localhost:31348/**', (r) =>
      r.fulfill({ contentType: 'text/html;charset=utf-8', body: test }),
    );
    await p.goto(mobile + '#night=20261213.2345');
    assert.equal(await run('challenge.goal'), 2345);
    await tap('rush');
    await dialog('begin');
    assert.equal(await run('state.seed'), 20261213);
    assert.equal(await run('state.practice'), false);
    await tap('f0');
    await tap('undo');
    assert.equal(await run('state.tray.length'), 0);
    await tap('pause');
    let time = await run('state.remaining');
    await p.waitForTimeout(250);
    assert.equal(await run('state.remaining'), time);
    await dialog('close');
    let earned = 0;
    for (let i = 0; i < 12; i++) {
      assert.equal(await run('backgroundKey'), 'market' + Math.floor(i / 4));
      let order = await run('state.o.list.slice()'),
        o = await run('state.o');
      if (o.mask >= 0) order[o.mask] ^= 1;
      if (o.flip) order.reverse();
      for (let n of order) await tap('f' + n);
      assert.deepEqual(await run('state.tray'), order);
      await tap('serve');
      assert.equal(await run('state.react.ok'), true);
      let perfect = await run('state.react.perfect');
      let bonus = (i + 1) % 3 === 0;
      let coins = 1 + Number(perfect) + (bonus ? 2 : 0);
      earned += coins;
      assert.deepEqual(await run('[state.react.combo,state.react.coins,state.earnings,saved.stars]'), [
        bonus,
        coins,
        earned,
        0,
      ]);
      await run('state.react.life=.01;update(.03);render(0)');
      if (i === 3) await p.setViewportSize({ width: 844, height: 390 });
      if (i === 9) await p.setViewportSize({ width: 390, height: 844 });
    }
    let res = await run(
      '[page,state.served,state.maxStreak,saved.seen.length,saved.visits,saved.clears,state.points]',
    );
    console.log(name, '同局挑战', res);
    assert.deepEqual(res.slice(0, 6), ['result', 12, 12, 9, 1, 1]);
    // 首局结算只发一次，首件自动装备。主动换装也不消耗已攒的星币。
    assert.deepEqual(await run('finish();[saved.stars,saved.gift,saved.stall,state.bonus,saved.visits]'), [
      earned + 3,
      true,
      1,
      3,
      1,
    ]);
    await tap('stall');
    assert.equal(await p.locator('#wardrobe button').count(), 5);
    assert.equal(await p.locator('#wardrobe button:disabled').count(), 3);
    assert.equal(await p.locator('#wardrobe .on').getAttribute('data-do'), 'wear1');
    await dialog('wear0');
    assert.deepEqual(await run('[saved.stars,saved.stall]'), [earned + 3, 0]);
    await tap('stall');
    await dialog('wear1');
    await tap('book');
    assert.equal(await p.locator('#book img').count(), 9);
    assert(!(await p.locator('#book img.dim').count()));
    await dialog('close');
    await tap('share');
    let url = await p.inputValue('#overlay input');
    assert.equal(url, mobile + '#night=20261213.' + res[6]);
    await dialog('close');
    await tap('again');
    assert.equal(await run('state.i'), 0);
    await run('for(let k=0;k<3;k++){state.remaining=.001;update(.08);update(2)};render(0)');
    assert.deepEqual(await run('[page,state.lives,saved.visits,saved.clears]'), ['result', 0, 2, 1]);
    assert.deepEqual(await run('[saved.stars,saved.stall,state.bonus,state.earnings]'), [
      earned + 3,
      1,
      0,
      0,
    ]);
    await tap('home');
    await tap('practice');
    await run('state.tray=answer(state.o);state.tray[0]=(state.tray[0]+2)%6;submit();update(2);render(0)');
    assert.deepEqual(await run('[state.lives,state.i,state.tray.length]'), [3, 0, 0]);
    console.log(name, '超时与练习撤销通过');
    let n = await run(`(()=>{
 let ok=0;
 for(let id=1;id<=365;id++){
 for(let order of deck(id)){
 let a=answer(order);
 if(!grade(order,a).ok)throw Error('有不可解关卡');
 let mask=order.flip?order.list.length-1-order.mask:order.mask;
 for(let j=0;j<a.length;j++){
 let b=a.slice();b[j]=(b[j]+2)%6;
 if(grade(order,b).ok)throw Error('错误口味通过');
 if(j===mask){b[j]=a[j]^1;if(!grade(order,b).ok)throw Error('同类应该通过')}
 }
 ok++;
 }}
 return ok
 })()`);
    console.log(name, '答案与口味判定', n);
    for (let [width, height] of [
      [320, 568],
      [390, 844],
      [430, 932],
      [744, 350],
      [844, 390],
      [1366, 768],
    ]) {
      await p.setViewportSize({ width, height });
      assert(
        await run(
          'resize();buttons.every(b=>(b.x+left)>=-1&&(b.y+topPad)>=-1&&b.x+left+b.w<=sw+1&&b.y+topPad+b.h<=sh+1)',
        ),
      );
    }
    await p.goto(mobile + '?check=1' + url.slice(url.indexOf('#')));
    assert.equal(await run('saved.clears'), 1);
    assert.deepEqual(await run('[saved.stars,saved.stall,saved.gift]'), [earned + 3, 1, true]);
    assert.equal(await run('challenge.goal'), res[6]);
    assert.equal(await run("challengeFromHash('#night=xxx.2')"), null);
    await tap('rush');
    assert.equal(await run('state.seed'), 20261213);
    await tap('pause');
    await dialog('quit');
    await tap('daily');
    assert.equal(await run('challenge'), null);
    await tap('lobby');
    await p.waitForURL('**/ai-playground/index.html');
    // 老版本存档在加载新版时保留手帐与纪录。首局即使超时打烊，也必得锦鲤花灯。
    await p.goto(mobile);
    await run(
      'localStorage.setItem("starlitFeast1",JSON.stringify({seen:[0,1],tip:true,quiet:true,best:3000,visits:4,clears:1}))',
    );
    await p.reload();
    assert.deepEqual(
      await run('[saved.seen,saved.best,saved.visits,saved.clears,saved.stall,saved.stars]'),
      [[0, 1], 3000, 4, 1, 0, 0],
    );
    await tap('rush');
    await run('for(let k=0;k<3;k++){submit(true);update(2)};render(0)');
    assert.deepEqual(await run('[saved.stars,saved.stall,saved.visits,saved.clears]'), [3, 1, 5, 1]);
    await tap('home');
    await tap('practice');
    await run('state.tray=answer(state.o);submit();update(2);render(0)');
    await tap('pause');
    await dialog('restart');
    assert.deepEqual(await run('[state.earnings,saved.stars]'), [0, 3]);
    // 完整练习累计 12 星币，后续同一套完美挑战在不同装扮下的成绩、订单必须相同。
    const playNight = `for(let j=0;j<12;j++){state.tray=answer(state.o);state.gauge=PI/8.7;submit();update(2)};render(0);`;
    assert.deepEqual(
      await run(playNight + '[state.earnings,state.perfect,saved.stars,saved.visits,saved.clears]'),
      [12, 12, 15, 5, 1],
    );
    let score;
    for (let [stars, stall] of [
      [47, 2],
      [79, 3],
      [111, 4],
    ]) {
      let value = await run(
        'start(false,20261213);' +
          playNight +
          '[state.points,state.earnings,saved.stars,saved.stall,state.newStall,state.orders]',
      );
      if (score) assert.deepEqual([value[0], value[5]], score);
      else score = [value[0], value[5]];
      assert.deepEqual(value.slice(1, 5), [32, stars, stall, stall]);
    }
    await tap('stall');
    assert.equal(await p.locator('#wardrobe button:disabled').count(), 0);
    await dialog('wear2');
    await p.reload();
    assert.deepEqual(await run('[saved.stars,saved.stall]'), [111, 2]);
    console.log(name, '星币发放、换装、五阶成长、旧档迁移及同局计分一致性通过');
    assert.deepEqual(errors, []);
    console.log(name, '无页面错误，分享、存档和游乐场跳转检查通过');
  } finally {
    await b.close();
  }
}
(async () => {
  await verify(chromium);
  await verify(webkit);
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
