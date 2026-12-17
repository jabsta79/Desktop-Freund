import * as THREE from 'three';

export function shadeHex(hex, amount) {
  const clean = String(hex || '#94A3B8').replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

let cachedShadowTex = null;
export function getContactShadowTexture() {
  if (cachedShadowTex) return cachedShadowTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  g.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  g.addColorStop(0.55, 'rgba(15, 23, 42, 0.14)');
  g.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  cachedShadowTex = new THREE.CanvasTexture(c);
  cachedShadowTex.colorSpace = THREE.SRGBColorSpace;
  return cachedShadowTex;
}

/**
 * Lightweight 256x256 Wii-style face & scalp texture controller.
 * Redraws ONLY when expression, blink, look direction, or profile changes.
 */
export function createFaceTextureController() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  let lastSig = '';

  function update(profile, state = {}) {
    const face = profile.miiFace || {};
    const blink = Boolean(state.blink);
    const mood = state.mood || 'content';
    const talking = Boolean(state.talking);
    const lookX = Math.round((state.lookX || 0) * 4);
    const lookY = Math.round((state.lookY || 0) * 4);
    const dizzy = Boolean(state.dizzy);

    const sig = [
      profile.skinTone,
      profile.hairStyle,
      profile.hairColor,
      face.eyeStyle,
      face.eyeColor,
      face.eyebrowStyle,
      face.mouthStyle,
      face.beardStyle,
      face.freckles,
      face.blush,
      blink,
      mood,
      talking,
      lookX,
      lookY,
      dizzy,
    ].join('|');

    if (sig === lastSig) return;
    lastSig = sig;

    const skin = profile.skinTone || '#F0BC98';
    const hairCol = profile.hairColor || '#38241B';
    const hairStyle = profile.hairStyle || 'short';
    const w = 256;
    const h = 256;

    // Clean warm Wii porcelain skin tone
    const sg = ctx.createRadialGradient(128, 126, 16, 128, 130, 140);
    sg.addColorStop(0, shadeHex(skin, 12));
    sg.addColorStop(0.65, skin);
    sg.addColorStop(1, shadeHex(skin, -18));
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, h);

    // Clean painted hairline on back & upper crown (NO helmet cap needed!)
    if (hairStyle !== 'none') {
      const isBuzz = hairStyle === 'buzz';
      const isFade = hairStyle === 'low_taper' || hairStyle === 'undercut' || hairStyle === 'mohawk';
      ctx.save();
      ctx.fillStyle = isBuzz ? shadeHex(hairCol, -4) : shadeHex(hairCol, -12);
      ctx.globalAlpha = isBuzz ? 0.85 : 0.96;
      const sideH = isFade ? 116 : 168;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, sideH);
      ctx.quadraticCurveTo(214, sideH + 8, 186, 122);
      ctx.quadraticCurveTo(180, 92, 166, 86);
      ctx.quadraticCurveTo(128, 80, 90, 86);
      ctx.quadraticCurveTo(76, 92, 70, 122);
      ctx.quadraticCurveTo(42, sideH + 8, 0, sideH);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Soft Wii cheeks
    if (face.blush !== false || mood === 'happy') {
      for (const cx of [97, 159]) {
        const bg = ctx.createRadialGradient(cx, 141, 2, cx, 141, 13);
        bg.addColorStop(0, mood === 'happy' ? 'rgba(236, 92, 96, 0.34)' : 'rgba(226, 100, 96, 0.22)');
        bg.addColorStop(1, 'rgba(226, 100, 96, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(cx, 141, 13, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Freckles
    if (face.freckles) {
      ctx.fillStyle = shadeHex(skin, -48);
      ctx.globalAlpha = 0.55;
      for (const [fx, fy] of [[101, 136], [107, 139], [97, 140], [155, 136], [149, 139], [159, 140]]) {
        ctx.beginPath();
        ctx.arc(fx, fy, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Beard
    if (face.beardStyle === 'stubble') {
      ctx.fillStyle = shadeHex(hairCol, 12);
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.ellipse(128, 168, 28, 18, 0, 0, Math.PI);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (face.beardStyle === 'goatee') {
      ctx.fillStyle = hairCol;
      ctx.beginPath();
      ctx.ellipse(128, 172, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (face.beardStyle === 'full') {
      ctx.fillStyle = hairCol;
      ctx.beginPath();
      ctx.moveTo(98, 148);
      ctx.quadraticCurveTo(98, 183, 128, 188);
      ctx.quadraticCurveTo(158, 183, 158, 148);
      ctx.quadraticCurveTo(145, 164, 128, 163);
      ctx.quadraticCurveTo(111, 164, 98, 148);
      ctx.closePath();
      ctx.fill();
    }

    // Eyebrows
    const browY = mood === 'hurt' ? 112 : mood === 'happy' ? 105 : 108;
    const browCol = shadeHex(hairCol, -8);
    ctx.strokeStyle = browCol;
    ctx.lineCap = 'round';
    ctx.lineWidth = face.eyebrowStyle === 'thick' ? 4.4 : 3.0;
    for (const s of [-1, 1]) {
      const bx = 128 + s * 22;
      const tilt = mood === 'hurt' ? s * 3.5 : face.eyebrowStyle === 'arched' ? -2.2 : 0;
      ctx.beginPath();
      ctx.moveTo(bx - s * 10, browY + tilt);
      ctx.quadraticCurveTo(bx, browY - (face.eyebrowStyle === 'flat' ? 0 : 3), bx + s * 10, browY - tilt * 0.5);
      ctx.stroke();
    }

    // Eyes (classic expressive Wii Mii eyes!)
    const eyeY = 126;
    const eyeCol = face.eyeColor || '#1E293B';
    const px = lookX * 0.65;
    const py = lookY * 0.5;

    for (const s of [-1, 1]) {
      const ex = 128 + s * 22;
      if (dizzy) {
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 4; a += 0.35) {
          const r = a * 0.7;
          const sx = ex + Math.cos(a) * r;
          const sy = eyeY + Math.sin(a) * r;
          if (a === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      } else if (mood === 'sleeping' || blink) {
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(ex - 9, eyeY + 1);
        ctx.quadraticCurveTo(ex, eyeY + 5, ex + 9, eyeY + 1);
        ctx.stroke();
      } else if (mood === 'happy') {
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(ex - 9, eyeY + 2);
        ctx.quadraticCurveTo(ex, eyeY - 7, ex + 9, eyeY + 2);
        ctx.stroke();
      } else if (mood === 'hurt') {
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(ex - 7, eyeY - 5);
        ctx.lineTo(ex + 7, eyeY + 5);
        ctx.moveTo(ex + 7, eyeY - 5);
        ctx.lineTo(ex - 7, eyeY + 5);
        ctx.stroke();
      } else {
        const rx = face.eyeStyle === 'almond' ? 8.5 : face.eyeStyle === 'sharp' ? 8 : 7.5;
        const ry = face.eyeStyle === 'relaxed' ? 6.5 : face.eyeStyle === 'anime' ? 10 : 8.8;

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = eyeCol;
        ctx.beginPath();
        ctx.ellipse(ex + px, eyeY + py, rx * 0.65, ry * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(ex + px, eyeY + py, rx * 0.36, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex + px - 2, eyeY + py - 2.6, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(ex, eyeY + 1, rx + 0.5, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      }
    }

    // Mouth
    const my = 156;
    ctx.strokeStyle = '#6B2F2A';
    ctx.fillStyle = '#B84A42';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';

    if (mood === 'hurt' || mood === 'hungry') {
      ctx.beginPath();
      ctx.ellipse(128, my + 2, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'sleeping') {
      ctx.beginPath();
      ctx.arc(128, my + 2, 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (talking || mood === 'eating') {
      ctx.beginPath();
      ctx.ellipse(128, my + 1, 9.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'happy' || face.mouthStyle === 'grin') {
      ctx.beginPath();
      ctx.moveTo(116, my - 1);
      ctx.quadraticCurveTo(128, my + 12, 140, my - 1);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.stroke();
    } else if (face.mouthStyle === 'neutral') {
      ctx.beginPath();
      ctx.moveTo(120, my + 1);
      ctx.lineTo(136, my + 1);
      ctx.stroke();
    } else if (face.mouthStyle === 'smirk') {
      ctx.beginPath();
      ctx.moveTo(119, my + 2);
      ctx.quadraticCurveTo(130, my + 5, 139, my - 3);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(117, my);
      ctx.quadraticCurveTo(128, my + 9, 139, my);
      ctx.stroke();
    }

    texture.needsUpdate = true;
  }

  return {
    texture,
    update,
    dispose() {
      texture.dispose();
    },
  };
}
