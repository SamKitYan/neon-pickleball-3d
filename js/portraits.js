// High-Res 3D Studio Portrait Photo-Booth Renderer for our 4 Detailed Custom Cyber Robots (.GLB + Custom 3D Mecha Gear)!
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PLAYSTYLES } from './config.js';
import { loadCharacterModel, enhanceRobotVisuals } from './characters.js';

const portraitDataUrls = new Map();
let renderAllPromise = null;

// Fast sleek holographic silhouette placeholder shown only for ~150ms while the 3D .GLB studio snap renders
export function getPortraitFallbackSVG(styleId) {
  const palette = {
    power: { a: '#ff4d2e', b: '#fbbf24' },
    technique: { a: '#d946ef', b: '#00f5ff' },
    allround: { a: '#facc15', b: '#38bdf8' },
    defense: { a: '#38bdf8', b: '#a5f3fc' },
  }[styleId] || { a: '#38bdf8', b: '#a5f3fc' };

  return `
    <svg viewBox="0 0 210 130" class="portrait-svg" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="fb_${styleId}" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stop-color="${palette.a}" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#050914" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="210" height="130" fill="url(#fb_${styleId})"/>
      <circle cx="105" cy="52" r="22" fill="none" stroke="${palette.b}" stroke-width="2" stroke-opacity="0.55"/>
      <rect x="88" y="47" width="34" height="8" rx="4" fill="${palette.a}" fill-opacity="0.8"/>
      <path d="M62 126 Q105 78 148 126" fill="none" stroke="${palette.a}" stroke-width="2.5" stroke-opacity="0.5"/>
    </svg>
  `;
}

export function getPortraitDataUrl(styleId) {
  return portraitDataUrls.get(styleId) || null;
}

// One-shot High-Res 640x400 Offscreen Three.js 3D Studio Photo-Booth capturing every custom visor, crest, pauldron & wing!
export function renderAllRobotPortraits(onEachReady) {
  if (renderAllPromise) {
    renderAllPromise.then(() => {
      for (const ch of PLAYSTYLES) {
        const url = portraitDataUrls.get(ch.id);
        if (url && onEachReady) onEachReady(ch.id, url);
      }
    });
    return renderAllPromise;
  }

  renderAllPromise = (async () => {
    const gltfMap = new Map();
    const uniqueUrls = [...new Set(PLAYSTYLES.map((c) => c.modelUrl))];
    await Promise.all(
      uniqueUrls.map(async (u) => {
        const g = await loadCharacterModel(u);
        if (g) gltfMap.set(u, g);
      })
    );

    const W = 640;
    const H = 400;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(W, H, false);
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(31, W / H, 0.1, 20);

    // Per-robot heroic studio framing with generous headroom for commander horns / V-crest / holo ear-fins / cryo crown!
    const shots = {
      power: { camX: 0.36, camY: 1.50, camZ: 1.84, lookY: 1.44, rotY: -0.22, poseT: 0.25, rimPos: [-1.8, 2.3, -1.2] },
      technique: { camX: -0.36, camY: 1.48, camZ: 1.80, lookY: 1.42, rotY: 0.24, poseT: 0.75, rimPos: [1.8, 2.2, -1.2] },
      allround: { camX: 0.38, camY: 1.49, camZ: 1.82, lookY: 1.43, rotY: -0.24, poseT: 1.25, rimPos: [-1.9, 2.2, -1.1] },
      defense: { camX: -0.34, camY: 1.50, camZ: 1.80, lookY: 1.43, rotY: 0.20, poseT: 1.65, rimPos: [1.8, 2.3, -1.2] },
    };

    for (const c of PLAYSTYLES) {
      const gltf = gltfMap.get(c.modelUrl);
      if (!gltf) continue;

      const scene = new THREE.Scene();
      scene.environment = envTex;

      // Dramatic 3-Point Cyber Studio Lighting showcasing multi-tone gunmetal + metallic armor plates + glowing optics!
      const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.85);
      const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
      keyLight.position.set(1.8, 2.8, 2.6);

      const shot = shots[c.id] || shots.power;
      const rimLight = new THREE.DirectionalLight(c.accent, 5.8);
      rimLight.position.set(...shot.rimPos);

      const kickLight = new THREE.DirectionalLight(0x38bdf8, 1.9);
      kickLight.position.set(-shot.rimPos[0], 1.3, 1.8);

      scene.add(hemi, keyLight, rimLight, kickLight);

      const clone = SkeletonUtils.clone(gltf.scene);
      const scale = c.modelScale || 1.05;
      clone.scale.setScalar(scale);
      clone.rotation.y = shot.rotY;

      // Apply the EXACT SAME multi-tone mecha hardware, visors, head crests, pauldrons, wings & reactors as in-game!
      enhanceRobotVisuals(clone, c);

      if (gltf.animations && gltf.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(clone);
        const clip = gltf.animations.find((a) => a.name === 'idle-a') || gltf.animations[0];
        const act = mixer.clipAction(clip);
        act.play();
        mixer.update(shot.poseT);
      }

      scene.add(clone);
      camera.position.set(shot.camX, shot.camY * scale, shot.camZ);
      camera.lookAt(0, shot.lookY * scale, 0);

      renderer.clear();
      renderer.render(scene, camera);

      const dataUrl = renderer.domElement.toDataURL('image/png');
      portraitDataUrls.set(c.id, dataUrl);
      if (onEachReady) onEachReady(c.id, dataUrl);

      // Clean up temporary geometries/materials inside this offscreen scene
      clone.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }

    envTex.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  })();

  return renderAllPromise;
}

// Fast live re-render for a single customized robot portrait when user picks a custom Armor Paint Color on Page 1!
export async function renderCustomRobotPortrait(charConfig) {
  const gltf = await loadCharacterModel(charConfig.modelUrl);
  if (!gltf) return null;

  const W = 640;
  const H = 400;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const shots = {
    power: { camX: 0.36, camY: 1.50, camZ: 1.84, lookY: 1.44, rotY: -0.22, poseT: 0.25, rimPos: [-1.8, 2.3, -1.2] },
    technique: { camX: -0.36, camY: 1.48, camZ: 1.80, lookY: 1.42, rotY: 0.24, poseT: 0.75, rimPos: [1.8, 2.2, -1.2] },
    allround: { camX: 0.38, camY: 1.49, camZ: 1.82, lookY: 1.43, rotY: -0.24, poseT: 1.25, rimPos: [-1.9, 2.2, -1.1] },
    defense: { camX: -0.34, camY: 1.50, camZ: 1.80, lookY: 1.43, rotY: 0.20, poseT: 1.65, rimPos: [1.8, 2.3, -1.2] },
  };
  const shot = shots[charConfig.id] || shots.power;

  const scene = new THREE.Scene();
  scene.environment = envTex;
  const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.85);
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
  keyLight.position.set(1.8, 2.8, 2.6);
  const rimLight = new THREE.DirectionalLight(charConfig.accent, 5.8);
  rimLight.position.set(...shot.rimPos);
  const kickLight = new THREE.DirectionalLight(0x38bdf8, 1.9);
  kickLight.position.set(-shot.rimPos[0], 1.3, 1.8);
  scene.add(hemi, keyLight, rimLight, kickLight);

  const clone = SkeletonUtils.clone(gltf.scene);
  const scale = charConfig.modelScale || 1.05;
  clone.scale.setScalar(scale);
  clone.rotation.y = shot.rotY;
  enhanceRobotVisuals(clone, charConfig);

  if (gltf.animations && gltf.animations.length > 0) {
    const mixer = new THREE.AnimationMixer(clone);
    const clip = gltf.animations.find((a) => a.name === 'idle-a') || gltf.animations[0];
    mixer.clipAction(clip).play();
    mixer.update(shot.poseT);
  }

  scene.add(clone);
  const camera = new THREE.PerspectiveCamera(31, W / H, 0.1, 20);
  camera.position.set(shot.camX, shot.camY * scale, shot.camZ);
  camera.lookAt(0, shot.lookY * scale, 0);

  renderer.clear();
  renderer.render(scene, camera);
  const dataUrl = renderer.domElement.toDataURL('image/png');
  portraitDataUrls.set(charConfig.id, dataUrl);

  clone.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
  envTex.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  return dataUrl;
}
