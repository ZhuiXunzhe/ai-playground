const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path');
const root = path.resolve(__dirname, '../docs');
const types = {
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
};
function serve(port = 0) {
  const server = http.createServer((req, res) => {
    let target = new URL(req.url, 'http://localhost').pathname;
    if (target.endsWith('/')) target += 'index.html';
    const file = path.resolve(root, '.' + target),
      mime = types[path.extname(file)];
    if (!mime || !file.startsWith(root + path.sep)) {
      res.writeHead(404);
      res.end();
      return;
    }
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.setHeader('Content-Type', mime + (mime.startsWith('text/') ? '; charset=utf-8' : ''));
      res.end(data);
    });
  });
  return new Promise((ok, fail) => {
    server.on('error', fail);
    server.listen(port, '127.0.0.1', () => ok(server));
  });
}
module.exports = serve;
if (require.main === module)
  serve(Number(process.env.PORT || 8080)).then((s) =>
    console.log('本地游乐场 http://127.0.0.1:' + s.address().port + '/'),
  );
