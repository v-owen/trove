// Short synthesized cues for successful filings, with times in seconds and pitches in Hz.
const filingCues = {
  sea: [
    { frequency: 435, end: 230, duration: .17, level: .6 },
    { at: .10, frequency: 325, end: 185, duration: .19, level: .44 },
  ],
  atlas: [
    { frequency: 659, duration: .18, level: .45 },
    { at: .09, frequency: 880, duration: .24, level: .56 },
    { at: .09, frequency: 1760, duration: .11, level: .10 },
  ],
  snake: [
    { frequency: 330, duration: .055, wave: 'square', level: .28 },
    { at: .055, frequency: 440, duration: .055, wave: 'square', level: .28 },
    { at: .11, frequency: 587, duration: .09, wave: 'square', level: .32 },
  ],
  blocks: [
    { frequency: 220, end: 115, duration: .11, wave: 'triangle', level: .65 },
    { at: .075, frequency: 350, end: 160, duration: .09, wave: 'triangle', level: .42 },
  ],
  arcade: [
    { frequency: 523, duration: .085, wave: 'triangle', level: .55 },
    { at: .06, frequency: 659, duration: .085, wave: 'triangle', level: .55 },
    { at: .12, frequency: 784, duration: .17, wave: 'triangle', level: .65 },
  ],
  space: [
    { frequency: 165, end: 660, duration: .26, level: .65 },
    { at: .18, frequency: 988, duration: .19, level: .28 },
  ],
  farm: [
    { frequency: 392, duration: .14, wave: 'triangle', level: .45 },
    { at: .12, frequency: 659, duration: .19, wave: 'triangle', level: .42 },
    { at: .12, frequency: 523, duration: .16, level: .34 },
  ],
};

const volume = .14;
let enabled = true;
let context;
let output;
let resuming;

export function setFilingSoundsEnabled(value) {
  enabled = value;
  output?.gain.setTargetAtTime(enabled ? volume : 0, context.currentTime, .01);
}

export function prepareFilingSound() {
  if (!enabled) return;
  if (!context) {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    try {
      const audioContext = new Audio();
      const gain = audioContext.createGain();
      gain.gain.value = volume;
      gain.connect(audioContext.destination);
      context = audioContext;
      output = gain;
    } catch {
      return;
    }
  }
  if (context.state === 'running' || resuming) return;
  resuming = context.resume().catch(() => {}).finally(() => { resuming = null; });
}

export async function playFilingSound(world) {
  if (!enabled || !output) return;
  const savedAt = performance.now();
  await resuming;
  if (!enabled || context.state !== 'running' || performance.now() - savedAt > 500) return;

  const start = context.currentTime + .012;
  for (const note of filingCues[world]) {
    const at = start + (note.at ?? 0);
    const stop = at + note.duration;
    const tone = context.createOscillator();
    const envelope = context.createGain();
    tone.type = note.wave ?? 'sine';
    tone.frequency.setValueAtTime(note.frequency, at);
    if (note.end) tone.frequency.exponentialRampToValueAtTime(note.end, stop);
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.linearRampToValueAtTime(note.level, at + .009);
    envelope.gain.exponentialRampToValueAtTime(.0001, stop);
    tone.connect(envelope);
    envelope.connect(output);
    tone.onended = () => {
      tone.disconnect();
      envelope.disconnect();
    };
    tone.start(at);
    tone.stop(stop);
  }
}
