import * as THREE from 'three';
import { SETTINGS } from '../settings.js';
export function createLights(scene) {
  const hemisphere = new THREE.HemisphereLight(0x71849b, 0x20242c, 0.13);
  scene.add(hemisphere);
  // Warm, low-angle key light aligned to the low sun in the dusk HDRI.
  const sun = new THREE.DirectionalLight(0xff9b70, 0.72);
  sun.position.set(-145, 14, -310);
  sun.target.position.set(0, 0, -120);
  sun.castShadow = SETTINGS.shadows;
  sun.shadow.mapSize.set(SETTINGS.shadowMapSize, SETTINGS.shadowMapSize);
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 420 });
  sun.shadow.bias = -0.00025;
  scene.add(sun, sun.target);
  function setSeason(name) {
    if (name === 'winter') { sun.color.setHex(0xc4d9ed); sun.intensity = 0.9; hemisphere.color.setHex(0x9bb6d0); hemisphere.groundColor.setHex(0x394b5b); hemisphere.intensity = 0.42; }
    else if (name === 'summer') { sun.color.setHex(0xffd18a); sun.intensity = 1.65; hemisphere.color.setHex(0xc9e4f2); hemisphere.groundColor.setHex(0x526b42); hemisphere.intensity = 0.72; }
    else { sun.color.setHex(0x8293a8); sun.intensity = 0.48; hemisphere.color.setHex(0x71849b); hemisphere.groundColor.setHex(0x20242c); hemisphere.intensity = 0.18; }
  }
  setSeason('winter');
  return { sun, setSeason };
}
