// Cyber Neon Glowing Court Lines + Glowing Neon Net + Architectural Robot Arena (Cyber Neon / Synthwave / Future Daylight)
import * as THREE from 'three';
import { COURT, getCourtTheme } from './config.js';

function createSkyTexture(theme) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, theme.skyTop);
  g.addColorStop(0.48, theme.skyMid);
  g.addColorStop(0.76, theme.skyBottom);
  g.addColorStop(1.0, theme.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 512);

  if (theme.id === 'sunset') {
    const rad = ctx.createRadialGradient(32, 310, 6, 32, 310, 100);
    rad.addColorStop(0, 'rgba(255,235,120,0.85)');
    rad.addColorStop(1, 'rgba(255,120,180,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 200, 64, 210);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlazaTexture(baseHexStr, gridGlowHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHexStr;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle futuristic glowing cyber tile grid
  const gCol = '#' + gridGlowHex.toString(16).padStart(6, '0');
  ctx.strokeStyle = gCol;
  ctx.globalAlpha = 0.16;
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0); ctx.lineTo(i, 512);
    ctx.moveTo(0, i); ctx.lineTo(512, i);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Print both ends of the floor in one texture for the two camera orientations.
function createApronTexture(theme) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1664;
  const ctx = canvas.getContext('2d');
  const accent = '#' + theme.neonLineHex.toString(16).padStart(6, '0');
  ctx.fillStyle = '#' + theme.apronColor.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 1024, 1664);
  ctx.translate(512, 832);
  for (let side = 0; side < 2; side++) {
    ctx.rotate(Math.PI);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.21;
    ctx.fillRect(-480, -832, 3, 1664);
    ctx.fillRect(-449, -832, 1, 1664);
    ctx.save();
    ctx.translate(-418, 400);
    ctx.rotate(-Math.PI / 2);
    ctx.font = 'italic 900 56px Arial, sans-serif';
    ctx.fillText('HARBOUR CUP', 0, 48);
    for (let i = 0; i < 4; i++) {
      ctx.transform(1, 0, -0.32, 1, 0, 0);
      ctx.fillRect(478 + i * 38, 7, 21, 41);
      ctx.transform(1, 0, 0.32, 1, 0, 0);
    }
    ctx.restore();
    ctx.globalAlpha = 0.28;
    ctx.textAlign = 'center';
    ctx.font = 'italic 900 52px Arial, sans-serif';
    ctx.fillText('H O N G   K O N G', 0, 635);
    ctx.textAlign = 'left';
    ctx.save();
    ctx.transform(1, 0, -0.45, 1, 0, 0);
    for (let i = -9; i < 19; i++) {
      ctx.fillStyle = i < 7 ? accent : '#ff582c';
      ctx.fillRect(i * 44 + 82, 710, 32, 130);
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCourtSurfaceTexture(theme) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, theme.courtTop);
  grad.addColorStop(0.5, theme.courtMid);
  grad.addColorStop(1, theme.courtTop);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle futuristic matte micro-grid on playing court
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 2048; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
  }
  for (let x = 0; x < 1024; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 2048); ctx.stroke();
  }

  const kitchenRatio = COURT.KITCHEN_DEPTH / COURT.LENGTH;
  const midY = canvas.height / 2;
  const kitchenPx = canvas.height * kitchenRatio;

  ctx.fillStyle = theme.kitchenColor;
  ctx.fillRect(0, midY - kitchenPx, canvas.width, kitchenPx * 2);

  // Diagonal cyber-hazard sheen inside Kitchen
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = -2048; x < 2048; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, midY - kitchenPx);
    ctx.lineTo(x + 22, midY - kitchenPx);
    ctx.lineTo(x - 160, midY + kitchenPx);
    ctx.lineTo(x - 182, midY + kitchenPx);
    ctx.closePath();
    ctx.fill();
  }

  // Glowing painted KITCHEN · NVZ stencil
  ctx.save();
  ctx.font = '900 54px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.fillText('KITCHEN · NVZ', canvas.width / 2, midY + kitchenPx * 0.52);
  ctx.translate(canvas.width / 2, midY - kitchenPx * 0.52);
  ctx.rotate(Math.PI);
  ctx.fillText('KITCHEN · NVZ', 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNetTexture(neonHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);

  const nCol = '#' + neonHex.toString(16).padStart(6, '0');
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 12) {
    ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, 128); ctx.stroke();
  }
  for (let y = 18; y <= 128; y += 12) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }
  ctx.fillStyle = nCol;
  ctx.fillRect(0, 0, 512, 18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBannerTexture(text, bg1, bg2, accent) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, bg1);
  g.addColorStop(1, bg2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 8);
  ctx.fillRect(0, 120, 512, 8);

  ctx.font = 'italic 900 32px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Low-contrast skyline printed on the two side roofs, outside the play area.
function createHarbourMural() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, '#08152e');
  sky.addColorStop(1, '#165875');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 320);
  ctx.fillStyle = '#bb5746';
  ctx.beginPath();
  ctx.arc(512, 158, 91, 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillStyle = '#113651';
  for (let y = 144; y < 250; y += 16) ctx.fillRect(416, y, 192, 6);
  for (let layer = 0; layer < 2; layer++) {
    const step = layer ? 34 : 22;
    for (let i = 0; i < 1024; i += step) {
      const h = 36 + Math.floor((Math.sin(i * 1.73) + 1) * (layer ? 38 : 64));
      ctx.fillStyle = layer ? '#061429' : '#0e2b46';
      ctx.fillRect(i, 320 - h, step - 2, h);
      if (i % 5 === 0) ctx.fillRect(i + 7, 283 - h, 3, 38);
      ctx.fillStyle = '#1a4160';
      for (let y = 332 - h; y < 310; y += 13) ctx.fillRect(i + 6, y, step - 14, 3);
    }
  }
  ctx.fillStyle = '#3291aa';
  ctx.fillRect(0, 310, 1024, 6);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function createBuildingTexture(windowHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#090f1d';
  ctx.fillRect(0, 0, 128, 256);

  const wCol = '#' + windowHex.toString(16).padStart(6, '0');
  for (let y = 14; y < 246; y += 22) {
    for (let x = 12; x < 116; x += 24) {
      const lit = Math.random() > 0.38;
      ctx.fillStyle = lit ? wCol : 'rgba(255,255,255,0.05)';
      ctx.globalAlpha = lit ? 0.55 + Math.random() * 0.45 : 1;
      ctx.fillRect(x, y, 16, 10);
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildStadium(scene, initialThemeId = 'neon') {
  const group = new THREE.Group();
  const theme = getCourtTheme(initialThemeId);
  scene.fog = new THREE.Fog(theme.fogColor, 38, 98);

  // Calm Eye-Friendly Cyber Arena Lighting (zero harsh glare!)
  const hemi = new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, 0.56);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(theme.sunColor, theme.sunIntensity);
  sun.position.set(13, 22, 12);
  sun.castShadow = true;
  const shadowSize = matchMedia('(pointer: coarse)').matches ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 52;
  const d = 16;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x00f5ff, 0.40);
  rim.position.set(-14, 11, -15);
  scene.add(rim);

  // Sky Dome
  const skyMat = new THREE.MeshBasicMaterial({ map: createSkyTexture(theme), side: THREE.BackSide, fog: false });
  group.add(new THREE.Mesh(new THREE.SphereGeometry(85, 28, 18), skyMat));

  // Reflective Dark Cyber Horizon Water
  const waterMat = new THREE.MeshStandardMaterial({ color: theme.waterColor, roughness: 0.18, metalness: 0.72 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.45;
  group.add(water);

  // Cyber Plaza Deck
  const plazaMat = new THREE.MeshStandardMaterial({
    map: createPlazaTexture(theme.deckColor, theme.neonLineHex),
    roughness: 0.58,
    metalness: 0.2,
  });
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(36, 0.5, 44), plazaMat);
  plaza.position.y = -0.29;
  plaza.receiveShadow = true;
  group.add(plaza);

  // Court Apron (matte dark slate -> zero harsh reflections)
  const apronMat = new THREE.MeshStandardMaterial({ map: createApronTexture(theme), roughness: 0.92, envMapIntensity: 0.18 });
  const apron = new THREE.Mesh(new THREE.BoxGeometry(COURT.APRON_W, 0.08, COURT.APRON_L), apronMat);
  apron.position.y = -0.04;
  apron.receiveShadow = true;
  group.add(apron);

  // Playing Court Base (rich dark matte finish -> zero glaring reflection, crisp ball visibility!)
  const courtMat = new THREE.MeshStandardMaterial({
    map: createCourtSurfaceTexture(theme),
    envMapIntensity: 0.32,
    roughness: 0.84,
    metalness: 0.04,
  });
  const courtMesh = new THREE.Mesh(new THREE.PlaneGeometry(COURT.WIDTH, COURT.LENGTH), courtMat);
  courtMesh.rotation.x = -Math.PI / 2;
  courtMesh.position.y = 0.005;
  courtMesh.receiveShadow = true;
  group.add(courtMesh);

  // --- BALANCED VIBRANT NEON COURT LINES (SWEET SPOT: VIVID GLOW, ZERO EYE STRAIN!) ---
  const neonOuterMat = new THREE.MeshStandardMaterial({
    color: theme.neonLineHex,
    emissive: theme.neonLineHex,
    emissiveIntensity: 1.05,
    roughness: 0.24,
  });
  const neonOuterHaloMat = new THREE.MeshBasicMaterial({
    color: theme.neonLineHex,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const neonKitchenMat = new THREE.MeshStandardMaterial({
    color: theme.neonKitchenHex,
    emissive: theme.neonKitchenHex,
    emissiveIntensity: 1.18,
    roughness: 0.24,
  });
  const neonKitchenHaloMat = new THREE.MeshBasicMaterial({
    color: theme.neonKitchenHex,
    transparent: true,
    opacity: 0.17,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  function addNeonLine(x1, z1, x2, z2, coreMat, haloMat, width = 0.052) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const ang = Math.atan2(x2 - x1, z2 - z1);

    // Sleek 3D neon line bar
    const bar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.018, len + width * 0.5), coreMat);
    bar.position.set(cx, 0.013, cz);
    bar.rotation.y = ang;
    group.add(bar);

    // Subtle tight floor sheen underneath
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(width * 2.4, len + width * 1.2), haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.rotation.z = -ang;
    halo.position.set(cx, 0.010, cz);
    group.add(halo);
  }

  const hw = COURT.HALF_W;
  const hl = COURT.HALF_L;
  const kd = COURT.KITCHEN_DEPTH;

  // Outer Sleek Neon Baselines & Sidelines
  addNeonLine(-hw, -hl, hw, -hl, neonOuterMat, neonOuterHaloMat, 0.054);
  addNeonLine(-hw, hl, hw, hl, neonOuterMat, neonOuterHaloMat, 0.054);
  addNeonLine(-hw, -hl, -hw, hl, neonOuterMat, neonOuterHaloMat, 0.054);
  addNeonLine(hw, -hl, hw, hl, neonOuterMat, neonOuterHaloMat, 0.054);

  // Center Service Lines (Baseline -> Kitchen Line)
  addNeonLine(0, -hl, 0, -kd, neonOuterMat, neonOuterHaloMat, 0.046);
  addNeonLine(0, kd, 0, hl, neonOuterMat, neonOuterHaloMat, 0.046);

  // Sleek Neon Kitchen (NVZ) Lines
  addNeonLine(-hw, -kd, hw, -kd, neonKitchenMat, neonKitchenHaloMat, 0.058);
  addNeonLine(-hw, kd, hw, kd, neonKitchenMat, neonKitchenHaloMat, 0.058);
  addNeonLine(-hw, -kd, -hw, kd, neonKitchenMat, neonKitchenHaloMat, 0.058);
  addNeonLine(hw, -kd, hw, kd, neonKitchenMat, neonKitchenHaloMat, 0.058);

  // --- GLOWING NEON PICKLEBALL NET ---
  const netWidth = COURT.WIDTH + 0.55;
  const netGeo = new THREE.PlaneGeometry(netWidth, COURT.NET_HEIGHT_SIDE, 16, 1);
  const posAttr = netGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    if (y > 0) {
      const t = Math.abs(x) / (netWidth / 2);
      const dip = (1 - t * t) * (COURT.NET_HEIGHT_SIDE - COURT.NET_HEIGHT_CENTER);
      posAttr.setY(i, y - dip);
    }
  }
  netGeo.computeVertexNormals();

  const netMat = new THREE.MeshStandardMaterial({
    map: createNetTexture(theme.neonNetHex),
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.6,
  });
  const netMesh = new THREE.Mesh(netGeo, netMat);
  netMesh.position.set(0, COURT.NET_HEIGHT_SIDE / 2, 0);
  group.add(netMesh);

  // Sleek Neon Top Net Tape Tube
  const netTapeMat = new THREE.MeshStandardMaterial({
    color: theme.neonNetHex,
    emissive: theme.neonNetHex,
    emissiveIntensity: 1.05,
    roughness: 0.22,
  });
  const netTape = new THREE.Mesh(new THREE.BoxGeometry(netWidth, 0.045, 0.032), netTapeMat);
  netTape.position.set(0, COURT.NET_HEIGHT_CENTER + 0.02, 0);
  group.add(netTape);

  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, COURT.NET_HEIGHT_CENTER, 0.04), netTapeMat);
  strap.position.set(0, COURT.NET_HEIGHT_CENTER / 2, 0);
  group.add(strap);

  const metalDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.24 });
  const metalSilver = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
    roughness: 0.06,
    metalness: 0.25,
  });

  [-netWidth / 2, netWidth / 2].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.072, 1.04, 16), metalDark);
    post.position.set(px, 0.52, 0);
    post.castShadow = true;
    group.add(post);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), neonOuterMat);
    cap.position.set(px, 1.05, 0);
    group.add(cap);
  });

  // Perimeter Cyber LED Boards + Glass Windscreens
  const wallH = 0.96;
  const banners = [
    createBannerTexture('NEON  PICKLEBALL', '#071731', '#00465a', '#00f5ff'),
    createBannerTexture('HONG KONG   /   01', '#4a211e', '#cd3917', '#ff5b26'),
    createBannerTexture('HARBOUR CUP', '#051321', '#0c293d', '#deff37'),
  ];

  for (let i = -1; i <= 1; i++) {
    const bMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, wallH, 0.2),
      new THREE.MeshStandardMaterial({ map: banners[(i + 2) % banners.length], roughness: 0.35, metalness: 0.25 })
    );
    bMesh.position.set(i * 4.7, wallH / 2, -COURT.APRON_L / 2 - 0.1);
    group.add(bMesh);
  }
  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.85, 0.06), glassMat);
  backGlass.position.set(0, wallH + 0.45, -COURT.APRON_L / 2 - 0.1);
  group.add(backGlass);

  [-1, 1].forEach((side) => {
    for (let i = -2; i <= 2; i++) {
      const bMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, wallH, 4.35),
        new THREE.MeshStandardMaterial({ map: banners[Math.abs(i) % banners.length], roughness: 0.35, metalness: 0.25 })
      );
      bMesh.position.set(side * (COURT.APRON_W / 2 + 0.1), wallH / 2, i * 4.45);
      group.add(bMesh);
    }
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 22.0), glassMat);
    sideGlass.position.set(side * (COURT.APRON_W / 2 + 0.1), wallH + 0.45, 0);
    group.add(sideGlass);
  });

  // Modern Dark-Tech Grandstands with Neon LED Strip Canopies
  const ledStripMats = [];
  const canopyPrint = createHarbourMural();
  function addGrandstand(x, z, rotY, width, tiers) {
    const g = new THREE.Group();
    const concrete = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.22 });
    const seatPlank = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.35 });
    const roofMat = new THREE.MeshBasicMaterial({ map: canopyPrint, toneMapped: false });

    for (let t = 0; t < tiers; t++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(width, 0.62, 1.05), concrete);
      step.position.set(0, 0.31 + t * 0.62, -t * 1.0);
      step.receiveShadow = true;
      g.add(step);

      const seat = new THREE.Mesh(new THREE.BoxGeometry(width - 0.6, 0.14, 0.52), seatPlank);
      seat.position.set(0, 0.68 + t * 0.62, -t * 1.0 + 0.12);
      g.add(seat);

      const backrest = new THREE.Mesh(new THREE.BoxGeometry(width - 0.6, 0.34, 0.10), seatPlank);
      backrest.position.set(0, 0.88 + t * 0.62, -t * 1.0 - 0.15);
      g.add(backrest);
    }

    const roofH = tiers * 0.62 + 2.6;
    const backZ = -(tiers - 1) * 1.0 - 0.55;
    [-width * 0.44, 0, width * 0.44].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, roofH, 12), metalSilver);
      pillar.position.set(px, roofH / 2, backZ);
      g.add(pillar);
    });

    const canopy = new THREE.Mesh(new THREE.PlaneGeometry(width + 0.8, tiers * 1.15 + 1.2), roofMat);
    canopy.position.set(0, roofH + 0.1, backZ + (tiers * 1.0) / 2);
    canopy.rotation.x = -Math.PI / 2 + 0.08;
    if (rotY !== 0) g.add(canopy);

    // Bright Glowing Neon Canopy Edge Strip!
    const ledMat = new THREE.MeshStandardMaterial({
      color: theme.lampGlow,
      emissive: theme.lampGlow,
      emissiveIntensity: 0.85,
    });
    ledStripMats.push(ledMat);
    const led = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.09, 0.14), ledMat);
    led.position.set(0, roofH - 0.05, 0.52);
    if (rotY !== 0) g.add(led);

    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    group.add(g);
    return g;
  }

  const farStand = addGrandstand(0, -COURT.APRON_L / 2 - 1.5, 0, 15.2, 5);
  addGrandstand(-COURT.APRON_W / 2 - 1.7, -1.0, Math.PI / 2, 16.5, 4);
  addGrandstand(COURT.APRON_W / 2 + 1.7, -1.0, -Math.PI / 2, 16.5, 4);

  // --- 1. SWEEPING CURVED CYBER STADIUM ARCH TRUSSES (GRAND SLAM LANDMARK SILHOUETTE!) ---
  const archMetalMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.76, roughness: 0.34 });
  const archLedMat = new THREE.MeshStandardMaterial({
    color: theme.lampGlow,
    emissive: theme.lampGlow,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  ledStripMats.push(archLedMat);

  [-14.2, -3.5, 7.2].forEach((az) => {
    const archGroup = new THREE.Group();
    const archRadius = 15.8;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(archRadius, 0.32, 10, 40, Math.PI), archMetalMat);
    arch.position.set(0, 0.4, 0);
    const ledSeam = new THREE.Mesh(new THREE.TorusGeometry(archRadius - 0.30, 0.065, 6, 40, Math.PI), archLedMat);
    ledSeam.position.set(0, 0.4, 0);
    archGroup.add(arch, ledSeam);
    archGroup.position.set(0, 0, az);
    group.add(archGroup);
  });

  // --- 2. SMOKED-GLASS VIP LOUNGES + SUBTLE AMBIENT SPECTATOR LIGHT-PIPS (1 InstancedMesh -> 60fps!) ---
  const vipGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.32,
    roughness: 0.14,
    metalness: 0.45,
  });
  [-1, 1].forEach((side) => {
    const vipBox = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.45, 11.2), vipGlassMat);
    vipBox.position.set(side * (COURT.APRON_W / 2 + 5.2), 3.7, -1.0);
    const vipFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.12, 11.4), archMetalMat);
    vipFrame.position.set(side * (COURT.APRON_W / 2 + 5.2), 4.46, -1.0);
    group.add(vipBox, vipFrame);
  });

  const farCrowdCount = 60;
  const sideCrowdCount = 72;
  const crowdGeo = new THREE.SphereGeometry(0.082, 6, 6);
  const crowdMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.16,
    roughness: 0.45,
  });
  const farCrowdInst = new THREE.InstancedMesh(crowdGeo, crowdMat, farCrowdCount);
  const sideCrowdInst = new THREE.InstancedMesh(crowdGeo, crowdMat, sideCrowdCount);
  const crowdPalette = [
    new THREE.Color(0x38bdf8), // soft cyan
    new THREE.Color(0xf472b6), // soft rose
    new THREE.Color(0xfbbf24), // soft amber
    new THREE.Color(0xa78bfa), // soft violet
    new THREE.Color(0x64748b), // calm slate
  ];
  const farCrowdSeeds = [];
  const sideCrowdSeeds = [];
  const dummy = new THREE.Object3D();
  let fIdx = 0;
  // Far stand seats (organic subtle seat variation & bokeh colors)
  for (let t = 0; t < 5 && fIdx < farCrowdCount; t++) {
    for (let k = 0; k < 12 && fIdx < farCrowdCount; k++) {
      const jitter = Math.sin(fIdx * 3.7) * 0.18;
      const px = -6.2 + k * 1.12 + ((t % 2) * 0.35) + jitter;
      const py = 1.02 + t * 0.62;
      const pz = -COURT.APRON_L / 2 - 1.5 - t * 1.0 + 0.14;
      farCrowdSeeds.push({ x: px, y: py, z: pz, phase: fIdx * 0.47 });
      dummy.position.set(px, py, pz);
      dummy.scale.set(1, 1.3, 1);
      dummy.updateMatrix();
      farCrowdInst.setMatrixAt(fIdx, dummy.matrix);
      farCrowdInst.setColorAt(fIdx, crowdPalette[(fIdx * 3 + t) % crowdPalette.length]);
      fIdx++;
    }
  }
  farCrowdInst.instanceMatrix.needsUpdate = true;
  if (farCrowdInst.instanceColor) farCrowdInst.instanceColor.needsUpdate = true;
  group.add(farCrowdInst);

  let sIdx = 0;
  // Left & Right stand seats
  for (const side of [-1, 1]) {
    for (let t = 0; t < 4 && sIdx < sideCrowdCount; t++) {
      for (let k = 0; k < 9 && sIdx < sideCrowdCount; k++) {
        const jitter = Math.cos(sIdx * 2.9) * 0.22;
        const px = side * (COURT.APRON_W / 2 + 1.7 + t * 1.0 - 0.14);
        const py = 1.02 + t * 0.62;
        const pz = -7.8 + k * 1.72 + ((t % 2) * 0.4) + jitter;
        sideCrowdSeeds.push({ x: px, y: py, z: pz, phase: sIdx * 0.53 });
        dummy.position.set(px, py, pz);
        dummy.scale.set(1, 1.3, 1);
        dummy.updateMatrix();
        sideCrowdInst.setMatrixAt(sIdx, dummy.matrix);
        sideCrowdInst.setColorAt(sIdx, crowdPalette[(sIdx * 5 + t) % crowdPalette.length]);
        sIdx++;
      }
    }
  }
  sideCrowdInst.instanceMatrix.needsUpdate = true;
  if (sideCrowdInst.instanceColor) sideCrowdInst.instanceColor.needsUpdate = true;
  group.add(sideCrowdInst);

  // --- 3. LIVE 3D HOLOGRAPHIC JUMBOTRON SCOREBOARD BEHIND FAR STAND! ---
  const jumboCanvas = document.createElement('canvas');
  jumboCanvas.width = 512;
  jumboCanvas.height = 192;
  const jumboCtx = jumboCanvas.getContext('2d');
  const jumboTex = new THREE.CanvasTexture(jumboCanvas);
  jumboTex.colorSpace = THREE.SRGBColorSpace;
  let lastJumboKey = '';

  function updateJumbotron(scoreBlue = 0, scoreRed = 0, servingTeam = 'blue', subText = 'CYBER ROBOT LEAGUE') {
    const key = `${scoreBlue}-${scoreRed}-${servingTeam}-${subText}`;
    if (key === lastJumboKey) return;
    lastJumboKey = key;

    const ctx = jumboCtx;
    ctx.fillStyle = '#070d1d';
    ctx.fillRect(0, 0, 512, 192);
    // Subtle top/bottom cyan borders
    ctx.fillStyle = '#00d9e8';
    ctx.fillRect(0, 0, 512, 6);
    ctx.fillRect(0, 186, 512, 6);

    ctx.font = '700 20px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(subText, 256, 34);

    // Blue score
    ctx.font = '900 84px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(String(scoreBlue), 130, 128);
    ctx.font = '800 20px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = servingTeam === 'blue' ? '#fde047' : '#64748b';
    ctx.fillText(servingTeam === 'blue' ? '● BLUE SERVE' : 'BLUE', 130, 166);

    // Center divider
    ctx.font = '900 54px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText(':', 256, 120);

    // Red score
    ctx.font = '900 84px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#fb7185';
    ctx.fillText(String(scoreRed), 382, 128);
    ctx.font = '800 20px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = servingTeam === 'red' ? '#fde047' : '#64748b';
    ctx.fillText(servingTeam === 'red' ? '● RED SERVE' : 'RED', 382, 166);

    jumboTex.needsUpdate = true;
  }
  updateJumbotron(0, 0, 'blue', 'NEON PICKLEBALL ARENA');

  const jumboGroup = new THREE.Group();
  const jumboBody = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.75, 0.38), archMetalMat);
  const jumboScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(10.2, 1.52),
    new THREE.MeshBasicMaterial({ map: jumboTex })
  );
  jumboScreen.position.z = 0.20;
  const jumboTrim = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.08, 0.44), archLedMat);
  jumboTrim.position.y = -0.90;
  jumboGroup.add(jumboBody, jumboScreen, jumboTrim);
  // Mounted prominently right along the far grandstand upper fascia (100% visible below HUD pill!)
  jumboGroup.position.set(0, 4.75, -16.3);
  jumboGroup.rotation.x = 0.14;
  group.add(jumboGroup);

  // Cyber Umpire Tower (Left Apron)
  const chairGroup = new THREE.Group();
  [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 1.75, 10), metalSilver);
    leg.position.set(lx, 0.875, lz);
    chairGroup.add(leg);
  });
  const uSeat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.75), metalDark);
  uSeat.position.y = 1.78;
  const uBack = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.72, 0.75), metalDark);
  uBack.position.set(-0.34, 2.15, 0);
  const uTrim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.04, 0.78), archLedMat);
  uTrim.position.y = 1.72;
  chairGroup.add(uSeat, uBack, uTrim);
  chairGroup.position.set(-COURT.APRON_W / 2 + 0.7, 0, 0);
  group.add(chairGroup);

  // --- 4. RIGHT-SIDE CYBER PLAYER BENCH + PADDLE RACK + PLAZA RAILING ---
  const benchGroup = new THREE.Group();
  const benchBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 2.6), archMetalMat);
  benchBase.position.y = 0.21;
  const benchCushion = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.08, 2.5),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 })
  );
  benchCushion.position.y = 0.46;
  const benchTrim = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 2.64), archLedMat);
  benchTrim.position.y = 0.08;
  // Compact tech paddle rack beside the bench
  const rackStand = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.85, 0.55), archMetalMat);
  rackStand.position.set(0.05, 0.425, 1.75);
  benchGroup.add(benchBase, benchCushion, benchTrim, rackStand);
  benchGroup.position.set(COURT.APRON_W / 2 - 0.7, 0, 0.2);
  group.add(benchGroup);

  // Sleek Plaza Perimeter Guardrail transitioning cleanly to the dark horizon water
  const railMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.32 });
  const railZ = new THREE.Mesh(new THREE.BoxGeometry(35.8, 0.28, 0.18), railMat);
  railZ.position.set(0, 0.14, -21.9);
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 43.8), railMat);
  railL.position.set(-17.9, 0.14, 0);
  const railR = railL.clone();
  railR.position.x = 17.9;
  group.add(railZ, railL, railR);

  // --- 5. SCULPTURAL TAPERED CORNER LIGHT TOWERS WITH SLOW-ROTATING HOLOGRAPHIC RINGS! ---
  const towerHaloRings = [];
  const towerCoords = [[-10.4, -13.6], [10.4, -13.6], [-10.6, 11.4], [10.6, 11.4]];
  for (const [tx, tz] of towerCoords) {
    const tower = new THREE.Group();
    const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 1.4, 8), archMetalMat);
    basePlinth.position.y = 0.7;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.36, 10.6, 8), archMetalMat);
    shaft.position.y = 6.2;
    const head = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 0.42), archMetalMat);
    head.position.y = 11.6;
    const lampMat = new THREE.MeshStandardMaterial({
      color: theme.lampGlow,
      emissive: theme.lampGlow,
      emissiveIntensity: 0.72,
      roughness: 0.30,
    });
    ledStripMats.push(lampMat);
    const bulbs = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.44, 0.45), lampMat);
    bulbs.position.set(0, 11.58, 0.04);

    // Twin slow-rotating subtle holographic crown rings at tower top!
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.025, 6, 24), archLedMat);
    ringA.position.y = 12.25;
    ringA.rotation.x = Math.PI / 2;
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.02, 6, 20), archLedMat);
    ringB.position.y = 12.55;
    ringB.rotation.x = Math.PI / 2 + 0.35;
    towerHaloRings.push(ringA, ringB);

    tower.add(basePlinth, shaft, head, bulbs, ringA, ringB);
    tower.position.set(tx, 0, tz);
    tower.lookAt(0, 2, 0);
    group.add(tower);
  }

  // --- 6. MULTI-TIER CYBERPUNK SPIRE SKYLINE + DISTANT ORBITAL RING! ---
  const skylineGroup = new THREE.Group();
  const bldgTex = createBuildingTexture(theme.windowGlow);
  const bldgMat = new THREE.MeshStandardMaterial({
    color: theme.skylineColor,
    map: bldgTex,
    emissiveMap: bldgTex,
    emissive: theme.windowGlow,
    emissiveIntensity: 0.25,
    roughness: 0.65,
    metalness: 0.35,
  });
  for (let i = 0; i < 24; i++) {
    const ang = -Math.PI * 0.92 + (i / 23) * Math.PI * 1.84;
    const dist = 42 + (i % 3) * 7;
    const h = 10 + ((i * 7) % 20);
    const w = 4.2 + (i % 3) * 1.6;
    const bx = Math.sin(ang) * dist;
    const bz = -Math.cos(ang) * dist;

    const towerGrp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), bldgMat);
    base.position.y = h / 2 - 0.5;
    towerGrp.add(base);

    // Stepped upper tier + cyber antenna spire on taller buildings
    if (i % 2 === 0) {
      const upperH = 3.5 + (i % 4) * 1.6;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.64, upperH, w * 0.64), bldgMat);
      upper.position.y = h + upperH / 2 - 0.5;
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 3.8, 6), archMetalMat);
      spire.position.y = h + upperH + 1.4;
      towerGrp.add(upper, spire);
    }
    towerGrp.position.set(bx, 0, bz);
    towerGrp.rotation.y = -ang;
    skylineGroup.add(towerGrp);
  }
  group.add(skylineGroup);

  // Subtle giant distant orbital halo ring in the far sky for epic sci-fi depth!
  const orbitalRingMat = new THREE.MeshBasicMaterial({
    color: theme.neonLineHex,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const orbitalRing = new THREE.Mesh(new THREE.TorusGeometry(26, 0.14, 8, 64), orbitalRingMat);
  orbitalRing.position.set(0, 19, -58);
  orbitalRing.rotation.set(Math.PI * 0.38, 0.18, 0.1);
  group.add(orbitalRing);

  // --- 7. INTERACTIVE KITCHEN HOLOGRAPHIC ENTRY BARRIERS (BLUE & RED NVZ GATES!) ---
  const kitchenBarrierState = {
    blue: { timer: 0, mode: 'idle', unlocked: false },
    red: { timer: 0, mode: 'idle', unlocked: false },
  };
  function buildKitchenBarrier(zPos) {
    const mat = new THREE.MeshBasicMaterial({
      color: theme.neonKitchenHex,
      transparent: true,
      opacity: 0.03,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(COURT.WIDTH + 0.1, 0.58), mat);
    wall.position.set(0, 0.30, zPos);
    group.add(wall);
    return { mesh: wall, mat };
  }
  const kitchenBarriers = {
    blue: buildKitchenBarrier(COURT.KITCHEN_DEPTH),
    red: buildKitchenBarrier(-COURT.KITCHEN_DEPTH),
  };

  function flashKitchenBarrier(team, mode = 'locked') {
    const st = kitchenBarrierState[team];
    if (!st) return;
    st.mode = mode;
    st.timer = mode === 'unlock' ? 0.65 : 0.45;
    if (mode === 'unlock') st.unlocked = true;
    else if (mode === 'relock') st.unlocked = false;
  }

  function setKitchenUnlockedVisual(team, isUnlocked) {
    if (kitchenBarrierState[team]) {
      kitchenBarrierState[team].unlocked = isUnlocked;
    }
  }

  // --- PRO BALL LANDING RETICLE: Outer Ring + Shrinking Touchdown Countdown Ring + Inner Dot! ---
  const targetGroup = new THREE.Group();
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.54, 32),
    new THREE.MeshBasicMaterial({ color: 0xbfff00, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
  );
  outerRing.rotation.x = -Math.PI / 2;
  const countdownMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78,
  });
  const countdownRing = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.56, 32), countdownMat);
  countdownRing.rotation.x = -Math.PI / 2;
  countdownRing.position.y = 0.004;
  const innerDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 24),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
  );
  innerDot.rotation.x = -Math.PI / 2;
  targetGroup.add(outerRing, countdownRing, innerDot);
  targetGroup.position.set(0, 0.025, 0);
  targetGroup.visible = false;
  group.add(targetGroup);

  function setLandingCountdown(timeToBounce) {
    // Shrinks smoothly from 1.75x down to 0.35x right as ball touches the court -> effortless timing!
    const norm = Math.max(0, Math.min(1, timeToBounce / 1.05));
    const s = 0.35 + norm * 1.45;
    countdownRing.scale.setScalar(s);
    countdownMat.opacity = 0.28 + (1 - norm) * 0.68;
  }

  // Hawk-Eye Court Bounce Footprint Ripples (marks exact IN/OUT contact spot!)
  const bounceRipples = [];
  const rippleGeo = new THREE.RingGeometry(0.16, 0.26, 24);
  function spawnBounceRipple(x, z, inBounds = true) {
    const mat = new THREE.MeshBasicMaterial({
      color: inBounds ? 0x38bdf8 : 0xff3b30,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const m = new THREE.Mesh(rippleGeo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.028, z);
    group.add(m);
    bounceRipples.push({ mesh: m, mat, life: 0.55, maxLife: 0.55 });
  }

  // Real-Time Curved Aim Trajectory Preview + Opponent-Side Crosshair Landing Spot!
  const aimSegs = 22;
  const aimPositions = new Float32Array((aimSegs + 1) * 3);
  const aimGeo = new THREE.BufferGeometry();
  aimGeo.setAttribute('position', new THREE.BufferAttribute(aimPositions, 3));
  const aimMat = new THREE.LineBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.72 });
  const aimLine = new THREE.Line(aimGeo, aimMat);
  aimLine.frustumCulled = false;
  aimLine.visible = false;
  group.add(aimLine);

  const aimDot = new THREE.Group();
  const aimOuterMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  const aimOuter = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.40, 24), aimOuterMat);
  aimOuter.rotation.x = -Math.PI / 2;
  const aimCrossA = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.045), aimOuterMat);
  aimCrossA.rotation.x = -Math.PI / 2;
  const aimCrossB = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.56), aimOuterMat);
  aimCrossB.rotation.x = -Math.PI / 2;
  aimDot.add(aimOuter, aimCrossA, aimCrossB);
  aimDot.position.y = 0.032;
  aimDot.visible = false;
  group.add(aimDot);

  // Diagonal Service Box Highlight
  const boxW = COURT.HALF_W - 0.12;
  const boxL = COURT.HALF_L - COURT.KITCHEN_DEPTH - 0.12;
  const serviceBoxHighlight = new THREE.Mesh(
    new THREE.PlaneGeometry(boxW, boxL),
    new THREE.MeshBasicMaterial({ color: 0xdfff36, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  serviceBoxHighlight.rotation.x = -Math.PI / 2;
  serviceBoxHighlight.position.set(0, 0.022, 0);
  serviceBoxHighlight.visible = false;
  group.add(serviceBoxHighlight);

  // --- 8. UPGRADED 3D CRYSTALLINE CRYO FREEZE FIELD (ICE SPIKES + SNOWFLAKE RUNE + FLOATING CRYSTALS!) ---
  function createFrostRuneTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const cx = 256, cy = 256;
    const rad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 248);
    rad.addColorStop(0.0, 'rgba(224, 248, 255, 0.72)');
    rad.addColorStop(0.45, 'rgba(0, 225, 255, 0.42)');
    rad.addColorStop(0.84, 'rgba(14, 165, 233, 0.28)');
    rad.addColorStop(1.0, 'rgba(0, 245, 255, 0.0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 512, 512);

    // Crisp geometric 6-point crystal frost rune & radiating ice cracks
    ctx.strokeStyle = 'rgba(224, 248, 255, 0.88)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ex = cx + Math.cos(a) * 228;
      const ey = cy + Math.sin(a) * 228;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      // Branching snowflake chevrons
      for (const frac of [0.42, 0.72]) {
        const bx = cx + Math.cos(a) * 228 * frac;
        const by = cy + Math.sin(a) * 228 * frac;
        for (const sgn of [-1, 1]) {
          const ba = a + sgn * 0.65;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(ba) * 38, by + Math.sin(ba) * 38);
          ctx.stroke();
        }
      }
    }
    // Inner & outer frost hexagons
    for (const r of [92, 184]) {
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createLavaCraterTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const rad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
    rad.addColorStop(0.0, 'rgba(255, 240, 140, 0.95)');
    rad.addColorStop(0.32, 'rgba(255, 90, 20, 0.78)');
    rad.addColorStop(0.72, 'rgba(180, 30, 10, 0.35)');
    rad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(255, 230, 110, 0.95)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.15;
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.lineTo(128 + Math.cos(a + 0.18) * 62, 128 + Math.sin(a + 0.18) * 62);
      ctx.lineTo(128 + Math.cos(a - 0.12) * 116, 128 + Math.sin(a - 0.12) * 116);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const iceZone = new THREE.Group();
  iceZone.position.set(0, 0.03, 0);
  iceZone.visible = false;

  const iceFloor = new THREE.Mesh(
    new THREE.CircleGeometry(2.55, 36),
    new THREE.MeshBasicMaterial({
      map: createFrostRuneTexture(),
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  iceFloor.rotation.x = -Math.PI / 2;
  iceZone.add(iceFloor);

  const iceRim = new THREE.Mesh(
    new THREE.RingGeometry(2.32, 2.52, 6),
    new THREE.MeshBasicMaterial({
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  iceRim.rotation.x = -Math.PI / 2;
  iceRim.position.y = 0.008;
  iceZone.add(iceRim);

  // 14 Translucent Faceted 3D Ice Crystal Spikes erupting upward around the frost perimeter!
  const iceSpikeMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x00d9ff,
    emissiveIntensity: 0.85,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.88,
  });
  const iceSpikesGroup = new THREE.Group();
  const iceSpikes = [];
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + (i % 2) * 0.08;
    const isTall = i % 2 === 0;
    const h = isTall ? 0.88 + (i % 3) * 0.14 : 0.52 + (i % 2) * 0.14;
    const r = isTall ? 0.17 : 0.12;
    const spikeGeo = new THREE.ConeGeometry(r, h, 5);
    spikeGeo.translate(0, h / 2, 0); // pivot at base so it erupts straight out of the floor!
    const spike = new THREE.Mesh(spikeGeo, iceSpikeMat);
    const dist = isTall ? 2.26 : 1.92;
    spike.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
    // Tilt dramatically outward like shattered glacial crystals
    spike.rotation.y = -ang;
    spike.rotation.z = -0.34 - (i % 3) * 0.08;
    iceSpikesGroup.add(spike);
    iceSpikes.push(spike);
  }
  iceZone.add(iceSpikesGroup);

  // 8 Levitating Floating Frost Crystal Shards orbiting gently above the ice field
  const floatCrystalGeo = new THREE.OctahedronGeometry(0.11, 0);
  const floatCrystalMat = new THREE.MeshBasicMaterial({
    color: 0xe0f7ff,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const iceFloatCrystals = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(floatCrystalGeo, floatCrystalMat);
    iceZone.add(m);
    iceFloatCrystals.push({ mesh: m, phase: (i / 8) * Math.PI * 2, r: 0.75 + (i % 3) * 0.58, yBase: 0.45 + (i % 4) * 0.24 });
  }
  group.add(iceZone);

  let iceEruptTimer = 0;
  function triggerIceEruption(x, z) {
    iceZone.position.set(x, 0.03, z);
    iceZone.visible = true;
    iceEruptTimer = 0.34;
    iceSpikesGroup.scale.set(1, 0.04, 1);
    spawnSkillShockwave(x, z, 0x00f5ff, 3.6, 0.52);
    spawnSkillShockwave(x, z, 0xe0f7ff, 2.4, 0.36);
  }

  // --- TRANSIENT 3D SKILL IMPACT VFX POOL (SHOCKWAVES, INFERNO LAVA CRATERS, PHANTOM WARP PORTALS!) ---
  const transientVfx = [];
  const lavaCraterTex = createLavaCraterTexture();

  function spawnSkillShockwave(x, z, colorHex, maxScale = 3.2, duration = 0.45) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.56, 32), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.045, z);
    group.add(mesh);
    transientVfx.push({ kind: 'shock', mesh, mat, life: duration, maxLife: duration, maxScale });
  }

  function spawnInfernoImpact(x, z) {
    // Cracked Glowing Molten Lava Crater on floor
    const craterMat = new THREE.MeshBasicMaterial({
      map: lavaCraterTex,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const crater = new THREE.Mesh(new THREE.CircleGeometry(1.75, 28), craterMat);
    crater.rotation.x = -Math.PI / 2;
    crater.position.set(x, 0.036, z);
    group.add(crater);
    transientVfx.push({ kind: 'crater', mesh: crater, mat: craterMat, life: 1.65, maxLife: 1.65 });

    // Vertical blazing fire plasma cone burst!
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xff5500,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flameGeo = new THREE.ConeGeometry(0.72, 2.2, 16, 1, true);
    flameGeo.translate(0, 1.1, 0);
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(x, 0.04, z);
    group.add(flame);
    transientVfx.push({ kind: 'flame', mesh: flame, mat: flameMat, life: 0.42, maxLife: 0.42 });

    spawnSkillShockwave(x, z, 0xff4d2e, 4.2, 0.48);
    spawnSkillShockwave(x, z, 0xfacc15, 2.8, 0.34);
  }

  function spawnWarpPortal(x, y, z, colorHex = 0xd946ef) {
    const pGrp = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 10, 28), ringMat);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x00f5ff,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.58, 24), innerMat);
    pGrp.add(ring, disc);
    pGrp.position.set(x, Math.max(0.55, y), z);
    group.add(pGrp);
    transientVfx.push({ kind: 'portal', mesh: pGrp, mat: ringMat, mat2: innerMat, life: 0.52, maxLife: 0.52 });
  }

  function spawnVoltShockwave(x, z) {
    spawnSkillShockwave(x, z, 0xffe600, 3.8, 0.44);
    spawnSkillShockwave(x, z, 0x38bdf8, 2.5, 0.32);
  }

  // --- 8. ELECTRIFIED VOLT SHOCKFIELD (THUNDER STRIKE LANDING ZONE!) ---
  const voltZone = new THREE.Group();
  voltZone.position.set(0, 0.032, 0);
  voltZone.visible = false;
  const voltDisc = new THREE.Mesh(
    new THREE.CircleGeometry(2.25, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  voltDisc.rotation.x = -Math.PI / 2;
  const voltRingOuter = new THREE.Mesh(
    new THREE.RingGeometry(2.08, 2.28, 32),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  voltRingOuter.rotation.x = -Math.PI / 2;
  const voltRingInner = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.28, 6),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  voltRingInner.rotation.x = -Math.PI / 2;
  voltRingInner.position.y = 0.006;

  // 8 crackling surface electric arcs inside the shockfield
  const arcPts = new Float32Array(8 * 4 * 3);
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPts, 3));
  const voltArcLines = new THREE.LineSegments(
    arcGeo,
    new THREE.LineBasicMaterial({ color: 0xfff066, transparent: true, opacity: 0.92 })
  );
  voltZone.add(voltDisc, voltRingOuter, voltRingInner, voltArcLines);
  group.add(voltZone);

  function refreshVoltArcs() {
    const arr = arcGeo.attributes.position.array;
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2 + Math.random() * 0.3;
      const midA = a0 + (Math.random() - 0.5) * 0.5;
      const midR = 0.85 + Math.random() * 0.65;
      const endA = a0 + (Math.random() - 0.5) * 0.35;
      const idx = i * 12;
      arr[idx] = Math.cos(a0) * 0.35; arr[idx + 1] = 0.04; arr[idx + 2] = Math.sin(a0) * 0.35;
      arr[idx + 3] = Math.cos(midA) * midR; arr[idx + 4] = 0.14; arr[idx + 5] = Math.sin(midA) * midR;
      arr[idx + 6] = Math.cos(midA) * midR; arr[idx + 7] = 0.14; arr[idx + 8] = Math.sin(midA) * midR;
      arr[idx + 9] = Math.cos(endA) * 2.15; arr[idx + 10] = 0.04; arr[idx + 11] = Math.sin(endA) * 2.15;
    }
    arcGeo.attributes.position.needsUpdate = true;
  }
  refreshVoltArcs();
  let voltArcTimer = 0;

  scene.add(group);

  function applyTheme(themeId) {
    const t = getCourtTheme(themeId);
    scene.fog = new THREE.Fog(t.fogColor, 38, 98);
    skyMat.map?.dispose();
    skyMat.map = createSkyTexture(t);
    skyMat.needsUpdate = true;

    courtMat.map?.dispose();
    courtMat.map = createCourtSurfaceTexture(t);
    courtMat.needsUpdate = true;

    plazaMat.map?.dispose();
    plazaMat.map = createPlazaTexture(t.deckColor, t.neonLineHex);
    plazaMat.needsUpdate = true;

    netMat.map?.dispose();
    netMat.map = createNetTexture(t.neonNetHex);
    netMat.needsUpdate = true;

    bldgMat.map?.dispose();
    const newBldgTex = createBuildingTexture(t.windowGlow);
    bldgMat.map = newBldgTex;
    bldgMat.emissiveMap = newBldgTex;
    bldgMat.emissive.setHex(t.windowGlow);
    bldgMat.color.setHex(t.skylineColor);
    bldgMat.needsUpdate = true;

    neonOuterMat.color.setHex(t.neonLineHex);
    neonOuterMat.emissive.setHex(t.neonLineHex);
    neonOuterHaloMat.color.setHex(t.neonLineHex);
    neonKitchenMat.color.setHex(t.neonKitchenHex);
    neonKitchenMat.emissive.setHex(t.neonKitchenHex);
    neonKitchenHaloMat.color.setHex(t.neonKitchenHex);
    for (const barrier of Object.values(kitchenBarriers)) barrier.mat.color.setHex(t.neonKitchenHex);
    netTapeMat.color.setHex(t.neonNetHex);
    netTapeMat.emissive.setHex(t.neonNetHex);

    waterMat.color.setHex(t.waterColor);
    apronMat.map.dispose();
    apronMat.map = createApronTexture(t);
    sun.color.setHex(t.sunColor);
    sun.intensity = t.sunIntensity;
    hemi.color.setHex(t.hemiSky);
    hemi.groundColor.setHex(t.hemiGround);
    for (const lm of ledStripMats) {
      lm.color.setHex(t.lampGlow);
      lm.emissive.setHex(t.lampGlow);
    }
    orbitalRingMat.color.setHex(t.neonLineHex);
  }

  function updateAimPreview(visible, startX, startZ, targetX, targetZ, curveX = 0, colorHex = 0x00f5ff) {
    aimLine.visible = visible;
    aimDot.visible = visible;
    if (!visible) return;
    aimMat.color.setHex(colorHex);
    aimOuterMat.color.setHex(colorHex);
    aimDot.position.set(targetX, 0.032, targetZ);

    const arr = aimGeo.attributes.position.array;
    for (let i = 0; i <= aimSegs; i++) {
      const t = i / aimSegs;
      const bend = -curveX * 0.12 * t * (1 - t);
      const px = startX + (targetX - startX) * t + bend;
      const pz = startZ + (targetZ - startZ) * t;
      const py = 0.12 + Math.sin(t * Math.PI) * 1.15;
      arr[i * 3] = px;
      arr[i * 3 + 1] = py;
      arr[i * 3 + 2] = pz;
    }
    aimGeo.attributes.position.needsUpdate = true;
  }

  return {
    group,
    targetRing: targetGroup,
    targetOuterMat: outerRing.material,
    serviceBoxHighlight,
    iceZone,
    voltZone,
    applyTheme,
    updateAimPreview,
    setLandingCountdown,
    spawnBounceRipple,
    triggerIceEruption,
    spawnInfernoImpact,
    spawnWarpPortal,
    spawnVoltShockwave,
    updateJumbotron,
    flashKitchenBarrier,
    setKitchenUnlockedVisual,
    setFarStandVisible(visible) {
      farStand.visible = visible;
      farCrowdInst.visible = visible;
      jumboGroup.visible = visible;
    },
    update(dt, time, cheerTimer = 0) {
      if (targetGroup.visible) {
        const baseScale = targetGroup.userData.baseScale || 1.0;
        const pulse = baseScale * (1 + Math.sin(time * 12) * 0.06);
        targetGroup.scale.set(pulse, 1, pulse);
      }
      for (let i = bounceRipples.length - 1; i >= 0; i--) {
        const br = bounceRipples[i];
        br.life -= dt;
        if (br.life <= 0) {
          group.remove(br.mesh);
          br.mat.dispose();
          bounceRipples.splice(i, 1);
          continue;
        }
        const p = 1 - br.life / br.maxLife;
        br.mesh.scale.setScalar(1 + p * 3.2);
        br.mat.opacity = (1 - p) * 0.85;
      }
      if (serviceBoxHighlight.visible) {
        serviceBoxHighlight.material.opacity = 0.28 + Math.sin(time * 4) * 0.045;
      }
      if (iceZone.visible) {
        iceFloor.rotation.z += dt * 0.45;
        iceRim.rotation.z -= dt * 0.65;
        if (iceEruptTimer > 0) {
          iceEruptTimer = Math.max(0, iceEruptTimer - dt);
          const ep = 1 - iceEruptTimer / 0.34;
          // Snappy elastic ice-crystal burst out of the court floor!
          const yScale = ep < 0.72 ? (ep / 0.72) * 1.15 : 1.15 - ((ep - 0.72) / 0.28) * 0.15;
          iceSpikesGroup.scale.set(1, Math.max(0.05, yScale), 1);
        } else {
          iceSpikesGroup.scale.set(1, 1, 1);
        }
        for (const fc of iceFloatCrystals) {
          const a = time * 1.4 + fc.phase;
          fc.mesh.position.set(Math.cos(a) * fc.r, fc.yBase + Math.sin(time * 3.2 + fc.phase) * 0.16, Math.sin(a) * fc.r);
          fc.mesh.rotation.x += dt * 2.2;
          fc.mesh.rotation.y += dt * 1.8;
        }
      }

      // Update transient 3D Skill Impact VFX (Frost Shockwaves, Lava Craters, Plasma Flames, Warp Portals!)
      for (let i = transientVfx.length - 1; i >= 0; i--) {
        const v = transientVfx[i];
        v.life -= dt;
        if (v.life <= 0) {
          group.remove(v.mesh);
          v.mat?.dispose();
          v.mat2?.dispose();
          if (v.mesh.geometry) v.mesh.geometry.dispose();
          transientVfx.splice(i, 1);
          continue;
        }
        const p = 1 - v.life / v.maxLife;
        if (v.kind === 'shock') {
          v.mesh.scale.setScalar(0.5 + p * v.maxScale);
          v.mat.opacity = (1 - p) * 0.92;
        } else if (v.kind === 'crater') {
          v.mesh.scale.setScalar(0.75 + Math.min(0.32, p * 1.6));
          v.mat.opacity = p < 0.55 ? 0.92 : (1 - (p - 0.55) / 0.45) * 0.92;
        } else if (v.kind === 'flame') {
          v.mesh.scale.set(1 + p * 0.85, 0.35 + Math.sin(p * Math.PI) * 1.25, 1 + p * 0.85);
          v.mesh.rotation.y += dt * 7;
          v.mat.opacity = (1 - p) * 0.82;
        } else if (v.kind === 'portal') {
          const sc = p < 0.25 ? 0.2 + (p / 0.25) * 1.05 : 1.25 - ((p - 0.25) / 0.75) * 0.55;
          v.mesh.scale.setScalar(Math.max(0.05, sc));
          v.mesh.rotation.z += dt * 6.5;
          v.mat.opacity = (1 - p) * 0.95;
          if (v.mat2) v.mat2.opacity = (1 - p) * 0.48;
        }
      }
      if (voltZone.visible) {
        voltRingOuter.rotation.z += dt * 2.4;
        voltRingInner.rotation.z -= dt * 3.6;
        voltArcTimer -= dt;
        if (voltArcTimer <= 0) {
          voltArcTimer = 0.07;
          refreshVoltArcs();
        }
      }
      // Subtle slow animations on tower halo rings & distant orbital ring
      for (let i = 0; i < towerHaloRings.length; i++) {
        towerHaloRings[i].rotation.z += dt * (i % 2 === 0 ? 0.45 : -0.75);
      }
      orbitalRing.rotation.z += dt * 0.04;

      // Subtle living crowd cheer wave when a point is scored
      if (cheerTimer > 0) {
        for (let i = 0; i < farCrowdSeeds.length; i++) {
          const s = farCrowdSeeds[i];
          const hop = Math.abs(Math.sin(time * 10 + s.phase)) * 0.24;
          dummy.position.set(s.x, s.y + hop, s.z);
          dummy.scale.set(1, 1.25 + hop * 0.4, 1);
          dummy.updateMatrix();
          farCrowdInst.setMatrixAt(i, dummy.matrix);
        }
        farCrowdInst.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < sideCrowdSeeds.length; i++) {
          const s = sideCrowdSeeds[i];
          const hop = Math.abs(Math.sin(time * 10 + s.phase)) * 0.24;
          dummy.position.set(s.x, s.y + hop, s.z);
          dummy.scale.set(1, 1.25 + hop * 0.4, 1);
          dummy.updateMatrix();
          sideCrowdInst.setMatrixAt(i, dummy.matrix);
        }
        sideCrowdInst.instanceMatrix.needsUpdate = true;
      }

      // Kitchen holographic entry barrier feedback
      for (const side of ['blue', 'red']) {
        const st = kitchenBarrierState[side];
        const b = kitchenBarriers[side];
        if (st.timer > 0) {
          st.timer = Math.max(0, st.timer - dt);
          if (st.mode === 'unlock') {
            b.mat.color.setHex(0x10b981);
            b.mat.opacity = (st.timer / 0.65) * 0.42;
            b.mesh.scale.y = Math.max(0.05, st.timer / 0.65);
          } else {
            b.mat.color.setHex(0xff3b7f);
            b.mat.opacity = 0.10 + (st.timer / 0.45) * 0.36;
            b.mesh.scale.y = 1;
          }
        } else {
          b.mesh.scale.y = 0.01;
          b.mat.opacity = 0;
        }
      }
    },
  };
}
