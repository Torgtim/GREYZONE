// GREYZONE - input: rebindable keys/mouse, touch controls with movable layout, settings storage.
(function () {
  'use strict';

  const ACTIONS = [
    { id: 'up', name: 'Move up', hold: true }, { id: 'down', name: 'Move down', hold: true },
    { id: 'left', name: 'Move left', hold: true }, { id: 'right', name: 'Move right', hold: true },
    { id: 'attack', name: 'Attack', hold: true },
    { id: 'slot1', name: 'Slot 1' }, { id: 'slot2', name: 'Slot 2' }, { id: 'slot3', name: 'Slot 3' }, { id: 'slot4', name: 'Slot 4' }, { id: 'slot5', name: 'Slot 5' },
    { id: 'reload', name: 'Reload' }, { id: 'next', name: 'Next weapon' }, { id: 'prev', name: 'Previous weapon' },
    { id: 'score', name: 'Scoreboard', hold: true }, { id: 'menu', name: 'Menu' }
  ];
  const ACTION = Object.fromEntries(ACTIONS.map(a => [a.id, a]));

  const DEFAULT_BINDS = {
    up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
    attack: ['Mouse0', ''], slot1: ['Digit1', ''], slot2: ['Digit2', ''], slot3: ['Digit3', ''], slot4: ['Digit4', 'KeyQ'], slot5: ['Digit5', 'KeyE'],
    reload: ['KeyR', ''], next: ['WheelDown', ''], prev: ['WheelUp', ''], score: ['Tab', ''], menu: ['Escape', 'KeyP']
  };
  // touch layout: x,y in 0..1 of the screen, s = size as fraction of min(screen w,h)
  const DEFAULT_LAYOUT = [
    { type: 'stick', action: 'move', x: 0.14, y: 0.72, s: 0.34 },
    { type: 'stick', action: 'aim', x: 0.86, y: 0.72, s: 0.34 },
    { type: 'button', action: 'slot1', x: 0.6, y: 0.9, s: 0.14 },
    { type: 'button', action: 'slot2', x: 0.62, y: 0.68, s: 0.14 },
    { type: 'button', action: 'slot3', x: 0.69, y: 0.48, s: 0.14 },
    { type: 'button', action: 'slot4', x: 0.8, y: 0.36, s: 0.14 },
    { type: 'button', action: 'slot5', x: 0.93, y: 0.34, s: 0.14 },
    { type: 'button', action: 'reload', x: 0.47, y: 0.92, s: 0.1 },
    { type: 'button', action: 'score', x: 0.93, y: 0.07, s: 0.09 },
    { type: 'button', action: 'menu', x: 0.05, y: 0.08, s: 0.09 }
  ];

  // ---------------- settings ----------------
  const KEY = 'greyzone.settings.v1';
  const clone = o => JSON.parse(JSON.stringify(o));
  function loadSettings() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { s = {}; }
    const D = window.GDATA;
    return {
      name: s.name || 'Player' + Math.floor(Math.random() * 900 + 100),
      loadout: D.sanitizeLoadout(s.loadout || D.DEFAULT_LOADOUT),
      binds: Object.assign(clone(DEFAULT_BINDS), s.binds || {}),
      layout: Array.isArray(s.layout) && s.layout.length ? s.layout : clone(DEFAULT_LAYOUT),
      touch: s.touch || 'auto', autoFire: s.autoFire !== false, opacity: s.opacity || 0.55,
      servers: Array.isArray(s.servers) ? s.servers : [], bots: s.bots === undefined ? 5 : s.bots
    };
  }
  function saveSettings(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage unavailable */ } }

  // ---------------- key names ----------------
  function keyName(code) {
    if (!code) return '—';
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
    const map = { Mouse0: 'Left mouse', Mouse1: 'Middle mouse', Mouse2: 'Right mouse', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5', WheelUp: 'Wheel up', WheelDown: 'Wheel down', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', ShiftLeft: 'L Shift', ShiftRight: 'R Shift', ControlLeft: 'L Ctrl', ControlRight: 'R Ctrl', AltLeft: 'L Alt', AltRight: 'R Alt', Escape: 'Esc', Backquote: '`' };
    return map[code] || code;
  }

  // ---------------- input state ----------------
  const Input = {
    settings: null, down: new Set(), queue: [], capture: null, canvas: null, mouse: { x: 0, y: 0 }, active: false,
    touches: new Map(), sticks: { move: { x: 0, y: 0, on: false }, aim: { x: 0, y: 0, on: false, ang: 0 } }, heldButtons: new Set(), usingTouch: false, lastAim: 0,

    init(canvas, settings) {
      this.canvas = canvas; this.settings = settings;
      window.addEventListener('keydown', e => this.onPress(e.code, e), { passive: false });
      window.addEventListener('keyup', e => this.down.delete(e.code));
      window.addEventListener('mousedown', e => this.onPress('Mouse' + e.button, e));
      window.addEventListener('mouseup', e => this.down.delete('Mouse' + e.button));
      window.addEventListener('mousemove', e => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; if (e.movementX || e.movementY) this.usingTouch = false; });
      window.addEventListener('wheel', e => { const code = e.deltaY < 0 ? 'WheelUp' : 'WheelDown'; this.onPress(code, e); this.down.delete(code); }, { passive: false });
      window.addEventListener('contextmenu', e => { if (this.active || this.capture) e.preventDefault(); });
      window.addEventListener('blur', () => { this.down.clear(); this.heldButtons.clear(); });
      canvas.addEventListener('touchstart', e => this.touchStart(e), { passive: false });
      canvas.addEventListener('touchmove', e => this.touchMove(e), { passive: false });
      canvas.addEventListener('touchend', e => this.touchEnd(e), { passive: false });
      canvas.addEventListener('touchcancel', e => this.touchEnd(e), { passive: false });
    },

    onPress(code, e) {
      if (this.capture) {
        if (e && e.target && e.target.closest && e.target.closest('[data-cancel-capture]')) return;
        if (e) e.preventDefault();
        const cb = this.capture; this.capture = null; cb(code); return;
      }
      if (!this.active) return;
      if (e && (e.type === 'wheel' || code === 'Tab' || code === 'Space' || code.startsWith('Arrow') || code === 'Mouse2')) e.preventDefault();
      if (e && e.repeat) return;
      if (code.startsWith('Mouse') && e && e.target !== this.canvas) return;
      this.down.add(code);
      for (const a of ACTIONS) if (!a.hold && this.settings.binds[a.id].includes(code)) this.queue.push(a.id);
    },
    isDown(action) {
      if (this.heldButtons.has(action)) return true;
      const b = this.settings.binds[action];
      return b.some(c => c && this.down.has(c));
    },
    takeQueue() { const q = this.queue; this.queue = []; return q; },

    touchVisible() { const t = this.settings.touch; return t === 'on' || (t === 'auto' && (this.usingTouch || ('ontouchstart' in window && navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches))); },

    layoutRects(W, H) {
      const m = Math.min(W, H);
      return this.settings.layout.map((c, i) => ({ i, c, x: c.x * W, y: c.y * H, r: c.s * m / 2 }));
    },
    hit(x, y) {
      const rs = this.layoutRects(innerWidth, innerHeight);
      for (let k = rs.length - 1; k >= 0; k--) { const r = rs[k]; if (Math.hypot(x - r.x, y - r.y) <= r.r * (r.c.type === 'stick' ? 1.25 : 1.1)) return r; }
      return null;
    },
    touchStart(e) {
      if (!this.active) return;
      e.preventDefault(); this.usingTouch = true;
      for (const t of e.changedTouches) {
        const r = this.hit(t.clientX, t.clientY);
        if (!r) {
          // free-floating sticks: left half moves, right half aims
          const half = t.clientX < innerWidth / 2 ? 'move' : 'aim';
          if ([...this.touches.values()].some(v => v.stick === half)) continue;
          this.touches.set(t.identifier, { stick: half, ox: t.clientX, oy: t.clientY, r: Math.min(innerWidth, innerHeight) * 0.13 });
          this.sticks[half].on = true; this.sticks[half].float = { x: t.clientX, y: t.clientY };
          continue;
        }
        if (r.c.type === 'stick') {
          this.touches.set(t.identifier, { stick: r.c.action, ox: r.x, oy: r.y, r: r.r });
          this.sticks[r.c.action].on = true; this.sticks[r.c.action].float = null;
          this.moveStick(r.c.action, t.clientX - r.x, t.clientY - r.y, r.r);
        } else {
          this.touches.set(t.identifier, { button: r.c.action });
          const a = ACTION[r.c.action];
          if (a && a.hold) this.heldButtons.add(r.c.action); else this.queue.push(r.c.action);
        }
      }
    },
    moveStick(name, dx, dy, r) {
      const s = this.sticks[name], d = Math.hypot(dx, dy), k = d > r ? r / d : 1;
      s.x = dx * k / r; s.y = dy * k / r;
      if (name === 'aim' && d > r * 0.15) s.ang = Math.atan2(dy, dx);
    },
    touchMove(e) {
      if (!this.active) return;
      e.preventDefault();
      for (const t of e.changedTouches) {
        const tt = this.touches.get(t.identifier);
        if (tt && tt.stick) this.moveStick(tt.stick, t.clientX - tt.ox, t.clientY - tt.oy, tt.r);
      }
    },
    touchEnd(e) {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const tt = this.touches.get(t.identifier);
        if (!tt) continue;
        if (tt.stick) { const s = this.sticks[tt.stick]; s.x = s.y = 0; s.on = false; s.float = null; }
        if (tt.button) this.heldButtons.delete(tt.button);
        this.touches.delete(t.identifier);
      }
    },

    // Builds the per-frame input for the simulation
    sample(W, H) {
      let mx = (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0);
      let my = (this.isDown('down') ? 1 : 0) - (this.isDown('up') ? 1 : 0);
      const ms = this.sticks.move;
      if (ms.on) { mx += ms.x; my += ms.y; }
      let aim = this.lastAim, fire = this.isDown('attack');
      const as = this.sticks.aim;
      if (as.on && Math.hypot(as.x, as.y) > 0.15) { aim = as.ang; if (this.settings.autoFire && Math.hypot(as.x, as.y) > 0.55) fire = true; }
      else if (!this.usingTouch) aim = Math.atan2(this.mouse.y - H / 2, this.mouse.x - W / 2);
      this.lastAim = aim;
      return { mx, my, aim, fire };
    },

    // Draw touch controls (in game) with slot icons/cooldowns
    drawTouch(ctx, W, H, you) {
      if (!this.touchVisible()) return;
      const op = this.settings.opacity;
      for (const r of this.layoutRects(W, H)) drawControl(ctx, r, you, this.sticks, op, false, this.heldButtons);
      for (const name of ['move', 'aim']) {
        const s = this.sticks[name];
        if (s.on && s.float) { const r = Math.min(W, H) * 0.13; drawStickAt(ctx, s.float.x, s.float.y, r, s, op); }
      }
    }
  };

  function drawStickAt(ctx, x, y, r, st, op) {
    ctx.globalAlpha = op;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(x + (st ? st.x : 0) * r * 0.6, y + (st ? st.y : 0) * r * 0.6, r * 0.38, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }

  function actionLabel(a) { return { reload: 'R', score: '≡', menu: 'II', next: '›', prev: '‹', attack: '●', up: '↑', down: '↓', left: '←', right: '→' }[a] || ''; }

  function drawControl(ctx, r, you, sticks, op, editing, held) {
    const c = r.c;
    if (c.type === 'stick') {
      const st = sticks && !editing && sticks[c.action] && !sticks[c.action].float ? sticks[c.action] : null;
      drawStickAt(ctx, r.x, r.y, r.r, st, op);
      if (editing) { ctx.fillStyle = '#fff'; ctx.font = '600 12px Helvetica, Arial'; ctx.textAlign = 'center'; ctx.fillText(c.action === 'move' ? 'MOVE' : 'AIM', r.x, r.y + r.r + 16); }
      return;
    }
    ctx.globalAlpha = op;
    const pressed = held && held.has(c.action);
    ctx.fillStyle = pressed ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.45)'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = Math.min(1, op + 0.35);
    const m = /^slot(\d)$/.exec(c.action);
    if (m) {
      const i = +m[1] - 1, s = you && you.slots[i];
      if (s) {
        window.GREN.drawIcon(ctx, s.id, r.x - r.r * 0.75, r.y - r.r * 0.6, r.r * 1.5, r.r * 1.2, { outline: true });
        if (you.held === i) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x, r.y, r.r + 4, 0, 7); ctx.stroke(); }
        if (s.cd > 0 && s.ct > 0) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.arc(r.x, r.y, r.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (s.cd / s.ct)); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(r.r * 0.5)}px Helvetica, Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(Math.ceil(s.cd), r.x, r.y); ctx.textBaseline = 'alphabetic'; }
        const it = window.GDATA.ITEMS[s.id];
        ctx.font = `600 ${Math.max(9, Math.round(r.r * 0.28))}px Helvetica, Arial`; ctx.textAlign = 'center'; ctx.fillStyle = '#ddd';
        if (it.cat === 'gun') ctx.fillText(s.a, r.x, r.y + r.r * 0.82); else if (it.cat === 'heal') ctx.fillText('x' + s.c, r.x, r.y + r.r * 0.82);
      } else { ctx.fillStyle = '#777'; ctx.font = `600 ${Math.round(r.r * 0.5)}px Helvetica, Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(m[1], r.x, r.y); ctx.textBaseline = 'alphabetic'; }
    } else {
      ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(r.r * 0.7)}px Helvetica, Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(actionLabel(c.action), r.x, r.y + 1); ctx.textBaseline = 'alphabetic';
    }
    if (editing) { ctx.fillStyle = '#bbb'; ctx.font = '600 11px Helvetica, Arial'; ctx.textAlign = 'center'; ctx.fillText((ACTION[c.action] || {}).name || c.action, r.x, r.y + r.r + 14); }
    ctx.globalAlpha = 1;
  }

  // ---------------- layout editor ----------------
  const Editor = {
    open(canvas, settings, onClose, panel) {
      this.cv = canvas; this.s = settings; this.sel = -1; this.drag = null; this.onClose = onClose; this.panel = panel; this.on = true;
      this.down = e => {
        const p = point(e); const r = Input.hit(p.x, p.y);
        this.sel = r ? r.i : -1; this.syncPanel();
        if (r) { this.drag = { i: r.i, dx: p.x - r.x, dy: p.y - r.y }; e.preventDefault(); }
      };
      this.move = e => { if (!this.drag) return; e.preventDefault(); const p = point(e); const c = this.s.layout[this.drag.i]; c.x = clamp((p.x - this.drag.dx) / innerWidth, 0.02, 0.98); c.y = clamp((p.y - this.drag.dy) / innerHeight, 0.02, 0.98); };
      this.up = () => { if (this.drag) saveSettings(this.s); this.drag = null; };
      canvas.addEventListener('pointerdown', this.down); window.addEventListener('pointermove', this.move); window.addEventListener('pointerup', this.up);
      this.syncPanel(); this.loop();
    },
    close() {
      this.on = false;
      this.cv.removeEventListener('pointerdown', this.down); window.removeEventListener('pointermove', this.move); window.removeEventListener('pointerup', this.up);
      saveSettings(this.s); if (this.onClose) this.onClose();
    },
    syncPanel() { if (this.panel) this.panel(this.sel >= 0 ? this.s.layout[this.sel] : null); },
    loop() {
      if (!this.on) return;
      const c = this.cv.getContext('2d'), W = this.cv.width = innerWidth, H = this.cv.height = innerHeight;
      c.fillStyle = '#121212'; c.fillRect(0, 0, W, H);
      c.strokeStyle = '#1e1e1e'; c.lineWidth = 1; c.beginPath(); for (let x = 0; x < W; x += 40) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = 0; y < H; y += 40) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
      const you = { held: 0, slots: this.s.loadout.map(id => ({ id, a: (window.GDATA.ITEMS[id].mag || 0), c: window.GDATA.ITEMS[id].uses || 0, cd: 0, ct: 0 })) };
      for (const r of Input.layoutRects(W, H)) {
        drawControl(c, r, you, null, Math.max(0.6, this.s.opacity), true, null);
        if (r.i === this.sel) { c.strokeStyle = '#fff'; c.setLineDash([6, 4]); c.lineWidth = 1.5; c.beginPath(); c.arc(r.x, r.y, r.r + 8, 0, 7); c.stroke(); c.setLineDash([]); }
      }
      requestAnimationFrame(() => this.loop());
    }
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const point = e => ({ x: e.clientX, y: e.clientY });

  window.GIN = { Input, Editor, ACTIONS, ACTION, DEFAULT_BINDS, DEFAULT_LAYOUT, keyName, loadSettings, saveSettings, clone };
})();
