import * as THREE from 'three';

export function createTraffic(scene) {
  const paint = [0xc92f22, 0x1f6ca1, 0xe2d7bd, 0x2e7b50, 0xd8a323, 0x444b55].map(
    color => new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.12 })
  );
  const glass = new THREE.MeshStandardMaterial({ color: 0x273d49, roughness: 0.2, metalness: 0.1 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x111313, roughness: 0.96 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xb9c1c3, metalness: 0.78, roughness: 0.25 });
  const vehicles = [];

  function addBox(group, size, position, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  function makeVehicle(type, colorIndex) {
    const group = new THREE.Group();
    const body = paint[colorIndex % paint.length];
    let width, height, length;
    if (type === 'car' || type === 'suv') {
      width = type === 'car' ? 1.78 : 1.95;
      height = type === 'car' ? 0.62 : 0.82;
      length = type === 'car' ? 4.1 : 4.6;
      addBox(group, [width, height, length], [0, 0.78, 0], body);
      addBox(group, [width * 0.82, type === 'car' ? 0.62 : 0.75, length * 0.43], [0, 1.42, -0.05], glass);
    } else if (type === 'bus') {
      width = 2.35; height = 2.55; length = 9.2;
      addBox(group, [width, height, length], [0, 1.75, 0], body);
      addBox(group, [width + 0.025, 0.52, length * 0.72], [0, 2.34, 0], glass);
      for (let z = -3.5; z <= 3.6; z += 1.35) addBox(group, [0.035, 0.5, 0.08], [width / 2 + 0.02, 2.3, z], chrome);
    } else {
      width = 2.35; height = 2.8; length = 7.5;
      addBox(group, [width, 0.34, length], [0, 0.72, -0.25], rubber);
      addBox(group, [width, 1.8, 4.6], [0, 2.0, -1.65], body);
      addBox(group, [width, 0.5, 2.15], [0, 2.15, 2.65], paint[2]);
      addBox(group, [width * 0.82, 0.9, 0.06], [0, 2.5, 3.75], glass);
      addBox(group, [width * 0.9, 0.14, 0.16], [0, 0.72, 3.82], chrome);
    }
    const axlePositions = type === 'bus' ? [-3.2, 3.0] : type === 'truck' ? [-3.1, -1.2, 2.8] : [-1.35, 1.35];
    for (const z of axlePositions) for (const x of [-width * 0.52, width * 0.52]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(type === 'truck' ? 0.42 : 0.34, type === 'truck' ? 0.42 : 0.34, 0.2, 14), rubber);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, type === 'truck' ? 0.48 : 0.42, z);
      wheel.castShadow = true;
      group.add(wheel);
    }
    if (type !== 'car') {
      addBox(group, [width * 0.94, 0.1, 0.14], [0, 0.92, length / 2], chrome);
    }
    return group;
  }

  const types = ['car', 'suv', 'bus', 'truck', 'car', 'truck', 'suv', 'bus', 'truck', 'car'];
  for (let i = 0; i < types.length; i++) {
    const opposing = i < 7;
    const type = types[i];
    const vehicle = makeVehicle(type, i);
    vehicle.position.set(opposing ? -3.0 : 2.8, 0, opposing ? -95 - i * 112 : -180 - (i - 7) * 165);
    vehicle.rotation.y = opposing ? 0 : Math.PI;
    scene.add(vehicle);
    vehicles.push({
      group: vehicle,
      opposing,
      speed: opposing ? 13 + (i % 4) * 2.2 : 10 + (i % 3) * 1.5,
      laneX: opposing ? -3.0 : 2.8,
      type,
      length: type === 'bus' ? 9.2 : type === 'truck' ? 7.5 : type === 'suv' ? 4.6 : 4.1,
      width: type === 'bus' || type === 'truck' ? 2.35 : type === 'suv' ? 1.95 : 1.78,
      hitCooldown: 0
    });
  }

  function update(truckPosition, playerSpeed, dt) {
    let collision = null;
    // The player truck is approximately 7.7 m long and 2.4 m wide.
    // Traffic boxes are aligned with the road (their only yaw is 0 or PI),
    // so use conservative oriented-road AABBs with a small safety margin.
    const playerHalfLength = 3.9;
    const playerHalfWidth = 1.2;
    for (const item of vehicles) {
      item.hitCooldown = Math.max(0, item.hitCooldown - dt);
      const relativeSpeed = item.opposing ? item.speed + playerSpeed : playerSpeed - item.speed;
      const previousZ = item.group.position.z;
      item.group.position.z += relativeSpeed * dt;
      item.group.position.x = item.laneX;

      const dx = Math.abs(item.group.position.x - truckPosition.x);
      const dz = Math.abs(item.group.position.z - truckPosition.z);
      const halfWidth = (item.width + playerHalfWidth * 2) * 0.5;
      const halfLength = (item.length + playerHalfLength * 2) * 0.5;
      const overlaps = dx < halfWidth && dz < halfLength;

      if (overlaps) {
        // Separate the vehicle immediately along the road axis. Keep the
        // other vehicle on the side it approached from, never inside the cab.
        const side = item.opposing ? 1 : -1;
        item.group.position.z = truckPosition.z + side * (halfLength + 0.35);
        if (item.hitCooldown <= 0 && !collision) {
          collision = {
            type: item.type,
            opposing: item.opposing,
            vehicle: item.group,
            impactSpeed: Math.abs(relativeSpeed)
          };
          item.hitCooldown = 1.25;
        }
      } else if (item.hitCooldown > 0) {
        // While recovering from impact, maintain the separation gap even if
        // frame timing briefly places the pair back inside the contact box.
        const side = item.opposing ? 1 : -1;
        const signedGap = (item.group.position.z - truckPosition.z) * side;
        if (signedGap < halfLength + 0.25) {
          item.group.position.z = truckPosition.z + side * (halfLength + 0.25);
        }
      }

      if (item.group.position.z > truckPosition.z + 75) {
        item.group.position.z = truckPosition.z - 650 - Math.random() * 300;
        item.hitCooldown = 0;
      }
      if (item.group.position.z < truckPosition.z - 1000) {
        item.group.position.z = truckPosition.z - 120 - Math.random() * 500;
        item.hitCooldown = 0;
      }
    }
    return collision;
  }
  return { update, vehicles };
}
