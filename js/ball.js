// Cyber Neon-Rim Perforated Pickleball + Dynamic PointLight + Glowing Ribbon Trail + USAP Net-Cord Physics
import * as THREE from 'three';
import { COURT, PHYSICS } from './config.js';

function createNeonBallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Sleek dark carbon-lime polymer base so glowing neon holes & neon rim POP!
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 128);

  // Glowing neon equator circuit line
  ctx.strokeStyle = '#a3ff12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(256, 64);
  ctx.stroke();

  // 32 Perforated Pickleball Holes with Glowing Neon Rim Rings!
  const rows = [
    { y: 22, count: 6, r: 7 },
    { y: 46, count: 10, r: 7.5 },
    { y: 82, count: 10, r: 7.5 },
    { y: 106, count: 6, r: 7 },
  ];
  for (const row of rows) {
    for (let i = 0; i < row.count; i++) {
      const x = ((i + 0.5) / row.count) * 256;
      // Glowing neon hole rim
      ctx.fillStyle = '#bfff00';
      ctx.beginPath();
      ctx.arc(x, row.y, row.r + 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Deep hollow core
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.arc(x, row.y, row.r - 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Pickleball {
  constructor(scene) {
    this.scene = scene;
    this.pos = new THREE.Vector3(0, 1.0, 5.2);
    this.vel = new THREE.Vector3(0, 0, 0);
    this.active = false;

    this.curveAccelX = 0;
    this.extraGravity = 0;
    this.spinType = 'none'; // 'none' | 'curve' | 'topspin' | 'slice'
    this.skillTag = null;
    this.isPopUp = false;
    this.shotKind = 'drive';
    this.lastHitTeam = null;
    this.lastHitSlot = null;
    this.bouncesOnSide = 0;
    this.rallyHits = 0;
    this.hasCrossedNet = false;

    // Perforated Cyber Pickleball + Crisp Glowing NEON RIM HALO SHELL!
    const ballTex = createNeonBallTexture();
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(PHYSICS.BALL_RADIUS, 20, 16),
      new THREE.MeshStandardMaterial({
        map: ballTex,
        emissiveMap: ballTex,
        emissive: 0xbfff00,
        emissiveIntensity: 0.95,
        roughness: 0.25,
        metalness: 0.2,
      })
    );
    this.mesh.castShadow = true;

    // Crisp Neon Glowing Edge Rim (Inverted BackSide shell!)
    this.neonRimMat = new THREE.MeshBasicMaterial({
      color: 0xbfff00,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.95,
    });
    this.neonRim = new THREE.Mesh(
      new THREE.SphereGeometry(PHYSICS.BALL_RADIUS * 1.24, 18, 14),
      this.neonRimMat
    );
    this.mesh.add(this.neonRim);

    // Tight soft additive glow halo
    this.outerHaloMat = new THREE.MeshBasicMaterial({
      color: 0xbfff00,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.outerHalo = new THREE.Mesh(
      new THREE.SphereGeometry(PHYSICS.BALL_RADIUS * 1.44, 14, 12),
      this.outerHaloMat
    );
    this.mesh.add(this.outerHalo);

    // Dynamic PointLight attached to the ball -> gentle subtle floor glow (eye-friendly!)
    this.ballLight = new THREE.PointLight(0xbfff00, 1.35, 5.0, 2.0);
    this.mesh.add(this.ballLight);

    scene.add(this.mesh);

    // Glowing ground shadow ring + subtle vertical height-drop laser tether (reads 3D height effortlessly!)
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.22, 18),
      new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.55 })
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.018;
    scene.add(this.shadow);

    this.dropLinePositions = new Float32Array(6);
    this.dropLineGeo = new THREE.BufferGeometry();
    this.dropLineGeo.setAttribute('position', new THREE.BufferAttribute(this.dropLinePositions, 3));
    this.dropLineMat = new THREE.LineBasicMaterial({ color: 0xbfff00, transparent: true, opacity: 0.32 });
    this.dropLine = new THREE.Line(this.dropLineGeo, this.dropLineMat);
    this.dropLine.frustumCulled = false;
    this.dropLine.visible = false;
    scene.add(this.dropLine);

    // Continuous Glowing Neon Ribbon Trail
    this.trailLength = 24;
    this.trailPoints = [];
    this.ribbonPositions = new Float32Array(this.trailLength * 2 * 3);
    const indices = [];
    for (let i = 0; i < this.trailLength - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    this.ribbonGeo = new THREE.BufferGeometry();
    this.ribbonGeo.setAttribute('position', new THREE.BufferAttribute(this.ribbonPositions, 3));
    this.ribbonGeo.setIndex(indices);
    this.ribbonMat = new THREE.MeshBasicMaterial({
      color: 0xbfff00,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.ribbonMesh = new THREE.Mesh(this.ribbonGeo, this.ribbonMat);
    this.ribbonMesh.frustumCulled = false;
    this.ribbonMesh.visible = false;
    scene.add(this.ribbonMesh);

    this.particles = [];
    this.particleGeo = new THREE.SphereGeometry(0.08, 6, 6);

    // --- 3D LIGHTNING SKILL VFX: In-flight Z-Zigzag Electric Trail + Sky-to-Court Thunder Bolts! ---
    this.voltRebuildTimer = 0;
    this.voltCoreMesh = null;
    this.voltHaloMesh = null;
    this.voltCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96 });
    this.voltHaloMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.lightningBolts = [];
    this.strikeFlashLight = new THREE.PointLight(0xfff066, 0, 18, 1.5);
    this.strikeFlashLight.position.set(0, 3, 0);
    this.strikeFlashTimer = 0;
    scene.add(this.strikeFlashLight);

    // --- PHANTOM MIRAGE: 2 HOLOGRAPHIC DECOY BALLS + MID-AIR DIMENSIONAL WARP! ---
    this.mirageDecoys = [];
    this.phantomWarp = null; // { targetX, targetZ, shiftX, triggered, onWarp }
  }

  _clearMirageDecoys() {
    for (const d of this.mirageDecoys) {
      this.scene.remove(d.mesh);
      d.mesh.geometry.dispose();
      d.mesh.material.dispose();
      this.scene.remove(d.trailLine);
      d.trailGeo.dispose();
      d.trailMat.dispose();
    }
    this.mirageDecoys = [];
    this.phantomWarp = null;
  }

  // Spawns 2 translucent neon-magenta/cyan holographic decoy balls splitting left/right + arms mid-air warp!
  spawnPhantomMirage(finalTx, finalTz, flightTime, warpShiftX, onWarpCb) {
    this._clearMirageDecoys();
    const g = PHYSICS.GRAVITY + this.extraGravity;
    const t = Math.max(0.45, flightTime);
    const decoyTargets = [
      Math.max(-COURT.HALF_W + 0.5, Math.min(COURT.HALF_W - 0.5, -finalTx * 0.92)),
      Math.max(-COURT.HALF_W + 0.5, Math.min(COURT.HALF_W - 0.5, finalTx * 0.15)),
    ];

    for (let i = 0; i < decoyTargets.length; i++) {
      const dtx = decoyTargets[i];
      const dtz = finalTz * (0.86 + i * 0.1);
      const col = i === 0 ? 0xe879f9 : 0x00f5ff;
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(PHYSICS.BALL_RADIUS * 1.18, 14, 12), mat);
      mesh.position.copy(this.pos);
      this.scene.add(mesh);

      const trailPts = new Float32Array(12 * 3);
      for (let k = 0; k < 12; k++) {
        trailPts[k * 3] = this.pos.x;
        trailPts[k * 3 + 1] = this.pos.y;
        trailPts[k * 3 + 2] = this.pos.z;
      }
      const trailGeo = new THREE.BufferGeometry();
      trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPts, 3));
      const trailMat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.65 });
      const trailLine = new THREE.Line(trailGeo, trailMat);
      trailLine.frustumCulled = false;
      this.scene.add(trailLine);

      const vx = (dtx - this.pos.x) / t;
      const vz = (dtz - this.pos.z) / t;
      const vy = (PHYSICS.BALL_RADIUS - this.pos.y + 0.5 * g * t * t) / t;
      this.mirageDecoys.push({
        mesh,
        pos: this.pos.clone(),
        vel: new THREE.Vector3(vx, vy, vz),
        g,
        trailLine,
        trailGeo,
        trailMat,
        history: [],
        life: t * 0.54, // shatter cleanly right as they cross the net!
        col,
      });
    }

    this.phantomWarp = {
      finalTx,
      finalTz,
      shiftX: warpShiftX,
      triggered: false,
      onWarp: onWarpCb,
    };
  }

  _clearVoltFlightArc() {
    if (this.voltCoreMesh) {
      this.scene.remove(this.voltCoreMesh);
      this.voltCoreMesh.geometry.dispose();
      this.voltCoreMesh = null;
    }
    if (this.voltHaloMesh) {
      this.scene.remove(this.voltHaloMesh);
      this.voltHaloMesh.geometry.dispose();
      this.voltHaloMesh = null;
    }
  }

  _rebuildVoltFlightArc() {
    this._clearVoltFlightArc();
    if (!this.active || this.skillTag !== 'volt_zone' || this.trailPoints.length < 3) return;
    const sampleCount = Math.min(10, this.trailPoints.length);
    const pts = [];
    for (let i = 0; i < sampleCount; i++) {
      const idx = Math.floor((i / (sampleCount - 1)) * (this.trailPoints.length - 1));
      const p = this.trailPoints[idx].clone();
      if (i > 0 && i < sampleCount - 1) {
        const amp = 0.24 * (1 - i / sampleCount);
        p.x += (Math.random() - 0.5) * amp * 2;
        p.y += (Math.random() - 0.5) * amp * 1.4;
      }
      pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    this.voltCoreMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.036, 5, false), this.voltCoreMat);
    this.voltHaloMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.105, 6, false), this.voltHaloMat);
    this.scene.add(this.voltCoreMesh, this.voltHaloMesh);
  }

  // 3D Sky-to-Court Jagged Thunderbolt Strike (12-segment main pillar + 3 forked branches + flash light!)
  spawnLightningStrike(x, z, startY = 14.0, scale = 1.0) {
    const boltGroup = new THREE.Group();
    const segs = 12;
    const mainPts = [];
    for (let i = 0; i <= segs; i++) {
      const f = i / segs;
      const y = startY * (1 - f) + 0.04;
      const spread = (i === 0 || i === segs ? 0 : 0.75 * scale) * Math.sin(f * Math.PI);
      mainPts.push(new THREE.Vector3(x + (Math.random() - 0.5) * spread * 2, y, z + (Math.random() - 0.5) * spread * 2));
    }
    const mainCurve = new THREE.CatmullRomCurve3(mainPts);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1.0 });
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreGeo = new THREE.TubeGeometry(mainCurve, 18, 0.10 * scale, 6, false);
    const outerGeo = new THREE.TubeGeometry(mainCurve, 18, 0.28 * scale, 6, false);
    boltGroup.add(new THREE.Mesh(coreGeo, coreMat), new THREE.Mesh(outerGeo, outerMat));

    const geos = [coreGeo, outerGeo];
    // 3 jagged forked branches shooting off the main thunderbolt!
    for (let b = 0; b < 3; b++) {
      const anchor = mainPts[3 + b * 2];
      const bPts = [anchor.clone()];
      const dirX = (Math.random() > 0.5 ? 1 : -1) * (0.6 + Math.random() * 1.1) * scale;
      const dirZ = (Math.random() - 0.5) * 1.4 * scale;
      for (let k = 1; k <= 4; k++) {
        const kf = k / 4;
        bPts.push(
          new THREE.Vector3(
            anchor.x + dirX * kf + (Math.random() - 0.5) * 0.35,
            Math.max(0.2, anchor.y - kf * 2.8 * scale),
            anchor.z + dirZ * kf + (Math.random() - 0.5) * 0.35
          )
        );
      }
      const bCurve = new THREE.CatmullRomCurve3(bPts);
      const bGeo = new THREE.TubeGeometry(bCurve, 8, 0.048 * scale, 5, false);
      geos.push(bGeo);
      boltGroup.add(new THREE.Mesh(bGeo, coreMat));
    }

    this.scene.add(boltGroup);
    this.lightningBolts.push({ group: boltGroup, geos, mats: [coreMat, outerMat], life: 0.34, maxLife: 0.34 });

    // Brief dramatic lightning flash light (decays cleanly over 0.22s!)
    this.strikeFlashLight.position.set(x, 3.2, z);
    this.strikeFlashLight.intensity = 10.0 * scale;
    this.strikeFlashTimer = 0.22;

    this.spawnBurst(x, 0.25, z, 0xfacc15, 22, 8.2);
    this.spawnBurst(x, 0.25, z, 0x38bdf8, 10, 6.4);
  }

  resetToServer(player) {
    this.active = false;
    const zOffset = player.team === 'blue' ? -0.42 : 0.42;
    this.pos.set(player.x + 0.3, 1.05, player.z + zOffset);
    this.vel.set(0, 0, 0);
    this.curveAccelX = 0;
    this.extraGravity = 0;
    this.spinType = 'none';
    this.skillTag = null;
    this.isPopUp = false;
    this.shotKind = 'serve';
    this.bouncesOnSide = 0;
    this.rallyHits = 0;
    this.hasCrossedNet = false;
    this.lastHitTeam = player.team;
    this.lastHitSlot = player.slotId;
    this.trailPoints = [];
    this._clearVoltFlightArc();
    this._clearMirageDecoys();
    this._setBallStyle(null);
    this.syncVisuals();
  }

  _setBallStyle(skillTag) {
    let neonHex = 0xbfff00; // Default glowing electric neon-lime!
    let intensity = 1.4;

    if (skillTag === 'inferno_smash') {
      neonHex = 0xff3b00;
      intensity = 2.4;
    } else if (skillTag === 'phantom_curve') {
      neonHex = 0xe879f9;
      intensity = 2.2;
    } else if (skillTag === 'cryo_freeze') {
      neonHex = 0x00f5ff;
      intensity = 2.2;
    } else if (skillTag === 'volt_zone') {
      neonHex = 0xffe600;
      intensity = 2.4;
    } else if (this.isPopUp) {
      neonHex = 0xff2e63;
      intensity = 2.0;
    } else if (this.shotKind === 'dink') {
      neonHex = 0x00ffaa;
      intensity = 1.3;
    } else if (this.spinType === 'slice') {
      neonHex = 0x38bdf8;
      intensity = 1.65;
    } else if (this.spinType === 'topspin') {
      neonHex = 0xa855f7;
      intensity = 1.8;
    } else if (this.spinType === 'curve' || Math.abs(this.curveAccelX) > 6) {
      neonHex = 0xd946ef;
      intensity = 1.85;
    } else if (this.shotKind === 'smash' || this.rallyHits >= 8) {
      neonHex = 0xff6b00;
      intensity = 2.1;
    } else if (this.rallyHits >= 4) {
      neonHex = 0xffe600;
      intensity = 1.7;
    }

    this.mesh.material.emissive.setHex(neonHex);
    this.mesh.material.emissiveIntensity = intensity;
    this.neonRimMat.color.setHex(neonHex);
    this.outerHaloMat.color.setHex(neonHex);
    this.ballLight.color.setHex(neonHex);
    this.ribbonMat.color.setHex(neonHex);
    this.dropLineMat.color.setHex(neonHex);
  }

  launchToTarget(tx, tz, flightTime, opts = {}) {
    const {
      extraGravity = 0,
      curveAccelX = 0,
      spinType = 'none',
      skillTag = null,
      isPopUp = false,
      shotKind = 'drive',
      team = 'blue',
      slotId = 0,
    } = opts;

    let g = PHYSICS.GRAVITY + extraGravity;
    let t = Math.max(0.32, flightTime);

    // Net-clearance guarantee: if crossing the net (z = 0), ensure the exact parabola clears the net tape
    // without clipping the cord and rocketing out of bounds, while still landing precisely on (tx, tz)!
    if (this.pos.z * tz < 0) {
      const z0Abs = Math.abs(this.pos.z);
      const tzAbs = Math.abs(tz);
      const f = z0Abs / (z0Abs + tzAbs); // fraction of flight time at z = 0
      const reqNetY =
        shotKind === 'dink'
          ? COURT.NET_HEIGHT_CENTER + 0.14
          : shotKind === 'smash' || shotKind === 'fever'
          ? COURT.NET_HEIGHT_SIDE + 0.13
          : COURT.NET_HEIGHT_SIDE + 0.18;
      const yLinear = this.pos.y * (1 - f) + PHYSICS.BALL_RADIUS * f;
      const yAtNet = yLinear + 0.5 * g * t * t * f * (1 - f);
      if (yAtNet < reqNetY && f > 0.04 && f < 0.96) {
        let gNeeded = (2 * (reqNetY - yLinear)) / (t * t * f * (1 - f));
        // If ball is very low and flight time very short, extend flight time slightly so gravity stays natural
        if (gNeeded > 42) {
          const scale = Math.sqrt(gNeeded / 42);
          t = Math.min(1.1, t * scale);
          gNeeded = (2 * (reqNetY - yLinear)) / (t * t * f * (1 - f));
        }
        g = Math.max(g, gNeeded);
      }
    }

    const vx = (tx - this.pos.x - 0.5 * curveAccelX * t * t) / t;
    const vz = (tz - this.pos.z) / t;
    const vy = (PHYSICS.BALL_RADIUS - this.pos.y + 0.5 * g * t * t) / t;

    this.vel.set(vx, vy, vz);
    this.extraGravity = g - PHYSICS.GRAVITY;
    this.curveAccelX = curveAccelX;
    this.spinType = spinType;
    this.skillTag = skillTag;
    this.isPopUp = isPopUp;
    this.shotKind = shotKind;
    this.lastHitTeam = team;
    this.lastHitSlot = slotId;
    this.bouncesOnSide = 0;
    this.hasCrossedNet = false;
    this.active = true;
    this._setBallStyle(skillTag);
  }

  spawnBurst(x, y, z, colorHex = 0xbfff00, count = 12, speed = 5.5) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        this.particleGeo,
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1, blending: THREE.AdditiveBlending })
      );
      m.position.set(x, y, z);
      const ang = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.15) * Math.PI * 0.7;
      const spd = speed * (0.45 + Math.random() * 0.75);
      const vx = Math.cos(ang) * Math.cos(elev) * spd;
      const vy = Math.abs(Math.sin(elev)) * spd + 1.5;
      const vz = Math.sin(ang) * Math.cos(elev) * spd;
      this.scene.add(m);
      this.particles.push({ mesh: m, vx, vy, vz, life: 0.40 + Math.random() * 0.24, maxLife: 0.64 });
    }
  }

  predictLandingPoint() {
    if (!this.active) return null;
    const g = PHYSICS.GRAVITY + this.extraGravity;
    const a = -0.5 * g;
    const b = this.vel.y;
    const c = this.pos.y - PHYSICS.BALL_RADIUS;
    const disc = b * b - 4 * a * c;
    if (disc < 0) return { x: this.pos.x, z: this.pos.z, time: 0.1 };
    const t = (-b - Math.sqrt(disc)) / (2 * a);
    if (t <= 0.01) return { x: this.pos.x, z: this.pos.z, time: 0.05 };
    const px = this.pos.x + this.vel.x * t + 0.5 * this.curveAccelX * t * t;
    const pz = this.pos.z + this.vel.z * t;
    return { x: px, z: pz, time: t };
  }

  step(dt, callbacks) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.04, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      const r = p.life / p.maxLife;
      p.mesh.material.opacity = r;
      p.mesh.scale.setScalar(0.4 + r * 0.9);
    }

    // Update active 3D Sky Lightning Bolts & Flash Light
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      const b = this.lightningBolts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.group);
        for (const g of b.geos) g.dispose();
        for (const m of b.mats) m.dispose();
        this.lightningBolts.splice(i, 1);
        continue;
      }
      const r = b.life / b.maxLife;
      // Double-flash flicker envelope for authentic lightning strike punch!
      const flicker = r > 0.72 ? 1.0 : r > 0.56 ? 0.32 : r > 0.38 ? 0.92 : r * 2.2;
      b.mats[0].opacity = Math.min(1, flicker);
      b.mats[1].opacity = Math.min(0.75, flicker * 0.72);
    }

    if (this.strikeFlashTimer > 0) {
      this.strikeFlashTimer = Math.max(0, this.strikeFlashTimer - dt);
      this.strikeFlashLight.intensity = (this.strikeFlashTimer / 0.22) * 9.5;
    } else if (this.strikeFlashLight.intensity > 0) {
      this.strikeFlashLight.intensity = 0;
    }

    // Update Phantom Mirage holographic decoys (shatter in pixel bursts at the net!)
    for (let i = this.mirageDecoys.length - 1; i >= 0; i--) {
      const d = this.mirageDecoys[i];
      d.life -= dt;
      if (d.life <= 0 || !this.active) {
        if (this.active) {
          this.spawnBurst(d.pos.x, d.pos.y, d.pos.z, d.col, 12, 5.2);
        }
        this.scene.remove(d.mesh);
        d.mesh.geometry.dispose();
        d.mesh.material.dispose();
        this.scene.remove(d.trailLine);
        d.trailGeo.dispose();
        d.trailMat.dispose();
        this.mirageDecoys.splice(i, 1);
        continue;
      }
      d.vel.y -= d.g * dt;
      d.pos.addScaledVector(d.vel, dt);
      d.mesh.position.copy(d.pos);
      d.history.unshift(d.pos.clone());
      if (d.history.length > 12) d.history.pop();
      const arr = d.trailGeo.attributes.position.array;
      for (let k = 0; k < 12; k++) {
        const pt = d.history[Math.min(k, d.history.length - 1)] || d.pos;
        arr[k * 3] = pt.x;
        arr[k * 3 + 1] = pt.y;
        arr[k * 3 + 2] = pt.z;
      }
      d.trailGeo.attributes.position.needsUpdate = true;
    }

    // Trigger Mid-Air Dimensional Warp right after crossing the net!
    if (this.active && this.phantomWarp && !this.phantomWarp.triggered && this.hasCrossedNet) {
      const pw = this.phantomWarp;
      pw.triggered = true;
      const oldX = this.pos.x, oldY = this.pos.y, oldZ = this.pos.z;
      const newX = Math.max(-COURT.HALF_W + 0.55, Math.min(COURT.HALF_W - 0.55, oldX + pw.shiftX));
      this.pos.x = newX;
      // Re-aim remaining vx cleanly so warped ball STILL lands accurately inside the court!
      const pred = this.predictLandingPoint();
      const remT = Math.max(0.18, pred ? pred.time : 0.35);
      this.vel.x = (pw.finalTx - newX - 0.5 * this.curveAccelX * remT * remT) / remT;
      this.trailPoints = [this.pos.clone()];
      this.spawnBurst(oldX, oldY, oldZ, 0x00f5ff, 14, 5.5);
      this.spawnBurst(newX, oldY, oldZ, 0xe879f9, 18, 6.8);
      pw.onWarp?.(oldX, oldY, oldZ, newX, oldY, oldZ);
    }

    if (!this.active) {
      this._clearVoltFlightArc();
      this.syncVisuals();
      return;
    }

    if (this.skillTag === 'volt_zone') {
      this.voltRebuildTimer -= dt;
      if (this.voltRebuildTimer <= 0) {
        this.voltRebuildTimer = 0.06;
        this._rebuildVoltFlightArc();
      }
    } else if (this.voltCoreMesh) {
      this._clearVoltFlightArc();
    }

    const prevZ = this.pos.z;
    const g = PHYSICS.GRAVITY + this.extraGravity;

    // Exact symplectic mid-point position integration (matches launchToTarget & predictLandingPoint to 1mm, zero drag drift!)
    const prevVx = this.vel.x;
    const prevVy = this.vel.y;
    this.vel.x += this.curveAccelX * dt;
    this.vel.y -= g * dt;

    this.pos.x += 0.5 * (prevVx + this.vel.x) * dt;
    this.pos.y += 0.5 * (prevVy + this.vel.y) * dt;
    this.pos.z += this.vel.z * dt;

    this.mesh.rotation.x += this.vel.z * dt * 2.2;
    this.mesh.rotation.y += this.curveAccelX * dt * 2.4;
    this.mesh.rotation.z -= this.vel.x * dt * 1.8;

    if ((this.skillTag || this.spinType !== 'none' || Math.abs(this.curveAccelX) > 7.5) && Math.random() < 0.65) {
      this.spawnBurst(this.pos.x, this.pos.y, this.pos.z, this.neonRimMat.color.getHex(), 1, 1.9);
    }

    if ((prevZ > 0 && this.pos.z <= 0) || (prevZ < 0 && this.pos.z >= 0)) {
      const crossX = this.pos.x;
      const crossY = this.pos.y;
      const netW = COURT.HALF_W + 0.28;
      if (Math.abs(crossX) <= netW) {
        const edgeRatio = Math.min(1, Math.abs(crossX) / netW);
        const netH = COURT.NET_HEIGHT_CENTER + edgeRatio * edgeRatio * (COURT.NET_HEIGHT_SIDE - COURT.NET_HEIGHT_CENTER);
        if (crossY < netH - 0.08) {
          this.vel.z *= -0.25;
          this.vel.x *= 0.4;
          this.vel.y = Math.min(this.vel.y, 1.2);
          this.pos.z = prevZ > 0 ? 0.12 : -0.12;
          this.curveAccelX = 0;
          callbacks.onNetHit?.();
        } else if (crossY < netH + 0.025) {
          // Realistic Pickleball net-cord tape graze: kills forward momentum & drops softly into opponent Kitchen!
          this.vel.z *= 0.36;
          this.vel.x *= 0.55;
          this.vel.y = Math.min(2.2, Math.max(1.1, this.vel.y * 0.35 + 1.0));
          this.pos.y = netH + 0.05;
          this.curveAccelX *= 0.2;
          this.hasCrossedNet = true;
          this.bouncesOnSide = 0;
          callbacks.onNetCordPlayOn?.();
        } else {
          this.hasCrossedNet = true;
          this.bouncesOnSide = 0;
        }
      } else {
        this.hasCrossedNet = true;
      }
    }

    if (this.pos.y <= PHYSICS.BALL_RADIUS && this.vel.y < 0) {
      this.pos.y = PHYSICS.BALL_RADIUS;
      // Spin-reactive bounce physics: Topspin kicks forward/higher, Slice dies low & brakes, Curve breaks sideways!
      let restit = PHYSICS.BOUNCE_RESTITUTION;
      if (this.bouncesOnSide === 0) {
        if (this.spinType === 'topspin') {
          restit = 0.80;
          this.vel.z *= 1.15;
        } else if (this.spinType === 'slice') {
          restit = 0.46;
          this.vel.z *= 0.66;
        } else if (this.spinType === 'curve' && Math.abs(this.curveAccelX) > 2) {
          this.vel.x += Math.sign(this.curveAccelX) * 1.45;
        }
      }
      this.vel.y = Math.abs(this.vel.y) * restit;
      this.curveAccelX *= 0.25;
      this.extraGravity *= 0.4;
      this.bouncesOnSide += 1;
      callbacks.onBounce?.(this.pos.x, this.pos.z, this.bouncesOnSide);
    }

    this.trailPoints.unshift(this.pos.clone());
    if (this.trailPoints.length > this.trailLength) {
      this.trailPoints.pop();
    }

    this.syncVisuals();
  }

  syncVisuals() {
    // Subtle high-frequency electric jitter on volt_zone ball mesh (purely visual, zero physics drift!)
    if (this.active && this.skillTag === 'volt_zone') {
      this.mesh.position.set(
        this.pos.x + (Math.random() - 0.5) * 0.09,
        this.pos.y + (Math.random() - 0.5) * 0.07,
        this.pos.z
      );
    } else {
      this.mesh.position.copy(this.pos);
    }
    this.shadow.position.x = this.pos.x;
    this.shadow.position.z = this.pos.z;
    const hScale = Math.max(0.42, 1 - this.pos.y * 0.1);
    this.shadow.scale.setScalar(hScale);

    // Update subtle vertical height-drop laser tether from ball down to ground shadow
    if (this.active && this.pos.y > 0.32) {
      this.dropLine.visible = true;
      this.dropLinePositions[0] = this.pos.x;
      this.dropLinePositions[1] = this.pos.y - PHYSICS.BALL_RADIUS;
      this.dropLinePositions[2] = this.pos.z;
      this.dropLinePositions[3] = this.pos.x;
      this.dropLinePositions[4] = 0.02;
      this.dropLinePositions[5] = this.pos.z;
      this.dropLineGeo.attributes.position.needsUpdate = true;
    } else {
      this.dropLine.visible = false;
    }

    if (this.active && this.trailPoints.length >= 2) {
      this.ribbonMesh.visible = true;
      const baseHalfW = this.skillTag || this.shotKind === 'smash' ? 0.19 : this.shotKind === 'dink' ? 0.08 : 0.13;
      for (let i = 0; i < this.trailLength; i++) {
        const pt = this.trailPoints[Math.min(i, this.trailPoints.length - 1)];
        const taper = Math.max(0.01, 1 - i / (this.trailLength - 1));
        const hw = baseHalfW * taper;
        const idx = i * 6;
        this.ribbonPositions[idx] = pt.x - hw;
        this.ribbonPositions[idx + 1] = pt.y + hw * 0.25;
        this.ribbonPositions[idx + 2] = pt.z;

        this.ribbonPositions[idx + 3] = pt.x + hw;
        this.ribbonPositions[idx + 4] = pt.y - hw * 0.25;
        this.ribbonPositions[idx + 5] = pt.z;
      }
      this.ribbonGeo.attributes.position.needsUpdate = true;
    } else {
      this.ribbonMesh.visible = false;
    }
  }
}
