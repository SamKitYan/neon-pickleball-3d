// V2 Tactical 1v1 & 2v2 Pickleball AI (Respects Dynamic courtSide Switching, Kitchen Dink Battles, Inertia & Fatigue)
import { COURT, DIFFICULTIES, PHYSICS } from './config.js';

export class PickleballAI {
  constructor(difficultyId = 'normal') {
    this.setDifficulty(difficultyId);
    this.slotMemory = new Map();
  }

  setDifficulty(id) {
    this.diff = DIFFICULTIES[id] || DIFFICULTIES.normal;
  }

  _getMem(slotId) {
    if (!this.slotMemory.has(slotId)) {
      this.slotMemory.set(slotId, {
        reactionTimer: 0,
        cachedTargetX: 0,
        cachedTargetZ: 0,
        velX: 0,
        velZ: 0,
        lastSeenRally: -1,
      });
    }
    return this.slotMemory.get(slotId);
  }

  computeInput(player, allPlayers, ball, state, dt) {
    const mem = this._getMem(player.slotId);
    const input = {
      moveX: 0,
      moveZ: 0,
      swingDrive: false,
      swingSmash: false,
      swingSpin: false,
      swingDink: false,
      swingLob: false,
      triggerSkill: false,
    };

    const sideSign = player.team === 'blue' ? 1 : -1;
    const teammates = allPlayers.filter((p) => p.team === player.team);
    const isDoubles = teammates.length > 1;
    const partner = isDoubles ? teammates.find((p) => p.slotId !== player.slotId) : null;

    if (state.phase === 'serve') {
      mem.velX *= 0.8;
      mem.velZ *= 0.8;
      mem.lastSeenRally = -1;
      if (state.serverSlot === player.slotId && state.serveTimer > 0.85) {
        input.swingDrive = true;
      }
      return input;
    }

    // Respect real Kitchen rule: AI avoids stepping into Kitchen until ball bounces in Kitchen (to avoid NVZ Foul!)
    const kitchenLegal = Boolean(state.kitchenUnlocked?.[player.team]);

    // Dynamic Home Positioning respecting official 2v2 player.courtSide ('right' | 'left') & 20ft×44ft court!
    let homeX = 0;
    let homeZ = sideSign * (COURT.KITCHEN_DEPTH + 1.45);
    if (isDoubles) {
      // Blue 'right' = +x, 'left' = -x; Red 'right' = -x, 'left' = +x
      const sideXSign = (player.courtSide === 'right' ? 1 : -1) * sideSign;
      homeX = sideXSign * (COURT.HALF_W * 0.48);
      // After 2-bounce rule clears, both doubles pros push up right outside the 7ft Kitchen line!
      homeZ = sideSign * (ball.rallyHits >= 2 ? COURT.KITCHEN_DEPTH + 0.52 : COURT.KITCHEN_DEPTH + 2.05);
    } else if (ball.rallyHits >= 2) {
      homeZ = sideSign * (COURT.KITCHEN_DEPTH + 1.28);
    }

    let targetX = homeX;
    let targetZ = homeZ;

    // If AI stepped into Kitchen for a bounced dink and already hit it back, step back outside Kitchen line!
    if (!kitchenLegal && Math.abs(player.z) <= COURT.KITCHEN_DEPTH + 0.15) {
      targetZ = sideSign * (COURT.KITCHEN_DEPTH + 0.65);
    }

    const ballComingToMySide =
      ball.active &&
      ((sideSign > 0 && (ball.vel.z > 0 || ball.pos.z > 0)) ||
        (sideSign < 0 && (ball.vel.z < 0 || ball.pos.z < 0)));

    if (ballComingToMySide) {
      const pred = ball.predictLandingPoint();
      let bx = pred ? pred.x : ball.pos.x;
      let bz = pred ? pred.z : ball.pos.z;

      // Phantom Mirage fools AI into chasing the decoy lane until AFTER the mid-air warp completes!
      if (ball.skillTag === 'phantom_curve' && (!ball.hasCrossedNet || (pred && pred.time > 0.24))) {
        bx = -bx * 0.88;
      }

      const predOnMySide = sideSign > 0 ? bz > -0.4 : bz < 0.4;
      let shouldChase = predOnMySide;

      if (isDoubles && partner && predOnMySide) {
        const myDist = Math.hypot(player.x - bx, player.z - bz);
        const partnerDist = Math.hypot(partner.x - bx, partner.z - bz);
        const partnerBias = partner.isHuman ? -0.65 : 0;
        if (partnerDist + partnerBias < myDist - 0.25) {
          shouldChase = false;
          targetX = bx > 0 ? -1.65 : 1.65;
          targetZ = sideSign * (COURT.KITCHEN_DEPTH + 0.75);
        }
      }

      if (shouldChase) {
        if (mem.lastSeenRally !== ball.rallyHits) {
          mem.lastSeenRally = ball.rallyHits;
          const baitedByLob = ball.shotKind === 'lob' && Math.abs(player.z) < COURT.KITCHEN_DEPTH + 1.4;
          const surprisedBySmash = ball.shotKind === 'smash';
          const shockedByFever = Boolean(ball.skillTag);
          const trickedBySpin = ball.shotKind === 'spin';
          mem.reactionTimer =
            this.diff.reactionDelay +
            (isDoubles ? 0.05 : 0) +
            (baitedByLob ? 0.28 : 0) +
            (surprisedBySmash ? 0.20 : 0) +
            (trickedBySpin ? 0.12 : 0) +
            (shockedByFever ? 0.34 : 0);
        }

        mem.reactionTimer -= dt;
        if (mem.reactionTimer <= 0) {
          mem.reactionTimer = Math.max(0.10, this.diff.reactionDelay * 0.95);
          const fatigueErr = Math.max(0, ball.rallyHits - 4) * 0.085;
          const jitter = (Math.random() - 0.5) * (this.diff.errorMargin + fatigueErr);
          mem.cachedTargetX = Math.max(-COURT.PLAYABLE_X, Math.min(COURT.PLAYABLE_X, bx + jitter));

          let desiredZ = bz;
          const minSafeZ = COURT.KITCHEN_DEPTH + 0.25;
          if (!kitchenLegal) {
            // Stay outside Kitchen line until ball actually bounces in Kitchen (prevents NVZ Foul)
            if (sideSign > 0 && desiredZ < minSafeZ) desiredZ = minSafeZ;
            if (sideSign < 0 && desiredZ > -minSafeZ) desiredZ = -minSafeZ;
          }
          mem.cachedTargetZ =
            sideSign > 0
              ? Math.max(0.68, Math.min(COURT.PLAYABLE_Z, desiredZ))
              : Math.min(-0.68, Math.max(-COURT.PLAYABLE_Z, desiredZ));
        }

        targetX = mem.cachedTargetX;
        targetZ = mem.cachedTargetZ;
        if (!kitchenLegal) {
          const minSafeZ = COURT.KITCHEN_DEPTH + 0.25;
          if (sideSign > 0 && targetZ < minSafeZ) targetZ = minSafeZ;
          if (sideSign < 0 && targetZ > -minSafeZ) targetZ = -minSafeZ;
        }

        // Tighter realistic reach in 2v2 & against high-impact FEVER skills / Smashes so rallies finish decisively!
        const doublesReachScale = isDoubles ? 0.67 : 0.74;
        const skillPenalty = ball.skillTag ? 0.76 : ball.shotKind === 'smash' ? 0.86 : 1.0;
        const aiReach = PHYSICS.HIT_REACH_XZ * doublesReachScale * skillPenalty * player.charConfig.reach;
        const distXZ = Math.hypot(ball.pos.x - player.x, ball.pos.z - player.z);
        const ballOnMySideNow = sideSign > 0 ? ball.pos.z > 0.1 : ball.pos.z < -0.1;
        const canStrike =
          ballOnMySideNow &&
          distXZ < aiReach &&
          ball.pos.y < PHYSICS.HIT_REACH_Y * 0.95 &&
          ball.lastHitTeam !== player.team &&
          player.swingCooldown <= 0;

        if (canStrike) {
          const insideKitchen = Math.abs(player.z) <= COURT.KITCHEN_DEPTH + 0.06;
          const mustBounce =
            (insideKitchen && ball.bouncesOnSide === 0) ||
            (ball.rallyHits < 2 && ball.bouncesOnSide === 0);

          const accidentalFault = this.diff.id === 'easy' && insideKitchen && Math.random() < 0.07;

          if (!mustBounce || accidentalFault) {
            const inDinkBattle = ball.shotKind === 'dink' && Math.abs(player.z) < COURT.KITCHEN_DEPTH + 1.5;

            if (ball.isPopUp && !insideKitchen) {
              input.swingDrive = true;
            } else if (
              state.mode === 'fever' &&
              player.fever >= PHYSICS.FEVER_MAX &&
              !insideKitchen &&
              Math.random() < this.diff.skillChance
            ) {
              input.triggerSkill = true;
            } else if (inDinkBattle && Math.random() < 0.62) {
              // Authentic Pickleball Kitchen Dink Rally!
              input.swingDink = true;
            } else if (ball.rallyHits === 2 && Math.abs(player.z) > 4.6 && Math.random() < 0.45) {
              // Pro 3rd Shot Drop into the Kitchen!
              input.swingDink = true;
            } else {
              const r = Math.random();
              const spinRate = player.charConfig.bodyType === 'technique' ? 0.36 : 0.16;
              if (Math.abs(player.z) < COURT.KITCHEN_DEPTH + 1.3 && r < 0.35) {
                input.swingDink = true;
              } else if (r < 0.35 + spinRate) {
                input.swingSpin = true;
              } else if (r < 0.80) {
                input.swingDrive = true;
              } else {
                input.swingLob = true;
              }
            }
          }
        }
      }
    }

    const fatigueFactor = Math.max(0.68, 1 - Math.max(0, ball.rallyHits - 4) * 0.042);
    const doublesPace = isDoubles ? 0.90 : 1.0;
    const dx = targetX - player.x;
    const dz = targetZ - player.z;
    const d = Math.hypot(dx, dz);
    let desiredVx = 0;
    let desiredVz = 0;
    if (d > 0.18) {
      const scale = Math.min(1, d / 0.7) * this.diff.speedMult * fatigueFactor * doublesPace;
      desiredVx = (dx / d) * scale;
      desiredVz = (dz / d) * scale;
    }

    const accelRate = this.diff.id === 'hard' ? 7.2 : this.diff.id === 'normal' ? 5.6 : 4.2;
    const blend = Math.min(1, dt * accelRate);
    mem.velX += (desiredVx - mem.velX) * blend;
    mem.velZ += (desiredVz - mem.velZ) * blend;

    input.moveX = mem.velX;
    input.moveZ = mem.velZ;
    return input;
  }
}
