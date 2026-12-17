import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Hammer,
  LayoutGrid,
  Monitor,
  Moon,
  Paintbrush,
  PinOff,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tablet,
  X,
} from 'lucide-react';
import { IPadSwiftModal } from './components/IPadSwiftModal';
import { MiiContextMenu } from './components/MiiContextMenu';
import { MiiStudioModal, StudioTab } from './components/MiiStudioModal';
import { PreviewDesktopWindows } from './components/PreviewDesktopWindows';
import { WindowsBridgeModal } from './components/WindowsBridgeModal';
import { getNeedStatusLabel, xpRequiredForLevel } from './constants';
import {
  BuddyScreenAnchor,
  DeskMiiCanvas,
  DeskMiiHandle,
} from './game/DeskMiiCanvas';
import {
  checkRustBackendHealth,
  clearRustBackendState,
  fetchNativeDesktopWindows,
  isTauriRuntime,
  loadStateFromRustBackend,
  notifyRustSlapstick,
  RustBackendHealth,
  saveStateToRustBackend,
  setNativeClickThrough,
} from './api/rustBackend';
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
  SlapstickGagId,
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
      isTauriRuntime() ||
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
  const [rustHealth, setRustHealth] = useState<RustBackendHealth | null>(null);
  const [manualActivity, setManualActivity] =
    useState<DesktopActivityKind>('none');

  const [buddyZIndex, setBuddyZIndex] = useState<number>(32);
  const [hoverOverBuddy, setHoverOverBuddy] = useState<boolean>(false);
  const [browserBannerDismissed, setBrowserBannerDismissed] =
    useState<boolean>(false);

  const [contextMenu, setContextMenu] = useState<{
    open: boolean;
    anchorX: number;
    feetY: number;
    headY: number;
  }>({ open: false, anchorX: 480, feetY: 500, headY: 400 });
  const [dashboardPinned, setDashboardPinned] = useState<boolean>(false);
  const [studioOpen, setStudioOpen] = useState<boolean>(false);
  const [studioInitialTab, setStudioInitialTab] = useState<StudioTab>('head');
  const [bridgeModalOpen, setBridgeModalOpen] = useState<boolean>(false);
  const [ipadModalOpen, setIpadModalOpen] = useState<boolean>(false);
  const [previewWindows, setPreviewWindows] = useState<DesktopWindowState[]>(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 760;
    const w1 = Math.min(340, Math.max(230, Math.round(vw * 0.34)));
    const h1 = Math.min(220, Math.max(165, Math.round(vh * 0.32)));
    const w2 = Math.min(300, Math.max(220, Math.round(vw * 0.3)));
    const h2 = Math.min(195, Math.max(150, Math.round(vh * 0.28)));
    return [
      {
        id: 'preview-explorer',
        kind: 'doc',
        title: 'Datei-Explorer',
        x: Math.max(48, Math.round(vw * 0.12)),
        y: Math.max(110, Math.round(vh - h1 - 44)),
        width: w1,
        height: h1,
        zIndex: 1,
        isOpen: true,
        isPlaying: false,
      },
      {
        id: 'preview-notes',
        kind: 'mail',
        title: 'Notizen',
        x: Math.max(88, Math.min(vw - w2 - 48, Math.round(vw * 0.56))),
        y: Math.max(96, Math.round(vh - h2 - 140)),
        width: w2,
        height: h2,
        zIndex: 2,
        isOpen: true,
        isPlaying: false,
      },
    ];
  });
  const nextPreviewZRef = useRef<number>(3);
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

  const effectiveWindows = useMemo<DesktopWindowState[]>(() => {
    if (isOverlayMode || (windowsBridgeEnabled && bridgeState.connected)) {
      return realWindows;
    }
    return previewWindows;
  }, [isOverlayMode, windowsBridgeEnabled, bridgeState.connected, realWindows, previewWindows]);

  const handleMovePreviewWindow = useCallback((id: string, x: number, y: number) => {
    setPreviewWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, x, y } : w))
    );
  }, []);

  const handleFocusPreviewWindow = useCallback((id: string) => {
    const nextZ = (nextPreviewZRef.current =
      nextPreviewZRef.current >= 12 ? 3 : nextPreviewZRef.current + 1);
    setPreviewWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, zIndex: nextZ } : w))
    );
  }, []);

  const handleClosePreviewWindow = useCallback((id: string) => {
    setPreviewWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, isOpen: false } : w))
    );
  }, []);

  const handleTogglePreviewWindows = useCallback(() => {
    setPreviewWindows((prev) => {
      const anyOpen = prev.some((w) => w.isOpen);
      return prev.map((w) => ({ ...w, isOpen: !anyOpen }));
    });
  }, []);

  const { hasClimbableWindow, hasHideableWindow } = useMemo(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1920;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 1080;
    const isFull = (w: DesktopWindowState) =>
      Boolean(w.isFullscreen) || (w.width >= vw * 0.88 && w.height >= vh * 0.78);
    return {
      // Climbing is ALWAYS available: window edges if open, otherwise screen walls!
      hasClimbableWindow: true,
      hasHideableWindow: effectiveWindows.some(
        (w) => w.isOpen && !isFull(w) && (w.x >= 46 || vw - (w.x + w.width) >= 46)
      ),
    };
  }, [effectiveWindows]);

  // Native Tauri / Electron transparent overlay click-through sync:
  // Clicks pass straight through to the user's real Windows desktop everywhere except over the Mii or open UI.
  useEffect(() => {
    if (!isOverlayMode) return;
    const anyUiOpen =
      contextMenu.open ||
      studioOpen ||
      bridgeModalOpen ||
      ipadModalOpen ||
      gameState !== 'PLAYING' ||
      toolMode === 'SPONGE' ||
      toolMode === 'HAMMER';
    const shouldIgnoreMouse = !anyUiOpen && !hoverOverBuddy;
    void setNativeClickThrough(shouldIgnoreMouse);
  }, [
    isOverlayMode,
    contextMenu.open,
    studioOpen,
    bridgeModalOpen,
    ipadModalOpen,
    gameState,
    toolMode,
    hoverOverBuddy,
  ]);

  // Native Rust Win32 Window Tracker (in-process Tauri IPC in DeskMii.exe, or optional localhost bridge)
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
        const json = await fetchNativeDesktopWindows(ctrl.signal);
        if (!json) throw new Error('offline');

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

      const nextSaveData = {
        slots: updatedSlots,
        activeSlotId: targetActiveId,
        savedOutfits,
        viewMode: 'DESKTOP' as const,
        muted: true,
        windowsBridgeEnabled,
        lastSavedAt: Date.now(),
      };
      saveGameData(nextSaveData);
      if (rustHealth) {
        void saveStateToRustBackend(nextSaveData);
      }
    },
    [slots, activeSlotId, savedOutfits, windowsBridgeEnabled, rustHealth]
  );

  // Check for running local Rust Axum backend on startup and hydrate newer saved state
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const health = await checkRustBackendHealth();
      if (cancelled || !health) return;
      setRustHealth(health);
      const remote = await loadStateFromRustBackend();
      if (cancelled || !remote) return;
      if (remote.lastSavedAt >= initialLoad.data.lastSavedAt) {
        setSlots(remote.slots);
        setActiveSlotId(remote.activeSlotId);
        if (Array.isArray(remote.savedOutfits)) {
          setSavedOutfits(remote.savedOutfits);
        }
        const chosen =
          remote.slots.find((s) => s.profile.id === remote.activeSlotId) ??
          remote.slots[0];
        if (chosen) {
          canvasHandleRef.current?.loadSlotState(
            chosen.needs,
            chosen.progress,
            chosen.isSleeping
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialLoad.data.lastSavedAt]);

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

  const openContextMenuAt = useCallback((anchor?: BuddyScreenAnchor) => {
    const a =
      anchor ??
      canvasHandleRef.current?.getBuddyAnchor() ?? {
        x: Math.round(window.innerWidth * 0.5),
        feetY: Math.round(window.innerHeight - 40),
        headY: Math.round(window.innerHeight - 135),
      };
    setContextMenu({
      open: true,
      anchorX: a.x,
      feetY: a.feetY,
      headY: a.headY,
    });
  }, []);

  // Keep the radial menu & overhead status anchored directly to the Mii while open
  useEffect(() => {
    if (!contextMenu.open) return;
    let rafId = 0;
    const syncAnchor = () => {
      const a = canvasHandleRef.current?.getBuddyAnchor();
      if (a) {
        setContextMenu((prev) => {
          if (!prev.open) return prev;
          if (
            Math.abs(prev.anchorX - a.x) < 1 &&
            Math.abs(prev.feetY - a.feetY) < 1 &&
            Math.abs(prev.headY - a.headY) < 1
          ) {
            return prev;
          }
          return { ...prev, anchorX: a.x, feetY: a.feetY, headY: a.headY };
        });
      }
      rafId = requestAnimationFrame(syncAnchor);
    };
    rafId = requestAnimationFrame(syncAnchor);
    return () => cancelAnimationFrame(rafId);
  }, [contextMenu.open]);

  const handleFeed = useCallback((foodId: FoodId) => {
    setToolMode('HAND');
    canvasHandleRef.current?.feed(foodId);
  }, []);

  const handleToggleSponge = useCallback(() => {
    setToolMode((prev) => (prev === 'SPONGE' ? 'HAND' : 'SPONGE'));
  }, []);

  const handleToggleHammer = useCallback(() => {
    setToolMode((prev) => (prev === 'HAMMER' ? 'HAND' : 'HAMMER'));
  }, []);

  const handleTriggerSlapstick = useCallback((gag: SlapstickGagId) => {
    setToolMode('HAND');
    canvasHandleRef.current?.triggerSlapstick(gag);
    void notifyRustSlapstick(gag);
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
    void clearRustBackendState();
    const fresh = createFreshSave();
    setToolMode('HAND');
    setContextMenu((prev) => ({ ...prev, open: false }));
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
        if (contextMenu.open) {
          // Handled inside MiiContextMenu (closes sub-menu first, then menu)
          return;
        }
        e.preventDefault();
        if (toolMode === 'SPONGE' || toolMode === 'HAMMER') {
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
        if (contextMenu.open) {
          setContextMenu((prev) => ({ ...prev, open: false }));
        } else {
          openContextMenuAt();
        }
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
    openContextMenuAt,
    handleToggleSponge,
    handleShower,
    handleThrowBall,
    handleToggleSleep,
  ]);

  const xpReq = xpRequiredForLevel(hud.progress.level);
  const xpPct = Math.min(100, Math.round((hud.progress.xp / xpReq) * 100));

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-transparent">
      {/* SERENE ATMOSPHERIC DESKTOP STAGE (Browser preview only — 100% transparent in real Desktop Overlay) */}
      {!isOverlayMode && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-0 transition-colors duration-300 ${
            darkMode
              ? 'bg-gradient-to-b from-[#0B1220] via-[#10192B] to-[#0C1424]'
              : 'bg-gradient-to-b from-[#E9F3FC] via-[#F4F8FC] to-[#E4EDF7]'
          }`}
        >
          {/* Soft studio horizon illumination (no harsh neon) */}
          <div
            className="absolute inset-0"
            style={{
              background: darkMode
                ? 'radial-gradient(62% 48% at 24% 18%, rgba(56, 189, 248, 0.13) 0%, rgba(56, 189, 248, 0) 70%), radial-gradient(52% 44% at 80% 74%, rgba(99, 102, 241, 0.10) 0%, rgba(99, 102, 241, 0) 72%)'
                : 'radial-gradient(60% 48% at 22% 16%, rgba(56, 189, 248, 0.18) 0%, rgba(56, 189, 248, 0) 70%), radial-gradient(50% 45% at 82% 76%, rgba(14, 165, 233, 0.10) 0%, rgba(14, 165, 233, 0) 72%)',
            }}
          />
          {/* Subtle architectural dot grid for tactile depth */}
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage: darkMode
                ? 'radial-gradient(rgba(148, 163, 184, 0.16) 1px, transparent 1px)'
                : 'radial-gradient(rgba(15, 23, 42, 0.08) 1px, transparent 1px)',
              backgroundSize: '28px 28px',
            }}
          />
          {/* Subtle frosted taskbar shelf grounding the Mii along the bottom */}
          <div
            className={`absolute inset-x-0 bottom-0 h-8 border-t backdrop-blur-xl ${
              darkMode
                ? 'border-white/[0.08] bg-[#0B111E]/72'
                : 'border-white/80 bg-white/62 shadow-[0_-4px_20px_rgba(14,116,144,0.06)]'
            }`}
          />
        </div>
      )}

      {/* DRAGGABLE PREVIEW WINDOWS (Browser preview only — hidden in real Windows Overlay) */}
      {!isOverlayMode && !(windowsBridgeEnabled && bridgeState.connected) && (
        <PreviewDesktopWindows
          windows={previewWindows}
          darkMode={darkMode}
          onMoveWindow={handleMovePreviewWindow}
          onFocusWindow={handleFocusPreviewWindow}
          onCloseWindow={handleClosePreviewWindow}
        />
      )}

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
          windows={effectiveWindows}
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
          onOpenContextMenu={(_cx, _cy, _clickedBuddy, anchor) =>
            openContextMenuAt(anchor)
          }
          onHoverInteractiveChange={setHoverOverBuddy}
          uiBlockingCanvas={
            studioOpen || bridgeModalOpen || ipadModalOpen || gameState !== 'PLAYING'
          }
        />
      </div>

      {/* ==================== CLASSIC WII BROWSER QUICK-BAR (HIDDEN ON REAL WINDOWS OVERLAY) ==================== */}
      {!isOverlayMode &&
        !browserBannerDismissed &&
        !bridgeModalOpen &&
        !ipadModalOpen &&
        !studioOpen && (
        <div
          data-ui-interactive="true"
          data-ui-priority="true"
          className="wii-porcelain-scanlines fixed top-3.5 left-3.5 z-40 flex items-center gap-1 rounded-[18px] border-[3px] border-[#7E9096] p-1.5 text-xs text-[#34444A] shadow-[0_10px_24px_rgba(24,44,52,0.22),inset_0_1.5px_0_rgba(255,255,255,0.9)]"
        >
          <button
            type="button"
            onClick={() => {
              if (contextMenu.open) {
                setContextMenu((prev) => ({ ...prev, open: false }));
              } else {
                openContextMenuAt();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-[11px] border-[2.5px] border-[#006B4F] bg-gradient-to-b from-[#2AD3A1] via-[#00A57A] to-[#008863] px-3 py-1.5 text-[11.5px] font-bold text-white shadow-[0_2px_0_rgba(0,90,66,0.22),inset_0_1px_0_rgba(255,255,255,0.5)] transition-all hover:brightness-105 active:translate-y-[1px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Menü
          </button>

          <button
            type="button"
            onClick={() => {
              if (hud.isClimbingOrPerched) {
                canvasHandleRef.current?.descendToTaskbar();
              } else {
                canvasHandleRef.current?.climbWindow();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-[10px] border-2 border-transparent px-2.5 py-1.5 text-[11.5px] font-bold text-[#3B4C52] transition-all hover:border-[#7E9096] hover:bg-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {hud.isClimbingOrPerched ? (
              <ArrowDownToLine className="h-3.5 w-3.5 text-[#008C68]" />
            ) : (
              <ArrowUpFromLine className="h-3.5 w-3.5 text-[#008C68]" />
            )}
            {hud.isClimbingOrPerched ? 'Runter' : 'Klettern'}
          </button>

          <button
            type="button"
            onClick={handleTogglePreviewWindows}
            className="inline-flex items-center gap-1.5 rounded-[10px] border-2 border-transparent px-2.5 py-1.5 text-[11.5px] font-bold text-[#3B4C52] transition-all hover:border-[#7E9096] hover:bg-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-[#5D7077]" />
            {previewWindows.some((w) => w.isOpen) ? 'Fenster aus' : 'Fenster an'}
          </button>

          <span
            aria-hidden="true"
            className="mx-1 h-4 w-[2px] shrink-0 rounded-full bg-[#B5C4C9]"
          />

          <button
            type="button"
            onClick={() => setBridgeModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[10px] border-2 border-transparent px-2.5 py-1.5 text-[11.5px] font-bold text-[#46585F] transition-all hover:border-[#7E9096] hover:bg-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Monitor className="h-3.5 w-3.5 text-[#5D7077]" />
            Windows
          </button>

          <button
            type="button"
            onClick={() => setIpadModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[10px] border-2 border-transparent px-2.5 py-1.5 text-[11.5px] font-bold text-[#46585F] transition-all hover:border-[#7E9096] hover:bg-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Tablet className="h-3.5 w-3.5 text-[#5D7077]" />
            Mac &amp; iPad
          </button>

          <span
            aria-hidden="true"
            className="mx-1 h-4 w-[2px] shrink-0 rounded-full bg-[#B5C4C9]"
          />

          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] border-2 border-transparent text-[#46585F] transition-all hover:border-[#7E9096] hover:bg-white cursor-pointer"
            aria-label={darkMode ? 'Heller Hintergrund' : 'Dunkler Hintergrund'}
            title={darkMode ? 'Heller Hintergrund' : 'Dunkler Hintergrund'}
          >
            {darkMode ? (
              <Sun className="h-3.5 w-3.5 text-[#D9890A]" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-[#4E6470]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setBrowserBannerDismissed(true)}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] border-2 border-transparent text-[#5D7077] transition-all hover:border-[#7E9096] hover:bg-white cursor-pointer"
            aria-label="Leiste ausblenden"
            title="Leiste ausblenden"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* ==================== ACTIVE CURSOR TOOL PILL (HAMMER / SPONGE) ==================== */}
      {gameState === 'PLAYING' &&
        (toolMode === 'HAMMER' || toolMode === 'SPONGE') &&
        !studioOpen &&
        !bridgeModalOpen &&
        !ipadModalOpen && (
          <div
            data-ui-interactive="true"
            data-ui-priority="true"
            className="wii-porcelain-scanlines fixed top-3.5 left-1/2 z-45 flex -translate-x-1/2 items-center gap-2.5 rounded-full border-[3px] border-[#7E9096] px-3.5 py-1.5 text-xs font-bold text-[#34444A] shadow-[0_10px_24px_rgba(24,44,52,0.22),inset_0_1.5px_0_rgba(255,255,255,0.95)]"
          >
            {toolMode === 'HAMMER' ? (
              <Hammer className="h-4 w-4 text-[#DC2626]" />
            ) : (
              <Sparkles className="h-4 w-4 text-[#0099DB]" />
            )}
            <span className="whitespace-nowrap">
              {toolMode === 'HAMMER'
                ? 'Gummi-Hammer · Klick auf den Mii!'
                : 'Schwamm aktiv · Rubbel den Mii!'}
            </span>
            <button
              type="button"
              onClick={() => setToolMode('HAND')}
              className="inline-flex items-center gap-1 rounded-full border-2 border-[#006B4F] bg-gradient-to-b from-[#2AD3A1] via-[#00A57A] to-[#008863] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] hover:brightness-105 cursor-pointer"
            >
              Weglegen (ESC)
            </button>
          </div>
        )}

      {/* ==================== OPTIONAL PINNED WII STATUS CARD (HIDDEN BY DEFAULT) ==================== */}
      {dashboardPinned && (
        <div
          data-ui-interactive="true"
          data-ui-priority="true"
          onMouseEnter={() => {
            if (isOverlayMode) void setNativeClickThrough(false);
          }}
          onMouseLeave={() => {
            if (isOverlayMode && !contextMenu.open && !hoverOverBuddy) {
              void setNativeClickThrough(true);
            }
          }}
          className="wii-porcelain-scanlines fixed top-3.5 right-3.5 z-35 w-[278px] overflow-hidden rounded-[22px] border-[3px] border-[#7E9096] text-[#34444A] shadow-[0_14px_30px_rgba(24,44,52,0.22),inset_0_1.5px_0_rgba(255,255,255,0.95)]"
        >
          <div className="flex items-center justify-between gap-2 border-b-2 border-[#C4D2D7] bg-gradient-to-b from-white via-[#F1F6F8] to-[#DFEAEE] px-3.5 py-2">
            <div className="flex min-w-0 items-baseline gap-1.5">
              <span className="truncate text-sm font-bold text-[#2D3C42]">
                {profile.name || 'DeskMii'}
              </span>
              <span className="font-mono-tabular text-xs font-bold text-[#008C68]">
                Lv.{hud.progress.level}
              </span>
              <span className="font-mono-tabular text-xs font-bold text-[#D48009]">
                {hud.progress.coins} $
              </span>
              <span className="font-mono-tabular text-[11px] font-semibold text-[#60737A]">
                XP {xpPct}%
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDashboardPinned(false)}
              className="flex h-6 w-6 items-center justify-center rounded-[8px] border border-[#9EB0B6] bg-white text-[#53666D] hover:border-[#00A87D] cursor-pointer"
              title="Status ausblenden"
            >
              <PinOff className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 p-3.5">
            <NeedGauge
              label="Satt"
              value={hud.needs.hunger}
              status={getNeedStatusLabel(hud.needs.hunger, 'hunger')}
              darkMode={false}
            />
            <NeedGauge
              label="Sauber"
              value={hud.needs.hygiene}
              status={getNeedStatusLabel(hud.needs.hygiene, 'hygiene')}
              darkMode={false}
            />
            <NeedGauge
              label="Laune"
              value={hud.needs.happiness}
              status={getNeedStatusLabel(hud.needs.happiness, 'happiness')}
              darkMode={false}
            />
            <NeedGauge
              label="Wach"
              value={hud.needs.energy}
              status={
                hud.isSleeping
                  ? 'Schläft'
                  : getNeedStatusLabel(hud.needs.energy, 'energy')
              }
              darkMode={false}
            />
          </div>
        </div>
      )}

      {/* ==================== WII RADIAL SEMICIRCLE MENU ==================== */}
      {gameState === 'PLAYING' && contextMenu.open && (
        <MiiContextMenu
          anchorX={contextMenu.anchorX}
          feetY={contextMenu.feetY}
          headY={contextMenu.headY}
          profile={profile}
          hud={hud}
          toolMode={toolMode}
          bridgeConnected={bridgeState.connected}
          manualActivity={manualActivity}
          dashboardPinned={dashboardPinned}
          hasClimbableWindow={hasClimbableWindow}
          hasHideableWindow={hasHideableWindow}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onClose={() => setContextMenu((prev) => ({ ...prev, open: false }))}
          onFeed={handleFeed}
          onToggleSponge={handleToggleSponge}
          onToggleHammer={handleToggleHammer}
          onTriggerSlapstick={handleTriggerSlapstick}
          onShower={handleShower}
          onThrowBall={handleThrowBall}
          onToggleSleep={handleToggleSleep}
          onClimbWindow={() => canvasHandleRef.current?.climbWindow()}
          onDescendToTaskbar={() => canvasHandleRef.current?.descendToTaskbar()}
          onHideBehindWindow={() => canvasHandleRef.current?.hideBehindWindow()}
          onSelectManualActivity={(act) => setManualActivity(act)}
          onOpenOutfitShop={() => {
            setStudioInitialTab('outfit');
            setStudioOpen(true);
          }}
          onOpenCustomization={() => {
            setStudioInitialTab('head');
            setStudioOpen(true);
          }}
          onOpenBridge={() => setBridgeModalOpen(true)}
          onOpenIpadSwift={() => setIpadModalOpen(true)}
          onTogglePinDashboard={() => setDashboardPinned((p) => !p)}
          onPause={() => setGameState('PAUSED')}
        />
      )}

      {/* ==================== CLASSIC WII PAUSE MODAL ==================== */}
      {gameState === 'PAUSED' && (
        <div
          data-ui-interactive="true"
          data-ui-priority="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGameState('PLAYING');
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Spiel pausiert"
        >
          <div className="wii-scanlines w-full max-w-sm overflow-hidden rounded-[24px] border-[3px] border-[#7E9096] text-[#34444A] shadow-[0_24px_60px_rgba(24,44,52,0.34)]">
            <div className="border-b-[3px] border-[#82949A] bg-gradient-to-b from-white via-[#F1F6F8] to-[#DCE6E9] px-5 py-3.5">
              <h2 className="text-base font-bold text-[#2D3C42]">Pause</h2>
              <p className="mt-0.5 text-xs font-medium text-[#5A6D74]">
                {profile.name || 'Dein Mii'} wartet.
              </p>
            </div>

            <div className="space-y-3.5 p-4">
              <div className="flex items-center justify-between rounded-[14px] border-2 border-[#C2CFD4] bg-white px-3.5 py-2.5 text-xs font-bold text-[#46585F]">
                <span className="text-[#008C68]">Level {hud.progress.level}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#D48009]">{hud.progress.coins} $</span>
                <span aria-hidden="true">·</span>
                <span>Kombo: {hud.progress.bestBallCombo}</span>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setGameState('PLAYING')}
                  className="flex h-11 items-center justify-center gap-2 rounded-[12px] border-[3px] border-[#006B4F] bg-gradient-to-b from-[#2AD3A1] via-[#00A57A] to-[#008863] px-4 text-sm font-bold text-white shadow-[0_3px_0_rgba(0,90,66,0.25),inset_0_1.5px_0_rgba(255,255,255,0.5)] transition-all hover:brightness-105 active:translate-y-[1px] whitespace-nowrap shrink-0 cursor-pointer"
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
                  className="flex h-10 items-center justify-center gap-2 rounded-[12px] border-[2.5px] border-[#7E9096] bg-gradient-to-b from-white via-[#F1F5F7] to-[#DCE5E8] px-4 text-sm font-bold text-[#35454B] shadow-[0_2px_0_rgba(74,94,102,0.18)] transition-all hover:border-[#00A87D] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Paintbrush className="h-4 w-4 text-[#008C68]" />
                  Mii-Werkstatt öffnen
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setGameState('PLAYING');
                    setBridgeModalOpen(true);
                  }}
                  className="flex h-10 items-center justify-center gap-2 rounded-[12px] border-[2.5px] border-[#7E9096] bg-gradient-to-b from-white via-[#F1F5F7] to-[#DCE5E8] px-4 text-sm font-bold text-[#35454B] shadow-[0_2px_0_rgba(74,94,102,0.18)] transition-all hover:border-[#00A87D] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Monitor className="h-4 w-4 text-[#008C68]" />
                  Auf Windows-Desktop starten
                </button>

                <button
                  type="button"
                  onClick={handleResetGame}
                  className="flex h-10 items-center justify-center gap-2 rounded-[12px] border-[2.5px] border-[#D8A0A7] bg-gradient-to-b from-white to-[#FDECEE] px-4 text-sm font-bold text-[#C83745] shadow-[0_2px_0_rgba(160,60,72,0.14)] transition-all hover:border-[#D94B5A] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Bedürfnisse zurücksetzen
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== CLASSIC WII NEGLECTED MODAL ==================== */}
      {gameState === 'NEGLECTED' && (
        <div
          data-ui-interactive="true"
          data-ui-priority="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Mii ist abgehauen"
        >
          <div className="wii-scanlines w-full max-w-md overflow-hidden rounded-[24px] border-[3px] border-[#7E9096] text-center text-[#34444A] shadow-[0_24px_60px_rgba(24,44,52,0.34)]">
            <div className="border-b-[3px] border-[#82949A] bg-gradient-to-b from-white via-[#F1F6F8] to-[#DCE6E9] px-5 py-4">
              <h2 className="text-lg font-bold text-[#2D3C42]">
                {profile.name || 'Dein Mii'} hat keinen Bock mehr!
              </h2>
            </div>
            <div className="space-y-4 p-5">
              <div className="rounded-[16px] border-2 border-[#C2CFD4] bg-white p-4">
                <p className="text-sm leading-relaxed text-[#4F6269]">
                  Alle Werte waren auf Null, da ist er einfach abgehauen. Hol ihn zurück
                  und gönn ihm endlich was Vernünftiges.
                </p>
                <div className="mt-3 flex items-center justify-center gap-3 text-xs font-bold text-[#5C6F76]">
                  <span className="text-[#008C68]">Level {hud.progress.level}</span>
                  <span aria-hidden="true">·</span>
                  <span>Beste Ball-Kombo: {hud.progress.bestBallCombo}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetGame}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[12px] border-[3px] border-[#006B4F] bg-gradient-to-b from-[#2AD3A1] via-[#00A57A] to-[#008863] px-6 text-sm font-bold text-white shadow-[0_3px_0_rgba(0,90,66,0.25),inset_0_1.5px_0_rgba(255,255,255,0.5)] transition-all hover:brightness-105 active:translate-y-[1px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Zurückholen
              </button>
            </div>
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
            initialTab={studioInitialTab}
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
            rustHealth={rustHealth}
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

const NeedGauge: React.FC<NeedGaugeProps> = ({ label, value, status }) => {
  const rounded = Math.round(value);
  const fillGradient =
    rounded >= 65
      ? 'from-[#6CE04E] via-[#45C232] to-[#34A825]'
      : rounded >= 35
        ? 'from-[#FFD059] via-[#F4A622] to-[#DC8B12]'
        : 'from-[#FF7A7A] via-[#EE4B4B] to-[#D13333]';

  return (
    <div>
      <div className="flex items-baseline justify-between gap-1 text-[11px]">
        <span className="font-bold text-[#46585F]">{label}</span>
        <span className="truncate text-[#60737A]">
          <span className="font-mono-tabular font-bold text-[#2D3C42]">
            {rounded}
          </span>{' '}
          {status}
        </span>
      </div>
      <div className="mt-1 h-[8px] w-full overflow-hidden rounded-full border border-[#B3C3C9] bg-[#D8E2E6] shadow-[inset_0_1.5px_2px_rgba(32,52,60,0.2)]">
        <div
          className={`relative h-full rounded-full bg-gradient-to-b transition-[transform] duration-200 ${fillGradient}`}
          style={{
            width: '100%',
            transform: `scaleX(${Math.max(0.03, rounded / 100)})`,
            transformOrigin: 'left center',
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0.5 top-[0.5px] h-[2px] rounded-full bg-white/55"
          />
        </div>
      </div>
    </div>
  );
};
