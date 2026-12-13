// 只从仓库中的固定规则文件加载求解器，与浏览器使用的移动规则保持一致。
const fs = require('node:fs');
const path = require('node:path');
module.exports = () =>
  new Function(
    fs.readFileSync(path.resolve(__dirname, '../games/echo/logic.js'), 'utf8') +
      '\nreturn {levels,parse,solve,fresh,step,won}',
  )();
