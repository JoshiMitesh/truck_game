import * as THREE from 'three';

export function createTruck(scene) {
  const truck = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0xc52b20, metalness: 0.18, roughness: 0.24,
    clearcoat: 0.8, clearcoatRoughness: 0.12
  });
  const lowerPaint = new THREE.MeshStandardMaterial({ color: 0xe4cda0, metalness: 0.22, roughness: 0.38 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x202326, roughness: 0.72 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xbfc8c9, metalness: 0.82, roughness: 0.24 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x7897a3, roughness: 0.16, metalness: 0.08, transparent: true, opacity: 0.78 });
  const tyre = new THREE.MeshStandardMaterial({ color: 0x111314, roughness: 0.94 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffe8ad, emissive: 0xffc56d, emissiveIntensity: 2.1 });
  const redLampMat = new THREE.MeshStandardMaterial({ color: 0xff3028, emissive: 0xe21c12, emissiveIntensity: 1.5 });

  function box(parent, size, position, material, cast = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Chassis and long Indian goods-body with painted side rails.
  box(truck, [2.12, 0.28, 6.25], [0, 0.78, -0.05], dark);
  box(truck, [2.34, 1.82, 4.22], [0, 2.02, -0.92], paint);
  box(truck, [2.38, 0.16, 4.28], [0, 1.13, -0.92], lowerPaint);
  box(truck, [2.38, 0.12, 4.28], [0, 2.93, -0.92], lowerPaint);

  // Recessed cargo panels, vertical ribs and traditional colourful pinstripe.
  for (const x of [-1.185, 1.185]) {
    box(truck, [0.035, 1.48, 3.92], [x, 2.02, -0.92], lowerPaint, false);
    for (let z = -2.78; z <= 0.96; z += 0.42) {
      box(truck, [0.045, 1.48, 0.055], [x * 1.012, 2.02, z], chrome, false);
    }
    box(truck, [0.06, 0.10, 4.12], [x * 1.015, 2.72, -0.92], new THREE.MeshStandardMaterial({ color: 0xffc52e, roughness: 0.5 }), false);
    box(truck, [0.06, 0.08, 4.12], [x * 1.015, 1.34, -0.92], new THREE.MeshStandardMaterial({ color: 0x1e8d54, roughness: 0.5 }), false);
  }

  // Cab: squared bonnet, tall windscreen and projecting roof visor.
  box(truck, [2.28, 2.45, 2.18], [0, 1.72, 2.18], paint);
  box(truck, [2.12, 0.18, 0.16], [0, 2.98, 3.28], lowerPaint);
  box(truck, [2.02, 0.88, 0.045], [0, 2.27, 3.285], glass, false);
  box(truck, [2.08, 0.09, 0.18], [0, 2.79, 3.34], chrome);
  box(truck, [2.1, 0.12, 0.18], [0, 1.72, 3.34], lowerPaint);

  // Front grille, horizontal chrome slats and bumper.
  box(truck, [1.15, 0.56, 0.055], [0, 1.12, 3.30], dark);
  for (let y = 0.91; y <= 1.34; y += 0.105) {
    box(truck, [1.04, 0.035, 0.075], [0, y, 3.34], chrome, false);
  }
  box(truck, [2.42, 0.22, 0.32], [0, 0.62, 3.36], chrome);
  box(truck, [2.48, 0.10, 0.12], [0, 0.48, 3.43], dark);

  // Classic Indian lorry details: sun visor, mirrors, steps, mudguards and signs.
  box(truck, [2.48, 0.13, 0.42], [0, 3.02, 2.98], paint);
  box(truck, [1.42, 0.24, 0.045], [0, 1.66, 3.39], lowerPaint, false);
  for (const x of [-0.72, 0.72]) {
    box(truck, [0.36, 0.30, 0.12], [x, 0.91, 3.35], lampMat);
    box(truck, [0.22, 0.13, 0.10], [x, 0.72, 3.37], new THREE.MeshStandardMaterial({ color: 0xff8a22, emissive: 0x9a3b08, emissiveIntensity: 0.8 }));
    box(truck, [0.14, 0.12, 0.18], [x * 1.65, 2.35, 2.48], chrome);
    box(truck, [0.10, 0.42, 0.12], [x * 1.68, 2.12, 2.45], dark);
    box(truck, [0.48, 0.12, 0.35], [x, 0.82, 1.62], chrome);
    box(truck, [0.22, 0.48, 0.12], [x, 0.55, -3.13], dark);
    box(truck, [0.14, 0.22, 0.08], [x, 0.83, -3.17], redLampMat);
  }
  // Rear tail lamps and reflective red/amber markers.
  for (const x of [-0.92, 0.92]) {
    box(truck, [0.22, 0.38, 0.10], [x, 1.02, -3.12], redLampMat);
    box(truck, [0.18, 0.12, 0.10], [x, 1.28, -3.12], lampMat);
  }

  const wheels = [];
  for (const z of [-2.25, 2.15]) {
    for (const x of [-1.18, 1.18]) {
      const steering = new THREE.Group();
      steering.position.set(x, 0.55, z);
      const wheel = new THREE.Group();
      const rubber = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.30, 24), tyre);
      rubber.rotation.z = Math.PI / 2;
      rubber.castShadow = true;
      wheel.add(rubber);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.315, 20), chrome);
      rim.rotation.z = Math.PI / 2;
      wheel.add(rim);
      for (let i = 0; i < 8; i++) {
        const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), dark);
        const a = i * Math.PI / 4;
        bolt.position.set(Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18);
        wheel.add(bolt);
      }
      steering.add(wheel);
      truck.add(steering);
      wheels.push({ steering, wheel, front: z > 0 });
    }
  }

  const headlights = [];
  for (const x of [-0.72, 0.72]) {
    const beam = new THREE.SpotLight(0xffd6a0, 145, 58, Math.PI / 6.5, 0.5, 1.25);
    beam.position.set(x, 0.92, 3.35);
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
