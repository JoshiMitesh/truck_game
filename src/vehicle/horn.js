const hornAudio = new Audio('/audio/truck-horn.m4a');
hornAudio.preload = 'auto';
hornAudio.volume = 0.9;

export function playIndianTruckHorn() {
  // Browsers allow playback after a real keyboard or button interaction.
  hornAudio.pause();
  hornAudio.currentTime = 0;
  const playback = hornAudio.play();
  if (playback && typeof playback.catch === 'function') {
    playback.catch(error => console.warn('Truck horn could not play:', error));
  }
}
