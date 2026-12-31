import * as THREE from 'three';
export function createTruck(scene) {
  const truck = new THREE.Group();
  const cabPaint = new THREE.MeshPhysicalMaterial({ color: 0x1679a5, metalness: 0.16, roughness: 0.16, clearcoat: 1.0, clearcoatRoughness: 0.06 });
  const sidePaint = new THREE.MeshPhysicalMaterial({ color: 0x1679a5, metalness: 0.16, roughness: 0.2, clearcoat: 0.85, clearcoatRoughness: 0.08 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xe5e5dc, metalness: .3, roughness: .4 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x8bb6c5, roughness: .18, metalness: .1, transparent: true, opacity: .78 });
  const tyre = new THREE.MeshStandardMaterial({ color: 0x17191a, roughness: .95 });
  const hub = new THREE.MeshStandardMaterial({ color: 0x9da5a7, metalness: .7, roughness: .3 });
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.32, 1.72, 4.25), sidePaint);
  cargo.position.set(0, 2.0, -.85); cargo.castShadow = true; cargo.receiveShadow = true; truck.add(cargo);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.55, 2.25), cabPaint);
  cab.position.set(0, 1.58, 2.18); cab.castShadow = true; cab.receiveShadow = true; truck.add(cab);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.08, .95, .035), glass);
  windshield.position.set(0, 2.12, 3.32); truck.add(windshield);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.38, .22, .25), trim);
  bumper.position.set(0, .55, 3.38); truck.add(bumper);
  const headlights = [];
  for (const x of [-.83, .83]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(.35, .28, .12), new THREE.MeshStandardMaterial({ color: 0xffe7a2, emissive: 0xffd080, emissiveIntensity: 2.2 }));
    lamp.position.set(x, .88, 3.34); truck.add(lamp);
    const beam = new THREE.SpotLight(0xffd6a0, 145, 58, Math.PI / 6.5, .5, 1.25);
    beam.position.set(x, .92, 3.35); beam.userData.offsetX = x;
    beam.target.position.set(x, .25, 34);
    beam.castShadow = false;
    truck.add(beam, beam.target);
    headlights.push(beam);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(.12, .4, .16), trim); mirror.position.set(x * 1.42, 2.05, 2.55); truck.add(mirror);
  }
  const wheels = [];
  for (const z of [-2.25, 2.15]) for (const x of [-1.18, 1.18]) {
    const steering = new THREE.Group(); steering.position.set(x, .55, z);
    const wheel = new THREE.Group();
    const rubber = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .28, 20), tyre);
    rubber.rotation.z = Math.PI / 2; rubber.castShadow = true; wheel.add(rubber);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .3, 16), hub); rim.rotation.z = Math.PI / 2; wheel.add(rim);
    steering.add(wheel); truck.add(steering); wheels.push({ steering, wheel, front: z > 0 });
  }
  truck.position.set(0, 0, 0); truck.rotation.y = Math.PI; scene.add(truck);
  return { truck, wheels, headlights };
}
