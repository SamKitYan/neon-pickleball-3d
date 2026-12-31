// Pickleball Fever 3D — V2 Core Engine: Official USAP Rules (True 2v2 Switching, NVZ Momentum, Let Play-On),
// Cel-Shaded 3-Theme Stadium, Forehand/Backhand/Underhand/Split-Step, Dink Battles, Fever Reset & Aim Arc!
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CHARACTERS, COURT, I18N, PHYSICS, DEFAULT_KEYBINDS, loadKeybinds, saveKeybinds, getCharacter, formatKeyCode } from './config.js';
import { sound } from './audio.js';
import { buildStadium } from './court.js';
import { PlayerAvatar, preloadAllCharacters } from './characters.js';
import { Pickleball } from './ball.js';
import { PickleballAI } from './ai.js';
import { OnlineNetwork } from './network.js';

export class PickleballGame {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ui = ui;
    this.lang = 'zh';

    this.config = {
      mode: 'fever',        // 'classic' | 'fever'
      format: '1v1',        // '1v1' | '2v2'
      courtTheme: 'neon',   // 'neon' | 'sunset' | 'sunny'
      difficulty: 'normal',
      winScore: 11,
      charId: 'power',      // 'power' | 'technique' | 'allround' | 'defense'
      playstyleId: 'power', // freely mixable playstyle!
      helmetId: null,
      pattern: null,
      paddleId: null,
      armorColorId: null,   // freely selectable robot armor color!
      paddleColorId: null,  // freely selectable paddle neon color!
      skillId: 'inferno_smash',
      isOnline: false,
    };
    this.keybinds = loadKeybinds();

    this.touch = matchMedia('(pointer: coarse)').matches;
    this.stick = { x: 0, z: 0 };
    this.scene = new THREE.Scene();
    this.scene.environmentIntensity = 0.48;

    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 150);
    this.camera.position.set(0, 10.6, 15.8);
    this.camera.lookAt(0, 0.4, -0.5);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    // Bound the number of pixels processed by the full-screen passes.
    this.renderer.setPixelRatio(this._pixelRatio());
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;

    // Studio IBL Environment Map for realistic PBR reflections on 19k-tri .GLB characters & armor!
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Preload all 4 real CC0 .GLB character models in background immediately!
    preloadAllCharacters();

    this.stadium = buildStadium(this.scene, this.config.courtTheme);
    this.activeTheme = this.config.courtTheme;

    // Balanced Selective Neon Bloom (crisp vibrant neon lines & arches, comfortable matte floor!)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.16, // vibrant yet eye-friendly neon bloom
      0.32, // balanced glow spread
      0.86  // selective threshold -> neon lines, arches & cores glow crisply
    );
    this.bloomPass.enabled = !this.touch;
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
    this.ball = new Pickleball(this.scene);
    this.ai = new PickleballAI('normal');
    this.net = new OnlineNetwork();

    this.players = [];
    this.localSlot = 0;
    this.state = {
      phase: 'menu',
      scoreBlue: 0,
      scoreRed: 0,
      servingTeam: 'blue',
      serverNumber: 1,
      serverSlot: 0,
      serveFromRight: true,
      targetServeSignX: -1,
      serveTimer: 0,
      pointEndTimer: 0,
      cheerTimer: 0,
      hitstop: 0,
      shake: 0,
      slowMoTimer: 0,
      slowMoTeam: null,
      voltBuffSlot: -1,
      voltBuffTimer: 0,
      iceZoneTimer: 0,
      iceZoneTeam: null,
      iceZonePos: { x: 0, z: 0 },
      voltZoneTimer: 0,
      voltZoneTeam: null,
      voltZonePos: { x: 0, z: 0 },
      kitchenUnlocked: { blue: false, red: false },
      mode: 'fever',
    };

    this.keys = new Set();
    this.pendingActions = {
      swingDrive: false,
      swingSmash: false,
      swingSpin: false,
      swingDink: false,
      swingLob: false,
      triggerSkill: false,
      releaseCharge: false,
      chargeLevel: 0,
    };
    this.spaceHeld = false;
    this.spaceHoldTime = 0;

    this.netSendAccum = 0;
    this.clockTime = 0;
    this.lastFrame = performance.now();

    this._fitCamera();
    this._bindEvents();
    this._bindNetworkCallbacks();
    this._animate();
  }

  t(key) {
    const text = I18N[this.lang]?.[key] || I18N.en[key] || key;
    return text.replace('{drive}', this.touch ? I18N[this.lang].hit : formatKeyCode(this.keybinds.drive));
  }

  _pixelRatio() {
    const budget = this.touch ? 1152000 : 2560000;
    return Math.min(devicePixelRatio, 2, Math.sqrt(budget / (innerWidth * innerHeight)));
  }

  _fitCamera() {
    const aspect = innerWidth / innerHeight;
    this.camera.aspect = aspect;
    // Fit the baseline on narrow phones, leaving room below it for controls.
    this.camera.fov = 2 * Math.atan(Math.max(0.4663, 0.33 / aspect)) * 180 / Math.PI;
    this.camera.updateProjectionMatrix();
  }

  setLang(lang) {
    this.lang = lang;
    this.ui.refreshLanguage(this.lang);
  }

  setCourtTheme(themeId) {
    this.config.courtTheme = themeId;
    if (this.activeTheme !== themeId) {
      this.stadium.applyTheme(themeId);
      this.activeTheme = themeId;
    }
  }

  setKeybind(action, code) {
    // If another action already used this key, cleanly swap them so no duplicate collisions occur!
    const prevCode = this.keybinds[action];
    for (const [act, c] of Object.entries(this.keybinds)) {
      if (act !== action && c === code) {
        this.keybinds[act] = prevCode;
      }
    }
    this.keybinds[action] = code;
    saveKeybinds(this.keybinds);
    this.ui.refreshKeybindLabels?.();
  }

  resetKeybinds() {
    this.keybinds = { ...DEFAULT_KEYBINDS };
    saveKeybinds(this.keybinds);
    this.ui.refreshKeybindLabels?.();
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      this._fitCamera();
      const ratio = this._pixelRatio();
      this.renderer.setPixelRatio(ratio);
      this.composer.setPixelRatio(ratio);
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.composer.setSize(innerWidth, innerHeight);
    });

    window.addEventListener('blur', () => {
      this.clearInput();
      if (!this.config.isOnline && this.state.phase !== 'paused') this.togglePause();
    });
    window.addEventListener('keydown', (e) => {
      if (e.target.matches?.('input,textarea') || this.ui.isKeybindModalOpen()) return;
      if (e.code === 'Escape') {
        if (!e.repeat && !this.config.isOnline) this.togglePause();
        return;
      }
      if (!['serve', 'rally'].includes(this.state.phase)) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter',
        ...Object.values(this.keybinds)].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressKey(e.code);
    });
    window.addEventListener('keyup', (e) => this.releaseKey(e.code));
  }

  clearInput() {
    this.keys.clear();
    this.spaceHeld = false;
    this.spaceHoldTime = 0;
    for (const key of Object.keys(this.pendingActions)) {
      this.pendingActions[key] = key === 'chargeLevel' ? 0 : false;
    }
    this.stick.x = this.stick.z = 0;
    this.ui.resetTouch?.();
  }

  pressKey(code) {
    if (!['serve', 'rally'].includes(this.state.phase)) return;
    const kb = this.keybinds;
    if (!this.keys.has(code)) {
      this.keys.add(code);
      const allBound = Object.values(kb);
      if (code === kb.drive) {
        this.spaceHeld = true;
        this.spaceHoldTime = 0;
        if (this.state.phase === 'serve') {
          this.pendingActions.swingDrive = true;
        }
      } else if (code === kb.smash || (code === 'KeyF' && !allBound.includes('KeyF'))) {
        this.pendingActions.swingSmash = true;
      } else if (code === kb.spin || (code === 'KeyC' && !allBound.includes('KeyC'))) {
        this.pendingActions.swingSpin = true;
      } else if (code === kb.dink || ((code === 'ShiftLeft' || code === 'ShiftRight') && !allBound.includes(code))) {
        this.pendingActions.swingDink = true;
      } else if (code === kb.lob || (code === 'KeyQ' && !allBound.includes('KeyQ'))) {
        this.pendingActions.swingLob = true;
      } else if (code === kb.skill || (code === 'Enter' && !allBound.includes('Enter'))) {
        this.pendingActions.triggerSkill = true;
      }
    }
  }

  releaseKey(code) {
    this.keys.delete(code);
    if (code === this.keybinds.drive && this.spaceHeld) {
      if (this.state.phase === 'rally') {
        if (this.spaceHoldTime > 0.16) {
          this.pendingActions.releaseCharge = true;
          this.pendingActions.chargeLevel = Math.min(1, this.spaceHoldTime / PHYSICS.CHARGE_TIME_MAX);
        } else {
          this.pendingActions.swingDrive = true;
        }
      }
      this.spaceHeld = false;
      this.spaceHoldTime = 0;
    }
  }

  _bindNetworkCallbacks() {
    this.net.onMatchStart = (cfg) => {
      this.config = { ...this.config, ...cfg, isOnline: true };
      this.localSlot = this.net.mySlot;
      this.startMatch(cfg.roster);
    };

    this.net.onStateSnapshot = (snap) => {
      if (this.net.isHost) return;
      this._applyGuestSnapshot(snap);
    };

    this.net.onGameEvent = (ev) => {
      if (this.net.isHost) return;
      this._handleClientEvent(ev);
    };
  }

  _clearPlayers() {
    for (const p of this.players) {
      this.scene.remove(p.group);
      p.dispose();
    }
    this.players = [];
  }

  startMatch(onlineRoster = null) {
    this._clearPlayers();
    this.net.guestInputs.clear();
    this.ai.setDifficulty(this.config.difficulty);
    this.setCourtTheme(this.config.courtTheme);

    this.state.mode = this.config.mode;
    this.state.scoreBlue = 0;
    this.state.scoreRed = 0;
    this.state.servingTeam = 'blue';
    // Official USAP Doubles: Opening team starts as Server #2 (0-0-2)
    this.state.serverNumber = this.config.format === '2v2' ? 2 : 1;
    this.state.serverSlot = 0;
    this.state.hitstop = 0;
    this.state.shake = 0;
    this.state.slowMoTimer = 0;
    this.state.voltBuffSlot = -1;
    this.state.voltBuffTimer = 0;
    this.state.iceZoneTimer = 0;
    this.stadium.iceZone.visible = false;
    this.state.voltZoneTimer = 0;
    this.stadium.voltZone.visible = false;
    this.ball._clearMirageDecoys?.();
    this.ball._clearVoltFlightArc?.();
    this.state.kitchenUnlocked = { blue: false, red: false };
    this.stadium.setKitchenUnlockedVisual('blue', false);
    this.stadium.setKitchenUnlockedVisual('red', false);
    this.stadium.updateAimPreview(false);

    const isDoubles = this.config.format === '2v2';
    const totalSlots = isDoubles ? 4 : 2;
    const pool = CHARACTERS.map((c) => c.id);

    for (let slot = 0; slot < totalSlots; slot++) {
      const team = slot % 2 === 0 ? 'blue' : 'red';
      let charId = pool[(slot + 1) % pool.length];
      let skillOverride = null;
      let isHuman = false;
      let label = team === 'blue' ? `AI Blue ${slot}` : `AI Red ${slot}`;
      let entry = null;

      if (onlineRoster) {
        entry = onlineRoster.find((r) => r.slot === slot) || null;
        if (entry) {
          charId = entry.charId;
          skillOverride = entry.skillId || null;
          isHuman = entry.isHuman;
          label = entry.name;
        }
      } else {
        if (slot === 0) {
          charId = this.config.charId;
          skillOverride = this.config.skillId;
          isHuman = true;
          label = this.lang === 'zh' ? '你' : 'YOU';
        } else {
          const otherChars = pool.filter((id) => id !== this.config.charId);
          charId = otherChars[(slot - 1) % otherChars.length];
          label = team === 'blue' ? (this.lang === 'zh' ? 'AI 隊友' : 'AI Partner') : `AI ${getCharacter(charId).name.en}`;
        }
      }

      const customOpts = onlineRoster ? entry : isHuman ? this.config : null;
      const avatar = new PlayerAvatar(getCharacter(charId, skillOverride, customOpts), team, slot, isHuman, label);
      // Initial official doubles sides: slot 0/1 start on Right (Even), slot 2/3 start on Left (Odd)
      avatar.courtSide = slot < 2 ? 'right' : 'left';
      this.scene.add(avatar.group);
      this.players.push(avatar);
    }

    if (this.config.isOnline) {
      this.localSlot = Math.max(0, Math.min(this.players.length - 1, this.net.mySlot));
    } else {
      this.localSlot = 0;
    }

    this.clearInput();
    this._resetPositionsForServe();
    this._updateCamera(1);
    this.ui.showHUD(this.config, this.players[this.localSlot]);
    this._syncScoreboardUI();
    this.ui.updateFever(0, this.players[this.localSlot].charConfig);
  }

  _syncScoreboardUI() {
    this.ui.updateScore(
      this.state.scoreBlue,
      this.state.scoreRed,
      this.config.winScore,
      this.state.servingTeam,
      this.config.format === '2v2' ? this.state.serverNumber : null
    );
    this.stadium.updateJumbotron(
      this.state.scoreBlue,
      this.state.scoreRed,
      this.state.servingTeam,
      this.config.format === '2v2' ? `2V2 · SERVER #${this.state.serverNumber}` : '1V1 CYBER SINGLES'
    );
  }

  _resetPositionsForServe() {
    this.state.phase = 'serve';
    this.state.serveTimer = 0;
    this.state.slowMoTimer = 0;
    this.state.voltBuffSlot = -1;
    this.state.voltBuffTimer = 0;
    this.state.voltZoneTimer = 0;
    this.stadium.voltZone.visible = false;
    this.state.iceZoneTimer = 0;
    this.stadium.iceZone.visible = false;
    this.state.kitchenUnlocked = { blue: false, red: false };
    this.stadium.setKitchenUnlockedVisual('blue', false);
    this.stadium.setKitchenUnlockedVisual('red', false);
    this.stadium.updateAimPreview(false);

    const isDoubles = this.players.length === 4;
    const servingScore = this.state.servingTeam === 'blue' ? this.state.scoreBlue : this.state.scoreRed;
    const isEven = servingScore % 2 === 0;
    this.state.serveFromRight = isEven;

    // Official USAP Server Selection:
    // - In 1v1: server is simply the serving team's player (Even=right, Odd=left)
    // - In 2v2: serverSlot is tracked dynamically by courtSide!
    if (!isDoubles) {
      this.state.serverSlot = this.state.servingTeam === 'blue' ? 0 : 1;
    }

    const server = this.players[this.state.serverSlot] || this.players[0];
    const serverSide = server.team === 'blue' ? 1 : -1;

    // Determine server's exact left/right X sign
    let serverSignX;
    if (isDoubles) {
      serverSignX = (server.courtSide === 'right' ? 1 : -1) * serverSide;
      this.state.serveFromRight = server.courtSide === 'right';
    } else {
      serverSignX = (isEven ? 1 : -1) * serverSide;
      server.courtSide = isEven ? 'right' : 'left';
    }
    this._highlightServeBox();

    for (const p of this.players) {
      const side = p.team === 'blue' ? 1 : -1;
      p.vx = 0;
      p.vz = 0;
      p.facing = side > 0 ? Math.PI : 0;
      p.charging = false;
      p.chargeTime = 0;
      p.activeSwing = null;
      p.resetPose();
      p.volleyMomentumTimer = 0;
      p.stunTimer = 0;
      p.slowTimer = 0;
      p.dashTimer = 0;

      if (p.slotId === this.state.serverSlot) {
        p.x = serverSignX * (COURT.HALF_W * 0.48);
        p.z = side * (COURT.HALF_L + 0.35);
      } else if (isDoubles) {
        // OFFICIAL USAP 2v2 RULE: Every player stands on their ACTUAL courtSide!
        // Receiving team NEVER swaps sides when losing/winning a rally!
        const myXSign = (p.courtSide === 'right' ? 1 : -1) * side;
        p.x = myXSign * (COURT.HALF_W * 0.49);
        if (p.team === this.state.servingTeam) {
          // Server's partner stands behind baseline on their own side
          p.z = side * (COURT.HALF_L - 0.35);
        } else {
          // Receiving team: whoever is in the diagonal target box stands deep; partner stands at Kitchen line!
          const isDiagonalReceiver = Math.sign(myXSign) === Math.sign(this.state.targetServeSignX);
          p.z = side * (isDiagonalReceiver ? COURT.HALF_L - 0.45 : COURT.KITCHEN_DEPTH + 0.45);
        }
      } else {
        // 1v1 Receiver stands diagonally opposite server
        p.x = this.state.targetServeSignX * (COURT.HALF_W * 0.48);
        p.z = side * (COURT.HALF_L - 0.55);
      }
    }

    this.ball.resetToServer(server);
    this.stadium.targetRing.visible = false;
    this.stadium.targetRing.userData.baseScale = 1.0;

    this.refreshServePrompt();
    this._syncScoreboardUI();
  }

  _highlightServeBox() {
    const serverSide = this.state.servingTeam === 'blue' ? 1 : -1;
    this.state.targetServeSignX = this.state.serveFromRight ? -serverSide : serverSide;
    // Illuminate official diagonal target service box!
    const targetSideZ = -serverSide;
    const boxCenterX = this.state.targetServeSignX * (COURT.HALF_W / 2);
    const boxCenterZ = targetSideZ * (COURT.KITCHEN_DEPTH + (COURT.HALF_L - COURT.KITCHEN_DEPTH) / 2);
    this.stadium.serviceBoxHighlight.position.set(boxCenterX, 0.022, boxCenterZ);
    this.stadium.serviceBoxHighlight.visible = true;
  }

  refreshServePrompt() {
    if (this.state.phase !== 'serve' && !(this.state.phase === 'paused' && this._prevPhase === 'serve')) return;
    this.ui.setServePrompt(this.state.serverSlot === this.localSlot
      ? this.t(this.state.serveFromRight ? 'serveHintRight' : 'serveHintLeft')
      : this.t('waitingServe'));
  }

  togglePause() {
    this.clearInput();
    if (this.state.phase === 'paused') {
      this.state.phase = this._prevPhase || 'rally';
      this.ui.setPaused(false);
    } else if (this.state.phase === 'rally' || this.state.phase === 'serve') {
      this._prevPhase = this.state.phase;
      this.state.phase = 'paused';
      this.ui.setPaused(true);
    }
  }

  returnToMenu() {
    this.clearInput();
    this.net.disconnect();
    this.config.isOnline = false;
    this._clearPlayers();
    this.ball.active = false;
    this.ball._clearMirageDecoys?.();
    this.ball._clearVoltFlightArc?.();
    this.ball.syncVisuals();
    this.stadium.targetRing.visible = false;
    this.stadium.serviceBoxHighlight.visible = false;
    this.stadium.iceZone.visible = false;
    this.stadium.voltZone.visible = false;
    this.stadium.updateAimPreview(false);
    this.state.phase = 'menu';
    this.ui.showMenu();
  }

  _collectLocalInput(dt) {
    const localPlayer = this.players[this.localSlot];
    const flip = localPlayer && localPlayer.team === 'red' ? -1 : 1;

    let mx = this.stick.x;
    let mz = this.stick.z;
    const kb = this.keybinds;
    const allBound = Object.values(kb);
    if (this.keys.has(kb.moveLeft) || (this.keys.has('ArrowLeft') && !allBound.includes('ArrowLeft'))) mx -= 1;
    if (this.keys.has(kb.moveRight) || (this.keys.has('ArrowRight') && !allBound.includes('ArrowRight'))) mx += 1;
    if (this.keys.has(kb.moveUp) || (this.keys.has('ArrowUp') && !allBound.includes('ArrowUp'))) mz -= 1;
    if (this.keys.has(kb.moveDown) || (this.keys.has('ArrowDown') && !allBound.includes('ArrowDown'))) mz += 1;

    const len = Math.hypot(mx, mz);
    if (len > 1) {
      mx /= len;
      mz /= len;
    }

    mx *= flip;
    mz *= flip;

    if (this.spaceHeld && this.state.phase === 'rally') {
      const baseChargeRate = localPlayer ? localPlayer.charConfig.chargeSpeed || 1.0 : 1.0;
      const chargeRate = localPlayer && localPlayer.overdriveTimer > 0 ? baseChargeRate * 1.75 : baseChargeRate;
      this.spaceHoldTime = Math.min(PHYSICS.CHARGE_TIME_MAX, this.spaceHoldTime + dt * chargeRate);
    }

    const input = {
      moveX: mx,
      moveZ: mz,
      charging: this.spaceHeld && this.state.phase === 'rally',
      chargeTime: this.spaceHoldTime,
      swingDrive: this.pendingActions.swingDrive,
      swingSmash: this.pendingActions.swingSmash,
      swingSpin: this.pendingActions.swingSpin,
      swingDink: this.pendingActions.swingDink,
      swingLob: this.pendingActions.swingLob,
      triggerSkill: this.pendingActions.triggerSkill,
      releaseCharge: this.pendingActions.releaseCharge,
      chargeLevel: this.pendingActions.chargeLevel,
    };

    this.pendingActions.swingDrive = false;
    this.pendingActions.swingSmash = false;
    this.pendingActions.swingSpin = false;
    this.pendingActions.swingDink = false;
    this.pendingActions.swingLob = false;
    this.pendingActions.triggerSkill = false;
    this.pendingActions.releaseCharge = false;
    this.pendingActions.chargeLevel = 0;

    return input;
  }

  _pickForehandOrBackhand(player) {
    if (!this.ball.active) return 'forehand';
    // Local right side for Blue (+X) is forehand, left (-X) is backhand; mirrored for Red!
    const sideSign = player.team === 'blue' ? 1 : -1;
    const relX = (this.ball.pos.x - player.x) * sideSign;
    return relX < -0.22 ? 'backhand' : 'forehand';
  }

  _queueActiveSwing(player, type, chargeLevel, aimX, aimZ = 0) {
    if (player.swingCooldown > 0) return;
    player.activeSwing = {
      type,
      timer: PHYSICS.SWING_ACTIVE_WINDOW,
      chargeLevel,
      aimX,
      aimZ,
      hitDone: false,
    };

    const swingStyle =
      type === 'dink'
        ? 'dink'
        : type === 'spin'
        ? 'spin'
        : type === 'fever'
        ? 'fever'
        : type === 'smash' || chargeLevel > 0.6
        ? 'smash'
        : this._pickForehandOrBackhand(player);
    player.triggerSwing(swingStyle);

    // Smooth athletic auto-lunge step toward incoming ball (never drags into Kitchen on a volley!)
    if (this.ball.active && this.ball.lastHitTeam !== player.team) {
      const dx = this.ball.pos.x - player.x;
      const dz = this.ball.pos.z - player.z;
      const dist = Math.hypot(dx, dz);
      const ballOnMySide = player.team === 'blue' ? this.ball.pos.z > -0.8 : this.ball.pos.z < 0.8;
      if (ballOnMySide && dist > 0.55 && dist < PHYSICS.LUNGE_MAGNET_XZ) {
        const step = Math.min(0.95, dist - 0.35);
        const nextX = player.x + (dx / dist) * step * 0.58;
        let nextZ = player.z + (dz / dist) * step * 0.58;
        const minSafeZ = COURT.KITCHEN_DEPTH + 0.14;
        // Auto-lunge magnet assists cleanly without accidentally dragging a player into a Kitchen foul!
        if (!this.state.kitchenUnlocked[player.team] && !player.inKitchen) {
          if (player.team === 'blue' && nextZ < minSafeZ) nextZ = minSafeZ;
          if (player.team === 'red' && nextZ > -minSafeZ) nextZ = -minSafeZ;
        }
        player.x = nextX;
        player.z = nextZ;
        if (dist > 1.35) {
          player.triggerLunge(Math.sign(dx));
        }
      }
    }
  }

  _applyPlayerInput(player, input, dt) {
    if (player.swingCooldown > 0) player.swingCooldown -= dt;
    if (player.stunTimer > 0) player.stunTimer -= dt;
    if (player.slowTimer > 0) player.slowTimer -= dt;
    if (player.overdriveTimer > 0) {
      player.overdriveTimer = Math.max(0, player.overdriveTimer - dt);
      // Volt Overdrive grants full Freeze & Stun immunity!
      player.slowTimer = 0;
      player.stunTimer = 0;
    }
    if (player.volleyMomentumTimer > 0) player.volleyMomentumTimer -= dt;

    if (player.overdriveTimer <= 0 && this.state.iceZoneTimer > 0 && this.state.iceZoneTeam !== player.team) {
      const distIce = Math.hypot(player.x - this.state.iceZonePos.x, player.z - this.state.iceZonePos.z);
      if (distIce < 2.75) {
        player.slowTimer = Math.max(player.slowTimer, 0.75);
      }
    }

    // Electrified Volt Shockfield: briefly zaps & slows opponents who step into the Thunder Strike zone!
    if (this.state.voltZoneTimer > 0 && this.state.voltZoneTeam !== player.team) {
      const distVolt = Math.hypot(player.x - this.state.voltZonePos.x, player.z - this.state.voltZonePos.z);
      if (distVolt < 2.25) {
        if (player.slowTimer <= 0.05) {
          player.stunTimer = Math.max(player.stunTimer, 0.22);
          this.ball.spawnBurst(player.x, 1.0, player.z, 0xfacc15, 6, 4.2);
        }
        player.slowTimer = Math.max(player.slowTimer, 0.35);
      }
    }

    if (this.state.phase === 'point_end') return;
    const prevZ = player.z;

    player.charging = Boolean(input.charging);
    player.chargeTime = input.chargeTime || 0;

    let moveSpeed = player.charConfig.speed;
    if (player.overdriveTimer > 0) moveSpeed *= 1.48; // +48% Movement Speed UP!
    if (player.charging) moveSpeed *= 0.72;
    if (player.slowTimer > 0) moveSpeed *= 0.26; // Heavy Cryo Freeze slow!
    if (this.state.slowMoTimer > 0 && this.state.slowMoTeam === player.team) {
      moveSpeed *= 2.05;
    }

    if (player.stunTimer > 0) {
      player.vx *= 0.88;
      player.vz *= 0.88;
    } else if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      player.vx = player.dashVx;
      player.vz = player.dashVz;
    } else {
      player.vx = input.moveX * moveSpeed;
      player.vz = input.moveZ * moveSpeed;
    }

    player.x += player.vx * dt;
    player.z += player.vz * dt;

    // Electric speed sparks when sprinting in Volt Overdrive!
    if (player.overdriveTimer > 0 && Math.hypot(player.vx, player.vz) > 3.2 && Math.random() < 0.35) {
      this.ball.spawnBurst(player.x, 0.35, player.z, 0xffe600, 1, 2.6);
    }

    if (this.state.phase === 'serve') {
      if (player.slotId === this.state.serverSlot) {
        const side = player.team === 'blue' ? 1 : -1;
        const serverSignX = -this.state.targetServeSignX;
        const minX = serverSignX > 0 ? 0.25 : -COURT.HALF_W;
        const maxX = serverSignX > 0 ? COURT.HALF_W : -0.25;
        player.x = Math.max(minX, Math.min(maxX, player.x));
        player.z = side > 0
          ? Math.max(COURT.HALF_L + 0.15, Math.min(COURT.PLAYABLE_Z, player.z))
          : Math.min(-COURT.HALF_L - 0.15, Math.max(-COURT.PLAYABLE_Z, player.z));

        const zOff = player.team === 'blue' ? -0.42 : 0.42;
        // Official Underhand Serve contact point is strictly below waist (~0.84m)!
        this.ball.pos.set(player.x + 0.3, 0.84, player.z + zOff);
        if (input.swingDink) {
          // Optional Official Drop Serve (拋球彈地發球): higher safety & control!
          this._executeServe(player, input.moveX, true);
        } else if (input.swingDrive || input.swingSmash || input.swingSpin || input.releaseCharge || input.swingLob) {
          this._executeServe(player, input.moveX, false);
        }
      } else {
        player.x = Math.max(-COURT.PLAYABLE_X, Math.min(COURT.PLAYABLE_X, player.x));
        if (player.team === 'blue') player.z = Math.max(0.5, Math.min(COURT.PLAYABLE_Z, player.z));
        else player.z = Math.min(-0.5, Math.max(-COURT.PLAYABLE_Z, player.z));
      }
      player.inKitchen = Math.abs(player.z) <= COURT.KITCHEN_DEPTH + 0.06;
      return;
    }

    // Rally court bounds: FREE movement everywhere on your half (including stepping into Kitchen anytime when NOT volleying!)
    player.x = Math.max(-COURT.PLAYABLE_X, Math.min(COURT.PLAYABLE_X, player.x));
    if (player.team === 'blue') player.z = Math.max(0.22, Math.min(COURT.PLAYABLE_Z, player.z));
    else player.z = Math.min(-0.22, Math.max(-COURT.PLAYABLE_Z, player.z));

    // OFFICIAL NET-TOUCH FAULT (觸網犯規): player or paddle touches the net during live rally!
    if (this.state.phase === 'rally' && Math.abs(player.z) < 0.34 && Math.abs(player.x) <= COURT.HALF_W + 0.35) {
      sound.playNetHit();
      this.state.shake = Math.max(this.state.shake, 0.22);
      this._awardFault(player.team, 'netTouchFault');
      return;
    }

    const wasInKitchen = player.inKitchen;
    // Includes touching the 7ft Kitchen line!
    player.inKitchen = Math.abs(player.z) <= COURT.KITCHEN_DEPTH + 0.08;

    // Subtle visual warning flash when stepping into Kitchen while incoming ball hasn't bounced yet
    if (this.state.phase === 'rally' && player.isHuman && player.inKitchen && !wasInKitchen && this.ball.bouncesOnSide === 0) {
      this.stadium.flashKitchenBarrier(player.team, 'locked');
    }

    // OFFICIAL USAP RULE 9.B: NVZ MOMENTUM FAULT (動量規則)!
    // Even if you volleyed legally OUTSIDE the Kitchen, if momentum carries your feet into/onto the Kitchen -> FAULT!
    if (this.state.phase === 'rally' && player.volleyMomentumTimer > 0 && player.inKitchen) {
      player.volleyMomentumTimer = 0;
      this.stadium.flashKitchenBarrier(player.team, 'locked');
      this._awardFault(player.team, 'momentumFault');
      return;
    }

    if (this.state.phase !== 'rally') return;

    // Fever Skill / Quick Dash [E]
    if (input.triggerSkill && this.state.mode === 'fever') {
      if (player.fever >= PHYSICS.FEVER_MAX) {
        if (player.charConfig.skill.id === 'volt_zone') {
          this._activateVoltOverdrive(player);
          return;
        }
        this._queueActiveSwing(player, 'fever', 1.0, input.moveX, input.moveZ);
      } else if (player.fever >= 25 && player.dashTimer <= 0) {
        this._triggerDash(player, input.moveX, input.moveZ, 25);
      }
    }

    if (input.swingSmash) {
      this._queueActiveSwing(player, 'smash', 0.95, input.moveX, input.moveZ);
    } else if (input.swingSpin) {
      this._queueActiveSwing(player, 'spin', 0.48, input.moveX, input.moveZ);
    } else if (input.releaseCharge) {
      this._queueActiveSwing(player, 'drive', input.chargeLevel, input.moveX, input.moveZ);
    } else if (input.swingDrive) {
      this._queueActiveSwing(player, 'drive', 0.28, input.moveX, input.moveZ);
    } else if (input.swingDink) {
      this._queueActiveSwing(player, 'dink', 0.0, input.moveX, input.moveZ);
    } else if (input.swingLob) {
      this._queueActiveSwing(player, 'lob', 0.0, input.moveX, input.moveZ);
    }

    if (player.activeSwing && !player.activeSwing.hitDone) {
      player.activeSwing.timer -= dt;
      if (Math.abs(input.moveX) > 0.1) player.activeSwing.aimX = input.moveX;
      if (Math.abs(input.moveZ) > 0.1) player.activeSwing.aimZ = input.moveZ;
      const didHit = this._tryHitBall(
        player,
        player.activeSwing.type,
        player.activeSwing.chargeLevel,
        player.activeSwing.aimX,
        player.activeSwing.aimZ
      );
      if (didHit) {
        player.activeSwing.hitDone = true;
      } else if (player.activeSwing.timer <= 0) {
        player.activeSwing = null;
      }
    }
  }

  _triggerDash(player, mx, mz, cost) {
    player.fever = Math.max(0, player.fever - cost);
    let dx = mx;
    let dz = mz;
    if (Math.hypot(dx, dz) < 0.2 && this.ball.active) {
      dx = this.ball.pos.x - player.x;
      dz = this.ball.pos.z - player.z;
    }
    const len = Math.hypot(dx, dz) || 1;
    player.dashVx = (dx / len) * 16.0;
    player.dashVz = (dz / len) * 16.0;
    player.dashTimer = 0.16;
    player.triggerLunge(Math.sign(dx));
    sound.playDash();
    this.ball.spawnBurst(player.x, 0.35, player.z, 0x38bdf8, 8, 3.5);
  }

  _activateVoltOverdrive(player) {
    player.fever = 0;
    player.activateArmor();
    player.overdriveTimer = 7.5; // 7.5s Dominant ALL-STATS UP (+48% Speed, +36% Power, +60% Spin, +32% Reach, Immune to Freeze/Stun!)
    player.slowTimer = 0;
    player.stunTimer = 0;
    this.state.hitstop = 0.065;
    this.state.shake = Math.max(this.state.shake, 0.36);
    sound.playFeverSkill('volt_zone');
    this.ball.spawnLightningStrike(player.x, player.z, 13.5, 0.95);
    this.stadium.spawnVoltShockwave(player.x, player.z);
    player.triggerImpactFlash(player.x, 1.15, player.z, 0xffe600);
    // Immediate tactical impact: electric shockwave briefly staggers opponents near the net!
    for (const opp of this.players) {
      if (opp.team !== player.team) {
        opp.stunTimer = Math.max(opp.stunTimer, 0.38);
        this.ball.spawnBurst(opp.x, 1.1, opp.z, 0xffe600, 8, 4.5);
      }
    }
    this._emitEvent({
      kind: 'callout',
      text: this.t('thunderStrike'),
      color: '#facc15',
    });
  }

  _triggerOpponentsSplitStep(hittingTeam) {
    for (const p of this.players) {
      if (p.team !== hittingTeam) {
        p.triggerSplitStep();
      }
    }
  }

  _executeServe(player, aimX, isDropServe = false) {
    const targetSide = player.team === 'blue' ? -1 : 1;
    const diagSign = this.state.targetServeSignX;
    const tx = diagSign * (1.28 + Math.random() * 0.85) + aimX * 0.50;
    const clampedTx = diagSign > 0
      ? Math.max(0.38, Math.min(COURT.HALF_W - 0.32, tx))
      : Math.min(-0.38, Math.max(-COURT.HALF_W + 0.32, tx));
    const tz = targetSide * (COURT.KITCHEN_DEPTH + 1.55 + Math.random() * 1.85);

    // Authentic Pickleball Underhand Serve (or Drop Serve with gentle bounce spark!)
    player.triggerSwing('underhand_serve');
    if (isDropServe) {
      this.ball.spawnBurst(this.ball.pos.x, 0.08, this.ball.pos.z, 0x38bdf8, 8, 3.0);
      this._emitEvent({ kind: 'callout', text: this.t('dropServeCall'), color: '#38bdf8' });
    }
    this.ball.rallyHits = 0;
    this.ball.launchToTarget(clampedTx, tz, isDropServe ? 1.12 : 1.04, {
      extraGravity: isDropServe ? 1.2 : 0.6,
      shotKind: 'serve',
      team: player.team,
      slotId: player.slotId,
    });
    this.state.phase = 'rally';
    this.stadium.serviceBoxHighlight.visible = false;
    this.ui.setServePrompt('');
    sound.playPaddleHit(isDropServe ? 0.84 : 0.92, false, 'drive');
    this.ball.spawnBurst(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, 0xffffff, 8, 3.5);
    this._triggerOpponentsSplitStep(player.team);
  }

  _tryHitBall(player, shotType, chargeLevel, aimX, aimZ = 0) {
    if (!this.ball.active) return false;
    if (this.ball.lastHitTeam === player.team) return false;

    const inOverdrive = player.overdriveTimer > 0;
    const odPower = inOverdrive ? 1.36 : 1.0;
    const odSpin = inOverdrive ? 1.60 : 1.0;
    const odReach = inOverdrive ? 1.32 : 1.0;

    const reachMult = (shotType === 'fever' ? 1.35 : 1.0) * odReach;
    const maxReach = PHYSICS.HIT_REACH_XZ * player.charConfig.reach * reachMult;
    const distXZ = Math.hypot(this.ball.pos.x - player.x, this.ball.pos.z - player.z);
    const inHeight = this.ball.pos.y <= PHYSICS.HIT_REACH_Y * reachMult;

    // OFFICIAL OVER-THE-NET FAULT (越網擊球犯規):
    // Hitting the ball BEFORE it crosses the plane of the net (z = 0) onto your side!
    const ballStillOverNet = player.team === 'blue' ? this.ball.pos.z < -0.06 : this.ball.pos.z > 0.06;
    if (ballStillOverNet) {
      if (this.ball.bouncesOnSide === 0 && distXZ < 1.35 && Math.abs(player.z) < 1.25 && inHeight) {
        this._awardFault(player.team, 'reachOverFault');
        return true;
      }
      return false;
    }

    if (distXZ > maxReach || !inHeight) {
      return false;
    }

    // --- OFFICIAL TWO-BOUNCE RULE (雙彈規則) ---
    // First 2 shots (serve return + 3rd shot) MUST bounce once on each side before striking!
    // Smart human timing assist: if standing back at baseline and pressing swing slightly early while ball drops,
    // wait automatically for the bounce instead of firing a frustrating false foul!
    // Only call Two-Bounce Fault if genuinely rushing up near the net/Kitchen to volley high in mid-air!
    if (this.ball.rallyHits < 2 && this.ball.bouncesOnSide === 0) {
      const deliberateServeVolley =
        Math.abs(player.z) < COURT.KITCHEN_DEPTH + 1.45 &&
        this.ball.pos.y > 1.15 &&
        distXZ < 1.15;
      if (deliberateServeVolley) {
        this._awardFault(player.team, 'twoBounceFault');
        return true;
      }
      if (player.activeSwing) {
        player.activeSwing.timer = Math.max(player.activeSwing.timer, 0.36);
      }
      return false;
    }

    // --- OFFICIAL NON-VOLLEY ZONE / KITCHEN RULE (非截擊區規則) ---
    // Standing in the Kitchen is ALLOWED; hitting AFTER a bounce is ALLOWED;
    // VOLLEYING (hitting BEFORE the ball bounces) while touching or inside the Kitchen = KITCHEN FAULT!
    if (player.inKitchen && this.ball.bouncesOnSide === 0) {
      this.stadium.flashKitchenBarrier(player.team, 'locked');
      this._awardFault(player.team, 'kitchenFault');
      return true;
    }

    // Track USAP 9.B Volley Momentum (動量規則): after a legal volley outside the Kitchen,
    // if momentum carries you into/onto the Kitchen within 0.65s -> MOMENTUM FAULT!
    const wasLegalVolley = this.ball.bouncesOnSide === 0 && !player.inKitchen;
    if (wasLegalVolley) {
      player.volleyMomentumTimer = 0.65;
    }

    // Declare effectiveType FIRST (fixes TDZ bug!)
    let effectiveType = shotType;
    let skillId = null;
    if (shotType === 'fever' && player.fever >= PHYSICS.FEVER_MAX) {
      skillId = player.charConfig.skill.id;
      player.fever = 0;
    } else if (this.state.voltBuffSlot === player.slotId && this.state.voltBuffTimer > 0) {
      skillId = 'volt_zone';
      effectiveType = 'fever';
      this.state.voltBuffSlot = -1;
      this.state.voltBuffTimer = 0;
      this.state.slowMoTimer = 0;
    }

    if (skillId) player.activateArmor();
    const incomingSkill = this.ball.skillTag;
    const incomingWasInferno = incomingSkill === 'inferno_smash';
    const incomingWasPopUp = this.ball.isPopUp;
    const isPerfect = distXZ < 1.25 && this.ball.pos.y >= 0.35 && this.ball.pos.y <= 1.95;

    // FEVER COUNTERPLAY: Pressing Dink (J / Shift) with clean timing against a Fever Shot = PERFECT RESET!
    const isPerfectReset = Boolean(incomingSkill) && effectiveType === 'dink' && distXZ < 1.35;
    if (incomingWasInferno && !isPerfectReset) {
      player.stunTimer = 1.25;
      // Heavy fiery knockback pushes defender back 1.1m!
      const knockDir = player.team === 'blue' ? 1 : -1;
      player.z = Math.max(-COURT.PLAYABLE_Z, Math.min(COURT.PLAYABLE_Z, player.z + knockDir * 1.1));
      this.state.shake = Math.max(this.state.shake, 0.42);
    }

    const isStretched =
      !isPerfectReset &&
      ((distXZ > 2.05 && effectiveType !== 'smash') || player.stunTimer > 0.1 || incomingWasInferno);
    const targetSide = player.team === 'blue' ? -1 : 1;
    const rallyAccel = 1 + Math.min(0.36, this.ball.rallyHits * 0.032);

    const opponents = this.players.filter((p) => p.team !== player.team);
    const oppAvgX = opponents.reduce((sum, o) => sum + o.x, 0) / Math.max(1, opponents.length);
    const openCornerSign = oppAvgX >= 0 ? -1 : 1;

    // Smart Open-Court Gap Finder scaled cleanly to exact 20ft (6.10m) USAP court width!
    const edgeGap = COURT.HALF_W - 0.42;
    const candidateXs = [-edgeGap, -1.12, 0.0, 1.12, edgeGap];
    let bestOpenX = openCornerSign * 2.2;
    let bestGapDist = -1;
    for (const cx of candidateXs) {
      const minOppDist = opponents.reduce((m, o) => Math.min(m, Math.abs(o.x - cx)), 99);
      if (minOppDist > bestGapDist) {
        bestGapDist = minOppDist;
        bestOpenX = cx;
      }
    }

    const extremeEdge = COURT.HALF_W - 0.42;
    let tx;
    if (Math.abs(aimX) > 0.15) {
      tx = Math.sign(aimX) * (extremeEdge * (0.76 + Math.min(0.24, Math.abs(aimX) * 0.24)));
    } else {
      tx = bestOpenX + (Math.random() - 0.5) * 0.45;
    }
    // Full 2D Depth Control: W pushes deep toward baseline, S pulls short toward Kitchen/mid-court!
    const forwardIntent = player.team === 'blue' ? -aimZ : aimZ; // +1 = push deep, -1 = drop short
    const depthPush = forwardIntent * 1.65;

    let tz = targetSide * Math.max(2.65, Math.min(COURT.HALF_L - 0.52, 4.65 + depthPush));
    let flightTime = 0.94 / rallyAccel;
    let extraGravity = 1.8;
    let curveAccelX = 0;
    let spinType = 'none';
    let outPopUp = false;
    let shotKind = effectiveType;

    // --- 0. PERFECT RESET COUNTER AGAINST INCOMING FEVER BLAST! ---
    if (isPerfectReset) {
      tx = openCornerSign * (1.2 + Math.random() * 1.1);
      tz = targetSide * (1.15 + Math.random() * 0.7);
      flightTime = 0.92;
      extraGravity = 2.0;
      shotKind = 'dink';
      player.triggerSwing('dink', 0x38bdf8);
      this.state.hitstop = 0.065;
      sound.playPaddleHit(0.95, true, 'dink');
      this.ball.spawnBurst(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, 0x38bdf8, 22, 6.2);
      if (this.state.mode === 'fever') {
        player.fever = Math.min(PHYSICS.FEVER_MAX, player.fever + 25);
      }
      this._emitEvent({
        kind: 'callout',
        text: incomingSkill === 'volt_zone' ? this.t('voltCounter') : this.t('feverReset'),
        color: incomingSkill === 'volt_zone' ? '#facc15' : '#38bdf8',
      });
    }
    // --- 1. HIGH-IMPACT POINT-WINNING FEVER SKILLS! ---
    else if (skillId === 'inferno_smash') {
      // Blazing rocket meteor strike aimed right at the widest open gap!
      tx = Math.abs(aimX) > 0.15 ? Math.sign(aimX) * (COURT.HALF_W - 0.42) : bestOpenX;
      tz = targetSide * (COURT.HALF_L - 0.65);
      flightTime = Math.max(0.36, 0.43 / Math.sqrt(rallyAccel));
      extraGravity = 10.5;
      shotKind = 'fever';
      player.triggerSwing('fever', 0xff4d2e);
      this.state.hitstop = 0.095;
      this.state.shake = 0.50;
      sound.playFeverSkill('inferno_smash');
      this.ball.spawnBurst(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, 0xff4d2e, 30, 9.5);
      this._emitEvent({ kind: 'callout', text: `🔥 ${player.charConfig.skill.name[this.lang]}!`, color: '#ff4d2e' });
    } else if (skillId === 'phantom_curve') {
      // REDESIGNED PHANTOM MIRAGE: 3 Holographic Mirage Balls + High-Speed Wide Dimensional Warp Ambush!
      const warpDir = Math.abs(aimX) > 0.15 ? Math.sign(aimX) : openCornerSign;
      tx = warpDir * (COURT.HALF_W - 0.45);
      tz = targetSide * (4.4 + Math.random() * 1.2);
      flightTime = Math.max(0.52, 0.62 / Math.sqrt(rallyAccel));
      extraGravity = 4.6;
      curveAccelX = warpDir * 8.5;
      shotKind = 'fever';
      player.triggerSwing('fever', 0xd946ef);
      this.state.hitstop = 0.08;
      this.state.shake = 0.34;
      sound.playFeverSkill('phantom_curve');
      this.stadium.spawnWarpPortal(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, 0xd946ef);
      this.ball.spawnBurst(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, 0xd946ef, 26, 8.2);
      this._emitEvent({ kind: 'callout', text: this.t('phantomWarp'), color: '#e879f9' });
    } else if (skillId === 'cryo_freeze') {
      // Aims directly onto the closest opponent to flash-freeze them inside the 3D Ice Crystal Eruption!
      const focusOpp = opponents[0];
      tx = focusOpp ? Math.max(-COURT.HALF_W + 0.6, Math.min(COURT.HALF_W - 0.6, focusOpp.x)) : oppAvgX;
      tz = targetSide * (focusOpp ? Math.max(2.6, Math.min(5.6, Math.abs(focusOpp.z))) : 3.85);
      flightTime = Math.max(0.52, 0.66 / Math.sqrt(rallyAccel));
      extraGravity = 4.8;
      shotKind = 'fever';
      player.triggerSwing('fever', 0x38bdf8);
      this.state.hitstop = 0.075;
      this.state.shake = 0.30;
      sound.playFeverSkill('cryo_freeze');
      this.ball.spawnBurst(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, 0x38bdf8, 28, 7.6);
      this._emitEvent({ kind: 'callout', text: `❄️ ${player.charConfig.skill.name[this.lang]}!`, color: '#38bdf8' });
    } else if (skillId === 'volt_zone') {
      // REDESIGNED THUNDER STRIKE: 3D Sky Lightning Bolt + Zig-Zag Electric Shot + Electrified Landing Shockfield!
      tx = Math.abs(aimX) > 0.15 ? Math.sign(aimX) * (COURT.HALF_W - 0.55) : openCornerSign * (COURT.HALF_W - 0.62);
      tz = targetSide * (4.1 + Math.random() * 1.4);
      flightTime = Math.max(0.46, 0.52 / Math.sqrt(rallyAccel));
      extraGravity = 7.4;
      shotKind = 'fever';
      player.triggerSwing('fever', 0xfacc15);
      this.state.hitstop = 0.085;
      this.state.shake = 0.44;
      sound.playFeverSkill('volt_zone');
      this.ball.spawnLightningStrike(this.ball.pos.x, this.ball.pos.z, 10.0, 0.65);
      this._emitEvent({ kind: 'callout', text: this.t('thunderStrike'), color: '#facc15' });
    }
    // --- 2. DIRECT SMASH [F] OR OVERHEAD SMASH PUTAWAY ---
    else if (
      effectiveType === 'smash' ||
      (incomingWasPopUp &&
        effectiveType !== 'dink' &&
        effectiveType !== 'lob' &&
        (player.isHuman || Math.random() < (this.config.difficulty === 'hard' ? 0.85 : this.config.difficulty === 'normal' ? 0.55 : 0.30)))
    ) {
      const isTrueOverhead = incomingWasPopUp || this.ball.pos.y > 1.05;
      const powFactor = (player.charConfig.power || 1.0) * odPower;
      // Aim aggressively toward open corners while staying safely inside sidelines & baseline!
      tx = Math.abs(aimX) > 0.15 ? Math.sign(aimX) * (COURT.HALF_W - 0.52) : openCornerSign * (COURT.HALF_W - 0.58);
      tz = targetSide * (isTrueOverhead ? 3.8 + Math.random() * 1.6 : 4.2 + Math.random() * 1.5);
      flightTime = Math.max(0.38, ((isTrueOverhead ? 0.49 : 0.58) / powFactor) / Math.sqrt(rallyAccel));
      extraGravity = (isTrueOverhead ? 8.2 : 6.0) * powFactor;
      if ((player.charConfig.spinCurve || 0) * odSpin > 6) {
        curveAccelX = (Math.abs(aimX) > 0.1 ? Math.sign(aimX) : openCornerSign) * (player.charConfig.spinCurve || 4.0) * odSpin * 0.55;
      }
      shotKind = 'smash';
      player.triggerSwing('smash', isTrueOverhead ? 0xff4d2e : 0xf97316);
      this.state.hitstop = isTrueOverhead ? 0.075 : 0.05;
      this.state.shake = isTrueOverhead ? 0.36 : 0.24;
      sound.playPaddleHit(isTrueOverhead ? 1.45 : 1.28, true, 'drive');
      this.ball.spawnBurst(
        this.ball.pos.x,
        this.ball.pos.y,
        this.ball.pos.z,
        isTrueOverhead ? 0xff4d2e : 0xf97316,
        isTrueOverhead ? 24 : 18,
        isTrueOverhead ? 8.2 : 6.8
      );
      this._emitEvent({
        kind: 'callout',
        text: isTrueOverhead ? this.t('overheadSmash') : this.t('smash'),
        color: isTrueOverhead ? '#ff4d2e' : '#fb923c',
      });
    }
    // --- 2.5 DEDICATED SPIN SHOT [C / I]: BANANA CURVE (A/D) · HEAVY TOPSPIN (W) · LOW SLICE (S)! ---
    else if (effectiveType === 'spin') {
      const spinStat = (player.charConfig.spinCurve || 4.0) * odSpin;
      const techBonus = player.charConfig.bodyType === 'technique' ? 1.32 : 1.0;
      const spinDir = Math.abs(aimX) > 0.15 ? Math.sign(aimX) : openCornerSign;
      shotKind = 'spin';

      if (forwardIntent > 0.25 && Math.abs(aimX) < 0.5) {
        // W + C/I -> Heavy Topspin Dipper (dives sharply near baseline & kicks forward fast!)
        spinType = 'topspin';
        tx = Math.abs(aimX) > 0.15 ? Math.sign(aimX) * (COURT.HALF_W - 0.55) : bestOpenX;
        tz = targetSide * Math.min(COURT.HALF_L - 0.58, 5.45 + Math.random() * 0.75);
        flightTime = Math.max(0.58, (0.78 / (player.charConfig.power || 1.0)) / Math.sqrt(rallyAccel));
        extraGravity = 6.4 * techBonus;
        curveAccelX = spinDir * (4.2 + spinStat * 0.25);
        player.triggerSwing('spin', 0xa855f7);
        sound.playPaddleHit(1.12, isPerfect, 'drive');
        this.ball.spawnBurst(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, 0xa855f7, 16, 5.6);
        this._emitEvent({ kind: 'callout', text: this.t('topspinShot'), color: '#c084fc' });
      } else if (forwardIntent < -0.25 && Math.abs(aimX) < 0.5) {
        // S + C/I -> Low Backspin Slice (floats softly mid-court, dies low & brakes on bounce!)
        spinType = 'slice';
        tx = Math.abs(aimX) > 0.15 ? Math.sign(aimX) * (COURT.HALF_W - 0.65) : bestOpenX;
        tz = targetSide * (2.65 + Math.random() * 1.05);
        flightTime = 0.96;
        extraGravity = -1.6;
        curveAccelX = spinDir * (3.6 + spinStat * 0.22);
        player.triggerSwing('spin', 0x38bdf8);
        sound.playPaddleHit(0.76, isPerfect, 'dink');
        this.ball.spawnBurst(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, 0x38bdf8, 14, 4.4);
        this._emitEvent({ kind: 'callout', text: this.t('sliceShot'), color: '#38bdf8' });
      } else {
        // A/D (or Neutral) + C/I -> Wicked Banana Side-Spin Curve (curves wide & kicks sideways!)
        spinType = 'curve';
        tx = spinDir * (COURT.HALF_W - 0.48);
        tz = targetSide * Math.max(2.9, Math.min(COURT.HALF_L - 0.65, 4.75 + depthPush * 0.65));
        flightTime = Math.max(0.68, 0.86 / Math.sqrt(rallyAccel));
        extraGravity = 2.6;
        curveAccelX = spinDir * (11.2 + spinStat * 0.62) * techBonus;
        player.triggerSwing('spin', 0xd946ef);
        sound.playPaddleHit(1.05, isPerfect, 'drive');
        this.ball.spawnBurst(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, 0xd946ef, 18, 6.0);
        this._emitEvent({ kind: 'callout', text: this.t('spinCurve'), color: '#e879f9' });
      }
    }
    // --- 3. STRETCHED / OFF-BALANCE POP-UP ---
    else if (isStretched && effectiveType !== 'lob') {
      outPopUp = true;
      shotKind = 'popup';
      tx = (Math.random() - 0.5) * 3.0;
      tz = targetSide * (2.5 + Math.random() * 1.3);
      flightTime = 1.36;
      extraGravity = -4.2;
      player.triggerSwing('dink');
      sound.playPaddleHit(0.68, false, 'lob');
      this.ball.spawnBurst(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, 0xfef08a, 10, 3.6);
      this._emitEvent({ kind: 'callout', text: this.t('popUp'), color: '#facc15' });
    }
    // --- 4. AUTHENTIC LOW-ARC KITCHEN DINK & 3RD SHOT DROP! ---
    else if (effectiveType === 'dink') {
      const isThirdShotDrop = this.ball.rallyHits === 2 && Math.abs(player.z) > 4.2;
      tx = Math.max(-COURT.HALF_W + 0.32, Math.min(COURT.HALF_W - 0.32, tx));
      tz = targetSide * (1.05 + Math.random() * 0.78);
      // Authentic Pickleball pace: Dink stays controlled & net-skimming (NOT sped up by rallyAccel!)
      flightTime = isThirdShotDrop ? 1.12 : 0.86;
      extraGravity = 1.4;
      const spinAmt = player.charConfig.spinCurve || 0;
      if (spinAmt > 3) {
        const spinDir = Math.abs(aimX) > 0.1 ? Math.sign(aimX) : openCornerSign;
        curveAccelX = spinDir * spinAmt * 0.55;
      }
      shotKind = 'dink';
      player.triggerSwing('dink');
      sound.playPaddleHit(0.62, isPerfect, 'dink');
      this.ball.spawnBurst(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, spinAmt > 7 ? 0xc084fc : 0x5eead4, 9, 3.2);
      if (isThirdShotDrop) this._emitEvent({ kind: 'callout', text: this.t('thirdShotDrop'), color: '#2dd4bf' });
      else if (isPerfect) this._emitEvent({ kind: 'callout', text: this.t('dink'), color: '#2dd4bf' });
    }
    // --- 5. HIGH LOB ---
    else if (effectiveType === 'lob') {
      tx = Math.max(-COURT.HALF_W + 0.35, Math.min(COURT.HALF_W - 0.35, tx));
      tz = targetSide * (COURT.HALF_L - 0.55);
      flightTime = 1.44;
      extraGravity = -4.0;
      shotKind = 'lob';
      player.triggerSwing(this._pickForehandOrBackhand(player));
      sound.playPaddleHit(0.9, isPerfect, 'lob');
      this.ball.spawnBurst(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, 0x93c5fd, 10, 4.0);
      if (isPerfect) this._emitEvent({ kind: 'callout', text: this.t('lob'), color: '#60a5fa' });
    }
    // --- 6. STANDARD DRIVE / CHARGED POWER SHOT WITH PLAYSTYLE POWER & SPIN! ---
    else {
      const isSmash = chargeLevel > 0.62 || (this.ball.pos.y > 1.45 && chargeLevel > 0.32);
      const powerBoost = player.charConfig.power * odPower * (1 + chargeLevel * 0.30 + (isPerfect ? 0.1 : 0));
      const spinBase = (player.charConfig.spinCurve || 0) * odSpin;
      const controlStat = player.charConfig.control || 1.0;

      tz = targetSide * Math.min(COURT.HALF_L - 0.55, 4.1 + chargeLevel * 2.0 + Math.max(0, depthPush));
      flightTime = Math.max(0.44, (1.02 / powerBoost) / rallyAccel);
      extraGravity = (isSmash ? 5.8 : 1.8) * (player.charConfig.bodyType === 'power' ? 1.2 : 1.0);
      shotKind = isSmash ? 'smash' : 'drive';

      if (spinBase > 0) {
        const spinDir = Math.abs(aimX) > 0.1 ? Math.sign(aimX) : openCornerSign;
        curveAccelX = spinDir * spinBase * (0.70 + chargeLevel * 0.35);
      }

      const naturalStroke = isSmash ? 'smash' : this._pickForehandOrBackhand(player);
      const isHeavyPower = player.charConfig.bodyType === 'power' && (chargeLevel > 0.4 || isPerfect);
      const isStrongSpin = player.charConfig.bodyType === 'technique' && Math.abs(curveAccelX) > 7.5;
      const burstCol = isSmash
        ? 0xf97316
        : isStrongSpin
        ? 0xc084fc
        : isHeavyPower
        ? 0xff4d2e
        : isPerfect
        ? 0xfacc15
        : 0xffffff;

      player.triggerSwing(naturalStroke, burstCol);
      if (isSmash) {
        this.state.hitstop = 0.045;
        this.state.shake = 0.20;
      }
      sound.playPaddleHit(powerBoost, isPerfect, 'drive');
      this.ball.spawnBurst(
        this.ball.pos.x,
        this.ball.pos.y,
        this.ball.pos.z,
        burstCol,
        isSmash || isHeavyPower || isStrongSpin ? 16 : 10,
        isSmash ? 6.8 : 4.8
      );
      if (isSmash) this._emitEvent({ kind: 'callout', text: this.t('smash'), color: '#fb923c' });
      else if (isStrongSpin && isPerfect) this._emitEvent({ kind: 'callout', text: this.t('spinShot'), color: '#c084fc' });
      else if (isHeavyPower && isPerfect) this._emitEvent({ kind: 'callout', text: this.t('heavyShot'), color: '#ff4d2e' });
      else if (isPerfect) this._emitEvent({ kind: 'callout', text: this.t('perfect'), color: '#facc15' });
    }

    if (inOverdrive && !skillId) {
      this.ball.spawnBurst(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, 0xffe600, 12, 6.2);
    }

    if (this.state.mode === 'fever' && !skillId && !isPerfectReset && !inOverdrive) {
      const gain = 20 + Math.round(chargeLevel * 18) + (isPerfect ? 12 : 0);
      for (const mate of this.players) {
        if (mate.team === player.team) {
          mate.fever = Math.min(PHYSICS.FEVER_MAX, mate.fever + gain);
        }
      }
    }

    // Final safety clamp so clean shots & smashes NEVER accidentally land out-of-bounds due to rounding!
    tx = Math.max(-COURT.HALF_W + 0.34, Math.min(COURT.HALF_W - 0.34, tx));
    tz = Math.max(-COURT.HALF_L + 0.45, Math.min(COURT.HALF_L - 0.45, tz));

    // Contact Impact Shockwave Flash right at the ball strike point!
    const impactHex =
      inOverdrive
        ? 0xffe600
        : skillId === 'inferno_smash'
        ? 0xff4d2e
        : skillId === 'phantom_curve'
        ? 0xd946ef
        : skillId === 'cryo_freeze'
        ? 0x00f5ff
        : skillId === 'volt_zone'
        ? 0xfacc15
        : shotKind === 'smash'
        ? 0xff6b00
        : shotKind === 'spin'
        ? (spinType === 'slice' ? 0x38bdf8 : 0xd946ef)
        : shotKind === 'dink'
        ? 0x2dd4bf
        : player.charConfig.accent;
    player.triggerImpactFlash(this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, impactHex);

    // Reset our team's Kitchen unlock flag once we hit the ball back over the net (next ball must bounce in Kitchen again!)
    if (this.state.kitchenUnlocked[player.team]) {
      this.state.kitchenUnlocked[player.team] = false;
      this.stadium.setKitchenUnlockedVisual(player.team, false);
    }

    this.ball.rallyHits += 1;
    this.ball.launchToTarget(tx, tz, flightTime, {
      extraGravity,
      curveAccelX,
      spinType,
      skillTag: skillId,
      isPopUp: outPopUp,
      shotKind,
      team: player.team,
      slotId: player.slotId,
    });
    if (skillId === 'phantom_curve') {
      const warpShift = (tx >= 0 ? 1 : -1) * 2.05;
      this.ball.spawnPhantomMirage(tx, tz, flightTime, warpShift, (ox, oy, oz, nx, ny, nz) => {
        this.stadium.spawnWarpPortal(ox, oy, oz, 0x00f5ff);
        this.stadium.spawnWarpPortal(nx, ny, nz, 0xe879f9);
        this.state.shake = Math.max(this.state.shake, 0.18);
      });
    }
    this._triggerOpponentsSplitStep(player.team);
    return true;
  }

  _onBallBounce(x, z, bounceCount) {
    sound.playBounce(bounceCount === 1 ? 1.0 : 0.6);
    this.ball.spawnBurst(x, 0.08, z, 0xe2e8f0, 6, 2.5);

    if (bounceCount === 1 && this.ball.skillTag === 'cryo_freeze') {
      this.state.iceZoneTimer = 6.0;
      this.state.iceZoneTeam = this.ball.lastHitTeam;
      this.state.iceZonePos = { x, z };
      this.stadium.triggerIceEruption(x, z);
      this.state.shake = Math.max(this.state.shake, 0.34);
      this.ball.spawnBurst(x, 0.25, z, 0x00f5ff, 30, 7.6);
      this.ball.spawnBurst(x, 0.35, z, 0xe0f7ff, 16, 5.8);
      // Immediate Flash-Freeze Impact: any enemy caught near the ice eruption gets frozen solid + heavily slowed!
      for (const opp of this.players) {
        if (opp.team !== this.ball.lastHitTeam && opp.overdriveTimer <= 0) {
          const dIce = Math.hypot(opp.x - x, opp.z - z);
          if (dIce < 2.95) {
            opp.stunTimer = Math.max(opp.stunTimer, 0.65);
            opp.slowTimer = Math.max(opp.slowTimer, 2.6);
          }
        }
      }
    }

    if (bounceCount === 1 && this.ball.skillTag === 'inferno_smash') {
      this.state.shake = Math.max(this.state.shake, 0.36);
      this.stadium.spawnInfernoImpact(x, z);
      this.ball.spawnBurst(x, 0.25, z, 0xff4d2e, 28, 8.5);
      this.ball.spawnBurst(x, 0.35, z, 0xfacc15, 14, 6.2);
    }

    // THUNDER STRIKE LANDING: Massive 3D Sky-to-Court Thunderbolt + 4.2s Electrified Shockfield!
    if (bounceCount === 1 && this.ball.skillTag === 'volt_zone') {
      this.state.shake = Math.max(this.state.shake, 0.42);
      this.ball.spawnLightningStrike(x, z, 14.0, 1.05);
      this.state.voltZoneTimer = 4.2;
      this.state.voltZoneTeam = this.ball.lastHitTeam;
      this.state.voltZonePos = { x, z };
      this.stadium.voltZone.position.set(x, 0.032, z);
      this.stadium.voltZone.visible = true;
    }

    if (this.state.phase !== 'rally') return;

    const bounceSide = z >= 0 ? 'blue' : 'red';
    const inX = Math.abs(x) <= COURT.HALF_W + PHYSICS.BALL_RADIUS;
    const inZ = Math.abs(z) <= COURT.HALF_L + PHYSICS.BALL_RADIUS;

    if (bounceCount === 1) {
      this.stadium.spawnBounceRipple(x, z, inX && inZ && bounceSide !== this.ball.lastHitTeam);
      if (bounceSide === this.ball.lastHitTeam) {
        this._awardFault(this.ball.lastHitTeam, 'netFault');
        return;
      }
      if (!inX || !inZ) {
        this._awardFault(this.ball.lastHitTeam, 'outOfBounds');
        return;
      }
      // Official USAP Serve Check: touching the Kitchen line (including ball radius!) is a Service Fault!
      if (this.ball.rallyHits === 0) {
        const hitKitchenOrLine = Math.abs(z) <= COURT.KITCHEN_DEPTH + PHYSICS.BALL_RADIUS;
        const wrongDiagonal = (this.state.targetServeSignX > 0 && x < -0.05) || (this.state.targetServeSignX < 0 && x > 0.05);
        if (hitKitchenOrLine || wrongDiagonal) {
          this._awardFault(this.ball.lastHitTeam, 'serviceFault');
          return;
        }
      }

      // KITCHEN RULE UNLOCK: Ball bounced inside bounceSide's Kitchen -> NOW stepping into Kitchen to hit is LEGAL!
      if (Math.abs(z) <= COURT.KITCHEN_DEPTH + PHYSICS.BALL_RADIUS) {
        if (!this.state.kitchenUnlocked[bounceSide]) {
          this.state.kitchenUnlocked[bounceSide] = true;
          this.stadium.flashKitchenBarrier(bounceSide, 'unlock');
          const localTeam = this.players[this.localSlot]?.team || 'blue';
          if (bounceSide === localTeam) {
            this._emitEvent({ kind: 'callout', text: this.t('kitchenUnlocked'), color: '#10b981' });
          }
        }
      }
    } else if (bounceCount >= 2) {
      const winner = this.ball.lastHitTeam;
      this._resolveRallyOutcome(winner, 'doubleBounce');
    }
  }

  _awardFault(faultTeam, reasonKey) {
    sound.playWhistle();
    const winner = faultTeam === 'blue' ? 'red' : 'blue';
    this._resolveRallyOutcome(winner, reasonKey);
  }

  // OFFICIAL USAP PICKLEBALL SIDE-OUT SCORING + TRUE 2v2 PARTNER SWITCHING!
  _resolveRallyOutcome(rallyWinner, reasonKey) {
    if (this.state.phase !== 'rally') return;
    this.clearInput();
    this.state.phase = 'point_end';
    this.state.pointEndTimer = 1.85;
    this.state.cheerTimer = 1.5;
    this.ball.active = false;
    this.stadium.targetRing.visible = false;
    this.stadium.updateAimPreview(false);

    const isDoubles = this.players.length === 4;
    let outcomeMsg = '';
    let bannerColor = rallyWinner === 'blue' ? '#38bdf8' : '#fb7185';

    const scored = rallyWinner === this.state.servingTeam;
    if (scored) {
      // ONLY serving team scores -> AND ONLY serving team partners swap Left/Right sides!
      if (rallyWinner === 'blue') this.state.scoreBlue += 1;
      else this.state.scoreRed += 1;

      if (isDoubles) {
        const servingMates = this.players.filter((p) => p.team === this.state.servingTeam);
        for (const m of servingMates) {
          m.courtSide = m.courtSide === 'right' ? 'left' : 'right';
        }
      }
      outcomeMsg = rallyWinner === 'blue' ? this.t('pointBlue') : this.t('pointRed');
    } else {
      // Receiving team won rally -> NO point scored, NEVER swap sides!
      if (isDoubles && this.state.serverNumber === 1) {
        this.state.serverNumber = 2;
        // Pass serve to the partner on the same serving team!
        const partner = this.players.find(
          (p) => p.team === this.state.servingTeam && p.slotId !== this.state.serverSlot
        );
        if (partner) this.state.serverSlot = partner.slotId;
        outcomeMsg = this.t('secondServer');
        bannerColor = '#facc15';
      } else {
        // SIDE OUT! New serving team's player currently on the RIGHT (even) court becomes Server #1!
        this.state.servingTeam = rallyWinner;
        this.state.serverNumber = 1;
        if (isDoubles) {
          const rightPlayer = this.players.find(
            (p) => p.team === rallyWinner && p.courtSide === 'right'
          );
          this.state.serverSlot = rightPlayer ? rightPlayer.slotId : rallyWinner === 'blue' ? 0 : 1;
        } else {
          this.state.serverSlot = rallyWinner === 'blue' ? 0 : 1;
        }
        outcomeMsg = rallyWinner === 'blue' ? this.t('sideOutBlue') : this.t('sideOutRed');
      }
    }

    const bannerText = `${this.t(reasonKey)} · ${outcomeMsg}`;
    this._emitEvent({
      kind: 'point',
      rallyWinner, scored,
      text: bannerText,
      color: bannerColor,
      scoreBlue: this.state.scoreBlue,
      scoreRed: this.state.scoreRed,
      servingTeam: this.state.servingTeam,
      serverNumber: isDoubles ? this.state.serverNumber : null,
    });

    this._syncScoreboardUI();

    const maxS = Math.max(this.state.scoreBlue, this.state.scoreRed);
    const diff = Math.abs(this.state.scoreBlue - this.state.scoreRed);
    if (maxS >= this.config.winScore && diff >= PHYSICS.WIN_BY) {
      this._emitEvent({
        kind: 'match_end',
        winner: rallyWinner,
        scoreBlue: this.state.scoreBlue,
        scoreRed: this.state.scoreRed,
      });
    }
  }

  _emitEvent(ev) {
    this._handleClientEvent(ev);
    if (this.config.isOnline && this.net.isHost) {
      this.net.broadcastEvent(ev);
    }
  }

  _handleClientEvent(ev) {
    if (ev.kind === 'callout' || ev.kind === 'point') {
      this.ui.showCallout(ev.text, ev.color, ev.kind === 'point');
    }
    if (ev.kind === 'point') {
      sound.playPoint(ev.rallyWinner === this.players[this.localSlot]?.team);
      for (const player of this.players) {
        player.vx = player.vz = 0;
        player.charging = false;
        if (ev.scored) player.triggerReaction(player.team === ev.rallyWinner);
      }
      this.ui.updateScore(ev.scoreBlue, ev.scoreRed, this.config.winScore, ev.servingTeam, ev.serverNumber);
    }
    if (ev.kind === 'match_end') {
      this.clearInput();
      this.state.phase = 'match_end';
      const localTeam = this.players[this.localSlot]?.team || 'blue';
      const didLocalWin = ev.winner === localTeam;
      sound.playMatchEnd(didLocalWin);
      this.ui.showMatchEnd(didLocalWin, ev.scoreBlue, ev.scoreRed);
    }
  }

  _buildSnapshot() {
    return {
      phase: this.state.phase,
      sb: this.state.scoreBlue,
      sr: this.state.scoreRed,
      st: this.state.servingTeam,
      sn: this.state.serverNumber,
      srv: this.state.serverSlot,
      sfr: this.state.serveFromRight,
      ice: this.state.iceZoneTimer > 0 ? this.state.iceZonePos : null,
      vz: this.state.voltZoneTimer > 0 ? this.state.voltZonePos : null,
      b: {
        a: this.ball.active,
        x: +this.ball.pos.x.toFixed(3),
        y: +this.ball.pos.y.toFixed(3),
        z: +this.ball.pos.z.toFixed(3),
        vx: +this.ball.vel.x.toFixed(2),
        vy: +this.ball.vel.y.toFixed(2),
        vz: +this.ball.vel.z.toFixed(2),
        sk: this.ball.skillTag,
        sp: this.ball.spinType,
        kd: this.ball.shotKind,
        bo: this.ball.bouncesOnSide,
        lt: this.ball.lastHitTeam,
        pu: this.ball.isPopUp,
        rh: this.ball.rallyHits,
      },
      ps: this.players.map((p) => ({
        x: +p.x.toFixed(3),
        z: +p.z.toFixed(3),
        vx: +p.vx.toFixed(2),
        vz: +p.vz.toFixed(2),
        f: +p.facing.toFixed(2),
        fv: Math.round(p.fever),
        od: +p.overdriveTimer.toFixed(2),
        armor: +p.armorTimer.toFixed(2),
        st: +p.swingTimer.toFixed(2),
        sy: p.swingType,
        ch: p.charging,
        ct: +p.chargeTime.toFixed(2),
        sl: p.slowTimer > 0,
        ik: p.inKitchen,
      })),
    };
  }

  _applyGuestSnapshot(snap) {
    if (this.state.phase !== snap.phase && snap.phase !== 'rally') this.clearInput();
    if (this.state.phase !== 'serve' && snap.phase === 'serve') {
      for (const p of this.players) p.resetPose();
    }
    this.state.phase = snap.phase;
    this.state.scoreBlue = snap.sb;
    this.state.scoreRed = snap.sr;
    this.state.servingTeam = snap.st;
    this.state.serverNumber = snap.sn;
    this.state.serverSlot = snap.srv;
    this.ui.updateScore(
      snap.sb,
      snap.sr,
      this.config.winScore,
      snap.st,
      this.config.format === '2v2' ? snap.sn : null
    );
    this.stadium.updateJumbotron(
      snap.sb,
      snap.sr,
      snap.st,
      this.config.format === '2v2' ? `2V2 · SERVER #${snap.sn}` : '1V1 CYBER SINGLES'
    );

    if (snap.ice) {
      if (!this.stadium.iceZone.visible) {
        this.stadium.triggerIceEruption(snap.ice.x, snap.ice.z);
      } else {
        this.stadium.iceZone.position.set(snap.ice.x, 0.03, snap.ice.z);
      }
      this.stadium.iceZone.visible = true;
    } else {
      this.stadium.iceZone.visible = false;
    }

    if (snap.vz) {
      this.stadium.voltZone.position.set(snap.vz.x, 0.032, snap.vz.z);
      this.stadium.voltZone.visible = true;
    } else {
      this.stadium.voltZone.visible = false;
    }

    this.ball.active = snap.b.a;
    this.ball.pos.set(snap.b.x, snap.b.y, snap.b.z);
    this.ball.vel.set(snap.b.vx, snap.b.vy, snap.b.vz);
    this.ball.rallyHits = snap.b.rh;
    this.ball.bouncesOnSide = snap.b.bo ?? 0;
    this.ball.lastHitTeam = snap.b.lt ?? null;
    const styleChanged =
      this.ball.skillTag !== snap.b.sk ||
      this.ball.spinType !== (snap.b.sp || 'none') ||
      this.ball.shotKind !== (snap.b.kd || 'drive') ||
      this.ball.isPopUp !== Boolean(snap.b.pu);
    this.ball.skillTag = snap.b.sk;
    this.ball.spinType = snap.b.sp || 'none';
    this.ball.shotKind = snap.b.kd || 'drive';
    this.ball.isPopUp = Boolean(snap.b.pu);
    if (styleChanged) {
      this.ball._setBallStyle(snap.b.sk);
    }

    if (this.ball.active) {
      this.ball.trailPoints.unshift(this.ball.pos.clone());
      if (this.ball.trailPoints.length > this.ball.trailLength) {
        this.ball.trailPoints.pop();
      }
    } else if (this.ball.trailPoints.length > 0) {
      this.ball.trailPoints = [];
    }

    snap.ps.forEach((ps, idx) => {
      const p = this.players[idx];
      if (!p) return;
      if (Math.hypot(ps.x - p.x, ps.z - p.z) > 2.5) {
        p.x = ps.x;
        p.z = ps.z;
      } else {
        p.x += (ps.x - p.x) * 0.55;
        p.z += (ps.z - p.z) * 0.55;
      }
      p.vx = ps.vx;
      p.vz = ps.vz;
      p.facing = ps.f;
      p.fever = ps.fv;
      p.overdriveTimer = ps.od || 0;
      p.armorTimer = ps.armor || 0;
      if (ps.st > p.swingTimer + 0.05) {
        p.triggerSwing(ps.sy || 'forehand');
      }
      p.swingTimer = ps.st;
      p.swingType = ps.sy;
      p.charging = ps.ch;
      p.chargeTime = ps.ct;
      p.slowTimer = ps.sl ? 0.5 : 0;
      p.inKitchen = ps.ik;
    });

    if (snap.phase === 'serve') {
      this.state.serveFromRight = snap.sfr;
      this._highlightServeBox();
      this.refreshServePrompt();
    } else {
      this.ui.setServePrompt('');
      this.stadium.serviceBoxHighlight.visible = false;
    }
  }

  _updateCamera(dt) {
    const localPlayer = this.players[this.localSlot] || this.players[0];
    const side = localPlayer && localPlayer.team === 'red' ? -1 : 1;
    this.stadium.setFarStandVisible?.(side > 0);

    const trackX = localPlayer ? localPlayer.x * 0.24 : 0;
    const extraBack = localPlayer ? Math.max(0, Math.abs(localPlayer.z) - 6.4) * 0.65 : 0;
    const targetX = trackX;
    const targetY = 12 + extraBack * 0.45;
    const targetZ = side * (13.4 + extraBack);

    this.camera.position.x += (targetX - this.camera.position.x) * Math.min(1, dt * 6);
    this.camera.position.y += (targetY - this.camera.position.y) * Math.min(1, dt * 6);
    this.camera.position.z += (targetZ - this.camera.position.z) * Math.min(1, dt * 6);

    let shakeX = 0;
    let shakeY = 0;
    if (this.state.shake > 0) {
      this.state.shake = Math.max(0, this.state.shake - dt * 1.4);
      shakeX = (Math.random() - 0.5) * this.state.shake * 0.8;
      shakeY = (Math.random() - 0.5) * this.state.shake * 0.6;
    }

    this.camera.position.x += shakeX;
    this.camera.position.y += shakeY;
    this.camera.lookAt(trackX * 0.35, 0.4, side * 0.55);
  }

  _updateLandingTarget(localInput = null) {
    if (!this.ball.active || this.state.phase !== 'rally') {
      this.stadium.targetRing.visible = false;
      this.stadium.updateAimPreview(false);
      return;
    }
    const pred = this.ball.predictLandingPoint();
    const me = this.players[this.localSlot];

    if (pred && Math.abs(pred.x) < COURT.APRON_W / 2 && Math.abs(pred.z) < COURT.APRON_L / 2) {
      this.stadium.targetRing.visible = true;
      this.stadium.targetRing.position.set(pred.x, 0.025, pred.z);
      this.stadium.setLandingCountdown(pred.time);

      const mustWaitBounce =
        this.ball.bouncesOnSide === 0 && (this.ball.rallyHits < 2 || (me && me.inKitchen));
      const inHitZone =
        me &&
        !mustWaitBounce &&
        this.ball.lastHitTeam !== me.team &&
        Math.hypot(this.ball.pos.x - me.x, this.ball.pos.z - me.z) <= PHYSICS.HIT_REACH_XZ * me.charConfig.reach &&
        this.ball.pos.y <= PHYSICS.HIT_REACH_Y;

      // Properly reset targetRing baseScale every frame (fixes scale leak after Pop-Up!)
      if (this.ball.isPopUp) {
        this.stadium.targetOuterMat.color.setHex(0xff3b30);
        this.stadium.targetRing.userData.baseScale = 1.48;
      } else {
        this.stadium.targetRing.userData.baseScale = 1.0;
        if (inHitZone) this.stadium.targetOuterMat.color.setHex(0x4ade80);
        else if (mustWaitBounce && me && this.ball.lastHitTeam !== me.team) this.stadium.targetOuterMat.color.setHex(0xf97316);
        else if (this.ball.skillTag === 'inferno_smash') this.stadium.targetOuterMat.color.setHex(0xff4d2e);
        else if (this.ball.skillTag === 'phantom_curve' || this.ball.spinType === 'curve' || this.ball.spinType === 'topspin') this.stadium.targetOuterMat.color.setHex(0xd946ef);
        else if (this.ball.skillTag === 'cryo_freeze' || this.ball.spinType === 'slice') this.stadium.targetOuterMat.color.setHex(0x38bdf8);
        else if (this.ball.skillTag === 'volt_zone') this.stadium.targetOuterMat.color.setHex(0xfacc15);
        else this.stadium.targetOuterMat.color.setHex(0xfef08a);
      }
    } else {
      this.stadium.targetRing.visible = false;
    }

    // Real-Time Full 2D Aim Trajectory Preview + Opponent Crosshair (reflects A/D angle AND W/S depth!)
    const hasAimDir = localInput && (Math.abs(localInput.moveX) > 0.15 || Math.abs(localInput.moveZ) > 0.15);
    if (me && localInput && this.ball.lastHitTeam !== me.team && (me.charging || hasAimDir)) {
      const targetSide = me.team === 'blue' ? -1 : 1;
      const aimX = localInput.moveX || 0;
      const aimZ = localInput.moveZ || 0;
      const forwardIntent = me.team === 'blue' ? -aimZ : aimZ;
      const tx = Math.abs(aimX) > 0.15 ? Math.sign(aimX) * (COURT.HALF_W - 0.45) : 0;
      const cRatio = Math.min(1, (me.chargeTime || 0) / PHYSICS.CHARGE_TIME_MAX);
      const rawZ = 4.65 + forwardIntent * 1.65 + cRatio * 1.35;
      const tz = targetSide * Math.max(2.65, Math.min(COURT.HALF_L - 0.52, rawZ));
      const spinAmt = (me.charConfig.spinCurve || 0) * (Math.abs(aimX) > 0.15 ? Math.sign(aimX) : 0);
      const aimCol =
        cRatio > 0.65
          ? 0xff4d2e
          : me.charConfig.bodyType === 'technique'
          ? 0xd946ef
          : forwardIntent < -0.25
          ? 0x2dd4bf
          : 0x38bdf8;
      this.stadium.updateAimPreview(true, me.x, me.z, tx, tz, spinAmt, aimCol);
    } else {
      this.stadium.updateAimPreview(false);
    }
  }

  _stepSimulation(rawDt) {
    const dt = Math.min(0.05, rawDt);
    this.clockTime += dt;


    if (this.state.cheerTimer > 0) this.state.cheerTimer -= dt;
    this.stadium.update(dt, this.clockTime, this.state.cheerTimer);

    if (this.state.hitstop > 0) {
      this.state.hitstop -= dt;
      this._updateCamera(dt);
      return;
    }

    if (this.config.isOnline && !this.net.isHost) {
      const localInput = this._collectLocalInput(dt);
      this.netSendAccum += dt;
      if (this.netSendAccum >= 1 / 30 || localInput.swingDrive || localInput.swingSmash || localInput.swingSpin || localInput.swingDink || localInput.swingLob || localInput.triggerSkill || localInput.releaseCharge) {
        this.netSendAccum = 0;
        this.net.sendGuestInput(localInput);
      }
      for (const p of this.players) p.updateVisuals(dt, this.clockTime, this.state.mode === 'fever', this.ball.pos);
      this.ball.syncVisuals();
      this._updateLandingTarget(localInput);
      this._updateHUD();
      this._updateCamera(dt);
      return;
    }

    if (this.state.iceZoneTimer > 0) {
      this.state.iceZoneTimer -= dt;
      if (this.state.iceZoneTimer <= 0) {
        this.stadium.iceZone.visible = false;
      }
    }
    if (this.state.voltZoneTimer > 0) {
      this.state.voltZoneTimer -= dt;
      if (this.state.voltZoneTimer <= 0) {
        this.stadium.voltZone.visible = false;
      }
    }
    if (this.state.slowMoTimer > 0) this.state.slowMoTimer -= dt;
    if (this.state.voltBuffTimer > 0) {
      this.state.voltBuffTimer -= dt;
      if (this.state.voltBuffTimer <= 0) this.state.voltBuffSlot = -1;
    }

    if (this.state.phase === 'serve') {
      this.state.serveTimer += dt;
    } else if (this.state.phase === 'point_end') {
      this.state.pointEndTimer -= dt;
      if (this.state.pointEndTimer <= 0) {
        this._resetPositionsForServe();
      }
    }

    const localInput = this._collectLocalInput(dt);

    for (const p of this.players) {
      const playerDt =
        this.state.slowMoTimer > 0 && this.state.slowMoTeam !== p.team ? dt * 0.4 : dt;

      let input;
      if (p.slotId === this.localSlot) {
        input = localInput;
      } else if (p.isHuman && this.config.isOnline && this.net.isHost && this.net.roster.some(r => r.slot === p.slotId)) {
        input = this.net.consumeGuestInput(p.slotId);
      } else {
        input = this.ai.computeInput(p, this.players, this.ball, this.state, playerDt);
      }

      this._applyPlayerInput(p, input, playerDt);
      p.updateVisuals(playerDt, this.clockTime, this.state.mode === 'fever', this.ball.pos);
    }

    const ballDt = this.state.slowMoTimer > 0 ? dt * 0.30 : dt;
    this.ball.step(ballDt, {
      onNetHit: () => {
        sound.playNetHit();
        this.state.shake = Math.max(this.state.shake, 0.14);
      },
      onNetCordPlayOn: () => {
        sound.playNetHit();
        this._emitEvent({ kind: 'callout', text: this.t('letPlayOn'), color: '#38bdf8' });
      },
      onBounce: (x, z, count) => this._onBallBounce(x, z, count),
    });

    this._updateLandingTarget(localInput);
    this._updateHUD();
    this._updateCamera(dt);

    if (this.config.isOnline && this.net.isHost) {
      this.netSendAccum += dt;
      if (this.netSendAccum >= 1 / 30) {
        this.netSendAccum = 0;
        this.net.broadcastState(this._buildSnapshot());
      }
    }
  }

  _updateHUD() {
    const me = this.players[this.localSlot];
    if (!me) return;
    this.ui.updateFever(me.fever, me.charConfig, me.overdriveTimer);
    this.ui.setKitchenWarning(
      me.inKitchen && this.state.phase === 'rally' && this.ball.bouncesOnSide === 0
    );
    if (this.state.phase === 'rally' && this.ball.rallyHits === 0) {
      this.ui.setTwoBounceBadge(this.t('twoBounce1'));
    } else if (this.state.phase === 'rally' && this.ball.rallyHits === 1) {
      this.ui.setTwoBounceBadge(this.t('twoBounce2'));
    } else {
      this.ui.setTwoBounceBadge('');
    }
    const showRally = this.state.phase === 'rally' && this.ball.rallyHits >= 3;
    const speedPct = Math.round(Math.min(36, this.ball.rallyHits * 3.2));
    this.ui.setRallyCounter(showRally ? `🔥 ${this.ball.rallyHits} ${this.t('rallyLabel')} · +${speedPct}%` : '');
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const now = performance.now();
    const dt = (now - this.lastFrame) / 1000;
    this.lastFrame = now;

    // Static overlays need neither simulation nor a post-processing pass.
    if (['menu', 'paused'].includes(this.state.phase)) return;
    if (this.state.phase === 'match_end') {
      if (!this.players.some(p => p.reactionTimer > 0)) return;
      const elapsed = Math.min(.05, dt);
      this.clockTime += elapsed;
      for (const p of this.players) p.updateVisuals(elapsed, this.clockTime, false);
    } else {
      this._stepSimulation(dt);
    }
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
