import * as THREE from 'three';

export function createTruck(scene) {
  const truck = new THREE.Group();
  const cabWhite = new THREE.MeshPhysicalMaterial({ color: 0xd8d9d3, metalness: 0.22, roughness: 0.28, clearcoat: 0.65 });
  const cabTrim = new THREE.MeshStandardMaterial({ color: 0x263b35, roughness: 0.48 });
  const orange = new THREE.MeshPhysicalMaterial({ color: 0xe34a12, metalness: 0.12, roughness: 0.3, clearcoat: 0.55 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe8e5d8, metalness: 0.12, roughness: 0.4 });
  const green = new THREE.MeshStandardMaterial({ color: 0x087b4c, metalness: 0.28, roughness: 0.32 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xffc928, roughness: 0.48 });
  const red = new THREE.MeshStandardMaterial({ color: 0xd51f16, roughness: 0.42 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xc5ccca, metalness: 0.88, roughness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x202525, roughness: 0.72 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x5f8790, roughness: 0.14, metalness: 0.08, transparent: true, opacity: 0.78 });
  const tyre = new THREE.MeshStandardMaterial({ color: 0x101212, roughness: 0.96 });
  const headLamp = new THREE.MeshStandardMaterial({ color: 0xffedbf, emissive: 0xffc66b, emissiveIntensity: 1.8 });
  const tailLamp = new THREE.MeshStandardMaterial({ color: 0xff3024, emissive: 0xb81912, emissiveIntensity: 1.4 });

  function box(parent, size, pos, mat, cast = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
    mesh.position.set(...pos);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Long, high-sided orange Indian cargo body with a white upper canopy.
  box(truck, [2.16, 0.28, 7.05], [0, 0.78, -0.18], dark);
  box(truck, [2.34, 1.62, 4.72], [0, 2.02, -1.02], orange);
  box(truck, [2.36, 0.56, 4.76], [0, 3.10, -1.02], white);
  box(truck, [2.40, 0.12, 4.82], [0, 1.17, -1.02], green);
  box(truck, [2.40, 0.11, 4.82], [0, 2.82, -1.02], white);

  for (const x of [-1.19, 1.19]) {
    box(truck, [0.045, 1.55, 4.38], [x, 2.02, -1.02], orange, false);
    for (let z = -3.18; z <= 1.08; z += 0.36) {
      box(truck, [0.055, 1.58, 0.065], [x * 1.012, 2.02, z], red, false);
    }
    for (const y of [1.32, 2.72, 3.35]) box(truck, [0.07, 0.075, 4.65], [x * 1.015, y, -1.02], yellow, false);
    box(truck, [0.08, 0.10, 4.55], [x * 1.02, 3.38, -1.02], chrome, false);
    for (let z = -2.85; z < 1.0; z += 0.72) {
      box(truck, [0.07, 0.12, 0.16], [x * 1.03, 1.5, z], yellow, false);
    }
  }

  // Squared white cab, split windscreen, dark green brow and Indian visor.
  box(truck, [2.34, 2.42, 2.15], [0, 1.78, 2.28], cabWhite);
  box(truck, [2.18, 0.17, 0.20], [0, 2.99, 3.26], cabTrim);
  box(truck, [0.035, 0.92, 0.055], [0, 2.35, 3.385], chrome, false);
  for (const x of [-0.52, 0.52]) {
    box(truck, [0.96, 0.88, 0.055], [x, 2.34, 3.39], glass, false);
    box(truck, [0.94, 0.055, 0.08], [x, 2.80, 3.41], red, false);
  }
  box(truck, [2.44, 0.18, 0.46], [0, 3.08, 3.04], green);
  box(truck, [2.26, 0.12, 0.18], [0, 3.20, 3.08], yellow);
  box(truck, [2.10, 0.16, 0.18], [0, 1.78, 3.36], white);

  // Painted roof signboard and decorative front brow.
  box(truck, [1.95, 0.50, 1.18], [0, 3.46, 2.34], orange);
  box(truck, [1.98, 0.11, 1.20], [0, 3.73, 2.34], yellow);
  box(truck, [2.02, 0.09, 0.12], [0, 3.18, 3.20], red);
  for (const x of [-0.82, -0.55, 0.55, 0.82]) {
    const marker = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), yellow);
    marker.position.set(x, 3.12, 3.29);
    truck.add(marker);
  }

  // Front grille, horizontal slats, green bumper and decorated corner lamps.
  box(truck, [1.26, 0.62, 0.07], [0, 1.30, 3.39], chrome);
  for (let y = 1.06; y <= 1.54; y += 0.085) box(truck, [1.15, 0.025, 0.085], [0, y, 3.44], dark, false);
  box(truck, [0.18, 0.56, 0.08], [-0.78, 1.30, 3.43], white);
  box(truck, [0.18, 0.56, 0.08], [0.78, 1.30, 3.43], white);
  box(truck, [2.48, 0.22, 0.34], [0, 0.68, 3.42], green);
  box(truck, [2.42, 0.10, 0.12], [0, 0.53, 3.56], yellow);
  for (const x of [-0.93, 0.93]) {
    box(truck, [0.28, 0.30, 0.12], [x, 0.98, 3.48], headLamp);
    box(truck, [0.25, 0.18, 0.12], [x, 0.72, 3.48], red);
    box(truck, [0.12, 0.70, 0.12], [x * 1.20, 2.12, 2.70], chrome);
    box(truck, [0.14, 0.40, 0.12], [x * 1.20, 1.90, 2.70], dark);
  }
  // Side mirrors and steps.
  for (const x of [-1.34, 1.34]) {
    box(truck, [0.12, 0.12, 0.58], [x, 2.46, 2.55], dark);
    box(truck, [0.20, 0.34, 0.16], [x, 2.53, 2.25], chrome);
    box(truck, [0.42, 0.12, 0.52], [Math.sign(x) * 1.26, 0.83, 1.68], chrome);
  }

  // Five axles: one steer axle and four closely spaced rear axles (ten wheels).
  const wheels = [];
  const axleZ = [2.08, -1.35, -2.12, -2.89, -3.66];
  for (let axle = 0; axle < axleZ.length; axle++) {
    for (const x of [-1.22, 1.22]) {
      const steering = new THREE.Group();
      steering.position.set(x, 0.56, axleZ[axle]);
      const wheel = new THREE.Group();
      const rubber = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.34, 28), tyre);
      rubber.rotation.z = Math.PI / 2;
      rubber.castShadow = true;
      wheel.add(rubber);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.355, 24), chrome);
      rim.rotation.z = Math.PI / 2;
      wheel.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.37, 16), yellow);
      hub.rotation.z = Math.PI / 2;
      wheel.add(hub);
      for (let i = 0; i < 10; i++) {
        const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), dark);
        const a = i * Math.PI / 5;
        bolt.position.set(Math.cos(a) * 0.205, 0, Math.sin(a) * 0.205);
        wheel.add(bolt);
      }
      steering.add(wheel);
      truck.add(steering);
      wheels.push({ steering, wheel, front: axle === 0 });
    }
  }

  for (const x of [-0.96, 0.96]) {
    box(truck, [0.18, 0.36, 0.10], [x, 1.04, -3.72], tailLamp);
    box(truck, [0.16, 0.13, 0.10], [x, 1.30, -3.72], yellow);
  }
  box(truck, [2.36, 0.16, 0.28], [0, 0.72, -3.86], green);

  const headlights = [];
  for (const x of [-0.93, 0.93]) {
    const beam = new THREE.SpotLight(0xffe1b2, 145, 58, Math.PI / 6.5, 0.5, 1.25);
    beam.position.set(x, 1.02, 3.5);
    beam.userData.offsetX = x;
    beam.target.position.set(x, 0.25, 34);
    truck.add(beam, beam.target);
    headlights.push(beam);
  }

  truck.position.set(0, 0, 0);
  truck.rotation.y = Math.PI;
  scene.add(truck);
  return { truck, wheels, headlights };
}
