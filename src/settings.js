// Central place for graphics quality and gameplay tuning.
export const SETTINGS = {
  shadows: true,
  antialias: true,
  toneMapping: true,
  fog: true,
  postProcessing: true,
  ambientOcclusion: true,
  aoAreaRadius: 3.0, // broad contact reach under the truck (metres)
  aoDetailRadius: 0.5, // intended close-detail scale (metres)
  aoMinDistance: 0.005,
  aoMaxDistance: 3.0,
  aoSamples: 32,
  shadowMapSize: 2048,
  pixelRatioLimit: 1.75,
  roadLength: 560,
  roadWidth: 8,
  treeCount: 180,
  grassCount: 1100,
  maxSpeed: 25,
  acceleration: 8,
  braking: 18,
  rollingDrag: 2.0,
  steeringRate: 1.8,
  cliffHeight: 27,
  cliffResolution: 1.0, // target vertex spacing in metres (0.5–1 m)
  cliffRidgeStrength: 2.25,
  cliffNormalStrength: 2.8,
  environmentMap: true,
  environmentIntensity: 1.25,
  reflectionTravelRate: 0.0035
};
