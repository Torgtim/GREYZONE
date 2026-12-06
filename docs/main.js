// GREYZONE - app: menus, equipment, servers, settings, game loop, networking and HUD.
(function () {
  'use strict';
  const D = window.GDATA, S = window.GSIM, G = window.GREN, I = window.GIN, GH = window.GHOST;
  // In-browser hosting uses WebRTC through PeerJS (loaded only when needed).
  const PEER_SRC = window.GZ_PEER_SRC || 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
  const PEER_PREFIX = 'greyzone-v1-';
  const PEER_OPTS = window.GZ_PEER_OPTS || {};
  const HOST_MAX = 7;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const settings = I.loadSettings();
  const save = () => I.saveSettings(settings);
  const canvas = $('#game'), ctx = canvas.getContext('2d');
  I.Input.init(canvas, settings);

  // ======================= screens =======================
  let settingsReturn = 'home';
  function show(id) {
    $$('.screen').forEach(s => s.classList.toggle('on', s.id === id));
    if (id === 'home') renderHomeLoadout();
    if (id === 'equip') renderEquip();
    if (id === 'servers') renderServers();
    if (id === 'settings') renderSettings();
    if (id === 'play') $('#botCount').textContent = settings.bots;
    if (id === 'servers') $('#hostBots').textContent = settings.bots;
  }
  $$('[data-go]').forEach(b => b.addEventListener('click', () => { if (b.dataset.go === 'settings') settingsReturn = 'home'; show(b.dataset.go); }));
  $('#name').value = settings.name;
  $('#name').addEventListener('input', e => { settings.name = e.target.value.replace(/[^\w\- .]/g, '').slice(0, 16) || 'Player'; save(); });

  function miniIcon(id, w, h) { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; G.drawIcon(c.getContext('2d'), id, 0, 0, w * 2, h * 2); return c; }
  function renderHomeLoadout() { const el = $('#homeLoadout'); el.innerHTML = ''; settings.loadout.forEach(id => el.appendChild(miniIcon(id, 64, 40))); }

  // ======================= offline setup =======================
  $$('[data-step]').forEach(b => b.addEventListener('click', () => { settings.bots = Math.max(0, Math.min(15, settings.bots + +b.dataset.step)); $('#botCount').textContent = settings.bots; save(); }));
  $('#startOffline').addEventListener('click', () => startOffline(settings.bots));
  $$('[data-hstep]').forEach(b => b.addEventListener('click', () => { settings.bots = Math.max(0, Math.min(15, settings.bots + +b.dataset.hstep)); $('#hostBots').textContent = settings.bots; save(); }));

  // ======================= equipment =======================
  let equipTab = 'guns', selItem = null;
  const tabItems = { guns: D.GUNS, melee: D.MELEE, heals: D.HEALS, abilities: D.ABILITIES };
  $$('#equipTabs button').forEach(b => b.addEventListener('click', () => { equipTab = b.dataset.tab; $$('#equipTabs button').forEach(x => x.classList.toggle('on', x === b)); renderGrid(); }));

  function renderEquip() { renderSlots(); renderGrid(); renderDetail(); }
  function renderSlots() {
    const bar = $('#slotBar'); bar.innerHTML = '';
    for (let i = 0; i < D.MAX_SLOTS; i++) {
      const id = settings.loadout[i], el = document.createElement('div');
      el.className = 'slot' + (id ? '' : ' empty');
      el.innerHTML = `<span class="n">${i + 1}</span>` + (id ? '<span class="x">×</span>' : '');
      if (id) { el.appendChild(miniIcon(id, 104, 70)); el.title = D.ITEMS[id].name; el.addEventListener('click', () => { settings.loadout.splice(i, 1); save(); selItem = id; renderEquip(); }); }
      bar.appendChild(el);
    }
  }
  function renderGrid() {
    const g = $('#itemGrid'); g.innerHTML = '';
    for (const it of tabItems[equipTab]) {
      const card = document.createElement('div'), idx = settings.loadout.indexOf(it.id);
      card.className = 'card' + (idx >= 0 ? ' eq' : '') + (selItem === it.id ? ' sel' : '');
      if (idx >= 0) card.dataset.slot = idx + 1;
      const c = document.createElement('canvas'); c.width = 280; c.height = 128;
      G.drawIcon(c.getContext('2d'), it.id, 0, 0, 280, 128, { fill: 0.94 });
      card.appendChild(c);
      card.insertAdjacentHTML('beforeend', `<div class="nm">${it.name}</div><div class="cl">${it.cls || (it.cat === 'heal' ? 'Heal' : 'Ability')}</div>`);
      card.addEventListener('click', () => { selItem = it.id; renderGrid(); renderDetail(); });
      card.addEventListener('dblclick', () => toggleEquip(it.id));
      g.appendChild(card);
    }
  }
  function statRow(label, value, frac) { return `<div class="stat"><span>${label}</span><b>${value}</b></div>` + (frac !== undefined ? `<div class="bar"><i style="width:${Math.round(Math.max(0.03, Math.min(1, frac)) * 100)}%"></i></div>` : ''); }
  function renderDetail() {
    const el = $('#detail');
    const it = D.ITEMS[selItem];
    if (!it) { el.innerHTML = '<p>Select an item to see its stats. Double-click (or press Equip) to add it to your loadout.</p>'; return; }
    let h = `<canvas width="560" height="260"></canvas><div class="title">${it.name}</div><div class="cl">${it.cls || (it.cat === 'heal' ? 'Heal' : 'Ability')}</div>`;
    if (it.cat === 'gun') {
      h += statRow('Caliber', it.caliber);
      h += statRow('Damage', it.pellets > 1 ? `${it.dmg} × ${it.pellets}` : it.dmg, it.dmg * it.pellets / 100);
      h += statRow('Fire rate', it.rpm + ' rpm', it.rpm / 950);
      h += statRow('Magazine', it.mag, it.mag / 100);
      h += statRow('Reload', it.reload + ' s', 1 - it.reload / 5.5);
      h += statRow('Range', it.range, it.range / 1600);
      h += statRow('Move speed', Math.round(it.speed * 100) + '%', it.speed);
    } else if (it.cat === 'melee') {
      h += statRow('Damage', it.dmg, it.dmg / 70);
      h += statRow('Swing time', it.swing + ' s', 1 - it.swing / 1.1);
      h += statRow('Reach', it.range, it.range / 125);
      h += statRow('Arc', Math.round(it.arc * 180 / Math.PI) + '°', it.arc / 2.4);
      h += statRow('Knockback', it.knock, it.knock / 420);
      h += statRow('Move speed', Math.round(it.speed * 100) + '%', it.speed);
    } else if (it.cat === 'heal') {
      h += statRow('Heals', it.amount + ' HP', it.amount / 100);
      h += statRow('Use time', it.time + ' s', 1 - it.time / 8);
      h += statRow('Uses per life', it.uses, it.uses / 4);
      if (it.note) h += `<p>${it.note}</p>`;
    } else {
      h += statRow('Cooldown', it.cd + ' s', 1 - it.cd / 35);
      h += `<p>${it.desc}</p>`;
    }
    const on = settings.loadout.includes(it.id);
    h += `<button class="${on ? '' : 'primary'}" id="eqBtn">${on ? 'Remove' : 'Equip'}</button>`;
    el.innerHTML = h;
    const c = el.querySelector('canvas'); G.drawIcon(c.getContext('2d'), it.id, 0, 0, 560, 260, { fill: 0.9 });
    $('#eqBtn').addEventListener('click', () => toggleEquip(it.id));
  }
  function toggleEquip(id) {
    const i = settings.loadout.indexOf(id);
    if (i >= 0) settings.loadout.splice(i, 1);
    else if (settings.loadout.length >= D.MAX_SLOTS) { flashMsg('Max 5 things. Remove something first.'); return; }
    else settings.loadout.push(id);
    save(); selItem = id; renderEquip();
    flashMsg(`${settings.loadout.length}/5 equipped`);
  }
  function flashMsg(t) { const m = $('#equipMsg'); m.textContent = t; m.style.color = '#fff'; clearTimeout(flashMsg.t); flashMsg.t = setTimeout(() => (m.style.color = ''), 900); }

  // ======================= settings =======================
  $$('#setTabs button').forEach(b => b.addEventListener('click', () => { $$('#setTabs button').forEach(x => x.classList.toggle('on', x === b)); $('#stab-keys').classList.toggle('hidden', b.dataset.stab !== 'keys'); $('#stab-mobile').classList.toggle('hidden', b.dataset.stab !== 'mobile'); }));
  $('#settingsBack').addEventListener('click', () => show(settingsReturn));
  function renderSettings() {
    const list = $('#bindList'); list.innerHTML = '';
    for (const a of I.ACTIONS) {
      const row = document.createElement('div'); row.className = 'item';
      row.innerHTML = `<span class="grow">${a.name}</span>`;
      for (let k = 0; k < 2; k++) {
        const code = settings.binds[a.id][k] || '';
        const b = document.createElement('button'); b.className = 'bind' + (code ? '' : ' empty'); b.textContent = I.keyName(code);
        b.addEventListener('click', e => { e.stopPropagation(); captureBind(a, k); });
        row.appendChild(b);
      }
      const x = document.createElement('button'); x.textContent = '×'; x.title = 'Clear';
      x.addEventListener('click', () => { settings.binds[a.id] = ['', '']; save(); renderSettings(); });
      row.appendChild(x);
      list.appendChild(row);
    }
    $('#touchMode').value = settings.touch; $('#autoFire').value = settings.autoFire ? '1' : '0'; $('#opacity').value = settings.opacity;
  }
  function captureBind(a, k) {
    $('#capture').classList.remove('hidden'); $('#captureFor').textContent = a.name + (k ? ' (secondary)' : '');
    setTimeout(() => {
      I.Input.capture = code => { settings.binds[a.id][k] = code; save(); $('#capture').classList.add('hidden'); renderSettings(); };
    }, 120);
  }
  $('#captureCancel').addEventListener('click', () => { I.Input.capture = null; $('#capture').classList.add('hidden'); });
  $('#resetBinds').addEventListener('click', () => { settings.binds = I.clone(I.DEFAULT_BINDS); save(); renderSettings(); });
  $('#touchMode').addEventListener('change', e => { settings.touch = e.target.value; save(); });
  $('#autoFire').addEventListener('change', e => { settings.autoFire = e.target.value === '1'; save(); });
  $('#opacity').addEventListener('input', e => { settings.opacity = +e.target.value; save(); });
  $('#resetLayout').addEventListener('click', () => { settings.layout = I.clone(I.DEFAULT_LAYOUT); save(); });

  // ---- layout editor ----
  const actSel = $('#edAction');
  I.ACTIONS.forEach(a => { const o = document.createElement('option'); o.value = a.id; o.textContent = a.name; actSel.appendChild(o); });
  [['move', 'Move stick'], ['aim', 'Aim stick']].forEach(([v, n]) => { const o = document.createElement('option'); o.value = 'stick:' + v; o.textContent = n; actSel.appendChild(o); });
  let edCtrl = null;
  $('#editLayout').addEventListener('click', () => {
    $$('.screen').forEach(s => s.classList.remove('on'));
    $('#edPanel').classList.remove('hidden');
    I.Editor.open(canvas, settings, null, c => {
      edCtrl = c; $('#edSel').classList.toggle('hidden', !c);
      if (c) { $('#edSize').value = c.s; actSel.value = c.type === 'stick' ? 'stick:' + c.action : c.action; }
    });
  });
  $('#edSize').addEventListener('input', e => { if (edCtrl) { edCtrl.s = +e.target.value; save(); } });
  actSel.addEventListener('change', e => {
    if (!edCtrl) return;
    const v = e.target.value;
    if (v.startsWith('stick:')) { edCtrl.type = 'stick'; edCtrl.action = v.slice(6); } else { edCtrl.type = 'button'; edCtrl.action = v; }
    save();
  });
  $('#edRemove').addEventListener('click', () => { const i = settings.layout.indexOf(edCtrl); if (i >= 0) settings.layout.splice(i, 1); edCtrl = null; $('#edSel').classList.add('hidden'); save(); });
  $('#edAdd').addEventListener('click', () => { const c = { type: 'button', action: 'attack', x: 0.5, y: 0.5, s: 0.12 }; settings.layout.push(c); I.Editor.sel = settings.layout.length - 1; I.Editor.syncPanel(); save(); });
  $('#edReset').addEventListener('click', () => { settings.layout = I.clone(I.DEFAULT_LAYOUT); I.Editor.sel = -1; I.Editor.syncPanel(); save(); });
  $('#edDone').addEventListener('click', () => { I.Editor.close(); $('#edPanel').classList.add('hidden'); ctx.clearRect(0, 0, canvas.width, canvas.height); show('settings'); });

  // ======================= servers =======================
  let hostedHere = null;
  fetch('/info').then(r => r.ok ? r.json() : null).then(j => { if (j && j.name) { hostedHere = j; if (!$('#addr').value) $('#addr').value = location.host; } }).catch(() => {});
  function httpBase(addr) { addr = addr.trim().replace(/^(wss?|https?):\/\//, ''); return (location.protocol === 'https:' ? 'https://' : 'http://') + addr; }
  function wsUrl(addr) { addr = addr.trim(); if (/^wss?:\/\//.test(addr)) return addr; addr = addr.replace(/^https?:\/\//, ''); return (location.protocol === 'https:' ? 'wss://' : 'ws://') + addr; }
  function renderServers() {
    const list = $('#serverList'); list.innerHTML = '';
    const entries = [];
    if (hostedHere) entries.push({ addr: location.host, here: true });
    settings.servers.forEach(a => entries.push({ addr: a }));
    if (!entries.length) list.innerHTML = '<p class="hint">No saved servers yet.</p>';
    for (const e of entries) {
      const row = document.createElement('div'); row.className = 'item';
      row.innerHTML = `<span class="grow">${e.here ? 'This server' : e.addr} <small data-info>…</small></span>`;
      const j = document.createElement('button'); j.textContent = 'Join'; j.addEventListener('click', () => joinServer(e.addr)); row.appendChild(j);
      if (!e.here) { const x = document.createElement('button'); x.textContent = '×'; x.addEventListener('click', () => { settings.servers = settings.servers.filter(s => s !== e.addr); save(); renderServers(); }); row.appendChild(x); }
      list.appendChild(row);
      const info = row.querySelector('[data-info]');
      if (isCode(e.addr)) { info.textContent = 'room code'; continue; }
      const ctl = new AbortController(); setTimeout(() => ctl.abort(), 2500);
      fetch(httpBase(e.addr) + '/info', { signal: ctl.signal }).then(r => r.json()).then(i => { info.textContent = `${i.name} · ${i.players}/${i.max} players · ${i.bots} bots`; }).catch(() => { info.textContent = 'offline / unreachable'; });
    }
  }
  $('#refresh').addEventListener('click', renderServers);
  $('#saveAddr').addEventListener('click', () => { const a = $('#addr').value.trim(); if (a && !settings.servers.includes(a)) { settings.servers.push(a); save(); } renderServers(); });
  $('#join').addEventListener('click', () => joinServer($('#addr').value.trim() || (hostedHere ? location.host : '')));
  $('#hostStart').addEventListener('click', startHost);
  const isCode = a => /^[A-Za-z0-9]{4,8}$/.test(a.trim());
  function netStatus(t) { $('#netStatus').textContent = t; }

  // ======================= game =======================
  const game = { on: false, mode: null, world: null, me: 0, map: null, link: null, hosting: null, hostEv: [], netAcc: 0, snaps: [], off: null, you: null, paused: false, acc: 0, last: 0, killfeed: [], cam: { x: 0, y: 0, z: 1 }, sendT: 0, lastView: null };

  function enterGame() {
    game.on = true; game.paused = false; game.killfeed = []; G.effects.length = 0;
    $$('.screen').forEach(s => s.classList.remove('on'));
    I.Input.active = true; I.Input.down.clear(); I.Input.queue = [];
    if (I.Input.touchVisible()) {
      try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { /* not allowed */ }
      try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* not supported */ }
    }
    game.last = performance.now();
    requestAnimationFrame(frame);
  }
  function leaveGame(to) {
    game.on = false; I.Input.active = false;
    if (game.link) { const l = game.link; game.link = null; try { l.close(); } catch (e) { /* closed */ } }
    if (game.hosting) { const h = game.hosting; game.hosting = null; try { h.peer.destroy(); } catch (e) { /* gone */ } }
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { /* ignore */ }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    show(to || 'home');
  }

  function startOffline(bots) {
    game.mode = 'offline';
    game.world = S.createWorld({ bots });
    game.map = game.world.map;
    game.me = S.addPlayer(game.world, { name: settings.name, loadout: settings.loadout }).id;
    for (let i = 0; i < bots; i++) S.step(game.world, 0.001);
    game.acc = 0;
    enterGame();
  }

  // ---- connections: one "link" shape ({ send, close, ready }) for WebSocket and WebRTC ----
  function beginOnline(link) { game.mode = 'online'; game.snaps = []; game.off = null; game.you = null; game.link = link; }
  function linkClosed(link, msg) {
    if (game.link !== link) return;
    game.link = null;
    if (game.on) leaveGame('servers');
    netStatus(msg);
  }
  function onLinkMessage(data) {
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    if (m.t === 'welcome') { game.me = m.id; game.map = m.map; netStatus(''); enterGame(); return; }
    if (m.t === 'full') { netStatus('Server is full.'); return; }
    if (m.p) {
      const now = performance.now() / 1000; m.recv = now;
      const o = m.t - now; game.off = game.off === null ? o : (o > game.off ? game.off + (o - game.off) * 0.1 : o);
      game.snaps.push(m); if (game.snaps.length > 40) game.snaps.shift();
      if (m.you) game.you = m.you;
      handleEvents(m.ev, now);
    }
  }
  const joinMsg = () => JSON.stringify({ t: 'join', name: settings.name, loadout: settings.loadout });

  function joinServer(addr) {
    addr = (addr || '').trim();
    if (!addr) { netStatus('Enter a code or an address.'); return; }
    if (isCode(addr)) { joinCode(addr.toUpperCase()); return; }
    let ws;
    try { ws = new WebSocket(wsUrl(addr)); } catch (e) { netStatus('Bad address.'); return; }
    netStatus('Connecting…');
    const link = { send: s => { if (ws.readyState === 1) ws.send(s); }, close: () => ws.close(), ready: () => ws.readyState === 1 };
    beginOnline(link);
    ws.onopen = () => link.send(joinMsg());
    ws.onmessage = ev => onLinkMessage(ev.data);
    ws.onclose = () => linkClosed(link, 'Disconnected.');
    ws.onerror = () => netStatus(location.protocol === 'https:' && !/^wss:/.test(wsUrl(addr)) ? 'Could not connect (https page needs wss://). Use a room code, or open the game from the server address.' : 'Could not connect. Check the address and that the server is running.');
  }

  let peerLib = null;
  function loadPeer() {
    if (window.Peer) return Promise.resolve(window.Peer);
    if (!peerLib) peerLib = new Promise((res, rej) => {
      const sc = document.createElement('script'); sc.src = PEER_SRC;
      sc.onload = () => (window.Peer ? res(window.Peer) : rej(new Error('no Peer')));
      sc.onerror = () => { peerLib = null; rej(new Error('load failed')); };
      document.head.appendChild(sc);
    });
    return peerLib;
  }
  const peerFail = () => netStatus('Could not load the online library. Check your internet connection.');

  function joinCode(code) {
    netStatus(`Connecting to ${code}…`);
    loadPeer().then(Peer => {
      const peer = new Peer(PEER_OPTS);
      let conn = null;
      const link = { send: s => { if (conn && conn.open) conn.send(s); }, close: () => peer.destroy(), ready: () => !!(conn && conn.open) };
      beginOnline(link);
      const timer = setTimeout(() => { if (game.link === link && !game.on) { linkClosed(link, `Could not reach ${code}. The host may be on a network that blocks direct connections.`); peer.destroy(); } }, 15000);
      peer.on('open', () => {
        conn = peer.connect(PEER_PREFIX + code, { reliable: true });
        conn.on('open', () => { clearTimeout(timer); link.send(joinMsg()); });
        conn.on('data', d => onLinkMessage(d));
        conn.on('close', () => linkClosed(link, 'The host stopped the server.'));
      });
      peer.on('error', e => {
        clearTimeout(timer);
        const msg = e.type === 'peer-unavailable' ? `No server with code ${code}.` : `Connection failed (${e.type}).`;
        if (game.link === link) { linkClosed(link, msg); peer.destroy(); } else netStatus(msg);
      });
    }).catch(peerFail);
  }

  // ---- host a server in this browser ----
  function makeCode() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 5; i++) c += A[Math.floor(Math.random() * A.length)]; return c; }
  function startHost() {
    netStatus('Starting server…');
    loadPeer().then(Peer => tryHost(Peer, 0)).catch(peerFail);
  }
  function tryHost(Peer, attempt) {
    const code = makeCode();
    const peer = new Peer(PEER_PREFIX + code, PEER_OPTS);
    peer.on('open', () => {
      const world = S.createWorld({ bots: settings.bots });
      const host = GH.createHost(world, { max: HOST_MAX, name: settings.name + "'s server" });
      game.mode = 'host'; game.world = world; game.map = world.map;
      game.me = S.addPlayer(world, { name: settings.name, loadout: settings.loadout }).id;
      for (let i = 0; i < settings.bots; i++) S.step(world, 0.001);
      game.acc = 0; game.netAcc = 0; game.hostEv = [];
      game.hosting = { peer, host, code };
      peer.on('connection', conn => {
        const c = host.connect(s => { if (conn.open) conn.send(s); }, () => conn.close());
        conn.on('data', d => host.message(c, d));
        conn.on('close', () => host.disconnect(c));
        conn.on('error', () => host.disconnect(c));
      });
      peer.on('disconnected', () => { if (game.hosting && game.hosting.peer === peer && !peer.destroyed) peer.reconnect(); });
      netStatus('');
      enterGame();
    });
    peer.on('error', e => {
      if (e.type === 'unavailable-id' && attempt < 3) { peer.destroy(); tryHost(Peer, attempt + 1); return; }
      if (!game.hosting || game.hosting.peer !== peer) { netStatus(`Could not start the server (${e.type}).`); peer.destroy(); }
    });
  }

  function handleEvents(evs, now) {
    if (!evs || !evs.length) return;
    G.addEvents(evs, now);
    for (const e of evs) if (e.k === 'kf') { game.killfeed.push({ ...e, t: now }); if (game.killfeed.length > 6) game.killfeed.shift(); }
  }

  function lerpAng(a, b, f) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * f; }
  function onlineView(now) {
    const sn = game.snaps;
    if (!sn.length) return null;
    const rt = now + game.off - 0.1;
    let a = sn[0], b = sn[sn.length - 1];
    for (let i = sn.length - 1; i > 0; i--) if (sn[i - 1].t <= rt) { a = sn[i - 1]; b = sn[i]; break; }
    const f = b.t > a.t ? Math.max(0, Math.min(1, (rt - a.t) / (b.t - a.t))) : 1;
    const prev = new Map(a.p.map(p => [p.i, p]));
    const players = b.p.map(p => { const q = prev.get(p.i); if (!q || q.f & 8) return p; return Object.assign({}, p, { x: q.x + (p.x - q.x) * f, y: q.y + (p.y - q.y) * f, a: lerpAng(q.a, p.a, f) }); });
    return { t: a.t + (b.t - a.t) * f, now, players };
  }

  // ---------------- frame ----------------
  function frame(ts) {
    if (!game.on) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (ts - game.last) / 1000); game.last = ts;
    const W = canvas.width = Math.round(innerWidth * Math.min(2, devicePixelRatio || 1)), H = canvas.height = Math.round(innerHeight * Math.min(2, devicePixelRatio || 1));
    const dpr = W / innerWidth;
    const now = ts / 1000;

    // input
    const inp = I.Input.sample(innerWidth, innerHeight);
    const q = I.Input.takeQueue();
    const acts = [];
    for (const a of q) {
      if (a === 'menu') { togglePause(); continue; }
      if (game.paused) continue;
      const m = /^slot(\d)$/.exec(a);
      if (m) acts.push({ k: 'slot', i: +m[1] - 1 }); else if (a === 'reload' || a === 'next' || a === 'prev') acts.push({ k: a });
    }
    if (game.paused) { inp.mx = inp.my = 0; inp.fire = false; }

    let view;
    if (game.mode === 'offline' || game.mode === 'host') {
      const w = game.world;
      S.setInput(w, game.me, inp); acts.forEach(a => S.act(w, game.me, a));
      if (!game.paused || game.mode === 'host') { // a host keeps the match running for everyone
        game.acc += dt;
        while (game.acc >= 1 / 60) { S.step(w, 1 / 60); game.acc -= 1 / 60; }
      }
      const snap = S.snapshot(w); w.events = [];
      handleEvents(snap.ev, now);
      if (game.hosting) {
        for (const e of snap.ev) game.hostEv.push(e);
        game.netAcc += dt;
        if (game.netAcc >= 1 / 30) { game.netAcc = 0; game.hosting.host.broadcast(game.hostEv); game.hostEv = []; }
      }
      game.you = S.you(w, game.me);
      view = { t: snap.t, now, players: snap.p };
    } else {
      if (game.link && game.link.ready()) {
        acts.forEach(a => game.link.send(JSON.stringify({ t: 'act', a })));
        game.sendT += dt;
        if (game.sendT >= 1 / 30) { game.sendT = 0; game.link.send(JSON.stringify({ t: 'in', mx: +inp.mx.toFixed(2), my: +inp.my.toFixed(2), aim: +inp.aim.toFixed(3), fire: inp.fire })); }
      }
      view = onlineView(now);
    }
    if (!view || !game.map) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); return; }

    const me = view.players.find(p => p.i === game.me);
    if (me && !(me.f & 8)) { me.a = inp.aim; game.cam.x = me.x; game.cam.y = me.y; }
    game.cam.z = Math.max(innerWidth, innerHeight) / 1150 * dpr;
    G.drawWorld(ctx, view, game.map, game.cam, W, H, game.me);

    ctx.save(); ctx.scale(dpr, dpr);
    drawHUD(ctx, innerWidth, innerHeight, view, me, now);
    I.Input.drawTouch(ctx, innerWidth, innerHeight, game.you);
    ctx.restore();
  }

  function togglePause() {
    game.paused = !game.paused;
    $('#pause').classList.toggle('on', game.paused);
    const h = game.hosting;
    $('#pauseInfo').textContent = h ? `Server code ${h.code} · ${h.host.humans() + 1} players · the match keeps running` : '';
    $('#copyCode').classList.toggle('hidden', !h);
    $('#leave').textContent = h ? 'Stop server' : 'Leave';
    if (!game.paused) $$('.screen').forEach(s => s.classList.remove('on'));
  }
  $('#resume').addEventListener('click', togglePause);
  $('#copyCode').addEventListener('click', () => {
    const h = game.hosting; if (!h) return;
    const b = $('#copyCode');
    navigator.clipboard.writeText(h.code).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = 'Code: ' + h.code; });
    setTimeout(() => (b.textContent = 'Copy code'), 1500);
  });
  $('#leave').addEventListener('click', () => { $('#pause').classList.remove('on'); leaveGame(game.mode === 'offline' ? 'home' : 'servers'); });
  $('#pauseSettings').addEventListener('click', () => { settingsReturn = 'pause'; $('#pause').classList.remove('on'); show('settings'); });
  // returning from settings into the paused game
  const origShow = show;
  show = function (id) { if (id === 'pause' && game.on) { $$('.screen').forEach(s => s.classList.remove('on')); $('#pause').classList.add('on'); return; } origShow(id); };

  // ---------------- HUD ----------------
  function drawHUD(c, W, H, view, me, now) {
    const you = game.you, touch = I.Input.touchVisible();
    c.textBaseline = 'alphabetic';
    // HP
    if (me) {
      const bw = Math.min(320, W * 0.34), x = W / 2 - bw / 2, y = 14;
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(x - 2, y - 2, bw + 4, 14);
      c.fillStyle = '#333'; c.fillRect(x, y, bw, 10);
      c.fillStyle = '#fff'; c.fillRect(x, y, bw * Math.max(0, me.h / me.m), 10);
      c.font = '600 12px Helvetica, Arial'; c.textAlign = 'center'; c.fillStyle = '#ddd'; c.fillText(`${me.h} HP`, W / 2, y + 26);
      const mine = view.players.filter(p => !(p.f & 16)).sort((a, b) => b.k - a.k);
      c.textAlign = 'left'; c.fillStyle = '#888'; c.font = '600 11px Helvetica, Arial';
      c.fillText(`K ${me.k}  D ${me.d}  #${mine.findIndex(p => p.i === me.i) + 1}/${mine.length}${game.mode === 'online' ? '  ONLINE' : ''}`, touch ? 64 : 14, 22);
      if (game.hosting) { c.fillStyle = '#fff'; c.font = '700 13px Helvetica, Arial'; c.fillText(`CODE ${game.hosting.code}`, touch ? 64 : 14, 40); c.fillStyle = '#888'; c.font = '600 11px Helvetica, Arial'; c.fillText(`${game.hosting.host.humans() + 1}/${HOST_MAX + 1} players`, touch ? 64 : 14, 55); }
    }
    // slot bar (PC)
    if (you && !touch) {
      const n = you.slots.length, sw = 78, sh = 54, gap = 6, x0 = W / 2 - (n * sw + (n - 1) * gap) / 2, y0 = H - sh - 14;
      you.slots.forEach((s, i) => {
        const x = x0 + i * (sw + gap), it = D.ITEMS[s.id];
        c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(x, y0, sw, sh);
        c.strokeStyle = you.held === i ? '#fff' : '#3a3a3a'; c.lineWidth = you.held === i ? 2 : 1; c.strokeRect(x + 0.5, y0 + 0.5, sw - 1, sh - 1);
        G.drawIcon(c, s.id, x + 4, y0 + 6, sw - 8, sh - 20, { outline: true });
        if (s.cd > 0 && s.ct > 0) { c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(x, y0, sw, sh * (s.cd / s.ct)); c.fillStyle = '#fff'; c.font = '700 16px Helvetica, Arial'; c.textAlign = 'center'; c.fillText(s.cd.toFixed(s.cd < 1 ? 1 : 0), x + sw / 2, y0 + sh / 2 + 5); }
        c.font = '600 10px Helvetica, Arial'; c.textAlign = 'left'; c.fillStyle = '#777';
        c.fillText(I.keyName(settings.binds['slot' + (i + 1)][0]), x + 4, y0 + 11);
        c.textAlign = 'right'; c.fillStyle = '#ccc';
        if (it.cat === 'gun') c.fillText(`${s.a}/${it.mag}`, x + sw - 4, y0 + sh - 4); else if (it.cat === 'heal') c.fillText('x' + s.c, x + sw - 4, y0 + sh - 4);
      });
    }
    // reload / stun / heal text near center
    if (you && me && !you.dead) {
      c.textAlign = 'center'; c.font = '600 12px Helvetica, Arial'; c.fillStyle = '#fff';
      let y = H / 2 + 44;
      if (you.rl) { const f = 1 - you.rl[0] / you.rl[1]; c.fillStyle = '#333'; c.fillRect(W / 2 - 30, y, 60, 3); c.fillStyle = '#fff'; c.fillRect(W / 2 - 30, y, 60 * f, 3); c.fillText('RELOADING', W / 2, y - 4); y += 22; }
      if (you.st) { c.fillText(`STUNNED ${you.st}s`, W / 2, y); y += 18; }
      const s = you.slots[you.held];
      if (s && D.ITEMS[s.id].cat === 'gun' && s.a === 0 && !you.rl) c.fillText('NO AMMO', W / 2, y);
    }
    // crosshair (mouse)
    if (!touch && !I.Input.usingTouch && me) {
      const mx = I.Input.mouse.x, my = I.Input.mouse.y;
      c.strokeStyle = '#fff'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(mx - 10, my); c.lineTo(mx - 4, my); c.moveTo(mx + 4, my); c.lineTo(mx + 10, my); c.moveTo(mx, my - 10); c.lineTo(mx, my - 4); c.moveTo(mx, my + 4); c.lineTo(mx, my + 10); c.stroke();
      canvas.style.cursor = 'none';
    } else canvas.style.cursor = '';
    // killfeed
    c.textAlign = 'right'; c.font = '600 12px Helvetica, Arial';
    let ky = touch ? 64 : 22;
    for (let i = game.killfeed.length - 1; i >= 0; i--) {
      const k = game.killfeed[i]; if (now - k.t > 6) continue;
      c.globalAlpha = Math.min(1, 6 - (now - k.t));
      const txt = k.msg || (k.a ? `${k.a}  [${k.w}]  ${k.v}` : `${k.v} died`);
      const tw = c.measureText(txt).width;
      c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(W - 14 - tw - 8, ky - 13, tw + 12, 18);
      c.fillStyle = '#ddd'; c.fillText(txt, W - 16, ky); ky += 21;
    }
    c.globalAlpha = 1;
    // respawn
    if (you && you.dead) {
      c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(0, 0, W, H);
      c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '200 34px Helvetica, Arial'; c.fillText('ELIMINATED', W / 2, H / 2 - 10);
      c.font = '600 13px Helvetica, Arial'; c.fillStyle = '#aaa'; c.fillText(`Respawn in ${Math.max(0, you.rs).toFixed(1)}`, W / 2, H / 2 + 18);
    }
    // scoreboard
    if (I.Input.isDown('score')) {
      const rows = view.players.filter(p => !(p.f & 16)).sort((a, b) => b.k - a.k || a.d - b.d);
      const bw = Math.min(420, W - 40), bh = 40 + rows.length * 22, x = W / 2 - bw / 2, y = Math.max(20, H / 2 - bh / 2);
      c.fillStyle = 'rgba(0,0,0,0.85)'; c.fillRect(x, y, bw, bh); c.strokeStyle = '#333'; c.strokeRect(x + 0.5, y + 0.5, bw - 1, bh - 1);
      c.font = '600 11px Helvetica, Arial'; c.fillStyle = '#777'; c.textAlign = 'left'; c.fillText('PLAYER', x + 14, y + 22); c.textAlign = 'right'; c.fillText('K', x + bw - 70, y + 22); c.fillText('D', x + bw - 20, y + 22);
      rows.forEach((p, i) => {
        const ry = y + 44 + i * 22; c.font = '13px Helvetica, Arial';
        c.fillStyle = p.i === game.me ? '#fff' : '#aaa'; c.textAlign = 'left'; c.fillText(p.n + (p.f & 32 ? '  · bot' : ''), x + 14, ry);
        c.textAlign = 'right'; c.fillText(p.k, x + bw - 70, ry); c.fillText(p.d, x + bw - 20, ry);
      });
    }
  }

  window.addEventListener('resize', () => {});
  document.addEventListener('visibilitychange', () => { if (document.hidden && game.on && game.mode === 'offline' && !game.paused) togglePause(); });

  show('home');
})();
