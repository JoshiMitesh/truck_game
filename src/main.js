import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import './style.css';
import { SETTINGS } from './settings.js';
import { createRoad } from './world/road.js';
import { createCliffs } from './world/cliffs.js';
import { createSky } from './world/sky.js';
import { createRain } from './world/rain.js';
import { createLights } from './world/lights.js';
import { createVegetation } from './world/vegetation.js';
import { createDhaba } from './world/dhaba.js';
import { createTruck } from './vehicle/truck.js';
import { createWaterSpray } from './vehicle/water-spray.js';
import { setupPostProcessing } from './effects/postprocessing.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, .1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: SETTINGS.antialias });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, SETTINGS.pixelRatioLimit));
renderer.shadowMap.enabled = SETTINGS.shadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = SETTINGS.toneMappingExposure;
document.body.appendChild(renderer.domElement);

// Load the licensed Poly Haven dusk HDRI, then prefilter it for physically based
// reflections and image-based lighting. Keep the original HDR as the visible sky.
const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
const hdrTexture = await new RGBELoader().loadAsync('/kiara_9_dusk_1k.hdr');
hdrTexture.mapping = THREE.EquirectangularReflectionMapping;
scene.background = hdrTexture;
const envTarget = pmremGenerator.fromEquirectangular(hdrTexture);
scene.environment = envTarget.texture;
scene.environmentIntensity = SETTINGS.environmentIntensity;
scene.backgroundBlurriness = SETTINGS.hdrBackgroundBlur ?? 0;
scene.backgroundIntensity = SETTINGS.hdrBackgroundIntensity ?? 0.42;
// Keep hdrTexture alive: it is also the visible scene.background.
pmremGenerator.dispose();

createSky(scene);
const road = createRoad(scene, renderer, camera);
createCliffs(scene);
createVegetation(scene);
createDhaba(scene);
const sunLight = createLights(scene);
const { truck, wheels, headlights } = createTruck(scene);
const pipeline = setupPostProcessing(renderer, scene, camera, SETTINGS, headlights);
const rain = createRain(scene);
const waterSpray = createWaterSpray(scene, SETTINGS);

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
  camPos.lerp(desiredPos, 1 - Math.exp(-4.5 * dt));
  camLook.lerp(desiredLook, 1 - Math.exp(-5.5 * dt));
  camera.position.copy(camPos); camera.lookAt(camLook);\n  const truckFocusPoint = truck.position.clone().add(new THREE.Vector3(0, 1.45, 0));\n  const focusDistance = camera.position.distanceTo(truckFocusPoint);\n  const dofStrength = cameraMode === 0 ? SETTINGS.dofDrivingStrength : SETTINGS.dofCloseupStrength;\n  pipeline.setFocus(focusDistance, dofStrength);
  rain.update(camera, dt);
  waterSpray.update(dt, speed, truck);
  if (SETTINGS.environmentMap) scene.environmentRotation.y = truck.position.z * SETTINGS.reflectionTravelRate;
  // Headlight beams are attached to the truck and point along its forward (+Z) axis.
  headlights.forEach(light => { light.position.set(light.userData.offsetX, .92, 3.35); light.target.position.set(light.userData.offsetX, .25, 34); });
  speedEl.innerHTML = Math.round(speed * 3.6) + ' <small>km/h</small>';
  if (truck.position.z < -490) hintEl.textContent = 'PAHADI DHABA AHEAD';
}
let frames = 0, elapsed = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .05); update(dt); road.updateReflection(clock.elapsedTime); pipeline.render();
  frames++; elapsed += dt;
  if (elapsed >= .5) { fpsEl.textContent = 'FPS: ' + Math.round(frames / elapsed); frames = 0; elapsed = 0; }
}
animate();
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, SETTINGS.pixelRatioLimit));
  pipeline.setSize(innerWidth, innerHeight);
  road.resizeReflection(innerWidth, innerHeight, Math.min(devicePixelRatio, SETTINGS.pixelRatioLimit));
});
