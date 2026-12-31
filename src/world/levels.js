import * as THREE from 'three';

const LEVEL_LENGTH = 560;
const LEVELS = [
  'EASY', 'EASY', 'NORMAL', 'NORMAL', 'CHALLENGING',
  'CHALLENGING', 'HARD', 'HARD', 'EXPERT', 'MASTER'
];

export function createLevels(scene) {
  const hazards = [];
  const rockMaterial = new THREE.MeshStandardMaterial({ color: 0x55504a, roughness: 0.94 });
  const markerMaterial = new THREE.MeshStandardMaterial({ color: 0xe8bd42, roughness: 0.8 });
  const random = (seed) => {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  // All ten stages occupy one uninterrupted road. Hazard density rises by stage.
  for (let level = 1; level <= 10; level++) {
    const count = level + 1;
    for (let i = 0; i < count; i++) {
      const segmentStart = (level - 1) * LEVEL_LENGTH;
      const distance = segmentStart + LEVEL_LENGTH * (i + 1) / (count + 1);
      const side = random(level * 31 + i * 7) > 0.5 ? 1 : -1;
      const x = side * (0.9 + random(level * 19 + i * 13) * 1.25);
      const radius = 0.38 + random(level * 11 + i * 17) * 0.42;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 1), rockMaterial);
      rock.scale.set(1.25, 0.8, 1.45);
      rock.position.set(x, radius * 0.48, -distance);
      rock.rotation.set(random(i + level) * 0.5, random(i * 3 + level) * 6, 0.2);
      rock.castShadow = true;
      rock.receiveShadow = true;
      rock.userData.radius = radius;
      rock.userData.hit = false;
      scene.add(rock);
      hazards.push(rock);

      // Small reflective warning marker on the shoulder beside each hazard.
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.12), markerMaterial);
      marker.position.set(side * 3.55, 0.36, -distance);
      scene.add(marker);
    }
  }

  let previousLevel = 1;
  let impactCooldown = 0;
  return {
    update(truckPosition, dt) {
      impactCooldown = Math.max(0, impactCooldown - dt);
      const travelled = Math.max(0, -truckPosition.z);
      const level = Math.min(10, Math.floor(travelled / LEVEL_LENGTH) + 1);
      const distanceIntoLevel = level === 10
        ? Math.min(LEVEL_LENGTH, travelled - (level - 1) * LEVEL_LENGTH)
        : travelled - (level - 1) * LEVEL_LENGTH;
      let collision = false;
      for (const rock of hazards) {
        if (rock.userData.hit) continue;
        const dz = Math.abs(rock.position.z - truckPosition.z);
        const dx = Math.abs(rock.position.x - truckPosition.x);
        if (dz < 2.25 && dx < 1.45 && impactCooldown <= 0) {
          rock.userData.hit = true;
          rock.visible = false;
          impactCooldown = 1.2;
          collision = true;
        }
      }
      const justAdvanced = level > previousLevel;
      previousLevel = level;
      return {
        level,
        difficulty: LEVELS[level - 1],
        distanceIntoLevel,
        levelLength: LEVEL_LENGTH,
        justAdvanced,
        collision
      };
    }
  };
}
