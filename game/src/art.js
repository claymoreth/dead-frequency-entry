// DEAD FREQUENCY — artwork.
// Raster layer (12 Dec 2026): original generated paintings bundled locally
// under game/assets/ — menu vista, Signal Operator, per-sector enemies,
// THE SILENCE, four sector environments and per-band card art. The
// procedural SVG painters below remain as the fallback vocabulary for
// icons (relics, rooms, intents) and if an image ever fails to load the
// dark vignette plate still reads as intentional. No external assets.

export const BAND_COLORS = { low: '#3fd9b6', mid: '#35c8e8', high: '#e84a8a' };

function assetUrl(name) {
  const embedded = typeof globalThis !== 'undefined' && globalThis.__DF_ASSETS__;
  if (embedded && embedded[name]) return embedded[name];
  return 'assets/' + name;
}

let rasterUid = 0;
function rasterSvg(name, W, H, label, accent, ring, align) {
  rasterUid += 1;
  const uid = 'raster' + rasterUid;
  let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + label +
    '" preserveAspectRatio="xMidYMid slice">';
  svg += '<defs><linearGradient id="' + uid + 'fade" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0.55" stop-color="#05060a" stop-opacity="0"/>' +
    '<stop offset="1" stop-color="#05060a" stop-opacity="0.55"/></linearGradient>' +
    '<radialGradient id="' + uid + 'vig" cx="0.5" cy="0.42" r="0.85">' +
    '<stop offset="0.62" stop-color="#05060a" stop-opacity="0"/>' +
    '<stop offset="1" stop-color="#05060a" stop-opacity="0.5"/></radialGradient></defs>';
  svg += '<rect width="' + W + '" height="' + H + '" fill="#07080f"/>';
  svg += '<image href="' + assetUrl(name) + '" x="0" y="0" width="' + W + '" height="' + H +
    '" preserveAspectRatio="xMidY' + (align || 'Mid') + ' slice"/>';
  svg += '<rect width="' + W + '" height="' + H + '" fill="url(#' + uid + 'fade)"/>';
  svg += '<rect width="' + W + '" height="' + H + '" fill="url(#' + uid + 'vig)"/>';
  if (ring) {
    svg += '<rect x="2" y="2" width="' + (W - 4) + '" height="' + (H - 4) +
      '" fill="none" stroke="' + accent + '" stroke-width="2" opacity="0.75" rx="6"/>';
  }
  svg += '</svg>';
  return svg;
}
const VIOLET = '#7a5fd0';
const CRIMSON = '#c92a3d';
const BLOOD = '#7e1626';
const GOLD = '#b08d4f';
const BRASS = '#8a6d3b';
const BONE = '#cfc3a5';
const PALE = '#e6ddc8';
const STEEL = '#5d6b7d';
const DARK_STEEL = '#232a36';
const INK = '#05060a';
const OBSIDIAN = '#07080f';
const DEEP = '#0b0e1a';
const FLESH = '#4a2c38';
const FLESH_DARK = '#2a1822';
const RUST = '#7a4630';
const FOG = '#9fb4c8';

// ---------- deterministic seeding ----------
function hashString(text) {
  let hash = 0x811c9dc5;
  const str = String(text == null ? 'dead-frequency' : text);
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
function seededRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rngRange(rng, min, max) { return min + rng() * (max - min); }
function rngInt(rng, min, max) { return Math.floor(rngRange(rng, min, max + 1)); }
function rngPick(rng, list) { return list[Math.floor(rng() * list.length) % list.length]; }
function round2(v) { return Math.round(v * 10) / 10; }
function uidFor(key, seedNum) {
  return 'df' + hashString(key).toString(36) + (seedNum ? 's' + (seedNum >>> 0).toString(36) : '');
}
function bandColor(band) { return BAND_COLORS[band] || BAND_COLORS.mid; }

// ---------- low level SVG helpers ----------
function shape(d, fill, stroke, strokeWidth, opacity, extra) {
  return '<path d="' + d + '" fill="' + (fill || 'none') + '"' +
    (stroke ? ' stroke="' + stroke + '" stroke-width="' + (strokeWidth || 1) + '"' : '') +
    (opacity == null ? '' : ' opacity="' + round2(opacity) + '"') +
    (extra || '') + '/>';
}
function circle(cx, cy, r, fill, stroke, strokeWidth, opacity) {
  return '<circle cx="' + round2(cx) + '" cy="' + round2(cy) + '" r="' + round2(r) + '" fill="' + (fill || 'none') + '"' +
    (stroke ? ' stroke="' + stroke + '" stroke-width="' + (strokeWidth || 1) + '"' : '') +
    (opacity == null ? '' : ' opacity="' + round2(opacity) + '"') + '/>';
}
function ellipse(cx, cy, rx, ry, fill, stroke, strokeWidth, opacity, transform) {
  return '<ellipse cx="' + round2(cx) + '" cy="' + round2(cy) + '" rx="' + round2(rx) + '" ry="' + round2(ry) +
    '" fill="' + (fill || 'none') + '"' +
    (stroke ? ' stroke="' + stroke + '" stroke-width="' + (strokeWidth || 1) + '"' : '') +
    (opacity == null ? '' : ' opacity="' + round2(opacity) + '"') +
    (transform ? ' transform="' + transform + '"' : '') + '/>';
}
function rect(x, y, w, h, fill, stroke, strokeWidth, opacity, rx) {
  return '<rect x="' + round2(x) + '" y="' + round2(y) + '" width="' + round2(w) + '" height="' + round2(h) +
    '" rx="' + round2(rx || 0) + '" fill="' + (fill || 'none') + '"' +
    (stroke ? ' stroke="' + stroke + '" stroke-width="' + (strokeWidth || 1) + '"' : '') +
    (opacity == null ? '' : ' opacity="' + round2(opacity) + '"') + '/>';
}
// A restrained halo: one soft wide stroke under a precise core line.
function litPath(d, color, width, opacity) {
  const o = opacity == null ? 0.9 : opacity;
  return shape(d, 'none', color, round2(width * 2.6), round2(o * 0.14)) +
    shape(d, 'none', color, width, o);
}
function waveformPath(x0, x1, midY, amplitude, cycles, phase, shapeKind) {
  const points = [];
  const steps = 56;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = phase + t * cycles * Math.PI * 2;
    let wave = Math.sin(angle);
    if (shapeKind === 'spike') wave = Math.pow(Math.abs(wave), 0.4) * Math.sign(wave || 1);
    if (shapeKind === 'square') wave = wave >= 0 ? 0.8 : -0.8;
    const envelope = Math.sin(t * Math.PI);
    points.push(round2(x0 + (x1 - x0) * t) + ',' + round2(midY - wave * amplitude * (0.35 + 0.65 * envelope)));
  }
  return 'M' + points.join(' L');
}

// Material gradients shared by every scene. uid keeps defs unique per drawing.
function sceneDefs(uid, accent, accent2) {
  return '<defs>' +
    '<linearGradient id="' + uid + 'sky" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#101527"/><stop offset="0.52" stop-color="#0a0d18"/>' +
    '<stop offset="1" stop-color="#05060b"/></linearGradient>' +
    '<linearGradient id="' + uid + 'metal" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#4b5869"/><stop offset="0.38" stop-color="#252d3b"/>' +
    '<stop offset="0.72" stop-color="#121722"/><stop offset="1" stop-color="#05070c"/></linearGradient>' +
    '<linearGradient id="' + uid + 'metalV" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#3d4a5c"/><stop offset="0.5" stop-color="#1a2130"/>' +
    '<stop offset="1" stop-color="#070a11"/></linearGradient>' +
    '<linearGradient id="' + uid + 'flesh" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#5d3747"/><stop offset="0.45" stop-color="#33202c"/>' +
    '<stop offset="1" stop-color="#120a10"/></linearGradient>' +
    '<linearGradient id="' + uid + 'bone" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#ddd2b6"/><stop offset="0.55" stop-color="#a99a7c"/>' +
    '<stop offset="1" stop-color="#5f5540"/></linearGradient>' +
    '<linearGradient id="' + uid + 'brass" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#c9a45c"/><stop offset="0.5" stop-color="#7d6234"/>' +
    '<stop offset="1" stop-color="#3a2d16"/></linearGradient>' +
    '<linearGradient id="' + uid + 'cloak" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#1d2436"/><stop offset="0.6" stop-color="#0d111e"/>' +
    '<stop offset="1" stop-color="#04050a"/></linearGradient>' +
    '<radialGradient id="' + uid + 'core" cx="0.5" cy="0.5" r="0.5">' +
    '<stop offset="0" stop-color="#ffffff" stop-opacity="0.95"/>' +
    '<stop offset="0.28" stop-color="' + accent + '" stop-opacity="0.85"/>' +
    '<stop offset="1" stop-color="' + accent + '" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="' + uid + 'halo" cx="0.5" cy="0.44" r="0.75">' +
    '<stop offset="0" stop-color="' + accent + '" stop-opacity="0.16"/>' +
    '<stop offset="0.6" stop-color="' + accent2 + '" stop-opacity="0.05"/>' +
    '<stop offset="1" stop-color="#000000" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="' + uid + 'vig" cx="0.5" cy="0.46" r="0.88">' +
    '<stop offset="0.58" stop-color="#000000" stop-opacity="0"/>' +
    '<stop offset="1" stop-color="#000000" stop-opacity="0.62"/></radialGradient>' +
    '<linearGradient id="' + uid + 'fog" x1="0" y1="0" x2="1" y2="0">' +
    '<stop offset="0" stop-color="' + FOG + '" stop-opacity="0"/>' +
    '<stop offset="0.5" stop-color="' + FOG + '" stop-opacity="0.16"/>' +
    '<stop offset="1" stop-color="' + FOG + '" stop-opacity="0"/></linearGradient>' +
    '</defs>';
}
function metal(uid) { return 'url(#' + uid + 'metal)'; }
function metalV(uid) { return 'url(#' + uid + 'metalV)'; }
function flesh(uid) { return 'url(#' + uid + 'flesh)'; }
function bone(uid) { return 'url(#' + uid + 'bone)'; }
function brass(uid) { return 'url(#' + uid + 'brass)'; }
function cloak(uid) { return 'url(#' + uid + 'cloak)'; }

// ---------- environment: layered architecture, fog, rubble ----------
// mood: station (abandoned facility) | ruin (broken complex) | cathedral
//       (ancient transmission hall) | void (silence dimension) | field (wastes)
function architecturalBackdrop(rng, uid, W, H, accent, mood) {
  let out = rect(0, 0, W, H, 'url(#' + uid + 'sky)');
  out += rect(0, 0, W, H, 'url(#' + uid + 'halo)');
  const horizon = H * 0.86;
  // Distant silhouettes.
  if (mood === 'void') {
    out += circle(W * 0.72, H * 0.3, H * 0.2, '#000000', accent, 1, 0.5);
    out += circle(W * 0.72, H * 0.3, H * 0.26, 'none', accent, 0.8, 0.18);
    for (let i = 0; i < 12; i++) {
      out += circle(rng() * W, rng() * H * 0.7, rngRange(rng, 0.5, 1.2), '#cdd8ea', null, 0, rngRange(rng, 0.15, 0.55));
    }
    // Inverted broken towers hanging from the top.
    for (const fx of [0.12, 0.3, 0.9]) {
      const tx = W * fx; const th = H * rngRange(rng, 0.3, 0.48);
      out += shape('M' + round2(tx - 7) + ',0 L' + round2(tx - 2) + ',' + round2(th) +
        ' L' + round2(tx + 2) + ',' + round2(th) + ' L' + round2(tx + 7) + ',0 Z', '#0a0d18', null, 0, 0.92);
      out += circle(tx, th + 3, 1.8, accent, null, 0, 0.55);
    }
  } else if (mood === 'cathedral') {
    // Tall arched windows with cold light, columns receding.
    for (let i = 0; i < 4; i++) {
      const wx = W * (0.08 + i * 0.24); const ww = W * 0.13; const wh = H * 0.62;
      out += shape('M' + round2(wx) + ',' + round2(horizon) + ' L' + round2(wx) + ',' + round2(H * 0.3) +
        ' Q' + round2(wx + ww / 2) + ',' + round2(H * 0.05) + ' ' + round2(wx + ww) + ',' + round2(H * 0.3) +
        ' L' + round2(wx + ww) + ',' + round2(horizon) + ' Z', accent, null, 0, 0.07);
      out += shape('M' + round2(wx + ww / 2) + ',' + round2(H * 0.16) + ' L' + round2(wx + ww / 2) + ',' +
        round2(horizon) + ' M' + round2(wx) + ',' + round2(H * 0.44) + ' L' + round2(wx + ww) + ',' +
        round2(H * 0.44), '#0a0d18', '#0a0d18', 2.4, 0.8);
      void wh;
    }
    for (const fx of [0.02, 0.97]) {
      out += rect(W * fx - 5, 0, 11, horizon, '#080b14', null, 0, 0.95);
      out += rect(W * fx - 8, H * 0.12, 17, 6, '#0d1120', null, 0, 0.95);
    }
  } else if (mood === 'station') {
    // Wall panels, a cracked observation window, dead monitor bank.
    for (let i = 0; i < 5; i++) {
      out += rect(W * (0.03 + i * 0.2), H * 0.06, W * 0.16, H * 0.5, '#0c101d', '#1c2438', 0.8, 0.85, 2);
    }
    out += rect(W * 0.36, H * 0.1, W * 0.28, H * 0.34, accent, null, 0, 0.06, 3);
    out += shape('M' + round2(W * 0.4) + ',' + round2(H * 0.12) + ' L' + round2(W * 0.52) + ',' + round2(H * 0.3) +
      ' L' + round2(W * 0.46) + ',' + round2(H * 0.42) + ' M' + round2(W * 0.52) + ',' + round2(H * 0.3) +
      ' L' + round2(W * 0.62) + ',' + round2(H * 0.38), 'none', '#8fa5bd', 0.8, 0.4);
    for (let i = 0; i < 3; i++) {
      const mx = W * (0.06 + i * 0.13);
      out += rect(mx, H * 0.62, W * 0.1, H * 0.13, '#05070d', '#232c42', 1, 0.95, 2);
      if (i === 1) out += shape(waveformPath(mx + 3, mx + W * 0.1 - 3, H * 0.685, 3, 2.4, 1, 'sine'), 'none', accent, 1, 0.5);
    }
    // Hanging cables from the ceiling.
    for (let i = 0; i < 4; i++) {
      const cx0 = W * rngRange(rng, 0.05, 0.95);
      out += shape('M' + round2(cx0) + ',0 Q' + round2(cx0 + rngRange(rng, -14, 14)) + ',' +
        round2(H * rngRange(rng, 0.2, 0.4)) + ' ' + round2(cx0 + rngRange(rng, -20, 20)) + ',' +
        round2(H * rngRange(rng, 0.34, 0.55)), 'none', '#05070d', 2.4, 0.9);
    }
  } else {
    // ruin / field: broken towers, dish silhouette, collapsed slabs.
    const towers = [[0.1, 0.62], [0.24, 0.4], [0.82, 0.7], [0.93, 0.46]];
    for (const [fx, fh] of towers) {
      const tx = W * fx; const th = H * fh; const topY = horizon - th;
      out += shape('M' + round2(tx - th * 0.13) + ',' + round2(horizon) + ' L' + round2(tx - 2.4) + ',' +
        round2(topY) + ' L' + round2(tx + 2.4) + ',' + round2(topY) + ' L' + round2(tx + th * 0.13) + ',' +
        round2(horizon) + ' Z', '#090c16', null, 0, 0.94);
      for (let i = 1; i < 4; i++) {
        const yy = horizon - th * (i / 4); const hw = th * 0.13 * (1 - i / 4) + 2;
        out += shape('M' + round2(tx - hw) + ',' + round2(yy) + ' L' + round2(tx + hw) + ',' + round2(yy - th * 0.2) +
          ' M' + round2(tx + hw) + ',' + round2(yy) + ' L' + round2(tx - hw) + ',' + round2(yy - th * 0.2),
          'none', '#141b2e', 1, 0.8);
      }
      out += circle(tx, topY - 4, 1.7, CRIMSON, null, 0, 0.6);
    }
    out += ellipse(W * 0.66, H * 0.34, W * 0.09, H * 0.11, '#090c16', '#1a2238', 1, 0.9,
      'rotate(-24 ' + round2(W * 0.66) + ' ' + round2(H * 0.34) + ')');
    for (let i = 0; i < 9; i++) {
      out += circle(rng() * W, rng() * H * 0.55, rngRange(rng, 0.4, 1), '#cdd8ea', null, 0, rngRange(rng, 0.1, 0.4));
    }
  }
  // Cold light shaft from upper left.
  out += shape('M' + round2(W * 0.06) + ',0 L' + round2(W * 0.34) + ',0 L' + round2(W * 0.62) + ',' +
    round2(H) + ' L' + round2(W * 0.2) + ',' + round2(H) + ' Z', '#bcd4ea', null, 0, 0.065);
  // Ground plane + rubble.
  out += rect(0, horizon, W, H - horizon, '#05060b', null, 0, 0.92);
  out += shape('M0,' + round2(horizon) + ' L' + W + ',' + round2(horizon), 'none', accent, 0.8, 0.22);
  for (let i = 0; i < 5; i++) {
    const rx = rng() * W; const rw = rngRange(rng, 6, 22);
    out += shape('M' + round2(rx) + ',' + round2(horizon + rngRange(rng, 2, H - horizon - 2)) +
      ' l' + round2(rw * 0.4) + ',' + round2(-rngRange(rng, 2, 6)) + ' l' + round2(rw * 0.6) + ',2 l' +
      round2(-rw * 0.3) + ',3 Z', '#0d1120', null, 0, 0.9);
  }
  // Fog banks.
  out += ellipse(W * 0.3, horizon - 4, W * 0.42, H * 0.07, 'url(#' + uid + 'fog)');
  out += ellipse(W * 0.78, H * 0.62, W * 0.36, H * 0.06, 'url(#' + uid + 'fog)', null, 0, 0.8);
  // Sparse dust.
  for (let i = 0; i < 6; i++) {
    out += circle(rng() * W, rng() * H, rngRange(rng, 0.4, 1), '#d7e2f0', null, 0, rngRange(rng, 0.08, 0.3));
  }
  return out;
}
function foregroundFog(uid, W, H) {
  return ellipse(W * 0.5, H * 0.97, W * 0.62, H * 0.1, 'url(#' + uid + 'fog)', null, 0, 0.9) +
    rect(0, 0, W, H, 'url(#' + uid + 'vig)');
}
// Combat presence: NO full-frame backdrop. Only a soft radial fog bloom,
// a pooled ground shadow and drifting dust, so the silhouette stands in the
// combat environment itself instead of inside an illustrated rectangle.
function presenceBackdrop(rng, uid, W, H, accent, groundY, spread) {
  const cx = W / 2;
  let out = ellipse(cx, H * 0.44, W * 0.58, H * 0.56, 'url(#' + uid + 'halo)', null, 0, 0.55);
  // Pooled shadow + faint reflected rim on the ground plane.
  out += ellipse(cx, groundY + 8, (spread || 78), 13, '#000000', null, 0, 0.55);
  out += ellipse(cx, groundY + 7, (spread || 78) * 0.62, 8, '#000000', null, 0, 0.5);
  // Low fog banks hugging the feet, wider than the figure.
  out += ellipse(cx - W * 0.22, groundY - 2, W * 0.4, H * 0.055, 'url(#' + uid + 'fog)', null, 0, 0.4);
  out += ellipse(cx + W * 0.26, groundY + 4, W * 0.38, H * 0.05, 'url(#' + uid + 'fog)', null, 0, 0.32);
  for (let i = 0; i < 7; i++) {
    out += circle(rng() * W, rng() * H * 0.8, rngRange(rng, 0.4, 1.1), '#d7e2f0', null, 0, rngRange(rng, 0.06, 0.22));
  }
  return out;
}
function presenceForeground(uid, W, H, groundY) {
  // Fog only across the feet — never a vignette rectangle.
  return ellipse(W * 0.42, groundY + 6, W * 0.5, H * 0.06, 'url(#' + uid + 'fog)', null, 0, 0.45) +
    ellipse(W * 0.72, groundY + 10, W * 0.36, H * 0.045, 'url(#' + uid + 'fog)', null, 0, 0.35);
}

// ---------- shared creature / machine primitives ----------
// Organic eye: bone sclera, veined iris, wet highlight. Never a cartoon almond.
function organicEye(cx, cy, w, irisColor, rng, vertical) {
  const h = w * (vertical ? 0.72 : 0.52);
  let out = shape('M' + round2(cx - w / 2) + ',' + round2(cy) +
    ' Q' + round2(cx) + ',' + round2(cy - h * 1.5) + ' ' + round2(cx + w / 2) + ',' + round2(cy) +
    ' Q' + round2(cx) + ',' + round2(cy + h * 1.5) + ' ' + round2(cx - w / 2) + ',' + round2(cy) + ' Z',
    '#b3a487', '#0a0a10', 1.1, 0.96);
  // Veins crawling in from the corners.
  for (let i = 0; i < 2; i++) {
    const side = i % 2 ? 1 : -1;
    const vy = cy + rngRange(rng, -h * 0.5, h * 0.5);
    out += shape('M' + round2(cx + side * w * 0.48) + ',' + round2(vy) + ' Q' +
      round2(cx + side * w * 0.3) + ',' + round2(vy + rngRange(rng, -3, 3)) + ' ' +
      round2(cx + side * w * 0.18) + ',' + round2(cy + rngRange(rng, -2, 2)),
      'none', BLOOD, 0.7, 0.55);
  }
  const irisR = w * 0.21;
  out += circle(cx, cy, irisR, irisColor, '#05060a', 1, 0.95);
  out += circle(cx, cy, irisR * 0.62, '#1a0d12', null, 0, 0.9);
  if (vertical) {
    out += ellipse(cx, cy, irisR * 0.22, irisR * 0.78, '#000000');
  } else {
    out += circle(cx, cy, irisR * 0.34, '#000000');
  }
  out += circle(cx + irisR * 0.34, cy - irisR * 0.4, Math.max(0.7, irisR * 0.16), '#ffffff', null, 0, 0.85);
  // Heavy upper lid shadow.
  out += shape('M' + round2(cx - w / 2) + ',' + round2(cy) + ' Q' + round2(cx) + ',' +
    round2(cy - h * 1.5) + ' ' + round2(cx + w / 2) + ',' + round2(cy) + ' Q' + round2(cx) + ',' +
    round2(cy - h * 0.72) + ' ' + round2(cx - w / 2) + ',' + round2(cy) + ' Z', '#0a0c14', null, 0, 0.55);
  return out;
}
// Small sensor eye on a stalk / embedded in flesh or plate.
function sensorEye(cx, cy, r, color) {
  return circle(cx, cy, r, '#0a0c12', STEEL, 0.9, 0.95) +
    circle(cx, cy, r * 0.55, color, null, 0, 0.9) +
    circle(cx + r * 0.2, cy - r * 0.24, Math.max(0.5, r * 0.16), '#ffffff', null, 0, 0.8);
}
// Tapering biomechanical limb / tentacle with segment rings and rim light.
function taperedLimb(x0, y0, x1, y1, bend, width, uid, rimColor, rng) {
  const mx = (x0 + x1) / 2 + bend;
  const my = (y0 + y1) / 2 + rngRange(rng, -8, 8);
  const dx = x1 - x0; const dy = y1 - y0;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len; const ny = dx / len;
  const w0 = width / 2; const w1 = Math.max(1.2, width * 0.16);
  const d = 'M' + round2(x0 + nx * w0) + ',' + round2(y0 + ny * w0) +
    ' Q' + round2(mx + nx * w0 * 0.7) + ',' + round2(my + ny * w0 * 0.7) + ' ' +
    round2(x1 + nx * w1) + ',' + round2(y1 + ny * w1) +
    ' L' + round2(x1 - nx * w1) + ',' + round2(y1 - ny * w1) +
    ' Q' + round2(mx - nx * w0 * 0.7) + ',' + round2(my - ny * w0 * 0.7) + ' ' +
    round2(x0 - nx * w0) + ',' + round2(y0 - ny * w0) + ' Z';
  let out = shape(d, flesh(uid), '#05060a', 1, 0.98);
  // Segment rings along the limb.
  for (let i = 1; i <= 2; i++) {
    const t = i / 3;
    const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1;
    const py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1;
    const ww = w0 + (w1 - w0) * t;
    out += shape('M' + round2(px + nx * ww) + ',' + round2(py + ny * ww) + ' Q' + round2(px) + ',' +
      round2(py + 2) + ' ' + round2(px - nx * ww) + ',' + round2(py - ny * ww),
      'none', '#0d0a10', 1, 0.6);
  }
  out += shape('M' + round2(x0 + nx * w0 * 0.92) + ',' + round2(y0 + ny * w0 * 0.92) +
    ' Q' + round2(mx + nx * w0 * 0.62) + ',' + round2(my + ny * w0 * 0.62) + ' ' +
    round2(x1) + ',' + round2(y1), 'none', rimColor, 1.1, 0.4);
  return out;
}
// Heavy cable: dark core, thin rim, occasional connector block.
function heavyCable(points, width, rimColor) {
  let d = 'M' + round2(points[0][0]) + ',' + round2(points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const p = points[i]; const prev = points[i - 1];
    d += ' Q' + round2((prev[0] + p[0]) / 2) + ',' + round2((prev[1] + p[1]) / 2 + 7) + ' ' +
      round2(p[0]) + ',' + round2(p[1]);
  }
  return shape(d, 'none', '#07090f', width, 0.95) +
    shape(d, 'none', rimColor, Math.max(0.8, width * 0.22), 0.35);
}
// Riveted armour plate from polygon points.
function armourPlate(points, uid, rimColor, rng) {
  const d = 'M' + points.map((p) => round2(p[0]) + ',' + round2(p[1])).join(' L') + ' Z';
  let out = shape(d, metal(uid), '#05070c', 1.1, 0.98);
  // Top-left rim light along the first two edges.
  out += shape('M' + round2(points[0][0]) + ',' + round2(points[0][1]) + ' L' +
    round2(points[1][0]) + ',' + round2(points[1][1]), 'none', rimColor, 1.2, 0.45);
  const cxp = points.reduce((s, p) => s + p[0], 0) / points.length;
  const cyp = points.reduce((s, p) => s + p[1], 0) / points.length;
  const plateSpan = Math.max(...points.map((p) => p[0])) - Math.min(...points.map((p) => p[0])) +
    Math.max(...points.map((p) => p[1])) - Math.min(...points.map((p) => p[1]));
  if (plateSpan > 44) {
    for (const p of points) {
      out += circle(p[0] + (cxp - p[0]) * 0.14, p[1] + (cyp - p[1]) * 0.14, 1.3, '#0a0e16', STEEL, 0.6, 0.9);
    }
  }
  if (rng && rng() < 0.8) {
    // Scratch / crack across the plate.
    const sx = cxp + rngRange(rng, -8, 4); const sy = cyp + rngRange(rng, -6, 2);
    out += shape('M' + round2(sx) + ',' + round2(sy) + ' l' + round2(rngRange(rng, 5, 12)) + ',' +
      round2(rngRange(rng, 3, 8)) + ' l' + round2(rngRange(rng, -4, 2)) + ',' + round2(rngRange(rng, 4, 8)),
      'none', '#05070c', 0.9, 0.65);
  }
  return out;
}
function boneSpike(x, y, length, angle, width, uid) {
  const tipX = x + Math.cos(angle) * length;
  const tipY = y + Math.sin(angle) * length;
  const nx = Math.cos(angle + Math.PI / 2) * width / 2;
  const ny = Math.sin(angle + Math.PI / 2) * width / 2;
  return shape('M' + round2(x + nx) + ',' + round2(y + ny) + ' Q' +
    round2(x + Math.cos(angle) * length * 0.55 + nx * 0.4) + ',' +
    round2(y + Math.sin(angle) * length * 0.55 + ny * 0.4) + ' ' + round2(tipX) + ',' + round2(tipY) +
    ' Q' + round2(x + Math.cos(angle) * length * 0.5 - nx * 0.5) + ',' +
    round2(y + Math.sin(angle) * length * 0.5 - ny * 0.5) + ' ' +
    round2(x - nx) + ',' + round2(y - ny) + ' Z', bone(uid), '#14100a', 0.8, 0.97);
}
// Speaker cone set into flesh or steel: surround, dust cap, radial ribs.
function speakerCone(cx, cy, r, uid, accent) {
  let out = circle(cx, cy, r, '#0a0d15', STEEL, 1.2, 0.98);
  out += circle(cx, cy, r * 0.82, metalV(uid), '#05070c', 1, 0.98);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    out += shape('M' + round2(cx + Math.cos(a) * r * 0.3) + ',' + round2(cy + Math.sin(a) * r * 0.3) +
      ' L' + round2(cx + Math.cos(a) * r * 0.8) + ',' + round2(cy + Math.sin(a) * r * 0.8),
      'none', '#05070c', 1, 0.55);
  }
  out += circle(cx, cy, r * 0.34, '#121826', accent, 1, 0.95);
  out += circle(cx, cy, r * 0.13, accent, null, 0, 0.75);
  if (r > 15) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      out += circle(cx + Math.cos(a) * r * 0.93, cy + Math.sin(a) * r * 0.93, 1.1, '#0a0e16', STEEL, 0.5, 0.9);
    }
  }
  return out;
}
// Brass instrument dial with tick ring and needle.
function instrumentDial(cx, cy, r, accent, needleAngle) {
  let out = circle(cx, cy, r, '#0b0e16', BRASS, 1.4, 0.98);
  out += circle(cx, cy, r * 0.8, 'none', '#3d465c', 0.8, 0.8);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const major = i % 5 === 0;
    out += shape('M' + round2(cx + Math.cos(a) * r * (major ? 0.66 : 0.74)) + ',' +
      round2(cy + Math.sin(a) * r * (major ? 0.66 : 0.74)) + ' L' +
      round2(cx + Math.cos(a) * r * 0.86) + ',' + round2(cy + Math.sin(a) * r * 0.86),
      'none', major ? BONE : STEEL, major ? 1.3 : 0.8, 0.85);
  }
  out += shape('M' + round2(cx) + ',' + round2(cy) + ' L' +
    round2(cx + Math.cos(needleAngle) * r * 0.66) + ',' + round2(cy + Math.sin(needleAngle) * r * 0.66),
    'none', accent, 1.6, 0.95);
  out += circle(cx, cy, Math.max(1.4, r * 0.11), BRASS, '#14100a', 0.7);
  return out;
}
// Detailed transmission tower (lattice, dishes, beacon) as silhouette + rim.
function transmissionTower(cx, baseY, height, uid, accent, rng, broken) {
  const topY = baseY - height;
  const baseHalf = height * 0.17;
  const topHalf = height * 0.035;
  let out = '';
  out += shape('M' + round2(cx - baseHalf) + ',' + round2(baseY) + ' L' + round2(cx - topHalf) + ',' +
    round2(topY) + ' L' + round2(cx + topHalf) + ',' + round2(topY) + ' L' + round2(cx + baseHalf) + ',' +
    round2(baseY) + ' Z', '#0a0e18', null, 0, 0.55);
  const levels = 6;
  for (let i = 0; i < levels; i++) {
    const t0 = i / levels; const t1 = (i + 1) / levels;
    const y0 = baseY - height * t0; const y1 = baseY - height * t1;
    const h0 = baseHalf + (topHalf - baseHalf) * t0;
    const h1 = baseHalf + (topHalf - baseHalf) * t1;
    out += shape('M' + round2(cx - h0) + ',' + round2(y0) + ' L' + round2(cx + h1) + ',' + round2(y1) +
      ' M' + round2(cx + h0) + ',' + round2(y0) + ' L' + round2(cx - h1) + ',' + round2(y1) +
      ' M' + round2(cx - h1) + ',' + round2(y1) + ' L' + round2(cx + h1) + ',' + round2(y1),
      'none', '#2a3448', 1.1, 0.9);
  }
  out += shape('M' + round2(cx - baseHalf) + ',' + round2(baseY) + ' L' + round2(cx - topHalf) + ',' +
    round2(topY), 'none', accent, 1.2, 0.4);
  out += shape('M' + round2(cx + baseHalf) + ',' + round2(baseY) + ' L' + round2(cx + topHalf) + ',' +
    round2(topY), 'none', '#05070c', 2.2, 0.9);
  const mastTop = topY - height * (broken ? 0.05 : 0.15);
  out += shape('M' + round2(cx) + ',' + round2(topY) + ' L' + round2(cx + (broken ? height * 0.05 : 0)) + ',' +
    round2(mastTop), 'none', '#39465e', 2, 0.95);
  const armY = topY + height * 0.08;
  out += shape('M' + round2(cx - height * 0.15) + ',' + round2(armY) + ' L' +
    round2(cx + height * 0.15) + ',' + round2(armY), 'none', '#39465e', 1.6, 0.9);
  out += ellipse(cx + height * 0.13, topY + height * 0.2, height * 0.09, height * 0.07,
    metal(uid), '#05070c', 1, 0.95, 'rotate(-28 ' + round2(cx + height * 0.13) + ' ' + round2(topY + height * 0.2) + ')');
  out += circle(cx + (broken ? height * 0.05 : 0), mastTop - 2, 2.4, CRIMSON, null, 0, 0.85);
  out += circle(cx + (broken ? height * 0.05 : 0), mastTop - 2, 6, 'none', CRIMSON, 0.9, 0.3);
  if (rng) {
    out += heavyCable([[cx - height * 0.15, armY], [cx - height * 0.3, baseY - height * 0.4],
      [cx - height * 0.24, baseY]], 2.4, accent);
  }
  return out;
}
function crackLines(cx, cy, radius, color, rng, count) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    let x = cx + Math.cos(a) * radius * 0.25;
    let y = cy + Math.sin(a) * radius * 0.25;
    let d = 'M' + round2(x) + ',' + round2(y);
    const segs = rngInt(rng, 2, 4);
    for (let s = 0; s < segs; s++) {
      x += Math.cos(a + rngRange(rng, -0.5, 0.5)) * radius * rngRange(rng, 0.18, 0.34);
      y += Math.sin(a + rngRange(rng, -0.5, 0.5)) * radius * rngRange(rng, 0.18, 0.34);
      d += ' L' + round2(x) + ',' + round2(y);
    }
    out += shape(d, 'none', color, 1, 0.6);
  }
  return out;
}
function debrisField(cx, cy, spreadX, spreadY, count, rng, color) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = cx + rngRange(rng, -spreadX, spreadX);
    const y = cy + rngRange(rng, -spreadY, spreadY);
    const s = rngRange(rng, 1.6, 5);
    out += shape('M' + round2(x) + ',' + round2(y) + ' l' + round2(s) + ',' + round2(s * 0.4) +
      ' l' + round2(-s * 0.5) + ',' + round2(s * 0.8) + ' l' + round2(-s * 0.7) + ',' + round2(-s * 0.5) + ' Z',
      color || '#141b2c', null, 0, rngRange(rng, 0.6, 0.95));
  }
  return out;
}

// ---------- the Signal Operator ----------
// A mysterious human in dark tactical armour: sealed receiver helmet with a
// narrow dark visor, respirator grille, antennae, chest rig, backpack receiver
// with dials and cables, tattered cloak. No face, no mascot proportions.
// opts: {ghost, flip, kneel, raiseArm, holdDevice, bandAccent}
function operatorFigure(cx, baseY, height, uid, accent, rng, opts) {
  const o = opts || {};
  const flip = o.flip ? -1 : 1;
  const ghost = Boolean(o.ghost);
  const ink = ghost ? accent : '#04050a';
  const bodyFill = ghost ? '#6f9db3' : metal(uid);
  const cloakFill = ghost ? '#527e96' : cloak(uid);
  const op = ghost ? 0.42 : 1;
  const topY = baseY - height;
  const headR = height * 0.08;
  const headY = topY + headR * 1.15;
  const shoulderY = topY + height * 0.235;
  const hipY = baseY - height * 0.475;
  const halfShoulder = height * 0.163;
  let out = '<g opacity="' + op + '">';
  // Tattered cloak behind the body, torn hem.
  let cloakD = 'M' + round2(cx - halfShoulder * 0.9) + ',' + round2(shoulderY - height * 0.04) +
    ' Q' + round2(cx - halfShoulder * 1.85) + ',' + round2(baseY - height * 0.4) + ' ' +
    round2(cx - halfShoulder * 1.55) + ',' + round2(baseY - height * 0.03);
  const tears = 5;
  for (let i = 0; i <= tears; i++) {
    const tx = cx - halfShoulder * 1.55 + (i / tears) * halfShoulder * 2.6;
    cloakD += ' L' + round2(tx) + ',' + round2(baseY - (i % 2 ? height * 0.09 : height * 0.015));
  }
  cloakD += ' Q' + round2(cx + halfShoulder * 1.12) + ',' + round2(baseY - height * 0.42) + ' ' +
    round2(cx + halfShoulder * 0.9) + ',' + round2(shoulderY - height * 0.04) +
    ' Q' + round2(cx) + ',' + round2(shoulderY - height * 0.13) + ' ' +
    round2(cx - halfShoulder * 0.9) + ',' + round2(shoulderY - height * 0.04) + ' Z';
  out += shape(cloakD, cloakFill, ink, 1.2, 0.98);
  out += shape('M' + round2(cx - halfShoulder * 0.9) + ',' + round2(shoulderY) +
    ' Q' + round2(cx - halfShoulder * 1.66) + ',' + round2(baseY - height * 0.4) + ' ' +
    round2(cx - halfShoulder * 1.46) + ',' + round2(baseY - height * 0.05),
    'none', accent, 1.2, ghost ? 0.8 : 0.35);
  // Backpack receiver: tall armoured box rising behind one shoulder.
  const packX = cx + flip * halfShoulder * 1.04;
  const packW = height * 0.126;
  const packTop = shoulderY - height * 0.145;
  const packH = height * 0.37;
  out += rect(packX - packW / 2, packTop, packW, packH, bodyFill, ink, 1.2, 0.98, 3);
  out += rect(packX - packW / 2 + 3, packTop + 4, packW - 6, packH * 0.34, ghost ? accent : '#0a0e18', ink, 0.8, 0.95, 2);
  out += instrumentDial(packX, packTop + packH * 0.2, packW * 0.3, accent, -0.8);
  for (let i = 0; i < 3; i++) {
    out += circle(packX - packW * 0.28 + i * packW * 0.28, packTop + packH * 0.52, 1.7,
      i === 1 ? accent : '#2c3648', null, 0, 0.95);
  }
  for (let i = 0; i < 4; i++) {
    out += rect(packX - packW * 0.34, packTop + packH * (0.62 + i * 0.09), packW * 0.68, 2.2,
      '#05070c', null, 0, 0.8, 1);
  }
  // Two antennae from the pack, one bent.
  out += shape('M' + round2(packX - packW * 0.3) + ',' + round2(packTop) + ' L' +
    round2(packX - packW * 0.55) + ',' + round2(packTop - height * 0.125), 'none', STEEL, 1.8, 0.95);
  out += circle(packX - packW * 0.55, packTop - height * 0.125 - 2, 2.2, accent, null, 0, 0.9);
  out += shape('M' + round2(packX + packW * 0.28) + ',' + round2(packTop) + ' L' +
    round2(packX + packW * 0.5) + ',' + round2(packTop - height * 0.085) + ' L' +
    round2(packX + packW * 0.82) + ',' + round2(packTop - height * 0.062), 'none', STEEL, 1.6, 0.9);
  out += circle(packX + packW * 0.84, packTop - height * 0.062, 1.8, CRIMSON, null, 0, 0.8);
  // Legs: armoured, planted stance (or kneeling).
  if (o.kneel) {
    out += armourPlate([[cx - halfShoulder * 0.62, hipY], [cx - halfShoulder * 0.1, hipY],
      [cx - halfShoulder * 0.16, baseY - height * 0.2], [cx - halfShoulder * 0.78, baseY - height * 0.16],
      [cx - halfShoulder * 0.8, baseY]], uid, accent, rng);
    out += armourPlate([[cx + halfShoulder * 0.12, hipY], [cx + halfShoulder * 0.66, hipY],
      [cx + halfShoulder * 0.92, baseY - height * 0.24], [cx + halfShoulder * 0.55, baseY - height * 0.05],
      [cx + halfShoulder * 0.5, baseY], [cx + halfShoulder * 0.16, baseY]], uid, accent, rng);
  } else {
    for (const side of [-1, 1]) {
      const hipX = cx + side * halfShoulder * 0.42;
      const kneeX = cx + side * halfShoulder * 0.58;
      const footX = cx + side * halfShoulder * 0.72;
      out += armourPlate([[hipX - height * 0.04, hipY], [hipX + height * 0.04, hipY],
        [kneeX + height * 0.033, baseY - height * 0.235], [kneeX - height * 0.037, baseY - height * 0.235]], uid, accent, rng);
      out += armourPlate([[kneeX - height * 0.033, baseY - height * 0.235], [kneeX + height * 0.033, baseY - height * 0.235],
        [footX + height * 0.03, baseY - height * 0.03], [footX - height * 0.034, baseY - height * 0.03]], uid, accent, rng);
      out += circle(kneeX, baseY - height * 0.235, height * 0.027, ghost ? accent : '#141b29', ink, 1, 0.98);
      out += shape('M' + round2(footX - height * 0.06) + ',' + round2(baseY) + ' L' +
        round2(footX + height * 0.085) + ',' + round2(baseY) + ' L' + round2(footX + height * 0.05) + ',' +
        round2(baseY - height * 0.035) + ' L' + round2(footX - height * 0.045) + ',' +
        round2(baseY - height * 0.035) + ' Z', ghost ? accent : '#0a0e18', ink, 1, 0.98);
      // Shin indicator strip.
      out += shape('M' + round2(kneeX + side * height * 0.02) + ',' + round2(baseY - height * 0.18) +
        ' L' + round2(footX + side * height * 0.015) + ',' + round2(baseY - height * 0.06),
        'none', accent, 1.4, 0.55);
    }
  }
  // Torso: layered chest plates over a dark undersuit.
  out += shape('M' + round2(cx - halfShoulder * 0.82) + ',' + round2(shoulderY) +
    ' L' + round2(cx + halfShoulder * 0.82) + ',' + round2(shoulderY) +
    ' L' + round2(cx + halfShoulder * 0.6) + ',' + round2(hipY + height * 0.03) +
    ' L' + round2(cx - halfShoulder * 0.6) + ',' + round2(hipY + height * 0.03) + ' Z',
    ghost ? accent : '#10141f', ink, 1.2, 0.98);
  out += armourPlate([[cx - halfShoulder * 0.78, shoulderY + height * 0.02],
    [cx - halfShoulder * 0.06, shoulderY - height * 0.015],
    [cx - halfShoulder * 0.1, shoulderY + height * 0.17],
    [cx - halfShoulder * 0.66, shoulderY + height * 0.2]], uid, accent, rng);
  out += armourPlate([[cx + halfShoulder * 0.78, shoulderY + height * 0.02],
    [cx + halfShoulder * 0.06, shoulderY - height * 0.015],
    [cx + halfShoulder * 0.1, shoulderY + height * 0.17],
    [cx + halfShoulder * 0.66, shoulderY + height * 0.2]], uid, accent, rng);
  out += armourPlate([[cx - halfShoulder * 0.52, shoulderY + height * 0.21],
    [cx + halfShoulder * 0.52, shoulderY + height * 0.21],
    [cx + halfShoulder * 0.44, hipY], [cx - halfShoulder * 0.44, hipY]], uid, accent, rng);
  // Chest receiver core + band indicators (subtle).
  out += circle(cx, shoulderY + height * 0.1, height * 0.045, '#070a12', BRASS, 1.4, 0.98);
  out += circle(cx, shoulderY + height * 0.1, height * 0.026, accent, null, 0, 0.9);
  out += circle(cx, shoulderY + height * 0.1, height * 0.07, 'none', accent, 0.9, 0.3);
  for (let i = 0; i < 3; i++) {
    const bx = cx - height * 0.055 + i * height * 0.055;
    out += rect(bx - 2.4, shoulderY + height * 0.245, 4.8, 2.6,
      i === 1 ? accent : '#2c3648', null, 0, 0.95, 1);
  }
  // Belt with pouches and a hanging cable loop.
  out += rect(cx - halfShoulder * 0.58, hipY - 2, halfShoulder * 1.16, height * 0.045,
    ghost ? accent : '#0a0e18', ink, 1, 0.98, 2);
  for (const side of [-1, 1]) {
    out += rect(cx + side * halfShoulder * 0.44 - height * 0.035, hipY + height * 0.03,
      height * 0.07, height * 0.085, bodyFill, ink, 1, 0.98, 2);
  }
  // Diagonal chest strap, buckle and hip canisters: worn kit, not a shell.
  out += shape('M' + round2(cx - halfShoulder * 0.72) + ',' + round2(shoulderY + height * 0.03) +
    ' L' + round2(cx + halfShoulder * 0.58) + ',' + round2(hipY - height * 0.02) +
    ' L' + round2(cx + halfShoulder * 0.72) + ',' + round2(hipY + height * 0.015) +
    ' L' + round2(cx - halfShoulder * 0.56) + ',' + round2(shoulderY + height * 0.075) + ' Z',
    ghost ? accent : '#0a0d16', ink, 1, 0.92);
  out += rect(cx + halfShoulder * 0.08, shoulderY + height * 0.155, height * 0.045, height * 0.04,
    'none', BRASS, 1.4, 0.95, 1.5);
  for (let i = 0; i < 3; i++) {
    out += rect(cx - halfShoulder * 0.62 + i * height * 0.038, hipY + height * 0.045,
      height * 0.026, height * 0.062, bodyFill, ink, 0.9, 0.98, 2);
    out += circle(cx - halfShoulder * 0.62 + i * height * 0.038 + height * 0.013,
      hipY + height * 0.045, height * 0.011, i === 1 ? accent : STEEL, null, 0, 0.9);
  }
  out += heavyCable([[cx - halfShoulder * 0.3, shoulderY + height * 0.16],
    [cx - halfShoulder * 0.72, hipY - height * 0.05], [cx - halfShoulder * 0.4, hipY + height * 0.02]],
    Math.max(2, height * 0.016), accent);
  // Pauldrons: asymmetric, the pack side heavier.
  for (const side of [-1, 1]) {
    const px = cx + side * halfShoulder * 0.95;
    const pr = height * (side === flip ? 0.068 : 0.056);
    const py = shoulderY + (side === flip ? -height * 0.014 : height * 0.01);
    out += shape('M' + round2(px - pr) + ',' + round2(py + pr * 0.7) +
      ' Q' + round2(px - pr * 0.9) + ',' + round2(py - pr * 0.95) + ' ' + round2(px) + ',' +
      round2(py - pr) + ' Q' + round2(px + pr * 0.95) + ',' + round2(py - pr * 0.9) + ' ' +
      round2(px + pr) + ',' + round2(py + pr * 0.7) + ' Q' + round2(px) + ',' +
      round2(py + pr * 0.25) + ' ' + round2(px - pr) + ',' + round2(py + pr * 0.7) + ' Z',
      bodyFill, ink, 1.2, 0.98);
    out += shape('M' + round2(px - pr * 0.82) + ',' + round2(py + pr * 0.42) + ' Q' + round2(px) + ',' +
      round2(py) + ' ' + round2(px + pr * 0.82) + ',' + round2(py + pr * 0.42),
      'none', accent, 1.2, 0.45);
    out += circle(px + side * pr * 0.45, py - pr * 0.3, 1.7, accent, null, 0, 0.8);
  }
  // Arms: segmented armour; one may raise a tuning rod, one holds a receiver.
  for (const side of [-1, 1]) {
    const shoulderX = cx + side * halfShoulder * 0.98;
    const raised = o.raiseArm && side === flip;
    const elbowX = shoulderX + side * height * (raised ? 0.13 : 0.1);
    const elbowY = shoulderY + height * (raised ? 0.1 : 0.2);
    const handX = elbowX + side * height * (raised ? 0.05 : -0.02) + (o.holdDevice && side === -flip ? -side * height * 0.1 : 0);
    const handY = elbowY + height * (raised ? -0.22 : 0.19) + (o.holdDevice && side === -flip ? -height * 0.06 : 0);
    out += armourPlate([[shoulderX - height * 0.034, shoulderY + height * 0.03],
      [shoulderX + height * 0.034, shoulderY + height * 0.03],
      [elbowX + height * 0.029, elbowY], [elbowX - height * 0.029, elbowY]], uid, accent, rng);
    out += armourPlate([[elbowX - height * 0.029, elbowY], [elbowX + height * 0.029, elbowY],
      [handX + height * 0.025, handY], [handX - height * 0.025, handY]], uid, accent, rng);
    out += circle(elbowX, elbowY, height * 0.03, ghost ? accent : '#141b29', ink, 1, 0.98);
    // Gauntlet with finger segments.
    out += shape('M' + round2(handX - height * 0.04) + ',' + round2(handY) + ' L' +
      round2(handX + height * 0.04) + ',' + round2(handY) + ' L' + round2(handX + height * 0.034) + ',' +
      round2(handY + height * 0.07) + ' L' + round2(handX - height * 0.034) + ',' +
      round2(handY + height * 0.07) + ' Z', ghost ? accent : '#141b29', ink, 1, 0.98);
    for (let f = 0; f < 3; f++) {
      out += shape('M' + round2(handX - height * 0.024 + f * height * 0.024) + ',' +
        round2(handY + height * 0.035) + ' L' + round2(handX - height * 0.024 + f * height * 0.024) + ',' +
        round2(handY + height * 0.068), 'none', ink, 1, 0.7);
    }
    if (raised) {
      // Tuning rod with a forked tip held to the sky.
      out += shape('M' + round2(handX) + ',' + round2(handY + height * 0.04) + ' L' +
        round2(handX + side * height * 0.03) + ',' + round2(handY - height * 0.24),
        'none', STEEL, 2.6, 0.98);
      out += shape('M' + round2(handX + side * height * 0.03) + ',' + round2(handY - height * 0.24) +
        ' L' + round2(handX + side * height * 0.005) + ',' + round2(handY - height * 0.33) +
        ' M' + round2(handX + side * height * 0.03) + ',' + round2(handY - height * 0.24) +
        ' L' + round2(handX + side * height * 0.06) + ',' + round2(handY - height * 0.32),
        'none', BRASS, 2.2, 0.98);
      out += circle(handX + side * height * 0.032, handY - height * 0.27, height * 0.02, accent, null, 0, 0.9);
      out += circle(handX + side * height * 0.032, handY - height * 0.27, height * 0.045, 'none', accent, 1, 0.35);
    }
    if (o.holdDevice && side === -flip) {
      // Handheld receiver with dial, grille and stub antenna.
      const devX = handX - height * 0.055; const devY = handY - height * 0.02;
      out += rect(devX, devY, height * 0.11, height * 0.15, bodyFill, ink, 1.2, 0.98, 3);
      out += instrumentDial(devX + height * 0.055, devY + height * 0.05, height * 0.032, accent, 0.7);
      for (let g = 0; g < 3; g++) {
        out += rect(devX + height * 0.02, devY + height * (0.1 + g * 0.016), height * 0.07, 1.8, '#05070c', null, 0, 0.85, 1);
      }
      out += shape('M' + round2(devX + height * 0.09) + ',' + round2(devY) + ' L' +
        round2(devX + height * 0.13) + ',' + round2(devY - height * 0.09), 'none', STEEL, 1.6, 0.95);
      out += heavyCable([[devX + height * 0.03, devY + height * 0.15],
        [cx + side * halfShoulder * 0.7, hipY], [cx + side * halfShoulder * 0.3, shoulderY + height * 0.18]],
        Math.max(1.8, height * 0.013), accent);
    }
  }
  const hx = cx + flip * height * 0.02;
  // Helmet: sealed dome, narrow dark visor with a single indicator slit,
  // respirator grille, ear receivers, crest antenna. No visible face.
  out += shape('M' + round2(hx - headR * 0.42) + ',' + round2(headY + headR * 0.75) +
    ' L' + round2(hx + headR * 0.42) + ',' + round2(headY + headR * 0.75) +
    ' L' + round2(hx + headR * 0.55) + ',' + round2(shoulderY + height * 0.02) +
    ' L' + round2(hx - headR * 0.55) + ',' + round2(shoulderY + height * 0.02) + ' Z',
    ghost ? accent : '#0d111c', ink, 1, 0.98);
  out += shape('M' + round2(hx - headR) + ',' + round2(headY + headR * 0.55) +
    ' Q' + round2(hx - headR * 1.04) + ',' + round2(headY - headR * 0.95) + ' ' + round2(hx) + ',' +
    round2(headY - headR * 1.12) + ' Q' + round2(hx + headR * 1.04) + ',' + round2(headY - headR * 0.95) + ' ' +
    round2(hx + headR) + ',' + round2(headY + headR * 0.55) +
    ' L' + round2(hx + headR * 0.72) + ',' + round2(headY + headR * 1.18) +
    ' L' + round2(hx - headR * 0.72) + ',' + round2(headY + headR * 1.18) + ' Z',
    bodyFill, ink, 1.3, 0.99);
  // Dome plate seams + rim light.
  out += shape('M' + round2(hx - headR * 0.62) + ',' + round2(headY - headR * 0.78) +
    ' Q' + round2(hx) + ',' + round2(headY - headR * 1.06) + ' ' + round2(hx + headR * 0.62) + ',' +
    round2(headY - headR * 0.78), 'none', ink, 1.1, 0.65);
  out += shape('M' + round2(hx - headR * 0.96) + ',' + round2(headY + headR * 0.3) +
    ' Q' + round2(hx - headR * 1.0) + ',' + round2(headY - headR * 0.8) + ' ' + round2(hx - headR * 0.3) + ',' +
    round2(headY - headR * 1.08), 'none', accent, 1.5, ghost ? 0.9 : 0.5);
  // Visor: deep black band, one thin indicator slit in the band colour.
  out += shape('M' + round2(hx - headR * 0.82) + ',' + round2(headY - headR * 0.18) +
    ' Q' + round2(hx) + ',' + round2(headY - headR * 0.42) + ' ' + round2(hx + headR * 0.82) + ',' +
    round2(headY - headR * 0.18) + ' L' + round2(hx + headR * 0.76) + ',' + round2(headY + headR * 0.34) +
    ' Q' + round2(hx) + ',' + round2(headY + headR * 0.12) + ' ' + round2(hx - headR * 0.76) + ',' +
    round2(headY + headR * 0.34) + ' Z', ghost ? accent : '#02030a', ink, 1, 0.99);
  out += shape('M' + round2(hx - headR * 0.66) + ',' + round2(headY + headR * 0.02) +
    ' Q' + round2(hx - headR * 0.1) + ',' + round2(headY - headR * 0.14) + ' ' + round2(hx + headR * 0.4) + ',' +
    round2(headY + headR * 0.02), 'none', accent, Math.max(1.6, height * 0.011), 0.95);
  out += circle(hx + headR * 0.62, headY + headR * 0.02, 1.7, accent, null, 0, 0.95);
  // Respirator grille + jaw plate.
  out += armourPlate([[hx - headR * 0.52, headY + headR * 0.52], [hx + headR * 0.52, headY + headR * 0.52],
    [hx + headR * 0.4, headY + headR * 1.14], [hx - headR * 0.4, headY + headR * 1.14]], uid, accent, rng);
  for (let g = 0; g < 4; g++) {
    const gx = hx - headR * 0.3 + g * headR * 0.2;
    out += shape('M' + round2(gx) + ',' + round2(headY + headR * 0.64) + ' L' + round2(gx) + ',' +
      round2(headY + headR * 1.02), 'none', '#04050a', 2, 0.85);
  }
  // Ear receiver cups with dials, cable down to the chest.
  for (const side of [-1, 1]) {
    const cupX = hx + side * headR * 1.02;
    out += rect(cupX - headR * 0.22, headY - headR * 0.1, headR * 0.44, headR * 0.78,
      bodyFill, ink, 1.1, 0.98, headR * 0.18);
    out += instrumentDial(cupX, headY + headR * 0.28, headR * 0.17, accent, side * 0.9);
  }
  out += heavyCable([[hx + flip * headR * 1.05, headY + headR * 0.65],
    [hx + flip * halfShoulder * 1.15, shoulderY + height * 0.12],
    [packX, packTop + packH * 0.3]], Math.max(2, height * 0.015), accent);
  // Crest antenna with a small beacon.
  out += shape('M' + round2(hx - headR * 0.34) + ',' + round2(headY - headR * 1.02) + ' L' +
    round2(hx - headR * 0.62) + ',' + round2(headY - headR * 1.95), 'none', STEEL, 1.7, 0.95);
  out += circle(hx - headR * 0.64, headY - headR * 2.0, 2.1, accent, null, 0, 0.9);
  out += circle(hx - headR * 0.64, headY - headR * 2.0, 5.2, 'none', accent, 0.8, 0.3);
  out += '</g>';
  return out;
}

export function operatorArtSvg(activeBand) {
  return rasterSvg('operator.jpg', 240, 260, 'Signal Operator',
    bandColor(activeBand || 'mid'), true, 'Min');
  // eslint-disable-next-line no-unreachable
  const rng = seededRng(hashString('signal-operator'));
  const uid = uidFor('signal-operator', 0);
  const accent = bandColor(activeBand || 'mid');
  const W = 240; const H = 260; const groundY = 250;
  let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Signal Operator" preserveAspectRatio="xMidYMid meet" stroke-linejoin="round" stroke-linecap="round">';
  svg += sceneDefs(uid, accent, VIOLET);
  svg += presenceBackdrop(rng, uid, W, H, accent, groundY, 66);
  // A fallen antenna cable trailing through the fog at the operator's feet.
  svg += heavyCable([[52, groundY + 2], [92, groundY - 4], [128, groundY + 3]], 3, accent);
  svg += shape('M186,' + (groundY + 2) + ' L222,' + (groundY - 18), 'none', '#39465e', 2.2, 0.75);
  svg += shape('M208,' + (groundY - 10) + ' L220,' + (groundY - 24) + ' M208,' + (groundY - 10) +
    ' L226,' + (groundY - 4), 'none', '#39465e', 1.5, 0.7);
  svg += operatorFigure(118, groundY, 232, uid, accent, rng, { holdDevice: true });
  svg += presenceForeground(uid, W, H, groundY);
  svg += '</svg>';
  return svg;
}

// ---------- enemy entities ----------
// Twenty distinct biomechanical / cosmic-horror silhouettes, keyed by enemy id
// (the art field carries the same key). Organic flesh fused with riveted plate,
// sensor eyes, speaker cavities, cables and asymmetric appendages; bosses are
// monumental, THE SILENCE is an ancient cosmic eclipse with ruins at its feet.

// Robed cult-figure body used by priest / choir / mother / announcer variants.
function robedBody(cx, baseY, height, uid, accent, rng, opts) {
  const o = opts || {};
  const topY = baseY - height;
  const halfW = height * (o.wide || 0.3);
  let d = 'M' + round2(cx) + ',' + round2(topY) +
    ' C' + round2(cx + halfW * 0.8) + ',' + round2(topY + height * 0.08) + ' ' +
    round2(cx + halfW) + ',' + round2(baseY - height * 0.42) + ' ' +
    round2(cx + halfW * 1.12) + ',' + round2(baseY);
  const tears = 6;
  for (let i = 0; i <= tears; i++) {
    const tx = cx + halfW * 1.12 - (i / tears) * halfW * 2.24;
    d += ' L' + round2(tx) + ',' + round2(baseY - (i % 2 ? height * 0.05 : 0));
  }
  d += ' C' + round2(cx - halfW) + ',' + round2(baseY - height * 0.42) + ' ' +
    round2(cx - halfW * 0.8) + ',' + round2(topY + height * 0.08) + ' ' + round2(cx) + ',' + round2(topY) + ' Z';
  let out = shape(d, cloak(uid), '#04050a', 1.3, 0.99);
  // Vertical fold shading + one rim-lit edge.
  for (let i = -2; i <= 2; i++) {
    out += shape('M' + round2(cx + i * halfW * 0.34) + ',' + round2(topY + height * 0.3) +
      ' Q' + round2(cx + i * halfW * 0.46) + ',' + round2(baseY - height * 0.3) + ' ' +
      round2(cx + i * halfW * 0.52) + ',' + round2(baseY - 3), 'none', '#05070d', 2.2, 0.55);
  }
  out += shape('M' + round2(cx - halfW * 0.72) + ',' + round2(topY + height * 0.16) +
    ' Q' + round2(cx - halfW * 1.02) + ',' + round2(baseY - height * 0.4) + ' ' +
    round2(cx - halfW * 1.08) + ',' + round2(baseY - 4), 'none', accent, 1.3, 0.27);
  // Flesh seams where the robe splits.
  out += shape('M' + round2(cx) + ',' + round2(topY + height * 0.34) + ' Q' +
    round2(cx + halfW * 0.14) + ',' + round2(baseY - height * 0.3) + ' ' + round2(cx - halfW * 0.06) + ',' +
    round2(baseY - 2), 'none', FLESH, 2.4, 0.7);
  if (rng) out += crackLines(cx, baseY - height * 0.3, height * 0.22, '#05070d', rng, 2);
  return out;
}
// Elongated biomechanical skull: bone plate, jaw, sensor eyes, cable hair.
function biomechSkull(cx, cy, size, uid, accent, rng, opts) {
  const o = opts || {};
  const w = size; const h = size * 1.18;
  let out = '';
  // Cable hair / antenna roots behind the skull.
  for (let i = 0; i < (o.cables == null ? 4 : o.cables); i++) {
    const t = i / Math.max(1, (o.cables == null ? 4 : o.cables) - 1) - 0.5;
    out += heavyCable([[cx + t * w * 0.9, cy - h * 0.42],
      [cx + t * w * 1.7, cy - h * rngRange(rng, 0.5, 0.9)],
      [cx + t * w * 2.1, cy + h * rngRange(rng, 0.1, 0.7)]], 3, accent);
  }
  out += shape('M' + round2(cx - w * 0.5) + ',' + round2(cy - h * 0.18) +
    ' Q' + round2(cx - w * 0.52) + ',' + round2(cy - h * 0.62) + ' ' + round2(cx) + ',' + round2(cy - h * 0.66) +
    ' Q' + round2(cx + w * 0.52) + ',' + round2(cy - h * 0.62) + ' ' + round2(cx + w * 0.5) + ',' +
    round2(cy - h * 0.18) + ' L' + round2(cx + w * 0.34) + ',' + round2(cy + h * 0.34) +
    ' L' + round2(cx + w * 0.2) + ',' + round2(cy + h * 0.52) +
    ' L' + round2(cx - w * 0.2) + ',' + round2(cy + h * 0.52) +
    ' L' + round2(cx - w * 0.34) + ',' + round2(cy + h * 0.34) + ' Z',
    o.flesh ? flesh(uid) : bone(uid), '#0c0a08', 1.3, 0.99);
  // Cranial plate seams and rivets.
  out += shape('M' + round2(cx - w * 0.44) + ',' + round2(cy - h * 0.3) + ' Q' + round2(cx) + ',' +
    round2(cy - h * 0.52) + ' ' + round2(cx + w * 0.44) + ',' + round2(cy - h * 0.3), 'none', '#14100a', 1.2, 0.6);
  out += shape('M' + round2(cx) + ',' + round2(cy - h * 0.64) + ' L' + round2(cx) + ',' + round2(cy - h * 0.34),
    'none', '#14100a', 1.1, 0.55);
  for (const side of [-1, 1]) {
    out += circle(cx + side * w * 0.4, cy - h * 0.34, 1.6, '#0a0e16', STEEL, 0.7, 0.95);
  }
  // Eyes: asymmetric sensor cluster.
  if (o.singleEye) {
    out += organicEye(cx, cy - h * 0.08, w * 0.52, accent, rng, true);
  } else {
    out += organicEye(cx - w * 0.22, cy - h * 0.1, w * 0.3, accent, rng, false);
    out += sensorEye(cx + w * 0.24, cy - h * 0.14, w * 0.1, accent);
    out += sensorEye(cx + w * 0.34, cy + h * 0.04, w * 0.07, CRIMSON);
  }
  // Mouth cavity with needle teeth / speaker grille.
  if (o.speakerMouth) {
    out += speakerCone(cx, cy + h * 0.3, w * 0.2, uid, accent);
  } else {
    out += ellipse(cx, cy + h * 0.32, w * 0.2, h * 0.13, '#050308', BLOOD, 1.1, 0.98);
    for (let i = 0; i < 6; i++) {
      const tx = cx - w * 0.16 + i * w * 0.064;
      out += shape('M' + round2(tx) + ',' + round2(cy + h * 0.22) + ' l' + round2(w * 0.03) + ',' +
        round2(h * 0.09) + ' l' + round2(w * 0.03) + ',' + round2(-h * 0.09) + ' Z', PALE, null, 0, 0.92);
      out += shape('M' + round2(tx + w * 0.02) + ',' + round2(cy + h * 0.43) + ' l' + round2(w * 0.026) + ',' +
        round2(-h * 0.07) + ' l' + round2(w * 0.026) + ',' + round2(h * 0.07) + ' Z', PALE, null, 0, 0.85);
    }
  }
  return out;
}
function antennaCrown(cx, topY, spread, height, accent, rng, count) {
  let out = '';
  const n = count || 5;
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    const rootX = cx + t * spread;
    const tipX = rootX + t * spread * 0.55;
    const tipY = topY - height * (1 - Math.abs(t) * 0.38) * rngRange(rng, 0.85, 1.1);
    out += shape('M' + round2(rootX) + ',' + round2(topY) + ' Q' + round2((rootX + tipX) / 2) + ',' +
      round2(topY - height * 0.5) + ' ' + round2(tipX) + ',' + round2(tipY), 'none', '#39465e', 2, 0.95);
    out += circle(tipX, tipY, 2.2, i % 2 ? accent : CRIMSON, null, 0, 0.85);
  }
  return out;
}

const ENEMY_ACCENTS = {
  'antenna-husk': '#35c8e8', 'static-hound': '#e84a8a', 'signal-leech': '#3fd9b6',
  'tower-priest': '#b08d4f', 'buzzer-warden': '#c92a3d', 'dish-wraith': '#7a5fd0',
  'mirror-operator': '#35c8e8', 'rust-prophet': '#c96a3d', 'dead-dj': '#e84a8a',
  'distortion-choir': '#7a5fd0', 'eye-choir': '#c92a3d', 'broadcast-giant': '#35c8e8',
  'relay-ghoul': '#3fd9b6', 'choir-mother': '#b08d4f', 'forgotten-announcer': '#c92a3d',
  'frequency-reaper': '#7a5fd0', 'void-antenna': '#35c8e8', 'pylon-saint': '#b08d4f',
  'silence-herald': '#e84a8a', 'the-silence': '#c92a3d',
};
const ENEMY_MOODS = {
  1: 'station', 2: 'ruin', 3: 'cathedral', 4: 'void',
};

export function enemyArtSvg(enemyDef) {
  const def0 = enemyDef || {};
  const id0 = String(def0.art || def0.id || def0.name || 'entity').toLowerCase();
  if (id0 === 'the-silence') {
    return rasterSvg('silence.jpg', 240, 260, 'THE SILENCE', CRIMSON, true, 'Min');
  }
  // Per-enemy original portraits (concept: every enemy its own identity);
  // the rest keep their sector archetype painting.
  const OWN_PORTRAIT = [
    'antenna-husk', 'static-hound', 'tower-priest', 'mirror-operator',
    'dead-dj', 'eye-choir', 'choir-mother', 'frequency-reaper',
  ];
  const sector0 = [1, 2, 3, 4].includes(def0.sector) ? def0.sector : 1;
  const file0 = OWN_PORTRAIT.includes(id0)
    ? 'enemy-' + id0 + '.jpg' : 'enemy-s' + sector0 + '.jpg';
  return rasterSvg(file0, 240, 260, 'enemy entity',
    def0.boss ? GOLD : (def0.elite ? VIOLET : BAND_COLORS.mid), Boolean(def0.boss || def0.elite), 'Min');
  // eslint-disable-next-line no-unreachable
  const def = enemyDef || {};
  const id = String(def.art || def.id || def.name || 'entity').toLowerCase();
  const rng = seededRng(hashString(id));
  const uid = uidFor(id, 0);
  const isBoss = Boolean(def.boss);
  const isElite = Boolean(def.elite);
  const accent = ENEMY_ACCENTS[id] || rngPick(rng, [BAND_COLORS.mid, VIOLET, BAND_COLORS.high, CRIMSON]);
  const accent2 = accent === CRIMSON ? GOLD : CRIMSON;
  const W = 240; const H = 260; const cx = 120; const groundY = 240;
  const mood = ENEMY_MOODS[def.sector] || (isBoss ? 'cathedral' : 'ruin');

  let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="enemy entity" preserveAspectRatio="xMidYMid meet" stroke-linejoin="round" stroke-linecap="round">';
  svg += sceneDefs(uid, accent, accent2);
  void mood;
  svg += presenceBackdrop(rng, uid, W, H, accent, groundY, isBoss ? 96 : 78);
  if (isBoss && id !== 'the-silence') {
    // Broken ancient ring behind the boss: separate tarnished arcs and
    // megalith ticks, never a closed icon circle.
    for (const [rr, wdt, op] of [[112, 3.2, 0.34], [100, 1.4, 0.26]]) {
      for (let i = 0; i < 5; i++) {
        const a0 = (i / 5) * Math.PI * 2 + 0.35; const a1 = a0 + Math.PI * 0.3;
        svg += shape('M' + round2(cx + Math.cos(a0) * rr) + ',' + round2(116 + Math.sin(a0) * rr) +
          ' A' + rr + ',' + rr + ' 0 0 1 ' + round2(cx + Math.cos(a1) * rr) + ',' +
          round2(116 + Math.sin(a1) * rr), 'none', BRASS, wdt, op);
      }
    }
    for (let i = 0; i < 14; i++) {
      if (i === 4 || i === 11) continue;
      const a = (i / 14) * Math.PI * 2 + 0.2;
      svg += shape('M' + round2(cx + Math.cos(a) * 100) + ',' + round2(116 + Math.sin(a) * 100) + ' L' +
        round2(cx + Math.cos(a) * 114) + ',' + round2(116 + Math.sin(a) * 114), 'none', BRASS, 2.6, 0.4);
    }
    svg += shape('M' + round2(cx - 112) + ',116 A112,112 0 0 1 ' + round2(cx - 34) + ',10',
      'none', accent, 1.8, 0.38);
  }
  svg += ellipse(cx, groundY + 7, isBoss ? 92 : 72, 11, '#000000', null, 0, 0.45);

  let body = '';
  switch (id) {
    case 'antenna-husk': {
      // Emaciated husk: exposed ribcage, speaker in the chest cavity,
      // antennae sprouting from the spine, arms too long, dragging cables.
      for (let i = 0; i < 5; i++) {
        const t = i / 4 - 0.5;
        body += shape('M' + round2(cx + t * 30) + ',' + round2(96 + Math.abs(t) * 22) + ' L' +
          round2(cx + t * 88) + ',' + round2(38 + Math.abs(t) * 30), 'none', '#39465e', 2, 0.95);
        body += circle(cx + t * 88, 36 + Math.abs(t) * 30, 2.2, i === 2 ? CRIMSON : accent, null, 0, 0.85);
      }
      body += taperedLimb(cx - 26, 118, cx - 66, 196, -16, 13, uid, accent, rng);
      body += taperedLimb(cx + 26, 118, cx + 58, 182, 20, 12, uid, accent, rng);
      for (const side of [-1, 1]) {
        const hx = side < 0 ? cx - 66 : cx + 58; const hy = side < 0 ? 196 : 182;
        for (let f = 0; f < 3; f++) {
          body += boneSpike(hx, hy, 17, Math.PI / 2 + (f - 1) * 0.42, 4.5, uid);
        }
        body += taperedLimb(cx + side * 14, 176, cx + side * 30, groundY, side * 8, 15, uid, accent, rng);
      }
      // Torso shell split open around the ribs.
      body += shape('M' + (cx - 34) + ',104 Q' + cx + ',88 ' + (cx + 34) + ',104 L' + (cx + 24) +
        ',182 Q' + cx + ',192 ' + (cx - 24) + ',182 Z', flesh(uid), '#05060a', 1.3, 0.99);
      for (let i = 0; i < 5; i++) {
        const ry = 118 + i * 13; const rw = 27 - i * 2.2;
        body += shape('M' + round2(cx - rw) + ',' + ry + ' Q' + cx + ',' + (ry + 11) + ' ' +
          round2(cx + rw) + ',' + ry, 'none', BONE, 3.4, 0.92);
      }
      body += speakerCone(cx, 146, 17, uid, accent);
      body += armourPlate([[cx - 36, 100], [cx - 12, 92], [cx - 16, 128], [cx - 38, 134]], uid, accent, rng);
      body += armourPlate([[cx + 36, 100], [cx + 14, 94], [cx + 18, 124], [cx + 38, 130]], uid, accent, rng);
      body += biomechSkull(cx, 74, 46, uid, accent, rng, { cables: 3 });
      body += heavyCable([[cx - 30, 170], [cx - 78, 214], [cx - 60, groundY]], 3.4, accent);
      body += heavyCable([[cx + 28, 164], [cx + 80, 206], [cx + 66, groundY]], 3, accent);
      break;
    }
    case 'static-hound': {
      // Quadruped biomech hound: elongated skull, speaker ribs, cable tail.
      body += taperedLimb(cx + 52, 128, cx + 96, 82, 26, 11, uid, accent, rng);
      body += sensorEye(cx + 98, 80, 5, accent);
      for (const [lx, lz] of [[-44, 0], [-26, 1], [34, 1], [50, 0]]) {
        const hipX = cx + lx; const kneeX = hipX + (lz ? 10 : -6);
        body += taperedLimb(hipX, 156, kneeX, 198, lz ? 8 : -6, 14, uid, accent, rng);
        body += taperedLimb(kneeX, 198, kneeX + (lz ? -8 : 6), groundY, 4, 9, uid, accent, rng);
        body += boneSpike(kneeX + (lz ? -8 : 6), groundY - 2, 13, 0.25, 4, uid);
        body += circle(kneeX, 198, 5, '#141b29', STEEL, 1, 0.98);
      }
      body += shape('M' + (cx - 62) + ',128 Q' + cx + ',104 ' + (cx + 58) + ',122 Q' + (cx + 70) +
        ',150 ' + (cx + 48) + ',168 Q' + cx + ',182 ' + (cx - 44) + ',170 Q' + (cx - 68) + ',150 ' +
        (cx - 62) + ',128 Z', flesh(uid), '#05060a', 1.3, 0.99);
      for (let i = 0; i < 4; i++) {
        const rx = cx - 34 + i * 22;
        body += shape('M' + rx + ',118 Q' + (rx + 4) + ',146 ' + rx + ',170', 'none', BONE, 3.2, 0.85);
      }
      body += speakerCone(cx + 6, 144, 19, uid, accent);
      body += armourPlate([[cx - 58, 122], [cx - 20, 108], [cx - 14, 132], [cx - 50, 140]], uid, accent, rng);
      for (let i = 0; i < 6; i++) {
        body += boneSpike(cx - 44 + i * 17, 114 - Math.sin(i / 5 * Math.PI) * 8, 20 - Math.abs(i - 2.5) * 2.4,
          -Math.PI / 2 + (i - 2.5) * 0.14, 5.5, uid);
      }
      // Elongated skull thrust forward, jaw unhinged.
      body += shape('M' + (cx - 52) + ',118 L' + (cx - 96) + ',128 L' + (cx - 104) + ',142 L' +
        (cx - 60) + ',148 L' + (cx - 44) + ',136 Z', bone(uid), '#0c0a08', 1.3, 0.99);
      body += shape('M' + (cx - 58) + ',148 L' + (cx - 98) + ',164 L' + (cx - 90) + ',174 L' +
        (cx - 52) + ',160 Z', bone(uid), '#0c0a08', 1.2, 0.97);
      for (let i = 0; i < 7; i++) {
        const tx = cx - 100 + i * 7;
        body += shape('M' + tx + ',143 l3,10 l3,-10 Z', PALE, null, 0, 0.92);
        body += shape('M' + (tx + 2) + ',166 l2.6,-8 l2.6,8 Z', PALE, null, 0, 0.85);
      }
      body += organicEye(cx - 66, 126, 26, accent, rng, false);
      body += sensorEye(cx - 44, 118, 5, CRIMSON);
      body += shape('M' + (cx - 48) + ',112 L' + (cx - 66) + ',76 M' + (cx - 36) + ',110 L' + (cx - 40) +
        ',70', 'none', '#39465e', 2.2, 0.95);
      body += circle(cx - 67, 74, 2.4, accent, null, 0, 0.9);
      body += circle(cx - 40, 68, 2.4, CRIMSON, null, 0, 0.85);
      body += heavyCable([[cx + 40, 160], [cx + 84, 196], [cx + 74, groundY]], 3.2, accent);
      break;
    }
    case 'signal-leech': {
      // Segmented leech rearing from its coil, circular toothed maw.
      for (let i = 0; i < 3; i++) {
        body += ellipse(cx, groundY - 14 - i * 24, 78 - i * 16, 17, flesh(uid), '#05060a', 1.3, 0.99);
        body += ellipse(cx, groundY - 14 - i * 24, 78 - i * 16, 17, 'none', accent, 1, 0.3);
        for (let s = 0; s < 7; s++) {
          const sx = cx - (66 - i * 14) + s * (22 - i * 4);
          body += shape('M' + round2(sx) + ',' + round2(groundY - 26 - i * 24) + ' q3,12 0,24',
            'none', '#0d0a10', 1.4, 0.6);
        }
      }
      body += shape('M' + (cx - 30) + ',' + (groundY - 56) + ' C' + (cx - 44) + ',150 ' + (cx - 30) +
        ',104 ' + (cx - 14) + ',78 L' + (cx + 26) + ',84 C' + (cx + 34) + ',124 ' + (cx + 30) + ',160 ' +
        (cx + 28) + ',' + (groundY - 56) + ' Z', flesh(uid), '#05060a', 1.3, 0.99);
      for (let i = 0; i < 5; i++) {
        const ry = 96 + i * 22;
        body += shape('M' + round2(cx - 30 + i * 2) + ',' + ry + ' Q' + cx + ',' + (ry + 10) + ' ' +
          round2(cx + 30 - i) + ',' + ry, 'none', '#0d0a10', 2, 0.6);
        body += sensorEye(cx - 24 + (i % 2) * 48, ry + 8, 4.2, i % 2 ? accent : CRIMSON);
      }
      // Circular maw: concentric rings of teeth around a dark throat.
      body += circle(cx + 4, 66, 34, flesh(uid), '#05060a', 1.4, 0.99);
      body += circle(cx + 4, 66, 27, '#160409', BLOOD, 2, 0.99);
      for (let ring = 0; ring < 2; ring++) {
        const rr = 24 - ring * 8; const teeth = 14 - ring * 4;
        for (let i = 0; i < teeth; i++) {
          const a = (i / teeth) * Math.PI * 2 + ring * 0.3;
          const tx = cx + 4 + Math.cos(a) * rr; const ty = 66 + Math.sin(a) * rr;
          body += boneSpike(tx, ty, 9 - ring * 2.4, a + Math.PI, 3.6, uid);
        }
      }
      body += circle(cx + 4, 66, 8, '#000000', accent, 1, 0.95);
      for (const side of [-1, 1]) {
        body += taperedLimb(cx + side * 26, 52, cx + side * 66, 22, side * 18, 8, uid, accent, rng);
        body += sensorEye(cx + side * 68, 20, 5.4, accent);
        body += taperedLimb(cx + side * 30, 150, cx + side * 74, 196, side * 16, 10, uid, accent, rng);
        body += circle(cx + side * 76, 198, 8, flesh(uid), BLOOD, 1.4, 0.97);
        body += circle(cx + side * 76, 198, 3.6, '#160409', null, 0, 0.95);
      }
      body += heavyCable([[cx - 40, 210], [cx - 88, 226], [cx - 80, groundY]], 3.4, accent);
      break;
    }
    case 'tower-priest': {
      // Elite: tall robed priest, mitre of antennae, tower staff, dial mask.
      body += robedBody(cx - 8, groundY, 196, uid, accent, rng, { wide: 0.3 });
      body += speakerCone(cx - 8, 168, 21, uid, accent);
      body += instrumentDial(cx - 8, 128, 13, accent, 0.6);
      body += heavyCable([[cx - 34, 120], [cx - 70, 176], [cx - 56, groundY]], 3.4, accent);
      // Extra pair of thin arms in prayer.
      body += taperedLimb(cx - 38, 128, cx - 62, 168, -12, 9, uid, accent, rng);
      body += taperedLimb(cx + 22, 128, cx + 44, 166, 12, 9, uid, accent, rng);
      // Tower staff.
      body += transmissionTower(cx + 66, groundY, 196, uid, accent, rng, false);
      body += taperedLimb(cx + 24, 118, cx + 62, 128, 10, 11, uid, accent, rng);
      // Mitre + mask.
      body += shape('M' + (cx - 34) + ',78 Q' + (cx - 30) + ',30 ' + (cx - 8) + ',22 Q' + (cx + 14) +
        ',30 ' + (cx + 18) + ',78 Q' + (cx - 8) + ',88 ' + (cx - 34) + ',78 Z', metal(uid), '#05070c', 1.3, 0.99);
      body += shape('M' + (cx - 8) + ',24 L' + (cx - 8) + ',80', 'none', BRASS, 2, 0.8);
      body += ellipse(cx - 8, 66, 19, 24, '#05060c', BRASS, 1.4, 0.99);
      body += organicEye(cx - 8, 58, 30, accent, rng, true);
      body += shape(waveformPath(cx - 20, cx + 4, 80, 3.4, 2.4, 0.5, 'sine'), 'none', accent, 1.5, 0.85);
      body += antennaCrown(cx - 8, 30, 24, 34, accent, rng, 5);
      break;
    }
    case 'buzzer-warden': {
      // Boss: monumental alarm-bell torso, chained arms, piston legs,
      // clapper eye, shoulder sirens, crown of broken antennae.
      for (const side of [-1, 1]) {
        body += armourPlate([[cx + side * 34 - 15, 196], [cx + side * 34 + 15, 196],
          [cx + side * 42 + 12, groundY - 8], [cx + side * 42 - 12, groundY - 8]], uid, accent, rng);
        body += shape('M' + round2(cx + side * 34) + ',198 L' + round2(cx + side * 42) + ',' + (groundY - 10),
          'none', STEEL, 5, 0.9);
        body += shape('M' + round2(cx + side * 42 - 18) + ',' + groundY + ' L' + round2(cx + side * 42 + 20) +
          ',' + groundY + ' L' + round2(cx + side * 42 + 12) + ',' + (groundY - 10) + ' L' +
          round2(cx + side * 42 - 12) + ',' + (groundY - 10) + ' Z', '#0a0e18', '#04050a', 1.2, 0.99);
        // Chained arm ending in a hook claw.
        body += taperedLimb(cx + side * 62, 108, cx + side * 92, 168, side * 18, 19, uid, accent, rng);
        for (let i = 0; i < 5; i++) {
          const t = i / 4;
          body += circle(cx + side * (64 + t * 28), 112 + t * 54, 6.4, 'none', STEEL, 2.2, 0.9);
        }
        for (let f = 0; f < 3; f++) {
          body += boneSpike(cx + side * 92, 170, 24, Math.PI / 2 + side * (f - 1) * 0.4, 6, uid);
        }
        // Shoulder siren.
        body += speakerCone(cx + side * 66, 88, 17, uid, accent);
        body += shape('M' + round2(cx + side * 66) + ',70 L' + round2(cx + side * 78) + ',44',
          'none', '#39465e', 2.4, 0.95);
        body += circle(cx + side * 79, 42, 3, CRIMSON, null, 0, 0.9);
      }
      // The great bell.
      body += shape('M' + (cx - 22) + ',46 C' + (cx - 66) + ',66 ' + (cx - 74) + ',128 ' + (cx - 84) +
        ',188 L' + (cx + 84) + ',188 C' + (cx + 74) + ',128 ' + (cx + 66) + ',66 ' + (cx + 22) + ',46 Z',
        metalV(uid), '#04050a', 1.6, 0.99);
      body += shape('M' + (cx - 78) + ',168 Q' + cx + ',184 ' + (cx + 78) + ',168', 'none', BRASS, 3, 0.85);
      body += shape('M' + (cx - 70) + ',120 Q' + cx + ',134 ' + (cx + 70) + ',120', 'none', '#05070c', 2.4, 0.7);
      body += shape('M' + (cx - 58) + ',74 Q' + (cx - 66) + ',130 ' + (cx - 76) + ',182',
        'none', accent, 1.8, 0.45);
      body += crackLines(cx + 34, 96, 44, '#05070c', rng, 4);
      for (let i = 0; i < 7; i++) {
        body += circle(cx - 66 + i * 22, 196, 2.6, '#0a0e16', STEEL, 0.9, 0.95);
      }
      body += rect(cx - 86, 186, 172, 12, metal(uid), '#04050a', 1.4, 0.99, 3);
      // Face: one vast eye in the bell, mouth grille below.
      body += organicEye(cx, 104, 84, accent, rng, false);
      for (let i = 0; i < 7; i++) {
        const gx = cx - 36 + i * 12;
        body += shape('M' + gx + ',142 L' + gx + ',162', 'none', '#04050a', 3.4, 0.9);
      }
      body += sensorEye(cx - 52, 140, 6, accent);
      body += sensorEye(cx + 54, 132, 5, CRIMSON);
      // Crown loop + broken antenna crown; clapper eye hanging in the rim.
      body += circle(cx, 36, 13, 'none', BRASS, 3.4, 0.95);
      body += antennaCrown(cx, 34, 44, 30, accent, rng, 5);
      body += shape('M' + cx + ',198 L' + cx + ',216', 'none', STEEL, 4, 0.95);
      body += organicEye(cx, 226, 34, accent, rng, false);
      break;
    }
    case 'dish-wraith': {
      // Floating wraith: huge tilted dish for a head, tattered shroud,
      // impossibly thin arms, cables trailing into fog.
      body += shape('M' + (cx - 44) + ',118 Q' + cx + ',102 ' + (cx + 44) + ',118 L' + (cx + 30) +
        ',214 L' + (cx + 14) + ',196 L' + cx + ',222 L' + (cx - 16) + ',198 L' + (cx - 30) + ',216 Z',
        cloak(uid), '#04050a', 1.3, 0.97);
      for (let i = -2; i <= 2; i++) {
        body += shape('M' + round2(cx + i * 15) + ',126 Q' + round2(cx + i * 18) + ',172 ' +
          round2(cx + i * 13) + ',206', 'none', '#05070d', 2.2, 0.6);
      }
      body += speakerCone(cx, 158, 18, uid, accent);
      for (const side of [-1, 1]) {
        body += taperedLimb(cx + side * 36, 128, cx + side * 78, 176, side * 16, 9, uid, accent, rng);
        for (let f = 0; f < 3; f++) {
          body += boneSpike(cx + side * 78, 178, 19, Math.PI / 2 + side * (f - 1) * 0.45, 4, uid);
        }
        body += heavyCable([[cx + side * 24, 196], [cx + side * 66, 224], [cx + side * 52, groundY + 4]], 3, accent);
      }
      // The dish head.
      body += ellipse(cx, 76, 66, 52, metal(uid), '#04050a', 1.6, 0.99, 'rotate(-14 ' + cx + ' 76)');
      body += ellipse(cx, 76, 52, 40, 'none', '#2a3448', 1.4, 0.85, 'rotate(-14 ' + cx + ' 76)');
      body += ellipse(cx, 76, 37, 28, 'none', '#2a3448', 1.2, 0.7, 'rotate(-14 ' + cx + ' 76)');
      body += crackLines(cx - 30, 52, 34, '#05070c', rng, 3);
      body += shape('M' + cx + ',104 L' + (cx - 8) + ',70', 'none', STEEL, 3.4, 0.95);
      body += organicEye(cx - 10, 62, 44, accent, rng, false);
      body += sensorEye(cx + 30, 92, 6, CRIMSON);
      body += sensorEye(cx - 44, 96, 5, accent);
      body += shape('M' + (cx + 40) + ',40 L' + (cx + 66) + ',14', 'none', '#39465e', 2.2, 0.95);
      body += circle(cx + 68, 12, 2.6, accent, null, 0, 0.9);
      break;
    }
    case 'mirror-operator': {
      // The operator, wrong: cracked mirror visor, duplicated offset limbs,
      // an eye growing from the backpack receiver.
      body += operatorFigure(cx + 14, groundY, 196, uid, VIOLET, rng, { ghost: true, flip: true });
      body += operatorFigure(cx - 8, groundY, 202, uid, accent, rng, { holdDevice: true });
      // Cracked mirror shard over the visor.
      body += shape('M' + (cx - 30) + ',52 L' + (cx + 12) + ',44 L' + (cx + 16) + ',76 L' + (cx - 22) +
        ',84 Z', '#aebfd2', '#04050a', 1.2, 0.34);
      body += crackLines(cx - 6, 64, 26, '#dfe9f4', rng, 5);
      body += organicEye(cx + 52, 92, 34, CRIMSON, rng, true);
      body += heavyCable([[cx + 52, 108], [cx + 84, 160], [cx + 70, groundY]], 3.2, accent);
      break;
    }
    case 'rust-prophet': {
      // Hunched prophet of rusted plate, cable beard, megaphone mouth.
      body += robedBody(cx, groundY, 178, uid, accent, rng, { wide: 0.34 });
      for (let i = 0; i < 6; i++) {
        const px = cx - 44 + (i % 3) * 38; const py = 132 + Math.floor(i / 3) * 44;
        body += armourPlate([[px, py], [px + 30, py - 6], [px + 34, py + 26], [px + 4, py + 32]], uid, RUST, rng);
        body += circle(px + 16, py + 12, 7, RUST, null, 0, 0.4);
      }
      body += speakerCone(cx, 176, 17, uid, accent);
      // Staff with a rusted dish.
      body += shape('M' + (cx + 70) + ',' + groundY + ' L' + (cx + 60) + ',64', 'none', RUST, 4.4, 0.98);
      body += ellipse(cx + 58, 56, 26, 20, metal(uid), RUST, 1.6, 0.98, 'rotate(-30 ' + (cx + 58) + ' 56)');
      body += sensorEye(cx + 52, 54, 6, accent);
      body += taperedLimb(cx + 34, 126, cx + 62, 132, 10, 12, uid, accent, rng);
      body += taperedLimb(cx - 36, 130, cx - 70, 184, -14, 11, uid, accent, rng);
      // Head bowed under a rusted hood; megaphone mouth, cable beard.
      body += shape('M' + (cx - 36) + ',96 Q' + (cx - 40) + ',44 ' + cx + ',38 Q' + (cx + 40) + ',44 ' +
        (cx + 36) + ',96 Q' + cx + ',108 ' + (cx - 36) + ',96 Z', metal(uid), '#04050a', 1.4, 0.99);
      body += ellipse(cx, 78, 24, 27, '#05060c', RUST, 1.4, 0.99);
      body += sensorEye(cx - 10, 66, 5.4, accent);
      body += sensorEye(cx + 11, 63, 4.2, CRIMSON);
      body += shape('M' + (cx - 7) + ',82 L' + (cx - 20) + ',74 L' + (cx - 20) + ',94 L' + (cx - 7) +
        ',90 Z M' + (cx + 7) + ',82 L' + (cx + 20) + ',74 L' + (cx + 20) + ',94 L' + (cx + 7) + ',90 Z',
        brass(uid), '#14100a', 1.1, 0.98);
      for (let i = 0; i < 7; i++) {
        const bx = cx - 20 + i * 6.6;
        body += heavyCable([[bx, 96], [bx + rngRange(rng, -7, 7), 132], [bx + rngRange(rng, -10, 10), 162]], 2.6, accent);
      }
      body += antennaCrown(cx, 44, 30, 30, accent, rng, 4);
      break;
    }
    case 'dead-dj': {
      // Elite: turntable torso, headphone skull, four arms, speaker stacks.
      for (const side of [-1, 1]) {
        body += rect(cx + side * 78 - 24, 150, 48, 90, metalV(uid), '#04050a', 1.4, 0.99, 4);
        body += speakerCone(cx + side * 78, 176, 17, uid, accent);
        body += speakerCone(cx + side * 78, 216, 14, uid, accent);
      }
      body += robedBody(cx, groundY, 168, uid, accent, rng, { wide: 0.36 });
      // Twin turntable decks on the chest.
      for (const side of [-1, 1]) {
        const dx = cx + side * 30;
        body += circle(dx, 152, 27, '#0a0d15', STEEL, 1.6, 0.99);
        body += circle(dx, 152, 21, 'none', '#2a3448', 1.2, 0.9);
        body += circle(dx, 152, 14, 'none', '#2a3448', 1, 0.8);
        body += circle(dx, 152, 6, accent, null, 0, 0.85);
        body += shape('M' + round2(dx + 20) + ',132 L' + round2(dx + 6) + ',148', 'none', BRASS, 2.4, 0.95);
      }
      // Four arms, two scratching the decks.
      body += taperedLimb(cx - 40, 122, cx - 62, 146, -14, 11, uid, accent, rng);
      body += taperedLimb(cx + 40, 122, cx + 62, 146, 14, 11, uid, accent, rng);
      body += taperedLimb(cx - 44, 140, cx - 84, 118, -18, 10, uid, accent, rng);
      body += taperedLimb(cx + 44, 140, cx + 84, 118, 18, 10, uid, accent, rng);
      for (const hx of [cx - 86, cx + 86]) {
        for (let f = 0; f < 3; f++) body += boneSpike(hx, 116, 15, -Math.PI / 2 + (f - 1) * 0.5, 4, uid);
      }
      body += biomechSkull(cx, 78, 52, uid, accent, rng, { cables: 2, speakerMouth: true });
      // Headphones fused to the skull.
      body += shape('M' + (cx - 34) + ',84 A38,42 0 0 1 ' + (cx + 34) + ',84', 'none', '#141b29', 7, 0.98);
      for (const side of [-1, 1]) {
        body += rect(cx + side * 36 - 10, 72, 20, 34, metal(uid), '#04050a', 1.3, 0.99, 8);
        body += speakerCone(cx + side * 36, 89, 8, uid, accent);
      }
      body += heavyCable([[cx + 36, 106], [cx + 76, 140], [cx + 60, 196]], 3, accent);
      break;
    }
    case 'distortion-choir': {
      // Boss: five robed singers fused into one mass, conductor arms,
      // mouths and speakers where faces should be, broken halo.
      body += shape('M' + (cx - 64) + ',104 A66,66 0 0 1 ' + (cx + 58) + ',52', 'none', BRASS, 2.6, 0.5);
      body += shape('M' + (cx + 66) + ',92 A66,66 0 0 1 ' + (cx + 30) + ',142', 'none', BRASS, 2, 0.35);
      body += shape('M' + (cx - 66) + ',84 A66,66 0 0 1 ' + (cx + 20) + ',22', 'none', accent, 2, 0.5);
      const singers = [[-58, 168, 128], [-30, 196, 158], [0, 216, 188], [32, 196, 158], [60, 168, 128]];
      for (const [ox, hgt] of singers) {
        body += robedBody(cx + ox, groundY, hgt, uid, accent, rng, { wide: 0.34 });
      }
      // Fused flesh webbing between the bodies.
      body += shape('M' + (cx - 70) + ',196 Q' + cx + ',168 ' + (cx + 70) + ',196 L' + (cx + 62) +
        ',' + groundY + ' L' + (cx - 62) + ',' + groundY + ' Z', flesh(uid), null, 0, 0.5);
      for (const [ox, hgt] of singers) {
        const headY = groundY - hgt + 26;
        body += ellipse(cx + ox, headY, 15, 19, '#05060c', BRASS, 1.2, 0.99);
        if (ox === 0) {
          body += organicEye(cx, headY - 4, 26, accent, rng, true);
          body += speakerCone(cx, headY + 34, 15, uid, accent);
        } else if (Math.abs(ox) === 30 || Math.abs(ox) === 32) {
          body += ellipse(cx + ox, headY + 4, 7, 11, '#160409', BLOOD, 1.2, 0.99);
          for (let i = 0; i < 5; i++) {
            body += shape('M' + round2(cx + ox - 6 + i * 3) + ',' + round2(headY - 4) + ' l1.6,7 l1.6,-7 Z',
              PALE, null, 0, 0.9);
          }
          body += sensorEye(cx + ox, headY - 12, 4, accent);
        } else {
          body += speakerCone(cx + ox, headY + 2, 11, uid, accent);
        }
        body += antennaCrown(cx + ox, headY - 16, 12, 20, accent, rng, 3);
      }
      // Conductor arms raised from the central singer.
      body += taperedLimb(cx - 30, 108, cx - 88, 62, -20, 12, uid, accent, rng);
      body += taperedLimb(cx + 30, 108, cx + 90, 58, 20, 12, uid, accent, rng);
      for (const hx of [cx - 90, cx + 92]) {
        for (let f = 0; f < 3; f++) body += boneSpike(hx, 58, 17, -Math.PI / 2 + (f - 1) * 0.5, 4.4, uid);
      }
      body += shape(waveformPath(cx - 96, cx + 96, 44, 9, 3.4, 0.8, 'sine'), 'none', accent, 1.6, 0.5);
      body += speakerCone(cx - 44, 196, 14, uid, accent);
      body += speakerCone(cx + 46, 200, 13, uid, accent);
      break;
    }
    case 'eye-choir': {
      // A ring of stalked eyes fused around a singing mouth, trailing cables.
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
        const ex = cx + Math.cos(a) * 66; const ey = 116 + Math.sin(a) * 62;
        body += taperedLimb(cx, 122, ex, ey, Math.cos(a) * 16, 10, uid, accent, rng);
        body += circle(ex, ey, 19, flesh(uid), '#05060a', 1.2, 0.99);
        body += organicEye(ex, ey, 30, i % 2 ? accent : CRIMSON, rng, i % 3 === 0);
      }
      body += circle(cx, 122, 40, flesh(uid), '#05060a', 1.4, 0.99);
      body += ellipse(cx, 126, 19, 26, '#160409', BLOOD, 1.6, 0.99);
      for (let i = 0; i < 7; i++) {
        const tx = cx - 15 + i * 5;
        body += shape('M' + tx + ',104 l2.6,13 l2.6,-13 Z', PALE, null, 0, 0.92);
        body += shape('M' + (tx + 1) + ',148 l2.4,-11 l2.4,11 Z', PALE, null, 0, 0.85);
      }
      body += organicEye(cx, 92, 30, accent, rng, true);
      for (const side of [-1, 1]) {
        body += heavyCable([[cx + side * 30, 152], [cx + side * 72, 198], [cx + side * 56, groundY]], 3.4, accent);
        body += taperedLimb(cx + side * 36, 140, cx + side * 84, 196, side * 14, 9, uid, accent, rng);
      }
      body += antennaCrown(cx, 76, 34, 30, accent, rng, 5);
      break;
    }
    case 'broadcast-giant': {
      // Towering giant: building-like torso with lit windows, tower spine,
      // knuckles dragging on the ground, tiny head with a dish.
      for (const side of [-1, 1]) {
        body += taperedLimb(cx + side * 26, 182, cx + side * 40, groundY, side * 8, 24, uid, accent, rng);
        body += armourPlate([[cx + side * 40 - 17, groundY - 16], [cx + side * 40 + 17, groundY - 16],
          [cx + side * 40 + 20, groundY], [cx + side * 40 - 20, groundY]], uid, accent, rng);
        // Long arm, knuckles on the ground.
        body += taperedLimb(cx + side * 56, 96, cx + side * 88, 168, side * 14, 21, uid, accent, rng);
        body += taperedLimb(cx + side * 88, 168, cx + side * 84, groundY - 12, side * 6, 16, uid, accent, rng);
        body += circle(cx + side * 84, groundY - 12, 15, flesh(uid), '#05060a', 1.3, 0.99);
        for (let f = 0; f < 3; f++) {
          body += boneSpike(cx + side * 84 + (f - 1) * 9, groundY - 6, 14, Math.PI / 2 + (f - 1) * 0.3, 5, uid);
        }
        body += armourPlate([[cx + side * 56 - 20, 78], [cx + side * 56 + 20, 78],
          [cx + side * 56 + 24, 108], [cx + side * 56 - 24, 108]], uid, accent, rng);
      }
      // Torso as a derelict broadcast building.
      body += shape('M' + (cx - 60) + ',84 L' + (cx - 44) + ',68 L' + (cx + 46) + ',68 L' + (cx + 58) +
        ',88 L' + (cx + 48) + ',192 Q' + cx + ',202 ' + (cx - 48) + ',192 Z', metalV(uid), '#04050a', 1.6, 0.99);
      body += shape('M' + (cx - 52) + ',92 Q' + (cx - 58) + ',140 ' + (cx - 46) + ',188', 'none', accent, 1.6, 0.4);
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          const wx = cx - 44 + col * 24; const wy = 88 + row * 24;
          const lit = rng() < 0.26;
          body += rect(wx, wy, 15, 16, lit ? accent : '#070a12', '#1c2438', 0.9, lit ? 0.3 : 0.95, 1);
          if (rng() < 0.3) body += shape('M' + wx + ',' + wy + ' l15,16', 'none', '#05070c', 1.2, 0.8);
        }
      }
      body += speakerCone(cx, 152, 24, uid, accent);
      body += crackLines(cx - 30, 100, 40, '#05070c', rng, 3);
      // Tower spine rising behind the shoulders; small skull + dish.
      body += transmissionTower(cx + 44, 96, 92, uid, accent, rng, true);
      body += biomechSkull(cx - 14, 52, 44, uid, accent, rng, { cables: 3 });
      body += ellipse(cx + 30, 44, 24, 18, metal(uid), '#04050a', 1.3, 0.98, 'rotate(-24 ' + (cx + 30) + ' 44)');
      body += sensorEye(cx + 26, 42, 5.4, accent);
      body += heavyCable([[cx - 50, 180], [cx - 92, 214], [cx - 76, groundY]], 3.6, accent);
      break;
    }
    case 'relay-ghoul': {
      // Crouching ghoul with relay boxes fused to its back, elongated arms,
      // jaw split around an antenna tongue.
      for (const side of [-1, 1]) {
        body += taperedLimb(cx + side * 30, 168, cx + side * 64, 206, side * 14, 17, uid, accent, rng);
        body += taperedLimb(cx + side * 64, 206, cx + side * 52, groundY, side * 4, 12, uid, accent, rng);
        body += taperedLimb(cx + side * 38, 132, cx + side * 82, 206, side * 18, 13, uid, accent, rng);
        for (let f = 0; f < 3; f++) {
          body += boneSpike(cx + side * 82, 208, 20, Math.PI / 2 + side * (f - 1) * 0.42, 4.6, uid);
        }
      }
      body += shape('M' + (cx - 48) + ',118 Q' + cx + ',92 ' + (cx + 48) + ',118 L' + (cx + 40) +
        ',188 Q' + cx + ',200 ' + (cx - 40) + ',188 Z', flesh(uid), '#05060a', 1.3, 0.99);
      for (let i = 0; i < 4; i++) {
        const ry = 132 + i * 15;
        body += shape('M' + round2(cx - 34 + i * 3) + ',' + ry + ' Q' + cx + ',' + (ry + 10) + ' ' +
          round2(cx + 34 - i * 3) + ',' + ry, 'none', BONE, 3, 0.8);
      }
      body += speakerCone(cx, 158, 16, uid, accent);
      // Relay boxes on the back with blinking indicators.
      for (let i = 0; i < 3; i++) {
        const bx = cx - 40 + i * 30; const by = 84 - (i === 1 ? 16 : 0);
        body += rect(bx, by, 26, 34, metal(uid), '#04050a', 1.3, 0.99, 3);
        body += instrumentDial(bx + 13, by + 12, 7.5, accent, i * 1.4);
        body += circle(bx + 8, by + 27, 2, i === 1 ? CRIMSON : accent, null, 0, 0.9);
        body += circle(bx + 18, by + 27, 2, '#2c3648', null, 0, 0.9);
        body += shape('M' + (bx + 20) + ',' + by + ' L' + (bx + 30) + ',' + (by - 26), 'none', '#39465e', 2, 0.95);
        body += circle(bx + 31, by - 28, 2.2, accent, null, 0, 0.85);
      }
      body += biomechSkull(cx, 112, 48, uid, accent, rng, { cables: 4 });
      body += shape('M' + cx + ',138 L' + cx + ',164 M' + cx + ',164 L' + (cx - 9) + ',176 M' + cx +
        ',164 L' + (cx + 9) + ',176', 'none', CRIMSON, 2.4, 0.9);
      body += heavyCable([[cx - 44, 150], [cx - 90, 196], [cx - 72, groundY]], 3.2, accent);
      body += heavyCable([[cx + 44, 146], [cx + 92, 190], [cx + 78, groundY]], 3, accent);
      break;
    }
    case 'choir-mother': {
      // Elite: monumental veiled mother, speaker womb with small eyes,
      // arms cradling a receiver infant of cables, halo of insulators.
      body += circle(cx, 62, 46, 'none', BRASS, 2.2, 0.5);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        body += circle(cx + Math.cos(a) * 46, 62 + Math.sin(a) * 46, 3.4, metal(uid), BRASS, 1, 0.95);
      }
      body += robedBody(cx, groundY, 204, uid, accent, rng, { wide: 0.38 });
      // Veil over the face; one eye visible through it.
      body += shape('M' + (cx - 30) + ',44 Q' + cx + ',30 ' + (cx + 30) + ',44 L' + (cx + 36) +
        ',118 Q' + cx + ',132 ' + (cx - 36) + ',118 Z', cloak(uid), '#04050a', 1.3, 0.96);
      body += ellipse(cx, 74, 20, 26, '#05060c', BRASS, 1.2, 0.99);
      body += organicEye(cx, 68, 30, accent, rng, true);
      body += shape(waveformPath(cx - 14, cx + 14, 92, 3.4, 2.2, 0.4, 'sine'), 'none', accent, 1.5, 0.8);
      // Speaker womb.
      body += ellipse(cx, 178, 40, 44, flesh(uid), '#05060a', 1.4, 0.99);
      body += speakerCone(cx, 178, 27, uid, accent);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.5;
        body += sensorEye(cx + Math.cos(a) * 34, 178 + Math.sin(a) * 38, 4.4, i % 2 ? accent : CRIMSON);
      }
      // Arms cradling a cable-swaddled receiver.
      body += taperedLimb(cx - 52, 118, cx - 34, 168, -16, 13, uid, accent, rng);
      body += taperedLimb(cx + 52, 118, cx + 34, 168, 16, 13, uid, accent, rng);
      body += rect(cx - 17, 138, 34, 26, metal(uid), '#04050a', 1.3, 0.99, 4);
      body += instrumentDial(cx, 151, 9, accent, -0.6);
      body += shape('M' + (cx + 12) + ',138 L' + (cx + 24) + ',116', 'none', '#39465e', 2, 0.95);
      body += circle(cx + 25, 114, 2.4, accent, null, 0, 0.9);
      body += heavyCable([[cx - 14, 164], [cx - 58, 202], [cx - 44, groundY]], 3.2, accent);
      body += heavyCable([[cx + 14, 164], [cx + 60, 204], [cx + 48, groundY]], 3.2, accent);
      body += antennaCrown(cx, 40, 36, 26, accent, rng, 5);
      break;
    }
    case 'forgotten-announcer': {
      // Boss: giant announcer torso, vintage microphone, suit of plates,
      // mouth cavity, hands raised as if mid-broadcast.
      body += robedBody(cx, groundY, 196, uid, accent, rng, { wide: 0.42 });
      // Suit lapels of armour plate + tie of cable.
      body += armourPlate([[cx - 52, 104], [cx - 8, 92], [cx - 16, 156], [cx - 58, 162]], uid, accent, rng);
      body += armourPlate([[cx + 52, 104], [cx + 8, 92], [cx + 16, 156], [cx + 58, 162]], uid, accent, rng);
      body += heavyCable([[cx, 100], [cx - 6, 140], [cx, 182]], 5, accent);
      body += instrumentDial(cx, 196, 15, accent, 0.9);
      body += speakerCone(cx - 44, 196, 14, uid, accent);
      body += speakerCone(cx + 44, 196, 14, uid, accent);
      // Raised hands.
      body += taperedLimb(cx - 56, 112, cx - 92, 76, -16, 15, uid, accent, rng);
      body += taperedLimb(cx + 56, 112, cx + 90, 84, 16, 15, uid, accent, rng);
      for (const hx of [cx - 94, cx + 92]) {
        body += circle(hx, 72, 11, flesh(uid), '#05060a', 1.2, 0.99);
        for (let f = 0; f < 4; f++) {
          body += boneSpike(hx + (f - 1.5) * 6, 64, 17, -Math.PI / 2 + (f - 1.5) * 0.3, 4.2, uid);
        }
      }
      // Head: announcer skull with a vast mouth and dial eyes.
      body += biomechSkull(cx, 62, 62, uid, accent, rng, { cables: 5 });
      body += instrumentDial(cx - 34, 48, 10, accent, 2.2);
      // Vintage microphone on a boom before the mouth.
      body += shape('M' + (cx + 74) + ',' + groundY + ' L' + (cx + 40) + ',108', 'none', '#39465e', 4, 0.98);
      body += rect(cx + 22, 78, 30, 42, metal(uid), BRASS, 1.6, 0.99, 13);
      for (let i = 0; i < 4; i++) {
        body += shape('M' + (cx + 26) + ',' + (88 + i * 8) + ' L' + (cx + 48) + ',' + (88 + i * 8),
          'none', '#05070c', 2.2, 0.85);
      }
      body += circle(cx + 37, 99, 5, accent, null, 0, 0.85);
      body += heavyCable([[cx + 37, 120], [cx + 78, 168], [cx + 64, groundY]], 3.4, accent);
      body += shape(waveformPath(cx - 96, cx + 96, 30, 7, 3, 0.6, 'sine'), 'none', accent, 1.5, 0.45);
      break;
    }
    case 'frequency-reaper': {
      // Tall skeletal reaper: scythe of antenna blade, shard cloak,
      // dial skull, ribs of tuning forks.
      body += shape('M' + (cx - 40) + ',96 Q' + cx + ',80 ' + (cx + 40) + ',96 L' + (cx + 52) +
        ',' + groundY + ' L' + (cx + 26) + ',' + (groundY - 26) + ' L' + (cx + 8) + ',' + groundY +
        ' L' + (cx - 12) + ',' + (groundY - 30) + ' L' + (cx - 30) + ',' + groundY + ' L' + (cx - 52) +
        ',' + (groundY - 18) + ' Z', cloak(uid), '#04050a', 1.3, 0.98);
      for (let i = 0; i < 5; i++) {
        const ry = 122 + i * 16;
        body += shape('M' + round2(cx - 26 + i * 2) + ',' + ry + ' Q' + cx + ',' + (ry + 10) + ' ' +
          round2(cx + 26 - i * 2) + ',' + ry, 'none', BONE, 3, 0.85);
      }
      body += instrumentDial(cx, 150, 14, accent, -1.2);
      body += speakerCone(cx, 196, 15, uid, accent);
      // Scythe: long shaft, curved blade of sharpened antenna plate.
      body += shape('M' + (cx + 66) + ',' + groundY + ' L' + (cx + 44) + ',52', 'none', '#2a2118', 5, 0.99);
      body += shape('M' + (cx + 44) + ',52 Q' + (cx + 96) + ',30 ' + (cx + 104) + ',84 Q' + (cx + 78) +
        ',58 ' + (cx + 46) + ',66 Z', metal(uid), '#04050a', 1.4, 0.99);
      body += shape('M' + (cx + 46) + ',58 Q' + (cx + 88) + ',40 ' + (cx + 100) + ',78',
        'none', accent, 1.6, 0.6);
      body += sensorEye(cx + 52, 58, 4.6, accent);
      body += taperedLimb(cx + 36, 112, cx + 56, 122, 8, 11, uid, accent, rng);
      body += taperedLimb(cx - 38, 116, cx - 76, 172, -14, 10, uid, accent, rng);
      for (let f = 0; f < 3; f++) {
        body += boneSpike(cx - 76, 174, 19, Math.PI / 2 + (f - 1) * 0.42, 4.2, uid);
      }
      body += biomechSkull(cx, 64, 50, uid, accent, rng, { cables: 3, singleEye: true });
      body += shape('M' + (cx - 34) + ',52 Q' + cx + ',26 ' + (cx + 34) + ',52 L' + (cx + 28) +
        ',40 Q' + cx + ',20 ' + (cx - 28) + ',40 Z', cloak(uid), '#04050a', 1.2, 0.98);
      body += heavyCable([[cx - 30, 190], [cx - 78, 220], [cx - 62, groundY]], 3.2, accent);
      break;
    }
    case 'void-antenna': {
      // A black monolith antenna drinking the light: event ring, tendrils
      // of darkness, stars bending toward the slit.
      body += circle(cx, 96, 74, 'none', accent, 1.4, 0.35);
      body += circle(cx, 96, 62, 'none', accent, 1, 0.22);
      for (let i = 0; i < 22; i++) {
        const a = rng() * Math.PI * 2; const rr = rngRange(rng, 66, 104);
        body += circle(cx + Math.cos(a) * rr, 96 + Math.sin(a) * rr * 0.9, rngRange(rng, 0.6, 1.5),
          '#d7e2f0', null, 0, rngRange(rng, 0.25, 0.7));
      }
      body += shape('M' + (cx - 26) + ',' + groundY + ' L' + (cx - 13) + ',36 L' + cx + ',22 L' +
        (cx + 13) + ',36 L' + (cx + 26) + ',' + groundY + ' Z', '#02030a', '#39465e', 1.4, 0.99);
      body += shape('M' + (cx - 13) + ',40 L' + (cx - 20) + ',' + groundY, 'none', accent, 1.3, 0.5);
      for (let i = 0; i < 6; i++) {
        const yy = 62 + i * 28; const hw = 15 + i * 1.8;
        body += shape('M' + round2(cx - hw) + ',' + yy + ' L' + round2(cx + hw) + ',' + yy,
          'none', '#1c2438', 2, 0.9);
        body += circle(cx, yy, 2, i % 2 ? accent : CRIMSON, null, 0, 0.8);
      }
      // The slit: a vertical wound of light in the black stone.
      body += ellipse(cx, 96, 5, 34, '#000000', accent, 1.6, 0.99);
      body += ellipse(cx, 96, 1.8, 22, accent, null, 0, 0.9);
      body += organicEye(cx, 58, 30, accent, rng, true);
      for (const side of [-1, 1]) {
        body += taperedLimb(cx + side * 18, 150, cx + side * 82, 196, side * 20, 13, uid, accent, rng);
        body += taperedLimb(cx + side * 14, 104, cx + side * 76, 74, side * -14, 10, uid, accent, rng);
        body += sensorEye(cx + side * 78, 72, 5, accent);
        body += heavyCable([[cx + side * 22, 210], [cx + side * 84, 228], [cx + side * 70, groundY + 2]], 3.6, accent);
      }
      body += debrisField(cx, 200, 92, 34, 12, rng);
      break;
    }
    case 'pylon-saint': {
      // Cruciform pylon body, insulator halo, cable arms, serene mask.
      body += circle(cx, 58, 42, 'none', BRASS, 2.2, 0.5);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        body += circle(cx + Math.cos(a) * 42, 58 + Math.sin(a) * 42, 3.2, metal(uid), BRASS, 1, 0.95);
      }
      // Cross arms of lattice steel.
      body += rect(cx - 92, 96, 184, 13, metal(uid), '#04050a', 1.4, 0.99, 3);
      for (let i = 0; i < 9; i++) {
        const lx = cx - 84 + i * 21;
        body += shape('M' + lx + ',109 L' + (lx + 14) + ',96', 'none', '#05070c', 1.6, 0.7);
        body += circle(lx + 7, 102.5, 1.8, '#0a0e16', STEEL, 0.7, 0.95);
      }
      for (const side of [-1, 1]) {
        body += speakerCone(cx + side * 84, 128, 15, uid, accent);
        body += heavyCable([[cx + side * 84, 109], [cx + side * 84, 116]], 3, accent);
        body += heavyCable([[cx + side * 60, 109], [cx + side * 78, 168], [cx + side * 58, groundY]], 3.4, accent);
        body += taperedLimb(cx + side * 30, 150, cx + side * 66, 196, side * 12, 11, uid, accent, rng);
      }
      // Central pylon torso.
      body += shape('M' + (cx - 30) + ',' + groundY + ' L' + (cx - 17) + ',84 L' + (cx + 17) + ',84 L' +
        (cx + 30) + ',' + groundY + ' Z', metalV(uid), '#04050a', 1.5, 0.99);
      for (let i = 0; i < 5; i++) {
        const yy = 116 + i * 26; const hw = 19 + i * 2.4;
        body += shape('M' + round2(cx - hw) + ',' + yy + ' L' + round2(cx + hw) + ',' + (yy + 18) +
          ' M' + round2(cx + hw) + ',' + yy + ' L' + round2(cx - hw) + ',' + (yy + 18),
          'none', '#2a3448', 1.6, 0.9);
      }
      body += speakerCone(cx, 168, 20, uid, accent);
      body += instrumentDial(cx, 126, 12, accent, 1.8);
      // Serene bone mask.
      body += ellipse(cx, 64, 21, 27, '#8f8268', '#14100a', 1.3, 0.99);
      body += ellipse(cx + 8, 68, 13, 22, '#05060c', null, 0, 0.35);
      body += shape('M' + (cx - 13) + ',60 Q' + (cx - 7) + ',56 ' + (cx - 2) + ',60 M' + (cx + 2) +
        ',60 Q' + (cx + 7) + ',56 ' + (cx + 13) + ',60', 'none', '#14100a', 2, 0.9);
      body += sensorEye(cx, 48, 4.6, accent);
      body += shape(waveformPath(cx - 11, cx + 11, 78, 2.8, 2, 0.3, 'sine'), 'none', BLOOD, 1.6, 0.9);
      body += crackLines(cx + 10, 52, 20, '#14100a', rng, 2);
      break;
    }
    case 'silence-herald': {
      // Elite: membrane wings veined with eyes, trumpet maw, elongated
      // herald body announcing the end of sound.
      for (const side of [-1, 1]) {
        body += shape('M' + round2(cx + side * 26) + ',104 Q' + round2(cx + side * 104) + ',36 ' +
          round2(cx + side * 112) + ',30 Q' + round2(cx + side * 96) + ',92 ' + round2(cx + side * 104) +
          ',128 Q' + round2(cx + side * 78) + ',118 ' + round2(cx + side * 82) + ',162 Q' +
          round2(cx + side * 54) + ',148 ' + round2(cx + side * 40) + ',168 Z',
          flesh(uid), '#05060a', 1.3, 0.96);
        for (let i = 0; i < 4; i++) {
          body += shape('M' + round2(cx + side * 30) + ',' + (108 + i * 8) + ' Q' +
            round2(cx + side * (70 + i * 8)) + ',' + (70 + i * 22) + ' ' +
            round2(cx + side * (100 - i * 6)) + ',' + (52 + i * 34), 'none', '#0d0a10', 1.8, 0.65);
          body += sensorEye(cx + side * (62 + i * 11), 84 + i * 24, 4.4 - i * 0.4, i % 2 ? accent : CRIMSON);
        }
        body += boneSpike(cx + side * 30, 100, 34, side > 0 ? -0.7 : Math.PI + 0.7, 6, uid);
      }
      body += robedBody(cx, groundY, 188, uid, accent, rng, { wide: 0.27 });
      body += speakerCone(cx, 176, 18, uid, accent);
      body += instrumentDial(cx, 134, 12, accent, -0.4);
      body += taperedLimb(cx - 34, 120, cx - 72, 168, -14, 10, uid, accent, rng);
      body += taperedLimb(cx + 34, 120, cx + 70, 160, 14, 10, uid, accent, rng);
      // Trumpet maw head.
      body += biomechSkull(cx, 72, 46, uid, accent, rng, { cables: 3 });
      body += shape('M' + (cx - 8) + ',92 L' + (cx - 30) + ',112 L' + (cx + 30) + ',112 L' + (cx + 8) +
        ',92 Z', brass(uid), '#14100a', 1.3, 0.99);
      body += ellipse(cx, 112, 30, 7, '#160409', BRASS, 1.4, 0.99);
      body += antennaCrown(cx, 46, 28, 30, accent, rng, 5);
      body += heavyCable([[cx - 28, 196], [cx - 80, 222], [cx - 64, groundY]], 3.2, accent);
      break;
    }
    case 'the-silence': {
      // THE SILENCE: a monumental cosmic entity, not an eye icon. An
      // irregular organic mass wider than the frame, layered broken rings
      // and megaliths at several depths, tendrils rooting into ruined
      // earth, tiny towers for scale. The eye is one wound in the mass.
      const ey = 108;
      // Far broken ring, cropped by the frame edges.
      for (let i = 0; i < 6; i++) {
        if (i === 2) continue;
        const a0 = (i / 6) * Math.PI * 2 + 0.22; const a1 = a0 + Math.PI * 0.26;
        body += shape('M' + round2(cx + Math.cos(a0) * 126) + ',' + round2(ey + Math.sin(a0) * 126) +
          ' A126,126 0 0 1 ' + round2(cx + Math.cos(a1) * 126) + ',' + round2(ey + Math.sin(a1) * 126),
          'none', BRASS, 3.4, 0.3);
      }
      // Tendrils radiating behind the mass, curling past the frame.
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + 0.3;
        const tx = cx + Math.cos(a) * rngRange(rng, 118, 142);
        const ty = ey + Math.sin(a) * rngRange(rng, 104, 128);
        body += taperedLimb(cx + Math.cos(a) * 52, ey + Math.sin(a) * 48, tx, ty,
          Math.sin(a) * 34, 15 - (i % 3) * 3, uid, CRIMSON, rng);
        if (i % 3 === 0) body += sensorEye(tx, ty, 4.6, accent);
      }
      // Irregular organic mass: overlapping flesh lobes, no clean disc edge.
      const lobes = [[0, 0, 88, 82], [-52, -34, 52, 44], [54, -30, 50, 46], [-58, 36, 54, 42],
        [58, 40, 52, 40], [-18, -62, 48, 36], [24, 62, 54, 34], [0, 18, 70, 58]];
      for (const [ox, oy, rx, ry] of lobes) {
        body += ellipse(cx + ox, ey + oy, rx, ry, flesh(uid), '#05060a', 1.4, 0.99,
          'rotate(' + (ox * 0.4) + ' ' + (cx + ox) + ' ' + (ey + oy) + ')');
      }
      // Bone crown shards tearing out of the top of the mass.
      for (let i = 0; i < 7; i++) {
        const t = i / 6 - 0.5;
        body += boneSpike(cx + t * 130, ey - 66 + Math.abs(t) * 34, 34 - Math.abs(t) * 16,
          -Math.PI / 2 + t * 0.9, 8, uid);
      }
      // Megalith ring at mid depth: oriented stones, two fallen gaps.
      for (let i = 0; i < 16; i++) {
        if (i === 3 || i === 11) continue;
        const a = (i / 16) * Math.PI * 2 + 0.12;
        const mrad = 98 + ((i * 37) % 5) * 5; const mx = cx + Math.cos(a) * mrad; const my = ey + Math.sin(a) * (mrad - 4);
        const ux = Math.cos(a); const uy = Math.sin(a);
        const vx = -uy; const vy = ux;
        const hl = 12 + (i % 4) * 4; const hw = 5.5 + (i % 3) * 1.6;
        body += shape('M' + round2(mx + ux * hl + vx * hw) + ',' + round2(my + uy * hl + vy * hw) +
          ' L' + round2(mx + ux * hl - vx * hw) + ',' + round2(my + uy * hl - vy * hw) +
          ' L' + round2(mx - ux * hl - vx * hw) + ',' + round2(my - uy * hl - vy * hw) +
          ' L' + round2(mx - ux * hl + vx * hw) + ',' + round2(my - uy * hl + vy * hw) + ' Z',
          metal(uid), BRASS, 1.1, 0.96);
        body += circle(mx, my, 2, accent, null, 0, 0.75);
      }
      // The black heart of the mass, textured, not a flat disc.
      body += circle(cx + 6, ey + 4, 63, '#000000', CRIMSON, 2.2, 0.99);
      body += circle(cx + 6, ey + 4, 52, 'none', '#232c42', 1.4, 0.85);
      // Flesh lobes and rib arcs overlapping the heart's edge, so no clean
      // disc silhouette survives.
      body += ellipse(cx - 58, ey - 30, 34, 26, flesh(uid), '#05060a', 1.3, 0.99, 'rotate(-24 ' + (cx - 58) + ' ' + (ey - 30) + ')');
      body += ellipse(cx + 62, ey + 44, 36, 24, flesh(uid), '#05060a', 1.3, 0.99, 'rotate(18 ' + (cx + 62) + ' ' + (ey + 44) + ')');
      body += ellipse(cx + 30, ey - 62, 30, 20, flesh(uid), '#05060a', 1.3, 0.99, 'rotate(12 ' + (cx + 30) + ' ' + (ey - 62) + ')');
      for (let i = 0; i < 4; i++) {
        body += shape('M' + round2(cx - 66 + i * 8) + ',' + round2(ey + 30 - i * 16) + ' Q' +
          round2(cx - 30) + ',' + round2(ey + 44 - i * 18) + ' ' + round2(cx + 6) + ',' +
          round2(ey + 52 - i * 14), 'none', BONE, 3, 0.5);
      }
      body += taperedLimb(cx - 78, ey + 52, cx - 118, groundY + 6, -26, 17, uid, CRIMSON, rng);
      body += taperedLimb(cx + 84, ey - 40, cx + 124, ey - 96, 30, 14, uid, CRIMSON, rng);
      for (let i = 0; i < 5; i++) {
        const rr = 68 - i * 8; const a0 = rng() * Math.PI * 2;
        body += shape('M' + round2(cx + Math.cos(a0) * rr) + ',' + round2(ey + Math.sin(a0) * rr) +
          ' A' + rr + ',' + rr + ' 0 0 1 ' + round2(cx + Math.cos(a0 + rngRange(rng, 1.2, 2.4)) * rr) +
          ',' + round2(ey + Math.sin(a0 + 1.8) * rr), 'none', i % 2 ? CRIMSON : accent, 1.4, 0.4);
      }
      body += crackLines(cx + 6, ey + 4, 60, CRIMSON, rng, 7);
      for (let i = 0; i < 30; i++) {
        const a = rng() * Math.PI * 2; const rr = rngRange(rng, 76, 122);
        body += circle(cx + Math.cos(a) * rr, ey + Math.sin(a) * rr * 0.96, rngRange(rng, 0.6, 1.7),
          '#d7e2f0', null, 0, rngRange(rng, 0.3, 0.85));
      }
      // Inward-bending signal arcs dying at the rim.
      for (let i = 0; i < 5; i++) {
        const rr = 120 - i * 8; const a0 = rng() * Math.PI * 2;
        body += shape('M' + round2(cx + Math.cos(a0) * rr) + ',' + round2(ey + Math.sin(a0) * rr) +
          ' A' + rr + ',' + rr + ' 0 0 1 ' + round2(cx + Math.cos(a0 + 1.9) * (rr - 16)) + ',' +
          round2(ey + Math.sin(a0 + 1.9) * (rr - 16)), 'none', accent, 1.6, 0.42 - i * 0.05);
      }
      // The eye: one vast wound, offset in the mass, veined lids.
      body += organicEye(cx - 4, ey - 12, 60, CRIMSON, rng, true);
      body += shape('M' + (cx - 52) + ',' + (ey + 34) + ' L' + (cx - 16) + ',' + (ey + 34) +
        ' L' + (cx - 7) + ',' + (ey + 21) + ' L' + (cx + 2) + ',' + (ey + 43) + ' L' + (cx + 11) +
        ',' + (ey + 34) + ' L' + (cx + 48) + ',' + (ey + 34), 'none', accent, 2, 0.8);
      // Smaller eyes embedded asymmetrically in the flesh lobes.
      body += sensorEye(cx - 72, ey - 44, 6, accent);
      body += sensorEye(cx + 78, ey - 18, 5, CRIMSON);
      body += sensorEye(cx + 64, ey + 52, 6.4, accent);
      body += sensorEye(cx - 84, ey + 30, 4.6, CRIMSON);
      body += organicEye(cx + 44, ey - 62, 26, accent, rng, true);
      // Root tendrils gripping the earth in the foreground.
      for (let i = 0; i < 7; i++) {
        const t = i / 6 - 0.5;
        body += taperedLimb(cx + t * 120, ey + 66, cx + t * 212, groundY + 8, t * 52,
          16 - Math.abs(t) * 8, uid, CRIMSON, rng);
      }
      // Tiny ruined towers at its feet for scale.
      body += transmissionTower(24, groundY, 46, uid, accent, rng, true);
      body += transmissionTower(218, groundY, 56, uid, accent, rng, true);
      body += transmissionTower(192, groundY, 32, uid, accent, rng, false);
      body += debrisField(cx, groundY - 4, 108, 10, 18, rng);
      break;
    }
    default: {
      // Unknown entity: fused mass of flesh, plate and sensor eyes.
      for (let i = 0; i < 6; i++) {
        const t = i / 5 - 0.5;
        body += taperedLimb(cx + t * 70, 168, cx + t * 180, groundY, t * 40, 13, uid, accent, rng);
      }
      body += ellipse(cx, 124, 62, 58, flesh(uid), '#05060a', 1.4, 0.99);
      body += armourPlate([[cx - 58, 96], [cx - 16, 76], [cx - 8, 118], [cx - 52, 132]], uid, accent, rng);
      body += armourPlate([[cx + 58, 100], [cx + 20, 80], [cx + 14, 122], [cx + 54, 134]], uid, accent, rng);
      body += organicEye(cx, 108, 58, accent, rng, true);
      body += speakerCone(cx, 160, 19, uid, accent);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        body += sensorEye(cx + Math.cos(a) * 48, 124 + Math.sin(a) * 44, 4.6, i % 2 ? accent : CRIMSON);
      }
      body += antennaCrown(cx, 72, 40, 34, accent, rng, 5);
      break;
    }
  }

  const subjectScale = id === 'the-silence' ? 1 : isBoss ? 1.08 : isElite ? 1.1 : 1.13;
  svg += '<g transform="translate(' + cx + ' ' + groundY + ') scale(' + subjectScale +
    ') translate(' + (-cx) + ' ' + (-groundY) + ')">' + body + '</g>';
  if (isElite) {
    // Tarnished brass sigil of rank, etched rather than glowing.
    svg += shape('M' + (cx - 16) + ',26 L' + cx + ',12 L' + (cx + 16) + ',26 L' + cx + ',20 Z',
      'none', GOLD, 1.8, 0.85);
    svg += circle(cx, 10, 2.4, GOLD, null, 0, 0.9);
  }
  svg += presenceForeground(uid, W, H, groundY);
  svg += '</svg>';
  return svg;
}

// ---------- card artwork (viewBox 0 0 200 130) ----------
// Each card is a small collectible scene with foreground / midground /
// background depth: a large focal subject that reads at hand size, the effect
// told by what is happening in the scene, waveforms only as a secondary motif.
function cardEntityHead(cx, cy, size, c, torn) {
  let out = '';
  for (let i = 0; i < 4; i++) {
    const t = i / 3 - 0.5;
    out += taperedLimb(cx + t * size * 0.8, cy + size * 0.5, cx + t * size * 1.9,
      cy + size * 1.25, t * 22, 8, c.uid, c.a, c.rng);
  }
  // Vary the entity per card seed: flesh or bone, single eye, speaker maw.
  const variant = c.rng();
  out += biomechSkull(cx, cy, size, c.uid, c.a, c.rng, {
    cables: 3,
    flesh: variant < 0.42,
    singleEye: variant >= 0.42 && variant < 0.66,
    speakerMouth: variant >= 0.66 && variant < 0.84,
  });
  if (variant >= 0.84) {
    out += boneSpike(cx - size * 0.4, cy - size * 0.42, size * 0.5, -2.2, 6, c.uid);
    out += boneSpike(cx + size * 0.4, cy - size * 0.42, size * 0.42, -0.95, 6, c.uid);
  }
  if (torn) out += crackLines(cx, cy, size * 0.72, c.a, c.rng, 5);
  return out;
}
function shieldDome(cx, baseY, radius, c, broken) {
  let out = shape('M' + round2(cx - radius) + ',' + round2(baseY) + ' A' + radius + ',' + radius +
    ' 0 0 1 ' + round2(cx + radius) + ',' + round2(baseY) + ' Z', c.a, null, 0, 0.1);
  const rings = broken ? 2 : 3;
  for (let i = 0; i < rings; i++) {
    const rr = radius - i * radius * 0.2;
    out += shape('M' + round2(cx - rr) + ',' + round2(baseY) + ' A' + round2(rr) + ',' + round2(rr) +
      ' 0 0 1 ' + round2(cx + rr) + ',' + round2(baseY), 'none', i ? c.b : c.a, i ? 1.2 : 2,
      broken ? 0.55 : 0.85 - i * 0.18);
  }
  // Hexagonal plate seams across the dome.
  for (let i = -2; i <= 2; i++) {
    const hx = cx + i * radius * 0.36;
    const topY = baseY - Math.sqrt(Math.max(0, radius * radius - (i * radius * 0.36) ** 2));
    out += shape('M' + round2(hx) + ',' + round2(baseY) + ' L' + round2(hx) + ',' + round2(topY),
      'none', c.a, 0.9, 0.35);
  }
  out += shape('M' + round2(cx - radius * 0.86) + ',' + round2(baseY - radius * 0.5) + ' Q' + cx + ',' +
    round2(baseY - radius * 0.72) + ' ' + round2(cx + radius * 0.86) + ',' + round2(baseY - radius * 0.5),
    'none', c.a, 0.9, 0.35);
  return out;
}
function sonicArcs(x, y, dir, c, count, spread) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const rr = 14 + i * 15;
    const a0 = dir > 0 ? -spread : Math.PI - spread;
    const a1 = dir > 0 ? spread : Math.PI + spread;
    out += shape('M' + round2(x + Math.cos(a0) * rr) + ',' + round2(y + Math.sin(a0) * rr) +
      ' A' + rr + ',' + rr + ' 0 0 ' + (dir > 0 ? 1 : 0) + ' ' +
      round2(x + Math.cos(a1) * rr) + ',' + round2(y + Math.sin(a1) * rr),
      'none', i % 2 ? c.b : c.a, 2.2 - i * 0.3, 0.9 - i * 0.16);
  }
  return out;
}
function impactBurst(cx, cy, radius, c, rng) {
  let out = circle(cx, cy, radius * 0.5, 'url(#' + c.uid + 'core)');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + rngRange(rng, -0.35, 0.35);
    const r0 = radius * rngRange(rng, 0.32, 0.52); const r1 = radius * rngRange(rng, 0.66, 1.02);
    out += shape('M' + round2(cx + Math.cos(a) * r0) + ',' + round2(cy + Math.sin(a) * r0) + ' L' +
      round2(cx + Math.cos(a) * r1) + ',' + round2(cy + Math.sin(a) * r1),
      'none', i % 2 ? c.b : c.a, 1.5, 0.75);
  }
  return out;
}

const CARD_SCENE_PAINTERS = {
  // --- mandatory identity scenes ---
  shieldOperator(c) {
    // Static Barrier: holographic shield dome over an isolated operator,
    // impacts blooming on the outside of the dome.
    let out = transmissionTower(182, 112, 66, c.uid, c.b, c.rng, true);
    out += ellipse(94, 64, 74, 56, 'url(#' + c.uid + 'core)', null, 0, 0.3);
    out += operatorFigure(94, 116, 98, c.uid, c.a, c.rng, { kneel: true });
    out += shieldDome(94, 118, 66, c, false);
    out += impactBurst(40, 58, 21, c, c.rng);
    out += impactBurst(150, 42, 16, c, c.rng);
    out += debrisField(96, 118, 70, 6, 8, c.rng);
    return out;
  },
  ruptureEntity(c) {
    // Sonic Rupture: a sonic wave tearing a biomechanical entity apart.
    let out = operatorFigure(32, 116, 88, c.uid, c.b, c.rng, { raiseArm: true });
    out += sonicArcs(54, 54, 1, c, 4, 0.78);
    out += ellipse(150, 58, 52, 46, 'url(#' + c.uid + 'core)', null, 0, 0.34);
    out += cardEntityHead(150, 58, 64, c, true);
    out += crackLines(150, 58, 56, '#e6ddc8', c.rng, 7);
    out += debrisField(150, 62, 50, 40, 18, c.rng, FLESH);
    out += impactBurst(112, 56, 26, c, c.rng);
    return out;
  },
  singularity(c) {
    // Void Collapse: a miniature singularity swallowing matter and light.
    let out = '';
    out += ellipse(100, 62, 84, 54, 'url(#' + c.uid + 'core)', null, 0, 0.3);
    for (let i = 0; i < 5; i++) {
      const rr = 70 - i * 10;
      out += ellipse(100, 62, rr, rr * 0.34, 'none', i % 2 ? c.b : c.a, 1.6, 0.65 - i * 0.08,
        'rotate(-16 100 62)');
    }
    out += circle(100, 62, 35, '#000000', c.a, 2.6, 0.99);
    out += circle(100, 62, 27, 'none', '#ffffff', 1.2, 0.6);
    out += organicEye(100, 58, 40, CRIMSON, c.rng, true);
    // Debris spiralling in, a tower bending toward the core.
    for (let i = 0; i < 18; i++) {
      const a = c.rng() * Math.PI * 2; const rr = rngRange(c.rng, 34, 84);
      const x = 100 + Math.cos(a) * rr; const y = 62 + Math.sin(a) * rr * 0.72;
      out += shape('M' + round2(x) + ',' + round2(y) + ' l' + round2(rngRange(c.rng, 3, 8)) + ',' +
        round2(rngRange(c.rng, -3, 3)), 'none', BONE, 1.6, 0.8);
    }
    out += shape('M22,114 Q34,70 62,58 M178,114 Q166,74 140,60', 'none', '#39465e', 3, 0.9);
    out += debrisField(100, 116, 84, 7, 12, c.rng);
    return out;
  },
  ghostReceiver(c) {
    // Ghost Transmission: a translucent human signal rising from a broken receiver.
    let out = transmissionTower(172, 112, 66, c.uid, c.b, c.rng, true);
    out += ellipse(100, 58, 62, 54, 'url(#' + c.uid + 'core)', null, 0, 0.36);
    out += operatorFigure(100, 100, 104, c.uid, c.a, c.rng, { ghost: true });
    out += shape(waveformPath(58, 152, 62, 7, 3, 0.7, 'sine'), 'none', c.a, 1.3, 0.5);
    out += shape(waveformPath(64, 146, 82, 5, 4.2, 2, 'sine'), 'none', c.b, 1.1, 0.4);
    // Broken receiver in the foreground.
    out += rect(50, 90, 102, 30, metal(c.uid), '#04050a', 1.6, 0.99, 4);
    out += instrumentDial(78, 105, 13, c.a, -0.7);
    out += speakerCone(126, 105, 13, c.uid, c.a);
    out += crackLines(104, 100, 30, '#05070c', c.rng, 3);
    out += shape('M138,92 L160,62 L172,70', 'none', STEEL, 2.2, 0.95);
    out += heavyCable([[66, 116], [40, 124], [24, 114]], 3.4, c.a);
    return out;
  },
  reactor(c) {
    // Blackout Protocol: an unstable crimson reactor, operator at the lever.
    let out = rect(44, 8, 112, 108, metalV(c.uid), '#04050a', 1.6, 0.98, 6);
    out += ellipse(100, 60, 58, 52, 'url(#' + c.uid + 'core)', null, 0, 0.42);
    out += circle(100, 60, 45, '#160409', CRIMSON, 2.6, 0.99);
    out += circle(100, 60, 36, 'url(#' + c.uid + 'core)');
    out += circle(100, 60, 21, CRIMSON, '#05060a', 1.4, 0.95);
    out += organicEye(100, 60, 33, '#ffffff', c.rng, true);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      out += shape('M' + round2(100 + Math.cos(a) * 45) + ',' + round2(60 + Math.sin(a) * 45) + ' L' +
        round2(100 + Math.cos(a) * 53) + ',' + round2(60 + Math.sin(a) * 53), 'none', BRASS, 3, 0.95);
      out += circle(100 + Math.cos(a) * 55, 60 + Math.sin(a) * 55, 2.6, CRIMSON, null, 0, 0.9);
    }
    out += crackLines(100, 60, 52, CRIMSON, c.rng, 6);
    out += operatorFigure(30, 118, 84, c.uid, c.b, c.rng, { holdDevice: true });
    out += shape('M158,116 L166,84', 'none', STEEL, 3.4, 0.98);
    out += circle(167, 80, 5, CRIMSON, '#04050a', 1.2, 0.98);
    out += heavyCable([[148, 100], [176, 112], [188, 100]], 3.4, CRIMSON);
    return out;
  },
  echoArtifact(c) {
    // Infinite Echo: an ancient artefact repeating into dimensional reflections.
    let out = '';
    for (let i = 4; i >= 0; i--) {
      const x = 52 + i * 26; const hgt = 84 - i * 11; const baseY = 112 - i * 4;
      const alpha = 1 - i * 0.17;
      out += '<g opacity="' + round2(alpha) + '">';
      out += shape('M' + round2(x - 13) + ',' + baseY + ' L' + round2(x - 8) + ',' + round2(baseY - hgt) +
        ' L' + x + ',' + round2(baseY - hgt - 12) + ' L' + round2(x + 8) + ',' + round2(baseY - hgt) +
        ' L' + round2(x + 13) + ',' + baseY + ' Z', i === 0 ? metal(c.uid) : '#141b2c', GOLD, 1.3, 0.98);
      out += instrumentDial(x, baseY - hgt * 0.55, 8 - i * 0.8, c.a, i * 1.1);
      out += organicEye(x, baseY - hgt * 0.82, 15 - i * 1.6, c.a, c.rng, true);
      out += '</g>';
      if (i > 0) {
        out += shape('M' + round2(x - 14) + ',' + round2(baseY - hgt * 0.6) + ' Q' + round2(x - 26) + ',' +
          round2(baseY - hgt * 0.85) + ' ' + round2(x - 38) + ',' + round2(baseY - hgt * 0.62),
          'none', c.a, 1.2, 0.45);
      }
    }
    out += ellipse(100, 116, 86, 8, 'none', GOLD, 1.2, 0.5);
    out += ellipse(100, 116, 58, 5.4, 'none', c.a, 1, 0.45);
    return out;
  },
  // --- attack scenes ---
  sonicJab(c) {
    let out = operatorFigure(48, 116, 100, c.uid, c.a, c.rng, { raiseArm: true });
    out += sonicArcs(76, 50, 1, c, 4, 0.66);
    out += ellipse(160, 60, 44, 42, 'url(#' + c.uid + 'core)', null, 0, 0.36);
    out += cardEntityHead(160, 60, 56, c, true);
    out += crackLines(160, 60, 48, '#e6ddc8', c.rng, 5);
    out += impactBurst(124, 54, 24, c, c.rng);
    return out;
  },
  needleSwarm(c) {
    let out = cardEntityHead(142, 66, 48, c, true);
    for (let i = 0; i < 11; i++) {
      const y = 18 + i * 9.4; const x1 = 104 + c.rng() * 26;
      out += shape('M8,' + round2(y) + ' L' + round2(x1) + ',' + round2(58 + (y - 62) * 0.35),
        'none', i % 2 ? c.b : c.a, 1.7, 0.9);
      out += boneSpike(x1, 58 + (y - 62) * 0.35, 11, 0.1, 3.4, c.uid);
    }
    out += impactBurst(122, 60, 15, c, c.rng);
    return out;
  },
  carrierShards(c) {
    let out = transmissionTower(36, 114, 92, c.uid, c.a, c.rng, false);
    out += shape(waveformPath(44, 196, 62, 20, 2.6, 0.4, 'sine'), 'none', c.a, 2.4, 0.9);
    out += shape(waveformPath(44, 196, 62, 12, 4.4, 2.2, 'sine'), 'none', c.b, 1.5, 0.65);
    for (let i = 0; i < 9; i++) {
      const x = 66 + i * 15; const y = 62 - Math.sin(i / 8 * Math.PI * 2.6) * 18;
      out += shape('M' + x + ',' + round2(y - 7) + ' L' + (x + 6) + ',' + round2(y) + ' L' + x + ',' +
        round2(y + 7) + ' L' + (x - 5) + ',' + round2(y) + ' Z', metal(c.uid), c.a, 1, 0.97);
    }
    out += cardEntityHead(176, 96, 30, c, true);
    return out;
  },
  bassSpeaker(c) {
    let out = rect(24, 30, 62, 84, metalV(c.uid), '#04050a', 1.6, 0.99, 5);
    out += speakerCone(55, 60, 24, c.uid, c.a);
    out += speakerCone(55, 96, 15, c.uid, c.b);
    out += sonicArcs(92, 66, 1, c, 4, 0.85);
    out += shape('M96,116 L126,108 L142,116 L172,106 L196,114', 'none', '#05070c', 3, 0.9);
    out += crackLines(150, 112, 40, c.a, c.rng, 4);
    out += debrisField(150, 104, 44, 12, 12, c.rng);
    out += cardEntityHead(172, 52, 34, c, true);
    return out;
  },
  lanceBeam(c) {
    let out = operatorFigure(38, 114, 82, c.uid, c.b, c.rng, { raiseArm: true });
    out += shape('M62,44 L188,30', 'none', c.a, 5, 0.22);
    out += shape('M62,44 L188,30', 'none', '#ffffff', 1.8, 0.95);
    out += shape('M62,44 L188,30', 'none', c.a, 3, 0.7);
    out += cardEntityHead(164, 62, 46, c, true);
    out += impactBurst(168, 34, 22, c, c.rng);
    out += debrisField(164, 70, 36, 30, 12, c.rng, FLESH);
    return out;
  },
  spikeImpale(c) {
    let out = cardEntityHead(104, 76, 52, c, true);
    out += shape('M104,6 L112,58 L104,50 L96,58 Z', metal(c.uid), c.a, 1.4, 0.99);
    out += shape('M104,6 L104,50', 'none', '#ffffff', 1.6, 0.8);
    out += impactBurst(104, 54, 24, c, c.rng);
    out += crackLines(104, 80, 52, c.a, c.rng, 5);
    out += operatorFigure(176, 114, 62, c.uid, c.b, c.rng, {});
    return out;
  },
  hissStorm(c) {
    let out = cardEntityHead(100, 70, 50, c, true);
    for (let i = 0; i < 26; i++) {
      const x = c.rng() * 200; const y = c.rng() * 118;
      out += shape('M' + round2(x) + ',' + round2(y) + ' l' + round2(rngRange(c.rng, 8, 26)) + ',' +
        round2(rngRange(c.rng, -4, 4)), 'none', c.rng() < 0.4 ? c.a : '#cdd8ea', 1.2, rngRange(c.rng, 0.3, 0.8));
    }
    out += shape(waveformPath(6, 194, 112, 8, 7, 1, 'square'), 'none', c.a, 1.6, 0.6);
    return out;
  },
  antennaSweep(c) {
    let out = ellipse(58, 62, 42, 34, metal(c.uid), '#04050a', 1.6, 0.99, 'rotate(-18 58 62)');
    out += ellipse(58, 62, 30, 23, 'none', '#2a3448', 1.3, 0.85, 'rotate(-18 58 62)');
    out += shape('M58,96 L48,116 M58,96 L72,116', 'none', '#39465e', 3.4, 0.98);
    out += organicEye(66, 56, 32, c.a, c.rng, false);
    out += shape('M84,44 L196,14 L196,104 L88,84 Z', c.a, null, 0, 0.13);
    out += shape('M84,44 L196,14 M88,84 L196,104', 'none', c.a, 1.6, 0.7);
    out += cardEntityHead(158, 44, 30, c, true);
    out += cardEntityHead(170, 90, 26, c, true);
    return out;
  },
  harmonicRings(c) {
    let out = instrumentDial(100, 62, 34, c.a, 0.8);
    for (let i = 0; i < 4; i++) {
      out += circle(100, 62, 42 + i * 13, 'none', i % 2 ? c.b : c.a, 1.6, 0.65 - i * 0.12);
    }
    out += cardEntityHead(100, 62, 34, c, true);
    out += operatorFigure(28, 114, 64, c.uid, c.b, c.rng, { raiseArm: true });
    out += operatorFigure(176, 114, 64, c.uid, c.b, c.rng, { flip: true });
    return out;
  },
  drillMonolith(c) {
    let out = shape('M128,114 L138,22 L172,14 L184,114 Z', metalV(c.uid), '#04050a', 1.5, 0.99);
    out += organicEye(156, 48, 30, CRIMSON, c.rng, true);
    out += crackLines(150, 76, 34, c.a, c.rng, 5);
    out += shape('M22,62 L118,62 L104,48 L118,62 L104,76 Z', metal(c.uid), c.a, 1.5, 0.99);
    for (let i = 0; i < 5; i++) {
      const x = 44 + i * 16;
      out += shape('M' + x + ',50 Q' + (x + 8) + ',62 ' + x + ',74', 'none', c.a, 2, 0.85);
    }
    out += impactBurst(122, 62, 20, c, c.rng);
    out += operatorFigure(30, 114, 58, c.uid, c.b, c.rng, { holdDevice: true });
    return out;
  },
  piercingPlates(c) {
    let out = '';
    for (let i = 0; i < 3; i++) {
      const x = 92 + i * 34;
      out += armourPlate([[x, 26], [x + 24, 20], [x + 28, 104], [x + 4, 112]], c.uid, c.b, c.rng);
      out += circle(x + 15, 62, 7, '#05060a', c.a, 1.4, 0.98);
    }
    out += shape('M8,62 L196,62', 'none', c.a, 6, 0.2);
    out += shape('M8,62 L196,62', 'none', '#ffffff', 2, 0.95);
    out += cardEntityHead(182, 96, 28, c, true);
    out += operatorFigure(28, 114, 66, c.uid, c.b, c.rng, { raiseArm: true });
    return out;
  },
  tripleImpact(c) {
    let out = cardEntityHead(150, 68, 48, c, true);
    const hits = [[112, 34], [98, 66], [118, 96]];
    for (const [hx, hy] of hits) {
      out += shape('M14,' + round2(hy - 16) + ' L' + hx + ',' + hy, 'none', c.a, 2.4, 0.9);
      out += impactBurst(hx, hy, 18, c, c.rng);
    }
    out += operatorFigure(30, 114, 70, c.uid, c.b, c.rng, { holdDevice: true });
    return out;
  },
  choirKnives(c) {
    let out = '';
    for (let i = 0; i < 5; i++) {
      const x = 34 + i * 34; const y = 44 + (i % 2) * 16;
      out += robedBody(x, 114, 66 - (i % 2) * 8, c.uid, c.a, c.rng, { wide: 0.36 });
      out += speakerCone(x, y + 22, 11, c.uid, c.a);
      out += shape('M' + x + ',' + (y - 16) + ' L' + (x + 7) + ',' + (y + 2) + ' L' + x + ',' + (y - 4) +
        ' L' + (x - 7) + ',' + (y + 2) + ' Z', metal(c.uid), c.a, 1.2, 0.99);
      out += sensorEye(x, y + 6, 3.6, CRIMSON);
    }
    out += shape(waveformPath(10, 190, 24, 8, 3.6, 0.5, 'spike'), 'none', c.a, 1.7, 0.7);
    return out;
  },
  skylineScream(c) {
    let out = '';
    for (let i = 0; i < 8; i++) {
      const x = 6 + i * 25; const hgt = 44 + c.rng() * 44;
      out += rect(x, 114 - hgt, 20, hgt, '#0a0e1a', '#1c2438', 1, 0.98);
      for (let wnd = 0; wnd < 5; wnd++) {
        if (c.rng() < 0.45) {
          out += rect(x + 4 + (wnd % 2) * 8, 114 - hgt + 7 + Math.floor(wnd / 2) * 13, 5, 7,
            c.a, null, 0, 0.5);
        }
      }
      out += shape('M' + (x + 10) + ',' + round2(114 - hgt) + ' L' + (x + 10) + ',' + round2(100 - hgt),
        'none', '#39465e', 1.8, 0.95);
    }
    // A mouth opening in the sky above the skyline.
    out += ellipse(100, 34, 46, 24, '#160409', CRIMSON, 2, 0.98);
    for (let i = 0; i < 9; i++) {
      const tx = 62 + i * 9.4;
      out += shape('M' + round2(tx) + ',16 l4,14 l4,-14 Z', '#9a8c6e', null, 0, 0.94);
      out += shape('M' + round2(tx + 2) + ',52 l3.6,-12 l3.6,12 Z', '#9a8c6e', null, 0, 0.88);
    }
    out += organicEye(100, 34, 28, CRIMSON, c.rng, true);
    out += sonicArcs(100, 58, 1, c, 3, 1.1);
    return out;
  },
  overloadCapacitor(c) {
    let out = rect(58, 16, 84, 96, metalV(c.uid), '#04050a', 1.6, 0.99, 8);
    out += rect(80, 6, 40, 13, metal(c.uid), '#04050a', 1.4, 0.99, 3);
    out += ellipse(100, 60, 56, 50, 'url(#' + c.uid + 'core)', null, 0, 0.3);
    out += circle(100, 60, 33, 'url(#' + c.uid + 'core)');
    out += shape('M108,26 L84,64 L99,64 L89,96 L120,54 L103,54 Z', '#ffffff', c.a, 1.6, 0.98);
    out += crackLines(100, 60, 56, c.a, c.rng, 7);
    out += impactBurst(100, 60, 42, c, c.rng);
    out += operatorFigure(28, 116, 80, c.uid, c.b, c.rng, { holdDevice: true });
    out += cardEntityHead(174, 74, 42, c, true);
    return out;
  },
  crossTalk(c) {
    let out = transmissionTower(38, 114, 96, c.uid, c.a, c.rng, false);
    out += transmissionTower(164, 114, 96, c.uid, c.b, c.rng, false);
    out += shape('M44,30 Q100,64 158,30', 'none', c.a, 2.2, 0.9);
    out += shape('M44,44 Q100,10 158,44', 'none', c.b, 2.2, 0.9);
    out += impactBurst(100, 40, 22, c, c.rng);
    out += cardEntityHead(100, 92, 36, c, true);
    return out;
  },
  // --- defense scenes ---
  groundLoop(c) {
    let out = operatorFigure(100, 110, 78, c.uid, c.a, c.rng, { kneel: true });
    out += ellipse(100, 112, 72, 12, 'none', c.a, 2.4, 0.9);
    out += ellipse(100, 112, 50, 8, 'none', c.b, 1.6, 0.7);
    for (let i = 0; i < 8; i++) {
      const x = 34 + i * 19;
      out += shape('M' + x + ',112 L' + x + ',98', 'none', BRASS, 2.6, 0.95);
      out += circle(x, 96, 2.4, c.a, null, 0, 0.85);
    }
    out += heavyCable([[58, 112], [30, 124], [12, 112]], 3.6, c.a);
    out += cardEntityHead(178, 52, 30, c, false);
    return out;
  },
  dampeningDome(c) {
    let out = cardEntityHead(100, 78, 48, c, false);
    out += shieldDome(100, 116, 62, c, false);
    out += shape(waveformPath(58, 142, 44, 4, 2, 0.4, 'sine'), 'none', c.b, 1.8, 0.8);
    out += operatorFigure(28, 114, 62, c.uid, c.a, c.rng, { raiseArm: true });
    return out;
  },
  shelterBunker(c) {
    let out = shape('M34,114 L34,62 Q100,6 166,62 L166,114 L140,114 L140,72 Q100,40 60,72 L60,114 Z',
      metalV(c.uid), '#04050a', 1.6, 0.99);
    for (let i = 0; i < 5; i++) {
      out += shape('M' + (48 + i * 26) + ',114 L' + (48 + i * 26) + ',' + (58 - Math.abs(i - 2) * -6),
        'none', '#05070c', 2, 0.6);
    }
    out += operatorFigure(100, 114, 72, c.uid, c.a, c.rng, { kneel: true });
    out += circle(100, 44, 5, c.a, null, 0, 0.9);
    out += cardEntityHead(182, 66, 28, c, false);
    out += debrisField(100, 118, 80, 5, 10, c.rng);
    return out;
  },
  faradayVeil(c) {
    let out = operatorFigure(100, 114, 84, c.uid, c.a, c.rng, {});
    for (let i = 0; i < 9; i++) {
      const x = 44 + i * 14;
      out += shape('M' + x + ',18 Q' + (x + 6) + ',66 ' + x + ',114', 'none', c.a, 1.2, 0.55);
    }
    for (let i = 0; i < 6; i++) {
      const y = 26 + i * 16;
      out += shape('M42,' + y + ' Q100,' + (y + 10) + ' 158,' + y, 'none', c.b, 1, 0.4);
    }
    out += impactBurst(52, 44, 14, c, c.rng);
    out += impactBurst(150, 70, 12, c, c.rng);
    return out;
  },
  groundedBreath(c) {
    let out = circle(100, 62, 34, 'url(#' + c.uid + 'core)', null, 0, 0.55);
    out += operatorFigure(100, 112, 86, c.uid, c.a, c.rng, { kneel: true });
    for (let i = 0; i < 3; i++) {
      out += ellipse(100, 112, 34 + i * 20, 6 + i * 3.4, 'none', i % 2 ? c.b : c.a, 1.6, 0.7 - i * 0.16);
    }
    out += shape(waveformPath(52, 148, 34, 6, 1.8, 0.5, 'sine'), 'none', c.a, 1.8, 0.85);
    out += debrisField(100, 118, 76, 5, 8, c.rng);
    return out;
  },
  counterReflect(c) {
    let out = operatorFigure(58, 114, 80, c.uid, c.a, c.rng, {});
    out += shieldDome(58, 116, 48, c, false);
    out += shape('M168,34 L104,58', 'none', CRIMSON, 3, 0.9);
    out += shape('M104,58 L176,86', 'none', c.b, 3.4, 0.95);
    out += impactBurst(104, 58, 18, c, c.rng);
    out += cardEntityHead(172, 92, 36, c, true);
    return out;
  },
  ironChoir(c) {
    let out = '';
    for (let i = 0; i < 4; i++) {
      const x = 34 + i * 44;
      out += rect(x - 17, 34, 34, 80, metalV(c.uid), '#04050a', 1.5, 0.99, 4);
      out += speakerCone(x, 62, 13, c.uid, c.a);
      out += sensorEye(x, 42, 4, c.a);
      out += shape('M' + (x - 12) + ',96 L' + (x + 12) + ',96', 'none', BRASS, 2.4, 0.9);
    }
    out += operatorFigure(100, 114, 56, c.uid, c.b, c.rng, { kneel: true });
    out += shieldDome(100, 116, 88, c, false);
    return out;
  },
  bulwarkWall(c) {
    let out = shape('M18,114 L26,44 L174,44 L182,114 Z', metalV(c.uid), '#04050a', 1.6, 0.99);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        out += armourPlate([[30 + col * 29, 54 + row * 20], [56 + col * 29, 54 + row * 20],
          [58 + col * 29, 70 + row * 20], [32 + col * 29, 70 + row * 20]], c.uid, c.a, c.rng);
      }
    }
    out += transmissionTower(100, 48, 40, c.uid, c.a, c.rng, false);
    out += speakerCone(100, 84, 16, c.uid, c.a);
    out += impactBurst(44, 58, 14, c, c.rng);
    out += impactBurst(160, 70, 12, c, c.rng);
    return out;
  },
  resonantAegis(c) {
    let out = operatorFigure(100, 114, 76, c.uid, c.b, c.rng, { kneel: true });
    const shield = 'M100,12 L152,30 L152,68 Q152,102 100,120 Q48,102 48,68 L48,30 Z';
    out += shape(shield, c.a, null, 0, 0.1);
    out += shape(shield, 'none', GOLD, 2.6, 0.95);
    out += shape('M100,24 L140,38 L140,66 Q140,94 100,108 Q60,94 60,66 L60,38 Z', 'none', c.a, 1.8, 0.85);
    out += instrumentDial(100, 38, 13, c.a, 0.7);
    out += impactBurst(58, 40, 13, c, c.rng);
    out += impactBurst(146, 52, 11, c, c.rng);
    return out;
  },
  mirrorReflect(c) {
    let out = rect(88, 14, 26, 100, '#aebfd2', BRASS, 2.2, 0.32, 4);
    out += crackLines(100, 60, 34, '#dfe9f4', c.rng, 4);
    out += operatorFigure(46, 114, 80, c.uid, c.a, c.rng, {});
    out += operatorFigure(156, 114, 80, c.uid, c.b, c.rng, { ghost: true, flip: true });
    out += shape('M66,52 L92,58 L136,44', 'none', c.a, 2.6, 0.95);
    out += impactBurst(94, 58, 15, c, c.rng);
    return out;
  },
  // --- manipulation / echo scenes ---
  tuningFork(c) {
    let out = shape('M92,114 L95,62 L88,62 L84,12 L94,12 L97,52 L103,52 L106,12 L116,12 L112,62 L105,62 L108,114 Z',
      brass(c.uid), '#14100a', 1.5, 0.99);
    out += shape('M89,18 L92,56 M111,18 L108,56', 'none', '#14100a', 1.6, 0.65);
    out += circle(100, 66, 8, c.a, null, 0, 0.9);
    for (let i = 0; i < 3; i++) {
      out += circle(100, 40, 30 + i * 17, 'none', i % 2 ? c.b : c.a, 1.6, 0.6 - i * 0.14);
    }
    out += operatorFigure(36, 114, 68, c.uid, c.b, c.rng, { raiseArm: true });
    out += debrisField(100, 118, 70, 5, 9, c.rng);
    return out;
  },
  phaseSplit(c) {
    let out = operatorFigure(72, 114, 88, c.uid, c.a, c.rng, { ghost: true });
    out += operatorFigure(104, 114, 88, c.uid, c.b, c.rng, { ghost: true, flip: true });
    out += operatorFigure(88, 114, 92, c.uid, c.a, c.rng, { holdDevice: true });
    out += shape('M30,30 L170,22 M24,96 L176,104', 'none', c.a, 1.4, 0.5);
    out += crackLines(88, 60, 52, c.b, c.rng, 4);
    return out;
  },
  whiteNoise(c) {
    let out = cardEntityHead(100, 68, 52, c, false);
    for (let i = 0; i < 52; i++) {
      out += rect(c.rng() * 196, c.rng() * 122, rngRange(c.rng, 2, 7), rngRange(c.rng, 1.4, 3.4),
        c.rng() < 0.35 ? c.a : '#cdd8ea', null, 0, rngRange(c.rng, 0.2, 0.75));
    }
    out += operatorFigure(34, 114, 62, c.uid, c.b, c.rng, { holdDevice: true });
    return out;
  },
  bandHopper(c) {
    let out = '';
    const bands = [BAND_COLORS.low, BAND_COLORS.mid, BAND_COLORS.high];
    for (let i = 0; i < 3; i++) {
      const x = 34 + i * 58; const y = 102 - i * 26;
      out += shape('M' + (x - 30) + ',' + y + ' L' + (x + 30) + ',' + y + ' L' + (x + 20) + ',' +
        (y + 13) + ' L' + (x - 20) + ',' + (y + 13) + ' Z', metal(c.uid), '#04050a', 1.4, 0.99);
      out += shape('M' + (x - 30) + ',' + y + ' L' + (x + 30) + ',' + y, 'none', bands[i], 2.2, 0.85);
      out += shape(waveformPath(x - 20, x + 20, y - 5, 3.6, 1.6 + i, i, 'sine'), 'none', bands[i], 1.6, 0.8);
      out += heavyCable([[x - 14, y + 13], [x - 20, y + 30]], 2.6, bands[i]);
    }
    out += operatorFigure(92, 76, 72, c.uid, c.a, c.rng, { raiseArm: true });
    out += shape('M40,92 Q70,40 92,52 Q124,30 150,44', 'none', c.a, 1.6, 0.6);
    return out;
  },
  echoChamber(c) {
    let out = circle(100, 64, 54, '#0a0e1a', BRASS, 2.4, 0.98);
    out += circle(100, 64, 44, 'none', '#2a3448', 1.6, 0.9);
    out += circle(100, 64, 34, 'none', c.a, 1.4, 0.55);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      out += shape('M' + round2(100 + Math.cos(a) * 44) + ',' + round2(64 + Math.sin(a) * 44) + ' L' +
        round2(100 + Math.cos(a) * 54) + ',' + round2(64 + Math.sin(a) * 54), 'none', BRASS, 2, 0.8);
    }
    out += operatorFigure(100, 104, 66, c.uid, c.a, c.rng, { ghost: true });
    out += operatorFigure(76, 104, 58, c.uid, c.b, c.rng, { ghost: true });
    out += operatorFigure(126, 104, 58, c.uid, c.b, c.rng, { ghost: true, flip: true });
    return out;
  },
  tapeReplay(c) {
    let out = rect(34, 26, 132, 78, metalV(c.uid), '#04050a', 1.6, 0.99, 6);
    for (const rx of [72, 128]) {
      out += circle(rx, 62, 24, '#0a0d15', STEEL, 1.8, 0.99);
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI * 2 / 3 + 0.5;
        out += circle(rx + Math.cos(a) * 13, 62 + Math.sin(a) * 13, 6.4, '#05070c', STEEL, 1, 0.98);
      }
      out += circle(rx, 62, 4.4, c.a, null, 0, 0.9);
    }
    out += shape('M72,86 L128,86', 'none', '#2a2118', 4, 0.98);
    out += shape(waveformPath(52, 148, 96, 4, 3, 0.6, 'sine'), 'none', c.a, 1.7, 0.9);
    out += operatorFigure(100, 122, 44, c.uid, c.b, c.rng, { ghost: true });
    return out;
  },
  relayChain(c) {
    let out = '';
    const pts = [[28, 104], [72, 76], [116, 92], [160, 56]];
    for (let i = 0; i < pts.length; i++) {
      out += transmissionTower(pts[i][0], 114, 114 - pts[i][1] + 34, c.uid, i % 2 ? c.b : c.a, c.rng, i === 2);
      if (i > 0) {
        out += shape('M' + pts[i - 1][0] + ',' + (pts[i - 1][1] - 30) + ' Q' +
          ((pts[i - 1][0] + pts[i][0]) / 2) + ',' + (Math.min(pts[i - 1][1], pts[i][1]) - 52) + ' ' +
          pts[i][0] + ',' + (pts[i][1] - 30), 'none', c.a, 1.8, 0.85);
        out += circle((pts[i - 1][0] + pts[i][0]) / 2, Math.min(pts[i - 1][1], pts[i][1]) - 42, 3, c.a, null, 0, 0.9);
      }
    }
    out += operatorFigure(188, 114, 54, c.uid, c.b, c.rng, { ghost: true });
    return out;
  },
  echoManipulation(c) {
    let out = instrumentDial(100, 60, 40, c.a, -0.7);
    for (let i = 0; i < 3; i++) {
      out += circle(100, 60, 48 + i * 13, 'none', i % 2 ? c.b : c.a, 1.5, 0.55 - i * 0.13);
    }
    out += operatorFigure(100, 118, 58, c.uid, c.b, c.rng, { ghost: true, raiseArm: true });
    out += shape(waveformPath(24, 176, 108, 7, 2.6, 0.8, 'sine'), 'none', c.a, 1.8, 0.8);
    return out;
  },
  secondTower(c) {
    let out = transmissionTower(58, 114, 98, c.uid, c.a, c.rng, false);
    out += transmissionTower(146, 114, 98, c.uid, c.b, c.rng, false);
    out += shape('M62,26 Q100,52 142,26', 'none', c.a, 2.2, 0.9);
    out += shape('M62,38 Q100,66 142,38', 'none', c.b, 1.7, 0.75);
    out += operatorFigure(58, 118, 46, c.uid, c.a, c.rng, { ghost: true });
    out += operatorFigure(146, 118, 46, c.uid, c.b, c.rng, { ghost: true, flip: true });
    out += impactBurst(100, 44, 16, c, c.rng);
    return out;
  },
  deadChannel(c) {
    let out = rect(44, 18, 112, 84, '#05070d', '#232c42', 2, 0.99, 5);
    out += shape('M56,60 L144,60', 'none', '#8a93b8', 2.4, 0.9);
    out += shape('M58,30 L142,92 M142,30 L58,92', 'none', CRIMSON, 2.6, 0.65);
    out += cardEntityHead(100, 62, 36, c, false);
    out += operatorFigure(28, 114, 64, c.uid, c.a, c.rng, { holdDevice: true });
    out += shape('M160,114 L176,84', 'none', STEEL, 3, 0.95);
    out += circle(178, 80, 4.4, CRIMSON, null, 0, 0.85);
    return out;
  },
  siphonTube(c) {
    let out = cardEntityHead(52, 62, 48, c, false);
    out += operatorFigure(162, 114, 82, c.uid, c.b, c.rng, { holdDevice: true });
    out += heavyCable([[76, 66], [112, 40], [146, 62]], 7, c.a);
    out += heavyCable([[76, 78], [114, 104], [146, 88]], 5, c.b);
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      out += circle(82 + t * 58, 60 - Math.sin(t * Math.PI) * 16, 3.4, c.a, null, 0, 0.95);
    }
    out += impactBurst(150, 70, 14, c, c.rng);
    return out;
  },
  exposedCore(c) {
    let out = cardEntityHead(100, 66, 56, c, true);
    out += circle(100, 76, 20, 'url(#' + c.uid + 'core)');
    out += instrumentDial(100, 76, 13, c.a, 1.2);
    out += shape('M44,24 L84,58 M156,24 L116,58 M44,108 L84,88 M156,108 L116,88',
      'none', c.a, 1.6, 0.8);
    for (const [tx, ty] of [[44, 24], [156, 24], [44, 108], [156, 108]]) {
      out += circle(tx, ty, 3.4, c.a, null, 0, 0.9);
    }
    return out;
  },
  weakeningHum(c) {
    let out = cardEntityHead(104, 82, 50, c, false);
    out += shape(waveformPath(16, 184, 34, 9, 2.2, 0.5, 'sine'), 'none', c.a, 2.2, 0.9);
    out += shape(waveformPath(16, 184, 48, 6, 3.2, 2, 'sine'), 'none', c.b, 1.6, 0.7);
    out += operatorFigure(30, 114, 66, c.uid, c.b, c.rng, { raiseArm: true });
    out += debrisField(104, 118, 60, 5, 9, c.rng);
    return out;
  },
  perfectTuning(c) {
    let out = instrumentDial(100, 62, 42, GOLD, -Math.PI / 2);
    out += circle(100, 62, 52, 'none', GOLD, 1.6, 0.7);
    out += circle(100, 62, 62, 'none', c.a, 1.2, 0.45);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      out += shape('M' + round2(100 + Math.cos(a) * 52) + ',' + round2(62 + Math.sin(a) * 52) + ' L' +
        round2(100 + Math.cos(a) * 62) + ',' + round2(62 + Math.sin(a) * 62), 'none', GOLD, 1.8, 0.8);
    }
    out += shape('M100,6 L100,20', 'none', '#ffffff', 2.4, 0.95);
    out += operatorFigure(100, 120, 52, c.uid, c.a, c.rng, { ghost: true, kneel: true });
    return out;
  },
  // --- corruption scenes ---
  deadAirRoom(c) {
    let out = rect(30, 16, 140, 88, '#070a12', '#232c42', 1.6, 0.98, 4);
    out += shape('M44,60 L156,60', 'none', '#8a93b8', 2.2, 0.95);
    out += operatorFigure(72, 106, 62, c.uid, c.b, c.rng, { ghost: true, kneel: true });
    out += chairSilhouette(108, 104, c);
    out += heavyCable([[52, 16], [58, 44], [50, 66]], 3, c.b);
    out += rect(118, 76, 34, 28, metal(c.uid), '#04050a', 1.3, 0.99, 3);
    out += instrumentDial(135, 90, 9, '#8a93b8', 2.6);
    out += shape('M146,76 L162,50', 'none', STEEL, 2, 0.9);
    out += circle(100, 34, 4, CRIMSON, null, 0, 0.7);
    return out;
  },
  staticBloom(c) {
    let out = '';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const px = 100 + Math.cos(a) * 34; const py = 62 + Math.sin(a) * 30;
      out += shape('M100,62 Q' + round2(px) + ',' + round2(py - 16) + ' ' +
        round2(100 + Math.cos(a) * 52) + ',' + round2(62 + Math.sin(a) * 46) + ' Q' +
        round2(px + 12) + ',' + round2(py + 10) + ' 100,62 Z', flesh(c.uid), '#05060a', 1.3, 0.97);
      out += sensorEye(px, py, 4.4, i % 2 ? c.a : CRIMSON);
    }
    out += organicEye(100, 62, 42, CRIMSON, c.rng, true);
    out += taperedLimb(100, 92, 88, 118, -8, 12, c.uid, c.a, c.rng);
    out += debrisField(100, 118, 76, 6, 10, c.rng, FLESH);
    return out;
  },
  bloodHeart(c) {
    let out = shape('M98,112 C66,92 54,64 64,44 C72,28 92,26 100,40 C106,28 126,24 136,38 C150,58 138,92 104,110 Q100,113 98,112 Z',
      flesh(c.uid), BLOOD, 1.8, 0.99);
    out += shape('M72,48 Q84,74 92,100 M128,44 Q124,76 110,102', 'none', '#160409', 2.4, 0.65);
    out += shape('M84,38 Q76,18 88,8 M108,34 Q118,14 132,10 M100,44 L100,16', 'none', BLOOD, 5, 0.9);
    out += instrumentDial(100, 66, 19, CRIMSON, 0.6);
    out += shape(waveformPath(34, 166, 66, 13, 2.8, 0.4, 'spike'), 'none', CRIMSON, 2, 0.85);
    out += heavyCable([[70, 92], [40, 110], [22, 100]], 4, CRIMSON);
    out += heavyCable([[130, 92], [162, 110], [180, 98]], 4, CRIMSON);
    return out;
  },
  graveAntennas(c) {
    let out = ellipse(168, 30, 24, 24, '#d8cdb2', null, 0, 0.8);
    out += ellipse(158, 24, 20, 20, '#0a0d18', null, 0, 0.9);
    const graves = [[30, 62], [62, 48], [96, 70], [130, 54], [164, 76]];
    for (const [gx, gh] of graves) {
      out += shape('M' + (gx - 11) + ',114 L' + (gx - 11) + ',' + (114 - gh + 12) + ' Q' + gx + ',' +
        (114 - gh - 6) + ' ' + (gx + 11) + ',' + (114 - gh + 12) + ' L' + (gx + 11) + ',114 Z',
        metalV(c.uid), '#04050a', 1.4, 0.99);
      out += shape('M' + gx + ',' + (114 - gh + 8) + ' L' + gx + ',' + (96 - gh),
        'none', '#39465e', 2.2, 0.95);
      out += circle(gx, 94 - gh, 2.4, c.a, null, 0, 0.85);
      out += sensorEye(gx, 114 - gh + 24, 4, CRIMSON);
    }
    out += shape(waveformPath(10, 190, 108, 6, 2.4, 0.6, 'sine'), 'none', c.a, 1.7, 0.75);
    out += operatorFigure(100, 120, 48, c.uid, c.b, c.rng, { ghost: true, kneel: true });
    return out;
  },
  // --- legendary scenes ---
  feedbackOuroboros(c) {
    let out = '';
    out += circle(100, 62, 46, 'none', GOLD, 2.2, 0.7);
    out += circle(100, 62, 38, 'none', c.a, 1.6, 0.6);
    // Serpent of cable biting its own tail around a reactor core.
    out += shape('M100,16 A46,46 0 1 1 62,92', 'none', '#4a2c38', 15, 0.99);
    out += shape('M100,16 A46,46 0 1 1 62,92', 'none', '#7a4a5c', 6, 0.85);
    out += shape('M100,16 A46,46 0 1 1 62,92', 'none', c.a, 1.4, 0.5);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.4;
      out += shape('M' + round2(100 + Math.cos(a) * 39) + ',' + round2(62 + Math.sin(a) * 39) + ' L' +
        round2(100 + Math.cos(a) * 53) + ',' + round2(62 + Math.sin(a) * 53), 'none', '#120a10', 2, 0.7);
      if (i % 2 === 0) out += sensorEye(100 + Math.cos(a) * 46, 62 + Math.sin(a) * 46, 3.4, c.a);
    }
    out += biomechSkull(66, 94, 34, c.uid, c.a, c.rng, { cables: 2, flesh: true });
    out += circle(100, 62, 26, 'url(#' + c.uid + 'core)');
    out += instrumentDial(100, 62, 17, GOLD, 0.9);
    out += operatorFigure(100, 122, 46, c.uid, c.b, c.rng, { ghost: true, kneel: true });
    return out;
  },
  cathedralStatic(c) {
    let out = '';
    for (const x of [26, 62, 138, 174]) {
      out += rect(x - 9, 30, 18, 84, metalV(c.uid), '#04050a', 1.4, 0.99);
      out += rect(x - 13, 22, 26, 10, metal(c.uid), BRASS, 1.2, 0.99);
      out += speakerCone(x, 58, 9, c.uid, c.a);
    }
    out += shape('M17,34 Q100,-16 183,34', 'none', BRASS, 3, 0.9);
    out += shape('M40,40 Q100,2 160,40', 'none', c.a, 1.6, 0.6);
    out += organicEye(100, 44, 52, c.a, c.rng, true);
    out += operatorFigure(100, 116, 74, c.uid, c.b, c.rng, { kneel: true });
    out += shieldDome(100, 118, 52, c, false);
    out += shape(waveformPath(30, 170, 96, 6, 3, 0.5, 'sine'), 'none', c.a, 1.6, 0.7);
    return out;
  },
  silenceShatter(c) {
    let out = circle(100, 52, 42, '#000000', CRIMSON, 2.2, 0.99);
    out += organicEye(100, 42, 40, CRIMSON, c.rng, true);
    out += crackLines(100, 52, 56, '#ffffff', c.rng, 8);
    out += shape('M100,96 L100,64', 'none', '#ffffff', 4, 0.95);
    out += shape('M100,96 L100,64', 'none', c.a, 9, 0.3);
    out += operatorFigure(100, 122, 80, c.uid, c.a, c.rng, { raiseArm: true });
    out += debrisField(100, 58, 78, 44, 18, c.rng, '#141b2c');
    out += impactBurst(100, 70, 26, c, c.rng);
    return out;
  },
};
function chairSilhouette(cx, baseY, c) {
  return shape('M' + (cx - 14) + ',' + baseY + ' L' + (cx - 14) + ',' + (baseY - 44) + ' L' + (cx + 10) +
    ',' + (baseY - 44) + ' L' + (cx + 10) + ',' + (baseY - 20) + ' L' + (cx + 16) + ',' + (baseY - 20) +
    ' L' + (cx + 16) + ',' + baseY + ' L' + (cx + 8) + ',' + baseY + ' L' + (cx + 8) + ',' + (baseY - 12) +
    ' L' + (cx - 6) + ',' + (baseY - 12) + ' L' + (cx - 6) + ',' + baseY + ' Z',
    '#0a0e1a', '#232c42', 1.3, 0.98);
}

// Every one of the 54 cards maps to a distinct scene + environment mood.
const CARD_SCENES = {
  'sonic-jab': ['sonicJab', 'station'], 'static-barrier': ['shieldOperator', 'ruin'],
  'echo-manipulation': ['echoManipulation', 'station'], 'overload': ['overloadCapacitor', 'station'],
  'dead-air': ['deadAirRoom', 'station'], 'bass-pulse': ['bassSpeaker', 'ruin'],
  'needle-burst': ['needleSwarm', 'field'], 'carrier-wave': ['carrierShards', 'field'],
  'ground-loop': ['groundLoop', 'field'], 'dampening-field': ['dampeningDome', 'station'],
  'signal-spike': ['spikeImpale', 'ruin'], 'tuning-fork': ['tuningFork', 'cathedral'],
  'phase-shift': ['phaseSplit', 'void'], 'hiss-static': ['hissStorm', 'station'],
  'low-end-shelter': ['shelterBunker', 'ruin'], 'treble-lance': ['lanceBeam', 'field'],
  'faraday-veil': ['faradayVeil', 'station'], 'cross-talk': ['crossTalk', 'field'],
  'subwoofer-slam': ['bassSpeaker', 'station'], 'white-noise': ['whiteNoise', 'station'],
  'antenna-sweep': ['antennaSweep', 'field'], 'grounded-breath': ['groundedBreath', 'cathedral'],
  'counterwave': ['counterReflect', 'ruin'], 'harmonic-strike': ['harmonicRings', 'cathedral'],
  'resonance-drill': ['drillMonolith', 'ruin'], 'iron-choir': ['ironChoir', 'cathedral'],
  'band-hopper': ['bandHopper', 'void'], 'echo-chamber': ['echoChamber', 'cathedral'],
  'replay-signal': ['tapeReplay', 'station'], 'static-bloom': ['staticBloom', 'ruin'],
  'blood-oscillator': ['bloodHeart', 'cathedral'], 'siphon-tone': ['siphonTube', 'ruin'],
  'exposed-wavelength': ['exposedCore', 'station'], 'weakening-hum': ['weakeningHum', 'field'],
  'piercing-feedback': ['piercingPlates', 'station'], 'bulwark-broadcast': ['bulwarkWall', 'field'],
  'relay-echo': ['relayChain', 'field'], 'triple-tap-transmission': ['tripleImpact', 'station'],
  'reflected-wave': ['mirrorReflect', 'void'], 'sonic-rupture': ['ruptureEntity', 'ruin'],
  'ghost-transmission': ['ghostReceiver', 'station'], 'dead-channel': ['deadChannel', 'station'],
  'blackout-protocol': ['reactor', 'station'], 'resonant-aegis': ['resonantAegis', 'cathedral'],
  'choir-of-knives': ['choirKnives', 'cathedral'], 'second-transmission': ['secondTower', 'field'],
  'grave-frequency': ['graveAntennas', 'field'], 'perfect-tuning': ['perfectTuning', 'cathedral'],
  'skyline-scream': ['skylineScream', 'field'], 'void-collapse': ['singularity', 'void'],
  'feedback-loop': ['feedbackOuroboros', 'cathedral'], 'infinite-echo': ['echoArtifact', 'void'],
  'cathedral-of-static': ['cathedralStatic', 'cathedral'], 'silence-breaker': ['silenceShatter', 'void'],
};
const CATEGORY_SCENE_FALLBACK = {
  attack: ['sonicJab', 'ruin'], defense: ['shieldOperator', 'ruin'],
  manipulation: ['echoManipulation', 'station'], echo: ['echoChamber', 'cathedral'],
  corruption: ['staticBloom', 'ruin'], legendary: ['echoArtifact', 'void'],
};

export function cardArtSvg(cardDef, seedNum) {
  const def0 = cardDef || {};
  const legendary0 = def0.rarity === 'legendary' || def0.cat === 'legendary';
  const band0 = ['low', 'mid', 'high'].includes(def0.band) ? def0.band : 'mid';
  // Per category×band original paintings (concept: every card its own
  // artwork); combos without a painting keep the per-band art.
  const CAT_BAND_ART = [
    'attack-high', 'attack-low', 'defense-low', 'manipulation-low',
    'manipulation-mid', 'echo-mid', 'corruption-low', 'corruption-mid',
    'corruption-high',
  ];
  const combo0 = String(def0.cat || '') + '-' + band0;
  const file0 = legendary0 ? 'card-legendary.jpg'
    : (CAT_BAND_ART.includes(combo0) ? 'card-' + combo0 + '.jpg' : 'card-' + band0 + '.jpg');
  return rasterSvg(file0,
    200, 130, 'card artwork', legendary0 ? GOLD : bandColor(band0), legendary0);
  // eslint-disable-next-line no-unreachable
  const def = cardDef || {};
  const id = def.id || def.name || 'unknown-card';
  const seed = (hashString(id) ^ (seedNum ? Math.imul(seedNum >>> 0, 0x9e3779b1) : 0)) >>> 0;
  const rng = seededRng(seed);
  const uid = uidFor(id, seedNum);
  const primary = bandColor(def.band);
  const secondary = def.band2 ? bandColor(def.band2) : VIOLET;
  const isLegendary = def.rarity === 'legendary' || def.cat === 'legendary';
  const W = 200; const H = 130;
  const sceneEntry = CARD_SCENES[id] || CATEGORY_SCENE_FALLBACK[def.cat] || CATEGORY_SCENE_FALLBACK.attack;
  const painter = CARD_SCENE_PAINTERS[sceneEntry[0]] || CARD_SCENE_PAINTERS.sonicJab;
  const mood = sceneEntry[1];
  const ctx = { rng, uid, a: primary, b: secondary, legendary: isLegendary };

  let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="card artwork" preserveAspectRatio="xMidYMid slice" stroke-linejoin="round" stroke-linecap="round">';
  svg += sceneDefs(uid, primary, secondary);
  svg += architecturalBackdrop(rng, uid, W, H, primary, mood);
  svg += ellipse(W / 2, H * 0.48, W * 0.46, H * 0.52, 'url(#' + uid + 'halo)');
  svg += painter(ctx);
  if (isLegendary) {
    // Ancient artefact frame: tarnished brass double rule with corner sigils.
    svg += rect(3, 3, W - 6, H - 6, 'none', GOLD, 2.2, 0.95, 7);
    svg += rect(8, 8, W - 16, H - 16, 'none', GOLD, 0.9, 0.6, 5);
    for (const [px, py] of [[15, 15], [W - 15, 15], [15, H - 15], [W - 15, H - 15]]) {
      svg += shape('M' + px + ',' + (py - 6) + ' L' + (px + 6) + ',' + py + ' L' + px + ',' + (py + 6) +
        ' L' + (px - 6) + ',' + py + ' Z', 'none', GOLD, 1.4, 0.95);
      svg += circle(px, py, 1.8, GOLD, null, 0, 0.95);
    }
  } else {
    // Restrained steel rule; band pips as small instrument indicators.
    svg += rect(2.5, 2.5, W - 5, H - 5, 'none', '#39465e', 1.4, 0.9, 7);
    svg += rect(2.5, 2.5, W - 5, H - 5, 'none', primary, 0.8, 0.4, 7);
    svg += circle(14, 14, 3, primary, '#04050a', 1, 0.95);
    if (def.band2) svg += circle(W - 14, 14, 3, secondary, '#04050a', 1, 0.95);
    if (def.rarity === 'rare') {
      svg += shape('M' + (W / 2 - 7) + ',9 L' + (W / 2) + ',4 L' + (W / 2 + 7) + ',9',
        'none', GOLD, 1.6, 0.9);
    }
  }
  svg += foregroundFog(uid, W, H);
  svg += '</svg>';
  return svg;
}

// ---------- small icons: scientific / tactical, ancient artefact material ----------
// Relic medallion (48x48): tarnished brass rim, dark steel field, a precise
// instrument glyph chosen by keywords in the relic id/name/hook.
export function relicIconSvg(relicDef) {
  const def = relicDef || {};
  const id = def.id || def.name || 'unknown-relic';
  const rng = seededRng(hashString(id));
  const uid = uidFor(id, 0);
  const haystack = (String(def.id || '') + ' ' + String(def.name || '') + ' ' + String(def.hook || '')).toLowerCase();
  const rarity = def.rarity || 'common';
  const rim = rarity === 'legendary' ? GOLD : rarity === 'rare' ? VIOLET : BRASS;
  const accent = haystack.includes('crimson') ? CRIMSON
    : rngPick(rng, [BAND_COLORS.low, BAND_COLORS.mid, BAND_COLORS.high, VIOLET]);
  let glyph = '';
  if (/antenna|mast|aerial/.test(haystack)) {
    glyph += shape('M24,40 L24,20', 'none', STEEL, 3, 0.98);
    glyph += shape('M24,20 L32,11', 'none', STEEL, 2.6, 0.98);
    glyph += shape('M16,30 L32,30 M18,40 L30,40', 'none', BRASS, 2.2, 0.95);
    glyph += circle(33, 10, 2.6, CRIMSON, null, 0, 0.9);
    glyph += circle(33, 10, 6.4, 'none', accent, 1.1, 0.5);
    glyph += crackLines(24, 24, 12, '#05070c', rng, 2);
  } else if (/receiver|radio|tuner|dial|frequency|channel|kinetic/.test(haystack)) {
    glyph += rect(10, 15, 28, 21, metal(uid), '#04050a', 1.6, 0.99, 3);
    glyph += instrumentDial(19, 25.5, 6.6, accent, rng() * Math.PI * 2);
    glyph += shape(waveformPath(28, 36, 25.5, 3.6, 2.2, 0.6, 'sine'), 'none', accent, 1.7, 0.95);
    glyph += shape('M31,15 L39,6', 'none', STEEL, 2.2, 0.98);
    glyph += circle(40, 5, 2.2, accent, null, 0, 0.9);
  } else if (/oscillator|wave|pulse|resonan|vibrat|hum|harmonic|fork/.test(haystack)) {
    glyph += shape('M17,38 L17,14 M31,38 L31,14 M17,30 Q24,36 31,30', 'none', BRASS, 3.2, 0.98);
    glyph += shape(waveformPath(8, 40, 20, 5.4, 2.6, 0.5, 'sine'), 'none', accent, 2.2, 0.95);
    glyph += circle(24, 38, 3, accent, null, 0, 0.9);
  } else if (/core|heart|soul|ember|ferrite/.test(haystack)) {
    glyph += circle(24, 24, 12.5, '#050308', BRASS, 2, 0.99);
    glyph += shape('M24,33 C14,26 13,17 19,14 C22,12.6 24,15 24,17 C24,15 26,12.6 29,14 C35,17 34,26 24,33 Z',
      flesh(uid), BLOOD, 1.5, 0.99);
    glyph += shape('M15,24 L33,24', 'none', accent, 1.8, 0.9);
    glyph += sensorEye(24, 20, 3, accent);
  } else if (/paradox|engine|gear|loop|infinite|echo|feedback|gyroscopic/.test(haystack)) {
    const gear = (gx, gy, r, color, teeth) => {
      let out = circle(gx, gy, r, metal(uid), color, 1.8, 0.99);
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2;
        out += shape('M' + round2(gx + Math.cos(a) * r) + ',' + round2(gy + Math.sin(a) * r) + ' L' +
          round2(gx + Math.cos(a) * (r + 3.2)) + ',' + round2(gy + Math.sin(a) * (r + 3.2)),
          'none', color, 2.6, 0.98);
      }
      out += circle(gx, gy, 2.6, BRASS, '#14100a', 0.8);
      return out;
    };
    glyph += gear(19, 28, 8.6, BRASS, 8);
    glyph += gear(31, 17, 6.2, accent, 7);
  } else if (/ear|copper|listen/.test(haystack)) {
    glyph += shape('M30,10 Q14,12 14,25 Q14,38 28,38 Q36,38 36,30 Q36,24 29,24 Q24,24 24,19 Q24,15 29,15',
      'none', BRASS, 3.2, 0.98);
    glyph += shape(waveformPath(30, 42, 24, 4, 2, 0.4, 'sine'), 'none', accent, 1.9, 0.95);
  } else if (/tube|vacuum|warm|diode|ashen/.test(haystack)) {
    glyph += rect(17, 9, 14, 26, '#1a140d', BRASS, 1.8, 0.99, 7);
    glyph += shape('M21,30 L21,18 M27,30 L27,18 M21,24 L27,24', 'none', GOLD, 2, 0.95);
    glyph += circle(24, 24, 5.4, 'url(#' + uid + 'core)');
    glyph += rect(19, 35, 10, 5, metal(uid), '#04050a', 1.2, 0.99, 1.5);
  } else if (/coil|barbed|spring|capacitor|charge|overcharged|surge|relay|amplifier/.test(haystack)) {
    for (let i = 0; i < 4; i++) {
      glyph += ellipse(24, 15 + i * 6.4, 10 - i * 0.8, 3.6, 'none', i % 2 ? accent : BRASS, 2.2, 0.95);
    }
    glyph += shape('M24,8 L24,13 M24,36 L24,41', 'none', STEEL, 2.6, 0.98);
    glyph += shape('M27,18 L20,27 L25,27 L21,35', 'none', '#ffffff', 1.9, 0.95);
  } else if (/merchant|static|coin|shard/.test(haystack)) {
    glyph += circle(24, 24, 13, metal(uid), GOLD, 2.2, 0.99);
    glyph += shape(waveformPath(15, 33, 24, 5, 2.4, 0.5, 'spike'), 'none', GOLD, 2.2, 0.95);
    glyph += circle(24, 24, 16.4, 'none', BRASS, 1.1, 0.6);
  } else if (/dressing|kit|medic/.test(haystack)) {
    glyph += rect(11, 16, 26, 20, metal(uid), '#04050a', 1.6, 0.99, 3);
    glyph += shape('M18,16 Q24,9 30,16', 'none', STEEL, 2.4, 0.98);
    glyph += shape('M24,20 L24,32 M18,26 L30,26', 'none', BAND_COLORS.low, 3.4, 0.98);
  } else if (/lens|wideband|scope|eye|watch/.test(haystack)) {
    glyph += circle(22, 22, 12, '#0a0e1a', BRASS, 2.4, 0.99);
    glyph += organicEye(22, 22, 19, accent, rng, false);
    glyph += shape('M31,31 L40,40', 'none', BRASS, 3.6, 0.98);
  } else if (/vampiric|repeater|blood|leech|drain/.test(haystack)) {
    glyph += shape('M24,8 C24,8 13,21 13,29 A11,11 0 0 0 35,29 C35,21 24,8 24,8 Z',
      flesh(uid), BLOOD, 1.8, 0.99);
    glyph += shape(waveformPath(17, 31, 29, 3.4, 2, 0.5, 'sine'), 'none', '#ffffff', 1.7, 0.9);
    glyph += sensorEye(24, 22, 3.2, CRIMSON);
  } else if (/glass|crystal|prism|carrier|eternal/.test(haystack)) {
    glyph += shape('M24,7 L36,20 L24,42 L12,20 Z', '#141b2c', BRASS, 1.8, 0.98);
    glyph += shape('M12,20 L36,20 M24,7 L18,20 L24,42 M24,7 L30,20 L24,42', 'none', accent, 1.2, 0.75);
    glyph += circle(24, 24, 3, accent, null, 0, 0.95);
    glyph += shape(waveformPath(15, 33, 33, 3, 2, 0.4, 'sine'), 'none', GOLD, 1.6, 0.9);
  } else {
    glyph += instrumentDial(24, 24, 13.5, accent, rng() * Math.PI * 2);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      glyph += circle(24 + Math.cos(a) * 18.4, 24 + Math.sin(a) * 18.4, 1.9, BRASS, null, 0, 0.95);
    }
  }
  let svg = '<svg viewBox="0 0 48 48" role="img" aria-label="relic" preserveAspectRatio="xMidYMid meet" stroke-linejoin="round" stroke-linecap="round">';
  svg += sceneDefs(uid, accent, VIOLET);
  svg += circle(24, 24, 22.5, 'url(#' + uid + 'metalV)', rim, rarity === 'legendary' ? 2.6 : 1.9, 0.99);
  svg += circle(24, 24, 19.4, 'none', rim, 0.9, 0.5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    svg += circle(24 + Math.cos(a) * 21, 24 + Math.sin(a) * 21, 1.15, '#0a0e16', STEEL, 0.6, 0.95);
  }
  svg += glyph;
  svg += '</svg>';
  return svg;
}

// Band icon (32x32): a precision dial segment; the trace tells the band apart.
export function bandIconSvg(band) {
  const color = bandColor(band);
  const wave = band === 'low' ? waveformPath(5, 27, 17, 6.4, 1.1, 0.4, 'sine')
    : band === 'high' ? waveformPath(5, 27, 17, 7.2, 4.4, 0.2, 'spike')
      : waveformPath(5, 27, 17, 6, 2.3, 0.9, 'sine');
  let svg = '<svg viewBox="0 0 32 32" role="img" aria-label="' + (band || 'mid') + ' band" preserveAspectRatio="xMidYMid meet" stroke-linejoin="round" stroke-linecap="round">';
  svg += circle(16, 16, 14.6, '#0a0e18', BRASS, 1.6, 0.99);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    svg += shape('M' + round2(16 + Math.cos(a) * 11.6) + ',' + round2(16 + Math.sin(a) * 11.6) + ' L' +
      round2(16 + Math.cos(a) * 13.6) + ',' + round2(16 + Math.sin(a) * 13.6),
      'none', i % 3 === 0 ? BONE : STEEL, 1.1, 0.85);
  }
  svg += shape(wave, 'none', color, 2.3, 0.98);
  svg += circle(16, 16, 1.7, BRASS, '#14100a', 0.7);
  svg += '</svg>';
  return svg;
}

// Room icon (40x40): tactical map sigils in brass and steel.
export function roomIconSvg(type) {
  const rng = seededRng(hashString('room-' + String(type || 'combat')));
  const uid = uidFor('room-' + String(type || 'combat'), 0);
  let color = BAND_COLORS.mid;
  let glyph = '';
  switch (type) {
    case 'elite':
      color = VIOLET;
      glyph += organicEye(20, 23, 25, color, rng, true);
      glyph += shape('M9,13 L14,5 L20,11 L26,5 L31,13', 'none', GOLD, 2.2, 0.95);
      break;
    case 'boss':
      color = CRIMSON;
      glyph += circle(20, 20, 16.4, '#000000', CRIMSON, 1.8, 0.99);
      glyph += organicEye(20, 20, 26, CRIMSON, rng, true);
      glyph += shape('M8,10 L13,3 L20,8 L27,3 L32,10', 'none', GOLD, 2.3, 0.95);
      break;
    case 'event':
      color = BAND_COLORS.low;
      glyph += instrumentDial(20, 20, 13, color, -0.9);
      glyph += shape('M16.4,15.4 A4.4,4.4 0 1 1 20,20.6 L20,24.4', 'none', '#ffffff', 2.6, 0.98);
      glyph += circle(20, 28.6, 1.9, '#ffffff', null, 0, 0.98);
      break;
    case 'shop':
      color = GOLD;
      glyph += shape('M9,15 L31,15 L28,31 L12,31 Z', metal(uid), GOLD, 1.9, 0.99);
      glyph += shape('M15,15 Q20,7 25,15', 'none', GOLD, 2.4, 0.98);
      glyph += circle(20, 23, 5.4, '#0a0e18', GOLD, 1.7, 0.99);
      glyph += shape(waveformPath(16.4, 23.6, 23, 2.4, 1.8, 0.4, 'sine'), 'none', GOLD, 1.5, 0.95);
      break;
    case 'rest':
      color = BAND_COLORS.low;
      glyph += shape('M20,6 C24,12 27.4,15.4 27.4,20.4 A7.4,7.4 0 0 1 12.6,20.4 C12.6,15.4 16,12 20,6 Z',
        flesh(uid), '#c96a3d', 1.9, 0.98);
      glyph += circle(20, 20.4, 2.8, GOLD, null, 0, 0.95);
      glyph += shape('M9,32 L31,32 M12,35.4 L28,35.4', 'none', BRASS, 2.4, 0.95);
      break;
    case 'upgrade':
      color = BAND_COLORS.mid;
      glyph += shape('M20,33 L20,13 M11.6,20.4 L20,11 L28.4,20.4', 'none', color, 3.2, 0.98);
      glyph += instrumentDial(30, 10, 5.4, GOLD, 0.8);
      glyph += shape(waveformPath(8, 32, 36.4, 2.4, 2.6, 0.3, 'sine'), 'none', VIOLET, 1.7, 0.85);
      break;
    case 'treasure':
      color = GOLD;
      glyph += rect(8, 17, 24, 15, metal(uid), GOLD, 2, 0.99, 2.4);
      glyph += shape('M8,17 A12,9.4 0 0 1 32,17', metal(uid), GOLD, 2, 0.99);
      glyph += shape('M8,23.4 L32,23.4', 'none', BRASS, 1.8, 0.95);
      glyph += rect(16.8, 20, 6.4, 8.4, '#0a0e18', GOLD, 1.7, 0.99, 1.6);
      glyph += circle(20, 24.2, 1.8, GOLD, null, 0, 0.98);
      break;
    case 'combat':
    default:
      color = BAND_COLORS.high;
      glyph += shape('M11,29 L27,11 M27,11 L20.6,11 M27,11 L27,17.4', 'none', color, 2.9, 0.98);
      glyph += shape('M29,29 L13,11 M13,11 L19.4,11 M13,11 L13,17.4', 'none', BAND_COLORS.mid, 2.9, 0.98);
      glyph += sensorEye(20, 21, 4.2, CRIMSON);
      break;
  }
  let svg = '<svg viewBox="0 0 40 40" role="img" aria-label="' + String(type || 'combat') + ' room" preserveAspectRatio="xMidYMid meet" stroke-linejoin="round" stroke-linecap="round">';
  svg += sceneDefs(uid, color, VIOLET);
  svg += circle(20, 20, 18.6, '#0a0e18', BRASS, 1.7, 0.99);
  svg += circle(20, 20, 16.2, 'none', color, 0.9, 0.5);
  svg += glyph;
  svg += '</svg>';
  return svg;
}

// Intent icon (32x32): sharp tactical pictograms above enemies.
export function intentIconSvg(intentType) {
  const uid = uidFor('intent-' + String(intentType || 'attack'), 0);
  let color = CRIMSON;
  let glyph = '';
  switch (intentType) {
    case 'heavy':
      glyph += shape('M16,3.6 L16,11', 'none', color, 2.6, 0.98);
      glyph += shape('M6.4,26 L16,12.4 L25.6,26 Z', metal(uid), color, 2.2, 0.99);
      glyph += shape('M16,17 L12.8,23 L16,23 L14.4,27.6', 'none', GOLD, 1.9, 0.98);
      glyph += shape('M5.6,29.6 L26.4,29.6', 'none', color, 2, 0.8);
      break;
    case 'defend':
      color = BAND_COLORS.mid;
      glyph += shape('M16,3.8 L26.4,7.8 L26.4,15.6 Q26.4,24.4 16,28.4 Q5.6,24.4 5.6,15.6 L5.6,7.8 Z',
        metal(uid), color, 2.2, 0.99);
      glyph += shape(waveformPath(10, 22, 16, 3.6, 1.8, 0.4, 'sine'), 'none', BAND_COLORS.low, 1.9, 0.95);
      break;
    case 'debuff':
      color = VIOLET;
      glyph += shape('M16,4.6 L16,20.6 M8.6,14.6 L16,22.8 L23.4,14.6', 'none', color, 3.2, 0.98);
      glyph += shape(waveformPath(6, 26, 27.4, 2.6, 3, 0.2, 'square'), 'none', color, 1.8, 0.85);
      break;
    case 'charge':
      color = GOLD;
      glyph += instrumentDial(16, 16, 12.6, color, -0.6);
      glyph += shape('M18,7 L11.6,17.4 L15.8,17.4 L13.6,25', 'none', '#ffffff', 2.2, 0.98);
      break;
    case 'summon':
      color = VIOLET;
      glyph += circle(16, 16, 12.6, 'none', color, 1.7, 0.75);
      glyph += circle(16, 16, 8.6, 'none', color, 1.4, 0.6);
      glyph += shape('M16,10.4 L16,21.6 M10.4,16 L21.6,16', 'none', '#ffffff', 3.2, 0.98);
      break;
    case 'buff':
      color = BAND_COLORS.low;
      glyph += shape('M16,27.4 L16,11 M8.6,17.4 L16,9 L23.4,17.4', 'none', color, 3.2, 0.98);
      glyph += shape('M7,5.6 L7,9 M5.4,7.3 L8.6,7.3 M25,4.6 L25,7.8 M23.4,6.2 L26.6,6.2',
        'none', GOLD, 1.7, 0.95);
      break;
    case 'disrupt':
      color = BAND_COLORS.high;
      glyph += shape(waveformPath(3, 14.6, 11.6, 4.8, 1.6, 0.3, 'sine'), 'none', BAND_COLORS.mid, 2.5, 0.98);
      glyph += shape(waveformPath(17.4, 29, 20.8, 4.8, 1.6, 2.4, 'sine'), 'none', color, 2.5, 0.98);
      glyph += shape('M17.4,7 L12.6,17 L16.4,17 L14,25', 'none', GOLD, 2, 0.98);
      break;
    case 'silenced':
      color = '#8a93b8';
      glyph += shape('M6,13 L11,13 L19,6.6 L19,25.4 L11,19 L6,19 Z', metal(uid), color, 2, 0.99);
      glyph += shape('M6.6,27.4 L26,5.4', 'none', CRIMSON, 3.2, 0.98);
      break;
    case 'attack':
    default:
      glyph += shape('M8,24.4 L23.4,8 M23.4,8 L17.6,8 M23.4,8 L23.4,13.8', 'none', color, 3, 0.98);
      glyph += shape('M5.8,27.4 L11,22.2', 'none', GOLD, 3.2, 0.98);
      glyph += shape(waveformPath(15, 28.4, 24.4, 3, 2, 0.6, 'spike'), 'none', color, 1.8, 0.85);
      break;
  }
  let svg = '<svg viewBox="0 0 32 32" role="img" aria-label="' + String(intentType || 'attack') + ' intent" preserveAspectRatio="xMidYMid meet" stroke-linejoin="round" stroke-linecap="round">';
  svg += sceneDefs(uid, color, VIOLET);
  svg += circle(16, 16, 15.2, '#0a0e18', BRASS, 1.5, 0.99);
  svg += glyph;
  svg += '</svg>';
  return svg;
}

// ---------- animated background: four sector environments ----------
// S1 abandoned broadcast facility interior (dead monitors, consoles, hanging
// cables, cold window light). S2 distortion zone (tilted architecture,
// floating debris, a dimensional rift). S3 ancient transmission complex
// (megaliths, ruined dish, broken ring, sparse cosmic interference).
// S4 the Silence dimension (black eclipse, tendril horizon, inverted ruins).
// Slow fog, dust and rare signal pulses; glow and scanlines kept minimal.
// Returns a stop function that cancels animation and removes listeners.
const SECTOR_ACCENTS = { 1: BAND_COLORS.mid, 2: VIOLET, 3: BAND_COLORS.high, 4: CRIMSON };

export function startBackground(canvas, sector) {
  if (!canvas || typeof canvas.getContext !== 'function') {
    return function stopBackground() {};
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return function stopBackground() {};
  const isMenu = sector === 0;
  const sectorNum = SECTOR_ACCENTS[sector] ? sector : 1;
  const accent = SECTOR_ACCENTS[sectorNum];
  const bgImage = typeof Image !== 'undefined' ? new Image() : null;
  if (bgImage) bgImage.src = assetUrl(isMenu ? 'menu.jpg' : 'sector' + sectorNum + '.jpg');
  const rng = seededRng(hashString('background-sector-' + sectorNum));
  const reducedMotion = typeof window !== 'undefined' && typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0; let height = 0; let rafId = 0; let running = true;
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const dust = [];
  for (let i = 0; i < 56; i++) {
    dust.push({ x: rng(), y: rng(), r: rngRange(rng, 0.6, 1.9),
      drift: rngRange(rng, 0.004, 0.016), phase: rng() * Math.PI * 2 });
  }
  const debris = [];
  for (let i = 0; i < 22; i++) {
    debris.push({ x: rng(), y: rngRange(rng, 0.12, 0.72), s: rngRange(rng, 3, 13),
      rot: rng() * Math.PI * 2, spin: rngRange(rng, -0.05, 0.05), bob: rngRange(rng, 0.2, 0.7),
      phase: rng() * Math.PI * 2 });
  }
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rng(), y: rng() * 0.75, r: rngRange(rng, 0.4, 1.3), phase: rng() * Math.PI * 2 });
  }

  function resize() {
    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 1.5);
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: 0, height: 0 };
    width = Math.max(320, rect.width || (typeof window !== 'undefined' ? window.innerWidth : 1280));
    height = Math.max(240, rect.height || (typeof window !== 'undefined' ? window.innerHeight : 720));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function poly(points, fill, alpha) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  function strokePath(points, color, lineWidth, alpha) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function fogBank(cx, cy, rx, ry, alpha) {
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    grad.addColorStop(0, 'rgba(159,180,200,' + alpha + ')');
    grad.addColorStop(1, 'rgba(159,180,200,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function drawTowerSilhouette(x, baseY, towerHeight, alpha, beaconTime) {
    const topY = baseY - towerHeight;
    const baseHalf = towerHeight * 0.15;
    const topHalf = towerHeight * 0.03;
    poly([[x - baseHalf, baseY], [x - topHalf, topY], [x + topHalf, topY], [x + baseHalf, baseY]],
      '#080b15', alpha);
    ctx.globalAlpha = alpha * 0.9;
    ctx.strokeStyle = '#1a2238';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const t0 = i / 6; const t1 = (i + 1) / 6;
      const y0 = baseY - towerHeight * t0; const y1 = baseY - towerHeight * t1;
      const h0 = baseHalf + (topHalf - baseHalf) * t0;
      const h1 = baseHalf + (topHalf - baseHalf) * t1;
      ctx.moveTo(x - h0, y0); ctx.lineTo(x + h1, y1);
      ctx.moveTo(x + h0, y0); ctx.lineTo(x - h1, y1);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    strokePath([[x, topY], [x, topY - towerHeight * 0.13]], '#232c42', 2, alpha);
    const blink = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(beaconTime * 1.4 + x * 0.01), 3);
    ctx.globalAlpha = blink * alpha;
    ctx.fillStyle = CRIMSON;
    ctx.beginPath();
    ctx.arc(x, topY - towerHeight * 0.14, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  function drawDustAndFog(time, fogAlpha) {
    for (const mote of dust) {
      const mx = (((mote.x + time * mote.drift * 0.01) % 1) + 1) % 1 * width;
      const my = mote.y * height + Math.sin(time * 0.4 + mote.phase) * 9;
      ctx.globalAlpha = 0.1 + 0.22 * (0.5 + 0.5 * Math.sin(time * 0.8 + mote.phase));
      ctx.fillStyle = '#d7e2f0';
      ctx.beginPath();
      ctx.arc(mx, my, mote.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const drift = Math.sin(time * 0.05) * width * 0.03;
    fogBank(width * 0.3 + drift, height * 0.88, width * 0.42, height * 0.09, fogAlpha);
    fogBank(width * 0.78 - drift, height * 0.68, width * 0.36, height * 0.07, fogAlpha * 0.7);
  }
  function drawVignette() {
    const grad = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.4,
      width / 2, height / 2, Math.max(width, height) * 0.8);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.66)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }
  function skyBase(topColor, bottomColor) {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, topColor);
    grad.addColorStop(0.58, '#07080f');
    grad.addColorStop(1, bottomColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  function drawSectorOne(time) {
    skyBase('#0d1224', '#05060b');
    const horizon = height * 0.9;
    // Back wall panels.
    for (let i = 0; i < 6; i++) {
      const px = width * (0.02 + i * 0.165);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#0b0f1c';
      ctx.fillRect(px, height * 0.05, width * 0.145, height * 0.62);
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = '#1c2438';
      ctx.lineWidth = 1;
      ctx.strokeRect(px, height * 0.05, width * 0.145, height * 0.62);
      ctx.globalAlpha = 1;
    }
    // Cracked observation window with a distant tower and cold light.
    const winX = width * 0.38; const winY = height * 0.09;
    const winW = width * 0.25; const winH = height * 0.4;
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = accent;
    ctx.fillRect(winX, winY, winW, winH);
    ctx.globalAlpha = 1;
    drawTowerSilhouette(winX + winW * 0.62, winY + winH, winH * 0.78, 0.95, time);
    ctx.strokeStyle = '#39465e';
    ctx.lineWidth = 3;
    ctx.strokeRect(winX, winY, winW, winH);
    strokePath([[winX + winW * 0.16, winY + 6], [winX + winW * 0.48, winY + winH * 0.52],
      [winX + winW * 0.36, winY + winH * 0.9]], '#8fa5bd', 1, 0.4);
    strokePath([[winX + winW * 0.48, winY + winH * 0.52], [winX + winW * 0.82, winY + winH * 0.66]],
      '#8fa5bd', 1, 0.35);
    poly([[winX, winY + winH], [winX + winW, winY + winH],
      [winX + winW + width * 0.16, height], [winX - width * 0.06, height]], '#bcd4ea', 0.05);
    // Dead monitor bank; one screen still flickers with a faint trace.
    for (let i = 0; i < 4; i++) {
      const mx = width * (0.05 + i * 0.115); const my = height * 0.6;
      const mw = width * 0.095; const mh = height * 0.15;
      ctx.fillStyle = '#05070d';
      ctx.fillRect(mx, my, mw, mh);
      ctx.strokeStyle = '#232c42';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(mx, my, mw, mh);
      if (i === 2) {
        const flicker = (Math.sin(time * 7.3) > -0.86) ? 0.55 : 0.08;
        ctx.globalAlpha = flicker;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let x = 0; x <= mw - 8; x += 4) {
          const y = my + mh / 2 + Math.sin(x * 0.32 + time * 2.2) * mh * 0.2 * Math.sin(x / mw * Math.PI);
          if (x === 0) ctx.moveTo(mx + 4 + x, y); else ctx.lineTo(mx + 4 + x, y);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (i === 0) {
        strokePath([[mx + 4, my + 4], [mx + mw - 6, my + mh - 8]], '#39465e', 1, 0.6);
      }
    }
    // Console desk with dials and a fallen chair silhouette.
    poly([[width * 0.04, horizon], [width * 0.08, height * 0.78], [width * 0.52, height * 0.78],
      [width * 0.58, horizon]], '#0a0e1a', 0.97);
    for (let i = 0; i < 7; i++) {
      const dx = width * (0.12 + i * 0.055);
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = i === 3 ? accent : '#232c42';
      ctx.beginPath();
      ctx.arc(dx, height * 0.815, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    poly([[width * 0.66, horizon], [width * 0.68, height * 0.8], [width * 0.74, height * 0.8],
      [width * 0.75, horizon], [width * 0.72, horizon], [width * 0.715, height * 0.86],
      [width * 0.69, height * 0.86], [width * 0.685, horizon]], '#070a12', 0.97);
    // Hanging cables swaying almost imperceptibly.
    for (let i = 0; i < 5; i++) {
      const cx0 = width * (0.1 + i * 0.2);
      const sway = Math.sin(time * 0.35 + i * 1.7) * 7;
      ctx.beginPath();
      ctx.moveTo(cx0, 0);
      ctx.quadraticCurveTo(cx0 + sway, height * 0.24, cx0 + sway * 1.7, height * (0.34 + (i % 3) * 0.09));
      ctx.strokeStyle = '#04050a';
      ctx.lineWidth = 3.4;
      ctx.stroke();
    }
    ctx.fillStyle = '#04050a';
    ctx.fillRect(0, horizon, width, height - horizon);
    drawDustAndFog(time, 0.13);
  }

  function drawSectorTwo(time) {
    skyBase('#120e28', '#060510');
    const horizon = height * 0.9;
    for (const star of stars) {
      ctx.globalAlpha = 0.2 + 0.4 * (0.5 + 0.5 * Math.sin(time * 0.7 + star.phase));
      ctx.fillStyle = '#cdd8ea';
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Dimensional rift: a vertical wound of violet light, breathing slowly.
    const riftX = width * 0.72; const riftY = height * 0.36;
    const pulse = 0.75 + 0.25 * Math.sin(time * 0.55);
    const riftGlow = ctx.createRadialGradient(riftX, riftY, 0, riftX, riftY, height * 0.42);
    riftGlow.addColorStop(0, 'rgba(122,95,208,' + (0.3 * pulse) + ')');
    riftGlow.addColorStop(1, 'rgba(122,95,208,0)');
    ctx.fillStyle = riftGlow;
    ctx.fillRect(0, 0, width, height);
    ctx.beginPath();
    ctx.ellipse(riftX, riftY, width * 0.012 * pulse, height * 0.3, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = '#0a0618';
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Tilted, sheared architecture.
    const columns = [[0.08, 0.72, -0.1], [0.2, 0.52, 0.07], [0.34, 0.82, -0.05],
      [0.52, 0.58, 0.12], [0.88, 0.68, -0.13]];
    for (const [fx, fh, tilt] of columns) {
      const bx = width * fx; const bh = height * fh;
      const topX = bx + tilt * bh;
      poly([[bx - width * 0.026, horizon], [topX - width * 0.02, horizon - bh],
        [topX + width * 0.02, horizon - bh], [bx + width * 0.026, horizon]], '#0a0d1c', 0.96);
      strokePath([[bx - width * 0.026, horizon], [topX - width * 0.02, horizon - bh]], accent, 1.2, 0.32);
      for (let i = 1; i < 5; i++) {
        const yy = horizon - bh * (i / 5);
        const xx = bx + tilt * bh * (i / 5);
        strokePath([[xx - width * 0.024, yy], [xx + width * 0.024, yy - bh * 0.04]], '#1c2438', 1.2, 0.85);
      }
    }
    // A sheared duplicate of the skyline, offset like a bad signal.
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.translate(width * 0.012, -height * 0.014);
    drawTowerSilhouette(width * 0.42, horizon, height * 0.62, 0.9, time);
    ctx.restore();
    drawTowerSilhouette(width * 0.42, horizon, height * 0.62, 0.97, time);
    // Floating debris drifting toward the rift.
    for (const rock of debris) {
      const rx = rock.x * width + Math.sin(time * rock.bob + rock.phase) * 12;
      const ry = rock.y * height + Math.cos(time * rock.bob * 0.8 + rock.phase) * 8;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(rock.rot + time * rock.spin);
      poly([[-rock.s, rock.s * 0.4], [-rock.s * 0.2, -rock.s], [rock.s, -rock.s * 0.3],
        [rock.s * 0.5, rock.s]], '#10162a', 0.94);
      ctx.restore();
    }
    ctx.fillStyle = '#04050a';
    ctx.fillRect(0, horizon, width, height - horizon);
    drawDustAndFog(time, 0.15);
  }

  function drawSectorThree(time) {
    skyBase('#160d22', '#070510');
    const horizon = height * 0.9;
    for (const star of stars) {
      ctx.globalAlpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(time * 0.6 + star.phase));
      ctx.fillStyle = '#e2d4ea';
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Broken ancient ring in the sky.
    const ringX = width * 0.5; const ringY = height * 0.34; const ringR = height * 0.3;
    ctx.beginPath();
    ctx.arc(ringX, ringY, ringR, Math.PI * 0.12, Math.PI * 1.62);
    ctx.strokeStyle = BRASS;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ringX, ringY, ringR * 0.9, Math.PI * 0.3, Math.PI * 1.45);
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;
    for (let i = 0; i < 12; i++) {
      const a = Math.PI * (0.16 + i * 0.12);
      const mx = ringX + Math.cos(a) * ringR; const my = ringY + Math.sin(a) * ringR;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#141126';
      ctx.globalAlpha = 0.95;
      ctx.fillRect(-5, -11, 10, 22);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    // Sparse cosmic interference: a slow arc sweeping the ring.
    const sweep = (time * 0.05) % 1;
    ctx.beginPath();
    ctx.arc(ringX, ringY, ringR, Math.PI * (0.12 + sweep * 1.3), Math.PI * (0.3 + sweep * 1.3));
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Megaliths and a ruined dish.
    const stones = [[0.1, 0.56], [0.2, 0.4], [0.82, 0.62], [0.92, 0.44]];
    for (const [fx, fh] of stones) {
      const sx = width * fx; const sh = height * fh;
      poly([[sx - width * 0.024, horizon], [sx - width * 0.016, horizon - sh],
        [sx + width * 0.014, horizon - sh - height * 0.03], [sx + width * 0.026, horizon]],
        '#0b0a1a', 0.97);
      strokePath([[sx - width * 0.016, horizon - sh], [sx - width * 0.02, horizon]], accent, 1.2, 0.3);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(sx, horizon - sh * 0.72, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.save();
    ctx.translate(width * 0.66, height * 0.56);
    ctx.rotate(-0.42);
    ctx.beginPath();
    ctx.ellipse(0, 0, width * 0.085, height * 0.13, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#0b0a1a';
    ctx.globalAlpha = 0.96;
    ctx.fill();
    ctx.strokeStyle = '#2a2444';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
    strokePath([[width * 0.66, height * 0.62], [width * 0.62, horizon]], '#141126', 6, 0.97);
    strokePath([[width * 0.66, height * 0.62], [width * 0.72, horizon]], '#141126', 6, 0.97);
    drawTowerSilhouette(width * 0.34, horizon, height * 0.5, 0.95, time);
    ctx.fillStyle = '#040409';
    ctx.fillRect(0, horizon, width, height - horizon);
    drawDustAndFog(time, 0.14);
  }

  function drawSectorFour(time) {
    skyBase('#0d0612', '#030308');
    const horizon = height * 0.9;
    for (const star of stars) {
      // Stars thin out near the eclipse, as if being swallowed.
      const dx = star.x - 0.5; const dy = star.y - 0.34;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.17) continue;
      ctx.globalAlpha = Math.min(0.75, dist) * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(time * 0.5 + star.phase)));
      ctx.fillStyle = '#d7e2f0';
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The eclipse: a black disc with a crimson rim, breathing very slowly.
    const ex = width * 0.5; const ey = height * 0.36;
    const er = height * (0.27 + 0.008 * Math.sin(time * 0.4));
    const halo = ctx.createRadialGradient(ex, ey, er * 0.8, ex, ey, er * 2.1);
    halo.addColorStop(0, 'rgba(201,42,61,0.2)');
    halo.addColorStop(1, 'rgba(201,42,61,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.fillStyle = '#000000';
    ctx.fill();
    ctx.strokeStyle = CRIMSON;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ex, ey, er * 1.14, Math.PI * 1.05, Math.PI * 1.75);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.globalAlpha = 1;
    // A single slit of an eye in the black.
    ctx.beginPath();
    ctx.ellipse(ex, ey - er * 0.16, er * 0.3, er * 0.1, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#160409';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(ex, ey - er * 0.16, er * 0.045, er * 0.085, 0, 0, Math.PI * 2);
    ctx.fillStyle = CRIMSON;
    ctx.globalAlpha = 0.9;
    ctx.fill();
    ctx.globalAlpha = 1;
    // Tendril horizon reaching up from the earth.
    for (let i = 0; i < 9; i++) {
      const tx = width * (0.06 + i * 0.11);
      const sway = Math.sin(time * 0.3 + i * 1.3) * width * 0.012;
      const th = height * (0.16 + 0.1 * Math.sin(i * 2.1));
      ctx.beginPath();
      ctx.moveTo(tx - width * 0.014, horizon);
      ctx.quadraticCurveTo(tx + sway, horizon - th * 0.6, tx + sway * 1.8, horizon - th);
      ctx.quadraticCurveTo(tx + sway + width * 0.016, horizon - th * 0.55, tx + width * 0.014, horizon);
      ctx.closePath();
      ctx.fillStyle = '#05040c';
      ctx.globalAlpha = 0.97;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Inverted ruined towers hanging from above.
    for (const fx of [0.12, 0.3, 0.74, 0.9]) {
      const tx = width * fx; const th = height * (0.2 + 0.12 * Math.sin(fx * 20));
      poly([[tx - width * 0.02, 0], [tx - 3, th], [tx + 3, th], [tx + width * 0.02, 0]], '#070512', 0.95);
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = CRIMSON;
      ctx.beginPath();
      ctx.arc(tx, th + 4, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    drawTowerSilhouette(width * 0.16, horizon, height * 0.3, 0.95, time);
    drawTowerSilhouette(width * 0.86, horizon, height * 0.36, 0.95, time);
    ctx.fillStyle = '#020207';
    ctx.fillRect(0, horizon, width, height - horizon);
    drawDustAndFog(time, 0.1);
  }

  function drawFrame(nowMs) {
    const time = reducedMotion ? 12 : (nowMs - startTime) / 1000;
    if (bgImage && bgImage.complete && bgImage.naturalWidth > 0 && width > 0) {
      const scale = Math.max(width / bgImage.naturalWidth, height / bgImage.naturalHeight);
      const dw = bgImage.naturalWidth * scale;
      const dh = bgImage.naturalHeight * scale;
      const driftX = Math.sin(time * 0.05) * 8;
      ctx.fillStyle = '#05060a';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bgImage, (width - dw) / 2 + driftX, (height - dh) / 2, dw, dh);
      ctx.fillStyle = isMenu ? 'rgba(5,6,10,0.34)' : 'rgba(5,6,10,0.52)';
      ctx.fillRect(0, 0, width, height);
      drawDustAndFog(time, 0.08);
      drawVignette();
      return;
    }
    if (sectorNum === 1) drawSectorOne(time);
    else if (sectorNum === 2) drawSectorTwo(time);
    else if (sectorNum === 3) drawSectorThree(time);
    else drawSectorFour(time);
    drawVignette();
  }
  function loop(nowMs) {
    if (!running) return;
    drawFrame(nowMs);
    rafId = requestAnimationFrame(loop);
  }
  resize();
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('resize', resize);
  }
  if (reducedMotion) {
    drawFrame(startTime);
  } else if (typeof requestAnimationFrame === 'function') {
    rafId = requestAnimationFrame(loop);
  } else {
    drawFrame(startTime);
  }
  return function stopBackground() {
    running = false;
    if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
    rafId = 0;
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('resize', resize);
    }
  };
}
