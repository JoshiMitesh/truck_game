import * as THREE from 'three';
import { SETTINGS } from '../settings.js';

export function createSky(scene) {
  // Dense evening rain adds a shorter, darker atmospheric horizon.
  if (SETTINGS.fog) scene.fog = new THREE.FogExp2(0x252d39, 0.0027);
}
