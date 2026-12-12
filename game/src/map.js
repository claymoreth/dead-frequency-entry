// map.js — sector map generation for DEAD FREQUENCY (pure logic, no DOM).
// A sector is 7 rows: rows 0..5 with 2-4 nodes each, row 6 a single boss.
// Every node is reachable from row 0 and every node has a path to the boss.
// Node x/y are normalized 0..1 coordinates for whatever layout the UI uses.

import { rngInt, rngPick, rngChance, rngWeightedPick } from './rng.js';

export const SECTOR_NAMES = {
  1: 'The Abandoned Station',
  2: 'The Distortion Zone',
  3: 'The Forgotten Broadcast',
  4: 'The Dead Signal',
};

export const ROOM_TYPES = [
  'combat', 'elite', 'boss', 'event', 'shop', 'rest', 'upgrade', 'treasure',
];

const LAST_NORMAL_ROW = 5;
const BOSS_ROW = 6;

// Room-type weights per row. Row 0 is always combat; elites appear from
// row 2; rest/upgrade/shop never appear in row 0; row 5 leans heavily into
// preparation rooms (rest/shop/upgrade) with the occasional last elite.
const ROW_TYPE_WEIGHTS = {
  1: [['combat', 55], ['event', 20], ['upgrade', 10], ['shop', 10], ['rest', 5]],
  2: [['combat', 45], ['elite', 15], ['event', 15], ['upgrade', 10], ['shop', 8], ['rest', 7]],
  3: [['combat', 40], ['elite', 15], ['event', 15], ['upgrade', 10], ['shop', 10], ['rest', 10]],
  4: [['combat', 40], ['elite', 18], ['event', 12], ['upgrade', 10], ['shop', 10], ['rest', 10]],
  5: [['rest', 30], ['shop', 25], ['upgrade', 25], ['elite', 20]],
};

export function generateSectorMap(rng, sector) {
  const rows = [];

  for (let row = 0; row <= LAST_NORMAL_ROW; row += 1) {
    const count = row === 0 ? rngInt(rng, 2, 3) : rngInt(rng, 2, 4);
    const nodesInRow = [];
    for (let col = 0; col < count; col += 1) {
      nodesInRow.push(makeMapNode(rng, sector, row, col, count, 'combat'));
    }
    rows.push(nodesInRow);
  }
  rows.push([makeMapNode(rng, sector, BOSS_ROW, 0, 1, 'boss')]);

  assignRoomTypes(rng, rows);
  const edges = connectRows(rng, rows);

  const nodes = [];
  for (const rowNodes of rows) nodes.push(...rowNodes);

  return {
    sector,
    name: SECTOR_NAMES[sector] || `Sector ${sector}`,
    rows,
    nodes,
    edges,
    bossNodeId: rows[BOSS_ROW][0].id,
  };
}

function makeMapNode(rng, sector, row, col, countInRow, type) {
  const spreadX = (col + 1) / (countInRow + 1);
  const jitter = row === BOSS_ROW ? 0 : (rng() - 0.5) * 0.07;
  return {
    id: `s${sector}-r${row}c${col}`,
    row,
    col,
    type,
    x: clampNumber(spreadX + jitter, 0.06, 0.94),
    y: row / BOSS_ROW,
    next: [],
  };
}

function assignRoomTypes(rng, rows) {
  // Row 0 stays all combat (set at creation). Roll the rest by row weights.
  for (let row = 1; row <= LAST_NORMAL_ROW; row += 1) {
    const weights = ROW_TYPE_WEIGHTS[row];
    let elitesInRow = 0;
    for (const node of rows[row]) {
      node.type = rngWeightedPick(rng, weights, (entry) => entry[1])[0];
      if (node.type === 'elite') {
        elitesInRow += 1;
        if (elitesInRow > 1) node.type = row === LAST_NORMAL_ROW ? 'rest' : 'combat';
      }
    }
  }

  // Exactly one treasure per sector, tucked into the middle rows.
  const treasureCandidates = [...rows[2], ...rows[3], ...rows[4]]
    .filter((node) => node.type !== 'elite');
  if (treasureCandidates.length > 0) {
    rngPick(rng, treasureCandidates).type = 'treasure';
  }

  // Guarantee the sector offers each support room at least once, so a run
  // is never starved of healing, upgrades, shopping, or an event.
  guaranteeRoomType(rng, rows, 'shop', [1, 2, 3, 4, 5]);
  guaranteeRoomType(rng, rows, 'rest', [3, 4, 5, 2]);
  guaranteeRoomType(rng, rows, 'upgrade', [1, 2, 3, 4, 5]);
  guaranteeRoomType(rng, rows, 'event', [1, 2, 3, 4]);
  // And at least one elite challenge somewhere from row 2 onward.
  guaranteeRoomType(rng, rows, 'elite', [3, 4, 2, 5]);
}

function guaranteeRoomType(rng, rows, type, preferredRows) {
  const alreadyPresent = rows.some((rowNodes) =>
    rowNodes.some((node) => node.type === type));
  if (alreadyPresent) return;

  // Convert a plain combat/event node first; never overwrite the treasure,
  // a boss, or the only copy of another guaranteed room.
  const protectedTypes = new Set(['treasure', 'boss', 'shop', 'rest', 'upgrade']);
  for (const row of preferredRows) {
    const candidates = rows[row].filter((node) =>
      !protectedTypes.has(node.type) && node.type !== type
      && !(type === 'elite' && rows[row].some((n) => n.type === 'elite')));
    if (candidates.length > 0) {
      rngPick(rng, candidates).type = type;
      return;
    }
  }
}

function connectRows(rng, rows) {
  const edges = [];
  for (let row = 0; row < BOSS_ROW; row += 1) {
    const currentRow = rows[row];
    const nextRow = rows[row + 1];

    for (const node of currentRow) {
      const targets = nearestNodesInRow(node, nextRow);
      addEdge(edges, node, targets[0]);
      // A second branch about half the time keeps the map a real choice.
      if (targets[1] && rngChance(rng, 0.5)) addEdge(edges, node, targets[1]);
    }

    // Every node in the next row must be reachable from somewhere.
    for (const nextNode of nextRow) {
      const hasIncoming = currentRow.some((node) => node.next.includes(nextNode.id));
      if (!hasIncoming) {
        const nearest = nearestNodesInRow(nextNode, currentRow)[0];
        addEdge(edges, nearest, nextNode);
      }
    }

    for (const node of currentRow) {
      node.next.sort((a, b) => nodeColFromId(a) - nodeColFromId(b));
    }
  }
  return edges;
}

function nearestNodesInRow(fromNode, rowNodes) {
  return [...rowNodes].sort((a, b) =>
    Math.abs(a.x - fromNode.x) - Math.abs(b.x - fromNode.x));
}

function addEdge(edges, fromNode, toNode) {
  if (!fromNode || !toNode || fromNode.next.includes(toNode.id)) return;
  fromNode.next.push(toNode.id);
  edges.push({ from: fromNode.id, to: toNode.id });
}

function nodeColFromId(id) {
  const match = /c(\d+)$/.exec(id);
  return match ? Number(match[1]) : 0;
}

function clampNumber(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function nodeById(map, id) {
  if (!map || !id) return null;
  if (Array.isArray(map.nodes)) {
    return map.nodes.find((node) => node.id === id) || null;
  }
  for (const rowNodes of map.rows || []) {
    const found = rowNodes.find((node) => node.id === id);
    if (found) return found;
  }
  return null;
}

// Nodes the player may pick right now: row 0 before the first pick, then
// the outgoing neighbours of the current node. Empty after the boss.
export function reachableNodes(run) {
  if (!run || !run.map) return [];
  const currentId = run.currentNodeId || run.nodeId || null;
  if (!currentId || run.row < 0) {
    return [...(run.map.rows[0] || [])];
  }
  const current = nodeById(run.map, currentId);
  if (!current) return [...(run.map.rows[0] || [])];
  return current.next
    .map((id) => nodeById(run.map, id))
    .filter((node) => node !== null);
}

// Record a node pick on the run (keeps row / currentNodeId / nodeId in sync).
export function enterNode(run, node) {
  if (!run || !node) return null;
  run.row = node.row;
  run.currentNodeId = node.id;
  run.nodeId = node.id;
  return node;
}
