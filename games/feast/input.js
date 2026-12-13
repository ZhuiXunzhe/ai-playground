let keySig = '',
  selected = 0;
function placeButtons() {
  let sig = buttons.map((v) => v.id + v.x + v.y).join('|');
  if (keySig === sig) {
    let serve = keys.querySelector('[data-id="serve"]');
    if (serve) {
      let title = buttons.find((b) => b.id === 'serve').label;
      if (serve.getAttribute('aria-label') !== title) serve.setAttribute('aria-label', title);
    }
    return;
  }
  keySig = sig;
  keys.replaceChildren();
  for (let q of buttons) {
    let b = document.createElement('button');
    b.dataset.id = q.id;
    b.ariaLabel = q.label;
    b.setAttribute('aria-label', q.label);
    b.style.cssText =
      'left:' +
      (q.x + left) * scale +
      'px;top:' +
      (q.y + topPad) * scale +
      'px;width:' +
      q.w * scale +
      'px;height:' +
      q.h * scale +
      'px';
    b.addEventListener('click', (e) => {
      e.preventDefault();
      act(q.id);
    });
    keys.appendChild(b);
  }
}
function hidePopup() {
  overlay.hidden = true;
  pop.replaceChildren();
  paused = false;
  keys.inert = false;
  lastFrame = performance.now();
}
function popup(title, html) {
  paused = true;
  keys.inert = true;
  overlay.hidden = false;
  pop.innerHTML = '<h2 id="popTitle">' + title + '</h2>' + html;
  pop.classList.toggle('dressing', Boolean(pop.querySelector('#wardrobe')));
  pop.scrollTop = 0;
  pop.focus();
}
function btn(id, text, hot = false) {
  return '<button data-do="' + id + '" class="' + (hot ? 'hot' : '') + '">' + text + '</button>';
}
function cardPhoto(kind, n) {
  let old = c,
    can = document.createElement('canvas');
  can.width = 200;
  can.height = 200;
  c = can.getContext('2d');
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (kind === 'lamp') {
    let { dark, main } = stalls[n];
    box(0, 0, 200, 200, 0, grad(0, 200, dark, main));
    ornament(n, 100, 89, 2.15, 1, 0);
  } else if (kind === 'face') face(n, 100, 119, 81, 'base', 0, 0.2);
  else food(n, 100, 100, 92, -0.1);
  c = old;
  return can.toDataURL();
}
function instructions(starting = false) {
  if (!foodPics.length) foodPics = treats.map((_, i) => cardPhoto('food', i));
  let demo = paint
    .map(
      (_, i) =>
        '<div>' +
        foodPics
          .slice(i * 2, i * 2 + 2)
          .map((v) => '<img alt="" src="' + v + '">')
          .join('') +
        '<br>' +
        tastes[i] +
        '</div>',
    )
    .join('');
  popup(
    starting ? '第一晚的出摊指南' : '星灯夜市 · 营业指南',
    '<p>看客人的订单，<b>从左到右</b>点食材串起来，按出餐。标着「倒着串」时，从右往左点。</p><div class="legend">' +
      demo +
      '</div><p>问号是隐藏口味。爱心要香甜，冒火要麻辣，打颤要冰爽。选同类任意一种都对。第 6 单起先猜表情，等 4 秒会出现提示。</p><p>食材齐了就能送。星星进入金区再出餐，额外赚 80 分。连续答对还有连单小费。</p><p>每晚 12 单，超时或串错扣一颗心。练习不限时。出餐赚星币，首次收摊送锦鲤花灯。</p><p>电脑按 1–6 选菜，空格出餐，Z 撤销，Esc 暂停。</p>' +
      btn('close', '返回') +
      (starting ? btn('begin', '开摊！', true) : ''),
  );
}
let lamps = [];
function wardrobe() {
  if (!lamps.length) lamps = stalls.map((_, i) => cardPhoto('lamp', i));
  const entries = stalls
    .map(({ name, need, motif }, i) => {
      let locked = need > saved.stars,
        active = i === saved.stall;
      let action = locked ? '差 ' + (need - saved.stars) + ' 币' : active ? '已换上' : '换上';
      return (
        '<button data-do="wear' +
        i +
        '" class="' +
        (active ? 'on' : '') +
        '" ' +
        (locked ? 'disabled' : '') +
        '><img alt="" src="' +
        lamps[i] +
        '"><span>' +
        name +
        '<small>' +
        motif +
        ' · ' +
        (need ? need + ' 星币' : '初始') +
        '</small></span><strong>' +
        action +
        '</strong></button>'
      );
    })
    .join('');
  popup(
    '我的摊位 · ' + saved.stars + ' 星币',
    '<p>' +
      (saved.gift ? '累计星币解锁新装，换装不扣币。' : '首次收摊额外送 3 星币，解锁锦鲤花灯。') +
      '</p><div id="wardrobe">' +
      entries +
      '</div><p>每单 1 星币。挑战中，金心再加 1，每连对 3 单再加 2。收摊自动入账，新装只改变外观。</p>' +
      btn('close', '返回', true),
  );
}
function wear(id) {
  if (!stalls[id] || stalls[id].need > saved.stars) return;
  saved.stall = id;
  save();
  hidePopup();
  twinkle();
  let x = wide && page === 'result' ? 642 : 210;
  puff(x, H * 0.43, stalls[id].light, 27, 1.5);
}
function book() {
  if (!archivePics.length) archivePics = guests.map((_, i) => cardPhoto('face', i));
  selected = saved.seen[0] ?? 0;
  popup(
    '食客手帐　' + saved.seen.length + ' / 9',
    '<div id="book">' +
      guests
        .map(
          ([name], i) =>
            '<button data-do="guest' +
            i +
            '"><img alt="" class="' +
            (saved.seen.includes(i) ? '' : 'dim') +
            '" src="' +
            archivePics[i] +
            '"><span>' +
            (saved.seen.includes(i) ? name : '? ? ?') +
            '</span></button>',
        )
        .join('') +
      '</div><div id="note"></div>' +
      btn('close', '合上手帐', true),
  );
  showGuest(selected);
}
function showGuest(i) {
  let g = guests[i];
  [...pop.querySelectorAll('#book button')].forEach((v, j) => v.classList.toggle('on', j === i));
  $('#note').innerHTML = saved.seen.includes(i)
    ? '<b>' + g[3] + '</b><br>' + g[4]
    : i === 8
      ? '午夜的压轴食客，出现在第 12 单。'
      : '给这位客人串对一份小吃，就能解锁它的故事。';
}
function pause() {
  if (paused || page !== 'play') return;
  popup(
    '摊主小憩',
    '<p>第 ' +
      (state.i + 1) +
      ' / 12 单　·　' +
      (state.practice ? '练习模式' : '营业中') +
      '</p><p>本局已赚 ' +
      state.earnings +
      ' 星币，收摊时入账。<br>中途退出或重开不保留本局星币。</p>' +
      btn('close', '继续营业', true) +
      btn('restart', '重新开摊') +
      btn('mute', saved.quiet ? '开启声音' : '关闭声音') +
      '<p>' +
      btn('quit', '回首页') +
      '</p>',
  );
}
function share() {
  let target = page === 'result' && !state.practice ? state.points : challenge?.goal;
  popup(
    '邀请好友来开摊',
    '<p>' +
      (target
        ? '我在怪兽夜市拿到 ' + target + ' 分，能超过我吗？'
        : '和朋友抽同一组订单，看看谁的手更快。') +
      '</p><input aria-label="挑战链接" readonly><p id="status">链接只含局号和目标分数。无需登录，分开挑战。</p>' +
      btn('copy', '复制挑战链接', true) +
      (navigator.share ? btn('native', '系统分享') : '') +
      btn('close', '返回'),
  );
  pop.querySelector('input').value = shareURL();
  pop.querySelector('input').onclick = (e) => e.target.select();
}
async function send(native) {
  let field = pop.querySelector('input'),
    status = $('#status');
  try {
    if (native) await navigator.share({ title: '怪兽夜市 · 同局挑战', url: field.value });
    else {
      await navigator.clipboard.writeText(field.value);
      status.textContent = '挑战链接已复制，可以发给朋友了。';
    }
  } catch (e) {
    if (e.name === 'AbortError') return;
    field.focus();
    field.select();
    field.setSelectionRange(0, field.value.length);
    status.textContent = '长按选中的链接，复制后发给朋友。';
  }
}
function mute() {
  saved.quiet = !saved.quiet;
  save();
  wake();
  tone(640);
  keySig = '';
}
function goHome() {
  hidePopup();
  state = null;
  page = 'home';
  buttons = [];
  sparks = [];
}
function act(id) {
  if (paused) return;
  wake();
  pressed = id;
  holdUntil = clock + 0.115;
  if (id === 'sound') {
    mute();
    return;
  }
  if (id === 'pause') {
    pause();
    return;
  }
  if (state?.react && page === 'play') return;
  if (/^f[0-5]$/.test(id)) return selectFood(+id[1]);
  if (id === 'undo') return undo();
  if (id === 'serve') return submit();
  tone(530, 0.044, 0.105);
  if (id === 'lobby') location.href = '../index.html';
  if (id === 'home') goHome();
  if (id === 'help') instructions();
  if (id === 'daily') {
    challenge = null;
    try {
      history.replaceState(null, '', location.href.split('#')[0]);
    } catch {
      location.hash = '';
    }
    return;
  }
  if (id === 'share') share();
  if (id === 'book') book();
  if (id === 'stall') wardrobe();
  if (id === 'again') start(state.practice, state.seed);
  if (id === 'rush' || id === 'practice') {
    opening = id;
    if (!saved.tip) instructions(true);
    else start(id === 'practice');
  }
}
pop.addEventListener('click', (e) => {
  let b = e.target.closest('button');
  if (!b) return;
  let id = b.dataset.do;
  wake();
  tone(490, 0.035, 0.09);
  if (id === 'close') hidePopup();
  if (id === 'begin') {
    saved.tip = true;
    save();
    start(opening === 'practice');
  }
  if (id === 'restart') start(state.practice, state.seed);
  if (id === 'quit') goHome();
  if (id === 'mute') {
    mute();
    b.textContent = saved.quiet ? '开启声音' : '关闭声音';
  }
  if (id === 'native' || id === 'copy') send(id === 'native');
  if (id.startsWith('wear')) wear(+id.slice(4));
  if (id.startsWith('guest')) showGuest(+id.slice(-1));
});
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (paused) {
    if (e.key === 'Escape') hidePopup();
    return;
  }
  if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
    pause();
    return;
  }
  if (
    (e.code === 'Space' || e.code === 'Enter') &&
    page !== 'play' &&
    e.target.tagName === 'BUTTON' &&
    e.target.matches(':focus-visible')
  )
    return;
  if (page === 'play') {
    let k = e.key.toLowerCase();
    if (/^[1-6]$/.test(k)) act('f' + (Number(k) - 1));
    if (k === 'z' || e.key === 'Backspace') {
      e.preventDefault();
      act('undo');
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      act('serve');
    }
  } else if (e.code === 'Enter') {
    e.preventDefault();
    act(page === 'result' ? 'again' : 'rush');
  }
});
addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
addEventListener('blur', pause);
addEventListener('resize', resize);
function frame(ms) {
  let dt = lastFrame ? clamp((ms - lastFrame) * 0.001, 0, 0.2) : 0;
  lastFrame = ms;
  if (!paused && !document.hidden) {
    clock += dt;
    update(dt);
    render(dt);
  }
  requestAnimationFrame(frame);
}
resize();
requestAnimationFrame(frame);
