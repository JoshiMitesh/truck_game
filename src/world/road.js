import * as THREE from 'three';
import { SETTINGS } from '../settings.js';

export function createRoad(scene) {
  const length = SETTINGS.roadLength;
  const centerZ = -length / 2 + 12;
  const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(SETTINGS.roadWidth, length), new THREE.MeshStandardMaterial({ color: 0x34383a, roughness: 0.96 }));
  asphalt.rotation.x = -Math.PI / 2; asphalt.position.set(0, 0, centerZ); asphalt.receiveShadow = true; scene.add(asphalt);
  const shoulderMat = new THREE.MeshStandardMaterial({ color: 0x77766c, roughness: 1 });
  for (const x of [-4.65, 4.65]) {
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(1.3, .16, length), shoulderMat);
    shoulder.position.set(x, -.08, centerZ); shoulder.receiveShadow = true; scene.add(shoulder);
  }
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xe9dfb9, roughness: .8 });
  for (let z = 4; z > -length + 5; z -= 12) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(.13, .025, 5.5), lineMat);
    dash.position.set(0, .018, z); scene.add(dash);
  }
  const black = new THREE.MeshStandardMaterial({ color: 0x171b1d, roughness: .8 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xf2c52e, roughness: .7 });
  for (let z = 2, i = 0; z > -length + 8; z -= 4, i++) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(.2, .95, .22), i % 2 ? black : yellow);
    post.position.set(4.1, .48, z); post.castShadow = true; scene.add(post);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, 4.05), i % 2 ? yellow : black);
    rail.position.set(4.1, .91, z - 1.8); rail.castShadow = true; scene.add(rail);
  }
  return { endZ: -length + 12 };
}
