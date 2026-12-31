// Procedural vehicle audio: no external sound assets or network requests required.
export function createVehicleAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return { unlock() {}, update() {}, setEnabled() {}, dispose() {} };

  const context = new AudioContextClass();
  const master = context.createGain();
  master.gain.value = 0.72;
  master.connect(context.destination);

  const noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const noiseData = noiseBuffer.getChannelData(0);
  let seed = 9173;
  for (let i = 0; i < noiseData.length; i++) {
    seed = (seed * 16807) % 2147483647;
    noiseData[i] = (seed / 1073741823.5) - 1;
  }

  function makeEngine(baseFrequency, type, volume, parent = master) {
    const output = context.createGain();
    output.gain.value = volume;
    const lowpass = context.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 460;
    lowpass.Q.value = 0.7;
    lowpass.connect(output);
    output.connect(parent);

    const fundamental = context.createOscillator();
    fundamental.type = 'sawtooth';
    fundamental.frequency.value = baseFrequency;
    const harmonic = context.createOscillator();
    harmonic.type = type === 'truck' || type === 'bus' ? 'square' : 'triangle';
    harmonic.frequency.value = baseFrequency * 2.01;
    const fundamentalGain = context.createGain();
    fundamentalGain.gain.value = 0.72;
    const harmonicGain = context.createGain();
    harmonicGain.gain.value = type === 'truck' || type === 'bus' ? 0.12 : 0.07;
    fundamental.connect(fundamentalGain).connect(lowpass);
    harmonic.connect(harmonicGain).connect(lowpass);
    fundamental.start();
    harmonic.start();
    return {
      output, lowpass, fundamental, harmonic, fundamentalGain, harmonicGain,
      set(rpm, load, audible) {
        const f = baseFrequency + rpm * (type === 'truck' ? 1.7 : 2.35);
        fundamental.frequency.setTargetAtTime(f, context.currentTime, 0.09);
        harmonic.frequency.setTargetAtTime(f * 2.01, context.currentTime, 0.09);
        lowpass.frequency.setTargetAtTime(250 + rpm * 8 + load * 420, context.currentTime, 0.12);
        output.gain.setTargetAtTime(audible ? volume : 0, context.currentTime, 0.12);
      },
      stop() { fundamental.stop(); harmonic.stop(); }
    };
  }

  function makeRollingNoise(volume) {
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.45;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(master);
    source.start();
    return {
      set(speed, amount = 1) {
        filter.frequency.setTargetAtTime(260 + speed * 24, context.currentTime, 0.15);
        gain.gain.setTargetAtTime(Math.min(volume, speed * 0.0022) * amount, context.currentTime, 0.18);
      }
    };
  }

  const player = makeEngine(29, 'truck', 0.28);
  const playerRolling = makeRollingNoise(0.16);
  const playerBrake = makeRollingNoise(0.075);
  const trafficSounds = new Map();
  let enabled = true;
  let unlocked = false;

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    if (context.state !== 'running') context.resume().catch(() => {});
  }

  function update(playerSpeed, throttle, braking, truck, vehicles) {
    if (!unlocked || !enabled || context.state !== 'running') return;
    const speed = Math.max(0, playerSpeed);
    const rpm = 18 + speed * 3.0 + (throttle ? 15 : 0);
    player.set(rpm, throttle ? 0.9 : 0.25, true);
    playerRolling.set(speed);
    playerBrake.set(braking ? speed : 0, braking ? 0.8 : 0);

    for (const item of vehicles) {
      let sound = trafficSounds.get(item);
      if (!sound) {
        const busOrTruck = item.type === 'bus' || item.type === 'truck';
        const engine = makeEngine(busOrTruck ? 25 : 38, item.type, busOrTruck ? 0.11 : 0.075);
        const rolling = makeRollingNoise(busOrTruck ? 0.045 : 0.028);
        sound = { engine, rolling };
        trafficSounds.set(item, sound);
      }
      const dx = item.group.position.x - truck.position.x;
      const dz = item.group.position.z - truck.position.z;
      const distance = Math.hypot(dx, dz);
      const audible = distance < 105;
      const relativeSpeed = item.opposing ? item.speed + speed : Math.abs(item.speed - speed);
      const attenuation = audible ? Math.max(0, 1 - distance / 115) : 0;
      sound.engine.set(13 + item.speed * 2.6, 0.35, audible);
      sound.engine.output.gain.setTargetAtTime((item.type === 'truck' || item.type === 'bus' ? 0.11 : 0.075) * attenuation, context.currentTime, 0.18);
      sound.rolling.set(relativeSpeed, attenuation);
    }
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    master.gain.setTargetAtTime(enabled ? 0.72 : 0, context.currentTime, 0.08);
    if (enabled) unlock();
  }

  function dispose() {
    player.stop();
    for (const sound of trafficSounds.values()) sound.engine.stop();
    context.close().catch(() => {});
  }

  return { unlock, update, setEnabled, dispose };
}
