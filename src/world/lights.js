import * as THREE from 'three';
import { SETTINGS } from '../settings.js';

export function createLights(scene) {
  const hemisphere = new THREE.HemisphereLight(0xc8e6f4, 0x526b42, 0.78);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight(0xffd18a, 1.65);
  sun.position.set(-145, 95, -310);
  sun.target.position.set(0, 0, -120);
  sun.castShadow = SETTINGS.shadows;
  sun.shadow.mapSize.set(SETTINGS.shadowMapSize, SETTINGS.shadowMapSize);
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 420 });
  sun.shadow.bias = -0.00025;
  scene.add(sun, sun.target);
  function setSeason(name) {
    if (name === 'summer') {
      sun.color.setHex(0xffd18a); sun.intensity = 1.65;
      sun.position.set(-145, 95, -310);
      hemisphere.color.setHex(0xc8e6f4); hemisphere.groundColor.setHex(0x526b42); hemisphere.intensity = 0.78;
    } else {
      sun.color.setHex(0x8293a8); sun.intensity = 0.42;
      sun.position.set(-145, 24, -310);
      hemisphere.color.setHex(0x71849b); hemisphere.groundColor.setHex(0x202b2b); hemisphere.intensity = 0.24;
    }
  }
  setSeason('summer');
  return { sun, setSeason };
}
