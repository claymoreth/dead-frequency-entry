// DEAD FREQUENCY — non-combat screens: menu, sector map, reward, shop, rest,
// upgrade station, event, treasure, deck overlay, settings, how to play,
// victory / defeat, and the persistent run top bar.

import { CARDS } from './data-cards.js';
import { RELICS } from './data-relics.js';
import { reachableNodes } from './map.js';
import { relicIconSvg, roomIconSvg } from './art.js';
import { sfx } from './audio.js';
import {
  cardEl,
  cardDefOf,
  escapeHtml,
  makeEl,
  BANDS,
  BAND_LABEL,
} from './ui-combat.js';

export { cardEl };

export const SECTOR_NAMES = {
  1: 'The Abandoned Station',
  2: 'The Distortion Zone',
  3: 'The Forgotten Broadcast',
  4: 'The Dead Signal',
};

export const ROOM_LABELS = {
  combat: 'Combat',
  elite: 'Elite',
  boss: 'Boss',
  event: 'Event',
  shop: 'Shop',
  rest: 'Rest',
  upgrade: 'Upgrade',
  treasure: 'Treasure',
};

const ROOM_GLYPHS = {
  combat: '⚔',
  elite: '♛',
  boss: '☠',
  event: '?',
  shop: '◆',
  rest: '✚',
  upgrade: '▲',
  treasure: '✦',
};

function safeSfx(name) {
  try { sfx(name); } catch (err) { /* audio is best-effort */ }
}

function button(label, className, onClick) {
  const btn = makeEl('button', className || 'btn', label);
  btn.type = 'button';
  if (onClick) {
    btn.addEventListener('click', () => {
      safeSfx('ui-click');
      onClick();
    });
    btn.addEventListener('mouseenter', () => safeSfx('ui-hover'));
  }
  return btn;
}

export function relicDefOf(relicId) {
  if (!relicId) return null;
  if (typeof relicId === 'object') return relicId;
  return RELICS[relicId] || null;
}

export function relicIconEl(relicDef, className) {
  const wrap = makeEl('span', className || '');
  let markup = '';
  try {
    markup = relicDef ? relicIconSvg(relicDef) || '' : '';
  } catch (err) {
    markup = '';
  }
  if (markup && markup.includes('<svg')) wrap.innerHTML = markup;
  else wrap.appendChild(makeEl('span', 'relic-fallback', '◆'));
  return wrap;
}

function roomIconEl(type) {
  const wrap = makeEl('span', 'room-icon');
  let markup = '';
  try {
    markup = roomIconSvg(type) || '';
  } catch (err) {
    markup = '';
  }
  if (markup && markup.includes('<svg')) wrap.innerHTML = markup;
  else wrap.textContent = ROOM_GLYPHS[type] || '◉';
  wrap.style.display = 'contents';
  return wrap;
}

function screenShell(root, className) {
  root.innerHTML = '';
  const screen = makeEl('div', `screen ${className || ''}`);
  root.appendChild(screen);
  return screen;
}

/* ================= Persistent top bar ================= */

export function renderTopBar(root, run, opts = {}) {
  root.innerHTML = '';
  if (!run) {
    root.hidden = true;
    return;
  }
  root.hidden = false;

  root.appendChild(makeEl('div', 'topbar-brand', '◉ DEAD FREQUENCY'));

  const hp = opts.hpOverride != null ? opts.hpOverride : run.hp;
  const hpStat = makeEl('div', 'topbar-stat topbar-hp');
  hpStat.innerHTML = `<span class="stat-icon">♥</span><span>${Math.max(0, Math.ceil(hp))} / ${run.maxHp}</span>`;
  hpStat.title = 'Operator HP. At zero, the broadcast ends.';
  root.appendChild(hpStat);

  const shardStat = makeEl('div', 'topbar-stat topbar-shards');
  shardStat.innerHTML = `<span class="stat-icon">◆</span><span>${run.shards || 0}</span>`;
  shardStat.title = 'Signal Shards: spend them in shops.';
  root.appendChild(shardStat);

  const sectorName = SECTOR_NAMES[run.sector] || `Sector ${run.sector}`;
  const floor = Math.max(1, (run.row != null ? run.row : 0) + 1);
  root.appendChild(makeEl(
    'div',
    'topbar-stat topbar-sector',
    `Sector ${run.sector} · ${escapeHtml(sectorName)} · Floor ${floor}`,
  ));

  const relicsRow = makeEl('div', 'topbar-relics');
  for (const relicId of run.relics || []) {
    const def = relicDefOf(relicId);
    if (!def) continue;
    const chip = makeEl('div', 'relic-chip');
    chip.title = `${def.name} — ${def.text || ''}`;
    chip.appendChild(relicIconEl(def));
    relicsRow.appendChild(chip);
  }
  root.appendChild(relicsRow);

  const actions = makeEl('div', 'topbar-actions');
  actions.appendChild(button(`▤ Deck (${(run.deck || []).length})`, 'btn btn-ghost btn-small', opts.onDeck));
  actions.appendChild(button(opts.muted ? '♪̸ Muted' : '♪ Sound', 'btn btn-ghost btn-small', opts.onMute));
  actions.appendChild(button('Menu', 'btn btn-ghost btn-small', opts.onMenu));
  root.appendChild(actions);
}

/* ================= Main menu ================= */

const STATIC_DESCRIPTIONS = [
  'The signal as it was. No interference.',
  'Static I — enemies +8% HP, start with 4 less HP.',
  'Static II — enemies +16% HP, start with 8 less HP.',
  'Static III — enemies +24% HP, start with 12 less HP.',
  'Static IV — enemies +32% HP, start with 16 less HP.',
  'Static V — enemies +40% HP, start with 20 less HP. The dead are loud here.',
];

function titleWaveformSvg() {
  const points = [];
  for (let x = 0; x <= 680; x += 8) {
    const t = x / 680;
    const envelope = Math.sin(t * Math.PI);
    const y = 27 + Math.sin(x * 0.11) * 20 * envelope + Math.sin(x * 0.031 + 1.7) * 7 * envelope;
    points.push(`${x},${y.toFixed(1)}`);
  }
  return (
    '<svg class="title-waveform" viewBox="0 0 680 54" preserveAspectRatio="none" aria-hidden="true">' +
    '<defs><linearGradient id="wave-grad" x1="0" y1="0" x2="1" y2="0">' +
    '<stop offset="0" stop-color="#2effc4"/><stop offset="0.5" stop-color="#22e6ff"/><stop offset="1" stop-color="#ff3ea5"/>' +
    '</linearGradient></defs>' +
    `<polyline points="${points.join(' ')}" fill="none" stroke="url(#wave-grad)" stroke-width="2.6" stroke-linejoin="round"/>` +
    '</svg>'
  );
}

export function renderMenu(root, opts = {}) {
  const screen = screenShell(root, 'menu-screen');
  const meta = opts.meta || {};

  screen.appendChild(makeEl('div', 'menu-kicker', '◉ Incoming transmission ◉'));
  const title = makeEl('h1', 'game-title');
  title.innerHTML = '<span class="title-dead">DEAD</span> <span class="title-freq">FREQUENCY</span>';
  screen.appendChild(title);
  const wave = makeEl('div', '');
  wave.innerHTML = titleWaveformSvg();
  screen.appendChild(wave);
  screen.appendChild(makeEl('p', 'game-tagline', 'The <b>Last Broadcast</b> · A roguelike deckbuilder'));
  screen.appendChild(makeEl('p', 'game-tagline-concept',
    '“Every signal has a cost. Every frequency has a consequence.”'));

  const actions = makeEl('div', 'menu-actions');
  actions.appendChild(button('▶ New Run', 'btn btn-primary btn-big', opts.onNewRun));
  const row = makeEl('div', 'menu-actions-row');
  row.appendChild(button('How to Play', 'btn', opts.onHowToPlay));
  row.appendChild(button('Settings', 'btn', opts.onSettings));
  actions.appendChild(row);
  screen.appendChild(actions);

  const stats = makeEl('div', 'meta-stats');
  const statDefs = [
    [meta.runs || 0, 'Runs'],
    [meta.wins || 0, 'Broadcasts Saved'],
    [meta.bossesKilled != null ? meta.bossesKilled : (meta.bossKills || 0), 'Bosses Silenced'],
    [meta.bestSector || 0, 'Deepest Sector'],
  ];
  for (const [value, label] of statDefs) {
    const box = makeEl('div', 'meta-stat');
    box.appendChild(makeEl('div', 'meta-value', String(value)));
    box.appendChild(makeEl('div', 'meta-label', label));
    stats.appendChild(box);
  }
  screen.appendChild(stats);

  const staticWrap = makeEl('div', 'static-selector');
  staticWrap.appendChild(makeEl('div', 'static-label', 'Static Difficulty'));
  const levels = makeEl('div', 'static-levels');
  const current = opts.staticLevel || 0;
  for (let level = 0; level <= 5; level++) {
    const btn = makeEl('button', `static-level-btn${level === current ? ' static-active' : ''}`, String(level));
    btn.type = 'button';
    btn.disabled = !opts.staticUnlocked && level > 0;
    btn.title = opts.staticUnlocked || level === 0
      ? STATIC_DESCRIPTIONS[level]
      : 'Win a run to unlock Static difficulty.';
    btn.addEventListener('click', () => {
      safeSfx('ui-click');
      if (opts.onStaticChange) opts.onStaticChange(level);
    });
    levels.appendChild(btn);
  }
  staticWrap.appendChild(levels);
  staticWrap.appendChild(makeEl(
    'div',
    'static-desc',
    opts.staticUnlocked
      ? escapeHtml(STATIC_DESCRIPTIONS[current] || STATIC_DESCRIPTIONS[0])
      : 'Win a run to unlock <b>Static</b> difficulty levels.',
  ));
  screen.appendChild(staticWrap);

  const footer = makeEl('div', 'menu-footer');
  footer.innerHTML =
    '<span><span class="kbd">1–9</span> play card</span>' +
    '<span><span class="kbd">E</span> end turn</span>' +
    '<span><span class="kbd">Esc</span> close / cancel</span>' +
    '<span><span class="kbd">M</span> mute</span>';
  screen.appendChild(footer);
}

/* ================= Sector map ================= */

function allMapNodes(map) {
  if (!map) return [];
  if (Array.isArray(map.nodes)) return map.nodes;
  if (Array.isArray(map.rows)) return map.rows.flat();
  return [];
}

function computeReachableIds(run, nodes) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  try {
    const result = reachableNodes(run);
    if (Array.isArray(result) && result.length) {
      const ids = result
        .map((entry) => (entry && typeof entry === 'object' ? entry.id : entry))
        .filter((id) => byId.has(id));
      if (ids.length) return new Set(ids);
    }
  } catch (err) {
    // Fall through to the manual computation below.
  }
  if (run.nodeId == null) {
    return new Set(nodes.filter((node) => node.row === 0).map((node) => node.id));
  }
  const current = byId.get(run.nodeId);
  return new Set(current && Array.isArray(current.next) ? current.next : []);
}

function nodePosition(node, rowCounts, maxRow) {
  const count = rowCounts[node.row] || 1;
  let x = ((node.col + 0.5) / count) * 100;
  // Deterministic organic jitter so rows do not look like a spreadsheet.
  let hash = 0;
  const idStr = String(node.id);
  for (let i = 0; i < idStr.length; i++) hash = (hash * 31 + idStr.charCodeAt(i)) >>> 0;
  if (count > 1) x += ((hash % 61) - 30) / 10;
  x = Math.max(7, Math.min(93, x));
  const y = maxRow > 0 ? 91 - (node.row / maxRow) * 82 : 50;
  return { x, y };
}

export function renderMapScreen(root, run, opts = {}) {
  const screen = screenShell(root, 'map-screen');
  const nodes = allMapNodes(run.map);
  const maxRow = nodes.reduce((max, node) => Math.max(max, node.row || 0), 0);
  const rowCounts = {};
  for (const node of nodes) rowCounts[node.row] = (rowCounts[node.row] || 0) + 1;
  const positions = new Map(nodes.map((node) => [node.id, nodePosition(node, rowCounts, maxRow)]));
  const reachable = computeReachableIds(run, nodes);
  const visited = new Set(run.visitedIds || []);
  if (run.nodeId != null) visited.add(run.nodeId);

  const header = makeEl('div', 'map-header');
  header.appendChild(makeEl('div', 'map-sector-kicker', `Sector ${run.sector} of 4`));
  header.appendChild(makeEl('h2', 'map-sector-name', escapeHtml(SECTOR_NAMES[run.sector] || `Sector ${run.sector}`)));
  header.appendChild(makeEl(
    'div',
    'map-hint',
    run.nodeId == null
      ? 'Choose your entry point — every path leads to the <b>Boss</b> at the top.'
      : 'The signal branches. Choose a <b>glowing room</b> to advance.',
  ));
  screen.appendChild(header);

  const wrap = makeEl('div', 'map-board-wrap');
  const board = makeEl('div', 'map-board');

  const svgParts = ['<svg class="map-edges" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'];
  for (const node of nodes) {
    const from = positions.get(node.id);
    for (const nextId of node.next || []) {
      const to = positions.get(nextId);
      if (!from || !to) continue;
      let cls = 'map-edge';
      if (visited.has(node.id) && visited.has(nextId)) cls += ' edge-taken';
      else if ((run.nodeId == null && node.row === 0) || node.id === run.nodeId) {
        if (reachable.has(nextId)) cls += ' edge-open';
      }
      svgParts.push(
        `<line class="${cls}" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" vector-effect="non-scaling-stroke"/>`,
      );
    }
  }
  svgParts.push('</svg>');
  const edgesHolder = makeEl('div', '');
  edgesHolder.innerHTML = svgParts.join('');
  board.appendChild(edgesHolder.firstChild);

  for (const node of nodes) {
    const pos = positions.get(node.id);
    const isCurrent = node.id === run.nodeId;
    const isVisited = visited.has(node.id) && !isCurrent;
    const isReachable = reachable.has(node.id) && !isCurrent;
    const classes = ['map-node', `node-${node.type}`];
    if (isCurrent) classes.push('node-current');
    else if (isVisited) classes.push('node-visited');
    else if (isReachable) classes.push('node-reachable');
    else classes.push('node-locked');

    const nodeBtn = makeEl('button', classes.join(' '));
    nodeBtn.type = 'button';
    nodeBtn.style.left = `${pos.x}%`;
    nodeBtn.style.top = `${pos.y}%`;
    nodeBtn.appendChild(roomIconEl(node.type));
    nodeBtn.appendChild(makeEl('span', 'node-label', ROOM_LABELS[node.type] || node.type));
    nodeBtn.title = `${ROOM_LABELS[node.type] || node.type} — floor ${(node.row || 0) + 1}` +
      (isReachable ? ' (click to enter)' : isCurrent ? ' (you are here)' : '');
    if (isReachable && opts.onPick) {
      nodeBtn.addEventListener('click', () => {
        safeSfx('ui-click');
        opts.onPick(node);
      });
      nodeBtn.addEventListener('mouseenter', () => safeSfx('ui-hover'));
    }
    board.appendChild(nodeBtn);
  }
  wrap.appendChild(board);
  screen.appendChild(wrap);

  const legend = makeEl('div', 'map-legend');
  for (const type of ['combat', 'elite', 'event', 'shop', 'rest', 'upgrade', 'treasure', 'boss']) {
    const item = makeEl('span', 'legend-item');
    item.appendChild(roomIconEl(type));
    item.appendChild(makeEl('span', '', ROOM_LABELS[type]));
    legend.appendChild(item);
  }
  screen.appendChild(legend);
}

/* ================= Reward ================= */

export function relicGrantEl(relicDef) {
  const panel = makeEl('div', 'relic-grant holo-panel rise-in');
  const icon = makeEl('div', 'relic-grant-icon');
  icon.appendChild(relicIconEl(relicDef));
  panel.appendChild(icon);
  const body = makeEl('div', '');
  body.appendChild(makeEl('div', 'relic-grant-name', escapeHtml(relicDef.name || 'Relic')));
  body.appendChild(makeEl('div', 'relic-grant-rarity', `${escapeHtml(relicDef.rarity || '')} Relic`));
  body.appendChild(makeEl('div', 'relic-grant-text', escapeHtml(relicDef.text || '')));
  panel.appendChild(body);
  return panel;
}

export function renderReward(root, opts = {}) {
  const screen = screenShell(root, 'reward-screen');
  screen.appendChild(makeEl('h2', 'screen-title', escapeHtml(opts.title || 'Signal Cleared')));
  if (opts.subtitle) screen.appendChild(makeEl('p', 'screen-subtitle', escapeHtml(opts.subtitle)));

  const loot = makeEl('div', 'reward-loot');
  if (opts.shards) loot.appendChild(makeEl('span', 'loot-chip', `◆ +${opts.shards} Signal Shards`));
  if (opts.heal) loot.appendChild(makeEl('span', 'loot-chip loot-heal', `✚ Healed ${opts.heal} HP`));
  if (loot.childNodes.length) screen.appendChild(loot);

  if (opts.relic) screen.appendChild(relicGrantEl(opts.relic));

  const cards = opts.cards || [];
  if (cards.length) {
    screen.appendChild(makeEl('p', 'screen-subtitle', 'Choose a card to add to your deck'));
    const row = makeEl('div', 'choice-row');
    cards.forEach((cardInst, index) => {
      const node = cardEl(cardInst, {
        size: 'lg',
        onClick: () => {
          safeSfx('reward');
          if (opts.onPick) opts.onPick(cardInst, index);
        },
      });
      node.classList.add('rise-in');
      node.style.animationDelay = `${index * 110}ms`;
      row.appendChild(node);
    });
    screen.appendChild(row);
  }

  const actions = makeEl('div', 'reward-actions');
  actions.appendChild(button(
    cards.length ? (opts.skipLabel || 'Skip — take nothing') : 'Continue',
    cards.length ? 'btn btn-ghost' : 'btn btn-primary btn-big',
    opts.onSkip,
  ));
  screen.appendChild(actions);
}

/* ================= Deck picker (upgrade / remove) ================= */

function renderDeckPicker(screen, run, opts) {
  screen.innerHTML = '';
  const head = makeEl('div', 'picker-head');
  head.appendChild(makeEl('h2', 'screen-title', escapeHtml(opts.title)));
  head.appendChild(makeEl('p', 'picker-hint', opts.hint || ''));
  screen.appendChild(head);

  const deck = run.deck || [];
  const entries = deck
    .map((cardInst, index) => ({ cardInst, index }))
    .filter(({ cardInst }) => (opts.filter ? opts.filter(cardInst) : true));

  if (!entries.length) {
    screen.appendChild(makeEl('div', 'deck-empty', opts.emptyText || 'No eligible cards.'));
    const backRow = makeEl('div', 'picker-back-row');
    backRow.appendChild(button('Back', 'btn', opts.onBack));
    screen.appendChild(backRow);
    return;
  }

  let selected = null;
  const grid = makeEl('div', 'deck-grid');
  const previewRow = makeEl('div', 'choice-row');
  previewRow.style.display = 'none';
  const actionRow = makeEl('div', 'picker-back-row');
  const confirmBtn = button(opts.confirmLabel || 'Confirm', 'btn btn-primary btn-big', () => {
    if (selected && opts.onPick) opts.onPick(selected.index, selected.cardInst);
  });
  confirmBtn.disabled = true;
  actionRow.appendChild(confirmBtn);
  actionRow.appendChild(button('Back', 'btn btn-ghost', opts.onBack));

  const cardNodes = new Map();
  for (const { cardInst, index } of entries) {
    const node = cardEl(cardInst, {
      size: 'md',
      pickable: true,
      onClick: () => {
        selected = { cardInst, index };
        for (const other of cardNodes.values()) other.classList.remove('card-selected');
        node.classList.add('card-selected');
        confirmBtn.disabled = false;
        safeSfx('ui-click');
        if (opts.mode === 'upgrade') {
          previewRow.innerHTML = '';
          previewRow.style.display = 'flex';
          previewRow.appendChild(cardEl(cardInst, { size: 'lg' }));
          previewRow.appendChild(makeEl('div', 'band-tag-arrow', '➜'));
          previewRow.appendChild(cardEl({ ...cardInst, up: true }, { size: 'lg' }));
          previewRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      },
    });
    cardNodes.set(index, node);
    grid.appendChild(node);
  }
  screen.appendChild(grid);
  screen.appendChild(previewRow);
  screen.appendChild(actionRow);
}

/* ================= Shop ================= */

export function renderShop(root, run, shop, opts = {}) {
  const screen = screenShell(root, 'shop-screen');
  screen.appendChild(makeEl('h2', 'screen-title', 'Signal Market'));
  screen.appendChild(makeEl(
    'p',
    'screen-subtitle',
    `A trader between frequencies · You carry ◆ ${run.shards || 0} shards`,
  ));

  const wares = makeEl('div', 'shop-wares');
  wares.appendChild(makeEl('div', 'shop-section-label', '— Cards for sale —'));
  const cardRow = makeEl('div', 'choice-row');
  (shop.cards || []).forEach((offer, index) => {
    const affordable = (run.shards || 0) >= offer.price;
    const node = cardEl(offer, {
      size: 'md',
      price: offer.price,
      priceUnaffordable: !affordable && !offer.sold,
      sold: offer.sold,
      disabled: offer.sold,
      onClick: () => {
        if (offer.sold) return;
        if (!affordable) {
          node.classList.add('shake-x');
          setTimeout(() => node.classList.remove('shake-x'), 430);
          return;
        }
        safeSfx('buy');
        if (opts.onBuyCard) opts.onBuyCard(index);
      },
    });
    cardRow.appendChild(node);
  });
  wares.appendChild(cardRow);

  wares.appendChild(makeEl('div', 'shop-section-label', '— Services & relics —'));
  const services = makeEl('div', 'shop-services');

  if (shop.relic) {
    const def = relicDefOf(shop.relic.id);
    const affordable = (run.shards || 0) >= shop.relic.price;
    const box = makeEl('div', `service-card holo-panel${shop.relic.sold ? ' service-sold' : ''}`);
    const icon = makeEl('div', 'service-icon');
    icon.appendChild(relicIconEl(def));
    box.appendChild(icon);
    box.appendChild(makeEl('div', 'service-name', escapeHtml(def ? def.name : 'Relic')));
    box.appendChild(makeEl('div', 'service-text', escapeHtml(def ? def.text || '' : '')));
    box.appendChild(makeEl(
      'div',
      `service-price${!affordable && !shop.relic.sold ? ' price-unaffordable' : ''}`,
      shop.relic.sold ? 'SOLD' : `◆ ${shop.relic.price}`,
    ));
    const buyBtn = button('Buy Relic', 'btn btn-gold', () => {
      safeSfx('buy');
      if (opts.onBuyRelic) opts.onBuyRelic();
    });
    buyBtn.disabled = shop.relic.sold || !affordable;
    box.appendChild(buyBtn);
    services.appendChild(box);
  }

  const removalAffordable = (run.shards || 0) >= shop.removalPrice;
  const removalBox = makeEl('div', 'service-card holo-panel');
  removalBox.appendChild(makeEl('div', 'service-icon', '✂'));
  removalBox.appendChild(makeEl('div', 'service-name', 'Card Removal'));
  removalBox.appendChild(makeEl(
    'div',
    'service-text',
    'Cut one card from your deck forever. A leaner signal is a stronger signal.',
  ));
  removalBox.appendChild(makeEl(
    'div',
    `service-price${!removalAffordable ? ' price-unaffordable' : ''}`,
    `◆ ${shop.removalPrice}`,
  ));
  const removalBtn = button('Remove a Card', 'btn', () => {
    renderDeckPicker(screen, run, {
      title: 'Remove a Card',
      hint: `Choose one card to cut from your deck. Cost: <b>◆ ${shop.removalPrice}</b>`,
      mode: 'remove',
      confirmLabel: `Remove for ◆ ${shop.removalPrice}`,
      emptyText: 'Your deck is empty.',
      onBack: () => renderShop(root, run, shop, opts),
      onPick: (deckIndex) => { if (opts.onRemove) opts.onRemove(deckIndex); },
    });
  });
  removalBtn.disabled = !removalAffordable || !(run.deck || []).length;
  removalBox.appendChild(removalBtn);
  services.appendChild(removalBox);

  const healAffordable = (run.shards || 0) >= shop.healPrice;
  const healBox = makeEl('div', 'service-card holo-panel');
  healBox.appendChild(makeEl('div', 'service-icon', '✚'));
  healBox.appendChild(makeEl('div', 'service-name', 'Patch Up'));
  healBox.appendChild(makeEl(
    'div',
    'service-text',
    `Restore <b>${shop.healAmount} HP</b>. Currently ${Math.ceil(run.hp)} / ${run.maxHp} HP.`,
  ));
  healBox.appendChild(makeEl(
    'div',
    `service-price${!healAffordable ? ' price-unaffordable' : ''}`,
    `◆ ${shop.healPrice}`,
  ));
  const healBtn = button(`Heal ${shop.healAmount} HP`, 'btn', () => {
    safeSfx('heal');
    if (opts.onHeal) opts.onHeal();
  });
  healBtn.disabled = !healAffordable || run.hp >= run.maxHp;
  healBox.appendChild(healBtn);
  services.appendChild(healBox);

  wares.appendChild(services);
  screen.appendChild(wares);

  const leaveRow = makeEl('div', 'shop-leave-row');
  leaveRow.appendChild(button('Leave the Market ➜', 'btn btn-primary btn-big', opts.onLeave));
  screen.appendChild(leaveRow);
}

/* ================= Rest & upgrade station ================= */

export function renderRest(root, run, opts = {}) {
  const screen = screenShell(root, 'rest-screen');
  const healAmount = Math.floor((run.maxHp || 72) * 0.3);
  screen.appendChild(makeEl('h2', 'screen-title', 'Dead Air Shelter'));
  screen.appendChild(makeEl(
    'p',
    'screen-subtitle',
    `A quiet pocket between stations · HP ${Math.ceil(run.hp)} / ${run.maxHp}`,
  ));

  const row = makeEl('div', 'choice-cards-row');
  const healChoice = makeEl('button', 'big-choice holo-panel choice-heal');
  healChoice.type = 'button';
  healChoice.innerHTML =
    '<span class="choice-icon">✚</span>' +
    '<span class="choice-name">Rest</span>' +
    `<span class="choice-text">Sleep through the static and heal <b>${healAmount} HP</b> (30% of max).</span>`;
  healChoice.disabled = run.hp >= run.maxHp;
  healChoice.addEventListener('click', () => {
    safeSfx('heal');
    if (opts.onHeal) opts.onHeal(healAmount);
  });
  row.appendChild(healChoice);

  const upgradeChoice = makeEl('button', 'big-choice holo-panel choice-upgrade');
  upgradeChoice.type = 'button';
  upgradeChoice.innerHTML =
    '<span class="choice-icon">▲</span>' +
    '<span class="choice-name">Tune</span>' +
    '<span class="choice-text">Upgrade one card in your deck. Upgraded cards hit harder, shield more, or cost less.</span>';
  upgradeChoice.addEventListener('click', () => {
    safeSfx('ui-click');
    renderDeckPicker(screen, run, {
      title: 'Upgrade a Card',
      hint: 'Choose a card to tune. The preview shows its upgraded form.',
      mode: 'upgrade',
      filter: (cardInst) => !cardInst.up,
      confirmLabel: '▲ Upgrade this Card',
      emptyText: 'Every card is already upgraded.',
      onBack: () => renderRest(root, run, opts),
      onPick: (deckIndex) => {
        safeSfx('upgrade');
        if (opts.onUpgrade) opts.onUpgrade(deckIndex);
      },
    });
  });
  row.appendChild(upgradeChoice);
  screen.appendChild(row);

  const leaveRow = makeEl('div', 'picker-back-row');
  leaveRow.appendChild(button('Leave without resting', 'btn btn-ghost', opts.onLeave));
  screen.appendChild(leaveRow);
}

export function renderUpgradeStation(root, run, opts = {}) {
  const screen = screenShell(root, 'upgrade-screen');
  screen.appendChild(makeEl('h2', 'screen-title', 'Tuning Station'));
  screen.appendChild(makeEl('p', 'screen-subtitle', 'Old broadcast hardware, still warm'));

  const row = makeEl('div', 'choice-cards-row');
  const upgradeChoice = makeEl('button', 'big-choice holo-panel choice-upgrade');
  upgradeChoice.type = 'button';
  upgradeChoice.innerHTML =
    '<span class="choice-icon">▲</span>' +
    '<span class="choice-name">Upgrade</span>' +
    '<span class="choice-text">Upgrade one card for free. Preview the upgraded form before you commit.</span>';
  upgradeChoice.addEventListener('click', () => {
    safeSfx('ui-click');
    renderDeckPicker(screen, run, {
      title: 'Upgrade a Card',
      hint: 'Choose a card to tune. The preview shows its upgraded form.',
      mode: 'upgrade',
      filter: (cardInst) => !cardInst.up,
      confirmLabel: '▲ Upgrade this Card',
      emptyText: 'Every card is already upgraded.',
      onBack: () => renderUpgradeStation(root, run, opts),
      onPick: (deckIndex) => {
        safeSfx('upgrade');
        if (opts.onUpgrade) opts.onUpgrade(deckIndex);
      },
    });
  });
  row.appendChild(upgradeChoice);

  const removeChoice = makeEl('button', 'big-choice holo-panel choice-remove');
  removeChoice.type = 'button';
  removeChoice.innerHTML =
    '<span class="choice-icon">✂</span>' +
    '<span class="choice-name">Strip</span>' +
    '<span class="choice-text">Remove one card from your deck for free. Cut the noise, keep the signal.</span>';
  removeChoice.addEventListener('click', () => {
    safeSfx('ui-click');
    renderDeckPicker(screen, run, {
      title: 'Remove a Card',
      hint: 'Choose one card to strip from your deck forever.',
      mode: 'remove',
      confirmLabel: '✂ Remove this Card',
      emptyText: 'Your deck is empty.',
      onBack: () => renderUpgradeStation(root, run, opts),
      onPick: (deckIndex) => { if (opts.onRemove) opts.onRemove(deckIndex); },
    });
  });
  row.appendChild(removeChoice);
  screen.appendChild(row);

  const leaveRow = makeEl('div', 'picker-back-row');
  leaveRow.appendChild(button('Leave the station', 'btn btn-ghost', opts.onLeave));
  screen.appendChild(leaveRow);
}

/* ================= Event & treasure ================= */

export function renderEvent(root, eventDef, opts = {}) {
  const screen = screenShell(root, 'event-screen');
  screen.appendChild(makeEl('h2', 'screen-title', escapeHtml(eventDef.title || 'Strange Signal')));
  screen.appendChild(makeEl('p', 'screen-subtitle', '? Unknown transmission ?'));

  const panel = makeEl('div', 'event-panel holo-panel rise-in');
  const art = makeEl('div', 'event-art');
  art.appendChild(roomIconEl('event'));
  panel.appendChild(art);
  panel.appendChild(makeEl('p', 'event-body', escapeHtml(eventDef.body || '')));

  const choices = makeEl('div', 'event-choices');
  (eventDef.choices || []).forEach((choice, index) => {
    const btn = makeEl('button', 'btn event-choice-btn');
    btn.type = 'button';
    btn.innerHTML = escapeHtml(choice.label || `Choice ${index + 1}`) +
      (choice.hint ? `<span class="event-choice-sub">${escapeHtml(choice.hint)}</span>` : '');
    btn.addEventListener('click', () => {
      safeSfx('ui-click');
      if (opts.onChoice) opts.onChoice(index, choice);
    });
    btn.addEventListener('mouseenter', () => safeSfx('ui-hover'));
    choices.appendChild(btn);
  });
  panel.appendChild(choices);
  screen.appendChild(panel);
}

export function renderEventResult(root, eventDef, choice, opts = {}) {
  const screen = screenShell(root, 'event-screen');
  screen.appendChild(makeEl('h2', 'screen-title', escapeHtml(eventDef.title || 'Strange Signal')));

  const panel = makeEl('div', 'event-panel holo-panel rise-in');
  panel.appendChild(makeEl('p', 'event-result-text', escapeHtml((choice && choice.result) || 'The signal fades.')));
  const lootLines = opts.lootLines || [];
  if (lootLines.length) {
    const loot = makeEl('div', 'event-result-loot');
    for (const line of lootLines) loot.appendChild(makeEl('span', 'loot-chip', escapeHtml(line)));
    panel.appendChild(loot);
  }
  if (opts.relic) panel.appendChild(relicGrantEl(opts.relic));
  if (opts.card) {
    const row = makeEl('div', 'choice-row');
    row.appendChild(cardEl(opts.card, { size: 'lg' }));
    panel.appendChild(row);
  }
  const actions = makeEl('div', 'reward-actions');
  actions.appendChild(button('Continue ➜', 'btn btn-primary btn-big', opts.onContinue));
  panel.appendChild(actions);
  screen.appendChild(panel);
}

export function renderTreasure(root, relicDef, opts = {}) {
  const screen = screenShell(root, 'treasure-screen');
  screen.appendChild(makeEl('h2', 'screen-title', 'Sealed Cache'));
  screen.appendChild(makeEl('p', 'screen-subtitle', '✦ Something survived the silence ✦'));

  const stage = makeEl('div', 'treasure-stage');
  stage.appendChild(makeEl('div', 'treasure-chest', '▣'));
  screen.appendChild(stage);

  if (relicDef) {
    screen.appendChild(relicGrantEl(relicDef));
  } else if (opts.shards) {
    const loot = makeEl('div', 'reward-loot');
    loot.appendChild(makeEl('span', 'loot-chip', `◆ +${opts.shards} Signal Shards`));
    screen.appendChild(loot);
    screen.appendChild(makeEl(
      'p',
      'screen-subtitle',
      'Every relic is already yours — the cache holds shards instead.',
    ));
  }

  const actions = makeEl('div', 'reward-actions');
  actions.style.marginTop = '26px';
  actions.appendChild(button('Take it and move on ➜', 'btn btn-gold btn-big', () => {
    safeSfx('reward');
    if (opts.onTake) opts.onTake();
  }));
  screen.appendChild(actions);
}

/* ================= Deck overlay ================= */

export function renderDeckOverlay(overlayRoot, cards, opts = {}) {
  const backdrop = makeEl('div', 'overlay-backdrop');
  const panel = makeEl('div', 'overlay-card holo-panel');
  panel.style.width = 'min(1060px, 96vw)';

  const head = makeEl('div', 'overlay-head');
  head.appendChild(makeEl('h2', 'overlay-title', escapeHtml(opts.title || 'Your Deck')));
  const summary = makeEl('div', 'deck-summary');
  const list = cards || [];
  summary.appendChild(makeEl('span', 'chip', `${list.length} cards`));
  for (const band of BANDS) {
    const count = list.filter((cardInst) => {
      const def = cardDefOf(cardInst);
      return def && (def.band === band || def.band2 === band);
    }).length;
    if (count) summary.appendChild(makeEl('span', `band-tag bt-${band}`, `${BAND_LABEL[band]} ${count}`));
  }
  const upgradedCount = list.filter((cardInst) => cardInst.up).length;
  if (upgradedCount) summary.appendChild(makeEl('span', 'chip', `▲ ${upgradedCount} upgraded`));
  head.appendChild(summary);
  const closeBtn = makeEl('button', 'close-x', '✕');
  closeBtn.type = 'button';
  head.appendChild(closeBtn);
  panel.appendChild(head);

  const body = makeEl('div', 'deck-overlay-body');
  if (!list.length) {
    body.appendChild(makeEl('div', 'deck-empty', 'The deck is empty — pure dead air.'));
  } else {
    const sorted = [...list].sort((a, b) => {
      const da = cardDefOf(a);
      const db = cardDefOf(b);
      const bandOrder = (def) => (def ? BANDS.indexOf(def.band) : 9);
      return bandOrder(da) - bandOrder(db) ||
        String(da ? da.name : a.id).localeCompare(String(db ? db.name : b.id));
    });
    const grid = makeEl('div', 'deck-grid');
    for (const cardInst of sorted) grid.appendChild(cardEl(cardInst, { size: 'sm' }));
    body.appendChild(grid);
  }
  panel.appendChild(body);
  backdrop.appendChild(panel);

  const close = () => {
    backdrop.remove();
    if (opts.onClose) opts.onClose();
  };
  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
  });
  overlayRoot.appendChild(backdrop);
  return close;
}

/* ================= Settings & how to play ================= */

export function renderSettings(overlayRoot, opts = {}) {
  const volumes = { master: 0.8, music: 0.6, sfx: 0.8, ...(opts.volumes || {}) };
  let muted = Boolean(opts.muted);

  const backdrop = makeEl('div', 'overlay-backdrop');
  const panel = makeEl('div', 'overlay-card holo-panel settings-panel');
  const head = makeEl('div', 'overlay-head');
  head.appendChild(makeEl('h2', 'overlay-title', 'Settings'));
  const closeBtn = makeEl('button', 'close-x', '✕');
  closeBtn.type = 'button';
  head.appendChild(closeBtn);
  panel.appendChild(head);

  const emit = () => {
    if (opts.onChange) opts.onChange({ ...volumes }, muted);
  };

  for (const [key, label] of [['master', 'Master Volume'], ['music', 'Music'], ['sfx', 'Sound Effects']]) {
    const row = makeEl('div', 'setting-row');
    const rowHead = makeEl('div', 'setting-head');
    rowHead.appendChild(makeEl('span', '', label));
    const valueEl = makeEl('span', 'setting-value', `${Math.round(volumes[key] * 100)}%`);
    rowHead.appendChild(valueEl);
    row.appendChild(rowHead);
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.value = String(Math.round(volumes[key] * 100));
    slider.setAttribute('aria-label', label);
    slider.addEventListener('input', () => {
      volumes[key] = Number(slider.value) / 100;
      valueEl.textContent = `${slider.value}%`;
      emit();
    });
    slider.addEventListener('change', () => safeSfx('ui-click'));
    row.appendChild(slider);
    panel.appendChild(row);
  }

  const muteRow = makeEl('div', 'mute-toggle-row');
  muteRow.appendChild(makeEl('span', 'setting-head', 'Mute All Audio'));
  const muteBtn = makeEl('button', `toggle-btn${muted ? ' toggle-on' : ''}`, muted ? 'MUTED' : 'SOUND ON');
  muteBtn.type = 'button';
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    muteBtn.className = `toggle-btn${muted ? ' toggle-on' : ''}`;
    muteBtn.textContent = muted ? 'MUTED' : 'SOUND ON';
    emit();
    safeSfx('ui-click');
  });
  muteRow.appendChild(muteBtn);
  panel.appendChild(muteRow);

  backdrop.appendChild(panel);
  const close = () => {
    backdrop.remove();
    if (opts.onClose) opts.onClose();
  };
  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
  });
  overlayRoot.appendChild(backdrop);
  return close;
}

export function renderHowToPlay(overlayRoot, opts = {}) {
  const backdrop = makeEl('div', 'overlay-backdrop');
  const panel = makeEl('div', 'overlay-card holo-panel howto-panel');
  const head = makeEl('div', 'overlay-head');
  head.appendChild(makeEl('h2', 'overlay-title', 'How to Play'));
  const closeBtn = makeEl('button', 'close-x', '✕');
  closeBtn.type = 'button';
  head.appendChild(closeBtn);
  panel.appendChild(head);

  const body = makeEl('div', 'deck-overlay-body');
  body.innerHTML =
    '<div class="howto-section"><h3>The Broadcast</h3>' +
    '<p>You are the last Operator. Cross <b>4 sectors</b> of a dead station, silence each sector boss, ' +
    'and keep the final signal alive. Pick a glowing room on the map, fight, loot, and choose your path — ' +
    'elites and bosses guard relics, shops sell power, shelters heal or tune your deck.</p></div>' +

    '<div class="howto-section"><h3>Frequencies &amp; Attunement</h3>' +
    '<p>Every card broadcasts on a band: <span class="howto-band-low">LOW</span>, ' +
    '<span class="howto-band-mid">MID</span> or <span class="howto-band-high">HIGH</span>. ' +
    'One band is <b>live</b> at a time — watch the dial. Playing a card on the live band makes it ' +
    '<b>Attuned</b>: its damage and Shield gain <b>+2</b>, and you build <b>+1 Resonance</b>. ' +
    'Playing an off-band card switches the live frequency to that card\u2019s band instead. ' +
    'Dual-band cards are Attuned on either band and leave the dial on their second band.</p></div>' +

    '<div class="howto-section"><h3>Resonance Surge</h3>' +
    '<p>At <b>5 Resonance</b> the Surge button lights up. Spend 5 for an effect set by the live band: ' +
    '<span class="howto-band-low">LOW</span> gains 14 Shield and heals 4 · ' +
    '<span class="howto-band-mid">MID</span> draws 3 cards and gains 2 Energy · ' +
    '<span class="howto-band-high">HIGH</span> deals 16 damage to <b>all</b> enemies. ' +
    'You may Surge as often as your Resonance allows.</p></div>' +

    '<div class="howto-section"><h3>Combat</h3><ul>' +
    '<li>You have <b>3 Energy</b> and draw <b>5 cards</b> each turn. Unplayed cards are discarded.</li>' +
    '<li><b>Shield</b> absorbs damage and resets at the start of your turn.</li>' +
    '<li>Enemy <b>intent badges</b> always show exactly what they will do next — plan around heavy hits.</li>' +
    '<li><b>Weak</b> deals 25% less damage, <b>Vulnerable</b> takes 50% more, <b>Frail</b> gains 25% less Shield, ' +
    '<b>Static</b> burns HP each turn, <b>Silenced</b> enemies do nothing.</li>' +
    '<li>Click a card, then click a highlighted enemy. Click draw / discard piles to inspect them.</li>' +
    '</ul></div>' +

    '<div class="howto-section"><h3>Between Fights</h3><ul>' +
    '<li>Victory pays <b>Signal Shards</b> and a choice of 1 of 3 cards — or skip to keep the deck lean.</li>' +
    '<li>Elites and bosses drop <b>relics</b> with permanent effects. Bosses also heal you 25%.</li>' +
    '<li>Shops sell cards, a relic, card removal and healing. Rest heals 30% <b>or</b> upgrades a card.</li>' +
    '<li>Finishing runs unlocks deeper card and relic pools; winning unlocks <b>Static</b> difficulty.</li>' +
    '</ul></div>' +

    '<div class="howto-section"><h3>Keys</h3><div class="howto-keys">' +
    '<span><span class="kbd">1–9</span> play card / pick target</span>' +
    '<span><span class="kbd">E</span> end turn</span>' +
    '<span><span class="kbd">Esc</span> cancel / close</span>' +
    '<span><span class="kbd">M</span> mute</span>' +
    '</div></div>';
  panel.appendChild(body);
  backdrop.appendChild(panel);

  const close = () => {
    backdrop.remove();
    if (opts.onClose) opts.onClose();
  };
  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
  });
  overlayRoot.appendChild(backdrop);
  return close;
}

/* ================= Victory / defeat ================= */

function runStatBoxes(run) {
  const stats = (run && run.stats) || {};
  const boxes = [];
  const push = (value, label) => {
    if (value != null && value !== '') boxes.push([value, label]);
  };
  push(run ? run.sector : null, 'Sector Reached');
  push(stats.combatsWon, 'Fights Won');
  push(stats.elitesWon, 'Elites Down');
  push(stats.bossesWon, 'Bosses Down');
  push(stats.cardsPlayed, 'Cards Played');
  push(stats.damageDealt, 'Damage Dealt');
  push(stats.shardsEarned, 'Shards Earned');
  push(run ? (run.deck || []).length : null, 'Deck Size');
  push(run ? (run.relics || []).length : null, 'Relics Held');
  return boxes;
}

function renderEndScreen(root, run, opts, victory) {
  const screen = screenShell(root, `end-screen ${victory ? 'end-screen-victory' : 'end-screen-defeat'}`);
  screen.appendChild(makeEl(
    'div',
    'end-kicker',
    victory ? '◉ Transmission restored ◉' : '◉ Carrier lost ◉',
  ));
  screen.appendChild(makeEl('h2', 'end-title', victory ? 'The Signal Lives' : 'Dead Air'));
  screen.appendChild(makeEl(
    'p',
    'end-flavor',
    victory
      ? 'The Silence breaks. Somewhere beyond the static, a receiver light turns green — ' +
        'and for the first time in years, somebody answers. The last broadcast becomes the first.'
      : `The dial spins down to nothing in ${SECTOR_NAMES[run ? run.sector : 1] || 'the dark'}. ` +
        'But a frequency is never truly gone. Tune in again, Operator.',
  ));

  const stats = makeEl('div', 'end-stats');
  for (const [value, label] of runStatBoxes(run)) {
    const box = makeEl('div', 'meta-stat');
    box.appendChild(makeEl('div', 'meta-value', String(value)));
    box.appendChild(makeEl('div', 'meta-label', label));
    stats.appendChild(box);
  }
  screen.appendChild(stats);

  if (opts.unlockText) {
    screen.appendChild(makeEl('div', 'unlock-banner', `✦ ${escapeHtml(opts.unlockText)} ✦`));
  }

  const actions = makeEl('div', 'end-actions');
  actions.appendChild(button('▶ New Run', 'btn btn-primary btn-big', opts.onNewRun));
  actions.appendChild(button('Main Menu', 'btn btn-big', opts.onMenu));
  screen.appendChild(actions);
}

export function renderVictory(root, run, opts = {}) {
  renderEndScreen(root, run, opts, true);
}

export function renderDefeat(root, run, opts = {}) {
  renderEndScreen(root, run, opts, false);
}

// Convenience for other modules that need a card definition by id.
export function cardDefById(id) {
  return CARDS[id] || null;
}
