import {
  BeardStyleId,
  EarringStyleId,
  EyebrowStyleId,
  EyeStyleId,
  FaceDetailId,
  GlassesId,
  HairStyleId,
  HatId,
  HeadShapeId,
  MiiFaceConfig,
  MiiProfile,
  MoodState,
  MouthStyleId,
  MustacheStyleId,
  NecklaceStyleId,
  NoseStyleId,
} from '../types';

export function shadeColor(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

function drawHeartShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.65);
  ctx.bezierCurveTo(
    cx - size * 1.15,
    cy - size * 0.1,
    cx - size * 0.68,
    cy - size * 0.95,
    cx,
    cy - size * 0.32
  );
  ctx.bezierCurveTo(
    cx + size * 0.68,
    cy - size * 0.95,
    cx + size * 1.15,
    cy - size * 0.1,
    cx,
    cy + size * 0.65
  );
  ctx.closePath();
}

/* ==================== 10 HEAD SHAPES ==================== */

export interface HeadMetrics {
  rx: number;
  ry: number;
  earX: number;
  earY: number;
}

export function getHeadMetrics(shape: HeadShapeId): HeadMetrics {
  switch (shape) {
    case 'round':
      return { rx: 35, ry: 35.5, earX: 33, earY: 3 };
    case 'square':
      return { rx: 34, ry: 37, earX: 32, earY: 3 };
    case 'soft_square':
      return { rx: 34, ry: 37, earX: 32, earY: 3 };
    case 'heart':
      return { rx: 33.5, ry: 37.5, earX: 31, earY: 2 };
    case 'long':
      return { rx: 30, ry: 41.5, earX: 28, earY: 3 };
    case 'chubby':
      return { rx: 36.5, ry: 37, earX: 33.5, earY: 2 };
    case 'slim_v':
      return { rx: 31, ry: 38.5, earX: 29, earY: 2 };
    case 'broad_jaw':
      return { rx: 35, ry: 38, earX: 32.5, earY: 2 };
    case 'diamond':
      return { rx: 34, ry: 38.5, earX: 31.5, earY: 2 };
    case 'oval':
    default:
      return { rx: 33, ry: 38, earX: 30.8, earY: 4 };
  }
}

export function traceHeadShapePath(
  ctx: CanvasRenderingContext2D,
  shape: HeadShapeId,
  rx: number,
  ry: number
): void {
  ctx.beginPath();
  switch (shape) {
    case 'round': {
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      break;
    }
    case 'square': {
      ctx.moveTo(0, -ry);
      ctx.bezierCurveTo(rx * 0.9, -ry, rx * 1.02, -ry * 0.65, rx, 0);
      ctx.bezierCurveTo(rx * 1.0, ry * 0.78, rx * 0.88, ry * 0.98, rx * 0.42, ry);
      ctx.lineTo(-rx * 0.42, ry);
      ctx.bezierCurveTo(-rx * 0.88, ry * 0.98, -rx * 1.0, ry * 0.78, -rx, 0);
      ctx.bezierCurveTo(-rx * 1.02, -ry * 0.65, -rx * 0.9, -ry, 0, -ry);
      break;
    }
    case 'soft_square': {
      ctx.moveTo(0, -ry);
      ctx.bezierCurveTo(rx * 0.82, -ry, rx * 1.04, -ry * 0.55, rx, 3);
      ctx.bezierCurveTo(rx * 0.96, ry * 0.72, rx * 0.76, ry * 0.96, 0, ry);
      ctx.bezierCurveTo(-rx * 0.76, ry * 0.96, -rx * 0.96, ry * 0.72, -rx, 3);
      ctx.bezierCurveTo(-rx * 1.04, -ry * 0.55, -rx * 0.82, -ry, 0, -ry);
      break;
    }
    case 'heart': {
      ctx.moveTo(0, -ry);
      ctx.bezierCurveTo(rx * 0.85, -ry, rx * 1.08, -ry * 0.42, rx * 0.98, 2);
      ctx.bezierCurveTo(rx * 0.88, ry * 0.46, rx * 0.42, ry * 0.92, 0, ry);
      ctx.bezierCurveTo(-rx * 0.42, ry * 0.92, -rx * 0.88, ry * 0.46, -rx * 0.98, 2);
      ctx.bezierCurveTo(-rx * 1.08, -ry * 0.42, -rx * 0.85, -ry, 0, -ry);
      break;
    }
    case 'long': {
      ctx.moveTo(0, -ry);
      ctx.bezierCurveTo(rx * 0.84, -ry, rx * 1.02, -ry * 0.52, rx, 2);
      ctx.bezierCurveTo(rx * 0.98, ry * 0.58, rx * 0.62, ry * 0.98, 0, ry);
      ctx.bezierCurveTo(-rx * 0.62, ry * 0.98, -rx * 0.98, ry * 0.58, -rx, 2);
      ctx.bezierCurveTo(-rx * 1.02, -ry * 0.52, -rx * 0.84, -ry, 0, -ry);
      break;
    }
    case 'chubby': {
      ctx.moveTo(0, -ry);
      ctx.bezierCurveTo(rx * 0.76, -ry, rx * 0.94, -ry * 0.48, rx * 0.94, 0);
      ctx.bezierCurveTo(rx * 1.12, ry * 0.52, rx * 0.82, ry * 1.02, 0, ry);
      ctx.bezierCurveTo(-rx * 0.82, ry * 1.02, -rx * 1.12, ry * 0.52, -rx * 0.94, 0);
      ctx.bezierCurveTo(-rx * 0.94, -ry * 0.48, -rx * 0.76, -ry, 0, -ry);
      break;
    }
    case 'slim_v': {
      ctx.moveTo(0, -ry);
      ctx.bezierCurveTo(rx * 0.84, -ry, rx * 1.04, -ry * 0.42, rx * 0.96, 1);
      ctx.bezierCurveTo(rx * 0.82, ry * 0.52, rx * 0.34, ry * 0.94, 0, ry);
      ctx.bezierCurveTo(-rx * 0.34, ry * 0.94, -rx * 0.82, ry * 0.52, -rx * 0.96, 1);
      ctx.bezierCurveTo(-rx * 1.04, -ry * 0.42, -rx * 0.84, -ry, 0, -ry);
      break;
    }
    case 'broad_jaw': {
      ctx.moveTo(0, -ry);
      ctx.bezierCurveTo(rx * 0.78, -ry, rx * 0.96, -ry * 0.48, rx * 0.95, 2);
      ctx.bezierCurveTo(rx * 1.04, ry * 0.65, rx * 0.86, ry * 0.94, rx * 0.35, ry);
      ctx.lineTo(-rx * 0.35, ry);
      ctx.bezierCurveTo(-rx * 0.86, ry * 0.94, -rx * 1.04, ry * 0.65, -rx * 0.95, 2);
      ctx.bezierCurveTo(-rx * 0.96, -ry * 0.48, -rx * 0.78, -ry, 0, -ry);
      break;
    }
    case 'diamond': {
      ctx.moveTo(0, -ry);
      ctx.bezierCurveTo(rx * 0.64, -ry * 0.95, rx * 1.06, -ry * 0.25, rx * 1.02, 4);
      ctx.bezierCurveTo(rx * 0.92, ry * 0.48, rx * 0.38, ry * 0.96, 0, ry);
      ctx.bezierCurveTo(-rx * 0.38, ry * 0.96, -rx * 0.92, ry * 0.48, -rx * 1.02, 4);
      ctx.bezierCurveTo(-rx * 1.06, -ry * 0.25, -rx * 0.64, -ry * 0.95, 0, -ry);
      break;
    }
    case 'oval':
    default: {
      ctx.moveTo(0, -ry);
      ctx.bezierCurveTo(rx * 0.78, -ry, rx * 1.04, -ry * 0.45, rx, 2);
      ctx.bezierCurveTo(rx * 0.96, ry * 0.54, rx * 0.56, ry * 0.98, 0, ry);
      ctx.bezierCurveTo(-rx * 0.56, ry * 0.98, -rx * 0.96, ry * 0.54, -rx, 2);
      ctx.bezierCurveTo(-rx * 1.04, -ry * 0.45, -rx * 0.78, -ry, 0, -ry);
      break;
    }
  }
  ctx.closePath();
}

/* ==================== FACE DETAILS & BEARDS ==================== */

function drawFaceDetail(
  ctx: CanvasRenderingContext2D,
  detail: FaceDetailId,
  skinTone: string,
  eyeY: number,
  eyeSpacing: number,
  mouthY: number
): void {
  if (detail === 'none') return;
  ctx.save();
  const darkSkin = shadeColor(skinTone, -42);

  if (detail === 'blush_soft' || detail === 'blush_rosy') {
    const alpha = detail === 'blush_rosy' ? 0.42 : 0.24;
    const rad = detail === 'blush_rosy' ? 9.5 : 8;
    for (const side of [-1, 1]) {
      const cx = side * (eyeSpacing + 5);
      const cy = eyeY + 11.5;
      const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, rad);
      g.addColorStop(0, `rgba(244, 98, 122, ${alpha})`);
      g.addColorStop(1, 'rgba(244, 98, 122, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rad, rad * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (detail === 'freckles') {
    ctx.fillStyle = 'rgba(138, 72, 42, 0.58)';
    const pts: [number, number][] = [
      [-15, 7],
      [-11, 8.5],
      [-17, 10],
      [-13, 11],
      [15, 7],
      [11, 8.5],
      [17, 10],
      [13, 11],
      [-3, 6],
      [3, 6.5],
    ];
    for (const [fx, fy] of pts) {
      ctx.beginPath();
      ctx.arc(fx, eyeY + fy, 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (detail === 'dimples') {
    ctx.strokeStyle = darkSkin;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-13, 17 + mouthY, 3.2, -0.5, 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(13, 17 + mouthY, 3.2, Math.PI - 0.6, Math.PI + 0.5);
    ctx.stroke();
  } else if (detail === 'laugh_lines') {
    ctx.strokeStyle = darkSkin;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 10);
    ctx.quadraticCurveTo(-15, 16, -13, 22);
    ctx.moveTo(10, 10);
    ctx.quadraticCurveTo(15, 16, 13, 22);
    ctx.stroke();
  } else if (detail === 'wrinkles') {
    ctx.strokeStyle = darkSkin;
    ctx.globalAlpha = 0.48;
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    // Forehead creases
    ctx.beginPath();
    ctx.moveTo(-13, -19);
    ctx.quadraticCurveTo(0, -21, 13, -19);
    ctx.moveTo(-10, -15.5);
    ctx.quadraticCurveTo(0, -17, 10, -15.5);
    // Crow's feet + cheek lines
    ctx.moveTo(-21, eyeY + 1);
    ctx.lineTo(-25, eyeY - 1);
    ctx.moveTo(-21, eyeY + 3.5);
    ctx.lineTo(-25, eyeY + 4.5);
    ctx.moveTo(21, eyeY + 1);
    ctx.lineTo(25, eyeY - 1);
    ctx.moveTo(21, eyeY + 3.5);
    ctx.lineTo(25, eyeY + 4.5);
    ctx.stroke();
  } else if (detail === 'eye_bags') {
    ctx.strokeStyle = darkSkin;
    ctx.globalAlpha = 0.48;
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-eyeSpacing, eyeY + 4.5, 5.5, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeSpacing, eyeY + 4.5, 5.5, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  } else if (detail === 'stubble_shadow') {
    ctx.fillStyle = 'rgba(30, 36, 48, 0.16)';
    ctx.beginPath();
    ctx.moveTo(-26, 14);
    ctx.quadraticCurveTo(-24, 34, 0, 38);
    ctx.quadraticCurveTo(24, 34, 26, 14);
    ctx.quadraticCurveTo(14, 22, 0, 21);
    ctx.quadraticCurveTo(-14, 22, -26, 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawBeard(
  ctx: CanvasRenderingContext2D,
  style: BeardStyleId,
  color: string,
  rx: number,
  ry: number,
  mouthY: number
): void {
  if (style === 'none') return;
  ctx.save();
  const baseGrad = ctx.createLinearGradient(0, 10, 0, ry + 6);
  baseGrad.addColorStop(0, shadeColor(color, 12));
  baseGrad.addColorStop(1, shadeColor(color, -24));
  ctx.fillStyle = baseGrad;

  if (style === 'stubble') {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.26;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.92, 9);
    ctx.quadraticCurveTo(-rx * 0.82, ry * 0.92, 0, ry + 1);
    ctx.quadraticCurveTo(rx * 0.82, ry * 0.92, rx * 0.92, 9);
    ctx.quadraticCurveTo(rx * 0.62, 23, 0, 25 + mouthY * 0.3);
    ctx.quadraticCurveTo(-rx * 0.62, 23, -rx * 0.92, 9);
    ctx.closePath();
    ctx.fill();
    // Crisp stubble texture dots
    ctx.globalAlpha = 0.45;
    for (let x = -22; x <= 22; x += 4.5) {
      for (let y = 24; y <= 34; y += 3.8) {
        if ((x * x) / 620 + ((y - 16) * (y - 16)) / 420 < 1) {
          ctx.fillRect(x, y, 1.2, 1.2);
        }
      }
    }
  } else if (style === 'soul_patch') {
    ctx.beginPath();
    ctx.moveTo(-4, 23 + mouthY);
    ctx.lineTo(4, 23 + mouthY);
    ctx.quadraticCurveTo(3, 30 + mouthY, 0, 32 + mouthY);
    ctx.quadraticCurveTo(-3, 30 + mouthY, -4, 23 + mouthY);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'goatee') {
    ctx.beginPath();
    ctx.moveTo(-11, 20 + mouthY);
    ctx.quadraticCurveTo(-12, ry * 0.92, 0, ry + 1);
    ctx.quadraticCurveTo(12, ry * 0.92, 11, 20 + mouthY);
    ctx.quadraticCurveTo(6, 25 + mouthY, 0, 25 + mouthY);
    ctx.quadraticCurveTo(-6, 25 + mouthY, -11, 20 + mouthY);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'chin_strap') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-rx * 0.88, 6);
    ctx.quadraticCurveTo(-rx * 0.82, ry * 0.88, 0, ry - 1.5);
    ctx.quadraticCurveTo(rx * 0.82, ry * 0.88, rx * 0.88, 6);
    ctx.stroke();
  } else if (style === 'short_full') {
    ctx.beginPath();
    ctx.moveTo(-rx * 0.95, 5);
    ctx.quadraticCurveTo(-rx * 0.95, ry * 0.95, 0, ry + 2);
    ctx.quadraticCurveTo(rx * 0.95, ry * 0.95, rx * 0.95, 5);
    ctx.lineTo(rx * 0.78, 8);
    ctx.quadraticCurveTo(rx * 0.56, 22 + mouthY * 0.4, 11, 21 + mouthY * 0.5);
    ctx.quadraticCurveTo(0, 25 + mouthY * 0.5, -11, 21 + mouthY * 0.5);
    ctx.quadraticCurveTo(-rx * 0.56, 22 + mouthY * 0.4, -rx * 0.78, 8);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'bushy_full') {
    ctx.beginPath();
    ctx.moveTo(-rx * 0.98, 4);
    ctx.quadraticCurveTo(-rx * 1.06, ry * 0.95, 0, ry + 10);
    ctx.quadraticCurveTo(rx * 1.06, ry * 0.95, rx * 0.98, 4);
    ctx.lineTo(rx * 0.75, 10);
    ctx.quadraticCurveTo(rx * 0.45, 22 + mouthY * 0.3, 10, 19 + mouthY * 0.4);
    ctx.quadraticCurveTo(0, 23 + mouthY * 0.4, -10, 19 + mouthY * 0.4);
    ctx.quadraticCurveTo(-rx * 0.45, 22 + mouthY * 0.3, -rx * 0.75, 10);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawMustache(
  ctx: CanvasRenderingContext2D,
  style: MustacheStyleId,
  color: string,
  yOffset: number,
  size: number
): void {
  if (style === 'none') return;
  ctx.save();
  ctx.translate(0, 12.5 + yOffset);
  ctx.scale(size, size);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';

  if (style === 'pencil') {
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, 2);
    ctx.quadraticCurveTo(-6, -1.5, -1.5, 0.5);
    ctx.moveTo(1.5, 0.5);
    ctx.quadraticCurveTo(6, -1.5, 12, 2);
    ctx.stroke();
  } else if (style === 'classic') {
    ctx.beginPath();
    ctx.moveTo(0, -1.5);
    ctx.quadraticCurveTo(8, -3.5, 14, 2.5);
    ctx.quadraticCurveTo(7, 3.5, 0, 1.5);
    ctx.quadraticCurveTo(-7, 3.5, -14, 2.5);
    ctx.quadraticCurveTo(-8, -3.5, 0, -1.5);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'chevron') {
    ctx.beginPath();
    ctx.moveTo(0, -2.5);
    ctx.lineTo(13, 1.5);
    ctx.lineTo(14.5, 5);
    ctx.quadraticCurveTo(6, 2.5, 0, 2.5);
    ctx.quadraticCurveTo(-6, 2.5, -14.5, 5);
    ctx.lineTo(-13, 1.5);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'handlebar') {
    ctx.beginPath();
    ctx.moveTo(0, -1.5);
    ctx.bezierCurveTo(7, -3.5, 13, 1, 16, 1);
    ctx.bezierCurveTo(19, 1, 19.5, -3.5, 16.5, -3.5);
    ctx.bezierCurveTo(17.5, -1.5, 16.2, -0.5, 14, -0.5);
    ctx.bezierCurveTo(10, 4, 4, 3.5, 0, 1.5);
    ctx.bezierCurveTo(-4, 3.5, -10, 4, -14, -0.5);
    ctx.bezierCurveTo(-16.2, -0.5, -17.5, -1.5, -16.5, -3.5);
    ctx.bezierCurveTo(-19.5, -3.5, -19, 1, -16, 1);
    ctx.bezierCurveTo(-13, 1, -7, -3.5, 0, -1.5);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'walrus') {
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.bezierCurveTo(11, -3.5, 17, 1, 16, 7.5);
    ctx.quadraticCurveTo(9, 6.5, 0, 4.5);
    ctx.quadraticCurveTo(-9, 6.5, -16, 7.5);
    ctx.bezierCurveTo(-17, 1, -11, -3.5, 0, -3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/* ==================== 14 EYEBROW STYLES ==================== */

function drawSingleEyebrow(
  ctx: CanvasRenderingContext2D,
  style: EyebrowStyleId,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (style) {
    case 'flat':
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 0);
      ctx.stroke();
      break;
    case 'arched':
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(-7.5, 2);
      ctx.quadraticCurveTo(0, -3.8, 7.5, 1);
      ctx.stroke();
      break;
    case 'thick':
      roundRect(ctx, -7.8, -2.3, 15.6, 4.6, 2.2);
      ctx.fill();
      break;
    case 'thin':
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-7.5, 1.2);
      ctx.quadraticCurveTo(0, -2.2, 7.5, 0.8);
      ctx.stroke();
      break;
    case 'bushy':
      ctx.beginPath();
      ctx.moveTo(-8.5, 1.5);
      ctx.quadraticCurveTo(-5, -4, 0, -3.2);
      ctx.quadraticCurveTo(5.5, -4.2, 8.5, 1);
      ctx.quadraticCurveTo(3, 3.2, -8.5, 1.5);
      ctx.closePath();
      ctx.fill();
      break;
    case 'angled_fierce':
      ctx.beginPath();
      ctx.moveTo(-8, 2.5);
      ctx.lineTo(6.5, -2.8);
      ctx.lineTo(8, 0.4);
      ctx.lineTo(-6.8, 3.8);
      ctx.closePath();
      ctx.fill();
      break;
    case 'worried':
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-7, -2.2);
      ctx.quadraticCurveTo(0, -0.5, 7.2, 2.8);
      ctx.stroke();
      break;
    case 'surprised_high':
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-6.5, 1.5);
      ctx.quadraticCurveTo(0, -5.8, 6.5, 1.5);
      ctx.stroke();
      break;
    case 'curved_soft':
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-7.2, 1);
      ctx.quadraticCurveTo(0, -2.5, 7.2, 0.5);
      ctx.stroke();
      break;
    case 'notched':
      ctx.beginPath();
      roundRect(ctx, -7.5, -1.9, 10.2, 3.8, 1.6);
      ctx.fill();
      roundRect(ctx, 4.4, -1.7, 3.5, 3.6, 1.4);
      ctx.fill();
      break;
    case 'stubby':
      roundRect(ctx, -4.8, -2.2, 9.6, 4.4, 2.2);
      ctx.fill();
      break;
    case 'wavy':
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(-7.5, 1.2);
      ctx.bezierCurveTo(-3, -3.5, 2.5, 3, 7.5, -1.5);
      ctx.stroke();
      break;
    case 'none':
    case 'unibrow':
    default:
      break;
  }
}

function drawEyebrows(
  ctx: CanvasRenderingContext2D,
  face: MiiFaceConfig
): void {
  if (face.eyebrowStyle === 'none') return;
  const baseY = -12.5 + face.eyebrowY;

  if (face.eyebrowStyle === 'unibrow') {
    ctx.save();
    ctx.translate(0, baseY);
    ctx.scale(face.eyebrowSize, face.eyebrowSize);
    ctx.fillStyle = face.eyebrowColor;
    const span = face.eyebrowSpacing + 8;
    ctx.beginPath();
    ctx.moveTo(-span, 1.5);
    ctx.quadraticCurveTo(-span * 0.5, -3.2, 0, -1.2);
    ctx.quadraticCurveTo(span * 0.5, -3.2, span, 1.5);
    ctx.quadraticCurveTo(0, 3.5, -span, 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(side * face.eyebrowSpacing, baseY);
    // side === -1 is viewer-left eye; mirror horizontally for natural symmetry
    if (side === -1) ctx.scale(-1, 1);
    ctx.rotate(face.eyebrowRotation);
    ctx.scale(face.eyebrowSize, face.eyebrowSize);
    drawSingleEyebrow(ctx, face.eyebrowStyle, face.eyebrowColor);
    ctx.restore();
  }
}

/* ==================== 18 EXPRESSIVE MII EYE STYLES ==================== */

function drawSingleEye(
  ctx: CanvasRenderingContext2D,
  style: EyeStyleId,
  eyeColor: string,
  lookX: number,
  lookY: number,
  blinkAmount: number,
  isLeftViewerSide: boolean
): void {
  // Smooth closed blink arc (for styles with open eyes)
  if (blinkAmount > 0.72) {
    ctx.strokeStyle = '#171C26';
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 0.5);
    ctx.quadraticCurveTo(0, 3.2, 6, 0.5);
    ctx.stroke();
    return;
  }

  // Wink sassy closes viewer-right eye permanently into a cute wink!
  if (style === 'wink_sassy' && !isLeftViewerSide) {
    ctx.strokeStyle = '#171C26';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6.2, 0.5);
    ctx.quadraticCurveTo(0, -3.5, 6.2, 1.2);
    ctx.stroke();
    // Little cheek wink lash
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(5.2, 0.5);
    ctx.lineTo(7.8, -1.2);
    ctx.stroke();
    return;
  }

  const gx = Math.max(-2.2, Math.min(2.2, lookX * 2.1));
  const gy = Math.max(-1.6, Math.min(1.6, lookY * 1.5));
  const openScaleY = Math.max(0.15, 1 - blinkAmount * 0.9);

  ctx.save();
  ctx.scale(1, openScaleY);

  switch (style) {
    case 'classic': {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.4, 5.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(gx * 0.7, gy * 0.7, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(gx * 0.8, gy * 0.8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(gx * 0.5 - 1.3, gy * 0.5 - 1.6, 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0.5, 5.5, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      break;
    }

    case 'round_big': {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(0, 0, 6.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(gx * 0.8, gy * 0.8, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(gx * 0.9, gy * 0.9, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(gx * 0.5 - 1.6, gy * 0.5 - 1.8, 1.7, 0, Math.PI * 2);
      ctx.arc(gx * 0.5 + 1.5, gy * 0.5 + 1.4, 0.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'almond': {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-6.8, 0.4);
      ctx.quadraticCurveTo(0, -5.2, 6.8, 0);
      ctx.quadraticCurveTo(0, 4.6, -6.8, 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(gx * 0.8, gy * 0.7, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(gx * 0.9, gy * 0.8, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(gx * 0.5 - 1.2, gy * 0.5 - 1.2, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6.8, 0.4);
      ctx.quadraticCurveTo(0, -5.2, 6.8, 0);
      ctx.stroke();
      break;
    }

    case 'happy_arc': {
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, 1.8);
      ctx.quadraticCurveTo(0, -4.6, 6, 1.8);
      ctx.stroke();
      break;
    }

    case 'cool_half': {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-6.6, -1.5);
      ctx.lineTo(6.6, -1.5);
      ctx.quadraticCurveTo(6.2, 4.4, 0, 4.4);
      ctx.quadraticCurveTo(-6.2, 4.4, -6.6, -1.5);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(gx * 0.8, 0.6 + gy * 0.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(gx * 0.9, 0.6 + gy * 0.5, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(gx * 0.5 - 1.2, -0.3, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6.8, -1.5);
      ctx.lineTo(6.8, -1.5);
      ctx.stroke();
      break;
    }

    case 'anime_sparkle': {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.0, 6.6, 0, 0, Math.PI * 2);
      ctx.fill();
      const ig = ctx.createLinearGradient(0, -5, 0, 5);
      ig.addColorStop(0, shadeColor(eyeColor, -35));
      ig.addColorStop(0.55, eyeColor);
      ig.addColorStop(1, shadeColor(eyeColor, 55));
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.ellipse(gx * 0.7, gy * 0.6, 4.5, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(gx * 0.8, gy * 0.7 - 0.3, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(gx * 0.5 - 1.8, gy * 0.5 - 2.2, 1.9, 0, Math.PI * 2);
      ctx.arc(gx * 0.5 + 1.8, gy * 0.5 + 1.8, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0.6, 6.2, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
      break;
    }

    case 'sleepy': {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, 1.2, 5.8, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(gx * 0.7, 1.6 + gy * 0.4, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(gx * 0.8, 1.6 + gy * 0.4, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6.2, 0.3);
      ctx.quadraticCurveTo(0, -1.6, 6.2, 0.3);
      ctx.stroke();
      break;
    }

    case 'determined': {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-6.5, -2.2);
      ctx.lineTo(6.5, 0.4);
      ctx.quadraticCurveTo(5.5, 4.4, 0, 4.4);
      ctx.quadraticCurveTo(-5.8, 4.2, -6.5, -2.2);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(gx * 0.7, 0.8 + gy * 0.5, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(gx * 0.8, 0.8 + gy * 0.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(gx * 0.5 - 1.1, -0.3, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6.8, -2.2);
      ctx.lineTo(6.8, 0.4);
      ctx.stroke();
      break;
    }

    case 'cat_eye': {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-6.8, 1.5);
      ctx.quadraticCurveTo(-1, -4.6, 7.2, -2.2);
      ctx.quadraticCurveTo(2, 4.6, -6.8, 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(gx * 0.8, gy * 0.6, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(gx * 0.9, gy * 0.6, 1.5, 3.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(gx * 0.5 - 1.2, -1.2, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6.8, 1.5);
      ctx.quadraticCurveTo(-1, -4.8, 8.2, -3.2);
      ctx.stroke();
      break;
    }

    case 'lashes_soft':
    case 'lashes_bold': {
      const bold = style === 'lashes_bold';
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, 0.2, 5.8, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(gx * 0.7, gy * 0.7, 3.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(gx * 0.8, gy * 0.8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(gx * 0.5 - 1.5, gy * 0.5 - 1.6, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = bold ? 2.8 : 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0.8, 5.8, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
      // Winged outer eyelashes
      ctx.lineWidth = bold ? 2.1 : 1.5;
      ctx.beginPath();
      ctx.moveTo(4.6, -2.4);
      ctx.lineTo(bold ? 8.6 : 7.4, bold ? -4.8 : -3.8);
      ctx.moveTo(5.6, -0.4);
      ctx.lineTo(bold ? 9.0 : 7.8, bold ? -1.8 : -1.2);
      if (bold) {
        ctx.moveTo(2.4, -4.6);
        ctx.lineTo(4.5, -7.2);
      }
      ctx.stroke();
      break;
    }

    case 'wide_eyed': {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(gx * 1.1, gy * 1.0, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(gx * 1.1, gy * 1.0, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(gx * 1.0 - 0.8, gy * 0.9 - 0.9, 0.9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'narrow': {
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, -6.4, -2.0, 12.8, 4.2, 2.0);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(gx * 0.9, gy * 0.4, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(gx * 0.9, gy * 0.4, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 2.0;
      roundRect(ctx, -6.4, -2.0, 12.8, 4.2, 2.0);
      ctx.stroke();
      break;
    }

    case 'sharp': {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-7, -1);
      ctx.lineTo(0, -4.4);
      ctx.lineTo(7, -2);
      ctx.lineTo(5, 3.2);
      ctx.lineTo(-4.8, 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(gx * 0.8, gy * 0.5, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(gx * 0.9, gy * 0.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(gx * 0.5 - 1.1, -1.1, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-7, -1);
      ctx.lineTo(0, -4.4);
      ctx.lineTo(7, -2);
      ctx.stroke();
      break;
    }

    case 'dot_minimal': {
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.ellipse(gx * 0.6, gy * 0.6, 3.0, 3.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(gx * 0.5 - 0.9, gy * 0.5 - 1.2, 1.0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'starry': {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(gx * 0.7, gy * 0.7, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      drawStarShape(ctx, gx * 0.7, gy * 0.7, 5, 3.2, 1.4);
      ctx.fill();
      break;
    }

    case 'fierce': {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-6.8, -3.5);
      ctx.lineTo(6.6, 0);
      ctx.lineTo(5.2, 4.2);
      ctx.lineTo(-5.2, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(gx * 0.8, 0.5 + gy * 0.5, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(gx * 0.9, 0.5 + gy * 0.5, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-7, -3.5);
      ctx.lineTo(6.8, 0);
      ctx.stroke();
      break;
    }

    case 'wink_sassy':
    default: {
      // Left eye of wink_sassy is bright & sparkling
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.6, 5.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(gx * 0.7, gy * 0.7, 3.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(gx * 0.8, gy * 0.8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(gx * 0.5 - 1.4, gy * 0.5 - 1.6, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#171C26';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0.6, 5.6, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

function drawEyes(
  ctx: CanvasRenderingContext2D,
  face: MiiFaceConfig,
  lookX: number,
  lookY: number,
  blinkAmount: number
): void {
  const baseY = -2.5 + face.eyeY;
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(side * face.eyeSpacing, baseY);
    if (side === -1) ctx.scale(-1, 1);
    ctx.rotate(face.eyeRotation);
    ctx.scale(face.eyeSize, face.eyeSize);
    drawSingleEye(
      ctx,
      face.eyeStyle,
      face.eyeColor,
      side === -1 ? -lookX : lookX,
      lookY,
      blinkAmount,
      side === -1
    );
    ctx.restore();
  }
}

/* ==================== 12 MII NOSE STYLES ==================== */

function drawNose(
  ctx: CanvasRenderingContext2D,
  style: NoseStyleId,
  skinTone: string,
  noseY: number,
  noseSize: number
): void {
  ctx.save();
  ctx.translate(0, 6 + noseY);
  ctx.scale(noseSize, noseSize);
  const strokeCol = shadeColor(skinTone, -72);
  const fillCol = shadeColor(skinTone, -18);
  ctx.strokeStyle = strokeCol;
  ctx.fillStyle = fillCol;
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (style) {
    case 'button':
      ctx.beginPath();
      ctx.arc(0, 1.5, 3.2, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.arc(-0.8, 0.2, 1.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'triangle':
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(4.2, 3.2);
      ctx.lineTo(-4.2, 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'rounded':
      ctx.beginPath();
      ctx.moveTo(-2.6, -4.5);
      ctx.quadraticCurveTo(-5.5, 3.5, 0, 4.2);
      ctx.quadraticCurveTo(5.5, 3.5, 2.6, -4.5);
      ctx.fill();
      ctx.stroke();
      break;
    case 'wide':
      ctx.beginPath();
      ctx.moveTo(-2.5, -4);
      ctx.quadraticCurveTo(-7.2, 3, -4.2, 4);
      ctx.quadraticCurveTo(0, 5.2, 4.2, 4);
      ctx.quadraticCurveTo(7.2, 3, 2.5, -4);
      ctx.fill();
      ctx.stroke();
      break;
    case 'long':
      ctx.beginPath();
      ctx.moveTo(-1.2, -7.5);
      ctx.lineTo(-2.8, 4.5);
      ctx.quadraticCurveTo(0, 6.4, 2.8, 4.5);
      ctx.lineTo(1.2, -7.5);
      ctx.fill();
      ctx.stroke();
      break;
    case 'pointed':
      ctx.beginPath();
      ctx.moveTo(0, -6.5);
      ctx.lineTo(3.4, 3.6);
      ctx.lineTo(0, 4.8);
      ctx.lineTo(-3.4, 3.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'snub':
      ctx.beginPath();
      ctx.moveTo(-3.5, 1.8);
      ctx.quadraticCurveTo(0, -2.4, 3.5, 1.8);
      ctx.quadraticCurveTo(0, 3.5, -3.5, 1.8);
      ctx.fill();
      ctx.stroke();
      break;
    case 'hook':
      ctx.beginPath();
      ctx.moveTo(-1.5, -6.5);
      ctx.quadraticCurveTo(4.8, -1, 3.6, 4.2);
      ctx.quadraticCurveTo(0, 5.8, -3.2, 3.2);
      ctx.stroke();
      break;
    case 'flat':
      ctx.beginPath();
      ctx.moveTo(-4.8, 2.2);
      ctx.quadraticCurveTo(0, 4.4, 4.8, 2.2);
      ctx.stroke();
      break;
    case 'dot':
      ctx.fillStyle = strokeCol;
      ctx.beginPath();
      ctx.arc(0, 1.2, 1.7, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'twin_nostril':
      ctx.fillStyle = strokeCol;
      ctx.beginPath();
      ctx.ellipse(-2.6, 2.2, 1.4, 1.0, -0.3, 0, Math.PI * 2);
      ctx.ellipse(2.6, 2.2, 1.4, 1.0, 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'sculpted':
      ctx.beginPath();
      ctx.moveTo(-1.4, -5.5);
      ctx.lineTo(-2.2, 1.8);
      ctx.quadraticCurveTo(0, 4.2, 2.8, 2.2);
      ctx.stroke();
      ctx.fillStyle = strokeCol;
      ctx.beginPath();
      ctx.arc(-2.4, 2.5, 0.9, 0, Math.PI * 2);
      ctx.arc(2.4, 2.5, 0.9, 0, Math.PI * 2);
      ctx.fill();
      break;
  }
  ctx.restore();
}

/* ==================== 16 MII MOUTH STYLES ==================== */

function drawMouth(
  ctx: CanvasRenderingContext2D,
  face: MiiFaceConfig,
  opts: {
    mood?: MoodState;
    isEating?: boolean;
    chewPhase?: number;
    isSleeping?: boolean;
  }
): void {
  ctx.save();
  ctx.translate(0, 18.5 + face.mouthY);
  ctx.scale(face.mouthSize, face.mouthSize);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Live animation overrides for eating / picked up / sleeping
  if (opts.isEating) {
    const open = 2.5 + Math.abs(Math.sin((opts.chewPhase ?? 0) * 12)) * 5.2;
    ctx.fillStyle = '#7F1D1D';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0.5, 6.2, open, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (opts.mood === 'picked_up') {
    ctx.fillStyle = '#7F1D1D';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 1, 4.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (opts.isSleeping) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 1, 3.2, 2.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const lip = face.mouthColor;
  const darkInk = '#1E293B';

  switch (face.mouthStyle) {
    case 'smile':
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-9, -1);
      ctx.quadraticCurveTo(0, 6.2, 9, -1);
      ctx.stroke();
      break;

    case 'big_grin':
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-10.5, -2);
      ctx.quadraticCurveTo(0, -0.5, 10.5, -2);
      ctx.quadraticCurveTo(9, 7.2, 0, 7.2);
      ctx.quadraticCurveTo(-9, 7.2, -10.5, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'open_laugh':
      ctx.fillStyle = '#991B1B';
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-10, -2.5);
      ctx.quadraticCurveTo(0, -1, 10, -2.5);
      ctx.quadraticCurveTo(9, 8.2, 0, 8.2);
      ctx.quadraticCurveTo(-9, 8.2, -10, -2.5);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-10, -3, 20, 3.2);
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.ellipse(0, 7.2, 6, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.stroke();
      break;

    case 'smirk':
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-8, 1.6);
      ctx.quadraticCurveTo(2, 2.8, 9.5, -2.4);
      ctx.stroke();
      break;

    case 'neutral':
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-8.2, 0.5);
      ctx.lineTo(8.2, 0.5);
      ctx.stroke();
      break;

    case 'cat_cute':
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-8.5, -0.5);
      ctx.quadraticCurveTo(-4.2, 4.8, 0, 0.2);
      ctx.quadraticCurveTo(4.2, 4.8, 8.5, -0.5);
      ctx.stroke();
      break;

    case 'pout':
      ctx.fillStyle = lip;
      ctx.strokeStyle = shadeColor(lip, -45);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 1, 6.2, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5.5, 1.2);
      ctx.quadraticCurveTo(0, -0.5, 5.5, 1.2);
      ctx.stroke();
      break;

    case 'surprised':
      ctx.fillStyle = '#7F1D1D';
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 1.2, 4.2, 5.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;

    case 'lipstick_full':
      ctx.fillStyle = lip;
      ctx.strokeStyle = shadeColor(lip, -40);
      ctx.lineWidth = 1.1;
      // Upper bow lip
      ctx.beginPath();
      ctx.moveTo(-9.5, 0.4);
      ctx.quadraticCurveTo(-4.2, -4.6, 0, -2.0);
      ctx.quadraticCurveTo(4.2, -4.6, 9.5, 0.4);
      ctx.quadraticCurveTo(0, 1.8, -9.5, 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Lower full lip
      ctx.beginPath();
      ctx.moveTo(-8.5, 0.6);
      ctx.quadraticCurveTo(0, 6.8, 8.5, 0.6);
      ctx.quadraticCurveTo(0, 1.6, -8.5, 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gloss highlight
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-2, 2.8, 2.4, 0.9, -0.1, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'lipstick_thin':
      ctx.fillStyle = lip;
      ctx.beginPath();
      ctx.moveTo(-8.5, 0);
      ctx.quadraticCurveTo(-3.5, -2.8, 0, -1.2);
      ctx.quadraticCurveTo(3.5, -2.8, 8.5, 0);
      ctx.quadraticCurveTo(0, 4.2, -8.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = shadeColor(lip, -48);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-8, 0.2);
      ctx.quadraticCurveTo(0, 1.8, 8, 0.2);
      ctx.stroke();
      break;

    case 'bucktooth':
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-8.5, -0.5);
      ctx.quadraticCurveTo(0, 3.8, 8.5, -0.5);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 1.3;
      roundRect(ctx, -3.2, 1.2, 3.1, 3.8, 0.8);
      ctx.fill();
      ctx.stroke();
      roundRect(ctx, 0.1, 1.2, 3.1, 3.8, 0.8);
      ctx.fill();
      ctx.stroke();
      break;

    case 'whistle':
      ctx.fillStyle = lip;
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 1.2, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;

    case 'tongue_out':
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-9, -0.8);
      ctx.quadraticCurveTo(0, 4.2, 9, -0.8);
      ctx.stroke();
      ctx.fillStyle = '#F472B6';
      ctx.strokeStyle = '#9D174D';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-2.5, 1.6);
      ctx.quadraticCurveTo(2.5, 9.2, 6.2, 4.8);
      ctx.quadraticCurveTo(7.2, 1.8, 4.2, 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'confident':
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-8.5, 0);
      ctx.lineTo(6.5, 0);
      ctx.quadraticCurveTo(9, 0, 9.8, -1.8);
      ctx.stroke();
      break;

    case 'grumpy':
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-8.5, 3.2);
      ctx.quadraticCurveTo(0, -2.5, 8.5, 3.2);
      ctx.stroke();
      break;

    case 'gentle':
    default:
      ctx.fillStyle = lip;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.ellipse(0, 1.4, 7.2, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-7.8, 0.4);
      ctx.quadraticCurveTo(0, 4.4, 7.8, 0.4);
      ctx.stroke();
      break;
  }

  ctx.restore();
}

/* ==================== FULL MII FACE COMPOSITOR ==================== */

export function drawMiiFaceFeatures(
  ctx: CanvasRenderingContext2D,
  profile: MiiProfile,
  opts: {
    rx: number;
    ry: number;
    lookX: number;
    lookY: number;
    blinkAmount: number;
    mood?: MoodState;
    isEating?: boolean;
    chewPhase?: number;
    isSleeping?: boolean;
    energy?: number;
    happiness?: number;
    hunger?: number;
    hygiene?: number;
  }
): void {
  const face = profile.miiFace;
  const energy = opts.energy ?? 100;
  const happiness = opts.happiness ?? 100;
  const hunger = opts.hunger ?? 100;
  const hygiene = opts.hygiene ?? 100;

  drawFaceDetail(
    ctx,
    face.faceDetail,
    profile.skinTone,
    face.eyeY,
    face.eyeSpacing,
    face.mouthY
  );

  // Dynamic tired under-eye bags (Augenringe!) when energy drops below 45
  if (!opts.isSleeping && (energy < 45 || opts.mood === 'sleepy')) {
    const fatigue =
      opts.mood === 'sleepy'
        ? Math.max(0.55, (45 - energy) / 45)
        : Math.max(0, Math.min(1, (45 - energy) / 38));
    ctx.save();
    for (const side of [-1, 1]) {
      const cx = side * face.eyeSpacing;
      const cy = face.eyeY + 5.2 * face.eyeSize;
      const bagGrad = ctx.createRadialGradient(
        cx,
        cy,
        0.5,
        cx,
        cy,
        6.8 * face.eyeSize
      );
      bagGrad.addColorStop(0, `rgba(68, 56, 102, ${(0.42 * fatigue).toFixed(3)})`);
      bagGrad.addColorStop(0.6, `rgba(74, 62, 106, ${(0.24 * fatigue).toFixed(3)})`);
      bagGrad.addColorStop(1, 'rgba(74, 62, 106, 0)');
      ctx.fillStyle = bagGrad;
      ctx.beginPath();
      ctx.ellipse(
        cx,
        cy,
        6.8 * face.eyeSize,
        3.4 * face.eyeSize,
        side * -0.1,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Subtle dark crease line beneath eye bag when very tired
      if (fatigue > 0.35) {
        ctx.strokeStyle = `rgba(58, 46, 86, ${(0.48 * fatigue).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(
          cx,
          face.eyeY + 2.2 * face.eyeSize,
          5.6 * face.eyeSize,
          0.22 * Math.PI,
          0.78 * Math.PI
        );
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawBeard(ctx, face.beardStyle, face.facialHairColor, opts.rx, opts.ry, face.mouthY);
  drawMouth(ctx, face, opts);

  // Subtle hungry drool shimmer at mouth corner when very hungry
  if (!opts.isSleeping && !opts.isEating && hunger < 32) {
    const droolAmt = Math.min(1, (32 - hunger) / 24);
    ctx.save();
    ctx.fillStyle = `rgba(186, 230, 253, ${(0.72 * droolAmt).toFixed(3)})`;
    ctx.strokeStyle = `rgba(56, 189, 248, ${(0.6 * droolAmt).toFixed(3)})`;
    ctx.lineWidth = 0.8;
    const dx = 7.2 * face.mouthSize;
    const dy = 19.5 + face.mouthY;
    ctx.beginPath();
    ctx.moveTo(dx, dy);
    ctx.quadraticCurveTo(dx + 2.2, dy + 4.5 * droolAmt, dx, dy + 6.5 * droolAmt);
    ctx.quadraticCurveTo(dx - 2.2, dy + 4.5 * droolAmt, dx, dy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawMustache(
    ctx,
    face.mustacheStyle,
    face.facialHairColor,
    face.mustacheY,
    face.mustacheSize
  );
  drawNose(ctx, face.noseStyle, profile.skinTone, face.noseY, face.noseSize);
  drawEyes(ctx, face, opts.lookX, opts.lookY, opts.blinkAmount);

  // Heavy drooping eyelids when tired (energy < 42) or bored (happiness < 40)
  if (!opts.isSleeping && !opts.isEating && (energy < 42 || happiness < 40)) {
    const tiredLid = energy < 42 ? Math.min(1, (42 - energy) / 36) : 0;
    const boredLid = happiness < 40 ? Math.min(1, (40 - happiness) / 36) * 0.72 : 0;
    const lidStrength = Math.max(tiredLid, boredLid);
    if (lidStrength > 0.08 && opts.blinkAmount < 0.75) {
      ctx.save();
      const lidColor = shadeColor(profile.skinTone, -8);
      const lidEdge = shadeColor(profile.skinTone, -42);
      for (const side of [-1, 1]) {
        const cx = side * face.eyeSpacing;
        const cy = face.eyeY;
        const w = 8.4 * face.eyeSize;
        const dropH = (2.8 + lidStrength * 3.8) * face.eyeSize;
        ctx.fillStyle = lidColor;
        ctx.beginPath();
        ctx.rect(cx - w, cy - 7.5 * face.eyeSize, w * 2, dropH + 2.5);
        ctx.fill();
        ctx.strokeStyle = lidEdge;
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.88, cy - 5 * face.eyeSize + dropH);
        ctx.quadraticCurveTo(
          cx,
          cy - 4.4 * face.eyeSize + dropH + (tiredLid > boredLid ? 1.2 : 0),
          cx + w * 0.88,
          cy - 5 * face.eyeSize + dropH
        );
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawEyebrows(ctx, face);

  // Progressive dirt smudges on face when hygiene drops below 58
  if (hygiene < 58) {
    const dirtLevel = Math.min(1, (58 - hygiene) / 48);
    ctx.save();
    const spots: [number, number, number, number, number, number][] = [
      [15, 11, 5.8, 3.6, 0.3, 0.1],
      [-16, 13, 5.0, 3.2, -0.25, 0.28],
      [-9, -15, 5.4, 2.8, 0.15, 0.45],
      [6, 3, 4.2, 2.6, -0.2, 0.62],
      [13, -12, 4.8, 2.8, 0.4, 0.76],
    ];
    for (const [sx, sy, rx, ry, rot, minLvl] of spots) {
      if (dirtLevel >= minLvl) {
        const a = Math.min(0.56, (dirtLevel - minLvl + 0.25) * 0.65);
        const dg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, rx);
        dg.addColorStop(0, `rgba(92, 62, 34, ${a.toFixed(3)})`);
        dg.addColorStop(0.7, `rgba(110, 78, 44, ${(a * 0.55).toFixed(3)})`);
        dg.addColorStop(1, 'rgba(110, 78, 44, 0)');
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  if (face.moleEnabled) {
    ctx.fillStyle = '#3B251B';
    ctx.beginPath();
    ctx.arc(face.moleX, face.moleY, face.moleSize, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ==================== 18 HAIR STYLES (BACK + FRONT) ==================== */

export function drawMiiBackHair(
  ctx: CanvasRenderingContext2D,
  style: HairStyleId,
  color: string,
  rx: number,
  ry: number,
  facing: 1 | -1,
  flip = false
): void {
  if (!style || style === 'none') return;
  ctx.save();
  if (flip) ctx.scale(-1, 1);

  const g = ctx.createLinearGradient(-rx, -ry, rx, ry + 20);
  g.addColorStop(0, shadeColor(color, 18));
  g.addColorStop(0.55, color);
  g.addColorStop(1, shadeColor(color, -32));
  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.lineWidth = 1.6;

  if (style === 'ponytail') {
    const dir = flip ? -facing : facing;
    ctx.beginPath();
    ctx.ellipse(-dir * (rx + 5), -2, 13, 24, dir * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Hair tie
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(-dir * (rx - 1), -12, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'twin_pigtails') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * (rx + 7), 4, 11.5, 24, s * -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(s * (rx + 1), -10, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = g;
    }
  } else if (style === 'bob') {
    ctx.beginPath();
    ctx.moveTo(-rx - 5, -10);
    ctx.quadraticCurveTo(-rx - 9, 22, -rx + 4, 32);
    ctx.lineTo(rx - 4, 32);
    ctx.quadraticCurveTo(rx + 9, 22, rx + 5, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'long_straight') {
    ctx.beginPath();
    ctx.moveTo(-rx - 5, -14);
    ctx.quadraticCurveTo(-rx - 8, 24, -rx - 4, 54);
    ctx.quadraticCurveTo(0, 58, rx + 4, 54);
    ctx.quadraticCurveTo(rx + 8, 24, rx + 5, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'wavy_shoulder') {
    ctx.beginPath();
    ctx.moveTo(-rx - 5, -10);
    ctx.bezierCurveTo(-rx - 12, 8, -rx - 4, 24, -rx - 10, 42);
    ctx.quadraticCurveTo(0, 48, rx + 10, 42);
    ctx.bezierCurveTo(rx + 4, 24, rx + 12, 8, rx + 5, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'afro') {
    ctx.beginPath();
    ctx.arc(0, -10, rx + 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (style === 'top_bun') {
    ctx.beginPath();
    ctx.arc(0, -ry - 10, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawMiiFrontHair(
  ctx: CanvasRenderingContext2D,
  style: HairStyleId,
  color: string,
  rx: number,
  ry: number,
  facing: 1 | -1,
  flip = false
): void {
  if (!style || style === 'none') return;
  ctx.save();
  if (flip) ctx.scale(-1, 1);

  const g = ctx.createRadialGradient(-rx * 0.3, -ry * 0.85, 4, 0, -ry * 0.35, rx * 1.45);
  g.addColorStop(0, shadeColor(color, 34));
  g.addColorStop(0.55, color);
  g.addColorStop(1, shadeColor(color, -34));
  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.lineWidth = 1.5;

  switch (style) {
    case 'short': {
      ctx.beginPath();
      ctx.moveTo(-rx + 1, -10);
      ctx.quadraticCurveTo(-rx - 3, -ry - 4, -8, -ry - 6);
      ctx.lineTo(0, -ry - 12);
      ctx.lineTo(10, -ry - 5);
      ctx.quadraticCurveTo(rx + 3, -ry - 3, rx - 1, -10);
      ctx.quadraticCurveTo(18, -25, 4, -21);
      ctx.quadraticCurveTo(-12, -27, -rx + 1, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'parted': {
      const d = facing;
      ctx.beginPath();
      ctx.arc(0, -11, rx + 1.5, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(14 * d, -25, -6 * d, -17);
      ctx.quadraticCurveTo(-22 * d, -25, -rx - 1, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'spiky': {
      ctx.beginPath();
      ctx.moveTo(-rx, -10);
      ctx.lineTo(-rx - 5, -ry * 0.72);
      ctx.lineTo(-18, -ry * 0.88);
      ctx.lineTo(-14, -ry - 14);
      ctx.lineTo(-4, -ry - 5);
      ctx.lineTo(2, -ry - 18);
      ctx.lineTo(11, -ry - 6);
      ctx.lineTo(21, -ry - 12);
      ctx.lineTo(rx + 4, -ry * 0.65);
      ctx.lineTo(rx, -10);
      ctx.quadraticCurveTo(15, -24, 0, -21);
      ctx.quadraticCurveTo(-15, -24, -rx, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'curtain_bangs': {
      ctx.beginPath();
      ctx.arc(0, -10, rx + 2.5, Math.PI * 1.0, Math.PI * 2.0);
      ctx.quadraticCurveTo(rx + 3, 2, rx - 3, 4);
      ctx.quadraticCurveTo(14, -14, 0, -23);
      ctx.quadraticCurveTo(-14, -14, -rx + 3, 4);
      ctx.quadraticCurveTo(-rx - 3, 2, -rx - 2.5, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'side_swept': {
      ctx.beginPath();
      ctx.arc(0, -10, rx + 2, Math.PI * 1.0, Math.PI * 2.0);
      ctx.quadraticCurveTo(rx + 2, 2, rx - 4, 2);
      ctx.quadraticCurveTo(12, -14, -14, -10);
      ctx.quadraticCurveTo(-28, -14, -rx - 2, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'undercut': {
      // Shaved darker sides
      ctx.fillStyle = shadeColor(color, -26);
      ctx.beginPath();
      ctx.rect(-rx + 1, -18, 6, 16);
      ctx.rect(rx - 7, -18, 6, 16);
      ctx.fill();
      // Voluminous swept top
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-rx + 4, -18);
      ctx.bezierCurveTo(-rx, -ry - 12, 6, -ry - 18, rx - 2, -ry * 0.68);
      ctx.quadraticCurveTo(rx - 4, -18, rx - 6, -17);
      ctx.quadraticCurveTo(8, -26, -rx + 4, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'buzz': {
      ctx.beginPath();
      ctx.arc(0, -10, rx + 0.5, Math.PI * 1.05, Math.PI * 1.95);
      ctx.quadraticCurveTo(16, -24, 0, -23);
      ctx.quadraticCurveTo(-16, -24, -rx, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'pompadour': {
      ctx.beginPath();
      ctx.moveTo(-rx + 2, -14);
      ctx.bezierCurveTo(-rx - 4, -ry - 22, rx + 8, -ry - 24, rx + 4, -ry * 0.55);
      ctx.quadraticCurveTo(rx + 1, -14, rx - 3, -14);
      ctx.quadraticCurveTo(10, -24, -rx + 2, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'bob':
    case 'long_straight':
    case 'wavy_shoulder':
    case 'ponytail':
    case 'twin_pigtails':
    case 'top_bun': {
      ctx.beginPath();
      ctx.arc(0, -10, rx + 2.5, Math.PI * 1.0, Math.PI * 2.0);
      ctx.quadraticCurveTo(16, -23, 0, -22);
      ctx.quadraticCurveTo(-16, -23, -rx - 2.5, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Side framing strands for long/bob/wavy
      if (style === 'bob' || style === 'long_straight' || style === 'wavy_shoulder') {
        ctx.beginPath();
        ctx.moveTo(-rx - 2, -12);
        ctx.quadraticCurveTo(-rx - 5, 4, -rx + 4, 14);
        ctx.quadraticCurveTo(-rx + 2, 0, -rx + 5, -14);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(rx + 2, -12);
        ctx.quadraticCurveTo(rx + 5, 4, rx - 4, 14);
        ctx.quadraticCurveTo(rx - 2, 0, rx - 5, -14);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'curly': {
      const puffs = [
        [-28, -22, 12],
        [-16, -34, 14],
        [0, -39, 15],
        [16, -34, 14],
        [28, -22, 12],
        [-22, -26, 10],
        [22, -26, 10],
      ];
      for (const [px, py, pr] of puffs) {
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'afro': {
      ctx.beginPath();
      ctx.arc(0, -12, rx + 8, Math.PI * 1.06, Math.PI * 1.94);
      ctx.quadraticCurveTo(18, -25, 0, -24);
      ctx.quadraticCurveTo(-18, -25, -(rx + 7), -12);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'mohawk': {
      ctx.beginPath();
      ctx.moveTo(-10, -ry + 8);
      ctx.lineTo(-14, -ry - 18);
      ctx.lineTo(-3, -ry - 12);
      ctx.lineTo(0, -ry - 24);
      ctx.lineTo(6, -ry - 12);
      ctx.lineTo(14, -ry - 18);
      ctx.lineTo(10, -ry + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  // Glossy Mii hair highlight arc
  if (style !== 'buzz' && style !== 'afro') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -12, rx * 0.72, Math.PI * 1.18, Math.PI * 1.52);
    ctx.stroke();
  }

  ctx.restore();
}

/* ==================== 10 EARRINGS & PIERCINGS ==================== */

export function drawMiiEarrings(
  ctx: CanvasRenderingContext2D,
  style: EarringStyleId,
  color: string,
  earX: number,
  earY: number,
  face: MiiFaceConfig
): void {
  if (!style || style === 'none') return;
  ctx.save();
  const shine = shadeColor(color, 55);
  const dark = shadeColor(color, -45);

  if (style === 'nose_ring') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(4.2, 8.2 + face.noseY, 2.5, -0.3, Math.PI * 1.5);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (style === 'brow_piercing') {
    const bx = face.eyebrowSpacing + 5.5;
    const by = -12.5 + face.eyebrowY;
    ctx.fillStyle = color;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(bx, by - 2.6, 1.8, 0, Math.PI * 2);
    ctx.arc(bx + 0.8, by + 2.6, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  const sides: (-1 | 1)[] = style === 'stud_single' ? [-1] : [-1, 1];
  for (const s of sides) {
    const x = s * (earX + 2.2);
    const y = earY + 7.2;

    if (style === 'studs_both' || style === 'stud_single') {
      const g = ctx.createRadialGradient(x - 0.8, y - 0.8, 0.5, x, y, 3.2);
      g.addColorStop(0, shine);
      g.addColorStop(0.65, color);
      g.addColorStop(1, dark);
      ctx.fillStyle = g;
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (style === 'hoops_small' || style === 'hoops_large') {
      const r = style === 'hoops_large' ? 7.2 : 4.2;
      ctx.strokeStyle = color;
      ctx.lineWidth = style === 'hoops_large' ? 2.2 : 1.9;
      ctx.beginPath();
      ctx.arc(x, y + r * 0.72, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = shine;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(x, y + r * 0.72, r, Math.PI * 1.1, Math.PI * 1.65);
      ctx.stroke();
    } else if (style === 'pearl_drop') {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 6.5);
      ctx.stroke();
      const pg = ctx.createRadialGradient(x - 1, y + 7.5, 0.6, x, y + 8.5, 4);
      pg.addColorStop(0, '#FFFFFF');
      pg.addColorStop(0.65, color);
      pg.addColorStop(1, dark);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(x, y + 8.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'cross_drop') {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 12);
      ctx.moveTo(x - 3.6, y + 5.2);
      ctx.lineTo(x + 3.6, y + 5.2);
      ctx.stroke();
    } else if (style === 'star_studs') {
      ctx.fillStyle = color;
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.9;
      drawStarShape(ctx, x, y + 1, 5, 4.4, 2.0);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

/* ==================== 9 NECKLACES & CHAINS ==================== */

export function drawMiiNecklace(
  ctx: CanvasRenderingContext2D,
  style: NecklaceStyleId,
  color: string,
  neckY: number,
  bodyW: number
): void {
  if (!style || style === 'none') return;
  ctx.save();
  const w = 12 * Math.min(1.18, bodyW);
  const shine = shadeColor(color, 55);
  const dark = shadeColor(color, -45);

  if (style === 'scarf') {
    ctx.fillStyle = color;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.3;
    roundRect(ctx, -w - 2, neckY - 3, (w + 2) * 2, 10, 5);
    ctx.fill();
    ctx.stroke();
    // Hanging scarf tail
    roundRect(ctx, 3, neckY + 4, 8, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = shine;
    ctx.fillRect(3, neckY + 15, 8, 2.5);
    ctx.restore();
    return;
  }

  if (style === 'choker') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w * 0.72, neckY - 2);
    ctx.quadraticCurveTo(0, neckY + 1.5, w * 0.72, neckY - 2);
    ctx.stroke();
    ctx.fillStyle = shine;
    ctx.beginPath();
    ctx.arc(0, neckY, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (style === 'pearls') {
    const count = 9;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const px = -w * 0.95 + t * w * 1.9;
      const py = neckY + 1 + Math.sin(t * Math.PI) * 8;
      const pg = ctx.createRadialGradient(px - 0.8, py - 0.8, 0.4, px, py, 2.6);
      pg.addColorStop(0, '#FFFFFF');
      pg.addColorStop(0.7, color);
      pg.addColorStop(1, dark);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, py, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Chain curve (thin, cuban, or pendant base)
  ctx.strokeStyle = dark;
  ctx.lineWidth = style === 'chain_cuban' ? 4.8 : 2.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.92, neckY);
  ctx.quadraticCurveTo(0, neckY + (style === 'chain_cuban' ? 14 : 12), w * 0.92, neckY);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = style === 'chain_cuban' ? 3.4 : 1.6;
  ctx.beginPath();
  ctx.moveTo(-w * 0.92, neckY);
  ctx.quadraticCurveTo(0, neckY + (style === 'chain_cuban' ? 14 : 12), w * 0.92, neckY);
  ctx.stroke();

  if (style === 'chain_cuban') {
    ctx.strokeStyle = shine;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2.5, 2.5]);
    ctx.beginPath();
    ctx.moveTo(-w * 0.86, neckY);
    ctx.quadraticCurveTo(0, neckY + 13.5, w * 0.86, neckY);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (style === 'pendant_heart') {
    ctx.fillStyle = color;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1;
    drawHeartShape(ctx, 0, neckY + 10.5, 5.2);
    ctx.fill();
    ctx.stroke();
  } else if (style === 'pendant_cross') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, neckY + 6);
    ctx.lineTo(0, neckY + 17);
    ctx.moveTo(-4, neckY + 10);
    ctx.lineTo(4, neckY + 10);
    ctx.stroke();
  } else if (style === 'pendant_star') {
    ctx.fillStyle = color;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1;
    drawStarShape(ctx, 0, neckY + 11, 5, 5.5, 2.5);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/* ==================== 10 GLASSES STYLES ==================== */

export function drawMiiGlasses(
  ctx: CanvasRenderingContext2D,
  style: GlassesId,
  frameColor: string,
  eyeY = -2,
  eyeSpacing = 12.5
): void {
  if (!style || style === 'none') return;
  ctx.save();
  ctx.translate(0, -2.5 + eyeY);
  const sp = Math.max(10.5, Math.min(15.5, eyeSpacing));

  if (style === 'round') {
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(s * sp, 0, 9.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-sp + 9.8, 0);
    ctx.lineTo(sp - 9.8, 0);
    ctx.stroke();
  } else if (style === 'nerd') {
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 2.9;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, -sp - 10.5, -8.5, 21, 16.5, 4);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, sp - 10.5, -8.5, 21, 16.5, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = frameColor;
    ctx.fillRect(-sp + 10.2, -2, (sp - 10.2) * 2, 3);
  } else if (style === 'aviator') {
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 2.0;
    ctx.fillStyle = 'rgba(20, 35, 55, 0.45)';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * (sp - 9), -6);
      ctx.lineTo(s * (sp + 10), -6);
      ctx.quadraticCurveTo(s * (sp + 12), 7, s * (sp + 2), 9);
      ctx.quadraticCurveTo(s * (sp - 10), 8, s * (sp - 9), -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-sp + 8, -5.5);
    ctx.lineTo(sp - 8, -5.5);
    ctx.moveTo(-sp + 8, -2.5);
    ctx.lineTo(sp - 8, -2.5);
    ctx.stroke();
  } else if (style === 'shades') {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 2.1;
    roundRect(ctx, -sp - 11.5, -7.5, 22, 14.5, 5);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, sp - 10.5, -7.5, 22, 14.5, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = frameColor;
    ctx.fillRect(-sp + 10, -4.5, (sp - 10) * 2, 3);
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-sp - 7, 2);
    ctx.lineTo(-sp, -4);
    ctx.moveTo(sp - 4, 2);
    ctx.lineTo(sp + 3, -4);
    ctx.stroke();
  } else if (style === 'cat_eye') {
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * (sp - 9), -2);
      ctx.quadraticCurveTo(s * (sp + 2), -8, s * (sp + 13), -9);
      ctx.quadraticCurveTo(s * (sp + 10), 7, s * sp, 7.5);
      ctx.quadraticCurveTo(s * (sp - 9), 7, s * (sp - 9), -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-sp + 9, -2);
    ctx.lineTo(sp - 9, -2);
    ctx.stroke();
  } else if (style === 'half_rim') {
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, -sp - 10, -6.5, 20, 13.5, 4);
    ctx.fill();
    roundRect(ctx, sp - 10, -6.5, 20, 13.5, 4);
    ctx.fill();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-sp - 10.5, -5.5);
    ctx.lineTo(-sp + 9.5, -5.5);
    ctx.moveTo(sp - 9.5, -5.5);
    ctx.lineTo(sp + 10.5, -5.5);
    ctx.lineWidth = 1.8;
    ctx.moveTo(-sp + 9.5, -4);
    ctx.lineTo(sp - 9.5, -4);
    ctx.stroke();
  } else if (style === 'star') {
    ctx.strokeStyle = frameColor;
    ctx.fillStyle = `${frameColor}33`;
    ctx.lineWidth = 2.2;
    drawStarShape(ctx, -sp, 0, 5, 11.2, 5.5);
    ctx.fill();
    ctx.stroke();
    drawStarShape(ctx, sp, 0, 5, 11.2, 5.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-sp + 8, 0);
    ctx.lineTo(sp - 8, 0);
    ctx.stroke();
  } else if (style === 'heart') {
    ctx.strokeStyle = frameColor;
    ctx.fillStyle = `${frameColor}33`;
    ctx.lineWidth = 2.2;
    drawHeartShape(ctx, -sp, 0.5, 11);
    ctx.fill();
    ctx.stroke();
    drawHeartShape(ctx, sp, 0.5, 11);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-sp + 8, -1.5);
    ctx.lineTo(sp - 8, -1.5);
    ctx.stroke();
  } else if (style === 'monocle') {
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 2.3;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.arc(sp, 0, 9.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Hanging gold chain
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sp + 9.5, 2);
    ctx.quadraticCurveTo(sp + 14, 16, sp + 9, 28);
    ctx.stroke();
  }
  ctx.restore();
}

/* ==================== 12 HATS & HEADWEAR ==================== */

export function drawMiiHat(
  ctx: CanvasRenderingContext2D,
  hat: HatId,
  color: string,
  rx: number,
  ry: number,
  facing: 1 | -1
): void {
  if (!hat || hat === 'none') return;
  ctx.save();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.48)';
  ctx.lineWidth = 1.7;
  const hi = shadeColor(color, 36);
  const lo = shadeColor(color, -38);

  if (hat === 'cap') {
    ctx.translate(0, -ry + 8);
    const g = ctx.createRadialGradient(-10, -14, 4, 0, 0, rx);
    g.addColorStop(0, hi);
    g.addColorStop(0.6, color);
    g.addColorStop(1, lo);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 3, rx * 0.9, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = lo;
    ctx.beginPath();
    ctx.ellipse(facing * 12, 3, rx * 0.78, 7.5, facing * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(facing * 5, -9, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'beanie') {
    ctx.translate(0, -ry + 10);
    const g = ctx.createRadialGradient(-10, -14, 4, 0, 0, rx);
    g.addColorStop(0, hi);
    g.addColorStop(0.6, color);
    g.addColorStop(1, lo);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 2, rx * 0.92, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hi;
    roundRect(ctx, -rx * 0.96, -3, rx * 1.92, 11, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(0, -rx * 0.9 - 3, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'headphones') {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -2, rx + 4, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    const cupGrad = ctx.createLinearGradient(0, -12, 0, 14);
    cupGrad.addColorStop(0, hi);
    cupGrad.addColorStop(0.5, color);
    cupGrad.addColorStop(1, lo);
    ctx.fillStyle = cupGrad;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.lineWidth = 1.6;
    roundRect(ctx, -rx - 10, -11, 11, 24, 5);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, rx - 1, -11, 11, 24, 5);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'bucket') {
    ctx.translate(0, -ry + 9);
    const g = ctx.createLinearGradient(-rx, -18, rx, 6);
    g.addColorStop(0, hi);
    g.addColorStop(0.6, color);
    g.addColorStop(1, lo);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.78, 0);
    ctx.lineTo(-rx * 0.65, -20);
    ctx.quadraticCurveTo(0, -24, rx * 0.65, -20);
    ctx.lineTo(rx * 0.78, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 2, rx * 1.16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'beret') {
    ctx.translate(0, -ry + 9);
    ctx.rotate(-0.14);
    const g = ctx.createRadialGradient(-8, -10, 4, 0, -4, rx);
    g.addColorStop(0, hi);
    g.addColorStop(0.6, color);
    g.addColorStop(1, lo);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(2, -5, rx * 1.04, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = lo;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(2, -24);
    ctx.stroke();
  } else if (hat === 'cowboy') {
    ctx.translate(0, -ry + 7);
    const g = ctx.createLinearGradient(-rx, -22, rx, 6);
    g.addColorStop(0, hi);
    g.addColorStop(0.6, color);
    g.addColorStop(1, lo);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-rx * 1.32, 0);
    ctx.quadraticCurveTo(0, 10, rx * 1.32, 0);
    ctx.quadraticCurveTo(rx * 1.15, -6, rx * 0.72, -3);
    ctx.lineTo(rx * 0.54, -22);
    ctx.quadraticCurveTo(0, -16, -rx * 0.54, -22);
    ctx.lineTo(-rx * 0.72, -3);
    ctx.quadraticCurveTo(-rx * 1.15, -6, -rx * 1.32, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hat band
    ctx.fillStyle = '#451A03';
    ctx.fillRect(-rx * 0.68, -6, rx * 1.36, 4);
  } else if (hat === 'cat_ears') {
    ctx.translate(0, -ry + 6);
    for (const s of [-1, 1]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(s * 8, 2);
      ctx.lineTo(s * 24, -20);
      ctx.lineTo(s * 28, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F9A8D4';
      ctx.beginPath();
      ctx.moveTo(s * 12, 1);
      ctx.lineTo(s * 22, -13);
      ctx.lineTo(s * 24, 4);
      ctx.closePath();
      ctx.fill();
    }
  } else if (hat === 'halo') {
    ctx.translate(0, -ry - 14);
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 4.5;
    ctx.shadowColor = '#FACC15';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (hat === 'devil_horns') {
    ctx.translate(0, -ry + 7);
    for (const s of [-1, 1]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(s * 10, 4);
      ctx.quadraticCurveTo(s * 24, -6, s * 22, -22);
      ctx.quadraticCurveTo(s * 14, -10, s * 22, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (hat === 'party') {
    ctx.translate(0, -ry + 6);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-18, 4);
    ctx.lineTo(0, -34);
    ctx.lineTo(18, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-11, -10);
    ctx.lineTo(11, -10);
    ctx.moveTo(-6, -21);
    ctx.lineTo(6, -21);
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -35, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'crown') {
    ctx.translate(0, -ry + 5);
    const cg = ctx.createLinearGradient(-20, -18, 20, 4);
    cg.addColorStop(0, '#FEF08A');
    cg.addColorStop(0.5, '#FACC15');
    cg.addColorStop(1, '#CA8A04');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-19, 4);
    ctx.lineTo(-22, -16);
    ctx.lineTo(-9, -6);
    ctx.lineTo(0, -22);
    ctx.lineTo(9, -6);
    ctx.lineTo(22, -16);
    ctx.lineTo(19, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(0, -4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.arc(-11, -2, 2.4, 0, Math.PI * 2);
    ctx.arc(11, -2, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ==================== THUMBNAIL & AVATAR PREVIEW RENDERERS ==================== */

export type MiiPartPreviewCategory =
  | 'headShape'
  | 'faceDetail'
  | 'hair'
  | 'eyebrow'
  | 'eye'
  | 'nose'
  | 'mouth'
  | 'mustache'
  | 'beard'
  | 'earrings'
  | 'necklace'
  | 'glasses'
  | 'hat';

export function drawMiiPartPreview(
  ctx: CanvasRenderingContext2D,
  category: MiiPartPreviewCategory,
  itemId: string,
  profile: MiiProfile,
  w: number,
  h: number
): void {
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);

  if (category === 'headShape') {
    const shape = itemId as HeadShapeId;
    const m = getHeadMetrics(shape);
    ctx.scale(0.46, 0.46);
    traceHeadShapePath(ctx, shape, m.rx, m.ry);
    ctx.fillStyle = profile.skinTone;
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  } else if (category === 'faceDetail') {
    ctx.scale(0.55, 0.55);
    traceHeadShapePath(ctx, 'oval', 32, 36);
    ctx.fillStyle = profile.skinTone;
    ctx.fill();
    ctx.clip();
    drawFaceDetail(ctx, itemId as FaceDetailId, profile.skinTone, -2, 12, 0);
  } else if (category === 'hair') {
    ctx.scale(0.38, 0.38);
    ctx.translate(0, 12);
    drawMiiBackHair(ctx, itemId as HairStyleId, profile.hairColor, 32, 36, 1, profile.miiFace.hairFlip);
    traceHeadShapePath(ctx, 'oval', 32, 36);
    ctx.fillStyle = profile.skinTone;
    ctx.fill();
    drawMiiFrontHair(ctx, itemId as HairStyleId, profile.hairColor, 32, 36, 1, profile.miiFace.hairFlip);
  } else if (category === 'eyebrow') {
    if (itemId === 'none') {
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(10, 10);
      ctx.stroke();
    } else if (itemId === 'unibrow') {
      ctx.scale(0.95, 0.95);
      ctx.fillStyle = profile.miiFace.eyebrowColor;
      ctx.beginPath();
      ctx.moveTo(-18, 2);
      ctx.quadraticCurveTo(-9, -4, 0, -1);
      ctx.quadraticCurveTo(9, -4, 18, 2);
      ctx.quadraticCurveTo(0, 4, -18, 2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.scale(1.6, 1.6);
      drawSingleEyebrow(ctx, itemId as EyebrowStyleId, profile.miiFace.eyebrowColor);
    }
  } else if (category === 'eye') {
    ctx.scale(1.45, 1.45);
    // Slight warm skin chip behind eye so white sclera pops clearly
    ctx.fillStyle = profile.skinTone;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    drawSingleEye(ctx, itemId as EyeStyleId, profile.miiFace.eyeColor, 0, 0, 0, false);
  } else if (category === 'nose') {
    ctx.scale(1.7, 1.7);
    ctx.translate(0, -6);
    ctx.fillStyle = profile.skinTone;
    ctx.beginPath();
    ctx.arc(0, 6, 9, 0, Math.PI * 2);
    ctx.fill();
    drawNose(ctx, itemId as NoseStyleId, profile.skinTone, 0, 1.0);
  } else if (category === 'mouth') {
    ctx.scale(1.35, 1.35);
    ctx.translate(0, -18.5);
    drawMouth(
      ctx,
      { ...profile.miiFace, mouthStyle: itemId as MouthStyleId, mouthY: 0, mouthSize: 1.0 },
      {}
    );
  } else if (category === 'mustache') {
    if (itemId === 'none') {
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(10, 10);
      ctx.stroke();
    } else {
      ctx.scale(1.1, 1.1);
      ctx.translate(0, -14);
      drawMustache(ctx, itemId as MustacheStyleId, profile.miiFace.facialHairColor, 0, 1.0);
    }
  } else if (category === 'beard') {
    ctx.scale(0.46, 0.46);
    ctx.translate(0, -8);
    traceHeadShapePath(ctx, 'oval', 32, 36);
    ctx.fillStyle = profile.skinTone;
    ctx.fill();
    ctx.save();
    ctx.clip();
    drawBeard(ctx, itemId as BeardStyleId, profile.miiFace.facialHairColor, 32, 36, 0);
    ctx.restore();
  } else if (category === 'earrings') {
    if (itemId === 'none') {
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(10, 10);
      ctx.stroke();
    } else {
      ctx.scale(1.25, 1.25);
      // Draw mini ear or face reference
      if (itemId === 'nose_ring' || itemId === 'brow_piercing') {
        ctx.translate(itemId === 'nose_ring' ? -4 : -14, itemId === 'nose_ring' ? -8 : 12);
        drawMiiEarrings(ctx, itemId as EarringStyleId, profile.earringsColor, 0, 0, {
          ...profile.miiFace,
          noseY: 0,
          eyebrowY: 0,
          eyebrowSpacing: 10,
        });
      } else {
        ctx.fillStyle = profile.skinTone;
        ctx.beginPath();
        ctx.ellipse(-5, -2, 6, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.translate(-3, -6);
        drawMiiEarrings(ctx, itemId as EarringStyleId, profile.earringsColor, 0, 0, profile.miiFace);
      }
    }
  } else if (category === 'necklace') {
    if (itemId === 'none') {
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(10, 10);
      ctx.stroke();
    } else {
      ctx.scale(1.15, 1.15);
      ctx.translate(0, -6);
      drawMiiNecklace(ctx, itemId as NecklaceStyleId, profile.necklaceColor, 0, 1.0);
    }
  } else if (category === 'glasses') {
    if (itemId === 'none') {
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(10, 10);
      ctx.stroke();
    } else {
      ctx.scale(0.82, 0.82);
      ctx.translate(0, 4);
      drawMiiGlasses(ctx, itemId as GlassesId, profile.glassesColor, 0, 12.5);
    }
  } else if (category === 'hat') {
    if (itemId === 'none') {
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(10, 10);
      ctx.stroke();
    } else {
      ctx.scale(0.45, 0.45);
      ctx.translate(0, 40);
      drawMiiHat(ctx, itemId as HatId, profile.hatColor, 32, 36, 1);
    }
  }

  ctx.restore();
}

export function drawMiiAvatarHead(
  ctx: CanvasRenderingContext2D,
  profile: MiiProfile,
  size: number
): void {
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2 + size * 0.08);
  const scale = size / 114;
  ctx.scale(scale, scale);

  const m = getHeadMetrics(profile.miiFace.headShape);
  drawMiiBackHair(ctx, profile.hairStyle, profile.hairColor, m.rx, m.ry, 1, profile.miiFace.hairFlip);

  // Ears
  for (const s of [-1, 1]) {
    ctx.fillStyle = profile.skinTone;
    ctx.beginPath();
    ctx.ellipse(s * m.earX, m.earY, 6, 8.8, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  ctx.save();
  traceHeadShapePath(ctx, profile.miiFace.headShape, m.rx, m.ry);
  const g = ctx.createRadialGradient(-m.rx * 0.3, -m.ry * 0.4, 4, 0, 4, m.ry * 1.15);
  g.addColorStop(0, shadeColor(profile.skinTone, 20));
  g.addColorStop(0.65, profile.skinTone);
  g.addColorStop(1, shadeColor(profile.skinTone, -28));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  drawMiiFaceFeatures(ctx, profile, {
    rx: m.rx,
    ry: m.ry,
    lookX: 0,
    lookY: 0,
    blinkAmount: 0,
  });
  ctx.restore();

  traceHeadShapePath(ctx, profile.miiFace.headShape, m.rx, m.ry);
  ctx.strokeStyle = 'rgba(30, 20, 15, 0.22)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  drawMiiEarrings(ctx, profile.earrings, profile.earringsColor, m.earX, m.earY, profile.miiFace);
  drawMiiFrontHair(ctx, profile.hairStyle, profile.hairColor, m.rx, m.ry, 1, profile.miiFace.hairFlip);
  if (profile.glasses !== 'none') {
    drawMiiGlasses(ctx, profile.glasses, profile.glassesColor, profile.miiFace.eyeY, profile.miiFace.eyeSpacing);
  }
  if (profile.hat !== 'none') {
    drawMiiHat(ctx, profile.hat, profile.hatColor, m.rx, m.ry, 1);
  }
  ctx.restore();
}
