// DEAD FREQUENCY — relic definitions (22 relics).
// hook names are implemented in combat/state per DESIGN.md. value semantics:
//   plain number  amount for that hook (cards, shield, energy, HP, shards %)
//   bandDamage / bandShield   value is {band, amount}
//   midEnergyChance / critChance / shopDiscount   value is a fraction (0.25 = 25%)
//   retainShield  value 1 = shield no longer resets at the start of your turn
// tier is the meta unlock pool (1 = base pool, 2/3 = unlocked later).

export const RELICS = {
  'broken-antenna': {
    id: 'broken-antenna', name: 'Broken Antenna', rarity: 'rare', tier: 1,
    text: 'Attuned cards grant +1 extra Resonance.',
    hook: 'attuneResonance', value: 1,
  },
  'last-receiver': {
    id: 'last-receiver', name: 'The Last Receiver', rarity: 'rare', tier: 1,
    text: 'Draw 1 extra card at the start of each combat.',
    hook: 'combatStartDraw', value: 1,
  },
  'crimson-oscillator': {
    id: 'crimson-oscillator', name: 'Crimson Oscillator', rarity: 'uncommon', tier: 1,
    text: 'HIGH cards deal +2 damage.',
    hook: 'bandDamage', value: { band: 'high', amount: 2 },
  },
  'silent-core': {
    id: 'silent-core', name: 'Silent Core', rarity: 'uncommon', tier: 1,
    text: 'LOW cards grant +3 Shield.',
    hook: 'bandShield', value: { band: 'low', amount: 3 },
  },
  'paradox-engine': {
    id: 'paradox-engine', name: 'Paradox Engine', rarity: 'rare', tier: 2,
    text: 'MID cards have a 25% chance to grant 1 Energy.',
    hook: 'midEnergyChance', value: 0.25,
  },
  'copper-ear': {
    id: 'copper-ear', name: 'Copper Ear', rarity: 'common', tier: 1,
    text: 'Start each combat with 8 Shield.',
    hook: 'combatStartShield', value: 8,
  },
  'ferrite-heart': {
    id: 'ferrite-heart', name: 'Ferrite Heart', rarity: 'common', tier: 1,
    text: 'Gain +8 max HP.',
    hook: 'maxHp', value: 8,
  },
  'warm-vacuum-tube': {
    id: 'warm-vacuum-tube', name: 'Warm Vacuum Tube', rarity: 'common', tier: 1,
    text: 'Start each combat with 2 Resonance.',
    hook: 'startResonance', value: 2,
  },
  'barbed-coil': {
    id: 'barbed-coil', name: 'Barbed Coil', rarity: 'common', tier: 1,
    text: 'Start each combat with 3 Thorns.',
    hook: 'thornsStart', value: 3,
  },
  'merchant-static': {
    id: 'merchant-static', name: 'Merchant Static', rarity: 'common', tier: 1,
    text: 'Shop prices are 20% lower.',
    hook: 'shopDiscount', value: 0.2,
  },
  'field-dressing-kit': {
    id: 'field-dressing-kit', name: 'Field Dressing Kit', rarity: 'common', tier: 1,
    text: 'Heal 4 HP after each combat.',
    hook: 'healAfterCombat', value: 4,
  },
  'overcharged-capacitor': {
    id: 'overcharged-capacitor', name: 'Overcharged Capacitor', rarity: 'uncommon', tier: 1,
    text: 'Gain 1 extra Energy on the first turn of each combat.',
    hook: 'firstTurnEnergy', value: 1,
  },
  'resonant-fork': {
    id: 'resonant-fork', name: 'Resonant Fork', rarity: 'uncommon', tier: 1,
    text: 'The Attuned bonus is +1 stronger (damage and Shield).',
    hook: 'attuneBonus', value: 1,
  },
  'gyroscopic-dial': {
    id: 'gyroscopic-dial', name: 'Gyroscopic Dial', rarity: 'uncommon', tier: 2,
    text: 'Whenever you switch frequency, draw 1 card.',
    hook: 'drawOnSwitch', value: 1,
  },
  'kinetic-tuner': {
    id: 'kinetic-tuner', name: 'Kinetic Tuner', rarity: 'uncommon', tier: 2,
    text: 'Whenever you switch frequency, gain 1 Energy.',
    hook: 'energyOnSwitch', value: 1,
  },
  'surge-relay': {
    id: 'surge-relay', name: 'Surge Relay', rarity: 'uncommon', tier: 1,
    text: 'Resonance Surge costs 1 less Resonance.',
    hook: 'surgeDiscount', value: 1,
  },
  'amplifier-shard': {
    id: 'amplifier-shard', name: 'Amplifier Shard', rarity: 'uncommon', tier: 1,
    text: 'Start each combat with 1 Strength.',
    hook: 'strengthStart', value: 1,
  },
  'wideband-lens': {
    id: 'wideband-lens', name: 'Wideband Lens', rarity: 'rare', tier: 2,
    text: 'Card rewards offer 1 extra choice.',
    hook: 'extraCardChoice', value: 1,
  },
  'ashen-diode': {
    id: 'ashen-diode', name: 'Ashen Diode', rarity: 'rare', tier: 2,
    text: 'Whenever you Exhaust a card, draw 1 card.',
    hook: 'exhaustDraw', value: 1,
  },
  'vampiric-repeater': {
    id: 'vampiric-repeater', name: 'Vampiric Repeater', rarity: 'rare', tier: 3,
    text: 'Whenever an enemy dies, heal 3 HP.',
    hook: 'killHeal', value: 3,
  },
  'glass-harmonic': {
    id: 'glass-harmonic', name: 'Glass Harmonic', rarity: 'legendary', tier: 3,
    text: 'Attuned HIGH cards have a 30% chance to crit for 1.5x damage.',
    hook: 'critChance', value: 0.3,
  },
  'eternal-carrier': {
    id: 'eternal-carrier', name: 'Eternal Carrier', rarity: 'legendary', tier: 3,
    text: 'Your Shield no longer resets at the start of your turn.',
    hook: 'retainShield', value: 1,
  },
};
