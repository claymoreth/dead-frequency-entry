// DEAD FREQUENCY — combat screen UI.
// Renders the full battle stage (operator, enemies + intents, frequency dial,
// resonance meter, hand fan, piles, surge, end turn) and animates the event
// stream returned by the combat engine. Also owns cardEl(), the shared card
// DOM builder used by every other screen.

import { CARDS } from './data-cards.js';
import { ENEMIES } from './data-enemies.js';
import {
  playCard as enginePlayCard,
  endPlayerTurn,
  enemyTurn,
  useSurge,
  combatOver,
  surgeCost,
  canPlayCard,
} from './combat.js';
import { cardArtSvg, enemyArtSvg, operatorArtSvg } from './art.js';
import { floatText, burstParticles, screenShake, shieldBreakFx, critFx } from './fx.js';
import { sfx } from './audio.js';

export const BANDS = ['low', 'mid', 'high'];
export const BAND_LABEL = { low: 'LOW', mid: 'MID', high: 'HIGH' };
export const BAND_FREQ = { low: '88.1', mid: '101.7', high: '140.0' };
export const BAND_COLOR = { low: '#2effc4', mid: '#22e6ff', high: '#ff3ea5' };

const SURGE_EFFECT_TEXT = {
  low: 'Gain 14 Shield · Heal 4',
  mid: 'Draw 3 cards · Gain 2 Energy',
  high: 'Deal 16 damage to ALL enemies',
};

const STATUS_META = {
  strength: { label: 'STR', icon: '▲', cls: 'st-strength', title: 'Strength: deals bonus damage per hit' },
  weak: { label: 'WEAK', icon: '▽', cls: 'st-weak', title: 'Weak: deals 25% less damage' },
  vulnerable: { label: 'VULN', icon: '◎', cls: 'st-vulnerable', title: 'Vulnerable: takes 50% more damage' },
  frail: { label: 'FRAIL', icon: '◇', cls: 'st-frail', title: 'Frail: gains 25% less Shield' },
  static: { label: 'STATIC', icon: '≋', cls: 'st-static', title: 'Static: loses HP at the start of its turn' },
  regen: { label: 'REGEN', icon: '✚', cls: 'st-regen', title: 'Regeneration: heals at the start of its turn' },
  thorns: { label: 'THORNS', icon: '✦', cls: 'st-thorns', title: 'Thorns: reflects damage when hit' },
  silenced: { label: 'SILENCED', icon: '✕', cls: 'st-silenced', title: 'Silenced: cannot act' },
};

export function escapeHtml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function makeEl(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html != null) node.innerHTML = html;
  return node;
}

function hashString(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 100000;
}

export function cardDefOf(cardInst) {
  if (!cardInst) return null;
  if (cardInst.def) return cardInst.def;
  return CARDS[cardInst.id] || null;
}

export function cardCostOf(cardInst) {
  const def = cardDefOf(cardInst);
  if (!def) return 0;
  if (cardInst.up && def.up && typeof def.up.cost === 'number') return def.up.cost;
  return typeof def.cost === 'number' ? def.cost : 0;
}

export function isAttunedTo(cardInst, activeBand) {
  const def = cardDefOf(cardInst);
  if (!def || !activeBand) return false;
  return def.band === activeBand || def.band2 === activeBand;
}

// Highlight numbers and game keywords inside card rules text.
function formatCardText(raw) {
  const escaped = escapeHtml(raw || '');
  return escaped.replace(
    /\b(Attuned|Exhaust|Resonance|Shield|Weak|Vulnerable|Static|Silenced|Strength|Frail|Thorns|Surge)\b|\d+/g,
    (match) => (/^\d+$/.test(match) ? `<b>${match}</b>` : `<span class="kw">${match}</span>`),
  );
}

const BAND_GLYPH = { low: '◉', mid: '≋', high: '⚡' };

/**
 * Build one card element.
 * cardInst: {uid, id, up}. opts: {size, attuned, disabled, unaffordable,
 * selected, sold, pickable, hotkey, price, onClick, title}
 */
export function cardEl(cardInst, opts = {}) {
  const def = cardDefOf(cardInst) || {
    id: (cardInst && cardInst.id) || 'unknown',
    name: (cardInst && cardInst.id) || 'Unknown Signal',
    band: 'mid', cat: 'attack', rarity: 'common', cost: 0, text: '',
  };
  const band = BANDS.includes(def.band) ? def.band : 'mid';
  const upgraded = Boolean(cardInst && cardInst.up);
  const classes = ['card', `band-${band}`, `rarity-${def.rarity || 'common'}`, `cat-${def.cat || 'attack'}`];
  if (opts.size) classes.push(`card-${opts.size}`);
  if (def.band2 && BANDS.includes(def.band2)) classes.push('dual');
  if (upgraded) classes.push('card-upgraded');
  if (opts.attuned) classes.push('card-attuned');
  if (opts.disabled) classes.push('card-disabled');
  if (opts.selected) classes.push('card-selected');
  if (opts.sold) classes.push('card-sold');
  if (opts.pickable) classes.push('card-pickable');

  const card = makeEl('div', classes.join(' '));
  card.dataset.cardId = def.id;
  if (cardInst && cardInst.uid != null) card.dataset.uid = String(cardInst.uid);
  if (def.band2 && BAND_COLOR[def.band2]) card.style.setProperty('--band2', BAND_COLOR[def.band2]);
  if (opts.title) card.title = opts.title;

  const cost = cardCostOf(cardInst || { id: def.id });
  const head = makeEl('div', 'card-head');
  const costOrb = makeEl('div', `card-cost${opts.unaffordable ? ' cost-unaffordable' : ''}`, String(cost));
  costOrb.title = `Costs ${cost} Energy`;
  const nameEl = makeEl('div', 'card-name', escapeHtml(def.name) + (upgraded ? ' +' : ''));
  head.append(costOrb, nameEl);
  card.appendChild(head);

  const tags = makeEl('div', 'card-band-tags');
  tags.appendChild(makeEl('span', `band-tag bt-${band}`, BAND_LABEL[band]));
  if (def.band2 && BANDS.includes(def.band2)) {
    tags.appendChild(makeEl('span', 'band-tag-arrow', '⇄'));
    tags.appendChild(makeEl('span', `band-tag bt-${def.band2}`, BAND_LABEL[def.band2]));
  }
  card.appendChild(tags);

  const artBox = makeEl('div', 'card-art');
  let artMarkup = '';
  try {
    artMarkup = cardArtSvg(def, hashString((cardInst && cardInst.uid) || def.id)) || '';
  } catch (err) {
    artMarkup = '';
  }
  if (artMarkup && artMarkup.includes('<svg')) artBox.innerHTML = artMarkup;
  else artBox.appendChild(makeEl('div', 'art-fallback', BAND_GLYPH[band]));
  card.appendChild(artBox);

  const meta = makeEl('div', 'card-meta');
  meta.appendChild(makeEl('span', 'card-cat', escapeHtml(def.cat || '')));
  meta.appendChild(makeEl('span', 'card-rarity', escapeHtml(def.rarity || '')));
  card.appendChild(meta);

  const text = upgraded && def.upText ? def.upText : (def.text || '');
  card.appendChild(makeEl('div', 'card-text', formatCardText(text)));

  const keywords = makeEl('div', 'card-keywords');
  if (opts.attuned) keywords.appendChild(makeEl('span', 'card-keyword kw-attuned', 'Attuned'));
  if (def.exhaust) keywords.appendChild(makeEl('span', 'card-keyword kw-exhaust', 'Exhaust'));
  if (keywords.childNodes.length) card.appendChild(keywords);

  if (opts.hotkey != null) card.appendChild(makeEl('div', 'card-hotkey', String(opts.hotkey)));
  if (opts.price != null) {
    const priceCls = `card-price${opts.priceUnaffordable ? ' price-unaffordable' : ''}`;
    card.appendChild(makeEl('div', priceCls, opts.sold ? 'SOLD' : `◆ ${opts.price}`));
  }

  if (typeof opts.onClick === 'function') {
    card.addEventListener('click', (event) => {
      event.stopPropagation();
      opts.onClick(cardInst, card, event);
    });
    card.addEventListener('mouseenter', () => { try { sfx('ui-hover'); } catch (err) { /* audio optional */ } });
  }
  return card;
}

export function statusChipsEl(statuses) {
  const row = makeEl('div', 'status-row');
  if (!statuses || typeof statuses !== 'object') return row;
  for (const key of Object.keys(STATUS_META)) {
    const raw = statuses[key];
    if (raw == null) continue;
    const value = typeof raw === 'number' ? raw : (raw.amount != null ? raw.amount : raw.turns);
    if (!value) continue;
    const meta = STATUS_META[key];
    const chip = makeEl('span', `status-chip ${meta.cls}`, `${meta.icon} ${meta.label} ${value}`);
    chip.title = meta.title;
    row.appendChild(chip);
  }
  return row;
}

export function shieldBadgeEl(amount) {
  const badge = makeEl('span', 'shield-badge');
  badge.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<path d="M12 2 L20 5 V11 C20 16.5 16.6 20.4 12 22 C7.4 20.4 4 16.5 4 11 V5 Z" ' +
    'fill="rgba(34,230,255,0.35)" stroke="#22e6ff" stroke-width="1.8"/></svg>' +
    `<span>${amount}</span>`;
  badge.title = `Shield ${amount}: absorbs damage before HP`;
  return badge;
}

export function hpBarEl(hp, maxHp) {
  const safeMax = Math.max(1, maxHp || 1);
  const pct = Math.max(0, Math.min(100, (Math.max(0, hp) / safeMax) * 100));
  const bar = makeEl('div', 'hp-bar');
  const fill = makeEl('div', `hp-fill${pct <= 28 ? ' hp-low' : ''}`);
  fill.style.width = `${pct}%`;
  bar.appendChild(fill);
  bar.appendChild(makeEl('div', 'hp-text', `${Math.max(0, Math.ceil(hp))} / ${safeMax}`));
  return bar;
}

function intentDisplay(intent) {
  if (!intent || !intent.type) return { cls: 'intent-charge', text: '◎ …', title: 'Intent unknown' };
  const statusName = intent.status
    ? intent.status.charAt(0).toUpperCase() + intent.status.slice(1)
    : '';
  switch (intent.type) {
    case 'attack': {
      const hits = intent.hits && intent.hits > 1 ? ` ×${intent.hits}` : '';
      return { cls: 'intent-attack', text: `† Attack ${intent.dmg || 0}${hits}`, title: `Will attack for ${intent.dmg || 0}${hits ? ` damage ${intent.hits} times` : ' damage'}` };
    }
    case 'heavy':
      return { cls: 'intent-heavy', text: `† HEAVY ${intent.dmg || 0}`, title: `HEAVY attack incoming: ${intent.dmg || 0} damage` };
    case 'defend':
      return { cls: 'intent-defend', text: `⛨ Shield +${intent.shield || 0}`, title: `Will gain ${intent.shield || 0} Shield` };
    case 'debuff':
      return { cls: 'intent-debuff', text: `☣ ${statusName} ${intent.amount || ''}`.trim(), title: `Will inflict ${statusName}${intent.amount ? ` ${intent.amount}` : ''}` };
    case 'charge':
      return { cls: 'intent-charge', text: '◎ Charging…', title: 'Charging a heavy attack for next turn' };
    case 'summon':
      return { cls: 'intent-summon', text: '✦ Summoning', title: 'Will summon another signal' };
    case 'buff':
      return { cls: 'intent-buff', text: `▲ +${intent.strength || intent.amount || 0} STR`, title: 'Will gain Strength' };
    case 'disrupt':
      return { cls: 'intent-disrupt', text: '≋ Disrupt', title: 'Will scramble your frequency and drain Resonance' };
    case 'silenced':
      return { cls: 'intent-silenced', text: '✕ Silenced', title: 'Silenced: will do nothing' };
    default:
      return { cls: 'intent-charge', text: `◎ ${intent.type}`, title: String(intent.type) };
  }
}

// Procedural operator portrait: hooded broadcaster with headphones, antenna
// and a chest dial that lights up in the active band colour.
function operatorSvg(activeBand) {
  const color = BAND_COLOR[activeBand] || BAND_COLOR.mid;
  return (
    '<svg viewBox="0 0 220 224" role="img" aria-label="The Operator">' +
    '<defs>' +
    '<linearGradient id="op-cloak" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#232f63"/><stop offset="0.55" stop-color="#131b42"/><stop offset="1" stop-color="#07060d"/>' +
    '</linearGradient>' +
    '<radialGradient id="op-face" cx="0.5" cy="0.38" r="0.75">' +
    '<stop offset="0" stop-color="#2b3a7d"/><stop offset="1" stop-color="#0b1026"/>' +
    '</radialGradient>' +
    '</defs>' +
    '<circle cx="110" cy="104" r="96" fill="none" stroke="' + color + '" stroke-opacity="0.28" stroke-width="1.6" stroke-dasharray="4 7"/>' +
    '<circle cx="110" cy="104" r="82" fill="none" stroke="' + color + '" stroke-opacity="0.16" stroke-width="1.2"/>' +
    // antenna
    '<line x1="150" y1="52" x2="186" y2="6" stroke="#9db4d8" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="188" cy="5" r="5" fill="' + color + '"/>' +
    '<circle cx="188" cy="5" r="10" fill="none" stroke="' + color + '" stroke-opacity="0.55" stroke-width="1.6"/>' +
    // cloak / shoulders
    '<path d="M110 84 C64 84 38 128 30 214 L190 214 C182 128 156 84 110 84 Z" fill="url(#op-cloak)" stroke="' + color + '" stroke-opacity="0.55" stroke-width="1.8"/>' +
    // hood
    '<path d="M110 22 C76 22 58 50 58 84 C58 116 80 138 110 138 C140 138 162 116 162 84 C162 50 144 22 110 22 Z" fill="url(#op-face)" stroke="' + color + '" stroke-opacity="0.7" stroke-width="2"/>' +
    // face shadow + glowing eyes
    '<ellipse cx="110" cy="88" rx="34" ry="40" fill="#05040c"/>' +
    '<circle cx="96" cy="84" r="4.4" fill="' + color + '"/>' +
    '<circle cx="124" cy="84" r="4.4" fill="' + color + '"/>' +
    '<path d="M94 108 Q110 116 126 108" fill="none" stroke="' + color + '" stroke-opacity="0.8" stroke-width="2.4" stroke-linecap="round"/>' +
    // headphones
    '<path d="M62 78 C62 40 84 24 110 24 C136 24 158 40 158 78" fill="none" stroke="#c9a45c" stroke-width="6" stroke-linecap="round"/>' +
    '<rect x="48" y="72" width="20" height="38" rx="9" fill="#161e45" stroke="#c9a45c" stroke-width="2.4"/>' +
    '<rect x="152" y="72" width="20" height="38" rx="9" fill="#161e45" stroke="#c9a45c" stroke-width="2.4"/>' +
    '<circle cx="58" cy="91" r="5" fill="' + color + '"/>' +
    '<circle cx="162" cy="91" r="5" fill="' + color + '"/>' +
    // mic boom
    '<path d="M162 108 Q150 128 128 126" fill="none" stroke="#9db4d8" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="126" cy="126" r="4" fill="' + color + '"/>' +
    // chest frequency dial
    '<circle cx="110" cy="176" r="27" fill="#07060d" stroke="' + color + '" stroke-width="2.4"/>' +
    '<circle cx="110" cy="176" r="19" fill="none" stroke="' + color + '" stroke-opacity="0.45" stroke-width="1.4" stroke-dasharray="3 4"/>' +
    '<line x1="110" y1="176" x2="' + (activeBand === 'low' ? '94' : activeBand === 'high' ? '126' : '110') +
      '" y2="' + (activeBand === 'mid' ? '156' : '164') + '" stroke="' + color + '" stroke-width="3.4" stroke-linecap="round"/>' +
    '<circle cx="110" cy="176" r="4.6" fill="' + color + '"/>' +
    // waveform across the cloak
    '<polyline points="44,206 66,206 74,192 84,216 94,198 104,206 128,206 136,194 146,214 154,206 176,206" fill="none" stroke="' + color + '" stroke-opacity="0.75" stroke-width="2.2" stroke-linejoin="round"/>' +
    '</svg>'
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function safeSfx(name) {
  try { sfx(name); } catch (err) { /* audio is best-effort */ }
}
function safeFx(fn) {
  try { fn(); } catch (err) { /* fx is best-effort */ }
}

/**
 * Render and run one combat. callbacks: {onVictory, onDefeat, onStateChange?}
 * Returns an api for keyboard control: {endTurn, handleNumberKey,
 * cancelTargeting, closeOverlay, isBusy}.
 */
export function renderCombat(root, run, combat, callbacks = {}) {
  const player = combat.player;
  let busy = false;
  let finished = false;
  let targetingHandIndex = null;
  let phase = 'player'; // 'player' | 'enemy'
  let intentOverride = null; // Map enemyIndex -> intent shown during enemy animation
  let prevHandUids = new Set((player.hand || []).map((c) => c.uid));
  const dissolved = new Set(); // enemy objects whose death animation finished
  const seenEnemies = new Set(combat.enemies || []);
  const justSpawned = new Set();

  root.innerHTML = '';
  const screen = makeEl('div', 'combat-screen');
  const stage = makeEl('div', 'combat-stage');
  screen.appendChild(stage);
  root.appendChild(screen);

  // Live element refs, refreshed by every render().
  let enemyEls = [];
  let operatorZone = null;
  let dialPanel = null;
  let energyOrb = null;
  let handEl = null;
  let surgeBtn = null;
  let endTurnBtn = null;
  let pileOverlay = null;

  const aliveEnemies = () => (combat.enemies || [])
    .map((enemy, index) => ({ enemy, index }))
    .filter(({ enemy }) => enemy.hp > 0);

  function notifyState() {
    if (typeof callbacks.onStateChange === 'function') {
      try { callbacks.onStateChange(combat); } catch (err) { /* listener optional */ }
    }
  }

  function showBanner(text, cls) {
    const banner = makeEl('div', `turn-banner${cls ? ` ${cls}` : ''}`, escapeHtml(text));
    stage.appendChild(banner);
    setTimeout(() => banner.remove(), 1200);
  }

  /* ---------------- rendering ---------------- */

  function buildEnemyEl(enemy, index) {
    const wrap = makeEl('div', `enemy${enemy.boss ? ' enemy-boss' : ''}`);
    wrap.dataset.enemyIndex = String(index);
    if (enemy.hp <= 0) {
      wrap.classList.add(dissolved.has(enemy) ? 'enemy-gone' : 'enemy-dead');
    }
    if (justSpawned.has(enemy)) wrap.classList.add('enemy-spawn');

    const shownIntent = intentOverride && intentOverride.has(index)
      ? intentOverride.get(index)
      : enemy.intent;
    if (enemy.hp > 0 && shownIntent) {
      const display = intentDisplay(shownIntent);
      const badge = makeEl('div', `intent-badge ${display.cls}`, escapeHtml(display.text));
      badge.title = display.title;
      wrap.appendChild(badge);
    }

    if (targetingHandIndex != null && enemy.hp > 0) {
      wrap.classList.add('enemy-targetable');
      wrap.appendChild(makeEl('div', 'enemy-target-reticle', '◎'));
      wrap.addEventListener('click', () => {
        if (busy || finished) return;
        const handIndex = targetingHandIndex;
        targetingHandIndex = null;
        doPlayCard(handIndex, index);
      });
    }

    const artBox = makeEl('div', 'enemy-art');
    let artMarkup = '';
    try {
      const def = ENEMIES[enemy.id] || enemy;
      artMarkup = enemyArtSvg(def) || '';
    } catch (err) {
      artMarkup = '';
    }
    if (artMarkup && artMarkup.includes('<svg')) artBox.innerHTML = artMarkup;
    else artBox.appendChild(makeEl('div', 'art-fallback', '◈'));
    wrap.appendChild(artBox);
    wrap.appendChild(makeEl('div', 'enemy-shadow'));

    const plate = makeEl('div', 'enemy-plate');
    const nameRow = makeEl('div', 'enemy-name');
    nameRow.appendChild(makeEl('span', '', escapeHtml(enemy.name || enemy.id || 'Signal')));
    if (enemy.boss) nameRow.appendChild(makeEl('span', 'enemy-tag tag-boss', 'Boss'));
    else if (enemy.elite) nameRow.appendChild(makeEl('span', 'enemy-tag', 'Elite'));
    plate.appendChild(nameRow);

    const hpRow = makeEl('div', 'enemy-hp-row');
    hpRow.appendChild(hpBarEl(enemy.hp, enemy.maxHp));
    if (enemy.shield > 0) hpRow.appendChild(shieldBadgeEl(enemy.shield));
    plate.appendChild(hpRow);

    const statuses = statusChipsEl(enemy.statuses);
    statuses.classList.add('enemy-statuses');
    plate.appendChild(statuses);
    wrap.appendChild(plate);
    return wrap;
  }

  function buildOperatorEl() {
    const zone = makeEl('div', `operator-zone${player.shield > 0 ? ' operator-shielded' : ''}`);
    const art = makeEl('div', 'operator-art');
    let operatorMarkup = '';
    try {
      operatorMarkup = operatorArtSvg(player.activeBand) || '';
    } catch (err) {
      operatorMarkup = '';
    }
    art.innerHTML = operatorMarkup.includes('<svg')
      ? operatorMarkup
      : operatorSvg(player.activeBand);
    zone.appendChild(art);

    const plate = makeEl('div', 'player-plate');
    const nameRow = makeEl('div', 'player-name-row');
    nameRow.appendChild(makeEl('span', 'player-name', 'Operator'));
    if (player.shield > 0) nameRow.appendChild(shieldBadgeEl(player.shield));
    plate.appendChild(nameRow);
    const hpRow = makeEl('div', 'player-hp-row');
    hpRow.appendChild(hpBarEl(player.hp, player.maxHp));
    plate.appendChild(hpRow);
    const statuses = statusChipsEl(player.statuses);
    statuses.classList.add('player-statuses');
    plate.appendChild(statuses);
    zone.appendChild(plate);
    return zone;
  }

  function buildDialPanel() {
    const panel = makeEl('div', 'dial-panel');
    panel.style.position = 'relative';
    panel.appendChild(makeEl('div', 'dial-title', 'Active Frequency'));
    const dial = makeEl('div', 'freq-dial');
    for (const band of BANDS) {
      const seg = makeEl(
        'div',
        `dial-seg seg-${band}${player.activeBand === band ? ' active' : ''}`,
        `${BAND_LABEL[band]}<span class="dial-freq">${BAND_FREQ[band]} MHz</span>`,
      );
      seg.dataset.band = band;
      seg.title = band === player.activeBand
        ? `${BAND_LABEL[band]} is live: ${BAND_LABEL[band]} cards are Attuned (+2, +1 Resonance)`
        : `Play a ${BAND_LABEL[band]} card to switch the broadcast here`;
      dial.appendChild(seg);
    }
    panel.appendChild(dial);

    if (combat.bandLocked) {
      const lockChip = makeEl('div', 'chip', '🔒 BAND LOCKED — only Attuned cards');
      lockChip.style.display = 'flex';
      lockChip.style.justifyContent = 'center';
      lockChip.style.margin = '8px 0 2px';
      lockChip.style.color = '#ff8fa3';
      lockChip.style.borderColor = 'rgba(255, 46, 77, 0.65)';
      panel.appendChild(lockChip);
    }

    const resonance = Math.max(0, Math.min(10, player.resonance || 0));
    let cost = 5;
    try { cost = surgeCost(combat); } catch (err) { cost = 5; }
    const resRow = makeEl('div', 'resonance-row');
    const resHead = makeEl('div', 'resonance-head');
    resHead.appendChild(makeEl('span', '', 'Resonance'));
    resHead.appendChild(makeEl('span', 'resonance-count', `${resonance} / 10`));
    resRow.appendChild(resHead);
    const pips = makeEl('div', 'resonance-pips');
    for (let i = 0; i < 10; i++) {
      const pipCls = `pip${i < resonance ? ' pip-filled' : ''}${i >= cost ? ' pip-surge-zone' : ''}`;
      pips.appendChild(makeEl('div', pipCls));
    }
    resRow.appendChild(pips);
    panel.appendChild(resRow);

    const silenced = player.statuses && player.statuses.silenced > 0;
    surgeBtn = makeEl('button', `btn surge-btn${resonance >= cost && !silenced ? ' surge-ready' : ''}`);
    surgeBtn.type = 'button';
    surgeBtn.innerHTML =
      `⚡ Resonance Surge · ${cost}◆<span class="surge-effect">${escapeHtml(SURGE_EFFECT_TEXT[player.activeBand] || '')}</span>`;
    surgeBtn.disabled = busy || finished || phase !== 'player' || resonance < cost || silenced;
    surgeBtn.title = silenced
      ? 'Silenced: you cannot Surge right now.'
      : resonance >= cost
        ? `Spend ${cost} Resonance: ` + (SURGE_EFFECT_TEXT[player.activeBand] || '')
        : `Play Attuned cards to build Resonance. Surge unlocks at ${cost}.`;
    surgeBtn.addEventListener('click', () => doSurge());
    panel.appendChild(surgeBtn);
    return panel;
  }

  function buildPileEl(kind, cards, icon, label) {
    const pile = makeEl('button', `pile pile-${kind}`);
    pile.type = 'button';
    pile.innerHTML =
      `<span class="pile-icon">${icon}</span>` +
      `<span class="pile-count">${(cards || []).length}</span>` +
      `<span class="pile-label">${label}</span>`;
    pile.title = `View ${label.toLowerCase()} pile (${(cards || []).length} cards)`;
    pile.addEventListener('click', () => openPileOverlay(kind, cards || [], label));
    return pile;
  }

  function render() {
    // Preserve transient fx nodes (floating numbers) across re-renders.
    const fxNodes = Array.from(stage.querySelectorAll('.float-text, .fx-float-text, .dmg-number, .heal-number, .shield-number, .crit-number, .status-number, .energy-number, .resonance-number, .switch-number'));
    stage.innerHTML = '';
    enemyEls = [];

    // Turn chip + combat log (top-left)
    const chipWrap = makeEl('div', 'combat-turn-chip');
    const turnLabel = makeEl(
      'div',
      `turn-label${phase === 'enemy' ? ' turn-enemy' : ''}`,
      `Turn ${combat.turn || 1} · ${phase === 'enemy' ? 'Enemy Turn' : 'Your Turn'}`,
    );
    chipWrap.appendChild(turnLabel);
    const logBox = makeEl('div', 'combat-log');
    const logLines = (combat.log || []).slice(-6);
    if (logLines.length) {
      for (const line of logLines) logBox.appendChild(makeEl('div', 'log-line', escapeHtml(line)));
    } else {
      logBox.appendChild(makeEl('div', 'log-line', 'Play Attuned cards to build Resonance.'));
      logBox.appendChild(makeEl('div', 'log-line', 'Off-band cards switch the frequency.'));
    }
    chipWrap.appendChild(logBox);
    stage.appendChild(chipWrap);

    // Enemies (right / upper)
    const enemyRow = makeEl('div', 'enemy-row');
    (combat.enemies || []).forEach((enemy, index) => {
      const enemyEl = buildEnemyEl(enemy, index);
      enemyEls[index] = enemyEl;
      enemyRow.appendChild(enemyEl);
    });
    stage.appendChild(enemyRow);

    // Operator (left)
    operatorZone = buildOperatorEl();
    stage.appendChild(operatorZone);

    if (targetingHandIndex != null) {
      const handCard = (player.hand || [])[targetingHandIndex];
      const def = cardDefOf(handCard);
      stage.appendChild(makeEl(
        'div',
        'targeting-banner',
        `◎ Choose a target for ${escapeHtml(def ? def.name : 'the card')} — Esc to cancel`,
      ));
    }

    // Bottom bar: draw pile | dial | energy + hand | discard/exhaust + end turn
    const bottom = makeEl('div', 'combat-bottom');
    bottom.appendChild(buildPileEl('draw', player.drawPile, '▤', 'Draw'));
    dialPanel = buildDialPanel();
    bottom.appendChild(dialPanel);

    const handZone = makeEl('div', 'hand-zone');
    energyOrb = makeEl('div', `energy-orb${(player.energy || 0) <= 0 ? ' energy-empty' : ''}`);
    energyOrb.innerHTML =
      `<span class="energy-value">${player.energy || 0}/${player.maxEnergy || 3}</span>` +
      '<span class="energy-label">Energy</span>';
    energyOrb.title = 'Energy refills each turn. Cards cost Energy to play.';
    handZone.appendChild(energyOrb);

    const hand = player.hand || [];
    handEl = makeEl('div', `hand${busy || phase !== 'player' ? ' hand-locked' : ''}${hand.length >= 8 ? ' hand-many' : ''}`);
    const mid = (hand.length - 1) / 2;
    hand.forEach((cardInst, handIndex) => {
      let playable = { ok: true, reason: null };
      try { playable = canPlayCard(combat, handIndex); } catch (err) { /* keep default */ }
      const attuned = isAttunedTo(cardInst, player.activeBand);
      const cardNode = cardEl(cardInst, {
        attuned,
        disabled: !playable.ok || busy || phase !== 'player',
        unaffordable: playable.reason === 'not-enough-energy',
        selected: targetingHandIndex === handIndex,
        hotkey: handIndex + 1,
        onClick: () => onHandCardClicked(handIndex),
      });
      const offset = handIndex - mid;
      cardNode.style.setProperty('--rot', `${offset * 3.4}deg`);
      cardNode.style.setProperty('--lift', `${Math.abs(offset) * Math.abs(offset) * 3.2}px`);
      cardNode.style.setProperty('--z', String(handIndex + 1));
      if (!prevHandUids.has(cardInst.uid)) {
        cardNode.classList.add('card-deal-in');
        cardNode.style.animationDelay = `${handIndex * 65}ms`;
      }
      handEl.appendChild(cardNode);
    });
    handZone.appendChild(handEl);
    bottom.appendChild(handZone);

    const rightStack = makeEl('div', 'end-turn-wrap');
    const piles = makeEl('div', 'pile-stack');
    piles.appendChild(buildPileEl('exhaust', player.exhaustPile, '✕', 'Exhaust'));
    piles.appendChild(buildPileEl('discard', player.discardPile, '▦', 'Discard'));
    rightStack.appendChild(piles);
    endTurnBtn = makeEl('button', 'btn end-turn-btn');
    endTurnBtn.type = 'button';
    endTurnBtn.innerHTML = 'End Turn<span class="end-turn-key">Press E</span>';
    endTurnBtn.disabled = busy || finished || phase !== 'player';
    endTurnBtn.addEventListener('click', () => doEndTurn());
    rightStack.appendChild(endTurnBtn);
    bottom.appendChild(rightStack);

    stage.appendChild(bottom);
    for (const node of fxNodes) stage.appendChild(node);
    prevHandUids = new Set(hand.map((c) => c.uid));
    notifyState();
  }

  /* ---------------- pile overlay ---------------- */

  function closePileOverlay() {
    if (pileOverlay) {
      pileOverlay.remove();
      pileOverlay = null;
      return true;
    }
    return false;
  }

  function openPileOverlay(kind, cards, label) {
    closePileOverlay();
    safeSfx('ui-click');
    const backdrop = makeEl('div', 'overlay-backdrop');
    backdrop.style.position = 'absolute';
    const card = makeEl('div', 'overlay-card holo-panel');
    const head = makeEl('div', 'overlay-head');
    head.appendChild(makeEl('h2', 'overlay-title', `${label} Pile · ${cards.length}`));
    const closeBtn = makeEl('button', 'close-x', '✕');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', closePileOverlay);
    head.appendChild(closeBtn);
    card.appendChild(head);

    const body = makeEl('div', 'deck-overlay-body');
    if (!cards.length) {
      body.appendChild(makeEl('div', 'deck-empty', 'No cards here — the frequency is silent.'));
    } else {
      // Draw pile order is hidden information: show it sorted by name.
      const shown = kind === 'draw'
        ? [...cards].sort((a, b) => {
            const da = cardDefOf(a); const db = cardDefOf(b);
            return String(da ? da.name : a.id).localeCompare(String(db ? db.name : b.id));
          })
        : cards;
      const grid = makeEl('div', 'deck-grid');
      for (const cardInst of shown) grid.appendChild(cardEl(cardInst, { size: 'sm' }));
      body.appendChild(grid);
    }
    card.appendChild(body);
    backdrop.appendChild(card);
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) closePileOverlay();
    });
    screen.appendChild(backdrop);
    pileOverlay = backdrop;
  }

  /* ---------------- event animation ---------------- */

  function floatOn(targetEl, text, cls) {
    if (!targetEl) return;
    safeFx(() => floatText(targetEl, text, cls));
  }

  function enemyElAt(index) {
    return typeof index === 'number' ? enemyEls[index] : null;
  }

  // Play the engine event stream with readable pacing. Executed-intent
  // events drive the enemy lunge, so each hit is attributed to its attacker.
  async function playEvents(events, pace) {
    if (!Array.isArray(events) || !events.length) return;
    const slow = pace === 'slow';
    for (const event of events) {
      if (!event || !event.kind) continue;
      const amount = typeof event.amount === 'number' ? Math.round(event.amount) : null;
      let delay = slow ? 130 : 70;

      switch (event.kind) {
        case 'damage': {
          delay = slow ? 520 : 340;
          const absorbed = event.shieldAbsorbed || 0;
          const damageText = amount > 0
            ? `-${amount}`
            : (absorbed > 0 ? `⛨ -${absorbed}` : '0');
          if (event.target === 'player') {
            if (operatorZone) {
              operatorZone.classList.add('operator-hit');
              setTimeout(() => operatorZone && operatorZone.classList.remove('operator-hit'), 480);
            }
            stage.classList.add('stage-shake');
            setTimeout(() => stage.classList.remove('stage-shake'), 400);
            safeFx(() => screenShake(stage, 5));
            floatOn(operatorZone, damageText, amount > 0 ? 'hurt' : 'shield');
            safeSfx(amount > 0 ? 'hurt' : 'shield');
            if (absorbed > 0 && amount > 0) safeFx(() => shieldBreakFx(operatorZone));
          } else {
            const targetEl = enemyElAt(event.target);
            if (targetEl) {
              targetEl.classList.add('enemy-hit');
              setTimeout(() => targetEl.classList.remove('enemy-hit'), 450);
              safeFx(() => burstParticles(targetEl, event.crit ? '#ffe08a' : '#ff5c74', event.crit ? 26 : 14));
              if (event.crit) safeFx(() => critFx(targetEl));
              if (absorbed > 0 && amount > 0) safeFx(() => shieldBreakFx(targetEl));
            }
            floatOn(
              targetEl,
              event.crit && amount > 0 ? `CRIT ${damageText}` : damageText,
              event.crit ? 'crit' : (amount > 0 ? 'dmg' : 'shield'),
            );
            safeSfx(event.crit ? 'crit' : 'hit');
          }
          break;
        }
        case 'crit': {
          const targetEl = event.target === 'player' ? operatorZone : enemyElAt(event.target);
          if (targetEl) safeFx(() => critFx(targetEl));
          if (amount != null) floatOn(targetEl, `CRIT -${amount}`, 'crit');
          safeSfx('crit');
          delay = slow ? 420 : 300;
          break;
        }
        case 'shield': {
          // Negative amounts are shield resets at turn start: no fanfare.
          if (amount > 0) {
            const targetEl = event.target === 'player' ? operatorZone : enemyElAt(event.target);
            floatOn(targetEl, `⛨ +${amount}`, 'shield');
            safeSfx('shield');
            delay = slow ? 400 : 280;
          } else {
            delay = 40;
          }
          break;
        }
        case 'heal': {
          const targetEl = event.target === 'player' || event.target == null
            ? operatorZone
            : enemyElAt(event.target);
          floatOn(targetEl, amount != null ? `✚ +${amount}` : '✚', 'heal');
          safeSfx('heal');
          delay = slow ? 420 : 300;
          break;
        }
        case 'resonance': {
          if (amount) {
            floatOn(dialPanel, `${amount > 0 ? '+' : ''}${amount} ◆`, 'resonance');
            if (amount > 0) safeSfx('resonance');
          }
          delay = slow ? 300 : 200;
          break;
        }
        case 'switch': {
          const band = event.band || event.to || player.activeBand;
          floatOn(dialPanel, `${BAND_LABEL[band] || band} LIVE`, 'status');
          safeSfx('switch');
          delay = slow ? 380 : 280;
          break;
        }
        case 'status': {
          const targetEl = event.target === 'player' ? operatorZone : enemyElAt(event.target);
          const meta = STATUS_META[event.status];
          const label = meta ? meta.label : String(event.status || 'STATUS').toUpperCase();
          floatOn(targetEl, `${label}${amount ? ` ${amount}` : ''}`, 'status');
          delay = slow ? 360 : 260;
          break;
        }
        case 'energy': {
          if (amount) {
            floatOn(energyOrb, `${amount > 0 ? '+' : ''}${amount} ⚡`, 'energy');
            if (energyOrb) {
              energyOrb.classList.add('energy-pulse');
              setTimeout(() => energyOrb && energyOrb.classList.remove('energy-pulse'), 520);
            }
          }
          delay = slow ? 300 : 200;
          break;
        }
        case 'draw': {
          safeSfx('draw');
          delay = slow ? 220 : 150;
          break;
        }
        case 'surge': {
          showBanner('Resonance Surge', 'banner-victory');
          safeSfx('surge');
          stage.classList.add('stage-shake');
          setTimeout(() => stage.classList.remove('stage-shake'), 400);
          delay = 620;
          break;
        }
        case 'death': {
          const enemy = (combat.enemies || [])[event.target];
          const targetEl = enemyElAt(event.target);
          if (targetEl) {
            targetEl.classList.remove('enemy-gone');
            targetEl.classList.add('enemy-dead');
            safeFx(() => burstParticles(targetEl, '#ff3ea5', 34));
          }
          safeSfx('death');
          if (enemy) {
            setTimeout(() => {
              dissolved.add(enemy);
              const elNow = enemyEls[(combat.enemies || []).indexOf(enemy)];
              if (elNow) elNow.classList.add('enemy-gone');
            }, 880);
          }
          delay = slow ? 560 : 440;
          break;
        }
        case 'summon': {
          for (const enemy of combat.enemies || []) {
            if (!seenEnemies.has(enemy)) {
              seenEnemies.add(enemy);
              justSpawned.add(enemy);
              setTimeout(() => justSpawned.delete(enemy), 700);
            }
          }
          render();
          safeSfx('switch');
          delay = 520;
          break;
        }
        case 'intent': {
          // Executed enemy intent: lunge first so the hit reads as theirs.
          if (event.executed && event.intent
              && (event.intent.type === 'attack' || event.intent.type === 'heavy')) {
            const attackerEl = enemyElAt(event.targetIndex != null ? event.targetIndex : event.target);
            if (attackerEl) {
              attackerEl.classList.add('enemy-lunge');
              safeSfx('enemy-attack');
              await sleep(380);
              attackerEl.classList.remove('enemy-lunge');
            }
            delay = 60;
          } else if (event.executed && event.intent && event.intent.type === 'disrupt') {
            floatOn(dialPanel, '≋ DISRUPTED', 'status');
            safeSfx('switch');
            delay = 380;
          } else {
            delay = 60;
          }
          break;
        }
        case 'phase': {
          showBanner(
            event.bandLocked ? 'Frequency Locked' : `Phase ${event.phase || amount || ''}`,
            'banner-enemy',
          );
          safeSfx('switch');
          delay = 700;
          break;
        }
        case 'invalid': {
          const reasons = {
            'not-enough-energy': 'NO ENERGY',
            'band-locked': 'BAND LOCKED',
            unplayable: 'UNPLAYABLE',
            silenced: 'SILENCED',
            'surge-unavailable': 'SURGE NOT READY',
          };
          floatOn(operatorZone, reasons[event.reason] || 'INVALID', 'status');
          delay = 320;
          break;
        }
        default: {
          delay = slow ? 130 : 80;
          break;
        }
      }
      await sleep(delay);
    }
  }

  /* ---------------- actions ---------------- */

  function checkFinished() {
    if (finished) return true;
    let over = false;
    try { over = combatOver(combat); } catch (err) { over = false; }
    const allDead = (combat.enemies || []).every((enemy) => enemy.hp <= 0);
    const playerDead = player.hp <= 0;
    if (!over && !allDead && !playerDead) return false;
    finished = true;
    targetingHandIndex = null;
    const victory = allDead && !(playerDead && !allDead);
    render();
    if (victory) {
      showBanner('Signal Cleared', 'banner-victory');
      safeSfx('victory-sting');
      setTimeout(() => {
        if (typeof callbacks.onVictory === 'function') callbacks.onVictory(combat);
      }, 1250);
    } else {
      showBanner('Signal Lost', 'banner-enemy');
      safeSfx('defeat-sting');
      setTimeout(() => {
        if (typeof callbacks.onDefeat === 'function') callbacks.onDefeat(combat);
      }, 1400);
    }
    return true;
  }

  async function doPlayCard(handIndex, targetIndex) {
    if (busy || finished || phase !== 'player') return;
    const cardInst = (player.hand || [])[handIndex];
    if (!cardInst) return;
    const def = cardDefOf(cardInst);
    busy = true;
    targetingHandIndex = null;

    // Card flies up from the hand before the engine resolves it.
    const cardNode = handEl ? handEl.children[handIndex] : null;
    if (cardNode) {
      cardNode.classList.add('card-playing');
      await sleep(300);
    }
    if (def && BANDS.includes(def.band)) safeSfx(`card-${def.band}`);

    let events = [];
    try {
      events = enginePlayCard(combat, handIndex, targetIndex) || [];
    } catch (err) {
      events = [];
    }
    render();
    await playEvents(events, 'fast');
    render();
    busy = false;
    if (events.length && events.every((event) => event.kind === 'invalid')) {
      render();
      return;
    }
    if (!checkFinished()) render();
  }

  function onHandCardClicked(handIndex) {
    if (busy || finished || phase !== 'player') return;
    const cardInst = (player.hand || [])[handIndex];
    if (!cardInst) return;
    const def = cardDefOf(cardInst);
    let playable = { ok: true, reason: null };
    try { playable = canPlayCard(combat, handIndex); } catch (err) { /* keep default */ }
    if (!playable.ok) {
      const cardNode = handEl ? handEl.children[handIndex] : null;
      if (cardNode) {
        cardNode.classList.add('shake-x');
        setTimeout(() => cardNode.classList.remove('shake-x'), 430);
      }
      const feedback = {
        'not-enough-energy': ['NO ENERGY', energyOrb],
        'band-locked': ['BAND LOCKED', dialPanel],
        unplayable: ['UNPLAYABLE', operatorZone],
      }[playable.reason];
      if (feedback) floatOn(feedback[1], feedback[0], 'status');
      safeSfx('ui-click');
      return;
    }
    const needsTarget = def && def.target === 'enemy';
    const alive = aliveEnemies();
    if (needsTarget && alive.length > 1) {
      if (targetingHandIndex === handIndex) {
        // Clicking the selected card again fires at the first living enemy.
        targetingHandIndex = null;
        doPlayCard(handIndex, alive[0].index);
      } else {
        targetingHandIndex = handIndex;
        safeSfx('ui-click');
        render();
      }
      return;
    }
    if (needsTarget && alive.length === 1) {
      doPlayCard(handIndex, alive[0].index);
      return;
    }
    doPlayCard(handIndex, -1);
  }

  async function doSurge() {
    if (busy || finished || phase !== 'player') return;
    let cost = 5;
    try { cost = surgeCost(combat); } catch (err) { cost = 5; }
    if ((player.resonance || 0) < cost) {
      if (surgeBtn) {
        surgeBtn.classList.add('shake-x');
        setTimeout(() => surgeBtn && surgeBtn.classList.remove('shake-x'), 430);
      }
      return;
    }
    busy = true;
    targetingHandIndex = null;
    let events = [];
    try {
      events = useSurge(combat) || [];
    } catch (err) {
      events = [];
    }
    if (!events.length || events.every((event) => event.kind === 'invalid')) {
      busy = false;
      render();
      await playEvents(events, 'fast');
      return;
    }
    render();
    await playEvents(events, 'fast');
    render();
    busy = false;
    if (!checkFinished()) render();
  }

  async function doEndTurn() {
    if (busy || finished || phase !== 'player') return;
    busy = true;
    targetingHandIndex = null;
    safeSfx('end-turn');

    let endEvents = [];
    try {
      endEvents = endPlayerTurn(combat) || [];
    } catch (err) {
      endEvents = [];
    }
    render();
    await playEvents(endEvents, 'fast');
    if (checkFinished()) { busy = false; return; }

    // Snapshot displayed intents so badges keep showing what is about to
    // happen while enemies act; the engine has already rolled the next ones.
    intentOverride = new Map();
    (combat.enemies || []).forEach((enemy, index) => {
      if (enemy.hp > 0 && enemy.intent) intentOverride.set(index, enemy.intent);
    });

    phase = 'enemy';
    showBanner('Enemy Turn', 'banner-enemy');
    render();
    await sleep(620);

    let enemyEvents = [];
    try {
      enemyEvents = enemyTurn(combat) || [];
    } catch (err) {
      enemyEvents = [];
    }
    render();
    await playEvents(enemyEvents, 'slow');

    intentOverride = null;
    phase = 'player';
    busy = false;
    render();
    if (!checkFinished()) {
      showBanner('Your Turn');
      safeSfx('draw');
      render();
    }
  }

  // Clicking empty stage cancels targeting.
  stage.addEventListener('click', (event) => {
    if (targetingHandIndex != null && !busy && event.target === stage) {
      targetingHandIndex = null;
      render();
    }
  });

  render();
  if ((combat.turn || 1) <= 1) showBanner('Your Turn');

  return {
    endTurn() { doEndTurn(); },
    isBusy() { return busy || finished; },
    cancelTargeting() {
      if (targetingHandIndex != null) {
        targetingHandIndex = null;
        render();
        return true;
      }
      return false;
    },
    closeOverlay() { return closePileOverlay(); },
    handleNumberKey(n) {
      if (busy || finished || phase !== 'player') return false;
      if (targetingHandIndex != null) {
        const alive = aliveEnemies();
        const pick = alive[n - 1];
        if (pick) {
          const handIndex = targetingHandIndex;
          targetingHandIndex = null;
          doPlayCard(handIndex, pick.index);
          return true;
        }
        return false;
      }
      if (n >= 1 && n <= (player.hand || []).length) {
        onHandCardClicked(n - 1);
        return true;
      }
      return false;
    },
    refresh() { render(); },
  };
}
