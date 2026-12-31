import * as THREE from 'three';

// Ballistic particle motion is evaluated in the vertex shader; the CPU only
// recycles particle slots and emits them at a speed-dependent rate.
export function createWaterSpray(scene, settings) {
  const count = settings.waterSprayParticleCount ?? 1800;
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const births = new Float32Array(count);
  const lifetimes = new Float32Array(count);
  const sizes = new Float32Array(count);
  const mistFlags = new Float32Array(count);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aVelocity', new THREE.BufferAttribute(velocities, 3));
  geometry.setAttribute('aBirth', new THREE.BufferAttribute(births, 1));
  geometry.setAttribute('aLife', new THREE.BufferAttribute(lifetimes, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aMist', new THREE.BufferAttribute(mistFlags, 1));

  const uniforms = { uTime: { value: 0 }, uPixelRatio: { value: Math.min(devicePixelRatio, 1.75) } };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    vertexShader: 'uniform float uTime;\nuniform float uPixelRatio;\nattribute vec3 aVelocity;\nattribute float aBirth;\nattribute float aLife;\nattribute float aSize;\nattribute float aMist;\nvarying float vAlpha;\nvarying float vMist;\nvoid main(){float age=max(0.0,uTime-aBirth);float progress=clamp(age/max(aLife,0.001),0.0,1.0);vec3 p=position+aVelocity*age+vec3(0.0,-4.9*age*age,0.0);vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;vAlpha=smoothstep(0.0,0.07,age)*(1.0-smoothstep(0.58,1.0,progress));vMist=aMist;gl_PointSize=clamp(aSize*uPixelRatio*(230.0/max(1.0,-mv.z)),1.2,19.0);}',
    fragmentShader: 'varying float vAlpha;\nvarying float vMist;\nvoid main(){vec2 q=gl_PointCoord-0.5;float d=length(q);float drop=1.0-smoothstep(0.30,0.50,d);float mist=(1.0-smoothstep(0.12,0.50,d))*0.42;float alpha=mix(drop,mist,vMist)*vAlpha;if(alpha<0.012)discard;vec3 water=vec3(0.66,0.79,0.88);vec3 tailTint=vec3(1.0,0.22,0.19);vec3 color=mix(water,tailTint,0.34)+(1.0-vMist)*0.18;gl_FragColor=vec4(color,alpha*mix(0.82,0.48,vMist));}'
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 4;
  scene.add(points);

  const wheels = [
    new THREE.Vector3(-1.18, 0.12, -2.15), new THREE.Vector3(1.18, 0.12, -2.15),
    new THREE.Vector3(-1.18, 0.12, 2.15), new THREE.Vector3(1.18, 0.12, 2.15)
  ];
  let cursor = 0, accumulator = 0, elapsed = 0, seed = 81731;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const origin = new THREE.Vector3(), velocity = new THREE.Vector3();

  function spawn(truck, speed) {
    const i = cursor;
    cursor = (cursor + 1) % count;
    truck.updateMatrixWorld(true);
    origin.copy(wheels[Math.floor(rand() * wheels.length)]).applyMatrix4(truck.matrixWorld);
    positions[i * 3] = origin.x + (rand() - 0.5) * 0.22;
    positions[i * 3 + 1] = Math.max(0.035, origin.y + rand() * 0.12);
    positions[i * 3 + 2] = origin.z + (rand() - 0.5) * 0.28;
    velocity.set((rand() - 0.5) * 1.65, 0.65 + rand() * 1.55, 1.2 + rand() * 2.0);
    velocity.applyQuaternion(truck.quaternion);
    const factor = THREE.MathUtils.clamp(speed / 25, 0, 1) * (1.0 + rand() * 1.4);
    velocities[i * 3] = velocity.x * factor;
    velocities[i * 3 + 1] = velocity.y * factor;
    velocities[i * 3 + 2] = velocity.z * factor;
    births[i] = elapsed;
    lifetimes[i] = 0.7 + rand() * 0.5;
    const mist = rand() < 0.34;
    mistFlags[i] = mist ? 1 : 0;
    sizes[i] = mist ? 8 + rand() * 10 : 2.5 + rand() * 3.8;
  }

  function update(dt, speed, truck) {
    elapsed += dt;
    uniforms.uTime.value = elapsed;
    if (speed <= 0.05) accumulator = 0;
    else {
      accumulator += dt * (settings.waterSprayBaseRate ?? 180) * THREE.MathUtils.clamp(speed / settings.maxSpeed, 0, 1);
      let emitted = 0;
      while (accumulator >= 1 && emitted < 40) { spawn(truck, speed); accumulator -= 1; emitted++; }
    }
    for (const name of ['position', 'aVelocity', 'aBirth', 'aLife', 'aSize', 'aMist']) geometry.attributes[name].needsUpdate = true;
  }
  function dispose() { scene.remove(points); geometry.dispose(); material.dispose(); }
  return { update, dispose };
}
