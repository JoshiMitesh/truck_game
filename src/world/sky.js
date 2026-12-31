import * as THREE from 'three';
import { SETTINGS } from '../settings.js';

function makeCloudTexture() {
  const width = 512, height = 256;
  const data = new Uint8Array(width * height * 4);
  const smoothNoise = (x, y, scale) => {
    const a = Math.sin(x * scale * 1.7 + Math.sin(y * scale) * 2.1);
    const b = Math.sin(y * scale * 1.3 + Math.cos(x * scale * 0.8) * 1.6);
    return (a + b + Math.sin((x + y) * scale * 0.55)) / 3;
  };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const u = x / width, v = y / height;
    const broad = smoothNoise(u, v, 17);
    const detail = smoothNoise(u, v, 43) * 0.34;
    const cloud = THREE.MathUtils.clamp((broad + detail - 0.02) * 1.55, 0, 1);
    const i = (y * width + x) * 4;
    data[i] = 255; data[i + 1] = 255; data[i + 2] = 255;
    data[i + 3] = Math.round(cloud * 190);
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createSky(scene) {
  const fog = new THREE.FogExp2(0x252d39, 0.0027);
  if (SETTINGS.fog) scene.fog = fog;

  // A translucent procedural cloud shell darkens the clear HDRI without
  // replacing its dusk colour or removing the environment reflections.
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(440, 48, 24),
    new THREE.MeshBasicMaterial({
      color: 0x303846,
      map: makeCloudTexture(),
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      fog: false
    })
  );
  clouds.position.set(0, 0, -250);
  clouds.renderOrder = 1;
  scene.add(clouds);

  // Seasonal progression follows the level route: alpine winter, clear summer,
  // then a darker, cloud-heavy monsoon.
  const cloudMaterial = clouds.material;
  const seasons = {
    winter: { fog: 0x778b9b, density: 0.0017, cloud: 0x8795a3, opacity: 0.32 },
    summer: { fog: 0x9db9c2, density: 0.00105, cloud: 0xc1c9c1, opacity: 0.16 },
    monsoon: { fog: 0x252d39, density: 0.0027, cloud: 0x303846, opacity: 0.82 }
  };
  function setSeason(name, blend = 1) {
    const target = seasons[name] || seasons.winter;
    fog.color.setHex(target.fog);
    fog.density = THREE.MathUtils.lerp(fog.density, target.density, blend);
    cloudMaterial.color.setHex(target.cloud);
    cloudMaterial.opacity = THREE.MathUtils.lerp(cloudMaterial.opacity, target.opacity, blend);
  }
  setSeason('winter');
  return { setSeason };
}
