// DEAD FREQUENCY — fully synthesized audio. No external assets: every track and
// sound effect is built from oscillators, filtered noise and envelopes.
// Call initAudio() from a user gesture; before that every function is a safe
// no-op (playMusic remembers the requested track and starts it on init).

let audioContext = null;
let masterGain = null;
let musicGain = null;
let sfxGain = null;
let noiseBuffer = null;

const volumes = { master: 0.8, music: 0.45, sfx: 0.85 };
let muted = false;
let pendingTrack = null;
let currentMusic = null; // { name, bus, step, nextStepTime, timerId, cleanup }

const MUSIC_FADE_SECONDS = 0.85;
const SCHEDULER_INTERVAL_MS = 27;
const SCHEDULE_AHEAD_SECONDS = 0.14;

function clamp01(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.min(1, Math.max(0, num));
}

function applyVolumes(rampSeconds) {
  if (!audioContext) return;
  const now = audioContext.currentTime;
  const ramp = rampSeconds == null ? 0.06 : rampSeconds;
  const masterTarget = muted ? 0 : volumes.master;
  masterGain.gain.setTargetAtTime(masterTarget, now, ramp);
  musicGain.gain.setTargetAtTime(volumes.music, now, ramp);
  sfxGain.gain.setTargetAtTime(volumes.sfx, now, ramp);
}

export function initAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') {
      audioContext.resume().catch(() => {});
    }
    return true;
  }
  const AudioContextCtor = typeof window !== 'undefined'
    ? window.AudioContext || window.webkitAudioContext
    : null;
  if (!AudioContextCtor) return false;
  try {
    audioContext = new AudioContextCtor();
  } catch (err) {
    audioContext = null;
    return false;
  }

  // Master chain: music + sfx -> master -> compressor (limiter) -> destination.
  const compressor = audioContext.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.knee.value = 18;
  compressor.ratio.value = 10;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.24;
  compressor.connect(audioContext.destination);

  masterGain = audioContext.createGain();
  masterGain.connect(compressor);
  musicGain = audioContext.createGain();
  musicGain.connect(masterGain);
  sfxGain = audioContext.createGain();
  sfxGain.connect(masterGain);
  applyVolumes(0.01);

  // One shared white-noise buffer reused by every noise-based sound.
  const noiseLength = audioContext.sampleRate * 2;
  noiseBuffer = audioContext.createBuffer(1, noiseLength, audioContext.sampleRate);
  const channel = noiseBuffer.getChannelData(0);
  for (let i = 0; i < noiseLength; i++) {
    channel[i] = Math.random() * 2 - 1;
  }

  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(() => {});
  }
  if (pendingTrack) {
    const track = pendingTrack;
    pendingTrack = null;
    playMusic(track);
  }
  return true;
}

export function setVolumes(master, music, sfx) {
  const nextMaster = clamp01(master);
  const nextMusic = clamp01(music);
  const nextSfx = clamp01(sfx);
  if (nextMaster != null) volumes.master = nextMaster;
  if (nextMusic != null) volumes.music = nextMusic;
  if (nextSfx != null) volumes.sfx = nextSfx;
  applyVolumes();
}

export function getVolumes() {
  return { master: volumes.master, music: volumes.music, sfx: volumes.sfx };
}

export function setMuted(nextMuted) {
  muted = Boolean(nextMuted);
  applyVolumes(0.03);
}

export function isMuted() {
  return muted;
}

// ---------- synthesis helpers ----------
function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// One enveloped oscillator note. opts: {type, freq, freqEnd, time, dur, peak,
// attack, detune, filterType, filterFreq, filterFreqEnd, filterQ, destination}
function toneNote(opts) {
  if (!audioContext) return;
  const time = opts.time == null ? audioContext.currentTime : opts.time;
  const dur = Math.max(0.02, opts.dur || 0.25);
  const peak = opts.peak == null ? 0.2 : opts.peak;
  const attack = Math.min(dur * 0.9, opts.attack == null ? 0.008 : opts.attack);

  const osc = audioContext.createOscillator();
  osc.type = opts.type || 'sine';
  osc.frequency.setValueAtTime(Math.max(20, opts.freq || 440), time);
  if (opts.freqEnd) {
    if (opts.glide === 'linear') {
      osc.frequency.linearRampToValueAtTime(Math.max(20, opts.freqEnd), time + dur);
    } else {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), time + dur);
    }
  }
  if (opts.detune) osc.detune.value = opts.detune;

  const gain = audioContext.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), time + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  let head = osc;
  if (opts.filterType || opts.filterFreq) {
    const filter = audioContext.createBiquadFilter();
    filter.type = opts.filterType || 'lowpass';
    filter.frequency.setValueAtTime(opts.filterFreq || 2400, time);
    if (opts.filterFreqEnd) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.filterFreqEnd), time + dur);
    }
    filter.Q.value = opts.filterQ == null ? 0.7 : opts.filterQ;
    osc.connect(filter);
    head = filter;
  }
  head.connect(gain);
  gain.connect(opts.destination || sfxGain);
  osc.start(time);
  osc.stop(time + dur + 0.05);
}

// One enveloped noise burst. opts: {time, dur, peak, attack, filterType,
// filterFreq, filterFreqEnd, filterQ, destination, playbackRate}
function noiseBurst(opts) {
  if (!audioContext || !noiseBuffer) return;
  const time = opts.time == null ? audioContext.currentTime : opts.time;
  const dur = Math.max(0.02, opts.dur || 0.2);
  const peak = opts.peak == null ? 0.2 : opts.peak;
  const attack = Math.min(dur * 0.9, opts.attack == null ? 0.004 : opts.attack);

  const source = audioContext.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  source.playbackRate.value = opts.playbackRate || 1;

  const filter = audioContext.createBiquadFilter();
  filter.type = opts.filterType || 'bandpass';
  filter.frequency.setValueAtTime(opts.filterFreq || 1600, time);
  if (opts.filterFreqEnd) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.filterFreqEnd), time + dur);
  }
  filter.Q.value = opts.filterQ == null ? 0.8 : opts.filterQ;

  const gain = audioContext.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), time + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(opts.destination || sfxGain);
  // Random offset so repeated bursts never sound identical.
  source.start(time, Math.random() * 1.6);
  source.stop(time + dur + 0.05);
}

// Continuous filtered radio static; returns a stop function.
function startRadioStatic(destination, peak, centerFreq) {
  if (!audioContext || !noiseBuffer) return function stopStatic() {};
  const source = audioContext.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const filter = audioContext.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = centerFreq || 1900;
  filter.Q.value = 0.45;
  const gain = audioContext.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(peak, audioContext.currentTime, 1.4);
  // Slow wandering of the static band, like a receiver hunting for a signal.
  const lfo = audioContext.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = audioContext.createGain();
  lfoGain.gain.value = (centerFreq || 1900) * 0.45;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  source.start();
  lfo.start();
  return function stopStatic() {
    const now = audioContext.currentTime;
    gain.gain.setTargetAtTime(0, now, 0.25);
    setTimeout(() => {
      try { source.stop(); } catch (err) { /* already stopped */ }
      try { lfo.stop(); } catch (err) { /* already stopped */ }
      try { gain.disconnect(); } catch (err) { /* already gone */ }
    }, 900);
  };
}

// ---------- drum voices (shared by combat / boss) ----------
function kickDrum(time, destination, peak) {
  toneNote({
    type: 'sine', freq: 128, freqEnd: 44, time, dur: 0.24,
    peak: peak || 0.5, attack: 0.003, destination,
  });
  noiseBurst({
    time, dur: 0.03, peak: 0.1, filterType: 'highpass', filterFreq: 2400, destination,
  });
}

function hatTick(time, destination, open, peak) {
  noiseBurst({
    time, dur: open ? 0.16 : 0.045, peak: peak || (open ? 0.09 : 0.06),
    filterType: 'highpass', filterFreq: 7200, filterQ: 0.6, destination,
  });
}

function snareHit(time, destination, peak) {
  noiseBurst({
    time, dur: 0.15, peak: peak || 0.2, filterType: 'bandpass',
    filterFreq: 1900, filterFreqEnd: 900, filterQ: 0.9, destination,
  });
  toneNote({
    type: 'triangle', freq: 196, freqEnd: 142, time, dur: 0.09,
    peak: 0.12, attack: 0.002, destination,
  });
}

function taikoTom(time, destination, baseFreq, peak) {
  toneNote({
    type: 'sine', freq: baseFreq * 1.9, freqEnd: baseFreq, time, dur: 0.62,
    peak: peak || 0.55, attack: 0.004, destination,
  });
  noiseBurst({
    time, dur: 0.07, peak: 0.14, filterType: 'lowpass', filterFreq: 900, destination,
  });
}

// Soft detuned pad chord.
function padChord(midis, time, dur, destination, peak, filterFreq) {
  for (const midi of midis) {
    for (const detune of [-6, 5]) {
      toneNote({
        type: 'triangle', freq: midiToFreq(midi), detune, time, dur,
        peak: (peak || 0.05) / midis.length * 2.2,
        attack: Math.min(1.4, dur * 0.34),
        filterType: 'lowpass', filterFreq: filterFreq || 950,
        destination,
      });
    }
  }
}

// ---------- music tracks ----------
// Each track: bpm, totalSteps (16th-note steps per loop), scheduleStep(step,
// time, bus) and optional onStart(bus) -> cleanup for continuous layers.
// One-shot tracks (victory / defeat) stop scheduling after totalSteps.
const D_MINOR_ARP = [62, 65, 69, 72, 74, 72, 69, 65]; // D4 F4 A4 C5 D5 ...

const MUSIC_TRACKS = {
  menu: {
    bpm: 58,
    totalSteps: 64, // 4 bars
    onStart(bus) {
      return startRadioStatic(bus, 0.012, 1700);
    },
    scheduleStep(step, time, bus) {
      const bar = Math.floor(step / 16);
      const stepInBar = step % 16;
      const chords = [
        [50, 53, 57], // Dm
        [46, 50, 53], // Bb
        [41, 45, 48], // F (low)
        [45, 49, 52], // A
      ];
      const roots = [38, 34, 29, 33];
      const barDur = (60 / 58) * 4;
      if (stepInBar === 0) {
        padChord(chords[bar], time, barDur * 1.06, bus, 0.085, 820);
        toneNote({
          type: 'sine', freq: midiToFreq(roots[bar]), time, dur: barDur,
          peak: 0.11, attack: 0.5, destination: bus,
        });
      }
      // Slow sine arpeggio, one note per beat, drifting pattern per bar.
      if (stepInBar % 4 === 0) {
        const arpIndex = (stepInBar / 4 + bar * 3) % D_MINOR_ARP.length;
        toneNote({
          type: 'sine', freq: midiToFreq(D_MINOR_ARP[arpIndex]), time, dur: 1.5,
          peak: 0.055, attack: 0.02, destination: bus,
        });
        toneNote({
          type: 'sine', freq: midiToFreq(D_MINOR_ARP[arpIndex] + 12), time: time + 0.02, dur: 0.9,
          peak: 0.014, attack: 0.02, destination: bus,
        });
      }
      // A lone receiver blip late in the loop.
      if (step === 58) {
        toneNote({ type: 'sine', freq: 1568, time, dur: 0.22, peak: 0.028, attack: 0.005, destination: bus });
        toneNote({ type: 'sine', freq: 1568, time: time + 0.3, dur: 0.3, peak: 0.018, attack: 0.005, destination: bus });
      }
    },
  },

  explore: {
    bpm: 76,
    totalSteps: 64,
    onStart(bus) {
      return startRadioStatic(bus, 0.007, 2300);
    },
    scheduleStep(step, time, bus) {
      const bar = Math.floor(step / 16);
      const stepInBar = step % 16;
      const roots = [38, 38, 34, 36]; // D D Bb C
      const chords = [
        [50, 53, 57],
        [50, 53, 60],
        [46, 50, 53],
        [48, 51, 55],
      ];
      const barDur = (60 / 76) * 4;
      if (stepInBar === 0) {
        padChord(chords[bar], time, barDur * 1.04, bus, 0.055, 760);
      }
      // Sparse heartbeat pulse on beats 1 and 3.
      if (stepInBar === 0 || stepInBar === 8) {
        toneNote({
          type: 'sine', freq: midiToFreq(roots[bar] + 12), freqEnd: midiToFreq(roots[bar]),
          time, dur: 0.42, peak: 0.16, attack: 0.006, destination: bus,
        });
      }
      if (stepInBar === 11 && bar % 2 === 1) {
        toneNote({
          type: 'sine', freq: midiToFreq(roots[bar] + 19), time, dur: 0.3,
          peak: 0.07, attack: 0.006, destination: bus,
        });
      }
      // Occasional distant arp notes, never on the beat.
      const arpSteps = { 6: 69, 14: 65, 22: 72, 38: 69, 46: 74, 54: 65 };
      if (arpSteps[step]) {
        toneNote({
          type: 'sine', freq: midiToFreq(arpSteps[step]), time, dur: 1.1,
          peak: 0.045, attack: 0.015, destination: bus,
        });
      }
      if (step === 30 || step === 62) {
        noiseBurst({
          time, dur: 0.24, peak: 0.02, filterType: 'bandpass',
          filterFreq: 2600, filterFreqEnd: 1200, filterQ: 2.4, destination: bus,
        });
      }
    },
  },

  combat: {
    bpm: 132,
    totalSteps: 32, // 2 bars
    scheduleStep(step, time, bus) {
      const stepInBar = step % 16;
      const secondBar = step >= 16;
      if (stepInBar % 4 === 0) kickDrum(time, bus, 0.46);
      if (stepInBar === 4 || stepInBar === 12) snareHit(time, bus, 0.17);
      if (stepInBar % 2 === 0) {
        hatTick(time, bus, stepInBar === 14, stepInBar % 4 === 2 ? 0.075 : 0.045);
      }
      // Driving 8th-note bassline in D minor.
      if (stepInBar % 2 === 0) {
        const bassLine = secondBar
          ? [38, 38, 41, 38, 43, 38, 45, 41]
          : [38, 38, 38, 41, 38, 38, 43, 45];
        const midi = bassLine[stepInBar / 2];
        toneNote({
          type: 'sawtooth', freq: midiToFreq(midi), time, dur: 0.21,
          peak: 0.16, attack: 0.004,
          filterType: 'lowpass', filterFreq: 1500, filterFreqEnd: 320, filterQ: 4,
          destination: bus,
        });
        toneNote({
          type: 'sine', freq: midiToFreq(midi), time, dur: 0.2,
          peak: 0.12, attack: 0.004, destination: bus,
        });
      }
      // Tense 16th-note arpeggio.
      const arpPattern = [62, 65, 69, 65, 62, 65, 72, 69, 62, 65, 69, 65, 74, 72, 69, 65];
      toneNote({
        type: 'square', freq: midiToFreq(arpPattern[stepInBar] + (secondBar ? 3 : 0)),
        time, dur: 0.11, peak: 0.032, attack: 0.003,
        filterType: 'lowpass', filterFreq: 2600, destination: bus,
      });
      // Minor stab at each bar head.
      if (stepInBar === 0) {
        padChord(secondBar ? [53, 57, 62] : [50, 53, 57], time, 0.7, bus, 0.07, 1500);
      }
    },
  },

  boss: {
    bpm: 148,
    totalSteps: 32,
    onStart(bus) {
      return startRadioStatic(bus, 0.009, 1300);
    },
    scheduleStep(step, time, bus) {
      const stepInBar = step % 16;
      const secondBar = step >= 16;
      // Taiko pattern: heavy, syncopated.
      if (stepInBar === 0 || stepInBar === 7 || stepInBar === 10) {
        taikoTom(time, bus, stepInBar === 0 ? 49 : 58.27, 0.5);
      }
      if (stepInBar === 4 || stepInBar === 12) snareHit(time, bus, 0.2);
      if (stepInBar % 2 === 0) hatTick(time, bus, false, 0.055);
      if (stepInBar === 15) hatTick(time, bus, true, 0.08);
      // Dissonant bass: D against Eb and Ab (tritone).
      if (stepInBar % 2 === 0) {
        const bassLine = secondBar
          ? [38, 39, 38, 44, 38, 39, 46, 44]
          : [38, 38, 39, 38, 44, 38, 39, 37];
        const midi = bassLine[stepInBar / 2];
        toneNote({
          type: 'sawtooth', freq: midiToFreq(midi), time, dur: 0.19,
          peak: 0.17, attack: 0.004,
          filterType: 'lowpass', filterFreq: 1700, filterFreqEnd: 300, filterQ: 5,
          destination: bus,
        });
        toneNote({
          type: 'sine', freq: midiToFreq(midi), time, dur: 0.18,
          peak: 0.13, attack: 0.004, destination: bus,
        });
      }
      // Chromatic creeping arp, quiet but relentless.
      const creep = [62, 63, 62, 65, 64, 63, 62, 68, 67, 65, 63, 62, 61, 62, 63, 65];
      toneNote({
        type: 'triangle', freq: midiToFreq(creep[stepInBar] + (secondBar ? 6 : 0)),
        time, dur: 0.12, peak: 0.045, attack: 0.003, destination: bus,
      });
      // Dissonant cluster pad swelling under each bar.
      if (stepInBar === 0) {
        padChord(secondBar ? [50, 51, 56] : [50, 51, 57], time, (60 / 148) * 4, bus, 0.06, 900);
      }
    },
  },

  victory: {
    bpm: 96,
    totalSteps: 32,
    oneShot: true,
    scheduleStep(step, time, bus) {
      // Rising D-major arpeggio over a warm pad, then a held shimmer.
      const rise = { 0: 62, 4: 66, 8: 69, 12: 74, 16: 78, 20: 81 };
      if (rise[step]) {
        toneNote({
          type: 'triangle', freq: midiToFreq(rise[step]), time, dur: 1.15,
          peak: 0.11, attack: 0.01, destination: bus,
        });
        toneNote({
          type: 'sine', freq: midiToFreq(rise[step] + 12), time, dur: 0.8,
          peak: 0.03, attack: 0.01, destination: bus,
        });
      }
      if (step === 0) padChord([50, 54, 57], time, 3.4, bus, 0.08, 1300);
      if (step === 16) padChord([54, 57, 62], time, 2.6, bus, 0.08, 1500);
      if (step === 0 || step === 16) {
        toneNote({
          type: 'sine', freq: midiToFreq(38), time, dur: 1.6,
          peak: 0.13, attack: 0.02, destination: bus,
        });
      }
      if (step === 24) {
        // Final sparkle cascade.
        [86, 81, 78, 74].forEach((midi, i) => {
          toneNote({
            type: 'sine', freq: midiToFreq(midi), time: time + i * 0.09, dur: 0.9,
            peak: 0.045, attack: 0.005, destination: bus,
          });
        });
      }
    },
  },

  defeat: {
    bpm: 52,
    totalSteps: 32,
    oneShot: true,
    onStart(bus) {
      return startRadioStatic(bus, 0.016, 1100);
    },
    scheduleStep(step, time, bus) {
      // Slow descending line into the static.
      const fall = { 0: 62, 8: 60, 16: 58, 24: 57 };
      if (fall[step]) {
        toneNote({
          type: 'triangle', freq: midiToFreq(fall[step]), freqEnd: midiToFreq(fall[step]) * 0.985,
          time, dur: 2.1, peak: 0.1, attack: 0.06,
          filterType: 'lowpass', filterFreq: 1400, filterFreqEnd: 500,
          destination: bus,
        });
      }
      if (step === 0) {
        padChord([50, 53, 57], time, 4.4, bus, 0.07, 700);
        taikoTom(time, bus, 41.2, 0.42);
      }
      if (step === 16) padChord([46, 50, 53], time, 3.8, bus, 0.06, 620);
      if (step === 24) {
        toneNote({
          type: 'sine', freq: midiToFreq(33), freqEnd: 30, time, dur: 2.6,
          peak: 0.14, attack: 0.08, destination: bus,
        });
      }
    },
  },
};

function stopCurrentMusic(fadeSeconds) {
  if (!currentMusic) return;
  const music = currentMusic;
  currentMusic = null;
  if (music.timerId) clearInterval(music.timerId);
  if (music.cleanup) {
    try { music.cleanup(); } catch (err) { /* layer already gone */ }
  }
  if (audioContext && music.bus) {
    const now = audioContext.currentTime;
    music.bus.gain.cancelScheduledValues(now);
    music.bus.gain.setTargetAtTime(0, now, Math.max(0.03, fadeSeconds / 3));
    setTimeout(() => {
      try { music.bus.disconnect(); } catch (err) { /* already gone */ }
    }, fadeSeconds * 1000 + 250);
  }
}

export function playMusic(track) {
  if (!audioContext) {
    pendingTrack = track || null;
    return;
  }
  if (!track) {
    stopCurrentMusic(MUSIC_FADE_SECONDS);
    return;
  }
  const definition = MUSIC_TRACKS[track];
  if (!definition) return;
  if (currentMusic && currentMusic.name === track && !definition.oneShot) return;

  stopCurrentMusic(MUSIC_FADE_SECONDS);

  const bus = audioContext.createGain();
  bus.gain.value = 0;
  bus.connect(musicGain);
  const now = audioContext.currentTime;
  bus.gain.setTargetAtTime(1, now, MUSIC_FADE_SECONDS / 3);

  const music = {
    name: track,
    bus,
    step: 0,
    nextStepTime: now + 0.07,
    timerId: null,
    cleanup: definition.onStart ? definition.onStart(bus) : null,
  };
  currentMusic = music;

  const secondsPerStep = 60 / definition.bpm / 4;
  const schedulerTick = () => {
    if (currentMusic !== music) return;
    while (music.nextStepTime < audioContext.currentTime + SCHEDULE_AHEAD_SECONDS) {
      definition.scheduleStep(music.step, music.nextStepTime, bus);
      music.step += 1;
      music.nextStepTime += secondsPerStep;
      if (music.step >= definition.totalSteps) {
        if (definition.oneShot) {
          // Jingle fully scheduled: stop the clock, let the tail ring out,
          // then release the bus. currentMusic clears so a replay works.
          clearInterval(music.timerId);
          const tailMs = Math.max(0, (music.nextStepTime - audioContext.currentTime) * 1000) + 2600;
          setTimeout(() => {
            if (music.cleanup) {
              try { music.cleanup(); } catch (err) { /* already gone */ }
            }
            try { bus.disconnect(); } catch (err) { /* already gone */ }
          }, tailMs);
          if (currentMusic === music) currentMusic = null;
          return;
        }
        music.step = 0;
      }
    }
  };
  schedulerTick();
  music.timerId = setInterval(schedulerTick, SCHEDULER_INTERVAL_MS);
}

// ---------- sound effects ----------
// sfx(name, opts): opts.volume scales loudness, opts.pitch scales frequency.
// Safe no-op before initAudio() and for unknown names.
export function sfx(name, opts) {
  if (!audioContext) return;
  const options = opts || {};
  const volume = options.volume == null ? 1 : Math.min(1.6, Math.max(0, options.volume));
  const pitch = options.pitch == null ? 1 : Math.min(2.4, Math.max(0.4, options.pitch));
  const now = audioContext.currentTime;
  const peak = (value) => value * volume;
  const freq = (value) => value * pitch;

  switch (name) {
    case 'card-low': {
      // Deep teal thump with a soft noise bed.
      toneNote({ type: 'sine', freq: freq(196), freqEnd: freq(130), time: now, dur: 0.3, peak: peak(0.34), attack: 0.006 });
      toneNote({ type: 'triangle', freq: freq(98), time: now, dur: 0.34, peak: peak(0.16), attack: 0.006 });
      noiseBurst({ time: now, dur: 0.16, peak: peak(0.05), filterType: 'lowpass', filterFreq: 700 });
      break;
    }
    case 'card-mid': {
      // Clean cyan blip, two harmonics.
      toneNote({ type: 'triangle', freq: freq(440), freqEnd: freq(587), time: now, dur: 0.2, peak: peak(0.24), attack: 0.005 });
      toneNote({ type: 'sine', freq: freq(880), freqEnd: freq(1175), time: now, dur: 0.16, peak: peak(0.09), attack: 0.005 });
      break;
    }
    case 'card-high': {
      // Bright magenta sparkle arpeggio.
      [880, 1175, 1568].forEach((base, i) => {
        toneNote({
          type: 'sine', freq: freq(base), time: now + i * 0.045, dur: 0.24,
          peak: peak(0.17 - i * 0.03), attack: 0.004,
        });
      });
      noiseBurst({ time: now, dur: 0.2, peak: peak(0.035), filterType: 'highpass', filterFreq: 6000 });
      break;
    }
    case 'switch': {
      // Frequency retune: bandpass sweep riding an oscillator glide.
      toneNote({
        type: 'sawtooth', freq: freq(220), freqEnd: freq(880), time: now, dur: 0.32,
        peak: peak(0.1), attack: 0.01,
        filterType: 'bandpass', filterFreq: 500, filterFreqEnd: 3200, filterQ: 3.2,
      });
      noiseBurst({
        time: now, dur: 0.32, peak: peak(0.09), attack: 0.02,
        filterType: 'bandpass', filterFreq: 600, filterFreqEnd: 3800, filterQ: 2.6,
      });
      toneNote({ type: 'sine', freq: freq(1318), time: now + 0.3, dur: 0.16, peak: peak(0.1), attack: 0.004 });
      break;
    }
    case 'resonance': {
      // Charge rising through harmonics, ready to surge.
      toneNote({
        type: 'sine', freq: freq(330), freqEnd: freq(990), time: now, dur: 0.42,
        peak: peak(0.16), attack: 0.03,
      });
      toneNote({
        type: 'triangle', freq: freq(495), freqEnd: freq(1485), time: now + 0.05, dur: 0.4,
        peak: peak(0.08), attack: 0.04,
      });
      noiseBurst({
        time: now, dur: 0.42, peak: peak(0.045), attack: 0.08,
        filterType: 'bandpass', filterFreq: 900, filterFreqEnd: 4200, filterQ: 2,
      });
      break;
    }
    case 'surge': {
      // Discharge: whoosh up, sub boom, shimmer tail.
      noiseBurst({
        time: now, dur: 0.5, peak: peak(0.2), attack: 0.16,
        filterType: 'bandpass', filterFreq: 500, filterFreqEnd: 5200, filterQ: 1.6,
      });
      toneNote({ type: 'sine', freq: freq(90), freqEnd: freq(46), time: now + 0.3, dur: 0.55, peak: peak(0.42), attack: 0.005 });
      [784, 1047, 1319, 1568].forEach((base, i) => {
        toneNote({
          type: 'sine', freq: freq(base), time: now + 0.32 + i * 0.05, dur: 0.5,
          peak: peak(0.1 - i * 0.016), attack: 0.006,
        });
      });
      break;
    }
    case 'hit': {
      noiseBurst({
        time: now, dur: 0.14, peak: peak(0.3), filterType: 'lowpass',
        filterFreq: 2600, filterFreqEnd: 500,
      });
      toneNote({ type: 'sine', freq: freq(160), freqEnd: freq(72), time: now, dur: 0.18, peak: peak(0.32), attack: 0.003 });
      break;
    }
    case 'crit': {
      noiseBurst({
        time: now, dur: 0.2, peak: peak(0.34), filterType: 'lowpass',
        filterFreq: 4200, filterFreqEnd: 600,
      });
      toneNote({ type: 'sine', freq: freq(120), freqEnd: freq(48), time: now, dur: 0.34, peak: peak(0.46), attack: 0.003 });
      // Metallic ping: inharmonic partials.
      [2093, 2960, 4186].forEach((base, i) => {
        toneNote({
          type: 'sine', freq: freq(base), time: now + 0.01, dur: 0.42 - i * 0.08,
          peak: peak(0.11 - i * 0.025), attack: 0.002,
        });
      });
      break;
    }
    case 'shield': {
      // Glassy ward chime.
      [1047, 1568, 2093].forEach((base, i) => {
        toneNote({
          type: 'sine', freq: freq(base), time: now + i * 0.035, dur: 0.42,
          peak: peak(0.12 - i * 0.028), attack: 0.004,
        });
      });
      noiseBurst({ time: now, dur: 0.12, peak: peak(0.03), filterType: 'highpass', filterFreq: 7000 });
      break;
    }
    case 'shield-break': {
      // Shattering ward: noise crack plus falling glass pings.
      noiseBurst({
        time: now, dur: 0.3, peak: peak(0.3), filterType: 'highpass', filterFreq: 3200,
      });
      noiseBurst({
        time: now, dur: 0.16, peak: peak(0.22), filterType: 'bandpass',
        filterFreq: 2400, filterFreqEnd: 700, filterQ: 1.2,
      });
      for (let i = 0; i < 6; i++) {
        toneNote({
          type: 'sine', freq: freq(1800 + Math.random() * 2400),
          freqEnd: freq(900 + Math.random() * 900),
          time: now + 0.02 + i * 0.045, dur: 0.22,
          peak: peak(0.07), attack: 0.002,
        });
      }
      toneNote({ type: 'sine', freq: freq(220), freqEnd: freq(98), time: now, dur: 0.3, peak: peak(0.2), attack: 0.004 });
      break;
    }
    case 'enemy-attack': {
      // Guttural saw growl sweeping down.
      toneNote({
        type: 'sawtooth', freq: freq(196), freqEnd: freq(82), time: now, dur: 0.34,
        peak: peak(0.2), attack: 0.012,
        filterType: 'lowpass', filterFreq: 1600, filterFreqEnd: 420, filterQ: 3,
      });
      toneNote({
        type: 'square', freq: freq(98), freqEnd: freq(55), time: now, dur: 0.34,
        peak: peak(0.1), attack: 0.012,
        filterType: 'lowpass', filterFreq: 800, filterFreqEnd: 300,
      });
      noiseBurst({
        time: now + 0.05, dur: 0.24, peak: peak(0.08), attack: 0.03,
        filterType: 'bandpass', filterFreq: 700, filterFreqEnd: 320, filterQ: 1.4,
      });
      break;
    }
    case 'hurt': {
      toneNote({
        type: 'sawtooth', freq: freq(320), freqEnd: freq(140), time: now, dur: 0.24,
        peak: peak(0.2), attack: 0.004,
        filterType: 'lowpass', filterFreq: 2200, filterFreqEnd: 600, filterQ: 2,
      });
      noiseBurst({
        time: now, dur: 0.16, peak: peak(0.16), filterType: 'lowpass',
        filterFreq: 1800, filterFreqEnd: 500,
      });
      break;
    }
    case 'heal': {
      // Gentle major lift.
      [523, 659, 784].forEach((base, i) => {
        toneNote({
          type: 'sine', freq: freq(base), time: now + i * 0.09, dur: 0.55,
          peak: peak(0.12), attack: 0.03,
        });
      });
      toneNote({
        type: 'triangle', freq: freq(262), freqEnd: freq(392), time: now, dur: 0.6,
        peak: peak(0.07), attack: 0.05,
      });
      break;
    }
    case 'ui-hover': {
      toneNote({ type: 'sine', freq: freq(1568), time: now, dur: 0.07, peak: peak(0.035), attack: 0.003 });
      break;
    }
    case 'ui-click': {
      toneNote({ type: 'triangle', freq: freq(880), freqEnd: freq(660), time: now, dur: 0.1, peak: peak(0.13), attack: 0.003 });
      noiseBurst({ time: now, dur: 0.04, peak: peak(0.05), filterType: 'highpass', filterFreq: 4000 });
      break;
    }
    case 'reward': {
      // Shard chime arpeggio.
      [988, 1319, 1568, 1976].forEach((base, i) => {
        toneNote({
          type: 'triangle', freq: freq(base), time: now + i * 0.07, dur: 0.5,
          peak: peak(0.13 - i * 0.018), attack: 0.004,
        });
      });
      break;
    }
    case 'upgrade': {
      // Power-up sweep landing on a bright chord.
      toneNote({
        type: 'sawtooth', freq: freq(262), freqEnd: freq(1047), time: now, dur: 0.42,
        peak: peak(0.09), attack: 0.02,
        filterType: 'lowpass', filterFreq: 900, filterFreqEnd: 4200, filterQ: 2.4,
      });
      [1047, 1319, 1568].forEach((base) => {
        toneNote({
          type: 'triangle', freq: freq(base), time: now + 0.4, dur: 0.6,
          peak: peak(0.1), attack: 0.01,
        });
      });
      break;
    }
    case 'buy': {
      // Two coin notes, second higher.
      toneNote({ type: 'square', freq: freq(988), time: now, dur: 0.11, peak: peak(0.07), attack: 0.003, filterType: 'lowpass', filterFreq: 5200 });
      toneNote({ type: 'square', freq: freq(1319), time: now + 0.09, dur: 0.34, peak: peak(0.07), attack: 0.003, filterType: 'lowpass', filterFreq: 5200 });
      break;
    }
    case 'death': {
      // A signal collapsing: pitch falls away into static.
      toneNote({
        type: 'sawtooth', freq: freq(392), freqEnd: freq(49), time: now, dur: 0.85,
        peak: peak(0.16), attack: 0.01,
        filterType: 'lowpass', filterFreq: 2400, filterFreqEnd: 240, filterQ: 2,
      });
      toneNote({ type: 'sine', freq: freq(98), freqEnd: freq(36), time: now + 0.1, dur: 0.8, peak: peak(0.3), attack: 0.01 });
      noiseBurst({
        time: now + 0.15, dur: 0.7, peak: peak(0.1), attack: 0.1,
        filterType: 'bandpass', filterFreq: 1800, filterFreqEnd: 500, filterQ: 0.8,
      });
      break;
    }
    case 'draw': {
      // Soft card swipe.
      noiseBurst({
        time: now, dur: 0.14, peak: peak(0.07), attack: 0.03,
        filterType: 'bandpass', filterFreq: 1400, filterFreqEnd: 3400, filterQ: 1.1,
      });
      break;
    }
    case 'end-turn': {
      // Receiver thunk and a settling sweep down.
      toneNote({ type: 'sine', freq: freq(147), freqEnd: freq(73), time: now, dur: 0.26, peak: peak(0.26), attack: 0.004 });
      toneNote({
        type: 'triangle', freq: freq(587), freqEnd: freq(294), time: now, dur: 0.3,
        peak: peak(0.1), attack: 0.01,
      });
      noiseBurst({ time: now, dur: 0.08, peak: peak(0.06), filterType: 'lowpass', filterFreq: 1200 });
      break;
    }
    case 'victory-sting': {
      [587, 740, 880, 1175].forEach((base, i) => {
        toneNote({
          type: 'triangle', freq: freq(base), time: now + i * 0.11, dur: 0.85,
          peak: peak(0.16), attack: 0.01,
        });
      });
      toneNote({ type: 'sine', freq: freq(147), time: now, dur: 1.1, peak: peak(0.16), attack: 0.02 });
      break;
    }
    case 'defeat-sting': {
      [587, 554, 466, 440].forEach((base, i) => {
        toneNote({
          type: 'triangle', freq: freq(base), freqEnd: freq(base) * 0.99,
          time: now + i * 0.24, dur: 0.95,
          peak: peak(0.15), attack: 0.03,
          filterType: 'lowpass', filterFreq: 1600, filterFreqEnd: 600,
        });
      });
      toneNote({ type: 'sine', freq: freq(73), freqEnd: freq(41), time: now, dur: 1.6, peak: peak(0.22), attack: 0.04 });
      break;
    }
    default:
      break;
  }
}
