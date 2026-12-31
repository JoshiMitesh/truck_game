import * as THREE from 'three';
import './style.css';
import { SETTINGS } from './settings.js';
import { createRoad } from './world/road.js';
import { createCliffs } from './world/cliffs.js';
import { createSky } from './world/sky.js';
import { createLights } from './world/lights.js';
import { createVegetation } from './world/vegetation.js';
import { createDhaba } from './world/dhaba.js';
import { createTruck } from './vehicle/truck.js';
import { setupPostProcessing } from './effects/postprocessing.js';

const scene = new THREE.Scene();
function createPaintEnvironment() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, '#9eb9c8');
  gradient.addColorStop(0.42, '#526b7a');
  gradient.addColorStop(0.7, '#1d2931');
  gradient.addColorStop(1, '#8b9ba2');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = '#f7fbff';
  ctx.fillRect(115, 72, 155, 20);
  ctx.fillRect(405, 118, 205, 28);
  ctx.fillRect(760, 58, 115, 18);
  ctx.fillStyle = '#d9e8ef';
  ctx.fillRect(300, 270, 85, 12);
  ctx.fillRect(660, 325, 170, 16);
  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
if (SETTINGS.environmentMap) {
  scene.environment = createPaintEnvironment();
  scene.environmentIntensity = SETTINGS.environmentIntensity;
}
createSky(scene); createRoad(scene); createCliffs(scene); createVegetation(scene); createDhaba(scene); createLights(scene);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, .1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: SETTINGS.antialias });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, SETTINGS.pixelRatioLimit));
renderer.shadowMap.enabled = SETTINGS.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
if (SETTINGS.toneMapping) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08; }
document.body.appendChild(renderer.domElement);
const pipeline = setupPostProcessing(renderer, scene, camera, SETTINGS);
const { truck, wheels } = createTruck(scene);
const keys = new Set();
const cameraModes = ['CHASE', 'FRONT', 'LOW WHEEL']; let cameraMode = 0;
let speed = 0, steer = 0;
const camPos = new THREE.Vector3(0, 5, 11), camLook = new THREE.Vector3(0, 1.5, -9);
const clock = new THREE.Clock();
const speedEl = document.querySelector('#speed'), fpsEl = document.querySelector('#fps'), cameraEl = document.querySelector('#camera-label'), hintEl = document.querySelector('#hint');
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
  keys.add(k);
  if (k === 'c' && !e.repeat) { cameraMode = (cameraMode + 1) % cameraModes.length; cameraEl.textContent = cameraModes[cameraMode] + ' CAMERA'; }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

function update(dt) {
  const throttle = keys.has('w') || keys.has('arrowup');
  const brake = keys.has('s') || keys.has('arrowdown');
  const left = keys.has('a') || keys.has('arrowleft'), right = keys.has('d') || keys.has('arrowright');
  if (throttle) speed += SETTINGS.acceleration * dt; else speed -= SETTINGS.rollingDrag * dt;
  if (brake) speed -= SETTINGS.braking * dt;
  speed = THREE.MathUtils.clamp(speed, 0, SETTINGS.maxSpeed);
  const input = (left ? 1 : 0) - (right ? 1 : 0);
  steer = THREE.MathUtils.damp(steer, input * .48, SETTINGS.steeringRate * 4, dt);
  truck.rotation.y = Math.PI + steer * .26;
  truck.position.x += Math.sin(steer * .8) * speed * dt * .45;
  truck.position.x = THREE.MathUtils.clamp(truck.position.x, -2.65, 2.65);
  truck.position.z -= speed * dt;
  for (const item of wheels) {
    item.wheel.rotation.x -= speed * dt / .48;
    if (item.front) item.steering.rotation.y = -steer * .55;
  }
  let desiredPos, desiredLook;
  if (cameraMode === 0) {
    desiredPos = new THREE.Vector3(truck.position.x, 5.2, truck.position.z + 11);
    desiredLook = new THREE.Vector3(truck.position.x, 1.4, truck.position.z - 9);
  } else if (cameraMode === 1) {
    desiredPos = new THREE.Vector3(truck.position.x, 3.1, truck.position.z - 5.8);
    desiredLook = new THREE.Vector3(truck.position.x, 1.7, truck.position.z - 17);
  } else {
    desiredPos = new THREE.Vector3(truck.position.x + 2.4, 1.15, truck.position.z + 1.5);
    desiredLook = new THREE.Vector3(truck.position.x, .7, truck.position.z - 5);
  }
  camPos.lerp(desiredPos, 1 - Math.exp(-4.5 * dt)); camLook.lerp(desiredLook, 1 - Math.exp(-5.5 * dt));
  camera.position.copy(camPos); camera.lookAt(camLook);
  if (SETTINGS.environmentMap) {
    scene.environmentRotation.y = truck.position.z * SETTINGS.reflectionTravelRate;
  }
  speedEl.innerHTML = Math.round(speed * 3.6) + ' <small>km/h</small>';
  if (truck.position.z < -490) hintEl.textContent = 'PAHADI DHABA AHEAD';
}
let frames = 0, elapsed = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .05); update(dt); pipeline.render();
  frames++; elapsed += dt;
  if (elapsed >= .5) { fpsEl.textContent = 'FPS: ' + Math.round(frames / elapsed); frames = 0; elapsed = 0; }
}
animate();
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, SETTINGS.pixelRatioLimit));
  pipeline.setSize(innerWidth, innerHeight);
});
