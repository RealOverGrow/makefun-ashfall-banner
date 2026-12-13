// Ashfall Banner — pure turn engine: grid, movement, combat, abilities, AI.
// No DOM here, so the same code playtests headlessly under Node.
import { TERRAIN, CLASSES, ENEMIES, SQUAD, MISSIONS } from './data.js';

let nextId = 1;
export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function makeUnit(side, name, kind, x, y) {
  const base = side === 'player' ? CLASSES[kind] : ENEMIES[kind];
  return {
    id: nextId++, side, name, kind, x, y,
    hp: base.hp, maxHp: base.hp, move: base.move, range: base.range, dmg: base.dmg,
    glyph: base.glyph, color: base.color, shield: 0, burn: 0, slow: 0, rally: 0,
    moved: false, acted: false, movedTiles: 0, cooldowns: {}, alive: true,
    intent: side === 'enemy' ? 'watching the banner' : 'awaiting orders',
  };
}

export function newBattle(missionIndex, preset = null) {
  const m = MISSIONS[missionIndex];
  const state = {
    missionIndex, mission: m, turn: 1, phase: 'player', over: null,
    units: [], log: [], fires: new Set(), selectedId: null, kills: 0, losses: 0,
  };
  for (const s of SQUAD) state.units.push(makeUnit('player', s.name, s.cls, s.x, s.y));
  for (const [kind, name, x, y] of m.foes) state.units.push(makeUnit('enemy', name, kind, x, y));
  log(state, `${m.name} — ${m.place}. Objective: ${m.objective}.`);
  if (preset) applyPreset(state, preset);
  refreshIntents(state);
  const first = state.units.find((u) => u.side === 'player' && u.alive);
  state.selectedId = first ? first.id : null;
  return state;
}

export function log(state, line) {
  state.log.push(line);
  if (state.log.length > 60) state.log.shift();
}
export const tileAt = (state, x, y) =>
  (x < 0 || y < 0 || x > 11 || y > 8) ? null : TERRAIN[state.mission.map[y][x]];
export const unitAt = (state, x, y) =>
  state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
export const alive = (state, side) => state.units.filter((u) => u.alive && u.side === side);

// Dijkstra over terrain costs; occupied tiles block, rock/river are walls.
export function reachable(state, unit) {
  const budget = Math.max(0, unit.move - unit.slow);
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [[0, unit.x, unit.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [cost, x, y] = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, t = tileAt(state, nx, ny);
      if (!t || !t.passable) continue;
      const occ = unitAt(state, nx, ny);
      if (occ && occ.id !== unit.id) continue;
      const nc = cost + t.cost;
      if (nc > budget || nc >= (best.get(key(nx, ny)) ?? 99)) continue;
      best.set(key(nx, ny), nc);
      queue.push([nc, nx, ny]);
    }
  }
  best.delete(key(unit.x, unit.y));
  return best;
}

export function rangeOf(state, unit) {
  const t = tileAt(state, unit.x, unit.y);
  return unit.range + (t && t.high && unit.range > 1 ? 1 : 0);
}
export function inRange(state, unit, target) {
  const d = dist(unit, target);
  return d >= 1 && d <= rangeOf(state, unit) && lineClear(state, unit, target);
}
// Bresenham sight line; basalt rock blocks ranged shots.
export function lineClear(state, a, b) {
  if (dist(a, b) <= 1) return true;
  let x = a.x, y = a.y;
  const dx = Math.abs(b.x - a.x), dy = -Math.abs(b.y - a.y);
  const sx = a.x < b.x ? 1 : -1, sy = a.y < b.y ? 1 : -1;
  let err = dx + dy;
  for (let guard = 0; guard < 40; guard++) {
    if (x === b.x && y === b.y) return true;
    if (!(x === a.x && y === a.y)) {
      const t = tileAt(state, x, y);
      if (t && t.name.startsWith('Basalt')) return false;
    }
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
  return true;
}

// Damage pipeline: high ground +2, forest cover −3, shield absorbs first.
export function strike(state, attacker, target, base, label) {
  const at = tileAt(state, attacker.x, attacker.y);
  const tt = tileAt(state, target.x, target.y);
  let dmg = base + (at && at.high ? 2 : 0) - (tt ? tt.cover : 0) + (attacker.rally || 0);
  attacker.rally = 0;
  dmg = Math.max(1, dmg);
  const absorbed = Math.min(target.shield, dmg);
  target.shield -= absorbed;
  target.hp -= dmg - absorbed;
  log(state, `${attacker.name} ${label} ${target.name} for ${dmg}` +
    `${absorbed ? ` (${absorbed} shielded)` : ''}${tt && tt.cover ? ' — cover' : ''}` +
    `${at && at.high ? ' — high ground' : ''}. ${target.name} ${Math.max(0, target.hp)}/${target.maxHp} HP.`);
  if (target.hp <= 0 && target.alive) {
    target.alive = false; target.hp = 0;
    if (target.side === 'enemy') state.kills++; else state.losses++;
    log(state, `☠ ${target.name} falls at ${target.x + 1},${target.y + 1}.`);
  }
  checkEnd(state);
  return dmg;
}

export function moveUnit(state, unit, x, y) {
  const reach = reachable(state, unit);
  if (!reach.has(key(x, y))) return false;
  unit.movedTiles = reach.get(key(x, y));
  unit.x = x; unit.y = y; unit.moved = true;
  const t = tileAt(state, x, y);
  log(state, `${unit.name} moves to ${x + 1},${y + 1} (${t.name.split(' (')[0]}).`);
  if (state.fires.has(key(x, y)) && unit.side === 'enemy') {
    unit.hp -= 5; log(state, `🔥 ${unit.name} crosses the ember wall: −5 HP (${Math.max(0, unit.hp)}/${unit.maxHp}).`);
    if (unit.hp <= 0) { unit.alive = false; state.kills++; log(state, `☠ ${unit.name} burns down.`); }
  }
  checkEnd(state);
  return true;
}

export function basicAttack(state, unit, target) {
  if (unit.acted || !inRange(state, unit, target)) return false;
  const bonus = unit.kind === 'lancer' ? unit.movedTiles : 0;
  strike(state, unit, target, unit.dmg + bonus, unit.range > 1 ? 'shoots' : 'strikes');
  unit.acted = true;
  return true;
}

// All fifteen class abilities, dispatched by id from data.js.
export function useAbility(state, unit, ability, target) {
  if (unit.acted || (unit.cooldowns[ability.id] || 0) > 0) return false;
  const foesNear = (cx, cy, r) => alive(state, 'enemy').filter((f) => Math.abs(f.x - cx) <= r && Math.abs(f.y - cy) <= r);
  switch (ability.id) {
    case 'cleave': if (!target) return false;
      for (const f of foesNear(target.x, target.y, 1)) strike(state, unit, f, 6, 'cleaves'); break;
    case 'bulwark': unit.shield += 8; log(state, `${unit.name} raises Bulwark: Shield 8.`); break;
    case 'shove': { if (!target) return false;
      const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
      let pushed = 0;
      for (let i = 0; i < 2; i++) {
        const nx = target.x + dx, ny = target.y + dy, t = tileAt(state, nx, ny);
        if (!t || !t.passable || unitAt(state, nx, ny)) break;
        target.x = nx; target.y = ny; pushed++;
      }
      strike(state, unit, target, 4 + (pushed < 2 ? 4 : 0), 'shoves'); break; }
    case 'volley': if (!target) return false;
      for (const f of foesNear(target.x, target.y, 1)) strike(state, unit, f, 5, 'volleys'); break;
    case 'pin': if (!target) return false;
      target.slow = 2; strike(state, unit, target, 5, 'pins'); break;
    case 'retreat': { if (!target) return false;
      strike(state, unit, target, 6, 'shoots while falling back on');
      const dx = Math.sign(unit.x - target.x), dy = Math.sign(unit.y - target.y);
      for (let i = 0; i < 2; i++) {
        const nx = unit.x + dx, ny = unit.y + dy, t = tileAt(state, nx, ny);
        if (t && t.passable && !unitAt(state, nx, ny)) { unit.x = nx; unit.y = ny; }
      } break; }
    case 'fireball': if (!target) return false;
      for (const f of foesNear(target.x, target.y, 1)) strike(state, unit, f, 7, 'fireballs');
      state.fires.add(key(target.x, target.y)); break;
    case 'emberwall':
      for (let y = 0; y < 9; y++) state.fires.add(key(Math.min(11, unit.x + 2), y));
      log(state, `${unit.name} raises an Ember Wall two tiles ahead — crossing foes burn for 5.`); break;
    case 'ignite': if (!target) return false;
      target.burn = 2; log(state, `${unit.name} ignites ${target.name}: burns 4/turn for 2 turns.`); break;
    case 'mend': if (!target) return false;
      target.hp = Math.min(target.maxHp, target.hp + 10);
      log(state, `${unit.name} mends ${target.name}: +10 HP → ${target.hp}/${target.maxHp}.`); break;
    case 'aegis': if (!target) return false;
      target.shield += 10; log(state, `${unit.name} wraps ${target.name} in Aegis: Shield 10.`); break;
    case 'smite': if (!target) return false;
      strike(state, unit, target, 9 + (target.kind === 'warlord' ? 4 : 0), 'smites'); break;
    case 'charge': if (!target) return false;
      strike(state, unit, target, 6 + unit.movedTiles, 'banner-charges'); break;
    case 'pierce': { if (!target) return false;
      strike(state, unit, target, 7, 'pierces');
      const behind = unitAt(state, target.x + Math.sign(target.x - unit.x), target.y + Math.sign(target.y - unit.y));
      if (behind && behind.side === 'enemy') strike(state, unit, behind, 7, 'pierces through to'); break; }
    case 'rally':
      for (const a of alive(state, 'player')) if (dist(unit, a) <= 1 && a.id !== unit.id) a.rally = 3;
      log(state, `${unit.name} rallies the banner: adjacent allies +3 dmg on their next hit.`); break;
    default: return false;
  }
  unit.acted = true;
  unit.cooldowns[ability.id] = ability.cd + 1;
  checkEnd(state);
  return true;
}

export function checkEnd(state) {
  if (state.over) return;
  const m = state.mission;
  if (!alive(state, 'player').length) state.over = 'defeat';
  else if (m.kind === 'seize' && alive(state, 'player').some((u) => u.x === m.banner[0] && u.y === m.banner[1])) state.over = 'victory';
  else if (!alive(state, 'enemy').length) state.over = 'victory';
  else if (m.kind === 'survive' && state.turn > m.turns) state.over = 'victory';
  if (state.over) log(state, state.over === 'victory'
    ? `★ VICTORY — ${m.name} is won on turn ${state.turn}. Press N for the next mission.`
    : `☠ DEFEAT — the banner falls on turn ${state.turn}. Press R to retry ${m.name}.`);
}

// Enemy intent labels: what each foe plans to do, shown on the roster.
export function refreshIntents(state) {
  for (const e of alive(state, 'enemy')) {
    const players = alive(state, 'player');
    if (!players.length) { e.intent = 'victorious'; continue; }
    if (e.kind === 'shaman') {
      const hurt = alive(state, 'enemy').filter((f) => f.hp < f.maxHp).sort((a, b) => a.hp - b.hp)[0];
      e.intent = hurt ? `will mend ${hurt.name}` : 'will hex the nearest';
      continue;
    }
    const target = players.slice().sort((a, b) => dist(e, a) - dist(e, b) || a.hp - b.hp)[0];
    const verb = ENEMIES[e.kind].intent;
    const tn = target.name.includes(' of ') ? target.name.split(' ')[0] : target.name.split(' ')[1] || target.name;
    e.intent = `${verb} ${tn} (${dist(e, target)} tiles)`;
  }
  for (const p of alive(state, 'player')) {
    const t = tileAt(state, p.x, p.y);
    p.intent = p.acted ? 'spent this turn'
      : t && t.high ? 'holding the ridge' : t && t.cover ? 'in charwood cover' : 'ready to act';
  }
}

function startOfTurn(state, side) {
  for (const u of alive(state, side)) {
    u.moved = false; u.acted = false; u.movedTiles = 0;
    if (u.burn > 0) {
      u.burn--; u.hp -= 4;
      log(state, `🔥 ${u.name} burns: −4 HP (${Math.max(0, u.hp)}/${u.maxHp}).`);
      if (u.hp <= 0) { u.alive = false; if (u.side === 'enemy') state.kills++; else state.losses++; log(state, `☠ ${u.name} burns down.`); }
    }
    for (const id of Object.keys(u.cooldowns)) if (u.cooldowns[id] > 0) u.cooldowns[id]--;
  }
  checkEnd(state);
}

// Enemy AI: shamans mend, hexers blast clusters, others close and strike
// the weakest reachable banner-companion, preferring cover/high ground.
export function enemyPhase(state) {
  state.phase = 'enemy';
  startOfTurn(state, 'enemy');
  for (const e of alive(state, 'enemy')) {
    if (state.over) break;
    const players = alive(state, 'player');
    if (!players.length) break;
    if (e.kind === 'shaman') {
      const hurt = alive(state, 'enemy').filter((f) => f.hp <= f.maxHp - 6 && dist(e, f) <= 3)
        .sort((a, b) => a.hp - b.hp)[0];
      if (hurt) { hurt.hp = Math.min(hurt.maxHp, hurt.hp + 8); e.acted = true;
        log(state, `${e.name} mends ${hurt.name}: +8 HP → ${hurt.hp}/${hurt.maxHp}.`); continue; }
    }
    let target = players.filter((p) => inRange(state, e, p)).sort((a, b) => dist(e, a) - dist(e, b) || a.hp - b.hp)[0];
    if (!target) {
      const reach = reachable(state, e);
      let bestTile = null, bestScore = -1e9;
      for (const k of reach.keys()) {
        const [x, y] = k.split(',').map(Number);
        const probe = { ...e, x, y };
        const nearest = Math.min(...players.map((p) => dist(probe, p)));
        const t = tileAt(state, x, y);
        const score = -nearest * 10 + (t.cover ? 4 : 0) + (t.high ? 3 : 0) -
          (e.range > 1 && nearest < 2 ? 6 : 0);
        if (score > bestScore) { bestScore = score; bestTile = [x, y]; }
      }
      if (bestTile) moveUnit(state, e, bestTile[0], bestTile[1]);
      target = alive(state, 'player').filter((p) => inRange(state, e, p)).sort((a, b) => dist(e, a) - dist(e, b) || a.hp - b.hp)[0];
    }
    if (target && e.alive) {
      if (e.kind === 'hexer') {
        const cluster = alive(state, 'player').filter((p) => Math.abs(p.x - target.x) <= 1 && Math.abs(p.y - target.y) <= 1);
        for (const p of cluster) strike(state, e, p, 5, 'hex-blasts');
      } else strike(state, e, target, e.dmg, e.range > 1 ? 'shoots' : 'strikes');
      e.acted = true;
    }
  }
  state.turn++;
  state.phase = 'player';
  startOfTurn(state, 'player');
  refreshIntents(state);
  log(state, `— Turn ${state.turn}: your move, banner-companions. —`);
  checkEnd(state);
}

// Scripted mid-battle presets so the first frame (and screenshots) show a
// real engagement: units advanced, wounds taken, log already telling a story.
function applyPreset(state, preset) {
  const P = Object.fromEntries(alive(state, 'player').map((u) => [u.kind, u]));
  const E = alive(state, 'enemy');
  const place = (u, x, y, hp) => { if (u) { u.x = x; u.y = y; if (hp) u.hp = hp; } };
  if (preset === 'cover') {
    state.turn = 3;
    place(P.vanguard, 5, 4, 21); place(P.archer, 4, 2, 23); place(P.pyromancer, 4, 6, 16);
    place(P.cleric, 4, 7, 24); place(P.lancer, 6, 5, 20);
    place(E[0], 7, 3, 10); place(E[1], 7, 5, 17); place(E[2], 10, 2, 14);
    place(E[3], 9, 6, 6); place(E[4], 8, 4, 12);
    P.vanguard.shield = 5; E[3].burn = 1;
    log(state, 'Wren of the Ridge shoots Ghor for 7 — high ground. Ghor 10/17 HP.');
    log(state, 'Mother Sable fireballs Old Yara for 7. Old Yara 6/13 HP, ignited.');
    log(state, 'Tusk strikes Sergeant Vale for 7 (5 shielded). Vale 21/34 HP, holding the ford.');
    log(state, '— Turn 3: your move, banner-companions. —');
  } else if (preset === 'charwood') {
    state.turn = 4;
    place(P.vanguard, 4, 4, 24); place(P.archer, 4, 1, 16); place(P.pyromancer, 4, 7, 18);
    place(P.cleric, 3, 5, 24); place(P.lancer, 4, 3, 22);
    E.forEach((e, i) => { e.hp = Math.max(6, e.hp - [7, 5, 9, 12, 4, 6][i % 6]); });
    log(state, 'Corin the Lance banner-charges Pell for 11. Pell 6/17 HP.');
    log(state, 'Hogg smashes Sergeant Vale for 11 — cover. Vale 24/34 HP in the Charwood.');
    log(state, '— Turn 4: seize the banner tile ★ at 11,5. —');
  } else if (preset === 'ridge') {
    state.turn = 4;
    place(P.vanguard, 4, 3, 19); place(P.archer, 4, 1, 23); place(P.pyromancer, 5, 5, 12);
    place(P.cleric, 3, 6, 17); place(P.lancer, 6, 4, 22);
    E.forEach((e, i) => { e.hp = Math.max(5, e.hp - [6, 8, 10, 5, 14, 7][i % 6]); });
    P.archer.shield = 6;
    log(state, 'Brother Ansel wraps Wren in Aegis: Shield 10. Wren holds the bell-ridge.');
    log(state, 'Sister Pyre hex-blasts Mother Sable for 5. Sable 12/21 HP.');
    log(state, '— Turn 4 of 6: survive the Ridge of Bells. —');
  } else if (preset === 'pyre') {
    state.turn = 5;
    place(P.vanguard, 6, 4, 18); place(P.archer, 5, 1, 13); place(P.pyromancer, 5, 7, 15);
    place(P.cleric, 4, 5, 24); place(P.lancer, 7, 5, 16);
    E.forEach((e, i) => { e.hp = Math.max(8, e.hp - [13, 12, 7, 6, 5, 9, 11][i % 7]); });
    if (E[0]) E[0].burn = 2;
    log(state, 'Brother Ansel smites Warlord Kharz for 13. Kharz 27/40 HP.');
    log(state, 'Mother Sable ignites Warlord Kharz: burns 4/turn for 2 turns.');
    log(state, 'Warlord Kharz strikes Sergeant Vale for 13. Vale 18/34 HP, still standing.');
    log(state, '— Turn 5: finish the Warlord’s Pyre. —');
  }
}
