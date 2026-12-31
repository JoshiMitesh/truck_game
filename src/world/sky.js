import * as THREE from 'three';
import { SETTINGS } from '../settings.js';
export function createSky(scene) {
  scene.background = new THREE.Color(0x9fc6dc);
  if (SETTINGS.fog) scene.fog = new THREE.Fog(0xa9c9d8, 100, 470);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 20), new THREE.MeshBasicMaterial({ color: 0xfff0c8 }));
  sun.position.set(-110, 115, -280); scene.add(sun);
}
