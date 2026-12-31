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
import { createTraffic } from './vehicle/traffic.js';
import { createWaterSpray } from './vehicle/water-spray.js';
import { createLevels } from './world/levels.js';
import { playIndianTruckHorn } from './vehicle/horn.js';
import { createVehicleAudio } from './vehicle/audio.js';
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

const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
const hdrTexture = await new RGBELoader().loadAsync('/kloppenheim_06_puresky_1k.hdr');
hdrTexture.mapping = THREE.EquirectangularReflectionMapping;
scene.background = hdrTexture;
const envTarget = pmremGenerator.fromEquirectangular(hdrTexture);
scene.environment = envTarget.texture;
scene.environmentIntensity = SETTINGS.environmentIntensity;
scene.backgroundBlurriness = SETTINGS.hdrBackgroundBlur ?? 0;
scene.backgroundIntensity = SETTINGS.hdrBackgroundIntensity ?? 0.42;
pmremGenerator.dispose();

const sky = createSky(scene);
const road = createRoad(scene, renderer, camera);
const cliffs = createCliffs(scene);
const vegetation = createVegetation(scene);
createDhaba(scene);
const lighting = createLights(scene);
const { truck, wheels, headlights } = createTruck(scene);
const traffic = createTraffic(scene);
const vehicleAudio = createVehicleAudio();
truck.position.x = 2.8;
const pipeline = setupPostProcessing(renderer, scene, camera, SETTINGS, headlights);
const rain = createRain(scene);
const waterSpray = createWaterSpray(scene, SETTINGS);
const levelSystem = createLevels(scene);
let currentSeason = null;
const seasonForLevel = level => level <= 3 ? 'summer' : 'monsoon';
function applySeason(season) {
  currentSeason = season;
  sky.setSeason(season);
  cliffs.setSeason(season);
  vegetation.setSeason(season);
  lighting.setSeason(season);
  rain.setSeason(season);
  road.setSeason(season);
  const labels = { summer: 'SUMMER — CLEAR MOUNTAIN ROADS', monsoon: 'MONSOON — HEAVY HILL RAIN' };
  hintEl.textContent = labels[season];
}

const keys = new Set();
const cameraModes = ['CHASE', 'FRONT', 'LOW WHEEL'];
let cameraMode = 0;
let speed = 0;
let steer = 0;
let heading = Math.PI;
let cameraOrbitActive = false;
let cameraYaw = 0;
let cameraPitch = 0.24;
let cameraDistance = 11;
let pointerDragging = false;
let lastPointerX = 0;
let lastPointerY = 0;
const camPos = new THREE.Vector3(0, 5, 11);
const camLook = new THREE.Vector3(0, 1.5, -9);
const clock = new THREE.Clock();
const speedEl = document.querySelector('#speed');
const fpsEl = document.querySelector('#fps');
const cameraEl = document.querySelector('#camera-label');
const hintEl = document.querySelector('#hint');
const levelNameEl = document.querySelector('#level-name');
const levelDifficultyEl = document.querySelector('#level-difficulty');
const levelProgressEl = document.querySelector('#level-progress');
const levelDistanceEl = document.querySelector('#level-distance');
const musicPanel = document.querySelector('#music-panel');
const musicToggle = document.querySelector('#music-toggle');
const musicMinimize = document.querySelector('#music-minimize');
const musicClose = document.querySelector('#music-close');
const musicOpen = document.querySelector('#music-open');
function showMusicPanel() {
  if (!musicPanel) return;
  musicPanel.hidden = false;
  musicPanel.classList.remove('is-minimized');
  musicToggle?.setAttribute('aria-expanded', 'true');
}
function hideMusicPanel() {
  if (!musicPanel) return;
  musicPanel.hidden = true;
  musicToggle?.setAttribute('aria-expanded', 'false');
}
musicToggle?.addEventListener('click', () => {
  if (musicPanel?.hidden) showMusicPanel();
  else hideMusicPanel();
});
musicMinimize?.addEventListener('click', () => musicPanel?.classList.toggle('is-minimized'));
musicClose?.addEventListener('click', hideMusicPanel);
musicOpen?.addEventListener('click', () => window.open('https://www.truckdrivermusic.in/', '_blank', 'noopener,noreferrer'));
const hornButton = document.querySelector('#horn-button');
const soundButton = document.querySelector('#sound-button');
let soundEnabled = true;
soundButton?.addEventListener('pointerdown', event => {
  event.preventDefault();
  vehicleAudio.unlock();
  soundEnabled = !soundEnabled;
  vehicleAudio.setEnabled(soundEnabled);
  soundButton.textContent = soundEnabled ? 'SOUND ON' : 'SOUND OFF';
});
hornButton?.addEventListener('pointerdown', event => { event.preventDefault(); vehicleAudio.unlock(); playIndianTruckHorn(); });
applySeason('summer');

addEventListener('keydown', e => {
  vehicleAudio.unlock();
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys.add(k);
  if (k === 'h' && !e.repeat) playIndianTruckHorn();
  if (k === 'm' && !e.repeat) {
    soundEnabled = !soundEnabled;
    vehicleAudio.setEnabled(soundEnabled);
    if (soundButton) soundButton.textContent = soundEnabled ? 'SOUND ON' : 'SOUND OFF';
  }
  if (k === 'c' && !e.repeat) {
    cameraMode = (cameraMode + 1) % cameraModes.length;
    cameraOrbitActive = false;
    cameraYaw = 0;
    cameraPitch = 0.24;
    cameraDistance = cameraMode === 0 ? 11 : 7;
    cameraEl.textContent = cameraModes[cameraMode] + ' CAMERA';
  }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { keys.clear(); pointerDragging = false; });

const canvas = renderer.domElement;
canvas.style.touchAction = 'none';
canvas.addEventListener('pointerdown', e => {
  vehicleAudio.unlock();
  if (e.button !== 0) return;
  pointerDragging = true;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (!pointerDragging) return;
  const dx = e.clientX - lastPointerX;
  const dy = e.clientY - lastPointerY;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  cameraOrbitActive = true;
  cameraYaw -= dx * 0.006;
  cameraPitch = THREE.MathUtils.clamp(cameraPitch + dy * 0.004, -0.12, 1.05);
});
function handleCameraWheel(e) {
  e.preventDefault();
  cameraOrbitActive = true;
  // Two-finger touchpad scroll or mouse wheel adjusts orbit and zoom.
  cameraYaw -= e.deltaX * 0.0025;
  cameraPitch = THREE.MathUtils.clamp(cameraPitch + e.deltaY * 0.0018, -0.12, 1.05);
  if (e.ctrlKey) cameraDistance = THREE.MathUtils.clamp(cameraDistance + e.deltaY * 0.025, 5.5, 22);
}
canvas.addEventListener('wheel', handleCameraWheel, { passive: false });
canvas.addEventListener('pointerup', () => { pointerDragging = false; });
canvas.addEventListener('pointercancel', () => { pointerDragging = false; });

function update(dt) {
  const throttle = keys.has('w') || keys.has('arrowup');
  const brake = keys.has('s') || keys.has('arrowdown');
  const left = keys.has('a') || keys.has('arrowleft');
  const right = keys.has('d') || keys.has('arrowright');
  // Longitudinal dynamics: engine force, rolling resistance, aerodynamic drag,
  // service brakes and gravity are integrated in metres/second.
  const mass = SETTINGS.vehicleMass;
  const engineAcceleration = throttle ? SETTINGS.engineForce / mass : 0;
  const brakeAcceleration = brake ? SETTINGS.brakeForce / mass : 0;
  const aeroAcceleration = SETTINGS.airDensity * SETTINGS.dragCoefficient
    * SETTINGS.frontalArea * speed * speed / (2 * mass);
  const rollingAcceleration = speed > 0.05 ? SETTINGS.rollingResistance * 9.81 : 0;
  const gradeAngle = 0; // road grade is zero on this current straight road section.
  const gradeAcceleration = 9.81 * Math.sin(gradeAngle);
  const longitudinalAcceleration = engineAcceleration - brakeAcceleration
    - aeroAcceleration - rollingAcceleration - gradeAcceleration;
  speed = Math.max(0, speed + longitudinalAcceleration * dt);
  speed = Math.min(speed, SETTINGS.maxSpeed);

  // Bicycle-model steering with a realistic speed-dependent steering lock.
  const steerInput = (left ? 1 : 0) - (right ? 1 : 0);
  const steeringLimit = THREE.MathUtils.lerp(
    SETTINGS.maxSteeringAngle,
    SETTINGS.highSpeedSteeringAngle,
    THREE.MathUtils.clamp(speed / SETTINGS.maxSpeed, 0, 1)
  );
  steer = THREE.MathUtils.damp(steer, steerInput * steeringLimit, SETTINGS.steeringResponse, dt);
  const wheelBase = SETTINGS.wheelBase;
  const yawRate = speed > 0.01 ? (speed / wheelBase) * Math.tan(steer) : 0;
  const lateralAcceleration = speed * yawRate;
  const gripLimit = SETTINGS.tyreGrip * 9.81;
  const gripFactor = Math.min(1, gripLimit / Math.max(Math.abs(lateralAcceleration), 0.001));
  heading += yawRate * gripFactor * dt;

  // Integrate heading in world space. The small body lean is visual feedback
  // from lateral acceleration, not an arcade sideways translation.
  truck.rotation.y = heading;
  const safeLateralAcceleration = lateralAcceleration * gripFactor;
  const targetRoll = THREE.MathUtils.clamp(
    -safeLateralAcceleration * SETTINGS.bodyRollGain,
    -SETTINGS.maxBodyRoll,
    SETTINGS.maxBodyRoll
  );
  truck.rotation.z = THREE.MathUtils.damp(truck.rotation.z, targetRoll, 4.2, dt);
  const targetPitch = throttle ? -SETTINGS.accelerationPitch : brake ? SETTINGS.brakingPitch : 0;
  truck.rotation.x = THREE.MathUtils.damp(truck.rotation.x, targetPitch, 3.2, dt);

  truck.position.x += Math.sin(heading) * speed * dt;
  truck.position.z += Math.cos(heading) * speed * dt;

  // A truck cannot drive through the road edge. Leaving the paved surface
  // costs speed progressively rather than snapping the vehicle back.
  const roadLimit = SETTINGS.roadWidth * 0.5 - SETTINGS.vehicleWidth * 0.5 - 0.25;
  if (Math.abs(truck.position.x) > roadLimit) {
    truck.position.x = THREE.MathUtils.clamp(truck.position.x, -roadLimit, roadLimit);
    speed = Math.max(0, speed - SETTINGS.edgePenalty * dt);
    steer *= 0.72;
    hintEl.textContent = 'ROAD EDGE — SLOW DOWN';
  }
  for (const item of wheels) {
    item.wheel.rotation.x -= speed * dt / 0.48;
    if (item.front) item.steering.rotation.y = steer;
  }

  let desiredPos, desiredLook;
  if (cameraOrbitActive) {
    const target = truck.position.clone().add(new THREE.Vector3(0, 1.35, 0));
    const horizontal = cameraDistance * Math.cos(cameraPitch);
    desiredPos = new THREE.Vector3(
      target.x + Math.sin(cameraYaw) * horizontal,
      target.y + Math.sin(cameraPitch) * cameraDistance,
      target.z + Math.cos(cameraYaw) * horizontal
    );
    desiredLook = target;
  } else if (cameraMode === 0) {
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
  camera.position.copy(camPos);
  camera.lookAt(camLook);
  const truckFocusPoint = truck.position.clone().add(new THREE.Vector3(0, 1.45, 0));
  pipeline.setFocus(camera.position.distanceTo(truckFocusPoint), cameraMode === 0 ? SETTINGS.dofDrivingStrength : SETTINGS.dofCloseupStrength);
  const trafficCollision = traffic.update(truck, speed, dt);
  if (trafficCollision) {
    speed = 0;
    hintEl.textContent = 'COLLISION — BRAKE AND STEER CLEAR';
    truck.position.x += trafficCollision.opposing ? 0.18 : -0.18;
  }
  vehicleAudio.update(speed, throttle, brake, truck, traffic.vehicles);
  rain.update(camera, dt);
  waterSpray.update(dt, speed, truck);
  const levelState = levelSystem.update(truck.position, dt);
  levelNameEl.textContent = 'LEVEL ' + levelState.level + ' / 10';
  levelDifficultyEl.textContent = levelState.difficulty;
  levelProgressEl.style.width = (levelState.distanceIntoLevel / levelState.levelLength * 100).toFixed(1) + '%';
  levelDistanceEl.textContent = Math.floor(levelState.distanceIntoLevel) + ' / ' + levelState.levelLength + ' m';
  const desiredSeason = seasonForLevel(levelState.level);
  if (desiredSeason !== currentSeason) applySeason(desiredSeason);
  if (levelState.justAdvanced) hintEl.textContent = 'LEVEL ' + levelState.level + ' — ' + levelState.difficulty + ' ROUTE';
  if (levelState.collision) { speed = 0; hintEl.textContent = 'ROCK IMPACT — STEER AROUND ROAD HAZARDS'; }
  if (SETTINGS.environmentMap) scene.environmentRotation.y = truck.position.z * SETTINGS.reflectionTravelRate;
  headlights.forEach(light => {
    light.position.set(light.userData.offsetX, .92, 3.35);
    light.target.position.set(light.userData.offsetX, .25, 34);
  });
  speedEl.innerHTML = Math.round(speed * 3.6) + ' <small>km/h</small>';
  if (truck.position.z < -490 && truck.position.z > -560 && currentSeason === 'summer') hintEl.textContent = 'PAHADI DHABA AHEAD';
}

let frames = 0;
let elapsed = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .05);
  update(dt);
  road.updateReflection(clock.elapsedTime);
  pipeline.render();
  frames++;
  elapsed += dt;
  if (elapsed >= .5) {
    fpsEl.textContent = 'FPS: ' + Math.round(frames / elapsed);
    frames = 0;
    elapsed = 0;
  }
}
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, SETTINGS.pixelRatioLimit));
  pipeline.setSize(innerWidth, innerHeight);
  road.resizeReflection(innerWidth, innerHeight, Math.min(devicePixelRatio, SETTINGS.pixelRatioLimit));
});
