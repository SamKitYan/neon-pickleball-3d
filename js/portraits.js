// High-Res 3D Studio Portrait Photo-Booth Renderer for our 4 Detailed Custom Cyber Robots (.GLB + Custom 3D Mecha Gear)!
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { enhanceRobotVisuals } from './chassis.js';
import { PLAYSTYLES } from './config.js';
import { PlayerAvatar, loadCharacterModel } from './characters.js';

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

const cacheKey = (c) => [c.id, c.helmetId || c.id, c.armorTint, c.accent, c.pattern || 'plain'].join('-');

export function getPortraitDataUrl(c) {
  return portraitDataUrls.get(cacheKey(c));
}

let studio;
function getStudio() {
  if (!studio) {
    studio = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    studio.toneMapping = THREE.ACESFilmicToneMapping;
    studio.toneMappingExposure = 1.18;
  }
  return studio;
}

// Both the model sheet and the small roster portraits use the in-match suit.
async function renderSuit(c, fullBody, scale = 1) {
  const gltf = await loadCharacterModel(c.modelUrl);
  if (!gltf) return null;
  const avatar = SkeletonUtils.clone(gltf.scene);
  enhanceRobotVisuals(avatar, c);
  const studio = getStudio();
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight(0xfff1df, 3.1);
  const rim = new THREE.DirectionalLight(0xb1e8ff, 3.8);
  const fill = new THREE.DirectionalLight(0xffe7e2, 1.2);
  key.position.set(1.6, 3.4, 2.5);
  rim.position.set(-2, 1.6, -2.6);
  fill.position.set(2, 1, -2);
  scene.add(avatar, new THREE.HemisphereLight(0xffffff, 0xb2b7dc, 1.6), key, rim, fill);

  const bounds = new THREE.Box3().setFromObject(avatar);
  const height = bounds.max.y - bounds.min.y;
  function frame(x, y, z, vertical, center, w, h) {
    const v = vertical / 2,
      u = (v * w) / h;
    const cam = new THREE.OrthographicCamera(-u, u, v, -v, 0.01, 20);
    cam.position.set(x, y + center, z);
    if (y && !z) cam.up.set(0, 0, -1);
    cam.lookAt(0, center, 0);
    studio.setSize(w * scale, h * scale, false);
    studio.render(scene, cam);
    return studio.domElement.toDataURL('image/png');
  }
  try {
    if (fullBody) {
      const mid = (bounds.max.y + bounds.min.y) / 2;
      const front = height * 1.08;
      const topWidth = Math.max(bounds.max.x, -bounds.min.x, bounds.max.z, -bounds.min.z) * 2.18;
      return [
        frame(0, 0, 4, front, mid, 520, 872),
        frame(4, 0, 0, front, mid, 520, 872),
        frame(0, 0, -4, front, mid, 520, 872),
        frame(0, 4, 0, topWidth, mid, 640, 640),
      ];
    }
    const tilt = c.id === 'technique' || c.id === 'defense' ? -1 : 1;
    const size = c.id === 'technique' ? 1.04 : 0.91;
    const url = frame(tilt * 1.3, 0.46, 4, size, bounds.max.y - size * 0.45, 496, 310);
    // Keep the four base portraits plus a bounded set of custom combinations.
    if (portraitDataUrls.size >= 32) {
      const defaults = new Set(PLAYSTYLES.map(cacheKey));
      for (const key of portraitDataUrls.keys()) {
        if (!defaults.has(key)) {
          portraitDataUrls.delete(key);
          break;
        }
      }
    }
    portraitDataUrls.set(cacheKey(c), url);
    return url;
  } finally {
    const materials = new Set();
    avatar.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.geometry.dispose();
      materials.add(obj.material);
    });
    for (const material of materials) material.dispose();
    studio.renderLists.dispose();
  }
}

export const renderModelViews = (c, scale = 1) => renderSuit(c, true, scale);

export async function renderCustomRobotPortrait(c) {
  return getPortraitDataUrl(c) || renderSuit(c, false);
}

export function renderAllRobotPortraits(onReady) {
  renderAllPromise ??= Promise.all(
    PLAYSTYLES.map(async (c) => {
      const url = await renderCustomRobotPortrait(c);
      if (url) onReady(c.id, url);
    }),
  );
  return renderAllPromise;
}

// Share the studio context with the portrait renderer. Render only while this
// tab is visible and dispose avatar-owned buffers on close or tab change.
export function createMotionStage(c, frame, actions, labels, errorText) {
  const player = new PlayerAvatar(c, 'red', 1, false, '');
  player.z = 0;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1.65, 1.65, 1.65, -1.65, 0.01, 20);
  camera.position.set(0, 1.75, 6);
  camera.lookAt(0, 1.34, 0);
  scene.add(player.group, new THREE.HemisphereLight(0xffffff, 0xa4b7cc, 2.2));
  const light = new THREE.DirectionalLight(0xffffff, 2.6);
  light.position.set(-2, 3, 2);
  scene.add(light);
  const studio = getStudio();
  const canvas = studio.domElement;
  let stopped = false,
    raf,
    yaw = 0.48,
    drag = null;
  let last,
    time = 0,
    action = 'idle',
    age = 0;
  const play = (name) => {
    action = name;
    age = 0;
    player.resetPose();
    if (name === 'swing') player.triggerSwing();
    if (name === 'win' || name === 'loss') player.triggerReaction(name === 'win');
    if (name === 'skill') {
      player.activateArmor(1.65);
      if (c.skill.id !== 'volt_zone') player.triggerSwing('fever');
    }
    for (const b of actions.children) b.setAttribute('aria-pressed', String(b.dataset.preview === name));
  };
  actions.replaceChildren(
    ...['idle', 'swing', 'win', 'loss', 'skill'].map((name, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill-btn';
      btn.textContent = labels[i];
      btn.dataset.preview = name;
      btn.onclick = () => play(name);
      return btn;
    }),
  );
  play('idle');
  frame.textContent = '3D …';
  const tick = (now) => {
    if (stopped) return;
    const dt = Math.min(0.06, (now - (last ?? now)) / 1000);
    last = now;
    const step = dt * (action === 'swing' || action === 'skill' ? 0.55 : 1);
    time += step;
    age += step;
    if (
      (action === 'swing' && age > 0.82) ||
      (action === 'skill' && age > 2.25) ||
      ((action === 'win' || action === 'loss') && age > 1.98)
    )
      play(action);
    player.updateVisuals(step, time, false);
    player.group.rotation.y = yaw;
    // Make room for the paddle on the high backswing.
    camera.zoom = action === 'skill' ? 0.82 : 1;
    camera.updateProjectionMatrix();
    if (canvas.width !== 768 || canvas.height !== 768) studio.setSize(768, 768, false);
    studio.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  player.ready.then(() => {
    if (stopped) return;
    if (!player.bones) {
      frame.textContent = errorText;
      return;
    }
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, yaw };
    };
    canvas.onpointermove = (e) => {
      if (drag) yaw = drag.yaw + (e.clientX - drag.x) * 0.015;
    };
    canvas.onlostpointercapture = () => {
      drag = null;
    };
    frame.replaceChildren(canvas);
    raf = requestAnimationFrame(tick);
  });
  return {
    dispose() {
      stopped = true;
      cancelAnimationFrame(raf);
      canvas.onpointerdown = canvas.onpointermove = canvas.onlostpointercapture = null;
      frame.replaceChildren();
      actions.replaceChildren();
      player.dispose();
      studio.renderLists.dispose();
    },
  };
}
