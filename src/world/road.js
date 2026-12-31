import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { SETTINGS } from '../settings.js';

// Deterministic multi-scale noise keeps the wet pattern stable between runs.
function hash(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}
function smooth(t) { return t * t * (3 - 2 * t); }
function valueNoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = smooth(x - ix), fy = smooth(y - iy);
  const a = hash(ix, iy), b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(a, b, fx),
    THREE.MathUtils.lerp(c, d, fx), fy
  );
}
function smoothstep(a, b, x) {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function createRoadSurfaceMaps() {
  const size = 512;
  const roughness = new Uint8Array(size * size * 4);
  const colour = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4);
  const puddleField = new Float32Array(size * size);
  const dampField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const v = y / (size - 1);
      // Road coordinates: wheel tracks around +/- 1.15 m, with wet shoulders.
      const across = (u - 0.5) * SETTINGS.roadWidth;
      const edgeDistance = Math.min(Math.abs(across + SETTINGS.roadWidth * 0.43), Math.abs(across - SETTINGS.roadWidth * 0.43));
      const trackDistance = Math.min(Math.abs(across - 1.15), Math.abs(across + 1.15));
      const n = valueNoise(u * 19 + 2.7, v * 34 - 1.4) * 0.58
        + valueNoise(u * 43 - 8, v * 71 + 3) * 0.29
        + valueNoise(u * 91 + 12, v * 133) * 0.13;
      const trackBias = 1 - smoothstep(0.42, 1.22, trackDistance);
      const edgeBias = 1 - smoothstep(0.22, 0.95, edgeDistance);
      const wetBias = Math.max(trackBias * 0.82, edgeBias * 0.92);
      const damp = smoothstep(0.24, 0.54, n + wetBias * 0.42);
      const puddle = smoothstep(0.58, 0.79, n + wetBias * 0.5) * wetBias;
      const i = y * size + x;
      dampField[i] = damp;
      puddleField[i] = puddle;
    }
  }

  const sample = (field, x, y) => field[
    THREE.MathUtils.clamp(y, 0, size - 1) * size
    + THREE.MathUtils.clamp(x, 0, size - 1)
  ];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const index = y * size + x;
      const puddle = puddleField[index];
      const damp = dampField[index];
      // Soft transitions: dry 0.95, damp 0.5, puddle 0.06.
      const r = THREE.MathUtils.lerp(0.95, 0.5, damp);
      const finalRoughness = THREE.MathUtils.lerp(r, 0.06, puddle);
      const roughByte = Math.round(finalRoughness * 255);
      roughness[i] = roughByte; roughness[i + 1] = roughByte;
      roughness[i + 2] = roughByte; roughness[i + 3] = 255;

      // Multiplicative colour map: damp asphalt and puddles are darker.
      const darkening = 1 - damp * 0.17 - puddle * 0.22;
      const colourByte = Math.round(darkening * 255);
      colour[i] = colourByte; colour[i + 1] = colourByte;
      colour[i + 2] = colourByte; colour[i + 3] = 255;

      // Small asphalt relief is suppressed progressively in wet areas;
      // puddles approach a flat tangent-space normal (128,128,255).
      const relief = 1 - smoothstep(0.08, 0.88, puddle) * 0.98;
      const dx = (sample(dampField, x + 1, y) - sample(dampField, x - 1, y)) * 0.12
        + (sample(puddleField, x + 1, y) - sample(puddleField, x - 1, y)) * 0.05;
      const dy = (sample(dampField, x, y + 1) - sample(dampField, x, y - 1)) * 0.12
        + (sample(puddleField, x, y + 1) - sample(puddleField, x, y - 1)) * 0.05;
      const nx = -dx * relief, ny = -dy * relief, nz = 1;
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      normal[i] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      normal[i + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      normal[i + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      normal[i + 3] = 255;
    }
  }

  const makeTexture = data => {
    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return texture;
  };
  const colourMap = makeTexture(colour);
  colourMap.colorSpace = THREE.SRGBColorSpace;
  return {
    map: colourMap,
    roughnessMap: makeTexture(roughness),
    normalMap: makeTexture(normal)
  };
}

export function createRoad(scene, renderer, camera) {
  const length = SETTINGS.roadLength;
  const centerZ = -length / 2 + 12;
  const maps = createRoadSurfaceMaps();
  const reflectionScale = SETTINGS.roadReflectionResolution ?? 0.6;
  const pixelRatio = Math.min(devicePixelRatio, SETTINGS.pixelRatioLimit);
  const reflectionTargetWidth = Math.max(256, Math.floor(innerWidth * pixelRatio * reflectionScale));
  const reflectionTargetHeight = Math.max(144, Math.floor(innerHeight * pixelRatio * reflectionScale));
  const reflector = new Reflector(
    new THREE.PlaneGeometry(SETTINGS.roadWidth, length),
    {
      clipBias: 0.003,
      textureWidth: reflectionTargetWidth,
      textureHeight: reflectionTargetHeight,
      color: 0x777b82
    }
  );
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.set(0, 0.006, centerZ);
  reflector.updateMatrixWorld(true);

  const asphaltMaterial = new THREE.MeshStandardMaterial({
    color: 0x34383a,
    roughness: 1.0,
    map: maps.map,
    roughnessMap: maps.roughnessMap,
    normalMap: maps.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    metalness: 0.02
  });
  const reflectionUniforms = {
    tRoadReflection: { value: reflector.getRenderTarget().texture },
    roadReflectionMatrix: { value: reflector.material.uniforms.textureMatrix.value },
    roadReflectionTime: { value: 0 }
  };
  asphaltMaterial.onBeforeCompile = shader => {
    shader.uniforms.tRoadReflection = reflectionUniforms.tRoadReflection;
    shader.uniforms.roadReflectionMatrix = reflectionUniforms.roadReflectionMatrix;
    shader.uniforms.roadReflectionTime = reflectionUniforms.roadReflectionTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform mat4 roadReflectionMatrix;
varying vec4 vRoadReflectionCoord;
varying vec3 vRoadWorldPosition;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
vRoadReflectionCoord = roadReflectionMatrix * vec4(transformed, 1.0);
vRoadWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D tRoadReflection;
uniform float roadReflectionTime;
varying vec4 vRoadReflectionCoord;
varying vec3 vRoadWorldPosition;`)
      .replace('#include <opaque_fragment>', `
vec2 roadReflectionUv = vRoadReflectionCoord.xy / max(vRoadReflectionCoord.w, 0.0001);
vec2 rainRipple = vec2(
  sin(vRoadWorldPosition.x * 4.1 + roadReflectionTime * 2.7),
  cos(vRoadWorldPosition.z * 3.4 - roadReflectionTime * 2.2)
) * 0.0017;
vec3 roadReflectedColor = texture2D(tRoadReflection, roadReflectionUv + rainRipple).rgb;
float roadPuddleMask = 1.0 - smoothstep(0.08, 0.48, roughnessFactor);
float roadDampMask = 1.0 - smoothstep(0.50, 0.94, roughnessFactor);
float roadViewGrazing = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 1.65);
float roadReflectionStrength = max(roadPuddleMask * 0.78, roadDampMask * 0.12);
roadReflectionStrength *= mix(0.48, 1.0, roadViewGrazing);
roadReflectionStrength *= step(0.001, roadReflectionUv.x) * step(roadReflectionUv.x, 0.999)
  * step(0.001, roadReflectionUv.y) * step(roadReflectionUv.y, 0.999);
outgoingLight = mix(outgoingLight, roadReflectedColor, clamp(roadReflectionStrength, 0.0, 0.82));
#include <opaque_fragment>`);
  };
  asphaltMaterial.customProgramCacheKey = () => 'wet-road-planar-reflection-v1';
  const asphalt = new THREE.Mesh(
    new THREE.PlaneGeometry(SETTINGS.roadWidth, length, 1, 1),
    asphaltMaterial
  );
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.position.set(0, 0, centerZ);
  asphalt.receiveShadow = true;
  asphalt.name = 'Wet asphalt with irregular puddles';
  scene.add(asphalt);

  function setSeason(name) {
    const wet = name === 'monsoon';
    asphaltMaterial.map = wet ? maps.map : null;
    asphaltMaterial.roughnessMap = wet ? maps.roughnessMap : null;
    asphaltMaterial.normalMap = wet ? maps.normalMap : null;
    asphaltMaterial.roughness = wet ? 1.0 : 0.96;
    asphaltMaterial.color.setHex(wet ? 0x34383a : 0x55595a);
    asphaltMaterial.needsUpdate = true;
  }
  setSeason('summer');

  const updateReflection = time => {
    reflectionUniforms.roadReflectionTime.value = time;
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    // Hide the road during the mirrored pass so the reflection contains the
    // truck, lights, cliffs and scenery rather than the underside of asphalt.
    asphalt.visible = false;
    try {
      reflector.onBeforeRender(renderer, scene, camera);
    } finally {
      asphalt.visible = true;
    }
  };
  const resizeReflection = (width, height, ratio) => {
    const scale = SETTINGS.roadReflectionResolution ?? 0.6;
    reflector.getRenderTarget().setSize(
      Math.max(256, Math.floor(width * ratio * scale)),
      Math.max(144, Math.floor(height * ratio * scale))
    );
  };

  const shoulderMat = new THREE.MeshStandardMaterial({ color: 0x77766c, roughness: 0.72 });
  for (const x of [-6.65, 6.65]) {
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(1.3, .16, length), shoulderMat);
    shoulder.position.set(x, -.08, centerZ);
    shoulder.receiveShadow = true;
    scene.add(shoulder);
  }
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xf0eee1, roughness: .8 });
  const edgeLineMat = new THREE.MeshStandardMaterial({ color: 0xe9e7db, roughness: .8 });
  for (let z = 4; z > -length + 5; z -= 12) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(.14, .028, 5.5), lineMat);
    dash.position.set(0, .02, z);
    scene.add(dash);
  }
  for (const x of [-5.55, 5.55]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(.16, .028, length), edgeLineMat);
    edge.position.set(x, .02, centerZ);
    scene.add(edge);
  }
  const black = new THREE.MeshStandardMaterial({ color: 0x171b1d, roughness: .8 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xf2c52e, roughness: .7 });
  for (const side of [-1, 1]) {
    for (let z = 2, i = 0; z > -length + 8; z -= 4, i++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(.2, .95, .22), i % 2 ? black : yellow);
      post.position.set(side * 6.05, .48, z);
      post.castShadow = true;
      scene.add(post);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, 4.05), i % 2 ? yellow : black);
      rail.position.set(side * 6.05, .91, z - 1.8);
      rail.castShadow = true;
      scene.add(rail);
    }
  }
  return { endZ: -length + 12, updateReflection, resizeReflection, setSeason };
}
