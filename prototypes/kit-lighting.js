// Rig de luz compartilhado — lê STYLE.light (asset-spec.js) em vez de duplicar
// cor/intensidade/tonemapping em cada cena. Extraído em 2026-12-24 (ver docs/ASSETS.md
// e docs/RENDERING.md §6): before, one-building.js e forge-person.js tinham os mesmos
// valores copiados à mão.
//
// Shadow bias/normalBias/radius e o frustum/mapSize da sombra ficam de fora de propósito:
// escalam com o tamanho da cena (diorama inteiro vs. um avatar isolado) e já divergiam
// entre os dois consumidores antes desta mudança — forçar um valor único seria incorreto.

import * as THREE from 'three';
import { STYLE } from './asset-spec.js';

export function applyStyleRenderer(renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = STYLE.light.toneMappingExposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}

// sunPosition/sunTarget e os parâmetros de sombra são por cena (ver nota acima).
export function addStyleLighting(scene, {
  sunPosition, sunTarget, fillPosition,
  shadowMapSize = 2048,
  shadowFrustum = 3,
  shadowTop, shadowBottom, shadowLeft, shadowRight,
  shadowNear = 1, shadowFar = 20,
  shadowBias = -0.0005, shadowNormalBias = 0.02, shadowRadius = 2,
} = {}) {
  const L = STYLE.light;

  const hemi = new THREE.HemisphereLight(L.hemiSky, L.hemiGround, L.hemiIntensity);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(L.sunColor, L.sunIntensity);
  sun.position.copy(sunPosition);
  sun.target.position.copy(sunTarget);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  // Frustum simétrico por padrão; cada lado pode ser sobrescrito (forge-person.js usa
  // bottom=-1 assimétrico porque a sombra só precisa cobrir o chão abaixo do avatar).
  sun.shadow.camera.left = shadowLeft ?? -shadowFrustum;
  sun.shadow.camera.right = shadowRight ?? shadowFrustum;
  sun.shadow.camera.top = shadowTop ?? shadowFrustum;
  sun.shadow.camera.bottom = shadowBottom ?? -shadowFrustum;
  sun.shadow.camera.near = shadowNear; sun.shadow.camera.far = shadowFar;
  sun.shadow.bias = shadowBias;
  sun.shadow.normalBias = shadowNormalBias;
  sun.shadow.radius = shadowRadius;
  scene.add(sun, sun.target);

  const fill = new THREE.DirectionalLight(L.fillColor, L.fillIntensity);
  fill.position.copy(fillPosition);
  scene.add(fill);

  return { hemi, sun, fill };
}
