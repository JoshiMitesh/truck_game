import * as THREE from 'three';
import { SETTINGS } from '../settings.js';
export function createSky(scene) {
  // The HDR panorama is assigned to scene.background in main.js.
  if (SETTINGS.fog) scene.fog = new THREE.Fog(0x514e5c, 125, 520);
}
