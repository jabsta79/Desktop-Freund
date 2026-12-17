import { SHIRT_COLORS } from '../constants';
import {
  DesktopActivityKind,
  FoodId,
  MiiProfile,
  MoodState,
  PantsStyleId,
  ShoesStyleId,
  TopStyleId,
} from '../types';
import {
  drawMiiBackHair,
  drawMiiEarrings,
  drawMiiFaceFeatures,
  drawMiiFrontHair,
  drawMiiGlasses,
  drawMiiHat,
  drawMiiNecklace,
  getHeadMetrics,
  traceHeadShapePath,
} from './miiFaceRenderer';

export interface MiiTextures {
  face: HTMLImageElement | null;
  shirt: HTMLImageElement | null;
  pants: HTMLImageElement | null;
}

export interface MiiRenderPose {
  x: number;
  y: number;
  groundY: number;
  facing: 1 | -1;
  scale: number;
  walkPhase: number;
  isWalking: boolean;
  isSitting: boolean;
  isPerchedOnWindow?: boolean;
  isClimbing?: boolean;
  climbSide?: 'left' | 'right';
  climbPhase?: number;
  isPeeking?: boolean;
  peekSide?: 'left' | 'right';
  peekProgress?: number; // 0 = hidden behind window, 1 = fully peeking around edge
  occlusionShadow?: number; // 0-1 window cast shadow when behind window
  isSleeping: boolean;
  isPickedUp: boolean;
  isEating: boolean;
  isDrinking?: boolean;
  chewPhase: number;
  waveTimer: number;
  blushAmount: number;
  energizedTimer?: number;
  squashX: number;
  squashY: number;
  headTilt: number;
  lookX: number;
  lookY: number;
  blinkAmount: number;
  mood: MoodState;
  hygiene: number;
  hunger: number;
  energy?: number;
  happiness?: number;
  time: number;
  dragVelX: number;
  activity?: DesktopActivityKind;
  beatPhase?: number;
  isFalling?: boolean;
  fallSpeed?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  kind:
    | 'heart'
    | 'bubble'
    | 'crumb'
    | 'sparkle'
    | 'zzz'
    | 'drop'
    | 'confetti'
    | 'sweat'
    | 'note'
    | 'popcorn'
    | 'paper'
    | 'fizz'
    | 'dust'
    | 'coin';
  color: string;
  rotation: number;
  vRot: number;
  label?: string;
}

// Color helper to lighten/darken hex cleanly for 3D volumetric gradients
function shadeHex(hex: string, percent: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + percent));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + percent));
  const b = Math.max(0, Math.min(255, (num & 0xff) + percent));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

// Cache dominant color sampled from custom painted/uploaded shirt textures so sleeves ALWAYS match!
const dominantTextureColorCache = new Map<string, string>();

function extractDominantTextureHex(img: HTMLImageElement | null): string | null {
  if (!img || !img.complete || img.naturalWidth <= 0) return null;
  const key = img.src;
  const cached = dominantTextureColorCache.get(key);
  if (cached) return cached;

  try {
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 16;
    sampleCanvas.height = 16;
    const sctx = sampleCanvas.getContext('2d');
    if (!sctx) return null;
    sctx.drawImage(img, 0, 0, 16, 16);
    const data = sctx.getImageData(0, 0, 16, 16).data;
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let weightSum = 0;
    // Sample side-shoulder & body regions so sleeves match the main garment tone
    for (let y = 2; y < 14; y++) {
      for (let x = 1; x < 15; x++) {
        const idx = (y * 16 + x) * 4;
        const a = data[idx + 3];
        if (a < 80) continue;
        // Favor outer/shoulder edge columns slightly more for natural sleeve continuity
        const w = (x <= 4 || x >= 11 ? 1.8 : 1.0) * (a / 255);
        rSum += data[idx] * w;
        gSum += data[idx + 1] * w;
        bSum += data[idx + 2] * w;
        weightSum += w;
      }
    }
    if (weightSum < 1) return null;
    const r = Math.round(rSum / weightSum);
    const g = Math.round(gSum / weightSum);
    const b = Math.round(bSum / weightSum);
    const hex = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
    dominantTextureColorCache.set(key, hex);
    return hex;
  } catch {
    return null;
  }
}

export function drawMiiBuddy(
  ctx: CanvasRenderingContext2D,
  profile: MiiProfile,
  pose: MiiRenderPose,
  textures: MiiTextures
): void {
  const baseShirt =
    SHIRT_COLORS.find((s) => s.id === profile.shirtColor) ?? SHIRT_COLORS[0];
  const sampledCustomShirt = extractDominantTextureHex(textures.shirt);
  const topPrimary = sampledCustomShirt ?? baseShirt.primary;
  const topHighlight = sampledCustomShirt
    ? shadeHex(sampledCustomShirt, 44)
    : baseShirt.highlight;
  const topShadow = sampledCustomShirt
    ? shadeHex(sampledCustomShirt, -46)
    : baseShirt.shadow;

  const topStyle: TopStyleId = profile.topStyle || 'classic_mii';
  const pantsStyle: PantsStyleId = profile.pantsStyle || 'classic';

  // Automatic sleeve palette & cut synchronized to the active top garment!
  const isShortSleeve =
    topStyle === 'oversized_tee' ||
    topStyle === 'polo' ||
    topStyle === 'jersey';
  const sleevePrimary =
    topStyle === 'varsity' ? '#F3EFE6' : topPrimary;
  const sleeveShadow =
    topStyle === 'varsity' ? '#B9B2A3' : topShadow;
  const sleeveHighlight =
    topStyle === 'varsity' ? '#FFFFFF' : topHighlight;

  const {
    x,
    y,
    groundY,
    facing,
    scale,
    walkPhase,
    isWalking,
    isSitting,
    isPerchedOnWindow = false,
    isClimbing = false,
    climbSide = 'left',
    climbPhase = 0,
    isPeeking = false,
    peekSide = 'right',
    peekProgress = 0,
    occlusionShadow = 0,
    isSleeping,
    isPickedUp,
    isEating,
    isDrinking = false,
    chewPhase,
    waveTimer,
    blushAmount,
    energizedTimer = 0,
    squashX,
    squashY,
    headTilt,
    lookX,
    lookY,
    blinkAmount,
    mood,
    hygiene,
    hunger,
    energy = 100,
    happiness = 100,
    time,
    dragVelX,
    activity = 'none',
    beatPhase = 0,
    isFalling = false,
    fallSpeed = 0,
  } = pose;

  const bodyW = profile.bodyWidth ?? 1;
  const bodyH = profile.bodyHeight ?? 1;
  const pantsColor = profile.pantsColor || '#334155';
  const shoesStyle: ShoesStyleId = profile.shoesStyle || 'sneaker';
  const shoesColor = profile.shoesColor || '#1E293B';
  const isTired = !isSleeping && (energy < 40 || mood === 'sleepy');
  const isBored = !isSleeping && happiness < 38;

  const canDoCorner =
    !isSleeping &&
    !isPickedUp &&
    !isClimbing &&
    !isPeeking &&
    !isFalling &&
    !isEating &&
    !isDrinking &&
    !isWalking;
  const isDancing =
    activity === 'music' &&
    !isSleeping &&
    !isPickedUp &&
    !isClimbing &&
    !isPeeking &&
    !isFalling &&
    !isEating &&
    !isDrinking;
  const isWatchingVideo = activity === 'video' && canDoCorner;
  const isReadingDoc = activity === 'doc' && canDoCorner;
  const isWritingMail = activity === 'mail' && canDoCorner;

  const danceBounce = isDancing
    ? Math.pow(Math.abs(Math.sin(beatPhase * Math.PI)), 1.4) * 9
    : 0;
  const danceSway = isDancing ? Math.sin(beatPhase * Math.PI) * 0.09 : 0;

  // 1. REALISTIC 3D DUAL-LAYER GROUND / WINDOW-ROOF SHADOW
  if (!isClimbing && !isPeeking) {
    const heightAboveGround = Math.max(0, groundY - y);
    const shadowScale = Math.max(0.32, 1 - heightAboveGround / 260);
    const baseRx =
      (isSleeping || isReadingDoc || isWatchingVideo
        ? 46
        : isWritingMail
          ? 44
          : isPerchedOnWindow
            ? 22 * bodyW
            : 28 * bodyW) *
      scale *
      shadowScale;
    const shadowY = isPerchedOnWindow ? groundY + 1 : groundY;

    ctx.save();
    // Soft directional cast shadow (lit from top-left -> shadow casts slightly bottom-right)
    const dirGrad = ctx.createRadialGradient(
      x + 7 * scale,
      shadowY,
      2,
      x + 7 * scale,
      shadowY,
      baseRx * 1.2
    );
    dirGrad.addColorStop(
      0,
      `rgba(10, 20, 38, ${(0.34 * shadowScale).toFixed(3)})`
    );
    dirGrad.addColorStop(
      0.6,
      `rgba(10, 20, 38, ${(0.16 * shadowScale).toFixed(3)})`
    );
    dirGrad.addColorStop(1, 'rgba(10, 20, 38, 0)');
    ctx.fillStyle = dirGrad;
    ctx.beginPath();
    ctx.ellipse(
      x + 7 * scale,
      shadowY,
      baseRx * 1.2,
      (isPerchedOnWindow ? 4.5 : 8.5) * scale * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Tight dark ambient-occlusion contact shadow directly under feet/seat
    ctx.fillStyle = `rgba(8, 15, 30, ${(0.4 * shadowScale).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(
      x,
      shadowY,
      baseRx * 0.72,
      (isPerchedOnWindow ? 3.2 : 4.6) * scale * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  // 2. COZY LITTLE CORNER BACKDROP PROPS ("Seine kleine Ecke" behind buddy!)
  if (isSleeping) {
    drawCozySleepCushion(ctx, x, groundY, scale);
  } else if (isReadingDoc) {
    drawReadingCornerBack(ctx, x, y, scale, facing, time);
  } else if (isWatchingVideo) {
    drawCinemaCornerBack(ctx, x, y, scale, facing);
  } else if (isWritingMail) {
    drawDeskCornerBack(ctx, x, y, scale, facing);
  } else if (isDancing) {
    drawMusicCornerBack(ctx, x, y, scale, beatPhase);
  }

  // Main Mii Transform
  const fallStretch = isFalling
    ? 1 + Math.min(0.14, Math.max(0, fallSpeed) / 3600)
    : 1;
  ctx.save();
  ctx.translate(x, y - danceBounce * scale);
  ctx.scale(
    (scale * squashX) / Math.sqrt(fallStretch),
    scale * squashY * fallStretch
  );

  // Subtle energized frosty-silver glow after drinking Weißes Monster!
  if (energizedTimer > 0) {
    const glowAlpha = Math.min(0.45, energizedTimer * 0.08) * (0.75 + 0.25 * Math.sin(time * 12));
    const aura = ctx.createRadialGradient(0, -68, 10, 0, -68, 72);
    aura.addColorStop(0, `rgba(224, 242, 254, ${glowAlpha.toFixed(3)})`);
    aura.addColorStop(0.55, `rgba(167, 243, 208, ${(glowAlpha * 0.5).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -68, 72, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isPickedUp) {
    const swing = Math.max(
      -0.32,
      Math.min(0.32, -dragVelX * 0.0014 + Math.sin(time * 9) * 0.05)
    );
    ctx.translate(0, -106 * bodyH);
    ctx.rotate(swing);
    ctx.translate(0, 106 * bodyH);
  } else if (isFalling) {
    const fallWobble =
      Math.sin(time * 21) * 0.12 +
      Math.max(-0.22, Math.min(0.22, dragVelX * 0.0007));
    ctx.translate(0, -66 * bodyH);
    ctx.rotate(fallWobble);
    ctx.translate(0, 66 * bodyH);
  } else if (isClimbing) {
    ctx.rotate(climbSide === 'left' ? 0.1 : -0.1);
  } else if (isPeeking) {
    // Lean smoothly & curiously out around the real Windows window border
    const leanDir = peekSide === 'right' ? 1 : -1;
    const curiositySway = Math.sin(time * 2.4) * 0.035 * peekProgress;
    ctx.translate(0, -18 * bodyH);
    ctx.rotate(leanDir * 0.24 * peekProgress + curiositySway);
    ctx.translate(0, 18 * bodyH);
  } else if (isDancing) {
    ctx.rotate(danceSway);
  } else if (isWalking) {
    // Natural forward lean while walking/running
    ctx.rotate(facing * 0.055);
  }

  const idleBreath = Math.sin(time * (isSleeping ? 1.8 : 3.0));
  const walkBob = isWalking ? Math.abs(Math.sin(walkPhase)) * 5.5 : 0;
  const chewBob = isEating
    ? Math.sin(chewPhase * 12) * 2.4
    : isWatchingVideo
      ? Math.max(0, Math.sin(time * 2.8)) * 1.6
      : 0;
  const legLen = Math.round(25 * bodyH);
  const legSpread = (pantsStyle === 'baggy_jeans' || pantsStyle === 'cargo' ? 11.4 : 10.2) * bodyW;
  const cozySeated = isReadingDoc || isWatchingVideo || isWritingMail;
  const bodyDrop = isPerchedOnWindow
    ? legLen - 0.5
    : isSitting || cozySeated
      ? legLen - 2.5
      : isSleeping
        ? legLen - 1.5
        : 0;

  // --- 3D ARTICULATED LEGS & SHOES ---
  const leftLegSwing = isFalling
    ? Math.sin(time * 24) * 27
    : isPickedUp
      ? Math.sin(time * 18) * 18
      : isPerchedOnWindow
        ? Math.sin(time * 4.5) * 14
        : isClimbing
          ? Math.sin(climbPhase) * 24
          : isDancing
            ? Math.sin(beatPhase * Math.PI * 2) * 14
            : isWalking
              ? Math.sin(walkPhase) * 22
              : 0;

  const rightLegSwing = isFalling
    ? Math.sin(time * 24 + Math.PI) * 27
    : isPickedUp
      ? Math.sin(time * 18 + Math.PI) * 18
      : isPerchedOnWindow
        ? Math.sin(time * 4.5 + Math.PI) * 14
        : isClimbing
          ? Math.sin(climbPhase + Math.PI) * 24
          : isDancing
            ? Math.sin(beatPhase * Math.PI * 2 + Math.PI) * 14
            : isWalking
              ? Math.sin(walkPhase + Math.PI) * 22
              : 0;

  const standHipY = -5.5 - legLen;

  if (isPerchedOnWindow) {
    // Butt rests flush on y = 0 (upper window edge), legs dangle naturally OVER the top window border!
    draw3DLegAndShoe(
      ctx,
      -legSpread,
      -3.5,
      leftLegSwing,
      facing,
      true,
      pantsStyle,
      pantsColor,
      profile.skinTone,
      textures.pants,
      shoesStyle,
      shoesColor,
      legLen,
      1,
      hygiene
    );
    draw3DLegAndShoe(
      ctx,
      legSpread,
      -3.5,
      rightLegSwing,
      facing,
      true,
      pantsStyle,
      pantsColor,
      profile.skinTone,
      textures.pants,
      shoesStyle,
      shoesColor,
      legLen,
      1,
      hygiene
    );
  } else if (isSitting || isSleeping || cozySeated) {
    // Realistic tucked/seated legs & angled 3D shoes flush on taskbar/beanbag
    const seatSpread = isReadingDoc ? 17 * bodyW : 14 * bodyW;
    draw3DSeatedLeg(ctx, -seatSpread, -5, -1, pantsStyle, pantsColor, profile.skinTone, shoesStyle, shoesColor);
    draw3DSeatedLeg(ctx, seatSpread, -5, 1, pantsStyle, pantsColor, profile.skinTone, shoesStyle, shoesColor);
  } else {
    // Draw back leg first for genuine 3D depth sorting during walk cycle!
    const leftInFront = Math.sin(walkPhase) >= 0;
    if (leftInFront) {
      draw3DLegAndShoe(
        ctx,
        legSpread,
        standHipY,
        rightLegSwing,
        facing,
        isPickedUp || isClimbing || isFalling,
        pantsStyle,
        pantsColor,
        profile.skinTone,
        textures.pants,
        shoesStyle,
        shoesColor,
        legLen,
        0.9,
        hygiene
      );
      draw3DLegAndShoe(
        ctx,
        -legSpread,
        standHipY,
        leftLegSwing,
        facing,
        isPickedUp || isClimbing || isFalling,
        pantsStyle,
        pantsColor,
        profile.skinTone,
        textures.pants,
        shoesStyle,
        shoesColor,
        legLen,
        1,
        hygiene
      );
    } else {
      draw3DLegAndShoe(
        ctx,
        -legSpread,
        standHipY,
        leftLegSwing,
        facing,
        isPickedUp || isClimbing || isFalling,
        pantsStyle,
        pantsColor,
        profile.skinTone,
        textures.pants,
        shoesStyle,
        shoesColor,
        legLen,
        0.9,
        hygiene
      );
      draw3DLegAndShoe(
        ctx,
        legSpread,
        standHipY,
        rightLegSwing,
        facing,
        isPickedUp || isClimbing || isFalling,
        pantsStyle,
        pantsColor,
        profile.skinTone,
        textures.pants,
        shoesStyle,
        shoesColor,
        legLen,
        1,
        hygiene
      );
    }
  }

  // --- AUTHENTIC NINTENDO 3D SCULPTED MII TORSO & CONNECTED SLEEVED ARMS ---
  const torsoH = 51 * bodyH;
  const torsoBaseY = -(5.5 + legLen - 2) + bodyDrop - walkBob;
  const isBoxyTop =
    topStyle === 'oversized_tee' ||
    topStyle === 'hoodie' ||
    topStyle === 'puffer' ||
    topStyle === 'varsity';
  const topHalfW = (isBoxyTop ? 16.5 : 14.2) * bodyW;
  const botHalfW = (isBoxyTop ? 24.0 : 21.8) * bodyW;

  // Shoulder anchor coordinates (smooth Nintendo curved shoulders)
  const shoulderY = torsoBaseY - torsoH + 10.5 + (isTired ? 1.5 : 0);
  const leftShoulderX = -topHalfW - 0.5;
  const rightShoulderX = topHalfW + 0.5;

  // Compute realistic target hand positions for connected articulated 3D arms!
  const handYBase = torsoBaseY - torsoH * 0.36;
  const armReach = 28 * bodyW;
  let leftHandX = -armReach;
  let leftHandY = handYBase + idleBreath * 1.5;
  let rightHandX = armReach;
  let rightHandY = handYBase - idleBreath * 1.5;

  // Video popcorn arc phase (0..1: dip into bucket -> lift to mouth -> chew -> lower)
  const popPhase = (time * 0.72) % 1;
  const popLift =
    popPhase > 0.25 && popPhase < 0.78
      ? Math.sin(((popPhase - 0.25) / 0.53) * Math.PI)
      : 0;

  // Mail writing cycle (scribble across 3 lines, pause briefly to think, repeat)
  const writeCycle = (time * 0.45) % 1;
  const isThinkingPause = writeCycle > 0.76;
  const writeLine = Math.floor((writeCycle / 0.76) * 3);
  const writeLineProg = ((writeCycle / 0.76) * 3) % 1;

  if (isPeeking) {
    // Inner hand visibly grips the vertical window edge while outer arm tucks naturally!
    const edgeDir = peekSide === 'right' ? -1 : 1;
    const gripX = edgeDir * (13 + (1 - peekProgress) * 6);
    const outerX = -edgeDir * (16 * bodyW);
    if (peekSide === 'right') {
      leftHandX = gripX;
      leftHandY = torsoBaseY - torsoH + 2 + Math.sin(time * 2.4) * 1.5;
      rightHandX = outerX;
      rightHandY = handYBase + 6;
    } else {
      rightHandX = gripX;
      rightHandY = torsoBaseY - torsoH + 2 + Math.sin(time * 2.4) * 1.5;
      leftHandX = outerX;
      leftHandY = handYBase + 6;
    }
  } else if (isClimbing) {
    const gripDir = climbSide === 'left' ? 1 : -1;
    const reach1 = Math.sin(climbPhase) * 15;
    const reach2 = Math.sin(climbPhase + Math.PI) * 15;
    leftHandX = gripDir * (16 * bodyW) - 6;
    leftHandY = handYBase - 18 + reach1;
    rightHandX = gripDir * (16 * bodyW) + 6;
    rightHandY = handYBase - 18 + reach2;
  } else if (isFalling) {
    // Panicked flailing arms high in the air while plunging!
    leftHandX = -armReach - 5 + Math.cos(time * 22) * 5;
    leftHandY = handYBase - 31 + Math.sin(time * 24) * 9;
    rightHandX = armReach + 5 - Math.cos(time * 22) * 5;
    rightHandY = handYBase - 31 + Math.cos(time * 24) * 9;
  } else if (isPickedUp) {
    leftHandX = -armReach - 4;
    leftHandY = handYBase - 28 + Math.sin(time * 16) * 5;
    rightHandX = armReach + 4;
    rightHandY = handYBase - 28 + Math.cos(time * 16) * 5;
  } else if (isSleeping) {
    leftHandX = -12;
    leftHandY = handYBase + 6;
    rightHandX = 12;
    rightHandY = handYBase + 6;
  } else if (isEating) {
    const sipLift = isDrinking
      ? -28 + Math.sin(chewPhase * 8) * 3
      : -22 + Math.sin(chewPhase * 10) * 6;
    rightHandX = 14 * facing;
    rightHandY = handYBase + sipLift;
    leftHandX = -22 * facing;
    leftHandY = handYBase + 4;
  } else if (isWatchingVideo) {
    // Left arm cradles popcorn bucket in lap; right hand dips & brings kernel to mouth!
    leftHandX = -13 * facing;
    leftHandY = handYBase + 4;
    rightHandX = facing * (4 + (1 - popLift) * 6);
    rightHandY = handYBase + 4 - popLift * 36;
  } else if (isReadingDoc) {
    // Both hands cradle the thick 3D open hardcover book comfortably
    const pageTurn = Math.sin(time * 1.8);
    const turnLift = pageTurn > 0.78 ? ((pageTurn - 0.78) / 0.22) * 10 : 0;
    leftHandX = -19;
    leftHandY = handYBase - 2;
    rightHandX = 19 - turnLift * 1.4;
    rightHandY = handYBase - 2 - turnLift * 0.7;
  } else if (isWritingMail) {
    // Left hand steadies paper on mini desk; right hand glides pen smoothly across lines!
    leftHandX = -17;
    leftHandY = handYBase + 3;
    if (isThinkingPause) {
      // Thoughtful pen-tap near chin!
      rightHandX = 14;
      rightHandY = handYBase - 24 + Math.sin(time * 14) * 2.5;
    } else {
      rightHandX = -4 + writeLineProg * 22 + Math.sin(time * 26) * 1.8;
      rightHandY = handYBase - 2 + writeLine * 3.5 + Math.cos(time * 22) * 1.2;
    }
  } else if (isDancing) {
    const bSin = Math.sin(beatPhase * Math.PI * 2);
    const bCos = Math.cos(beatPhase * Math.PI * 2);
    leftHandX = -armReach - 3 + bCos * 6;
    leftHandY = handYBase - 14 + bSin * 16;
    rightHandX = armReach + 3 - bCos * 6;
    rightHandY = handYBase - 14 - bSin * 16;
  } else if (waveTimer > 0) {
    const wave = Math.sin(time * 15) * 11;
    if (facing === 1) {
      rightHandX = armReach + 5 + wave * 0.5;
      rightHandY = handYBase - 32 + Math.abs(wave) * 0.25;
    } else {
      leftHandX = -armReach - 5 - wave * 0.5;
      leftHandY = handYBase - 32 + Math.abs(wave) * 0.25;
    }
  } else if (isWalking) {
    leftHandX = -armReach + Math.sin(walkPhase) * 9;
    leftHandY = handYBase + Math.cos(walkPhase) * 5;
    rightHandX = armReach - Math.sin(walkPhase) * 9;
    rightHandY = handYBase - Math.cos(walkPhase) * 5;
  }

  // Draw back arm behind torso when walking or climbing for true 3D depth
  const drawBackArmFirst = isWalking || isClimbing;
  if (drawBackArmFirst) {
    draw3DArticulatedArm(
      ctx,
      leftShoulderX,
      shoulderY,
      leftHandX,
      leftHandY,
      sleevePrimary,
      sleeveShadow,
      sleeveHighlight,
      profile.skinTone,
      -1,
      isShortSleeve,
      topStyle
    );
  }

  // --- AUTHENTIC NINTENDO MII 3D SCULPTED TORSO & ERA GARMENTS ---
  ctx.save();
  ctx.translate(0, torsoBaseY);
  const torsoStretch = 1 + idleBreath * 0.015;
  ctx.scale(1 / torsoStretch, torsoStretch);

  // Back hoodie hood behind neck/shoulders when wearing hoodie
  if (topStyle === 'hoodie') {
    const hoodGrad = ctx.createRadialGradient(-4, -torsoH + 2, 2, 0, -torsoH + 4, 22 * bodyW);
    hoodGrad.addColorStop(0, topHighlight);
    hoodGrad.addColorStop(0.55, topPrimary);
    hoodGrad.addColorStop(1, topShadow);
    ctx.fillStyle = hoodGrad;
    ctx.beginPath();
    ctx.ellipse(0, -torsoH + 3, 16.5 * bodyW, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  // Genuine Nintendo Mii sculpted bell/tapered 3D torso silhouette (curvy shoulders, organic waist-to-hip taper!)
  const torsoPath = () => {
    ctx.beginPath();
    ctx.moveTo(-topHalfW * 0.86, -torsoH + 2);
    ctx.quadraticCurveTo(0, -torsoH - 6.5, topHalfW * 0.86, -torsoH + 2);
    // Smooth rounded Nintendo shoulder curve flowing gracefully down to the hip
    ctx.bezierCurveTo(
      topHalfW + 6.5 * bodyW,
      -torsoH + 9,
      botHalfW + 2.5,
      -torsoH * 0.36,
      botHalfW - 0.5,
      -4
    );
    ctx.quadraticCurveTo(botHalfW - 1, 5.5, botHalfW * 0.48, 6.5);
    ctx.lineTo(-botHalfW * 0.48, 6.5);
    ctx.quadraticCurveTo(-botHalfW + 1, 5.5, -botHalfW + 0.5, -4);
    ctx.bezierCurveTo(
      -botHalfW - 2.5,
      -torsoH * 0.36,
      -topHalfW - 6.5 * bodyW,
      -torsoH + 9,
      -topHalfW * 0.86,
      -torsoH + 2
    );
    ctx.closePath();
  };

  // Sculpted 3D Nintendo ceramic/soft-vinyl studio-lit torso gradient
  const torsoGrad = ctx.createRadialGradient(
    -botHalfW * 0.45,
    -torsoH * 0.76,
    2.5,
    botHalfW * 0.12,
    -torsoH * 0.42,
    torsoH * 1.24
  );
  torsoGrad.addColorStop(0, topHighlight);
  torsoGrad.addColorStop(0.42, topPrimary);
  torsoGrad.addColorStop(0.84, topShadow);
  torsoGrad.addColorStop(1, shadeHex(topShadow, -22));

  ctx.save();
  torsoPath();
  ctx.fillStyle = torsoGrad;
  ctx.fill();
  ctx.clip();

  // Custom painted shirt & image sticker texture
  if (
    textures.shirt &&
    textures.shirt.complete &&
    textures.shirt.naturalWidth > 0
  ) {
    ctx.drawImage(
      textures.shirt,
      -botHalfW - 2,
      -torsoH - 4,
      (botHalfW + 2) * 2,
      torsoH + 8
    );
  }

  // --- ERA-SPECIFIC 3D GARMENT DETAILS ---
  drawTopGarmentDetails(
    ctx,
    topStyle,
    topPrimary,
    topShadow,
    topHighlight,
    torsoH,
    topHalfW,
    botHalfW,
    bodyW
  );

  // Authentic Nintendo 3D glossy cylindrical wrap shading (soft studio key + center fullness + cool bounce rim)
  const volShade = ctx.createLinearGradient(-botHalfW, -torsoH * 0.55, botHalfW, -torsoH * 0.25);
  volShade.addColorStop(0, 'rgba(255, 255, 255, 0.30)');
  volShade.addColorStop(0.24, 'rgba(255, 255, 255, 0.08)');
  volShade.addColorStop(0.68, 'rgba(15, 23, 42, 0.14)');
  volShade.addColorStop(0.9, 'rgba(15, 23, 42, 0.28)');
  volShade.addColorStop(1, 'rgba(186, 230, 253, 0.24)');
  ctx.fillStyle = volShade;
  ctx.fillRect(-botHalfW - 4, -torsoH - 6, (botHalfW + 4) * 2, torsoH + 14);

  // Soft 3D Nintendo specular chest highlight oval
  const specChest = ctx.createRadialGradient(
    -botHalfW * 0.34,
    -torsoH * 0.62,
    1,
    -botHalfW * 0.34,
    -torsoH * 0.62,
    14 * bodyW
  );
  specChest.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  specChest.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = specChest;
  ctx.beginPath();
  ctx.ellipse(-botHalfW * 0.34, -torsoH * 0.62, 11 * bodyW, 14, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Deep realistic cast shadow from the big 3D Mii head onto the upper chest/collar
  const chestShadow = ctx.createRadialGradient(1, -torsoH + 2, 2, 1, -torsoH + 6, 25 * bodyW);
  chestShadow.addColorStop(0, 'rgba(15, 23, 42, 0.38)');
  chestShadow.addColorStop(0.6, 'rgba(15, 23, 42, 0.14)');
  chestShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = chestShadow;
  ctx.fillRect(-botHalfW, -torsoH - 4, botHalfW * 2, 28);

  // Waistband / Trousers top (or pleated skirt top) with 3D cylindrical shade
  const waistH = topStyle === 'oversized_tee' || topStyle === 'hoodie' ? 11 : 15;
  const waistTopY = topStyle === 'oversized_tee' || topStyle === 'hoodie' ? -5 : -8.5;
  const waistGrad = ctx.createLinearGradient(-botHalfW, 0, botHalfW, 0);
  waistGrad.addColorStop(0, shadeHex(pantsColor, 30));
  waistGrad.addColorStop(0.48, pantsColor);
  waistGrad.addColorStop(0.88, shadeHex(pantsColor, -36));
  waistGrad.addColorStop(1, shadeHex(pantsColor, -18));
  ctx.fillStyle = waistGrad;
  ctx.fillRect(-botHalfW - 4, waistTopY, (botHalfW + 4) * 2, waistH);
  if (
    textures.pants &&
    textures.pants.complete &&
    textures.pants.naturalWidth > 0
  ) {
    ctx.drawImage(textures.pants, -botHalfW - 2, waistTopY, (botHalfW + 2) * 2, waistH);
  }
  // Subtle shirt hem overhang shadow (ribbed cuff on hoodie/varsity/track jacket)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
  ctx.fillRect(-botHalfW - 4, waistTopY - 0.5, (botHalfW + 4) * 2, 2.2);

  // Progressive dirt smudges on shirt when hygiene < 58
  if (hygiene < 58) {
    const dLvl = Math.min(1, (58 - hygiene) / 48);
    const shirtSpots: [number, number, number, number, number][] = [
      [-8, -22, 7, 4.5, 0.12],
      [9, -15, 6, 4, 0.3],
      [-2, -32, 6.5, 3.8, 0.52],
      [11, -28, 5.5, 3.5, 0.72],
    ];
    for (const [sx, sy, rx, ry, minL] of shirtSpots) {
      if (dLvl >= minL) {
        const a = Math.min(0.62, (dLvl - minL + 0.25) * 0.7);
        const dg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, rx);
        dg.addColorStop(0, `rgba(92, 62, 32, ${a.toFixed(3)})`);
        dg.addColorStop(1, 'rgba(92, 62, 32, 0)');
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Window occlusion shadow if hiding behind window!
  if (occlusionShadow > 0.02) {
    ctx.fillStyle = `rgba(15, 23, 42, ${(occlusionShadow * 0.38).toFixed(3)})`;
    ctx.fillRect(-botHalfW - 4, -torsoH - 6, (botHalfW + 4) * 2, torsoH + 14);
  }

  ctx.restore(); // end torso clip

  // Pleated Skirt flare drawn right over the hip line!
  if (pantsStyle === 'pleated_skirt' && !isSleeping) {
    draw3DPleatedSkirt(ctx, botHalfW, pantsColor);
  }

  // Whisper-soft 3D silhouette edge
  torsoPath();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Collar treatment adapted to top garment style
  if (topStyle === 'turtleneck') {
    const tnGrad = ctx.createLinearGradient(-8.5, -torsoH - 8, 8.5, -torsoH + 2);
    tnGrad.addColorStop(0, topHighlight);
    tnGrad.addColorStop(0.5, topPrimary);
    tnGrad.addColorStop(1, topShadow);
    ctx.fillStyle = tnGrad;
    roundRectPath(ctx, -8.5, -torsoH - 9, 17, 13, 4.5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    // Clean shaded neckline collar ring
    const collarGrad = ctx.createLinearGradient(-11, -torsoH, 11, -torsoH + 5);
    if (topStyle === 'classic_mii' || topStyle === 'hoodie' || topStyle === 'puffer') {
      collarGrad.addColorStop(0, topHighlight);
      collarGrad.addColorStop(0.6, topPrimary);
      collarGrad.addColorStop(1, topShadow);
    } else {
      collarGrad.addColorStop(0, '#FFFFFF');
      collarGrad.addColorStop(0.65, '#E2E8F0');
      collarGrad.addColorStop(1, '#94A3B8');
    }
    ctx.fillStyle = collarGrad;
    ctx.beginPath();
    ctx.ellipse(0, -torsoH + 2.2, 10.6 * Math.min(1.15, bodyW), 4.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Smooth 3D Cylindrical Nintendo Neck with warm chin cast shadow
    const neckGrad = ctx.createLinearGradient(-6.2, -torsoH - 8, 6.2, -torsoH - 8);
    neckGrad.addColorStop(0, shadeHex(profile.skinTone, 18));
    neckGrad.addColorStop(0.55, profile.skinTone);
    neckGrad.addColorStop(1, shadeHex(profile.skinTone, -36));
    ctx.fillStyle = neckGrad;
    roundRectPath(ctx, -6.2, -torsoH - 11, 12.4, 15, 5);
    ctx.fill();

    const chinCast = ctx.createLinearGradient(0, -torsoH - 11, 0, -torsoH + 1);
    chinCast.addColorStop(0, 'rgba(38, 20, 12, 0.48)');
    chinCast.addColorStop(0.55, 'rgba(38, 20, 12, 0.16)');
    chinCast.addColorStop(1, 'rgba(38, 20, 12, 0)');
    ctx.fillStyle = chinCast;
    roundRectPath(ctx, -6.2, -torsoH - 11, 12.4, 12, 5);
    ctx.fill();
  }

  // Jewelry: Necklace / Chain / Scarf over collar
  if (profile.necklace && profile.necklace !== 'none') {
    drawMiiNecklace(
      ctx,
      profile.necklace,
      profile.necklaceColor || '#F5C443',
      -torsoH + 2,
      bodyW
    );
  }

  // Animated tummy rumble lines when hungry (< 38)
  if (hunger < 38 && !isSleeping) {
    const urgency = Math.min(1, (38 - hunger) / 30);
    const pulse = Math.sin(time * (7 + urgency * 5)) * 2.4;
    ctx.strokeStyle = `rgba(239, 68, 68, ${(0.5 + urgency * 0.45).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const rx = side * (botHalfW + 6 + pulse);
      ctx.beginPath();
      ctx.arc(
        rx,
        -18,
        6,
        side === -1 ? Math.PI * 0.72 : -Math.PI * 0.28,
        side === -1 ? Math.PI * 1.28 : Math.PI * 0.28
      );
      ctx.stroke();
      if (urgency > 0.45) {
        ctx.beginPath();
        ctx.arc(
          rx + side * 4.5,
          -18,
          8.5,
          side === -1 ? Math.PI * 0.78 : -Math.PI * 0.22,
          side === -1 ? Math.PI * 1.22 : Math.PI * 0.22
        );
        ctx.stroke();
      }
    }
  }

  ctx.restore(); // end torso

  // --- FOREGROUND ARMS & COZY CORNER FOREGROUND PROPS ---
  if (!drawBackArmFirst) {
    draw3DArticulatedArm(
      ctx,
      leftShoulderX,
      shoulderY,
      leftHandX,
      leftHandY,
      sleevePrimary,
      sleeveShadow,
      sleeveHighlight,
      profile.skinTone,
      -1,
      isShortSleeve,
      topStyle
    );
  }

  // Draw Cozy Corner props that sit in front of torso & between hands!
  if (isWatchingVideo) {
    drawRealisticPopcornBucket(ctx, leftHandX + 4 * facing, leftHandY + 2, time);
    if (popLift > 0.15) {
      ctx.save();
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = 'rgba(146, 64, 14, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rightHandX, rightHandY - 5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (isReadingDoc) {
    drawRealistic3DBook(ctx, 0, handYBase - 5, time);
  } else if (isWritingMail) {
    drawDeskCornerFront(
      ctx,
      0,
      handYBase + 14,
      rightHandX,
      rightHandY,
      writeLine,
      writeLineProg,
      isThinkingPause
    );
  }

  draw3DArticulatedArm(
    ctx,
    rightShoulderX,
    shoulderY,
    rightHandX,
    rightHandY,
    sleevePrimary,
    sleeveShadow,
    sleeveHighlight,
    profile.skinTone,
    1,
    isShortSleeve,
    topStyle
  );

  // --- 3D SCULPTED MII HEAD (AUTHENTIC MII MAKER OR REAL PHOTO) ---
  const headMetrics = getHeadMetrics(
    profile.faceMode === 'photo' ? 'oval' : profile.miiFace.headShape
  );
  const headRx = headMetrics.rx;
  const headRy = headMetrics.ry;
  const headCenterY = torsoBaseY - torsoH - (headRy - 4) + chewBob + idleBreath * 1.1;

  const sculptedHeadPath = () => {
    traceHeadShapePath(
      ctx,
      profile.faceMode === 'photo' ? 'oval' : profile.miiFace.headShape,
      headRx,
      headRy
    );
  };

  ctx.save();
  const readingScanX = isReadingDoc ? Math.sin(time * 2.1) * 2.4 : 0;
  const readingNod = isReadingDoc ? 0.1 + Math.sin(time * 1.4) * 0.03 : 0;
  const writeNod = isWritingMail ? (isThinkingPause ? -0.05 : 0.12) : 0;
  const danceHeadBob = isDancing ? Math.sin(beatPhase * Math.PI * 2) * 0.1 : 0;

  ctx.translate(lookX * 3.5 + readingScanX, headCenterY + lookY * 2.5);
  ctx.rotate(
    headTilt +
      readingNod +
      writeNod +
      danceHeadBob +
      (isSleeping ? 0.14 : 0) +
      (isEating ? Math.sin(chewPhase * 12) * 0.05 : 0)
  );

  if (isEating) {
    const chewSq = Math.sin(chewPhase * 12) * 0.04;
    ctx.scale(1 + chewSq, 1 - chewSq);
  }

  drawMiiBackHair(
    ctx,
    profile.hairStyle,
    profile.hairColor,
    headRx,
    headRy,
    facing,
    Boolean(profile.miiFace?.hairFlip)
  );

  // Sculpted 3D ears tucked naturally to the chosen head shape
  draw3DEar(ctx, -headMetrics.earX, headMetrics.earY, -1, profile.skinTone);
  draw3DEar(ctx, headMetrics.earX, headMetrics.earY, 1, profile.skinTone);

  // Clipped head surface (Authentic Mii Maker procedural face OR real photo mode)
  ctx.save();
  sculptedHeadPath();
  const baseSkinGrad = ctx.createRadialGradient(
    -headRx * 0.35,
    -headRy * 0.4,
    5,
    0,
    4,
    headRy * 1.15
  );
  baseSkinGrad.addColorStop(0, shadeHex(profile.skinTone, 24));
  baseSkinGrad.addColorStop(0.65, profile.skinTone);
  baseSkinGrad.addColorStop(1, shadeHex(profile.skinTone, -34));
  ctx.fillStyle = baseSkinGrad;
  ctx.fill();
  ctx.clip();

  const usePhotoFace =
    profile.faceMode === 'photo' &&
    textures.face &&
    textures.face.complete &&
    textures.face.naturalWidth > 0;

  if (usePhotoFace && textures.face) {
    const imgW = textures.face.naturalWidth;
    const imgH = textures.face.naturalHeight;
    const baseSize = Math.max(headRx * 2, headRy * 2);
    const drawScale = profile.crop.scale;

    let drawW: number;
    let drawH: number;
    if (imgW >= imgH) {
      drawH = baseSize * drawScale;
      drawW = (imgW / imgH) * drawH;
    } else {
      drawW = baseSize * drawScale;
      drawH = (imgH / imgW) * drawW;
    }

    const offsetX = profile.crop.offsetX * headRx * 2 + lookX * 2.2;
    const offsetY = profile.crop.offsetY * headRy * 2 + lookY * 1.5;

    ctx.save();
    if (facing === -1) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(
      textures.face,
      -drawW / 2 + (facing === -1 ? -offsetX : offsetX),
      -drawH / 2 + offsetY,
      drawW,
      drawH
    );
    ctx.restore();

    const skinEdgeBlend = ctx.createRadialGradient(
      0,
      0,
      headRx * 0.68,
      0,
      0,
      headRy * 1.06
    );
    skinEdgeBlend.addColorStop(0, 'rgba(0,0,0,0)');
    skinEdgeBlend.addColorStop(0.76, 'rgba(0,0,0,0)');
    skinEdgeBlend.addColorStop(0.95, `${profile.skinTone}99`);
    skinEdgeBlend.addColorStop(1, shadeHex(profile.skinTone, -26));
    ctx.fillStyle = skinEdgeBlend;
    ctx.fillRect(-headRx - 4, -headRy - 4, headRx * 2 + 8, headRy * 2 + 8);
  } else {
    drawMiiFaceFeatures(ctx, profile, {
      rx: headRx,
      ry: headRy,
      lookX,
      lookY,
      blinkAmount: isSleeping ? 0 : blinkAmount,
      mood,
      isEating,
      chewPhase,
      isSleeping,
      energy,
      happiness,
      hunger,
      hygiene,
    });
  }

  // Soft 3D volumetric lighting (warm top-left studio key + realistic cheek/jaw wrap)
  const keySphere = ctx.createRadialGradient(
    -headRx * 0.42,
    -headRy * 0.48,
    headRx * 0.06,
    headRx * 0.06,
    headRy * 0.08,
    headRy * 1.14
  );
  keySphere.addColorStop(0, 'rgba(255, 253, 248, 0.28)');
  keySphere.addColorStop(0.42, 'rgba(255, 255, 255, 0)');
  keySphere.addColorStop(0.8, 'rgba(30, 18, 16, 0.14)');
  keySphere.addColorStop(1, 'rgba(18, 10, 14, 0.30)');
  ctx.fillStyle = keySphere;
  ctx.fillRect(-headRx - 4, -headRy - 4, headRx * 2 + 8, headRy * 2 + 8);

  // Subtle Nintendo soft-ceramic forehead gloss sheen
  const foreheadSheen = ctx.createRadialGradient(
    -headRx * 0.28,
    -headRy * 0.56,
    1,
    -headRx * 0.28,
    -headRy * 0.56,
    14
  );
  foreheadSheen.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  foreheadSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = foreheadSheen;
  ctx.beginPath();
  ctx.ellipse(-headRx * 0.28, -headRy * 0.56, 13, 6.5, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Subtle cool sky rim on far right temple for 3D silhouette separation
  const rimGrad = ctx.createLinearGradient(headRx * 0.54, 0, headRx, 0);
  rimGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
  rimGrad.addColorStop(1, 'rgba(186, 230, 253, 0.28)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(headRx * 0.4, -headRy, headRx, headRy * 2);

  if (isReadingDoc) {
    const lampFaceGlow = ctx.createRadialGradient(-20, 12, 4, -10, 8, 48);
    lampFaceGlow.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
    lampFaceGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = lampFaceGlow;
    ctx.fillRect(-headRx, -headRy, headRx * 2, headRy * 2);
  }

  // Subtle natural cheek warmth + expressive pet blush
  const baseWarmth = Math.max(0.12, blushAmount * 0.44);
  const leftCheek = ctx.createRadialGradient(-16, 9, 1, -16, 9, 10);
  leftCheek.addColorStop(0, `rgba(244, 114, 132, ${baseWarmth.toFixed(3)})`);
  leftCheek.addColorStop(1, 'rgba(244, 114, 132, 0)');
  ctx.fillStyle = leftCheek;
  ctx.beginPath();
  ctx.ellipse(-16, 9, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const rightCheek = ctx.createRadialGradient(16, 9, 1, 16, 9, 10);
  rightCheek.addColorStop(0, `rgba(244, 114, 132, ${baseWarmth.toFixed(3)})`);
  rightCheek.addColorStop(1, 'rgba(244, 114, 132, 0)');
  ctx.fillStyle = rightCheek;
  ctx.beginPath();
  ctx.ellipse(16, 9, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tired dark under-eye rings (Augenringe) when energy < 40 in photo mode too
  if (usePhotoFace && isTired) {
    const tiredAlpha = Math.min(0.45, ((40 - energy) / 40) * 0.45);
    ctx.strokeStyle = `rgba(71, 61, 98, ${tiredAlpha.toFixed(3)})`;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-12, -1, 7.5, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, -1, 7.5, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  }

  if (usePhotoFace && blinkAmount > 0.05 && !isSleeping) {
    ctx.fillStyle = `rgba(232, 184, 153, ${(blinkAmount * 0.65).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(-12, -3, 9.5, 4.2 * blinkAmount, 0, 0, Math.PI * 2);
    ctx.ellipse(12, -3, 9.5, 4.2 * blinkAmount, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (hygiene < 35) {
    ctx.fillStyle = 'rgba(92, 61, 34, 0.48)';
    ctx.beginPath();
    ctx.ellipse(15, 13, 6.5, 4.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isSleeping) {
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-headRx - 2, -4);
    ctx.lineTo(headRx + 2, -4);
    ctx.stroke();

    const maskGrad = ctx.createLinearGradient(-26, -14, 26, 8);
    maskGrad.addColorStop(0, '#476A9E');
    maskGrad.addColorStop(1, '#22385B');
    ctx.fillStyle = maskGrad;
    ctx.beginPath();
    ctx.moveTo(-26, -11);
    ctx.quadraticCurveTo(-13, -17, 0, -10);
    ctx.quadraticCurveTo(13, -17, 26, -11);
    ctx.quadraticCurveTo(28, -1, 22, 6);
    ctx.quadraticCurveTo(11, 9, 0, 3);
    ctx.quadraticCurveTo(-11, 9, -22, 6);
    ctx.quadraticCurveTo(-28, -1, -26, -11);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-12, -3, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, -3, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  if (occlusionShadow > 0.02) {
    ctx.fillStyle = `rgba(15, 23, 42, ${(occlusionShadow * 0.25).toFixed(3)})`;
    ctx.fillRect(-headRx, -headRy, headRx * 2, headRy * 2);
  }

  ctx.restore(); // end head clip

  // Whisper-soft contact contour around head
  sculptedHeadPath();
  ctx.strokeStyle = 'rgba(30, 20, 15, 0.18)';
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Jewelry: Earrings & Piercings
  if (profile.earrings && profile.earrings !== 'none') {
    drawMiiEarrings(
      ctx,
      profile.earrings,
      profile.earringsColor || '#F5C443',
      headMetrics.earX,
      headMetrics.earY,
      profile.miiFace
    );
  }

  drawMiiFrontHair(
    ctx,
    profile.hairStyle,
    profile.hairColor,
    headRx,
    headRy,
    facing,
    Boolean(profile.miiFace?.hairFlip)
  );

  if (!isSleeping && profile.glasses && profile.glasses !== 'none') {
    drawMiiGlasses(
      ctx,
      profile.glasses,
      profile.glassesColor || '#171C26',
      profile.faceMode === 'photo' ? -1 : profile.miiFace.eyeY,
      profile.faceMode === 'photo' ? 12.5 : profile.miiFace.eyeSpacing
    );
  }

  if ((mood === 'hungry' || mood === 'sleepy' || mood === 'critical') && !isSleeping) {
    const dropY = -14 + ((time * 18) % 10);
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#0369A1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(27, dropY - 6);
    ctx.quadraticCurveTo(32, dropY + 1, 27, dropY + 5);
    ctx.quadraticCurveTo(22, dropY + 1, 27, dropY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Subtle floating bored sigh puff ("...") when bored!
  if (isBored && !isEating && !isDancing) {
    const sighFloat = (time * 10) % 14;
    const sighAlpha = Math.sin(((time * 10) % 14) / 14 * Math.PI) * 0.72;
    ctx.save();
    ctx.fillStyle = `rgba(148, 163, 184, ${sighAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(28, -22 - sighFloat, 2.2, 0, Math.PI * 2);
    ctx.arc(33, -24 - sighFloat, 2.8, 0, Math.PI * 2);
    ctx.arc(39, -26 - sighFloat, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (hygiene < 40) {
    const stinkAmt = Math.min(1, (40 - hygiene) / 32);
    ctx.strokeStyle = `rgba(101, 163, 13, ${(0.45 + stinkAmt * 0.45).toFixed(2)})`;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i += 2) {
      const sx = i * 32;
      const sy = -10 - ((time * 14 + (i > 0 ? 6 : 0)) % 14);
      ctx.beginPath();
      ctx.moveTo(sx, sy + 12);
      ctx.quadraticCurveTo(sx + 4, sy + 6, sx, sy);
      ctx.quadraticCurveTo(sx - 4, sy - 6, sx, sy - 10);
      ctx.stroke();
    }
    // Tiny circling flies when very dirty (< 26)
    if (hygiene < 26) {
      for (let f = 0; f < 2; f++) {
        const ang = time * (4.2 + f * 1.3) + f * 3.1;
        const fx = Math.cos(ang) * (headRx + 11);
        const fy = -headRy * 0.45 + Math.sin(ang * 1.7) * 9;
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(fx, fy, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(241, 245, 249, 0.75)';
        ctx.beginPath();
        ctx.ellipse(fx - 1.6, fy - 1.6, 1.8, 0.9, -0.5, 0, Math.PI * 2);
        ctx.ellipse(fx + 1.6, fy - 1.6, 1.8, 0.9, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  if (isSleeping) {
    drawNightcap(ctx, headRx, headRy, time);
  } else if (isDancing) {
    drawMiiHat(ctx, 'headphones', '#2563EB', headRx, headRy, facing);
  } else if (profile.hat !== 'none') {
    drawMiiHat(ctx, profile.hat, profile.hatColor || '#DC2626', headRx, headRy, facing);
  }

  ctx.restore(); // end head
  ctx.restore(); // end buddy
}

/* ==================== ERA GARMENT DETAILS & 3D LIMBS ==================== */

function drawTopGarmentDetails(
  ctx: CanvasRenderingContext2D,
  style: TopStyleId,
  primary: string,
  shadow: string,
  highlight: string,
  torsoH: number,
  topHalfW: number,
  botHalfW: number,
  bodyW: number
): void {
  ctx.save();
  if (style === 'hoodie') {
    // Kangaroo pocket + drawstrings + ribbed hem
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    roundRectPath(ctx, -botHalfW * 0.58, -23, botHalfW * 1.16, 12, 4.5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // Drawstrings hanging from collar
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.82)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4.2, -torsoH + 5);
    ctx.quadraticCurveTo(-5, -torsoH + 15, -4.5, -torsoH + 22);
    ctx.moveTo(4.2, -torsoH + 5);
    ctx.quadraticCurveTo(5, -torsoH + 15, 4.5, -torsoH + 22);
    ctx.stroke();
  } else if (style === 'oversized_tee') {
    // Clean modern minimalist boxy tee crease + chest graphic emblem
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(-topHalfW * 0.9, -torsoH + 12);
    ctx.lineTo(-botHalfW * 0.72, -8);
    ctx.lineTo(-botHalfW * 0.62, -8);
    ctx.lineTo(-topHalfW * 0.78, -torsoH + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(-7 * bodyW, -torsoH * 0.68, 14 * bodyW, 8);
  } else if (style === 'puffer') {
    // 3D horizontal quilted puffer baffles + center zipper
    const rows = 4;
    for (let i = 1; i < rows; i++) {
      const y = -torsoH + (torsoH - 8) * (i / rows);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-botHalfW - 2, y);
      ctx.quadraticCurveTo(0, y + 3.2, botHalfW + 2, y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-botHalfW - 2, y + 2);
      ctx.quadraticCurveTo(0, y + 5.2, botHalfW + 2, y + 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -torsoH + 4);
    ctx.lineTo(0, -7);
    ctx.stroke();
  } else if (style === 'varsity') {
    // 90s College letterman snaps, striped waistband, chest varsity badge
    ctx.fillStyle = '#F8FAFC';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, -torsoH + 12 + i * 8.5, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Embroidered letter patch on left chest
    ctx.fillStyle = '#FEFCE8';
    ctx.strokeStyle = shadow;
    ctx.lineWidth = 1;
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('M', 7.5 * bodyW, -torsoH + 22);
    // Striped varsity bottom rib
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-botHalfW, -12.5, botHalfW * 2, 2.2);
  } else if (style === 'denim_jacket') {
    // 80s/90s structured denim seams, dual chest flap pockets & brass buttons
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.42)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-7.5 * bodyW, -torsoH + 6);
    ctx.lineTo(-9 * bodyW, -8);
    ctx.moveTo(7.5 * bodyW, -torsoH + 6);
    ctx.lineTo(9 * bodyW, -8);
    ctx.stroke();
    // Chest pockets
    for (const s of [-1, 1]) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      roundRectPath(ctx, s * 8.5 * bodyW - 4.5, -torsoH + 15, 9, 8.5, 1.5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.45)';
      ctx.stroke();
    }
    // Center placket & brass buttons
    ctx.fillStyle = '#FBBF24';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, -torsoH + 11 + i * 8.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'flannel') {
    // 90s Grunge plaid check grid woven into top color
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    for (let x = -28; x <= 28; x += 9) {
      ctx.fillRect(x, -torsoH - 4, 3.2, torsoH + 10);
    }
    for (let y = -torsoH; y <= 0; y += 9) {
      ctx.fillRect(-botHalfW - 2, y, botHalfW * 2 + 4, 3.0);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (let x = -24; x <= 28; x += 9) {
      ctx.fillRect(x, -torsoH - 4, 1.2, torsoH + 10);
    }
    // Button placket
    ctx.fillStyle = primary;
    ctx.fillRect(-2.2, -torsoH + 4, 4.4, torsoH - 10);
    ctx.fillStyle = '#F8FAFC';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, -torsoH + 12 + i * 8.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'track_jacket') {
    // 80s/Y2K sporty retro chevron + center zipper
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-botHalfW, -torsoH + 18);
    ctx.lineTo(0, -torsoH + 26);
    ctx.lineTo(botHalfW, -torsoH + 18);
    ctx.lineTo(botHalfW, -torsoH + 22.5);
    ctx.lineTo(0, -torsoH + 30.5);
    ctx.lineTo(-botHalfW, -torsoH + 22.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -torsoH + 4);
    ctx.lineTo(0, -7);
    ctx.stroke();
  } else if (style === 'jersey') {
    // Y2K Sports Jersey chest stripe & bold number
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fillRect(-botHalfW, -torsoH + 16, botHalfW * 2, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('08', 0, -torsoH + 35);
  } else if (style === 'polo') {
    // Preppy folded collar flaps & 2-button placket
    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.moveTo(-9, -torsoH + 4);
    ctx.lineTo(-2, -torsoH + 12);
    ctx.lineTo(-12, -torsoH + 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(9, -torsoH + 4);
    ctx.lineTo(2, -torsoH + 12);
    ctx.lineTo(12, -torsoH + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shadow;
    ctx.fillRect(-2, -torsoH + 7, 4, 13);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -torsoH + 12, 1.3, 0, Math.PI * 2);
    ctx.arc(0, -torsoH + 17, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'suit') {
    // Crisp white dress shirt V-front, tailored lapels & power tie
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-8, -torsoH + 3);
    ctx.lineTo(8, -torsoH + 3);
    ctx.lineTo(0, -torsoH + 26);
    ctx.closePath();
    ctx.fill();
    // Necktie
    ctx.fillStyle = primary === '#1E2430' || primary === '#475569' ? '#DC2626' : '#1E293B';
    ctx.beginPath();
    ctx.moveTo(-2.5, -torsoH + 6);
    ctx.lineTo(2.5, -torsoH + 6);
    ctx.lineTo(3.2, -torsoH + 21);
    ctx.lineTo(0, -torsoH + 25.5);
    ctx.lineTo(-3.2, -torsoH + 21);
    ctx.closePath();
    ctx.fill();
    // Jacket lapels
    ctx.fillStyle = shadeHex(primary, 16);
    ctx.beginPath();
    ctx.moveTo(-8, -torsoH + 3);
    ctx.lineTo(-13.5, -torsoH + 14);
    ctx.lineTo(0, -torsoH + 27);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -torsoH + 3);
    ctx.lineTo(13.5, -torsoH + 14);
    ctx.lineTo(0, -torsoH + 27);
    ctx.closePath();
    ctx.fill();
    // Suit buttons
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(0, -torsoH + 31, 1.7, 0, Math.PI * 2);
    ctx.arc(0, -torsoH + 38, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function draw3DPleatedSkirt(
  ctx: CanvasRenderingContext2D,
  botHalfW: number,
  color: string
): void {
  ctx.save();
  const topW = botHalfW * 0.92;
  const skirtBotW = botHalfW * 1.24;
  const g = ctx.createLinearGradient(-skirtBotW, -4, skirtBotW, 12);
  g.addColorStop(0, shadeHex(color, 26));
  g.addColorStop(0.5, color);
  g.addColorStop(1, shadeHex(color, -34));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-topW, -6);
  ctx.lineTo(topW, -6);
  ctx.lineTo(skirtBotW, 12.5);
  ctx.quadraticCurveTo(0, 15.5, -skirtBotW, 12.5);
  ctx.closePath();
  ctx.fill();

  // Crisp 3D skirt pleats
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.lineWidth = 1.2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * (topW * 0.34), -5);
    ctx.lineTo(i * (skirtBotW * 0.36), 13.5);
    ctx.stroke();
  }
  ctx.restore();
}

function draw3DEar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  side: -1 | 1,
  skinTone: string
): void {
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(-2 * side, -3, 1, 0, 0, 10);
  g.addColorStop(0, shadeHex(skinTone, 20));
  g.addColorStop(0.65, skinTone);
  g.addColorStop(1, shadeHex(skinTone, -34));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, 6.4, 9.2, side * 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Inner ear concha shadow
  ctx.strokeStyle = 'rgba(110, 52, 34, 0.34)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(side * 0.8, 0.8, 3.6, side === 1 ? -0.9 : 2.2, side === 1 ? 1.1 : 4.2);
  ctx.stroke();
  ctx.restore();
}

function draw3DArticulatedArm(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  hx: number,
  hy: number,
  sleevePrimary: string,
  sleeveShadow: string,
  sleeveHighlight: string,
  skinTone: string,
  side: -1 | 1,
  isShortSleeve: boolean,
  topStyle: TopStyleId
): void {
  const midX = (sx + hx) * 0.5 + side * 5.2;
  const midY = (sy + hy) * 0.5 + 4.0;
  // Short sleeves stop near mid-bicep; long sleeves cover smoothly down to wrist!
  const sleeveFrac = isShortSleeve ? 0.44 : 0.82;
  const inv = 1 - sleeveFrac;
  const cuffX = inv * inv * sx + 2 * inv * sleeveFrac * midX + sleeveFrac * sleeveFrac * hx;
  const cuffY = inv * inv * sy + 2 * inv * sleeveFrac * midY + sleeveFrac * sleeveFrac * hy;

  const armWidth = topStyle === 'puffer' || topStyle === 'hoodie' ? 12.6 : 11.2;

  ctx.save();
  ctx.lineCap = 'round';

  // Soft 3D Nintendo shoulder cap blending seamlessly into torso
  const shGrad = ctx.createRadialGradient(sx - 2, sy - 2.5, 1, sx, sy, 8.2);
  shGrad.addColorStop(0, sleeveHighlight);
  shGrad.addColorStop(0.6, sleevePrimary);
  shGrad.addColorStop(1, sleeveShadow);
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.arc(sx, sy, isShortSleeve ? 7.2 : 7.0, 0, Math.PI * 2);
  ctx.fill();

  // Exposed forearm skin (longer for short sleeves, sleek wrist for long sleeves)
  ctx.strokeStyle = shadeHex(skinTone, -28);
  ctx.lineWidth = 7.4;
  ctx.beginPath();
  ctx.moveTo(cuffX, cuffY);
  ctx.lineTo(hx, hy);
  ctx.stroke();

  ctx.strokeStyle = skinTone;
  ctx.lineWidth = 5.6;
  ctx.beginPath();
  ctx.moveTo(cuffX - 0.6, cuffY - 0.7);
  ctx.lineTo(hx - 0.5, hy - 0.5);
  ctx.stroke();

  // Upper/Full Sleeve (3-tone Nintendo 3D cylindrical volume, always matching top!)
  const ctrlX = sx + (midX - sx) * sleeveFrac * 1.15;
  const ctrlY = sy + (midY - sy) * sleeveFrac * 1.15;

  ctx.strokeStyle = sleeveShadow;
  ctx.lineWidth = armWidth;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(ctrlX, ctrlY, cuffX, cuffY);
  ctx.stroke();

  ctx.strokeStyle = sleevePrimary;
  ctx.lineWidth = armWidth - 2.4;
  ctx.beginPath();
  ctx.moveTo(sx - 0.8, sy - 1);
  ctx.quadraticCurveTo(ctrlX - 0.8, ctrlY - 1, cuffX - 0.5, cuffY - 0.6);
  ctx.stroke();

  // Glossy Nintendo studio highlight streak along top of sleeve
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(sx - 1.8, sy - 2.2);
  ctx.quadraticCurveTo(ctrlX - 1.8, ctrlY - 2.2, cuffX - 1.2, cuffY - 1.6);
  ctx.stroke();

  // Sporty white racing stripe along sleeve for 80s/Y2K track jacket
  if (topStyle === 'track_jacket') {
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx + side * 1.2, sy - 1.8);
    ctx.quadraticCurveTo(ctrlX + side * 1.4, ctrlY - 1.4, cuffX + side * 0.8, cuffY - 1.2);
    ctx.stroke();
  }

  // Sculpted 3D Nintendo Mii spherical hand with warm gloss specular & thumb nub
  const handGrad = ctx.createRadialGradient(hx - 2.6, hy - 2.8, 0.8, hx, hy, 8.2);
  handGrad.addColorStop(0, shadeHex(skinTone, 32));
  handGrad.addColorStop(0.58, skinTone);
  handGrad.addColorStop(1, shadeHex(skinTone, -38));
  ctx.fillStyle = handGrad;
  ctx.beginPath();
  ctx.arc(hx, hy, 7.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx - side * 4.6, hy - 1.6, 3.1, 0, Math.PI * 2);
  ctx.fill();
  // Specular highlight dot on Nintendo vinyl hand
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.ellipse(hx - 2.2, hy - 2.6, 2.2, 1.4, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function draw3DLegAndShoe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  swing: number,
  facing: 1 | -1,
  isDangling: boolean,
  pantsStyle: PantsStyleId,
  pantsColor: string,
  skinTone: string,
  pantsTexture: HTMLImageElement | null,
  shoesStyle: ShoesStyleId,
  shoesColor: string,
  legLen: number,
  depthBright = 1,
  hygiene = 100
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((swing * Math.PI) / 180);

  const shoeOffsetX = isDangling ? 0 : facing * 3.2;

  // Draw shoe first when wide baggy/flared pants drape over the top of the shoe!
  const drapesOverShoe = pantsStyle === 'baggy_jeans' || pantsStyle === 'flared';
  if (drapesOverShoe) {
    draw3DShoe(ctx, shoeOffsetX, legLen, facing, shoesStyle, shoesColor);
  }

  // Pants silhouette per era style
  ctx.save();
  if (pantsStyle === 'shorts' || pantsStyle === 'pleated_skirt') {
    // Bare 3D skin-toned lower leg
    const skinGrad = ctx.createLinearGradient(-5, 0, 5, 0);
    skinGrad.addColorStop(0, shadeHex(skinTone, depthBright < 1 ? 0 : 20));
    skinGrad.addColorStop(0.55, depthBright < 1 ? shadeHex(skinTone, -12) : skinTone);
    skinGrad.addColorStop(1, shadeHex(skinTone, -34));
    ctx.fillStyle = skinGrad;
    roundRectPath(ctx, -4.8, -1, 9.6, legLen, 4.5);
    ctx.fill();

    // Cute white ankle sock
    ctx.fillStyle = '#F1F5F9';
    roundRectPath(ctx, -5, legLen - 7, 10, 7, 2);
    ctx.fill();

    if (pantsStyle === 'shorts') {
      const shGrad = ctx.createLinearGradient(-7, 0, 7, 0);
      shGrad.addColorStop(0, shadeHex(pantsColor, depthBright < 1 ? 4 : 26));
      shGrad.addColorStop(0.5, depthBright < 1 ? shadeHex(pantsColor, -10) : pantsColor);
      shGrad.addColorStop(1, shadeHex(pantsColor, -34));
      ctx.fillStyle = shGrad;
      roundRectPath(ctx, -6.8, -2, 13.6, legLen * 0.56, 4.2);
      ctx.fill();
    }
  } else if (pantsStyle === 'baggy_jeans') {
    // Extra-wide loose-fit 90s/2020s Baggy Jeans stacking cleanly over shoes!
    ctx.beginPath();
    ctx.moveTo(-7.2, -2);
    ctx.lineTo(7.2, -2);
    ctx.bezierCurveTo(9.4, legLen * 0.4, 9.6, legLen * 0.78, 8.8, legLen + 1.2);
    ctx.quadraticCurveTo(0, legLen + 3.2, -8.8, legLen + 1.2);
    ctx.bezierCurveTo(-9.6, legLen * 0.78, -9.4, legLen * 0.4, -7.2, -2);
    ctx.closePath();

    const bgGrad = ctx.createLinearGradient(-9, 0, 9, 0);
    bgGrad.addColorStop(0, shadeHex(pantsColor, depthBright < 1 ? 6 : 30));
    bgGrad.addColorStop(0.36, shadeHex(pantsColor, depthBright < 1 ? 2 : 16));
    bgGrad.addColorStop(0.68, depthBright < 1 ? shadeHex(pantsColor, -12) : pantsColor);
    bgGrad.addColorStop(1, shadeHex(pantsColor, -38));
    ctx.fillStyle = bgGrad;
    ctx.fill();

    if (pantsTexture && pantsTexture.complete && pantsTexture.naturalWidth > 0) {
      ctx.clip();
      ctx.drawImage(pantsTexture, -10, -2, 20, legLen + 5);
    }

    // Authentic denim contrast outseam, knee drape fold & stacked cuff crease
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.36)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(facing * 6.5, 0);
    ctx.lineTo(facing * 7.6, legLen);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7.4, legLen - 4.2);
    ctx.quadraticCurveTo(0, legLen - 2.2, 7.4, legLen - 4.2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(-7.6, legLen - 1.2);
    ctx.quadraticCurveTo(0, legLen + 0.6, 7.6, legLen - 1.2);
    ctx.stroke();
  } else if (pantsStyle === 'cargo') {
    // Wide modern Cargo pants with 3D side utility flap pocket
    const cgGrad = ctx.createLinearGradient(-8, 0, 8, 0);
    cgGrad.addColorStop(0, shadeHex(pantsColor, depthBright < 1 ? 4 : 26));
    cgGrad.addColorStop(0.5, depthBright < 1 ? shadeHex(pantsColor, -10) : pantsColor);
    cgGrad.addColorStop(1, shadeHex(pantsColor, -36));
    ctx.fillStyle = cgGrad;
    roundRectPath(ctx, -7.8, -2, 15.6, legLen + 0.5, 4.5);
    ctx.fill();
    // 3D side utility pocket with flap
    ctx.fillStyle = shadeHex(pantsColor, -14);
    roundRectPath(ctx, facing > 0 ? 1.2 : -7.6, legLen * 0.28, 6.4, 8.2, 1.8);
    ctx.fill();
    ctx.fillStyle = shadeHex(pantsColor, 14);
    roundRectPath(ctx, facing > 0 ? 1.0 : -7.8, legLen * 0.28, 6.8, 2.8, 1.2);
    ctx.fill();
  } else if (pantsStyle === 'flared') {
    // 70s Vintage flared bell-bottoms
    ctx.beginPath();
    ctx.moveTo(-5.8, -2);
    ctx.lineTo(5.8, -2);
    ctx.quadraticCurveTo(6.2, legLen * 0.52, 9.5, legLen + 1.2);
    ctx.quadraticCurveTo(0, legLen + 2.8, -9.5, legLen + 1.2);
    ctx.quadraticCurveTo(-6.2, legLen * 0.52, -5.8, -2);
    ctx.closePath();
    const flGrad = ctx.createLinearGradient(-9, 0, 9, 0);
    flGrad.addColorStop(0, shadeHex(pantsColor, depthBright < 1 ? 4 : 28));
    flGrad.addColorStop(0.5, depthBright < 1 ? shadeHex(pantsColor, -10) : pantsColor);
    flGrad.addColorStop(1, shadeHex(pantsColor, -38));
    ctx.fillStyle = flGrad;
    ctx.fill();
  } else if (pantsStyle === 'joggers') {
    // Relaxed joggers tapering into elastic ankle cuff
    ctx.beginPath();
    ctx.moveTo(-6.8, -2);
    ctx.lineTo(6.8, -2);
    ctx.quadraticCurveTo(7.8, legLen * 0.45, 5.2, legLen - 2);
    ctx.lineTo(-5.2, legLen - 2);
    ctx.quadraticCurveTo(-7.8, legLen * 0.45, -6.8, -2);
    ctx.closePath();
    const jgGrad = ctx.createLinearGradient(-7, 0, 7, 0);
    jgGrad.addColorStop(0, shadeHex(pantsColor, depthBright < 1 ? 4 : 26));
    jgGrad.addColorStop(0.52, depthBright < 1 ? shadeHex(pantsColor, -10) : pantsColor);
    jgGrad.addColorStop(1, shadeHex(pantsColor, -36));
    ctx.fillStyle = jgGrad;
    ctx.fill();
    // Ribbed ankle cuff
    ctx.fillStyle = shadeHex(pantsColor, -18);
    roundRectPath(ctx, -5.4, legLen - 4.5, 10.8, 3.8, 1.8);
    ctx.fill();
  } else {
    // Classic Nintendo Mii smooth 3D straight leg or tailored chinos
    roundRectPath(ctx, -6.2, -2, 12.4, legLen, 5.5);
    const legGrad = ctx.createLinearGradient(-6.2, 0, 6.2, 0);
    legGrad.addColorStop(0, shadeHex(pantsColor, depthBright < 1 ? 4 : 28));
    legGrad.addColorStop(0.52, depthBright < 1 ? shadeHex(pantsColor, -10) : pantsColor);
    legGrad.addColorStop(0.9, shadeHex(pantsColor, -36));
    legGrad.addColorStop(1, shadeHex(pantsColor, -18));
    ctx.fillStyle = legGrad;
    ctx.fill();
    if (pantsTexture && pantsTexture.complete && pantsTexture.naturalWidth > 0) {
      ctx.clip();
      ctx.drawImage(pantsTexture, -7, -2, 14, legLen + 2);
    }
    if (pantsStyle === 'chinos') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.lineTo(0, legLen - 3);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(-5.2, legLen - 4.5, 10.4, 1.5);
    }
  }

  // Mud/dirt smudges on pants when dirty
  if (hygiene < 48) {
    const a = Math.min(0.5, ((48 - hygiene) / 40) * 0.52);
    ctx.fillStyle = `rgba(92, 62, 32, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, legLen * 0.65, 4.5, 3.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (!drapesOverShoe) {
    draw3DShoe(ctx, shoeOffsetX, legLen, facing, shoesStyle, shoesColor);
  }
  ctx.restore();
}

function draw3DSeatedLeg(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  side: -1 | 1,
  pantsStyle: PantsStyleId,
  pantsColor: string,
  skinTone: string,
  shoesStyle: ShoesStyleId,
  shoesColor: string
): void {
  ctx.save();
  ctx.translate(x, y);
  const legTint = pantsStyle === 'pleated_skirt' ? skinTone : pantsColor;
  const rx = pantsStyle === 'baggy_jeans' || pantsStyle === 'cargo' ? 9.6 : 8.2;
  const ry = pantsStyle === 'baggy_jeans' ? 6.8 : 5.8;
  const thighGrad = ctx.createRadialGradient(-side * 5, -4, 1, -side * 4, -2, 10);
  thighGrad.addColorStop(0, shadeHex(legTint, 22));
  thighGrad.addColorStop(1, shadeHex(legTint, -30));
  ctx.fillStyle = thighGrad;
  ctx.beginPath();
  ctx.ellipse(-side * 4, -2, rx, ry, side * 0.2, 0, Math.PI * 2);
  ctx.fill();
  draw3DShoe(ctx, side * 2, 1, side, shoesStyle, shoesColor);
  ctx.restore();
}

function draw3DShoe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  style: ShoesStyleId,
  color: string
): void {
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(-3 + facing * 2, -4, 1, facing * 2, 0, 13);
  g.addColorStop(0, shadeHex(color, 44));
  g.addColorStop(0.56, color);
  g.addColorStop(1, shadeHex(color, -44));

  ctx.fillStyle = g;

  if (style === 'boots') {
    roundRectPath(ctx, -8 + facing * 1, -8.5, 16.5, 13.8, 4.8);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    roundRectPath(ctx, -8.8 + facing * 1, 3.0, 18.0, 3.4, 1.5);
    ctx.fill();
  } else if (style === 'chunky') {
    // Modern sculpted chunky streetwear sneaker with thick layered wave midsole!
    ctx.beginPath();
    ctx.ellipse(facing * 2.2, -1.2, 12.2, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    roundRectPath(ctx, -9.8 + facing * 2, 1.5, 20.0, 4.8, 2.4);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(-9.2 + facing * 2, 4.9, 18.8, 1.3);
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.ellipse(facing * 6.8, -2.8, 3.6, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'hightops') {
    // Retro basketball High-Tops with ankle collar & side stripe
    roundRectPath(ctx, -7.2 + facing * 0.8, -9.5, 14.2, 11.5, 3.5);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(facing * 2.5, -0.5, 11.2, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, -8.5 + facing * 2, 2.2, 17.5, 3.2, 1.6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3, -2);
    ctx.lineTo(facing * 5.5, -2.5);
    ctx.stroke();
  } else if (style === 'loafers') {
    // Classic sleek penny loafer
    ctx.beginPath();
    ctx.ellipse(facing * 2.2, 0, 11.2, 5.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shadeHex(color, -32);
    roundRectPath(ctx, -8 + facing * 2, 2.8, 16.5, 2.4, 1.2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(facing * 4.5, -2.4, 4.2, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'slippers') {
    ctx.beginPath();
    ctx.ellipse(facing * 2, 0.5, 11.5, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    roundRectPath(ctx, -3 + facing * 2, -4.2, 7.5, 5.5, 2.2);
    ctx.fill();
  } else {
    // Sculpted 3D sneaker / runner silhouette with cushioned white midsole & laces
    ctx.beginPath();
    ctx.ellipse(facing * 2, -0.5, 11, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F8FAFC';
    roundRectPath(ctx, -8.5 + facing * 2, 2.2, 17.5, 3.4, 1.8);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(-8 + facing * 2, 4.6, 16.5, 1.1);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(facing * 1, -4.2);
    ctx.lineTo(facing * 4.5, -3.4);
    ctx.moveTo(facing * 3, -2.8);
    ctx.lineTo(facing * 6.2, -2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(facing * 6.5, -2.2, 3.2, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ==================== COZY LITTLE CORNER VIGNETTES ("Seine kleine Ecke") ==================== */

function drawCozySleepCushion(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number
): void {
  ctx.save();
  ctx.translate(x, groundY - 7 * scale);
  ctx.scale(scale, scale);
  const g = ctx.createLinearGradient(0, -14, 0, 10);
  g.addColorStop(0, '#476999');
  g.addColorStop(0.5, '#2A4365');
  g.addColorStop(1, '#17253B');
  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
  ctx.lineWidth = 1.8;
  roundRectPath(ctx, -48, -13, 96, 23, 11.5);
  ctx.fill();
  ctx.stroke();

  // Soft tufted highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  roundRectPath(ctx, -38, -9, 76, 6, 3);
  ctx.fill();
  ctx.restore();
}

function drawReadingCornerBack(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  facing: 1 | -1,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Warm radial amber glow from the cozy reading lamp!
  const lampX = -facing * 44;
  const lampGlow = ctx.createRadialGradient(lampX, -58, 6, lampX + facing * 14, -44, 92);
  lampGlow.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
  lampGlow.addColorStop(0.5, 'rgba(251, 191, 36, 0.16)');
  lampGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath();
  ctx.arc(lampX + facing * 14, -44, 92, 0, Math.PI * 2);
  ctx.fill();

  // Miniature warm desk reading lamp beside beanbag
  ctx.save();
  ctx.translate(lampX, 0);
  // Base
  ctx.fillStyle = '#78350F';
  ctx.beginPath();
  ctx.ellipse(0, -2, 11, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Arched brass neck
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.quadraticCurveTo(-facing * 6, -48, facing * 8, -58);
  ctx.stroke();
  // Lamp shade
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.6)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(facing * 1, -63);
  ctx.lineTo(facing * 16, -60);
  ctx.lineTo(facing * 20, -48);
  ctx.lineTo(facing * 4, -50);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Plush 3D Beanbag (Sitzsack) behind & under buddy
  const bagGrad = ctx.createRadialGradient(-12, -32, 6, 0, -18, 46);
  bagGrad.addColorStop(0, '#E07A5F');
  bagGrad.addColorStop(0.65, '#B8543B');
  bagGrad.addColorStop(1, '#7C3220');
  ctx.fillStyle = bagGrad;
  ctx.strokeStyle = 'rgba(60, 20, 12, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-36, -2);
  ctx.quadraticCurveTo(-44, -26, -26, -42);
  ctx.quadraticCurveTo(0, -52, 26, -42);
  ctx.quadraticCurveTo(44, -26, 36, -2);
  ctx.quadraticCurveTo(0, 5, -36, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Steaming ceramic tea mug on the other side!
  const mugX = facing * 42;
  ctx.save();
  ctx.translate(mugX, -8);
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1.3;
  roundRectPath(ctx, -7, -6, 14, 13, 3);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(7, 0, 3.5, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();
  // Rising steam wisps
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 1.5;
  const steam = Math.sin(time * 3) * 2;
  ctx.beginPath();
  ctx.moveTo(-2, -9);
  ctx.quadraticCurveTo(-2 + steam, -16, -2 - steam, -21);
  ctx.moveTo(3, -9);
  ctx.quadraticCurveTo(3 - steam, -15, 3 + steam, -20);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawRealistic3DBook(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);

  // Soft shadow cast onto lap
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 15, 24, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hardcover leather binding (deep navy/burgundy 3D cover)
  const coverGrad = ctx.createLinearGradient(-26, -12, 26, 14);
  coverGrad.addColorStop(0, '#1E40AF');
  coverGrad.addColorStop(0.5, '#1E3A8A');
  coverGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = coverGrad;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-26, -9);
  ctx.quadraticCurveTo(-12, -13, 0, -7);
  ctx.quadraticCurveTo(12, -13, 26, -9);
  ctx.lineTo(25, 13);
  ctx.quadraticCurveTo(12, 9, 0, 14);
  ctx.quadraticCurveTo(-12, 9, -25, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stacked paper edges (gives genuine 3D book thickness!)
  ctx.fillStyle = '#E2D9C5';
  ctx.beginPath();
  ctx.moveTo(-23, 10);
  ctx.quadraticCurveTo(-11, 7, 0, 12);
  ctx.quadraticCurveTo(11, 7, 23, 10);
  ctx.lineTo(23, 12.5);
  ctx.quadraticCurveTo(11, 9.5, 0, 14);
  ctx.quadraticCurveTo(-11, 9.5, -23, 12.5);
  ctx.closePath();
  ctx.fill();

  // Curved cream pages with realistic center gutter shadow!
  const pageGrad = ctx.createLinearGradient(-23, 0, 23, 0);
  pageGrad.addColorStop(0, '#FFFDF7');
  pageGrad.addColorStop(0.42, '#F7F1E1');
  pageGrad.addColorStop(0.5, '#D4C7AD'); // deep center spine fold
  pageGrad.addColorStop(0.58, '#F7F1E1');
  pageGrad.addColorStop(1, '#FFFDF7');

  ctx.fillStyle = pageGrad;
  ctx.strokeStyle = 'rgba(120, 100, 75, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-23, -10);
  ctx.quadraticCurveTo(-11, -15, 0, -8);
  ctx.quadraticCurveTo(11, -15, 23, -10);
  ctx.lineTo(22, 10);
  ctx.quadraticCurveTo(11, 6, 0, 11.5);
  ctx.quadraticCurveTo(-11, 6, -22, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fine printed typography lines on left & right pages
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.55)';
  ctx.lineWidth = 1.1;
  for (let ly = -5; ly <= 5; ly += 3.2) {
    ctx.beginPath();
    ctx.moveTo(-19, ly);
    ctx.quadraticCurveTo(-11, ly - 1.5, -3.5, ly + 0.5);
    ctx.moveTo(3.5, ly + 0.5);
    ctx.quadraticCurveTo(11, ly - 1.5, 19, ly);
    ctx.stroke();
  }

  // Smooth realistic 3D page-turning sweep!
  const turnCycle = (time * 0.34) % 1;
  if (turnCycle > 0.72) {
    const p = (turnCycle - 0.72) / 0.28; // 0 -> 1 right-to-left page flip
    const tipX = 21 - p * 42;
    const archY = -12 - Math.sin(p * Math.PI) * 14;
    ctx.fillStyle = 'rgba(255, 251, 235, 0.94)';
    ctx.strokeStyle = 'rgba(120, 100, 75, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.quadraticCurveTo(tipX * 0.5, archY, tipX, -9 + Math.sin(p * Math.PI) * 3);
    ctx.lineTo(tipX * 0.95, 10);
    ctx.quadraticCurveTo(tipX * 0.45, 7, 0, 11.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Red silk bookmark ribbon hanging below spine
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.moveTo(-1.5, 11);
  ctx.lineTo(2, 11);
  ctx.lineTo(2.5, 19);
  ctx.lineTo(0.2, 16.5);
  ctx.lineTo(-2, 19);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawCinemaCornerBack(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  facing: 1 | -1
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Cozy plush dark-navy cinema lounge cushion
  const g = ctx.createRadialGradient(-10, -24, 5, 0, -14, 44);
  g.addColorStop(0, '#475569');
  g.addColorStop(0.65, '#1E293B');
  g.addColorStop(1, '#0F172A');
  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 1.6;
  roundRectPath(ctx, -38, -32, 76, 33, 14);
  ctx.fill();
  ctx.stroke();

  // Ice-cold Weißes Monster resting right beside his cinema seat!
  drawFoodItem(ctx, 'white_monster', facing * 42, -13, 0.78, 0);
  ctx.restore();
}

function drawRealisticPopcornBucket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);

  // Bumpy 3D golden popcorn mound
  const puffs = [
    [-10, -12, 5.2],
    [-3, -16, 6.0],
    [5, -14, 5.5],
    [10, -10, 4.6],
    [0, -11, 5.2],
    [-6, -9, 4.5],
  ];
  for (const [px, py, pr] of puffs) {
    const pg = ctx.createRadialGradient(px - 1.5, py - 1.5, 1, px, py, pr);
    pg.addColorStop(0, '#FFFBEB');
    pg.addColorStop(0.6, '#FEF08A');
    pg.addColorStop(1, '#CA8A04');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py + Math.sin(time * 5 + px) * 0.4, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3D curved striped cinema tub
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-14, -10);
  ctx.lineTo(14, -10);
  ctx.lineTo(10, 15);
  ctx.quadraticCurveTo(0, 17, -10, 15);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.clip();

  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-14, -10, 6, 28);
  ctx.fillRect(-2.5, -10, 5.5, 28);
  ctx.fillRect(8.5, -10, 6, 28);

  // Cylindrical 3D shading across tub
  const shade = ctx.createLinearGradient(-14, 0, 14, 0);
  shade.addColorStop(0, 'rgba(255,255,255,0.22)');
  shade.addColorStop(0.6, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(15,23,42,0.34)');
  ctx.fillStyle = shade;
  ctx.fillRect(-15, -12, 30, 32);
  ctx.restore();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-14, -10);
  ctx.lineTo(14, -10);
  ctx.lineTo(10, 15);
  ctx.quadraticCurveTo(0, 17, -10, 15);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawDeskCornerBack(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  facing: 1 | -1
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Cozy cushioned desk stool behind buddy
  const sg = ctx.createLinearGradient(-22, -24, 22, -4);
  sg.addColorStop(0, '#475569');
  sg.addColorStop(1, '#1E293B');
  ctx.fillStyle = sg;
  roundRectPath(ctx, -22, -20, 44, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#64748B';
  ctx.fillRect(-4, -8, 8, 8);
  ctx.fillRect(-14, -2, 28, 3);

  // Small desk plant beside his writing nook
  ctx.save();
  ctx.translate(-facing * 44, -2);
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.moveTo(-8, -11);
  ctx.lineTo(8, -11);
  ctx.lineTo(6, 0);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.ellipse(-4, -17, 4, 8, -0.35, 0, Math.PI * 2);
  ctx.ellipse(4, -16, 4, 7, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawDeskCornerFront(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  penX: number,
  penY: number,
  writeLine: number,
  writeLineProg: number,
  isThinkingPause: boolean
): void {
  ctx.save();
  ctx.translate(x, y);

  // Miniature 3D wooden writing desk top in perspective
  const deskGrad = ctx.createLinearGradient(-42, -16, 42, 4);
  deskGrad.addColorStop(0, '#D9A066');
  deskGrad.addColorStop(0.5, '#B87A42');
  deskGrad.addColorStop(1, '#8C5628');
  ctx.fillStyle = deskGrad;
  ctx.strokeStyle = 'rgba(66, 32, 6, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-36, -15);
  ctx.lineTo(36, -15);
  ctx.lineTo(42, 0);
  ctx.lineTo(-42, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Desk front thickness edge
  ctx.fillStyle = '#78441C';
  ctx.fillRect(-42, 0, 84, 5);
  // Desk legs
  ctx.fillStyle = '#5C3314';
  ctx.fillRect(-37, 5, 5, 22);
  ctx.fillRect(32, 5, 5, 22);

  // Tilted crisp white stationery sheet on the desk!
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-18, -13);
  ctx.lineTo(14, -13);
  ctx.lineTo(18, -2);
  ctx.lineTo(-14, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Progressive blue ink lines appearing as he writes!
  ctx.strokeStyle = '#2563EB';
  ctx.lineWidth = 1.2;
  for (let l = 0; l < 3; l++) {
    const lineY = -10.5 + l * 3;
    let progress = 0;
    if (isThinkingPause || l < writeLine) progress = 1;
    else if (l === writeLine) progress = writeLineProg;
    if (progress > 0.05) {
      ctx.beginPath();
      ctx.moveTo(-12 + l, lineY);
      ctx.lineTo(-12 + l + progress * 22, lineY);
      ctx.stroke();
    }
  }

  // Tiny coffee mug on desk right corner
  ctx.fillStyle = '#F8FAFC';
  roundRectPath(ctx, 22, -16, 9, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#78350F';
  ctx.fillRect(23.5, -15, 6, 2.5);

  ctx.restore();

  // Sleek 3D metallic fountain pen held in right hand!
  ctx.save();
  ctx.translate(penX, penY);
  ctx.rotate(isThinkingPause ? -1.1 : -0.62);
  const penGrad = ctx.createLinearGradient(-3, 0, 3, 0);
  penGrad.addColorStop(0, '#60A5FA');
  penGrad.addColorStop(0.5, '#1D4ED8');
  penGrad.addColorStop(1, '#1E3A8A');
  ctx.fillStyle = penGrad;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 1.1;
  roundRectPath(ctx, -2.6, -20, 5.2, 22, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(-2.5, 2);
  ctx.lineTo(2.5, 2);
  ctx.lineTo(0, 8.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMusicCornerBack(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  beatPhase: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const thump = 1 + Math.pow(Math.max(0, Math.cos(beatPhase * Math.PI * 2)), 4) * 0.14;

  // Two pulsing miniature 3D studio speakers on left & right!
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 46, -20);
    ctx.scale(thump, thump);

    const boxGrad = ctx.createLinearGradient(-12, -18, 12, 18);
    boxGrad.addColorStop(0, '#334155');
    boxGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = boxGrad;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, -12, -18, 24, 36, 4);
    ctx.fill();
    ctx.stroke();

    // Tweeter
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.arc(0, -9, 4, 0, Math.PI * 2);
    ctx.fill();

    // Pulsing golden/cyan woofer cone
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 5, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, 5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

/* ==================== NIGHTCAP (SLEEP) ==================== */

function drawNightcap(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  time: number
): void {
  ctx.save();
  ctx.translate(0, -ry + 6);
  const bob = Math.sin(time * 2.2) * 3;

  const g = ctx.createLinearGradient(-20, -24, 30, 6);
  g.addColorStop(0, '#4E7EC2');
  g.addColorStop(1, '#264473');
  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.85, 6);
  ctx.quadraticCurveTo(-8, -32, 34, -14 + bob);
  ctx.quadraticCurveTo(18, -6, rx * 0.85, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  roundRectPath(ctx, -rx * 0.92, -1, rx * 1.84, 11, 5.5);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(36, -13 + bob, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}



/* ==================== 8 REALISTIC 3D FOODS & DRINKS (STARRING WEISSES MONSTER!) ==================== */

export function drawFoodItem(
  ctx: CanvasRenderingContext2D,
  kind: FoodId,
  x: number,
  y: number,
  scale = 1,
  rotation = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
  ctx.lineWidth = 1.6;

  if (kind === 'white_monster') {
    // Iconic 3D Frosted White Monster Energy Can (Zero Ultra aesthetic!)
    // Metallic cylindrical body
    const canGrad = ctx.createLinearGradient(-10, 0, 10, 0);
    canGrad.addColorStop(0, '#F1F5F9');
    canGrad.addColorStop(0.32, '#FFFFFF');
    canGrad.addColorStop(0.7, '#E2E8F0');
    canGrad.addColorStop(1, '#94A3B8');

    ctx.fillStyle = canGrad;
    roundRectPath(ctx, -10, -17, 20, 34, 4);
    ctx.fill();
    ctx.stroke();

    // Subtle embossed metallic silver neck & rim at top
    const topGrad = ctx.createLinearGradient(-9, -18, 9, -14);
    topGrad.addColorStop(0, '#E2E8F0');
    topGrad.addColorStop(0.5, '#FFFFFF');
    topGrad.addColorStop(1, '#64748B');
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.ellipse(0, -16.5, 9, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Silver embossed band
    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.fillRect(-9.5, -10, 19, 3);
    ctx.fillRect(-9.5, 11, 19, 3);

    // Iconic pale-silver / icy-emerald triple claw emblem on center of can!
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4.5, -5.5);
    ctx.quadraticCurveTo(-3.5, 1, -4, 7.5);
    ctx.moveTo(0, -6.5);
    ctx.quadraticCurveTo(0.8, 1, 0, 8.5);
    ctx.moveTo(4.5, -5.5);
    ctx.quadraticCurveTo(4.8, 1, 4, 7.5);
    ctx.stroke();

    // Glossy specular strip + icy condensation droplets
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(-6.5, -13, 2.2, 26);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
    ctx.beginPath();
    ctx.arc(6, -6, 1.3, 0, Math.PI * 2);
    ctx.arc(-5, 6, 1.2, 0, Math.PI * 2);
    ctx.arc(5, 4, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'currywurst') {
    // Classic German white paper snack tray with Currywurst & golden fries!
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-18, -3);
    ctx.lineTo(18, -3);
    ctx.lineTo(14, 12);
    ctx.lineTo(-14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Golden fries peeking out right
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(3 + i * 3, -12 + (i % 2) * 2, 2.8, 12);
      ctx.strokeRect(3 + i * 3, -12 + (i % 2) * 2, 2.8, 12);
    }

    // Sliced grilled bratwurst pieces + spicy red curry ketchup
    ctx.fillStyle = '#9A3412';
    for (let i = -2; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(i * 5 - 2, -2, 4.2, 3.2, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.ellipse(-4, -2, 11, 4.2, -0.05, 0, Math.PI * 2);
    ctx.fill();
    // Curry spice dust
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-9, -4, 2, 2);
    ctx.fillRect(-3, -2, 2, 2);
    ctx.fillRect(1, -4, 2, 2);
    // Wooden Pikser fork
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-16, -15);
    ctx.stroke();
  } else if (kind === 'ramen') {
    // Steaming ceramic ramen bowl
    const bowlGrad = ctx.createLinearGradient(-16, 0, 16, 14);
    bowlGrad.addColorStop(0, '#334155');
    bowlGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = bowlGrad;
    ctx.beginPath();
    ctx.arc(0, -1, 16, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rich golden broth & noodles
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.ellipse(0, -2, 15, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft-boiled egg half
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(5, -3, 5.5, 4, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(5, -3, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Nori sheet + chopsticks
    ctx.fillStyle = '#14532D';
    ctx.fillRect(-13, -11, 7, 8);
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(15, -14);
    ctx.moveTo(-4, -2);
    ctx.lineTo(16, -10);
    ctx.stroke();
  } else if (kind === 'donut') {
    // 3D glazed ring donut with sprinkles
    const dough = ctx.createRadialGradient(-4, -4, 2, 0, 0, 15);
    dough.addColorStop(0, '#FDE68A');
    dough.addColorStop(1, '#B45309');
    ctx.fillStyle = dough;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rich chocolate/pink glaze
    const glaze = ctx.createRadialGradient(-4, -5, 2, 0, 0, 12);
    glaze.addColorStop(0, '#78350F');
    glaze.addColorStop(1, '#451A03');
    ctx.fillStyle = glaze;
    ctx.beginPath();
    ctx.arc(0, -1, 11.5, 0, Math.PI * 2);
    ctx.fill();

    // Center donut hole
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Colorful sprinkles
    const spr: [number, number, string][] = [
      [-7, -4, '#F43F5E'],
      [6, -6, '#38BDF8'],
      [7, 4, '#FACC15'],
      [-6, 6, '#4ADE80'],
      [0, -8, '#FFFFFF'],
    ];
    for (const [sx, sy, sc] of spr) {
      ctx.fillStyle = sc;
      ctx.fillRect(sx, sy, 3, 1.8);
    }
  } else if (kind === 'apple') {
    const ag = ctx.createRadialGradient(-5, -3, 2, 0, 2, 14);
    ag.addColorStop(0, '#FB7185');
    ag.addColorStop(0.55, '#E11D48');
    ag.addColorStop(1, '#881337');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.ellipse(0, 2, 13.5, 12.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.beginPath();
    ctx.ellipse(-5, -3, 3.2, 5.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.quadraticCurveTo(2, -16, 4, -17);
    ctx.stroke();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.ellipse(7, -13, 5.5, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'pretzel') {
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-7, -2, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7, -2, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-13, 3);
    ctx.quadraticCurveTo(0, 14, 13, 3);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-10, -6, 2.5, 2.5);
    ctx.fillRect(6, -7, 2.5, 2.5);
    ctx.fillRect(-1, 6, 2.5, 2.5);
  } else if (kind === 'doener') {
    const bg = ctx.createLinearGradient(-16, -4, 16, 16);
    bg.addColorStop(0, '#FDE047');
    bg.addColorStop(1, '#CA8A04');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-18, -3);
    ctx.quadraticCurveTo(0, 22, 18, -3);
    ctx.quadraticCurveTo(0, -10, -18, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(-9, -6, 5.5, 0, Math.PI * 2);
    ctx.arc(0, -8, 6, 0, Math.PI * 2);
    ctx.arc(9, -6, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7C2D12';
    ctx.beginPath();
    ctx.ellipse(-4, -5, 5, 3.2, 0.2, 0, Math.PI * 2);
    ctx.ellipse(5, -4, 5, 3.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(1, -9, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-13, 3);
    ctx.lineTo(13, 3);
    ctx.lineTo(7, 15);
    ctx.lineTo(-7, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'pizza') {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-16, -11);
    ctx.lineTo(16, -11);
    ctx.lineTo(0, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D97706';
    roundRectPath(ctx, -18, -16, 36, 7, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(-5, -3, 3.5, 0, Math.PI * 2);
    ctx.arc(5, -2, 3.5, 0, Math.PI * 2);
    ctx.arc(0, 6, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'dry_bread') {
    // Sad, stale, dry grayish-tan crispbread with cracks & crumbs
    const dg = ctx.createLinearGradient(-14, -10, 14, 12);
    dg.addColorStop(0, '#C4B59D');
    dg.addColorStop(0.6, '#9C8C73');
    dg.addColorStop(1, '#756651');
    ctx.fillStyle = dg;
    ctx.strokeStyle = 'rgba(45, 36, 26, 0.72)';
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, -15, -10, 30, 20, 3.5);
    ctx.fill();
    ctx.stroke();

    // Dry stale dimples / holes
    ctx.fillStyle = '#6B5D4A';
    const holes: [number, number][] = [
      [-9, -5],
      [-2, -5],
      [6, -4],
      [-7, 2],
      [1, 3],
      [9, 4],
    ];
    for (const [hx, hy] of holes) {
      ctx.beginPath();
      ctx.arc(hx, hy, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sad dry crack across the middle
    ctx.strokeStyle = '#574B3B';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4, -9);
    ctx.lineTo(-1, -2);
    ctx.lineTo(4, 2);
    ctx.lineTo(2, 9);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPlayBall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  groundY: number
): void {
  const h = Math.max(0, groundY - (y + radius));
  const s = Math.max(0.3, 1 - h / 260);
  ctx.fillStyle = `rgba(15, 23, 42, ${(0.28 * s).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(x + 4, groundY - 2, radius * 0.95 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.save();
  ctx.clip();

  const colors = ['#EF4444', '#F8FAFC', '#2563EB', '#F8FAFC', '#FACC15', '#F8FAFC'];
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius + 2, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.28, 0, Math.PI * 2);
  ctx.fill();

  // 3D spherical lighting on ball
  const bg = ctx.createRadialGradient(-radius * 0.35, -radius * 0.35, 2, 0, 0, radius);
  bg.addColorStop(0, 'rgba(255,255,255,0.45)');
  bg.addColorStop(0.6, 'rgba(255,255,255,0)');
  bg.addColorStop(1, 'rgba(15,23,42,0.34)');
  ctx.fillStyle = bg;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.restore();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawSpongeCursor(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.22);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.arc(-14, -8, 7, 0, Math.PI * 2);
  ctx.arc(14, -10, 6, 0, Math.PI * 2);
  ctx.arc(12, 10, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.8;
  roundRectPath(ctx, -20, -13, 40, 26, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#16A34A';
  roundRectPath(ctx, -20, -13, 40, 7, 4);
  ctx.fill();

  ctx.fillStyle = '#CA8A04';
  ctx.beginPath();
  ctx.arc(-9, 2, 2.4, 0, Math.PI * 2);
  ctx.arc(2, 5, 2, 0, Math.PI * 2);
  ctx.arc(11, 1, 2.6, 0, Math.PI * 2);
  ctx.arc(-2, -1, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  canvasWidth: number
): void {
  ctx.save();
  ctx.font = '600 12.5px "Plus Jakarta Sans", system-ui, sans-serif';

  // Clean word-wrapping (max 240px per line, never horizontally squished!)
  const maxTextW = Math.min(244, canvasWidth - 52);
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxTextW && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const lineHeight = 16.5;
  const measuredW = Math.max(...lines.map((l) => ctx.measureText(l).width), 48);
  const padX = 14;
  const padY = 9;
  const w = Math.min(maxTextW + padX * 2, measuredW + padX * 2);
  const h = lines.length * lineHeight + padY * 2 - 2;
  const radius = Math.min(14, h / 2);

  const clampedX = Math.max(w / 2 + 12, Math.min(canvasWidth - w / 2 - 12, x));
  const clampedY = Math.max(h + 14, y);
  const left = clampedX - w / 2;
  const top = clampedY - h;
  const tailX = Math.max(left + 18, Math.min(left + w - 18, x));

  // Pearlescent Nintendo Wii floating bubble with soft ambient shadow
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 6;

  const bubbleGrad = ctx.createLinearGradient(0, top, 0, clampedY);
  bubbleGrad.addColorStop(0, '#FFFFFF');
  bubbleGrad.addColorStop(1, '#F2F9FF');
  ctx.fillStyle = bubbleGrad;

  roundRectPath(ctx, left, top, w, h, radius);
  ctx.fill();

  // Curved organic speech pointer tail
  ctx.beginPath();
  ctx.moveTo(tailX - 6.5, clampedY - 2);
  ctx.quadraticCurveTo(tailX - 1.5, clampedY + 5, tailX, clampedY + 8.5);
  ctx.quadraticCurveTo(tailX + 2.5, clampedY + 4.5, tailX + 7, clampedY - 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Crisp Wii sky-tinted hairline border
  ctx.strokeStyle = 'rgba(14, 165, 233, 0.34)';
  ctx.lineWidth = 1.4;
  roundRectPath(ctx, left, top, w, h, radius);
  ctx.stroke();

  // Subtle top glossy highlight inside bubble
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(left + radius, top + 1.5);
  ctx.lineTo(left + w - radius, top + 1.5);
  ctx.stroke();

  // Re-fill tail interior seamlessly over bottom border
  ctx.fillStyle = '#F2F9FF';
  ctx.beginPath();
  ctx.moveTo(tailX - 5.5, clampedY - 2);
  ctx.quadraticCurveTo(tailX - 1, clampedY + 4.5, tailX, clampedY + 7.5);
  ctx.quadraticCurveTo(tailX + 2, clampedY + 4, tailX + 6, clampedY - 2);
  ctx.closePath();
  ctx.fill();

  // Crisp centered multi-line text
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const startY = top + padY + lineHeight / 2 - 1;
  lines.forEach((line, idx) => {
    ctx.fillText(line, clampedX, startY + idx * lineHeight);
  });
  ctx.restore();
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);

    if (p.kind === 'heart') {
      const s = p.size * (0.7 + 0.3 * alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.45);
      ctx.bezierCurveTo(-s, -s * 0.25, -s * 0.55, -s, 0, -s * 0.38);
      ctx.bezierCurveTo(s * 0.55, -s, s, -s * 0.25, 0, s * 0.45);
      ctx.fill();
    } else if (p.kind === 'bubble' || p.kind === 'fizz') {
      ctx.fillStyle =
        p.kind === 'fizz'
          ? 'rgba(224, 242, 254, 0.85)'
          : 'rgba(224, 242, 254, 0.55)';
      ctx.strokeStyle =
        p.kind === 'fizz'
          ? 'rgba(167, 243, 208, 0.95)'
          : 'rgba(56, 189, 248, 0.9)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'sparkle') {
      const s = p.size;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.28, -s * 0.28);
      ctx.lineTo(s, 0);
      ctx.lineTo(s * 0.28, s * 0.28);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.28, s * 0.28);
      ctx.lineTo(-s, 0);
      ctx.lineTo(-s * 0.28, -s * 0.28);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'zzz') {
      ctx.font = `700 ${Math.round(p.size)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#E0F2FE';
      ctx.strokeStyle = '#1E3A5F';
      ctx.lineWidth = 2.5;
      ctx.strokeText('Z', 0, 0);
      ctx.fillText('Z', 0, 0);
    } else if (p.kind === 'note') {
      ctx.font = `700 ${Math.round(p.size)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      const glyph = p.size > 15 ? '♫' : '♪';
      ctx.strokeText(glyph, 0, 0);
      ctx.fillText(glyph, 0, 0);
    } else if (p.kind === 'popcorn') {
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(-1.8, 0, p.size * 0.65, 0, Math.PI * 2);
      ctx.arc(1.8, -1, p.size * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'paper') {
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-p.size, -p.size * 0.4);
      ctx.lineTo(0, -p.size);
      ctx.lineTo(p.size, -p.size * 0.2);
      ctx.lineTo(p.size * 0.6, p.size);
      ctx.lineTo(-p.size * 0.7, p.size * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = 'rgba(241, 245, 249, 0.55)';
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'drop') {
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.42, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'coin') {
      // Gleaming 3D gold coin + floating +€ text!
      ctx.rotate(-p.rotation); // keep coin & text upright
      const r = p.size * 0.65;
      const cg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r);
      cg.addColorStop(0, '#FEF08A');
      cg.addColorStop(0.55, '#FACC15');
      cg.addColorStop(1, '#B45309');
      ctx.fillStyle = cg;
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-10, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350F';
      ctx.font = `800 ${Math.round(r * 1.15)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', -10, 0.5);

      if (p.label) {
        ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.lineWidth = 3;
        ctx.strokeText(p.label, 1, 0.5);
        ctx.fillStyle = '#FEF08A';
        ctx.fillText(p.label, 1, 0.5);
      }
    } else if (p.kind === 'confetti') {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawCozyRoomBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  isSleeping: boolean
): void {
  const wallGrad = ctx.createLinearGradient(0, 0, 0, height);
  if (isSleeping) {
    wallGrad.addColorStop(0, '#1E293B');
    wallGrad.addColorStop(1, '#283548');
  } else {
    wallGrad.addColorStop(0, '#F1F5F9');
    wallGrad.addColorStop(1, '#E2E8F0');
  }
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, width, height);

  const winW = Math.min(132, width * 0.42);
  const winH = Math.min(96, height * 0.36);
  const winX = width * 0.5 - winW / 2;
  const winY = 24;

  ctx.fillStyle = isSleeping ? '#0F172A' : '#7DD3FC';
  roundRectPath(ctx, winX, winY, winW, winH, 8);
  ctx.fill();

  if (isSleeping) {
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.arc(winX + winW * 0.7, winY + winH * 0.34, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(winX + winW * 0.7 + 5, winY + winH * 0.34 - 2, 10, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(winX + winW * 0.75, winY + winH * 0.3, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(winX + winW * 0.28, winY + winH * 0.45, 11, 0, Math.PI * 2);
    ctx.arc(winX + winW * 0.39, winY + winH * 0.42, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = isSleeping ? '#475569' : '#FFFFFF';
  ctx.lineWidth = 4;
  roundRectPath(ctx, winX, winY, winW, winH, 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(winX + winW / 2, winY);
  ctx.lineTo(winX + winW / 2, winY + winH);
  ctx.moveTo(winX, winY + winH / 2);
  ctx.lineTo(winX + winW, winY + winH / 2);
  ctx.stroke();

  const floorY = height - 42;
  ctx.fillStyle = isSleeping ? '#3F2E21' : '#C69363';
  ctx.fillRect(0, floorY, width, height - floorY);
  ctx.fillStyle = isSleeping ? '#2A1E15' : '#A97849';
  ctx.fillRect(0, floorY, width, 4);

  ctx.strokeStyle = isSleeping ? 'rgba(0,0,0,0.22)' : 'rgba(120, 70, 28, 0.22)';
  ctx.lineWidth = 1.2;
  for (let px = 40; px < width; px += 64) {
    ctx.beginPath();
    ctx.moveTo(px, floorY + 4);
    ctx.lineTo(px - 18, height);
    ctx.stroke();
  }
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
