import * as THREE from 'three';
import { createFaceTextureController, getContactShadowTexture, shadeHex } from './textures.js';

function lambert(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, ...extra });
}

function disposeGroup(group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }
}

/**
 * Clean, lightweight stylized hair lock (simple low-poly curved wedge, zero heavy tubes or helmet domes).
 */
function makeStylizedLock(points, width = 0.09, thick = 0.032, tipScale = 0.18) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const segs = 6;
  const radial = 5;
  const pos = [];
  const idx = [];
  const tan = new THREE.Vector3();
  const rad = new THREE.Vector3();
  const bin = new THREE.Vector3();
  const v = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const c = curve.getPointAt(t);
    curve.getTangentAt(t, tan).normalize();
    rad.copy(c).setY(c.y - 0.04);
    if (rad.lengthSq() < 0.0001) rad.set(0, 1, 0);
    else rad.normalize();
    bin.crossVectors(tan, rad);
    if (bin.lengthSq() < 0.0001) bin.crossVectors(tan, up);
    bin.normalize();
    rad.crossVectors(bin, tan).normalize();

    const w = width * THREE.MathUtils.lerp(1, tipScale, t);
    const th = thick * THREE.MathUtils.lerp(1, 0.3, t);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      v.copy(c).addScaledVector(bin, Math.cos(a) * w).addScaledVector(rad, Math.sin(a) * th);
      pos.push(v.x, v.y, v.z);
    }
  }
  const stride = radial + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      idx.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Clean classic Wii-Mii shoes (3 lightweight meshes per shoe, outsole bottom strictly at y = 0).
 */
function buildWiiShoe(style, color) {
  const g = new THREE.Group();
  const upperMat = lambert(color);
  const soleMat = lambert(style === 'boots' || style === 'loafers' ? '#1E293B' : '#F8FAFC');

  const soleH = style === 'chunky' ? 0.068 : style === 'boots' ? 0.056 : 0.044;
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.16, soleH, 0.28), soleMat);
  sole.position.set(0, soleH * 0.5, 0.04);
  g.add(sole);

  if (style === 'slippers') {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.045, 0.13), upperMat);
    strap.position.set(0, soleH + 0.022, 0.055);
    g.add(strap);
    return g;
  }

  const bodyH = style === 'boots' ? 0.16 : style === 'hightops' ? 0.13 : 0.092;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, bodyH, 10), upperMat);
  body.position.set(0, soleH + bodyH * 0.5, -0.01);
  g.add(body);

  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), upperMat);
  toe.scale.set(0.95, 0.7, 1.3);
  toe.position.set(0, soleH + 0.042, 0.085);
  g.add(toe);

  return g;
}

/**
 * Clean, lightweight, stylized Wii 3D hairstyles (all 28 styles, ZERO ugly half-sphere helmet cap!).
 */
function buildWiiHair(style, color) {
  const group = new THREE.Group();
  if (!style || style === 'none' || style === 'buzz') return group;

  const mat = lambert(color);
  const darkMat = lambert(shadeHex(color, -18));
  const tieMat = lambert('#DC2626');

  const addLock = (pts, w = 0.095, th = 0.032, tip = 0.2, useDark = false) => {
    group.add(new THREE.Mesh(makeStylizedLock(pts, w, th, tip), useDark ? darkMat : mat));
  };

  // Soft low-poly back locks hugging the back of the head (replaces helmet dome cleanly)
  const addBackFlow = (dropY = -0.14, lift = 0.45, count = 6) => {
    for (let i = 0; i < count; i++) {
      const a = Math.PI * 0.16 + (i / (count - 1)) * Math.PI * 0.68;
      const sx = Math.cos(a) * 0.42;
      const sz = -Math.sin(a) * 0.42;
      addLock(
        [
          [sx * 0.24, lift, sz * 0.2],
          [sx * 0.92, lift * 0.56, sz * 0.92],
          [sx * 0.98, dropY, sz * 0.98],
        ],
        0.135,
        0.034,
        0.35,
        i % 2 === 1
      );
    }
  };

  if (style === 'short' || style === 'low_taper') {
    addBackFlow(style === 'low_taper' ? -0.02 : -0.14, 0.45, 5);
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.115;
      addLock([[x * 0.3, 0.45, 0.02], [x * 0.85, 0.35, 0.28], [x, style === 'low_taper' ? 0.20 : 0.14, 0.39 - Math.abs(x) * 0.22]], 0.095, 0.03);
    }
  } else if (style === 'fluffy_fringe') {
    addBackFlow(-0.16, 0.48, 6);
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.095;
      addLock([[x * 0.28, 0.48, 0.04], [x * 0.88, 0.36, 0.33], [x * 1.04, 0.12 + (i % 2) * 0.04, 0.42 - Math.abs(x) * 0.24]], 0.09, 0.036, 0.18, i % 2 === 0);
    }
  } else if (style === 'messy_quiff' || style === 'pompadour') {
    const tall = style === 'pompadour' ? 0.62 : 0.54;
    addBackFlow(-0.10, 0.46, 5);
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.09;
      addLock([[x * 0.6, 0.22, 0.38], [x * 0.78, tall - Math.abs(i) * 0.03, 0.30], [x * 0.65, 0.48, -0.08]], 0.11, 0.048, 0.45);
    }
  } else if (style === 'slick_back') {
    addBackFlow(-0.14, 0.46, 6);
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.11;
      addLock([[x * 0.8, 0.26, 0.36], [x * 0.85, 0.47, 0.12], [x * 0.75, 0.36, -0.34]], 0.105, 0.032, 0.4);
    }
  } else if (style === 'parted' || style === 'side_swept') {
    addBackFlow(-0.16, 0.46, 5);
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      addLock([[-0.18 + t * 0.08, 0.46, 0.08], [0.06 + t * 0.24, 0.35 - t * 0.04, 0.34], [0.22 + t * 0.18, 0.12 - t * 0.06, 0.34 - t * 0.12]], 0.095, 0.032, 0.16);
    }
    addLock([[-0.18, 0.44, 0.08], [-0.34, 0.28, 0.24], [-0.38, 0.08, 0.22]], 0.095, 0.03);
  } else if (style === 'curtain_bangs') {
    addBackFlow(-0.20, 0.47, 6);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        addLock([[s * 0.03, 0.47, 0.08], [s * (0.14 + i * 0.1), 0.34, 0.34 - i * 0.05], [s * (0.28 + i * 0.07), 0.02 - i * 0.05, 0.30 - i * 0.09]], 0.095, 0.032, 0.16);
      }
    }
  } else if (style === 'undercut') {
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.085;
      addLock([[x, 0.48, -0.18], [x * 1.05, 0.50, 0.15], [x * 1.15 + 0.08, 0.24, 0.40]], 0.095, 0.036);
    }
  } else if (style === 'spiky') {
    addBackFlow(-0.10, 0.45, 5);
    for (const [x, y, z, tx, ty, tz] of [
      [-0.22, 0.38, 0.18, -0.34, 0.56, 0.28],
      [0, 0.44, 0.18, 0, 0.66, 0.28],
      [0.22, 0.38, 0.18, 0.34, 0.56, 0.28],
      [-0.14, 0.44, -0.02, -0.22, 0.64, -0.04],
      [0.14, 0.44, -0.02, 0.22, 0.64, -0.04],
    ]) {
      addLock([[x, y, z], [(x + tx) * 0.5, (y + ty) * 0.5, (z + tz) * 0.5], [tx, ty, tz]], 0.085, 0.04, 0.06);
    }
  } else if (style === 'bob' || style === 'wolf_cut' || style === 'wavy_shoulder' || style === 'beach_waves') {
    const len = style === 'bob' ? -0.32 : style === 'wolf_cut' ? -0.44 : -0.54;
    addBackFlow(len, 0.47, 7);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        addLock([[s * 0.24, 0.44, 0.06 - i * 0.12], [s * 0.44, 0.14, 0.12 - i * 0.14], [s * (0.42 + i * 0.04), len + 0.08, 0.08 - i * 0.12]], 0.11, 0.034, 0.25);
      }
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.11;
      addLock([[x * 0.35, 0.46, 0.04], [x * 0.85, 0.36, 0.30], [x, 0.16, 0.39 - Math.abs(x) * 0.22]], 0.085, 0.028);
    }
  } else if (style === 'long_straight' || style === 'layered_long') {
    addBackFlow(-0.78, 0.47, 7);
    for (const s of [-1, 1]) {
      addLock([[s * 0.24, 0.45, 0.08], [s * 0.44, 0.05, 0.14], [s * 0.44, -0.68, 0.06]], 0.12, 0.034, 0.32);
      addLock([[s * 0.06, 0.46, 0.10], [s * 0.24, 0.34, 0.34], [s * 0.34, 0.04, 0.28]], 0.085, 0.028);
    }
  } else if (style === 'ponytail' || style === 'high_ponytail') {
    const high = style === 'high_ponytail';
    addBackFlow(-0.14, 0.45, 5);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 6, 12), tieMat);
    tie.position.set(0, high ? 0.38 : 0.14, high ? -0.38 : -0.44);
    group.add(tie);
    for (let i = -1; i <= 1; i++) {
      addLock([[i * 0.04, high ? 0.38 : 0.14, high ? -0.40 : -0.46], [i * 0.08, high ? 0.12 : -0.14, -0.58], [i * 0.06, high ? -0.34 : -0.56, -0.52]], 0.095, 0.042, 0.2);
    }
  } else if (style === 'twin_pigtails' || style === 'braids') {
    addBackFlow(-0.14, 0.45, 5);
    for (const s of [-1, 1]) {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 6, 10), tieMat);
      tie.position.set(s * 0.44, 0.16, -0.06);
      tie.rotation.y = Math.PI / 2;
      group.add(tie);
      addLock([[s * 0.45, 0.16, -0.06], [s * 0.56, -0.12, -0.08], [s * 0.50, -0.52, -0.04]], 0.095, 0.044, 0.24);
    }
  } else if (style === 'top_bun') {
    addBackFlow(-0.12, 0.45, 5);
    const bun = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), mat);
    bun.position.set(0, 0.55, -0.04);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 6, 12), tieMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(0, 0.45, -0.04);
    group.add(bun, tie);
  } else if (style === 'curly' || style === 'afro') {
    const big = style === 'afro';
    const r = big ? 0.18 : 0.125;
    const dist = big ? 0.48 : 0.40;
    const geo = new THREE.IcosahedronGeometry(r, 1);
    for (let i = 0; i < (big ? 14 : 11); i++) {
      const a = (i / (big ? 14 : 11)) * Math.PI * 2;
      const puff = new THREE.Mesh(geo, i % 2 === 0 ? mat : darkMat);
      puff.position.set(Math.cos(a) * dist * 0.92, 0.26 + (i % 3) * 0.11, Math.sin(a) * dist * 0.84 - 0.06);
      group.add(puff);
    }
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(big ? 0.26 : 0.18, 1), mat);
    crown.position.set(0, big ? 0.52 : 0.46, -0.04);
    group.add(crown);
  } else if (style === 'dreadlocks') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 1.65 - Math.PI * 0.32;
      const sx = Math.cos(a) * 0.42;
      const sz = -Math.sin(a) * 0.42;
      addLock([[sx * 0.3, 0.46, sz * 0.25], [sx * 0.98, 0.18, sz * 0.98], [sx * 1.04, -0.44, sz * 1.04]], 0.055, 0.048, 0.82, i % 2 === 1);
    }
  } else if (style === 'mohawk') {
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      const z = 0.28 - t * 0.62;
      addLock([[0, 0.36, z], [0, 0.58 - Math.abs(t - 0.35) * 0.12, z + 0.02], [0, 0.68 - Math.abs(t - 0.35) * 0.14, z - 0.02]], 0.06, 0.04, 0.1);
    }
  }

  return group;
}

function buildWiiGlasses(style, color) {
  const g = new THREE.Group();
  if (!style || style === 'none') return g;
  const frameMat = lambert(color || '#1F2937');
  const lensMat = new THREE.MeshLambertMaterial({
    color: style === 'shades' || style === 'aviator' ? '#0F172A' : '#E0F2FE',
    transparent: true,
    opacity: style === 'shades' ? 0.86 : style === 'aviator' ? 0.65 : 0.26,
  });

  for (const s of [-1, 1]) {
    const x = s * 0.145;
    if (style === 'round' || style === 'aviator') {
      const r = style === 'aviator' ? 0.105 : 0.092;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.015, 6, 14), frameMat);
      ring.position.set(x, 0, 0.425);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 14), lensMat);
      lens.position.set(x, 0, 0.42);
      g.add(ring, lens);
    } else {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.022), frameMat);
      box.position.set(x, 0, 0.425);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.026), lensMat);
      lens.position.set(x, 0, 0.427);
      g.add(box, lens);
    }
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.38), frameMat);
    arm.position.set(s * 0.25, 0.01, 0.23);
    g.add(arm);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.018, 0.018), frameMat);
  bridge.position.set(0, 0.01, 0.425);
  g.add(bridge);
  return g;
}

function buildWiiHat(style, color) {
  const g = new THREE.Group();
  if (!style || style === 'none') return g;
  const mat = lambert(color || '#DC2626');
  const dark = lambert('#1E293B');

  if (style === 'cap') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat);
    dome.position.y = 0.05;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.032, 14, 1, false, -Math.PI * 0.42, Math.PI * 0.84), mat);
    brim.position.set(0, 0.07, 0.24);
    g.add(dome, brim);
  } else if (style === 'beanie') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), mat);
    dome.position.y = 0.06;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.065, 8, 18), lambert(shadeHex(color, -14)));
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = 0.12;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), mat);
    pom.position.y = 0.54;
    g.add(dome, cuff, pom);
  } else if (style === 'crown') {
    const gold = lambert('#F59E0B');
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.13, 12), gold);
    band.position.y = 0.46;
    g.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const pt = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.15, 5), gold);
      pt.position.set(Math.sin(a) * 0.24, 0.58, Math.cos(a) * 0.24);
      g.add(pt);
    }
  } else if (style === 'headphones') {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.032, 6, 18, Math.PI), dark);
    arch.position.y = 0.04;
    g.add(arch);
    for (const s of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 12), mat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(s * 0.45, -0.02, 0);
      g.add(cup);
    }
  }
  return g;
}

/**
 * Lightweight classic Nintendo Wii Mii 3D rig (low-poly MeshLambertMaterial, <1% GPU!).
 * Exact grounding: shoe outsole bottom always sits at local y = 0.000.
 */
export function createMii3DRig(initialProfile) {
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  // Soft flat contact shadow right at y = 0.002 (replaces heavy 1024px shadow maps!)
  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 0.56),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.82, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.002;
  root.add(shadowDisc);

  // Invisible hit mesh (transparent opacity:0 so Three.js r187 raycaster hits cleanly)
  const hitbox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 2.35, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitbox.position.y = 1.18;
  hitbox.layers.set(1);
  root.add(hitbox);

  const pelvis = new THREE.Group();
  bodyRoot.add(pelvis);

  const torsoPivot = new THREE.Group();
  pelvis.add(torsoPivot);

  const headPivot = new THREE.Group();
  torsoPivot.add(headPivot);

  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  torsoPivot.add(leftArmPivot, rightArmPivot);

  const leftLegPivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();
  pelvis.add(leftLegPivot, rightLegPivot);

  const propGroup = new THREE.Group();
  torsoPivot.add(propGroup);

  const faceCtrl = createFaceTextureController();
  let currentProfile = initialProfile;

  let parts = {};
  let layout = { basePelvisY: 0.92, totalHeight: 2.30 };

  let blinkTimer = 2.8;
  let blinkActive = 0;
  let smoothYaw = 0;
  let activePropKind = 'none';

  function buildActivityProp(kind) {
    if (activePropKind === kind) return;
    activePropKind = kind;
    disposeGroup(propGroup);
    if (kind === 'doc') {
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.05), lambert('#2563EB'));
      book.position.set(0.06, 0.22, 0.42);
      book.rotation.x = -0.35;
      propGroup.add(book);
    } else if (kind === 'mail') {
      const env = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.20, 0.025), lambert('#F8FAFC'));
      env.position.set(0.08, 0.24, 0.42);
      propGroup.add(env);
    } else if (kind === 'video') {
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.095, 0.22, 10), lambert('#DC2626'));
      bucket.position.set(0.16, 0.20, 0.36);
      propGroup.add(bucket);
    } else if (kind === 'music') {
      const note = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), lambert('#10B981'));
      note.position.set(0.46, 0.82, 0.12);
      propGroup.add(note);
    }
  }

  function rebuild(profile) {
    currentProfile = profile;
    disposeGroup(torsoPivot);
    torsoPivot.add(headPivot, leftArmPivot, rightArmPivot, propGroup);
    disposeGroup(headPivot);
    disposeGroup(leftArmPivot);
    disposeGroup(rightArmPivot);
    disposeGroup(leftLegPivot);
    disposeGroup(rightLegPivot);

    const hScale = THREE.MathUtils.clamp(profile.bodyHeight || 1.0, 0.85, 1.2);
    const wScale = THREE.MathUtils.clamp(profile.bodyWidth || 1.0, 0.85, 1.2);

    const skinMat = lambert(profile.skinTone || '#F0BC98');
    const shirtCol = profile.shirtColor || '#2563EB';
    const pantsCol = profile.pantsColor || '#1E3A5F';
    const topMat = lambert(shirtCol);
    const topAccent = lambert(shadeHex(shirtCol, -26));
    const pantsMat = lambert(pantsCol);

    // Classic relaxed Wii Mii proportions (cute slightly larger head, clean tapered body!)
    const legLen = 0.62 * hScale;
    const torsoH = 0.68 * hScale;
    const armLen = 0.56 * hScale;
    const shoulderX = 0.30 * wScale;
    const hipX = 0.135 * wScale;
    const shoeOffset = 0.085;
    const basePelvisY = legLen + shoeOffset;

    pelvis.position.set(0, basePelvisY, 0);

    // Relaxed classic Wii tapered torso
    const torsoRTop = 0.25 * wScale;
    const torsoRBot = 0.22 * wScale;
    const torsoMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(torsoRTop, torsoRBot, torsoH, 16),
      topMat
    );
    torsoMesh.scale.set(1.06, 1, 0.78);
    torsoMesh.position.y = torsoH * 0.5;
    torsoPivot.add(torsoMesh);

    // Clean rounded shoulder cap so arms blend smoothly
    const shoulderCap = new THREE.Mesh(
      new THREE.SphereGeometry(torsoRTop * 1.02, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      topMat
    );
    shoulderCap.scale.set(1.06, 0.45, 0.78);
    shoulderCap.position.y = torsoH * 0.96;
    torsoPivot.add(shoulderCap);

    // Readable, crisp stylized outfit detail (zero heavy geometry clutter!)
    const ts = profile.topStyle || 'hoodie';
    if (ts === 'hoodie') {
      const hood = new THREE.Mesh(new THREE.TorusGeometry(0.18 * wScale, 0.055, 8, 14), topAccent);
      hood.rotation.x = Math.PI * 0.44;
      hood.position.set(0, torsoH * 0.97, -0.05);
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.28 * wScale, 0.15, 0.06), topAccent);
      pocket.position.set(0, torsoH * 0.24, 0.18 * wScale);
      torsoPivot.add(hood, pocket);
    } else if (ts === 'suit') {
      const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.16 * wScale, torsoH * 0.76, 0.05), lambert('#F8FAFC'));
      shirt.position.set(0, torsoH * 0.58, 0.18 * wScale);
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.055, torsoH * 0.54, 0.065), lambert('#DC2626'));
      tie.position.set(0, torsoH * 0.54, 0.195 * wScale);
      torsoPivot.add(shirt, tie);
    } else if (ts === 'puffer') {
      for (let i = 0; i < 3; i++) {
        const baffle = new THREE.Mesh(new THREE.TorusGeometry(torsoRTop * 0.92, 0.055, 8, 16), topMat);
        baffle.rotation.x = Math.PI / 2;
        baffle.scale.set(1.06, 0.78, 1);
        baffle.position.y = torsoH * (0.24 + i * 0.26);
        torsoPivot.add(baffle);
      }
    } else if (ts === 'jacket' || ts === 'denim' || ts === 'track') {
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.026, torsoH * 0.9, 0.05), lambert('#E2E8F0'));
      zip.position.set(0, torsoH * 0.5, 0.185 * wScale);
      torsoPivot.add(zip);
    } else if (ts === 'flannel') {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(torsoRTop * 2.05, 0.06, torsoRTop * 1.56), topAccent);
      stripe.position.y = torsoH * 0.52;
      torsoPivot.add(stripe);
    } else if (ts === 'turtleneck' || ts === 'sweater' || ts === 'polo') {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.09, 12), topAccent);
      collar.position.y = torsoH + 0.03;
      torsoPivot.add(collar);
    }

    // Simple clean waist/hip join
    const hipBand = new THREE.Mesh(new THREE.CylinderGeometry(torsoRBot * 0.98, torsoRBot * 0.92, 0.13, 14), pantsMat);
    hipBand.scale.set(1.04, 1, 0.78);
    hipBand.position.y = -0.02;
    torsoPivot.add(hipBand);

    if (profile.pantsStyle === 'skirt') {
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(torsoRBot * 0.95, torsoRBot * 1.48, 0.34, 16), pantsMat);
      skirt.position.y = -0.15;
      torsoPivot.add(skirt);
    }

    // Short relaxed neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.12, 10), skinMat);
    neck.position.y = torsoH + 0.05;
    torsoPivot.add(neck);

    // Classic iconic Wii Mii Head (clean smooth sphere with crisp 256px face texture)
    headPivot.position.set(0, torsoH + 0.44, 0);
    faceCtrl.update(profile, { mood: 'content' });
    const headMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.41, 16, 12),
      new THREE.MeshLambertMaterial({ map: faceCtrl.texture })
    );
    headMesh.rotation.y = -Math.PI / 2;
    headMesh.scale.set(0.98, 1.03, 0.96);
    headPivot.add(headMesh);

    // Cute subtle Wii nose & ears
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), skinMat);
    nose.scale.set(0.9, 1.15, 1.0);
    nose.position.set(0, -0.03, 0.405);
    headPivot.add(nose);

    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), skinMat);
      ear.scale.set(0.48, 1.0, 0.72);
      ear.position.set(s * 0.40, -0.02, 0);
      headPivot.add(ear);
    }

    headPivot.add(buildWiiHair(profile.hairStyle, profile.hairColor));
    headPivot.add(buildWiiGlasses(profile.glasses, profile.glassesColor));
    headPivot.add(buildWiiHat(profile.hat, profile.hatColor));

    // Relaxed single-piece Wii arms + cute rounded hands
    const shortSleeve = ts === 'tshirt' || ts === 'polo';
    const sleeveMat = ts === 'varsity' ? lambert('#F8FAFC') : topMat;

    const buildArm = (pivot, side) => {
      pivot.position.set(side * shoulderX, torsoH * 0.88, 0);
      if (shortSleeve) {
        const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.13, 4, 8), sleeveMat);
        sleeve.position.y = -0.10;
        const armSkin = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, armLen - 0.16, 4, 8), skinMat);
        armSkin.position.y = -(0.16 + (armLen - 0.16) * 0.5);
        pivot.add(sleeve, armSkin);
      } else {
        const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, armLen * 0.84, 4, 8), sleeveMat);
        sleeve.position.y = -armLen * 0.46;
        pivot.add(sleeve);
      }
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.074, 8, 6), skinMat);
      hand.position.y = -armLen - 0.02;
      pivot.add(hand);
    };
    buildArm(leftArmPivot, -1);
    buildArm(rightArmPivot, 1);

    // Relaxed classic Wii legs + grounded shoes (outsole touches EXACT local y = 0.000!)
    const isShorts = profile.pantsStyle === 'shorts' || profile.pantsStyle === 'skirt';
    const legR = profile.pantsStyle === 'baggy' || profile.pantsStyle === 'cargo' ? 0.105 : 0.084;

    const buildLeg = (pivot, side) => {
      pivot.position.set(side * hipX, 0, 0);
      if (isShorts) {
        const upper = new THREE.Mesh(new THREE.CapsuleGeometry(legR, legLen * 0.36, 4, 8), pantsMat);
        upper.position.y = -legLen * 0.24;
        const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, legLen * 0.5, 4, 8), skinMat);
        lower.position.y = -legLen * 0.68;
        pivot.add(upper, lower);
      } else {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(legR, legLen * 0.82, 4, 8), pantsMat);
        leg.position.y = -legLen * 0.48;
        pivot.add(leg);
      }
      const shoe = buildWiiShoe(profile.shoesStyle || 'sneaker', profile.shoesColor || '#F8FAFC');
      shoe.position.set(0, -basePelvisY, 0);
      pivot.add(shoe);
    };
    buildLeg(leftLegPivot, -1);
    buildLeg(rightLegPivot, 1);

    const totalHeight = basePelvisY + torsoH + 0.90;
    hitbox.scale.set(wScale, totalHeight / 2.35, wScale);
    hitbox.position.y = totalHeight * 0.5;
    layout = { basePelvisY, totalHeight };
    parts = { headPivot };
  }

  rebuild(initialProfile);

  function animate(pose = {}, dt = 0.016) {
    const t = pose.time || 0;
    const walk = pose.walkBlend || 0;
    const wp = pose.walkPhase || 0;

    blinkTimer -= dt;
    if (blinkTimer <= 0) {
      blinkActive = 0.13;
      blinkTimer = 2.6 + Math.random() * 3.4;
    }
    if (blinkActive > 0) blinkActive = Math.max(0, blinkActive - dt);

    const targetYaw = pose.yaw ?? 0;
    smoothYaw = THREE.MathUtils.damp(smoothYaw, targetYaw, 10, dt);
    bodyRoot.rotation.y = smoothYaw;

    const sx = pose.squashX ?? 1;
    const sy = pose.squashY ?? 1;
    bodyRoot.scale.set(sx, sy, sx);

    const sitDrop = pose.sitting ? -0.34 : 0;
    const walkBob = Math.abs(Math.sin(wp)) * 0.055 * walk;
    const breath = Math.sin(t * 2.0) * 0.014 * (1 - walk * 0.5);
    pelvis.position.y = layout.basePelvisY + sitDrop + walkBob + breath;
    torsoPivot.rotation.z = Math.sin(wp) * 0.04 * walk;
    torsoPivot.rotation.x = pose.mood === 'sleeping' ? 0.16 : 0.05 * walk;

    // Gentle, relaxed Wii walk cycle
    if (pose.pickedUp) {
      const flail = Math.sin(t * 14);
      leftLegPivot.rotation.x = flail * 0.45;
      rightLegPivot.rotation.x = -flail * 0.45;
      leftArmPivot.rotation.z = -0.95;
      rightArmPivot.rotation.z = 0.95;
      leftArmPivot.rotation.x = flail * 0.3;
      rightArmPivot.rotation.x = -flail * 0.3;
    } else if (pose.sitting) {
      const swing = Math.sin(t * 1.9) * 0.12;
      leftLegPivot.rotation.x = -1.35 + swing;
      rightLegPivot.rotation.x = -1.35 - swing;
      leftArmPivot.rotation.x = -0.25;
      rightArmPivot.rotation.x = -0.25;
      leftArmPivot.rotation.z = -0.14;
      rightArmPivot.rotation.z = 0.14;
    } else if (pose.activity === 'music' && walk < 0.2) {
      const beat = Math.sin(t * 7.2);
      pelvis.position.y += Math.abs(beat) * 0.06;
      leftArmPivot.rotation.z = -0.55 + beat * 0.3;
      rightArmPivot.rotation.z = 0.55 + beat * 0.3;
      leftArmPivot.rotation.x = -0.4;
      rightArmPivot.rotation.x = -0.4;
      leftLegPivot.rotation.x = beat * 0.18;
      rightLegPivot.rotation.x = -beat * 0.18;
    } else {
      const stride = Math.sin(wp) * 0.58 * walk;
      leftLegPivot.rotation.x = stride;
      rightLegPivot.rotation.x = -stride;

      const armSwing = -stride * 0.72;
      const holdingProp = pose.activity === 'doc' || pose.activity === 'mail' || pose.activity === 'video';
      leftArmPivot.rotation.x = holdingProp ? -0.65 : armSwing;
      rightArmPivot.rotation.x = holdingProp ? -0.65 : -armSwing;
      leftArmPivot.rotation.z = -0.10;
      rightArmPivot.rotation.z = 0.10;
    }

    // Relaxed head tracking
    const headLookY = THREE.MathUtils.clamp((pose.lookX || 0) * 0.28, -0.36, 0.36);
    const headLookX = THREE.MathUtils.clamp(-(pose.lookY || 0) * 0.16, -0.22, 0.22);
    headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, headLookY, 7, dt);
    headPivot.rotation.x = THREE.MathUtils.damp(
      headPivot.rotation.x,
      pose.mood === 'sleeping' ? 0.25 : pose.petTimer > 0 ? -0.1 : headLookX,
      7,
      dt
    );
    headPivot.rotation.z = pose.dizzyTimer > 0 ? Math.sin(t * 14) * 0.16 : Math.sin(t * 1.1) * 0.03;

    if (pose.zapTimer > 0) {
      bodyRoot.position.x = (Math.random() - 0.5) * 0.06;
    } else {
      bodyRoot.position.x = 0;
    }

    buildActivityProp(pose.activity || 'none');

    const air = Math.max(0, pose.airHeight || 0);
    shadowDisc.visible = !pose.pickedUp && !pose.sitting;
    shadowDisc.scale.setScalar(Math.max(0.45, 1 - air * 0.15));

    faceCtrl.update(currentProfile, {
      blink: blinkActive > 0,
      mood: pose.mood,
      talking: pose.talking,
      lookX: pose.lookX,
      lookY: pose.lookY,
      dizzy: (pose.dizzyTimer || 0) > 0,
    });
  }

  return {
    root,
    hitbox,
    rebuild,
    animate,
    getLocalHeight: () => layout.totalHeight,
    dispose() {
      disposeGroup(root);
      faceCtrl.dispose();
    },
  };
}
