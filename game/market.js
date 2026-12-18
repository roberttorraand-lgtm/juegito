// =====================================================================
//  MARKET — E.G.O weapons, the two currencies, the black market gacha
//  and the Mejoras tab where each character equips one weapon.
//
//  Enkephalina: earned by finishing an episode; pays for extractions.
//  Ahn: earned only by selling E.G.O weapons; pays
//  for future features (the shop is gone for now).
//  An equipped E.G.O weapon is a one-use-per-fight ultimate that costs
//  Light (more for higher risk levels).
// =====================================================================

// Features opened by the story: the E.G.O extraction (gacha) once the
// machine is used in the story, the workshop further on. A story step
// { unlock: 'gacha' } opens one. Ajustes > Datos has a test switch.
// the extraction machine stays shut until its weapons exist
const GACHA_READY = () => EGO_WEAPONS.length > 0;
const unlocked = (k) => (k === 'gacha' && !GACHA_READY() ? false : !!(SAVE.get('unlock_' + k) || CFG.devUnlock));
const LOCK_TEXT = {
  gacha: 'Bloqueado: la E.G.O Extraction Machine llegará con la historia',
  taller: 'Bloqueado: el Workshop se desbloquea al avanzar en la historia',
};

// Risk levels double as gacha rarities.
const RISK = {
  ZAYIN: { col: '#2a9a4a', light: 2, sell: 200, rate: 0.45 },
  TETH:  { col: '#3a7ad8', light: 3, sell: 500, rate: 0.30 },
  HE:    { col: '#d8a830', light: 4, sell: 1200, rate: 0.17 },
  WAW:   { col: '#9a3ad8', light: 5, sell: 3000, rate: 0.065 },
  ALEPH: { col: '#e03040', light: 6, sell: 8000, rate: 0.015 },
};
const RISK_ORDER = ['ZAYIN', 'TETH', 'HE', 'WAW', 'ALEPH'];
const PULL_COST = 100, ENK_PER_EPISODE = 50, PITY = 80;

// The E.G.O weapons. Each entry: { id, name, risk, kind, abno, desc, dice, clashPower }.
//  inflict     statuses each finisher hit leaves; inflictBy: { unit: {...} } overrides it per character
//  burstBy     { unit: true }: that character's finisher hits also burst the tremor
//  inflictOnce the inflict lands once per finisher (on its first landed hit), not on every hit
//  kind        icon and generic moves
//  dice        the damage the finisher deals (only the finisher deals damage)
//  clashPower  the fixed power of every coin in the special E.G.O clash; the
//              E.G.O page copies the rival page's number of coins
// Each weapon has a finisher per character in cinema.js (FINISHERS['id:unit']).
const EGO_WEAPONS = [
  { id: 'soda', name: 'Pistola de soda', risk: 'ZAYIN', kind: 'sodagun', abno: 'Opened Can of WellCheers', clashPower: 6,
    desc: 'Una pistola que dispara soda a presión. Huele a camarón. Choque: potencia fija 6.',
    dice: [['pierce', 4, 7], ['pierce', 4, 7]] },
  { id: 'latigo', name: 'Látigo electrificado', risk: 'ZAYIN', kind: 'whip', abno: 'The Disconnected Operator', clashPower: 6,
    inflict: { para: 4 }, inflictOnce: true,
    desc: 'Un cable pelado con mango aislante. Cada azote suelta una descarga. Choque: potencia fija 6.',
    dice: [['slash', 3, 5], ['slash', 3, 5], ['slash', 3, 6]] },
  { id: 'hacha', name: 'Hacha de batalla de pantalla', risk: 'ZAYIN', kind: 'axe', abno: 'The Disconnected Operator', clashPower: 7, inflict: { bleed: 4 }, inflictBy: { gonza: { bleed: 2 } },
    desc: 'Un monitor viejo afilado como un hacha. Pesa muchísimo. Choque: potencia fija 7.',
    dice: [['blunt', 6, 9], ['blunt', 5, 8]] },
  { id: 'cohete', name: 'Lanzacohetes de soda', risk: 'TETH', kind: 'rocket', abno: 'Opened Can of WellCheers', clashPower: 8, stage: 'soda',
    inflictBy: { lobelto: { burn: 6 }, gonza: { tremor: 4 } }, burstBy: { gonza: true },
    desc: 'Dispara latas de WellCheers agitadas hasta reventar. Lobelto: daño en área a 2 enemigos y Quemadura 6 a cada uno. Gonza: Temblor 4 y Estallido. Choque: potencia fija 8.',
    dice: [['blunt', 7, 11], ['blunt', 6, 10]] },
];
const EGO_BY_ID = Object.fromEntries(EGO_WEAPONS.map(w => [w.id, w]));
// Economy resets: when ECONOMY_VERSION goes up, every save starts again
// from zero (Enkephalina, Ahn, pity, pulls, raid wins), and episode rewards
// are paid again from the story progress, so all players end up equal.
const ECONOMY_VERSION = 4;   // 4: episodes pay 50, raid is a run of fights
if (SAVE.get('eco_v', 1) < ECONOMY_VERSION) {
  const wipe = { eco_v: ECONOMY_VERSION, enk: 0, ahn: 0, pity: 0, pulls: 0, pull_log: [], raid_wins: 0, raid_best: 0, ego_owned: {}, ego_eq: {} };
  for (const k of Object.keys(SAVE._data)) if (k.startsWith('enk_ep')) wipe[k] = false;
  SAVE.save(wipe);
}
// forget saved weapons that no longer exist
{
  const own = SAVE.get('ego_owned', {}), eq = SAVE.get('ego_eq', {});
  const o2 = Object.fromEntries(Object.entries(own).filter(([id]) => EGO_BY_ID[id]));
  const e2 = Object.fromEntries(Object.entries(eq).filter(([, id]) => EGO_BY_ID[id]));
  if (Object.keys(o2).length !== Object.keys(own).length || Object.keys(e2).length !== Object.keys(eq).length) SAVE.save({ ego_owned: o2, ego_eq: e2 });
  const log = SAVE.get('pull_log', []);
  if (log.some(e => !EGO_BY_ID[e.id])) SAVE.save({ pull_log: log.filter(e => EGO_BY_ID[e.id]) });
}
const egoCol = (w) => RISK[w.risk].col;
// the combat page of a weapon's ultimate
const egoPage = (w) => ({ name: w.name, tier: 'E', ego: w, dice: w.dice });
// the special clash: as many coins as the rival page, all at the weapon's fixed power
const egoClashDice = (w, n) => Array.from({ length: Math.max(1, n) }, () => [w.dice[0][0], w.clashPower || 6, w.clashPower || 6]);

// ---------------------------------------------------------------------
//  Wallet and inventory (all in SAVE)
// ---------------------------------------------------------------------
const W$ = {
  enk: () => SAVE.get('enk', 0),
  ahn: () => SAVE.get('ahn', 0),
  add(enk = 0, ahn = 0) { SAVE.save({ enk: W$.enk() + enk, ahn: W$.ahn() + ahn }); },
  owned: () => SAVE.get('ego_owned', {}),
  equip: () => SAVE.get('ego_eq', {}),
  count: (id) => W$.owned()[id] || 0,
  give(id, n = 1) { const o = { ...W$.owned() }; o[id] = (o[id] || 0) + n; SAVE.save({ ego_owned: o }); },
  // copies that are not equipped by anyone
  free(id) { const eq = W$.equip(); return W$.count(id) - Object.values(eq).filter(x => x === id).length; },
};

// Enkephalina for every finished episode, once (also for episodes finished
// before the market existed).
function awardEpisodes() {
  const got = [];
  for (const e of EPISODES) {
    const scenes = episodeScenes(e);
    if (e.wip || !scenes.length || !scenes.every(isSceneDone) || SAVE.get('enk_ep' + e.ep)) continue;
    SAVE.save({ ['enk_ep' + e.ep]: true });
    W$.add(ENK_PER_EPISODE);
    got.push(e);
  }
  return got;
}

// ---------------------------------------------------------------------
//  Extraction (gacha)
// ---------------------------------------------------------------------
// Only the risk levels that have weapons can come out; their chances are
// the table's, scaled so they add up to 100%.
const AVAIL_RISKS = () => RISK_ORDER.filter(k => EGO_WEAPONS.some(w => w.risk === k));
const HIGH_RISKS = () => AVAIL_RISKS().filter(k => k === 'WAW' || k === 'ALEPH');
const riskRate = (k) => {
  const av = AVAIL_RISKS();
  return av.includes(k) ? RISK[k].rate / av.reduce((s, x) => s + RISK[x].rate, 0) : 0;
};
function rollRisk(forceHigh) {
  const high = HIGH_RISKS();
  if (forceHigh && high.length) return high.length > 1 && Math.random() < 0.2 ? 'ALEPH' : high[0];
  let r = Math.random();
  const av = AVAIL_RISKS();
  for (const k of [...av].reverse()) { if (r < riskRate(k)) return k; r -= riskRate(k); }
  return av[0];
}
function extract(n) {
  if (!GACHA_READY() || W$.enk() < PULL_COST * n) { SFX.play('error'); return; }
  W$.add(-PULL_COST * n);
  let pity = SAVE.get('pity', 0);
  const out = [];
  for (let i = 0; i < n; i++) {
    pity++;
    let risk = rollRisk(pity >= PITY);
    // a 10-extraction always holds at least one HE or better
    if (n === 10 && i === n - 1 && AVAIL_RISKS().includes('HE') && !out.some(r => RISK_ORDER.indexOf(r.w.risk) >= 2) && RISK_ORDER.indexOf(risk) < 2) risk = 'HE';
    if (risk === 'WAW' || risk === 'ALEPH' || !HIGH_RISKS().length) pity = 0;
    let pool = EGO_WEAPONS.filter(w => w.risk === risk);
    if (!pool.length) pool = EGO_WEAPONS;
    const w = pool[Math.floor(Math.random() * pool.length)];
    const isNew = W$.count(w.id) === 0;
    W$.give(w.id);
    out.push({ w, isNew });
  }
  const log = [...out.map(r => ({ id: r.w.id, at: Date.now() })).reverse(), ...SAVE.get('pull_log', [])].slice(0, 60);
  SAVE.save({ pity, pulls: SAVE.get('pulls', 0) + n, pull_log: log });
  const best = out.reduce((b, r) => Math.max(b, RISK_ORDER.indexOf(r.w.risk)), 0);
  G.pull = { out, start: performance.now(), best: RISK_ORDER[best], shown: 0 };
  SFX.play('gacha');
  machSay(best >= 3 ? 'big' : 'pull');
}

// ---------------------------------------------------------------------
//  Selling
// ---------------------------------------------------------------------
function sellWeapon(id) {
  const w = EGO_BY_ID[id];
  if (!w || W$.free(id) <= 0) { SFX.play('error'); return; }
  const o = { ...W$.owned() };
  o[id]--; if (!o[id]) delete o[id];
  SAVE.save({ ego_owned: o });
  W$.add(0, RISK[w.risk].sell);
  SFX.play('coins');
  MK.say('sell');
}
// ---------------------------------------------------------------------
//  Shared drawing
// ---------------------------------------------------------------------
// E.G.O weapon icon, centred at (cx, cy), roughly 12*s pixels tall
// The Mimicry Gun (story only), drawn from a hand-made design: a rifle of
// flesh full of eyes, a mouth with teeth for a muzzle and a ribbed tendon
// that arches over it, hangs under it when held, and becomes the strap when
// it is carried on the back. Pixel grids, one character per pixel.
const MIMI_PAL = { o: '#1a0508', D: '#3a0a0e', d: '#5a1016', m: '#7a1a20', M: '#8a2028', l: '#b83038', h: '#e07070', w: '#ead8c8', p: '#120c10', g: '#c070ff', t: '#f0e6d6', x: '#0c0204', s: '#9a2a34', S: '#4a0c12' };
const MIMI_GRID = {
  show: [
    '..............ooooo...............',
    '............ooSsSsSoo.............',
    '..........ooSsdSdSdsSoo...........',
    '.........oSsdSoooooSSsSo..........',
    '........osdSdo.....odSSsoo........',
    '.......oSSdoo.......oodhSho.......',
    '......osdSo........ohlhllso.......',
    '.....oSSdo..........oolodsSooooo..',
    '.ooo.odSo.............oMoSSoMldDo.',
    'ooooosdooooooooooooooooMoodsMlxxDo',
    'owpwolhxhllllllllooollllllllMltto.',
    'olwpwmlMxhoooDDDDwpwmlMmoooMMmxxDo',
    'odMmdmhxmmwpwhmhdwgwmmMmwpwMdmgxo.',
    'oddDddDdxhddDddDddDdDDDDDddDdmxxDo',
    '.oDDDDDDDDDDDDDDDDDDDDDDDDDDdmtto.',
    '..ooooooooooohwwoooooooooooodmxxDo',
    '............owphwwo........odmdDo.',
    '............owwwpwo.........oooo..',
    '.............oowwwo...............',
    '...............ooo................',
  ],
  held: [
    '...................ohlhllo........',
    '....................ooloo...oooo..',
    '.ooo..................oMo..oMldDo.',
    'oooooooooooooooooooooooMooooMlxxDo',
    'owpwolhxhllllllllooollllllllMltto.',
    'olwpwmlMxhoooDDDDwpwmlMmoooMMmxxDo',
    'odMmdmhxmmwpwhmhdwgwmmMmwpwMdmgxo.',
    'oddDddDdxhddDddDddDdDDDDDddDdmxxDo',
    '.oDDDDdDDDDDDDDDDDDDDDDDDDDSdmtto.',
    '..ooooSSooooohwwhwwooooooodsdmxxDo',
    '......osdo..owpwwpwo....oSSodmdDo.',
    '.......oSSo.owwwwwwo...odso.oooo..',
    '........osdoooooooo..ooSSo........',
    '.........oSSdoo....ooSdso.........',
    '..........osdSdooooSdsSo..........',
    '...........oSsdSdSdsSso...........',
    '............ooSsSsSsoo............',
    '..............oooooo..............',
  ],
  bare: [
    '...................ohlhllo........',
    '....................ooloo...oooo..',
    '.ooo..................oMo..oMldDo.',
    'oooooooooooooooooooooooMooooMlxxDo',
    'owpwolhxhllllllllooollllllllMltto.',
    'olwpwmlMxhoooDDDDwpwmlMmoooMMmxxDo',
    'odMmdmhxmmwpwhmhdwgwmmMmwpwMdmgxo.',
    'oddDddDdxhddDddDddDdDDDDDddDdmxxDo',
    '.oDDDDDDDDDDDDDDDDDDDDDDDDDDdmtto.',
    '..ooooooooooohwwhwwooooooooodmxxDo',
    '............owpwwpwo.......odmdDo.',
    '............owwwwwwo........oooo..',
    '.............oooooo...............',
  ],
};
// grip: where the hand holds it (from the left/top of each grid)
const MIMI_GRIP = { show: [12, 15], held: [12, 6], bare: [12, 6] };
const MIMI_SPR = {};
function mimiSprite(v) {
  if (MIMI_SPR[v]) return MIMI_SPR[v];
  const G = MIMI_GRID[v], c = document.createElement('canvas');
  c.width = G[0].length; c.height = G.length;
  const g = c.getContext('2d');
  G.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') { g.fillStyle = MIMI_PAL[row[x]]; g.fillRect(x, y, 1, 1); } });
  return (MIMI_SPR[v] = c);
}
// draws a variant scaled by s around its grip (or its centre)
function drawMimicry(v, s, centred) {
  const S = mimiSprite(v), k = s * 0.62;
  const [gx, gy] = centred ? [S.width / 2, S.height / 2] : MIMI_GRIP[v];
  ctx.save(); ctx.scale(k, k); ctx.drawImage(S, -gx, -gy); ctx.restore();
}

function egoIcon(kind, cx, cy, s, col, held) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy)); ctx.scale(s, s);
  const D = '#16121a', M = '#8a8a96', H = '#d8d8e0';
  if (kind === 'mug') {
    rect(-4, -3, 7, 8, '#e8e0d0'); rect(-4, -3, 7, 1, '#ffffff'); rect(3, -1, 2, 1, '#e8e0d0'); rect(4, -1, 1, 4, '#e8e0d0'); rect(3, 2, 2, 1, '#e8e0d0');
    line(-2, -3, 0, 1, D); line(0, 1, -1, 4, D); rect(-4, 4, 7, 1, col);
  } else if (kind === 'hammer') {
    line(0, 6, 0, -2, '#6a4a30', 2); rect(-5, -6, 10, 5, M); rect(-5, -6, 10, 1, H); rect(-5, -2, 10, 1, col);
  } else if (kind === 'whip') {
    line(-5, 6, -3, 3, '#2a3050', 2);
    let px0 = -3, py0 = 3;
    for (let k = 1; k <= 6; k++) { const x = -3 + k * 1.5, y = 3 - k * 1.6 + (k % 2 ? 1.5 : -1.5); line(px0, py0, x, y, col, 1); px0 = x; py0 = y; }
    px(px0 + 1, py0, '#ffffff');
  } else if (kind === 'sodagun') {
    // a soda pistol: can-shaped tank on top, chunky nozzle
    rect(-5, -2, 9, 3, '#2a6a9a'); rect(-5, -2, 9, 1, '#8ae0ff'); rect(-2, 1, 3, 5, '#3a3a42');
    rect(-4, -6, 5, 4, '#d8e8f0'); rect(-4, -6, 5, 1, '#ffffff'); rect(-4, -4, 5, 1, '#e04040');
    rect(4, -1, 3, 2, col); px(7, -1, '#ffffff');
  } else if (kind === 'mimicry') {
    drawMimicry(held ? 'held' : 'show', held ? 1 : 1.3, !held);
  } else if (kind === 'rocket') {
    // a launch tube with a WellCheers can loaded in the front, grip and stock
    rect(-7, -3, 12, 4, '#2a5a7a'); rect(-7, -3, 12, 1, '#6ab0d0'); rect(-8, -4, 2, 6, '#1a3a50');
    rect(5, -4, 3, 6, '#e8eef4'); rect(5, -2, 3, 2, '#c8283a'); px(7, -4, '#ffffff');
    rect(-1, 1, 2, 4, '#3a3a42'); rect(-5, 1, 2, 3, '#3a3a42'); px(-3, -2, col);
  } else if (kind === 'axe') {
    // a battle axe whose head is an old CRT monitor with a sharpened edge
    line(0, 7, 0, -7, '#6a4a30', 2);
    rect(-1, -9, 7, 7, '#3a3a42'); rect(0, -8, 5, 5, col); rect(1, -7, 2, 1, '#ffffff'); rect(1, -5, 3, 1, '#c8fff0');
    line(6, -10, 7, -1, '#e8f0f0', 1); px(-1, -9, '#5a5a66');
  } else if (kind === 'monitor') {
    line(0, 6, 0, 0, '#6a4a30', 2); rect(-5, -7, 10, 8, '#3a3a42'); rect(-4, -6, 8, 6, col); rect(-3, -4, 4, 1, '#ffffff'); rect(-3, -2, 2, 1, '#ffffff');
  } else if (kind === 'spear') {
    line(-5, 6, 4, -5, '#7a6a5a', 1); poly([[4, -5], [6, -8], [3, -6]], H); px(5, -7, col); px(-1, 1, col);
  } else if (kind === 'blade') {
    rect(-1, 3, 2, 4, '#3a2a20'); rect(-3, 2, 6, 1, M);
    poly([[-1, 2], [1, 2], [2, -7], [0, -9], [-2, -7]], H);
    for (let y = -6; y < 2; y += 2) px(2, y, col);
  } else if (kind === 'gun') {
    rect(-5, -2, 10, 3, M); rect(-5, -2, 10, 1, H); rect(-2, 1, 3, 5, '#3a3a42'); rect(5, -1, 2, 1, col); px(-4, 0, col);
  } else if (kind === 'scythe') {
    line(-3, 7, 2, -6, '#4a3a4a', 1);
    poly([[2, -6], [-5, -8], [-7, -5], [-2, -6]], H); rect(-6, -6, 2, 1, col); px(2, -6, col); px(-1, 1, col);
  }
  ctx.restore();
}

function riskChip(risk, x, y, w = 24) {
  rrect(x, y, w, 7, RISK[risk].col, 2);
  txt(risk, x + w / 2, y + 6, '#ffffff', 7, 'center');
}

// Enkephalina (a glowing PE box) and Ahn (a coin) with their amounts
function drawWallet(x, y, right) {
  // the numbers roll toward a new amount; they flash while they change
  const ve = W$.enk(), va = W$.ahn();
  const enk = Math.round(animVal('wEnk', ve, 0.12)), ahn = Math.round(animVal('wAhn', va, 0.12));
  if (right != null) {
    ctx.font = '8px VT323, monospace';
    const w = 19 + ctx.measureText(String(enk)).width + ctx.measureText(`${ahn} Ahn`).width;
    x = Math.floor(right - w);
  }
  rect(x, y, 4, 4, '#5ae0c0'); rect(x, y, 4, 1, '#c8fff0'); px(x + 4, y + 1, '#2a8a70');
  txt(String(enk), x + 7, y + 5, enk !== ve ? '#ffffff' : '#c8fff0', 8);
  ctx.font = '8px VT323, monospace';
  const ex = x + 12 + Math.ceil(ctx.measureText(String(enk)).width);
  disc(ex + 2, y + 2, 2, '#e8c060'); px(ex + 2, y + 2, '#8a6020');
  txt(`${ahn} Ahn`, ex + 7, y + 5, ahn !== va ? '#ffffff' : '#ffe8b0', 8);
}

// generic clickable areas for the market and Pecadores screens
function hubHit(x, y, w, h, fn, hoverKey) {
  // inside a scrolling list only the visible part of a row can be hit
  if (G.clip) {
    const c = G.clip, y0 = Math.max(y, c.y), y1 = Math.min(y + h, c.y + c.h);
    if (y1 <= y0) return false;
    y = y0; h = y1 - y0;
  }
  G.hubHits.push({ x, y, w, h, fn });
  const m = G.hubMouse;
  return !!m && m.x >= x && m.x < x + w && m.y >= y && m.y < y + h;
}

// ---------------------------------------------------------------------
//  Scrolling lists in the hub canvas: draw(top) draws the rows starting at
//  top (already shifted by the scroll); drag with a finger or the mouse, or
//  use the wheel. A thin bar on the right shows where you are.
// ---------------------------------------------------------------------
const SCROLL = {};
function scrollList(key, x, y, w, h, contentH, draw) {
  const S = SCROLL[key] || (SCROLL[key] = { y: 0, v: 0 });
  S.max = Math.max(0, contentH - h);
  // a flick keeps gliding for a moment
  if (!G.drag && Math.abs(S.v) > 0.05) { S.y += S.v; S.v *= 0.9; } else if (!G.drag) S.v = 0;
  S.y = Math.max(0, Math.min(S.max, S.y));
  S.area = { x, y, w, h, at: performance.now() };
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  G.clip = { x, y, w, h };
  draw(y - S.y);
  G.clip = null;
  ctx.restore();
  if (S.max > 0) {
    const th = Math.max(8, h * h / contentH), ty = y + (h - th) * S.y / S.max;
    rect(x + w - 2, y, 2, h, '#1a1620'); rect(x + w - 2, ty, 2, th, '#c09050');
    // soft fades where rows continue out of view
    if (S.y > 1) { ctx.globalAlpha = 0.7; rect(x, y, w - 3, 2, '#000'); ctx.globalAlpha = 1; }
    if (S.y < S.max - 1) { ctx.globalAlpha = 0.7; rect(x, y + h - 2, w - 3, 2, '#000'); ctx.globalAlpha = 1; }
  }
}
function scrollAt(px, py) {
  for (const k in SCROLL) {
    const S = SCROLL[k], a = S.area;
    if (a && S.max > 0 && performance.now() - a.at < 200 && px >= a.x && px < a.x + a.w && py >= a.y && py < a.y + a.h) return S;
  }
  return null;
}
cv.addEventListener('wheel', (e) => {
  if (G.mode !== 'hub') return;
  const p = canvasToLogical(e.clientX, e.clientY), S = scrollAt(p.x, p.y);
  if (!S) return;
  e.preventDefault();
  S.y = Math.max(0, Math.min(S.max, S.y + e.deltaY * 0.15)); S.v = 0;
}, { passive: false });
cv.addEventListener('pointerdown', (e) => {
  if (G.mode !== 'hub') return;
  const p = canvasToLogical(e.clientX, e.clientY), S = scrollAt(p.x, p.y);
  if (S) G.drag = { S, y0: p.y, s0: S.y, last: p.y, moved: false };
});
cv.addEventListener('pointermove', (e) => {
  const D = G.drag;
  if (!D) return;
  const p = canvasToLogical(e.clientX, e.clientY);
  if (Math.abs(p.y - D.y0) > 3) D.moved = true;
  if (D.moved) { D.S.v = D.last - p.y; D.S.y = Math.max(0, Math.min(D.S.max, D.s0 - (p.y - D.y0))); }
  D.last = p.y;
});
window.addEventListener('pointerup', () => {
  if (G.drag && G.drag.moved) G.dragEnd = performance.now();   // that was a scroll, not a tap
  G.drag = null;
});
function hubButton(x, y, w, h, label, fn, on = true, col = '#c0283a') {
  const hv = on && hubHit(x, y, w, h, on ? fn : () => SFX.play('error'));
  if (!on) hubHit(x, y, w, h, () => SFX.play('error'));
  const k = animVal(`hb${x | 0},${y | 0},${w | 0}`, hv ? 1 : 0, 0.3);
  rect(x, y, w, h, !on ? '#1a1620' : mixHex('#3a1820', col, k));
  rect(x, y, w, 1, on ? mixHex('#ff8a90', '#ffe0e0', k) : '#2a2630');
  // a bright line opens from the centre under the hovered button
  if (on && k > 0.02) { const lw = Math.round(w * k); rect(x + (w - lw) / 2, y + h - 1, lw, 1, '#ffd0d4'); }
  txt(label, x + w / 2, y + h - 3, on ? '#fff' : '#5a5660', 8, 'center');
  return hv;
}

// ---------------------------------------------------------------------
//  Black market screen
// ---------------------------------------------------------------------
// Placeholder trader: a silhouette in the shadows with a few sample lines,
// until the real character is designed.
const MK = {
  tab: 'extraer',
  line: '¿Buscas algo... especial?',
  lineAt: 0,
  LINES: {
    hello: ['¿Buscas algo... especial?', 'Todo legal. Más o menos.', 'La Enkephalina habla, chaval.', 'No preguntes de dónde sale.'],
    pull: ['Veamos qué escupe hoy la máquina.', 'Cruza los dedos.', 'Ni yo sé lo que hay dentro.'],
    big: ['...Vaya. Eso no lo veo todos los días.', 'Cuidado con eso. Muerde.'],
    sell: ['Un placer hacer negocios.', 'Te lo pago bien. Para lo que es.'],
    buy: ['Buena elección.', 'Sin devoluciones.'],
    broke: ['Sin Enkephalina no hay trato.'],
  },
  say(kind) { const l = MK.LINES[kind]; MK.line = l[Math.floor(Math.random() * l.length)]; MK.lineAt = performance.now(); },
};

function openMarket() {
  G.hubTab = 'mercado'; G.pull = null; MK.tab = 'extraer'; machSay('idle');
  G.hubNavSel = HUB_NAV.findIndex(n => n.id === 'mercado');
  SFX.play('confirm');
  Music.play(MUSIC_FOR.machine);
}

// The black-market stall with the (placeholder) trader, used by the Workshop.
function drawStall(t, sx, sy, sw, sh) {
  rect(sx, sy, sw, sh, '#0a0810');
  rect(sx, sy, sw, 1, '#4a3018');
  const neon = hash(Math.floor(t / 90)) > 0.06;
  pixText('MERCADO', sx + 31, sy + 8, neon ? '#ff5ac0' : '#4a1838');
  pixText('NEGRO', sx + 39, sy + 15, neon ? '#ff5ac0' : '#4a1838');
  if (neon) light(sx + 58, sy + 14, 40, 10, '#ff3aa0', 0.18, 3);
  const tx = sx + 58, ty = sy + 98, bob = Math.round(Math.sin(t / 700));
  ellipse(tx, ty - 26 + bob, 15, 22, '#040306');
  rect(tx - 13, ty - 52 + bob, 26, 3, '#040306'); rect(tx - 8, ty - 60 + bob, 16, 9, '#040306');
  disc(tx, ty - 42 + bob, 7, '#040306');
  if (Math.floor(t / 90) % 60) { rect(tx - 4, ty - 43 + bob, 2, 1, '#ffd060'); rect(tx + 2, ty - 43 + bob, 2, 1, '#ffd060'); }
  light(tx, ty - 42, 10, 4, '#ffb030', 0.12, 2);
  rect(sx + 4, ty - 6, sw - 8, 4, '#3a2a20'); rect(sx + 4, ty - 6, sw - 8, 1, '#6a4a30');
  rect(sx + 6, ty - 2, sw - 12, 22, '#1e1612');
  egoIcon('gun', sx + 20, ty - 10, 0.8, '#5ae0c0'); egoIcon('mug', sx + 96, ty - 10, 0.8, '#5ae0c0');
  rect(sx + 30, ty - 12, 8, 6, '#5ae0c0'); rect(sx + 30, ty - 12, 8, 1, '#c8fff0');
  const bl = wrap(MK.line, sw - 16, 8);
  const by = sy + 22, bh = 4 + bl.length * 8;
  const k = Math.min(1, (performance.now() - MK.lineAt) / 150);
  ctx.globalAlpha = k;
  rrect(sx + 6, by, sw - 12, bh, '#e8e0d0', 2);
  poly([[tx - 3, by + bh], [tx + 3, by + bh], [tx, by + bh + 4]], '#e8e0d0');
  bl.forEach((ln, i) => txt(ln, sx + 10, by + 9 + i * 8, '#16121a', 8));
  ctx.globalAlpha = 1;
  txt('(traficante provisional)', sx + sw / 2, sy + sh - 4, '#4a4450', 6, 'center');
}

// The E.G.O Extraction Machine in its cell, with a status screen.
const MACH_LINES = {
  idle: ['ESPERANDO MATERIAL...', 'CINTA EN PAUSA', 'LISTA PARA EXTRAER'],
  pull: ['EXTRAYENDO...', 'PROCESANDO E.G.O', 'PIEZA ENSAMBLADA'],
  big: ['¡¡SOBRECARGA!!', 'LECTURA ANÓMALA', 'RIESGO ELEVADO'],
};
let MACH = { line: MACH_LINES.idle[0], at: 0 };
function machSay(kind) { const l = MACH_LINES[kind] || MACH_LINES.idle; MACH = { line: l[Math.floor(Math.random() * l.length)], at: performance.now() }; }
function drawMachineBay(t, sx, sy, sw, sh) {
  rect(sx, sy, sw, sh, '#0a0c0a'); rect(sx, sy, sw, 1, '#4a3018');
  // cell wall with a hazard band
  rect(sx + 1, sy + 1, sw - 2, 90, '#1a1d1a');
  for (let x = sx + 1; x < sx + sw - 1; x += 8) poly([[x, sy + 68], [x + 4, sy + 68], [x + 8, sy + 74], [x + 4, sy + 74]], '#c8a030');
  rect(sx + 1, sy + 91, sw - 2, sh - 92, '#141614');
  for (let y = sy + 96; y < sy + sh; y += 7) rect(sx + 1, y, sw - 2, 1, '#0e100e');
  // working: the press pumps faster right after an extraction
  const busy = performance.now() - MACH.at < 2500;
  egoMachine(sx + sw / 2, sy + 118, { scale: 0.9, atk: busy && Math.floor(t / 180) % 2 === 0 }, t);
  light(sx + sw / 2, sy + 90, 46, 30, busy ? '#ffb040' : '#5ae0c0', busy ? 0.16 : 0.08, 4);
  // status screen
  rect(sx + 8, sy + 6, sw - 16, 22, '#050806'); rect(sx + 8, sy + 6, sw - 16, 1, '#2a4a3a');
  txt('E.G.O EXTRACTION MACHINE', sx + sw / 2, sy + 13, '#5ae0c0', 7, 'center');
  const ln = MACH.line.slice(0, Math.floor((performance.now() - MACH.at) / 40) + 1);
  txt(ln + (Math.floor(t / 400) % 2 ? '_' : ''), sx + sw / 2, sy + 23, busy ? '#ffd060' : '#8ad8b0', 8, 'center');
  riskChip('ZAYIN', sx + sw / 2 - 14, sy + sh - 12, 28);
}

function drawMarket(t) {
  G.hubHits = [];
  drawWide(() => drawHubBackdrop(t), 'hub');
  ctx.globalAlpha = 0.88; rect(-OX, 0, VW, NAV_Y, '#07050c'); ctx.globalAlpha = 1;
  metalFrame(4, 4, W - 8, NAV_Y - 8);
  drawMachineBay(t, 8, 10, 116, 140);

  const rx = 130, ry = 10, rw = 182, rh = 140;
  rect(rx, ry, rw, rh, '#0e0c14');
  rect(rx, ry, rw, 1, '#4a3018');
  if (MK.tab !== 'historial') MK.tab = 'extraer';
  [['extraer', 'EXTRACCIÓN'], ['historial', 'HISTORIAL']].forEach(([id, label], i) => {
    const bx = rx + 2 + i * 50, on = MK.tab === id;
    const hv = hubHit(bx, ry + 2, 48, 11, () => { MK.tab = id; SFX.play('select'); });
    rect(bx, ry + 2, 48, 11, on ? '#3a1820' : hv ? '#241820' : '#16121a');
    if (on) rect(bx, ry + 12, 48, 1, '#c0283a');
    txt(label, bx + 24, ry + 10, on ? '#fff' : '#a09080', 7, 'center');
  });
  drawWallet(0, ry + 4, rx + rw - 3);
  const body = { x: rx + 4, y: ry + 17, w: rw - 8, h: rh - 21 };
  if (MK.tab === 'extraer') drawExtractTab(body, t);
  else drawHistoryTab(body, t);

  if (G.pull) drawPull(t);
}

// last extractions, newest first, plus how much of the collection is owned
function drawHistoryTab(b, t) {
  const log = SAVE.get('pull_log', []);
  const owned = EGO_WEAPONS.filter(w => W$.count(w.id)).length;
  txt(`Colección: ${owned}/${EGO_WEAPONS.length} armas · ${SAVE.get('pulls', 0)} extracciones`, b.x + 2, b.y + 7, '#c8b0e8', 7);
  rect(b.x + 2, b.y + 9, b.w - 4, 2, '#2a1830'); rect(b.x + 2, b.y + 9, Math.round((b.w - 4) * owned / EGO_WEAPONS.length), 2, RISK.WAW.col);
  if (!log.length) { txt('Aún no has extraído nada.', b.x + b.w / 2, b.y + 50, '#6a6070', 8, 'center'); return; }
  const list = log.filter(e => EGO_BY_ID[e.id]);
  scrollList('history', b.x, b.y + 13, b.w, b.h - 14, Math.ceil(list.length / 2) * 10, (top) => list.forEach((e, i) => {
    const w = EGO_BY_ID[e.id];
    const col = i % 2, row = Math.floor(i / 2);
    const x = b.x + col * (b.w / 2), y = top + 1 + row * 10;
    rect(x, y, b.w / 2 - 2, 9, row % 2 ? '#14101a' : '#18141e');
    rect(x, y, 2, 9, egoCol(w));
    txtFit(w.name, x + 5, y + 7, RISK_ORDER.indexOf(w.risk) >= 3 ? egoCol(w) : '#e8e4dc', 7, b.w / 2 - 30);
    txt(w.risk, x + b.w / 2 - 6, y + 7, egoCol(w), 6, 'right');
  }));
}

function drawExtractTab(b, t) {
  rect(b.x, b.y, b.w, 46, '#1a0e1a');
  // banner art: the extraction machine's press glowing
  for (let i = 0; i < 6; i++) light(b.x + 20 + i * 26, b.y + 23, 14, 18, RISK[RISK_ORDER[i % 5]].col, 0.06, 2);
  txt('EXTRACCIÓN E.G.O', b.x + 6, b.y + 10, '#ffe8b0', 9);
  txt('Armas E.G.O de una sucursal abandonada.', b.x + 6, b.y + 19, '#a09080', 7);
  txt('Equípalas en Mejoras: son tu ultimate.', b.x + 6, b.y + 27, '#a09080', 7);
  egoIcon('scythe', b.x + b.w - 18, b.y + 24, 1.6, RISK.ALEPH.col);
  // rates: only the levels that have weapons
  AVAIL_RISKS().forEach((k, i) => {
    const x = b.x + 4 + i * 34;
    riskChip(k, x, b.y + 34, 30);
    txt(`${(riskRate(k) * 100).toFixed(1).replace('.0', '')}%`, x + 15, b.y + 45, '#d8d0c0', 7, 'center');
  });
  let y = b.y + 50;
  if (HIGH_RISKS().length) {
    const pity = SAVE.get('pity', 0);
    txt(`Garantía WAW o ALEPH: ${pity}/${PITY}`, b.x + 4, y + 6, '#c8b0e8', 7);
    rect(b.x + 4, y + 8, b.w - 8, 1, '#2a1830'); rect(b.x + 4, y + 8, Math.round((b.w - 8) * pity / PITY), 1, RISK.WAW.col);
    y += 10;
  }
  // what the machine holds right now
  txt('CONTENIDO:', b.x + 4, y + 6, '#8a8070', 7);
  const cols = 2, cw = (b.w - 10) / cols;
  scrollList('contents', b.x + 4, y + 8, b.w - 8, b.y + 78 - y - 8, Math.ceil(EGO_WEAPONS.length / cols) * 9, (top) => EGO_WEAPONS.forEach((w, i) => {
    const x = b.x + 4 + (i % cols) * cw, yy = top + 1 + Math.floor(i / cols) * 9;
    egoIcon(w.kind, x + 4, yy + 3, 0.5, egoCol(w));
    txtFit(w.name, x + 10, yy + 6, W$.count(w.id) ? '#e8e4dc' : '#a09890', 7, cw - 16);
  }));
  const e = W$.enk();
  hubButton(b.x + 4, b.y + 80, 82, 16, '', () => extract(1), e >= PULL_COST);
  hubButton(b.x + 92, b.y + 80, 82, 16, '', () => extract(10), e >= PULL_COST * 10, '#d8a830');
  for (const [x, n] of [[b.x + 4, 1], [b.x + 92, 10]]) {
    txt(`EXTRAER x${n}`, x + 41, b.y + 88, e >= PULL_COST * n ? '#fff' : '#5a5660', 8, 'center');
    rect(x + 27, b.y + 90, 3, 3, '#5ae0c0');
    txt(String(PULL_COST * n), x + 33, b.y + 94, '#c8fff0', 7);
  }
  if (e < PULL_COST) txt('Termina episodios para ganar Enkephalina.', b.x + b.w / 2, b.y + 107, '#8a6070', 7, 'center');
}

function drawSellTab(b, t) {
  txt('Vende armas E.G.O por Ahn (las equipadas no).', b.x + 2, b.y + 7, '#a09080', 7);
  const owned = EGO_WEAPONS.filter(w => W$.count(w.id));
  if (!owned.length) txt('No tienes armas E.G.O.', b.x + b.w / 2, b.y + 40, '#6a6070', 8, 'center');
  scrollList('sell', b.x, b.y + 10, b.w, b.h - 22, owned.length * 10, (top) => owned.forEach((w, i) => {
    const y = top + 1 + i * 10;
    rect(b.x, y, b.w - 3, 9, i % 2 ? '#14101a' : '#18141e');
    riskChip(w.risk, b.x + 2, y + 1, 26);
    txtFit(w.name, b.x + 32, y + 7, '#e8e4dc', 8, b.w - 32 - 76);
    txt(`x${W$.count(w.id)}`, b.x + b.w - 60, y + 7, '#a09080', 7, 'right');
    const ok = W$.free(w.id) > 0;
    hubButton(b.x + b.w - 56, y + 1, 52, 8, ok ? `+${RISK[w.risk].sell}` : 'EQUIPADA', () => sellWeapon(w.id), ok, '#a08030');
  }));
  txt('Los Ahn se usarán en el Workshop.', b.x + b.w / 2, b.y + b.h - 4, '#6a6070', 7, 'center');
}

// ---- extraction reveal: the box shakes and glows in the colour of the best
// result, then the weapons flip in one by one
function drawPull(t) {
  const P = G.pull, now = performance.now(), el = now - P.start;
  const n = P.out.length, charge = 1100;
  ctx.globalAlpha = 0.9; rect(-OX, 0, VW, H, '#050308'); ctx.globalAlpha = 1;
  const bestCol = RISK[P.best].col;
  if (el < charge) {
    const k = el / charge, sh = Math.round((Math.random() - 0.5) * (2 + k * (P.best === 'ALEPH' ? 8 : 4)));
    light(160, 90, 30 + k * 60, 20 + k * 40, k > 0.5 ? bestCol : '#ffe8b0', 0.2 + k * 0.4, 4);
    rect(140 + sh, 74, 40, 32, '#2a2a30'); rect(140 + sh, 74, 40, 2, '#5a5a62'); rect(156 + sh, 86, 8, 6, bestCol);
    for (let i = 0; i < 4; i++) rect(144 + sh + i * 9, 78, 2, 24, '#1a1a1e');
    if (k > 0.85 && !P.flashed) { P.flashed = true; G.flash = { color: P.best === 'ALEPH' ? '#ff4050' : '#ffffff', start: now, ms: 260 }; if (RISK_ORDER.indexOf(P.best) >= 3) shake(400); }
    return;
  }
  const gap = n === 1 ? 0 : 130;
  const shown = Math.min(n, Math.floor((el - charge) / gap) + 1);
  while (P.shown < shown) {
    const r = P.out[P.shown++], lvl = RISK_ORDER.indexOf(r.w.risk);
    SFX.play(lvl >= 4 ? 'aleph' : lvl >= 2 ? 'rare' : 'dice');
  }
  const cw = n === 1 ? 70 : 52, ch = n === 1 ? 88 : 60;
  P.out.forEach((r, i) => {
    if (i >= shown) return;
    const col = i % 5, row = Math.floor(i / 5);
    const x = n === 1 ? 160 - cw / 2 : 160 - (5 * cw + 4 * 6) / 2 + col * (cw + 6);
    const y = n === 1 ? 36 : 22 + row * (ch + 8);
    const age = Math.min(1, (el - charge - i * gap) / 160);
    const w = r.w, c = egoCol(w), lvl = RISK_ORDER.indexOf(w.risk);
    ctx.save();
    ctx.translate(x + cw / 2, y + ch / 2); ctx.scale(Math.max(0.05, age), 1); ctx.translate(-(x + cw / 2), -(y + ch / 2));
    if (lvl >= 2) light(x + cw / 2, y + ch / 2, cw * 0.7, ch * 0.6, c, 0.15 + 0.05 * Math.sin(t / 200), 3);
    rrect(x, y, cw, ch, c, 2);
    rect(x + 1, y + 1, cw - 2, ch - 2, '#100c14');
    rect(x + 1, y + 1, cw - 2, 2, c);
    egoIcon(w.kind, x + cw / 2, y + ch * (n === 1 ? 0.42 : 0.47), n === 1 ? 2.6 : 1.7, c);
    const nl = wrap(w.name, cw - 4, 7);
    // small cards: the risk chip goes in the top corner, clear of a two-line name
    if (n === 1) riskChip(w.risk, x + cw / 2 - 14, y + ch - 20, 28);
    else riskChip(w.risk, x + cw - 26, y + 4, 24);
    nl.slice(0, 2).forEach((ln, j) => txt(ln, x + cw / 2, y + ch - 9 + j * 6 - (nl.length > 1 ? 3 : 0), '#f0e8d8', 7, 'center'));
    if (r.isNew) { rrect(x + 2, y + 4, 22, 7, '#ffd060', 2); txt('NUEVO', x + 13, y + 10, '#16121a', 7, 'center'); }
    ctx.restore();
  });
  if (n === 1 && shown) {
    const w = P.out[0].w;
    wrap(w.desc, 200, 8).slice(0, 3).forEach((ln, i) => txt(ln, 160, 136 + i * 8, '#d8d0c0', 8, 'center'));
  }
  if (shown >= n && Math.floor(t / 450) % 2) txt(IS_TOUCH ? 'Toca para continuar' : 'Clic para continuar', 160, 174, '#ffd060', 8, 'center');
}
function pullClick() {
  const P = G.pull;
  if (!P) return;
  const el = performance.now() - P.start, gap = P.out.length === 1 ? 0 : 130;
  // first click skips to the full reveal, the next one closes it
  if (el < 1100 + (P.out.length - 1) * gap + 160) P.start = performance.now() - 1100 - P.out.length * gap - 200;
  else { G.pull = null; SFX.play('select'); }
}

// ---------------------------------------------------------------------
//  Mejoras: equipping (the screen itself lives in mejoras.js)
// ---------------------------------------------------------------------
function equipWeapon(who, id) {
  const eq = { ...W$.equip() };
  if (id && eq[who] !== id && W$.free(id) <= 0) {
    // the only copy is on the other one: move it over
    const other = Object.keys(eq).find(k => eq[k] === id);
    if (other) delete eq[other];
  }
  if (id) eq[who] = id; else delete eq[who];
  SAVE.save({ ego_eq: eq });
  SFX.play(id ? 'confirm' : 'select');
}

// ---------------------------------------------------------------------
//  Episode rewards notice on the hub
// ---------------------------------------------------------------------
function drawHubNotice(t) {
  const N = G.notice;
  if (!N) return;
  const k = (performance.now() - N.start) / 4000;
  if (k >= 1) { G.notice = null; return; }
  const y = 14 - (k < 0.06 ? (1 - k / 0.06) * 18 : 0);
  ctx.globalAlpha = k > 0.9 ? (1 - k) / 0.1 : 1;
  const col = N.locked ? '#ff6a78' : '#5ae0c0';
  ctx.font = '8px VT323, monospace';
  const w = Math.max(160, Math.ceil(ctx.measureText(N.text).width) + 20);
  rrect(160 - w / 2, y, w, 14, N.locked ? '#1a0a10' : '#0a1a16', 2); rect(160 - w / 2, y, w, 1, col);
  rect(160 - w / 2 + 6, y + 5, 4, 4, col);
  txt(N.text, 160 - w / 2 + 14, y + 10, N.locked ? '#ffc8d0' : '#c8fff0', 8);
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------
//  Mini raid (testing): repeatable fights that pay Enkephalina
// ---------------------------------------------------------------------
// Raid: every fight in a row, weakest to strongest. Health and bullets carry
// over between fights; each fight won pays Enkephalina at once, 25 more than
// the one before (25, 50, 75, 100), so it is kept even if a later fight is lost.
const RAIDS = [
  { set: 'tut_skeletons', name: 'Esqueletos cableados', place: 'Pasillo de la sucursal' },
  { set: 'wellcheers', name: 'Opened Can of WellCheers', place: 'Sucursal de L Corp' },
  { set: 'machine', name: 'E.G.O Extraction Machine', place: 'Celda de contención' },
  { set: 'operator', name: 'The Disconnected Operator', place: 'Celda de contención' },
];
const RAID_BASE = 25, RAID_STEP = 25;
const raidPay = (stage) => RAID_BASE + RAID_STEP * stage;
const raidTotal = () => RAIDS.reduce((s, r, i) => s + raidPay(i), 0);
function startRaid() { startRaidStage(0, null, 0); }
function startRaidStage(stage, carry, earned) {
  SFX.play('confirm');
  const r = RAIDS[stage];
  startCombat({ id: r.set, ...COMBAT_SETS[r.set], tutorial: false, raid: { stage, carry, earned } });
}
function drawRaidPanel(t) {
  G.hubHits = [];
  const { x: mx, y: my, w: mw, h: mh } = MAP_PANEL;
  const x = mx, w = 312 - mx;
  rect(x, my, w, mh, '#0c0a14'); rect(x, my, w, 1, '#4a3018');
  rect(x, my, w, 12, '#18141e');
  txt('RAID · COMBATES SEGUIDOS', x + 6, my + 9, '#c09050', 9);
  drawWallet(x + w - 74, my + 3);
  wrap('Todos los enemigos seguidos, del más débil al más fuerte. La vida y las balas no se recuperan entre combates.', w - 12, 7)
    .forEach((ln, i) => txt(ln, x + 6, my + 21 + i * 7, '#8a8070', 7));
  const best = SAVE.get('raid_best', 0);
  RAIDS.forEach((r, i) => {
    const y = my + 37 + i * 19, h = 17;
    rect(x + 4, y, w - 8, h, '#16121c');
    rect(x + 4, y, 2, h, i < best ? '#4ac08a' : '#c0283a');
    txt(String(i + 1), x + 13, y + 11, '#ffd060', 9, 'center');
    txt(r.name, x + 22, y + 8, '#e8e4dc', 8);
    txt(r.place, x + 22, y + 15, '#6a6070', 7);
    if (i < best) txt('✓', x + w - 60, y + 11, '#4ac08a', 8, 'center');
    rect(x + w - 46, y + 6, 4, 4, '#5ae0c0');
    txt(`+${raidPay(i)}`, x + w - 39, y + 11, '#c8fff0', 8);
  });
  const by = my + 37 + RAIDS.length * 19 + 2;
  hubButton(x + w / 2 - 50, by, 100, 13, `EMPEZAR RAID · +${raidTotal()}`, () => startRaid());
  rect(x, my + mh - 11, w, 11, '#0c0a14');
  txt(`Mejor: ${best}/${RAIDS.length} · Raids completados: ${SAVE.get('raid_wins', 0)}`, x + 6, my + mh - 3, '#5d5850', 7);
}

// ---------------------------------------------------------------------
//  Workshop: unlocked by the story. What it will hold (designed later):
//  selling E.G.O weapons for Ahn, buying and upgrading equipment with Ahn,
//  and special bullets with effects for Gonza.
// ---------------------------------------------------------------------
const WORKSHOP_PLAN = [
  ['VENDER ARMAS E.G.O', 'Cambia las armas E.G.O que no uses por Ahn.'],
  ['EQUIPAMIENTO', 'Compra equipamiento para las ranuras de Mejoras.'],
  ['MEJORAR', 'Sube de nivel el equipamiento que ya tienes.'],
  ['BALAS ESPECIALES', 'Munición con efectos para la pistola de Gonza.'],
];
const WS = { tab: 'vender' };
function drawTaller(t) {
  G.hubHits = [];
  drawWide(() => drawHubBackdrop(t), 'hub');
  ctx.globalAlpha = 0.88; rect(-OX, 0, VW, NAV_Y, '#07050c'); ctx.globalAlpha = 1;
  metalFrame(4, 4, W - 8, NAV_Y - 8);
  drawStall(t, 8, 10, 116, 140);
  const rx = 130, ry = 10, rw = 182, rh = 140;
  rect(rx, ry, rw, rh, '#0e0c14'); rect(rx, ry, rw, 1, '#4a3018');
  const tabs = [['vender', 'VENDER'], ['equipo', 'EQUIPO'], ['mejorar', 'MEJORAR'], ['balas', 'BALAS']];
  tabs.forEach(([id, label], i) => {
    const bx = rx + 2 + i * 34, on = WS.tab === id;
    const hv = hubHit(bx, ry + 2, 33, 11, () => { WS.tab = id; SFX.play('select'); });
    rect(bx, ry + 2, 33, 11, on ? '#3a1820' : hv ? '#241820' : '#16121a');
    if (on) rect(bx, ry + 12, 33, 1, '#c0283a');
    txt(label, bx + 16.5, ry + 10, on ? '#fff' : '#a09080', 7, 'center');
  });
  drawWallet(0, ry + 20, rx + rw - 3);
  const body = { x: rx + 4, y: ry + 17, w: rw - 8, h: rh - 21 };
  if (WS.tab === 'vender') { drawSellTab({ ...body, y: body.y + 10, h: body.h - 10 }, t); return; }
  const plan = WORKSHOP_PLAN[tabs.findIndex(x => x[0] === WS.tab)];
  lbPanel(body.x, body.y + 14, body.w, 60, { accent: LB.red });
  lbNum(plan[0], body.x + 6, body.y + 28, LB.goldHi, 9);
  wrap(plan[1], body.w - 12, 7).forEach((ln, k) => txt(ln, body.x + 6, body.y + 38 + k * 7, LB.mute, 7));
  txt('PRÓXIMAMENTE', body.x + body.w / 2, body.y + 66, LB.dim, 8, 'center');
}
