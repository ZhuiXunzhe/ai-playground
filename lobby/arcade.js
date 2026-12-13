const pick = (s) => document.querySelector(s);
const lobby = pick('dialog');
const library = /*LIBRARY*/ [];
const games = [['AI 游乐场', 'home', ''], ...library.map((g) => [g.title, g.id, g.id + '/'])];
const address = pick('#link');
const statusLine = pick('#info');
const shareNative = pick('.send');
// 二维码指向正式站点，即使从离线副本打开也不会分享设备本地路径。
const base = /*BASE*/ '';
for (const button of document.querySelectorAll('[data-share]')) {
  button.onclick = () => {
    const [name, code, path] = games[button.dataset.share];
    pick('#dialogTitle').textContent = name;
    pick('#code').src = 'assets/' + code + '-qr.png';
    address.value = base + path;
    shareNative.hidden = !navigator.share;
    statusLine.textContent = '';
    lobby.showModal();
  };
}
pick('.close').onclick = () => lobby.close();
lobby.addEventListener('click', (e) => {
  if (e.target === lobby && !inDialog(lobby, e)) lobby.close();
});
function selectLink() {
  address.focus();
  address.select();
  address.setSelectionRange(0, address.value.length);
}
address.onclick = selectLink;
pick('.copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(address.value);
    statusLine.textContent = '已复制，粘贴到微信就能分享。';
  } catch {
    selectLink();
    statusLine.textContent = '请长按复制选中的网址。';
  }
};
shareNative.onclick = async () => {
  try {
    await navigator.share({ title: pick('#dialogTitle').textContent, url: address.value });
  } catch (error) {
    if (error.name !== 'AbortError') statusLine.textContent = '请复制链接分享。';
  }
};
const pass = pick('#book'),
  missionBox = pick('#missions');
const states = [];
function inDialog(el, e) {
  const box = el.getBoundingClientRect();
  return e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
}
function statusFor(game) {
  try {
    const data = JSON.parse(localStorage.getItem(game.storage) || '{}'),
      field = data[game.field];
    if (game.id === 'feast') return Number(data.visits) > 0 && Number(field) > 0;
    return (
      Object.values(field || {}).some((n) => n > 0) ||
      (game.id === 'sea' && (data.daily > 0 || Object.values(data.performances || {}).some((n) => n > 0)))
    );
  } catch {
    return false;
  }
}
function updatePass() {
  let total = 0;
  pick('#medals').replaceChildren();
  missionBox.replaceChildren();
  for (const [i, game] of library.entries()) {
    let done = (states[i] = !!statusFor(game));
    if (done) total++;
    let mark =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      game.badge +
      '"/></svg>';
    let stamp = document.createElement('i');
    stamp.innerHTML = mark;
    stamp.style.setProperty('--c', game.color);
    if (done) stamp.classList.add('stamped');
    pick('#medals').append(stamp);
    let item = document.createElement('a');
    item.href = game.id + '/index.html';
    let badge = stamp.cloneNode(true);
    badge.classList.add('seal');
    item.append(badge);
    item.insertAdjacentHTML(
      'beforeend',
      '<div><strong>' +
        game.title +
        '</strong><span>' +
        game.goal +
        '</span></div><b>' +
        (done ? '已盖章 ✓' : '去玩 ›') +
        '</b>',
    );
    missionBox.append(item);
  }
  const all = total === library.length;
  pick('#total').textContent = total + ' / ' + library.length;
  pick('#status').textContent = all
    ? '集齐啦！领取你的纪念卡'
    : total
      ? '还差 ' + (library.length - total) + ' 枚就集齐了'
      : '每款游戏，藏着一枚印章';
  pick('#passport').textContent = all ? '领纪念卡　↗' : '查看任务　↗';
  pick('#private').textContent =
    location.protocol === 'file:'
      ? '离线文件可能无法共享进度，建议在正式网址集章。'
      : '印章只存在当前浏览器，集齐后可保存纪念卡。';
  pick('#souvenir').hidden = !all;
}
pick('#passport').onclick = () => {
  updatePass();
  pick('#award').replaceChildren();
  pass.showModal();
};
pick('#book .close').onclick = () => pass.close();
pass.onclick = (e) => {
  if (e.target === pass && !inDialog(pass, e)) pass.close();
};
pick('#surprise').onclick = () => {
  let bag = library.filter((g, i) => !states[i]);
  if (!bag.length) bag = library;
  location.href = bag[Math.floor(Math.random() * bag.length)].id + '/index.html';
};
// 纪念卡由浏览器现场绘制，卡面只放通关标记和公开网址。
pick('#souvenir').onclick = async () => {
  let award = pick('#award');
  try {
    const files = await Promise.all(
      ['assets/home-qr.png', ...library.map((g) => 'assets/' + g.id + '.webp')].map(async (src) => {
        let img = new Image();
        img.src = src;
        await img.decode();
        return img;
      }),
    );
    const canvas = document.createElement('canvas'),
      c = canvas.getContext('2d');
    canvas.width = 900;
    // 按游戏数量预留纪念卡的行高，避免新增游戏后覆盖二维码。
    const bottom = library.length * 121;
    canvas.height = 555 + bottom;
    const ink = '#1b1b28';
    function box(x, y, w, h, r, col) {
      c.fillStyle = col;
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fill();
      c.lineWidth = 5;
      c.strokeStyle = ink;
      c.stroke();
    }
    function text(s, x, y, size) {
      c.fillStyle = ink;
      c.font = '900 ' + size + 'px system-ui,sans-serif';
      c.fillText(s, x, y);
    }
    c.fillStyle = '#f9f7ea';
    c.fillRect(0, 0, 900, 1160);
    box(35, 35, 830, canvas.height - 70, 52, '#e4fa83');
    text('AI 游乐场   /   PLAY PASS', 83, 116, 34);
    text('集齐 ' + library.length + ' 枚印章！', 79, 220, 76);
    for (let [i, g] of library.entries()) {
      let y = 267 + i * 121;
      box(81, y, 736, 105, 22, g.color);
      c.save();
      c.clip();
      c.drawImage(files[i + 1], 80, y, 152, 105);
      c.restore();
      text(g.title, 267, y + 68, 40);
      text('已达成 ✓', 625, y + 65, 30);
    }
    c.drawImage(files[0], 627, bottom + 275, 189, 189);
    text('下一局，换你来！', 83, bottom + 360, 45);
    text('扫码一起玩  ↗', 88, bottom + 425, 31);
    const img = new Image();
    img.src = canvas.toDataURL('image/png');
    img.alt = '游乐护照纪念卡';
    award.replaceChildren(img);
    let a = document.createElement('a');
    a.href = img.src;
    a.download = 'AI游乐场-游乐护照.png';
    a.click();
    img.scrollIntoView({ block: 'center' });
  } catch {
    award.textContent = '当前浏览器无法导出图片。可以截屏收藏这本护照。';
  }
};
addEventListener('pageshow', updatePass);
addEventListener('storage', updatePass);
updatePass();
