const fs = require('node:fs'),
  path = require('node:path'),
  { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const tests =
  process.argv.length > 2 ? process.argv.slice(2) : ['lobby', 'sea', 'echo', 'feast', 'cloud', 'race'];
for (const id of tests) {
  if (!/^[a-z]+$/.test(id)) throw Error('测试名称无效');
  let cwd = path.join(root, 'test-results', id);
  fs.mkdirSync(cwd, { recursive: true });
  // 将输出与发布目录隔离，测试只运行完整构建后的单文件。
  if (id !== 'lobby')
    fs.copyFileSync(path.join(root, 'docs', id, 'index.html'), path.join(cwd, 'index.html'));
  const r = spawnSync(process.execPath, [path.resolve(__dirname, 'flows', id + '.cjs')], {
    cwd,
    stdio: 'inherit',
  });
  if (r.error) throw r.error;
  if (r.status !== 0) throw Error('测试失败 ' + id);
}
