const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.set('trust proxy', true);
app.use(express.static(__dirname));

app.get('/health', (_req, res) => res.json({ ok: true, online: players.size }));

const players = new Map();
const bannedIPs = new Map();   // ip -> { until, reason }
const strikeIPs = new Map();   // ip -> count
const recentChat = new Map();  // ip -> [timestamps]

const BAD_WORDS = [
  'sik', 'sikim', 'siki', 'siktir', 'got', 'göt', 'qehbe', 'qəhbə', 'fahise', 'fahişə',
  'amcik', 'amcıq', 'amq', 'petux', 'peysər', 'peyser', 'bic', 'biç', 'qandon', 'gandon',
  'cindir', 'cındır', 'oğraş', 'ogras', 'yarak', 'yarrak', 'orospu', 'pic', 'piç', 'bok',
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'pussy', 'slut', 'cunt', 'whore'
];

function censorProfanity(text) {
  let found = false;
  let out = String(text || '');
  for (const w of BAD_WORDS) {
    const esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${esc}\\w*\\b|${esc}`, 'giu');
    if (re.test(out)) {
      found = true;
      out = out.replace(re, (m) => '*'.repeat(Math.max(3, m.length)));
    }
  }
  return { text: out, found };
}

function getClientIP(socket) {
  const fwd = socket.handshake.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) return fwd.split(',')[0].trim();
  return socket.handshake.address || socket.id;
}

io.on('connection', (socket) => {
  const ip = getClientIP(socket);
  const banInfo = bannedIPs.get(ip);
  if (banInfo && banInfo.until > Date.now()) {
    socket.emit('banned', banInfo);
    socket.disconnect(true);
    return;
  } else if (banInfo) {
    bannedIPs.delete(ip);
  }

  socket.emit('snapshot', Array.from(players.values()));
  io.emit('onlineCount', Math.max(1, players.size + 1));

  socket.on('state', (data) => {
    if (!data) return;
    const p = {
      id: socket.id,
      name: String(data.name || 'Azarkeş').slice(0, 18),
      x: Number(data.x) || 0,
      y: Number(data.y) || 0,
      z: Number(data.z) || 0,
      yaw: Number(data.yaw) || 0,
      kitStyle: String(data.kitStyle || 'striped').slice(0, 12),
      skinIdx: Number(data.skinIdx) || 0,
      gender: data.gender === 'f' ? 'f' : 'm',
      holdingFlare: Boolean(data.holdingFlare),
      holdingScarf: Boolean(data.holdingScarf),
      holdingFlag: Boolean(data.holdingFlag),
      flagType: String(data.flagType || 'neftci_h').slice(0, 12)
    };
    players.set(socket.id, p);
    socket.broadcast.emit('state', p);
  });

  socket.on('chat', (data) => {
    if (!data) return;
    const raw = String(data.text || '').trim().slice(0, 100);
    if (!raw) return;

    const now = Date.now();
    const hist = (recentChat.get(ip) || []).filter((ts) => now - ts < 4500);
    hist.push(now);
    recentChat.set(ip, hist);

    const isSpam = hist.length >= 5;
    const filtered = censorProfanity(raw);
    const name = String(data.name || 'Azarkeş').slice(0, 18);

    io.emit('chat', { id: socket.id, name, text: filtered.text });

    if (filtered.found || isSpam) {
      const strikes = (strikeIPs.get(ip) || 0) + 1;
      strikeIPs.set(ip, strikes);
      if (isSpam) recentChat.set(ip, []);

      if (strikes >= 3) {
        const info = {
          until: Date.now() + 24 * 60 * 60 * 1000,
          reason: 'Server: Çatda çoxsaylı söyüş və ya spam davranışa görə 24 saatlıq BAN.'
        };
        bannedIPs.set(ip, info);
        strikeIPs.delete(ip);
        socket.emit('banned', info);
        socket.disconnect(true);
      } else {
        socket.emit('jail', { seconds: 60, strikes });
      }
    }
  });

  socket.on('flare', (data) => socket.broadcast.emit('flare', { id: socket.id, ...data }));
  socket.on('confetti', (data) => socket.broadcast.emit('confetti', { id: socket.id, ...data }));
  socket.on('chant', (data) => socket.broadcast.emit('chant', { id: socket.id, key: String(data?.key || 'c1') }));

  socket.on('disconnect', () => {
    players.delete(socket.id);
    socket.broadcast.emit('leave', { id: socket.id });
    io.emit('onlineCount', Math.max(1, players.size));
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`forzaneftchi.app online server running on port ${PORT}`));
