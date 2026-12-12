// DEAD FREQUENCY — combat visual effects: floating text, particle bursts,
// screen shake and one-shot flourishes. DOM + Web Animations API only;
// every spawned element removes itself when its animation finishes.
// Coordinates are viewport-relative inside a fixed, pointer-transparent layer.

const FX_LAYER_ID = 'df-fx-layer';
let fxLayer = null;

function hasDom() {
  return typeof document !== 'undefined' && document.body != null;
}

function ensureFxLayer() {
  if (!hasDom()) return null;
  if (fxLayer && fxLayer.isConnected) return fxLayer;
  fxLayer = document.getElementById(FX_LAYER_ID);
  if (!fxLayer) {
    fxLayer = document.createElement('div');
    fxLayer.id = FX_LAYER_ID;
    fxLayer.setAttribute('aria-hidden', 'true');
    Object.assign(fxLayer.style, {
      position: 'fixed',
      inset: '0',
      overflow: 'hidden',
      pointerEvents: 'none',
      zIndex: '9999',
    });
    document.body.appendChild(fxLayer);
  }
  return fxLayer;
}

function anchorCenter(anchorEl) {
  if (!anchorEl || typeof anchorEl.getBoundingClientRect !== 'function') {
    return {
      x: typeof window !== 'undefined' ? window.innerWidth / 2 : 0,
      y: typeof window !== 'undefined' ? window.innerHeight / 2 : 0,
      width: 0,
      height: 0,
    };
  }
  const rect = anchorEl.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    width: rect.width,
    height: rect.height,
  };
}

// Spawn an absolutely-positioned element in the fx layer and guarantee cleanup
// even if the animation is interrupted (tab switch, element removed, ...).
function spawnFxElement(className, styles) {
  const layer = ensureFxLayer();
  if (!layer) return null;
  const el = document.createElement('div');
  if (className) el.className = className;
  Object.assign(el.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    pointerEvents: 'none',
    willChange: 'transform, opacity',
  }, styles || {});
  layer.appendChild(el);
  return el;
}

function animateAndRemove(el, keyframes, options) {
  if (!el) return;
  let removed = false;
  const remove = () => {
    if (removed) return;
    removed = true;
    if (el.parentNode) el.parentNode.removeChild(el);
  };
  const duration = (options && options.duration) || 800;
  const safety = setTimeout(remove, duration + 400);
  try {
    const animation = el.animate(keyframes, Object.assign({ fill: 'forwards' }, options));
    animation.onfinish = () => {
      clearTimeout(safety);
      remove();
    };
    animation.oncancel = () => {
      clearTimeout(safety);
      remove();
    };
  } catch (err) {
    // Web Animations unavailable: the safety timer still cleans up.
  }
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

// ---------- floating combat text ----------
const FLOAT_TEXT_COLORS = {
  damage: '#ffffff',
  dmg: '#ffffff',
  crit: '#ffd34d',
  heal: '#2effc4',
  shield: '#22e6ff',
  resonance: '#8b5cff',
  energy: '#c9a45c',
  status: '#ff3ea5',
  hurt: '#ff2e4d',
  poison: '#9dff57',
  block: '#22e6ff',
  info: '#cfd8ff',
};

export function floatText(anchorEl, text, cls) {
  const center = anchorCenter(anchorEl);
  const className = cls || 'info';
  const color = FLOAT_TEXT_COLORS[className] || '#ffffff';
  const isCrit = className === 'crit';
  const jitterX = randomBetween(-16, 16);
  const el = spawnFxElement('df-float-text df-float-' + className, {
    transform: 'translate(-50%, -50%)',
    fontFamily: 'inherit',
    fontWeight: '800',
    fontSize: isCrit ? '34px' : '24px',
    letterSpacing: '0.04em',
    color,
    textShadow: '0 0 10px ' + color + ', 0 2px 3px rgba(0,0,0,0.85)',
    whiteSpace: 'nowrap',
    userSelect: 'none',
    zIndex: '3',
  });
  if (!el) return;
  el.textContent = String(text);
  const startX = center.x + jitterX;
  const startY = center.y - Math.max(10, center.height * 0.28);
  const rise = isCrit ? 84 : 62;
  const driftX = randomBetween(-18, 18);
  animateAndRemove(el, [
    {
      transform: 'translate(' + startX + 'px,' + startY + 'px) translate(-50%,-50%) scale(0.6)',
      opacity: 0,
    },
    {
      transform: 'translate(' + (startX + driftX * 0.3) + 'px,' + (startY - rise * 0.32) +
        'px) translate(-50%,-50%) scale(' + (isCrit ? 1.28 : 1.12) + ')',
      opacity: 1,
      offset: 0.22,
    },
    {
      transform: 'translate(' + (startX + driftX * 0.7) + 'px,' + (startY - rise * 0.72) +
        'px) translate(-50%,-50%) scale(1)',
      opacity: 1,
      offset: 0.62,
    },
    {
      transform: 'translate(' + (startX + driftX) + 'px,' + (startY - rise) +
        'px) translate(-50%,-50%) scale(0.94)',
      opacity: 0,
    },
  ], { duration: isCrit ? 1350 : 1120, easing: 'cubic-bezier(0.16, 0.84, 0.3, 1)' });
}

// ---------- particle bursts ----------
export function burstParticles(anchorEl, color, count) {
  const layer = ensureFxLayer();
  if (!layer) return;
  const center = anchorCenter(anchorEl);
  const particleColor = color || '#22e6ff';
  const total = Math.max(1, Math.min(90, Math.round(count == null ? 18 : count)));
  for (let i = 0; i < total; i++) {
    const size = randomBetween(3, 7.5);
    const isSpark = Math.random() < 0.3;
    const el = spawnFxElement('df-particle', {
      width: (isSpark ? size * 2.4 : size) + 'px',
      height: size + 'px',
      borderRadius: isSpark ? '2px' : '50%',
      background: particleColor,
      boxShadow: '0 0 ' + Math.round(size * 1.8) + 'px ' + particleColor,
      zIndex: '2',
    });
    if (!el) return;
    const angle = Math.random() * Math.PI * 2;
    const distance = randomBetween(34, 118);
    const endX = center.x + Math.cos(angle) * distance;
    const endY = center.y + Math.sin(angle) * distance * 0.82 + randomBetween(16, 46); // gravity sag
    const midX = center.x + Math.cos(angle) * distance * 0.62;
    const midY = center.y + Math.sin(angle) * distance * 0.62 - randomBetween(4, 22);
    const rotation = randomBetween(-260, 260);
    animateAndRemove(el, [
      {
        transform: 'translate(' + center.x + 'px,' + center.y + 'px) translate(-50%,-50%) rotate(0deg) scale(1)',
        opacity: 1,
      },
      {
        transform: 'translate(' + midX + 'px,' + midY + 'px) translate(-50%,-50%) rotate(' +
          (rotation * 0.6) + 'deg) scale(0.9)',
        opacity: 0.95,
        offset: 0.55,
      },
      {
        transform: 'translate(' + endX + 'px,' + endY + 'px) translate(-50%,-50%) rotate(' +
          rotation + 'deg) scale(0.25)',
        opacity: 0,
      },
    ], {
      duration: randomBetween(520, 920),
      easing: 'cubic-bezier(0.12, 0.72, 0.28, 1)',
      delay: randomBetween(0, 70),
    });
  }
}

// ---------- screen shake ----------
export function screenShake(el, strength) {
  if (!el || typeof el.animate !== 'function') return;
  const power = Math.max(1, Math.min(28, strength == null ? 8 : strength));
  const steps = 9;
  const keyframes = [];
  for (let i = 0; i <= steps; i++) {
    const decay = 1 - i / steps;
    const dx = i === 0 || i === steps ? 0 : randomBetween(-power, power) * decay;
    const dy = i === 0 || i === steps ? 0 : randomBetween(-power * 0.7, power * 0.7) * decay;
    const rot = i === 0 || i === steps ? 0 : randomBetween(-0.5, 0.5) * decay * (power / 8);
    keyframes.push({
      transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg)',
    });
  }
  try {
    // Composite 'add' layers the shake over any transform the element already has.
    el.animate(keyframes, { duration: 420, easing: 'ease-out', composite: 'add' });
  } catch (err) {
    try {
      el.animate(keyframes, { duration: 420, easing: 'ease-out' });
    } catch (err2) {
      // No animation support: shake is cosmetic, stay silent.
    }
  }
}

// ---------- shared flourish helpers ----------
function expandingRing(center, color, startSize, endSize, duration, lineWidth) {
  const el = spawnFxElement('df-fx-ring', {
    width: startSize + 'px',
    height: startSize + 'px',
    borderRadius: '50%',
    border: lineWidth + 'px solid ' + color,
    boxShadow: '0 0 18px ' + color + ', inset 0 0 18px ' + color,
    zIndex: '1',
  });
  if (!el) return;
  const scale = endSize / startSize;
  animateAndRemove(el, [
    {
      transform: 'translate(' + center.x + 'px,' + center.y + 'px) translate(-50%,-50%) scale(0.35)',
      opacity: 0.95,
    },
    {
      transform: 'translate(' + center.x + 'px,' + center.y + 'px) translate(-50%,-50%) scale(' + scale + ')',
      opacity: 0,
    },
  ], { duration, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' });
}

function radialFlash(center, color, size, duration) {
  const el = spawnFxElement('df-fx-flash', {
    width: size + 'px',
    height: size + 'px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(255,255,255,0.95) 0%, ' + color + ' 34%, rgba(0,0,0,0) 70%)',
    mixBlendMode: 'screen',
    zIndex: '2',
  });
  if (!el) return;
  animateAndRemove(el, [
    {
      transform: 'translate(' + center.x + 'px,' + center.y + 'px) translate(-50%,-50%) scale(0.3)',
      opacity: 0.95,
    },
    {
      transform: 'translate(' + center.x + 'px,' + center.y + 'px) translate(-50%,-50%) scale(1.15)',
      opacity: 0,
    },
  ], { duration, easing: 'ease-out' });
}

// ---------- named flourishes ----------
export function shieldBreakFx(el) {
  const center = anchorCenter(el);
  const color = '#22e6ff';
  radialFlash(center, color, Math.max(120, center.width * 1.1), 420);
  expandingRing(center, color, 70, Math.max(190, center.width * 1.7), 620, 3);
  // Glass-like shards flying outward.
  const shards = 14;
  for (let i = 0; i < shards; i++) {
    const size = randomBetween(9, 22);
    const shard = spawnFxElement('df-fx-shard', {
      width: size + 'px',
      height: size + 'px',
      background: 'linear-gradient(135deg, rgba(255,255,255,0.95), ' + color + ' 55%, rgba(34,230,255,0.15))',
      clipPath: 'polygon(50% 0%, 100% 100%, 0% 78%)',
      boxShadow: '0 0 10px ' + color,
      zIndex: '3',
    });
    if (!shard) return;
    const angle = (i / shards) * Math.PI * 2 + randomBetween(-0.2, 0.2);
    const distance = randomBetween(66, 150);
    const endX = center.x + Math.cos(angle) * distance;
    const endY = center.y + Math.sin(angle) * distance * 0.85 + randomBetween(24, 58);
    animateAndRemove(shard, [
      {
        transform: 'translate(' + center.x + 'px,' + center.y + 'px) translate(-50%,-50%) rotate(' +
          (angle * 57.3) + 'deg) scale(1)',
        opacity: 1,
      },
      {
        transform: 'translate(' + endX + 'px,' + endY + 'px) translate(-50%,-50%) rotate(' +
          (angle * 57.3 + randomBetween(-220, 220)) + 'deg) scale(0.4)',
        opacity: 0,
      },
    ], { duration: randomBetween(560, 860), easing: 'cubic-bezier(0.1, 0.75, 0.3, 1)' });
  }
  burstParticles(el, color, 16);
}

export function critFx(el) {
  const center = anchorCenter(el);
  radialFlash(center, '#ff3ea5', Math.max(170, center.width * 1.5), 520);
  expandingRing(center, '#ffd34d', 80, Math.max(240, center.width * 2), 700, 4);
  expandingRing(center, '#ff3ea5', 60, Math.max(190, center.width * 1.6), 820, 3);
  // Diagonal slash streak.
  const slash = spawnFxElement('df-fx-slash', {
    width: Math.max(150, center.width * 1.35) + 'px',
    height: '7px',
    borderRadius: '4px',
    background: 'linear-gradient(90deg, rgba(0,0,0,0), #ffffff 30%, #ffd34d 55%, rgba(0,0,0,0))',
    boxShadow: '0 0 22px #ff3ea5',
    zIndex: '4',
  });
  if (slash) {
    animateAndRemove(slash, [
      {
        transform: 'translate(' + (center.x - 46) + 'px,' + (center.y - 40) +
          'px) translate(-50%,-50%) rotate(-38deg) scaleX(0.3)',
        opacity: 0,
      },
      {
        transform: 'translate(' + center.x + 'px,' + center.y +
          'px) translate(-50%,-50%) rotate(-38deg) scaleX(1)',
        opacity: 1,
        offset: 0.32,
      },
      {
        transform: 'translate(' + (center.x + 40) + 'px,' + (center.y + 36) +
          'px) translate(-50%,-50%) rotate(-38deg) scaleX(1.06)',
        opacity: 0,
      },
    ], { duration: 560, easing: 'cubic-bezier(0.12, 0.8, 0.3, 1)' });
  }
  burstParticles(el, '#ffd34d', 24);
  burstParticles(el, '#ff3ea5', 16);
  if (el) screenShake(el, 7);
}

export function healFx(el) {
  const center = anchorCenter(el);
  const color = '#2effc4';
  expandingRing(center, color, 60, Math.max(170, center.width * 1.45), 900, 3);
  // Soft motes and plus signs drifting upward.
  const motes = 16;
  for (let i = 0; i < motes; i++) {
    const isPlus = i % 3 === 0;
    const size = isPlus ? randomBetween(13, 19) : randomBetween(4, 8);
    const mote = spawnFxElement('df-fx-heal-mote', {
      width: size + 'px',
      height: size + 'px',
      borderRadius: isPlus ? '0' : '50%',
      background: isPlus ? 'transparent' : color,
      color,
      fontSize: size + 'px',
      fontWeight: '800',
      lineHeight: '1',
      textAlign: 'center',
      textShadow: '0 0 10px ' + color,
      boxShadow: isPlus ? 'none' : '0 0 12px ' + color,
      zIndex: '3',
    });
    if (!mote) return;
    if (isPlus) mote.textContent = '+';
    const startX = center.x + randomBetween(-center.width * 0.38, center.width * 0.38);
    const startY = center.y + randomBetween(0, center.height * 0.34);
    const endX = startX + randomBetween(-22, 22);
    const endY = startY - randomBetween(74, 132);
    animateAndRemove(mote, [
      {
        transform: 'translate(' + startX + 'px,' + startY + 'px) translate(-50%,-50%) scale(0.6)',
        opacity: 0,
      },
      {
        transform: 'translate(' + ((startX + endX) / 2) + 'px,' + ((startY + endY) / 2) +
          'px) translate(-50%,-50%) scale(1.1)',
        opacity: 1,
        offset: 0.35,
      },
      {
        transform: 'translate(' + endX + 'px,' + endY + 'px) translate(-50%,-50%) scale(0.85)',
        opacity: 0,
      },
    ], {
      duration: randomBetween(900, 1300),
      easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
      delay: randomBetween(0, 220),
    });
  }
}

export function resonanceFx(el) {
  const center = anchorCenter(el);
  // Concentric violet-to-cyan rings blooming outward, like a tuned signal locking in.
  const ringColors = ['#8b5cff', '#22e6ff', '#ff3ea5'];
  ringColors.forEach((color, index) => {
    setTimeout(() => {
      expandingRing(center, color, 56, Math.max(200, center.width * 1.8) + index * 34, 880, 3.4 - index * 0.5);
    }, index * 130);
  });
  radialFlash(center, '#8b5cff', Math.max(130, center.width * 1.15), 640);
  // Orbiting sparks that spiral outward.
  const sparks = 14;
  for (let i = 0; i < sparks; i++) {
    const size = randomBetween(3.5, 6.5);
    const color = ringColors[i % ringColors.length];
    const spark = spawnFxElement('df-fx-resonance-spark', {
      width: size + 'px',
      height: size + 'px',
      borderRadius: '50%',
      background: color,
      boxShadow: '0 0 12px ' + color,
      zIndex: '3',
    });
    if (!spark) return;
    const startAngle = (i / sparks) * Math.PI * 2;
    const frames = [];
    const frameCount = 5;
    for (let f = 0; f < frameCount; f++) {
      const t = f / (frameCount - 1);
      const angle = startAngle + t * Math.PI * 1.35;
      const radius = 14 + t * Math.max(72, center.width * 0.62);
      frames.push({
        transform: 'translate(' + (center.x + Math.cos(angle) * radius) + 'px,' +
          (center.y + Math.sin(angle) * radius * 0.82) + 'px) translate(-50%,-50%) scale(' +
          (1 - t * 0.55) + ')',
        opacity: f === 0 ? 0 : 1 - t * 0.85,
        offset: t,
      });
    }
    animateAndRemove(spark, frames, {
      duration: randomBetween(760, 980),
      easing: 'cubic-bezier(0.16, 0.8, 0.3, 1)',
      delay: randomBetween(0, 90),
    });
  }
}
