import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Monitor,
  Paintbrush,
  PinOff,
  Play,
  RotateCcw,
  Tablet,
  X,
} from 'lucide-react';
import { IPadSwiftModal } from './components/IPadSwiftModal';
import { MiiContextMenu } from './components/MiiContextMenu';
import { MiiStudioModal } from './components/MiiStudioModal';
import { WindowsBridgeModal } from './components/WindowsBridgeModal';
import { getNeedStatusLabel, xpRequiredForLevel } from './constants';
import { DeskMiiCanvas, DeskMiiHandle } from './game/DeskMiiCanvas';
import {
  clearGameData,
  createFreshSave,
  createFreshSlot,
  loadGameData,
  saveGameData,
} from './storage';
import {
  DesktopActivityKind,
  DesktopWindowState,
  ExternalWindowsState,
  FoodId,
  GameState,
  HudSnapshot,
  MiiProfile,
  MoodState,
  RealWindowsRect,
  SavedMiiSlot,
  SavedOutfitPreset,
  ToolMode,
} from './types';

declare global {
  interface Window {
    deskMiiOverlay?: {
      setClickThrough: (ignore: boolean) => void;
    };
  }
}

function formatAgeGerman(createdAt: number): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - createdAt) / 60000));
  if (diffMin < 60) return `${Math.max(1, diffMin)} Min.`;
  const hours = Math.floor(diffMin / 60);
  if (hours < 24) return `${hours} Std.`;
  const days = Math.floor(hours / 24) + 1;
  return `Tag ${days}`;
}

function getMoodLabelGerman(mood: MoodState): string {
  switch (mood) {
    case 'happy':
      return 'Bestens gelaunt';
    case 'content':
      return 'Entspannt';
    case 'hungry':
      return 'Hungrig';
    case 'dirty':
      return 'Muss duschen';
    case 'sleepy':
      return 'Müde';
    case 'sleeping':
      return 'Schläft';
    case 'playing':
      return 'Spielt Ball';
    case 'picked_up':
      return 'In der Luft';
    case 'climbing':
      return 'Klettert am Fenster';
    case 'hiding':
      return 'Versteckt sich';
    case 'watching_video':
      return 'Video · Popcorn';
    case 'reading_doc':
      return 'Liest · Buch';
    case 'writing_mail':
      return 'Schreibt · Brief';
    case 'dancing_music':
      return 'Tanzt zur Musik';
    case 'energized':
      return 'Auf Monster-Turbo';
    case 'critical':
      return 'Am Ende';
  }
}

function getBarColor(val: number): string {
  if (val >= 65) return 'bg-emerald-500';
  if (val >= 35) return 'bg-amber-500';
  return 'bg-rose-500';
}

export default function App() {
  const isOverlayMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return (
      new URLSearchParams(window.location.search).get('overlay') === '1' ||
      Boolean(window.deskMiiOverlay)
    );
  }, []);

  const initialLoad = useMemo(() => loadGameData(), []);

  // Zero own environment or title screen: jump straight into live transparent buddy mode!
  const [gameState, setGameState] = useState<GameState>('PLAYING');
  const [toolMode, setToolMode] = useState<ToolMode>('HAND');
  const [slots, setSlots] = useState<SavedMiiSlot[]>(initialLoad.data.slots);
  const [activeSlotId, setActiveSlotId] = useState<string>(
    initialLoad.data.activeSlotId
  );
  const [savedOutfits, setSavedOutfits] = useState<SavedOutfitPreset[]>(
    initialLoad.data.savedOutfits
  );
  const [windowsBridgeEnabled, setWindowsBridgeEnabled] = useState<boolean>(
    initialLoad.data.windowsBridgeEnabled
  );
  const [bridgeState, setBridgeState] = useState<ExternalWindowsState>({
    connected: false,
    activeTitle: '',
    processName: '',
    activity: 'none',
    windowRect: null,
    windows: [],
    taskbarTop: null,
    cursor: null,
    isTyping: false,
  });
  const [manualActivity, setManualActivity] =
    useState<DesktopActivityKind>('none');

  const [buddyZIndex, setBuddyZIndex] = useState<number>(32);
  const [hoverOverBuddy, setHoverOverBuddy] = useState<boolean>(false);
  const [browserBannerDismissed, setBrowserBannerDismissed] =
    useState<boolean>(false);

  const [contextMenu, setContextMenu] = useState<{
    open: boolean;
    x: number;
    y: number;
  }>({ open: false, x: 0, y: 0 });
  const [dashboardPinned, setDashboardPinned] = useState<boolean>(false);
  const [studioOpen, setStudioOpen] = useState<boolean>(false);
  const [bridgeModalOpen, setBridgeModalOpen] = useState<boolean>(false);
  const [ipadModalOpen, setIpadModalOpen] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('deskmii_dark_mode');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('deskmii_dark_mode', darkMode ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  const activeSlot = useMemo(
    () => slots.find((s) => s.profile.id === activeSlotId) ?? slots[0],
    [slots, activeSlotId]
  );
  const profile = activeSlot.profile;

  const [hud, setHud] = useState<HudSnapshot>({
    needs: activeSlot.needs,
    progress: activeSlot.progress,
    mood: activeSlot.isSleeping ? 'sleeping' : 'content',
    isSleeping: activeSlot.isSleeping,
    ballCombo: 0,
    speechText: null,
    neglectedSeconds: 0,
    activeActivity: 'none',
    isClimbingOrPerched: false,
    isHidingBehindWindow: false,
  });

  const canvasHandleRef = useRef<DeskMiiHandle | null>(null);

  // Map ALL visible real Windows windows from Win32 EnumWindows/DWM into DeskMiiCanvas
  const realWindows = useMemo<DesktopWindowState[]>(() => {
    if (!windowsBridgeEnabled || !bridgeState.connected) return [];

    const list = bridgeState.windows ?? [];
    if (list.length > 0) {
      return list
        .filter((w) => w.width >= 140 && w.height >= 100)
        .map((w) => ({
          id: w.id,
          kind:
            bridgeState.activity === 'video' ||
            bridgeState.activity === 'doc' ||
            bridgeState.activity === 'mail' ||
            bridgeState.activity === 'music'
              ? bridgeState.activity
              : 'doc',
          title: w.title || w.process || 'Windows',
          x: w.x,
          y: w.y,
          width: w.width,
          height: w.height,
          zIndex: w.zIndex,
          isOpen: true,
          isFullscreen: Boolean(w.isFullscreen),
          isPlaying: true,
        }));
    }

    if (bridgeState.windowRect) {
      const r = bridgeState.windowRect;
      if (r.width >= 140 && r.height >= 100) {
        return [
          {
            id: 'real-win-active',
            kind:
              bridgeState.activity === 'video' ||
              bridgeState.activity === 'doc' ||
              bridgeState.activity === 'mail' ||
              bridgeState.activity === 'music'
                ? bridgeState.activity
                : 'doc',
            title: bridgeState.activeTitle || bridgeState.processName || 'Windows',
            x: r.x,
            y: r.y,
            width: r.width,
            height: r.height,
            zIndex: 10,
            isOpen: true,
            isPlaying: true,
          },
        ];
      }
    }
    return [];
  }, [windowsBridgeEnabled, bridgeState]);

  const effectiveActivity: DesktopActivityKind = useMemo(() => {
    if (manualActivity !== 'none') return manualActivity;
    if (windowsBridgeEnabled && bridgeState.connected) {
      // Work animations only trigger when the user is actively typing,
      // and remain locked consistently for the entire typing session.
      if (bridgeState.isTyping) {
        return bridgeState.activity === 'doc' ? 'doc' : 'mail';
      }
      if (bridgeState.activity === 'video' || bridgeState.activity === 'music') {
        return bridgeState.activity;
      }
      return 'none';
    }
    return 'none';
  }, [
    manualActivity,
    windowsBridgeEnabled,
    bridgeState.connected,
    bridgeState.isTyping,
    bridgeState.activity,
  ]);

  const { hasClimbableWindow, hasHideableWindow } = useMemo(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1920;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 1080;
    const isFull = (w: DesktopWindowState) =>
      Boolean(w.isFullscreen) || (w.width >= vw * 0.88 && w.height >= vh * 0.78);
    return {
      hasClimbableWindow: realWindows.some((w) => !isFull(w) && w.y >= 64),
      hasHideableWindow: realWindows.some(
        (w) => !isFull(w) && (w.x >= 46 || vw - (w.x + w.width) >= 46)
      ),
    };
  }, [realWindows]);

  // Electron transparent overlay click-through sync:
  // Clicks pass straight through to the user's real Windows desktop everywhere except over the Mii or open UI.
  useEffect(() => {
    if (!isOverlayMode || !window.deskMiiOverlay) return;
    const anyUiOpen =
      contextMenu.open ||
      studioOpen ||
      bridgeModalOpen ||
      gameState !== 'PLAYING' ||
      toolMode === 'SPONGE';
    const shouldIgnoreMouse = !anyUiOpen && !hoverOverBuddy;
    window.deskMiiOverlay.setClickThrough(shouldIgnoreMouse);
  }, [
    isOverlayMode,
    contextMenu.open,
    studioOpen,
    bridgeModalOpen,
    gameState,
    toolMode,
    hoverOverBuddy,
  ]);

  // Local Windows Win32 Bridge Poller (127.0.0.1:47821/state) with DPI coordinate scaling
  useEffect(() => {
    if (!windowsBridgeEnabled) {
      setBridgeState({
        connected: false,
        activeTitle: '',
        processName: '',
        activity: 'none',
        windowRect: null,
        windows: [],
        taskbarTop: null,
        cursor: null,
        isTyping: false,
      });
      return;
    }

    let cancelled = false;
    let timerId = 0;

    const poll = async () => {
      const ctrl = new AbortController();
      const t = window.setTimeout(() => ctrl.abort(), 900);
      let connectedNow = false;
      try {
        const res = await fetch('http://127.0.0.1:47821/state', {
          signal: ctrl.signal,
        });
        if (!res.ok) throw new Error('offline');
        const json = (await res.json()) as {
          coordsAreDip?: boolean;
          title?: string;
          process?: string;
          activity?: DesktopActivityKind;
          isTyping?: boolean;
          screenWidth?: number;
          screenHeight?: number;
          taskbarTop?: number | null;
          cursor?: { x: number; y: number } | null;
          rect?: { x: number; y: number; width: number; height: number } | null;
          windows?: RealWindowsRect[] | RealWindowsRect | null;
        };

        connectedNow = true;
        if (!cancelled) {
          // Electron overlay already converts all rects & taskbarTop into exact DIP CSS pixels!
          const sx = json.coordsAreDip
            ? 1
            : json.screenWidth && json.screenWidth > 0
              ? window.innerWidth / json.screenWidth
              : 1;
          const sy = json.coordsAreDip
            ? 1
            : json.screenHeight && json.screenHeight > 0
              ? window.innerHeight / json.screenHeight
              : 1;

          const rawWins: RealWindowsRect[] = Array.isArray(json.windows)
            ? json.windows
            : json.windows
              ? [json.windows]
              : [];

          const scaledWindows: RealWindowsRect[] = rawWins
            .filter(
              (w) =>
                w &&
                typeof w.x === 'number' &&
                typeof w.y === 'number' &&
                typeof w.width === 'number' &&
                typeof w.height === 'number'
            )
            .map((w) => ({
              ...w,
              x: Math.round(w.x * sx),
              y: Math.round(w.y * sy),
              width: Math.round(w.width * sx),
              height: Math.round(w.height * sy),
              isFullscreen: Boolean(w.isFullscreen),
            }));

          const scaledRect =
            json.rect &&
            typeof json.rect.x === 'number' &&
            typeof json.rect.y === 'number'
              ? {
                  x: Math.round(json.rect.x * sx),
                  y: Math.round(json.rect.y * sy),
                  width: Math.round(json.rect.width * sx),
                  height: Math.round(json.rect.height * sy),
                }
              : null;

          const scaledTaskbarTop =
            typeof json.taskbarTop === 'number'
              ? Math.round(json.taskbarTop * sy)
              : null;

          const scaledCursor =
            json.cursor &&
            typeof json.cursor.x === 'number' &&
            typeof json.cursor.y === 'number'
              ? {
                  x: Math.round(json.cursor.x * sx),
                  y: Math.round(json.cursor.y * sy),
                }
              : null;

          setBridgeState({
            connected: true,
            activeTitle: json.title ?? '',
            processName: json.process ?? '',
            activity:
              json.activity === 'video' ||
              json.activity === 'doc' ||
              json.activity === 'mail' ||
              json.activity === 'music'
                ? json.activity
                : 'none',
            windowRect: scaledRect,
            windows: scaledWindows,
            taskbarTop: scaledTaskbarTop,
            cursor: scaledCursor,
            isTyping: Boolean(json.isTyping),
          });
        }
      } catch {
        if (!cancelled) {
          setBridgeState((prev) =>
            prev.connected
              ? {
                  connected: false,
                  activeTitle: '',
                  processName: '',
                  activity: 'none',
                  windowRect: null,
                  windows: [],
                  taskbarTop: null,
                  cursor: null,
                  isTyping: false,
                }
              : prev
          );
        }
      } finally {
        window.clearTimeout(t);
        if (!cancelled) {
          timerId = window.setTimeout(poll, connectedNow ? 120 : 1800);
        }
      }
    };

    poll();
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [windowsBridgeEnabled]);

  useEffect(() => {
    const buddyName = profile.name.trim() || 'DeskMii';
    if (hud.isSleeping) {
      document.title = `DeskMii · ${buddyName} schläft`;
    } else if (hud.needs.hunger < 26) {
      document.title = `DeskMii · ${buddyName} hat Hunger`;
    } else {
      document.title = `DeskMii · ${buddyName} (${hud.progress.coins} $)`;
    }
  }, [profile.name, hud.isSleeping, hud.needs.hunger, hud.progress.coins]);

  const persistNow = useCallback(
    (overrideSlots?: SavedMiiSlot[], overrideActiveId?: string) => {
      const simState = canvasHandleRef.current?.getPersistState();
      const targetActiveId = overrideActiveId ?? activeSlotId;
      const baseSlots = overrideSlots ?? slots;

      const updatedSlots = baseSlots.map((slot) => {
        if (slot.profile.id !== targetActiveId || !simState) return slot;
        return {
          ...slot,
          needs: simState.needs,
          progress: simState.progress,
          isSleeping: simState.isSleeping,
        };
      });

      saveGameData({
        slots: updatedSlots,
        activeSlotId: targetActiveId,
        savedOutfits,
        viewMode: 'DESKTOP',
        muted: true,
        windowsBridgeEnabled,
        lastSavedAt: Date.now(),
      });
    },
    [slots, activeSlotId, savedOutfits, windowsBridgeEnabled]
  );

  useEffect(() => {
    const interval = window.setInterval(() => persistNow(), 8000);
    const onUnload = () => persistNow();
    window.addEventListener('beforeunload', onUnload);
    document.addEventListener('visibilitychange', onUnload);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('beforeunload', onUnload);
      document.removeEventListener('visibilitychange', onUnload);
    };
  }, [persistNow]);

  const updateActiveProfile = useCallback(
    (next: MiiProfile) => {
      setSlots((prev) =>
        prev.map((slot) =>
          slot.profile.id === activeSlotId ? { ...slot, profile: next } : slot
        )
      );
    },
    [activeSlotId]
  );

  const handleSelectSlot = useCallback(
    (nextSlotId: string) => {
      if (nextSlotId === activeSlotId) return;
      const simState = canvasHandleRef.current?.getPersistState();
      let targetSlot: SavedMiiSlot | undefined;

      setSlots((prev) => {
        const updated = prev.map((s) =>
          s.profile.id === activeSlotId && simState
            ? {
                ...s,
                needs: simState.needs,
                progress: simState.progress,
                isSleeping: simState.isSleeping,
              }
            : s
        );
        targetSlot = updated.find((s) => s.profile.id === nextSlotId);
        return updated;
      });

      setActiveSlotId(nextSlotId);
      const chosen =
        targetSlot ?? slots.find((s) => s.profile.id === nextSlotId);
      if (chosen) {
        canvasHandleRef.current?.loadSlotState(
          chosen.needs,
          chosen.progress,
          chosen.isSleeping
        );
      }
    },
    [activeSlotId, slots]
  );

  const handleCreateSlot = useCallback(() => {
    const newId = `mii-${Date.now()}`;
    const newSlot = createFreshSlot(newId, slots.length);
    const simState = canvasHandleRef.current?.getPersistState();

    setSlots((prev) => [
      ...prev.map((s) =>
        s.profile.id === activeSlotId && simState
          ? {
              ...s,
              needs: simState.needs,
              progress: simState.progress,
              isSleeping: simState.isSleeping,
            }
          : s
      ),
      newSlot,
    ]);
    setActiveSlotId(newId);
    canvasHandleRef.current?.loadSlotState(
      newSlot.needs,
      newSlot.progress,
      false
    );
  }, [slots.length, activeSlotId]);

  const handleDuplicateSlot = useCallback(
    (sourceId: string) => {
      const source = slots.find((s) => s.profile.id === sourceId);
      if (!source) return;
      const newId = `mii-${Date.now()}`;
      const copy: SavedMiiSlot = {
        ...source,
        profile: {
          ...source.profile,
          id: newId,
          name: `${source.profile.name || 'Mii'} 2`,
          crop: { ...source.profile.crop },
          miiFace: { ...source.profile.miiFace },
        },
        needs: { ...source.needs },
        progress: { ...source.progress, createdAt: Date.now() },
      };
      setSlots((prev) => [...prev, copy]);
      setActiveSlotId(newId);
      canvasHandleRef.current?.loadSlotState(
        copy.needs,
        copy.progress,
        copy.isSleeping
      );
    },
    [slots]
  );

  const handleDeleteSlot = useCallback(
    (deleteId: string) => {
      if (slots.length <= 1) return;
      const remaining = slots.filter((s) => s.profile.id !== deleteId);
      setSlots(remaining);
      if (deleteId === activeSlotId) {
        const next = remaining[0];
        setActiveSlotId(next.profile.id);
        canvasHandleRef.current?.loadSlotState(
          next.needs,
          next.progress,
          next.isSleeping
        );
      }
    },
    [slots, activeSlotId]
  );

  const handleSaveOutfit = useCallback(
    (name: string) => {
      const preset: SavedOutfitPreset = {
        id: `outfit-${Date.now()}`,
        name,
        topStyle: profile.topStyle,
        shirtColor: profile.shirtColor,
        pantsStyle: profile.pantsStyle,
        pantsColor: profile.pantsColor,
        hat: profile.hat,
        hatColor: profile.hatColor,
        glasses: profile.glasses,
        glassesColor: profile.glassesColor,
        earrings: profile.earrings,
        earringsColor: profile.earringsColor,
        necklace: profile.necklace,
        necklaceColor: profile.necklaceColor,
        shoesStyle: profile.shoesStyle,
        shoesColor: profile.shoesColor,
        shirtTextureDataUrl: profile.shirtTextureDataUrl,
        pantsTextureDataUrl: profile.pantsTextureDataUrl,
      };
      setSavedOutfits((prev) => [preset, ...prev]);
    },
    [profile]
  );

  const handleApplyOutfit = useCallback(
    (outfit: SavedOutfitPreset) => {
      updateActiveProfile({
        ...profile,
        topStyle: outfit.topStyle ?? profile.topStyle,
        shirtColor: outfit.shirtColor,
        pantsStyle: outfit.pantsStyle ?? profile.pantsStyle,
        pantsColor: outfit.pantsColor,
        hat: outfit.hat,
        hatColor: outfit.hatColor ?? profile.hatColor,
        glasses: outfit.glasses,
        glassesColor: outfit.glassesColor ?? profile.glassesColor,
        earrings: outfit.earrings ?? profile.earrings,
        earringsColor: outfit.earringsColor ?? profile.earringsColor,
        necklace: outfit.necklace ?? profile.necklace,
        necklaceColor: outfit.necklaceColor ?? profile.necklaceColor,
        shoesStyle: outfit.shoesStyle,
        shoesColor: outfit.shoesColor,
        shirtTextureDataUrl: outfit.shirtTextureDataUrl,
        pantsTextureDataUrl: outfit.pantsTextureDataUrl,
      });
    },
    [profile, updateActiveProfile]
  );

  const openContextMenuAt = useCallback((clientX: number, clientY: number) => {
    setContextMenu({ open: true, x: clientX, y: clientY });
  }, []);

  const handleFeed = useCallback((foodId: FoodId) => {
    setToolMode('HAND');
    canvasHandleRef.current?.feed(foodId);
  }, []);

  const handleToggleSponge = useCallback(() => {
    setToolMode((prev) => (prev === 'SPONGE' ? 'HAND' : 'SPONGE'));
  }, []);

  const handleShower = useCallback(() => {
    setToolMode('HAND');
    canvasHandleRef.current?.triggerShower();
  }, []);

  const handleThrowBall = useCallback(() => {
    setToolMode('HAND');
    canvasHandleRef.current?.throwBall();
  }, []);

  const handleToggleSleep = useCallback(() => {
    setToolMode('HAND');
    canvasHandleRef.current?.toggleSleep();
  }, []);

  const handleResetGame = useCallback(() => {
    clearGameData();
    const fresh = createFreshSave();
    setToolMode('HAND');
    setContextMenu({ open: false, x: 0, y: 0 });
    setGameState('PLAYING');
    canvasHandleRef.current?.resetBuddy();
    saveGameData({
      ...fresh,
      slots,
      activeSlotId,
      savedOutfits,
      viewMode: 'DESKTOP',
      muted: true,
      windowsBridgeEnabled,
    });
  }, [slots, activeSlotId, savedOutfits, windowsBridgeEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (studioOpen || bridgeModalOpen) {
        if (e.key === 'Escape') {
          setStudioOpen(false);
          setBridgeModalOpen(false);
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (contextMenu.open) {
          setContextMenu((prev) => ({ ...prev, open: false }));
        } else if (toolMode === 'SPONGE') {
          setToolMode('HAND');
        } else if (gameState === 'PLAYING') {
          setGameState('PAUSED');
        } else if (gameState === 'PAUSED') {
          setGameState('PLAYING');
        }
        return;
      }

      if (gameState !== 'PLAYING' || isTyping) return;

      if (e.key === '1') {
        setContextMenu((prev) =>
          prev.open
            ? { ...prev, open: false }
            : {
                open: true,
                x: Math.round(window.innerWidth * 0.5 - 168),
                y: Math.max(30, window.innerHeight - 460),
              }
        );
      } else if (e.key === '2') handleToggleSponge();
      else if (e.key === '3') handleShower();
      else if (e.key === '4' || e.key === ' ') {
        e.preventDefault();
        handleThrowBall();
      } else if (e.key === '5') handleToggleSleep();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    studioOpen,
    bridgeModalOpen,
    contextMenu.open,
    gameState,
    toolMode,
    handleToggleSponge,
    handleShower,
    handleThrowBall,
    handleToggleSleep,
  ]);

  const xpReq = xpRequiredForLevel(hud.progress.level);
  const xpPct = Math.min(100, Math.round((hud.progress.xp / xpReq) * 100));

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-transparent">
      {/* ACTIVE PLAYFIELD CANVAS: 100% transparent layer — zero own background or environment */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ zIndex: buddyZIndex }}
      >
        <DeskMiiCanvas
          ref={canvasHandleRef}
          gameState={gameState}
          toolMode={toolMode}
          profile={profile}
          initialNeeds={hud.needs}
          initialProgress={hud.progress}
          initialSleeping={hud.isSleeping}
          windows={realWindows}
          externalActivity={effectiveActivity}
          customGroundY={
            windowsBridgeEnabled && bridgeState.connected
              ? bridgeState.taskbarTop
              : null
          }
          externalCursor={
            windowsBridgeEnabled && bridgeState.connected
              ? bridgeState.cursor
              : null
          }
          onHudUpdate={setHud}
          onNeglected={() => setGameState('NEGLECTED')}
          onLevelUp={() => persistNow()}
          onAutoExitSponge={() => setToolMode('HAND')}
          onBuddyZIndexChange={setBuddyZIndex}
          onOpenContextMenu={(cx, cy) => openContextMenuAt(cx, cy)}
          onHoverInteractiveChange={setHoverOverBuddy}
          uiBlockingCanvas={
            studioOpen || bridgeModalOpen || ipadModalOpen || gameState !== 'PLAYING'
          }
        />
      </div>

      {/* ==================== COMPACT BROWSER-ONLY LAUNCHER (HIDDEN ON REAL WINDOWS OVERLAY) ==================== */}
      {!isOverlayMode &&
        !browserBannerDismissed &&
        !bridgeModalOpen &&
        !ipadModalOpen &&
        !studioOpen && (
        <div
          data-ui-interactive="true"
          data-ui-priority="true"
          className={`fixed top-3 left-3 z-40 flex max-w-xl items-center gap-2.5 rounded-xl border px-3 py-2 text-xs shadow-md ${
            darkMode
              ? 'border-slate-700/90 bg-[#181B22]/95 text-slate-200'
              : 'border-slate-300/90 bg-white/95 text-slate-700'
          }`}
        >
          <Monitor className={`h-4 w-4 shrink-0 ${darkMode ? 'text-sky-400' : 'text-[#2B8AE2]'}`} />
          <span className="leading-snug">
            Starte DeskMii als echtes Windows-Overlay oder lade das Swift-Paket fürs iPad.
          </span>
          <button
            type="button"
            onClick={() => setBridgeModalOpen(true)}
            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              darkMode
                ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                : 'bg-[#0F172A] text-white hover:bg-slate-800'
            }`}
          >
            Windows
          </button>
          <button
            type="button"
            onClick={() => setIpadModalOpen(true)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              darkMode
                ? 'border-sky-400/50 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                : 'border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200'
            }`}
          >
            <Tablet className="h-3.5 w-3.5" />
            Mac &amp; iPad (Swift)
          </button>
          <button
            type="button"
            onClick={() => setBrowserBannerDismissed(true)}
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
              darkMode
                ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
            }`}
            aria-label="Hinweis ausblenden"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* ==================== OPTIONAL PINNED DASHBOARD (HIDDEN BY DEFAULT) ==================== */}
      {dashboardPinned && (
        <div
          data-ui-interactive="true"
          data-ui-priority="true"
          onMouseEnter={() => {
            if (isOverlayMode) window.deskMiiOverlay?.setClickThrough(false);
          }}
          onMouseLeave={() => {
            if (isOverlayMode && !contextMenu.open && !hoverOverBuddy) {
              window.deskMiiOverlay?.setClickThrough(true);
            }
          }}
          className={`fixed top-3 right-3 z-35 w-[274px] rounded-xl border p-3 shadow-lg backdrop-blur-md ${
            darkMode
              ? 'border-slate-700/90 bg-[#181B22]/95 text-slate-100'
              : 'border-slate-300 bg-[#F8FAFC] text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-baseline gap-1.5">
              <span
                className={`truncate text-sm font-bold ${
                  darkMode ? 'text-slate-100' : 'text-slate-900'
                }`}
              >
                {profile.name || 'DeskMii'}
              </span>
              <span
                className={`font-mono-tabular text-xs font-semibold ${
                  darkMode ? 'text-sky-400' : 'text-[#1E6BB8]'
                }`}
              >
                Lv.{hud.progress.level}
              </span>
              <span
                className={`font-mono-tabular text-xs font-bold ${
                  darkMode ? 'text-amber-400' : 'text-amber-700'
                }`}
              >
                {hud.progress.coins} $
              </span>
              <span
                className={`font-mono-tabular text-[11px] ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                XP {xpPct}%
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDashboardPinned(false)}
              className={`flex h-6 w-6 items-center justify-center rounded-md ${
                darkMode
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                  : 'text-slate-500 hover:bg-slate-200 hover:text-slate-900'
              }`}
              title="Status ausblenden"
            >
              <PinOff className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
            <NeedGauge
              label="Satt"
              value={hud.needs.hunger}
              status={getNeedStatusLabel(hud.needs.hunger, 'hunger')}
              darkMode={darkMode}
            />
            <NeedGauge
              label="Sauber"
              value={hud.needs.hygiene}
              status={getNeedStatusLabel(hud.needs.hygiene, 'hygiene')}
              darkMode={darkMode}
            />
            <NeedGauge
              label="Laune"
              value={hud.needs.happiness}
              status={getNeedStatusLabel(hud.needs.happiness, 'happiness')}
              darkMode={darkMode}
            />
            <NeedGauge
              label="Wach"
              value={hud.needs.energy}
              status={
                hud.isSleeping
                  ? 'Schläft'
                  : getNeedStatusLabel(hud.needs.energy, 'energy')
              }
              darkMode={darkMode}
            />
          </div>
        </div>
      )}

      {/* ==================== RIGHT-CLICK CONTEXT MENU ==================== */}
      {gameState === 'PLAYING' && contextMenu.open && (
        <MiiContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          profile={profile}
          hud={hud}
          moodLabel={getMoodLabelGerman(hud.mood)}
          ageLabel={formatAgeGerman(hud.progress.createdAt)}
          toolMode={toolMode}
          bridgeConnected={bridgeState.connected}
          bridgeAppLabel={bridgeState.activeTitle || bridgeState.processName}
          isTyping={Boolean(bridgeState.isTyping)}
          manualActivity={manualActivity}
          dashboardPinned={dashboardPinned}
          hasClimbableWindow={hasClimbableWindow}
          hasHideableWindow={hasHideableWindow}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onClose={() => setContextMenu((prev) => ({ ...prev, open: false }))}
          onFeed={handleFeed}
          onToggleSponge={handleToggleSponge}
          onShower={handleShower}
          onThrowBall={handleThrowBall}
          onToggleSleep={handleToggleSleep}
          onClimbWindow={() => canvasHandleRef.current?.climbWindow()}
          onDescendToTaskbar={() => canvasHandleRef.current?.descendToTaskbar()}
          onHideBehindWindow={() => canvasHandleRef.current?.hideBehindWindow()}
          onSelectManualActivity={(act) => setManualActivity(act)}
          onOpenStudio={() => setStudioOpen(true)}
          onOpenBridge={() => setBridgeModalOpen(true)}
          onOpenIpadSwift={() => setIpadModalOpen(true)}
          onTogglePinDashboard={() => setDashboardPinned((p) => !p)}
          onPause={() => setGameState('PAUSED')}
        />
      )}

      {/* ==================== PAUSE MODAL ==================== */}
      {gameState === 'PAUSED' && (
        <div
          data-ui-interactive="true"
          data-ui-priority="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGameState('PLAYING');
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Spiel pausiert"
        >
          <div
            className={`w-full max-w-sm rounded-xl border p-6 shadow-2xl ${
              darkMode
                ? 'border-slate-700/90 bg-[#181B22] text-slate-100'
                : 'border-slate-300 bg-[#F8FAFC] text-slate-900'
            }`}
          >
            <h2 className={`text-lg font-bold ${darkMode ? 'text-slate-100' : 'text-slate-900'}`}>
              Pause
            </h2>
            <p className={`mt-1 text-sm ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              {profile.name || 'Dein Mii'} wartet.
            </p>

            <div
              className={`mt-4 flex items-center justify-between border-y py-3 text-xs ${
                darkMode
                  ? 'border-slate-800 text-slate-400'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              <span>Level {hud.progress.level}</span>
              <span aria-hidden="true">·</span>
              <span>{hud.progress.coins} $</span>
              <span aria-hidden="true">·</span>
              <span>Best-Kombo: {hud.progress.bestBallCombo}</span>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setGameState('PLAYING')}
                className={`flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  darkMode
                    ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                    : 'bg-[#0F172A] text-white hover:bg-slate-800'
                }`}
              >
                <Play className="h-4 w-4 fill-current" />
                Weiter
              </button>

              <button
                type="button"
                onClick={() => {
                  setGameState('PLAYING');
                  setStudioOpen(true);
                }}
                className={`flex h-10 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  darkMode
                    ? 'border-slate-700 bg-[#202530] text-slate-100 hover:bg-[#282F3D]'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                }`}
              >
                <Paintbrush className="h-4 w-4" />
                Mii-Werkstatt öffnen
              </button>

              <button
                type="button"
                onClick={() => {
                  setGameState('PLAYING');
                  setBridgeModalOpen(true);
                }}
                className={`flex h-10 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  darkMode
                    ? 'border-slate-700 bg-[#202530] text-slate-100 hover:bg-[#282F3D]'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                }`}
              >
                <Monitor className="h-4 w-4" />
                Auf Windows-Desktop starten
              </button>

              <button
                type="button"
                onClick={handleResetGame}
                className={`flex h-10 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  darkMode
                    ? 'border-slate-800 bg-[#202530] text-rose-400 hover:bg-rose-950/40'
                    : 'border-slate-200 bg-white text-rose-600 hover:bg-rose-50'
                }`}
              >
                <RotateCcw className="h-4 w-4" />
                Bedürfnisse zurücksetzen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== NEGLECTED MODAL ==================== */}
      {gameState === 'NEGLECTED' && (
        <div
          data-ui-interactive="true"
          data-ui-priority="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Mii ist abgehauen"
        >
          <div
            className={`w-full max-w-md rounded-xl border p-6 text-center shadow-2xl ${
              darkMode
                ? 'border-slate-700/90 bg-[#181B22] text-slate-100'
                : 'border-slate-300 bg-[#F8FAFC] text-slate-900'
            }`}
          >
            <h2 className={`text-xl font-bold ${darkMode ? 'text-slate-100' : 'text-slate-900'}`}>
              {profile.name || 'Dein Mii'} hat keinen Bock mehr!
            </h2>
            <p className={`mt-2 text-sm leading-relaxed ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Alle Werte waren auf Null, da ist er einfach abgehauen. Hol ihn zurück
              und gönn ihm endlich was Vernünftiges.
            </p>
            <div
              className={`mt-4 flex items-center justify-center gap-3 text-xs font-medium ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              <span>Level {hud.progress.level}</span>
              <span aria-hidden="true">·</span>
              <span>Beste Ball-Kombo: {hud.progress.bestBallCombo}</span>
            </div>
            <button
              type="button"
              onClick={handleResetGame}
              className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#2B8AE2] px-6 text-sm font-bold text-white transition-colors hover:bg-[#1E72C2] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              Zurückholen
            </button>
          </div>
        </div>
      )}

      {/* ==================== MII-WERKSTATT MODAL ==================== */}
      {studioOpen && (
        <div data-ui-interactive="true" data-ui-priority="true">
          <MiiStudioModal
            slots={slots}
            activeSlotId={activeSlotId}
            savedOutfits={savedOutfits}
            darkMode={darkMode}
            onSelectSlot={handleSelectSlot}
            onCreateSlot={handleCreateSlot}
            onDuplicateSlot={handleDuplicateSlot}
            onDeleteSlot={handleDeleteSlot}
            onChangeProfile={updateActiveProfile}
            onSaveOutfit={handleSaveOutfit}
            onApplyOutfit={handleApplyOutfit}
            onDeleteOutfit={(id) =>
              setSavedOutfits((prev) => prev.filter((o) => o.id !== id))
            }
            onClose={() => {
              setStudioOpen(false);
              persistNow();
            }}
          />
        </div>
      )}

      {/* ==================== WINDOWS OVERLAY & BRIDGE MODAL ==================== */}
      {bridgeModalOpen && (
        <div data-ui-interactive="true" data-ui-priority="true">
          <WindowsBridgeModal
            enabled={windowsBridgeEnabled}
            bridgeState={bridgeState}
            darkMode={darkMode}
            onToggleEnabled={(next) => {
              setWindowsBridgeEnabled(next);
            }}
            onClose={() => {
              setBridgeModalOpen(false);
              persistNow();
            }}
          />
        </div>
      )}
      {/* ==================== IPAD SWIFT DOWNLOAD & ANLEITUNG MODAL ==================== */}
      {ipadModalOpen && (
        <div data-ui-interactive="true" data-ui-priority="true">
          <IPadSwiftModal
            darkMode={darkMode}
            onClose={() => setIpadModalOpen(false)}
          />
        </div>
      )}
    </div>
  );
}

interface NeedGaugeProps {
  label: string;
  value: number;
  status: string;
  darkMode: boolean;
}

const NeedGauge: React.FC<NeedGaugeProps> = ({
  label,
  value,
  status,
  darkMode,
}) => {
  const rounded = Math.round(value);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-1 text-[11px]">
        <span className={`font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
          {label}
        </span>
        <span className={`truncate ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
          <span
            className={`font-mono-tabular font-semibold ${
              darkMode ? 'text-slate-100' : 'text-slate-800'
            }`}
          >
            {rounded}
          </span>{' '}
          {status}
        </span>
      </div>
      <div
        className={`mt-1 h-2 w-full overflow-hidden rounded-full ${
          darkMode ? 'bg-slate-800' : 'bg-slate-200'
        }`}
      >
        <div
          className={`h-full rounded-full transition-[transform] duration-200 ${getBarColor(rounded)}`}
          style={{
            width: '100%',
            transform: `scaleX(${Math.max(0.02, rounded / 100)})`,
            transformOrigin: 'left center',
          }}
        />
      </div>
    </div>
  );
};
