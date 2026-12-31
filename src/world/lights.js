import * as THREE from 'three';
import { SETTINGS } from '../settings.js';
export function createLights(scene) {
  scene.add(new THREE.HemisphereLight(0x71849b, 0x20242c, 0.13));
  // Warm, low-angle key light aligned to the low sun in the dusk HDRI.
  const sun = new THREE.DirectionalLight(0xff9b70, 0.72);
  sun.position.set(-145, 14, -310);
  sun.target.position.set(0, 0, -120);
  sun.castShadow = SETTINGS.shadows;
  sun.shadow.mapSize.set(SETTINGS.shadowMapSize, SETTINGS.shadowMapSize);
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 420 });
  sun.shadow.bias = -0.00025;
  scene.add(sun, sun.target);
  return sun;
}
