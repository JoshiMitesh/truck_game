import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function setupPostProcessing(renderer, scene, camera, settings) {
  if (!settings.postProcessing || !settings.ambientOcclusion) {
    return {
      render: () => renderer.render(scene, camera),
      setSize: (width, height) => {},
      dispose() {}
    };
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  // Three.js SSAOPass performs depth-based screen-space occlusion and includes
  // separable blur passes to suppress kernel grain. Keep the contribution soft.
  const ssao = new SSAOPass(scene, camera, window.innerWidth, window.innerHeight,  kernelSize(settings.aoSamples));
  ssao.kernelRadius = settings.aoAreaRadius;
  ssao.minDistance = settings.aoMinDistance;
  ssao.maxDistance = settings.aoMaxDistance;
  composer.addPass(ssao);
  composer.addPass(new OutputPass());

  return {
    render: () => composer.render(),
    setSize: (width, height) => composer.setSize(width, height),
    dispose: () => composer.dispose()
  };
}

function kernelSize(samples) {
  // SSAOPass supports fixed kernel sizes; choose a stable low-noise sample count.
  return samples >= 32 ?  kernelSizeValue( kernelSizeValue(32)) :  kernelSizeValue(16);
}
function kernelSizeValue(value) { return value; }
