import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

class VolumetricFogPass {
  constructor(renderer, camera, headlights, settings) {
    this.camera = camera;
    this.headlights = headlights;
    this.settings = settings;
    this.enabled = true;
    this.needsSwap = true;
    this.clear = false;
    this.renderToScreen = false;
    const width = Math.max(1, Math.floor(innerWidth * 0.5));
    const height = Math.max(1, Math.floor(innerHeight * 0.5));
    this.fogTarget = new THREE.WebGLRenderTarget(width, height, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false
    });
    this.fogTarget.texture.generateMipmaps = false;
    this.quadScene = new THREE.Scene();
    this.quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: {
        tDepth: { value: null },
        uInvProjection: { value: camera.projectionMatrixInverse },
        uView: { value: camera.matrixWorldInverse },
        uCameraWorld: { value: camera.position },
        uCameraWorldMatrix: { value: camera.matrixWorld },
        uLightPos: { value: [new THREE.Vector3(), new THREE.Vector3()] },
        uLightDir: { value: [new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, -1)] },
        uLightColor: { value: [new THREE.Color(0xffd6a0), new THREE.Color(0xffd6a0)] },
        uLightRange: { value: 58 },
        uConeCos: { value: Math.cos(Math.PI / 6.5) },
        uTime: { value: 0 },
        uDensity: { value: settings.volumetricFogDensity ?? 0.035 }
      },
      vertexShader: 'varying vec2 vUv;\nvoid main(){vUv=uv;gl_Position=vec4(position,1.0);}',
      fragmentShader: [
        'uniform sampler2D tDepth;',
        'uniform mat4 uInvProjection;',
        'uniform mat4 uCameraWorldMatrix;',
        'uniform mat4 uView;',
        'uniform vec3 uCameraWorld;',
        'uniform vec3 uLightPos[2];',
        'uniform vec3 uLightDir[2];',
        'uniform vec3 uLightColor[2];',
        'uniform float uLightRange;',
        'uniform float uConeCos;',
        'uniform float uTime;',
        'uniform float uDensity;',
        'varying vec2 vUv;',
        'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
        'void main(){',
        'float depth=texture2D(tDepth,vUv).x;',
        'vec4 clip=vec4(vUv*2.0-1.0,depth*2.0-1.0,1.0);',
        'vec4 viewEnd=uInvProjection*clip;',
        'viewEnd/=max(viewEnd.w,0.00001);',
        'vec3 rayEnd=(uCameraWorldMatrix*vec4(viewEnd.xyz,1.0)).xyz;',
        'vec3 ray=rayEnd-uCameraWorld;',
        'float rayLength=length(ray);',
        'vec3 rayDir=ray/max(rayLength,0.0001);',
        'float jitter=hash(gl_FragCoord.xy+uTime)*0.85;',
        'vec3 scatter=vec3(0.0);',
        'for(int i=0;i<32;i++){',
        'float f=(float(i)+jitter)/32.0;',
        'vec3 p=uCameraWorld+rayDir*(rayLength*f);',
        'vec3 viewP=(uView*vec4(p,1.0)).xyz;',
        'float heightFalloff=exp(-max(p.y+1.4,0.0)*0.24);',
        'float distanceFalloff=exp(-rayLength*f*0.012);',
        'for(int j=0;j<2;j++){',
        'vec3 fromLight=p-uLightPos[j];',
        'float dist=length(fromLight);',
        'float cone=dot(normalize(fromLight),normalize(uLightDir[j]));',
        'float coneMask=smoothstep(uConeCos,uConeCos+0.055,cone);',
        'float rangeMask=1.0-smoothstep(uLightRange*0.72,uLightRange,dist);',
        'float attenuation=coneMask*rangeMask/(1.0+dist*0.035);',
        'scatter+=uLightColor[j]*attenuation*heightFalloff*distanceFalloff*uDensity*(rayLength/32.0);',
        '}',
        '}',
        'gl_FragColor=vec4(scatter,1.0);',
        '}'
      ].join('\n'),
      depthTest: false, depthWrite: false
    }));
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
    this.blurMaterial = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tFog: { value: this.fogTarget.texture }, uTexel: { value: new THREE.Vector2(1 / width, 1 / height) }, uHeightDensity: { value: settings.heightFogDensity ?? 0.018 }, uHeightFalloff: { value: settings.heightFogFalloff ?? 0.22 }, uFogColor: { value: new THREE.Color(0x596575) }, uInvProjection: { value: camera.projectionMatrixInverse }, tDepth: { value: null }, uCameraWorldMatrix: { value: camera.matrixWorld } },
      vertexShader: 'varying vec2 vUv;\nvoid main(){vUv=uv;gl_Position=vec4(position,1.0);}',
      fragmentShader: [
        'uniform sampler2D tDiffuse;',
        'uniform sampler2D tFog;',
        'uniform vec2 uTexel;',
        'uniform float uHeightDensity;',
        'uniform float uHeightFalloff;',
        'uniform vec3 uFogColor;',
        'uniform mat4 uInvProjection;',
        'uniform sampler2D tDepth;',
        'uniform mat4 uCameraWorldMatrix;',
        'varying vec2 vUv;',
        'void main(){',
        'vec4 base=texture2D(tDiffuse,vUv);',
        'vec3 fog=texture2D(tFog,vUv).rgb*0.22;',
        'fog+=texture2D(tFog,vUv+vec2(uTexel.x,0.0)).rgb*0.12;',
        'fog+=texture2D(tFog,vUv-vec2(uTexel.x,0.0)).rgb*0.12;',
        'fog+=texture2D(tFog,vUv+vec2(0.0,uTexel.y)).rgb*0.12;',
        'fog+=texture2D(tFog,vUv-vec2(0.0,uTexel.y)).rgb*0.12;',
        'fog+=texture2D(tFog,vUv+uTexel).rgb*0.075;',
        'fog+=texture2D(tFog,vUv-uTexel).rgb*0.075;',
        'fog+=texture2D(tFog,vUv+vec2(uTexel.x,-uTexel.y)).rgb*0.075;',
        'fog+=texture2D(tFog,vUv+vec2(-uTexel.x,uTexel.y)).rgb*0.075;',
        'float depth=texture2D(tDepth,vUv).x;',
        'vec4 viewPos=uInvProjection*vec4(vUv*2.0-1.0,depth*2.0-1.0,1.0);',
        'viewPos/=max(viewPos.w,0.0001);',
        'vec3 worldPos=(uCameraWorldMatrix*vec4(viewPos.xyz,1.0)).xyz;',
        'float heightWeight=exp(-max(worldPos.y+1.2,0.0)*uHeightFalloff);',
        'float distanceWeight=1.0-exp(-length(viewPos.xyz)*uHeightDensity);',
        'float heightFog=clamp(heightWeight*distanceWeight,0.0,0.58);',
        'vec3 color=base.rgb*(1.0-heightFog)+uFogColor*heightFog;',
        'color+=fog;',
        'gl_FragColor=vec4(color,base.a);',
        '}'
      ].join('\n'),
      depthTest: false, depthWrite: false
    });
    this.compositeQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.blurMaterial);
    this.compositeQuad.frustumCulled = false;
    this.compositeScene = new THREE.Scene();
    this.compositeScene.add(this.compositeQuad);
    this.time = 0;
  }

  render(renderer, writeBuffer, readBuffer, deltaTime) {
    this.time += deltaTime || 0.016;
    const depthTexture = readBuffer.depthTexture;
    if (!depthTexture) {
      // Composer targets normally carry depth; fail soft if a renderer omits it.
      this.blurMaterial.uniforms.tDiffuse.value = readBuffer.texture;
    this.blurMaterial.uniforms.tDepth.value = depthTexture;
    this.blurMaterial.uniforms.uCameraWorldMatrix.value.copy(this.camera.matrixWorld);
      renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
      renderer.render(this.compositeScene, this.quadCamera);
      return;
    }
    const uniforms = this.quad.material.uniforms;
    uniforms.tDepth.value = depthTexture;
    uniforms.uInvProjection.value.copy(this.camera.projectionMatrixInverse);
    uniforms.uView.value.copy(this.camera.matrixWorldInverse);
    uniforms.uCameraWorld.value.copy(this.camera.position);
    uniforms.uCameraWorldMatrix.value.copy(this.camera.matrixWorld);
    uniforms.uTime.value = this.time;
    for (let i = 0; i < 2; i++) {
      const light = this.headlights[i];
      light.updateMatrixWorld(true);
      light.target.updateMatrixWorld(true);
      uniforms.uLightPos.value[i].setFromMatrixPosition(light.matrixWorld);
      uniforms.uLightDir.value[i].subVectors(light.target.position, light.position).transformDirection(light.parent.matrixWorld);
      uniforms.uLightColor.value[i].copy(light.color);
    }
    renderer.setRenderTarget(this.fogTarget);
    renderer.clear();
    renderer.render(this.quadScene, this.quadCamera);
    this.blurMaterial.uniforms.tDiffuse.value = readBuffer.texture;
    this.blurMaterial.uniforms.tFog.value = this.fogTarget.texture;
    this.blurMaterial.uniforms.uInvProjection.value.copy(this.camera.projectionMatrixInverse);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    renderer.render(this.compositeScene, this.quadCamera);
  }

  setSize(width, height) {
    const w = Math.max(1, Math.floor(width * 0.5));
    const h = Math.max(1, Math.floor(height * 0.5));
    this.fogTarget.setSize(w, h);
    this.blurMaterial.uniforms.uTexel.value.set(1 / w, 1 / h);
  }
  dispose() {
    this.fogTarget.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
    this.compositeQuad.geometry.dispose();
    this.blurMaterial.dispose();
  }
}


class DepthOfFieldPass {
  constructor(renderer, scene, camera, settings) {
    this.scene = scene; this.camera = camera; this.settings = settings;
    this.needsSwap = true; this.clear = false; this.renderToScreen = false;
    this.focusDistance = 14; this.strength = settings.dofDrivingStrength ?? 0.55;
    const w = innerWidth, h = innerHeight;
    this.depthTarget = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true });
    this.depthTarget.depthTexture = new THREE.DepthTexture(w, h);
    this.depthTarget.depthTexture.format = THREE.DepthFormat;
    this.depthMaterial = new THREE.MeshDepthMaterial();
    this.quadScene = new THREE.Scene();
    this.quadCamera = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: null }, tDepth: { value: this.depthTarget.depthTexture },
        uInvProjection: { value: camera.projectionMatrixInverse },
        uFocus: { value: this.focusDistance }, uStrength: { value: this.strength },
        uMaxBlur: { value: settings.dofMaxBlurPixels ?? 5.0 },
        uTexel: { value: new THREE.Vector2(1 / w, 1 / h) },
        uNearLimit: { value: settings.dofBackgroundStart ?? 2.5 }
      },
      vertexShader: 'varying vec2 vUv;\nvoid main(){vUv=uv;gl_Position=vec4(position,1.0);}',
      fragmentShader: [
        'uniform sampler2D tColor; uniform sampler2D tDepth;',
        'uniform mat4 uInvProjection; uniform float uFocus; uniform float uStrength;',
        'uniform float uMaxBlur; uniform float uNearLimit; uniform vec2 uTexel; varying vec2 vUv;',
        'float linearDepth(vec2 uv){float z=texture2D(tDepth,uv).x;vec4 p=uInvProjection*vec4(uv*2.0-1.0,z*2.0-1.0,1.0);return abs(p.z/max(p.w,0.00001));}',
        'void main(){',
        'vec4 sharp=texture2D(tColor,vUv); float d=linearDepth(vUv);',
        'float blurStart=uFocus+uNearLimit;',
        'float amount=smoothstep(blurStart,blurStart+uFocus*0.8+5.0,d)*uStrength;',
        'float radius=clamp(amount*uMaxBlur,0.0,uMaxBlur);',
        'if(radius<0.15){gl_FragColor=sharp;return;}',
        'vec2 px=uTexel;',
        'vec3 sum=sharp.rgb*0.24; float weight=0.24;',
        'for(int i=0;i<12;i++){',
        'float a=6.2831853*(float(i)/12.0);',
        'vec2 uv=vUv+vec2(cos(a),sin(a))*px*radius;',
        'float sd=linearDepth(uv);',
        'float valid=step(blurStart,sd)*step(abs(sd-d),max(1.0,d*0.035));',
        'float w=valid*(1.0-0.35*float(i%2));',
        'sum+=texture2D(tColor,uv).rgb*w; weight+=w;',
        '}',
        'vec3 blurred=sum/max(weight,0.0001);',
        'gl_FragColor=vec4(mix(sharp.rgb,blurred,clamp(amount,0.0,0.82)),sharp.a);',
        '}'
      ].join('\n'),
      depthTest: false, depthWrite: false
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.material);
    this.quad.frustumCulled=false; this.quadScene.add(this.quad);
  }
  setFocus(distance, strength) { this.focusDistance=Math.max(0.1,distance); this.strength=strength; }
  render(renderer, writeBuffer, readBuffer) {
    const previousTarget=renderer.getRenderTarget();
    const previousOverride=this.scene.overrideMaterial;
    const previousBackground=this.scene.background;
    this.scene.overrideMaterial=this.depthMaterial;
    this.scene.background=null;
    renderer.setRenderTarget(this.depthTarget);
    renderer.clear();
    renderer.render(this.scene,this.camera);
    this.scene.overrideMaterial=previousOverride;
    this.scene.background=previousBackground;
    renderer.setRenderTarget(previousTarget);
    this.material.uniforms.tColor.value=readBuffer.texture;
    this.material.uniforms.uInvProjection.value.copy(this.camera.projectionMatrixInverse);
    this.material.uniforms.uFocus.value=this.focusDistance;
    this.material.uniforms.uStrength.value=this.strength;
    renderer.setRenderTarget(this.renderToScreen?null:writeBuffer);
    renderer.render(this.quadScene,this.quadCamera);
  }
  setSize(w,h){this.depthTarget.setSize(w,h);this.material.uniforms.uTexel.value.set(1/w,1/h);}
  dispose(){this.depthTarget.dispose();this.depthMaterial.dispose();this.quad.geometry.dispose();this.material.dispose();}
}


class CinematicGradePass {
  constructor(settings) {
    this.needsSwap = true; this.clear = false; this.renderToScreen = false;
    this.time = 0;
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        uTime: { value: 0 },
        uSaturation: { value: settings.gradeSaturation ?? 1.15 },
        uContrast: { value: settings.gradeContrast ?? 1.08 },
        uVignette: { value: settings.gradeVignette ?? 0.18 },
        uGrain: { value: settings.gradeGrain ?? 0.012 },
        uShadowTint: { value: new THREE.Color(0.035,0.075,0.13) },
        uHighlightTint: { value: new THREE.Color(0.12,0.055,0.018) }
      },
      vertexShader: 'varying vec2 vUv;\nvoid main(){vUv=uv;gl_Position=vec4(position,1.0);}',
      fragmentShader: [
        'uniform sampler2D tDiffuse;',
        'uniform float uTime; uniform float uSaturation; uniform float uContrast;',
        'uniform float uVignette; uniform float uGrain;',
        'uniform vec3 uShadowTint; uniform vec3 uHighlightTint;',
        'varying vec2 vUv;',
        'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+uTime*17.13)*43758.5453);}',
        'void main(){',
        'vec3 color=texture2D(tDiffuse,vUv).rgb;',
        'float luma=dot(color,vec3(0.2126,0.7152,0.0722));',
        'float shadowMask=1.0-smoothstep(0.08,0.58,luma);',
        'float highlightMask=smoothstep(0.38,0.92,luma);',
        'color+=uShadowTint*shadowMask*0.42;',
        'color+=uHighlightTint*highlightMask*0.48;',
        'float luminance=dot(color,vec3(0.2126,0.7152,0.0722));',
        'color=mix(vec3(luminance),color,uSaturation);',
        'color=(color-vec3(0.18))*uContrast+vec3(0.18);',
        // A gentle toe lift protects dark paint, tyre and chassis detail.
        'color=max(color,vec3(0.012));',
        'vec2 centered=vUv-0.5;',
        'float vignette=1.0-uVignette*smoothstep(0.22,0.78,dot(centered,centered)*1.55);',
        'color*=vignette;',
        'float grain=(hash(gl_FragCoord.xy)-0.5)*uGrain;',
        'color+=vec3(grain);',
        'gl_FragColor=vec4(clamp(color,0.0,1.0),1.0);',
        '}'
      ].join('\n'),
      depthTest: false, depthWrite: false, toneMapped: false
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.material);
    this.quad.frustumCulled=false; this.scene.add(this.quad);
  }
  render(renderer,writeBuffer,readBuffer,deltaTime) {
    this.time += deltaTime || 0.016;
    this.material.uniforms.tDiffuse.value=readBuffer.texture;
    this.material.uniforms.uTime.value=this.time;
    renderer.setRenderTarget(this.renderToScreen?null:writeBuffer);
    renderer.render(this.scene,this.camera);
  }
  setSize() {}
  dispose(){this.quad.geometry.dispose();this.material.dispose();}
}

export function setupPostProcessing(renderer, scene, camera, settings, headlights = []) {
  if (!settings.postProcessing) {
    return { render: () => renderer.render(scene, camera), setSize: () => {}, dispose() {} };
  }
  const width = window.innerWidth, height = window.innerHeight;
  const composer = new EffectComposer(renderer);
  composer.renderTarget1.depthTexture = new THREE.DepthTexture(width, height);
  composer.renderTarget1.depthTexture.format = THREE.DepthFormat;
  composer.renderTarget2.depthTexture = new THREE.DepthTexture(width, height);
  composer.renderTarget2.depthTexture.format = THREE.DepthFormat;
  composer.addPass(new RenderPass(scene, camera));
  if (settings.ambientOcclusion) {
    const sampleKernel = settings.aoSamples >= 32 ? 32 : 16;
    const ssao = new SSAOPass(scene, camera, width, height, sampleKernel);
    ssao.kernelRadius = settings.aoAreaRadius;
    ssao.minDistance = settings.aoMinDistance;
    ssao.maxDistance = settings.aoMaxDistance;
    composer.addPass(ssao);
  }
  const fogPass = new VolumetricFogPass(renderer, camera, headlights, settings);
  const dofPass = new DepthOfFieldPass(renderer, scene, camera, settings);
  composer.addPass(fogPass);
  composer.addPass(dofPass);
  composer.addPass(new OutputPass());
  const gradePass = new CinematicGradePass(settings);
  composer.addPass(gradePass);
  return {
    render: () => composer.render(),
    setSize: (w, h) => { composer.setSize(w, h); dofPass.setSize(w, h); },
    setFocus: (distance, strength) => dofPass.setFocus(distance, strength),
    dispose: () => { fogPass.dispose(); dofPass.dispose(); gradePass.dispose(); composer.dispose(); }
  };
}
