// GREYZONE - host logic shared by the Node server (WebSocket) and in-browser hosting (WebRTC).
// The transport only has to provide a send(string) and close() per client.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./sim.js'));
  else root.GHOST = factory(root.GSIM);
})(typeof self !== 'undefined' ? self : this, function (S) {
  'use strict';

  const cleanName = n => String(n || 'Player').replace(/[^\w\- .]/g, '').trim().slice(0, 16) || 'Player';

  function createHost(world, opts) {
    opts = opts || {};
    const max = opts.max || 16, name = opts.name || 'GREYZONE server';
    const clients = new Set();
    const humans = () => { let n = 0; for (const c of clients) if (c.id) n++; return n; };

    return {
      name, max, clients, humans,

      // Register a new connection; returns the client handle to pass to message/disconnect.
      connect(send, close) {
        const c = { send, close: close || (() => {}), id: 0 };
        clients.add(c);
        return c;
      },

      message(c, raw) {
        let m;
        try { m = JSON.parse(typeof raw === 'string' ? raw : String(raw)); } catch (e) { return; }
        if (!m || typeof m !== 'object' || !clients.has(c)) return;
        if (m.t === 'join' && !c.id) {
          if (humans() >= max) { c.send(JSON.stringify({ t: 'full' })); c.close(); return; }
          const p = S.addPlayer(world, { name: cleanName(m.name), loadout: m.loadout });
          c.id = p.id;
          c.send(JSON.stringify({ t: 'welcome', id: p.id, map: world.map, name }));
          world.events.push({ k: 'kf', msg: `${p.name} joined` });
          if (opts.onJoin) opts.onJoin(p);
          return;
        }
        if (!c.id) return;
        if (m.t === 'in') S.setInput(world, c.id, m);
        else if (m.t === 'act') S.act(world, c.id, m.a);
        else if (m.t === 'lo') S.setLoadout(world, c.id, m.loadout);
      },

      disconnect(c) {
        if (!clients.has(c)) return;
        clients.delete(c);
        if (!c.id) return;
        const p = world.players.get(c.id);
        if (p) world.events.push({ k: 'kf', msg: `${p.name} left` });
        if (opts.onLeave) opts.onLeave(p);
        S.removePlayer(world, c.id);
      },

      // Send one snapshot (with the given events) to every joined client.
      broadcast(events) {
        const base = S.snapshot(world);
        base.ev = events;
        for (const c of clients) {
          if (!c.id) continue;
          base.you = S.you(world, c.id);
          try { c.send(JSON.stringify(base)); } catch (e) { /* client went away */ }
        }
      }
    };
  }

  return { createHost, cleanName };
});
