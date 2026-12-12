// combat.js — turn-based combat engine for DEAD FREQUENCY (pure logic, no DOM).
// Every action returns an events[] array the UI animates: damage, shield,
// heal, draw, energy, resonance, switch, status, death, intent, summon,
// crit, surge, exhaust, discard (plus shuffle / phase / invalid extras).
// Events carry uid + cardId for card plays, target ('player' or enemy index),
// targetIndex, amount, and a crit flag on damage where relevant.

import { CARDS } from './data-cards.js';
import { ENEMIES } from './data-enemies.js';
import { RELICS } from './data-relics.js';
import { rngInt, rngPick, rngShuffle, rngChance, rngWeightedPick } from './rng.js';
import { applyRelicMaxHpBonus } from './state.js';

export const BANDS = ['low', 'mid', 'high'];
export const BASE_ENERGY = 3;
export const BASE_DRAW = 5;
export const HAND_LIMIT = 10;
export const MAX_RESONANCE = 10;
export const BASE_SURGE_COST = 5;
export const MAX_ENEMIES = 4;
export const ATTUNE_BONUS = 2;

const DURATION_STATUSES = ['weak', 'vulnerable', 'frail', 'silenced'];
// Band implied by a relic id when its value does not name one explicitly.
const RELIC_ID_BANDS = {
  'crimson-oscillator': 'high',
  'silent-core': 'low',
  'paradox-engine': 'mid',
};

// ---------------------------------------------------------------------------
// Card definitions / effective fx
// ---------------------------------------------------------------------------

export function cardDefinition(cardInstOrId) {
  const id = typeof cardInstOrId === 'string' ? cardInstOrId : cardInstOrId?.id;
  return CARDS[id] || null;
}

// fx of a card instance: base fx with the upgrade overrides merged on top.
export function effectiveCardFx(cardInst) {
  const def = cardDefinition(cardInst);
  if (!def) return {};
  const fx = { ...(def.fx || {}) };
  if (cardInst.up && def.up) {
    for (const [key, value] of Object.entries(def.up)) {
      if (key !== 'cost') fx[key] = value;
    }
  }
  return fx;
}

export function cardCost(combat, cardInst) {
  const def = cardDefinition(cardInst);
  if (!def) return 0;
  if (cardInst.up && def.up && typeof def.up.cost === 'number') return def.up.cost;
  return Math.max(0, Math.floor(def.cost) || 0);
}

export function isCardAttuned(combat, cardInst) {
  const def = cardDefinition(cardInst);
  if (!def) return false;
  const active = combat.player.activeBand;
  return def.band === active || def.band2 === active;
}

export function canPlayCard(combat, handIndex) {
  if (!combat || combat.over) return { ok: false, reason: 'combat-over' };
  if (combat.phase !== 'player') return { ok: false, reason: 'not-player-turn' };
  const cardInst = combat.player.hand[handIndex];
  if (!cardInst) return { ok: false, reason: 'no-card' };
  const def = cardDefinition(cardInst);
  if (!def) return { ok: false, reason: 'unknown-card' };
  if (def.unplayable || effectiveCardFx(cardInst).unplayable) {
    return { ok: false, reason: 'unplayable' };
  }
  if (cardCost(combat, cardInst) > combat.player.energy) {
    return { ok: false, reason: 'not-enough-energy' };
  }
  if (combat.bandLocked && !isCardAttuned(combat, cardInst)) {
    return { ok: false, reason: 'band-locked' };
  }
  return { ok: true, reason: null };
}

// ---------------------------------------------------------------------------
// Relic hooks
// ---------------------------------------------------------------------------

function relicDefinitionsOf(run) {
  if (!run || !Array.isArray(run.relics)) return [];
  return run.relics.map((id) => RELICS[id]).filter(Boolean);
}

function numericHookValue(relicDef) {
  const value = relicDef.value;
  if (typeof value === 'number') return value;
  if (value && typeof value.amount === 'number') return value.amount;
  if (value === true || value === undefined) return 1;
  return 0;
}

// Sum of a numeric hook across owned relics (combatStartDraw, surgeDiscount…).
export function relicHookValue(run, hook) {
  let total = 0;
  for (const def of relicDefinitionsOf(run)) {
    if (def.hook === hook) total += numericHookValue(def);
  }
  return total;
}

export function hasRelicHook(run, hook) {
  return relicDefinitionsOf(run).some((def) => def.hook === hook);
}

// bandDamage / bandShield: relics bound to a band the card belongs to
// (its band or its dual band2) count — "HIGH cards deal +2 damage".
function bandRelicBonus(run, hook, cardBands) {
  const bands = Array.isArray(cardBands) ? cardBands : [cardBands];
  let total = 0;
  for (const def of relicDefinitionsOf(run)) {
    if (def.hook !== hook) continue;
    const relicBand = def.value?.band || def.band || RELIC_ID_BANDS[def.id];
    if (bands.includes(relicBand)) total += numericHookValue(def);
  }
  return total;
}

function chanceHookValue(run, hook) {
  let total = relicHookValue(run, hook);
  if (total > 1) total /= 100;
  return Math.min(1, Math.max(0, total));
}

export function surgeCost(combat) {
  const discount = relicHookValue(combat.run, 'surgeDiscount');
  return Math.max(1, BASE_SURGE_COST - Math.floor(discount));
}

// ---------------------------------------------------------------------------
// Combat creation
// ---------------------------------------------------------------------------

// createCombat(run, encounterIds, opts {elite, boss, sector, roomType})
// Enemy stats are tuned per sector in the data tables; the engine adds
// Static level scaling (+8% HP per level) and elite-room scaling
// (x1.35 HP when the enemy is not already an elite).
export function createCombat(run, encounterIds, opts = {}) {
  const ids = Array.isArray(encounterIds) ? encounterIds : [encounterIds];

  // Safety net: a max-HP relic granted without its definition at pickup
  // time still applies before the next fight starts.
  for (const def of relicDefinitionsOf(run)) {
    applyRelicMaxHpBonus(run, def.id, def);
  }

  const combat = {
    run,
    rng: run.rng,
    sector: opts.sector || run.sector || 1,
    elite: Boolean(opts.elite),
    bossRoom: Boolean(opts.boss),
    roomType: opts.roomType || (opts.boss ? 'boss' : opts.elite ? 'elite' : 'combat'),
    turn: 1,
    phase: 'player',
    over: false,
    result: null,
    bandLocked: false,
    lastPlayed: null,
    log: [],
    startEvents: [],
    nextUid: 1,
    healAfterCombatApplied: false,
    player: {
      hp: run.hp,
      maxHp: run.maxHp,
      shield: 0,
      energy: BASE_ENERGY,
      maxEnergy: BASE_ENERGY,
      hand: [],
      drawPile: [],
      discardPile: [],
      exhaustPile: [],
      resonance: 0,
      maxResonance: MAX_RESONANCE,
      activeBand: 'mid',
      lastBand: null,
      statuses: freshStatuses(),
      cardsPlayedThisTurn: 0,
      feedbackStacks: 0,
    },
    enemies: [],
    _phaseSerial: 0,
    _statusAppliedAt: { player: {}, enemies: {} },
  };

  const player = combat.player;
  player.drawPile = run.deck.map((inst) => ({
    uid: combat.nextUid++, id: inst.id, up: Boolean(inst.up),
  }));
  rngShuffle(combat.rng, player.drawPile);

  for (const enemyId of ids.slice(0, MAX_ENEMIES)) {
    combat.enemies.push(makeEnemy(combat, enemyId));
  }

  const events = combat.startEvents;
  // Relic combat-start hooks.
  player.shield += Math.floor(relicHookValue(run, 'combatStartShield'));
  player.energy += Math.floor(relicHookValue(run, 'combatStartEnergy'));
  player.energy += Math.floor(relicHookValue(run, 'firstTurnEnergy'));
  player.resonance = clampResonance(Math.floor(relicHookValue(run, 'startResonance')));
  player.statuses.thorns += Math.floor(relicHookValue(run, 'thornsStart'));
  player.statuses.strength += Math.floor(relicHookValue(run, 'strengthStart'));
  if (player.shield > 0) {
    events.push({ kind: 'shield', target: 'player', amount: player.shield, source: 'relic' });
  }

  for (let i = 0; i < combat.enemies.length; i += 1) {
    chooseEnemyIntent(combat, combat.enemies[i]);
    events.push(intentEvent(combat, i));
  }

  const openingDraw = BASE_DRAW + Math.floor(relicHookValue(run, 'combatStartDraw'));
  drawCards(combat, openingDraw, events, 'opening-hand');

  const names = combat.enemies.map((enemy) => enemy.name).join(', ');
  addLog(combat, `Signal acquired: ${names}. Active frequency: MID.`);
  return combat;
}

function freshStatuses() {
  return {
    strength: 0, weak: 0, vulnerable: 0, frail: 0,
    static: 0, regen: 0, thorns: 0, silenced: 0,
  };
}

function makeEnemy(combat, enemyId) {
  const def = ENEMIES[enemyId] || {
    id: enemyId, name: enemyId, hp: [20, 26], art: 'static-wraith',
    pattern: [{ type: 'attack', dmg: 8 }], flavor: '',
  };
  const hpRange = Array.isArray(def.hp) ? def.hp : [def.hp || 20, def.hp || 20];
  let hp = rngInt(combat.rng, hpRange[0], hpRange[1]);
  hp = Math.round(hp * (1 + 0.08 * (combat.run.staticLevel || 0)));
  if (combat.elite && !def.elite && !def.boss) hp = Math.round(hp * 1.35);
  hp = Math.max(1, hp);

  return {
    uid: combat.nextUid++,
    id: def.id || enemyId,
    name: def.name || enemyId,
    hp,
    maxHp: hp,
    shield: 0,
    intent: null,
    statuses: freshStatuses(),
    art: def.art || 'static-wraith',
    boss: Boolean(def.boss),
    elite: Boolean(def.elite),
    flavor: def.flavor || '',
    sector: def.sector,
    phase: 1,
    phaseDefs: Array.isArray(def.phases) ? def.phases : null,
    chargePending: false,
    pattern: (def.pattern && def.pattern.length > 0
      ? def.pattern
      : [{ type: 'attack', dmg: 8 }]).map((template) => ({ ...template })),
  };
}

export function livingEnemies(combat) {
  return combat.enemies.filter((enemy) => enemy.hp > 0);
}

function firstLivingEnemyIndex(combat) {
  return combat.enemies.findIndex((enemy) => enemy.hp > 0);
}

// ---------------------------------------------------------------------------
// Enemy intents: chosen ahead, displayed, then executed exactly as shown
// ---------------------------------------------------------------------------

function chooseEnemyIntent(combat, enemy) {
  if (enemy.hp <= 0) {
    enemy.intent = null;
    return null;
  }
  if (enemy.statuses.silenced > 0) {
    enemy.intent = { type: 'silenced' };
    return enemy.intent;
  }
  if (enemy.chargePending) {
    enemy.chargePending = false;
    const heavyTemplate = enemy.pattern.find((t) => t.type === 'heavy');
    enemy.intent = normalizeIntent(combat, enemy, heavyTemplate || {
      type: 'heavy', dmg: 14 + 2 * combat.sector,
    });
    return enemy.intent;
  }
  let pool = enemy.pattern;
  if (livingEnemies(combat).length >= MAX_ENEMIES) {
    const withoutSummon = pool.filter((t) => t.type !== 'summon');
    if (withoutSummon.length > 0) pool = withoutSummon;
  }
  const template = rngWeightedPick(combat.rng, pool, (t) => t.weight ?? 1);
  enemy.intent = normalizeIntent(combat, enemy, template);
  return enemy.intent;
}

function normalizeIntent(combat, enemy, template) {
  const intent = { type: template.type };
  if (template.type === 'attack' || template.type === 'heavy') {
    intent.dmg = Math.max(1, Math.floor(template.dmg || 8));
    intent.hits = template.type === 'heavy' ? 1 : Math.max(1, Math.floor(template.hits) || 1);
  } else if (template.type === 'defend') {
    intent.shield = Math.max(1, Math.floor(template.shield ?? template.amount ?? 8));
  } else if (template.type === 'debuff') {
    intent.status = template.status || 'weak';
    intent.amount = Math.max(1, Math.floor(template.amount) || 1);
  } else if (template.type === 'buff') {
    intent.strength = Math.max(1, Math.floor(template.strength ?? template.amount) || 1);
  } else if (template.type === 'summon') {
    intent.enemyId = template.enemyId || template.summon || template.enemy
      || fallbackSummonId(combat);
  }
  return intent;
}

function fallbackSummonId(combat) {
  const candidates = Object.values(ENEMIES).filter((def) =>
    !def.boss && !def.elite
    && (def.sector === combat.sector || def.sector === 'any'));
  const anyNormal = Object.values(ENEMIES).filter((def) => !def.boss && !def.elite);
  const pick = rngPick(combat.rng, candidates.length > 0 ? candidates : anyNormal);
  return pick ? pick.id : 'static-wraith';
}

function intentEvent(combat, enemyIndex) {
  const enemy = combat.enemies[enemyIndex];
  return {
    kind: 'intent',
    target: enemyIndex,
    targetIndex: enemyIndex,
    intent: enemy.intent ? { ...enemy.intent } : null,
    text: describeIntent(enemy.intent),
  };
}

export function describeIntent(intent) {
  if (!intent) return 'No intent';
  switch (intent.type) {
    case 'attack':
      return intent.hits > 1
        ? `Attack ${intent.dmg}x${intent.hits}`
        : `Attack ${intent.dmg}`;
    case 'heavy': return `Heavy attack ${intent.dmg}`;
    case 'defend': return `Defend +${intent.shield} shield`;
    case 'debuff': return `Debuff: ${statusLabel(intent.status)} ${intent.amount}`;
    case 'charge': return 'Charging a heavy attack';
    case 'summon': {
      const summoned = ENEMIES[intent.enemyId];
      return `Summon ${summoned ? summoned.name : intent.enemyId}`;
    }
    case 'buff': return `Buff +${intent.strength} Strength`;
    case 'disrupt': return 'Disrupt your frequency';
    case 'silenced': return 'Silenced';
    default: return intent.type;
  }
}

function statusLabel(status) {
  const labels = {
    weak: 'Weak', vulnerable: 'Vulnerable', frail: 'Frail',
    static: 'Static', silenced: 'Silenced', strength: 'Strength',
    regen: 'Regen', thorns: 'Thorns',
  };
  return labels[status] || status;
}

// ---------------------------------------------------------------------------
// Shared primitives (all push events + log lines)
// ---------------------------------------------------------------------------

function addLog(combat, text) {
  combat.log.push(text);
  if (combat.log.length > 300) combat.log.splice(0, combat.log.length - 300);
}

function clampResonance(value) {
  return Math.min(MAX_RESONANCE, Math.max(0, Math.floor(value) || 0));
}

function syncRunHp(combat) {
  combat.run.hp = Math.max(0, Math.min(combat.run.maxHp, combat.player.hp));
  combat.player.maxHp = combat.run.maxHp;
}

function gainResonance(combat, amount, events, source) {
  const player = combat.player;
  const before = player.resonance;
  player.resonance = clampResonance(player.resonance + amount);
  const gained = player.resonance - before;
  if (gained !== 0) {
    events.push({ kind: 'resonance', target: 'player', amount: gained, source });
  }
  return gained;
}

function gainEnergy(combat, amount, events, source) {
  combat.player.energy = Math.max(0, combat.player.energy + Math.floor(amount));
  events.push({ kind: 'energy', target: 'player', amount: Math.floor(amount), source });
}

function healPlayer(combat, amount, events, source) {
  const player = combat.player;
  const healed = Math.min(player.maxHp - player.hp, Math.max(0, Math.floor(amount)));
  player.hp += healed;
  syncRunHp(combat);
  if (healed > 0) {
    events.push({ kind: 'heal', target: 'player', amount: healed, source });
    addLog(combat, `You recover ${healed} HP.`);
  }
  return healed;
}

// Shield gain for the player; frail cuts it by 25% unless exact is set
// (Resonance Surge amounts are exact by design).
function gainPlayerShield(combat, amount, events, source, exact = false) {
  let gained = Math.max(0, Math.floor(amount));
  if (!exact && combat.player.statuses.frail > 0) {
    gained = Math.floor(gained * 0.75);
  }
  combat.player.shield += gained;
  events.push({ kind: 'shield', target: 'player', amount: gained, source });
  if (gained > 0) addLog(combat, `You gain ${gained} shield.`);
  return gained;
}

function switchBand(combat, newBand, events, source) {
  const player = combat.player;
  if (!BANDS.includes(newBand) || newBand === player.activeBand) return false;
  if (combat.bandLocked) {
    addLog(combat, 'The Silence locks your frequency in place.');
    events.push({
      kind: 'switch', target: 'player', amount: 0,
      from: player.activeBand, to: player.activeBand, blocked: true, source,
    });
    return false;
  }
  const from = player.activeBand;
  player.activeBand = newBand;
  events.push({
    kind: 'switch', target: 'player', amount: 0, from, to: newBand, band: newBand, source,
  });
  addLog(combat, `Frequency shifts ${from.toUpperCase()} -> ${newBand.toUpperCase()}.`);
  const switchDraw = Math.floor(relicHookValue(combat.run, 'drawOnSwitch'));
  if (switchDraw > 0) drawCards(combat, switchDraw, events, 'relic-draw-on-switch');
  const switchEnergy = Math.floor(relicHookValue(combat.run, 'energyOnSwitch'));
  if (switchEnergy > 0) gainEnergy(combat, switchEnergy, events, 'relic-energy-on-switch');
  return true;
}

function drawCards(combat, count, events, source) {
  const player = combat.player;
  let drawn = 0;
  for (let i = 0; i < count; i += 1) {
    if (player.drawPile.length === 0) {
      if (player.discardPile.length === 0) break;
      player.drawPile = rngShuffle(combat.rng, player.discardPile.splice(0));
      events.push({ kind: 'shuffle', target: 'player', amount: player.drawPile.length, source });
      addLog(combat, 'Discard pile reshuffled into the draw pile.');
    }
    const cardInst = player.drawPile.pop();
    if (player.hand.length >= HAND_LIMIT) {
      player.discardPile.push(cardInst);
      events.push({
        kind: 'draw', target: 'player', amount: 0,
        uid: cardInst.uid, cardId: cardInst.id, overflow: true, source,
      });
      addLog(combat, `Hand full: ${cardName(cardInst.id)} is discarded.`);
    } else {
      player.hand.push(cardInst);
      drawn += 1;
      events.push({
        kind: 'draw', target: 'player', amount: 1,
        uid: cardInst.uid, cardId: cardInst.id, source,
      });
    }
  }
  return drawn;
}

function cardName(cardId) {
  return CARDS[cardId]?.name || cardId;
}

function markStatusApplied(combat, ownerKey, status) {
  if (ownerKey === 'player') {
    combat._statusAppliedAt.player[status] = combat._phaseSerial;
  } else {
    if (!combat._statusAppliedAt.enemies[ownerKey]) {
      combat._statusAppliedAt.enemies[ownerKey] = {};
    }
    combat._statusAppliedAt.enemies[ownerKey][status] = combat._phaseSerial;
  }
}

function applyStatusToPlayer(combat, status, amount, events, source) {
  const player = combat.player;
  const value = Math.floor(amount) || 0;
  if (value === 0 || !(status in player.statuses)) return;
  player.statuses[status] = Math.max(0, player.statuses[status] + value);
  markStatusApplied(combat, 'player', status);
  events.push({
    kind: 'status', target: 'player', amount: value, status, source,
  });
  addLog(combat, `You gain ${statusLabel(status)} ${value}.`);
}

function applyStatusToEnemy(combat, enemyIndex, status, amount, events, source) {
  const enemy = combat.enemies[enemyIndex];
  const value = Math.floor(amount) || 0;
  if (!enemy || enemy.hp <= 0 || value === 0 || !(status in enemy.statuses)) return;
  enemy.statuses[status] = Math.max(0, enemy.statuses[status] + value);
  markStatusApplied(combat, enemy.uid, status);
  events.push({
    kind: 'status', target: enemyIndex, targetIndex: enemyIndex,
    amount: value, status, source,
  });
  addLog(combat, `${enemy.name} gains ${statusLabel(status)} ${value}.`);
  if (status === 'silenced' && enemy.statuses.silenced > 0) {
    enemy.intent = { type: 'silenced' };
    events.push(intentEvent(combat, enemyIndex));
  }
}

// Damage to an enemy: shield absorbs first. Returns HP actually lost.
// opts: {crit, uid, cardId, source, reflectThorns}
function dealDamageToEnemy(combat, enemyIndex, rawAmount, events, opts = {}) {
  const enemy = combat.enemies[enemyIndex];
  if (!enemy || enemy.hp <= 0) return 0;
  const total = Math.max(0, Math.floor(rawAmount));
  const absorbed = Math.min(enemy.shield, total);
  enemy.shield -= absorbed;
  const hpLost = Math.min(enemy.hp, total - absorbed);
  enemy.hp -= hpLost;
  events.push({
    kind: 'damage', target: enemyIndex, targetIndex: enemyIndex,
    amount: hpLost, shieldAbsorbed: absorbed, total,
    crit: Boolean(opts.crit), uid: opts.uid, cardId: opts.cardId,
    source: opts.source || 'card',
  });
  if (total > 0) {
    addLog(combat, `${enemy.name} takes ${hpLost} damage`
      + (absorbed > 0 ? ` (${absorbed} absorbed by shield)` : '')
      + (opts.crit ? ' — CRITICAL!' : '') + '.');
  }

  if (opts.reflectThorns && enemy.statuses.thorns > 0 && combat.player.hp > 0) {
    dealDamageToPlayer(combat, enemy.statuses.thorns, events, {
      source: 'thorns', ignoreShield: false,
    });
  }

  if (enemy.hp <= 0) {
    enemy.intent = null;
    events.push({
      kind: 'death', target: enemyIndex, targetIndex: enemyIndex,
      amount: 0, enemyId: enemy.id, source: opts.source || 'card',
    });
    addLog(combat, `${enemy.name} flatlines.`);
    const killHeal = Math.floor(relicHookValue(combat.run, 'killHeal'));
    if (killHeal > 0 && combat.player.hp > 0) {
      healPlayer(combat, killHeal, events, 'relic-kill-heal');
    }
  } else {
    checkBossPhase(combat, enemyIndex, events);
  }
  return hpLost;
}

// Damage to the player. opts: {source, ignoreShield, crit, uid, cardId}
function dealDamageToPlayer(combat, rawAmount, events, opts = {}) {
  const player = combat.player;
  if (player.hp <= 0) return 0;
  const total = Math.max(0, Math.floor(rawAmount));
  const absorbed = opts.ignoreShield ? 0 : Math.min(player.shield, total);
  player.shield -= absorbed;
  const hpLost = Math.min(player.hp, total - absorbed);
  player.hp -= hpLost;
  syncRunHp(combat);
  events.push({
    kind: 'damage', target: 'player', amount: hpLost,
    shieldAbsorbed: absorbed, total, crit: Boolean(opts.crit),
    uid: opts.uid, cardId: opts.cardId, source: opts.source || 'enemy',
  });
  if (total > 0) {
    addLog(combat, `You take ${hpLost} damage`
      + (absorbed > 0 ? ` (${absorbed} absorbed by shield)` : '') + '.');
  }
  if (player.statuses.thorns > 0 && opts.source === 'enemy-attack'
      && typeof opts.attackerIndex === 'number') {
    const attacker = combat.enemies[opts.attackerIndex];
    if (attacker && attacker.hp > 0) {
      dealDamageToEnemy(combat, opts.attackerIndex, player.statuses.thorns, events, {
        source: 'player-thorns', reflectThorns: false,
      });
    }
  }
  return hpLost;
}

// The Silence changes pattern at 66% / 33% HP, summons help, and in phase 3
// locks the player's band. Phase patterns come from the enemy definition
// (def.phases: [{at, pattern, silenceLock}]); the fallback below covers a
// definition without them. Other bosses keep one pattern by design.
function checkBossPhase(combat, enemyIndex, events) {
  const enemy = combat.enemies[enemyIndex];
  if (!enemy || enemy.hp <= 0) return;
  if (enemy.id !== 'the-silence' && !enemy.phaseDefs) return;
  const fraction = enemy.hp / enemy.maxHp;
  const newPhase = fraction <= 0.33 ? 3 : fraction <= 0.66 ? 2 : 1;
  if (newPhase <= enemy.phase) return;
  enemy.phase = newPhase;

  const phaseDef = enemy.phaseDefs?.[newPhase - 2];
  if (phaseDef?.pattern?.length > 0) {
    enemy.pattern = phaseDef.pattern.map((template) => ({ ...template }));
  } else if (newPhase === 3) {
    enemy.pattern = [
      { type: 'heavy', dmg: 20, weight: 3 },
      { type: 'disrupt', weight: 2 },
      { type: 'attack', dmg: 11, hits: 2, weight: 3 },
      { type: 'debuff', status: 'weak', amount: 2, weight: 1 },
      { type: 'summon', weight: 1 },
    ];
  } else {
    const aggressive = enemy.pattern.filter((t) =>
      ['attack', 'heavy', 'disrupt', 'summon', 'debuff', 'charge'].includes(t.type));
    if (aggressive.length > 0) enemy.pattern = aggressive;
  }
  if (phaseDef?.silenceLock || (enemy.id === 'the-silence' && newPhase === 3)) {
    combat.bandLocked = true;
  }

  events.push({
    kind: 'phase', target: enemyIndex, targetIndex: enemyIndex,
    amount: newPhase, phase: newPhase, bandLocked: combat.bandLocked,
  });
  addLog(combat, newPhase === 3
    ? 'The Silence deepens. Your frequency is LOCKED.'
    : 'The Silence shifts its pattern.');

  if (livingEnemies(combat).length < MAX_ENEMIES) {
    summonEnemy(combat, fallbackSummonId(combat), events, 'boss-phase');
  }
  chooseEnemyIntent(combat, enemy);
  events.push(intentEvent(combat, enemyIndex));
}

function summonEnemy(combat, enemyId, events, source) {
  if (livingEnemies(combat).length >= MAX_ENEMIES) {
    addLog(combat, 'The signal is too crowded to summon more.');
    return null;
  }
  const enemy = makeEnemy(combat, enemyId);
  combat.enemies.push(enemy);
  const enemyIndex = combat.enemies.length - 1;
  chooseEnemyIntent(combat, enemy);
  events.push({
    kind: 'summon', target: enemyIndex, targetIndex: enemyIndex,
    amount: 0, enemyId: enemy.id, source,
  });
  events.push(intentEvent(combat, enemyIndex));
  addLog(combat, `${enemy.name} joins the broadcast.`);
  return enemy;
}

// ---------------------------------------------------------------------------
// Playing cards
// ---------------------------------------------------------------------------

export function playCard(combat, handIndex, targetIndex) {
  const events = [];
  const check = canPlayCard(combat, handIndex);
  if (!check.ok) {
    const cardInst = combat?.player?.hand?.[handIndex];
    events.push({
      kind: 'invalid', target: 'player', amount: 0, reason: check.reason,
      uid: cardInst?.uid, cardId: cardInst?.id,
    });
    if (check.reason === 'band-locked') {
      addLog(combat, 'Band locked: only attuned cards can be played.');
    }
    return events;
  }

  const player = combat.player;
  const cardInst = player.hand[handIndex];
  const def = cardDefinition(cardInst);
  const fx = effectiveCardFx(cardInst);
  const cost = cardCost(combat, cardInst);
  const previousLastBand = player.lastBand;
  const previousLastPlayed = combat.lastPlayed;
  const attuned = isCardAttuned(combat, cardInst);
  const activeBandBefore = player.activeBand;

  player.hand.splice(handIndex, 1);
  player.energy -= cost;
  player.cardsPlayedThisTurn += 1;
  combat.run.stats.cardsPlayed += 1;
  events.push({
    kind: 'play', target: 'player', amount: cost,
    uid: cardInst.uid, cardId: cardInst.id, attuned, band: def.band,
  });
  addLog(combat, `You play ${def.name}${attuned ? ' (attuned)' : ''}.`);

  // Attuned: +1 Resonance (plus relic extra) and +2 damage/shield numbers.
  // Otherwise the active band shifts to the card's band (band2 preferred).
  let bonus = 0;
  if (attuned) {
    const resonanceGain = 1 + Math.floor(relicHookValue(combat.run, 'attuneResonance'));
    gainResonance(combat, resonanceGain, events, 'attuned');
    bonus = ATTUNE_BONUS + Math.floor(relicHookValue(combat.run, 'attuneBonus'));
  } else {
    switchBand(combat, def.band2 || def.band, events, 'card');
  }
  // Feedback Loop bonus strengthens every other card played this turn.
  const feedbackBonus = fx.special === 'feedback-loop' ? 0 : player.feedbackStacks;
  bonus += feedbackBonus;

  const finalBand = def.band2 || def.band;
  const crit = attuned && activeBandBefore === 'high'
    && rngChance(combat.rng, chanceHookValue(combat.run, 'critChance'));
  if (crit) {
    events.push({
      kind: 'crit', target: 'player', amount: 0,
      uid: cardInst.uid, cardId: cardInst.id,
    });
  }

  const resolvedTarget = resolveTargetIndex(combat, def, targetIndex);
  const damageBefore = totalEnemyDamageInEvents(events);
  resolveCardFx(combat, {
    def, fx, cardInst, targetIndex: resolvedTarget, attuned, crit,
    bonus, finalBand, previousLastBand, previousLastPlayed, depth: 0,
  }, events);
  combat.run.stats.damageDealt += totalEnemyDamageInEvents(events) - damageBefore;

  // Dual-band cards settle the active frequency on band2 after resolving.
  if (def.band2 && def.band2 !== player.activeBand) {
    switchBand(combat, def.band2, events, 'dual-band');
  }
  player.lastBand = finalBand;

  // Echo cards keep the original snapshot so chains repeat the same card.
  if (!fx.repeatLast && !fx.copyLast) {
    combat.lastPlayed = {
      id: cardInst.id,
      up: cardInst.up,
      band: def.band,
      band2: def.band2 || null,
      target: def.target || 'none',
      fxSnapshot: { ...fx },
    };
  }
  // Paradox Engine: MID cards may refund 1 energy.
  if ((def.band === 'mid' || def.band2 === 'mid')
      && rngChance(combat.rng, chanceHookValue(combat.run, 'midEnergyChance'))) {
    gainEnergy(combat, 1, events, 'relic-mid-energy-chance');
    addLog(combat, 'The paradox engine hums: +1 energy.');
  }

  if (fx.exhaust || def.exhaust) {
    player.exhaustPile.push(cardInst);
    events.push({
      kind: 'exhaust', target: 'player', amount: 0,
      uid: cardInst.uid, cardId: cardInst.id,
    });
    const exhaustDraw = Math.floor(relicHookValue(combat.run, 'exhaustDraw'));
    if (exhaustDraw > 0 && !combat.over) {
      drawCards(combat, exhaustDraw, events, 'relic-exhaust-draw');
    }
  } else {
    player.discardPile.push(cardInst);
    events.push({
      kind: 'discard', target: 'player', amount: 0,
      uid: cardInst.uid, cardId: cardInst.id,
    });
  }

  checkCombatEnd(combat, events);
  return events;
}

function totalEnemyDamageInEvents(events) {
  return events
    .filter((event) => event.kind === 'damage' && event.target !== 'player')
    .reduce((sum, event) => sum + event.amount, 0);
}

function resolveTargetIndex(combat, def, targetIndex) {
  if (typeof targetIndex === 'number'
      && combat.enemies[targetIndex]?.hp > 0) {
    return targetIndex;
  }
  return firstLivingEnemyIndex(combat);
}

function targetEnemyIndices(combat, def, targetIndex) {
  if (def.target === 'all') {
    return combat.enemies
      .map((enemy, index) => (enemy.hp > 0 ? index : -1))
      .filter((index) => index >= 0);
  }
  const index = resolveTargetIndex(combat, def, targetIndex);
  return index >= 0 ? [index] : [];
}

// Generic fx interpreter. ctx carries the attune/feedback bonus, crit flag,
// previous band and previous played card for combo and echo effects.
function resolveCardFx(combat, ctx, events) {
  const { def, fx, cardInst } = ctx;
  const player = combat.player;
  const source = ctx.depth > 0 ? 'echo' : 'card';
  const enemiesHit = targetEnemyIndices(combat, def, ctx.targetIndex);
  const cardBands = [def.band, def.band2].filter(Boolean);
  const bandDamageBonus = bandRelicBonus(combat.run, 'bandDamage', cardBands);
  const bandShieldBonus = bandRelicBonus(combat.run, 'bandShield', cardBands);

  if (fx.hpCost) {
    dealDamageToPlayer(combat, fx.hpCost, events, {
      source: 'hp-cost', ignoreShield: true,
      uid: cardInst.uid, cardId: cardInst.id,
    });
    addLog(combat, `${def.name} costs ${fx.hpCost} HP.`);
  }

  // Damage resolves before enemy statuses, matching card text order
  // ("Deal 6 damage. Apply Vulnerable for 1 turn.").
  if (fx.dmg || fx.dmgPerResonance || fx.dmgIfLastBand) {
    let perHit = (fx.dmg || 0) + player.statuses.strength
      + ctx.bonus + bandDamageBonus;
    if (fx.dmgIfLastBand && ctx.previousLastBand === fx.dmgIfLastBand.band) {
      perHit += fx.dmgIfLastBand.bonus || 0;
      addLog(combat, `Combo: previous ${fx.dmgIfLastBand.band.toUpperCase()} `
        + `card adds ${fx.dmgIfLastBand.bonus} damage.`);
    }
    const resonanceDamage = (fx.dmgPerResonance || 0) * player.resonance;
    const hits = Math.max(1, Math.floor(fx.hits) || 1);
    for (const enemyIndex of enemiesHit) {
      for (let hit = 0; hit < hits; hit += 1) {
        if (combat.enemies[enemyIndex].hp <= 0) break;
        // Resonance-scaled damage is added once, on the first hit.
        let amount = perHit + (hit === 0 ? resonanceDamage : 0);
        if (player.statuses.weak > 0) amount = Math.floor(amount * 0.75);
        if (ctx.crit) amount = Math.floor(amount * 1.5);
        if (combat.enemies[enemyIndex].statuses.vulnerable > 0) {
          amount = Math.floor(amount * 1.5);
        }
        if ((fx.dmg || 0) > 0) amount = Math.max(1, amount);
        dealDamageToEnemy(combat, enemyIndex, amount, events, {
          crit: ctx.crit, uid: cardInst.uid, cardId: cardInst.id,
          source, reflectThorns: true,
        });
        if (player.hp <= 0) return;
      }
    }
  }

  for (const enemyIndex of enemiesHit) {
    if (fx.weak) applyStatusToEnemy(combat, enemyIndex, 'weak', fx.weak, events, source);
    if (fx.vulnerable) {
      applyStatusToEnemy(combat, enemyIndex, 'vulnerable', fx.vulnerable, events, source);
    }
    if (fx.static) applyStatusToEnemy(combat, enemyIndex, 'static', fx.static, events, source);
    if (fx.silenced) {
      applyStatusToEnemy(combat, enemyIndex, 'silenced', fx.silenced, events, source);
    }
    if (fx.frail) applyStatusToEnemy(combat, enemyIndex, 'frail', fx.frail, events, source);
  }

  let shieldGained = 0;
  if (fx.shield) {
    shieldGained = gainPlayerShield(
      combat, fx.shield + ctx.bonus + bandShieldBonus, events, source);
  }

  // Counterwave style: shield first, then strike back.
  if (fx.shieldThenCounter) {
    const counter = typeof fx.shieldThenCounter === 'number'
      ? fx.shieldThenCounter + ctx.bonus + bandDamageBonus
      : shieldGained;
    const counterTargets = enemiesHit.length > 0
      ? enemiesHit
      : [firstLivingEnemyIndex(combat)].filter((index) => index >= 0);
    for (const enemyIndex of counterTargets) {
      let amount = counter + player.statuses.strength;
      if (player.statuses.weak > 0) amount = Math.floor(amount * 0.75);
      if (combat.enemies[enemyIndex].statuses.vulnerable > 0) {
        amount = Math.floor(amount * 1.5);
      }
      dealDamageToEnemy(combat, enemyIndex, Math.max(0, amount), events, {
        crit: ctx.crit, uid: cardInst.uid, cardId: cardInst.id,
        source: 'counter', reflectThorns: true,
      });
      if (player.hp <= 0) return;
    }
  }

  if (fx.heal) healPlayer(combat, fx.heal, events, source);
  if (fx.strength) applyStatusToPlayer(combat, 'strength', fx.strength, events, source);
  if (fx.thorns) applyStatusToPlayer(combat, 'thorns', fx.thorns, events, source);
  if (fx.regen) applyStatusToPlayer(combat, 'regen', fx.regen, events, source);
  if (fx.energy) gainEnergy(combat, fx.energy, events, source);
  if (fx.resonance) gainResonance(combat, fx.resonance, events, source);
  if (fx.draw) drawCards(combat, fx.draw, events, source);
  // Frail-self lands after this card's own shield so it only bites later.
  if (fx.frailSelf) applyStatusToPlayer(combat, 'frail', fx.frailSelf, events, source);
  if (fx.staticSelf) applyStatusToPlayer(combat, 'static', fx.staticSelf, events, source);

  if (fx.repeatLast) repeatLastCard(combat, ctx, events);
  if (fx.copyLast) copyLastCardToHand(combat, ctx, events);
  if (fx.randomBand) {
    const others = BANDS.filter((band) => band !== player.activeBand);
    switchBand(combat, rngPick(combat.rng, others), events, 'random-band');
  }
  if (fx.special) resolveSpecialFx(combat, ctx, events, enemiesHit);
}

// Ghost Transmission style: replay the previous card's fx at a factor.
// Energy, resonance gain, HP cost and nested echo effects never repeat.
function repeatLastCard(combat, ctx, events) {
  const last = ctx.previousLastPlayed;
  if (!last || ctx.depth >= 2) {
    addLog(combat, 'The echo finds nothing to repeat.');
    return;
  }
  const factor = Math.min(1, Math.max(0, Number(ctx.fx.repeatLast) || 0));
  const scaled = scaleFxSnapshot(last.fxSnapshot, factor);
  const lastDef = CARDS[last.id] || ctx.def;
  addLog(combat, `Echo repeats ${cardName(last.id)} at ${Math.round(factor * 100)}% strength.`);
  events.push({
    kind: 'echo', target: 'player', amount: factor,
    uid: ctx.cardInst.uid, cardId: last.id,
  });
  resolveCardFx(combat, {
    ...ctx,
    def: { ...lastDef, target: last.target },
    fx: scaled,
    finalBand: last.band2 || last.band,
    depth: ctx.depth + 1,
  }, events);
}

function scaleFxSnapshot(fxSnapshot, factor) {
  const scaled = {};
  const scalable = ['dmg', 'shield', 'heal', 'static', 'weak', 'vulnerable',
    'silenced', 'thorns', 'strength', 'dmgPerResonance', 'shieldThenCounter'];
  for (const key of scalable) {
    if (typeof fxSnapshot[key] === 'number') {
      scaled[key] = Math.floor(fxSnapshot[key] * factor);
    }
  }
  if (fxSnapshot.hits) scaled.hits = fxSnapshot.hits;
  if (fxSnapshot.draw && factor >= 1) scaled.draw = fxSnapshot.draw;
  if (fxSnapshot.dmgIfLastBand) {
    scaled.dmgIfLastBand = {
      band: fxSnapshot.dmgIfLastBand.band,
      bonus: Math.floor((fxSnapshot.dmgIfLastBand.bonus || 0) * factor),
    };
  }
  return scaled;
}

// Infinite Echo style: a fresh copy of the previous card enters the hand
// (or the discard pile when the hand is full).
function copyLastCardToHand(combat, ctx, events) {
  const last = ctx.previousLastPlayed;
  if (!last) {
    addLog(combat, 'The echo finds nothing to copy.');
    return;
  }
  const copy = { uid: combat.nextUid++, id: last.id, up: last.up };
  const overflow = combat.player.hand.length >= HAND_LIMIT;
  if (overflow) combat.player.discardPile.push(copy);
  else combat.player.hand.push(copy);
  events.push({
    kind: 'draw', target: 'player', amount: overflow ? 0 : 1,
    uid: copy.uid, cardId: copy.id, overflow, source: 'copy-last',
  });
  addLog(combat, `A copy of ${cardName(last.id)} `
    + (overflow ? 'falls into the discard pile.' : 'enters your hand.'));
}

// One-off card specials. Unknown names still resolve their generic fx and
// simply log a fizzle, so new data can never crash the engine.
function resolveSpecialFx(combat, ctx, events, enemiesHit) {
  const { fx, cardInst } = ctx;
  const player = combat.player;
  const amount = Math.floor(fx.amount ?? fx.value ?? 0);

  switch (fx.special) {
    case 'feedback-loop': {
      // Card text: every other card played this turn deals +2 damage and
      // grants +2 shield. Stacks hold the current bonus and expire when
      // the next player turn starts.
      const stacks = Math.max(1, Math.floor(fx.stacks ?? amount) || 2);
      player.feedbackStacks = Math.min(10, player.feedbackStacks + stacks);
      events.push({
        kind: 'status', target: 'player', amount: player.feedbackStacks,
        status: 'feedback', uid: cardInst.uid, cardId: cardInst.id,
      });
      addLog(combat, `Feedback loop armed: cards you play this turn gain `
        + `+${player.feedbackStacks} damage and shield.`);
      break;
    }
    case 'spend-resonance':
    case 'consume-resonance':
    case 'void-collapse': {
      // Damage was already dealt via dmgPerResonance; now spend it all.
      const spent = player.resonance;
      if (spent > 0) gainResonance(combat, -spent, events, 'spend-resonance');
      addLog(combat, `Void collapse consumes ${spent} Resonance.`);
      break;
    }
    case 'double-resonance': {
      const gained = gainResonance(combat, player.resonance, events, 'double-resonance');
      addLog(combat, `Resonance doubles (+${gained}).`);
      break;
    }
    case 'shield-slam':
    case 'convert-shield-to-damage':
    case 'damage-equal-shield': {
      const slam = player.shield;
      player.shield = 0;
      events.push({ kind: 'shield', target: 'player', amount: -slam, source: 'shield-slam' });
      for (const enemyIndex of enemiesHit) {
        dealDamageToEnemy(combat, enemyIndex, slam, events, {
          uid: cardInst.uid, cardId: cardInst.id,
          source: 'shield-slam', reflectThorns: true,
        });
      }
      addLog(combat, `Your shield collapses into ${slam} damage.`);
      break;
    }
    case 'cleanse':
    case 'clear-debuffs': {
      for (const status of ['weak', 'vulnerable', 'frail', 'static', 'silenced']) {
        player.statuses[status] = 0;
      }
      events.push({ kind: 'status', target: 'player', amount: 0, status: 'cleanse' });
      addLog(combat, 'Interference cleared from your signal.');
      break;
    }
    case 'cycle-band':
    case 'swap-band': {
      const order = BANDS;
      const next = order[(order.indexOf(player.activeBand) + 1) % order.length];
      switchBand(combat, next, events, 'cycle-band');
      break;
    }
    case 'draw-per-enemy': {
      drawCards(combat, livingEnemies(combat).length, events, 'draw-per-enemy');
      break;
    }
    case 'resonance-per-enemy': {
      gainResonance(combat, livingEnemies(combat).length, events, 'resonance-per-enemy');
      break;
    }
    case 'heal-per-enemy': {
      healPlayer(combat, Math.max(1, amount || 2) * livingEnemies(combat).length,
        events, 'heal-per-enemy');
      break;
    }
    case 'discard-hand-draw':
    case 'exhaust-hand': {
      const discarded = player.hand.splice(0);
      for (const discardedCard of discarded) {
        if (fx.special === 'exhaust-hand') player.exhaustPile.push(discardedCard);
        else player.discardPile.push(discardedCard);
        events.push({
          kind: fx.special === 'exhaust-hand' ? 'exhaust' : 'discard',
          target: 'player', amount: 0,
          uid: discardedCard.uid, cardId: discardedCard.id, source: fx.special,
        });
      }
      drawCards(combat, discarded.length, events, fx.special);
      break;
    }
    case 'energy-if-attuned': {
      if (ctx.attuned) gainEnergy(combat, Math.max(1, amount || 1), events, 'energy-if-attuned');
      break;
    }
    case 'silence-all': {
      for (const enemyIndex of enemiesHit.length > 0
        ? enemiesHit
        : combat.enemies.map((e, i) => (e.hp > 0 ? i : -1)).filter((i) => i >= 0)) {
        applyStatusToEnemy(combat, enemyIndex, 'silenced',
          Math.max(1, amount || 1), events, 'silence-all');
      }
      break;
    }
    default:
      addLog(combat, `${ctx.def.name} resonates with no further effect.`);
      break;
  }
}

// ---------------------------------------------------------------------------
// Resonance Surge: costs 5 Resonance (relic-discountable), effect by band.
// Surge amounts are exact: no frail/strength/weak modification.
// ---------------------------------------------------------------------------

export function useSurge(combat) {
  const events = [];
  const player = combat.player;
  const cost = surgeCost(combat);
  if (combat.over || combat.phase !== 'player'
      || player.resonance < cost || player.statuses.silenced > 0) {
    events.push({
      kind: 'invalid', target: 'player', amount: 0,
      reason: player.statuses.silenced > 0 ? 'silenced' : 'surge-unavailable',
    });
    return events;
  }
  gainResonance(combat, -cost, events, 'surge');
  events.push({
    kind: 'surge', target: 'player', amount: cost, band: player.activeBand,
  });

  if (player.activeBand === 'low') {
    addLog(combat, 'LOW surge: a deep wave shields and mends you.');
    gainPlayerShield(combat, 14, events, 'surge', true);
    healPlayer(combat, 4, events, 'surge');
  } else if (player.activeBand === 'mid') {
    addLog(combat, 'MID surge: the carrier wave surges with possibilities.');
    drawCards(combat, 3, events, 'surge');
    gainEnergy(combat, 2, events, 'surge');
  } else {
    addLog(combat, 'HIGH surge: a piercing blast hits every enemy.');
    for (let i = 0; i < combat.enemies.length; i += 1) {
      if (combat.enemies[i].hp > 0) {
        dealDamageToEnemy(combat, i, 16, events, {
          source: 'surge', reflectThorns: false,
        });
      }
    }
    combat.run.stats.damageDealt += totalEnemyDamageInEvents(events);
  }
  checkCombatEnd(combat, events);
  return events;
}

// ---------------------------------------------------------------------------
// Turn flow: endPlayerTurn discards the hand; enemyTurn executes the shown
// intents in order, ticks statuses, then opens the next player turn.
// ---------------------------------------------------------------------------

export function endPlayerTurn(combat) {
  const events = [];
  if (combat.over || combat.phase !== 'player') {
    events.push({ kind: 'invalid', target: 'player', amount: 0, reason: 'not-player-turn' });
    return events;
  }
  const player = combat.player;
  for (const cardInst of player.hand.splice(0)) {
    player.discardPile.push(cardInst);
    events.push({
      kind: 'discard', target: 'player', amount: 0,
      uid: cardInst.uid, cardId: cardInst.id, source: 'end-turn',
    });
  }
  combat.phase = 'enemy';
  combat._phaseSerial += 1;
  events.push({ kind: 'turn', target: 'player', amount: combat.turn, phase: 'enemy' });
  addLog(combat, 'You end your turn. The static answers.');
  return events;
}

export function enemyTurn(combat) {
  const events = [];
  if (combat.over) return events;
  if (combat.phase === 'player') events.push(...endPlayerTurn(combat));

  // Only enemies alive at the start act; fresh summons wait a turn.
  const actingIndices = combat.enemies
    .map((enemy, index) => (enemy.hp > 0 ? index : -1))
    .filter((index) => index >= 0);

  for (const enemyIndex of actingIndices) {
    const enemy = combat.enemies[enemyIndex];
    if (!enemy || enemy.hp <= 0 || combat.player.hp <= 0) continue;

    // Enemy shield from its defend intent protected it through your turn.
    if (enemy.shield > 0) {
      events.push({
        kind: 'shield', target: enemyIndex, targetIndex: enemyIndex,
        amount: -enemy.shield, source: 'shield-reset',
      });
      enemy.shield = 0;
    }

    tickRegenAndStatic(combat, enemyIndex, events);
    if (enemy.hp <= 0) continue;

    const intent = enemy.intent || { type: 'silenced' };
    executeEnemyIntent(combat, enemyIndex, intent, events);
    if (checkCombatEnd(combat, events)) return events;
  }

  if (checkCombatEnd(combat, events)) return events;

  decrementDurationStatuses(combat, events);

  for (let i = 0; i < combat.enemies.length; i += 1) {
    if (combat.enemies[i].hp > 0) {
      chooseEnemyIntent(combat, combat.enemies[i]);
      events.push(intentEvent(combat, i));
    }
  }

  startPlayerTurn(combat, events);
  checkCombatEnd(combat, events);
  return events;
}

function executeEnemyIntent(combat, enemyIndex, intent, events) {
  const enemy = combat.enemies[enemyIndex];
  events.push({
    kind: 'intent', target: enemyIndex, targetIndex: enemyIndex,
    intent: { ...intent }, text: describeIntent(intent), executed: true,
  });

  switch (intent.type) {
    case 'attack':
    case 'heavy': {
      addLog(combat, `${enemy.name} ${intent.type === 'heavy' ? 'slams' : 'attacks'} `
        + `for ${intent.dmg}${intent.hits > 1 ? `x${intent.hits}` : ''}.`);
      for (let hit = 0; hit < (intent.hits || 1); hit += 1) {
        if (combat.player.hp <= 0 || enemy.hp <= 0) break;
        let amount = intent.dmg + enemy.statuses.strength;
        if (enemy.statuses.weak > 0) amount = Math.floor(amount * 0.75);
        if (combat.player.statuses.vulnerable > 0) {
          amount = Math.floor(amount * 1.5);
        }
        dealDamageToPlayer(combat, Math.max(1, amount), events, {
          source: 'enemy-attack', attackerIndex: enemyIndex,
        });
      }
      break;
    }
    case 'defend': {
      enemy.shield += intent.shield;
      events.push({
        kind: 'shield', target: enemyIndex, targetIndex: enemyIndex,
        amount: intent.shield, source: 'enemy-defend',
      });
      addLog(combat, `${enemy.name} gains ${intent.shield} shield.`);
      break;
    }
    case 'debuff': {
      addLog(combat, `${enemy.name} floods your signal with interference.`);
      applyStatusToPlayer(combat, intent.status, intent.amount, events, 'enemy-debuff');
      break;
    }
    case 'charge': {
      enemy.chargePending = true;
      events.push({
        kind: 'status', target: enemyIndex, targetIndex: enemyIndex,
        amount: 0, status: 'charging', source: 'enemy-charge',
      });
      addLog(combat, `${enemy.name} is charging a heavy attack.`);
      break;
    }
    case 'summon': {
      addLog(combat, `${enemy.name} calls through the static.`);
      summonEnemy(combat, intent.enemyId, events, 'enemy-summon');
      break;
    }
    case 'buff': {
      applyStatusToEnemy(combat, enemyIndex, 'strength', intent.strength,
        events, 'enemy-buff');
      break;
    }
    case 'disrupt': {
      const drained = gainResonance(combat, -2, events, 'disrupt');
      addLog(combat, `${enemy.name} disrupts your frequency`
        + (drained < 0 ? ` and drains ${-drained} Resonance.` : '.'));
      const others = BANDS.filter((band) => band !== combat.player.activeBand);
      switchBand(combat, rngPick(combat.rng, others), events, 'disrupt');
      break;
    }
    case 'silenced': {
      addLog(combat, `${enemy.name} is silenced and does nothing.`);
      break;
    }
    default:
      addLog(combat, `${enemy.name} hesitates in the static.`);
      break;
  }
}

function startPlayerTurn(combat, events) {
  const player = combat.player;
  combat.turn += 1;
  combat.phase = 'player';
  combat._phaseSerial += 1;
  player.cardsPlayedThisTurn = 0;
  player.feedbackStacks = 0;
  player.energy = player.maxEnergy;

  // Shield resets unless a retainShield relic holds it (a value above 1
  // caps how much shield is retained).
  if (hasRelicHook(combat.run, 'retainShield')) {
    const cap = relicHookValue(combat.run, 'retainShield');
    if (cap > 1 && player.shield > cap) player.shield = Math.floor(cap);
  } else if (player.shield > 0) {
    events.push({
      kind: 'shield', target: 'player', amount: -player.shield,
      source: 'shield-reset',
    });
    player.shield = 0;
  }

  events.push({ kind: 'turn', target: 'player', amount: combat.turn, phase: 'player' });
  addLog(combat, `Turn ${combat.turn}. Active frequency: `
    + `${player.activeBand.toUpperCase()}.`);

  tickRegenAndStatic(combat, 'player', events);
  if (player.hp > 0) drawCards(combat, BASE_DRAW, events, 'turn-draw');
}

// Regen heals, then Static bites; both count down by 1. Runs at the start
// of the owner's turn (player in startPlayerTurn, enemies in enemyTurn).
function tickRegenAndStatic(combat, owner, events) {
  const isPlayer = owner === 'player';
  const holder = isPlayer ? combat.player : combat.enemies[owner];
  if (!holder || holder.hp <= 0) return;
  const name = isPlayer ? 'You' : holder.name;

  if (holder.statuses.regen > 0) {
    const amount = holder.statuses.regen;
    holder.statuses.regen -= 1;
    if (isPlayer) {
      healPlayer(combat, amount, events, 'regen');
    } else {
      const healed = Math.min(holder.maxHp - holder.hp, amount);
      holder.hp += healed;
      if (healed > 0) {
        events.push({
          kind: 'heal', target: owner, targetIndex: owner,
          amount: healed, source: 'regen',
        });
        addLog(combat, `${name} regenerates ${healed} HP.`);
      }
    }
  }

  if (holder.statuses.static > 0 && holder.hp > 0) {
    const amount = holder.statuses.static;
    holder.statuses.static -= 1;
    addLog(combat, `Static crackles through ${isPlayer ? 'you' : name} for ${amount}.`);
    if (isPlayer) {
      dealDamageToPlayer(combat, amount, events, {
        source: 'static', ignoreShield: true,
      });
    } else {
      dealDamageToEnemy(combat, owner, amount, events, {
        source: 'static', reflectThorns: false,
      });
    }
  }
}

// Weak / Vulnerable / Frail / Silenced lose 1 at the end of the round,
// except a status applied during this same enemy phase (a fresh debuff on
// the player must survive to affect the coming turns).
function decrementDurationStatuses(combat, events) {
  const decrement = (holder, appliedAt, target) => {
    for (const status of DURATION_STATUSES) {
      if (holder.statuses[status] <= 0) continue;
      if (appliedAt && appliedAt[status] === combat._phaseSerial) continue;
      holder.statuses[status] -= 1;
      events.push({
        kind: 'status', target,
        targetIndex: typeof target === 'number' ? target : undefined,
        amount: -1, status, source: 'duration-tick',
      });
    }
  };
  decrement(combat.player, combat._statusAppliedAt.player, 'player');
  combat.enemies.forEach((enemy, index) => {
    if (enemy.hp > 0) {
      decrement(enemy, combat._statusAppliedAt.enemies[enemy.uid], index);
    }
  });
}

// ---------------------------------------------------------------------------
// Combat end
// ---------------------------------------------------------------------------

function checkCombatEnd(combat, events) {
  if (combat.over) return true;
  const playerDead = combat.player.hp <= 0;
  const allEnemiesDead = combat.enemies.length > 0
    && combat.enemies.every((enemy) => enemy.hp <= 0);
  if (!playerDead && !allEnemiesDead) return false;

  combat.over = true;
  combat.result = playerDead ? 'defeat' : 'victory';
  combat.phase = combat.result;
  syncRunHp(combat);

  if (combat.result === 'victory' && !combat.healAfterCombatApplied) {
    combat.healAfterCombatApplied = true;
    const heal = Math.floor(relicHookValue(combat.run, 'healAfterCombat'));
    if (heal > 0) healPlayer(combat, heal, events, 'relic-heal-after-combat');
  }
  events.push({
    kind: combat.result, target: 'player', amount: 0,
    result: combat.result, turn: combat.turn,
  });
  addLog(combat, combat.result === 'victory'
    ? 'The frequency clears. Victory.'
    : 'Your signal flatlines. Defeat.');
  return true;
}

// combatOver(combat) -> boolean. Also settles the healAfterCombat relic
// exactly once, so the UI may poll it freely. See combat.result for outcome.
export function combatOver(combat) {
  if (!combat) return true;
  if (!combat.over) checkCombatEnd(combat, []);
  return combat.over;
}

export function combatResult(combat) {
  combatOver(combat);
  return combat.result;
}
