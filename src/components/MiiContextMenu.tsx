import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  Coins,
  Droplets,
  Eye,
  EyeOff,
  Film,
  Hammer,
  Hand,
  Heart,
  Lock,
  Mail,
  Monitor,
  Moon,
  Music,
  Pause,
  Pin,
  PinOff,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Sun,
  Tablet,
  Utensils,
  Volleyball,
  Wrench,
  Zap,
} from 'lucide-react';
import { FOODS } from '../constants';
import { drawFoodItem } from '../game/miiRenderer';
import {
  DesktopActivityKind,
  FoodId,
  HudSnapshot,
  MiiProfile,
  SlapstickGagId,
  ToolMode,
} from '../types';

interface MiiContextMenuProps {
  anchorX: number;
  feetY: number;
  headY: number;
  profile: MiiProfile;
  hud: HudSnapshot;
  toolMode: ToolMode;
  bridgeConnected: boolean;
  manualActivity: DesktopActivityKind;
  dashboardPinned: boolean;
  hasClimbableWindow: boolean;
  hasHideableWindow: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onClose: () => void;
  onFeed: (foodId: FoodId) => void;
  onToggleSponge: () => void;
  onToggleHammer: () => void;
  onTriggerSlapstick: (gag: SlapstickGagId) => void;
  onShower: () => void;
  onThrowBall: () => void;
  onToggleSleep: () => void;
  onClimbWindow: () => void;
  onDescendToTaskbar: () => void;
  onHideBehindWindow: () => void;
  onSelectManualActivity: (act: DesktopActivityKind) => void;
  onOpenOutfitShop: () => void;
  onOpenCustomization: () => void;
  onOpenBridge: () => void;
  onOpenIpadSwift: () => void;
  onTogglePinDashboard: () => void;
  onPause: () => void;
}

type PrimaryBranch = 'food' | 'clothes' | 'care' | 'toolbox' | null;
type SubPopover = 'activity' | 'options' | 'pranks' | null;

const ACTIVITY_OPTIONS: {
  id: DesktopActivityKind;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: 'none', label: 'Automatisch', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { id: 'doc', label: 'Lesen', icon: <BookOpen className="h-3.5 w-3.5" /> },
  { id: 'mail', label: 'Schreiben', icon: <Mail className="h-3.5 w-3.5" /> },
  { id: 'video', label: 'Video', icon: <Film className="h-3.5 w-3.5" /> },
  { id: 'music', label: 'Musik', icon: <Music className="h-3.5 w-3.5" /> },
];

// Subtle classic 2006 Nintendo Wii horizontal pinstripe texture
const WII_SCANLINES_BG: React.CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(0deg, rgba(148, 168, 190, 0.11) 0px, rgba(148, 168, 190, 0.11) 1px, transparent 1px, transparent 4px)',
};

const MiniFoodIcon: React.FC<{ foodId: FoodId }> = ({ foodId }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = 34;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawFoodItem(ctx, foodId, size / 2, size / 2 + 1, 0.74, 0);
  }, [foodId]);

  return (
    <canvas
      ref={canvasRef}
      width={34}
      height={34}
      className="block h-[34px] w-[34px] shrink-0"
    />
  );
};

function polarToOffset(angleDeg: number, radius: number, dir: 1 | -1) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Math.cos(rad) * radius * dir,
    y: Math.sin(rad) * radius,
  };
}

function clamp(v: number, min: number, max: number): number {
  if (min > max) return (min + max) / 2;
  return Math.max(min, Math.min(max, v));
}

function rectsOverlap(
  a: { left: number; top: number; right: number; bottom: number },
  b: { left: number; top: number; right: number; bottom: number },
  pad = 0
): boolean {
  return (
    a.left - pad < b.right &&
    a.right + pad > b.left &&
    a.top - pad < b.bottom &&
    a.bottom + pad > b.top
  );
}

// Classic glossy Wii status bar fills (bright clean Wii Green / Sun Amber / Coral Red)
function wiiBarGradient(val: number): string {
  if (val >= 65) return 'from-[#6CE04E] via-[#45C232] to-[#34A825]';
  if (val >= 35) return 'from-[#FFD059] via-[#F4A622] to-[#DC8B12]';
  return 'from-[#FF7A7A] via-[#EE4B4B] to-[#D13333]';
}

export const MiiContextMenu: React.FC<MiiContextMenuProps> = ({
  anchorX,
  feetY,
  headY,
  profile,
  hud,
  toolMode,
  bridgeConnected,
  manualActivity,
  dashboardPinned,
  hasClimbableWindow,
  hasHideableWindow,
  darkMode,
  onToggleDarkMode,
  onClose,
  onFeed,
  onToggleSponge,
  onToggleHammer,
  onTriggerSlapstick,
  onShower,
  onThrowBall,
  onToggleSleep,
  onClimbWindow,
  onDescendToTaskbar,
  onHideBehindWindow,
  onSelectManualActivity,
  onOpenOutfitShop,
  onOpenCustomization,
  onOpenBridge,
  onOpenIpadSwift,
  onTogglePinDashboard,
  onPause,
}) => {
  const [activeBranch, setActiveBranch] = useState<PrimaryBranch>(null);
  const [toolboxPopover, setToolboxPopover] = useState<SubPopover>(null);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (toolboxPopover) {
        setToolboxPopover(null);
      } else if (activeBranch) {
        setActiveBranch(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeBranch, toolboxPopover, onClose]);

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 760;

  // Responsive scale for smaller screens so Wii orbs never crowd or clip
  const layoutScale = Math.min(1, Math.max(0.8, Math.min(vw / 780, vh / 560)));

  const R1 = Math.round(108 * layoutScale);
  const R2 = Math.round(184 * layoutScale);
  const PRIMARY_D = 54;
  const SUB_D = 48;
  const BADGE_W = 258;
  const BADGE_H = 104;
  const EDGE_PAD = 14;
  const GAP = 14;

  const canClimbOrDescend = hud.isClimbingOrPerched || hasClimbableWindow;
  const canHideOrPeek = hud.isHidingBehindWindow || hasHideableWindow;

  const primaryItems: {
    id: Exclude<PrimaryBranch, null>;
    label: string;
    angle: number;
    icon: React.ReactNode;
    accentClass: string;
  }[] = [
    {
      id: 'food',
      label: 'Essen & Trinken',
      angle: -57,
      icon: <Utensils className="h-[21px] w-[21px]" />,
      accentClass: 'text-[#E38B17]',
    },
    {
      id: 'clothes',
      label: 'Klamotten & Look',
      angle: -19,
      icon: <Shirt className="h-[21px] w-[21px]" />,
      accentClass: 'text-[#0099DB]',
    },
    {
      id: 'care',
      label: 'Pflege & Spiel',
      angle: 19,
      icon: <Heart className="h-[21px] w-[21px]" />,
      accentClass: 'text-[#35B541]',
    },
    {
      id: 'toolbox',
      label: 'Werkzeugkasten',
      angle: 57,
      icon: <Wrench className="h-[21px] w-[21px]" />,
      accentClass: 'text-[#5A6C7E]',
    },
  ];

  type SubCircle = {
    id: string;
    label: string;
    angle: number;
    icon: React.ReactNode;
    active?: boolean;
    onClick: () => void;
  };

  const subCircles: SubCircle[] = [];
  if (activeBranch === 'clothes') {
    subCircles.push(
      {
        id: 'outfit-shop',
        label: 'Outfit-Shop',
        angle: -20,
        icon: <ShoppingBag className="h-[19px] w-[19px]" />,
        onClick: () => {
          onClose();
          onOpenOutfitShop();
        },
      },
      {
        id: 'custom-shop',
        label: 'Anpassung',
        angle: 16,
        icon: <Smile className="h-[19px] w-[19px]" />,
        onClick: () => {
          onClose();
          onOpenCustomization();
        },
      }
    );
  } else if (activeBranch === 'care') {
    subCircles.push(
      {
        id: 'ball',
        label: 'Ball',
        angle: -56,
        icon: <Volleyball className="h-[18px] w-[18px]" />,
        onClick: () => {
          onThrowBall();
          onClose();
        },
      },
      {
        id: 'shower',
        label: 'Duschen',
        angle: -28,
        icon: <Droplets className="h-[18px] w-[18px]" />,
        onClick: () => {
          onShower();
          onClose();
        },
      },
      {
        id: 'sponge',
        label: toolMode === 'SPONGE' ? 'Schwamm aus' : 'Schwamm',
        angle: 0,
        icon: <Sparkles className="h-[18px] w-[18px]" />,
        active: toolMode === 'SPONGE',
        onClick: () => {
          onToggleSponge();
          onClose();
        },
      },
      {
        id: 'sleep',
        label: hud.isSleeping ? 'Aufwecken' : 'Schlafen',
        angle: 28,
        icon: hud.isSleeping ? (
          <Sun className="h-[18px] w-[18px]" />
        ) : (
          <Moon className="h-[18px] w-[18px]" />
        ),
        active: hud.isSleeping,
        onClick: () => {
          onToggleSleep();
          onClose();
        },
      },
      {
        id: 'pranks',
        label: 'Ärgern',
        angle: 56,
        icon: <Hammer className="h-[18px] w-[18px]" />,
        active: toolboxPopover === 'pranks' || toolMode === 'HAMMER',
        onClick: () =>
          setToolboxPopover((prev) => (prev === 'pranks' ? null : 'pranks')),
      }
    );
  } else if (activeBranch === 'toolbox') {
    const tbItems: Omit<SubCircle, 'angle'>[] = [];
    if (canClimbOrDescend) {
      tbItems.push({
        id: 'climb',
        label: hud.isClimbingOrPerched ? 'Runter' : 'Klettern',
        icon: hud.isClimbingOrPerched ? (
          <ArrowDownToLine className="h-[18px] w-[18px]" />
        ) : (
          <ArrowUpFromLine className="h-[18px] w-[18px]" />
        ),
        active: hud.isClimbingOrPerched,
        onClick: () => {
          if (hud.isClimbingOrPerched) onDescendToTaskbar();
          else onClimbWindow();
          onClose();
        },
      });
    }
    if (canHideOrPeek) {
      tbItems.push({
        id: 'hide',
        label: hud.isHidingBehindWindow ? 'Raus' : 'Verstecken',
        icon: hud.isHidingBehindWindow ? (
          <Eye className="h-[18px] w-[18px]" />
        ) : (
          <EyeOff className="h-[18px] w-[18px]" />
        ),
        active: hud.isHidingBehindWindow,
        onClick: () => {
          onHideBehindWindow();
          onClose();
        },
      });
    }
    tbItems.push(
      {
        id: 'activity',
        label: 'Aktivität',
        icon: <Activity className="h-[18px] w-[18px]" />,
        active: toolboxPopover === 'activity' || manualActivity !== 'none',
        onClick: () =>
          setToolboxPopover((prev) => (prev === 'activity' ? null : 'activity')),
      },
      {
        id: 'options',
        label: 'Optionen',
        icon: <SlidersHorizontal className="h-[18px] w-[18px]" />,
        active: toolboxPopover === 'options',
        onClick: () =>
          setToolboxPopover((prev) => (prev === 'options' ? null : 'options')),
      }
    );
    const stepDeg = 28;
    const totalSpan = (tbItems.length - 1) * stepDeg;
    const startDeg = -totalSpan / 2;
    tbItems.forEach((item, idx) => {
      subCircles.push({ ...item, angle: startDeg + idx * stepDeg });
    });
  }

  // ==================== DYNAMIC CORNER-SAFE LAYOUT SOLVER ====================
  const ring1HalfH = Math.sin((57 * Math.PI) / 180) * R1 + PRIMARY_D / 2;
  const maxSubAbsDeg =
    subCircles.length > 0
      ? Math.max(...subCircles.map((s) => Math.abs(s.angle)))
      : 0;
  const ring2HalfH =
    subCircles.length > 0
      ? Math.sin((maxSubAbsDeg * Math.PI) / 180) * R2 + SUB_D / 2
      : 0;
  const radialHalfH = Math.max(ring1HalfH, ring2HalfH);

  const SUB_LABEL_W = 108;
  const foodPanelW = 294;
  const foodPanelH = 326;
  const toolboxPanelW = 232;
  const toolboxPanelH = 264;

  const outwardReach =
    activeBranch === 'food'
      ? R1 + PRIMARY_D / 2 + 16 + foodPanelW
      : subCircles.length > 0
        ? toolboxPopover
          ? R2 + SUB_D / 2 + 16 + toolboxPanelW
          : R2 + SUB_D / 2 + SUB_LABEL_W
        : R1 + PRIMARY_D / 2 + 16;

  const spaceRight = vw - anchorX;
  const spaceLeft = anchorX;
  const neededWidth = Math.max(330, outwardReach + 28);
  const side: 1 | -1 =
    spaceRight >= neededWidth
      ? 1
      : spaceLeft >= neededWidth
        ? -1
        : spaceRight >= spaceLeft
          ? 1
          : -1;

  const desiredArcOriginX = anchorX + side * 24;
  const minArcOriginX =
    side === 1
      ? EDGE_PAD - Math.cos((57 * Math.PI) / 180) * R1 + PRIMARY_D / 2
      : EDGE_PAD + outwardReach;
  const maxArcOriginX =
    side === 1
      ? vw - EDGE_PAD - outwardReach
      : vw - EDGE_PAD + Math.cos((57 * Math.PI) / 180) * R1 - PRIMARY_D / 2;
  const arcOriginX = clamp(desiredArcOriginX, minArcOriginX, maxArcOriginX);

  const desiredHubY = (headY + feetY) * 0.5;
  let hubY = clamp(desiredHubY, EDGE_PAD + radialHalfH, vh - EDGE_PAD - radialHalfH);

  let badgeLeft = clamp(anchorX - BADGE_W / 2, EDGE_PAD, vw - BADGE_W - EDGE_PAD);
  let badgeTop = clamp(headY - BADGE_H - 14, EDGE_PAD, vh - BADGE_H - EDGE_PAD);

  const computeMenuBounds = (cy: number) => {
    const innerOffset = Math.cos((57 * Math.PI) / 180) * R1 - PRIMARY_D / 2;
    const outerCircles =
      subCircles.length > 0 ? R2 + SUB_D / 2 + SUB_LABEL_W : R1 + PRIMARY_D / 2;
    return side === 1
      ? {
          left: arcOriginX + innerOffset,
          right: arcOriginX + outerCircles,
          top: cy - radialHalfH,
          bottom: cy + radialHalfH,
        }
      : {
          left: arcOriginX - outerCircles,
          right: arcOriginX - innerOffset,
          top: cy - radialHalfH,
          bottom: cy + radialHalfH,
        };
  };

  let menuBounds = computeMenuBounds(hubY);
  const badgeRect = () => ({
    left: badgeLeft,
    right: badgeLeft + BADGE_W,
    top: badgeTop,
    bottom: badgeTop + BADGE_H,
  });

  if (rectsOverlap(badgeRect(), menuBounds, GAP)) {
    const aboveTop = menuBounds.top - BADGE_H - GAP;
    if (aboveTop >= EDGE_PAD) {
      badgeTop = aboveTop;
    } else {
      badgeTop = EDGE_PAD;
      const neededHubY = badgeTop + BADGE_H + GAP + radialHalfH;
      if (neededHubY <= vh - EDGE_PAD - radialHalfH) {
        hubY = neededHubY;
        menuBounds = computeMenuBounds(hubY);
      } else {
        badgeLeft =
          side === 1
            ? clamp(menuBounds.left - BADGE_W - GAP, EDGE_PAD, vw - BADGE_W - EDGE_PAD)
            : clamp(menuBounds.right + GAP, EDGE_PAD, vw - BADGE_W - EDGE_PAD);
      }
    }
  }

  const rawFoodLeft =
    side === 1
      ? arcOriginX + R1 + PRIMARY_D / 2 + 16
      : arcOriginX - R1 - PRIMARY_D / 2 - 16 - foodPanelW;
  let foodPanelLeft = clamp(rawFoodLeft, EDGE_PAD, vw - foodPanelW - EDGE_PAD);
  let foodPanelTop = clamp(hubY - foodPanelH / 2, EDGE_PAD, vh - foodPanelH - EDGE_PAD);
  if (
    rectsOverlap(
      badgeRect(),
      {
        left: foodPanelLeft,
        right: foodPanelLeft + foodPanelW,
        top: foodPanelTop,
        bottom: foodPanelTop + foodPanelH,
      },
      GAP
    )
  ) {
    const pushedLeft =
      side === 1 ? badgeLeft + BADGE_W + GAP : badgeLeft - foodPanelW - GAP;
    if (pushedLeft >= EDGE_PAD && pushedLeft + foodPanelW <= vw - EDGE_PAD) {
      foodPanelLeft = pushedLeft;
    } else if (badgeTop + BADGE_H + GAP + foodPanelH <= vh - EDGE_PAD) {
      foodPanelTop = badgeTop + BADGE_H + GAP;
    } else if (foodPanelTop - BADGE_H - GAP >= EDGE_PAD) {
      badgeTop = foodPanelTop - BADGE_H - GAP;
    }
  }

  const rawToolboxLeft =
    side === 1
      ? arcOriginX + R2 + SUB_D / 2 + 16
      : arcOriginX - R2 - SUB_D / 2 - 16 - toolboxPanelW;
  let toolboxPanelLeft = clamp(
    rawToolboxLeft,
    EDGE_PAD,
    vw - toolboxPanelW - EDGE_PAD
  );
  let toolboxPanelTop = clamp(
    hubY - toolboxPanelH / 2,
    EDGE_PAD,
    vh - toolboxPanelH - EDGE_PAD
  );
  if (
    rectsOverlap(
      badgeRect(),
      {
        left: toolboxPanelLeft,
        right: toolboxPanelLeft + toolboxPanelW,
        top: toolboxPanelTop,
        bottom: toolboxPanelTop + toolboxPanelH,
      },
      GAP
    )
  ) {
    const pushedLeft =
      side === 1 ? badgeLeft + BADGE_W + GAP : badgeLeft - toolboxPanelW - GAP;
    if (pushedLeft >= EDGE_PAD && pushedLeft + toolboxPanelW <= vw - EDGE_PAD) {
      toolboxPanelLeft = pushedLeft;
    } else if (badgeTop + BADGE_H + GAP + toolboxPanelH <= vh - EDGE_PAD) {
      toolboxPanelTop = badgeTop + BADGE_H + GAP;
    }
  }

  // ==================== AUTHENTIC 2006 NINTENDO WII VISUAL TOKENS ====================
  // Always crisp porcelain white, brushed silver rims, and iconic Wii Sky-Cyan (#29B6F6 / #009DE0) selection glow!
  const wiiPanelFrame =
    'bg-[#F5F7FA] text-[#3F4D5C] border-2 border-[#B3C1CE] shadow-[0_10px_26px_rgba(32,52,78,0.22),inset_0_2px_0_rgba(255,255,255,0.98)]';

  const wiiOrbBase =
    'bg-gradient-to-b from-[#FFFFFF] via-[#F2F6FA] to-[#DDE5EE] text-[#4A5968] border-2 border-[#B3C1CE] hover:border-[#22B5F2] hover:from-[#FFFFFF] hover:via-[#F3FBFF] hover:to-[#DFF3FC] shadow-[0_6px_14px_rgba(32,52,78,0.20),inset_0_2px_0_rgba(255,255,255,0.98),inset_0_-2px_4px_rgba(148,166,184,0.32)] hover:shadow-[0_0_0_3px_rgba(34,181,242,0.28),0_7px_16px_rgba(0,153,219,0.28),inset_0_2px_0_rgba(255,255,255,1)]';

  const wiiOrbActive =
    'bg-gradient-to-b from-[#6FE2FF] via-[#26B6F2] to-[#0E93D6] text-white border-2 border-[#0881BF] shadow-[0_0_0_3px_rgba(38,182,242,0.34),0_8px_18px_rgba(14,147,214,0.38),inset_0_2px_0_rgba(255,255,255,0.72)]';

  const wiiChannelLabel =
    'bg-gradient-to-b from-[#FFFFFF] to-[#EDF3F8] text-[#3D4B59] border-[1.5px] border-[#66C7F0] shadow-[0_4px_10px_rgba(32,52,78,0.16),inset_0_1px_0_#FFFFFF]';

  const wiiMenuRow =
    'bg-gradient-to-b from-[#FFFFFF] to-[#EEF3F8] text-[#3F4D5C] border border-[#C6D2DE] hover:border-[#22B5F2] hover:from-[#FFFFFF] hover:to-[#E2F5FE] shadow-[0_1px_2px_rgba(32,52,78,0.08),inset_0_1px_0_#FFFFFF]';

  // Classic Wii silver channel rail arc
  const arcStart = polarToOffset(-57, R1, side);
  const arcEnd = polarToOffset(57, R1, side);
  const sweepFlag = side === 1 ? 1 : 0;

  // All 4 status bars cleanly shown in the Wii Profile Card
  const statusMeters = [
    {
      key: 'hunger',
      label: 'Satt',
      value: hud.needs.hunger,
      icon: <Utensils className="h-3 w-3 shrink-0 text-[#5C6E80]" />,
    },
    {
      key: 'hygiene',
      label: 'Sauber',
      value: hud.needs.hygiene,
      icon: <Droplets className="h-3 w-3 shrink-0 text-[#0099DB]" />,
    },
    {
      key: 'happiness',
      label: 'Laune',
      value: hud.needs.happiness,
      icon: <Smile className="h-3 w-3 shrink-0 text-[#39B54A]" />,
    },
    {
      key: 'energy',
      label: hud.isSleeping ? 'Schläft' : 'Wach',
      value: hud.needs.energy,
      icon: <Zap className="h-3 w-3 shrink-0 text-[#E59718]" />,
    },
  ];

  return (
    <div
      data-ui-interactive="true"
      data-ui-priority="true"
      className="fixed inset-0 z-50 select-none"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* 1. CLASSIC WII MII-CHANNEL PROFILE CARD: Name · Lv · Geld + ALL 4 Recessed Wii Gauges */}
      <div
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          left: badgeLeft,
          top: badgeTop,
          width: BADGE_W,
          transform: `scale(${entered ? 1 : 0.94})`,
          opacity: entered ? 1 : 0,
          transition:
            'transform 180ms cubic-bezier(0.16, 1, 0.3, 1), opacity 150ms ease',
          ...WII_SCANLINES_BG,
        }}
        className={`fixed z-30 overflow-hidden rounded-[22px] ${wiiPanelFrame}`}
      >
        {/* Classic Wii glossy top header strip */}
        <div className="flex items-baseline justify-between gap-2 border-b border-[#CAD6E2] bg-gradient-to-b from-[#FFFFFF] via-[#F2F7FC] to-[#E3EDF6] px-3.5 py-2 whitespace-nowrap">
          <div className="flex min-w-0 items-baseline gap-1.5">
            <span className="truncate text-[14px] font-bold tracking-tight text-[#344250]">
              {profile.name || 'DeskMii'}
            </span>
            <span className="text-xs font-bold tabular-nums text-[#0099DB]">
              Lv.{hud.progress.level}
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold tabular-nums text-[#D48009]">
            <Coins className="h-3.5 w-3.5" />
            {hud.progress.coins} $
          </span>
        </div>

        {/* All 4 Classic Recessed Glossy Wii Status Gauges */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 px-3.5 py-2.5">
          {statusMeters.map((m) => {
            const pct = Math.max(5, Math.min(100, Math.round(m.value)));
            return (
              <div
                key={m.key}
                className="min-w-0"
                title={`${m.label}: ${Math.round(m.value)}%`}
              >
                <div className="flex items-center justify-between gap-1 text-[10.5px] leading-none">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#556575]">
                    {m.icon}
                    {m.label}
                  </span>
                  <span className="font-mono-tabular font-semibold text-[#475666]">
                    {Math.round(m.value)}%
                  </span>
                </div>
                <div className="mt-1 h-[7px] w-full overflow-hidden rounded-full border border-[#C0CCD8] bg-[#DCE4EE] shadow-[inset_0_1.5px_2.5px_rgba(32,52,78,0.22)]">
                  <div
                    className={`relative h-full rounded-full bg-gradient-to-b transition-all duration-300 ${wiiBarGradient(m.value)}`}
                    style={{ width: `${pct}%` }}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0.5 top-[0.5px] h-[2px] rounded-full bg-white/55"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. CLASSIC WII SILVER CHANNEL RAIL ARCS */}
      <svg
        width={500}
        height={500}
        viewBox="-250 -250 500 500"
        style={{
          left: arcOriginX - 250,
          top: hubY - 250,
          opacity: entered ? 1 : 0,
          transition: 'opacity 180ms ease',
        }}
        className="pointer-events-none fixed z-0 overflow-visible"
        aria-hidden="true"
      >
        {/* Outer soft bezel of Wii silver rail */}
        <path
          d={`M ${arcStart.x} ${arcStart.y} A ${R1} ${R1} 0 0 ${sweepFlag} ${arcEnd.x} ${arcEnd.y}`}
          fill="none"
          stroke="rgba(162, 179, 196, 0.72)"
          strokeWidth={11}
          strokeLinecap="round"
        />
        {/* Inner pearlescent white Wii track */}
        <path
          d={`M ${arcStart.x} ${arcStart.y} A ${R1} ${R1} 0 0 ${sweepFlag} ${arcEnd.x} ${arcEnd.y}`}
          fill="none"
          stroke="rgba(247, 251, 255, 0.92)"
          strokeWidth={7.5}
          strokeLinecap="round"
        />
        {/* Subtle cyan center highlight thread */}
        <path
          d={`M ${arcStart.x} ${arcStart.y} A ${R1} ${R1} 0 0 ${sweepFlag} ${arcEnd.x} ${arcEnd.y}`}
          fill="none"
          stroke="rgba(56, 189, 248, 0.42)"
          strokeWidth={1.6}
          strokeLinecap="round"
        />

        {/* Secondary outer Wii silver rail when sub-circles are expanded */}
        {subCircles.length > 1 &&
          (() => {
            const first = polarToOffset(subCircles[0].angle, R2, side);
            const last = polarToOffset(
              subCircles[subCircles.length - 1].angle,
              R2,
              side
            );
            const d = `M ${first.x} ${first.y} A ${R2} ${R2} 0 0 ${sweepFlag} ${last.x} ${last.y}`;
            return (
              <>
                <path
                  d={d}
                  fill="none"
                  stroke="rgba(162, 179, 196, 0.62)"
                  strokeWidth={9}
                  strokeLinecap="round"
                />
                <path
                  d={d}
                  fill="none"
                  stroke="rgba(247, 251, 255, 0.9)"
                  strokeWidth={5.8}
                  strokeLinecap="round"
                />
              </>
            );
          })()}
      </svg>

      {/* 3. PRIMARY SEMICIRCLE: 4 Iconic Glossy Nintendo Wii Orbs */}
      {primaryItems.map((item, idx) => {
        const offset = polarToOffset(item.angle, R1, side);
        const isActive = activeBranch === item.id;
        return (
          <div
            key={item.id}
            onMouseDown={(e) => e.stopPropagation()}
            style={{
              left: arcOriginX + offset.x,
              top: hubY + offset.y,
              transform: `translate(-50%, -50%) scale(${entered ? 1 : 0.6})`,
              opacity: entered ? 1 : 0,
              transition: `transform 180ms cubic-bezier(0.16, 1, 0.3, 1) ${idx * 24}ms, opacity 140ms ease ${idx * 24}ms`,
            }}
            className="fixed z-20 flex items-center"
          >
            <button
              type="button"
              onClick={() => {
                setToolboxPopover(null);
                setActiveBranch((prev) => (prev === item.id ? null : item.id));
              }}
              onMouseEnter={() => setHoveredLabel(item.label)}
              onMouseLeave={() => setHoveredLabel(null)}
              aria-label={item.label}
              title={item.label}
              className={`relative flex h-[54px] w-[54px] items-center justify-center overflow-hidden rounded-full transition-transform duration-150 hover:scale-110 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22B5F2] ${
                isActive ? wiiOrbActive : wiiOrbBase
              }`}
            >
              {/* Iconic 2006 Nintendo Wii upper-dome glossy reflection */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-[15%] top-[3px] h-[44%] rounded-full bg-gradient-to-b ${
                  isActive
                    ? 'from-white/65 to-white/5'
                    : 'from-white/95 to-white/10'
                }`}
              />
              <span
                className={`relative z-10 ${isActive ? 'text-white drop-shadow-[0_1px_1px_rgba(0,90,145,0.45)]' : item.accentClass}`}
              >
                {item.icon}
              </span>
            </button>

            {hoveredLabel === item.label && !activeBranch && (
              <span
                style={
                  side === 1
                    ? { left: 'calc(100% + 10px)' }
                    : { right: 'calc(100% + 10px)' }
                }
                className={`pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-[11.5px] font-bold whitespace-nowrap ${wiiChannelLabel}`}
              >
                {item.label}
              </span>
            )}
          </div>
        );
      })}

      {/* 4. OUTER WII SUB-ORBS: Labels float cleanly to the outside in classic Wii Channel pills */}
      {subCircles.map((sub, idx) => {
        const offset = polarToOffset(sub.angle, R2, side);
        return (
          <div
            key={sub.id}
            onMouseDown={(e) => e.stopPropagation()}
            style={{
              left: arcOriginX + offset.x,
              top: hubY + offset.y,
              transform: 'translate(-50%, -50%)',
              transition: `transform 160ms cubic-bezier(0.16, 1, 0.3, 1) ${idx * 22}ms`,
            }}
            className="fixed z-20 flex items-center"
          >
            <button
              type="button"
              onClick={sub.onClick}
              aria-label={sub.label}
              title={sub.label}
              className={`relative flex h-[48px] w-[48px] items-center justify-center overflow-hidden rounded-full transition-transform duration-150 hover:scale-110 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22B5F2] ${
                sub.active ? wiiOrbActive : wiiOrbBase
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-[15%] top-[3px] h-[44%] rounded-full bg-gradient-to-b ${
                  sub.active
                    ? 'from-white/65 to-white/5'
                    : 'from-white/95 to-white/10'
                }`}
              />
              <span
                className={`relative z-10 ${
                  sub.active
                    ? 'text-white drop-shadow-[0_1px_1px_rgba(0,90,145,0.45)]'
                    : 'text-[#47586A]'
                }`}
              >
                {sub.icon}
              </span>
            </button>
            {!toolboxPopover && (
              <span
                style={
                  side === 1
                    ? { left: 'calc(100% + 9px)' }
                    : { right: 'calc(100% + 9px)' }
                }
                className={`pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${wiiChannelLabel}`}
              >
                {sub.label}
              </span>
            )}
          </div>
        );
      })}

      {/* 5. CLASSIC WII CHANNEL DIALOG: Essen & Trinken */}
      {activeBranch === 'food' && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            left: foodPanelLeft,
            top: foodPanelTop,
            width: foodPanelW,
            ...WII_SCANLINES_BG,
          }}
          className={`fixed z-30 overflow-hidden rounded-[22px] ${wiiPanelFrame}`}
        >
          <div className="flex items-center justify-between border-b border-[#CAD6E2] bg-gradient-to-b from-[#FFFFFF] via-[#F2F7FC] to-[#E3EDF6] px-3.5 py-2.5">
            <span className="text-xs font-bold tracking-tight text-[#344250]">
              Essen &amp; Trinken
            </span>
            <span className="text-xs font-bold tabular-nums text-[#D48009]">
              {hud.progress.coins} $
            </span>
          </div>
          <div className="grid max-h-[258px] grid-cols-2 gap-2 overflow-y-auto p-3">
            {FOODS.map((food) => {
              const canAfford = hud.progress.coins >= food.price;
              const isFree = food.price === 0;
              return (
                <button
                  key={food.id}
                  type="button"
                  disabled={!canAfford}
                  onClick={() => {
                    if (!canAfford) return;
                    onFeed(food.id);
                    onClose();
                  }}
                  className={`flex items-center gap-2 rounded-2xl p-2 text-left transition-all ${
                    canAfford
                      ? `${wiiMenuRow} cursor-pointer active:scale-[0.98]`
                      : 'border border-[#D5DFE9] bg-[#E8EEF4]/80 text-[#91A0B0] opacity-70 cursor-not-allowed'
                  }`}
                >
                  <MiniFoodIcon foodId={food.id} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-[#3A4856]">
                      {food.label}
                    </div>
                    <div
                      className={`mt-0.5 flex items-center gap-0.5 text-[11px] font-bold tabular-nums ${
                        !canAfford
                          ? 'text-[#8B9AA9]'
                          : isFree
                            ? 'text-[#31A83F]'
                            : 'text-[#D48009]'
                      }`}
                    >
                      {!canAfford && <Lock className="h-2.5 w-2.5" />}
                      {isFree ? 'Gratis' : `${food.price} $`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 5b. CLASSIC WII CHANNEL DIALOG: Kick the Mii (Cartoon-Streiche) */}
      {activeBranch === 'care' && toolboxPopover === 'pranks' && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            left: toolboxPanelLeft,
            top: toolboxPanelTop,
            width: toolboxPanelW,
            ...WII_SCANLINES_BG,
          }}
          className={`fixed z-30 overflow-hidden rounded-[22px] ${wiiPanelFrame}`}
        >
          <div className="flex items-center justify-between border-b border-[#CAD6E2] bg-gradient-to-b from-[#FFFFFF] via-[#F2F7FC] to-[#E3EDF6] px-3.5 py-2 text-xs font-bold text-[#344250]">
            <span>Kick the Mii</span>
            <span className="text-[10.5px] font-semibold text-[#647687]">
              Streiche
            </span>
          </div>
          <div className="space-y-1.5 p-2.5">
            <button
              type="button"
              onClick={() => {
                onToggleHammer();
                onClose();
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                toolMode === 'HAMMER'
                  ? 'border border-[#0B8AC9] bg-gradient-to-b from-[#66DEFF] via-[#26B6F2] to-[#1195D9] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]'
                  : wiiMenuRow
              }`}
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                <Hammer
                  className={`h-3.5 w-3.5 ${
                    toolMode === 'HAMMER' ? 'text-white' : 'text-[#DC2626]'
                  }`}
                />
                Gummi-Hammer
              </span>
              <span
                className={`text-[10.5px] font-semibold ${
                  toolMode === 'HAMMER' ? 'text-white' : 'text-[#647687]'
                }`}
              >
                {toolMode === 'HAMMER' ? 'Aktiv' : 'Klicken'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onTriggerSlapstick('boxing_glove');
                onClose();
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${wiiMenuRow}`}
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                <Hand className="h-3.5 w-3.5 text-[#E11D48]" />
                Boxhandschuh
              </span>
              <span className="text-[10.5px] font-semibold text-[#647687]">
                POW!
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onTriggerSlapstick('anvil');
                onClose();
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${wiiMenuRow}`}
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                <ArrowDownToLine className="h-3.5 w-3.5 text-[#334155]" />
                100t Amboss
              </span>
              <span className="text-[10.5px] font-semibold text-[#647687]">
                KLONK!
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onTriggerSlapstick('zap');
                onClose();
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${wiiMenuRow}`}
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                <Zap className="h-3.5 w-3.5 text-[#0284C7]" />
                Blitz-Kitzler
              </span>
              <span className="text-[10.5px] font-semibold text-[#647687]">
                BZZZT!
              </span>
            </button>

            <p className="px-1.5 pt-1 text-[10.5px] leading-snug text-[#607284]">
              Tipp: Mii mit der Maus packen &amp; schwungvoll werfen geht auch!
            </p>
          </div>
        </div>
      )}

      {/* 6. CLASSIC WII CHANNEL DIALOGS: Aktivität / Optionen */}
      {activeBranch === 'toolbox' && toolboxPopover === 'activity' && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            left: toolboxPanelLeft,
            top: toolboxPanelTop,
            width: 214,
            ...WII_SCANLINES_BG,
          }}
          className={`fixed z-30 overflow-hidden rounded-[22px] ${wiiPanelFrame}`}
        >
          <div className="border-b border-[#CAD6E2] bg-gradient-to-b from-[#FFFFFF] via-[#F2F7FC] to-[#E3EDF6] px-3.5 py-2 text-xs font-bold text-[#344250]">
            Aktivität
          </div>
          <div className="space-y-1.5 p-2.5">
            {ACTIVITY_OPTIONS.map((opt) => {
              const selected = manualActivity === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onSelectManualActivity(opt.id);
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    selected
                      ? 'border border-[#0B8AC9] bg-gradient-to-b from-[#66DEFF] via-[#26B6F2] to-[#1195D9] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]'
                      : wiiMenuRow
                  }`}
                >
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    {opt.icon}
                    {opt.label}
                  </span>
                  {selected && <span className="text-[10px]">Aktiv</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeBranch === 'toolbox' && toolboxPopover === 'options' && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            left: toolboxPanelLeft,
            top: toolboxPanelTop,
            width: toolboxPanelW,
            ...WII_SCANLINES_BG,
          }}
          className={`fixed z-30 overflow-hidden rounded-[22px] ${wiiPanelFrame}`}
        >
          <div className="border-b border-[#CAD6E2] bg-gradient-to-b from-[#FFFFFF] via-[#F2F7FC] to-[#E3EDF6] px-3.5 py-2 text-xs font-bold text-[#344250]">
            Optionen
          </div>
          <div className="space-y-1.5 p-2.5">
            <button
              type="button"
              onClick={onToggleDarkMode}
              className={`flex w-full items-center justify-between gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${wiiMenuRow}`}
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                {darkMode ? (
                  <Sun className="h-3.5 w-3.5 text-[#E59718]" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-[#4E6480]" />
                )}
                Hintergrund
              </span>
              <span className="text-[11px] font-semibold text-[#647687]">
                {darkMode ? 'Dunkel' : 'Hell'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onTogglePinDashboard();
                onClose();
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${wiiMenuRow}`}
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                {dashboardPinned ? (
                  <PinOff className="h-3.5 w-3.5 text-[#647687]" />
                ) : (
                  <Pin className="h-3.5 w-3.5 text-[#0099DB]" />
                )}
                Status anpinnen
              </span>
              <span className="text-[11px] font-semibold text-[#647687]">
                {dashboardPinned ? 'An' : 'Aus'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBridge();
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${wiiMenuRow}`}
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                <Monitor className="h-3.5 w-3.5 text-[#35B541]" />
                Windows-Overlay
              </span>
              <span className="text-[11px] font-semibold text-[#647687]">
                {bridgeConnected ? 'Aktiv' : 'Starten'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenIpadSwift();
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${wiiMenuRow}`}
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                <Tablet className="h-3.5 w-3.5 text-[#0099DB]" />
                Mac &amp; iPad (Swift)
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onPause();
              }}
              className="flex w-full items-center justify-between gap-2 rounded-full border border-[#E4B8BE] bg-gradient-to-b from-[#FFFFFF] to-[#FCEFF1] px-3 py-1.5 text-xs font-bold text-[#CC3344] shadow-[0_1px_2px_rgba(32,52,78,0.08),inset_0_1px_0_#FFFFFF] transition-all hover:border-[#E04F5F] hover:to-[#FBDDE1] cursor-pointer"
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                <Pause className="h-3.5 w-3.5" />
                Pausieren
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
