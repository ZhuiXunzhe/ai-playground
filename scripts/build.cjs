const fs = require('node:fs'),
  path = require('node:path'),
  prettier = require('prettier'),
  qr = require('qrcode');
const root = path.resolve(__dirname, '..'),
  dest = path.join(root, 'docs');
const read = (n) => fs.readFileSync(path.join(root, n), 'utf8');
const library = JSON.parse(read('games.json')),
  base = 'https://zhuixunzhe.github.io/ai-playground/';
const pretty = (v, parser = 'babel', printWidth = 108) =>
  prettier.format(v, { parser, singleQuote: true, printWidth });
function put(name, s) {
  let file = path.join(dest, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, s);
}
function copy(source, file) {
  put(file, fs.readFileSync(path.join(root, source)));
}
async function assemble(id) {
  const load = (file) => read('games/' + id + '/' + file);
  const parts = (names) =>
    names
      .split(' ')
      .map((n) => load(n + '.js'))
      .join('\n');
  if (id === 'echo') {
    // 最优路径在构建时求解。关卡改动后若无解，直接中止发布。
    let html = load('page.html');
    const { levels, parse, solve } = require('./echo-rules.cjs')();
    const routes = levels.map((_, i) => {
      let q = solve(parse(i));
      if (!q) throw Error('影子搭档有不可解关卡 ' + (i + 1));
      return q;
    });
    for (const n of ['logic', 'art', 'game']) {
      let js = await pretty(
        load(n + '.js').replace(/\/\*ROUTES\*\/\s*\[\]/, JSON.stringify(routes)),
        'babel',
        110,
      );
      html = html.replace('/*' + n.toUpperCase() + '*/', () => js);
    }
    return html;
  }
  if (id === 'feast') {
    const js = await pretty(parts('art critters game views input'));
    return load('page.in').replace('/*JS*/', () => js);
  }
  if (!['race', 'cloud', 'sea'].includes(id)) return load('index.html');
  let html = load('template.html');
  if (id === 'cloud')
    return pretty(
      html
        .replace('/*STYLE*/', () => load('style.css'))
        .replace('/*DATA*/', () => parts('logic art music game')),
      'html',
      117,
    );
  if (id === 'sea') {
    let css = await prettier.format(
        load('style.css') + '\n' + load('library.css') + '\n' + load('piano.css'),
        {
          parser: 'css',
          printWidth: 100,
        },
      ),
      js = await pretty(parts('art creatures ui music piano-audio piano library main'));
    return html
      .replace('<html lang', '<html data-arcade lang')
      .replace('/*STYLE*/', () => css)
      .replace('/*GAME*/', () => js);
  }
  if (id === 'race') {
    let js = await pretty(
      '(function(){\n' + parts('base gpu vehicle scenery mobile ui input') + '\n})();',
      'babel',
      105,
    );
    return html.replace('/*GAME*/', () => js);
  }
}
function card(g, i) {
  return `<article class="${g.id}" style="--color:${g.color}">
 <a class="game" href="${g.id}/index.html" aria-label="开玩${g.title}">
 <div class="cover"><img src="assets/${g.id}.webp" alt="${g.cover}" width="1080" height="756"><b><i></i>${g.kind}</b></div>
 <div class="detail"><div><small>${g.en}</small><h2>${g.title}</h2><p>${g.short}</p></div><span class="go"><svg><use href="#play"/></svg>开玩</span></div></a>
 <button class="share" data-share="${i + 1}" aria-label="分享${g.title}"><svg><use href="#share"/></svg></button>
 </article>`;
}
(async () => {
  let ids = new Set(['home']);
  put('.nojekyll', '');
  for (let g of library) {
    if (!/^[a-z][a-z0-9-]*$/.test(g.id) || ids.has(g.id)) throw Error('目录名无效或重复 ' + g.id);
    if (!g.badge || !g.storage || !g.field || !g.goal) throw Error('缺少护照配置 ' + g.id);
    ids.add(g.id);
    put(g.id + '/index.html', await assemble(g.id));
    copy('games/' + g.id + '/cover.webp', 'assets/' + g.id + '.webp');
  }
  copy('games/sea/classic.html', 'sea/classic/index.html');
  copy('lobby/star.svg', 'assets/star.svg');
  put('arcade.css', await pretty(read('lobby/arcade.css'), 'css'));
  put(
    'index.html',
    read('lobby/index.html')
      .replace('{{COUNT}}', String(library.length))
      .replace('<!--CARDS-->', () => library.map(card).join('\n')),
  );
  put(
    'arcade.js',
    await pretty(
      read('lobby/arcade.js')
        .replace(/\/\*LIBRARY\*\/\s*\[\]/, () => JSON.stringify(library))
        .replace(/\/\*BASE\*\/\s*['"]['"]/, JSON.stringify(base)),
    ),
  );
  for (let id of ids) {
    let data = await qr.toBuffer(base + (id === 'home' ? '' : id + '/'), {
      scale: 13,
      margin: 4,
      errorCorrectionLevel: 'Q',
      color: { dark: '#141422' },
    });
    put('assets/' + id + '-qr.png', data);
  }
  console.log('已构建 ' + library.length + ' 款游戏与初代星海，入口位于 docs/index.html');
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
