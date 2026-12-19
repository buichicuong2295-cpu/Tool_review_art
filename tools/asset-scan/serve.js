// Máy chủ cục bộ cho tool review: node serve.js [cổng]
//  /                 -> giao diện (index.html)
//  /assets/<rel>     -> ảnh gốc trong thư mục nguyên liệu
//  /thumbs/<id>.webp -> thumbnail đã cache
//  /data/*.json      -> kết quả quét
//  /api/decisions    -> GET/POST lưu quyết định của reviewer (data/decisions.json)
//  /api/rescan       -> POST chạy lại scan.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const PORT = Number(process.argv[2]) || 5173;
const ROOT = process.env.ASSET_ROOT || 'E:/Nguyen_lieu_game';
const HERE = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.css': 'text/css' };
const DEC = path.join(HERE, 'data', 'decisions.json');

function safeJoin(base, rel) {
  const p = path.resolve(base, '.' + path.sep + decodeURIComponent(rel));
  return p.startsWith(path.resolve(base)) ? p : null;
}
function sendFile(res, p) {
  fs.stat(p, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
    fs.createReadStream(p).pipe(res);
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x'); const p = url.pathname;
  if (p === '/api/decisions') {
    if (req.method === 'POST') {
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 20e6) req.destroy(); });
      req.on('end', () => { try { JSON.parse(body); fs.writeFileSync(DEC, body); res.writeHead(200); res.end('ok'); } catch (e) { res.writeHead(400); res.end('bad json'); } });
    } else { res.writeHead(200, { 'Content-Type': MIME['.json'] }); res.end(fs.existsSync(DEC) ? fs.readFileSync(DEC) : '{}'); }
    return;
  }
  if (p === '/api/rescan' && req.method === 'POST') {
    const c = spawn(process.execPath, [path.join(HERE, 'scan.js'), ROOT], { cwd: HERE }); let out = '';
    c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d));
    c.on('close', (code) => { res.writeHead(code ? 500 : 200, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(out.split('\n').slice(-12).join('\n')); });
    return;
  }
  let f = null;
  if (p === '/' || p === '/index.html') f = path.join(HERE, 'index.html');
  else if (p.startsWith('/assets/')) f = safeJoin(ROOT, p.slice(8));
  else if (p.startsWith('/thumbs/')) f = safeJoin(path.join(HERE, 'cache', 'thumbs'), p.slice(8));
  else if (p.startsWith('/data/')) f = safeJoin(path.join(HERE, 'data'), p.slice(6));
  if (!f) { res.writeHead(404); return res.end('not found'); }
  sendFile(res, f);
}).listen(PORT, '127.0.0.1', () => console.log(`Tool review art: http://localhost:${PORT}`));
