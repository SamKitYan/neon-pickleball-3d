// Match and inspection stage share the same poses. The GLB controls footwork.
// Each arm key contains shoulder pitch / yaw / roll, elbow flex, wrist pitch / roll.
// Positive pitch lifts the arm. Keys run through preparation, contact and follow-through.
const strokes = {
  power: [
    [0.42, -0.92, -0.82, 0.64, 0.62, -0.2],
    [1.2, 0.3, -0.29, 0.19, 0.84, 0.18],
    [1.42, 1.1, -0.08, 0.78, 1.16, 0.5],
  ],
  technique: [
    [0.85, -0.86, -0.65, 0.26, 0.5, -1.22],
    [0.72, 0.46, -0.39, 0.67, 0.33, -0.32],
    [1.47, 1.28, -0.12, 1.0, 0.45, 1.5],
  ],
  allround: [
    [0.08, -0.51, -0.42, 0.51, 0.9, -0.55],
    [0.95, 0.39, -0.18, 0.45, 0.75, -0.15],
    [1.65, 0.83, -0.35, 0.36, 0.75, 0.68],
  ],
  defense: [
    [0.36, 0.45, -0.37, 0.98, 0.89, -0.08],
    [1.16, 0.67, -0.34, 0.24, 1.07, 0.03],
    [1.24, 0.76, -0.21, 0.33, 0.96, 0.14],
  ],
};
const smooth = (n) => {
  const t = Math.min(1, Math.max(0, n));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
export const REACTION_LENGTH = 1.6;

export function posePlayer(player, time, speed) {
  const b = player.bones;
  const id = player.charConfig.id;
  const power = id === 'power',
    spin = id === 'technique',
    nova = id === 'allround',
    guard = id === 'defense';
  const phase = time * (power ? 2.6 : spin ? 3.9 : nova ? 6.5 : 2.1) + player.slotId * 1.4;
  const wave = Math.sin(phase),
    rock = Math.cos(phase);
  const moving = Math.min(1, speed / 3);
  // A heavy guard, a coiled side stance, a buoyant waggle and a two-arm block.
  let lean = power
    ? 0.16 + 0.04 * wave
    : spin
      ? 0.12 + 0.04 * rock
      : nova
        ? 0.065 + 0.09 * wave
        : 0.2 + 0.025 * wave;
  let turn = spin ? -0.44 + 0.17 * wave : guard ? 0.12 * rock : power ? -0.15 : 0.12 * wave;
  let tilt = spin ? -0.09 + 0.08 * rock : nova ? 0.095 * rock : 0;
  let look = guard ? 0.3 * wave : spin ? 0.085 * rock : 0;
  let nod = nova ? 0.13 * wave : power ? 0.04 * wave : 0;
  let lift = guard ? 0.6 : spin ? 0.24 + 0.13 * wave : nova ? 0.33 + 0.19 * wave : 0.11 + 0.065 * wave;
  let yaw = guard ? 0.76 : spin ? -0.33 + 0.2 * rock : 0.1;
  let out = spin ? -0.44 : power ? -0.27 : -0.14;
  let bend = guard ? 0.74 : power ? 0.68 : spin ? 0.37 : 0.48;
  let pitch = guard ? 0.82 : spin ? 0.6 : nova ? 0.58 + 0.21 * rock : 0.84;
  let roll = spin ? 0.9 * Math.sin(2 * phase) : nova ? 0.47 * rock : -0.28;
  let left = guard ? 0.58 : power ? 0.22 : spin ? 0.25 : 0.14,
    spread = spin ? 0.42 : 0.14;
  let curl = guard ? 0.74 : power ? 0.75 : 0.32,
    freeYaw = guard ? -0.76 : -0.1;
  let jump = 0;
  const running = Math.sin(time * 12);
  left += moving * running * 0.44;
  lift -= moving * running * 0.29;
  lean += moving * 0.13;
  if (player.swingTimer > 0) {
    const u = 1 - player.swingTimer / player.swingDuration;
    const type = player.swingType;
    const back = type === 'backhand',
      high = type === 'smash' || type === 'fever';
    const soft = type === 'dink',
      serve = type === 'underhand_serve';
    const t = smooth(u / 0.18) * (1 - smooth((u - 0.68) / 0.32));
    const k = u < 0.43 ? 0 : 1;
    const f = k === 0 ? smooth((u - 0.12) / 0.31) : smooth((u - 0.43) / 0.32);
    const keys = strokes[id];
    const key = (i) => mix(keys[k][i], keys[k + 1][i], f);
    const sweep = smooth((u - 0.13) / 0.57);
    const wind = 1 - sweep;
    const arc = soft ? 0.34 : serve ? 0.56 : 1;
    turn = mix(turn, (back ? -1 : 1) * (sweep - 0.48) * (spin ? 1.25 : guard ? 0.31 : 0.87) * arc, t);
    lean = mix(lean, high ? -0.18 + 0.56 * sweep : serve || soft ? 0.36 : 0.16, t);
    tilt += t * (high ? -0.14 : spin ? 0.18 : 0.06);
    lift = mix(
      lift,
      high
        ? key(0) * 0.45 + 2.13 * wind + 0.35
        : serve
          ? -0.45 + 1.35 * sweep
          : soft
            ? 0.32 + key(0) * 0.19
            : key(0),
      t,
    );
    yaw = mix(yaw, back ? 1.25 - 1.64 * sweep : key(1) * arc, t);
    out = mix(out, back ? 0.26 - 0.49 * sweep : key(2), t);
    bend = mix(bend, serve || soft ? 0.18 : key(3), t);
    pitch = mix(pitch, serve ? 1.18 - 0.53 * sweep : soft ? 0.94 : key(4), t);
    roll = mix(roll, key(5) + (type === 'spin' ? sweep * 1.42 : back ? -0.82 : 0), t);
    left = mix(left, high ? 1.2 * wind : 0.41 - 0.84 * sweep, t);
    spread = mix(spread, spin ? 0.95 : power ? 0.6 : 0.33, t);
    curl = mix(curl, 0.19 + 0.42 * wind, t);
  }

  if (player.reactionTimer > 0) {
    const u = 1 - player.reactionTimer / REACTION_LENGTH;
    const t = smooth(u / 0.18) * (1 - smooth((u - 0.72) / 0.28));
    const beat = Math.sin(4 * Math.PI * u);
    if (player.reaction === 'win') {
      // Punch the air, salute with the paddle, hop twice or raise a double guard.
      left = mix(left, power ? 2.48 + 0.23 * beat : spin ? 0.18 : nova ? 2.2 : 1.12, t);
      spread = mix(spread, power ? 0.2 : spin ? 0.42 : nova ? 0.55 : 0.25, t);
      curl = mix(curl, guard ? 1.12 : 0.41, t);
      lift = mix(lift, power ? 0.64 : spin ? 1.04 : nova ? 2.28 : 1.13, t);
      yaw = mix(yaw, spin ? 0.83 : guard ? 0.67 : -0.08, t);
      bend = mix(bend, spin ? 1.02 : guard ? 1.09 : 0.33, t);
      pitch = mix(pitch, spin ? 1.38 : 1.05, t);
      roll = mix(roll, spin ? 1.24 * beat : 0.24, t);
      turn = mix(turn, spin ? -0.61 : power ? 0.35 * beat : 0.14, t);
      lean = mix(lean, guard ? -0.21 : -0.12, t);
      nod = mix(nod, guard ? -0.2 + 0.16 * beat : -0.17, t);
      if (nova) jump = 0.24 * t * Math.abs(beat);
    } else {
      // A slump, an averted gaze, a head shake and a slow bow.
      lean = mix(lean, power ? 0.5 : spin ? 0.19 : nova ? 0.3 : 0.61, t);
      nod = mix(nod, spin ? 0.12 : 0.34, t);
      look = mix(look, spin ? -0.91 : nova ? 0.6 * beat : 0, t);
      tilt = mix(tilt, spin ? -0.21 : nova ? 0.16 * beat : 0, t);
      lift = mix(lift, -0.11, t);
      pitch = mix(pitch, 1.21, t);
      bend = mix(bend, 0.06, t);
      left = mix(left, spin ? 0.83 : 0, t);
      curl = mix(curl, spin ? 1.07 : 0.08, t);
      spread = mix(spread, 0, t);
    }
  }
  // Set absolute local rotations each frame so poses cannot accumulate on a paused clip.
  b.Spine.rotation.set(lean * 0.45, turn * 0.42, tilt * 0.5);
  b.Chest.rotation.set(lean * 0.55, turn * 0.58, tilt * 0.5);
  b.Head.rotation.set(nod - lean * 0.58, look - turn * 0.78, -tilt * 0.35);
  b.RightUpperArm.rotation.set(-lift, yaw, out, 'YXZ');
  b.RightLowerArm.rotation.set(-bend, 0, 0);
  b.RightHand.rotation.set(pitch, 0, roll, 'XZY');
  b.LeftUpperArm.rotation.set(-left, freeYaw, spread, 'YXZ');
  b.LeftLowerArm.rotation.set(-curl, 0, 0);
  return jump;
}
