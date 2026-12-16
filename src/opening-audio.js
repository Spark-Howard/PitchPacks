const preferenceKey = 'pitch-packs-sound-muted';
const crowdUrls = {
  legend: new URL('../assets/audio/legend-crowd.mp3', import.meta.url),
  goal: new URL('../assets/audio/goal-crowd.mp3', import.meta.url),
};
const cueLevels = { common: 0, uncommon: 1, rare: 2, epic: 3, legend: 4 };
const clips = new Map();
const voices = new Set();
let context;
let output;
let texture;
let unlocking;
let muted = false;
try { muted = localStorage.getItem(preferenceKey) === '1'; } catch {}

export function openingSoundState() {
  return muted ? 'muted' : context?.state === 'running' ? 'on' : 'waiting';
}

export function setOpeningMuted(value, persist = true) {
  muted = value;
  if (persist) {
    try { localStorage.setItem(preferenceKey, value ? '1' : '0'); } catch {}
  }
  if (output) output.gain.setTargetAtTime(value ? 0 : .72, context.currentTime, .012);
  if (value) stopOpeningSound();
}

export function isSoundStorageEvent(event) {
  if (event.key !== preferenceKey && event.key !== null) return false;
  setOpeningMuted(event.newValue === '1', false);
  return true;
}

export function unlockOpeningAudio() {
  if (muted || context?.state === 'running') return Promise.resolve();
  if (unlocking) return unlocking;
  const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Audio) return Promise.resolve();
  try {
    if (!context) {
      context = new Audio();
      output = context.createGain();
      output.gain.value = .72;
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.ratio.value = 5;
      output.connect(limiter).connect(context.destination);

      texture = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = texture.getChannelData(0);
      let seed = 1831565813;
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        samples[i] = seed / 2147483648 - 1;
      }

      for (const [key, url] of Object.entries(crowdUrls)) {
        fetch(url).then(response => {
          if (!response.ok) throw Error('Audio request failed');
          return response.arrayBuffer();
        }).then(bytes => context.decodeAudioData(bytes))
          .then(buffer => clips.set(key, buffer))
          .catch(() => {});
      }
    }
    unlocking = context.resume().catch(() => {}).finally(() => { unlocking = undefined; });
    return unlocking;
  } catch {
    return Promise.resolve();
  }
}

function play(source, effects, envelope, time, duration, offset = 0) {
  let tail = source;
  for (const effect of effects) tail = tail.connect(effect);
  tail.connect(envelope).connect(output);
  const voice = { source, envelope };
  voices.add(voice);
  source.onended = () => {
    voices.delete(voice);
    source.disconnect();
    for (const effect of effects) effect.disconnect();
    envelope.disconnect();
  };
  if (source.buffer) source.start(time, offset);
  else source.start(time);
  source.stop(time + duration);
}

function envelope(time, duration, peak, attack) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(.0001, time);
  gain.gain.exponentialRampToValueAtTime(peak, time + attack);
  gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
  return gain;
}

function tone(time, duration, start, end, volume, type = 'sine', attack = .012) {
  const source = context.createOscillator();
  source.type = type;
  source.frequency.setValueAtTime(start, time);
  source.frequency.exponentialRampToValueAtTime(end, time + duration);
  play(source, [], envelope(time, duration, volume, attack), time, duration);
}

function noise(time, duration, frequency, end, volume, offset, q, attack = .025) {
  const source = context.createBufferSource();
  source.buffer = texture;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(frequency, time);
  filter.frequency.exponentialRampToValueAtTime(end, time + duration);
  play(source, [filter], envelope(time, duration, volume, attack), time, duration, offset);
}

function crowd(kind, time, volume) {
  const buffer = clips.get(kind);
  if (!buffer) return;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const gain = context.createGain();
  gain.gain.value = volume;
  play(source, [], gain, time, buffer.duration);
}

function tear(time) {
  // A short crinkle, then the strip tears in bursts and ends with a dry snap.
  const bursts = [
    [.00, .090, 4200, 1700, .14, .09],
    [.043, .115, 5200, 2400, .34, .20],
    [.081, .130, 6300, 2600, .45, .51],
    [.133, .110, 7800, 2800, .37, .65],
  ];
  for (const [delay, length, start, end, volume, offset] of bursts) {
    noise(time + delay, length, start, end, volume, offset, 1.05, .007);
  }
  tone(time + .13, .14, 138, 55, .20, 'triangle', .006);
}

function flag(time) {
  noise(time, .39, 570, 4500, .23, .25, 1.3, .14);
  tone(time + .10, .62, 523.25, 523.25, .13, 'triangle', .015);
  tone(time + .17, .64, 783.99, 783.99, .089);
  tone(time + .22, .53, 1046.5, 1046.5, .042);
}

function position(time) {
  tone(time, .19, 392, 392, .11, 'triangle');
  tone(time + .083, .34, 587.33, 587.33, .13, 'triangle');
  noise(time + .088, .11, 3200, 460, .13, .12, 1.7, .010);
}

function entrance(time, tier) {
  const level = cueLevels[tier];
  tone(time, .72, 94 + level * 8, 37, .26 + level * .027, 'sine');
  noise(time, .46, 2880, 260, .18 + level * .035, .37, .75, .037);
  const chord = [196, 293.66, 392, 587.33, 783.99].slice(0, level + 1);
  for (const [index, pitch] of chord.entries()) {
    tone(time + index * .064 + .075, .57 + level * .11, pitch, pitch, .11 / (1 + index * .28), 'triangle', .035);
  }
  if (tier === 'legend') crowd('legend', time + .045, .82);
}

function goal(time) {
  tone(time, .44, 149, 53, .32, 'triangle', .014);
  tone(time + .046, .74, 698.46, 783.99, .12, 'triangle', .045);
  tone(time + .12, .68, 1046.5, 1046.5, .09);
  noise(time, .23, 4620, 1400, .23, .11, .95, .022);
  crowd('goal', time + .014, .82);
}

const cuePlayers = { pack: tear, flag, position, player: entrance, goal };

export function playOpeningCue(cue, tier) {
  if (openingSoundState() !== 'on') return;
  cuePlayers[cue](context.currentTime + .012, tier);
}

export function stopOpeningSound() {
  if (!context) return;
  const now = context.currentTime;
  for (const { source, envelope: gain } of voices) {
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(.0001, now, .009);
    source.stop(now + .035);
  }
  voices.clear();
}

// Distance-triggered crinkles stop immediately when the finger stops moving.
export function playFoilFriction(progress, speed) {
  if (openingSoundState() !== 'on') return;
  const now = context.currentTime + .003;
  noise(now,.048,2300+progress*3700,1250+speed*1900,.09+speed*.23,progress*.76,1.45,.003);
  noise(now+.012,.029,5800,2400,.08+speed*.14,.76-progress*.5,1,.002);
}
