import * as THREE from 'three';
import { SETTINGS } from '../settings.js';
export function createVegetation(scene) {
  const trunkGeo = new THREE.CylinderGeometry(.13, .2, 1.7, 6);
  const leafGeo = new THREE.ConeGeometry(1.15, 3.5, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x594333, roughness: 1 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x244b39, roughness: 1 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, SETTINGS.treeCount);
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, SETTINGS.treeCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < SETTINGS.treeCount; i++) {
    const side = i % 2 ? -1 : 1, z = 6 - i * (SETTINGS.roadLength / SETTINGS.treeCount);
    const x = side * (13 + (i % 7) * 1.5), s = .75 + (i % 5) * .12;
    dummy.position.set(x, .85 * s, z); dummy.scale.setScalar(s); dummy.rotation.y = i * 1.7; dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 3.1 * s; dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix);
  }
  trunks.castShadow = leaves.castShadow = true; scene.add(trunks, leaves);
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(.12, .55, 4), new THREE.MeshStandardMaterial({ color: 0x526e45, roughness: 1 }), SETTINGS.grassCount);
  for (let i = 0; i < SETTINGS.grassCount; i++) {
    const side = i % 2 ? -1 : 1;
    dummy.position.set(side * (5.5 + Math.random() * 34), .2, 5 - Math.random() * SETTINGS.roadLength);
    dummy.rotation.set(0, Math.random() * Math.PI, 0); dummy.scale.setScalar(.5 + Math.random() * .9); dummy.updateMatrix(); grass.setMatrixAt(i, dummy.matrix);
  }
  scene.add(grass);
  function setSeason(name) {
    if (name === 'winter') {
      leafMat.color.setHex(0x526b55);
      grass.material.color.setHex(0x8a9875);
    } else if (name === 'summer') {
      leafMat.color.setHex(0x28613a);
      grass.material.color.setHex(0x719447);
    } else {
      leafMat.color.setHex(0x153f32);
      grass.material.color.setHex(0x3e6544);
    }
  }
  setSeason('winter');
  return { setSeason };
}
