// DEAD FREQUENCY — unknown-event definitions (9 events).
// Choice fx semantics for the engine:
//   shards        shards gained (negative would mean shards paid)
//   hp            HP lost when negative, gained when positive (capped at max HP)
//   heal          HP restored (capped at max HP)
//   card          'random' adds a random card, 'rare' adds a random rare card
//   relic         true grants a random relic the player does not own yet
//   curse         true adds the 'dead-air' curse card to the deck
//   upgradeRandom true upgrades a random unupgraded card in the deck
//   removeRandom  true removes a random card from the deck
// An empty fx {} means the choice has no mechanical effect.

export const EVENTS = [
  {
    id: 'the-last-voicemail',
    title: 'The Last Voicemail',
    body: 'An answering machine blinks in the dust, one message waiting. The timestamp is tomorrow. The voice, when you press play, is yours — older, and very tired.',
    choices: [
      {
        label: 'Listen to the whole message',
        result: 'Your older self lists every mistake you are about to make. It hurts to hear. It also helps.',
        fx: { hp: -6, upgradeRandom: true },
      },
      {
        label: 'Smash the machine and take its parts',
        result: 'Copper, capacitors, and a silence that feels almost like relief.',
        fx: { shards: 55 },
      },
      {
        label: 'Leave it blinking',
        result: 'Some messages are load-bearing. You walk on.',
        fx: {},
      },
    ],
  },
  {
    id: 'choir-in-the-walls',
    title: 'Choir in the Walls',
    body: 'Behind the plaster, something harmonizes with the hum of the tower. The notes spell a chord your receiver almost recognizes. Almost.',
    choices: [
      {
        label: 'Sing the missing note',
        result: 'The wall exhales. A panel slides open on a cache the choir was guarding — or feeding.',
        fx: { relic: true, curse: true },
      },
      {
        label: 'Record the chord and sell the tape later',
        result: 'Collectors pay well for haunted audio. You try not to think about why.',
        fx: { shards: 70 },
      },
      {
        label: 'Cover your ears and move on',
        result: 'The harmony follows you for three floors, then gives up.',
        fx: {},
      },
    ],
  },
  {
    id: 'the-operator-before-you',
    title: 'The Operator Before You',
    body: 'A skeleton in a signal corps uniform sits at a dead console, headphones still on. A logbook lies open. The last entry is in handwriting that shakes.',
    choices: [
      {
        label: 'Read the logbook',
        result: 'Coordinates, frequencies, warnings. One page is a transmission you have never seen before.',
        fx: { card: 'rare' },
      },
      {
        label: 'Take the headphones',
        result: 'They fit perfectly. That is the worst part. Inside the padding: a fortune in shards.',
        fx: { shards: 45, hp: -4 },
      },
      {
        label: 'Bury them properly',
        result: 'It takes an hour you do not have. You sleep better for it anyway.',
        fx: { heal: 10 },
      },
    ],
  },
  {
    id: 'static-shrine',
    title: 'Static Shrine',
    body: 'Someone built an altar out of broken radios, each tuned to a different dead channel. Offerings of batteries and teeth. The static here sounds almost like breathing.',
    choices: [
      {
        label: 'Offer your blood to the dial',
        result: 'The radios breathe in. Something in the tower breathes out, and your deck feels heavier with power.',
        fx: { hp: -8, card: 'rare' },
      },
      {
        label: 'Offer a memory instead',
        result: 'You forget a face you loved. The shrine accepts. A card in your deck forgets its flaws.',
        fx: { upgradeRandom: true, curse: true },
      },
      {
        label: 'Take the batteries and run',
        result: 'The breathing stops. You do not look back to check if it resumes.',
        fx: { shards: 40 },
      },
    ],
  },
  {
    id: 'emergency-broadcast',
    title: 'Emergency Broadcast',
    body: 'Every speaker on this floor crackles alive at once: "THIS IS NOT A TEST." Then your name, read slowly, in a voice made of overlapping strangers.',
    choices: [
      {
        label: 'Answer the broadcast',
        result: 'You speak your name back. The tower rewards honesty, or punishes it. Hard to tell which.',
        fx: { relic: true, hp: -10 },
      },
      {
        label: 'Cut the power to the floor',
        result: 'Darkness, then quiet, then the ordinary hum. Your hands stop shaking eventually.',
        fx: { heal: 8 },
      },
      {
        label: 'Record it for study',
        result: 'Playback reveals a second message buried under the first, addressed to whoever climbs next.',
        fx: { card: 'random', shards: 25 },
      },
    ],
  },
  {
    id: 'the-quiet-room',
    title: 'The Quiet Room',
    body: 'A soundproofed studio, untouched. Inside, the silence is total — the first true quiet since the world ended. It feels like a held breath.',
    choices: [
      {
        label: 'Rest in the quiet',
        result: 'You sleep without dreams for the first time in years.',
        fx: { heal: 16 },
      },
      {
        label: 'Tune your equipment in the quiet',
        result: 'With no interference, every adjustment is perfect. One of your transmissions sharpens.',
        fx: { upgradeRandom: true },
      },
      {
        label: 'Leave before the quiet notices you',
        result: 'The door sighs shut behind you. Something in there sighs back.',
        fx: {},
      },
    ],
  },
  {
    id: 'pirate-signal',
    title: 'Pirate Signal',
    body: 'A rogue transmitter loops an advertisement for a station that never existed, selling cures for a disease called listening. The loop has a gap. The gap has a door.',
    choices: [
      {
        label: 'Buy the cure',
        result: 'It tastes like copper and childhood. The ringing in your ears fades — along with something else.',
        fx: { heal: 12, removeRandom: true },
      },
      {
        label: 'Hijack the transmitter',
        result: 'For one glorious minute, the tower broadcasts you. The shards rain down like applause.',
        fx: { shards: 85, hp: -6 },
      },
      {
        label: 'Jam the signal and move on',
        result: 'The advertisement dies mid-sentence. Somewhere, a salesman mourns.',
        fx: { card: 'random' },
      },
    ],
  },
  {
    id: 'antenna-graveyard',
    title: 'Antenna Graveyard',
    body: 'Rows of fallen antennas, each tagged with a date and a name. The newest tag is blank. The oldest predates the tower. Your receiver picks up a slow, patient pulse.',
    choices: [
      {
        label: 'Dig where the pulse is strongest',
        result: 'Beneath the soil: a sealed case, and something that scratches back.',
        fx: { relic: true, curse: true },
      },
      {
        label: 'Salvage the fallen antennas',
        result: 'Good metal, honest work. The pulse keeps time while you strip the dead.',
        fx: { shards: 60 },
      },
      {
        label: 'Add your name to the blank tag',
        result: 'A promise, or a warning. The pulse steadies, as if satisfied.',
        fx: { heal: 6, upgradeRandom: true },
      },
    ],
  },
  {
    id: 'the-switchboard',
    title: 'The Switchboard',
    body: 'An ancient switchboard, cables swaying though there is no wind. One line rings. The label beneath it reads: THE SILENCE — DO NOT ANSWER. It keeps ringing.',
    choices: [
      {
        label: 'Answer it',
        result: 'Nothing speaks. But the nothing has shape, and the shape stays with you, and it is useful.',
        fx: { card: 'rare', curse: true },
      },
      {
        label: 'Rip out every cable',
        result: 'Sparks, then stillness. In the wreckage: a cache of shards some operator hid from the ringing.',
        fx: { shards: 75, hp: -5 },
      },
      {
        label: 'Let it ring',
        result: 'You climb. The ringing climbs with you for a while, then thinks better of it.',
        fx: {},
      },
    ],
  },
];
