// GREYZONE - item data (shared by browser client and Node server)
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GDATA = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DEG = Math.PI / 180;

  // ---------- GUNS (real names, stats loosely based on the real weapons) ----------
  // dmg per bullet, rpm, mag, reload (s), spread (deg), range (world units), len (in-hand length)
  function gun(id, name, cls, dmg, rpm, mag, reload, spreadDeg, range, len, look, extra) {
    return Object.assign({ id, name, cat: 'gun', cls, dmg, rpm, mag, reload, spread: spreadDeg * DEG, range, len, look, pellets: 1, speed: 1 }, extra || {});
  }
  const GUNS = [
    gun('glock17', 'Glock 17', 'Pistol', 18, 420, 17, 1.4, 3.0, 620, 24, { kind: 'pistol', slide: 30, h: 6.5, frame: 'poly', rail: true, stipple: true, slideCol: 'd1', frameCol: 'd2' }, { caliber: '9x19mm' }),
    gun('m1911', 'Colt M1911', 'Pistol', 27, 330, 7, 1.5, 2.6, 620, 25, { kind: 'pistol', slide: 32, h: 6, frame: 'steel', hammer: 'spur', woodGrip: true, gripSafety: true, slideCol: 'm1', frameCol: 'm1' }, { caliber: '.45 ACP' }),
    gun('deagle', 'Desert Eagle', 'Pistol', 46, 170, 7, 1.9, 2.2, 720, 30, { kind: 'pistol', slide: 38, h: 8.5, frame: 'steel', hammer: 'round', rail: true, topRail: true, deagle: true, slideCol: 'l1', frameCol: 'm3' }, { caliber: '.50 AE' }),
    gun('m9', 'Beretta M9', 'Pistol', 19, 380, 15, 1.4, 2.8, 620, 26, { kind: 'pistol', slide: 33, h: 6, frame: 'steel', hammer: 'round', openSlide: true, slideCol: 'd2', frameCol: 'd2', gripCol: 'd3' }, { caliber: '9x19mm' }),
    gun('sw29', 'S&W Model 29', 'Revolver', 50, 140, 6, 2.6, 1.8, 720, 32, { kind: 'revolver', barrel: 28, frameCol: 'l1' }, { caliber: '.44 Magnum' }),

    gun('mp5', 'HK MP5', 'SMG', 15, 800, 30, 2.0, 4.0, 560, 40, { kind: 'long', rec: 32, barrel: 6, hg: 16, hgType: 'slim', stock: 'rods', stockLen: 22, mag: 'curved', magLen: 16, muzzle: 'lugs', sight: 'diopter', body: 'd2' }, { speed: 1.0, caliber: '9x19mm' }),
    gun('uzi', 'IMI Uzi', 'SMG', 15, 600, 32, 2.1, 5.5, 460, 34, { kind: 'long', rec: 34, recType: 'uzi', barrel: 4, hg: 0, stock: 'none', mag: 'grip', gripX: 15, muzzle: 'nut', sight: 'post', body: 'm1' }, { speed: 1.02, caliber: '9x19mm' }),
    gun('p90', 'FN P90', 'PDW', 12, 900, 50, 2.6, 4.5, 560, 40, { kind: 'p90', body: 'd2' }, { speed: 1.0, caliber: '5.7x28mm' }),
    gun('mp7', 'HK MP7', 'PDW', 13, 950, 40, 2.0, 4.0, 560, 34, { kind: 'long', rec: 28, barrel: 6, hg: 8, hgType: 'rail', stock: 'rods', stockLen: 16, mag: 'grip', gripX: 12, vfg: true, muzzle: 'none', sight: 'reddot', topRail: true, body: 'd2' }, { speed: 1.02, caliber: '4.6x30mm' }),

    gun('ak47', 'AK-47', 'Assault rifle', 25, 600, 30, 2.5, 3.8, 860, 56, { kind: 'long', rec: 40, recType: 'ak', barrel: 22, hg: 15, hgType: 'wood', gasTube: true, stock: 'wood', stockLen: 30, mag: 'curved', magLen: 22, muzzle: 'slant', sight: 'post', body: 'd2', rivets: true }, { speed: 0.95, caliber: '7.62x39mm' }),
    gun('m4a1', 'Colt M4A1', 'Assault rifle', 21, 800, 30, 2.3, 3.0, 860, 54, { kind: 'long', rec: 34, recType: 'ar', barrel: 22, hg: 18, hgType: 'rail', stock: 'adj', stockLen: 26, mag: 'stanag', magLen: 18, muzzle: 'flash', sight: 'reddot', frontPost: true, topRail: true, body: 'd2' }, { speed: 0.96, caliber: '5.56x45mm' }),
    gun('scarh', 'FN SCAR-H', 'Battle rifle', 31, 600, 20, 2.5, 2.8, 920, 58, { kind: 'long', rec: 42, recType: 'scar', barrel: 18, hg: 16, hgType: 'rail', stock: 'adj', stockLen: 28, mag: 'box', magLen: 15, muzzle: 'flash', sight: 'holo', topRail: true, body: 'm2', alt: 'd2' }, { speed: 0.93, caliber: '7.62x51mm' }),
    gun('hk416', 'HK416', 'Assault rifle', 22, 850, 30, 2.4, 2.9, 870, 55, { kind: 'long', rec: 34, recType: 'ar', barrel: 22, hg: 22, hgType: 'quad', stock: 'adj', stockLen: 26, mag: 'stanag', magLen: 18, muzzle: 'comp', sight: 'holo', vfg: true, topRail: true, body: 'd2', alt: 'm1' }, { speed: 0.95, caliber: '5.56x45mm' }),
    gun('aug', 'Steyr AUG', 'Bullpup rifle', 22, 700, 30, 2.4, 2.6, 900, 50, { kind: 'aug', body: 'm1' }, { speed: 0.97, caliber: '5.56x45mm' }),

    gun('r870', 'Remington 870', 'Shotgun', 9, 70, 5, 3.2, 10, 380, 58, { kind: 'long', rec: 30, recType: 'shot', barrel: 34, barrelH: 3.4, hg: 14, hgType: 'pump', hgPos: 6, stock: 'wood', stockLen: 30, mag: 'tube', muzzle: 'none', sight: 'bead', body: 'd1' }, { pellets: 8, speed: 0.95, caliber: '12 gauge' }),
    gun('benellim4', 'Benelli M4', 'Shotgun', 8, 200, 7, 3.5, 11, 380, 56, { kind: 'long', rec: 30, recType: 'shot', barrel: 30, barrelH: 3.4, hg: 14, hgType: 'slim', stock: 'adj', stockLen: 26, mag: 'tube', muzzle: 'none', sight: 'ghost', topRail: true, body: 'd2' }, { pellets: 8, speed: 0.94, caliber: '12 gauge' }),
    gun('aa12', 'AA-12', 'Shotgun', 6, 300, 8, 3.0, 12, 330, 54, { kind: 'long', rec: 46, recType: 'aa12', barrel: 14, barrelH: 3.4, hg: 0, stock: 'fixed', stockLen: 22, mag: 'box8', magLen: 16, muzzle: 'shroud', sight: 'carry', body: 'd2' }, { pellets: 8, speed: 0.9, caliber: '12 gauge' }),

    gun('m82', 'Barrett M82', 'Anti-materiel rifle', 95, 60, 10, 3.5, 0.3, 1600, 74, { kind: 'long', rec: 52, recType: 'barrett', barrel: 34, hg: 24, hgType: 'shroud', stock: 'barrett', stockLen: 30, mag: 'box', magLen: 14, muzzle: 'barrett', sight: 'scope', bipod: true, topRail: true, body: 'd2' }, { speed: 0.78, caliber: '.50 BMG' }),
    gun('r700', 'Remington 700', 'Bolt-action rifle', 85, 45, 5, 3.0, 0.25, 1500, 70, { kind: 'long', rec: 34, recType: 'bolt', barrel: 42, barrelH: 2.2, hg: 0, stock: 'sporter', stockLen: 32, mag: 'internal', muzzle: 'crown', sight: 'scope', body: 'd1' }, { speed: 0.88, caliber: '.308 Win' }),
    gun('m249', 'FN M249 SAW', 'Light machine gun', 20, 800, 100, 5.0, 4.8, 860, 62, { kind: 'long', rec: 44, recType: 'lmg', barrel: 28, hg: 14, hgType: 'lmg', stock: 'fixed', stockLen: 28, mag: 'belt', muzzle: 'flash', sight: 'post', bipod: true, carry: true, body: 'd2' }, { speed: 0.8, caliber: '5.56x45mm' })
  ];

  // ---------- MELEE (plain names) ----------
  // dmg, swing (s), range (reach beyond body), arc (deg), knock, len (visual length), look
  function mel(id, name, cls, dmg, swing, range, arcDeg, knock, look, speed) {
    return { id, name, cat: 'melee', cls, dmg, swing, range, arc: arcDeg * DEG, knock, len: range * 0.95 + 14, look, speed: speed || 1 };
  }
  const SWORDS = [
    mel('shortsword', 'Shortsword', 'Sword', 30, 0.45, 62, 100, 160, { kind: 'blade', shape: 'straight', w: 6, guard: 'cross', grip: 10, pommel: 'disc' }, 1.0),
    mel('armingsword', 'Arming sword', 'Sword', 33, 0.5, 70, 100, 170, { kind: 'blade', shape: 'straight', w: 5.5, guard: 'cross', grip: 11, pommel: 'wheel', fuller: true }, 1.0),
    mel('longsword', 'Longsword', 'Sword', 40, 0.6, 84, 110, 190, { kind: 'blade', shape: 'straight', w: 5.5, guard: 'cross', grip: 16, pommel: 'wheel', fuller: true }, 0.97),
    mel('modlongsword', 'Modified longsword', 'Sword', 44, 0.6, 86, 110, 200, { kind: 'blade', shape: 'straight', w: 6, guard: 'crossSpike', grip: 16, pommel: 'spike', fuller: true, serrBase: true, tape: true }, 0.96),
    mel('bastardsword', 'Bastard sword', 'Sword', 45, 0.66, 90, 110, 210, { kind: 'blade', shape: 'straight', w: 6, guard: 'cross', grip: 14, pommel: 'pear', fuller: true }, 0.95),
    mel('broadsword', 'Broadsword', 'Sword', 42, 0.62, 80, 120, 230, { kind: 'blade', shape: 'broad', w: 9, guard: 'basket', grip: 11, pommel: 'disc', fuller: true }, 0.96),
    mel('greatsword', 'Greatsword', 'Sword', 58, 0.9, 108, 130, 280, { kind: 'blade', shape: 'straight', w: 8, guard: 'cross', grip: 22, pommel: 'wheel', fuller: true, ricasso: true }, 0.88),
    mel('claymore', 'Claymore', 'Sword', 60, 0.92, 110, 130, 290, { kind: 'blade', shape: 'straight', w: 7.5, guard: 'claymore', grip: 22, pommel: 'disc', fuller: true }, 0.88),
    mel('zweihander', 'Zweihander', 'Sword', 66, 1.0, 118, 135, 320, { kind: 'blade', shape: 'flame', w: 8, guard: 'zwei', grip: 26, pommel: 'pear', ricasso: true }, 0.85),
    mel('gladius', 'Gladius', 'Sword', 32, 0.42, 58, 90, 150, { kind: 'blade', shape: 'leaf', w: 7, guard: 'roman', grip: 10, pommel: 'ball' }, 1.02),
    mel('katana', 'Katana', 'Sword', 42, 0.5, 86, 110, 180, { kind: 'blade', shape: 'katana', w: 4.5, guard: 'tsuba', grip: 18, pommel: 'kashira', wrap: true }, 1.0),
    mel('wakizashi', 'Wakizashi', 'Sword', 32, 0.4, 64, 100, 150, { kind: 'blade', shape: 'katana', w: 4, guard: 'tsuba', grip: 12, pommel: 'kashira', wrap: true }, 1.03),
    mel('nodachi', 'Nodachi', 'Sword', 60, 0.85, 118, 120, 260, { kind: 'blade', shape: 'katana', w: 5, guard: 'tsuba', grip: 26, pommel: 'kashira', wrap: true }, 0.9),
    mel('rapier', 'Rapier', 'Sword', 34, 0.38, 92, 50, 120, { kind: 'blade', shape: 'rapier', w: 2.6, guard: 'swept', grip: 10, pommel: 'ball' }, 1.03),
    mel('estoc', 'Estoc', 'Sword', 40, 0.5, 100, 50, 150, { kind: 'blade', shape: 'estoc', w: 3.2, guard: 'cross', grip: 18, pommel: 'wheel' }, 0.98),
    mel('sabre', 'Sabre', 'Sword', 36, 0.45, 78, 115, 170, { kind: 'blade', shape: 'curved', w: 4.5, guard: 'stirrup', grip: 11, pommel: 'cap' }, 1.01),
    mel('scimitar', 'Scimitar', 'Sword', 38, 0.48, 74, 120, 180, { kind: 'blade', shape: 'scimitar', w: 6, guard: 'cross', grip: 11, pommel: 'hook' }, 1.0),
    mel('cutlass', 'Cutlass', 'Sword', 36, 0.46, 68, 115, 180, { kind: 'blade', shape: 'cutlass', w: 6.5, guard: 'cup', grip: 10, pommel: 'cap' }, 1.0),
    mel('falchion', 'Falchion', 'Sword', 40, 0.52, 70, 115, 200, { kind: 'blade', shape: 'falchion', w: 8, guard: 'cross', grip: 11, pommel: 'disc' }, 0.99),
    mel('serratedsword', 'Serrated sword', 'Sword', 38, 0.52, 78, 110, 180, { kind: 'blade', shape: 'serrated', w: 6.5, guard: 'cross', grip: 13, pommel: 'disc', fuller: true }, 0.98)
  ];
  const KNIVES = [
    mel('combatknife', 'Combat knife', 'Knife', 22, 0.28, 40, 90, 110, { kind: 'blade', shape: 'clip', w: 5, guard: 'knife', grip: 11, pommel: 'butt', ribs: true }, 1.1),
    mel('huntingknife', 'Hunting knife', 'Knife', 24, 0.32, 40, 90, 120, { kind: 'blade', shape: 'drop', w: 5.5, guard: 'knife', grip: 11, pommel: 'butt', woodGrip: true }, 1.08),
    mel('dagger', 'Dagger', 'Dagger', 24, 0.3, 44, 80, 110, { kind: 'blade', shape: 'dagger', w: 4.5, guard: 'cross', grip: 9, pommel: 'ball', fuller: true }, 1.1),
    mel('stiletto', 'Stiletto', 'Dagger', 26, 0.3, 46, 50, 90, { kind: 'blade', shape: 'needle', w: 2.6, guard: 'cross', grip: 9, pommel: 'ball' }, 1.1),
    mel('butterflyknife', 'Butterfly knife', 'Knife', 20, 0.24, 36, 90, 90, { kind: 'blade', shape: 'bfly', w: 3.6, guard: 'none', grip: 12, pommel: 'latch', bfly: true }, 1.12)
  ];
  const BLUNT = [
    mel('ironpole', 'Iron pole', 'Blunt', 30, 0.7, 104, 100, 330, { kind: 'pole' }, 0.95),
    mel('sledgehammer', 'Sledgehammer', 'Blunt', 55, 1.0, 80, 100, 420, { kind: 'sledge' }, 0.85),
    mel('woodenbat', 'Wooden bat', 'Blunt', 28, 0.55, 76, 110, 300, { kind: 'bat' }, 1.0),
    mel('crowbar', 'Crowbar', 'Blunt', 30, 0.55, 70, 100, 240, { kind: 'crowbar' }, 1.0),
    mel('fireaxe', 'Fire axe', 'Axe', 48, 0.8, 82, 100, 260, { kind: 'axe' }, 0.92)
  ];
  const FISTS = { id: 'fists', name: 'Fists', cat: 'melee', cls: 'Unarmed', dmg: 8, swing: 0.4, range: 22, arc: 90 * DEG, knock: 140, len: 0, look: { kind: 'fists' }, speed: 1.05 };

  // ---------- HEALS (real product names) ----------
  // amount, time (channel seconds), uses per life, hot: heal over time seconds, boost: speed boost seconds
  function heal(id, name, amount, time, uses, look, extra) {
    return Object.assign({ id, name, cat: 'heal', amount, time, uses, look }, extra || {});
  }
  const HEALS = [
    heal('paracet', 'Paracet', 10, 1.0, 4, { kind: 'pills' }, { note: 'Fast, small heal' }),
    heal('israeli', 'Israeli Bandage', 20, 2.0, 3, { kind: 'bandage' }),
    heal('samsplint', 'SAM Splint', 20, 1.8, 2, { kind: 'splint' }),
    heal('cat', 'CAT Tourniquet', 25, 2.4, 2, { kind: 'tourniquet' }),
    heal('quikclot', 'QuikClot Combat Gauze', 30, 3.0, 2, { kind: 'gauze' }),
    heal('celox', 'Celox Granules', 35, 3.2, 2, { kind: 'granules' }),
    heal('epipen', 'EpiPen', 15, 0.3, 2, { kind: 'epipen' }, { boost: 4, note: '+35% speed for 4 s' }),
    heal('morphine', 'Morphine Auto-Injector', 40, 0.5, 2, { kind: 'morphine' }, { hot: 4, note: 'Heals 40 over 4 s' }),
    heal('ifak', 'IFAK', 50, 5.0, 1, { kind: 'ifak' }),
    heal('clsbag', 'CLS Bag', 100, 8.0, 1, { kind: 'cls' }, { note: 'Combat Lifesaver bag, full heal' })
  ];

  // ---------- ABILITIES ----------
  const ABILITIES = [
    { id: 'dash', name: 'Dash', cd: 3, desc: 'Burst forward in the direction you move.' },
    { id: 'stab', name: 'Stab', cd: 4, desc: 'A sword appears in your hand and you stab forward. 40 dmg.' },
    { id: 'blink', name: 'Blink', cd: 8, desc: 'Teleport behind the nearest enemy.' },
    { id: 'shoot3', name: '3 Shoot', cd: 7, desc: 'Pull a pistol and fire 3 auto-aimed shots. 16 dmg each.' },
    { id: 'block', name: 'Block', cd: 5, desc: 'Block attacks for 0.6 s. Cooldown only if you block nothing.' },
    { id: 'heal', name: 'Heal', cd: 15, desc: '+20 HP.' },
    { id: 'stun', name: 'Stun', cd: 14, desc: '3 beams at different angles. Hit = cannot move for 5 s (can still attack).' },
    { id: 'minions', name: 'Minions', cd: 30, desc: 'Summon 3 bots with 50 HP that fight for you.' },
    { id: 'detonate', name: 'Self detonate', cd: 35, desc: 'Massive explosion around you. Leaves you on 1 HP.' },
    { id: 'knockback', name: 'Knockback', cd: 7, desc: 'Knock you and the nearest enemy in opposite directions.' },
    { id: 'execute', name: 'Execute', cd: 12, desc: 'Kills the target if it is healing or at 15% HP or below. Otherwise 10 dmg.' }
  ].map(a => Object.assign({ cat: 'ability', look: { kind: 'ability' } }, a));

  const ITEMS = {};
  [...GUNS, ...SWORDS, ...KNIVES, ...BLUNT, ...HEALS, ...ABILITIES, FISTS].forEach(it => { ITEMS[it.id] = it; });

  const MAX_SLOTS = 5;
  const DEFAULT_LOADOUT = ['m4a1', 'longsword', 'israeli', 'dash', 'block'];

  function sanitizeLoadout(list) {
    const out = [];
    if (!Array.isArray(list)) return DEFAULT_LOADOUT.slice();
    for (const id of list) {
      if (typeof id === 'string' && ITEMS[id] && id !== 'fists' && !out.includes(id)) out.push(id);
      if (out.length >= MAX_SLOTS) break;
    }
    return out;
  }

  return { GUNS, SWORDS, KNIVES, BLUNT, MELEE: [...SWORDS, ...KNIVES, ...BLUNT], HEALS, ABILITIES, FISTS, ITEMS, MAX_SLOTS, DEFAULT_LOADOUT, sanitizeLoadout };
});
