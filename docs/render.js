// GREYZONE - rendering: detailed greyscale item art, world, effects and HUD.
(function () {
  'use strict';
  const D = window.GDATA;
  // Only black, white and greys.
  const C = { k: '#000', d0: '#0e0e0e', d1: '#171717', d2: '#232323', d3: '#303030', m1: '#454545', m2: '#5a5a5a', m3: '#707070', l1: '#8f8f8f', l2: '#b0b0b0', l3: '#d2d2d2', w: '#fff', wood: '#646464', grain: '#525252' };
  const col = k => C[k] || k;

  // ---------------- drawing primitives ----------------
  function P(c, pts, fill, stroke) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke !== false) { c.strokeStyle = stroke || C.k; c.stroke(); }
  }
  function RR(c, x, y, w, h, r, fill, stroke) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke !== false) { c.strokeStyle = stroke || C.k; c.stroke(); }
  }
  function rect(c, x, y, w, h, fill, stroke) { RR(c, x, y, w, h, 0, fill, stroke); }
  function line(c, x1, y1, x2, y2, s, w) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = s || C.k; const o = c.lineWidth; if (w) c.lineWidth = w; c.stroke(); c.lineWidth = o; }
  function circ(c, x, y, r, fill, stroke) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke !== false) { c.strokeStyle = stroke || C.k; c.stroke(); } }
  function ell(c, x, y, rx, ry, fill, stroke) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke !== false) { c.strokeStyle = stroke || C.k; c.stroke(); } }
  function dots(c, x, y, w, h, step, color) { c.fillStyle = color; for (let i = x + step / 2; i < x + w; i += step) for (let j = y + step / 2; j < y + h; j += step) c.fillRect(i - 0.25, j - 0.25, 0.5, 0.5); }
  function railTeeth(c, x, y, w, color) { rect(c, x, y, w, 1.4, C.d1); c.fillStyle = color || C.m1; for (let i = x + 0.6; i < x + w - 0.6; i += 1.8) c.fillRect(i, y - 0.6, 1, 0.8); }
  function grain(c, pts, n) { c.save(); c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.clip(); c.strokeStyle = C.grain; const xs = pts.filter((_, i) => i % 2 === 0), ys = pts.filter((_, i) => i % 2 === 1); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); for (let k = 0; k < n; k++) { const y = y0 + (y1 - y0) * (k + 0.5) / n; c.beginPath(); c.moveTo(x0, y); c.bezierCurveTo(x0 + (x1 - x0) * 0.3, y - 1.2, x0 + (x1 - x0) * 0.6, y + 1.2, x1, y - 0.5); c.stroke(); } c.restore(); }

  // ---------------- long guns ----------------
  function drawStock(c, L, body, alt) {
    const S = L.stockLen || 0;
    switch (L.stock) {
      case 'rods':
        rect(c, -S, -8.6, S, 1.2, C.m2); rect(c, -S, -3.2, S, 1.2, C.m2);
        RR(c, -S - 2.5, -10, 3, 9.5, 1, C.d1); line(c, -S - 1, -9, -S - 1, -1.5, C.m1);
        break;
      case 'none': rect(c, -2, -9, 2.5, 8, C.d1); circ(c, -1, -5, 0.8, C.m2); break;
      case 'wood': {
        const pts = [0, -8.5, -S, -5, -S, 8, -S + 2.5, 9, -S * 0.55, 3.5, -9, 0.5, 0, 0];
        P(c, pts, C.wood); grain(c, pts, 5); rect(c, -S - 1.5, -5.2, 1.8, 13.5, C.d1);
        break;
      }
      case 'adj': {
        rect(c, -S * 0.8, -8.6, S * 0.8, 4.4, C.d3); for (let i = 1; i < 6; i++) line(c, -S * 0.8 + i * S * 0.12, -8.6, -S * 0.8 + i * S * 0.12, -7.6, C.m1);
        const pts = [-S, -10.5, -S + 15, -10.5, -S + 16, -6.5, -S + 15, -3, -S + 11, 2.5, -S, 6];
        P(c, pts, alt); rect(c, -S + 4, -8.5, 6, 2, C.d1); line(c, -S + 3, -2, -S + 12, -2, C.d1);
        rect(c, -S - 2, -11, 2.2, 17.5, C.d1); for (let y = -9; y < 5; y += 2.5) line(c, -S - 2, y, -S + 0.2, y, C.d3);
        break;
      }
      case 'fixed': {
        const pts = [0, -9, -S, -7.5, -S, 6, -S + 3, 8, -S * 0.4, 2.5, -5, 0.5, 0, 0];
        P(c, pts, body); for (let i = 1; i < 4; i++) line(c, -S * i / 4, -8.5 + i * 0.3, -S * i / 4, 0 + i * 1.5, C.d1);
        rect(c, -S - 2, -8, 2.2, 16, C.d1); line(c, -S + 4, -3, -10, -3.5, C.m1);
        break;
      }
      case 'barrett': {
        const pts = [0, -10, -S, -9, -S, 7, -S + 4, 8.5, -S + 11, 8.5, -S + 14, 2, -4, 0.5, 0, 0];
        P(c, pts, body); rect(c, -S + 3, -12, 14, 3, C.d1); line(c, -S + 5, -10.5, -S + 15, -10.5, C.m1);
        rect(c, -S + 6, 8.5, 2.5, 6, C.d3); rect(c, -S + 4, 14.5, 6.5, 1.6, C.d1);
        rect(c, -S - 2.5, -9.5, 2.8, 18, C.d1); circ(c, -S * 0.45, -3, 1.2, C.d1);
        break;
      }
      case 'sporter': {
        const butt = [2, -7.5, -S, -4.5, -S, 8.5, -S + 2.5, 9.5, -S * 0.45, 4, -12, 3, -6, 9.5, -1, 9, 3, 1];
        P(c, butt, C.wood); grain(c, butt, 5);
        const fe = L.rec + L.barrel * 0.5;
        const fore = [-1, -3.5, fe, -4, fe + 3, -2, fe, 1.5, L.rec * 0.6, 2.5, L.rec * 0.2, 3, -1, 3];
        P(c, fore, C.wood); grain(c, fore, 2);
        rect(c, -S - 1.6, -4.7, 1.9, 13.5, C.d1);
        dots(c, -4, 2, 6, 6, 1.2, C.grain);
        break;
      }
    }
  }

  function drawMag(c, L) {
    const R = L.rec, ML = L.magLen || 16, mx = L.magX || R * 0.55;
    switch (L.mag) {
      case 'stanag': P(c, [mx, 0, mx + 8, 0, mx + 9.8, ML, mx + 1.4, ML + 0.6], C.d1); for (let y = 3; y < ML - 1; y += 3) line(c, mx + 1 + y * 0.08, y, mx + 8 + y * 0.1, y, C.d3); rect(c, mx + 1, ML - 0.4, 9.2, 1.6, C.d2); break;
      case 'curved': {
        c.beginPath(); c.moveTo(mx, 0); c.lineTo(mx + 8, 0); c.quadraticCurveTo(mx + 9, ML * 0.6, mx + 15, ML); c.lineTo(mx + 7, ML + 1.8); c.quadraticCurveTo(mx + 1, ML * 0.65, mx, 0); c.closePath();
        c.fillStyle = C.d1; c.fill(); c.strokeStyle = C.k; c.stroke();
        for (let k = 1; k < 5; k++) { const f = k / 5; line(c, mx + f * f * 7.5, ML * f, mx + 8 + f * f * 6, ML * f - 0.6, C.d3); }
        break;
      }
      case 'box': rect(c, mx, 0, 9, ML, C.d1); rect(c, mx - 0.5, ML - 1, 10, 1.8, C.d2); line(c, mx + 2, 2, mx + 2, ML - 2, C.d3); break;
      case 'box8': rect(c, mx, 0, 15, ML, C.d1); rect(c, mx - 0.5, ML - 1.5, 16, 2.2, C.d2); for (let x = mx + 3; x < mx + 13; x += 3) line(c, x, 2, x, ML - 2.5, C.d3); break;
      case 'belt': {
        RR(c, mx - 3, 0.5, 18, 14, 1.2, C.d2); rect(c, mx - 3, 0.5, 18, 2.5, C.d1); line(c, mx, 6, mx + 12, 6, C.m1); line(c, mx, 9, mx + 12, 9, C.m1);
        for (let i = 0; i < 4; i++) { RR(c, mx - 6 - i * 0.3, -2 - i * 2.2, 2.6, 2, 0.5, C.l1); }
        break;
      }
    }
  }

  function drawReceiver(c, L, body, alt) {
    const R = L.rec;
    switch (L.recType) {
      case 'ar':
        rect(c, 0, -10, R, 6.5, body); P(c, [2, -3.5, R * 0.78, -3.5, R * 0.74, 0, R * 0.68, 1.6, R * 0.5, 1.6, R * 0.46, 0, 2, 0], body);
        rect(c, R * 0.45, -8.5, R * 0.2, 2.6, C.d0); circ(c, R * 0.74, -6, 1, C.m1); rect(c, -1.5, -10.5, 4, 1.5, C.m1);
        circ(c, 4, -2, 0.6, C.m2); circ(c, R * 0.7, -2, 0.6, C.m2); line(c, R * 0.2, -5, R * 0.4, -5, C.m1);
        break;
      case 'ak':
        P(c, [0, -9, R * 0.92, -9, R, -7.5, R, 0, 0, 0], body);
        c.beginPath(); c.moveTo(1, -9); c.quadraticCurveTo(R * 0.5, -11.5, R * 0.95, -9.2); c.strokeStyle = C.k; c.fillStyle = C.m1; c.fill(); c.stroke();
        rect(c, R * 0.45, -8.2, R * 0.35, 1.4, C.d0); line(c, R * 0.15, -4, R * 0.55, -5.5, C.l1, 0.9); circ(c, R * 0.85, -6.8, 1.1, C.m3);
        if (L.rivets) for (const x of [3, 6, R * 0.8, R * 0.9]) circ(c, x, -2, 0.55, C.l1, false);
        break;
      case 'scar':
        rect(c, 0, -10.5, R, 6.5, body); rect(c, 1, -4, R * 0.62, 4, alt); rect(c, R * 0.35, -8.6, R * 0.22, 2.5, C.d0);
        circ(c, R * 0.72, -7.2, 1.4, C.d1); line(c, 0, -6.5, R, -6.5, C.d1);
        break;
      case 'uzi':
        RR(c, 0, -10, R, 10, 0.8, body); for (let x = 2; x < R * 0.75; x += 1.6) line(c, x, -10, x, -8.2, C.d1);
        circ(c, R * 0.55, -10.8, 1.4, C.d1); rect(c, R * 0.62, -7.6, R * 0.2, 2.2, C.d0); line(c, 1, -4, R - 1, -4, C.m2); circ(c, 4, -2, 0.6, C.d1);
        break;
      case 'shot':
        RR(c, 0, -9.5, R, 9.5, 1.5, body); rect(c, R * 0.4, -7.5, R * 0.3, 3, C.d0); line(c, 2, -2, R - 2, -2, C.m1); circ(c, 4, -5, 0.6, C.m2); circ(c, R - 4, -5, 0.6, C.m2);
        break;
      case 'aa12':
        RR(c, 0, -12, R, 12, 1.5, body); for (let x = 4; x < R - 3; x += 3) line(c, x, -11, x, -8, C.d1); rect(c, R * 0.5, -6.8, R * 0.2, 2.6, C.d0); line(c, 1, -3.5, R - 1, -3.5, C.m1);
        break;
      case 'barrett':
        rect(c, 0, -11, R, 7.5, body); rect(c, 0, -3.5, R * 0.7, 3.5, body);
        for (let x = R * 0.45; x < R - 3; x += 4.5) RR(c, x, -9, 3, 3.5, 1.4, C.d0); rect(c, R * 0.12, -9, R * 0.18, 3, C.d0); circ(c, 3, -2, 0.7, C.m2); circ(c, R * 0.62, -2, 0.7, C.m2);
        break;
      case 'bolt':
        RR(c, 0, -9.2, R, 5.6, 2.6, body); line(c, 2, -8, R - 2, -8, C.m2);
        line(c, R * 0.28, -6, R * 0.2, 0.5, C.m3, 1.4); circ(c, R * 0.19, 1.4, 1.7, C.m2); rect(c, R * 0.45, -8.6, R * 0.25, 2.2, C.d0);
        break;
      case 'lmg':
        P(c, [0, -11, R * 0.72, -11, R * 0.72, -9, R, -9, R, 0, 0, 0], body);
        rect(c, 1, -12.2, R * 0.68, 1.6, C.d1); circ(c, 2, -11.5, 1, C.m1); for (let x = 4; x < R * 0.7; x += 3) line(c, x, -10.6, x, -8, C.d1);
        rect(c, R * 0.4, -6, R * 0.25, 2.4, C.d0); line(c, R * 0.75, -5, R * 0.9, -5, C.l1, 1);
        break;
      default:
        RR(c, 0, -10, R, 10, 1, body); rect(c, R * 0.45, -8, R * 0.18, 3, C.d0); line(c, 0, -4.5, R, -4.5, C.d1);
    }
  }

  function drawGrip(c, L) {
    if (L.stock === 'sporter') { // integrated grip: trigger + guard only
      const gx = L.rec * 0.2;
      c.beginPath(); c.moveTo(gx - 2, 3); c.quadraticCurveTo(gx + 1, 7, gx + 6, 6); c.lineTo(gx + 7, 2.8); c.strokeStyle = C.k; c.lineWidth *= 1.6; c.stroke(); c.lineWidth /= 1.6;
      line(c, gx + 2, 3, gx + 1.5, 5.5, C.m2, 0.8);
      return;
    }
    const gx = L.gripX || L.rec * 0.28;
    if (L.mag === 'grip') {
      rect(c, gx, 0, 8, 22, C.d1); rect(c, gx - 0.4, 21.5, 8.8, 2, C.d2);
      RR(c, gx + 0.5, 0.5, 7, 13, 1.2, C.d3); dots(c, gx + 1, 1.5, 6, 11, 1.4, C.m1);
    } else {
      P(c, [gx, 0, gx + 7.5, 0, gx + 5.5, 13.5, gx - 2.2, 12.6], C.d2); dots(c, gx - 0.5, 2, 7, 10, 1.4, C.m1); line(c, gx - 2.2, 12.6, gx + 5.5, 13.5, C.d1, 1.2);
    }
    const tx = gx + (L.mag === 'grip' ? 8 : 7.5);
    c.beginPath(); c.moveTo(tx, 0); c.quadraticCurveTo(tx + 1, 5, tx + 7.5, 5); c.lineTo(tx + 8, 0); c.strokeStyle = C.k; c.lineWidth *= 1.6; c.stroke(); c.lineWidth /= 1.6;
    c.beginPath(); c.moveTo(tx + 3, 0); c.quadraticCurveTo(tx + 3.6, 2, tx + 2.6, 3.6); c.strokeStyle = C.m3; c.stroke();
  }

  function drawHandguard(c, L, body, alt) {
    const H = L.hg || 0; if (!H) return;
    const hx = L.rec + (L.hgPos || 0);
    switch (L.hgType) {
      case 'rail':
        rect(c, hx, -11, H, 9.6, body); railTeeth(c, hx, -12.2, H); rect(c, hx, -1.6, H, 1.2, C.d1);
        for (let x = hx + 2; x < hx + H - 2; x += 3.2) RR(c, x, -8, 2, 3.5, 0.8, C.d0);
        break;
      case 'quad':
        rect(c, hx, -11, H, 9.6, body); railTeeth(c, hx, -12.2, H); railTeeth(c, hx, -7.2, H, C.d3); rect(c, hx, -1.6, H, 1.2, C.d1);
        break;
      case 'wood': {
        const lo = [hx, -6.4, hx + H, -6.4, hx + H - 1, -0.6, hx + 1.5, -0.2]; P(c, lo, C.wood); grain(c, lo, 2);
        const up = [hx + 1, -11, hx + H * 0.75, -11, hx + H * 0.75, -8, hx + 1, -8]; P(c, up, C.wood); grain(c, up, 1);
        for (let x = hx + 3; x < hx + H - 2; x += 3) line(c, x, -5.6, x, -1.4, C.grain);
        break;
      }
      case 'slim': RR(c, hx, -8.8, H, 7.6, 2.4, alt || body); for (let x = hx + 2; x < hx + H - 1; x += 2) line(c, x, -7.6, x, -2.4, C.d1); break;
      case 'pump': RR(c, hx, -4.6, H, 5.8, 1.8, C.d2); for (let x = hx + 1.5; x < hx + H - 1; x += 1.6) line(c, x, -4.2, x, 0.8, C.d0); break;
      case 'shroud': rect(c, hx, -10.4, H, 8.8, body); for (let x = hx + 2; x < hx + H - 3; x += 4) RR(c, x, -8.6, 3, 5, 1.4, C.d0); railTeeth(c, hx, -11.6, H); break;
      case 'lmg': RR(c, hx, -7.4, H, 7.4, 1.2, body); for (let x = hx + 1.5; x < hx + H - 1; x += 1.8) line(c, x, -2.2, x, 0, C.d1); break;
    }
    if (L.vfg) { const vx = hx + H * 0.45; RR(c, vx, -1.8, 4.2, 10, 1.6, C.d1); for (let y = 1; y < 8; y += 1.6) line(c, vx + 0.4, y, vx + 3.8, y, C.d3); }
  }

  function muzzleLen(L) { return { flash: 5, comp: 4.5, slant: 3.5, lugs: 3, nut: 2.2, barrett: 9, crown: 1.2, shroud: 2 }[L.muzzle] || 0; }
  function drawMuzzle(c, L, x) {
    const bh = L.barrelH || 2.4;
    switch (L.muzzle) {
      case 'flash': rect(c, x, -7.9, 5, 3.8, C.d1); for (let i = 1; i < 5; i++) line(c, x + i, -7.4, x + i, -4.6, C.m1); break;
      case 'comp': rect(c, x, -8.1, 4.5, 4.2, C.d1); RR(c, x + 1, -7.6, 1.2, 1.2, 0.3, C.m2); RR(c, x + 2.8, -7.6, 1.2, 1.2, 0.3, C.m2); break;
      case 'slant': P(c, [x, -7.6, x + 3.5, -7.6, x + 3, -4.4, x, -4.4], C.d1); break;
      case 'lugs': rect(c, x, -7.5, 3, 3, C.d1); line(c, x + 0.8, -8.3, x + 0.8, -3.7, C.m1); break;
      case 'nut': rect(c, x, -7.6, 2.2, 3.2, C.d2); for (let i = 0.4; i < 2.2; i += 0.6) line(c, x + i, -7.6, x + i, -4.4, C.m2); break;
      case 'barrett': rect(c, x, -9.5, 9, 7, C.d1); RR(c, x + 1.5, -8.2, 2.5, 4.4, 0.6, C.d0); RR(c, x + 5, -8.2, 2.5, 4.4, 0.6, C.d0); break;
      case 'crown': rect(c, x, -6 - bh / 2 - 0.3, 1.2, bh + 0.6, C.d2); break;
      case 'shroud': rect(c, x, -6 - bh / 2 - 0.4, 2, bh + 0.8, C.d0); break;
    }
  }

  function drawSights(c, L) {
    const R = L.rec;
    if (L.topRail) railTeeth(c, R * 0.05, L.recType === 'scar' ? -11.9 : -11.4, R * 0.9);
    const top = L.recType === 'scar' ? -12 : -11.5;
    switch (L.sight) {
      case 'reddot': { const x = R * 0.35; rect(c, x, top - 1.5, 7, 1.6, C.d1); RR(c, x + 0.5, top - 7, 6, 5.6, 1.6, C.d1); line(c, x + 3.5, top - 6, x + 3.5, top - 2.4, C.l2, 0.6); circ(c, x + 2, top - 4.5, 0.6, C.m3, false); break; }
      case 'holo': { const x = R * 0.3; RR(c, x, top - 7, 11, 6, 1, C.d2); rect(c, x + 2, top - 6, 6.5, 3.6, C.d0); line(c, x + 2, top - 6, x + 8.5, top - 6, C.l1, 0.5); line(c, x + 0.5, top - 1.5, x + 10.5, top - 1.5, C.d1); break; }
      case 'scope': {
        const x = L.recType === 'bolt' ? -2 : R * 0.05, y = top - 2;
        rect(c, x + 8, y - 3, 2.6, 3.4, C.d1); rect(c, x + 25, y - 3, 2.6, 3.4, C.d1);
        P(c, [x - 6, y - 9.5, x, y - 7.5, x, y - 3.5, x - 6, y - 1.5], C.d1);
        RR(c, x, y - 7.6, 34, 4.2, 2, C.d2); line(c, x + 1, y - 6.6, x + 33, y - 6.6, C.m2, 0.6);
        rect(c, x + 14, y - 10.4, 4.5, 2.8, C.d1); for (let i = 0.6; i < 4.5; i += 0.9) line(c, x + 14 + i, y - 10.4, x + 14 + i, y - 7.6, C.d3);
        P(c, [x + 34, y - 7.6, x + 41, y - 10.5, x + 41, y - 0.6, x + 34, y - 3.4], C.d1); line(c, x + 40.7, y - 9.8, x + 40.7, y - 1.3, C.l2, 0.8);
        break;
      }
      case 'diopter': circ(c, 3, top - 1.8, 2.2, C.d1); circ(c, 3, top - 1.8, 0.7, C.d0); rect(c, R + (L.hg || 0) - 2, top - 3, 2.4, 3.5, C.d1); break;
      case 'post': rect(c, 1, top - 1.5, 3, 2, C.d1); P(c, [L.rec + L.barrel - 3, -7, L.rec + L.barrel - 1, -7, L.rec + L.barrel - 1.4, -11, L.rec + L.barrel - 2.6, -11], C.d1); break;
      case 'bead': circ(c, L.rec + L.barrel - 1, -6 - (L.barrelH || 2.4) / 2 - 0.6, 0.8, C.l3); break;
      case 'ghost': circ(c, 3, top - 2.5, 2, false, C.d1); rect(c, 1, top - 0.6, 4, 1.2, C.d1); rect(c, L.rec + L.barrel - 3, -9.6, 2, 2.5, C.d1); break;
      case 'carry': { const x = R * 0.2; P(c, [x, -12, x + 2, -17, x + R * 0.55, -17, x + R * 0.6, -12], C.d2); RR(c, x + 3, -15.8, R * 0.5 - 2, 3, 1, C.d0); break; }
    }
    if (L.frontPost) { const x = L.rec + (L.hg || 0) + 1; rect(c, x, -9, 3, 2.5, C.d1); P(c, [x + 0.5, -9, x + 2.5, -9, x + 2, -14, x + 1, -14], C.d1); }
    if (L.carry) { const x = L.rec + L.barrel * 0.35; c.beginPath(); c.moveTo(x, -7.5); c.quadraticCurveTo(x + 5, -16, x + 10, -7.5); c.strokeStyle = C.d1; c.lineWidth *= 3; c.stroke(); c.lineWidth /= 3; }
    if (L.bipod) { const x = L.rec + L.barrel * (L.recType === 'barrett' ? 0.15 : 0.55); rect(c, x - 1.5, -5, 4, 2.5, C.d1); line(c, x, -3, x - 6, 15, C.d2, 1.6); line(c, x + 1, -3, x + 7, 15, C.d2, 1.6); rect(c, x - 7.5, 14.5, 3, 1.4, C.d1); rect(c, x + 5.5, 14.5, 3, 1.4, C.d1); }
  }

  function drawLongGun(c, L) {
    const body = col(L.body || 'd2'), alt = col(L.alt || L.body || 'd2');
    const R = L.rec, B = L.barrel, bh = L.barrelH || 2.4;
    drawStock(c, L, body, alt);
    drawMag(c, L);
    // barrel
    rect(c, R - 1, -6 - bh / 2, B + 1, bh, C.d1); line(c, R, -6 - bh / 2 + 0.5, R + B, -6 - bh / 2 + 0.5, C.m1, 0.5);
    if (L.mag === 'tube') { rect(c, R, -3.6, B * 0.82, 2.8, C.d2); circ(c, R + B * 0.82, -2.2, 1.4, C.d1); }
    if (L.gasTube) rect(c, R, -10.6, B * 0.6, 2.2, body);
    if (L.muzzle === 'shroud') { rect(c, R, -8.8, B, 5.6, C.d2); for (let x = R + 2; x < R + B - 1; x += 3) circ(c, x, -6, 0.9, C.d0); }
    drawReceiver(c, L, body, alt);
    drawGrip(c, L);
    drawHandguard(c, L, body, alt);
    drawMuzzle(c, L, R + B);
    drawSights(c, L);
    // sling swivel
    circ(c, -2, 1, 0.8, false, C.m2);
  }

  // ---------------- pistols & specials ----------------
  function drawPistol(c, L) {
    const S = L.slide, h = L.h, sc = col(L.slideCol), fc = col(L.frameCol), top = -9, bot = top + h;
    // grip
    const gpts = [1, bot, 10, bot, 7.5, bot + 14, -2.5, bot + 13];
    P(c, gpts, fc);
    if (L.woodGrip) { const p2 = [2.2, bot + 1.5, 8.6, bot + 1.5, 6.8, bot + 11.5, -0.8, bot + 11]; P(c, p2, C.wood); dots(c, 0, bot + 2, 8, 9, 1, C.grain); circ(c, 4.2, bot + 3.2, 0.6, C.m3); circ(c, 3, bot + 10, 0.6, C.m3); }
    else if (L.gripCol) { const p2 = [2.2, bot + 1.5, 8.6, bot + 1.5, 6.8, bot + 11.5, -0.8, bot + 11]; P(c, p2, col(L.gripCol)); for (let y = bot + 3; y < bot + 11; y += 1.4) line(c, 1, y, 8, y, C.m1); }
    if (L.stipple) dots(c, -1, bot + 2, 10, 10, 1.3, C.m1);
    rect(c, -2.6, bot + 12.8, 10.4, 1.8, C.d1);
    if (L.gripSafety) P(c, [1, bot, -2.5, bot - 0.5, -2.8, bot + 3, 0.2, bot + 2.5], fc);
    // frame
    P(c, [2, bot, S * 0.82, bot, S * 0.82, bot + 2.6, 15, bot + 2.6, 13, bot + 1, 2, bot + 1], fc);
    if (L.rail) for (let x = S * 0.5; x < S * 0.8; x += 1.8) line(c, x, bot + 2.6, x, bot + 1.6, C.d0);
    c.beginPath(); c.moveTo(10, bot); c.quadraticCurveTo(10.5, bot + 5, 16.5, bot + 4.8); c.lineTo(17, bot + 2.6); c.strokeStyle = C.k; c.lineWidth *= 1.6; c.stroke(); c.lineWidth /= 1.6;
    c.beginPath(); c.moveTo(12.5, bot); c.quadraticCurveTo(13.2, bot + 2, 12.2, bot + 3.4); c.strokeStyle = C.m3; c.stroke();
    // barrel tip
    rect(c, S - 1, top + 1.2, 1.8, 2.4, C.d0);
    // slide
    if (L.deagle) {
      P(c, [0, top, S, top, S + 1, top + 2, S + 1, bot, 0, bot], sc);
      line(c, 6, top + h * 0.55, S - 2, top + h * 0.55, C.m3); for (let x = 1; x < 6; x += 1.1) line(c, x, top + 1, x, bot - 1, C.m3);
      P(c, [S - 9, bot - 0.2, S - 2, bot - 0.2, S - 3, bot + 2.4, S - 8, bot + 2.4], fc);
    } else if (L.openSlide) {
      P(c, [0, top, S * 0.35, top, S * 0.42, top + 2.4, S * 0.88, top + 2.4, S * 0.92, top, S, top, S, bot, 0, bot], sc);
      rect(c, S * 0.42, top + 0.2, S * 0.46, 2.2, C.m3); line(c, S * 0.42, top + 1.1, S * 0.88, top + 1.1, C.l2, 0.5);
      for (let x = 1.2; x < 6.5; x += 1.1) line(c, x, top + 1.2, x, bot - 1, C.m1);
      circ(c, 4, top + 2.5, 0.9, C.m2);
    } else {
      RR(c, 0, top, S, h, 0.8, sc);
      for (let x = 1.2; x < 7; x += 1.1) line(c, x, top + 1, x, bot - 1, L.slideCol === 'm1' ? C.d2 : C.m1);
      rect(c, S * 0.42, top + 0.6, S * 0.22, 2, C.d0);
      if (L.slideCol === 'd1') line(c, S * 0.7, top + h * 0.6, S - 3, top + h * 0.6, C.d3);
    }
    if (L.topRail) railTeeth(c, 4, top - 1.4, S - 6);
    // sights
    rect(c, 1, top - 1.2, 2.4, 1.2, C.d1); rect(c, S - 3, top - 1, 1.6, 1, C.d1);
    // hammer
    if (L.hammer === 'spur') P(c, [-0.5, top + 2, -3, top - 0.5, -3.6, top + 0.4, -1.2, top + 3.5], C.m2);
    else if (L.hammer === 'round') { circ(c, -0.8, top + 2.2, 1.8, C.m1); }
    // slide stop / takedown
    circ(c, S * 0.55, bot + 1.3, 0.6, C.m3);
  }

  function drawRevolver(c, L) {
    const B = L.barrel, fc = col(L.frameCol);
    const g = [0, 0, 6.5, 0, 4.5, 13, 1, 15, -3, 14, -4, 8, -2, 3];
    P(c, g, C.wood); grain(c, g, 4); circ(c, 1.5, 7, 0.6, C.l1);
    P(c, [-1, -8, 16, -8, 16, -1, 7, 0, -1, 0], fc);
    RR(c, 4, -8.6, 11, 8.2, 1.5, C.l2); for (let y = -7; y < -1; y += 1.6) line(c, 4.5, y, 14.5, y, C.m2);
    line(c, 4.2, -4.5, 14.8, -4.5, C.m3);
    rect(c, 16, -8.4, B, 4.4, fc); rect(c, 16, -9.6, B, 1.4, C.m3); for (let x = 17; x < 16 + B; x += 1.5) line(c, x, -9.6, x, -8.4, C.m1);
    P(c, [16, -4, 16 + B * 0.65, -4, 16 + B * 0.7, -2.2, 16, -1.6], fc);
    rect(c, 16 + B - 0.6, -8.4, 0.8, 4.4, C.d0); P(c, [16 + B - 4, -9.6, 16 + B - 0.5, -9.6, 16 + B - 1, -12, 16 + B - 3, -12], C.d2);
    P(c, [0, -6.5, -3.5, -10, -4.5, -9, -1.5, -4.5], C.m2);
    c.beginPath(); c.moveTo(6, 0); c.quadraticCurveTo(7, 5, 13, 4.5); c.lineTo(13.5, 0); c.strokeStyle = C.k; c.lineWidth *= 1.6; c.stroke(); c.lineWidth /= 1.6;
    line(c, 9, 0, 8.6, 3, C.m3);
  }

  function drawP90(c, L) {
    const body = col(L.body);
    c.beginPath();
    const pts = [0, -6, 4, -11, 40, -11, 46, -8, 50, -6, 50, -2.5, 44, 0, 31, 1, 28, 8, 22, 12.5, 16, 12.5, 15, 5, 9, 5, 4, 10, 0, 10];
    c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath();
    c.ellipse(36, 4.5, 4.2, 2.4, 0, 0, Math.PI * 2, true);
    c.moveTo(25, 4); c.ellipse(21, 5, 3.2, 3.6, 0, 0, Math.PI * 2, true);
    c.fillStyle = body; c.fill('evenodd'); c.strokeStyle = C.k; c.stroke();
    rect(c, 5, -14.5, 35, 3.6, C.l1); for (let x = 7; x < 39; x += 1.4) line(c, x, -14, x, -11.4, C.m2); line(c, 5, -13, 40, -13, C.l3, 0.5);
    RR(c, 25, -20, 13, 5.6, 1.2, C.d1); circ(c, 35, -17.2, 0.8, C.m3);
    rect(c, 50, -5.6, 4, 2.4, C.d1); rect(c, 54, -5.4, 2, 2, C.d0);
    line(c, 2, 3, 12, 3, C.d1); dots(c, 1, -9, 6, 6, 1.4, C.m1);
  }

  function drawAUG(c, L) {
    const body = col(L.body);
    rect(c, 42, -7.2, 18, 2.4, C.d1); P(c, [60, -8, 64, -8, 64, -4, 60, -4], C.d1); for (let x = 61; x < 64; x += 0.9) line(c, x, -8, x, -4, C.m1);
    P(c, [0, -6, 3, -9, 40, -9, 44, -7.4, 44, -2, 30, 1, 10, 1, 4, 6, 0, 6], body);
    for (let x = 2; x < 10; x += 1.2) line(c, x, -8, x, 5, C.m1);
    rect(c, 12, 1, 7, 13, C.l1); for (let y = 3; y < 13; y += 1.5) line(c, 12.5, y, 18.5, y, C.m2);
    rect(c, 22, 1, 6, 11, C.d2); dots(c, 22.5, 2, 5, 9, 1.3, C.m1);
    c.beginPath(); c.moveTo(20, 1); c.lineTo(20, 13); c.quadraticCurveTo(26, 16, 33, 13); c.lineTo(34, 1); c.strokeStyle = C.k; c.lineWidth *= 2; c.stroke(); c.lineWidth /= 2;
    RR(c, 36, -1, 4, 10, 1.5, C.d2);
    rect(c, 12, -12, 3, 3, body); rect(c, 30, -12, 3, 3, body); RR(c, 10, -16, 26, 4.4, 2, C.d1); P(c, [36, -16, 41, -17.5, 41, -10.5, 36, -11.6], C.d1); line(c, 11, -15, 35, -15, C.m2, 0.6);
    rect(c, 24, -7.2, 8, 2.2, C.d0); circ(c, 6, -2, 0.8, C.d1);
  }

  // ---------------- blades ----------------
  function bladeProfile(L, BL) {
    const w = L.w;
    switch (L.shape) {
      case 'katana': { const k = 0.075 * BL; const c0 = u => -k * u * u; return { top: (x, u) => c0(u) - w / 2 * (1 - 0.15 * u), bot: (x, u) => c0(u) + w / 2 * (1 - 0.15 * u), tipStart: BL - w * 1.5, tipY: c0(1) - w * 0.35, single: true, hamon: true }; }
      case 'curved': { const k = 0.1 * BL; const c0 = u => -k * u * u; return { top: (x, u) => c0(u) - w / 2, bot: (x, u) => c0(u) + w / 2 * (1 - 0.2 * u), tipStart: BL - w * 1.4, tipY: c0(1) - w * 0.3, single: true }; }
      case 'scimitar': { const k = 0.15 * BL; const c0 = u => -k * Math.pow(u, 2.4); return { top: (x, u) => c0(u) - w * 0.4, bot: (x, u) => c0(u) + w * (0.4 + 0.6 * u), tipStart: BL - w * 1.6, tipY: c0(1) - w * 0.45, single: true }; }
      case 'cutlass': { const c0 = u => -0.05 * BL * u * u; return { top: (x, u) => c0(u) - w * 0.45, bot: (x, u) => c0(u) + w * (0.5 + 0.25 * u), tipStart: BL - w * 1.3, tipY: c0(1) - w * 0.4, single: true }; }
      case 'falchion': return { top: () => -w * 0.42, bot: (x, u) => w * (0.45 + 0.55 * u), tipStart: BL - w * 1.2, tipY: -w * 0.42, single: true };
      case 'broad': return { top: (x, u) => -w / 2 * (1 - 0.15 * u), bot: (x, u) => w / 2 * (1 - 0.15 * u), tipStart: BL - w * 1.1, tipY: 0 };
      case 'leaf': return { top: (x, u) => -w / 2 * (0.85 + 0.3 * Math.sin(u * 2.4)), bot: (x, u) => w / 2 * (0.85 + 0.3 * Math.sin(u * 2.4)), tipStart: BL - w * 1.6, tipY: 0 };
      case 'flame': return { top: (x, u) => -w / 2 * (1 - 0.25 * u) + (x > 16 ? Math.sin(x * 0.45) * 0.9 : 0), bot: (x, u) => w / 2 * (1 - 0.25 * u) + (x > 16 ? Math.sin(x * 0.45) * 0.9 : 0), tipStart: BL - w * 1.5, tipY: 0, ricasso: 14 };
      case 'rapier': return { top: (x, u) => -w / 2 * (1 - 0.5 * u), bot: (x, u) => w / 2 * (1 - 0.5 * u), tipStart: BL - 5, tipY: 0 };
      case 'estoc': return { top: (x, u) => -w / 2 * (1 - 0.4 * u), bot: (x, u) => w / 2 * (1 - 0.4 * u), tipStart: BL - 7, tipY: 0, diamond: true };
      case 'serrated': return { top: (x, u) => -w / 2 * (1 - 0.2 * u) - (x > 6 && x < BL - 10 ? (Math.floor(x / 2.2) % 2 ? 1.1 : 0) : 0), bot: (x, u) => w / 2 * (1 - 0.2 * u), tipStart: BL - w * 1.4, tipY: 0, n: 80 };
      case 'clip': return { top: (x, u) => u < 0.62 ? -w * 0.45 : -w * 0.45 + (u - 0.62) / 0.38 * w * 0.4, bot: (x, u) => w * 0.55 * (1 - Math.pow(u, 3)), tipStart: BL - 1, tipY: -w * 0.05, single: true };
      case 'drop': return { top: (x, u) => -w * 0.45 + Math.pow(u, 2.5) * w * 0.35, bot: (x, u) => w * 0.5 * (1 - Math.pow(u, 2.2)) + Math.sin(u * 3) * w * 0.12, tipStart: BL - 1, tipY: -w * 0.05, single: true };
      case 'dagger': return { top: (x, u) => -w / 2 * (1 - 0.8 * u), bot: (x, u) => w / 2 * (1 - 0.8 * u), tipStart: BL - 2, tipY: 0, diamond: true };
      case 'needle': return { top: (x, u) => -w / 2 * (1 - 0.85 * u), bot: (x, u) => w / 2 * (1 - 0.85 * u), tipStart: BL - 2, tipY: 0, diamond: true };
      case 'bfly': return { top: (x, u) => -w * 0.45, bot: (x, u) => w * 0.5 * (1 - Math.pow(u, 4)), tipStart: BL - 1.5, tipY: -w * 0.3, single: true };
      default: return { top: (x, u) => -w / 2 * (1 - 0.3 * u), bot: (x, u) => w / 2 * (1 - 0.3 * u), tipStart: BL - w * 1.5, tipY: 0 };
    }
  }

  function drawBlade(c, L, total) {
    const grip = L.grip, BL = total - grip - 4, w = L.w;
    const pr = bladeProfile(L, BL), n = pr.n || 24, x0 = 1.5;
    const tops = [], bots = [];
    for (let i = 0; i <= n; i++) { const x = x0 + (pr.tipStart - x0) * i / n, u = x / BL; tops.push(x, pr.top(x, u)); bots.push(x, pr.bot(x, u)); }
    const path = () => { c.beginPath(); c.moveTo(tops[0], tops[1]); for (let i = 2; i < tops.length; i += 2) c.lineTo(tops[i], tops[i + 1]); c.lineTo(BL, pr.tipY); for (let i = bots.length - 2; i >= 0; i -= 2) c.lineTo(bots[i], bots[i + 1]); c.closePath(); };
    path(); c.fillStyle = C.l1; c.fill();
    // bevel: lighter half
    c.save(); path(); c.clip();
    c.beginPath(); c.moveTo(tops[0], tops[1]); for (let i = 2; i < tops.length; i += 2) c.lineTo(tops[i], tops[i + 1]); c.lineTo(BL, pr.tipY);
    for (let i = tops.length - 2; i >= 0; i -= 2) c.lineTo(tops[i], (tops[i + 1] + bots[i + 1]) / 2 + (pr.single ? w * 0.15 : 0));
    c.closePath(); c.fillStyle = pr.single ? C.l2 : C.l3; c.fill();
    // edge shine
    c.beginPath(); c.moveTo(bots[0], bots[1] - 0.6); for (let i = 2; i < bots.length; i += 2) c.lineTo(bots[i], bots[i + 1] - 0.6); c.strokeStyle = C.w; c.lineWidth *= 0.8; c.stroke(); c.lineWidth /= 0.8;
    if (pr.hamon) { c.beginPath(); for (let i = 0; i < tops.length; i += 2) { const y = (tops[i + 1] + bots[i + 1]) / 2 + w * 0.12 + Math.sin(i * 0.9) * 0.4; if (i === 0) c.moveTo(tops[i], y); else c.lineTo(tops[i], y); } c.strokeStyle = C.w; c.stroke(); }
    if (L.fuller) line(c, x0 + 3, (pr.top(4, 0) + pr.bot(4, 0)) / 2, BL * 0.62, (pr.top(BL * 0.62, 0.62) + pr.bot(BL * 0.62, 0.62)) / 2, C.m2, Math.max(0.6, w * 0.18));
    if (pr.diamond) line(c, x0, 0, BL - 1, 0, C.m3, 0.5);
    if (L.ricasso || pr.ricasso) rect(c, x0, -w * 0.32, 10, w * 0.64, C.m2, false);
    c.restore();
    path(); c.strokeStyle = C.k; c.stroke();
    if (L.serrBase) { c.fillStyle = C.l2; for (let x = 4; x < 16; x += 2.4) P(c, [x, pr.top(x, x / BL), x + 1.2, pr.top(x, x / BL) - 1.6, x + 2.4, pr.top(x + 2.4, (x + 2.4) / BL)], C.l2); }
    if (L.ribs) line(c, 2, -w * 0.25, 9, -w * 0.25, C.d2, 0.8);
  }

  function drawGuard(c, L) {
    const w = L.w;
    switch (L.guard) {
      case 'cross': rect(c, -2, -w * 1.7, 4, w * 3.4, C.m2); circ(c, 0, -w * 1.7, 1.4, C.m1); circ(c, 0, w * 1.7, 1.4, C.m1); line(c, 0, -w * 1.5, 0, w * 1.5, C.m3, 0.5); break;
      case 'crossSpike': rect(c, -2, -w * 1.7, 4, w * 3.4, C.m1); P(c, [-2, -w * 1.7, 2, -w * 1.7, 5, -w * 2.3], C.l1); P(c, [-2, w * 1.7, 2, w * 1.7, 5, w * 2.3], C.l1); for (let y = -w * 1.4; y < w * 1.4; y += 2) circ(c, 0, y, 0.4, C.l2, false); break;
      case 'basket': for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(1, -w * 0.6 - k * 0.8); c.quadraticCurveTo(-L.grip * 0.5, -w * (2.2 + k * 0.25), -L.grip - 1, -w * 0.4); c.strokeStyle = C.m2; c.lineWidth *= 2.2; c.stroke(); c.lineWidth /= 2.2; } ell(c, 0, 0, 2.4, w * 1.1, C.m2); break;
      case 'claymore': line(c, 0, 0, 6, -w * 2.4, C.m1, 2.6); line(c, 0, 0, 6, w * 2.4, C.m1, 2.6); for (const s of [-1, 1]) { circ(c, 6.5, s * w * 2.5, 1.1, C.m2); circ(c, 7.5, s * w * 2.2, 1.1, C.m2); circ(c, 5.6, s * w * 2.8, 1.1, C.m2); } rect(c, -2, -w * 0.8, 4, w * 1.6, C.m2); break;
      case 'zwei': rect(c, -2, -w * 2.2, 4, w * 4.4, C.m2); circ(c, -1, -w * 2.2, 1.6, C.m1); circ(c, -1, w * 2.2, 1.6, C.m1); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(14, s * w * 0.55); c.quadraticCurveTo(16, s * w * 1.6, 12, s * w * 1.8); c.strokeStyle = C.m1; c.lineWidth *= 2.2; c.stroke(); c.lineWidth /= 2.2; } break;
      case 'roman': ell(c, 0, 0, 2.6, w * 0.95, C.m2); ell(c, -0.2, 0, 1.4, w * 0.7, false, C.m3); break;
      case 'tsuba': ell(c, 0, 0, 1.8, w * 1.6, C.d2); ell(c, 0, 0, 1, w * 1.2, false, C.m1); rect(c, 1.6, -w * 0.55, 3, w * 1.1, C.l2); break;
      case 'swept': rect(c, -1.5, -w * 3.4, 3, w * 6.8, C.m2); for (const k of [1, 2]) { c.beginPath(); c.moveTo(0, w * 3.4); c.bezierCurveTo(-L.grip * 0.3, w * (4 + k * 1.5), -L.grip * 0.8, w * (3 + k), -L.grip - 1, w * 0.8); c.strokeStyle = C.m2; c.lineWidth *= 1.8; c.stroke(); c.lineWidth /= 1.8; } ell(c, 2.5, 0, 1.6, w * 2, false, C.m2); break;
      case 'stirrup': c.beginPath(); c.moveTo(0, w * 0.9); c.quadraticCurveTo(-L.grip * 0.5, w * 3.4, -L.grip - 1, w * 0.7); c.strokeStyle = C.m2; c.lineWidth *= 2.4; c.stroke(); c.lineWidth /= 2.4; rect(c, -1.5, -w * 1.3, 3, w * 2.4, C.m2); break;
      case 'cup': c.beginPath(); c.ellipse(-2, w * 0.4, 4.5, w * 1.8, 0, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fillStyle = C.m2; c.fill(); c.strokeStyle = C.k; c.stroke(); c.beginPath(); c.moveTo(0, w * 2); c.quadraticCurveTo(-L.grip * 0.5, w * 3, -L.grip - 1, w * 0.6); c.strokeStyle = C.m2; c.lineWidth *= 2; c.stroke(); c.lineWidth /= 2; break;
      case 'knife': rect(c, -1.2, -w * 0.75, 2.6, w * 1.5, C.m2); break;
    }
  }

  function drawHilt(c, L) {
    const g = L.grip;
    if (L.bfly) {
      rect(c, -g, -2.3, g, 2, C.m2); rect(c, -g, 0.3, g, 2, C.m2); for (let x = -g + 2; x < -1; x += 2.5) { circ(c, x, -1.3, 0.5, C.d1); circ(c, x, 1.3, 0.5, C.d1); }
      line(c, -g - 2, 0, -g, 0, C.l1, 0.8); return;
    }
    RR(c, -g, -2.2, g, 4.4, 1.4, L.woodGrip ? C.wood : C.d2);
    if (L.wrap) { c.save(); c.beginPath(); c.rect(-g, -2.2, g, 4.4); c.clip(); for (let x = -g; x < 2; x += 2.6) { line(c, x, -2.2, x + 2.6, 2.2, C.l1, 0.7); line(c, x, 2.2, x + 2.6, -2.2, C.l1, 0.7); } c.restore(); }
    else if (L.tape) { for (let x = -g + 1; x < 0; x += 2.2) rect(c, x, -2.4, 1.2, 4.8, C.m3, false); }
    else if (L.ribs) { for (let x = -g + 1.5; x < -0.5; x += 1.8) line(c, x, -2.2, x, 2.2, C.d0); }
    else if (L.woodGrip) { circ(c, -g * 0.3, 0, 0.6, C.l2); circ(c, -g * 0.75, 0, 0.6, C.l2); }
    else for (let x = -g + 1; x < 0; x += 1.6) line(c, x, -2.2, x + 1.2, 2.2, C.d0);
    const px = -g;
    switch (L.pommel) {
      case 'disc': circ(c, px - 1.5, 0, 2.8, C.m2); circ(c, px - 1.5, 0, 1.2, false, C.m3); break;
      case 'wheel': circ(c, px - 1.6, 0, 3.2, C.m2); circ(c, px - 1.6, 0, 1.8, C.m1); break;
      case 'pear': ell(c, px - 2.4, 0, 3, 2.6, C.m2); break;
      case 'ball': circ(c, px - 1.6, 0, 2.2, C.m2); break;
      case 'spike': circ(c, px - 1.5, 0, 2.6, C.m1); P(c, [px - 3.5, -1.4, px - 9, 0, px - 3.5, 1.4], C.l1); break;
      case 'kashira': rect(c, px - 2, -2.5, 2.2, 5, C.d1); break;
      case 'cap': RR(c, px - 2.5, -2.6, 3, 5.2, 1.2, C.m2); break;
      case 'hook': c.beginPath(); c.moveTo(px, -2); c.quadraticCurveTo(px - 4, -2, px - 4.5, 3); c.lineTo(px - 2.5, 3); c.quadraticCurveTo(px - 2, 0, px, 1); c.closePath(); c.fillStyle = C.m2; c.fill(); c.strokeStyle = C.k; c.stroke(); break;
      case 'butt': rect(c, px - 1.6, -2.4, 1.8, 4.8, C.m2); circ(c, px - 0.7, 0, 0.5, C.d1); break;
    }
  }

  function drawSword(c, item) { const L = item.look; drawBlade(c, L, item.len); drawHilt(c, L); drawGuard(c, L); }

  // ---------------- blunt / axe ----------------
  function drawBlunt(c, item) {
    const n = item.len, k = item.look.kind;
    if (k === 'pole') {
      rect(c, -14, -2.4, n + 14, 4.8, C.m2); line(c, -13, -1.4, n - 1, -1.4, C.l1, 0.7); line(c, -13, 1.4, n - 1, 1.4, C.d3, 0.7);
      rect(c, -15, -2.8, 2.2, 5.6, C.d2); rect(c, n - 1, -2.8, 2.2, 5.6, C.d2);
      for (const x of [n * 0.3, n * 0.55, n * 0.8]) { line(c, x, -2.4, x + 1.5, 2.4, C.m1, 0.5); circ(c, x + 4, 0.4, 0.6, C.d3, false); }
    } else if (k === 'sledge') {
      rect(c, -14, -1.8, n - 2, 3.6, C.wood); grain(c, [-14, -1.8, n - 16, -1.8, n - 16, 1.8, -14, 1.8], 2);
      for (let x = -13; x < -2; x += 1.6) line(c, x, -1.8, x + 1, 1.8, C.d1);
      RR(c, n - 20, -10, 13, 20, 1.5, C.m1); rect(c, n - 22, -9, 2.2, 18, C.m2); rect(c, n - 7.2, -9, 2.2, 18, C.m2);
      line(c, n - 19, -9, n - 8, -9, C.l1, 0.6); circ(c, n - 13.5, 0, 1.2, C.d2);
    } else if (k === 'bat') {
      c.beginPath(); c.moveTo(-14, -1.6); c.lineTo(n * 0.25, -1.8); c.quadraticCurveTo(n * 0.55, -4, n - 2, -4.2); c.quadraticCurveTo(n + 1, -4.2, n + 1, 0); c.quadraticCurveTo(n + 1, 4.2, n - 2, 4.2); c.quadraticCurveTo(n * 0.55, 4, n * 0.25, 1.8); c.lineTo(-14, 1.6); c.closePath();
      c.fillStyle = C.l1; c.fill(); c.strokeStyle = C.k; c.stroke();
      line(c, n * 0.3, -1, n - 3, -2.6, C.l2, 0.8);
      ell(c, -15, 0, 1.6, 2.8, C.m2);
      for (let x = -13; x < -1; x += 1.3) line(c, x, -1.6, x + 0.8, 1.6, C.d2);
    } else if (k === 'crowbar') {
      rect(c, -14, -1.6, n - 6, 3.2, C.d3); line(c, -13, -0.8, n - 20, -0.8, C.m3, 0.6);
      P(c, [-14, -1.6, -18, -0.4, -18, 0.4, -14, 1.6], C.d2);
      c.beginPath(); c.moveTo(n - 20, -1.6); c.quadraticCurveTo(n - 6, -1.6, n - 4, -9); c.quadraticCurveTo(n - 4.5, -13, n - 9, -13.5); c.lineTo(n - 9, -11); c.quadraticCurveTo(n - 6.5, -10.5, n - 7, -8.5); c.quadraticCurveTo(n - 9, 1.6, n - 20, 1.6); c.closePath();
      c.fillStyle = C.d3; c.fill(); c.strokeStyle = C.k; c.stroke(); line(c, n - 9, -13.2, n - 7.5, -11.8, C.d0, 0.6);
    } else if (k === 'axe') {
      rect(c, -14, -2, n, 4, C.wood); grain(c, [-14, -2, n - 14, -2, n - 14, 2, -14, 2], 2);
      const hx = n - 22;
      P(c, [hx, -3.5, hx + 9, -3.5, hx + 14, -15, hx + 1, -16.5], C.m1);
      P(c, [hx + 1, -16.5, hx + 14, -15, hx + 13.2, -13, hx + 1.2, -14.4], C.l2);
      P(c, [hx + 1.5, 3, hx + 8, 3, hx + 5, 12], C.m1);
      rect(c, hx - 0.5, -4, 10, 8, C.m2); circ(c, hx + 4.5, 0, 0.9, C.d2);
      rect(c, -15, -2.4, 2, 4.8, C.d2);
    }
  }

  // ---------------- heals ----------------
  function drawHeal(c, item) {
    const k = item.look.kind;
    c.font = 'bold 3px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
    switch (k) {
      case 'pills': RR(c, -14, -8, 28, 16, 1, C.l3); rect(c, -14, -8, 28, 4, C.m1); c.fillStyle = C.k; c.fillText('PARACET', 0, 1); c.font = '2px Arial'; c.fillText('500 mg', 0, 5); ell(c, 10, -11, 3, 1.6, C.w); ell(c, 4, -12.5, 3, 1.6, C.l2); break;
      case 'bandage': RR(c, -12, -7, 14, 14, 2, C.l3); ell(c, 2, 0, 3, 7, C.l2); ell(c, 2, 0, 1.2, 3, C.l1); rect(c, 2, -2.5, 14, 5, C.l2); RR(c, -6, -9, 5, 18, 1, C.d2); line(c, -10, -4, -2, -4, C.l1); line(c, -10, 4, -2, 4, C.l1); break;
      case 'splint': RR(c, -16, -6, 32, 12, 2, C.m3); for (let y = -4; y <= 4; y += 2) line(c, -15, y, 15, y, C.m2); line(c, -4, -6, -4, 6, C.d2, 0.8); line(c, 6, -6, 6, 6, C.d2, 0.8); c.fillStyle = C.k; c.fillText('SAM', 11, -3.5); break;
      case 'tourniquet': ell(c, -2, 2, 11, 7, false, C.d2); c.lineWidth *= 6; ell(c, -2, 2, 11, 7, false, C.d3); c.lineWidth /= 6; rect(c, -14, -6, 18, 3, C.m2); line(c, -10, -4.5, 4, -4.5, C.l1, 0.5); RR(c, 5, -7, 9, 5, 1, C.d1); line(c, 9.5, -7, 9.5, -2, C.m2); break;
      case 'gauze': P(c, [-13, -10, 13, -10, 13, 10, -13, 10], C.m3); P(c, [10, -10, 13, -7, 13, -10], C.l2); rect(c, -11, -6, 22, 6, C.d2); c.fillStyle = C.w; c.fillText('QuikClot', 0, -3); c.fillStyle = C.k; c.font = '2px Arial'; c.fillText('COMBAT GAUZE', 0, 4); break;
      case 'granules': RR(c, -9, -12, 18, 22, 1, C.l2); rect(c, -9, -12, 18, 5, C.m1); c.fillStyle = C.w; c.fillText('CELOX', 0, -9.5); for (let i = 0; i < 18; i++) circ(c, -6 + (i * 7) % 12, -3 + (i * 5) % 11, 0.5, C.m2, false); break;
      case 'epipen': RR(c, -16, -3, 26, 6, 2.5, C.l2); RR(c, 10, -3, 6, 6, 1.2, C.d2); rect(c, -8, -3, 12, 6, C.m2); c.fillStyle = C.w; c.fillText('EpiPen', -2, 0.2); rect(c, -16, -1.5, 2, 3, C.d1); break;
      case 'morphine': RR(c, -16, -2.6, 28, 5.2, 2.6, C.m3); rect(c, -6, -2.6, 9, 5.2, C.d1); c.fillStyle = C.w; c.font = 'bold 2.2px Arial'; c.fillText('MORPHINE', -1.5, 0.2); circ(c, 12, 0, 2.8, C.d2); line(c, -16, 0, -19, 0, C.l2, 0.6); break;
      case 'ifak': RR(c, -14, -10, 28, 20, 3, C.d3); line(c, -12, -6, 12, -6, C.m2, 0.6); rect(c, -3, -4, 6, 12, C.l2); rect(c, -6, -1, 12, 6, C.l2); rect(c, -6, -11, 12, 2.5, C.d1); c.fillStyle = C.l1; c.font = 'bold 2.6px Arial'; c.fillText('IFAK', 9, -8); break;
      case 'cls': RR(c, -18, -10, 36, 22, 3, C.d3); c.beginPath(); c.moveTo(-8, -10); c.quadraticCurveTo(0, -18, 8, -10); c.strokeStyle = C.d1; c.lineWidth *= 3; c.stroke(); c.lineWidth /= 3; rect(c, -3, -6, 6, 14, C.l2); rect(c, -7, -2, 14, 6, C.l2); line(c, -16, 8, 16, 8, C.m2); c.fillStyle = C.l1; c.font = 'bold 2.6px Arial'; c.fillText('CLS', 12, -6); break;
    }
  }

  // ---------------- abilities ----------------
  function drawAbility(c, id, s, color) {
    // s = half size; draws a white-ish symbol centered at 0,0
    c.save(); c.strokeStyle = color || C.w; c.fillStyle = color || C.w; c.lineWidth = s * 0.12; c.lineCap = 'round'; c.lineJoin = 'round';
    const L = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1 * s, y1 * s); c.lineTo(x2 * s, y2 * s); c.stroke(); };
    switch (id) {
      case 'dash': for (const y of [-0.4, 0, 0.4]) L(-0.8, y, 0.1 - Math.abs(y) * 0.6, y); c.beginPath(); c.moveTo(0.2 * s, -0.6 * s); c.lineTo(0.8 * s, 0); c.lineTo(0.2 * s, 0.6 * s); c.stroke(); break;
      case 'stab': L(-0.8, 0.8, 0.7, -0.7); L(-0.5, 0.2, -0.2, 0.5); L(0.7, -0.7, 0.85, -0.85); break;
      case 'blink': c.setLineDash([s * 0.15, s * 0.15]); c.beginPath(); c.arc(-0.35 * s, 0, 0.35 * s, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(0.45 * s, 0, 0.3 * s, 0, Math.PI * 2); c.fill(); L(-0.05, 0, 0.1, 0); break;
      case 'shoot3': L(-0.8, -0.1, 0.1, -0.1); L(-0.6, -0.1, -0.7, 0.5); for (const x of [0.35, 0.6, 0.85]) { c.beginPath(); c.arc(x * s, -0.1 * s, 0.07 * s, 0, 7); c.fill(); } break;
      case 'block': c.beginPath(); c.moveTo(0, -0.8 * s); c.lineTo(0.65 * s, -0.5 * s); c.quadraticCurveTo(0.6 * s, 0.5 * s, 0, 0.85 * s); c.quadraticCurveTo(-0.6 * s, 0.5 * s, -0.65 * s, -0.5 * s); c.closePath(); c.stroke(); break;
      case 'heal': L(0, -0.6, 0, 0.6); L(-0.6, 0, 0.6, 0); break;
      case 'stun': L(-0.7, 0.6, 0.8, -0.5); L(-0.7, 0.6, 0.9, 0.3); L(-0.7, 0.6, 0.4, -0.9); c.beginPath(); c.arc(-0.7 * s, 0.6 * s, 0.15 * s, 0, 7); c.fill(); break;
      case 'minions': for (const [x, y] of [[-0.45, 0.3], [0.45, 0.3], [0, -0.35]]) { c.beginPath(); c.arc(x * s, y * s, 0.25 * s, 0, 7); c.stroke(); } break;
      case 'detonate': for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; L(Math.cos(a) * 0.25, Math.sin(a) * 0.25, Math.cos(a) * 0.85, Math.sin(a) * 0.85); } c.beginPath(); c.arc(0, 0, 0.15 * s, 0, 7); c.fill(); break;
      case 'knockback': L(-0.15, 0, -0.85, 0); L(0.15, 0, 0.85, 0); c.beginPath(); c.moveTo(-0.55 * s, -0.35 * s); c.lineTo(-0.85 * s, 0); c.lineTo(-0.55 * s, 0.35 * s); c.stroke(); c.beginPath(); c.moveTo(0.55 * s, -0.35 * s); c.lineTo(0.85 * s, 0); c.lineTo(0.55 * s, 0.35 * s); c.stroke(); break;
      case 'execute': c.beginPath(); c.arc(0, -0.15 * s, 0.55 * s, Math.PI * 0.85, Math.PI * 2.15); c.lineTo(0.35 * s, 0.7 * s); c.lineTo(-0.35 * s, 0.7 * s); c.closePath(); c.stroke(); c.beginPath(); c.arc(-0.22 * s, -0.1 * s, 0.13 * s, 0, 7); c.arc(0.22 * s, -0.1 * s, 0.13 * s, 0, 7); c.fill(); break;
    }
    c.restore();
  }

  // ---------------- sprite cache ----------------
  // local grip (hand) points for each item drawing
  function gripOf(it) {
    const L = it.look;
    if (it.cat === 'melee') {
      if (L.kind === 'blade') return [-L.grip * 0.45, 0];
      return [-7, 0];
    }
    if (it.cat !== 'gun') return [0, 0];
    if (L.kind === 'pistol') return [4, -9 + L.h + 5];
    if (L.kind === 'revolver') return [2, 5];
    if (L.kind === 'p90') return [19, 7];
    if (L.kind === 'aug') return [25, 6];
    if (L.stock === 'sporter') return [L.rec * 0.1, 6];
    return [(L.gripX || L.rec * 0.28) + 3, 5];
  }
  function drawItemLocal(c, it) {
    if (it.cat === 'gun') {
      const k = it.look.kind;
      if (k === 'pistol') drawPistol(c, it.look); else if (k === 'revolver') drawRevolver(c, it.look);
      else if (k === 'p90') drawP90(c, it.look); else if (k === 'aug') drawAUG(c, it.look); else drawLongGun(c, it.look);
    } else if (it.cat === 'melee') { if (it.look.kind === 'blade') drawSword(c, it); else if (it.look.kind !== 'fists') drawBlunt(c, it); }
    else if (it.cat === 'heal') drawHeal(c, it);
  }

  const sprites = {};
  function sprite(id) {
    if (sprites[id]) return sprites[id];
    const it = D.ITEMS[id];
    if (!it || it.cat === 'ability' || (it.look && it.look.kind === 'fists')) return (sprites[id] = null);
    const K = 6, W = 1500, H = 560, OX = 330, OY = 280;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    c.setTransform(K, 0, 0, K, OX, OY); c.lineWidth = 0.45; c.lineJoin = 'round';
    drawItemLocal(c, it);
    const data = c.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(W, x1 + 5); y1 = Math.min(H, y1 + 5);
    const out = document.createElement('canvas'); out.width = x1 - x0; out.height = y1 - y0;
    out.getContext('2d').drawImage(cv, -x0, -y0);
    // outlined version for the dark game floor
    const PAD = 16, tint = document.createElement('canvas'); tint.width = out.width; tint.height = out.height;
    const tc = tint.getContext('2d'); tc.drawImage(out, 0, 0); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = '#8c8c8c'; tc.fillRect(0, 0, tint.width, tint.height);
    const ol = document.createElement('canvas'); ol.width = out.width + PAD * 2; ol.height = out.height + PAD * 2;
    const oc = ol.getContext('2d');
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; oc.drawImage(tint, PAD + Math.cos(a) * 13, PAD + Math.sin(a) * 13); }
    oc.drawImage(out, PAD, PAD);
    const g = gripOf(it);
    return (sprites[id] = { cv: out, ol, PAD, w: out.width, h: out.height, gx: g[0] * K + OX - x0, gy: g[1] * K + OY - y0, K });
  }

  // Draws an item icon fitted into a box (UI)
  function drawIcon(ctx, id, x, y, w, h, opts) {
    const it = D.ITEMS[id];
    if (!it) return;
    if (it.cat === 'ability') {
      ctx.save(); ctx.translate(x + w / 2, y + h / 2); drawAbility(ctx, id, Math.min(w, h) * 0.38, opts && opts.color); ctx.restore(); return;
    }
    const s = sprite(id);
    if (!s) return;
    const ol = opts && opts.outline, img = ol ? s.ol : s.cv, iw = img.width, ih = img.height;
    const sc = Math.min(w / iw, h / ih) * ((opts && opts.fill) || 0.92);
    ctx.save(); ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, x + (w - iw * sc) / 2, y + (h - ih * sc) / 2, iw * sc, ih * sc);
    ctx.restore();
  }

  // ---------------- world rendering ----------------
  const effects = [];
  function addEvents(evs, now, view) {
    for (const e of evs) {
      switch (e.k) {
        case 'tr': effects.push({ k: 'tr', t: now, d: 0.09, e }); break;
        case 'bm': effects.push({ k: 'bm', t: now, d: 0.45, e }); break;
        case 'hit': effects.push({ k: 'hit', t: now, d: 0.5, e }); break;
        case 'die': effects.push({ k: 'die', t: now, d: 0.7, e, parts: Array.from({ length: e.m ? 8 : 16 }, () => [Math.random() * 6.28, 40 + Math.random() * 120]) }); break;
        case 'ex': effects.push({ k: 'ex', t: now, d: 0.6, e }); break;
        case 'bk': effects.push({ k: 'bk', t: now, d: 0.3, e }); break;
        case 'hl': effects.push({ k: 'hl', t: now, d: 0.9, e }); break;
        case 'ds': effects.push({ k: 'ds', t: now, d: 0.3, e }); break;
        case 'bl': effects.push({ k: 'bl', t: now, d: 0.4, e }); break;
        case 'kb': effects.push({ k: 'kb', t: now, d: 0.4, e }); break;
        case 'xe': effects.push({ k: 'xe', t: now, d: 0.6, e }); break;
        case 'sp': effects.push({ k: 'sp', t: now, d: 0.5, e }); break;
        case 'mz': effects.push({ k: 'mz', t: now, d: 0.05, e }); break;
      }
    }
    if (effects.length > 600) effects.splice(0, effects.length - 600);
  }

  function drawFloor(ctx, map, cam, W, H) {
    ctx.fillStyle = '#0d0d0d'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
    ctx.fillStyle = '#161616'; ctx.fillRect(0, 0, map.w, map.h);
    ctx.strokeStyle = '#1d1d1d'; ctx.lineWidth = 1;
    const vx0 = cam.x - W / 2 / cam.z, vx1 = cam.x + W / 2 / cam.z, vy0 = cam.y - H / 2 / cam.z, vy1 = cam.y + H / 2 / cam.z;
    ctx.beginPath();
    for (let x = Math.max(0, Math.floor(vx0 / 80) * 80); x <= Math.min(map.w, vx1); x += 80) { ctx.moveTo(x, Math.max(0, vy0)); ctx.lineTo(x, Math.min(map.h, vy1)); }
    for (let y = Math.max(0, Math.floor(vy0 / 80) * 80); y <= Math.min(map.h, vy1); y += 80) { ctx.moveTo(Math.max(0, vx0), y); ctx.lineTo(Math.min(map.w, vx1), y); }
    ctx.stroke();
    ctx.restore();
  }
  function drawWalls(ctx, map) {
    for (const w of map.walls) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(w[0] + 7, w[1] + 9, w[2], w[3]); }
    for (const w of map.walls) {
      ctx.fillStyle = '#3d3d3d'; ctx.fillRect(w[0], w[1], w[2], w[3]);
      ctx.fillStyle = '#555'; ctx.fillRect(w[0], w[1], w[2], 4); ctx.fillRect(w[0], w[1], 4, w[3]);
      ctx.fillStyle = '#2b2b2b'; ctx.fillRect(w[0], w[1] + w[3] - 4, w[2], 4); ctx.fillRect(w[0] + w[2] - 4, w[1], 4, w[3]);
      ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.strokeRect(w[0], w[1], w[2], w[3]);
      if (w[2] < 400 && w[3] < 400) { ctx.strokeStyle = '#353535'; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 12; k < w[2] + w[3]; k += 14) { ctx.moveTo(w[0] + Math.min(k, w[2]), w[1] + Math.max(0, k - w[2])); ctx.lineTo(w[0] + Math.max(0, k - w[3]), w[1] + Math.min(k, w[3])); } ctx.stroke(); }
    }
  }

  function drawHeld(ctx, p, itemId, t, alpha) {
    const it = D.ITEMS[itemId];
    const an = p.an, R = 18 * (p.f & 16 ? 0.8 : 1);
    let ang = p.a, off = 0, id = itemId;
    let kind = it ? it.cat : 'none';
    if (an) {
      const prog = Math.max(0, Math.min(1, (t - an[1]) / an[2]));
      if (an[0] === 'sw' && it && it.cat === 'melee') { const arc = Math.max(it.arc, 1.2); ang = p.a - arc / 2 + arc * easeOut(prog); }
      if (an[0] === 'rc') off = -4 * (1 - prog);
      if (an[0] === 'st' && prog < 1) { id = 'longsword'; kind = 'melee'; off = -10 + 26 * Math.sin(prog * Math.PI); }
      if (an[0] === 'g3' && prog < 1) { id = 'glock17'; kind = 'gun'; }
      if (an[0] === 'ex' && prog < 1) { id = 'combatknife'; kind = 'melee'; ang = p.a - 1 + 2 * prog; }
    }
    const item = D.ITEMS[id];
    const s = item ? sprite(id) : null;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang);
    const flip = Math.cos(ang) < 0 ? -1 : 1;
    if (s) {
      const ws = item.len / s.w * (kind === 'gun' ? 1.25 : 1);
      const hx = kind === 'gun' ? R * 0.45 + off : R * 0.65 + off, hy = kind === 'gun' ? 0 : R * 0.15 * flip;
      ctx.translate(hx, hy); ctx.scale(1, flip);
      ctx.globalAlpha = alpha;
      ctx.drawImage(s.ol, -(s.gx + s.PAD) * ws, -(s.gy + s.PAD) * ws, s.ol.width * ws, s.ol.height * ws);
      ctx.scale(1, flip);
      // hands
      ctx.fillStyle = p.me ? '#e8e8e8' : '#a6a6a6'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, 7); ctx.fill(); ctx.stroke();
      if (kind === 'gun' && item.look.kind !== 'pistol' && item.look.kind !== 'revolver') { ctx.beginPath(); ctx.arc(item.len * 0.47, 0, 4.5, 0, 7); ctx.fill(); ctx.stroke(); }
    } else {
      // fists
      ctx.fillStyle = p.me ? '#e8e8e8' : '#a6a6a6'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
      const punch = an && an[0] === 'sw' ? Math.sin(Math.min(1, (t - an[1]) / an[2]) * Math.PI) * 12 : 0;
      for (const sy of [-1, 1]) { ctx.beginPath(); ctx.arc(R * 0.75 + (sy > 0 ? punch : 0), sy * R * 0.55, 5, 0, 7); ctx.fill(); ctx.stroke(); }
    }
    ctx.restore();
  }
  const easeOut = x => 1 - Math.pow(1 - x, 3);

  function drawPlayer(ctx, p, t, meId) {
    const minion = p.f & 16, R = 18 * (minion ? 0.8 : 1), me = p.i === meId;
    p.me = me;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(p.x + 4, p.y + 6, R, R * 0.8, 0, 0, 7); ctx.fill();
    const body = me ? '#f0f0f0' : minion ? '#7c7c7c' : '#b8b8b8';
    // block shield
    if (p.f & 2) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, R + 10, p.a - 1.1, p.a + 1.1); ctx.stroke(); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, R + 15, p.a - 0.9, p.a + 0.9); ctx.stroke(); }
    drawHeld(ctx, p, p.w, t, 1);
    ctx.fillStyle = body; ctx.strokeStyle = '#000'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 7); ctx.fill(); ctx.stroke();
    // face direction mark
    ctx.fillStyle = me ? '#9a9a9a' : '#6a6a6a';
    ctx.beginPath(); ctx.arc(p.x + Math.cos(p.a) * R * 0.45, p.y + Math.sin(p.a) * R * 0.45, R * 0.28, 0, 7); ctx.fill();
    if (p.f & 64) { ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(p.x - Math.cos(p.a) * (R + k * 6), p.y - Math.sin(p.a) * (R + k * 6) - 6); ctx.lineTo(p.x - Math.cos(p.a) * (R + k * 6), p.y - Math.sin(p.a) * (R + k * 6) + 6); ctx.stroke(); } }
    // stun ring
    if (p.f & 1) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(t * 4); ctx.strokeStyle = '#fff'; ctx.setLineDash([5, 5]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R + 7, 0, 7); ctx.stroke(); ctx.restore(); }
    // heal progress
    if (p.hp) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, R + 5, -Math.PI / 2, -Math.PI / 2 + p.hp * Math.PI * 2); ctx.stroke(); }
    // hp bar + name
    const bw = minion ? 28 : 40, y = p.y - R - 16;
    ctx.fillStyle = '#000'; ctx.fillRect(p.x - bw / 2 - 1, y - 1, bw + 2, 6);
    ctx.fillStyle = '#3a3a3a'; ctx.fillRect(p.x - bw / 2, y, bw, 4);
    ctx.fillStyle = p.h / p.m <= 0.15 ? '#888' : '#fff'; ctx.fillRect(p.x - bw / 2, y, bw * Math.max(0, p.h / p.m), 4);
    if (!minion) { ctx.font = '600 11px Helvetica, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = me ? '#fff' : '#9d9d9d'; ctx.fillText(p.n, p.x, y - 5); }
  }

  function drawEffects(ctx, t, players) {
    for (let i = effects.length - 1; i >= 0; i--) {
      const f = effects[i], age = t - f.t, e = f.e;
      if (age > f.d) { effects.splice(i, 1); continue; }
      const q = age / f.d, a = 1 - q;
      switch (f.k) {
        case 'tr': ctx.strokeStyle = `rgba(255,255,255,${0.85 * a})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(e.x1, e.y1); ctx.lineTo(e.x2, e.y2); ctx.stroke(); ctx.fillStyle = `rgba(200,200,200,${a})`; ctx.fillRect(e.x2 - 2, e.y2 - 2, 4, 4); break;
        case 'bm': ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 7 * a + 1; ctx.beginPath(); ctx.moveTo(e.x1, e.y1); ctx.lineTo(e.x2, e.y2); ctx.stroke(); ctx.strokeStyle = `rgba(120,120,120,${a})`; ctx.lineWidth = 14 * a; ctx.globalAlpha = 0.3; ctx.stroke(); ctx.globalAlpha = 1; break;
        case 'hit': ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.font = 'bold 14px Helvetica, Arial'; ctx.textAlign = 'center'; ctx.fillText(e.a >= 9999 ? 'EXECUTED' : e.a, e.x + 14, e.y - 24 - q * 26); break;
        case 'die': ctx.fillStyle = `rgba(150,150,150,${a})`; for (const [ang, sp] of f.parts) ctx.fillRect(e.x + Math.cos(ang) * sp * q - 2, e.y + Math.sin(ang) * sp * q - 2, 4, 4); break;
        case 'ex': ctx.fillStyle = `rgba(255,255,255,${0.35 * a})`; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * easeOut(q), 0, 7); ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 6 * a; ctx.stroke(); ctx.strokeStyle = `rgba(100,100,100,${a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 0.6 * easeOut(q), 0, 7); ctx.stroke(); break;
        case 'bk': ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, 24 + 16 * q, 0, 7); ctx.stroke(); ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.font = 'bold 12px Helvetica, Arial'; ctx.textAlign = 'center'; ctx.fillText('BLOCK', e.x, e.y - 40 - q * 10); break;
        case 'hl': ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.font = 'bold 14px Helvetica, Arial'; ctx.textAlign = 'center'; ctx.fillText('+' + e.a, e.x - 14, e.y - 26 - q * 30); break;
        case 'ds': ctx.strokeStyle = `rgba(255,255,255,${0.5 * a})`; ctx.lineWidth = 2; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(e.x + Math.sin(e.a) * k * 10, e.y - Math.cos(e.a) * k * 10); ctx.lineTo(e.x + Math.sin(e.a) * k * 10 + Math.cos(e.a) * 150 * q, e.y - Math.cos(e.a) * k * 10 + Math.sin(e.a) * 150 * q); ctx.stroke(); } break;
        case 'bl': ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.setLineDash([4, 6]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(e.x1, e.y1); ctx.lineTo(e.x2, e.y2); ctx.stroke(); ctx.setLineDash([]); for (const [x, y] of [[e.x1, e.y1], [e.x2, e.y2]]) { ctx.beginPath(); ctx.arc(x, y, 18 + 20 * q, 0, 7); ctx.stroke(); } break;
        case 'kb': ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, 10 + 60 * q, 0, 7); ctx.stroke(); break;
        case 'xe': ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = e.l ? 5 : 2; ctx.beginPath(); ctx.moveTo(e.x - 26, e.y - 26); ctx.lineTo(e.x + 26, e.y + 26); ctx.moveTo(e.x + 26, e.y - 26); ctx.lineTo(e.x - 26, e.y + 26); ctx.stroke(); break;
        case 'sp': ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, 40 * (1 - q), 0, 7); ctx.stroke(); break;
        case 'mz': { const p = players.get(e.i); if (!p) break; const it = D.ITEMS[p.w]; const len = it && it.cat === 'gun' ? it.len * 0.95 + 8 : 30; const x = p.x + Math.cos(p.a) * len, y = p.y + Math.sin(p.a) * len; ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); ctx.fillStyle = `rgba(180,180,180,${a * 0.6})`; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill(); break; }
      }
    }
  }

  function drawWorld(ctx, view, map, cam, W, H, meId, aimPt) {
    drawFloor(ctx, map, cam, W, H);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
    drawWalls(ctx, map);
    const pm = new Map();
    for (const p of view.players) pm.set(p.i, p);
    for (const p of view.players) if (!(p.f & 8)) drawPlayer(ctx, p, view.t, meId);
    drawEffects(ctx, view.now, pm);
    ctx.restore();
  }

  window.GREN = { C, drawIcon, drawAbility, sprite, addEvents, drawWorld, effects };
})();
