import * as THREE from 'three';

// A camera-following rain volume: instances recycle above the view so the
// storm remains dense without allocating or moving thousands of scene objects.
export function createRain(scene) {
  const count = 5000;
  const geometry = new THREE.CylinderGeometry(0.012, 0.012, 1.8, 4, 1, true);
  geometry.translate(0, -0.9, 0);
  const material = new THREE.MeshStandardMaterial({
    color: 0x9fb9ca,
    emissive: 0x263746,
    emissiveIntensity: 0.22,
    roughness: 0.22,
    metalness: 0.05,
    transparent: true,
    opacity: 0.58,
    depthWrite: false
  });
  const drops = new THREE.InstancedMesh(geometry, material, count);
  drops.frustumCulled = false;
  drops.renderOrder = 2;
  const particles = Array.from({ length: count }, () => ({
    x: (Math.random() - 0.5) * 54,
    y: Math.random() * 34 - 8,
    z: (Math.random() - 0.5) * 66,
    speed: 27 + Math.random() * 20,
    length: 0.75 + Math.random() * 1.1
  }));
  const direction = new THREE.Vector3(0.24, -1, -0.1).normalize();
  const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
  const scale = new THREE.Vector3(1, 1, 1);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  scene.add(drops);

  function setSeason(name) {
    material.opacity = name === 'monsoon' ? 0.68 : 0;
    drops.visible = name === 'monsoon';
  }
  setSeason('winter');

  function update(camera, dt) {
    if (!drops.visible) return;
    const windX = 10.5 * dt;
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      p.y -= p.speed * dt;
      p.x += windX;
      if (p.y < -12 || p.x > 30) {
        p.y = 24 + Math.random() * 14;
        p.x = (Math.random() - 0.5) * 54 - 8;
        p.z = (Math.random() - 0.5) * 66;
      }
      position.set(camera.position.x + p.x, camera.position.y + p.y, camera.position.z + p.z);
      scale.set(1, p.length, 1);
      matrix.compose(position, quaternion, scale);
      drops.setMatrixAt(i, matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  }
  return { update, setSeason, mesh: drops };
}
