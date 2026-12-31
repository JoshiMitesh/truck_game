import * as THREE from 'three';
import { SETTINGS } from '../settings.js';

export function createCliffs(scene) {
  const rockMats = [0x625d55, 0x777168, 0x514e49].map(color => new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  for (let z = 8, i = 0; z > -SETTINGS.roadLength + 8; z -= 12, i++) {
    const h = 7 + (Math.sin(z * .17) + 1) * 3;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), rockMats[i % rockMats.length]);
    rock.scale.set(3.8, h, 7 + Math.cos(z * .2) * 2); rock.position.set(-8.5, h - .3, z - 5);
    rock.rotation.set(.1, z * .013, .08); rock.castShadow = true; rock.receiveShadow = true; scene.add(rock);
  }
  const valley = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), new THREE.MeshStandardMaterial({ color: 0x526b55, roughness: 1 }));
  valley.rotation.x = -Math.PI / 2; valley.position.set(0, -24, -260); scene.add(valley);
  const ridgeMats = [0x6d8790, 0x879da4, 0xa9b8bc, 0xd5e0e1].map(color => new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  for (let i = 0; i < 18; i++) {
    const h = 48 + (i % 4) * 12;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(22 + (i % 3) * 8, h, 5), ridgeMats[i % ridgeMats.length]);
    peak.position.set(-170 + i * 20, h / 2 - 1, -390 - (i % 5) * 28); peak.rotation.y = i * .73; peak.castShadow = true; scene.add(peak);
    if (i % 3 === 0) {
      const snow = new THREE.Mesh(new THREE.ConeGeometry(10 + (i % 3) * 2, 15, 5), new THREE.MeshStandardMaterial({ color: 0xf0f3ef, roughness: 1 }));
      snow.position.set(peak.position.x, h - 9, peak.position.z); snow.rotation.y = peak.rotation.y; scene.add(snow);
    }
  }
}
