import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { soundEngine } from '../audio';
import {
  ACTIVITY_COIN_REWARDS,
  FOODS,
  IDLE_COIN_AMOUNT,
  IDLE_COIN_INTERVAL_SEC,
  INITIAL_NEEDS,
  PRESET_FACES,
  SPEECH_LINES,
  xpRequiredForLevel,
} from '../constants';
import {
  BuddyProgress,
  DesktopActivityKind,
  DesktopWindowState,
  FoodId,
  GameState,
  HudSnapshot,
  MiiProfile,
  MoodState,
  NeedsState,
  ToolMode,
} from '../types';
import {
  drawFoodItem,
  drawMiiBuddy,
  drawParticles,
  drawPlayBall,
  drawSpeechBubble,
  drawSpongeCursor,
  Particle,
} from './miiRenderer';

export interface DeskMiiHandle {
  feed: (foodId: FoodId) => void;
  throwBall: () => void;
  triggerShower: () => void;
  toggleSleep: () => void;
  resetBuddy: () => void;
  climbWindow: (windowId?: string) => void;
  hideBehindWindow: (windowId?: string) => void;
  descendToTaskbar: () => void;
  sayLine: (text: string, duration?: number) => void;
  loadSlotState: (
    needs: NeedsState,
    progress: BuddyProgress,
    isSleeping: boolean
  ) => void;
  getPersistState: () => {
    needs: NeedsState;
    progress: BuddyProgress;
    isSleeping: boolean;
  };
}

interface DeskMiiCanvasProps {
  gameState: GameState;
  toolMode: ToolMode;
  profile: MiiProfile;
  initialNeeds: NeedsState;
  initialProgress: BuddyProgress;
  initialSleeping: boolean;
  windows: DesktopWindowState[];
  externalActivity: DesktopActivityKind;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onNeglected: () => void;
  onLevelUp: (newLevel: number) => void;
  onAutoExitSponge?: () => void;
  onBuddyZIndexChange?: (zIndex: number) => void;
  onOpenContextMenu?: (clientX: number, clientY: number, clickedBuddy: boolean) => void;
  onHoverInteractiveChange?: (overInteractive: boolean) => void;
  customGroundY?: number | null;
  externalCursor?: { x: number; y: number } | null;
  uiBlockingCanvas?: boolean;
}

interface ActiveFood {
  id: FoodId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  bitesLeft: number;
  beingEaten: boolean;
  openedCan: boolean;
}

interface ActiveBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  life: number;
  kickCooldown: number;
}

type SurfaceMode =
  | 'floor'
  | 'climb_left'
  | 'climb_right'
  | 'window_roof'
  | 'hiding_behind';

type HidePhase = 'entering' | 'hidden' | 'peeking' | 'exiting';

const DESKTOP_MII_SCALE = 0.64; // ~36% smaller for realistic desktop presence
const FRONT_CANVAS_Z = 32;

const FALL_LINES = [
  'Upsi! Wer macht denn einfach das Fenster zu?',
  'Whoa, kleine Vorwarnung wär nett gewesen!',
  'Autsch... gut, dass ich weiche Schuhe anhab!',
  'Huch! Da war der Boden plötzlich weg.',
  'Sanfte Landung geht anders, aber ich leb noch!',
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function isClimbableWindow(
  w: DesktopWindowState,
  screenW: number,
  groundY: number
): boolean {
  if (!w.isOpen || w.isFullscreen) return false;
  if (w.width < 180 || w.height < 110) return false;
  // Never climb maximized / fullscreen / near-fullscreen windows
  if (w.width >= screenW * 0.9 && w.height >= groundY * 0.85) return false;
  // Need headroom above the window's top border so the Mii fits visibly on top
  if (w.y < 64) return false;
  // Ignore windows starting at or below the taskbar
  if (w.y >= groundY - 40) return false;
  // Need at least one reachable side border inside the screen
  if (w.x < 12 && w.x + w.width > screenW - 12) return false;
  return true;
}

function isHideableWindow(
  w: DesktopWindowState,
  screenW: number,
  groundY: number
): boolean {
  if (!w.isOpen || w.isFullscreen) return false;
  if (w.width < 180 || w.height < 130) return false;
  // Never hide behind maximized / fullscreen / near-fullscreen windows
  if (w.width >= screenW * 0.9 && w.height >= groundY * 0.85) return false;
  if (w.y >= groundY - 60) return false;
  // Must have enough visible room on at least one side to peek out cleanly
  const leftSpace = w.x;
  const rightSpace = screenW - (w.x + w.width);
  return leftSpace >= 46 || rightSpace >= 46;
}

export const DeskMiiCanvas = React.forwardRef<DeskMiiHandle, DeskMiiCanvasProps>(
  function DeskMiiCanvas(
    {
      gameState,
      toolMode,
      profile,
      initialNeeds,
      initialProgress,
      initialSleeping,
      windows,
      externalActivity,
      onHudUpdate,
      onNeglected,
      onLevelUp,
      onAutoExitSponge,
      onBuddyZIndexChange,
      onOpenContextMenu,
      onHoverInteractiveChange,
      customGroundY,
      externalCursor,
      uiBlockingCanvas = false,
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const faceImgRef = useRef<HTMLImageElement | null>(null);
    const shirtImgRef = useRef<HTMLImageElement | null>(null);
    const pantsImgRef = useRef<HTMLImageElement | null>(null);

    const propsRef = useRef({
      gameState,
      toolMode,
      profile,
      windows,
      externalActivity,
      onHudUpdate,
      onNeglected,
      onLevelUp,
      onAutoExitSponge,
      onBuddyZIndexChange,
      onOpenContextMenu,
      onHoverInteractiveChange,
      customGroundY,
      externalCursor,
      uiBlockingCanvas,
    });
    propsRef.current = {
      gameState,
      toolMode,
      profile,
      windows,
      externalActivity,
      onHudUpdate,
      onNeglected,
      onLevelUp,
      onAutoExitSponge,
      onBuddyZIndexChange,
      onOpenContextMenu,
      onHoverInteractiveChange,
      customGroundY,
      externalCursor,
      uiBlockingCanvas,
    };

    const simRef = useRef({
      width: 960,
      height: 540,
      groundY: 488,
      time: 0,

      // Buddy kinematics & 3D window surface attachment
      x: 480,
      y: 488,
      vx: 0,
      vy: 0,
      facing: 1 as 1 | -1,
      walkPhase: 0,
      targetX: 480,
      surface: 'floor' as SurfaceMode,
      attachedWindowId: null as string | null,
      lastWinX: 0,
      lastWinY: 0,
      climbPhase: 0,
      climbSoundTimer: 0,
      pendingClimbWindowId: null as string | null,
      pendingClimbSide: 'left' as 'left' | 'right',
      pendingHideWindowId: null as string | null,
      pendingHideSide: 'right' as 'left' | 'right',

      // 3D Window Hiding & Peeking state
      hideSide: 'right' as 'left' | 'right',
      hidePhase: 'entering' as HidePhase,
      hidePhaseTimer: 0,
      peekProgress: 0,
      occlusionShadow: 0,
      lastEmittedZIndex: FRONT_CANVAS_Z,
      lastHoverInteractive: false,

      // Realistic window-fall physics & Z-order occlusion tracking
      lastAttachedZIndex: 100,
      fallHangTimer: 0,
      fallStartY: 488,
      hasBounced: false,
      isFallingFromWindow: false,
      fallZLayer: null as number | null,

      aiState: 'idle' as
        | 'idle'
        | 'walk'
        | 'sit'
        | 'eat'
        | 'chase_ball'
        | 'approach_climb'
        | 'approach_climb_from_roof'
        | 'approach_hide',
      aiTimer: 2.5,
      isSleeping: initialSleeping,

      // Autonomous window-hopping when a new window opens/moves over the Mii
      overlapClimbWinId: null as string | null,
      overlapClimbTimer: 0,
      windowHopCooldown: 0,

      // Activity, idle income, spontaneous chatter & energy drink timers
      lastActivity: 'none' as DesktopActivityKind,
      activityParticleTimer: 0.6,
      activitySoundTimer: 1.8,
      activityCoinTimer: 5.0,
      idleCoinTimer: IDLE_COIN_INTERVAL_SEC,
      chatterTimer: 9.0,
      energizedTimer: 0,
      dustTimer: 0,

      // Expressive motion
      squashX: 1,
      squashY: 1,
      headTilt: 0,
      lookX: 0,
      lookY: 0,
      blushAmount: 0,
      waveTimer: 1.2,
      blinkTimer: 3.2,
      blinkDuration: 0,
      chewPhase: 0,
      eatTickTimer: 0,

      // Pointer interaction
      pointerX: 480,
      pointerY: 260,
      pointerInside: false,
      pointerDown: false,
      isPickedUp: false,
      pointerDownX: 0,
      pointerDownY: 0,
      dragOffsetX: 0,
      dragOffsetY: 0,
      dragVelX: 0,
      lastScrubX: 0,
      lastScrubY: 0,
      scrubSoundCooldown: 0,

      // Props
      food: null as ActiveFood | null,
      ball: null as ActiveBall | null,
      ballCombo: 0,
      showerTimer: 0,

      // Speech & particles
      speechText: null as string | null,
      speechTimer: 0,
      particles: [] as Particle[],

      // Needs & progression
      needs: { ...initialNeeds },
      progress: { ...initialProgress },
      neglectedSeconds: 0,
      attentionCooldown: 42,
      hudEmitTimer: 0,
      zzzTimer: 0,
      hasTriggeredNeglected: false,
    });

    // Load real face portrait image
    const activeFaceSrc =
      profile.facePresetId === 'custom' && profile.customFaceDataUrl
        ? profile.customFaceDataUrl
        : (PRESET_FACES.find((f) => f.id === profile.facePresetId)?.src ??
          PRESET_FACES[0].src);

    useEffect(() => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = activeFaceSrc;
      img.onload = () => {
        faceImgRef.current = img;
      };
      img.onerror = () => {
        faceImgRef.current = null;
      };
    }, [activeFaceSrc]);

    // Load custom painted shirt texture
    useEffect(() => {
      if (!profile.shirtTextureDataUrl) {
        shirtImgRef.current = null;
        return;
      }
      const img = new Image();
      img.src = profile.shirtTextureDataUrl;
      img.onload = () => {
        shirtImgRef.current = img;
      };
    }, [profile.shirtTextureDataUrl]);

    // Load custom painted pants texture
    useEffect(() => {
      if (!profile.pantsTextureDataUrl) {
        pantsImgRef.current = null;
        return;
      }
      const img = new Image();
      img.src = profile.pantsTextureDataUrl;
      img.onload = () => {
        pantsImgRef.current = img;
      };
    }, [profile.pantsTextureDataUrl]);

    const syncCanvasZIndex = (desiredZ: number) => {
      const s = simRef.current;
      if (s.lastEmittedZIndex !== desiredZ) {
        s.lastEmittedZIndex = desiredZ;
        propsRef.current.onBuddyZIndexChange?.(desiredZ);
      }
    };

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      kind: Particle['kind'],
      colors: string[],
      speed = 90
    ) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        if (s.particles.length > 160) {
          s.particles.shift();
        }
        const angle =
          kind === 'dust'
            ? -Math.PI * 0.1 - Math.random() * Math.PI * 0.8
            : -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
        const mag = speed * (0.45 + Math.random() * 0.75);
        s.particles.push({
          x: x + (Math.random() - 0.5) * 18,
          y: y + (Math.random() - 0.5) * 14,
          vx: Math.cos(angle) * mag,
          vy:
            kind === 'drop'
              ? 180 + Math.random() * 140
              : kind === 'zzz' || kind === 'note'
                ? -32 - Math.random() * 22
                : kind === 'fizz'
                  ? -65 - Math.random() * 55
                  : Math.sin(angle) * mag - (kind === 'heart' ? 30 : 0),
          size:
            kind === 'heart'
              ? 6 + Math.random() * 4
              : kind === 'bubble'
                ? 4 + Math.random() * 5
                : kind === 'fizz'
                  ? 2.5 + Math.random() * 3
                  : kind === 'dust'
                    ? 4 + Math.random() * 4
                    : kind === 'zzz' || kind === 'note'
                      ? 12 + Math.random() * 5
                      : kind === 'paper'
                        ? 7 + Math.random() * 3
                        : kind === 'drop'
                          ? 5 + Math.random() * 3
                          : 3.5 + Math.random() * 3.5,
          life:
            kind === 'zzz' || kind === 'note'
              ? 1.7
              : kind === 'dust'
                ? 0.48 + Math.random() * 0.25
                : 0.7 + Math.random() * 0.6,
          maxLife:
            kind === 'zzz' || kind === 'note'
              ? 1.7
              : kind === 'dust'
                ? 0.73
                : 1.3,
          kind,
          color: pickRandom(colors),
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 6,
        });
      }
    };

    const maybeSay = (lines: string[], chance = 0.65, duration = 3.2) => {
      if (Math.random() <= chance) {
        simRef.current.speechText = pickRandom(lines);
        simRef.current.speechTimer = duration;
      }
    };

    const spawnCoinParticle = (x: number, y: number, amount: number) => {
      const s = simRef.current;
      if (s.particles.length > 160) {
        s.particles.shift();
      }
      s.particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y,
        vx: (Math.random() - 0.5) * 14,
        vy: -44,
        size: 13,
        life: 1.55,
        maxLife: 1.55,
        kind: 'coin',
        color: '#FACC15',
        rotation: 0,
        vRot: 0,
        label: `+${amount} $`,
      });
    };

    const addXpAndCoins = (xpAmount: number, _unusedCoinAmount: number) => {
      const s = simRef.current;
      s.progress.xp += xpAmount;
      s.progress.careActions += 1;

      let req = xpRequiredForLevel(s.progress.level);
      while (s.progress.xp >= req) {
        s.progress.xp -= req;
        s.progress.level += 1;
        req = xpRequiredForLevel(s.progress.level);
        s.speechText = `Level ${s.progress.level}! Läuft bei uns!`;
        s.speechTimer = 3.5;
        spawnParticles(
          s.x,
          s.y - 72,
          20,
          'confetti',
          ['#EF4444', '#FACC15', '#22C55E', '#3B82F6', '#EC4899'],
          145
        );
        propsRef.current.onLevelUp(s.progress.level);
      }
    };

    const resolveActiveActivity = (): DesktopActivityKind => {
      return propsRef.current.externalActivity;
    };

    const computeMood = (activeActivity: DesktopActivityKind): MoodState => {
      const s = simRef.current;
      if (s.isPickedUp) return 'picked_up';
      if (s.isSleeping) return 'sleeping';
      if (s.surface === 'hiding_behind') return 'hiding';
      if (s.surface === 'climb_left' || s.surface === 'climb_right') return 'climbing';
      if (s.ball) return 'playing';
      if (s.energizedTimer > 0) return 'energized';
      if (activeActivity === 'video') return 'watching_video';
      if (activeActivity === 'doc') return 'reading_doc';
      if (activeActivity === 'mail') return 'writing_mail';
      if (activeActivity === 'music') return 'dancing_music';
      const { hunger, hygiene, happiness, energy } = s.needs;
      if ((hunger + hygiene + happiness + energy) / 4 < 18) return 'critical';
      if (hunger < 30) return 'hungry';
      if (hygiene < 30) return 'dirty';
      if (energy < 25) return 'sleepy';
      if (happiness >= 75 && hunger >= 60 && hygiene >= 60) return 'happy';
      return 'content';
    };

    const emitHudNow = () => {
      const s = simRef.current;
      const act = resolveActiveActivity();
      propsRef.current.onHudUpdate({
        needs: { ...s.needs },
        progress: { ...s.progress },
        mood: computeMood(act),
        isSleeping: s.isSleeping,
        ballCombo: s.ballCombo,
        speechText: s.speechText,
        neglectedSeconds: s.neglectedSeconds,
        activeActivity: act,
        isClimbingOrPerched:
          s.surface === 'climb_left' ||
          s.surface === 'climb_right' ||
          s.surface === 'window_roof',
        isHidingBehindWindow: s.surface === 'hiding_behind',
      });
    };

    const detachToFloor = (jumpVy = -110) => {
      const s = simRef.current;
      s.surface = 'floor';
      s.attachedWindowId = null;
      s.peekProgress = 0;
      s.occlusionShadow = 0;
      s.fallHangTimer = 0;
      s.isFallingFromWindow = false;
      s.hasBounced = false;
      s.fallZLayer = null;
      s.fallStartY = s.y;
      s.vy = jumpVy;
      syncCanvasZIndex(FRONT_CANVAS_Z);
    };

    const triggerWindowFall = (prevZLayer: number, initialVx = 0) => {
      const s = simRef.current;
      s.surface = 'floor';
      s.attachedWindowId = null;
      s.peekProgress = 0;
      s.occlusionShadow = 0;
      s.fallStartY = s.y;
      s.fallHangTimer = 0.16; // brief realistic mid-air surprise before dropping
      s.hasBounced = false;
      s.isFallingFromWindow = true;
      s.fallZLayer = prevZLayer;
      s.vy = -28;
      s.vx = initialVx;
      s.squashX = 0.88;
      s.squashY = 1.15;
      s.aiState = 'idle';
      syncCanvasZIndex(FRONT_CANVAS_Z);
    };

    const getBuddyZLayer = (wins: DesktopWindowState[]): number => {
      const s = simRef.current;
      if (s.isPickedUp) return 1000;
      if (
        s.surface === 'climb_left' ||
        s.surface === 'climb_right' ||
        s.surface === 'window_roof'
      ) {
        const win = s.attachedWindowId
          ? wins.find((w) => w.id === s.attachedWindowId && w.isOpen)
          : null;
        return win ? win.zIndex : s.lastAttachedZIndex;
      }
      if (s.surface === 'hiding_behind') {
        const win = s.attachedWindowId
          ? wins.find((w) => w.id === s.attachedWindowId && w.isOpen)
          : null;
        return (win ? win.zIndex : s.lastAttachedZIndex) - 0.5;
      }
      if (s.fallZLayer !== null) {
        return s.fallZLayer;
      }
      return 1000;
    };

    const getOccludingWindows = (
      wins: DesktopWindowState[]
    ): DesktopWindowState[] => {
      const buddyLayer = getBuddyZLayer(wins);
      if (buddyLayer >= 999) return [];
      return wins.filter((w) => w.isOpen && w.zIndex > buddyLayer);
    };

    useImperativeHandle(ref, () => ({
      feed(foodId: FoodId) {
        const s = simRef.current;
        const def = FOODS.find((f) => f.id === foodId) ?? FOODS[0];

        // Enforce coin balance for all paid foods (free dry_bread has price 0)
        if (s.progress.coins < def.price) {
          soundEngine.playAttention();
          s.speechText = pickRandom(SPEECH_LINES.broke);
          s.speechTimer = 3.2;
          emitHudNow();
          return;
        }

        if (def.price > 0) {
          s.progress.coins = Math.max(0, s.progress.coins - def.price);
        }

        if (s.isSleeping) {
          s.isSleeping = false;
          soundEngine.playSleepToggle(false);
        }
        // Only detach if currently climbing a vertical edge or hiding behind a window.
        // If standing on the taskbar or sitting on a window roof, eat immediately right where he is!
        if (
          s.surface === 'climb_left' ||
          s.surface === 'climb_right' ||
          s.surface === 'hiding_behind'
        ) {
          detachToFloor(-90);
        }
        s.pendingClimbWindowId = null;
        s.pendingHideWindowId = null;
        const bodyH = propsRef.current.profile.bodyHeight ?? 1;
        const perchedOffset = s.surface === 'window_roof' ? 22.5 * bodyH : 0;
        const handY =
          s.y - ((def.isDrink ? 72 : 68) * bodyH - perchedOffset);
        s.food = {
          id: foodId,
          x: s.x + s.facing * 18,
          y: handY,
          vx: 0,
          vy: 0,
          rotation: 0,
          bitesLeft: 4,
          beingEaten: true,
          openedCan: false,
        };
        s.chewPhase = 0;
        s.eatTickTimer = 0;
        s.aiState = 'eat';
        if (def.isBadFood) {
          s.speechText = 'Ohje, trockenes Knäckebrot...';
          s.speechTimer = 2.6;
        } else if (foodId === 'white_monster') {
          s.speechText = 'JAWOLL, Weißes Monster!';
          s.speechTimer = 2.6;
        }
        emitHudNow();
      },
      throwBall() {
        const s = simRef.current;
        if (s.isSleeping) {
          s.isSleeping = false;
        }
        if (s.surface !== 'floor') {
          detachToFloor(-135);
        }
        const dir = s.x > s.width * 0.5 ? -1 : 1;
        s.ball = {
          x: clamp(s.x + dir * 135, 44, s.width - 44),
          y: Math.max(66, s.groundY - 150),
          vx: -dir * (175 + Math.random() * 80),
          vy: -185,
          radius: 15,
          rotation: 0,
          life: 16,
          kickCooldown: 0,
        };
        s.ballCombo = 0;
        s.aiState = 'chase_ball';
        maybeSay(SPEECH_LINES.ball, 0.72, 2.8);
        emitHudNow();
      },
      triggerShower() {
        const s = simRef.current;
        if (s.isSleeping) s.isSleeping = false;
        if (s.surface === 'hiding_behind') detachToFloor(-80);
        s.showerTimer = 2.2;
        s.needs.hygiene = clamp(s.needs.hygiene + 42, 0, 100);
        s.needs.happiness = clamp(s.needs.happiness + 6, 0, 100);
        s.squashX = 0.9;
        s.squashY = 1.12;
        maybeSay(SPEECH_LINES.clean, 0.75, 3.0);
        addXpAndCoins(14, 0);
        spawnParticles(s.x, s.y - 68, 16, 'bubble', ['#38BDF8', '#E0F2FE'], 85);
        spawnParticles(s.x, s.y - 82, 10, 'sparkle', ['#FACC15', '#FFFFFF'], 95);
        emitHudNow();
      },
      toggleSleep() {
        const s = simRef.current;
        s.isSleeping = !s.isSleeping;
        s.food = null;
        s.ball = null;
        s.ballCombo = 0;
        s.isPickedUp = false;
        if (s.isSleeping && s.surface !== 'floor') {
          detachToFloor(0);
          s.y = s.groundY;
        }
        s.aiState = 'idle';
        s.squashX = 1.1;
        s.squashY = 0.9;
        maybeSay(s.isSleeping ? SPEECH_LINES.sleep : SPEECH_LINES.wake, 0.8, 3.2);
        emitHudNow();
      },
      climbWindow(windowId?: string) {
        const s = simRef.current;
        const climbable = propsRef.current.windows.filter((w) =>
          isClimbableWindow(w, s.width, s.groundY)
        );
        const win = windowId
          ? climbable.find((w) => w.id === windowId)
          : climbable.sort((a, b) => b.zIndex - a.zIndex)[0];
        if (!win) {
          emitHudNow();
          return;
        }
        if (s.isSleeping) s.isSleeping = false;
        if (s.surface !== 'floor') {
          detachToFloor(-60);
          s.y = s.groundY;
        }
        s.pendingHideWindowId = null;
        s.pendingClimbWindowId = win.id;
        const leftReachable = win.x >= 18;
        const rightReachable = win.x + win.width <= s.width - 18;
        if (leftReachable && !rightReachable) {
          s.pendingClimbSide = 'left';
        } else if (rightReachable && !leftReachable) {
          s.pendingClimbSide = 'right';
        } else {
          s.pendingClimbSide =
            Math.abs(s.x - win.x) <= Math.abs(s.x - (win.x + win.width))
              ? 'left'
              : 'right';
        }
        s.aiState = 'approach_climb';
        s.aiTimer = 8;
        emitHudNow();
      },
      hideBehindWindow(windowId?: string) {
        const s = simRef.current;
        // If already hiding behind a window, smoothly step back out!
        if (s.surface === 'hiding_behind' && !windowId) {
          s.hidePhase = 'exiting';
          s.hidePhaseTimer = 0.55;
          emitHudNow();
          return;
        }
        const hideable = propsRef.current.windows.filter((w) =>
          isHideableWindow(w, s.width, s.groundY)
        );
        const win = windowId
          ? hideable.find((w) => w.id === windowId)
          : hideable.sort((a, b) => b.zIndex - a.zIndex)[0];
        if (!win) {
          emitHudNow();
          return;
        }
        if (s.isSleeping) s.isSleeping = false;
        if (s.surface !== 'floor') {
          detachToFloor(-50);
          s.y = s.groundY;
        }
        s.pendingClimbWindowId = null;
        s.pendingHideWindowId = win.id;
        const leftSpace = win.x;
        const rightSpace = s.width - (win.x + win.width);
        s.pendingHideSide = rightSpace >= leftSpace ? 'right' : 'left';
        s.aiState = 'approach_hide';
        s.aiTimer = 8;
        emitHudNow();
      },
      descendToTaskbar() {
        const s = simRef.current;
        if (s.surface === 'hiding_behind') {
          s.hidePhase = 'exiting';
          s.hidePhaseTimer = 0.5;
        } else if (s.surface !== 'floor') {
          detachToFloor(-110);
          s.vx = (s.facing || 1) * 65;
          s.aiState = 'idle';
          s.aiTimer = 3.0;
        }
        emitHudNow();
      },
      resetBuddy() {
        const s = simRef.current;
        s.needs = { ...INITIAL_NEEDS };
        s.isSleeping = false;
        detachToFloor(0);
        s.y = s.groundY;
        s.food = null;
        s.ball = null;
        s.ballCombo = 0;
        s.energizedTimer = 0;
        s.neglectedSeconds = 0;
        s.hasTriggeredNeglected = false;
        s.waveTimer = 1.6;
        s.speechText = 'Bin wieder da! Hast du vielleicht nen Snack?';
        s.speechTimer = 3.2;
        emitHudNow();
      },
      sayLine(text: string, duration = 3.2) {
        simRef.current.speechText = text;
        simRef.current.speechTimer = duration;
        emitHudNow();
      },
      loadSlotState(needs, progress, isSleeping) {
        const s = simRef.current;
        s.needs = { ...needs };
        s.progress = { ...progress };
        s.isSleeping = isSleeping;
        detachToFloor(0);
        s.y = s.groundY;
        s.food = null;
        s.ball = null;
        s.ballCombo = 0;
        s.energizedTimer = 0;
        s.waveTimer = 1.8;
        emitHudNow();
      },
      getPersistState() {
        const s = simRef.current;
        return {
          needs: { ...s.needs },
          progress: { ...s.progress },
          isSleeping: s.isSleeping,
        };
      },
    }));

    // Main isolated 60fps simulation & render loop
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const resize = () => {
        const parent = canvas.parentElement;
        if (!parent) return;
        const rect = parent.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(280, Math.floor(rect.width));
        const h = Math.max(220, Math.floor(rect.height));

        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const s = simRef.current;
        const prevW = s.width || w;
        s.width = w;
        s.height = h;
        const extGroundY = propsRef.current.customGroundY;
        s.groundY =
          typeof extGroundY === 'number' && extGroundY > 140
            ? Math.min(h, extGroundY)
            : h;
        s.x = clamp((s.x / prevW) * w, 42, w - 42);
        if (!s.isPickedUp && s.surface === 'floor' && s.vy === 0) {
          s.y = s.groundY;
        } else if (!s.isPickedUp && s.surface === 'floor' && s.y > s.groundY) {
          s.y = s.groundY;
        }
        s.targetX = clamp(s.targetX, 46, w - 46);
      };

      resize();
      const observer = new ResizeObserver(resize);
      if (canvas.parentElement) {
        observer.observe(canvas.parentElement);
      }
      window.addEventListener('resize', resize);

      const handleBlur = () => {
        const s = simRef.current;
        s.pointerDown = false;
        s.isPickedUp = false;
      };
      window.addEventListener('blur', handleBlur);

      const getCanvasPoint = (e: { clientX: number; clientY: number }) => {
        const rect = canvas.getBoundingClientRect();
        return {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        };
      };

      const isPointOccluded = (px: number, py: number) => {
        const occluders = getOccludingWindows(propsRef.current.windows);
        for (const w of occluders) {
          if (
            px >= w.x &&
            px <= w.x + w.width &&
            py >= w.y &&
            py <= w.y + w.height
          ) {
            return true;
          }
        }
        return false;
      };

      const isHitBuddy = (px: number, py: number) => {
        const s = simRef.current;
        if (propsRef.current.uiBlockingCanvas) {
          return false;
        }
        if (!s.isPickedUp && isPointOccluded(px, py)) {
          return false;
        }
        const scale = DESKTOP_MII_SCALE;
        const bh = propsRef.current.profile.bodyHeight ?? 1;
        const peekShiftX =
          s.surface === 'hiding_behind'
            ? (s.hideSide === 'right' ? 1 : -1) * s.peekProgress * 12 * scale
            : 0;
        const dx = px - (s.x + peekShiftX);
        const dy = py - (s.y - 74 * scale * bh);
        return Math.abs(dx) < 50 * scale && Math.abs(dy) < 92 * scale * bh;
      };

      const isHitBall = (px: number, py: number) => {
        const b = simRef.current.ball;
        if (!b) return false;
        return Math.hypot(px - b.x, py - b.y) <= b.radius + 18;
      };

      const scrubBuddy = (px: number, py: number, dist: number) => {
        const s = simRef.current;
        if (s.isSleeping) s.isSleeping = false;
        const gain = Math.min(8, dist * 0.14);
        const before = s.needs.hygiene;
        s.needs.hygiene = clamp(s.needs.hygiene + gain, 0, 100);
        s.needs.happiness = clamp(s.needs.happiness + gain * 0.18, 0, 100);
        s.blushAmount = Math.min(1, s.blushAmount + 0.15);
        s.squashX = 1.05;
        s.squashY = 0.96;

        if (Math.random() < 0.65) {
          spawnParticles(px, py, 2, 'bubble', ['#BAE6FD', '#FFFFFF'], 70);
        }
        if (s.scrubSoundCooldown <= 0) {
          soundEngine.playBubble();
          s.scrubSoundCooldown = 0.14;
        }
        if (before < 99.5 && s.needs.hygiene >= 99.5) {
          maybeSay(SPEECH_LINES.clean, 0.35, 2.6);
          addXpAndCoins(14, 0);
          spawnParticles(
            s.x,
            s.y - 68,
            14,
            'sparkle',
            ['#FACC15', '#38BDF8', '#FFFFFF'],
            115
          );
          propsRef.current.onAutoExitSponge?.();
        }
      };

      const onContextMenu = (e: MouseEvent) => {
        const { gameState: gs } = propsRef.current;
        if (gs !== 'PLAYING') return;

        const targetEl = e.target as HTMLElement | null;
        if (
          targetEl &&
          (targetEl.tagName === 'INPUT' ||
            targetEl.tagName === 'TEXTAREA' ||
            targetEl.isContentEditable)
        ) {
          return;
        }

        const pt = getCanvasPoint(e);
        const hitBuddy = isHitBuddy(pt.x, pt.y);

        // Right-clicking directly on the Mii ALWAYS opens the Mii Context Menu!
        if (hitBuddy) {
          e.preventDefault();
          propsRef.current.onOpenContextMenu?.(e.clientX, e.clientY, true);
          return;
        }

        // Fallback: right-clicking empty desktop wallpaper / widget room also opens the menu
        if (
          !targetEl ||
          targetEl === canvas ||
          !targetEl.closest('[data-ui-interactive="true"]')
        ) {
          e.preventDefault();
          propsRef.current.onOpenContextMenu?.(e.clientX, e.clientY, false);
        }
      };

      const onPointerDown = (e: PointerEvent) => {
        // Ignore right-clicks for drag/pet (handled by onContextMenu)
        if (e.button === 2) return;

        const {
          gameState: gs,
          toolMode: tm,
          uiBlockingCanvas: blocked,
        } = propsRef.current;
        if (blocked || (gs !== 'PLAYING' && gs !== 'TITLE_MENU')) return;

        const pt = getCanvasPoint(e);
        const s = simRef.current;

        // Check if clicking directly on the Mii even when perched/peeking near a window edge,
        // unless the user clicked inside a modal/context menu/taskbar!
        const targetEl = e.target as HTMLElement | null;
        const interactiveAncestor =
          targetEl && targetEl !== canvas
            ? targetEl.closest('[data-ui-interactive="true"]')
            : null;

        // If user clicked a modal/menu/taskbar/window UI (and not directly on a peeking/front Mii)
        if (interactiveAncestor) {
          // Allow clicking a front-layer Mii even if sitting atop a window titlebar,
          // EXCEPT never hijack clicks inside context menus, modals, or buttons/inputs.
          const isModalOrControl = Boolean(
            targetEl?.closest(
              '[data-ui-priority="true"], button, input, textarea, select, a'
            )
          );
          if (isModalOrControl || !isHitBuddy(pt.x, pt.y) || s.surface === 'hiding_behind') {
            return;
          }
        }

        s.pointerX = pt.x;
        s.pointerY = pt.y;
        s.pointerInside = true;

        // Clicking play ball
        if (gs === 'PLAYING' && s.ball && tm === 'HAND') {
          const bdx = pt.x - s.ball.x;
          const bdy = pt.y - s.ball.y;
          if (Math.hypot(bdx, bdy) <= s.ball.radius + 18) {
            const towardBuddy = s.x >= s.ball.x ? 1 : -1;
            s.ball.vx = towardBuddy * (205 + Math.random() * 85);
            s.ball.vy = -345;
            s.ball.life = 14;
            s.ballCombo += 1;
            if (s.ballCombo > s.progress.bestBallCombo) {
              s.progress.bestBallCombo = s.ballCombo;
            }
            s.needs.happiness = clamp(s.needs.happiness + 4, 0, 100);
            addXpAndCoins(4, 2);
            soundEngine.playBallBounce(s.ballCombo);
            spawnParticles(
              s.ball.x,
              s.ball.y,
              7,
              'sparkle',
              ['#FACC15', '#38BDF8'],
              95
            );
            emitHudNow();
            return;
          }
        }

        if (tm === 'SPONGE' && gs === 'PLAYING') {
          s.pointerDown = true;
          s.lastScrubX = pt.x;
          s.lastScrubY = pt.y;
          if (isHitBuddy(pt.x, pt.y)) {
            scrubBuddy(pt.x, pt.y, 20);
          }
          return;
        }

        if (isHitBuddy(pt.x, pt.y)) {
          s.pointerDown = true;
          s.pointerDownX = pt.x;
          s.pointerDownY = pt.y;
          s.dragOffsetX = s.x - pt.x;
          s.dragOffsetY = s.y - pt.y;
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        const pt = getCanvasPoint(e);
        const s = simRef.current;
        const prevX = s.pointerX;
        s.pointerX = pt.x;
        s.pointerY = pt.y;
        s.pointerInside =
          pt.x >= 0 && pt.x <= s.width && pt.y >= 0 && pt.y <= s.height;

        const { gameState: gs, toolMode: tm } = propsRef.current;

        // Notify Electron transparent overlay whether pointer is over interactive buddy/ball
        const overInteractive =
          s.isPickedUp || isHitBuddy(pt.x, pt.y) || isHitBall(pt.x, pt.y);
        if (overInteractive !== s.lastHoverInteractive) {
          s.lastHoverInteractive = overInteractive;
          propsRef.current.onHoverInteractiveChange?.(overInteractive);
        }

        if (gs !== 'PLAYING' && gs !== 'TITLE_MENU') return;

        if (tm === 'SPONGE' && gs === 'PLAYING') {
          if (isHitBuddy(pt.x, pt.y)) {
            const d = Math.hypot(pt.x - s.lastScrubX, pt.y - s.lastScrubY);
            if (d > 8) {
              scrubBuddy(pt.x, pt.y, d);
              s.lastScrubX = pt.x;
              s.lastScrubY = pt.y;
            }
          }
          return;
        }

        if (s.pointerDown && gs === 'PLAYING') {
          const moved = Math.hypot(pt.x - s.pointerDownX, pt.y - s.pointerDownY);
          if (
            !s.isPickedUp &&
            moved > 10 &&
            isHitBuddy(s.pointerDownX, s.pointerDownY)
          ) {
            s.isPickedUp = true;
            s.isSleeping = false;
            detachToFloor(0);
            s.aiState = 'idle';
            maybeSay(SPEECH_LINES.pickup, 0.45, 2.2);
          }
          if (s.isPickedUp) {
            s.dragVelX = (pt.x - prevX) * 42;
            s.x = clamp(pt.x + s.dragOffsetX, 34, s.width - 34);
            s.y = clamp(pt.y + s.dragOffsetY, 76, s.groundY);
            s.vx = s.dragVelX * 0.4;
            s.vy = 0;
          }
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        const pt = getCanvasPoint(e);
        const s = simRef.current;
        const wasDown = s.pointerDown;
        const wasPickedUp = s.isPickedUp;
        s.pointerDown = false;
        s.isPickedUp = false;

        const {
          gameState: gs,
          toolMode: tm,
          windows: wins,
        } = propsRef.current;
        if (!wasDown) return;

        if (wasPickedUp) {
          const sortedWins = [...wins]
            .filter((w) => isClimbableWindow(w, s.width, s.groundY))
            .sort((a, b) => b.zIndex - a.zIndex);
          for (const win of sortedWins) {
            if (
              s.x >= win.x + 14 &&
              s.x <= win.x + win.width - 14 &&
              Math.abs(s.y - win.y) < 38
            ) {
              s.surface = 'window_roof';
              s.attachedWindowId = win.id;
              s.lastAttachedZIndex = win.zIndex;
              s.lastWinX = win.x;
              s.lastWinY = win.y;
              s.y = win.y;
              s.vx = 0;
              s.vy = 0;
              s.squashX = 1.18;
              s.squashY = 0.84;
              s.aiState = 'sit';
              s.aiTimer = 20 + Math.random() * 14;
              syncCanvasZIndex(FRONT_CANVAS_Z);
              return;
            }
          }
          s.fallStartY = s.y;
          s.hasBounced = false;
          s.isFallingFromWindow = s.y < s.groundY - 90;
          s.fallZLayer = null;
          s.vx = clamp(s.dragVelX * 0.55, -340, 340);
          s.vy = -80;
          return;
        }

        if (tm === 'HAND' && isHitBuddy(pt.x, pt.y)) {
          if (s.surface === 'hiding_behind' && gs === 'PLAYING') {
            s.blushAmount = 1;
            s.squashX = 0.86;
            s.squashY = 1.18;
            s.needs.happiness = clamp(s.needs.happiness + 11, 0, 100);
            addXpAndCoins(7, 0);
            maybeSay(
              ['Erwischt! Aber gutes Versteck, oder?', 'Haha, du hast mich gefunden!'],
              0.85,
              3.0
            );
            const outDir = s.hideSide === 'right' ? 1 : -1;
            s.x = clamp(s.x + outDir * 24, 38, s.width - 38);
            detachToFloor(-180);
            s.vx = outDir * 95;
            s.aiState = 'idle';
            s.aiTimer = 3.0;
            spawnParticles(
              s.x,
              s.y - 72,
              8,
              'heart',
              ['#F43F5E', '#FB7185', '#FACC15'],
              95
            );
            emitHudNow();
            return;
          }

          if (s.isSleeping && gs === 'PLAYING') {
            maybeSay(
              ['Zzz... nur noch fünf Minütchen...', 'Ich lad grad kurz den Akku...'],
              0.75,
              2.6
            );
            emitHudNow();
            return;
          }
          s.blushAmount = 1;
          s.squashX = 1.15;
          s.squashY = 0.86;
          s.waveTimer = 1.4;
          if (gs === 'PLAYING') {
            s.needs.happiness = clamp(s.needs.happiness + 9, 0, 100);
            addXpAndCoins(5, 0);
            maybeSay(SPEECH_LINES.pet, 0.72, 2.8);
          }
          spawnParticles(
            s.x,
            s.y - 82,
            6,
            'heart',
            ['#F43F5E', '#FB7185', '#FDA4AF'],
            85
          );
          emitHudNow();
        }
      };

      const onMouseMoveHover = (e: MouseEvent) => {
        const pt = getCanvasPoint(e);
        const s = simRef.current;
        s.pointerX = pt.x;
        s.pointerY = pt.y;
        s.pointerInside =
          pt.x >= 0 && pt.x <= s.width && pt.y >= 0 && pt.y <= s.height;
        const overInteractive =
          s.isPickedUp || isHitBuddy(pt.x, pt.y) || isHitBall(pt.x, pt.y);
        if (overInteractive !== s.lastHoverInteractive) {
          s.lastHoverInteractive = overInteractive;
          propsRef.current.onHoverInteractiveChange?.(overInteractive);
        }
      };

      const onDocumentLeave = () => {
        const s = simRef.current;
        if (!s.isPickedUp && s.lastHoverInteractive) {
          s.lastHoverInteractive = false;
          propsRef.current.onHoverInteractiveChange?.(false);
        }
      };

      window.addEventListener('contextmenu', onContextMenu);
      window.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('mousemove', onMouseMoveHover);
      window.addEventListener('pointerup', onPointerUp);
      document.addEventListener('mouseleave', onDocumentLeave);

      let rafId = 0;
      let lastTs = performance.now();

      const step = (now: number) => {
        const rawDt = (now - lastTs) / 1000;
        lastTs = now;
        const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

        const s = simRef.current;
        const {
          gameState: gs,
          toolMode: tm,
          profile: prof,
          windows: wins,
          customGroundY: extGroundY,
          externalCursor: extCursor,
        } = propsRef.current;

        const scale = DESKTOP_MII_SCALE;
        const activeActivity = gs === 'PLAYING' ? resolveActiveActivity() : 'none';
        const speedBoost = s.energizedTimer > 0 ? 1.38 : 1.0;

        const desiredGroundY =
          typeof extGroundY === 'number' && extGroundY > 140
            ? Math.min(s.height, extGroundY)
            : s.height;
        if (Math.abs(s.groundY - desiredGroundY) > 0.5) {
          const wasGroundedOnFloor =
            !s.isPickedUp &&
            s.surface === 'floor' &&
            !s.isFallingFromWindow &&
            s.fallHangTimer <= 0 &&
            Math.abs(s.y - s.groundY) < 12;
          s.groundY = desiredGroundY;
          if (wasGroundedOnFloor) {
            s.y = s.groundY;
            s.vy = 0;
          } else if (!s.isPickedUp && s.surface === 'floor' && s.y > s.groundY) {
            s.y = s.groundY;
          }
        }

        if (gs !== 'PAUSED' && gs !== 'NEGLECTED') {
          s.time += dt;
          s.squashX += (1 - s.squashX) * Math.min(1, dt * 11);
          s.squashY += (1 - s.squashY) * Math.min(1, dt * 11);
          s.blushAmount = Math.max(0, s.blushAmount - dt * 0.45);
          s.waveTimer = Math.max(0, s.waveTimer - dt);
          s.scrubSoundCooldown = Math.max(0, s.scrubSoundCooldown - dt);
          s.energizedTimer = Math.max(0, s.energizedTimer - dt);
          s.dustTimer = Math.max(0, s.dustTimer - dt);

          // Energized silver-white fizz aura particles
          if (s.energizedTimer > 0 && Math.random() < dt * 7) {
            spawnParticles(
              s.x + (Math.random() - 0.5) * 26,
              s.y - 24 - Math.random() * 55,
              1,
              'fizz',
              ['#E2E8F0', '#FFFFFF', '#BAE6FD'],
              32
            );
          }

          // Blink
          s.blinkTimer -= dt;
          if (s.blinkTimer <= 0) {
            s.blinkDuration = 0.14;
            s.blinkTimer = 2.8 + Math.random() * 3.6;
          }
          if (s.blinkDuration > 0) {
            s.blinkDuration = Math.max(0, s.blinkDuration - dt);
          }

          // Speech countdown
          if (s.speechTimer > 0) {
            s.speechTimer -= dt;
            if (s.speechTimer <= 0) s.speechText = null;
          }

          // React when desktop activity changes (Video / Doc / Mail / Music)
          if (gs === 'PLAYING' && activeActivity !== s.lastActivity) {
            s.lastActivity = activeActivity;
            if (!s.isSleeping && activeActivity !== 'none') {
              s.activityCoinTimer = ACTIVITY_COIN_REWARDS[activeActivity].intervalSec;
              if (s.surface === 'hiding_behind') {
                detachToFloor(-70);
              }
              // Immediately settle into consistent working animation (stop wandering/approaching)
              if (
                s.aiState === 'walk' ||
                s.aiState === 'approach_climb' ||
                s.aiState === 'approach_climb_from_roof' ||
                s.aiState === 'approach_hide'
              ) {
                s.aiState = s.surface === 'window_roof' ? 'sit' : 'idle';
                s.pendingClimbWindowId = null;
                s.pendingHideWindowId = null;
              }
              if (activeActivity === 'video') {
                maybeSay(SPEECH_LINES.video, 0.72, 3.2);
              } else if (activeActivity === 'doc') {
                maybeSay(SPEECH_LINES.doc, 0.75, 3.2);
              } else if (activeActivity === 'mail') {
                maybeSay(SPEECH_LINES.mail, 0.75, 3.2);
              } else if (activeActivity === 'music') {
                maybeSay(SPEECH_LINES.music, 0.72, 3.2);
              }
            }
          }

          s.windowHopCooldown = Math.max(0, s.windowHopCooldown - dt);

          // Activity ambient particles & MONEY EARNING (4 $/Tick while active, 1 $/15s while idle!)
          const isActivelyEarning =
            gs === 'PLAYING' &&
            !s.isSleeping &&
            !s.isPickedUp &&
            !s.food &&
            s.surface !== 'climb_left' &&
            s.surface !== 'climb_right' &&
            s.surface !== 'hiding_behind' &&
            activeActivity !== 'none';

          if (isActivelyEarning) {
            s.idleCoinTimer = IDLE_COIN_INTERVAL_SEC;
            s.activityParticleTimer -= dt;
            s.activitySoundTimer -= dt;
            s.activityCoinTimer -= dt;

            if (s.activityCoinTimer <= 0) {
              const reward = ACTIVITY_COIN_REWARDS[activeActivity];
              s.activityCoinTimer = reward.intervalSec;
              s.progress.coins += reward.amount;
              s.progress.xp += 2;
              soundEngine.playCoinEarn();
              spawnCoinParticle(s.x, s.y - 88, reward.amount);
              emitHudNow();
            }

            if (activeActivity === 'music') {
              s.needs.happiness = clamp(s.needs.happiness + dt * 0.45, 0, 100);
              if (s.activityParticleTimer <= 0) {
                s.activityParticleTimer = 0.52;
                spawnParticles(
                  s.x + (Math.random() - 0.5) * 44,
                  s.y - 84,
                  1,
                  'note',
                  ['#38BDF8', '#FACC15', '#EC4899', '#22C55E'],
                  32
                );
              }
            } else if (activeActivity === 'video') {
              s.needs.happiness = clamp(s.needs.happiness + dt * 0.25, 0, 100);
              if (s.activityParticleTimer <= 0) {
                s.activityParticleTimer = 1.4;
                spawnParticles(s.x, s.y - 54, 2, 'popcorn', ['#FEF08A'], 48);
              }
              if (s.activitySoundTimer <= 0) {
                s.activitySoundTimer = 2.7;
                soundEngine.playPopcornCrunch();
              }
            } else if (activeActivity === 'doc') {
              if (s.activitySoundTimer <= 0) {
                s.activitySoundTimer = 4.5;
                soundEngine.playPageFlip();
              }
            } else if (activeActivity === 'mail') {
              if (s.activitySoundTimer <= 0) {
                s.activitySoundTimer = 2.1;
                soundEngine.playPenScratch();
              }
            }
          } else if (gs === 'PLAYING' && !s.isSleeping && !s.isPickedUp) {
            // Passive idle income: +1 $ every 15 seconds while awake & idling
            s.idleCoinTimer -= dt;
            if (s.idleCoinTimer <= 0) {
              s.idleCoinTimer = IDLE_COIN_INTERVAL_SEC;
              s.progress.coins += IDLE_COIN_AMOUNT;
              soundEngine.playCoinEarn();
              spawnCoinParticle(s.x, s.y - 84, IDLE_COIN_AMOUNT);
              emitHudNow();
            }
          }

          // Frequent friendly spontaneous speech bubbles so the Mii feels lively
          if (
            gs === 'PLAYING' &&
            !s.isSleeping &&
            !s.isPickedUp &&
            !s.food &&
            !s.ball
          ) {
            s.chatterTimer -= dt;
            if (s.chatterTimer <= 0) {
              s.chatterTimer = 13 + Math.random() * 8;
              if (!s.speechText) {
                if (activeActivity !== 'none') {
                  s.speechText = pickRandom(SPEECH_LINES[activeActivity]);
                  s.speechTimer = 3.4;
                } else if (s.surface === 'window_roof') {
                  s.speechText = pickRandom(SPEECH_LINES.perchedChatter);
                  s.speechTimer = 3.4;
                } else if (
                  s.surface === 'hiding_behind' &&
                  s.hidePhase === 'peeking'
                ) {
                  s.speechText = pickRandom(SPEECH_LINES.hiding);
                  s.speechTimer = 3.2;
                } else if (s.surface === 'floor' && s.y >= s.groundY - 2) {
                  s.speechText = pickRandom(SPEECH_LINES.idleChatter);
                  s.speechTimer = 3.4;
                }
              }
            }
          }

          // Needs simulation
          if (gs === 'PLAYING') {
            if (s.isSleeping) {
              s.needs.energy = clamp(s.needs.energy + dt * 0.67, 0, 100);
              s.needs.hunger = clamp(s.needs.hunger - dt * 0.012, 0, 100);
              s.needs.hygiene = clamp(s.needs.hygiene - dt * 0.006, 0, 100);
              s.needs.happiness = clamp(s.needs.happiness - dt * 0.004, 0, 100);

              s.zzzTimer -= dt;
              if (s.zzzTimer <= 0) {
                s.zzzTimer = 1.1;
                spawnParticles(s.x + 18, s.y - 78, 1, 'zzz', ['#E0F2FE'], 16);
              }
              if (s.needs.energy >= 99.5) {
                s.isSleeping = false;
                s.speechText = pickRandom(SPEECH_LINES.wake);
                s.speechTimer = 3.2;
                soundEngine.playSleepToggle(false);
              }
            } else {
              s.needs.hunger = clamp(s.needs.hunger - dt * 0.022, 0, 100);
              s.needs.hygiene = clamp(s.needs.hygiene - dt * 0.014, 0, 100);
              s.needs.happiness = clamp(s.needs.happiness - dt * 0.017, 0, 100);
              s.needs.energy = clamp(s.needs.energy - dt * 0.015, 0, 100);
            }

            s.attentionCooldown -= dt;
            if (!s.isSleeping && !s.speechText && s.attentionCooldown <= 0) {
              if (s.needs.hunger < 24) {
                s.speechText = pickRandom(SPEECH_LINES.hungry);
                s.speechTimer = 3.2;
                s.attentionCooldown = 45;
              } else if (s.needs.hygiene < 24) {
                s.speechText = pickRandom(SPEECH_LINES.dirty);
                s.speechTimer = 3.2;
                s.attentionCooldown = 45;
              } else if (s.needs.energy < 20) {
                s.speechText = pickRandom(SPEECH_LINES.sleepy);
                s.speechTimer = 3.2;
                s.attentionCooldown = 45;
              } else if (s.needs.happiness < 24) {
                s.speechText = pickRandom(SPEECH_LINES.bored);
                s.speechTimer = 3.2;
                s.attentionCooldown = 45;
              }
            }

            const avg =
              (s.needs.hunger +
                s.needs.hygiene +
                s.needs.happiness +
                s.needs.energy) /
              4;
            if (avg < 8 && !s.isSleeping) {
              s.neglectedSeconds += dt;
              if (s.neglectedSeconds >= 25 && !s.hasTriggeredNeglected) {
                s.hasTriggeredNeglected = true;
                propsRef.current.onNeglected();
              }
            } else {
              s.neglectedSeconds = Math.max(0, s.neglectedSeconds - dt * 2);
            }
          }

          // Shower stream
          if (s.showerTimer > 0) {
            s.showerTimer -= dt;
            if (Math.random() < 0.75) {
              spawnParticles(s.x, s.y - 110, 2, 'drop', ['#38BDF8'], 28);
            }
          }

          // Direct eating/drinking tick (works seamlessly on taskbar AND seated on window roofs!)
          const stepDirectEating = () => {
            if (!s.food) return;
            const def = FOODS.find((f) => f.id === s.food!.id) ?? FOODS[0];
            const bodyH = prof.bodyHeight ?? 1;
            const isSeatedPose =
              s.surface === 'window_roof' ||
              (s.surface === 'floor' && s.aiState === 'sit');
            const seatDrop = isSeatedPose ? 22.5 * bodyH : 0;

            s.food.beingEaten = true;
            s.food.vx = 0;
            s.food.vy = 0;
            s.food.rotation = 0;
            s.aiState = 'eat';
            s.chewPhase += dt;
            s.eatTickTimer += dt;
            s.food.x = s.x + s.facing * (18 * scale);
            s.food.y =
              s.y -
              ((def.isDrink ? 72 : 68) * bodyH - seatDrop) * scale +
              Math.sin(s.chewPhase * 12) * 3;

            // Crisp can-open fizz when grabbing Weißes Monster!
            if (def.isDrink && !s.food.openedCan) {
              s.food.openedCan = true;
              soundEngine.playCanFizz();
              spawnParticles(
                s.food.x,
                s.food.y - 10,
                10,
                'fizz',
                ['#FFFFFF', '#BAE6FD', '#E2E8F0'],
                75
              );
            }

            if (s.eatTickTimer >= 0.45) {
              s.eatTickTimer = 0;
              s.food.bitesLeft -= 1;
              if (def.isDrink) {
                soundEngine.playBubble();
                spawnParticles(
                  s.x + s.facing * 10,
                  s.food.y + 8,
                  5,
                  'fizz',
                  ['#E0F2FE', '#FFFFFF'],
                  55
                );
              } else {
                soundEngine.playChew();
                spawnParticles(
                  s.x + s.facing * 10,
                  s.food.y + 8,
                  5,
                  'crumb',
                  ['#D97706', '#FDE047', '#F87171'],
                  65
                );
              }

              if (s.food.bitesLeft <= 0) {
                const wasWhiteMonster = s.food.id === 'white_monster';
                s.needs.hunger = clamp(
                  s.needs.hunger + def.hungerGain,
                  0,
                  100
                );
                s.needs.energy = clamp(
                  s.needs.energy + def.energyGain,
                  0,
                  100
                );
                s.needs.happiness = clamp(
                  s.needs.happiness + def.happinessGain,
                  0,
                  100
                );
                s.needs.hygiene = clamp(
                  s.needs.hygiene + def.hygieneDelta,
                  0,
                  100
                );
                addXpAndCoins(def.xpGain, 3);
                s.food = null;
                s.aiState = s.surface === 'window_roof' ? 'sit' : 'idle';
                s.aiTimer = s.surface === 'window_roof' ? 18 : 2.0;
                s.squashX = 1.14;
                s.squashY = 0.88;

                if (def.isBadFood) {
                  s.speechText = pickRandom(SPEECH_LINES.badFood);
                  s.speechTimer = 3.8;
                  soundEngine.playBadFood();
                  spawnParticles(
                    s.x,
                    s.y - (62 - seatDrop) * scale,
                    7,
                    'dust',
                    ['#A8A29E', '#78716C'],
                    55
                  );
                } else if (wasWhiteMonster) {
                  s.energizedTimer = 14;
                  s.speechText = pickRandom(SPEECH_LINES.whiteMonster);
                  s.speechTimer = 3.6;
                  soundEngine.playLevelUp();
                  spawnParticles(
                    s.x,
                    s.y - (68 - seatDrop) * scale,
                    14,
                    'fizz',
                    ['#FFFFFF', '#38BDF8', '#E2E8F0'],
                    110
                  );
                  spawnParticles(
                    s.x,
                    s.y - (78 - seatDrop) * scale,
                    8,
                    'sparkle',
                    ['#38BDF8', '#FFFFFF'],
                    95
                  );
                } else {
                  maybeSay(SPEECH_LINES.eat, 0.78, 3.0);
                  spawnParticles(
                    s.x,
                    s.y - (76 - seatDrop) * scale,
                    7,
                    'heart',
                    ['#F43F5E', '#FACC15'],
                    85
                  );
                }
                emitHudNow();
              }
            }
          };

          // Keep food locked to Mii's hand even if picked up or mid-air so it never falls on the floor
          if (s.food && s.food.beingEaten && (s.isPickedUp || s.y < s.groundY - 2 && s.surface === 'floor')) {
            const def = FOODS.find((f) => f.id === s.food!.id) ?? FOODS[0];
            const bodyH = prof.bodyHeight ?? 1;
            s.food.x = s.x + s.facing * (18 * scale);
            s.food.y = s.y - (def.isDrink ? 72 : 68) * bodyH * scale;
          }

          // Ball physics
          if (s.ball) {
            const b = s.ball;
            b.life -= dt;
            b.kickCooldown = Math.max(0, b.kickCooldown - dt);
            b.vy += 640 * dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.rotation += (b.vx / b.radius) * dt;

            if (b.x - b.radius < 10) {
              b.x = 10 + b.radius;
              b.vx = Math.abs(b.vx) * 0.8;
              soundEngine.playBallBounce(0);
            } else if (b.x + b.radius > s.width - 10) {
              b.x = s.width - 10 - b.radius;
              b.vx = -Math.abs(b.vx) * 0.8;
              soundEngine.playBallBounce(0);
            }
            if (b.y - b.radius < 10) {
              b.y = 10 + b.radius;
              b.vy = Math.abs(b.vy) * 0.75;
            }
            if (b.y + b.radius >= s.groundY) {
              b.y = s.groundY - b.radius;
              if (Math.abs(b.vy) > 90) {
                b.vy = -Math.abs(b.vy) * 0.72;
                soundEngine.playBallBounce(0);
              } else {
                b.vy = 0;
              }
              b.vx *= 0.96;
            }

            if (
              !s.isPickedUp &&
              !s.isSleeping &&
              s.surface !== 'hiding_behind' &&
              b.kickCooldown <= 0 &&
              Math.abs(b.x - s.x) < 32 &&
              b.y > s.y - 78
            ) {
              const kickDir = b.x >= s.x ? 1 : -1;
              b.vx = kickDir * (195 + Math.random() * 105);
              b.vy = -325 - Math.random() * 85;
              b.kickCooldown = 0.45;
              b.life = Math.min(16, b.life + 4);
              s.ballCombo += 1;
              if (s.ballCombo > s.progress.bestBallCombo) {
                s.progress.bestBallCombo = s.ballCombo;
              }
              s.squashX = 0.86;
              s.squashY = 1.16;
              s.needs.happiness = clamp(s.needs.happiness + 6, 0, 100);
              s.needs.energy = clamp(s.needs.energy - 1.5, 0, 100);
              addXpAndCoins(6, 2);
              soundEngine.playBallBounce(s.ballCombo);
              spawnParticles(b.x, b.y, 6, 'sparkle', ['#FACC15', '#FFFFFF'], 95);
            }

            if (b.life <= 0) {
              s.ball = null;
              s.ballCombo = 0;
              if (s.aiState === 'chase_ball') s.aiState = 'idle';
            }
          }

          // --- BUDDY 3D WORLD SURFACE KINEMATICS (CLIMBING, HIDING/PEEKING, ROOF, FLOOR) ---
          if (!s.isPickedUp) {
            const attachedWin = s.attachedWindowId
              ? wins.find((w) => w.id === s.attachedWindowId && w.isOpen)
              : null;

            // Detach cleanly if attached window closed, minimized, or became fullscreen/maximized!
            const attachedStillValid =
              attachedWin &&
              (s.surface === 'hiding_behind'
                ? isHideableWindow(attachedWin, s.width, s.groundY)
                : isClimbableWindow(attachedWin, s.width, s.groundY));

            if (s.surface !== 'floor' && !attachedStillValid) {
              if (
                s.surface === 'window_roof' ||
                s.surface === 'climb_left' ||
                s.surface === 'climb_right'
              ) {
                triggerWindowFall(
                  s.lastAttachedZIndex,
                  (Math.random() - 0.5) * 48
                );
              } else {
                // Window closed while hiding: smoothly drop to taskbar if above it, or stay standing!
                if (s.y < s.groundY - 24) {
                  triggerWindowFall(s.lastAttachedZIndex, 0);
                } else {
                  detachToFloor(0);
                  s.y = s.groundY;
                }
              }
            }

            if (s.surface === 'hiding_behind' && attachedWin) {
              s.lastAttachedZIndex = attachedWin.zIndex;
              syncCanvasZIndex(Math.max(11, 15 + attachedWin.zIndex - 1));

              const dwx = attachedWin.x - s.lastWinX;
              const dwy = attachedWin.y - s.lastWinY;
              s.lastWinX = attachedWin.x;
              s.lastWinY = attachedWin.y;

              // Follow slow/moderate drags smoothly; only pop out if yanked rapidly!
              if (Math.hypot(dwx, dwy) > 48) {
                detachToFloor(-125);
                s.vx = clamp(-dwx * 3.5, -180, 180);
                maybeSay(['Huch! Mein Versteck haut ab!'], 0.75, 2.8);
              } else {
                // Track window translation 1:1 so he never lags behind a moving window
                s.x += dwx;
                s.y += dwy;

                const outDir = s.hideSide === 'right' ? 1 : -1;
                const borderX =
                  s.hideSide === 'right'
                    ? attachedWin.x + attachedWin.width
                    : attachedWin.x;

                // Flip side automatically if user pushed the window right up against the screen edge
                const availOutSpace =
                  s.hideSide === 'right'
                    ? s.width - borderX
                    : borderX;
                if (availOutSpace < 36) {
                  const otherSide = s.hideSide === 'right' ? 'left' : 'right';
                  const otherSpace =
                    otherSide === 'right'
                      ? s.width - (attachedWin.x + attachedWin.width)
                      : attachedWin.x;
                  if (otherSpace >= 46) {
                    s.hideSide = otherSide;
                  }
                }

                // Exact polished anchor coordinates relative to the real Windows window border:
                // - hiddenInsideX: fully tucked behind destination-out mask
                // - peekEdgeX: shoulder stays tucked behind border while head & gripping hand clearly lean out!
                const hiddenInsideX = borderX - outDir * 38;
                const peekEdgeX =
                  borderX +
                  outDir * (6 + Math.sin(s.time * 2.1) * 2.5);
                const winBottom = attachedWin.y + attachedWin.height;
                const targetHideY =
                  winBottom >= s.groundY - 54
                    ? s.groundY
                    : clamp(
                        winBottom - 16,
                        attachedWin.y + 106,
                        s.groundY
                      );

                s.facing = outDir;
                s.y += (targetHideY - s.y) * Math.min(1, dt * 8);
                s.hidePhaseTimer -= dt;

                if (s.hidePhase === 'entering') {
                  s.x += (hiddenInsideX - s.x) * Math.min(1, dt * 7);
                  s.occlusionShadow = Math.min(0.72, s.occlusionShadow + dt * 2.4);
                  s.peekProgress = Math.max(0, s.peekProgress - dt * 4.5);
                  if (s.hidePhaseTimer <= 0) {
                    s.hidePhase = 'hidden';
                    s.hidePhaseTimer = 1.3 + Math.random() * 0.9;
                  }
                } else if (s.hidePhase === 'hidden') {
                  s.x += (hiddenInsideX - s.x) * Math.min(1, dt * 8);
                  s.occlusionShadow = 0.72;
                  s.peekProgress = 0;
                  if (s.hidePhaseTimer <= 0) {
                    s.hidePhase = 'peeking';
                    s.hidePhaseTimer = 5.0 + Math.random() * 3.0;
                    maybeSay(SPEECH_LINES.hiding, 0.7, 3.0);
                  }
                } else if (s.hidePhase === 'peeking') {
                  s.x += (peekEdgeX - s.x) * Math.min(1, dt * 7);
                  s.peekProgress = Math.min(1, s.peekProgress + dt * 3.0);
                  s.occlusionShadow = Math.max(0.24, s.occlusionShadow - dt * 1.4);
                  if (s.hidePhaseTimer <= 0) {
                    s.hidePhase = 'exiting';
                    s.hidePhaseTimer = 0.58;
                  }
                } else if (s.hidePhase === 'exiting') {
                  s.peekProgress = Math.max(0, s.peekProgress - dt * 3.5);
                  s.occlusionShadow = Math.max(0, s.occlusionShadow - dt * 2.6);
                  const outX = clamp(borderX + outDir * 32, 38, s.width - 38);
                  s.x += (outX - s.x) * Math.min(1, dt * 7.5);
                  if (s.hidePhaseTimer <= 0) {
                    if (s.y < s.groundY - 14) {
                      detachToFloor(-55);
                      s.vx = outDir * 58;
                    } else {
                      detachToFloor(0);
                      s.y = s.groundY;
                      s.vx = 0;
                    }
                    s.aiState = 'idle';
                    s.aiTimer = 3.2;
                  }
                }
              }
            } else if (
              (s.surface === 'climb_left' || s.surface === 'climb_right') &&
              attachedWin
            ) {
              // Keeps climbing smoothly even if covered by a newer frontmost window!
              s.lastAttachedZIndex = attachedWin.zIndex;
              syncCanvasZIndex(FRONT_CANVAS_Z);
              s.occlusionShadow = Math.max(0, s.occlusionShadow - dt * 4);
              const edgeX =
                s.surface === 'climb_left'
                  ? attachedWin.x - 11
                  : attachedWin.x + attachedWin.width + 11;
              s.x = edgeX;
              s.facing = s.surface === 'climb_left' ? 1 : -1;
              s.y -= 86 * speedBoost * dt;
              s.climbPhase += dt * 13 * speedBoost;

              if (s.y <= attachedWin.y + 4) {
                s.y = attachedWin.y;
                s.x =
                  s.surface === 'climb_left'
                    ? attachedWin.x + 26
                    : attachedWin.x + attachedWin.width - 26;
                s.surface = 'window_roof';
                s.lastWinX = attachedWin.x;
                s.lastWinY = attachedWin.y;
                s.squashX = 1.16;
                s.squashY = 0.85;
                s.aiState = 'sit';
                // Stay sitting comfortably for a long stretch instead of jumping off quickly
                s.aiTimer = 22 + Math.random() * 18;
                maybeSay(SPEECH_LINES.climb, 0.72, 3.2);
                addXpAndCoins(6, 0);
              }
            } else if (s.surface === 'window_roof' && attachedWin) {
              s.lastAttachedZIndex = attachedWin.zIndex;
              syncCanvasZIndex(FRONT_CANVAS_Z);
              s.occlusionShadow = Math.max(0, s.occlusionShadow - dt * 4);
              const dwx = attachedWin.x - s.lastWinX;
              const dwy = attachedWin.y - s.lastWinY;
              s.lastWinX = attachedWin.x;
              s.lastWinY = attachedWin.y;

              const slippedOffEdge =
                s.x + dwx < attachedWin.x - 16 ||
                s.x + dwx > attachedWin.x + attachedWin.width + 16;

              if (slippedOffEdge || dwy > 28 || Math.hypot(dwx, dwy) > 48) {
                triggerWindowFall(
                  attachedWin.zIndex,
                  clamp(dwx * 6.5, -240, 240)
                );
                maybeSay(['Whoa, kleines Erdbeben hier oben!'], 0.75, 2.8);
              } else {
                const edgeMargin =
                  s.aiState === 'approach_climb_from_roof' ? -12 : 22;
                s.x = clamp(
                  s.x + dwx,
                  attachedWin.x + edgeMargin,
                  attachedWin.x + attachedWin.width - edgeMargin
                );
                s.y = attachedWin.y;

                // Autonomous window-hopping: prioritize climbing onto a newer higher window dragged/opened over the Mii
                // EVEN while an active animation (typing/reading/video/music) is running!
                if (
                  gs === 'PLAYING' &&
                  !s.isSleeping &&
                  !s.food &&
                  s.aiState !== 'approach_climb_from_roof' &&
                  s.windowHopCooldown <= 0
                ) {
                  const coveringWin = wins
                    .filter(
                      (w) =>
                        w.id !== attachedWin.id &&
                        w.zIndex > attachedWin.zIndex &&
                        isClimbableWindow(w, s.width, s.groundY) &&
                        w.y < attachedWin.y - 14 &&
                        w.y + w.height >= attachedWin.y - 54 &&
                        s.x >= w.x - 14 &&
                        s.x <= w.x + w.width + 14
                    )
                    .sort((a, b) => b.zIndex - a.zIndex)[0];

                  if (coveringWin) {
                    const leftEdge = coveringWin.x - 11;
                    const rightEdge = coveringWin.x + coveringWin.width + 11;
                    const leftOnRoof =
                      coveringWin.x >= 18 &&
                      leftEdge >= attachedWin.x - 12 &&
                      leftEdge <= attachedWin.x + attachedWin.width + 12;
                    const rightOnRoof =
                      coveringWin.x + coveringWin.width <= s.width - 18 &&
                      rightEdge >= attachedWin.x - 12 &&
                      rightEdge <= attachedWin.x + attachedWin.width + 12;

                    if (leftOnRoof || rightOnRoof) {
                      if (s.overlapClimbWinId === coveringWin.id) {
                        s.overlapClimbTimer += dt;
                      } else {
                        s.overlapClimbWinId = coveringWin.id;
                        s.overlapClimbTimer = 0;
                      }
                      if (s.overlapClimbTimer >= 0.45) {
                        const chosenSide: 'left' | 'right' =
                          leftOnRoof && !rightOnRoof
                            ? 'left'
                            : rightOnRoof && !leftOnRoof
                              ? 'right'
                              : Math.abs(s.x - leftEdge) <=
                                  Math.abs(s.x - rightEdge)
                                ? 'left'
                                : 'right';
                        s.pendingClimbWindowId = coveringWin.id;
                        s.pendingClimbSide = chosenSide;
                        s.aiState = 'approach_climb_from_roof';
                        s.aiTimer = 8;
                        s.overlapClimbTimer = 0;
                        s.overlapClimbWinId = null;
                        maybeSay(SPEECH_LINES.windowHop, 0.8, 3.0);
                      }
                    } else {
                      s.overlapClimbTimer = 0;
                      s.overlapClimbWinId = null;
                    }
                  } else {
                    s.overlapClimbTimer = 0;
                    s.overlapClimbWinId = null;
                  }
                }

                s.aiTimer -= dt;
                if (s.food && !s.isSleeping) {
                  // Eat/drink directly while sitting on top of the window!
                  stepDirectEating();
                } else if (
                  s.aiState === 'approach_climb_from_roof' &&
                  s.pendingClimbWindowId
                ) {
                  // Priority: climb onto the newer window FIRST, then resume animation up there!
                  const targetWin = wins.find(
                    (w) =>
                      w.id === s.pendingClimbWindowId &&
                      isClimbableWindow(w, s.width, s.groundY)
                  );
                  if (!targetWin) {
                    s.aiState = 'sit';
                    s.pendingClimbWindowId = null;
                    s.aiTimer = 16;
                  } else {
                    const edgeX =
                      s.pendingClimbSide === 'left'
                        ? targetWin.x - 11
                        : targetWin.x + targetWin.width + 11;
                    const stillReachableOnRoof =
                      edgeX >= attachedWin.x - 18 &&
                      edgeX <= attachedWin.x + attachedWin.width + 18;
                    if (!stillReachableOnRoof || s.aiTimer <= 0) {
                      s.aiState = 'sit';
                      s.pendingClimbWindowId = null;
                      s.aiTimer = 16;
                    } else {
                      const dist = edgeX - s.x;
                      if (Math.abs(dist) < 10) {
                        s.x = edgeX;
                        s.surface =
                          s.pendingClimbSide === 'left'
                            ? 'climb_left'
                            : 'climb_right';
                        s.attachedWindowId = targetWin.id;
                        s.lastAttachedZIndex = targetWin.zIndex;
                        s.lastWinX = targetWin.x;
                        s.lastWinY = targetWin.y;
                        s.pendingClimbWindowId = null;
                        s.aiState = 'idle';
                        s.windowHopCooldown = 6;
                      } else {
                        s.facing = dist >= 0 ? 1 : -1;
                        s.x +=
                          Math.sign(dist) *
                          Math.min(Math.abs(dist), 108 * speedBoost * dt);
                        s.walkPhase += dt * 11 * speedBoost;
                      }
                    }
                  }
                } else if (activeActivity !== 'none') {
                  // Stay calmly seated on the window roof while working/typing/watching!
                  s.aiState = 'sit';
                  s.pendingClimbWindowId = null;
                  s.aiTimer = Math.max(s.aiTimer, 8);
                } else if (s.aiState === 'walk') {
                  const clampedTarget = clamp(
                    s.targetX,
                    attachedWin.x + 24,
                    attachedWin.x + attachedWin.width - 24
                  );
                  const dist = clampedTarget - s.x;
                  if (Math.abs(dist) < 5 || s.aiTimer <= 0) {
                    s.aiState = 'sit';
                    s.aiTimer = 18 + Math.random() * 18;
                  } else {
                    s.facing = dist >= 0 ? 1 : -1;
                    s.x +=
                      Math.sign(dist) *
                      Math.min(Math.abs(dist), 62 * speedBoost * dt);
                    s.walkPhase += dt * 9.5 * speedBoost;
                  }
                } else if (s.aiTimer <= 0) {
                  const isOccludedBehindNewer =
                    getOccludingWindows(wins).length > 0;
                  const roll = Math.random();
                  if (roll < 0.56 || isOccludedBehindNewer) {
                    // Relax and keep sitting comfortably on the window edge!
                    s.aiState = 'sit';
                    s.aiTimer = 16 + Math.random() * 16;
                  } else if (roll < 0.87) {
                    s.aiState = 'walk';
                    s.targetX =
                      attachedWin.x +
                      26 +
                      Math.random() * Math.max(20, attachedWin.width - 52);
                    s.aiTimer = 4.5;
                  } else {
                    detachToFloor(-185);
                    s.vx = (Math.random() < 0.5 ? -1 : 1) * 90;
                    s.aiState = 'idle';
                    s.aiTimer = 4.0;
                    s.windowHopCooldown = 12;
                  }
                }
              }
            } else {
              // FLOOR MODE (Taskbar / Mid-Air Realistic Fall Physics)
              syncCanvasZIndex(FRONT_CANVAS_Z);
              s.occlusionShadow = Math.max(0, s.occlusionShadow - dt * 4);
              s.peekProgress = Math.max(0, s.peekProgress - dt * 5);

              if (s.y < s.groundY || s.vy < 0 || s.fallHangTimer > 0) {
                if (s.fallHangTimer > 0) {
                  // Brief realistic hang-time moment of shock when window vanishes beneath feet
                  s.fallHangTimer = Math.max(0, s.fallHangTimer - dt);
                  s.x = clamp(s.x + s.vx * dt * 0.35, 38, s.width - 38);
                } else {
                  s.vy = Math.min(920, s.vy + 1240 * dt);
                  s.x += s.vx * dt;
                  s.y += s.vy * dt;
                  s.vx *= Math.pow(0.992, dt * 60);

                  // Can land cleanly on a LOWER open non-fullscreen Windows window along the fall path
                  if (s.vy > 0) {
                    const openWins = wins
                      .filter((w) => isClimbableWindow(w, s.width, s.groundY))
                      .sort((a, b) => b.zIndex - a.zIndex);
                    for (const win of openWins) {
                      const isLowerThanStart =
                        !s.isFallingFromWindow || win.y > s.fallStartY + 30;
                      if (
                        isLowerThanStart &&
                        s.x >= win.x + 16 &&
                        s.x <= win.x + win.width - 16 &&
                        s.y >= win.y - 6 &&
                        s.y <= win.y + 20
                      ) {
                        const impactVy = s.vy;
                        s.y = win.y;
                        s.vy = 0;
                        s.vx = 0;
                        s.surface = 'window_roof';
                        s.attachedWindowId = win.id;
                        s.lastAttachedZIndex = win.zIndex;
                        s.lastWinX = win.x;
                        s.lastWinY = win.y;
                        s.squashX = impactVy > 360 ? 1.28 : 1.18;
                        s.squashY = impactVy > 360 ? 0.74 : 0.84;
                        s.isFallingFromWindow = false;
                        s.hasBounced = false;
                        s.fallZLayer = null;
                        s.aiState = 'sit';
                        s.aiTimer = 18 + Math.random() * 14;
                        spawnParticles(
                          s.x,
                          win.y - 2,
                          impactVy > 360 ? 8 : 4,
                          'dust',
                          ['#E2E8F0', '#CBD5E1'],
                          55
                        );
                        break;
                      }
                    }
                  }

                  // Impact on the real Windows Taskbar!
                  if (s.surface === 'floor' && s.y >= s.groundY) {
                    const impactVy = s.vy;
                    const fallDist = Math.max(0, s.groundY - s.fallStartY);
                    s.y = s.groundY;

                    if (
                      ((s.isFallingFromWindow && fallDist > 90) ||
                        impactVy > 360) &&
                      !s.hasBounced &&
                      impactVy > 410
                    ) {
                      // First heavy taskbar impact: big squash, dust burst & tiny realistic bounce!
                      s.squashX = 1.36;
                      s.squashY = 0.66;
                      s.vy = -Math.min(185, impactVy * 0.21);
                      s.vx *= 0.45;
                      s.hasBounced = true;
                      s.fallZLayer = null;
                      soundEngine.playLand();
                      spawnParticles(
                        s.x,
                        s.groundY - 2,
                        10,
                        'dust',
                        ['#E2E8F0', '#CBD5E1', '#94A3B8'],
                        72
                      );
                    } else {
                      if (impactVy > 120) {
                        s.squashX = s.hasBounced ? 1.22 : 1.26;
                        s.squashY = s.hasBounced ? 0.8 : 0.76;
                        soundEngine.playLand();
                        spawnParticles(
                          s.x,
                          s.groundY - 2,
                          s.hasBounced ? 6 : 5,
                          'dust',
                          ['#E2E8F0', '#CBD5E1'],
                          52
                        );
                      }
                      if (s.isFallingFromWindow && fallDist > 105) {
                        s.aiState = 'sit';
                        s.aiTimer = 2.4;
                        maybeSay(FALL_LINES, 0.8, 3.2);
                      }
                      s.vy = 0;
                      s.vx = 0;
                      s.isFallingFromWindow = false;
                      s.hasBounced = false;
                      s.fallZLayer = null;
                    }
                  }
                  s.x = clamp(s.x, 38, s.width - 38);
                }
              } else if (!s.isSleeping) {
                // Grounded AI priorities: Food -> Ball -> Approach Climb -> Approach Hide -> Approach Icon -> Cozy Corner / Stroll
                if (s.food) {
                  stepDirectEating();
                } else if (s.ball) {
                  const dist = s.ball.x - s.x;
                  if (Math.abs(dist) > 18) {
                    s.facing = dist >= 0 ? 1 : -1;
                    s.x +=
                      Math.sign(dist) *
                      Math.min(Math.abs(dist), 182 * speedBoost * dt);
                    s.walkPhase += dt * 15 * speedBoost;
                    s.aiState = 'chase_ball';
                  }
                } else if (s.aiState === 'approach_climb' && s.pendingClimbWindowId) {
                  const win = wins.find(
                    (w) =>
                      w.id === s.pendingClimbWindowId &&
                      isClimbableWindow(w, s.width, s.groundY)
                  );
                  if (!win) {
                    s.aiState = 'idle';
                    s.pendingClimbWindowId = null;
                  } else {
                    const edgeX =
                      s.pendingClimbSide === 'left'
                        ? win.x - 11
                        : win.x + win.width + 11;
                    const dist = edgeX - s.x;
                    if (Math.abs(dist) < 10) {
                      s.x = edgeX;
                      s.surface =
                        s.pendingClimbSide === 'left'
                          ? 'climb_left'
                          : 'climb_right';
                      s.attachedWindowId = win.id;
                      s.lastAttachedZIndex = win.zIndex;
                      s.lastWinX = win.x;
                      s.lastWinY = win.y;
                      s.y = Math.min(s.groundY, win.y + win.height);
                      s.pendingClimbWindowId = null;
                    } else {
                      s.facing = dist >= 0 ? 1 : -1;
                      s.x +=
                        Math.sign(dist) *
                        Math.min(Math.abs(dist), 112 * speedBoost * dt);
                      s.walkPhase += dt * 11 * speedBoost;
                    }
                  }
                } else if (s.aiState === 'approach_hide' && s.pendingHideWindowId) {
                  const win = wins.find(
                    (w) =>
                      w.id === s.pendingHideWindowId &&
                      isHideableWindow(w, s.width, s.groundY)
                  );
                  if (!win) {
                    s.aiState = 'idle';
                    s.pendingHideWindowId = null;
                  } else {
                    const entryX =
                      s.pendingHideSide === 'right'
                        ? win.x + win.width + 10
                        : win.x - 10;
                    const dist = entryX - s.x;
                    if (Math.abs(dist) < 12) {
                      s.surface = 'hiding_behind';
                      s.attachedWindowId = win.id;
                      s.lastAttachedZIndex = win.zIndex;
                      s.lastWinX = win.x;
                      s.lastWinY = win.y;
                      s.hideSide = s.pendingHideSide;
                      s.hidePhase = 'entering';
                      s.hidePhaseTimer = 0.65;
                      s.peekProgress = 0;
                      s.occlusionShadow = 0.25;
                      s.pendingHideWindowId = null;
                      s.aiState = 'idle';
                      syncCanvasZIndex(Math.max(11, 15 + win.zIndex - 1));
                    } else {
                      s.facing = dist >= 0 ? 1 : -1;
                      s.x +=
                        Math.sign(dist) *
                        Math.min(Math.abs(dist), 108 * speedBoost * dt);
                      s.walkPhase += dt * 11 * speedBoost;
                    }
                  }
                } else {
                  // PRIORITY: Check if a newly opened or dragged window moved over the Mii on the taskbar
                  // EVEN if he is currently in an activity animation (climb first, then resume animation up top!)
                  let triggeredOverlapClimb = false;
                  if (gs === 'PLAYING' && s.windowHopCooldown <= 0) {
                    const coveringWin = wins
                      .filter(
                        (w) =>
                          isClimbableWindow(w, s.width, s.groundY) &&
                          w.y < s.groundY - 56 &&
                          w.y + w.height >= s.groundY - 96 &&
                          s.x >= w.x - 10 &&
                          s.x <= w.x + w.width + 10
                      )
                      .sort((a, b) => b.zIndex - a.zIndex)[0];

                    if (coveringWin) {
                      if (s.overlapClimbWinId === coveringWin.id) {
                        s.overlapClimbTimer += dt;
                      } else {
                        s.overlapClimbWinId = coveringWin.id;
                        s.overlapClimbTimer = 0;
                      }
                      if (s.overlapClimbTimer >= 0.45) {
                        const leftOk = coveringWin.x >= 18;
                        const rightOk =
                          coveringWin.x + coveringWin.width <= s.width - 18;
                        if (leftOk || rightOk) {
                          s.pendingClimbWindowId = coveringWin.id;
                          s.pendingClimbSide =
                            leftOk && !rightOk
                              ? 'left'
                              : rightOk && !leftOk
                                ? 'right'
                                : Math.abs(s.x - coveringWin.x) <=
                                    Math.abs(
                                      s.x - (coveringWin.x + coveringWin.width)
                                    )
                                  ? 'left'
                                  : 'right';
                          s.aiState = 'approach_climb';
                          s.aiTimer = 8;
                          s.windowHopCooldown = 8;
                          s.overlapClimbTimer = 0;
                          s.overlapClimbWinId = null;
                          triggeredOverlapClimb = true;
                          maybeSay(SPEECH_LINES.windowHop, 0.78, 3.0);
                        }
                      }
                    } else {
                      s.overlapClimbTimer = 0;
                      s.overlapClimbWinId = null;
                    }
                  }

                  if (triggeredOverlapClimb) {
                    // Already transitioning to approach_climb
                  } else if (activeActivity !== 'none') {
                    // Consistent working / media animation: stay steady while no new window is covering him
                    s.aiState = 'idle';
                    s.aiTimer = 3.0;
                  } else {
                    // Relaxed autonomous decision making on the real Windows desktop
                    s.aiTimer -= dt;
                  if (s.aiState === 'walk') {
                    const dist = s.targetX - s.x;
                    if (Math.abs(dist) < 7 || s.aiTimer <= 0) {
                      s.aiState = Math.random() < 0.4 ? 'sit' : 'idle';
                      s.aiTimer = 3.8 + Math.random() * 4.2;
                      if (Math.random() < 0.22) s.waveTimer = 1.2;
                    } else {
                      const speed = 82 * speedBoost;
                      s.facing = dist >= 0 ? 1 : -1;
                      s.x += Math.sign(dist) * Math.min(Math.abs(dist), speed * dt);
                      s.walkPhase += dt * 9.5 * speedBoost;
                      if (s.energizedTimer > 0 && s.dustTimer <= 0) {
                        s.dustTimer = 0.22;
                        spawnParticles(s.x - s.facing * 8, s.groundY - 2, 1, 'dust', ['#E2E8F0'], 24);
                      }
                    }
                  } else if (s.aiTimer <= 0) {
                    const climbableWins = wins.filter((w) =>
                      isClimbableWindow(w, s.width, s.groundY)
                    );
                    const hideableWins = wins.filter((w) =>
                      isHideableWindow(w, s.width, s.groundY)
                    );
                    const roll = Math.random();

                    if (
                      gs === 'PLAYING' &&
                      hideableWins.length > 0 &&
                      roll < 0.2
                    ) {
                      const chosen = pickRandom(hideableWins);
                      const leftSpace = chosen.x;
                      const rightSpace = s.width - (chosen.x + chosen.width);
                      s.pendingHideWindowId = chosen.id;
                      s.pendingHideSide = rightSpace >= leftSpace ? 'right' : 'left';
                      s.aiState = 'approach_hide';
                      s.aiTimer = 8;
                    } else if (
                      gs === 'PLAYING' &&
                      climbableWins.length > 0 &&
                      roll < 0.42
                    ) {
                      const chosen = pickRandom(climbableWins);
                      s.pendingClimbWindowId = chosen.id;
                      const leftOk = chosen.x >= 18;
                      const rightOk = chosen.x + chosen.width <= s.width - 18;
                      s.pendingClimbSide =
                        leftOk && !rightOk
                          ? 'left'
                          : rightOk && !leftOk
                            ? 'right'
                            : Math.random() < 0.5
                              ? 'left'
                              : 'right';
                      s.aiState = 'approach_climb';
                      s.aiTimer = 8;
                    } else if (roll < 0.78) {
                      s.aiState = 'walk';
                      const margin = 88;
                      s.targetX =
                        margin + Math.random() * Math.max(40, s.width - margin * 2);
                      s.aiTimer = 6.0;
                    } else {
                      s.aiState = 'sit';
                      s.aiTimer = 5.0 + Math.random() * 5.0;
                    }
                  }
                  }
                }
              }
            }
          }

          // Smooth gaze toward user's mouse cursor (local or real global Windows cursor)
          const gazeX = s.pointerInside
            ? s.pointerX
            : extCursor
              ? extCursor.x
              : null;
          const gazeY = s.pointerInside
            ? s.pointerY
            : extCursor
              ? extCursor.y
              : null;
          const targetLookX =
            gazeX !== null ? clamp((gazeX - s.x) / 220, -1, 1) : 0;
          const targetLookY =
            gazeY !== null ? clamp((gazeY - (s.y - 72)) / 200, -1, 1) : 0;
          s.lookX += (targetLookX - s.lookX) * Math.min(1, dt * 6);
          s.lookY += (targetLookY - s.lookY) * Math.min(1, dt * 6);
          const targetTilt = s.isPickedUp ? 0 : s.lookX * 0.09;
          s.headTilt += (targetTilt - s.headTilt) * Math.min(1, dt * 7);

          // Update particles
          for (let i = s.particles.length - 1; i >= 0; i--) {
            const p = s.particles[i];
            p.life -= dt;
            if (p.life <= 0) {
              s.particles.splice(i, 1);
              continue;
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.rotation += p.vRot * dt;
            if (
              p.kind === 'crumb' ||
              p.kind === 'confetti' ||
              p.kind === 'popcorn' ||
              p.kind === 'paper'
            ) {
              p.vy += 310 * dt;
            } else if (
              p.kind === 'bubble' ||
              p.kind === 'heart' ||
              p.kind === 'note' ||
              p.kind === 'fizz'
            ) {
              p.vy -= 24 * dt;
              p.vx *= 0.97;
            } else if (p.kind === 'dust') {
              p.vx *= 0.92;
              p.vy -= 12 * dt;
            } else if (p.kind === 'coin') {
              p.vx *= 0.94;
              p.vy *= 0.96;
            }
          }

          s.hudEmitTimer += dt;
          if (s.hudEmitTimer >= 0.25) {
            s.hudEmitTimer = 0;
            emitHudNow();
          }
        }

        // --- RENDER (100% transparent background for real Windows desktop overlay) ---
        ctx.clearRect(0, 0, s.width, s.height);

        if (s.ball) {
          drawPlayBall(
            ctx,
            s.ball.x,
            s.ball.y,
            s.ball.radius,
            s.ball.rotation,
            s.groundY
          );
        }

        const isClimbing =
          s.surface === 'climb_left' || s.surface === 'climb_right';
        const isPeeking = s.surface === 'hiding_behind';
        const isPerched =
          s.surface === 'window_roof' &&
          s.aiState !== 'walk' &&
          s.aiState !== 'approach_climb_from_roof';
        const isFalling =
          s.surface === 'floor' &&
          !s.isPickedUp &&
          s.y < s.groundY - 12 &&
          (s.vy > 45 || s.fallHangTimer > 0 || s.isFallingFromWindow);
        const isWalking =
          !s.isPickedUp &&
          !s.isSleeping &&
          !isClimbing &&
          !isPeeking &&
          !isFalling &&
          (s.aiState === 'walk' ||
            s.aiState === 'chase_ball' ||
            s.aiState === 'approach_climb' ||
            s.aiState === 'approach_climb_from_roof' ||
            s.aiState === 'approach_hide') &&
          (s.surface === 'window_roof' || s.y >= s.groundY - 1);

        const activeFoodDef = s.food
          ? FOODS.find((f) => f.id === s.food!.id)
          : null;
        const shadowBaseY = s.surface === 'window_roof' ? s.y : s.groundY;

        drawMiiBuddy(
          ctx,
          prof,
          {
            x: s.x,
            y: s.y,
            groundY: shadowBaseY,
            facing: s.facing,
            scale,
            walkPhase: s.walkPhase,
            isWalking,
            isSitting:
              s.surface === 'floor' &&
              s.aiState === 'sit' &&
              !s.isPickedUp &&
              !s.isSleeping &&
              !isFalling,
            isPerchedOnWindow: isPerched,
            isClimbing,
            climbSide: s.surface === 'climb_right' ? 'right' : 'left',
            climbPhase: s.climbPhase,
            isPeeking,
            peekSide: s.hideSide,
            peekProgress: s.peekProgress,
            occlusionShadow: s.occlusionShadow,
            isSleeping: s.isSleeping,
            isPickedUp: s.isPickedUp,
            isFalling,
            fallSpeed: Math.max(0, s.vy),
            isEating: Boolean(s.food?.beingEaten && !activeFoodDef?.isDrink),
            isDrinking: Boolean(s.food?.beingEaten && activeFoodDef?.isDrink),
            chewPhase: s.chewPhase,
            waveTimer: s.waveTimer,
            blushAmount: s.blushAmount,
            energizedTimer: s.energizedTimer,
            squashX: s.squashX,
            squashY: s.squashY,
            headTilt: s.headTilt,
            lookX: s.lookX,
            lookY: s.lookY,
            blinkAmount:
              s.blinkDuration > 0
                ? Math.sin((s.blinkDuration / 0.14) * Math.PI)
                : 0,
            mood: computeMood(activeActivity),
            hygiene: s.needs.hygiene,
            hunger: s.needs.hunger,
            energy: s.needs.energy,
            happiness: s.needs.happiness,
            time: s.time,
            dragVelX: isFalling ? s.vx : s.dragVelX,
            activity:
              isPeeking ||
              isFalling ||
              isClimbing ||
              s.aiState === 'approach_climb' ||
              s.aiState === 'approach_climb_from_roof'
                ? 'none'
                : activeActivity,
            beatPhase:
              activeActivity === 'music'
                ? soundEngine.getMusicBeatPhase() || (s.time * 1.8) % 1
                : 0,
          },
          {
            face: faceImgRef.current,
            shirt: shirtImgRef.current,
            pants: pantsImgRef.current,
          }
        );

        if (s.food) {
          const biteScale = 0.58 + (s.food.bitesLeft / 4) * 0.42;
          drawFoodItem(
            ctx,
            s.food.id,
            s.food.x,
            s.food.y,
            biteScale * 0.78,
            s.food.rotation
          );
        }

        drawParticles(ctx, s.particles);

        // REAL-TIME Z-ORDER OCCLUSION: erase any pixels of the Mii covered by newer real Windows windows
        // (or by the window he is hiding behind!) BEFORE drawing his peeking speech bubble so text stays readable.
        const occluders = getOccludingWindows(wins);
        if (occluders.length > 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'destination-out';
          ctx.fillStyle = '#000000';
          for (const frontWin of occluders) {
            ctx.fillRect(
              frontWin.x,
              frontWin.y,
              frontWin.width,
              frontWin.height
            );
          }
          ctx.restore();
        }

        // Only draw speech bubble when Buddy isn't completely buried behind a newer window
        const headVisible =
          !isPointOccluded(
            s.x + (isPeeking ? (s.hideSide === 'right' ? 1 : -1) * 16 : 0),
            s.y - 78 * scale
          );
        if (s.speechText && gs === 'PLAYING' && headVisible) {
          const bh = prof.bodyHeight ?? 1;
          const peekShiftX = isPeeking
            ? (s.hideSide === 'right' ? 1 : -1) * (18 + s.peekProgress * 18) * scale
            : 0;
          drawSpeechBubble(
            ctx,
            s.x + peekShiftX,
            s.y - (168 * scale * bh + 12),
            s.speechText,
            s.width
          );
        }

        if (tm === 'SPONGE' && gs === 'PLAYING' && s.pointerInside) {
          drawSpongeCursor(ctx, s.pointerX, s.pointerY);
        }

        rafId = requestAnimationFrame(step);
      };

      rafId = requestAnimationFrame(step);

      return () => {
        cancelAnimationFrame(rafId);
        observer.disconnect();
        window.removeEventListener('resize', resize);
        window.removeEventListener('blur', handleBlur);
        window.removeEventListener('contextmenu', onContextMenu);
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('mousemove', onMouseMoveHover);
        window.removeEventListener('pointerup', onPointerUp);
        document.removeEventListener('mouseleave', onDocumentLeave);
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        className={`block h-full w-full touch-none ${
          toolMode === 'SPONGE' && gameState === 'PLAYING'
            ? 'cursor-none pointer-events-auto'
            : 'pointer-events-none'
        }`}
        aria-label="DeskMii Spielfläche"
      />
    );
  }
);
