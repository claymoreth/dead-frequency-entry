// DEAD FREQUENCY — boot, screen routing and full run flow.
// Menu -> sector map -> room (combat / elite / boss / shop / rest / upgrade /
// event / treasure) -> reward -> map -> ... -> final boss -> victory/defeat.
// Also owns settings, keyboard control, audio context switching and the
// deterministic ?shot=combat|map|boss|menu&seed=N screenshot staging.

import { CARDS } from './data-cards.js';
import { ENEMIES, ENCOUNTERS } from './data-enemies.js';
import { RELICS } from './data-relics.js';
import { EVENTS } from './data-events.js';
import { makeRng, rngInt, rngPick } from './rng.js';
import {
  createRun,
  loadMeta,
  recordRunEnd,
  advanceSector,
  applyRelicPickup,
  addCardToDeck,
  removeCardFromDeck,
  upgradeCard,
} from './state.js';
import { createCombat } from './combat.js';
import { generateSectorMap, enterNode as recordNodePick } from './map.js';
import { renderCombat, escapeHtml, makeEl } from './ui-combat.js';
import {
  renderMenu,
  renderMapScreen,
  renderReward,
  renderShop,
  renderRest,
  renderUpgradeStation,
  renderEvent,
  renderEventResult,
  renderTreasure,
  renderDeckOverlay,
  renderSettings,
  renderHowToPlay,
  renderVictory,
  renderDefeat,
  renderTopBar,
  relicDefOf,
} from './ui-screens.js';
import { startBackground } from './art.js';
import { initAudio, setVolumes, setMuted, playMusic, sfx } from './audio.js';

const appRoot = document.getElementById('app');
const topbarRoot = document.getElementById('topbar');
const overlayRoot = document.getElementById('overlay-root');
const bgCanvas = document.getElementById('bg');

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
const seedParam = params.get('seed');
const baseSeed = seedParam != null && seedParam !== '' ? Number(seedParam) >>> 0 : null;

const SHOP_CARD_PRICES = { common: 45, uncommon: 70, rare: 110, legendary: 160 };
const SHOP_RELIC_PRICE = 150;
const SHOP_HEAL_PRICE = 50;
const SHOP_HEAL_AMOUNT = 20;
const STARTER_CARD_IDS = new Set(['sonic-jab', 'static-barrier', 'echo-manipulation', 'overload']);

let meta = {
  runs: 0, wins: 0, bossesKilled: 0, bestSector: 0,
  unlockedTier: 1, staticUnlocked: false, highestStaticCleared: -1,
};
let settings = { volumes: { master: 0.8, music: 0.6, sfx: 0.8 }, muted: false };
let staticLevel = 0;
let run = null;
let combat = null;
let combatApi = null;
let runRng = makeRng(1);
let shopState = null;
let usedEventIds = new Set();
let runCounted = false;
let topbarVisible = false;
let overlayClose = null;
let audioReady = false;
let currentTrack = 'menu';
let stopBackground = null;

/* ---------------- small helpers ---------------- */

function safeSfx(name) {
  try { sfx(name); } catch (err) { /* audio is best-effort */ }
}

function setTrack(track) {
  currentTrack = track;
  if (audioReady) {
    try { playMusic(track); } catch (err) { /* audio is best-effort */ }
  }
}

function applyAudioSettings() {
  if (!audioReady) return;
  try {
    setVolumes(settings.volumes.master, settings.volumes.music, settings.volumes.sfx);
    setMuted(settings.muted);
  } catch (err) { /* audio is best-effort */ }
}

function loadSettings() {
  try {
    const raw = window.localStorage.getItem('dead-frequency-settings');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.volumes) settings.volumes = { ...settings.volumes, ...parsed.volumes };
      if (parsed && typeof parsed.muted === 'boolean') settings.muted = parsed.muted;
    }
  } catch (err) { /* storage unavailable: keep defaults */ }
}

function saveSettings() {
  try {
    window.localStorage.setItem('dead-frequency-settings', JSON.stringify(settings));
  } catch (err) { /* storage unavailable */ }
}

function loadMetaSafe() {
  try {
    const loaded = loadMeta();
    if (loaded && typeof loaded === 'object') meta = { ...meta, ...loaded };
  } catch (err) { /* keep defaults */ }
}

// Grant a relic through state.js so immediate pickup effects (max HP)
// apply exactly once. Returns true when newly granted.
function grantRelic(relicDef) {
  if (!run || !relicDef) return false;
  try {
    return applyRelicPickup(run, relicDef.id, relicDef);
  } catch (err) {
    if (!run.relics.includes(relicDef.id)) {
      run.relics.push(relicDef.id);
      return true;
    }
    return false;
  }
}

function setBackground(sector) {
  try {
    if (stopBackground) stopBackground();
    stopBackground = startBackground(bgCanvas, sector) || null;
  } catch (err) {
    stopBackground = null;
  }
}

function refreshTopBar(hpOverride) {
  if (!topbarVisible || !run) {
    topbarRoot.hidden = true;
    return;
  }
  renderTopBar(topbarRoot, run, {
    hpOverride,
    muted: settings.muted,
    onDeck: openDeckOverlay,
    onMute: toggleMute,
    onMenu: confirmAbandonRun,
  });
}

function exposeTestHooks() {
  window.__DF = {
    get run() { return run; },
    get combat() { return combat; },
    get meta() { return meta; },
    startRun: (seed) => startRun(seed),
    showMap: () => showMap(),
    version: '1.0.0',
  };
}

/* ---------------- deck / relic mutation helpers ----------------
   Prefer the state.js API; verify the mutation landed and fall back to a
   direct edit so the run can never desync from the UI. */

function addCard(id, upgraded) {
  if (!run || !CARDS[id]) return;
  const before = run.deck.length;
  try { addCardToDeck(run, id); } catch (err) { /* fall back below */ }
  if (run.deck.length === before) run.deck.push({ id, up: Boolean(upgraded) });
  else if (upgraded) run.deck[run.deck.length - 1].up = true;
}

function removeCardAt(index) {
  if (!run || index < 0 || index >= run.deck.length) return;
  const before = run.deck.length;
  try { removeCardFromDeck(run, index); } catch (err) { /* fall back below */ }
  if (run.deck.length === before) run.deck.splice(index, 1);
}

function upgradeCardAt(index) {
  if (!run || !run.deck[index]) return;
  try { upgradeCard(run, index); } catch (err) { /* fall back below */ }
  run.deck[index].up = true;
}

function healRun(amount) {
  if (!run || amount <= 0) return 0;
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  return Math.round(run.hp - before);
}

function relicHookTotal(hookName) {
  let total = 0;
  for (const relicId of (run && run.relics) || []) {
    const def = relicDefOf(relicId);
    if (def && def.hook === hookName && typeof def.value === 'number') total += def.value;
  }
  return total;
}

function shopDiscountFactor() {
  let discount = 0;
  for (const relicId of (run && run.relics) || []) {
    const def = relicDefOf(relicId);
    if (def && def.hook === 'shopDiscount' && typeof def.value === 'number') {
      discount += def.value > 1 ? def.value / 100 : def.value;
    }
  }
  return 1 - Math.max(0, Math.min(0.6, discount));
}

/* ---------------- reward pools ---------------- */

function unlockedTier() {
  let tier = meta.unlockedTier || 1;
  if ((meta.wins || 0) > 0) tier = Math.max(tier, 3);
  // A boss kill this run opens tier 2 immediately, before meta is recorded.
  if ((meta.runs || 0) > 0 || (meta.bossesKilled || 0) > 0
      || (run && run.stats && (run.stats.bossesWon || 0) > 0)) {
    tier = Math.max(tier, 2);
  }
  return tier;
}

function rewardCardPool() {
  const tier = unlockedTier();
  const pool = Object.values(CARDS).filter((def) =>
    def &&
    !STARTER_CARD_IDS.has(def.id) &&
    def.id !== 'dead-air' &&
    def.cat !== 'curse' &&
    (def.tier == null || def.tier <= tier));
  return pool.length ? pool : Object.values(CARDS).filter((def) => def && def.cat !== 'curse');
}

function rollRarity(weights) {
  const total = Object.values(weights).reduce((sum, w) => sum + w, 0);
  let roll = runRng() * total;
  for (const [rarity, weight] of Object.entries(weights)) {
    roll -= weight;
    if (roll <= 0) return rarity;
  }
  return 'common';
}

function pickCardChoices(count, kind) {
  const weightsByKind = {
    combat: { common: 58, uncommon: 30, rare: 10, legendary: 2 },
    elite: { common: 34, uncommon: 40, rare: 20, legendary: 6 },
    boss: { common: 10, uncommon: 34, rare: 40, legendary: 16 },
  };
  const weights = weightsByKind[kind] || weightsByKind.combat;
  const pool = rewardCardPool();
  const chosen = [];
  const chosenIds = new Set();
  for (let attempt = 0; attempt < 60 && chosen.length < count; attempt++) {
    const rarity = rollRarity(weights);
    const candidates = pool.filter((def) => def.rarity === rarity && !chosenIds.has(def.id));
    const fallback = pool.filter((def) => !chosenIds.has(def.id));
    const source = candidates.length ? candidates : fallback;
    if (!source.length) break;
    const def = rngPick(runRng, source);
    chosenIds.add(def.id);
    chosen.push({ id: def.id, up: false });
  }
  return chosen;
}

function pickRandomCardDef(rarityHint) {
  const pool = rewardCardPool();
  let candidates = pool;
  if (rarityHint === 'rare') {
    candidates = pool.filter((def) => def.rarity === 'rare' || def.rarity === 'legendary');
    if (!candidates.length) candidates = pool;
  }
  return candidates.length ? rngPick(runRng, candidates) : null;
}

function pickRelicDef() {
  const tier = unlockedTier();
  const owned = new Set((run && run.relics) || []);
  const pool = Object.values(RELICS).filter((def) =>
    def && !owned.has(def.id) && (def.tier == null || def.tier <= tier));
  return pool.length ? rngPick(runRng, pool) : null;
}

/* ---------------- encounter picking ---------------- */

function enemiesMatching(predicate) {
  return Object.values(ENEMIES).filter(predicate);
}

function sectorMatches(def, sector) {
  return def.sector === sector || def.sector === 'any' || def.sector == null;
}

function encounterTableFor(sector, kind) {
  if (!ENCOUNTERS || typeof ENCOUNTERS !== 'object') return null;
  const candidates = [
    ENCOUNTERS[sector],
    ENCOUNTERS[sector - 1],
    ENCOUNTERS[`sector${sector}`],
    ENCOUNTERS[`sector-${sector}`],
  ];
  for (const table of candidates) {
    if (!table) continue;
    if (Array.isArray(table) && table.length && Array.isArray(table[0])) {
      return kind === 'combat' ? table : null;
    }
    if (typeof table === 'object' && !Array.isArray(table)) {
      const sub = table[kind] || (kind === 'combat' ? table.normal : null);
      if (Array.isArray(sub) && sub.length) {
        return Array.isArray(sub[0]) ? sub : [sub];
      }
    }
  }
  if (Array.isArray(ENCOUNTERS) && ENCOUNTERS.length && Array.isArray(ENCOUNTERS[0])) {
    return kind === 'combat' ? ENCOUNTERS : null;
  }
  return null;
}

function pickEncounter(sector, kind) {
  const table = encounterTableFor(sector, kind);
  if (table && table.length) {
    const picked = rngPick(runRng, table);
    if (Array.isArray(picked) && picked.length) return [...picked];
  }
  if (kind === 'boss') {
    const bosses = enemiesMatching((def) => def.boss && sectorMatches(def, sector));
    const anyBoss = enemiesMatching((def) => def.boss);
    const source = bosses.length ? bosses : anyBoss;
    if (source.length) return [rngPick(runRng, source).id];
  }
  if (kind === 'elite') {
    const elites = enemiesMatching((def) => def.elite && !def.boss && sectorMatches(def, sector));
    const anyElite = enemiesMatching((def) => def.elite && !def.boss);
    const source = elites.length ? elites : anyElite;
    if (source.length) {
      const ids = [rngPick(runRng, source).id];
      const minions = enemiesMatching((def) => !def.elite && !def.boss && sectorMatches(def, sector));
      if (sector >= 2 && minions.length && runRng() < 0.45) ids.push(rngPick(runRng, minions).id);
      return ids;
    }
  }
  const normals = enemiesMatching((def) => !def.elite && !def.boss && sectorMatches(def, sector));
  const source = normals.length ? normals : enemiesMatching((def) => !def.boss);
  const count = Math.min(3, 1 + (runRng() < 0.72 ? 1 : 0) + (sector >= 3 && runRng() < 0.4 ? 1 : 0));
  const ids = [];
  for (let i = 0; i < count && source.length; i++) ids.push(rngPick(runRng, source).id);
  return ids.length ? ids : Object.keys(ENEMIES).slice(0, 1);
}

/* ---------------- overlays ---------------- */

function closeActiveOverlay() {
  if (overlayClose) {
    const close = overlayClose;
    overlayClose = null;
    close();
    return true;
  }
  return false;
}

function openDeckOverlay() {
  if (!run) return;
  closeActiveOverlay();
  overlayClose = renderDeckOverlay(overlayRoot, run.deck, {
    title: 'Your Deck',
    onClose: () => { overlayClose = null; },
  });
}

function openSettings() {
  closeActiveOverlay();
  overlayClose = renderSettings(overlayRoot, {
    volumes: settings.volumes,
    muted: settings.muted,
    onChange: (volumes, muted) => {
      settings = { volumes, muted };
      applyAudioSettings();
      saveSettings();
      refreshTopBar();
    },
    onClose: () => { overlayClose = null; },
  });
}

function openHowToPlay() {
  closeActiveOverlay();
  overlayClose = renderHowToPlay(overlayRoot, {
    onClose: () => { overlayClose = null; },
  });
}

function toggleMute() {
  settings.muted = !settings.muted;
  applyAudioSettings();
  saveSettings();
  refreshTopBar();
}

function confirmAbandonRun() {
  if (!run) {
    showMenu();
    return;
  }
  closeActiveOverlay();
  const backdrop = makeEl('div', 'overlay-backdrop');
  const panel = makeEl('div', 'overlay-card holo-panel settings-panel');
  panel.appendChild(makeEl('h2', 'overlay-title', 'Abandon this run?'));
  panel.appendChild(makeEl(
    'p',
    'event-body',
    'The broadcast will cut to dead air. This run will be counted as finished.',
  ));
  const actions = makeEl('div', 'reward-actions');
  actions.style.marginTop = '20px';
  const stayBtn = makeEl('button', 'btn btn-primary', 'Keep Broadcasting');
  stayBtn.type = 'button';
  const abandonBtn = makeEl('button', 'btn btn-danger', 'Abandon Run');
  abandonBtn.type = 'button';
  const close = () => {
    backdrop.remove();
    if (overlayClose === close) overlayClose = null;
  };
  stayBtn.addEventListener('click', () => { safeSfx('ui-click'); close(); });
  abandonBtn.addEventListener('click', () => {
    safeSfx('ui-click');
    close();
    countRunEnd(false);
    showMenu();
  });
  actions.append(stayBtn, abandonBtn);
  panel.appendChild(actions);
  backdrop.appendChild(panel);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
  });
  overlayRoot.appendChild(backdrop);
  overlayClose = close;
}

/* ---------------- screens & flow ---------------- */

function showMenu() {
  combat = null;
  combatApi = null;
  topbarVisible = false;
  refreshTopBar();
  setBackground(0);
  setTrack('menu');
  renderMenu(appRoot, {
    meta,
    staticLevel,
    staticUnlocked: Boolean(meta.staticUnlocked) || (meta.wins || 0) > 0,
    onNewRun: () => startRun(),
    onHowToPlay: openHowToPlay,
    onSettings: openSettings,
    onStaticChange: (level) => {
      staticLevel = level;
      showMenu();
    },
  });
  exposeTestHooks();
}

function startRun(seedOverride, opts = {}) {
  const seed = seedOverride != null
    ? Number(seedOverride) >>> 0
    : (baseSeed != null ? baseSeed : (Date.now() % 2147483647) >>> 0);
  run = createRun(seed, staticLevel);
  run.sector = run.sector || 1;
  // run.row starts at -1 (no node picked yet); reachableNodes relies on it.
  run.shards = run.shards || 0;
  run.relics = run.relics || [];
  run.deck = run.deck || [];
  run.removals = run.removals || 0;
  run.visitedIds = run.visitedIds || [];
  run.stats = run.stats || {};
  runRng = makeRng((seed ^ 0x9e3779b9) >>> 0);
  if (!run.map) {
    try {
      run.map = generateSectorMap(makeRng((seed + run.sector * 7919) >>> 0), run.sector);
    } catch (err) {
      run.map = { rows: [], edges: [] };
    }
  }
  combat = null;
  combatApi = null;
  shopState = null;
  usedEventIds = new Set();
  runCounted = false;
  setBackground(run.sector);
  exposeTestHooks();
  if (!opts.deferScreen) showMap();
  return run;
}

function showMap() {
  if (!run) {
    showMenu();
    return;
  }
  combat = null;
  combatApi = null;
  topbarVisible = true;
  refreshTopBar();
  setTrack('explore');
  renderMapScreen(appRoot, run, { onPick: enterNode });
  exposeTestHooks();
}

function enterNode(node) {
  if (!run || !node) return;
  try {
    recordNodePick(run, node);
  } catch (err) {
    run.nodeId = node.id;
    run.currentNodeId = node.id;
    run.row = node.row || 0;
  }
  if (!run.visitedIds.includes(node.id)) run.visitedIds.push(node.id);
  refreshTopBar();
  switch (node.type) {
    case 'elite':
      startCombatRoom('elite');
      break;
    case 'boss':
      startCombatRoom('boss');
      break;
    case 'shop':
      openShop();
      break;
    case 'rest':
      openRest();
      break;
    case 'upgrade':
      openUpgradeStation();
      break;
    case 'event':
      openEvent();
      break;
    case 'treasure':
      openTreasure();
      break;
    case 'combat':
    default:
      startCombatRoom('combat');
      break;
  }
}

function startCombatRoom(kind, forcedEncounterIds) {
  const encounterIds = forcedEncounterIds || pickEncounter(run.sector, kind);
  combat = createCombat(run, encounterIds, {
    kind,
    sector: run.sector,
    elite: kind === 'elite',
    boss: kind === 'boss',
  });
  topbarVisible = true;
  refreshTopBar(combat.player.hp);
  setTrack(kind === 'boss' ? 'boss' : 'combat');
  combatApi = renderCombat(appRoot, run, combat, {
    onVictory: () => afterCombatVictory(kind),
    onDefeat: () => afterDefeat(),
    onStateChange: (state) => {
      if (run && state && state.player) {
        run.hp = state.player.hp;
        refreshTopBar(state.player.hp);
      }
    },
  });
  exposeTestHooks();
}

function afterCombatVictory(kind) {
  if (!run || !combat) return;
  // combat.player.hp already includes the engine's healAfterCombat relic.
  run.hp = Math.max(1, combat.player.hp);
  run.stats.combatsWon = (run.stats.combatsWon || 0) + 1;
  if (kind === 'elite') run.stats.elitesWon = (run.stats.elitesWon || 0) + 1;
  if (kind === 'boss') run.stats.bossesWon = (run.stats.bossesWon || 0) + 1;

  let healed = 0;

  const shardRanges = {
    combat: [14, 24],
    elite: [32, 48],
    boss: [75, 95],
  };
  const [low, high] = shardRanges[kind] || shardRanges.combat;
  const shards = rngInt(runRng, low, high) + run.sector * 3;
  run.shards += shards;
  run.stats.shardsEarned = (run.stats.shardsEarned || 0) + shards;

  let grantedRelic = null;
  if (kind === 'elite' || kind === 'boss') {
    grantedRelic = pickRelicDef();
    if (grantedRelic) grantRelic(grantedRelic);
  }

  if (kind === 'boss') {
    healed += healRun(Math.floor(run.maxHp * 0.25));
  } else if (kind === 'elite') {
    healed += healRun(10);
  }

  const choiceCount = 3 + (relicHookTotal('extraCardChoice') > 0 ? 1 : 0);
  const titles = {
    combat: 'Signal Cleared',
    elite: 'Elite Silenced',
    boss: 'Boss Silenced',
  };
  const subtitles = {
    combat: 'The static settles. Salvage what you can.',
    elite: 'A stronger voice, gone quiet. Its relic is yours.',
    boss: run.sector >= 4
      ? 'The Silence itself has stopped answering.'
      : 'The sector opens. The next frequency awaits.',
  };

  combat = null;
  combatApi = null;
  topbarVisible = true;
  refreshTopBar();
  setTrack('explore');
  safeSfx('reward');
  renderReward(appRoot, {
    title: titles[kind] || titles.combat,
    subtitle: subtitles[kind] || subtitles.combat,
    shards,
    heal: healed > 0 ? healed : 0,
    relic: grantedRelic,
    cards: pickCardChoices(choiceCount, kind),
    onPick: (cardInst) => {
      addCard(cardInst.id, cardInst.up);
      proceedAfterRoom(kind);
    },
    onSkip: () => proceedAfterRoom(kind),
  });
  exposeTestHooks();
}

function proceedAfterRoom(kind) {
  if (kind === 'boss') {
    if (run.sector >= 4) {
      doVictory();
      return;
    }
    try {
      advanceSector(run);
    } catch (err) {
      run.sector += 1;
      run.row = -1;
      run.nodeId = null;
      run.currentNodeId = null;
      try {
        run.map = generateSectorMap(runRng, run.sector);
      } catch (err2) {
        run.map = { rows: [], edges: [] };
      }
    }
    run.visitedIds = [];
    setBackground(run.sector);
    safeSfx('switch');
  }
  showMap();
}

function openShop() {
  const discount = shopDiscountFactor();
  const price = (base) => Math.max(1, Math.round(base * discount));
  const offers = pickCardChoices(3, 'elite').map((cardInst) => {
    const def = CARDS[cardInst.id];
    return {
      ...cardInst,
      price: price(SHOP_CARD_PRICES[def ? def.rarity : 'common'] || 45),
      sold: false,
    };
  });
  const relicDef = pickRelicDef();
  shopState = {
    cards: offers,
    relic: relicDef ? { id: relicDef.id, price: price(SHOP_RELIC_PRICE), sold: false } : null,
    removalPrice: price(75 + 25 * (run.removals || 0)),
    healPrice: price(SHOP_HEAL_PRICE),
    healAmount: SHOP_HEAL_AMOUNT,
  };
  renderShopScreen();
}

function renderShopScreen() {
  topbarVisible = true;
  refreshTopBar();
  setTrack('explore');
  renderShop(appRoot, run, shopState, {
    onBuyCard: (index) => {
      const offer = shopState.cards[index];
      if (!offer || offer.sold || run.shards < offer.price) return;
      run.shards -= offer.price;
      offer.sold = true;
      addCard(offer.id, offer.up);
      renderShopScreen();
    },
    onBuyRelic: () => {
      const offer = shopState.relic;
      if (!offer || offer.sold || run.shards < offer.price) return;
      run.shards -= offer.price;
      offer.sold = true;
      grantRelic(relicDefOf(offer.id) || { id: offer.id });
      renderShopScreen();
    },
    onRemove: (deckIndex) => {
      if (run.shards < shopState.removalPrice) return;
      run.shards -= shopState.removalPrice;
      run.removals = (run.removals || 0) + 1;
      removeCardAt(deckIndex);
      shopState.removalPrice = Math.max(
        1,
        Math.round((75 + 25 * run.removals) * shopDiscountFactor()),
      );
      renderShopScreen();
    },
    onHeal: () => {
      if (run.shards < shopState.healPrice || run.hp >= run.maxHp) return;
      run.shards -= shopState.healPrice;
      healRun(shopState.healAmount);
      renderShopScreen();
    },
    onLeave: () => showMap(),
  });
}

function openRest() {
  topbarVisible = true;
  refreshTopBar();
  setTrack('explore');
  renderRest(appRoot, run, {
    onHeal: (amount) => {
      healRun(amount);
      showMap();
    },
    onUpgrade: (deckIndex) => {
      upgradeCardAt(deckIndex);
      showMap();
    },
    onLeave: () => showMap(),
  });
}

function openUpgradeStation() {
  topbarVisible = true;
  refreshTopBar();
  setTrack('explore');
  renderUpgradeStation(appRoot, run, {
    onUpgrade: (deckIndex) => {
      upgradeCardAt(deckIndex);
      showMap();
    },
    onRemove: (deckIndex) => {
      removeCardAt(deckIndex);
      showMap();
    },
    onLeave: () => showMap(),
  });
}

function openEvent() {
  const all = Array.isArray(EVENTS) ? EVENTS : Object.values(EVENTS || {});
  const fresh = all.filter((eventDef) => eventDef && !usedEventIds.has(eventDef.id));
  const source = fresh.length ? fresh : all;
  if (!source.length) {
    showMap();
    return;
  }
  const eventDef = rngPick(runRng, source);
  usedEventIds.add(eventDef.id);
  topbarVisible = true;
  refreshTopBar();
  setTrack('explore');
  renderEvent(appRoot, eventDef, {
    onChoice: (index, choice) => applyEventChoice(eventDef, choice),
  });
}

function applyEventChoice(eventDef, choice) {
  const fx = (choice && choice.fx) || {};
  const lootLines = [];
  let grantedRelic = null;
  let grantedCard = null;

  if (fx.shards) {
    run.shards = Math.max(0, run.shards + fx.shards);
    lootLines.push(fx.shards > 0 ? `◆ +${fx.shards} shards` : `◆ ${fx.shards} shards`);
  }
  if (fx.hp) {
    if (fx.hp > 0) {
      const healed = healRun(fx.hp);
      if (healed) lootLines.push(`✚ +${healed} HP`);
    } else {
      run.hp = Math.max(1, run.hp + fx.hp);
      lootLines.push(`♥ ${fx.hp} HP`);
    }
  }
  if (fx.heal) {
    const healed = healRun(fx.heal);
    if (healed) lootLines.push(`✚ +${healed} HP`);
  }
  if (fx.card) {
    const def = pickRandomCardDef(fx.card === 'rare' ? 'rare' : null);
    if (def) {
      addCard(def.id, false);
      grantedCard = { id: def.id, up: false };
      lootLines.push(`▤ Gained ${def.name}`);
    }
  }
  if (fx.relic) {
    grantedRelic = pickRelicDef();
    if (grantedRelic) {
      grantRelic(grantedRelic);
      lootLines.push(`◆ Relic: ${grantedRelic.name}`);
    } else {
      run.shards += 60;
      lootLines.push('◆ +60 shards instead');
    }
  }
  if (fx.curse && CARDS['dead-air']) {
    addCard('dead-air', false);
    lootLines.push('☣ Curse added: Dead Air');
  }
  if (fx.upgradeRandom) {
    const candidates = run.deck
      .map((cardInst, index) => ({ cardInst, index }))
      .filter(({ cardInst }) => !cardInst.up);
    if (candidates.length) {
      const pick = rngPick(runRng, candidates);
      upgradeCardAt(pick.index);
      const def = CARDS[pick.cardInst.id];
      lootLines.push(`▲ Upgraded ${def ? def.name : pick.cardInst.id}`);
    }
  }
  if (fx.removeRandom && run.deck.length > 1) {
    const index = rngInt(runRng, 0, run.deck.length - 1);
    const def = CARDS[run.deck[index].id];
    removeCardAt(index);
    lootLines.push(`✂ Removed ${def ? def.name : 'a card'}`);
  }

  refreshTopBar();
  if (lootLines.length) safeSfx('reward');
  renderEventResult(appRoot, eventDef, choice, {
    lootLines,
    relic: grantedRelic,
    card: grantedCard,
    onContinue: () => showMap(),
  });
}

function openTreasure() {
  const relicDef = pickRelicDef();
  topbarVisible = true;
  refreshTopBar();
  setTrack('explore');
  renderTreasure(appRoot, relicDef, {
    shards: relicDef ? 0 : 60,
    onTake: () => {
      if (relicDef) grantRelic(relicDef);
      else run.shards += 60;
      showMap();
    },
  });
}

function countRunEnd(won) {
  if (runCounted || shotMode) return '';
  runCounted = true;
  let unlockText = '';
  if (won && (meta.wins || 0) === 0) {
    unlockText = 'Static difficulty unlocked · Tier 3 cards and relics unlocked';
  } else if ((meta.runs || 0) === 0 && (meta.bossesKilled || 0) === 0) {
    unlockText = 'Tier 2 cards and relics unlocked';
  }
  try {
    recordRunEnd(meta, run, won ? 'win' : 'loss');
  } catch (err) {
    meta.runs = (meta.runs || 0) + 1;
    if (won) meta.wins = (meta.wins || 0) + 1;
  }
  return unlockText;
}

function doVictory() {
  const unlockText = countRunEnd(true);
  combat = null;
  combatApi = null;
  topbarVisible = false;
  refreshTopBar();
  setTrack('victory');
  safeSfx('victory-sting');
  renderVictory(appRoot, run, {
    meta,
    unlockText,
    onMenu: showMenu,
    onNewRun: () => startRun(),
  });
  exposeTestHooks();
}

function afterDefeat() {
  if (run && combat) run.hp = Math.max(0, combat.player.hp);
  const unlockText = countRunEnd(false);
  combatApi = null;
  topbarVisible = false;
  refreshTopBar();
  setTrack('defeat');
  renderDefeat(appRoot, run, {
    meta,
    unlockText,
    onMenu: showMenu,
    onNewRun: () => startRun(),
  });
  exposeTestHooks();
}

/* ---------------- screenshot staging ----------------
   Real game state, staged deterministically: a genuine run is created and
   enriched with a plausible deck / relics, then routed to the requested
   screen. Nothing is saved to meta in shot mode. */

function enrichRunForShot(cardIds, upgradedCount, relicIds, hp, shards) {
  cardIds.forEach((id, index) => {
    if (CARDS[id]) addCard(id, index < upgradedCount);
  });
  for (const relicId of relicIds) {
    if (RELICS[relicId]) grantRelic(RELICS[relicId]);
  }
  run.hp = Math.min(run.maxHp, hp);
  run.shards = shards;
}

function stageShot(mode, seed) {
  runCounted = true;
  if (mode === 'menu') {
    meta = {
      runs: 7, wins: 2, bossesKilled: 9, bestSector: 4,
      unlockedTier: 3, staticUnlocked: true, highestStaticCleared: 1,
    };
    staticLevel = 1;
    showMenu();
    return;
  }

  startRun(seed, { deferScreen: true });
  runCounted = true;

  if (mode === 'map') {
    run.sector = 2;
    try {
      run.map = generateSectorMap(makeRng((seed + 2 * 7919) >>> 0), 2);
    } catch (err) { /* keep sector 1 map */ }
    enrichRunForShot(
      ['sonic-rupture', 'counterwave', 'ghost-transmission', 'feedback-loop', 'dead-channel'],
      1,
      ['broken-antenna', 'last-receiver', 'crimson-oscillator'],
      54,
      137,
    );
    // Walk two floors along real edges so visited/current/reachable read true.
    const nodes = run.map && Array.isArray(run.map.rows) ? run.map.rows.flat() : [];
    const byId = new Map(nodes.map((node) => [node.id, node]));
    let cursor = nodes.find((node) => node.row === 0 && (node.next || []).length);
    for (let step = 0; step < 2 && cursor; step++) {
      run.visitedIds.push(cursor.id);
      const nextIds = cursor.next || [];
      cursor = byId.get(nextIds[step === 0 ? 0 : nextIds.length - 1]) || cursor;
    }
    if (cursor) {
      run.nodeId = cursor.id;
      run.row = cursor.row || 0;
      if (!run.visitedIds.includes(cursor.id)) run.visitedIds.push(cursor.id);
    }
    setBackground(2);
    showMap();
    return;
  }

  if (mode === 'boss') {
    run.sector = 4;
    enrichRunForShot(
      ['sonic-rupture', 'counterwave', 'void-collapse', 'ghost-transmission',
        'dead-channel', 'feedback-loop', 'blackout-protocol', 'infinite-echo'],
      3,
      ['broken-antenna', 'last-receiver', 'crimson-oscillator', 'silent-core', 'paradox-engine'],
      61,
      212,
    );
    setBackground(4);
    startCombatRoom('boss');
    if (combat) {
      combat.player.resonance = 7;
      combat.player.shield = 10;
      const boss = combat.enemies[0];
      if (boss) boss.hp = Math.ceil(boss.maxHp * 0.78);
      combat.log = [
        'The Silence notices you.',
        'Attuned hit: Resonance rising.',
        'Shield holding at 10.',
      ];
      if (combatApi) combatApi.refresh();
    }
    return;
  }

  // Default: combat
  enrichRunForShot(
    ['sonic-rupture', 'counterwave', 'ghost-transmission', 'feedback-loop'],
    1,
    ['broken-antenna', 'last-receiver'],
    58,
    96,
  );
  let encounterIds = pickEncounter(1, 'combat');
  if (encounterIds.length < 2) {
    const extra = pickEncounter(1, 'combat');
    encounterIds = [...encounterIds, ...extra].slice(0, 2);
  }
  startCombatRoom('combat', encounterIds);
  if (combat) {
    combat.player.resonance = 6;
    combat.player.shield = 8;
    const first = combat.enemies[0];
    if (first) first.hp = Math.ceil(first.maxHp * 0.55);
    // Guarantee a readable hand: at least one Attuned (MID) card visible.
    const hand = combat.player.hand || [];
    const hasAttuned = hand.some((cardInst) => {
      const def = CARDS[cardInst.id];
      return def && (def.band === combat.player.activeBand || def.band2 === combat.player.activeBand);
    });
    if (!hasAttuned && hand.length) {
      const drawPile = combat.player.drawPile || [];
      const swapIndex = drawPile.findIndex((cardInst) => {
        const def = CARDS[cardInst.id];
        return def && (def.band === combat.player.activeBand || def.band2 === combat.player.activeBand);
      });
      if (swapIndex >= 0) {
        const tmp = hand[hand.length - 1];
        hand[hand.length - 1] = drawPile[swapIndex];
        drawPile[swapIndex] = tmp;
      }
    }
    combat.log = [
      'Attuned strike landed for 9.',
      'Resonance 6 — Surge is ready.',
      'Enemy intent: heavy static incoming.',
    ];
    if (combatApi) combatApi.refresh();
  }
}

/* ---------------- keyboard & audio gesture ---------------- */

function onKeyDown(event) {
  const target = event.target;
  const tag = target && target.tagName ? target.tagName.toLowerCase() : '';
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

  if (event.key === 'Escape') {
    if (closeActiveOverlay()) return;
    if (combatApi && combatApi.closeOverlay()) return;
    if (combatApi) combatApi.cancelTargeting();
    return;
  }
  if (event.key === 'm' || event.key === 'M') {
    toggleMute();
    return;
  }
  if (!combatApi) return;
  if (event.key === 'e' || event.key === 'E') {
    combatApi.endTurn();
    return;
  }
  if (/^[1-9]$/.test(event.key)) {
    combatApi.handleNumberKey(Number(event.key));
  }
}

function initAudioOnGesture() {
  if (audioReady) return;
  try {
    initAudio();
    audioReady = true;
    applyAudioSettings();
    playMusic(currentTrack);
  } catch (err) {
    audioReady = false;
  }
}

/* ---------------- boot ---------------- */

function boot() {
  loadSettings();
  loadMetaSafe();
  setBackground(0);
  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('pointerdown', initAudioOnGesture);
  window.addEventListener('keydown', initAudioOnGesture);
  exposeTestHooks();

  if (shotMode) {
    const seed = baseSeed != null ? baseSeed : 20261211;
    stageShot(shotMode, seed);
  } else {
    showMenu();
  }
}

boot();
