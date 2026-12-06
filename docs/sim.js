// GREYZONE - game simulation (authoritative). Runs on the Node server and in the browser for offline play.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data.js'));
  else root.GSIM = factory(root.GDATA);
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';

  const R = 18;            // player radius
  const SPEED = 230;       // base move speed (units/s)
  const RESPAWN = 3;       // seconds
  const MAX_HP = 100;
  const MINION_HP = 50;
  const BOT_NAMES = ['Ash', 'Slate', 'Flint', 'Graphite', 'Pewter', 'Smoke', 'Onyx', 'Chalk', 'Cinder', 'Fog', 'Lead', 'Steel', 'Carbon', 'Static', 'Ember', 'Shade'];

  // ---------------- map ----------------
  function buildMap() {
    const W = 2400, H = 1600, T = 40;
    const walls = [[0, 0, W, T], [0, H - T, W, T], [0, 0, T, H], [W - T, 0, T, H]];
    const quad = (x, y, w, h) => walls.push([x, y, w, h], [W - x - w, y, w, h], [x, H - y - h, w, h], [W - x - w, H - y - h, w, h]);
    quad(260, 260, 220, 50); quad(260, 260, 50, 220);
    quad(640, 520, 60, 200); quad(860, 230, 260, 50);
    quad(980, 560, 90, 90); quad(420, 700, 100, 60); quad(1100, 380, 60, 40);
    walls.push([1140, 740, 120, 120]);
    return { w: W, h: H, walls };
  }

  // ---------------- geometry ----------------
  const rad = p => (p.isMinion ? R * 0.8 : R);
  const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

  function pushOut(p, r, w) {
    const cx = Math.max(w[0], Math.min(p.x, w[0] + w[2]));
    const cy = Math.max(w[1], Math.min(p.y, w[1] + w[3]));
    const dx = p.x - cx, dy = p.y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return;
    if (d2 === 0) {
      const l = p.x - w[0], rr = w[0] + w[2] - p.x, t = p.y - w[1], b = w[1] + w[3] - p.y, m = Math.min(l, rr, t, b);
      if (m === l) p.x = w[0] - r; else if (m === rr) p.x = w[0] + w[2] + r; else if (m === t) p.y = w[1] - r; else p.y = w[1] + w[3] + r;
      return;
    }
    const d = Math.sqrt(d2);
    p.x = cx + dx / d * r; p.y = cy + dy / d * r;
  }
  function collide(world, p) { const r = rad(p); for (const w of world.map.walls) pushOut(p, r, w); }

  // segment (x,y)->(x+dx,y+dy) vs AABB, returns entry t in [0,1] or Infinity (Liang-Barsky)
  function rayRect(x, y, dx, dy, w) {
    let t0 = 0, t1 = 1;
    const clip = (p, q) => {
      if (p === 0) return q >= 0;
      const r = q / p;
      if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
      else { if (r < t0) return false; if (r < t1) t1 = r; }
      return true;
    };
    if (clip(-dx, x - w[0]) && clip(dx, w[0] + w[2] - x) && clip(-dy, y - w[1]) && clip(dy, w[1] + w[3] - y)) return t0;
    return Infinity;
  }
  function rayCircle(x, y, dx, dy, cx, cy, r) {
    const fx = x - cx, fy = y - cy, a = dx * dx + dy * dy, b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * a * c;
    if (disc < 0 || a === 0) return Infinity;
    const s = Math.sqrt(disc);
    let t = (-b - s) / (2 * a);
    if (t < 0) t = (-b + s) / (2 * a);
    return t >= 0 && t <= 1 ? t : Infinity;
  }
  function wallT(world, x, y, dx, dy) {
    let t = Infinity;
    for (const w of world.map.walls) { const k = rayRect(x, y, dx, dy, w); if (k < t) t = k; }
    return t;
  }
  const los = (world, a, b) => wallT(world, a.x, a.y, b.x - a.x, b.y - a.y) >= 1;
  function freeSpot(world, x, y, r) {
    if (x < r || y < r || x > world.map.w - r || y > world.map.h - r) return false;
    for (const w of world.map.walls) {
      const cx = Math.max(w[0], Math.min(x, w[0] + w[2])), cy = Math.max(w[1], Math.min(y, w[1] + w[3]));
      if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) return false;
    }
    return true;
  }

  // ---------------- teams ----------------
  function isAlly(a, b) {
    if (a === b) return true;
    if (a.isMinion && a.owner === b.id) return true;
    if (b.isMinion && b.owner === a.id) return true;
    if (a.isMinion && b.isMinion && a.owner === b.owner) return true;
    return false;
  }
  function nearestEnemy(world, p, maxDist, needLos) {
    let best = null, bd = maxDist;
    for (const o of world.players.values()) {
      if (o.dead || o.remove || isAlly(p, o)) continue;
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < bd && (!needLos || los(world, p, o))) { bd = d; best = o; }
    }
    return best;
  }

  // ---------------- world / players ----------------
  function createWorld(opts) {
    opts = opts || {};
    return { t: 0, players: new Map(), nextId: 1, events: [], timers: [], map: buildMap(), botTarget: opts.bots || 0 };
  }

  const itemOf = id => D.ITEMS[id];
  const isWeapon = id => { const it = itemOf(id); return it && (it.cat === 'gun' || it.cat === 'melee'); };

  function resetState(p) {
    p.slots = p.loadout.map(id => { const it = itemOf(id); return { id, ammo: it.cat === 'gun' ? it.mag : 0, cd: 0, cdTotal: 0, charges: it.cat === 'heal' ? it.uses : 0 }; });
    p.held = p.slots.findIndex(s => isWeapon(s.id));
    p.reloadUntil = 0; p.reloadTotal = 0; p.nextAttack = 0; p.healing = null; p.hot = null;
    p.stunUntil = 0; p.blockUntil = 0; p.blockSlot = -1; p.blockHit = false; p.boostUntil = 0;
    p.anim = null; p.lastHealAt = -99; p.vx = 0; p.vy = 0;
  }

  function makePlayer(world, o) {
    const p = {
      id: world.nextId++, name: String(o.name || 'Player').slice(0, 16), isBot: !!o.isBot, isMinion: !!o.isMinion, owner: o.owner || 0,
      loadout: D.sanitizeLoadout(o.loadout), x: 0, y: 0, angle: 0, maxHp: o.isMinion ? MINION_HP : MAX_HP, hp: 0,
      kills: 0, deaths: 0, dead: false, respawnAt: 0, input: { mx: 0, my: 0, aim: 0, fire: false }, actions: [], ai: {}
    };
    p.hp = p.maxHp;
    resetState(p);
    return p;
  }

  function spawnPoint(world) {
    let best = null, bestScore = -1;
    for (let i = 0; i < 40; i++) {
      const x = 80 + Math.random() * (world.map.w - 160), y = 80 + Math.random() * (world.map.h - 160);
      if (!freeSpot(world, x, y, R + 4)) continue;
      let md = 3000;
      for (const o of world.players.values()) if (!o.dead) md = Math.min(md, Math.hypot(o.x - x, o.y - y));
      if (md > bestScore) { bestScore = md; best = { x, y }; }
    }
    return best || { x: 120, y: 120 };
  }

  function addPlayer(world, o) {
    const p = makePlayer(world, o);
    const s = spawnPoint(world); p.x = s.x; p.y = s.y;
    p.angle = Math.atan2(world.map.h / 2 - p.y, world.map.w / 2 - p.x);
    world.players.set(p.id, p);
    return p;
  }

  function removePlayer(world, id) {
    world.players.delete(id);
    for (const [k, o] of world.players) if (o.isMinion && o.owner === id) world.players.delete(k);
  }

  function respawn(world, p) {
    const s = spawnPoint(world);
    p.x = s.x; p.y = s.y; p.hp = p.maxHp; p.dead = false;
    resetState(p);
    world.events.push({ k: 'sp', x: p.x, y: p.y });
  }

  function setInput(world, id, inp) {
    const p = world.players.get(id);
    if (!p || !inp) return;
    const n = v => (typeof v === 'number' && isFinite(v) ? v : 0);
    p.input.mx = Math.max(-1, Math.min(1, n(inp.mx)));
    p.input.my = Math.max(-1, Math.min(1, n(inp.my)));
    p.input.aim = n(inp.aim);
    p.input.fire = !!inp.fire;
  }
  function act(world, id, a) {
    const p = world.players.get(id);
    if (!p || !a || p.actions.length > 10) return;
    if (a.k === 'slot' && Number.isInteger(a.i) && a.i >= 0 && a.i < 5) p.actions.push({ k: 'slot', i: a.i });
    else if (a.k === 'reload' || a.k === 'next' || a.k === 'prev') p.actions.push({ k: a.k });
  }
  function setLoadout(world, id, loadout) {
    const p = world.players.get(id);
    if (!p) return;
    p.loadout = D.sanitizeLoadout(loadout);
    resetState(p);
  }

  // ---------------- combat ----------------
  function damage(world, v, amount, src, cause, ang, knock) {
    if (!v || v.dead) return false;
    if (world.t < v.blockUntil) {
      v.blockHit = true;
      world.events.push({ k: 'bk', x: v.x, y: v.y, i: v.id });
      return false;
    }
    v.hp -= amount;
    if (knock && ang !== undefined) { v.vx += Math.cos(ang) * knock; v.vy += Math.sin(ang) * knock; }
    world.events.push({ k: 'hit', x: v.x, y: v.y, a: Math.round(amount), i: v.id, s: src ? src.id : 0 });
    if (v.hp <= 0) kill(world, v, src, cause);
    return true;
  }

  function kill(world, v, src, cause) {
    v.hp = 0; v.dead = true; v.respawnAt = world.t + RESPAWN; v.healing = null; v.hot = null; v.blockSlot = -1;
    let k = src;
    if (k && k.isMinion) k = world.players.get(k.owner) || k;
    if (!v.isMinion) {
      v.deaths++;
      if (k && k !== v && !k.isMinion) k.kills++;
      world.events.push({ k: 'kf', a: k && k !== v ? k.name : '', v: v.name, w: cause || '' });
    } else v.remove = true;
    world.events.push({ k: 'die', x: v.x, y: v.y, m: v.isMinion ? 1 : 0 });
    for (const o of world.players.values()) if (o.isMinion && o.owner === v.id && !o.remove) { o.remove = true; world.events.push({ k: 'die', x: o.x, y: o.y, m: 1 }); }
  }

  function hitscan(world, p, ang, range, dmg, cause, opt) {
    opt = opt || {};
    const ox = p.x, oy = p.y, dx = Math.cos(ang) * range, dy = Math.sin(ang) * range;
    let bt = wallT(world, ox, oy, dx, dy), best = null;
    for (const o of world.players.values()) {
      if (o.dead || o.remove || isAlly(p, o)) continue;
      const t = rayCircle(ox, oy, dx, dy, o.x, o.y, rad(o));
      if (t < bt) { bt = t; best = o; }
    }
    const t = Math.min(bt, 1), mo = R + 10;
    world.events.push({ k: opt.beam ? 'bm' : 'tr', x1: Math.round(ox + Math.cos(ang) * mo), y1: Math.round(oy + Math.sin(ang) * mo), x2: Math.round(ox + dx * t), y2: Math.round(oy + dy * t) });
    if (best) {
      if (opt.onHit) opt.onHit(best);
      else damage(world, best, dmg, p, cause, ang, opt.knock || 0);
    }
    return best;
  }

  function startReload(world, p) {
    const s = p.slots[p.held];
    if (!s) return;
    const it = itemOf(s.id);
    if (it.cat !== 'gun' || p.reloadUntil || s.ammo >= it.mag) return;
    p.reloadUntil = world.t + it.reload; p.reloadTotal = it.reload;
  }

  function attack(world, p) {
    const s = p.slots[p.held];
    const it = s ? itemOf(s.id) : D.FISTS;
    const t = world.t;
    if (it.cat === 'gun') {
      if (p.reloadUntil) return;
      if (s.ammo <= 0) { startReload(world, p); return; }
      s.ammo--;
      p.nextAttack = t + 60 / it.rpm;
      const moving = Math.hypot(p.input.mx, p.input.my) > 0.2 ? 1.35 : 1;
      for (let i = 0; i < it.pellets; i++) hitscan(world, p, p.angle + (Math.random() - 0.5) * 2 * it.spread * moving, it.range, it.dmg, it.name, { knock: it.pellets > 1 ? 18 : (it.dmg > 60 ? 260 : 0) });
      world.events.push({ k: 'mz', i: p.id });
      p.anim = { k: 'rc', t0: t, d: Math.min(0.18, 60 / it.rpm) };
      if (s.ammo === 0) startReload(world, p);
    } else {
      p.nextAttack = t + it.swing;
      p.anim = { k: 'sw', t0: t, d: Math.min(0.32, it.swing * 0.7) };
      meleeHit(world, p, it.range, it.arc, it.dmg, it.knock, it.name);
      world.events.push({ k: 'sw', i: p.id });
    }
  }

  function meleeHit(world, p, range, arc, dmg, knock, cause) {
    let hitAny = false;
    for (const o of world.players.values()) {
      if (o.dead || o.remove || isAlly(p, o)) continue;
      const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy);
      if (d > R + range + rad(o)) continue;
      const a = Math.atan2(dy, dx);
      if (Math.abs(angDiff(a, p.angle)) > arc / 2 && d > R + rad(o)) continue;
      if (!los(world, p, o)) continue;
      damage(world, o, dmg, p, cause, a, knock);
      hitAny = true;
    }
    return hitAny;
  }

  // ---------------- heals ----------------
  function startHeal(world, p, i) {
    const s = p.slots[i], it = itemOf(s.id);
    if (p.healing || s.charges <= 0) return;
    if (p.hp >= p.maxHp && !it.boost) return;
    s.charges--;
    p.reloadUntil = 0;
    p.healing = { start: world.t, until: world.t + it.time, dur: it.time, slot: i, id: s.id };
  }
  function finishHeal(world, p) {
    const it = itemOf(p.healing.id);
    if (it.hot) p.hot = { until: world.t + it.hot, rate: it.amount / it.hot };
    else p.hp = Math.min(p.maxHp, p.hp + it.amount);
    if (it.boost) p.boostUntil = world.t + it.boost;
    p.lastHealAt = world.t;
    world.events.push({ k: 'hl', x: p.x, y: p.y, a: it.amount, i: p.id });
  }
  const isHealing = (world, p) => !!p.healing || !!p.hot || world.t - p.lastHealAt < 1.0;

  // ---------------- abilities ----------------
  function placeNear(world, x, y, r) {
    for (let k = 0; k < 12; k++) {
      const a = k * 0.52, d = k === 0 ? 0 : 20 + k * 6;
      const nx = x + Math.cos(a) * d, ny = y + Math.sin(a) * d;
      if (freeSpot(world, nx, ny, r)) return { x: nx, y: ny };
    }
    return null;
  }

  const ABIL = {
    dash(world, p) {
      if (world.t < p.stunUntil) return false;
      const m = Math.hypot(p.input.mx, p.input.my);
      const a = m > 0.2 ? Math.atan2(p.input.my, p.input.mx) : p.angle;
      p.vx = Math.cos(a) * 1150; p.vy = Math.sin(a) * 1150;
      world.events.push({ k: 'ds', x: p.x, y: p.y, a: +a.toFixed(2) });
    },
    stab(world, p) {
      p.anim = { k: 'st', t0: world.t, d: 0.32 };
      meleeHit(world, p, 92, 0.6, 40, 200, 'Stab');
    },
    blink(world, p) {
      if (world.t < p.stunUntil) return false;
      const e = nearestEnemy(world, p, 750, false);
      if (!e) return false;
      const ox = p.x, oy = p.y;
      let spot = null;
      for (const off of [0, 0.6, -0.6, 1.2, -1.2, Math.PI]) {
        const a = e.angle + Math.PI + off;
        const x = e.x + Math.cos(a) * (rad(e) + R + 14), y = e.y + Math.sin(a) * (rad(e) + R + 14);
        if (freeSpot(world, x, y, R)) { spot = { x, y }; break; }
      }
      if (!spot) return false;
      p.x = spot.x; p.y = spot.y; p.vx = p.vy = 0;
      p.angle = p.input.aim = Math.atan2(e.y - p.y, e.x - p.x);
      world.events.push({ k: 'bl', x1: Math.round(ox), y1: Math.round(oy), x2: Math.round(p.x), y2: Math.round(p.y) });
    },
    shoot3(world, p) {
      p.anim = { k: 'g3', t0: world.t, d: 0.6 };
      for (let i = 0; i < 3; i++) world.timers.push({ at: world.t + 0.12 + i * 0.15, k: 's3', pid: p.id });
    },
    block(world, p, i) {
      p.blockUntil = world.t + 0.6; p.blockSlot = i; p.blockHit = false;
      p.slots[i].cd = p.blockUntil; p.slots[i].cdTotal = 0.6;
      world.events.push({ k: 'bs', i: p.id });
      return 'self';
    },
    heal(world, p) {
      p.hp = Math.min(p.maxHp, p.hp + 20); p.lastHealAt = world.t;
      world.events.push({ k: 'hl', x: p.x, y: p.y, a: 20, i: p.id });
    },
    stun(world, p) {
      for (const off of [-0.35, 0, 0.35]) {
        hitscan(world, p, p.angle + off, 700, 0, 'Stun', { beam: true, onHit: o => {
          if (world.t < o.blockUntil) { o.blockHit = true; world.events.push({ k: 'bk', x: o.x, y: o.y, i: o.id }); return; }
          o.stunUntil = world.t + 5; world.events.push({ k: 'sn', i: o.id });
        } });
      }
    },
    minions(world, p) {
      let n = 0;
      for (let k = 0; k < 3; k++) {
        const a = p.angle + Math.PI + (k - 1) * 0.9;
        const s = placeNear(world, p.x + Math.cos(a) * 45, p.y + Math.sin(a) * 45, R * 0.8);
        if (!s) continue;
        const m = makePlayer(world, { name: 'Minion', isMinion: true, owner: p.id, loadout: ['glock17'] });
        m.x = s.x; m.y = s.y; m.angle = p.angle; m.expireAt = world.t + 25;
        world.players.set(m.id, m); n++;
        world.events.push({ k: 'sp', x: m.x, y: m.y });
      }
      if (!n) return false;
    },
    detonate(world, p) {
      const RAD = 240;
      for (const o of world.players.values()) {
        if (o.dead || o.remove || isAlly(p, o)) continue;
        const d = Math.hypot(o.x - p.x, o.y - p.y);
        if (d > RAD + rad(o)) continue;
        damage(world, o, Math.round(100 - 50 * Math.min(1, d / RAD)), p, 'Self detonate', Math.atan2(o.y - p.y, o.x - p.x), 700);
      }
      p.hp = 1; p.healing = null; p.hot = null;
      world.events.push({ k: 'ex', x: Math.round(p.x), y: Math.round(p.y), r: RAD });
    },
    knockback(world, p) {
      const e = nearestEnemy(world, p, 280, true);
      if (!e) return false;
      const a = Math.atan2(e.y - p.y, e.x - p.x);
      if (world.t < e.blockUntil) { e.blockHit = true; world.events.push({ k: 'bk', x: e.x, y: e.y, i: e.id }); }
      else { e.vx = Math.cos(a) * 1300; e.vy = Math.sin(a) * 1300; }
      p.vx = -Math.cos(a) * 1100; p.vy = -Math.sin(a) * 1100;
      world.events.push({ k: 'kb', x: Math.round((p.x + e.x) / 2), y: Math.round((p.y + e.y) / 2), a: +a.toFixed(2) });
    },
    execute(world, p) {
      const e = nearestEnemy(world, p, 170, true);
      if (!e) return false;
      p.angle = Math.atan2(e.y - p.y, e.x - p.x);
      p.anim = { k: 'ex', t0: world.t, d: 0.35 };
      const lethal = e.hp <= e.maxHp * 0.15 || isHealing(world, e);
      world.events.push({ k: 'xe', x: Math.round(e.x), y: Math.round(e.y), l: lethal ? 1 : 0 });
      damage(world, e, lethal ? 9999 : 10, p, 'Execute', p.angle, 150);
    }
  };

  function useSlot(world, p, i) {
    const s = p.slots[i];
    if (!s) return;
    const it = itemOf(s.id);
    if (it.cat === 'gun' || it.cat === 'melee') {
      if (p.held !== i) { p.held = i; p.reloadUntil = 0; p.nextAttack = Math.max(p.nextAttack, world.t + 0.2); }
    } else if (it.cat === 'heal') startHeal(world, p, i);
    else if (it.cat === 'ability') {
      if (world.t < s.cd || p.blockSlot === i) return;
      const r = ABIL[it.id](world, p, i);
      if (r === false) { s.cd = world.t + 0.4; s.cdTotal = 0.4; }
      else if (r !== 'self') { s.cd = world.t + it.cd; s.cdTotal = it.cd; }
    }
  }

  function cycleWeapon(world, p, dir) {
    const n = p.slots.length;
    for (let k = 1; k <= n; k++) {
      const i = ((p.held < 0 ? 0 : p.held) + dir * k + n * 5) % n;
      if (isWeapon(p.slots[i].id)) { useSlot(world, p, i); return; }
    }
  }

  function runTimer(world, tm) {
    if (tm.k === 's3') {
      const p = world.players.get(tm.pid);
      if (!p || p.dead) return;
      const e = nearestEnemy(world, p, 900, true);
      const a = e ? Math.atan2(e.y - p.y, e.x - p.x) : p.angle;
      hitscan(world, p, a + (Math.random() - 0.5) * 0.03, 900, 16, '3 Shoot');
      world.events.push({ k: 'mz', i: p.id });
    }
  }

  // ---------------- bots ----------------
  function randomLoadout() {
    const pick = arr => arr[Math.floor(Math.random() * arr.length)].id;
    const ab = D.ABILITIES.slice().sort(() => Math.random() - 0.5);
    return [pick(D.GUNS), pick(D.MELEE), pick(D.HEALS), ab[0].id, ab[1].id];
  }

  function manageBots(world) {
    let bots = 0;
    for (const p of world.players.values()) if (p.isBot) bots++;
    if (bots < world.botTarget) {
      const used = new Set([...world.players.values()].map(p => p.name));
      const name = BOT_NAMES.find(n => !used.has(n)) || 'Bot' + world.nextId;
      addPlayer(world, { name, isBot: true, loadout: randomLoadout() });
    } else if (bots > world.botTarget) {
      for (const p of world.players.values()) if (p.isBot) { removePlayer(world, p.id); break; }
    }
  }

  function steer(world, p, vx, vy) {
    const m = Math.hypot(vx, vy);
    if (m < 0.01) return [0, 0];
    const ux = vx / m, uy = vy / m;
    if (wallT(world, p.x, p.y, ux * 55, uy * 55) >= 1) return [ux, uy];
    const side = p.ai.side || 1;
    for (const a of [0.7, 1.3, -0.7, -1.3, 2]) {
      const ang = Math.atan2(uy, ux) + a * side;
      const cx = Math.cos(ang), cy = Math.sin(ang);
      if (wallT(world, p.x, p.y, cx * 55, cy * 55) >= 1) return [cx, cy];
    }
    p.ai.side = -side;
    return [-ux, -uy];
  }

  // Same area the player's camera shows (1150 wide, 16:9), so seeing is mutual.
  const VIEW_X = 575, VIEW_Y = 330;
  const inView = (a, b) => Math.abs(b.x - a.x) <= VIEW_X && Math.abs(b.y - a.y) <= VIEW_Y;

  function think(world, p, dt) {
    const ai = p.ai, t = world.t, inp = p.input;
    if (!ai.init) { ai.init = 1; ai.strafe = Math.random() < 0.5 ? 1 : -1; ai.next = 0; ai.err = 0; ai.flip = t + 1; ai.side = 1; }
    inp.fire = false;
    const owner = p.isMinion ? world.players.get(p.owner) : null;
    // Fair vision: a bot only sees what a player standing there would see on screen.
    let tgt = null, bd = Infinity;
    for (const o of world.players.values()) {
      if (o.dead || o.remove || isAlly(p, o) || !inView(p, o)) continue;
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < bd) { bd = d; tgt = o; }
    }
    if (owner && tgt && Math.hypot(tgt.x - owner.x, tgt.y - owner.y) > 700) tgt = null;
    if (tgt) ai.lastSeen = { x: tgt.x, y: tgt.y, t };
    else if (ai.lastSeen && t - ai.lastSeen.t < 3 && Math.hypot(ai.lastSeen.x - p.x, ai.lastSeen.y - p.y) > 40) {
      // search where the target was last seen, without seeing it
      const [mx, my] = steer(world, p, ai.lastSeen.x - p.x, ai.lastSeen.y - p.y);
      inp.mx = mx; inp.my = my; inp.aim = Math.atan2(my, mx);
      return;
    }

    if (!tgt) {
      let gx, gy;
      if (owner) { gx = owner.x; gy = owner.y; if (Math.hypot(gx - p.x, gy - p.y) < 70) { inp.mx = inp.my = 0; return; } }
      else {
        if (!ai.wander || Math.hypot(ai.wander.x - p.x, ai.wander.y - p.y) < 60) ai.wander = spawnPoint(world);
        gx = ai.wander.x; gy = ai.wander.y;
      }
      const [mx, my] = steer(world, p, gx - p.x, gy - p.y);
      inp.mx = mx; inp.my = my; inp.aim = Math.atan2(my, mx);
      // top up health when safe
      if (p.hp < p.maxHp * 0.7 && !p.healing) { const hi = p.slots.findIndex(s => itemOf(s.id).cat === 'heal' && s.charges > 0); if (hi >= 0) p.actions.push({ k: 'slot', i: hi }); }
      return;
    }

    const dx = tgt.x - p.x, dy = tgt.y - p.y, d = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx);
    const seen = los(world, p, tgt);
    // weapon choice
    const gi = p.slots.findIndex(s => itemOf(s.id).cat === 'gun');
    const mi = p.slots.findIndex(s => itemOf(s.id).cat === 'melee');
    let want = p.held;
    if (mi >= 0 && (d < 150 || gi < 0)) want = mi; else if (gi >= 0) want = gi;
    if (want !== p.held && want >= 0 && t > (ai.switchAt || 0)) { p.actions.push({ k: 'slot', i: want }); ai.switchAt = t + 0.8; }
    const s = p.slots[p.held];
    const it = s ? itemOf(s.id) : D.FISTS;

    // aim with a little human error
    ai.err = Math.max(-0.14, Math.min(0.14, ai.err + (Math.random() - 0.5) * 0.12));
    inp.aim = ang + ai.err * (p.isMinion ? 1.4 : 1);

    // movement
    const pref = it.cat === 'melee' ? 0 : it.range > 1200 ? 650 : it.pellets > 1 ? 150 : it.range < 500 ? 260 : 380;
    let mx = 0, my = 0;
    const ux = dx / d, uy = dy / d;
    if (!seen) { mx = ux; my = uy; }
    else {
      if (d > pref + 60) { mx = ux; my = uy; } else if (pref && d < pref - 60) { mx = -ux; my = -uy; }
      if (t > ai.flip) { ai.strafe *= -1; ai.flip = t + 0.8 + Math.random() * 1.5; }
      mx += -uy * 0.75 * ai.strafe; my += ux * 0.75 * ai.strafe;
    }
    const lowHp = p.hp < p.maxHp * 0.45;
    const healIdx = p.slots.findIndex(sl => itemOf(sl.id).cat === 'heal' && sl.charges > 0);
    if (lowHp && healIdx >= 0 && d < 350 && !p.isMinion) { mx = -ux; my = -uy; }
    [inp.mx, inp.my] = steer(world, p, mx, my);

    // shooting / swinging
    if (seen) {
      if (it.cat === 'melee') inp.fire = d < R + it.range + rad(tgt);
      else inp.fire = d < it.range * 0.95;
    }
    // healing
    if (lowHp && healIdx >= 0 && !p.healing && (d > 300 || !seen)) p.actions.push({ k: 'slot', i: healIdx });

    // abilities
    if (t >= ai.next) {
      ai.next = t + 0.25 + Math.random() * 0.35;
      for (let i = 0; i < p.slots.length; i++) {
        const sl = p.slots[i], ab = itemOf(sl.id);
        if (ab.cat !== 'ability' || t < sl.cd) continue;
        let use = false;
        switch (ab.id) {
          case 'dash': use = it.cat === 'melee' ? d > 200 && d < 500 : (lowHp && d < 250); break;
          case 'stab': use = d < R + 92 + rad(tgt) && seen; break;
          case 'blink': use = it.cat === 'melee' && d > 160 && d < 700; break;
          case 'shoot3': use = seen && d < 850; break;
          case 'block': use = seen && d < 420 && tgt.input.fire && Math.random() < 0.4; break;
          case 'heal': use = p.hp < 75; break;
          case 'stun': use = seen && d < 600 && Math.random() < 0.5; break;
          case 'minions': use = d < 900; break;
          case 'detonate': use = d < 150 && p.hp > 25 && tgt.hp > 30; break;
          case 'knockback': use = d < 200 && (lowHp || it.cat === 'gun'); break;
          case 'execute': use = d < 165 && seen && (tgt.hp <= tgt.maxHp * 0.15 || isHealing(world, tgt)); break;
        }
        if (use) { p.actions.push({ k: 'slot', i }); break; }
      }
    }
  }

  // ---------------- step ----------------
  function updatePlayer(world, p, dt) {
    const t = world.t, inp = p.input;
    p.angle = inp.aim;
    if (p.blockSlot >= 0 && t >= p.blockUntil) {
      const s = p.slots[p.blockSlot];
      if (s) { if (p.blockHit) { s.cd = t; s.cdTotal = 0; } else { s.cd = t + 5; s.cdTotal = 5; } }
      if (p.blockHit) world.events.push({ k: 'bok', i: p.id });
      p.blockSlot = -1;
    }
    if (p.healing && t >= p.healing.until) { finishHeal(world, p); p.healing = null; }
    if (p.hot) { if (t < p.hot.until) { p.hp = Math.min(p.maxHp, p.hp + p.hot.rate * dt); p.lastHealAt = t; } else p.hot = null; }
    if (p.reloadUntil && t >= p.reloadUntil) { const s = p.slots[p.held]; if (s) s.ammo = itemOf(s.id).mag; p.reloadUntil = 0; }

    let mx = inp.mx, my = inp.my;
    const m = Math.hypot(mx, my);
    if (m > 1) { mx /= m; my /= m; }
    const s = p.slots[p.held];
    const it = s ? itemOf(s.id) : D.FISTS;
    let sp = SPEED * (it.speed || 1) * (p.healing ? 0.45 : 1) * (t < p.boostUntil ? 1.35 : 1) * (p.isMinion ? 1.05 : 1);
    if (t < p.stunUntil) sp = 0;
    const tx = (mx * sp + p.vx) * dt, ty = (my * sp + p.vy) * dt;
    const steps = Math.max(1, Math.ceil(Math.hypot(tx, ty) / 12));
    for (let k = 0; k < steps; k++) { p.x += tx / steps; p.y += ty / steps; collide(world, p); }
    const f = Math.exp(-7 * dt); p.vx *= f; p.vy *= f;
    if (Math.abs(p.vx) < 1) p.vx = 0; if (Math.abs(p.vy) < 1) p.vy = 0;

    if (inp.fire && !p.healing && t >= p.nextAttack && !(p.anim && p.anim.k === 'g3' && t < p.anim.t0 + p.anim.d)) attack(world, p);
  }

  function step(world, dt) {
    world.t += dt;
    const t = world.t;
    for (let i = world.timers.length - 1; i >= 0; i--) {
      const tm = world.timers[i];
      if (tm.at <= t) { world.timers.splice(i, 1); runTimer(world, tm); }
    }
    manageBots(world);
    for (const p of world.players.values()) {
      if (p.remove) continue;
      if (p.dead) { if (!p.isMinion && t >= p.respawnAt) respawn(world, p); continue; }
      if (p.isMinion) {
        const o = world.players.get(p.owner);
        if (!o || o.dead || t >= p.expireAt) { p.remove = true; world.events.push({ k: 'die', x: p.x, y: p.y, m: 1 }); continue; }
      }
      if (p.isBot || p.isMinion) think(world, p, dt);
      while (p.actions.length) {
        const a = p.actions.shift();
        if (a.k === 'slot') useSlot(world, p, a.i);
        else if (a.k === 'reload') startReload(world, p);
        else if (a.k === 'next') cycleWeapon(world, p, 1);
        else if (a.k === 'prev') cycleWeapon(world, p, -1);
      }
      updatePlayer(world, p, dt);
    }
    for (const [id, p] of world.players) if (p.remove) world.players.delete(id);
  }

  // ---------------- snapshots ----------------
  function snapshot(world) {
    const t = world.t, ps = [];
    for (const p of world.players.values()) {
      const s = p.slots[p.held];
      const f = (t < p.stunUntil ? 1 : 0) | (t < p.blockUntil ? 2 : 0) | (p.healing || p.hot ? 4 : 0) | (p.dead ? 8 : 0) | (p.isMinion ? 16 : 0) | (p.isBot ? 32 : 0) | (t < p.boostUntil ? 64 : 0);
      ps.push({
        i: p.id, n: p.name, x: Math.round(p.x), y: Math.round(p.y), a: +p.angle.toFixed(3), h: Math.ceil(p.hp), m: p.maxHp,
        w: s ? s.id : '', f, k: p.kills, d: p.deaths, o: p.owner,
        an: p.anim && t < p.anim.t0 + p.anim.d + 0.05 ? [p.anim.k, +p.anim.t0.toFixed(3), p.anim.d] : 0,
        hp: p.healing ? +((t - p.healing.start) / p.healing.dur).toFixed(2) : 0
      });
    }
    return { t: +t.toFixed(3), p: ps, ev: world.events };
  }

  function you(world, id) {
    const p = world.players.get(id);
    if (!p) return null;
    const t = world.t;
    return {
      id, held: p.held, dead: p.dead, rs: p.dead ? +Math.max(0, p.respawnAt - t).toFixed(1) : 0,
      rl: p.reloadUntil ? [+(p.reloadUntil - t).toFixed(2), p.reloadTotal] : 0,
      st: t < p.stunUntil ? +(p.stunUntil - t).toFixed(1) : 0,
      slots: p.slots.map(s => ({ id: s.id, a: s.ammo, cd: +Math.max(0, s.cd - t).toFixed(2), ct: s.cdTotal, c: s.charges }))
    };
  }

  return { createWorld, addPlayer, removePlayer, setInput, act, setLoadout, step, snapshot, you, R, buildMap };
});
