import * as THREE from 'three';
import { SETTINGS } from '../settings.js';

// Deterministic value noise. The ridged layers below are evaluated at
// progressively finer scales and added to the actual cliff vertex positions.
function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}
function smooth(t) { return t * t * (3 - 2 * t); }
function valueNoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = smooth(x - ix), fy = smooth(y - iy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a, b, fx), THREE.MathUtils.lerp(c, d, fx), fy) * 2 - 1;
}
function ridgedNoise(x, y) {
  const n = valueNoise(x, y);
  return 1 - Math.abs(n);
}
function cliffDisplacement(z, y) {
  // Long geological folds establish the main silhouette; finer ridges sit on top.
  const large = ridgedNoise(z * 0.018 + 3.1, y * 0.035) * 1.25;
  const medium = ridgedNoise(z * 0.052 - 8.4, y * 0.095 + 1.7) * 0.62;
  const small = ridgedNoise(z * 0.13 + 17.2, y * 0.21 - 4.3) * 0.24;
  const strata = Math.sin(z * 0.075 + y * 0.31) * 0.16;
  return SETTINGS.cliffRidgeStrength * (large + medium + small) + strata;
}

// Build a tangent-space normal map from a procedural Voronoi crack field.
// The mesh itself is displaced geometry; this map only supplies the finer
// hairline fractures that would be too small to model individually.
function createCrackNormalMap() {
  const size = 256;
  const heights = new Float32Array(size * size);
  const data = new Uint8Array(size * size * 4);
  const crackField = (u, v) => {
    const gx = u * 8, gy = v * 8;
    const cx = Math.floor(gx), cy = Math.floor(gy);
    let first = 1e9, second = 1e9;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const cellX = cx + ox, cellY = cy + oy;
      const px = cellX + 0.18 + hash2(cellX + 41, cellY - 9) * 0.64;
      const py = cellY + 0.18 + hash2(cellX - 17, cellY + 73) * 0.64;
      const dx = gx - px, dy = gy - py;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < first) { second = first; first = dist; }
      else if (dist < second) second = dist;
    }
    const edge = Math.max(0, second - first);
    return 1 - Math.exp(-edge * 95);
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    heights[y * size + x] = crackField(x / size, y / size);
  }
  const sample = (x, y) => heights[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (sample(x + 1, y) - sample(x - 1, y)) * SETTINGS.cliffNormalStrength;
    const dy = (sample(x, y + 1) - sample(x, y - 1)) * SETTINGS.cliffNormalStrength;
    const nx = -dx, ny = -dy, nz = 1;
    const inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
    const i = (y * size + x) * 4;
    data[i] = Math.round((nx * inv * 0.5 + 0.5) * 255);
    data[i + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
    data[i + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
    data[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 18);
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createDisplacedCliff() {
  const startZ = 12;
  const endZ = -SETTINGS.roadLength + 8;
  const length = startZ - endZ;
  const height = SETTINGS.cliffHeight;
  const spacing = SETTINGS.cliffResolution;
  const segmentsZ = Math.ceil(length / spacing);
  const segmentsY = Math.ceil(height / spacing);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= segmentsY; iy++) {
    const v = iy / segmentsY;
    for (let iz = 0; iz <= segmentsZ; iz++) {
      const u = iz / segmentsZ;
      const z = THREE.MathUtils.lerp(startZ, endZ, u);
      const localHeight = height + valueNoise(z * 0.025, 5.7) * 3.2;
      const y = v * localHeight;
      const displacement = cliffDisplacement(z, y);
      // The cliff face is set just outside the road shoulder and folds outward.
      const x = -10.3 + displacement;
      positions.push(x, y, z);
      uvs.push(u * 5, v * 18);
    }
  }

  const row = segmentsZ + 1;
  for (let iy = 0; iy < segmentsY; iy++) {
    for (let iz = 0; iz < segmentsZ; iz++) {
      const a = iy * row + iz;
      const b = a + row;
      const c = a + 1;
      const d = b + 1;
      // Winding faces the road (+X), so the rock surface is lit correctly.
      indices.push(a, c, b, c, d, b);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const normalMap = createCrackNormalMap();
  const material = new THREE.MeshStandardMaterial({
    color: 0x69645b,
    roughness: 0.28,
    metalness: 0.0,
    normalMap,
    normalScale: new THREE.Vector2(0.72, 0.72)
  });
  const cliff = new THREE.Mesh(geometry, material);
  cliff.name = 'Displaced Himalayan cliff face';
  cliff.castShadow = true;
  cliff.receiveShadow = true;
  return cliff;
}

export function createCliffs(scene) {
  const cliff = createDisplacedCliff();
  scene.add(cliff);

  // Low rocky scree at the foot of the displaced wall blends it into the shoulder.
  const screeMat = new THREE.MeshStandardMaterial({ color: 0x514d46, roughness: 0.32 });
  for (let i = 0; i < 34; i++) {
    const z = 4 - i * 16;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), screeMat);
    const scale = 1.2 + (i % 4) * 0.32;
    rock.scale.set(scale * 1.4, scale * 0.8, scale * 2.2);
    rock.position.set(-7.6, scale * 0.55, z - 3);
    rock.rotation.set(0.1, i * 0.63, 0.08);
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  }

  const valleyMat = new THREE.MeshStandardMaterial({ color: 0x527c48, roughness: 0.88 });
  const valley = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), valleyMat);
  valley.rotation.x = -Math.PI / 2;
  valley.position.set(0, -24, -260);
  valley.receiveShadow = true;
  scene.add(valley);

  const snowCaps = [];
  const ridgeMats = [0x416c4b, 0x527b51, 0x64875a, 0x77966a]
    .map(color => new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  for (let i = 0; i < 18; i++) {
    const h = 48 + (i % 4) * 12;
    const peak = new THREE.Mesh(
      new THREE.ConeGeometry(22 + (i % 3) * 8, h, 5),
      ridgeMats[i % ridgeMats.length]
    );
    peak.position.set(-170 + i * 20, h / 2 - 1, -390 - (i % 5) * 28);
    peak.rotation.y = i * 0.73;
    peak.castShadow = true;
    peak.receiveShadow = true;
    scene.add(peak);
    if (i % 3 === 0) {
      const snow = new THREE.Mesh(
        new THREE.ConeGeometry(10 + (i % 3) * 2, 15, 5),
        new THREE.MeshStandardMaterial({ color: 0xf0f3ef, roughness: 1 })
      );
      snow.position.set(peak.position.x, h - 9, peak.position.z);
      snow.rotation.y = peak.rotation.y;
      snow.castShadow = true;
      snow.receiveShadow = true;
      snow.visible = false;
      snowCaps.push(snow);
      scene.add(snow);
    }
  }
  function setSeason(name) {
    snowCaps.forEach(snow => { snow.visible = false; });
    if (name === 'summer') {
      valleyMat.color.setHex(0x527c48);
      screeMat.color.setHex(0x625b4c);
    } else {
      valleyMat.color.setHex(0x294d3f);
      screeMat.color.setHex(0x494e4b);
    }
  }
  setSeason('summer');
  return { setSeason };
}
