import * as THREE from 'three';

const mats = {
  rural: new THREE.MeshStandardMaterial({ color: 0x78934b, roughness: 1 }),
  field: new THREE.MeshStandardMaterial({ color: 0x9caa52, roughness: 1 }),
  soil: new THREE.MeshStandardMaterial({ color: 0x92724b, roughness: 1 }),
  sand: new THREE.MeshStandardMaterial({ color: 0xc9a568, roughness: 1 }),
  dune: new THREE.MeshStandardMaterial({ color: 0xd8b77c, roughness: 1 }),
  city: new THREE.MeshStandardMaterial({ color: 0x777d83, roughness: .92 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x52788a, metalness: .22, roughness: .28 }),
  roof: new THREE.MeshStandardMaterial({ color: 0x8a4932, roughness: .9 }),
  wall: new THREE.MeshStandardMaterial({ color: 0xd6c39b, roughness: 1 }),
  tree: new THREE.MeshStandardMaterial({ color: 0x3e6b39, roughness: 1 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x65452e, roughness: 1 }),
  road: new THREE.MeshStandardMaterial({ color: 0x5e6264, roughness: .95 })
};
const box = (scene, w, h, d, material, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
};
function tree(scene, x, z, scale = 1) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.12, .18, 1.5, 6), mats.trunk);
  trunk.position.set(x, .75 * scale, z); trunk.scale.setScalar(scale); scene.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.15, 7, 6), mats.tree);
  crown.position.set(x, 2.05 * scale, z); crown.scale.set(1.05 * scale, 1.2 * scale, 1.05 * scale); scene.add(crown);
}
function ruralVillage(scene, z) {
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? -1 : 1, x = side * (16 + (i % 3) * 7);
    const zz = z - Math.floor(i / 2) * 42;
    const w = 7 + (i % 3), h = 3.2 + (i % 2) * .5;
    box(scene, w, h, 6, mats.wall, x, h / 2, zz);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.4, 2.1, 4), mats.roof);
    roof.position.set(x, h + .9, zz); roof.rotation.y = Math.PI / 4; scene.add(roof);
    box(scene, 1.15, 2.2, .12, mats.roof, x, 1.1, zz + 3.05);
    if (i % 2 === 0) tree(scene, x + side * 7, zz - 8, .85);
  }
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? -1 : 1, zz = z - i * 24;
    const field = new THREE.Mesh(new THREE.PlaneGeometry(15, 20), i % 3 ? mats.field : mats.rural);
    field.rotation.x = -Math.PI / 2; field.position.set(side * 28, -.03, zz); scene.add(field);
    box(scene, .18, .65, 20, mats.wall, side * 20, .32, zz);
  }
}
function cityBlock(scene, z) {
  const colours = [0x9aa6ad,0xc1b7a7,0x6e8795,0xd0c4ae,0x8d989b];
  for (let i = 0; i < 30; i++) {
    const side = i % 2 ? -1 : 1, row = Math.floor(i / 2);
    const x = side * (19 + (row % 3) * 10), zz = z - row * 34;
    const floors = 2 + (row * 7 + i) % 8, h = floors * 3.4;
    const width = 9 + (row % 3) * 2;
    const material = new THREE.MeshStandardMaterial({ color: colours[i % colours.length], roughness: .82 });
    box(scene, width, h, 13, material, x, h / 2, zz);
    const glass = new THREE.MeshStandardMaterial({ color: 0x42677a, metalness: .18, roughness: .25 });
    for (let floor = 0; floor < floors; floor++) for (let col = -1; col <= 1; col++) {
      box(scene, 1.55, 1.35, .08, glass, x + col * 2.7, 1.6 + floor * 3.4, zz + 6.56);
    }
    if (row % 4 === 0) box(scene, width + 1, .35, 14, mats.roof, x, h + .18, zz);
  }
  // Broad urban side street and small traffic junctions beside the highway.
  for (const side of [-1, 1]) {
    const street = new THREE.Mesh(new THREE.PlaneGeometry(9, 430), mats.road);
    street.rotation.x = -Math.PI / 2; street.position.set(side * 15, .015, z - 210); scene.add(street);
    for (let j = 0; j < 10; j++) box(scene, .13, 0.08, 2.5, mats.wall, side * 15, .07, z - j * 42);
  }
}
function desert(scene, z) {
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(700, 1600), mats.sand);
  sand.rotation.x = -Math.PI / 2; sand.position.set(0, -.12, z - 300); scene.add(sand);
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? -1 : 1, zz = z - i * 76;
    const dune = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), mats.dune);
    dune.scale.set(24 + (i % 4) * 8, 4 + (i % 3) * 1.8, 55 + (i % 5) * 10);
    dune.position.set(side * (40 + (i % 3) * 16), -1.5, zz); scene.add(dune);
    if (i % 3 === 0) {
      const palmTrunk = new THREE.Mesh(new THREE.CylinderGeometry(.16, .28, 5, 7), mats.trunk);
      palmTrunk.position.set(side * (23 + (i % 4) * 8), 2.5, zz - 20); scene.add(palmTrunk);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 6), mats.tree);
      crown.scale.set(1.8, .55, 1.8); crown.position.set(palmTrunk.position.x, 5.2, zz - 20); scene.add(crown);
    }
  }
}
function industrialEdge(scene, z) {
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? -1 : 1, x = side * 27, zz = z - i * 92;
    box(scene, 18, 5, 12, mats.city, x, 2.5, zz);
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 9, 12), mats.glass);
    silo.position.set(side * 17, 4.5, zz - 14); scene.add(silo);
    box(scene, 1.2, 8, 1.2, mats.roof, side * 31, 4, zz + 10);
  }
}
export function createRegions(scene) {
  // Continuous terrain under the highway removes the floating-bridge appearance.
  const continuousBase = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 5700),
    mats.rural
  );
  continuousBase.rotation.x = -Math.PI / 2;
  continuousBase.position.set(0, -0.48, -2788);
  continuousBase.receiveShadow = true;
  scene.add(continuousBase);

  const groundSections = [
    { z: -690, length: 1380, material: mats.rural },
    { z: -1940, length: 1120, material: mats.field },
    { z: -3550, length: 2100, material: mats.sand },
    { z: -4950, length: 700, material: mats.soil }
  ];
  for (const section of groundSections) {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(900, section.length),
      section.material
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.32, section.z);
    ground.receiveShadow = true;
    scene.add(ground);
  }

  // Near-road verges and agricultural plots are continuous and visible from the start.
  for (let i = 0; i < 34; i++) {
    const z = 12 - i * 19;
    for (const side of [-1, 1]) {
      const x = side * (18 + (i % 4) * 5);
      const verge = new THREE.Mesh(
        new THREE.PlaneGeometry(22, 19),
        i % 3 === 0 ? mats.soil : mats.field
      );
      verge.rotation.x = -Math.PI / 2;
      verge.position.set(x, -0.20, z - 9);
      scene.add(verge);
      if (i % 2 === 0) tree(scene, side * (14 + (i % 3) * 3), z - 8, .8 + (i % 3) * .12);
    }
  }
  ruralVillage(scene, -65);
  cityBlock(scene, -1500);
  desert(scene, -3000);
  industrialEdge(scene, -4300);
  return { setSeason() {} };
}
