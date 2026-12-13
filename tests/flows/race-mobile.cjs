const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright-core');

module.exports = async function testMobile(html) {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : {});
    try {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      });
      const p = await context.newPage(),
        errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      p.setDefaultTimeout(5000);
      const url = 'http://localhost:22364/race/';
      // 只替换游戏时钟，倒计时与物理判定按正式帧步长推进，触摸通过页面事件处理。
      await p.route(url + '**', (r) => r.fulfill({ contentType: 'text/html;charset=utf-8', body: html }));
      await p.goto(url);
      const run = (s) => p.evaluate((s) => window.run(s), s);
      const advance = (frames) => run('for(let n=0;n<' + frames + ';n++)tick(1/120);draw()');
      const snap = async (label) => {
        await run('draw()');
        await p.screenshot({ path: engine.name() + '-' + label + '.jpg', scale: 'css', quality: 94 });
      };
      // 使用实际变换矩阵投射命中位置，独立于游戏对手指坐标的反算。
      const point = async (id) => {
        const position = await run(`(()=>{
          const b=buttons.find(b=>b.id===${JSON.stringify(id)});
          if(!b)return null;
          const wrapper=canvas.parentElement;
          const transform=getComputedStyle(wrapper).transform;
          const matrix=transform==='none'?new DOMMatrix():new DOMMatrix(transform);
          const r=wrapper.getBoundingClientRect();
          const local=matrix.transformPoint(new DOMPoint((b.x+b.a/2)*U,(b.y+b.b/2)*U));
          return [r.left + (matrix.c<0?r.width:0)+local.x,r.top+local.y];
        })()`);
        assert(position, id + ' 按钮不存在');
        return position;
      };
      const tap = async (id) => p.touchscreen.tap(...(await point(id)));
      const visible = async () =>
        assert(await run('buttons.every(b=>b.x>=0&&b.x+b.a<=W&&b.y>=0&&b.y+b.b<=H)'));
      await run("quiet=true;document.body.style.inset='21px 8px 15px 6px';resize();draw()");
      for (const [width, height] of [
        [320, 568],
        [568, 320],
        [780, 285],
        [844, 390],
        [768, 1024],
        [390, 844],
      ]) {
        await p.setViewportSize({ width, height });
        await run('resize();draw()');
        assert(await run('W>H && !portrait && everTouch'));
        assert.equal(await run('sideways'), height > width);
        await visible();
        await run('start();draw()');
        await visible();
        assert(
          await run("buttons.find(b=>b.id==='drift').x>W*.65&&buttons.find(b=>b.id==='brake').x<W*.3"),
        );
        await run("act('garage');draw()");
      }
      await snap('locked-garage');
      await tap('help');
      assert.equal(await run('screen'), 'help');
      await tap('garage');
      await tap('select1');
      await tap('route0');
      await tap('raceMode1');
      await tap('laps');
      await tap('laps');
      assert.deepEqual(await run('[choice,track,itemRace,laps]'), [1, 0, true, 1]);
      await tap('start');
      await advance(360);
      assert.equal(await run('screen'), 'count');
      await tap('gas');
      await advance(40);
      assert(await run("launch&&screen==='race'"));
      await advance(86);
      await snap('locked-race');
      if (engine === chromium) {
        // 同时触碰两个区域，再滑过方向键的分界线，右手一直保持按压。
        const input = await context.newCDPSession(p);
        const touch = async (type, ids) => {
          const coords = await Promise.all(ids.map(point));
          await input.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: coords.map(([x, y], id) => ({ x, y, id })),
          });
        };
        await touch('touchStart', ['left', 'drift']);
        await advance(48);
        assert(await run("drifting&&down('left')&&down('drift')"));
        await touch('touchMove', ['right', 'drift']);
        await advance(4);
        assert(await run("!down('left')&&down('right')&&down('drift')"));
        await touch('touchEnd', []);
        await advance(1);
        const boost = await run('miniTurbo');
        assert(boost > 0 && (await run('!drifting&&perfect>0')));
        await tap('gas');
        await advance(2);
        assert((await run('miniTurbo')) > boost + 0.5);
        await tap('nitro');
        await advance(3);
        assert(await run('boosting&&player.n<35'));
        await touch('touchStart', ['brake']);
        const before = await run('player.v');
        await advance(7);
        assert((await run('player.v')) < before && (await run('!boosting')));
        await touch('touchCancel', []);
        assert(await run("!down('brake')"));
        await touch('touchStart', ['left', 'drift']);
      }
      await p.setViewportSize({ width: 844, height: 390 });
      await p.waitForFunction(() => window.run('screen') === 'pause');
      assert(await run('!sideways&&!Object.keys(fingers).length&&!taps.size'));
      await advance(0);
      await tap('resume');
      await advance(5);
      assert.equal(await run('screen'), 'race');
      await run('slot=1;draw()');
      await snap('landscape-race');
      await tap('item');
      assert(await run('shield>0&&slot===-1'));
      await tap('pause');
      await tap('resume');
      await p.setViewportSize({ width: 390, height: 844 });
      await p.waitForFunction(() => window.run('screen') === 'pause');
      await advance(0);
      await tap('resume');
      await advance(24000);
      assert.equal(await run('screen'), 'result');
      await visible();
      await snap('locked-result');
      await tap('invite');
      const link = await p.inputValue('#sendRace input');
      assert(link.startsWith(url + '?') && new URL(link).searchParams.has('cs'));
      await p.getByText('返回游戏').tap();
      await tap('retry');
      assert.equal(await run('screen'), 'count');
      await p.goto(link);
      assert(await run('sameRace()&&itemRace&&track===0&&choice===1&&laps===1'));
      assert.equal(await run('gl.getError()'), 0);
      assert.deepEqual(errors, []);
      console.log(engine.name(), '横屏双区、竖屏锁定、转屏暂停、道具与结算分享通过');
    } finally {
      await browser.close();
    }
  }
};
