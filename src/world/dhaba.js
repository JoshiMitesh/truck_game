import * as THREE from 'three';
export function createDhaba(scene, z = -520) {
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xb77a42, roughness: .9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x30383a, roughness: .85 });
  const building = new THREE.Mesh(new THREE.BoxGeometry(9, 3.2, 6), wallMat);
  building.position.set(-14, 1.6, z); building.castShadow = true; building.receiveShadow = true; scene.add(building);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(10, .35, 7), roofMat); roof.position.set(-14, 3.35, z); roof.castShadow = true; scene.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.3, .08), new THREE.MeshStandardMaterial({ color: 0x33271f }));
  door.position.set(-14, 1.15, z + 3.05); scene.add(door);
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#e9c44b'; ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#29251e'; ctx.font = 'bold 58px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('PAHADI DHABA', 256, 83);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(5.5, .8, .12), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(canvas), roughness: .8 }));
  sign.position.set(-14, 2.55, z + 3.12); scene.add(sign);
}
