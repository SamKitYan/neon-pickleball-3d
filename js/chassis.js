// Harbour Cup hard-surface suits. The original clips animate the skeleton.
// Pieces are built in bone space and batched by finish for each moving joint.
import * as THREE from 'three';
import { comicFinish, inkOutline } from './ink.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const INK = 0x10162a,
  GRAPHITE = 0x293750,
  IVORY = 0xffedce,
  STEEL = 0x9bb0cb;
const down = new THREE.Vector3(0, -1, 0);
const polar = (v, power) => Math.sign(v) * Math.abs(v) ** power;

// Each horizontal section is [height, half-width, half-depth, forward offset,
// lateral offset]. Power below one produces squared racing shells.
function hull(sections, power = 1, steps = 16) {
  const coords = [],
    index = [];
  sections.forEach(([y, w, d, z = 0, x = 0], j) => {
    for (let i = 0; i < steps; i++) {
      const t = (i * 2 * Math.PI) / steps;
      coords.push(x + w * polar(Math.sin(t), power), y, z + d * polar(Math.cos(t), power));
      if (!j) continue;
      const a = (j - 1) * steps + i,
        b = (j - 1) * steps + ((i + 1) % steps);
      index.push(a, b, a + steps, b, b + steps, a + steps);
    }
  });
  const last = (sections.length - 1) * steps;
  for (let i = 1; i < steps - 1; i++) index.push(0, i + 1, i, last, last + i, last + i + 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function form(parent, geo, color, x = 0, y = 0, z = 0) {
  const part = new THREE.Object3D();
  part.position.set(x, y, z);
  part.userData = { geo, color };
  parent.add(part);
  return part;
}

function oval(parent, color, x, y, z, rx, ry, rz) {
  return form(parent, new THREE.SphereGeometry(1, 16, 10).scale(rx, ry, rz), color, x, y, z);
}

function panel(parent, color, x, y, z, w, h, d, angle = 0) {
  const piece = form(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z);
  piece.rotation.z = angle;
  return piece;
}

function pipe(parent, color, points, radius) {
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return form(parent, new THREE.TubeGeometry(path, 12, radius, 6, false), color);
}

function batch(bone, root, finishes) {
  root.updateMatrixWorld(true);
  const parts = new Map();
  root.traverse((node) => {
    const { geo, color } = node.userData;
    if (!geo) return;
    const mat = finishes[color] || finishes.shell;
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    g.applyMatrix4(node.matrixWorld);
    if (mat === finishes.shell) {
      const tint = new THREE.Color(color);
      const rgb = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
      g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    }
    if (!parts.has(mat)) parts.set(mat, []);
    parts.get(mat).push(g);
  });
  for (const [mat, pieces] of parts) {
    const mesh = new THREE.Mesh(mergeGeometries(pieces), mat);
    mesh.name = 'HC_' + bone.name;
    mesh.castShadow = mat === finishes.shell;
    mesh.receiveShadow = mesh.castShadow;
    bone.add(mesh);
    if (mesh.castShadow) {
      const contour = new THREE.Mesh(mesh.geometry, finishes.outline);
      contour.name = 'Ink';
      mesh.add(contour);
    }
  }
}

function helmet(head, suit) {
  const { titan, phantom, nova, ice, paint, trim } = suit;
  const ceramic = phantom ? 0x482372 : nova ? paint : IVORY;
  const radius = nova ? 0.207 : ice ? 0.193 : phantom ? 0.152 : 0.177;
  const depth = nova ? 0.208 : 0.19;
  const round = ice ? 0.56 : 0.94;
  const shell = [
    [-0.153, 0.46, 0.52, 0.018],
    [-0.095, 0.8, 0.85, 0],
    [-0.018, 0.987, 1, 0],
    [0.061, 1, 1, 0],
    [0.13, 0.86, 0.9, -0.005],
    [0.173, 0.57, 0.64, -0.008],
    [0.193, 0.23, 0.32, -0.015],
    [0.197, 0.01, 0.01, -0.015],
  ].map(([y, w, d, z]) => [y, radius * w, depth * d, z]);
  if (nova) oval(head, paint, 0, 0.018, 0, radius, 0.204, depth);
  else form(head, hull(shell, round, 24), ceramic);

  // Racing stripe follows the crown over to the rear intake.
  const stripe = nova ? IVORY : phantom ? trim : paint;
  const band = [];
  if (nova) {
    for (let i = 0; i <= 20; i++) {
      const t = (i / 20) * Math.PI;
      for (const x of [-0.031, 0.031]) band.push([x, 0.018 + 0.205 * Math.sin(t), 0.208 * Math.cos(t)]);
    }
  } else {
    // Match the shell's cross sections so the stripe never cuts through the crown.
    for (const zSign of [1, -1]) {
      const sections = shell.slice(3, -1);
      if (zSign < 0) sections.reverse();
      for (const [y, , d, z] of sections) {
        for (const side of [-1, 1]) {
          const x = side * (ice ? 0.044 : 0.031) + (titan ? 0.024 : 0);
          band.push([x, y + (y > 0.19 ? 0.006 : 0.003), z + zSign * (d + 0.002)]);
        }
      }
    }
  }
  const ribbon = new THREE.BufferGeometry();
  ribbon.setFromPoints(band.map((p) => new THREE.Vector3(...p)));
  const tris = [];
  for (let i = 0; i < band.length - 2; i += 2) tris.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  ribbon.setIndex(tris);
  ribbon.computeVertexNormals();
  form(head, ribbon, stripe);
  if (nova) {
    oval(head, INK, 0, 0.226, 0.025, 0.043, 0.039, 0.047);
    oval(head, 'eye', 0, 0.229, 0.058, 0.022, 0.021, 0.017);
    oval(head, INK, 0, 0.003, 0.092, 0.192, 0.159, 0.147);
    for (const s of [-1, 1]) oval(head, 'eye', s * 0.067, 0.002, 0.229, 0.022, 0.064, 0.013);
  } else {
    // Visor tapers to the jaw. Keep it separate from the armour tint.
    form(
      head,
      hull(
        [
          [-0.145, radius * 0.27, 0.044, 0.115],
          [-0.078, radius * 0.72, 0.096, 0.107],
          [0.01, radius * 0.98, 0.131, 0.094],
          [0.083, radius * 0.92, 0.109, 0.107],
          [0.101, radius * 0.72, 0.067, 0.132],
        ],
        ice ? 0.52 : 0.88,
        24,
      ),
      INK,
    );
    if (ice) {
      for (let j = -2; j <= 2; j++) {
        const segment = panel(
          head,
          'eye',
          j * 0.055,
          -0.003 + 0.005 * j * j,
          0.228 - 0.0017 * j * j,
          0.045,
          0.054,
          0.012,
        );
        segment.rotation.y = j * 0.1;
      }
    } else if (phantom) {
      for (const s of [-1, 1]) {
        const eye = oval(head, 'eye', s * 0.067, 0.006, 0.207, 0.056, 0.013, 0.013);
        eye.rotation.set(0, s * 0.51, s * 0.39, 'YXZ');
      }
    } else {
      pipe(
        head,
        'eye',
        [
          [-0.143, 0.04, 0.163],
          [-0.096, 0.01, 0.2],
          [0, -0.021, 0.224],
          [0.096, 0.01, 0.2],
          [0.143, 0.04, 0.163],
        ],
        0.012,
      );
    }
  }
  for (const s of [-1, 1]) {
    for (const [offset, r, col] of [
      [-0.014, 0.088, INK],
      [0.006, 0.074, paint],
      [0.021, 0.045, GRAPHITE],
      [0.027, 0.028, 'eye'],
    ]) {
      const pod = form(
        head,
        new THREE.CylinderGeometry(r, r, 0.024, 20),
        col,
        s * (radius + offset),
        0,
        -0.012,
      );
      pod.rotation.z = Math.PI / 2;
    }
    if (phantom) {
      const blade = [
        [-0.04, 0.037, 0.055, 0],
        [0.08, 0.056, 0.078, -0.04],
        [0.22, 0.032, 0.045, -0.116],
        [0.334, 0.003, 0.005, -0.18],
      ];
      const fin = form(head, hull(blade, 0.68, 8), paint, s * 0.148, 0, 0);
      fin.rotation.z = -s * 0.43;
      const dash = form(
        head,
        hull(
          [
            [0.016, 0.012, 0.012, 0],
            [0.125, 0.019, 0.018, -0.041],
            [0.277, 0.002, 0.004, -0.126],
          ],
          0.66,
          8,
        ),
        trim,
        s * 0.152,
        0,
        0.038,
      );
      dash.rotation.z = -s * 0.43;
    }
  }
  panel(head, GRAPHITE, 0, -0.043, -depth * 0.9, 0.155, 0.082, 0.038);
  panel(head, 'core', 0, -0.042, -depth * 0.9 - 0.021, 0.107, 0.016, 0.009);
}

function torso(chest, spine, hips, neck, suit) {
  const { paint, trim, ice, titan, phantom, width: w } = suit;
  form(
    hips,
    hull(
      [
        [-0.105, 0.112, 0.091],
        [-0.032, 0.18, 0.124],
        [0.068, 0.159, 0.123],
        [0.105, 0.135, 0.1],
      ],
      0.7,
    ),
    INK,
  );
  form(
    hips,
    hull(
      [
        [0.035, 0.16, 0.125],
        [0.048, 0.179, 0.139],
        [0.092, 0.162, 0.127],
      ],
      0.72,
    ),
    paint,
  );
  form(
    spine,
    hull(
      [
        [-0.105, 0.115, 0.098],
        [0.04, 0.133, 0.108],
        [0.2, 0.17, 0.123],
      ],
      0.76,
    ),
    INK,
  );
  for (let i = 0; i < 3; i++) {
    const r = 0.113 + i * 0.011;
    form(
      spine,
      hull(
        [
          [0, r, 0.105],
          [0.045, r + 0.023, 0.125],
          [0.061, r, 0.1],
        ],
        0.81,
      ),
      GRAPHITE,
      0,
      -0.055 + i * 0.067,
      0,
    );
  }
  chest.scale.x = w;
  form(
    chest,
    hull(
      [
        [-0.083, 0.122, 0.102],
        [0.024, 0.2, 0.136],
        [0.135, 0.246, 0.145],
        [0.199, 0.176, 0.112],
        [0.22, 0.105, 0.085],
      ],
      0.75,
    ),
    INK,
  );
  form(
    chest,
    hull(
      [
        [-0.034, 0.134, 0.12],
        [0.035, 0.212, 0.153],
        [0.141, 0.239, 0.167],
        [0.188, 0.185, 0.135],
      ],
      ice ? 0.55 : 0.84,
    ),
    paint,
  );
  for (const s of [-1, 1]) {
    const plate = form(
      chest,
      hull(
        [
          [-0.057, 0.065, 0.04],
          [0.004, 0.13, 0.087],
          [0.065, 0.123, 0.071],
          [0.086, 0.064, 0.043],
        ],
        ice ? 0.5 : 0.8,
      ),
      titan || ice ? IVORY : trim,
      s * 0.103,
      0.111,
      0.1,
    );
    plate.rotation.z = s * 0.34;
    panel(chest, phantom ? 0x641691 : paint, s * 0.106, 0.102, 0.18, 0.208, 0.036, 0.013, s * 0.38);
    panel(chest, INK, s * 0.101, 0.053, -0.147, 0.205, 0.085, 0.038, s * 0.36);
    panel(chest, trim, s * 0.103, 0.091, -0.157, 0.206, 0.031, 0.034, s * 0.36);
  }
  panel(chest, GRAPHITE, 0, 0.099, -0.169, 0.118, 0.211, 0.043);
  for (let i = 0; i < 3; i++)
    panel(chest, i === 2 ? 'core' : STEEL, 0, 0.056 + i * 0.048, -0.195, 0.067, 0.019, 0.011);
  panel(chest, INK, 0, 0.056, 0.173, 0.064, 0.07, 0.026, Math.PI / 4);
  panel(chest, 'core', 0, 0.056, 0.19, 0.032, 0.034, 0.012, Math.PI / 4);
  form(neck, new THREE.CylinderGeometry(0.074, 0.088, 0.153, 12), GRAPHITE, 0, -0.024, 0);
  form(neck, new THREE.CylinderGeometry(0.112, 0.126, 0.048, 16), phantom ? trim : INK, 0, -0.041, 0);
  if (phantom) {
    for (const s of [-1, 1]) {
      const scarf = form(
        neck,
        hull(
          [
            [-0.48, 0.002, 0.01, -0.42, 0.14 * s],
            [-0.32, 0.044, 0.014, -0.34, 0.17 * s],
            [-0.1, 0.052, 0.023, -0.235, 0.09 * s],
            [0, 0.032, 0.02, -0.088, 0],
          ],
          0.65,
          8,
        ),
        s > 0 ? paint : trim,
      );
      scarf.rotation.x = s * 0.2;
    }
  }
}

function limb(bone, child, suit, section, side) {
  const { titan, phantom, ice, paint, trim, width } = suit;
  const length = child.position.length();
  const dir = child.position.clone().normalize();
  const mount = new THREE.Group();
  mount.quaternion.setFromUnitVectors(down, dir);
  bone.add(mount);
  const arm = section === 'upper' || section === 'forearm';
  const r = (arm ? 0.069 : 0.089) * width;
  oval(mount, INK, 0, 0, 0, r, r, r);
  form(mount, new THREE.CylinderGeometry(r * 0.74, r * 0.67, length, 12), GRAPHITE, 0, -length / 2, 0);
  if (section === 'upper') {
    const pad = ice ? 0.184 : titan ? 0.166 : phantom ? 0.091 : 0.113;
    const cap = form(
      mount,
      hull(
        [
          [-0.83, 0.82, 0.8],
          [-0.5, 1, 0.99],
          [0.28, 0.92, 0.94],
          [0.74, 0.68, 0.7],
          [0.88, 0.31, 0.34],
        ],
        ice ? 0.54 : 0.93,
        ice ? 10 : 16,
      ),
      paint,
      side * pad * 0.31,
      -0.013,
      0,
    );
    cap.scale.set(pad, pad, pad * 0.94);
    cap.rotation.z = side * 0.15;
    form(
      mount,
      hull(
        [
          [-length * 0.9, 0.063, 0.067],
          [-length * 0.55, 0.086, 0.08],
          [-length * 0.32, 0.08, 0.08],
        ],
        0.78,
      ),
      phantom ? trim : INK,
    );
    if (titan || ice) {
      for (const z of [-1, 1])
        for (const x of [-1, 1]) {
          panel(
            mount,
            IVORY,
            side * pad * 0.25 + x * 0.024,
            -0.002,
            z * pad * 0.905,
            0.024,
            0.088,
            0.012,
            -side * 0.32,
          );
        }
    }
  } else {
    const forearm = section === 'forearm',
      thigh = section === 'thigh';
    const span = forearm && ice ? 0.132 : r * (thigh ? 1.13 : 1.04);
    const plate = form(
      mount,
      hull(
        [
          [-0.93, 0.74, 0.75],
          [-0.81, 0.97, 0.95],
          [-0.32, 1.16, 1.06],
          [-0.13, 0.9, 0.89],
          [-0.095, 0.6, 0.62],
        ],
        ice ? 0.55 : 0.84,
        ice ? 10 : 14,
      ),
      (forearm && (titan || ice)) || (section === 'shin' && titan) ? IVORY : paint,
    );
    plate.scale.set(span, length, span);
    if (forearm && ice) {
      for (const y of [-0.073, -0.133]) {
        for (const s of [-1, 1]) panel(mount, paint, s * 0.044, y, 0.135, 0.099, 0.023, 0.014, s * 0.41);
      }
    } else {
      form(
        mount,
        new THREE.CylinderGeometry(span * 1.026, span * 0.96, 0.028, 14),
        titan && forearm ? paint : trim,
        0,
        -length * 0.77,
        0,
      );
    }
    if (section === 'shin') {
      // A swept inset leaves each shin legible from the side and the front.
      const inlay = form(
        mount,
        hull(
          [
            [-0.83, 0.011, 0.015, 0.073, 0.044 * side],
            [-0.52, 0.034, 0.028, 0.091, 0.039 * side],
            [-0.32, 0.026, 0.02, 0.096, 0.052 * side],
            [-0.2, 0.012, 0.018, 0.075, 0.069 * side],
          ],
          0.65,
          8,
        ),
        titan ? paint : trim,
      );
      inlay.scale.set(width, length, width);
      oval(mount, ice ? paint : IVORY, 0, -0.034, 0.052, r * 0.91, r * 1.13, r * 0.57);
      panel(mount, INK, 0, -length * 0.51, -span * 0.99, span * 0.74, length * 0.41, 0.022);
      panel(mount, 'core', 0, -length * 0.51, -span * 1.13, span * 0.24, length * 0.28, 0.01);
    }
  }
}

function shoe(foot, suit) {
  const { paint, trim, width } = suit;
  foot.scale.x = width;
  form(
    foot,
    hull(
      [
        [-0.117, 0.105, 0.201, 0.075],
        [-0.09, 0.12, 0.216, 0.075],
        [-0.047, 0.118, 0.207, 0.075],
      ],
      0.64,
    ),
    INK,
  );
  form(
    foot,
    hull(
      [
        [-0.09, 0.12, 0.217, 0.075],
        [-0.058, 0.12, 0.219, 0.076],
        [-0.023, 0.108, 0.207, 0.076],
      ],
      0.67,
    ),
    trim,
  );
  form(
    foot,
    hull(
      [
        [-0.053, 0.119, 0.218, 0.077],
        [-0.013, 0.116, 0.209, 0.069],
        [0.043, 0.101, 0.135, 0.014],
        [0.098, 0.078, 0.089, 0],
      ],
      0.63,
    ),
    paint,
  );
  panel(foot, 'eye', 0, -0.05, -0.143, 0.117, 0.025, 0.012);
  for (let i = 0; i < 2; i++) panel(foot, INK, 0, 0.036 - i * 0.022, 0.133 + i * 0.039, 0.127, 0.02, 0.023);
}

export function enhanceRobotVisuals(clone, c) {
  const bones = {};
  clone.traverse((obj) => {
    if (obj.isBone) bones[obj.name] = obj;
  });
  // The stock body shares geometry and materials with the source GLB.
  // Detach it before mounting the replacement shell, preserving the rig.
  const body = clone.getObjectByName('Body');
  if (body?.isMesh) body.removeFromParent();
  const titan = c.id === 'power',
    phantom = c.id === 'technique',
    nova = c.id === 'allround',
    ice = c.id === 'defense';
  const suit = {
    titan,
    phantom,
    nova,
    ice,
    paint: c.armorTint,
    width: ice ? 1.19 : titan ? 1.09 : phantom ? 0.81 : 0.94,
    trim: phantom ? 0xe678ff : ice ? 0xa6ddff : IVORY,
  };
  const lid = c.helmetId || c.id;
  const visor = {
    ...suit,
    titan: lid === 'power',
    phantom: lid === 'technique',
    nova: lid === 'allround',
    ice: lid === 'defense',
    trim: lid === 'technique' ? 0xf399ff : IVORY,
  };
  const finishes = {
    shell: comicFinish(c.skill.hex, c.armorTint, c.pattern),
    outline: inkOutline(),
    eye: new THREE.MeshBasicMaterial({ color: visor.phantom ? 0xff38e7 : 0x41f8ff, toneMapped: false }),
    core: new THREE.MeshBasicMaterial({ color: c.accent }),
  };
  const groups = {};
  for (const name of Object.keys(bones)) groups[name] = new THREE.Group();
  const head = new THREE.Group();
  head.position.y = visor.nova ? 0.154 : 0.134;
  groups.Head.add(head);
  helmet(head, visor);
  torso(groups.Chest, groups.Spine, groups.Hips, groups.Neck, suit);
  for (const side of [-1, 1]) {
    const prefix = side > 0 ? 'Left' : 'Right';
    const joint = (name) => groups[prefix + name];
    const child = (name) => bones[prefix + name];
    limb(joint('UpperArm'), child('LowerArm'), suit, 'upper', side);
    limb(joint('LowerArm'), child('Hand'), suit, 'forearm', side);
    limb(joint('UpperLeg'), child('LowerLeg'), suit, 'thigh', side);
    limb(joint('LowerLeg'), child('Foot'), suit, 'shin', side);
    const hand = joint('Hand');
    oval(hand, INK, 0, -0.039, 0.023, 0.069, 0.088, 0.073);
    for (let i = 0; i < 4; i++) panel(hand, GRAPHITE, 0, -0.085 + i * 0.027, 0.078, 0.096, 0.021, 0.042);
    oval(hand, STEEL, -side * 0.048, -0.021, 0.067, 0.031, 0.049, 0.028);
    shoe(joint('Foot'), suit);
  }
  for (const [name, root] of Object.entries(groups)) batch(bones[name], root, finishes);
  return {
    bones,
    rightHandBone: bones.RightHand,
    coreGlowMat: finishes.core,
    mountArmor: () => mountArmor(bones, suit, finishes, c.skill.hex),
  };
}

// Mount the hinged plates separately from the rigid shell. The gallery's
// orthographic views do not need these moving parts or their light material.
function mountArmor(bones, suit, finishes, signal) {
  const { titan, phantom, ice, paint } = suit;
  const panels = [];
  const rails = new THREE.MeshBasicMaterial({ color: signal });
  const base = rails.color.clone();
  const halo = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { signal: { value: base }, strength: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 center = modelViewMatrix * vec4(0.,0.,0.,1.);
        center.xy += position.xy;
        gl_Position = projectionMatrix * center;
      }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec3 signal;
      uniform float strength;
      void main() {
        vec2 r = (vUv-.5)*2.;
        float light = pow(max(0.,1.-dot(r,r)),3.);
        gl_FragColor = vec4(signal,strength*light);
        #include <colorspace_fragment>
      }`,
  });
  const glowQuad = new THREE.PlaneGeometry(0.54, 0.54);
  const mounts = { ...finishes, rails };
  for (const side of [-1, 1]) {
    const arm = bones[side > 0 ? 'LeftLowerArm' : 'RightLowerArm'];
    const joint = ice ? arm : bones.Chest;
    const count = phantom || titan ? 2 : 1;
    for (let i = 0; i < count; ++i) {
      const hinge = new THREE.Group();
      joint.add(hinge);
      const plate = new THREE.Group();
      const h = phantom ? 0.6 - i * 0.11 : titan ? 0.32 - i * 0.055 : ice ? 0.41 : 0.29;
      const w = ice ? 0.156 : phantom ? 0.057 : titan ? 0.067 : 0.093;
      const d = ice ? 0.036 : 0.052;
      // Tapered wing, segmented vent, gauntlet shield or round turbine.
      if (suit.nova) {
        const wheel = form(
          plate,
          new THREE.CylinderGeometry(w * 1.28, w * 1.28, 0.1, 16),
          paint,
          0,
          h * 0.68,
          0,
        );
        wheel.rotation.x = Math.PI / 2;
        for (const face of [-1, 1]) {
          form(plate, new THREE.TorusGeometry(0.083, 0.019, 6, 24), 'rails', 0, h * 0.68, face * 0.056);
          oval(plate, INK, 0, h * 0.68, face * 0.054, 0.059, 0.059, 0.017);
        }
        panel(plate, GRAPHITE, 0, 0.073, 0, 0.061, 0.17, 0.065);
      } else {
        form(
          plate,
          hull(
            [
              [0, w * 0.49, d * 0.65],
              [h * 0.23, w, d],
              [h * 0.78, w * 0.88, d * 0.92],
              [h, phantom ? 0.003 : w * 0.49, d * 0.4],
            ],
            0.54,
            8,
          ),
          paint,
        );
        for (const face of [-1, 1]) {
          panel(plate, INK, 0, h * 0.49, face * d * 0.92, w * 1.18, h * 0.57, 0.016);
          panel(plate, 'rails', 0, h * 0.49, face * (d + 0.01), w * 0.6, h * 0.49, 0.011);
        }
        if (ice) for (const y of [0.28, 0.68]) panel(plate, IVORY, 0, h * y, d + 0.022, w * 1.55, 0.023, 0.012);
      }
      batch(hinge, plate, mounts);
      const emitter = new THREE.Mesh(glowQuad, halo);
      emitter.position.set(0, h * 0.7, 0);
      hinge.add(emitter);
      panels.push({ side, i, hinge });
    }
  }
  function pose(amount, time) {
    const glow = amount * (0.84 + 0.16 * Math.sin(time * 12));
    finishes.shell.uniforms.energy.value = glow;
    halo.uniforms.strength.value = glow * 0.56;
    rails.color.copy(base).multiplyScalar(0.18 + 3.2 * glow);
    if (amount > 0) finishes.core.color.copy(base).multiplyScalar(1 + glow * 3);
    for (const { side: s, i, hinge: g } of panels) {
      g.visible = amount > 0.001;
      if (!g.visible) continue;
      g.scale.set(0.42 + 0.58 * amount, 0.18 + 0.82 * amount, 0.54 + 0.46 * amount);
      if (ice) {
        g.position.set(s * (0.05 + 0.15 * amount), -0.14, 0.072 * amount);
        g.rotation.set(0.95, s * 0.24, -s * (0.28 + 0.64 * amount));
      } else {
        g.position.set(
          s * (0.115 + 0.12 * amount + i * 0.074),
          0.069 + i * 0.008,
          -0.132 - 0.083 * amount - i * 0.023,
        );
        const angle = titan ? 0.38 + i * 0.46 : phantom ? 0.84 + i * 0.72 : 1.14;
        g.rotation.set(-0.28 + 0.12 * amount, 0, -s * (2.95 + (angle - 2.95) * amount));
      }
    }
  }
  pose(0, 0);
  return pose;
}
