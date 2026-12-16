import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  ChevronRight,
  Coins,
  Droplets,
  Eye,
  EyeOff,
  Film,
  Heart,
  Lock,
  Mail,
  Monitor,
  Moon,
  Music,
  Paintbrush,
  Pause,
  Pin,
  PinOff,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tablet,
  Utensils,
  Volleyball,
  X,
  Zap,
} from 'lucide-react';
import {
  FOODS,
  getNeedStatusLabel,
  PRESET_FACES,
  xpRequiredForLevel,
} from '../constants';
import { drawMiiAvatarHead } from '../game/miiFaceRenderer';
import { drawFoodItem } from '../game/miiRenderer';
import {
  DesktopActivityKind,
  FoodDefinition,
  FoodId,
  HudSnapshot,
  MiiProfile,
  ToolMode,
} from '../types';

interface MiiContextMenuProps {
  x: number;
  y: number;
  profile: MiiProfile;
  hud: HudSnapshot;
  moodLabel: string;
  ageLabel: string;
  toolMode: ToolMode;
  bridgeConnected: boolean;
  bridgeAppLabel: string;
  isTyping: boolean;
  manualActivity: DesktopActivityKind;
  dashboardPinned: boolean;
  hasClimbableWindow: boolean;
  hasHideableWindow: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onClose: () => void;
  onFeed: (foodId: FoodId) => void;
  onToggleSponge: () => void;
  onShower: () => void;
  onThrowBall: () => void;
  onToggleSleep: () => void;
  onClimbWindow: () => void;
  onDescendToTaskbar: () => void;
  onHideBehindWindow: () => void;
  onSelectManualActivity: (act: DesktopActivityKind) => void;
  onOpenStudio: () => void;
  onOpenBridge: () => void;
  onOpenIpadSwift: () => void;
  onTogglePinDashboard: () => void;
  onPause: () => void;
}

type MenuTabId = 'actions' | 'food' | 'activity' | 'options';

const ACTIVITY_OPTIONS: {
  id: DesktopActivityKind;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'none',
    label: 'Automatisch',
    desc: 'Reagiert auf dich & deine Fenster',
    icon: <Sparkles className="h-4 w-4" />,
  },
  {
    id: 'doc',
    label: 'Lesen',
    desc: 'Leseecke & ruhiges Studieren',
    icon: <BookOpen className="h-4 w-4" />,
  },
  {
    id: 'mail',
    label: 'Schreiben',
    desc: 'Kleiner Schreibtisch & Notizen',
    icon: <Mail className="h-4 w-4" />,
  },
  {
    id: 'video',
    label: 'Video',
    desc: 'Kino-Ecke mit Popcorn',
    icon: <Film className="h-4 w-4" />,
  },
  {
    id: 'music',
    label: 'Musik',
    desc: 'Kopfhörer & Tanzen zum Takt',
    icon: <Music className="h-4 w-4" />,
  },
];

function getNeedBarClass(val: number): string {
  if (val >= 65) return 'bg-emerald-500';
  if (val >= 35) return 'bg-amber-500';
  return 'bg-rose-500';
}

function getNeedTextClass(val: number, darkMode: boolean): string {
  if (val >= 65) return darkMode ? 'text-emerald-400' : 'text-emerald-600';
  if (val >= 35) return darkMode ? 'text-amber-400' : 'text-amber-600';
  return darkMode ? 'text-rose-400' : 'text-rose-600';
}

function formatFoodEffects(food: FoodDefinition): string {
  if (food.shortDesc) return food.shortDesc;
  const parts: string[] = [];
  if (food.hungerGain > 0) parts.push(`+${food.hungerGain} Satt`);
  if (food.energyGain > 0) parts.push(`+${food.energyGain} Wach`);
  if (food.happinessGain > 0) parts.push(`+${food.happinessGain} Laune`);
  else if (food.happinessGain < 0) parts.push(`${food.happinessGain} Laune`);
  return parts.slice(0, 2).join(' · ') || 'Kleiner Snack';
}

const MiniAvatarCanvas: React.FC<{ profile: MiiProfile }> = ({ profile }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || profile.faceMode !== 'mii') return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 44;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawMiiAvatarHead(ctx, profile, size);
  }, [profile]);

  if (profile.faceMode === 'photo') {
    const photoSrc =
      profile.customFaceDataUrl ||
      PRESET_FACES.find((f) => f.id === profile.facePresetId)?.src ||
      PRESET_FACES[0]?.src;
    if (photoSrc) {
      return (
        <img
          src={photoSrc}
          alt={profile.name}
          className="h-11 w-11 rounded-xl object-cover"
        />
      );
    }
  }

  return (
    <canvas
      ref={canvasRef}
      width={44}
      height={44}
      className="h-11 w-11 block"
    />
  );
};

const MiniFoodIcon: React.FC<{ foodId: FoodId }> = ({ foodId }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 38;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawFoodItem(ctx, foodId, size / 2, size / 2 + 1, 0.82, 0);
  }, [foodId]);

  return (
    <canvas
      ref={canvasRef}
      width={38}
      height={38}
      className="h-[38px] w-[38px] shrink-0 block"
    />
  );
};

export const MiiContextMenu: React.FC<MiiContextMenuProps> = ({
  x,
  y,
  profile,
  hud,
  moodLabel,
  ageLabel,
  toolMode,
  bridgeConnected,
  bridgeAppLabel,
  isTyping,
  manualActivity,
  dashboardPinned,
  hasClimbableWindow,
  hasHideableWindow,
  darkMode,
  onToggleDarkMode,
  onClose,
  onFeed,
  onToggleSponge,
  onShower,
  onThrowBall,
  onToggleSleep,
  onClimbWindow,
  onDescendToTaskbar,
  onHideBehindWindow,
  onSelectManualActivity,
  onOpenStudio,
  onOpenBridge,
  onOpenIpadSwift,
  onTogglePinDashboard,
  onPause,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState({ left: x, top: y });
  const [activeTab, setActiveTab] = useState<MenuTabId>('actions');

  const xpNeeded = xpRequiredForLevel(hud.progress.level);
  const xpPct = Math.min(100, Math.round((hud.progress.xp / xpNeeded) * 100));

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;

    const clampPosition = () => {
      const rect = el.getBoundingClientRect();
      const pad = 14;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      let left = x + 16;
      if (left + rect.width > vw - pad) {
        left = x - rect.width - 16;
      }
      left = Math.max(pad, Math.min(vw - rect.width - pad, left));

      let top = y - rect.height * 0.52;
      if (top + rect.height > vh - pad) {
        top = vh - rect.height - pad;
      }
      top = Math.max(pad, top);

      setPos({ left, top });
    };

    clampPosition();
    const ro = new ResizeObserver(clampPosition);
    ro.observe(el);
    window.addEventListener('resize', clampPosition);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', clampPosition);
    };
  }, [x, y, activeTab]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const needMeters = [
    {
      key: 'hunger',
      label: 'Satt',
      value: Math.round(hud.needs.hunger),
      status: getNeedStatusLabel(hud.needs.hunger, 'hunger'),
      icon: <Utensils className="h-3.5 w-3.5" />,
    },
    {
      key: 'hygiene',
      label: 'Sauber',
      value: Math.round(hud.needs.hygiene),
      status: getNeedStatusLabel(hud.needs.hygiene, 'hygiene'),
      icon: <Droplets className="h-3.5 w-3.5" />,
    },
    {
      key: 'happiness',
      label: 'Laune',
      value: Math.round(hud.needs.happiness),
      status: getNeedStatusLabel(hud.needs.happiness, 'happiness'),
      icon: <Heart className="h-3.5 w-3.5" />,
    },
    {
      key: 'energy',
      label: 'Wach',
      value: Math.round(hud.needs.energy),
      status: hud.isSleeping
        ? 'Schläft'
        : getNeedStatusLabel(hud.needs.energy, 'energy'),
      icon: <Zap className="h-3.5 w-3.5" />,
    },
  ];

  const tabs: { id: MenuTabId; label: string; icon: React.ReactNode }[] = [
    {
      id: 'actions',
      label: 'Aktionen',
      icon: <Sparkles className="h-3.5 w-3.5" />,
    },
    {
      id: 'food',
      label: 'Essen',
      icon: <Utensils className="h-3.5 w-3.5" />,
    },
    {
      id: 'activity',
      label: 'Aktivität',
      icon: <Activity className="h-3.5 w-3.5" />,
    },
    {
      id: 'options',
      label: 'Optionen',
      icon: <SlidersHorizontal className="h-3.5 w-3.5" />,
    },
  ];

  // Calm semantic surfaces for Dark & Light Mode
  const shellSurface = darkMode
    ? 'bg-slate-950/94 text-slate-100 border-white/12 shadow-[0_24px_64px_-12px_rgba(2,6,23,0.75)]'
    : 'bg-white/96 text-slate-900 border-slate-900/10 shadow-[0_22px_56px_-12px_rgba(15,23,42,0.22)]';

  const subtleCard = darkMode
    ? 'bg-slate-900/75 border-white/[0.07]'
    : 'bg-slate-50/95 border-slate-200/80';

  const actionTile = darkMode
    ? 'bg-slate-900/80 border-white/[0.08] text-slate-100 hover:bg-slate-800/90 hover:border-white/15'
    : 'bg-white border-slate-200/90 text-slate-900 hover:bg-slate-50 hover:border-slate-300';

  const actionTileActive = darkMode
    ? 'bg-sky-500/18 border-sky-400/45 text-sky-100'
    : 'bg-sky-50 border-sky-400/70 text-sky-950';

  const iconBoxIdle = darkMode
    ? 'bg-white/[0.06] text-slate-200'
    : 'bg-slate-100 text-slate-700';

  const iconBoxActive = darkMode
    ? 'bg-sky-400/20 text-sky-300'
    : 'bg-sky-100 text-sky-700';

  const mutedText = darkMode ? 'text-slate-400' : 'text-slate-500';
  const dividerClass = darkMode ? 'border-white/[0.08]' : 'border-slate-200/80';

  const surfaceHint = hud.isClimbingOrPerched
    ? 'Sitzt auf einem Fenster'
    : hud.isHidingBehindWindow
      ? 'Versteckt sich hinter einem Fenster'
      : hud.isSleeping
        ? 'Schläft friedlich'
        : isTyping
          ? 'Arbeitet mit dir (+4 $/Tick)'
          : 'Unterwegs auf der Taskleiste';

  const canClimbOrDescend = hud.isClimbingOrPerched || hasClimbableWindow;
  const canHideOrPeek = hud.isHidingBehindWindow || hasHideableWindow;

  return (
    <div
      className="fixed inset-0 z-50"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={menuRef}
        style={{ left: pos.left, top: pos.top }}
        onMouseDown={(e) => e.stopPropagation()}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className={`fixed w-[428px] max-w-[calc(100vw-24px)] rounded-2xl border backdrop-blur-2xl select-none overflow-hidden transition-colors ${shellSurface}`}
      >
        {/* TOP HEADER: Live Mii Portrait + Unboxed Name & Metadata + Theme/Close */}
        <div className={`flex items-center justify-between gap-3 px-4 pt-4 pb-3 border-b ${dividerClass}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`h-11 w-11 rounded-xl shrink-0 overflow-hidden flex items-center justify-center border ${
                darkMode
                  ? 'bg-slate-900 border-white/10'
                  : 'bg-slate-100 border-slate-200'
              }`}
            >
              <MiniAvatarCanvas profile={profile} />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <h2 className="text-[15px] font-bold tracking-tight truncate">
                  {profile.name}
                </h2>
                <span className={`text-xs font-medium shrink-0 ${mutedText}`}>
                  {moodLabel}
                </span>
              </div>
              <div className={`mt-0.5 flex items-center gap-2 text-xs tabular-nums ${mutedText}`}>
                <span className="font-semibold text-sky-500">
                  Lv.{hud.progress.level}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    darkMode ? 'text-amber-400' : 'text-amber-600'
                  }`}
                >
                  <Coins className="h-3.5 w-3.5" />
                  {hud.progress.coins} $
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{ageLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              title={darkMode ? 'Helles Design' : 'Dunkles Design'}
              aria-label={darkMode ? 'Helles Design' : 'Dunkles Design'}
              className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                darkMode
                  ? 'text-slate-300 hover:bg-white/10 hover:text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Schließen"
              aria-label="Menü schließen"
              className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                darkMode
                  ? 'text-slate-400 hover:bg-white/10 hover:text-white'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* STATUS OVERVIEW: Spacious 2x2 Need Gauges + Subtle XP Line */}
        <div className="px-4 pt-3.5 pb-3">
          <div className="grid grid-cols-2 gap-2.5">
            {needMeters.map((m) => (
              <div
                key={m.key}
                className={`rounded-xl border px-3 py-2.5 ${subtleCard}`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className={`flex items-center gap-1.5 text-xs font-semibold ${
                      darkMode ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    <span className={mutedText}>{m.icon}</span>
                    {m.label}
                  </span>
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span
                      className={`text-[11px] font-medium ${getNeedTextClass(
                        m.value,
                        darkMode
                      )}`}
                    >
                      {m.status}
                    </span>
                    <span className="text-xs font-bold">{m.value}%</span>
                  </div>
                </div>
                <div
                  className={`h-1.5 w-full rounded-full overflow-hidden ${
                    darkMode ? 'bg-slate-800' : 'bg-slate-200'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${getNeedBarClass(
                      m.value
                    )}`}
                    style={{ width: `${Math.max(4, m.value)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className={`mt-2.5 flex items-center justify-between gap-3 text-[11px] ${mutedText}`}>
            <span className="truncate">{surfaceHint}</span>
            <div className="flex items-center gap-2 shrink-0 tabular-nums">
              <span>
                XP {hud.progress.xp}/{xpNeeded}
              </span>
              <div
                className={`h-1.5 w-16 rounded-full overflow-hidden ${
                  darkMode ? 'bg-slate-800' : 'bg-slate-200'
                }`}
              >
                <div
                  className="h-full rounded-full bg-sky-500 transition-all duration-300"
                  style={{ width: `${Math.max(5, xpPct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 4-TAB SEGMENTED NAVIGATION */}
        <div className="px-4 pb-3">
          <div
            className={`grid grid-cols-4 gap-1 p-1 rounded-xl border ${
              darkMode
                ? 'bg-slate-900/90 border-white/[0.07]'
                : 'bg-slate-100/90 border-slate-200/80'
            }`}
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? darkMode
                        ? 'bg-slate-800 text-white shadow-sm'
                        : 'bg-white text-slate-900 shadow-sm'
                      : darkMode
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span
                    className={
                      active
                        ? darkMode
                          ? 'text-sky-400'
                          : 'text-sky-600'
                        : ''
                    }
                  >
                    {tab.icon}
                  </span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB CONTENT BODY */}
        <div className="px-4 pb-4 max-h-[340px] overflow-y-auto">
          {/* TAB 1: AKTIONEN */}
          {activeTab === 'actions' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onThrowBall();
                    onClose();
                  }}
                  className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${actionTile}`}
                >
                  <span
                    className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${iconBoxIdle}`}
                  >
                    <Volleyball className="h-4 w-4 text-orange-500" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold whitespace-nowrap">
                      Ball werfen
                    </div>
                    <div className={`text-[11px] truncate ${mutedText}`}>
                      Spielen & Laune
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onShower();
                    onClose();
                  }}
                  className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${actionTile}`}
                >
                  <span
                    className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${iconBoxIdle}`}
                  >
                    <Droplets className="h-4 w-4 text-sky-500" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold whitespace-nowrap">
                      Duschen
                    </div>
                    <div className={`text-[11px] truncate ${mutedText}`}>
                      Schnell sauber
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onToggleSponge();
                    onClose();
                  }}
                  className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    toolMode === 'SPONGE' ? actionTileActive : actionTile
                  }`}
                >
                  <span
                    className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                      toolMode === 'SPONGE' ? iconBoxActive : iconBoxIdle
                    }`}
                  >
                    <Sparkles className="h-4 w-4 text-cyan-500" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold whitespace-nowrap">
                      Schwamm
                    </div>
                    <div className={`text-[11px] truncate ${mutedText}`}>
                      {toolMode === 'SPONGE' ? 'Aktiv – abwählen' : 'Selber putzen'}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onToggleSleep();
                    onClose();
                  }}
                  className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    hud.isSleeping ? actionTileActive : actionTile
                  }`}
                >
                  <span
                    className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                      hud.isSleeping ? iconBoxActive : iconBoxIdle
                    }`}
                  >
                    {hud.isSleeping ? (
                      <Sun className="h-4 w-4 text-amber-500" />
                    ) : (
                      <Moon className="h-4 w-4 text-indigo-400" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold whitespace-nowrap">
                      {hud.isSleeping ? 'Aufwecken' : 'Schlafen'}
                    </div>
                    <div className={`text-[11px] truncate ${mutedText}`}>
                      {hud.isSleeping ? 'Wieder wach machen' : 'Energie tanken'}
                    </div>
                  </div>
                </button>

                {canClimbOrDescend && (
                  <button
                    type="button"
                    onClick={() => {
                      if (hud.isClimbingOrPerched) {
                        onDescendToTaskbar();
                      } else {
                        onClimbWindow();
                      }
                      onClose();
                    }}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      hud.isClimbingOrPerched ? actionTileActive : actionTile
                    }`}
                  >
                    <span
                      className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                        hud.isClimbingOrPerched ? iconBoxActive : iconBoxIdle
                      }`}
                    >
                      {hud.isClimbingOrPerched ? (
                        <ArrowDownToLine className="h-4 w-4 text-sky-500" />
                      ) : (
                        <ArrowUpFromLine className="h-4 w-4 text-emerald-500" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold whitespace-nowrap">
                        {hud.isClimbingOrPerched
                          ? 'Runterkommen'
                          : 'Hochklettern'}
                      </div>
                      <div className={`text-[11px] truncate ${mutedText}`}>
                        {hud.isClimbingOrPerched
                          ? 'Zur Taskleiste'
                          : 'Auf Fenster setzen'}
                      </div>
                    </div>
                  </button>
                )}

                {canHideOrPeek && (
                  <button
                    type="button"
                    onClick={() => {
                      onHideBehindWindow();
                      onClose();
                    }}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      hud.isHidingBehindWindow ? actionTileActive : actionTile
                    }`}
                  >
                    <span
                      className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                        hud.isHidingBehindWindow ? iconBoxActive : iconBoxIdle
                      }`}
                    >
                      {hud.isHidingBehindWindow ? (
                        <Eye className="h-4 w-4 text-sky-500" />
                      ) : (
                        <EyeOff className="h-4 w-4 text-violet-500" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold whitespace-nowrap">
                        {hud.isHidingBehindWindow
                          ? 'Herauskommen'
                          : 'Verstecken'}
                      </div>
                      <div className={`text-[11px] truncate ${mutedText}`}>
                        {hud.isHidingBehindWindow
                          ? 'Versteck verlassen'
                          : 'Hinter Fenster lugen'}
                      </div>
                    </div>
                  </button>
                )}
              </div>

              {/* Primary CTA for Mii Customization */}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenStudio();
                }}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl font-semibold text-[13px] transition-colors cursor-pointer ${
                  darkMode
                    ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                    : 'bg-sky-600 hover:bg-sky-500 text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  <Paintbrush className="h-4 w-4" />
                  Mii-Werkstatt öffnen
                </span>
                <ChevronRight className="h-4 w-4 opacity-80" />
              </button>
            </div>
          )}

          {/* TAB 2: ESSEN (Direkt in die Hand!) */}
          {activeTab === 'food' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs px-0.5">
                <span className={`font-medium ${mutedText}`}>
                  Wird direkt aus der Hand gegessen
                </span>
                <span
                  className={`font-bold tabular-nums ${
                    darkMode ? 'text-amber-400' : 'text-amber-600'
                  }`}
                >
                  {hud.progress.coins} $ verfügbar
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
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
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                        canAfford
                          ? `${actionTile} cursor-pointer`
                          : darkMode
                            ? 'bg-slate-900/40 border-white/[0.04] text-slate-500 opacity-60 cursor-not-allowed'
                            : 'bg-slate-100/70 border-slate-200/70 text-slate-400 opacity-70 cursor-not-allowed'
                      }`}
                    >
                      <div
                        className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${
                          darkMode ? 'bg-slate-950/60' : 'bg-slate-100/90'
                        }`}
                      >
                        <MiniFoodIcon foodId={food.id} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[13px] font-semibold truncate">
                            {food.label}
                          </span>
                          <span
                            className={`text-[11px] font-bold shrink-0 tabular-nums flex items-center gap-0.5 ${
                              !canAfford
                                ? mutedText
                                : isFree
                                  ? darkMode
                                    ? 'text-emerald-400'
                                    : 'text-emerald-600'
                                  : darkMode
                                    ? 'text-amber-400'
                                    : 'text-amber-600'
                            }`}
                          >
                            {!canAfford && <Lock className="h-3 w-3" />}
                            {isFree ? 'Gratis' : `${food.price} $`}
                          </span>
                        </div>
                        <div className={`text-[11px] truncate mt-0.5 ${mutedText}`}>
                          {formatFoodEffects(food)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: AKTIVITÄT */}
          {activeTab === 'activity' && (
            <div className="space-y-3">
              <div
                className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${subtleCard}`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold">
                    {isTyping
                      ? 'Tippen erkannt – arbeitet fleißig mit'
                      : bridgeConnected
                        ? `Aktives Fenster: ${bridgeAppLabel}`
                        : 'Automatische Aktivität'}
                  </div>
                  <div className={`text-[11px] mt-0.5 ${mutedText}`}>
                    Verdient +4 $ beim aktiven Arbeiten · +1 $ alle 15 Sek. in Ruhe
                  </div>
                </div>
              </div>

              <div className="space-y-2">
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
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected ? actionTileActive : actionTile
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                            selected ? iconBoxActive : iconBoxIdle
                          }`}
                        >
                          {opt.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold whitespace-nowrap">
                            {opt.label}
                          </div>
                          <div className={`text-[11px] truncate ${mutedText}`}>
                            {opt.desc}
                          </div>
                        </div>
                      </div>
                      {selected && (
                        <span
                          className={`text-[11px] font-semibold shrink-0 ${
                            darkMode ? 'text-sky-400' : 'text-sky-600'
                          }`}
                        >
                          Aktiv
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: OPTIONEN */}
          {activeTab === 'options' && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenStudio();
                }}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border text-left transition-colors cursor-pointer ${actionTile}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${iconBoxIdle}`}
                  >
                    <Paintbrush className="h-4 w-4 text-sky-500" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold whitespace-nowrap">
                      Mii-Werkstatt
                    </div>
                    <div className={`text-[11px] truncate ${mutedText}`}>
                      Gesicht, Haare, Bart, Brille & Outfit anpassen
                    </div>
                  </div>
                </div>
                <ChevronRight className={`h-4 w-4 shrink-0 ${mutedText}`} />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBridge();
                }}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border text-left transition-colors cursor-pointer ${actionTile}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${iconBoxIdle}`}
                  >
                    <Monitor className="h-4 w-4 text-emerald-500" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold whitespace-nowrap">
                      Windows-Desktop-Overlay
                    </div>
                    <div className={`text-[11px] truncate ${mutedText}`}>
                      {bridgeConnected
                        ? 'Verbunden mit echten Windows-Fenstern'
                        : '1-Klick-Starter & Fenster-Erkennung'}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-semibold shrink-0 ${
                    bridgeConnected
                      ? darkMode
                        ? 'text-emerald-400'
                        : 'text-emerald-600'
                      : mutedText
                  }`}
                >
                  {bridgeConnected ? 'Aktiv' : 'Einrichten'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenIpadSwift();
                }}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border text-left transition-colors cursor-pointer ${actionTile}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${iconBoxIdle}`}
                  >
                    <Tablet className="h-4 w-4 text-sky-400" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold whitespace-nowrap">
                      iPad-Version (Swift / Xcode)
                    </div>
                    <div className={`text-[11px] truncate ${mutedText}`}>
                      Homescreen-Widget, PiP & 1-Klick-ZIP + Anleitung
                    </div>
                  </div>
                </div>
                <ChevronRight className={`h-4 w-4 shrink-0 ${mutedText}`} />
              </button>

              <button
                type="button"
                onClick={() => {
                  onTogglePinDashboard();
                  onClose();
                }}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border text-left transition-colors cursor-pointer ${actionTile}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${iconBoxIdle}`}
                  >
                    {dashboardPinned ? (
                      <PinOff className="h-4 w-4 text-slate-400" />
                    ) : (
                      <Pin className="h-4 w-4 text-sky-500" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold whitespace-nowrap">
                      Statusleiste oben anpinnen
                    </div>
                    <div className={`text-[11px] truncate ${mutedText}`}>
                      {dashboardPinned
                        ? 'Aktuell sichtbar am oberen Rand'
                        : 'Dauerhafte Mini-Anzeige einblenden'}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-semibold shrink-0 ${
                    dashboardPinned
                      ? darkMode
                        ? 'text-sky-400'
                        : 'text-sky-600'
                      : mutedText
                  }`}
                >
                  {dashboardPinned ? 'An' : 'Aus'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleDarkMode}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border text-left transition-colors cursor-pointer ${actionTile}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${iconBoxIdle}`}
                  >
                    {darkMode ? (
                      <Sun className="h-4 w-4 text-amber-400" />
                    ) : (
                      <Moon className="h-4 w-4 text-indigo-500" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold whitespace-nowrap">
                      Erscheinungsbild
                    </div>
                    <div className={`text-[11px] truncate ${mutedText}`}>
                      Zwischen hellem und dunklem Design wechseln
                    </div>
                  </div>
                </div>
                <span className={`text-[11px] font-semibold shrink-0 ${mutedText}`}>
                  {darkMode ? 'Dunkel' : 'Hell'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPause();
                }}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border text-left transition-colors cursor-pointer ${actionTile}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${iconBoxIdle}`}
                  >
                    <Pause className="h-4 w-4 text-rose-500" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold whitespace-nowrap">
                      Pausieren
                    </div>
                    <div className={`text-[11px] truncate ${mutedText}`}>
                      DeskMii vorübergehend anhalten
                    </div>
                  </div>
                </div>
                <ChevronRight className={`h-4 w-4 shrink-0 ${mutedText}`} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
