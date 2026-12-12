// state.js — run state and persistent meta progression for DEAD FREQUENCY.
// A run is a plain object; the seeded rng lives on the run so every system
// (map, combat, rewards) draws from one deterministic stream.

import { makeRng } from './rng.js';
import { generateSectorMap } from './map.js';

export const META_STORAGE_KEY = 'dead-frequency-meta';
export const BASE_MAX_HP = 80;
export const STARTING_SHARDS = 99;
export const MAX_STATIC_LEVEL = 5;

export function starterDeck() {
  return [
    { id: 'sonic-jab', up: false },
    { id: 'sonic-jab', up: false },
    { id: 'sonic-jab', up: false },
    { id: 'sonic-jab', up: false },
    { id: 'static-barrier', up: false },
    { id: 'static-barrier', up: false },
    { id: 'static-barrier', up: false },
    { id: 'static-barrier', up: false },
    { id: 'echo-manipulation', up: false },
    { id: 'overload', up: false },
  ];
}

// createRun(seed, staticLevel) — staticLevel 0..5 (Static difficulty):
// starting max HP drops 4 per level (floor 48); enemy HP +8% per level is
// applied in combat.js createCombat via run.staticLevel.
export function createRun(seed, staticLevel = 0) {
  const runSeed = seed == null ? Date.now() : seed;
  const level = clampStaticLevel(staticLevel);
  const rng = makeRng(runSeed);
  const maxHp = Math.max(48, BASE_MAX_HP - 4 * level);

  const run = {
    seed: runSeed,
    rng,
    staticLevel: level,
    sector: 1,
    row: -1,
    currentNodeId: null,
    nodeId: null,
    hp: maxHp,
    maxHp,
    shards: STARTING_SHARDS,
    deck: starterDeck(),
    relics: [],
    map: null,
    removals: 0,
    stats: {
      combatsWon: 0,
      elitesWon: 0,
      bossesWon: 0,
      cardsPlayed: 0,
      damageDealt: 0,
    },
    meta: loadMeta(),
    // Relic ids whose max-HP pickup bonus has already been applied, so the
    // bonus can never double-apply if pickup is reported twice.
    maxHpRelicsApplied: [],
  };
  run.map = generateSectorMap(rng, run.sector);
  return run;
}

function clampStaticLevel(staticLevel) {
  const level = Math.floor(Number(staticLevel) || 0);
  return Math.min(MAX_STATIC_LEVEL, Math.max(0, level));
}

// Move to the next sector: fresh map, back to "no node picked yet".
export function advanceSector(run) {
  run.sector += 1;
  run.row = -1;
  run.currentNodeId = null;
  run.nodeId = null;
  run.map = generateSectorMap(run.rng, run.sector);
  return run.map;
}

// ---- deck manipulation -----------------------------------------------------

export function addCardToDeck(run, cardId, upgraded = false) {
  const instance = { id: cardId, up: Boolean(upgraded) };
  run.deck.push(instance);
  return instance;
}

export function removeCardFromDeck(run, index) {
  if (index < 0 || index >= run.deck.length) return null;
  const [removed] = run.deck.splice(index, 1);
  return removed;
}

// Returns true only when the card actually became upgraded.
export function upgradeCard(run, index) {
  const instance = run.deck[index];
  if (!instance || instance.up) return false;
  instance.up = true;
  return true;
}

// ---- relics ----------------------------------------------------------------

export function hasRelic(run, relicId) {
  return Boolean(run && Array.isArray(run.relics) && run.relics.includes(relicId));
}

// Grant a relic. Pass the relic definition when available so an immediate
// pickup effect (max HP) applies at once; combat.js also sweeps for any
// unapplied max-HP relic at combat start as a safety net.
// Returns true when the relic was newly granted.
export function applyRelicPickup(run, relicId, relicDef = null) {
  if (!run || !relicId || hasRelic(run, relicId)) return false;
  run.relics.push(relicId);
  if (relicDef) applyRelicMaxHpBonus(run, relicId, relicDef);
  return true;
}

// Apply a maxHp-hook relic's bonus once: +value max HP and +value current HP.
export function applyRelicMaxHpBonus(run, relicId, relicDef) {
  if (!run || !relicDef) return false;
  if (!Array.isArray(run.maxHpRelicsApplied)) run.maxHpRelicsApplied = [];
  if (run.maxHpRelicsApplied.includes(relicId)) return false;
  const bonus = relicMaxHpValue(relicDef);
  if (bonus <= 0) return false;
  run.maxHpRelicsApplied.push(relicId);
  run.maxHp += bonus;
  run.hp = Math.min(run.maxHp, run.hp + bonus);
  return true;
}

function relicMaxHpValue(relicDef) {
  if (relicDef.hook === 'maxHp') return Math.max(0, Math.floor(Number(relicDef.value) || 0));
  if (typeof relicDef.maxHp === 'number') return Math.max(0, Math.floor(relicDef.maxHp));
  return 0;
}

// ---- HP helpers (keep run.hp clamped; combat syncs through these) ---------

export function healRun(run, amount) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + Math.max(0, Math.floor(amount) || 0));
  return run.hp - before;
}

export function damageRun(run, amount) {
  const before = run.hp;
  run.hp = Math.max(0, run.hp - Math.max(0, Math.floor(amount) || 0));
  return before - run.hp;
}

// ---- meta progression (localStorage, fully guarded) ------------------------

export function defaultMeta() {
  return {
    runs: 0,
    wins: 0,
    bossesKilled: 0,
    bestSector: 0,
    unlockedTier: 1,
    staticUnlocked: false,
    highestStaticCleared: -1,
  };
}

export function loadMeta() {
  const meta = defaultMeta();
  try {
    const raw = globalThis.localStorage?.getItem(META_STORAGE_KEY);
    if (!raw) return meta;
    const stored = JSON.parse(raw);
    if (stored && typeof stored === 'object') {
      for (const key of Object.keys(meta)) {
        if (stored[key] !== undefined) meta[key] = stored[key];
      }
    }
  } catch (error) {
    // Storage unavailable (private mode, file protocol): play with defaults.
  }
  return refreshMetaUnlocks(meta);
}

export function saveMeta(meta) {
  try {
    globalThis.localStorage?.setItem(META_STORAGE_KEY, JSON.stringify(meta));
    return true;
  } catch (error) {
    return false;
  }
}

// Unlock tiers: tier 2 after 1 run or 1 boss kill; tier 3 + Static after a win.
export function refreshMetaUnlocks(meta) {
  let tier = 1;
  if (meta.runs >= 1 || meta.bossesKilled >= 1) tier = 2;
  if (meta.wins >= 1) tier = 3;
  meta.unlockedTier = Math.max(meta.unlockedTier || 1, tier);
  if (meta.wins >= 1) meta.staticUnlocked = true;
  return meta;
}

// Record a finished run into meta and persist it. outcome: 'win' | 'loss'.
export function recordRunEnd(meta, run, outcome) {
  meta.runs += 1;
  if (outcome === 'win') {
    meta.wins += 1;
    if (run && typeof run.staticLevel === 'number') {
      meta.highestStaticCleared = Math.max(meta.highestStaticCleared, run.staticLevel);
    }
  }
  if (run) {
    meta.bossesKilled += run.stats?.bossesWon || 0;
    meta.bestSector = Math.max(meta.bestSector, run.sector || 0);
  }
  refreshMetaUnlocks(meta);
  saveMeta(meta);
  return meta;
}
