// GREYZONE server: serves the game files and runs the authoritative online match.
// Usage: node server.js [--port 8080] [--bots 4] [--max 16] [--name "My server"]
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const S = require('./docs/sim.js');
const H = require('./docs/host.js');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i > 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : (process.env[name.toUpperCase()] || def);
}
const PORT = +arg('port', 8080);
const BOTS = Math.max(0, Math.min(15, +arg('bots', 4)));
const MAX = Math.max(1, Math.min(32, +arg('max', 16)));
const NAME = String(arg('name', 'GREYZONE server')).slice(0, 32);
const TICK = 30;

const PUBLIC = path.join(__dirname, 'docs');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

const world = S.createWorld({ bots: BOTS });
const host = H.createHost(world, {
  max: MAX, name: NAME,
  onJoin: p => console.log(`+ ${p.name} joined (${host.humans()}/${MAX})`),
  onLeave: p => console.log(`- ${p ? p.name : '?'} left`)
});

const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/info') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ name: NAME, players: host.humans(), max: MAX, bots: BOTS }));
    return;
  }
  const file = path.normalize(path.join(PUBLIC, url === '/' ? 'index.html' : url));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server, maxPayload: 4096 });
wss.on('connection', ws => {
  const c = host.connect(s => { if (ws.readyState === 1) ws.send(s); }, () => ws.close());
  ws.on('message', raw => host.message(c, raw));
  ws.on('close', () => host.disconnect(c));
  ws.on('error', () => {});
});

setInterval(() => {
  if (!host.humans()) { world.events = []; return; }
  S.step(world, 1 / TICK);
  host.broadcast(world.events);
  world.events = [];
}, 1000 / TICK);

server.listen(PORT, () => {
  const nets = require('os').networkInterfaces();
  const ips = Object.values(nets).flat().filter(n => n && n.family === 'IPv4' && !n.internal).map(n => n.address);
  console.log(`${NAME} running. Bots: ${BOTS}, max players: ${MAX}`);
  console.log(`Play here:      http://localhost:${PORT}`);
  ips.forEach(ip => console.log(`Friends on LAN: http://${ip}:${PORT}`));
});
