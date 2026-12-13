// Ashfall Banner — browser entry: auto-starts mid-battle (no title screen),
// mouse + keyboard orders, enemy phase, campaign advance across 6 missions.
import { SCOPE, TITLE, CLASSES } from './data.js';
import { newBattle, moveUnit, basicAttack, useAbility, enemyPhase, unitAt, alive, refreshIntents, dist } from './engine.js';
import { draw, BOARD, END_TURN_BTN, NEXT_BTN } from './render.js';

// Title counts are asserted against the data tables, never hand-waved.
console.assert(SCOPE.missions === 6 && SCOPE.classes === 5 && SCOPE.abilities === 15 &&
  SCOPE.terrain === 5 && SCOPE.enemyTypes === 6, 'scope counts drifted', SCOPE);
document.title = TITLE;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);

// Screenshot presets land mid-engagement on four different missions.
const SHOTS = {
  cover: [0, 'cover'], charwood: [1, 'charwood'], ridge: [2, 'ridge'], pyre: [5, 'pyre'],
};
let [missionIndex, preset] = SHOTS[params.get('shot')] || [0, 'cover'];
let state = newBattle(missionIndex, preset);
const ui = { cursor: { x: 5, y: 4 }, ability: -1, message: '' };

function say(msg) {
  ui.message = msg;
  status.textContent = `${state.mission.name}, turn ${state.turn}. ${msg} ` +
    `Squad ${alive(state, 'player').length} alive, foes ${alive(state, 'enemy').length} left.`;
}
function selected() { return state.units.find((u) => u.id === state.selectedId && u.alive); }
function selectNext() {
  const ready = alive(state, 'player').filter((u) => !u.acted);
  const pool = ready.length ? ready : alive(state, 'player');
  if (!pool.length) return;
  const i = pool.findIndex((u) => u.id === state.selectedId);
  const next = pool[(i + 1) % pool.length];
  state.selectedId = next.id; ui.ability = -1;
  ui.cursor = { x: next.x, y: next.y };
  say(`${next.name} (${CLASSES[next.kind].name}) — ${next.hp}/${next.maxHp} HP, ${next.intent}.`);
}
function afterAction(unit) {
  refreshIntents(state);
  if (state.over) { say(state.over === 'victory' ? 'Victory! Press N for the next mission.' : 'Defeat. Press R to retry.'); return; }
  if (unit && unit.acted) selectNext();
}
function endTurn() {
  if (state.over || state.phase !== 'player') return;
  say('Enemy turn — raiders close in…');
  enemyPhase(state);
  const first = alive(state, 'player').find((u) => !u.acted) || alive(state, 'player')[0];
  if (first) { state.selectedId = first.id; ui.cursor = { x: first.x, y: first.y }; }
  ui.ability = -1;
  say(state.over ? (state.over === 'victory' ? 'Victory!' : 'The banner falls.')
    : `Turn ${state.turn} — ${state.mission.objective}.`);
}
function loadMission(i, withPreset = null) {
  missionIndex = ((i % SCOPE.missions) + SCOPE.missions) % SCOPE.missions;
  state = newBattle(missionIndex, withPreset);
  ui.ability = -1;
  const sel = selected();
  if (sel) ui.cursor = { x: sel.x, y: sel.y };
  say(`${state.mission.name}: ${state.mission.objective}.`);
}

// One click = one order: select companion / move / attack / ability target.
function orderAt(x, y) {
  if (state.over || state.phase !== 'player') return;
  ui.cursor = { x, y };
  const clicked = unitAt(state, x, y);
  const sel = selected();
  if (clicked && clicked.side === 'player' && ui.ability < 0) {
    state.selectedId = clicked.id;
    say(`${clicked.name} (${CLASSES[clicked.kind].name}) — ${clicked.hp}/${clicked.maxHp} HP, ${clicked.intent}.`);
    return;
  }
  if (!sel || sel.side !== 'player') return;
  if (ui.ability >= 0) {
    const ability = CLASSES[sel.kind].abilities[ui.ability];
    const needsTarget = !['bulwark', 'emberwall', 'rally'].includes(ability.id);
    const target = needsTarget ? clicked : null;
    if (needsTarget && !target) { say(`${ability.name}: click a target unit.`); return; }
    if (useAbility(state, sel, ability, target)) {
      ui.ability = -1; say(`${sel.name} uses ${ability.name}.`); afterAction(sel);
    } else say(`${ability.name} cannot reach that target (range/cooldown).`);
    return;
  }
  if (clicked && clicked.side === 'enemy') {
    if (basicAttack(state, sel, clicked)) { say(`${sel.name} attacks ${clicked.name}.`); afterAction(sel); }
    else say(`${clicked.name} is out of ${sel.name}’s range — move closer (green tiles) or use an ability (1–3).`);
    return;
  }
  if (!clicked && !sel.moved && moveUnit(state, sel, x, y)) {
    say(`${sel.name} advances. Now attack a foe in the red ring, or press Tab for the next companion.`);
    refreshIntents(state);
    if (state.over) afterAction(sel);
    return;
  }
  if (!clicked) say(sel.moved ? `${sel.name} has already moved — attack, use an ability, or Tab.` :
    'That tile is unreachable (terrain, rock, river, or too far).');
}

function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return [(ev.clientX - r.left) * 1280 / r.width, (ev.clientY - r.top) * 720 / r.height];
}
canvas.addEventListener('click', (ev) => {
  const [px, py] = canvasPos(ev);
  const inBtn = (b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
  if (inBtn(END_TURN_BTN)) { endTurn(); return; }
  if (inBtn(NEXT_BTN)) { if (state.over === 'victory') loadMission(missionIndex + 1); return; }
  const x = Math.floor((px - BOARD.x) / BOARD.tile), y = Math.floor((py - BOARD.y) / BOARD.tile);
  if (x >= 0 && x < 12 && y >= 0 && y < 9) orderAt(x, y);
});
canvas.addEventListener('mousemove', (ev) => {
  const [px, py] = canvasPos(ev);
  const x = Math.floor((px - BOARD.x) / BOARD.tile), y = Math.floor((py - BOARD.y) / BOARD.tile);
  if (x >= 0 && x < 12 && y >= 0 && y < 9) ui.cursor = { x, y };
});

addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'tab') { ev.preventDefault(); selectNext(); }
  else if (k === 'e' || k === ' ') { ev.preventDefault(); endTurn(); }
  else if (k === 'n') { if (state.over === 'victory') loadMission(missionIndex + 1); else say('Win this mission first — then N marches on.'); }
  else if (k === 'r') loadMission(missionIndex);
  else if (['1', '2', '3'].includes(k)) {
    const sel = selected();
    if (sel && sel.side === 'player') {
      ui.ability = Number(k) - 1;
      const a = CLASSES[sel.kind].abilities[ui.ability];
      if (['bulwark', 'emberwall', 'rally'].includes(a.id)) orderAt(sel.x, sel.y);
      else say(`${a.name} armed — click a target. ${a.desc}.`);
    }
  }
  else if (k.startsWith('arrow')) {
    ev.preventDefault();
    ui.cursor.x = Math.max(0, Math.min(11, ui.cursor.x + (k === 'arrowright' ? 1 : k === 'arrowleft' ? -1 : 0)));
    ui.cursor.y = Math.max(0, Math.min(8, ui.cursor.y + (k === 'arrowdown' ? 1 : k === 'arrowup' ? -1 : 0)));
  }
  else if (k === 'enter') orderAt(ui.cursor.x, ui.cursor.y);
});

// Gentle idle animation (token bob) over a fully playable first frame.
function frame(t) { draw(ctx, state, ui, t); requestAnimationFrame(frame); }
say(`Turn ${state.turn} at ${state.mission.place} — ${state.mission.objective}. Sergeant Vale is selected.`);
requestAnimationFrame(frame);

// Headless playtest hook: AI-vs-AI uses the same engine the player faces.
window.__ashfall = { get state() { return state; }, orderAt, endTurn, loadMission, dist };
