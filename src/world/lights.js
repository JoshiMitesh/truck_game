import * as THREE from 'three';
import { SETTINGS } from '../settings.js';
export function createLights(scene) {
  scene.add(new THREE.HemisphereLight(0xd9edff, 0x554b3b, 1.35));
  const sun = new THREE.DirectionalLight(0xfff0d5, 3.1);
  sun.position.set(-55, 85, 35); sun.castShadow = SETTINGS.shadows;
  sun.shadow.mapSize.set(SETTINGS.shadowMapSize, SETTINGS.shadowMapSize);
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 240 });
  sun.shadow.bias = -0.00025; scene.add(sun); return sun;
}
