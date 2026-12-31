let audioContext = null;
let masterGain = null;
let hornActive = false;
let stopTimer = null;

function ensureAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioContext) {
    audioContext = new AudioContextClass();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(audioContext.destination);
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

export function playIndianTruckHorn() {
  const context = ensureAudio();
  if (!context || hornActive) return;
  hornActive = true;
  const start = context.currentTime + 0.015;
  const notes = [
    { at: 0.00, duration: 0.34, frequencies: [392, 494, 587] },
    { at: 0.43, duration: 0.38, frequencies: [370, 466, 554] },
    { at: 0.91, duration: 0.30, frequencies: [392, 494, 587] }
  ];
  for (const note of notes) {
    for (const frequency of note.frequencies) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const filter = context.createBiquadFilter();
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(frequency, start + note.at);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.985, start + note.at + note.duration);
      filter.type = 'lowpass';
      filter.frequency.value = 1850;
      gain.gain.setValueAtTime(0.0001, start + note.at);
      gain.gain.exponentialRampToValueAtTime(0.19, start + note.at + 0.035);
      gain.gain.setValueAtTime(0.19, start + note.at + note.duration * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + note.at + note.duration);
      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      oscillator.start(start + note.at);
      oscillator.stop(start + note.at + note.duration + 0.03);
    }
  }
  masterGain.gain.setValueAtTime(0.0001, start);
  masterGain.gain.exponentialRampToValueAtTime(0.78, start + 0.035);
  masterGain.gain.setValueAtTime(0.78, start + 1.16);
  masterGain.gain.exponentialRampToValueAtTime(0.0001, start + 1.28);
  clearTimeout(stopTimer);
  stopTimer = setTimeout(() => { hornActive = false; }, 1400);
}
