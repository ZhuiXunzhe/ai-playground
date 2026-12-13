// 挑战仅传递赛事条件与百分秒成绩，比分在接收设备上计算。
let target = null;
function acceptChallenge(q) {
  if (
    !q ||
    !/^\d{4,8}$/.test(q.cs) ||
    Number(q.cs) < 2000 ||
    !/^([0-7])$/.test(q.car) ||
    !/^[01]$/.test(q.pro)
  )
    return;
  if (!/^[0-4]$/.test(q.map) || !/^[1-3]$/.test(q.laps) || !/^[012]$/.test(q.tt)) return;
  let v = {
    sunset: q.light === '1',
    track: +q.map,
    laps: +q.laps,
    trial: q.tt === '1',
    itemRace: q.tt === '2',
    time: Number(q.cs) / 100,
    car: Number(q.car),
    hard: q.pro === '1',
  };
  if (target && JSON.stringify(target) === JSON.stringify(v)) return;
  target = v;
  if (screen === 'garage') {
    choice = v.car;
    sunset = v.sunset;
    hard = v.hard;
    track = v.track;
    laps = v.laps;
    trial = v.trial;
    itemRace = v.itemRace;
    tour = false;
    course();
  }
}
function sameRace() {
  return (
    target &&
    !tour &&
    track === target.track &&
    trial === target.trial &&
    itemRace === target.itemRace &&
    laps === target.laps &&
    target.car === choice &&
    target.hard === hard
  );
}
function challengeInfo() {
  return {
    light: sunset ? '1' : '0',
    map: String(track),
    laps: String(laps),
    tt: trial ? '1' : itemRace ? '2' : '0',
    cs: String(floor(finishTime * 100 + 0.0001)),
    car: String(choice),
    pro: hard ? '1' : '0',
  };
}
function invite() {
  let info = { title: shareTitle() };
  if (screen === 'result') {
    let q = challengeInfo();
    info.query =
      'cs=' +
      q.cs +
      '&car=' +
      q.car +
      '&pro=' +
      q.pro +
      '&map=' +
      q.map +
      '&laps=' +
      q.laps +
      '&tt=' +
      q.tt +
      '&light=' +
      q.light;
  }
  return info;
}
async function exportRace(withTime) {
  const doc = document.documentElement.cloneNode(true);
  doc.removeAttribute('data-arcade');
  let overlay = doc.querySelector('#sendRace');
  if (overlay) overlay.remove();
  // 离线挑战仅带上游戏入口，清除运行中由浏览器附加的标签。
  for (let n of doc.querySelectorAll('script:not(#goal):not(#apex)')) n.remove();
  doc.querySelector('#goal').textContent = JSON.stringify(withTime ? challengeInfo() : null);
  const file = new File(
    ['<!doctype html>' + doc.outerHTML],
    withTime ? '夜弧疾驰-向你挑战.html' : '夜弧疾驰.html',
    { type: 'text/html' },
  );
  if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.maxTouchPoints) {
    try {
      await navigator.share({ files: [file], title: shareTitle() });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  notice(withTime ? '已生成可玩的挑战文件' : '请把下载的 HTML 文件发给朋友', 2);
}
function shareTitle() {
  return screen === 'result'
    ? '我在' + route.name + '跑出 ' + clock(finishTime) + '，来挑战这条夜弧！'
    : '夜弧疾驰 · 世界巡回挑战，来比一场！';
}
// 好友挑战只有白名单内的比赛参数，不上传昵称、设备信息或驾驶记录。
function onlineShare(withTime) {
  if (location.protocol === 'file:') return exportRace(withTime);
  if (document.getElementById('sendRace')) return;
  const link = new URL(location.pathname, location.origin);
  if (withTime) link.search = new URLSearchParams(challengeInfo()).toString();
  const overlay = document.createElement('div');
  overlay.id = 'sendRace';
  overlay.innerHTML =
    '<section><strong style="display:block;color:#53ffe9;font-size:20px"></strong><p></p><input readonly aria-label="分享链接" style="width:100%;box-sizing:border-box;border-radius:7px;font-size:16px;user-select:text;-webkit-user-select:text;background:#020b20;border:1px solid #44557e;color:#fff;padding:12px"><div style="display:flex;gap:9px;flex-wrap:wrap;margin-top:12px"></div></section>';
  let panel = overlay.querySelector('section'),
    msg = panel.querySelector('p'),
    field = panel.querySelector('input');
  panel.querySelector('strong').textContent = withTime
    ? '挑战  /  ' + route.name + '  ' + clock(finishTime)
    : '分享夜弧疾驰';
  msg.textContent = withTime
    ? '发给好友，用同一辆车、同一条赛道比时间。'
    : '把链接贴到微信聊天，好友点开就能玩。';
  field.value = link.href;
  field.onclick = () => field.select();
  function close() {
    document.removeEventListener('keydown', dismiss);
    overlay.remove();
  }
  function dismiss(e) {
    if (e.key === 'Escape') close();
  }
  function add(label, fn, main = false) {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText =
      'min-height:45px;border:0;border-radius:10px;flex:1 0 42%;padding:8px 13px;font-weight:bold;font-size:16px;' +
      (main ? 'background:#53ffe9;color:#07172c' : 'background:#283459;color:white');
    b.onclick = fn;
    panel.querySelector('div').append(b);
  }
  function manual() {
    field.focus();
    field.select();
    field.setSelectionRange(0, field.value.length);
    msg.textContent = '长按选中的链接，复制后发给朋友。';
  }
  add(
    '复制链接',
    async () => {
      try {
        await navigator.clipboard.writeText(link.href);
        msg.textContent = '链接已复制，粘贴到微信对话即可。';
      } catch (e) {
        manual();
      }
    },
    true,
  );
  if (navigator.share)
    add('系统分享', async () => {
      try {
        await navigator.share({ title: shareTitle(), url: link.href });
        close();
      } catch (e) {
        if (e.name !== 'AbortError') manual();
      }
    });
  add('保存离线版', () => exportRace(withTime));
  add('返回游戏', close);
  canvas.parentElement.append(overlay);
  // 触屏会把打开面板那一指的合成 click 发给下方的新按钮。只接受在面板内起手的点击或键盘激活。
  let engaged = false;
  overlay.addEventListener(
    'click',
    (e) => {
      if (!engaged && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
  overlay.onpointerdown = (e) => {
    engaged = true;
    if (e.target === overlay) close();
  };
  document.addEventListener('keydown', dismiss);
}

function share() {
  if (WX) {
    if (wx.shareAppMessage) wx.shareAppMessage(invite());
    else notice('请用右上角菜单分享');
    return;
  }
  if (screen === 'result') {
    draw();
    let a = document.createElement('a');
    a.download = '夜弧疾驰-' + route.name + '.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
    notice('已生成战报');
    return;
  }
  onlineShare(false);
}
function pause() {
  if (screen !== 'count' && screen !== 'race') return;
  pausedFrom = screen;
  screen = 'pause';
  releaseControls();
  motor();
  draw();
}
function act(id) {
  if (!id) return;
  if (id === 'pause') pause();
  if (id === 'previous' || id === 'forward')
    choice = mod(choice + (id === 'previous' ? -1 : 1), cars.length);
  if (id === 'lobby') location.href = '../index.html';
  if (id === 'resume') screen = pausedFrom;
  if (id === 'garage') {
    screen = 'garage';
    releaseControls();
    toastEnd = 0;
  }
  if (id === 'help') screen = 'help';
  if (id === 'sound') {
    quiet = !quiet;
    if (!quiet) unlock();
    if (noAudio) notice('当前设备使用静音模式');
    save();
  }
  if (id === 'mode') {
    if (trial) notice('计时赛单人挑战个人纪录');
    else hard = !hard;
  }
  if (id === 'auto') auto = !auto;
  if (id.startsWith('select')) choice = +id.slice(-1);
  if (id.startsWith('route')) {
    track = +id.slice(-1);
    course();
  }
  if (id === 'sky') sunset = !sunset;
  if (id.startsWith('raceMode')) {
    let n = +id.slice(-1);
    tour = n === 3;
    trial = n === 2;
    itemRace = n === 1;
  }
  if (id === 'paint') paintIndex = mod(paintIndex + 1, skins.length + 1);
  if (id === 'camera') cameraMode = mod(cameraMode + 1, 3);

  if (id === 'item') useItem();
  if (id === 'laps') {
    laps = (laps % 3) + 1;
    total = laps * distance;
  }
  if (id === 'touch') everTouch = !everTouch;
  if (id === 'next') {
    stage++;
    track = tourOrder[stage];
    course();
    start();
  }
  if (id === 'start' || id === 'retry') {
    if (tour && (id === 'start' || screen === 'result')) {
      standings = [0, 0, 0, 0, 0, 0];
      stage = 0;
      tourHistory = [];
      tourOrder = routes.map((_, i) => (track + i) % routes.length);
    }
    start();
  }
  if (id === 'share') share();
  if (id === 'invite') onlineShare(true);
  if (id === 'full') {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen)
      document.documentElement.requestFullscreen().catch(() => notice('当前环境不支持全屏'));
    else notice('请使用浏览器的全屏模式');
  }
  if (
    [
      'help',
      'select0',
      'select1',
      'select2',
      'start',
      'garage',
      'auto',
      'mode',
      'sound',
      'resume',
      'retry',
    ].includes(id)
  )
    tone(540, 840, 0.12, 0.048);
}
let turning = null;
const driveKeys = ['gas', 'brake', 'left', 'right', 'drift', 'nitro'];
function pointer(id, x, y, phase) {
  if (phase === 'up') {
    if (turning && turning.id === id) turning = null;
    delete fingers[id];
    return;
  }
  // 与画布绕左上角顺时针旋转的矩阵互逆，按手指编号独立处理，转向不打断漂移。
  const X = (sideways ? y - insetY : x - insetX) / U,
    Y = (sideways ? h - (x - insetX) : y - insetY) / U;
  const b = buttons.find((q) => X >= q.x && X <= q.x + q.a && Y >= q.y && Y <= q.y + q.b);
  if (screen === 'garage') {
    if (phase === 'down' && !b && (portrait ? Y < H - 740 : X < W * 0.61))
      turning = { id, x: X, angle: garageAngle };
    if (turning && turning.id === id && phase === 'move') {
      garageAngle = turning.angle - (X - turning.x) * 0.009;
      return;
    }
  }
  if (phase === 'move' && !fingers[id]) return;
  if (b && driveKeys.includes(b.id)) {
    if (b.id !== fingers[id] && (b.id === 'nitro' || b.id === 'gas')) taps.add(b.id);
    fingers[id] = b.id;
    return;
  }
  if (phase === 'down' && b) {
    act(b.id);
    draw();
  } else if (phase === 'move') fingers[id] = 'out';
}
if (WX) {
  if (wx.getLaunchOptionsSync) acceptChallenge(wx.getLaunchOptionsSync().query);
  if (wx.onShow) wx.onShow((e) => acceptChallenge(e && e.query));
  const touch = (phase) => (e) => {
    if (phase === 'down') unlock();
    for (let a of e.changedTouches)
      pointer(
        a.identifier,
        a.clientX === undefined ? a.pageX : a.clientX,
        a.clientY === undefined ? a.pageY : a.clientY,
        phase,
      );
  };
  wx.onTouchStart(touch('down'));
  wx.onTouchMove(touch('move'));
  wx.onTouchEnd(touch('up'));
  wx.onTouchCancel(touch('up'));
  wx.onHide(pause);
  if (wx.onWindowResize) wx.onWindowResize(resize);
  if (wx.showShareMenu) wx.showShareMenu({ withShareTicket: false });
  if (wx.onShareAppMessage) wx.onShareAppMessage(invite);
} else {
  acceptChallenge(JSON.parse(document.querySelector('#goal').textContent));
  if (location.search) acceptChallenge(Object.fromEntries(new URLSearchParams(location.search)));
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    unlock();
    if (e.pointerType !== 'mouse' && !everTouch) {
      everTouch = true;
      resize();
      draw();
    }
    canvas.setPointerCapture(e.pointerId);
    pointer(e.pointerId, e.clientX, e.clientY, 'down');
  });
  canvas.addEventListener('pointermove', (e) => pointer(e.pointerId, e.clientX, e.clientY, 'move'));
  for (let k of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(k, (e) => pointer(e.pointerId, 0, 0, 'up'));
  canvas.oncontextmenu = (e) => e.preventDefault();
  const actions = {
    ArrowUp: 'gas',
    KeyW: 'gas',
    ArrowDown: 'brake',
    KeyS: 'brake',
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    Space: 'drift',
    ShiftLeft: 'nitro',
    ShiftRight: 'nitro',
    KeyN: 'nitro',
  };
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.getElementById('sendRace')) return;
    let id = actions[e.code];
    if (id || ['Enter', 'Escape'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    unlock();
    if (screen === 'garage' && (id === 'left' || id === 'right')) {
      act('select' + mod(choice + (id === 'left' ? -1 : 1), cars.length));
      return;
    }
    if (id) keys[id] = true;
    if (e.code === 'KeyH') everTouch = !everTouch;
    if (e.code === 'KeyC') act('camera');
    if (e.code === 'KeyV') useItem();
    if (e.code === 'KeyM') act('sound');
    if (screen === 'garage' && e.code === 'KeyL') act('sky');
    if (screen === 'garage' && e.code === 'KeyT') act('route' + mod(track + 1, routes.length));
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (screen === 'pause') act('resume');
      else if (screen === 'help') act('garage');
      else pause();
    }
    if (e.code === 'Enter') {
      if (screen === 'garage') act('start');
      else if (screen === 'result') act(tour && stage < 4 ? 'next' : 'retry');
      else if (screen === 'pause') act('resume');
    }
    if (e.code === 'KeyR' && ['race', 'result', 'pause'].includes(screen)) act('retry');
  });
  addEventListener('keyup', (e) => {
    delete keys[actions[e.code]];
  });
  addEventListener('resize', resize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
}
// 固定步长使手机与桌面在不同帧率下采用同样的入弯和碰撞判定。
let lastStamp = 0,
  accumulator = 0;
function frame(ms) {
  ms = ms || Date.now();
  let delta = lastStamp ? clamp((ms - lastStamp) / 1000, 0, 0.12) : 0;
  lastStamp = ms;
  accumulator += delta;
  while (accumulator >= 1 / 120) {
    tick(1 / 120);
    accumulator -= 1 / 120;
  }
  motor();
  draw();
  requestAnimationFrame(frame);
}
course();
resize();
draw();
requestAnimationFrame(frame);
