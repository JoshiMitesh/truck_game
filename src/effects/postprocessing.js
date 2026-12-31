// Future EffectComposer effects belong here and are gated by SETTINGS.postProcessing.
export function setupPostProcessing(renderer, scene, camera, settings) {
  return { render: () => renderer.render(scene, camera), dispose() {} };
}
