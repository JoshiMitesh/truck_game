import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function setupPostProcessing(renderer, scene, camera, settings) {
  if (!settings.postProcessing || !settings.ambientOcclusion) {
    return {
      render: () => renderer.render(scene, camera),
      setSize: () => {},
      dispose() {}
    };
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  // SSAOPass uses the scene depth buffer, not the sky/background colour.
  // Its internal blur stages soften the sampled occlusion to avoid grain.
  const sampleKernel = settings.aoSamples >= 32 ? 32 : 16;
  const ssao = new SSAOPass(
    scene,
    camera,
    window.innerWidth,
    window.innerHeight,
    sampleKernel
  );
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
