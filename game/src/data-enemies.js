// DEAD FREQUENCY — enemy definitions and encounter tables.
// Intent templates are cycled by the engine with a weighted rng choice
// (weight defaults to 1). Template fields by type:
//   attack  {dmg, hits}   heavy {dmg}   defend {shield}
//   debuff  {status: 'weak'|'vulnerable'|'frail'|'static', amount: turns/stacks}
//   charge  next intent becomes a heavy attack
//   summon  {summon: enemyId}   buff {strength}   disrupt (band scramble + resonance drain)
// Boss phases (the-silence): phases[] entries {at, pattern, silenceLock?} replace
// the pattern once HP falls to that fraction of max HP. silenceLock means the
// player's active frequency is locked (cannot switch) while that phase lasts.

export const ENEMIES = {
  // ---- Sector 1: The Abandoned Station --------------------------------------
  'antenna-husk': {
    id: 'antenna-husk', name: 'Antenna Husk', hp: [30, 38], sector: 1,
    art: 'antenna-husk',
    flavor: 'It still listens for orders that stopped coming years ago.',
    pattern: [
      { type: 'attack', dmg: 7, hits: 1, weight: 3 },
      { type: 'defend', shield: 6, weight: 1 },
      { type: 'attack', dmg: 4, hits: 2, weight: 2 },
    ],
  },
  'static-hound': {
    id: 'static-hound', name: 'Static Hound', hp: [28, 34], sector: 1,
    art: 'static-hound',
    flavor: 'Barking on a channel nobody broadcasts on anymore.',
    pattern: [
      { type: 'attack', dmg: 6, hits: 1, weight: 3 },
      { type: 'attack', dmg: 3, hits: 3, weight: 2 },
      { type: 'charge', weight: 1 },
      { type: 'heavy', dmg: 13, weight: 1 },
    ],
  },
  'signal-leech': {
    id: 'signal-leech', name: 'Signal Leech', hp: [34, 42], sector: 1,
    art: 'signal-leech',
    flavor: 'It feeds on the space between your words.',
    pattern: [
      { type: 'attack', dmg: 8, hits: 1, weight: 3 },
      { type: 'debuff', status: 'weak', amount: 1, weight: 2 },
      { type: 'defend', shield: 8, weight: 1 },
    ],
  },
  'tower-priest': {
    id: 'tower-priest', name: 'Tower Priest', hp: [55, 64], sector: 1, elite: true,
    art: 'tower-priest',
    flavor: 'Every sermon ends with the same dead tone.',
    pattern: [
      { type: 'attack', dmg: 9, hits: 1, weight: 3 },
      { type: 'buff', strength: 2, weight: 1 },
      { type: 'heavy', dmg: 15, weight: 2 },
      { type: 'defend', shield: 10, weight: 1 },
    ],
  },
  'buzzer-warden': {
    id: 'buzzer-warden', name: 'The Buzzer Warden', hp: [98, 108], sector: 1, boss: true,
    art: 'buzzer-warden',
    flavor: 'It has counted every second of the silence. It is still counting.',
    pattern: [
      { type: 'attack', dmg: 10, hits: 1, weight: 3 },
      { type: 'attack', dmg: 5, hits: 2, weight: 2 },
      { type: 'charge', weight: 1 },
      { type: 'heavy', dmg: 18, weight: 2 },
      { type: 'summon', summon: 'static-hound', weight: 1 },
      { type: 'defend', shield: 12, weight: 1 },
    ],
  },

  // ---- Sector 2: The Distortion Zone ----------------------------------------
  'dish-wraith': {
    id: 'dish-wraith', name: 'Dish Wraith', hp: [44, 54], sector: 2,
    art: 'dish-wraith',
    flavor: 'It points at the sky and waits for an answer in your voice.',
    pattern: [
      { type: 'attack', dmg: 9, hits: 1, weight: 3 },
      { type: 'disrupt', weight: 2 },
      { type: 'attack', dmg: 5, hits: 2, weight: 2 },
    ],
  },
  'mirror-operator': {
    id: 'mirror-operator', name: 'Mirror Operator', hp: [48, 58], sector: 2,
    art: 'mirror-operator',
    flavor: 'It repeats your last transmission back, slightly wrong.',
    pattern: [
      { type: 'attack', dmg: 10, hits: 1, weight: 3 },
      { type: 'debuff', status: 'vulnerable', amount: 1, weight: 2 },
      { type: 'defend', shield: 10, weight: 1 },
      { type: 'disrupt', weight: 1 },
    ],
  },
  'rust-prophet': {
    id: 'rust-prophet', name: 'Rust Prophet', hp: [52, 62], sector: 2,
    art: 'rust-prophet',
    flavor: 'It prophesies in bursts of interference. The bursts are getting longer.',
    pattern: [
      { type: 'attack', dmg: 8, hits: 1, weight: 2 },
      { type: 'debuff', status: 'static', amount: 3, weight: 2 },
      { type: 'buff', strength: 2, weight: 1 },
      { type: 'heavy', dmg: 16, weight: 2 },
    ],
  },
  'dead-dj': {
    id: 'dead-dj', name: 'The Dead DJ', hp: [74, 85], sector: 2, elite: true,
    art: 'dead-dj',
    flavor: 'The last song never ended. It just learned to hunt.',
    pattern: [
      { type: 'attack', dmg: 6, hits: 2, weight: 3 },
      { type: 'disrupt', weight: 2 },
      { type: 'debuff', status: 'frail', amount: 1, weight: 1 },
      { type: 'heavy', dmg: 19, weight: 2 },
    ],
  },
  'distortion-choir': {
    id: 'distortion-choir', name: 'The Distortion Choir', hp: [155, 168], sector: 2, boss: true,
    art: 'distortion-choir',
    flavor: 'Forty voices, one note, no mouths.',
    pattern: [
      { type: 'attack', dmg: 7, hits: 2, weight: 3 },
      { type: 'disrupt', weight: 2 },
      { type: 'summon', summon: 'dish-wraith', weight: 1 },
      { type: 'debuff', status: 'weak', amount: 2, weight: 1 },
      { type: 'heavy', dmg: 21, weight: 2 },
      { type: 'defend', shield: 14, weight: 1 },
    ],
  },

  // ---- Sector 3: The Forgotten Broadcast ------------------------------------
  'eye-choir': {
    id: 'eye-choir', name: 'Eye Choir', hp: [53, 64], sector: 3,
    art: 'eye-choir',
    flavor: 'They harmonize only when something is watching back.',
    pattern: [
      { type: 'attack', dmg: 11, hits: 1, weight: 3 },
      { type: 'debuff', status: 'vulnerable', amount: 2, weight: 2 },
      { type: 'attack', dmg: 6, hits: 2, weight: 2 },
    ],
  },
  'broadcast-giant': {
    id: 'broadcast-giant', name: 'Broadcast Giant', hp: [66, 78], sector: 3,
    art: 'broadcast-giant',
    flavor: 'A walking transmitter tower with a grudge against quiet rooms.',
    pattern: [
      { type: 'attack', dmg: 13, hits: 1, weight: 3 },
      { type: 'charge', weight: 1 },
      { type: 'heavy', dmg: 22, weight: 2 },
      { type: 'defend', shield: 14, weight: 1 },
    ],
  },
  'relay-ghoul': {
    id: 'relay-ghoul', name: 'Relay Ghoul', hp: [55, 66], sector: 3,
    art: 'relay-ghoul',
    flavor: 'It carries messages between the dead and charges by the scream.',
    pattern: [
      { type: 'attack', dmg: 10, hits: 1, weight: 3 },
      { type: 'disrupt', weight: 2 },
      { type: 'debuff', status: 'static', amount: 4, weight: 2 },
      { type: 'buff', strength: 2, weight: 1 },
    ],
  },
  'choir-mother': {
    id: 'choir-mother', name: 'Choir Mother', hp: [92, 106], sector: 3, elite: true,
    art: 'choir-mother',
    flavor: 'She teaches the static to sing in parts.',
    pattern: [
      { type: 'attack', dmg: 8, hits: 2, weight: 3 },
      { type: 'summon', summon: 'eye-choir', weight: 1 },
      { type: 'debuff', status: 'weak', amount: 2, weight: 2 },
      { type: 'heavy', dmg: 23, weight: 2 },
      { type: 'defend', shield: 16, weight: 1 },
    ],
  },
  'forgotten-announcer': {
    id: 'forgotten-announcer', name: 'The Forgotten Announcer', hp: [210, 228], sector: 3, boss: true,
    art: 'forgotten-announcer',
    flavor: 'Good evening. Tonight, the weather is you.',
    pattern: [
      { type: 'attack', dmg: 14, hits: 1, weight: 3 },
      { type: 'attack', dmg: 8, hits: 2, weight: 2 },
      { type: 'disrupt', weight: 2 },
      { type: 'summon', summon: 'relay-ghoul', weight: 1 },
      { type: 'debuff', status: 'frail', amount: 2, weight: 1 },
      { type: 'heavy', dmg: 25, weight: 2 },
    ],
  },

  // ---- Sector 4: The Dead Signal --------------------------------------------
  'frequency-reaper': {
    id: 'frequency-reaper', name: 'Frequency Reaper', hp: [72, 84], sector: 4,
    art: 'frequency-reaper',
    flavor: 'It harvests wavelengths the way winter harvests fields.',
    pattern: [
      { type: 'attack', dmg: 14, hits: 1, weight: 3 },
      { type: 'attack', dmg: 8, hits: 2, weight: 2 },
      { type: 'debuff', status: 'vulnerable', amount: 2, weight: 2 },
    ],
  },
  'void-antenna': {
    id: 'void-antenna', name: 'Void Antenna', hp: [77, 91], sector: 4,
    art: 'void-antenna',
    flavor: 'It receives nothing, perfectly, from everywhere at once.',
    pattern: [
      { type: 'attack', dmg: 12, hits: 1, weight: 3 },
      { type: 'disrupt', weight: 2 },
      { type: 'debuff', status: 'static', amount: 5, weight: 2 },
      { type: 'defend', shield: 16, weight: 1 },
    ],
  },
  'pylon-saint': {
    id: 'pylon-saint', name: 'Pylon Saint', hp: [82, 98], sector: 4,
    art: 'pylon-saint',
    flavor: 'Canonized by a grid that no longer exists.',
    pattern: [
      { type: 'attack', dmg: 15, hits: 1, weight: 3 },
      { type: 'buff', strength: 3, weight: 1 },
      { type: 'charge', weight: 1 },
      { type: 'heavy', dmg: 26, weight: 2 },
      { type: 'defend', shield: 18, weight: 1 },
    ],
  },
  'silence-herald': {
    id: 'silence-herald', name: 'Silence Herald', hp: [118, 136], sector: 4, elite: true,
    art: 'silence-herald',
    flavor: 'It announces nothing, and the nothing arrives on schedule.',
    pattern: [
      { type: 'attack', dmg: 9, hits: 2, weight: 3 },
      { type: 'disrupt', weight: 2 },
      { type: 'debuff', status: 'weak', amount: 2, weight: 2 },
      { type: 'heavy', dmg: 27, weight: 2 },
      { type: 'defend', shield: 18, weight: 1 },
    ],
  },
  'the-silence': {
    id: 'the-silence', name: 'THE SILENCE', hp: [295, 310], sector: 4, boss: true,
    art: 'the-silence',
    flavor: 'The last broadcast was never sent. It is still arriving.',
    pattern: [
      { type: 'attack', dmg: 15, hits: 1, weight: 3 },
      { type: 'attack', dmg: 9, hits: 2, weight: 2 },
      { type: 'disrupt', weight: 2 },
      { type: 'heavy', dmg: 26, weight: 2 },
      { type: 'defend', shield: 20, weight: 1 },
    ],
    phases: [
      {
        at: 0.66,
        pattern: [
          { type: 'attack', dmg: 11, hits: 2, weight: 3 },
          { type: 'summon', summon: 'void-antenna', weight: 2 },
          { type: 'disrupt', weight: 2 },
          { type: 'debuff', status: 'frail', amount: 2, weight: 1 },
          { type: 'heavy', dmg: 29, weight: 2 },
        ],
      },
      {
        at: 0.33,
        silenceLock: true,
        pattern: [
          { type: 'attack', dmg: 17, hits: 1, weight: 3 },
          { type: 'attack', dmg: 10, hits: 3, weight: 2 },
          { type: 'disrupt', weight: 2 },
          { type: 'debuff', status: 'weak', amount: 2, weight: 1 },
          { type: 'heavy', dmg: 32, weight: 2 },
        ],
      },
    ],
  },
};

// Encounter tables per sector. normal/elite hold arrays of enemy-id groups;
// boss holds the single boss id for the sector.
export const ENCOUNTERS = {
  1: {
    normal: [
      ['antenna-husk'],
      ['static-hound', 'static-hound'],
      ['signal-leech'],
      ['antenna-husk', 'static-hound'],
      ['signal-leech', 'static-hound'],
      ['antenna-husk', 'antenna-husk'],
      ['signal-leech', 'antenna-husk'],
    ],
    elite: [
      ['tower-priest'],
      ['tower-priest', 'static-hound'],
      ['tower-priest', 'antenna-husk'],
    ],
    boss: ['buzzer-warden'],
  },
  2: {
    normal: [
      ['dish-wraith'],
      ['mirror-operator'],
      ['rust-prophet'],
      ['dish-wraith', 'dish-wraith'],
      ['mirror-operator', 'dish-wraith'],
      ['rust-prophet', 'dish-wraith'],
      ['mirror-operator', 'rust-prophet'],
    ],
    elite: [
      ['dead-dj'],
      ['dead-dj', 'dish-wraith'],
      ['dead-dj', 'mirror-operator'],
    ],
    boss: ['distortion-choir'],
  },
  3: {
    normal: [
      ['eye-choir'],
      ['relay-ghoul'],
      ['broadcast-giant'],
      ['eye-choir', 'eye-choir'],
      ['relay-ghoul', 'eye-choir'],
      ['broadcast-giant', 'eye-choir'],
      ['relay-ghoul', 'relay-ghoul'],
    ],
    elite: [
      ['choir-mother'],
      ['choir-mother', 'eye-choir'],
      ['choir-mother', 'relay-ghoul'],
    ],
    boss: ['forgotten-announcer'],
  },
  4: {
    normal: [
      ['frequency-reaper'],
      ['void-antenna'],
      ['pylon-saint'],
      ['frequency-reaper', 'frequency-reaper'],
      ['void-antenna', 'frequency-reaper'],
      ['pylon-saint', 'void-antenna'],
      ['frequency-reaper', 'void-antenna', 'frequency-reaper'],
    ],
    elite: [
      ['silence-herald'],
      ['silence-herald', 'frequency-reaper'],
      ['silence-herald', 'void-antenna'],
    ],
    boss: ['the-silence'],
  },
};
