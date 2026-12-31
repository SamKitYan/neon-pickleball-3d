// 4 Distinct Cyber Robots (.GLB Rigged) + 100% Authentic Contoured Pro Pickleball Paddle with Neon Edge Guard!
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { PLAYSTYLES } from './config.js';

function lerpAngle(current, target, t) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

const gltfLoader = new GLTFLoader();
const modelCache = new Map();
const sharedGeometry = new WeakSet();
const loadingPromises = new Map();

export function preloadAllCharacters() {
  const uniqueUrls = [...new Set(PLAYSTYLES.map((c) => c.modelUrl))];
  for (const url of uniqueUrls) {
    loadCharacterModel(url);
  }
}

export function loadCharacterModel(url) {
  if (modelCache.has(url)) return Promise.resolve(modelCache.get(url));
  if (loadingPromises.has(url)) return loadingPromises.get(url);

  const p = gltfLoader
    .loadAsync(url)
    .then((gltf) => {
      gltf.scene.traverse((obj) => {
        if (obj.isMesh) {
          sharedGeometry.add(obj.geometry);
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      modelCache.set(url, gltf);
      return gltf;
    })
    .catch((err) => {
      console.error('Failed to load GLB model:', url, err);
      return null;
    });

  loadingPromises.set(url, p);
  return p;
}

// Realistic T700 Raw Carbon-Fiber Pro Pickleball Paddle Face Texture
const paddleTexCache = new Map();
function getProPaddleTexture(paddleShape, primaryHex, accentHex) {
  const key = `${paddleShape}_${primaryHex}_${accentHex}`;
  if (paddleTexCache.has(key)) return paddleTexCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  // Authentic matte raw carbon fiber face
  ctx.fillStyle = '#14171f';
  ctx.fillRect(0, 0, 256, 384);

  // Fine diagonal T700 carbon-fiber weave
  ctx.fillStyle = 'rgba(255,255,255,0.055)';
  for (let y = 0; y < 384; y += 6) {
    for (let x = (y % 12 === 0 ? 0 : 3); x < 256; x += 6) {
      ctx.fillRect(x, y, 3, 3);
    }
  }

  const pCol = '#' + primaryHex.toString(16).padStart(6, '0');
  const aCol = '#' + accentHex.toString(16).padStart(6, '0');

  // Authentic Pro Paddle Graphics (inspired by JOOLA / Selkirk / CRBN)
  // Crisp inner perimeter accent frame
  ctx.strokeStyle = aCol;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(18, 22, 220, 320, 56);
  ctx.stroke();

  // Dynamic diagonal pro swoosh across lower third
  ctx.fillStyle = pCol;
  ctx.beginPath();
  ctx.moveTo(0, 278);
  ctx.lineTo(256, 205);
  ctx.lineTo(256, 245);
  ctx.lineTo(0, 318);
  ctx.closePath();
  ctx.fill();

  // Center sweet-spot geometric target emblem
  ctx.strokeStyle = aCol;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 148, 38, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = '900 24px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  const tag = paddleShape === 'elongated' ? 'TITAN' : paddleShape === 'teardrop' ? 'SPIN' : paddleShape === 'control' ? 'ZERO' : 'PRO';
  ctx.fillText(tag, 128, 148);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  paddleTexCache.set(key, tex);
  return tex;
}

// 100% AUTHENTIC REAL-WORLD PICKLEBALL PADDLE GEOMETRY!
// Continuous curved face + smooth tapered shoulders into V-throat + glowing neon TPU edge guard + realistic wrapped grip handle!
function buildRealPickleballPaddle(c) {
  const paddleGroup = new THREE.Group();
  const shape = c.paddleShape || 'widebody';

  // True Pickleball proportions (~1.3x visual scale for crystal-clear 3rd-person readability):
  // Face width ~0.27-0.31m, face height ~0.34-0.39m, grip handle ~0.20m -> total ~0.58m!
  const halfW = shape === 'elongated' ? 0.132 : shape === 'teardrop' ? 0.142 : shape === 'control' ? 0.140 : 0.152;
  const faceH = shape === 'elongated' ? 0.39 : shape === 'teardrop' ? 0.36 : shape === 'control' ? 0.37 : 0.34;
  const topR = shape === 'teardrop' ? 0.115 : 0.075;
  const throatW = 0.036;
  const throatY = 0.19; // Top of handle where shoulders smoothly taper in!
  const shoulderY = throatY + 0.068;
  const topY = throatY + faceH;

  // ONE continuous smooth authentic Pickleball paddle silhouette (top arch -> sides -> tapered shoulders -> throat!)
  const paddleShape = new THREE.Shape();
  paddleShape.moveTo(-throatW, throatY);
  // Left smooth curved tapered shoulder out to full width
  paddleShape.bezierCurveTo(-throatW * 1.1, throatY + 0.025, -halfW, shoulderY - 0.02, -halfW, shoulderY + 0.035);
  // Left straight edge up to rounded top corner
  paddleShape.lineTo(-halfW, topY - topR);
  // Smooth rounded top-left corner
  paddleShape.quadraticCurveTo(-halfW, topY, -halfW + topR, topY);
  // Gently crowned top arch (real modern pickleball paddles have a subtle aero crown!)
  paddleShape.quadraticCurveTo(0, topY + 0.022, halfW - topR, topY);
  // Smooth rounded top-right corner
  paddleShape.quadraticCurveTo(halfW, topY, halfW, topY - topR);
  // Right edge down to tapered shoulder
  paddleShape.lineTo(halfW, shoulderY + 0.035);
  // Right smooth curved tapered shoulder back to throat
  paddleShape.bezierCurveTo(halfW, shoulderY - 0.02, throatW * 1.1, throatY + 0.025, throatW, throatY);
  paddleShape.closePath();

  // 16mm Honeycomb Core + Glowing NEON TPU Edge Guard Rim!
  const coreGeo = new THREE.ExtrudeGeometry(paddleShape, {
    depth: 0.020,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.008,
    bevelSegments: 4,
  });
  // Center along Z thickness only (keep Y aligned so handle starts at y = 0 in the hand!)
  coreGeo.translate(0, 0, -0.010);

  const paddleAccent = c.paddleAccentHex ?? c.accent;
  const paddlePrimary = c.paddlePrimaryHex ?? c.color;
  const neonEdgeMat = new THREE.MeshStandardMaterial({
    color: paddleAccent,
    emissive: paddleAccent,
    emissiveIntensity: 1.55,
    roughness: 0.25,
    metalness: 0.3,
  });
  const coreMesh = new THREE.Mesh(coreGeo, neonEdgeMat);
  coreMesh.castShadow = true;
  paddleGroup.add(coreMesh);

  // Raw Carbon-Fiber Striking Faces (slightly inset front & back so the glowing neon edge guard frames it!)
  const faceGeo = new THREE.ShapeGeometry(paddleShape, 20);
  const uv = faceGeo.attributes.uv;
  const pos = faceGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    uv.setXY(i, (px + halfW) / (halfW * 2), (py - throatY) / faceH);
  }
  const faceTex = getProPaddleTexture(shape, paddlePrimary, paddleAccent);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.42,
    metalness: 0.18,
  });

  const frontFace = new THREE.Mesh(faceGeo, faceMat);
  frontFace.scale.set(0.955, 0.965, 1);
  frontFace.position.set(0, 0.012, 0.0168);

  const backFace = new THREE.Mesh(faceGeo, faceMat);
  backFace.scale.set(0.955, 0.965, 1);
  backFace.position.set(0, 0.012, -0.0168);
  backFace.rotation.y = Math.PI;
  paddleGroup.add(frontFace, backFace);

  // Authentic Contoured Octagonal Cushion Grip Handle (extends from y = -0.04 to y = throatY + 0.01)
  const handleLen = throatY + 0.05;
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.82, metalness: 0.05 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, handleLen, 8), handleMat);
  handle.scale.set(1.12, 1, 0.86); // Real ergonomic oval-octagonal pickleball grip!
  handle.position.y = handleLen / 2 - 0.04;
  paddleGroup.add(handle);

  // Crisp Perforated White/Grey Overgrip Spiral Wrap Ridges
  const gripWrapMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
  for (let i = 0; i < 6; i++) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0042, 6, 12), gripWrapMat);
    band.scale.set(1.1, 0.88, 1);
    band.rotation.x = Math.PI / 2 + 0.22;
    band.position.y = -0.01 + i * 0.032;
    paddleGroup.add(band);
  }

  // Glowing Neon Silicone Grip Collar Ring at Top of Handle + Hexagonal Butt Cap!
  const gripCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.027, 0.022, 12),
    neonEdgeMat
  );
  gripCollar.scale.set(1.15, 1, 0.88);
  gripCollar.position.y = throatY - 0.005;

  const buttCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.030, 0.033, 0.025, 8),
    new THREE.MeshStandardMaterial({ color: paddlePrimary, roughness: 0.35, metalness: 0.4 })
  );
  buttCap.scale.set(1.12, 1, 0.86);
  buttCap.position.y = -0.05;
  paddleGroup.add(gripCollar, buttCap);
  paddleGroup.userData.neonEdgeMat = neonEdgeMat;
  paddleGroup.userData.baseAccentHex = paddleAccent;

  return paddleGroup;
}

// --- SLEEK MINIMALIST HIGH-CRAFT 3D CYBER-MECHA DETAILING (ZERO HEAD CROWNS / CLEAN PRECISION HARDWARE!) ---
// Shared by BOTH live in-game 3D robots AND Page 1 3D Studio Portraits so detail matches 100%!
export function enhanceRobotVisuals(clone, c) {
  const scale = c.modelScale || 1.05;
  const inv = 1 / scale;
  const bones = {};

  // 1. Refined metallic PBR finish preserving natural sculpted .GLB contours & dark panel crevices
  clone.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (obj.material) {
        const mat = obj.material.clone();
        if (c.armorTint) mat.color.setHex(c.armorTint);
        if (c.emissiveHex) {
          mat.emissive = new THREE.Color(c.emissiveHex);
          mat.emissiveIntensity = Math.min(0.06, (c.emissiveIntensity ?? 0.12) * 0.35);
        }
        if (typeof mat.metalness === 'number') {
          mat.metalness = Math.min(0.86, (mat.metalness || 0.35) + (c.metalnessAdd || 0.18));
        }
        if (typeof mat.roughness === 'number') {
          mat.roughness = Math.max(0.20, Math.min(0.42, mat.roughness * 0.82));
        }
        mat.envMapIntensity = 1.62;
        obj.material = mat;
      }
    }
    if (obj.isBone) {
      bones[obj.name] = obj;
    }
  });

  // Refined precision aerospace materials (dark satin gunmetal, brushed titanium, crisp neon accents)
  const gunmetalMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.88, roughness: 0.24, envMapIntensity: 1.55 });
  const darkCarbonMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.62, roughness: 0.38 });
  const titaniumMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, metalness: 0.92, roughness: 0.18, envMapIntensity: 1.65 });
  const coreGlowMat = new THREE.MeshBasicMaterial({ color: c.accent });
  const visorCyanMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff });
  const visorAccentMat = new THREE.MeshBasicMaterial({ color: c.accent });

  const headBone = bones.Head;
  const chestBone = bones.Chest || bones.Spine;
  const lUpper = bones.LeftUpperArm;
  const rUpper = bones.RightUpperArm;
  const lLower = bones.LeftLowerArm;
  const rLower = bones.RightLowerArm;

  // 2. FLUSH MACHINED CHEST & BACK ENERGY CORE (Sleek, low-profile aerospace ring bezel!)
  if (chestBone) {
    const harness = new THREE.Group();
    harness.scale.setScalar(inv);

    // Slim flush front core ring bezel
    const frontBezel = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.015, 10, 24), gunmetalMat);
    frontBezel.position.set(0, 0.088, 0.162);
    const frontCoreRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.009, 8, 24), coreGlowMat);
    frontCoreRing.position.set(0, 0.088, 0.171);
    const frontCoreDot = new THREE.Mesh(new THREE.CircleGeometry(0.024, 16), coreGlowMat);
    frontCoreDot.position.set(0, 0.088, 0.172);

    // Subtle dark satin collar contour accent
    const collarArc = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.014, 8, 24, Math.PI * 1.1), darkCarbonMat);
    collarArc.rotation.x = Math.PI / 2 + 0.15;
    collarArc.rotation.z = -Math.PI * 0.05;
    collarArc.position.set(0, 0.205, 0.01);

    // Slim flush back reactor bezel
    const backBezel = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.016, 10, 24), gunmetalMat);
    backBezel.position.set(0, 0.09, -0.158);
    const backCoreRing = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.010, 8, 24), coreGlowMat);
    backCoreRing.position.set(0, 0.09, -0.168);

    harness.add(frontBezel, frontCoreRing, frontCoreDot, collarArc, backBezel, backCoreRing);
    chestBone.add(harness);
  }

  // 3. MINIMALIST CYBER WRIST CUFFS (Flush dark metallic band + razor-thin LED ring)
  for (const armBone of [lLower, rLower]) {
    if (!armBone) continue;
    const cuff = new THREE.Group();
    cuff.scale.setScalar(inv);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.085, 12), gunmetalMat);
    band.position.set(0, -0.12, 0);
    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.0065, 6, 18), coreGlowMat);
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.set(0, -0.09, 0);
    cuff.add(band, ledRing);
    armBone.add(cuff);
  }

  // 4. CLEAN, HEAD-CROWN-FREE PRECISION DETAILS PER ROBOT (Flush Visor Optics + Sleek Shoulder & Back Trim!)
  if (headBone) {
    const hGrp = new THREE.Group();
    hGrp.scale.setScalar(inv);
    // Subtle flush circular metallic temple audio-sensor caps (clean Daft Punk / Genji industrial detail!)
    [-1, 1].forEach((s) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.016, 12), gunmetalMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(s * 0.106, 0.085, 0.002);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.004, 6, 14), c.id === 'technique' || c.id === 'defense' ? visorCyanMat : visorAccentMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(s * 0.115, 0.085, 0.002);
      hGrp.add(cap, ring);
    });

    if (c.id === 'technique') {
      // PHANTOM-X: Razor-clean split dual neon optical eyes flush inside dark glass visor
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.014, 0.012), visorAccentMat);
      eyeL.position.set(-0.042, 0.104, 0.130);
      eyeL.rotation.z = -0.10;
      const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.014, 0.012), visorCyanMat);
      eyeR.position.set(0.042, 0.104, 0.130);
      eyeR.rotation.z = 0.10;
      hGrp.add(eyeL, eyeR);
    } else if (c.id === 'defense') {
      // ZERO-ICE: Crisp glowing horizontal frost-cyan optical bar + tiny white core lens inside dark visor
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.015, 0.012), visorCyanMat);
      bar.position.set(0, 0.105, 0.132);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.012, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      lens.position.set(0, 0.105, 0.139);
      hGrp.add(bar, lens);
    } else if (c.id === 'power') {
      // TITAN-01: Ultra-clean flush glowing visor slit (zero bulky brow box or horns!)
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.014, 0.016), visorAccentMat);
      slit.position.set(0, 0.084, 0.120);
      hGrp.add(slit);
    } else {
      // NOVA-7: Sleek flush electric-cyan speed visor slit (zero V-crest!)
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.014, 0.016), visorCyanMat);
      slit.position.set(0, 0.084, 0.120);
      hGrp.add(slit);
    }
    headBone.add(hGrp);
  }

  // Sleek Low-Profile Chamfered Shoulder Contour Trim (replaces chunky boxes!)
  for (const [uArm, s] of [[lUpper, 1], [rUpper, -1]]) {
    if (!uArm) continue;
    const pGrp = new THREE.Group();
    pGrp.scale.setScalar(inv);
    const padMat = c.id === 'defense' ? titaniumMat : gunmetalMat;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.036, 0.135), padMat);
    cap.position.set(s * 0.042, 0.056, 0);
    cap.rotation.z = -s * 0.28;
    const accentLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.130, 0.010, 0.022),
      c.id === 'allround' || c.id === 'defense' ? visorCyanMat : visorAccentMat
    );
    accentLine.position.set(s * 0.048, 0.074, 0.042);
    accentLine.rotation.z = -s * 0.28;
    pGrp.add(cap, accentLine);
    uArm.add(pGrp);
  }

  // Minimalist Precision Back Accents (distinct silhouettes without clutter!)
  if (chestBone) {
    const backGrp = new THREE.Group();
    backGrp.scale.setScalar(inv);

    if (c.id === 'power') {
      // Compact flush twin dark-titanium micro-thruster nozzles
      [-0.105, 0.105].forEach((sx) => {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.044, 0.15, 10), gunmetalMat);
        pod.position.set(sx, 0.11, -0.175);
        pod.rotation.x = 0.18;
        const glow = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 6, 14), visorAccentMat);
        glow.rotation.x = Math.PI / 2 + 0.18;
        glow.position.set(sx, 0.038, -0.192);
        backGrp.add(pod, glow);
      });
    } else if (c.id === 'technique') {
      // 2 razor-thin minimalist translucent holo blade accents cleanly tucked behind shoulders
      const holoMat = new THREE.MeshBasicMaterial({
        color: c.accent,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      [-1, 1].forEach((s) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.048, 0.010), holoMat);
        fin.position.set(s * 0.20, 0.17, -0.185);
        fin.rotation.set(0.10, -s * 0.32, s * 0.36);
        backGrp.add(fin);
      });
    } else if (c.id === 'allround') {
      // Twin slim angled linear cyan speed-LED spine strips
      [-0.085, 0.085].forEach((sx) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.20, 0.045), gunmetalMat);
        bar.position.set(sx, 0.14, -0.18);
        bar.rotation.set(-0.22, 0, sx > 0 ? -0.16 : 0.16);
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.17, 0.012), visorCyanMat);
        led.position.set(sx, 0.14, -0.205);
        led.rotation.set(-0.22, 0, sx > 0 ? -0.16 : 0.16);
        backGrp.add(bar, led);
      });
    } else {
      // Flush brushed-titanium precision cryo ring core on back
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 10, 24), titaniumMat);
      ring.position.set(0, 0.09, -0.172);
      backGrp.add(ring);
    }

    chestBone.add(backGrp);
  }

  return {
    bones,
    rightHandBone: bones.RightHand || Object.values(bones).find((b) => b.name.toLowerCase().includes('righthand')),
    coreGlowMat,
  };
}

let cachedSlashTex = null;
function getSlashGradientTexture() {
  if (cachedSlashTex) return cachedSlashTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  // Smooth leading-edge energy gradient: hot crisp tip -> glowing mid-blade -> wispy faded tail
  const gradX = ctx.createLinearGradient(0, 0, 256, 0);
  gradX.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  gradX.addColorStop(0.28, 'rgba(255,255,255,0.35)');
  gradX.addColorStop(0.76, 'rgba(255,255,255,0.95)');
  gradX.addColorStop(0.95, 'rgba(255,255,255,1.0)');
  gradX.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = gradX;
  ctx.fillRect(0, 0, 256, 64);

  // Radial soft-edge mask (sharp outer blade edge, soft inner fade)
  ctx.globalCompositeOperation = 'destination-in';
  const gradY = ctx.createLinearGradient(0, 0, 0, 64);
  gradY.addColorStop(0.0, 'rgba(0,0,0,0.0)');
  gradY.addColorStop(0.32, 'rgba(0,0,0,0.65)');
  gradY.addColorStop(0.84, 'rgba(0,0,0,1.0)');
  gradY.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = gradY;
  ctx.fillRect(0, 0, 256, 64);

  cachedSlashTex = new THREE.CanvasTexture(canvas);
  return cachedSlashTex;
}

// 28-segment Tapered 3D Curved Energy Slash Blade (head sharp, belly wide, tail slender!)
function createCurvedSlashGeometry(innerR = 0.48, outerR = 1.32, arcSpan = 2.45, segs = 28) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array((segs + 1) * 2 * 3);
  const uvs = new Float32Array((segs + 1) * 2 * 2);
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ang = -arcSpan * 0.45 + u * arcSpan;
    // Tapered profile: slender tail -> fat kinetic belly -> razor tip
    const widthProfile = Math.sin(Math.pow(u, 0.72) * Math.PI);
    const midR = (innerR + outerR) * 0.5;
    const halfSpan = (outerR - innerR) * 0.5 * (0.14 + 0.86 * widthProfile);
    const rIn = midR - halfSpan;
    const rOut = midR + halfSpan;
    // Subtle 3D ribbon camber along Y so the arc feels sculptural in 3D space!
    const camberY = Math.sin(u * Math.PI) * 0.14;

    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);

    const idx = i * 6;
    positions[idx] = cosA * rIn;
    positions[idx + 1] = camberY * 0.4;
    positions[idx + 2] = sinA * rIn;

    positions[idx + 3] = cosA * rOut;
    positions[idx + 4] = camberY;
    positions[idx + 5] = sinA * rOut;

    const uvIdx = i * 4;
    uvs[uvIdx] = u;
    uvs[uvIdx + 1] = 0;
    uvs[uvIdx + 2] = u;
    uvs[uvIdx + 3] = 1;

    if (i < segs) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export class PlayerAvatar {
  constructor(charConfig, team, slotId, isHuman, label) {
    this.charConfig = charConfig;
    this.team = team;
    this.slotId = slotId;
    this.isHuman = isHuman;
    this.label = label;
    this.courtSide = slotId < 2 ? 'right' : 'left';

    this.x = 0;
    this.z = team === 'blue' ? 5.2 : -5.2;
    this.vx = 0;
    this.vz = 0;
    this.facing = team === 'blue' ? Math.PI : 0;

    this.fever = 0;
    this.charging = false;
    this.chargeTime = 0;
    this.swingTimer = 0;
    this.swingDuration = 0.28;
    this.swingType = 'forehand';
    this.swingCooldown = 0;
    this.activeSwing = null;
    this.splitStepTimer = 0;
    this.volleyMomentumTimer = 0;
    this.lungeAnimTimer = 0;
    this.lungeDirX = 0;
    this.dashTimer = 0;
    this.dashVx = 0;
    this.dashVz = 0;
    this.stunTimer = 0;
    this.slowTimer = 0;
    this.overdriveTimer = 0;
    this.inKitchen = false;

    this.mixer = null;
    this.actions = {};
    this.activeBaseAction = null;
    this.oneShotTimer = 0;
    this.modelRoot = null;
    this.paddleGroup = null;

    this.group = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.group.add(this.bodyGroup);

    this._buildEffectsAndRings();
    this._mountRobotGLB();
  }

  _buildEffectsAndRings() {
    const c = this.charConfig;

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.54, 24),
      new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.45 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.015;
    this.group.add(shadow);

    const ringColor = this.isHuman ? 0x00f5ff : this.team === 'blue' ? 0x4ade80 : 0xff2e63;
    this.floorRingMat = new THREE.MeshBasicMaterial({
      color: ringColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    this.floorRing = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.56, 32), this.floorRingMat);
    this.floorRing.rotation.x = -Math.PI / 2;
    this.floorRing.position.y = 0.026;
    this.group.add(this.floorRing);

    this.chargeRingMat = new THREE.MeshBasicMaterial({
      color: 0xffe600,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });
    this.chargeRing = new THREE.Mesh(new THREE.RingGeometry(0.60, 0.78, 32), this.chargeRingMat);
    this.chargeRing.rotation.x = -Math.PI / 2;
    this.chargeRing.position.y = 0.032;
    this.chargeRing.visible = false;
    this.group.add(this.chargeRing);

    // --- SLEEK NON-OBSTRUCTIVE FEVER READY INDICATOR (NO CYLINDER LIGHT PILLAR!) ---
    // Twin counter-rotating cyber hex floor rings + 3 small orbiting plasma energy motes!
    this.feverAura = new THREE.Group();
    this.feverAura.visible = false;

    this.feverHexOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.72, 6),
      new THREE.MeshBasicMaterial({
        color: c.skill.hex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.feverHexOuter.rotation.x = -Math.PI / 2;
    this.feverHexOuter.position.y = 0.036;

    this.feverHexInner = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 0.82, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.feverHexInner.rotation.x = -Math.PI / 2;
    this.feverHexInner.position.y = 0.038;

    this.feverOrbs = [];
    const orbGeo = new THREE.SphereGeometry(0.052, 8, 8);
    const orbMat = new THREE.MeshBasicMaterial({ color: c.skill.hex });
    const orbHaloGeo = new THREE.SphereGeometry(0.095, 8, 8);
    const orbHaloMat = new THREE.MeshBasicMaterial({
      color: c.skill.hex,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 3; i++) {
      const orbGrp = new THREE.Group();
      orbGrp.add(new THREE.Mesh(orbGeo, orbMat), new THREE.Mesh(orbHaloGeo, orbHaloMat));
      this.feverAura.add(orbGrp);
      this.feverOrbs.push({ grp: orbGrp, phase: (i / 3) * Math.PI * 2, yBase: 0.95 + i * 0.24 });
    }

    this.feverAura.add(this.feverHexOuter, this.feverHexInner);
    this.group.add(this.feverAura);

    // --- VOLT OVERDRIVE (ALL-STATS UP) CRACKLING 3D ELECTRIC ARCS AROUND ROBOT! ---
    this.overdriveGroup = new THREE.Group();
    this.overdriveGroup.visible = false;
    this.overdriveRing = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.72, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffe600,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.overdriveRing.rotation.x = -Math.PI / 2;
    this.overdriveRing.position.y = 0.042;

    const odSegCount = 10;
    this.odPositions = new Float32Array(odSegCount * 4 * 3);
    this.odArcGeo = new THREE.BufferGeometry();
    this.odArcGeo.setAttribute('position', new THREE.BufferAttribute(this.odPositions, 3));
    this.odArcLines = new THREE.LineSegments(
      this.odArcGeo,
      new THREE.LineBasicMaterial({ color: 0xfff066, transparent: true, opacity: 0.96 })
    );
    this.odRefreshTimer = 0;
    this.overdriveGroup.add(this.overdriveRing, this.odArcLines);
    this.group.add(this.overdriveGroup);

    this.frostRing = new THREE.Mesh(
      new THREE.RingGeometry(0.54, 0.82, 6),
      new THREE.MeshBasicMaterial({ color: 0x00f5ff, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    this.frostRing.rotation.x = -Math.PI / 2;
    this.frostRing.position.y = 0.04;
    this.frostRing.visible = false;
    this.group.add(this.frostRing);

    // --- UPGRADED MULTI-LAYER 3D CURVED ENERGY SLASH VFX (ZERO-GC!) ---
    const slashTex = getSlashGradientTexture();
    this.slashPivot = new THREE.Group();
    this.slashPivot.position.set(0, 1.12, 0.34);
    this.slashPivot.visible = false;
    this.bodyGroup.add(this.slashPivot);

    // Outer Colored Energy Ribbon
    this.slashOuterGeo = createCurvedSlashGeometry(0.46, 1.38, 2.5, 28);
    this.slashOuterMat = new THREE.MeshBasicMaterial({
      color: c.accent,
      map: slashTex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.slashOuter = new THREE.Mesh(this.slashOuterGeo, this.slashOuterMat);
    this.slashPivot.add(this.slashOuter);

    // Inner Razor White-Hot Core Ribbon
    this.slashCoreGeo = createCurvedSlashGeometry(0.84, 1.24, 2.5, 28);
    this.slashCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: slashTex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.slashCore = new THREE.Mesh(this.slashCoreGeo, this.slashCoreMat);
    this.slashCore.position.y = 0.02;
    this.slashPivot.add(this.slashCore);

    // Secondary Cross-Slash Blade (activates on FEVER X-slash!)
    this.slashCrossGeo = createCurvedSlashGeometry(0.56, 1.52, 2.6, 28);
    this.slashCrossMat = new THREE.MeshBasicMaterial({
      color: c.skill.hex,
      map: slashTex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.slashCross = new THREE.Mesh(this.slashCrossGeo, this.slashCrossMat);
    this.slashCross.rotation.z = 0.72;
    this.slashCross.visible = false;
    this.slashPivot.add(this.slashCross);

    // Pre-allocated Pool of 8 Tangential Edge Spark Streaks (zero GC!)
    this.sparkStreaks = [];
    const sparkGeo = new THREE.BoxGeometry(0.024, 0.024, 0.34);
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: c.accent,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.visible = false;
      this.slashPivot.add(mesh);
      this.sparkStreaks.push({ mesh, mat, angle: -0.9 + (i / 7) * 2.2, r: 0.92 + (i % 3) * 0.16, yOff: ((i % 3) - 1) * 0.08 });
    }

    // Contact Impact Shockwave Ring (expands cleanly at ball impact point!)
    this.impactTimer = 0;
    this.impactDuration = 0.22;
    this.impactGroup = new THREE.Group();
    this.impactGroup.visible = false;
    this.impactRingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.impactRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 8, 24), this.impactRingMat);
    this.impactFlashMat = new THREE.MeshBasicMaterial({
      color: c.accent,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.impactFlash = new THREE.Mesh(new THREE.CircleGeometry(0.24, 18), this.impactFlashMat);
    this.impactGroup.add(this.impactRing, this.impactFlash);
    this.group.add(this.impactGroup);

    // Charge-Ready Expanding Pulse Ring around player feet
    this.chargeReadyFired = false;
    this.chargePulseTimer = 0;
    this.chargePulseMat = new THREE.MeshBasicMaterial({
      color: 0xff5500,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.chargePulseRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 28), this.chargePulseMat);
    this.chargePulseRing.rotation.x = -Math.PI / 2;
    this.chargePulseRing.position.y = 0.045;
    this.chargePulseRing.visible = false;
    this.group.add(this.chargePulseRing);

    this.baseRingColor = ringColor;
  }

  dispose() {
    this.disposed = true;
    this.mixer?.stopAllAction();
    const owned = new Set();
    this.group.traverse(obj => {
      if (obj.geometry && !sharedGeometry.has(obj.geometry)) owned.add(obj.geometry);
      if (obj.skeleton) owned.add(obj.skeleton);
      if (obj.material) {
        for (const material of [obj.material].flat()) owned.add(material);
      }
    });
    // The model and paddle caches own their textures across rematches.
    for (const resource of owned) resource.dispose();
  }

  _mountRobotGLB() {
    const c = this.charConfig;
    loadCharacterModel(c.modelUrl).then((gltf) => {
      if (!gltf || this.disposed) return;

      const clone = SkeletonUtils.clone(gltf.scene);
      const scale = c.modelScale || 1.05;
      clone.scale.setScalar(scale);
      this.modelRoot = clone;
      this.bodyGroup.add(clone);

      // Apply multi-tone metallic shading + bespoke 3D mecha visors, crests, pauldrons, wings & reactors!
      const { rightHandBone, coreGlowMat } = enhanceRobotVisuals(clone, c);
      this.coreGlowMat = coreGlowMat;

      // Mount our 100% Authentic Contoured Real Pickleball Paddle naturally in RightHand!
      const paddle = buildRealPickleballPaddle(c);
      if (rightHandBone) {
        paddle.scale.setScalar(1 / scale);
        // Align grip snugly inside the robot's RightHand palm extending outward/forward like a real player!
        paddle.position.set(0.01 / scale, 0.07 / scale, 0.03 / scale);
        paddle.rotation.set(Math.PI * 0.48, 0.15, -Math.PI * 0.12);
        rightHandBone.add(paddle);
      } else {
        paddle.position.set(0.38, 1.05, 0.28);
        paddle.rotation.set(Math.PI * 0.42, 0.2, 0);
        this.bodyGroup.add(paddle);
      }
      this.paddleGroup = paddle;

      this.mixer = new THREE.AnimationMixer(clone);
      for (const clip of gltf.animations) {
        this.actions[clip.name] = this.mixer.clipAction(clip);
      }

      this._playBaseLoop('idle-a');
    });
  }

  _playBaseLoop(name, speedScale = 1.0) {
    if (!this.mixer) return;
    const next = this.actions[name] || this.actions['idle-a'] || Object.values(this.actions)[0];
    if (!next) return;
    next.setEffectiveTimeScale(speedScale);
    if (this.activeBaseAction === next) return;

    next.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.14).play();
    if (this.activeBaseAction) {
      this.activeBaseAction.fadeOut(0.14);
    }
    this.activeBaseAction = next;
  }

  _playOneShot(name, timeScale = 2.0, duration = 0.34) {
    if (!this.mixer) return;
    const act = this.actions[name];
    if (!act) return;
    this.oneShotTimer = duration;
    act.reset();
    act.setLoop(THREE.LoopOnce, 1);
    act.clampWhenFinished = false;
    act.setEffectiveTimeScale(timeScale);
    act.setEffectiveWeight(1);
    act.fadeIn(0.06).play();
    if (this.activeBaseAction && this.activeBaseAction !== act) {
      this.activeBaseAction.fadeOut(0.08);
    }
    this.activeBaseAction = act;
  }

  triggerSplitStep() {
    this.splitStepTimer = 0.18;
  }

  triggerLunge(dirX) {
    this.lungeAnimTimer = 0.18;
    this.lungeDirX = dirX;
  }

  triggerSwing(type = 'forehand', arcHex = null) {
    this.swingDuration = type === 'smash' || type === 'fever' ? 0.34 : type === 'underhand_serve' ? 0.36 : 0.28;
    this.swingTimer = this.swingDuration;
    this.swingType = type;
    this.swingCooldown = 0.18;

    const hex =
      arcHex ||
      (type === 'smash'
        ? 0xff5500
        : type === 'spin'
        ? 0xd946ef
        : type === 'dink'
        ? 0x2dd4bf
        : type === 'fever'
        ? this.charConfig.skill.hex
        : this.charConfig.accent);
    this.slashOuterMat.color.setHex(hex);
    this.slashCrossMat.color.setHex(hex);
    for (const s of this.sparkStreaks) s.mat.color.setHex(hex);

    if (type === 'smash' || type === 'fever') {
      this._playOneShot('punch-cross', 2.45, 0.36);
    } else if (type === 'underhand_serve') {
      this._playOneShot('punch-cross', 1.85, 0.36);
    } else if (type === 'dink') {
      this._playOneShot('punch-cross', 1.65, 0.28);
    } else {
      this._playOneShot('punch-cross', 2.25, 0.30);
    }
  }

  triggerImpactFlash(worldX, worldY, worldZ, colorHex = null) {
    this.impactTimer = this.impactDuration;
    const hex = colorHex || this.charConfig.accent;
    this.impactRingMat.color.setHex(0xffffff);
    this.impactFlashMat.color.setHex(hex);
    this.impactGroup.position.set(worldX - this.x, Math.max(0.25, worldY), worldZ - this.z);
    this.impactGroup.rotation.set(0, this.facing, 0);
    this.impactGroup.scale.setScalar(1);
    this.impactGroup.visible = true;
  }

  triggerCelebrate() {
    this._playOneShot('cheer-two-arms', 1.25, 1.4);
  }

  updateVisuals(dt, time, feverMode) {
    this.group.position.set(this.x, 0, this.z);
    const baseFace = this.team === 'blue' ? Math.PI : 0;
    const lateralSign = this.team === 'blue' ? -1 : 1;

    const speed = Math.hypot(this.vx, this.vz);
    let targetYaw = baseFace;
    if (this.swingTimer > 0) {
      const p = 1 - this.swingTimer / this.swingDuration;
      if (this.swingType === 'backhand') targetYaw = baseFace + 0.65 - p * 1.25;
      else targetYaw = baseFace - 0.55 + p * 1.15;
    } else if (speed > 0.6) {
      targetYaw = baseFace + Math.max(-0.55, Math.min(0.55, this.vx * 0.08 * lateralSign));
    }
    this.facing = lerpAngle(this.facing, targetYaw, Math.min(1, dt * 13));
    this.bodyGroup.rotation.y = this.facing;

    if (this.mixer) {
      if (this.oneShotTimer > 0) {
        this.oneShotTimer -= dt;
      } else {
        if (speed > 3.2) {
          this._playBaseLoop('jog', Math.max(0.95, speed / 5.4));
        } else if (speed > 0.45) {
          this._playBaseLoop('walk', Math.max(1.0, speed / 2.2));
        } else {
          this._playBaseLoop('idle-a', 1.0);
        }
      }
      this.mixer.update(dt);
    }

    let jumpOffsetY = 0;
    if (this.splitStepTimer > 0) {
      this.splitStepTimer = Math.max(0, this.splitStepTimer - dt);
      jumpOffsetY += Math.sin((1 - this.splitStepTimer / 0.18) * Math.PI) * 0.20;
    }

    if (this.swingTimer > 0) {
      this.swingTimer = Math.max(0, this.swingTimer - dt);
      const p = 1 - this.swingTimer / this.swingDuration;
      const snap = Math.sin(p * Math.PI);

      const showSlash = p > 0.08 && p < 0.86;
      this.slashPivot.visible = showSlash;
      if (showSlash) {
        const u = (p - 0.08) / 0.78; // 0 -> 1 across slash window
        const fade = Math.sin(u * Math.PI);
        const totalTris = 28 * 6;
        // Progressive sweep drawRange -> blade visibly whips from start to finish!
        const headEnd = Math.min(totalTris, Math.floor(Math.min(1, u * 1.45) * 28) * 6);
        const tailStart = Math.max(0, Math.floor(Math.max(0, (u - 0.32) * 1.45) * 28) * 6);
        const count = Math.max(0, headEnd - tailStart);
        this.slashOuterGeo.setDrawRange(tailStart, count);
        this.slashCoreGeo.setDrawRange(tailStart, count);
        this.slashCrossGeo.setDrawRange(tailStart, count);

        const isDink = this.swingType === 'dink';
        const isSmash = this.swingType === 'smash';
        const isFever = this.swingType === 'fever';
        const isSpin = this.swingType === 'spin';
        const isBackhand = this.swingType === 'backhand';

        this.slashOuterMat.opacity = fade * (isDink ? 0.48 : isFever ? 0.95 : isSmash || isSpin ? 0.88 : 0.78);
        this.slashCoreMat.opacity = fade * (isDink ? 0.30 : isFever ? 0.95 : 0.82);
        this.slashCross.visible = isFever || isSpin;
        this.slashCrossMat.opacity = isFever ? fade * 0.85 : isSpin ? fade * 0.55 : 0;

        if (isSmash) {
          jumpOffsetY += snap * 0.56;
          this.slashPivot.position.set(0.18, 1.38, 0.38);
          this.slashPivot.scale.set(1.18, 1.18, 1.18);
          this.slashPivot.rotation.set(0.12, -0.15, Math.PI * 0.48); // Vertical overhead cleave!
        } else if (isFever) {
          jumpOffsetY += snap * 0.62;
          this.slashPivot.position.set(0, 1.24, 0.40);
          this.slashPivot.scale.set(1.30, 1.30, 1.30);
          this.slashPivot.rotation.set(0.28, 0, -0.34); // Dramatic double-cross plasma slash!
        } else if (isSpin) {
          // Whipping spiral double-helix curve slash!
          this.slashPivot.position.set(0.06, 1.06, 0.40);
          this.slashPivot.scale.set(1.12, 1.12, 1.12);
          this.slashPivot.rotation.set(0.32, -0.15, 0.56);
        } else if (isDink) {
          this.slashPivot.position.set(0, 0.68, 0.44);
          this.slashPivot.scale.set(0.74, 0.74, 0.74);
          this.slashPivot.rotation.set(0.10, 0, 0.08); // Low delicate soft dink arc
        } else if (isBackhand) {
          this.slashPivot.position.set(-0.08, 1.06, 0.38);
          this.slashPivot.scale.set(-1.02, 1.02, 1.02); // Mirrored topspin backhand!
          this.slashPivot.rotation.set(0.24, 0.12, 0.31); // 18 deg topspin tilt
        } else {
          this.slashPivot.position.set(0.08, 1.08, 0.38);
          this.slashPivot.scale.set(1.04, 1.04, 1.04);
          this.slashPivot.rotation.set(0.24, -0.12, 0.31); // 18 deg topspin forehand sweep!
        }

        // Tangential edge spark streaks flying off the blade during p in [0.16, 0.72]
        const sparkVis = !isDink && p > 0.16 && p < 0.74;
        const sp = sparkVis ? (p - 0.16) / 0.58 : 0;
        for (const s of this.sparkStreaks) {
          s.mesh.visible = sparkVis;
          if (!sparkVis) continue;
          const rNow = s.r + sp * 0.72;
          const angNow = s.angle + sp * 0.42;
          s.mesh.position.set(Math.cos(angNow) * rNow, s.yOff + sp * 0.18, Math.sin(angNow) * rNow);
          s.mesh.rotation.y = -angNow;
          const lenScale = Math.max(0.05, 1 - sp);
          s.mesh.scale.set(1, 1, lenScale * (isFever || isSmash ? 1.45 : 1.0));
          s.mat.opacity = Math.sin(sp * Math.PI) * 0.9;
        }
      }
    } else {
      this.slashPivot.visible = false;
    }

    // Contact Impact Shockwave Ring update
    if (this.impactTimer > 0) {
      this.impactTimer = Math.max(0, this.impactTimer - dt);
      const ip = 1 - this.impactTimer / this.impactDuration;
      const sc = 1.0 + ip * 4.2;
      this.impactGroup.scale.setScalar(sc);
      this.impactRingMat.opacity = (1 - ip) * 0.9;
      this.impactFlashMat.opacity = Math.max(0, 1 - ip * 1.9) * 0.72;
      if (this.impactTimer <= 0) this.impactGroup.visible = false;
    }

    this.bodyGroup.position.y = jumpOffsetY;

    let targetLeanZ = -this.vx * 0.018 * lateralSign;
    if (this.lungeAnimTimer > 0) {
      this.lungeAnimTimer = Math.max(0, this.lungeAnimTimer - dt);
      targetLeanZ = this.lungeDirX * lateralSign * 0.24;
    }
    if (this.stunTimer > 0) {
      this.bodyGroup.rotation.z = Math.sin(time * 36) * 0.16;
    } else {
      this.bodyGroup.rotation.z += (targetLeanZ - this.bodyGroup.rotation.z) * Math.min(1, dt * 10);
    }

    // Paddle Rim + Charge Ring Aura Pulse!
    this.chargeRing.visible = this.charging && this.chargeTime > 0.08;
    const edgeMat = this.paddleGroup?.userData?.neonEdgeMat;
    if (this.chargeRing.visible) {
      const r = Math.min(1, this.chargeTime / 0.75);
      const s = 0.75 + r * 0.65;
      this.chargeRing.scale.set(s, s, 1);
      const isMax = r > 0.8;
      this.chargeRingMat.color.setHex(isMax ? 0xff3b00 : 0xffe600);
      if (edgeMat) {
        const pulseHz = 8 + r * 18;
        edgeMat.emissive.setHex(isMax ? 0xff4d00 : 0xffe600);
        edgeMat.emissiveIntensity = 1.6 + Math.sin(time * pulseHz) * 0.6 + r * 0.9;
      }
      if (isMax && !this.chargeReadyFired) {
        this.chargeReadyFired = true;
        this.chargePulseTimer = 0.28;
        this.chargePulseRing.visible = true;
      }
    } else {
      this.chargeReadyFired = false;
      if (edgeMat) {
        const swingBoost = this.swingTimer > 0 ? 1.0 : 0;
        if (this.overdriveTimer > 0) {
          edgeMat.emissive.setHex(0xffe600);
          edgeMat.emissiveIntensity = 1.95 + Math.sin(time * 24) * 0.45 + swingBoost;
        } else {
          edgeMat.emissive.setHex(this.paddleGroup.userData.baseAccentHex);
          edgeMat.emissiveIntensity = 1.15 + swingBoost;
        }
      }
    }

    if (this.chargePulseTimer > 0) {
      this.chargePulseTimer = Math.max(0, this.chargePulseTimer - dt);
      const cp = 1 - this.chargePulseTimer / 0.28;
      this.chargePulseRing.scale.setScalar(1 + cp * 1.9);
      this.chargePulseMat.opacity = (1 - cp) * 0.85;
      if (this.chargePulseTimer <= 0) this.chargePulseRing.visible = false;
    }

    if (this.inKitchen) this.floorRingMat.color.setHex(0xff2e97);
    else this.floorRingMat.color.setHex(this.baseRingColor);

    const isFeverFull = feverMode && this.fever >= 100;
    this.feverAura.visible = isFeverFull;
    if (isFeverFull) {
      this.feverHexOuter.rotation.z += dt * 2.4;
      this.feverHexInner.rotation.z -= dt * 1.6;
      const pulse = 0.96 + Math.sin(time * 8) * 0.08;
      this.feverHexOuter.scale.setScalar(pulse);
      this.feverHexInner.scale.setScalar(1.04 - Math.sin(time * 8) * 0.06);
      for (const o of this.feverOrbs) {
        const ang = time * 3.8 + o.phase;
        o.grp.position.set(
          Math.cos(ang) * 0.62,
          o.yBase + Math.sin(time * 5.2 + o.phase) * 0.14,
          Math.sin(ang) * 0.62
        );
      }
      if (this.coreGlowMat) {
        this.coreGlowMat.color.setHex(Math.sin(time * 12) > 0 ? 0xffffff : this.charConfig.skill.hex);
      }
    } else if (this.coreGlowMat) {
      this.coreGlowMat.color.setHex(this.charConfig.accent);
    }

    if (this.overdriveTimer > 0) {
      this.overdriveGroup.visible = true;
      this.overdriveRing.rotation.z += dt * 4.5;
      const odScale = 0.95 + Math.sin(time * 16) * 0.1;
      this.overdriveRing.scale.setScalar(odScale);
      this.odRefreshTimer -= dt;
      if (this.odRefreshTimer <= 0) {
        this.odRefreshTimer = 0.055;
        const arr = this.odArcGeo.attributes.position.array;
        for (let i = 0; i < 10; i++) {
          const a0 = Math.random() * Math.PI * 2;
          const a1 = a0 + (Math.random() - 0.5) * 1.1;
          const y0 = 0.25 + Math.random() * 1.45;
          const y1 = Math.max(0.18, Math.min(1.85, y0 + (Math.random() - 0.5) * 0.55));
          const r0 = 0.40 + Math.random() * 0.24;
          const r1 = 0.44 + Math.random() * 0.28;
          const midA = (a0 + a1) * 0.5 + (Math.random() - 0.5) * 0.4;
          const midY = (y0 + y1) * 0.5 + (Math.random() - 0.5) * 0.22;
          const midR = (r0 + r1) * 0.5 + 0.14;
          const idx = i * 12;
          arr[idx] = Math.cos(a0) * r0; arr[idx + 1] = y0; arr[idx + 2] = Math.sin(a0) * r0;
          arr[idx + 3] = Math.cos(midA) * midR; arr[idx + 4] = midY; arr[idx + 5] = Math.sin(midA) * midR;
          arr[idx + 6] = Math.cos(midA) * midR; arr[idx + 7] = midY; arr[idx + 8] = Math.sin(midA) * midR;
          arr[idx + 9] = Math.cos(a1) * r1; arr[idx + 10] = y1; arr[idx + 11] = Math.sin(a1) * r1;
        }
        this.odArcGeo.attributes.position.needsUpdate = true;
      }
      if (this.coreGlowMat) {
        this.coreGlowMat.color.setHex(Math.sin(time * 22) > 0 ? 0xffffff : 0xffe600);
      }
    } else {
      this.overdriveGroup.visible = false;
    }

    this.frostRing.visible = this.slowTimer > 0 && this.overdriveTimer <= 0;
    if (this.frostRing.visible) this.frostRing.rotation.z += dt * 2.5;
  }
}
