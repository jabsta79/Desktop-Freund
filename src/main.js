import './index.css';
import { sfx } from './audio.js';
import {
  DEMO_OLD_DOWNLOADS,
  LINES,
  createSlot,
  fetchNativeCursor,
  fetchNativeWindows,
  isTauriRuntime,
  loadInitialSave,
  notifyRustSlapstick,
  openDownloadInExplorer,
  persistSave,
  pick,
  randomizeProfile,
  scanOldDownloads,
  setNativeClickThrough,
  trashDownloadItem,
} from './data.js';
import { createDeskMiiScene } from './scene.js';
import { createWiiOverlay } from './ui.js';

async function bootstrap() {
  const rootEl = document.getElementById('app');
  if (!rootEl) return;

  const isDesktopOverlay = isTauriRuntime() || new URLSearchParams(window.location.search).get('overlay') === '1';
  const save = await loadInitialSave();
  sfx.muted = save.muted;

  const getActiveSlot = () => save.slots.find((s) => s.profile.id === save.activeSlotId) || save.slots[0];

  let toolMode = 'hand';
  let manualActivity = 'none';
  let paused = false;
  let uiBlocking = false;
  let miiHovered = false;
  let sceneCtrl = null;

  // Downloads (>14 Tage) review queue
  let downloadQueue = [];
  let downloadIndex = 0;

  function syncClickThrough() {
    if (!isDesktopOverlay) return;
    setNativeClickThrough(!(uiBlocking || miiHovered));
  }

  function getSnapshot() {
    const slot = getActiveSlot();
    return {
      profile: slot.profile,
      needs: slot.needs,
      progress: slot.progress,
      isSleeping: slot.isSleeping,
      slots: save.slots,
      activeSlotId: save.activeSlotId,
      muted: save.muted,
      toolMode,
      manualActivity,
      paused,
    };
  }

  function applyCareDelta(delta, xpGain = 0, coinGain = 0, combo = 0) {
    const slot = getActiveSlot();
    for (const k of ['hunger', 'hygiene', 'happiness', 'energy']) {
      if (delta[k]) {
        slot.needs[k] = Math.max(0, Math.min(100, slot.needs[k] + delta[k]));
      }
    }
    slot.progress.xp += xpGain;
    slot.progress.coins += coinGain;
    slot.progress.careActions += 1;
    if (combo > slot.progress.bestBallCombo) slot.progress.bestBallCombo = combo;

    const needed = 80 + slot.progress.level * 40;
    if (slot.progress.xp >= needed) {
      slot.progress.xp -= needed;
      slot.progress.level += 1;
      slot.progress.coins += 25;
      sfx.levelUp();
      overlay.showSpeech(`Level ${slot.progress.level}! Allmächd, ich werd immer besser!`, 3.6);
    }

    sceneCtrl?.setNeeds(slot.needs);
    overlay.refreshIfOpen(getSnapshot());
    persistSave(save);
  }

  function advanceDownloadQueue(doneMessage) {
    if (downloadIndex < downloadQueue.length) {
      overlay.showDownloadPrompt(downloadQueue[downloadIndex], downloadIndex, downloadQueue.length);
    } else {
      downloadQueue = [];
      downloadIndex = 0;
      overlay.closeDownloadPrompt();
      if (doneMessage) overlay.showSpeech(doneMessage, 3.6);
    }
  }

  async function checkDownloads(manual = false) {
    let items = null;
    if (isTauriRuntime()) {
      items = await scanOldDownloads(14);
    } else if (manual) {
      // In Browser Preview, filter demo samples against keptDownloadPaths so every button works end-to-end
      items = DEMO_OLD_DOWNLOADS;
    } else {
      return;
    }

    const kept = new Set(save.keptDownloadPaths || []);
    const filtered = (items || []).filter((it) => !kept.has(it.path));
    if (!filtered.length) {
      if (manual) overlay.showSpeech(LINES.downloads.clean, 3.6);
      return;
    }

    downloadQueue = filtered;
    downloadIndex = 0;
    overlay.showSpeech(LINES.downloads.found, 4.0);
    overlay.showDownloadPrompt(downloadQueue[0], 0, downloadQueue.length);
  }

  const overlay = createWiiOverlay(rootEl, isDesktopOverlay, {
    getSnapshot,
    getAnchor: () => sceneCtrl?.getScreenAnchor() || { x: window.innerWidth / 2, feetY: window.innerHeight - 80, headY: window.innerHeight - 208 },
    onUiActiveChange(active) {
      uiBlocking = active;
      syncClickThrough();
    },
    onDemoWindowsChange(wins) {
      sceneCtrl?.setDesktopState(wins, null, 'none');
    },
    checkDownloads,
    async trashDownload(item) {
      if (!item.isDemo) {
        const res = await trashDownloadItem(item.path);
        if (!res.ok) {
          overlay.showSpeech('Konnte die Datei grad net verschieben — evtl. noch geöffnet?', 3.8);
          return;
        }
      }
      sfx.bubble();
      applyCareDelta({ happiness: 5 }, 10, 5);
      downloadQueue.splice(downloadIndex, 1);
      if (downloadQueue.length === 0) {
        advanceDownloadQueue(LINES.downloads.allDone);
      } else {
        if (downloadIndex >= downloadQueue.length) downloadIndex = 0;
        overlay.showSpeech(LINES.downloads.trashed, 3.0);
        advanceDownloadQueue();
      }
    },
    keepDownload(item) {
      if (!save.keptDownloadPaths.includes(item.path)) {
        save.keptDownloadPaths.push(item.path);
        persistSave(save);
      }
      downloadQueue.splice(downloadIndex, 1);
      if (downloadQueue.length === 0) {
        advanceDownloadQueue(LINES.downloads.allDone);
      } else {
        if (downloadIndex >= downloadQueue.length) downloadIndex = 0;
        overlay.showSpeech(LINES.downloads.kept, 2.8);
        advanceDownloadQueue();
      }
    },
    async revealDownload(item) {
      if (item.isDemo) {
        overlay.showSpeech('Im echten DeskMii.exe öffnet des direkt den Windows-Explorer!', 3.4);
        return;
      }
      const res = await openDownloadInExplorer(item.path);
      if (!res.ok) {
        overlay.showSpeech('Explorer konnte die Datei grad net anzeigen.', 3.2);
      }
    },
    dismissDownloads() {
      downloadQueue = [];
      downloadIndex = 0;
      overlay.closeDownloadPrompt();
    },
    feed(food) { sceneCtrl?.feed(food); },
    shower() { sceneCtrl?.shower(); },
    throwBall() { sceneCtrl?.throwBall(); },
    triggerSlapstick(gag) { sceneCtrl?.triggerSlapstick(gag); },
    climbWindow() { sceneCtrl?.climbNearestWindow(); },
    descend() { sceneCtrl?.descendToTaskbar(); },
    setToolMode(mode) {
      toolMode = mode;
      sceneCtrl?.setToolMode(mode);
    },
    setManualActivity(act) {
      manualActivity = act;
      sceneCtrl?.setManualActivity(act);
    },
    toggleSleep() {
      const slot = getActiveSlot();
      slot.isSleeping = !slot.isSleeping;
      sceneCtrl?.setSleeping(slot.isSleeping);
      persistSave(save);
    },
    toggleMute() {
      save.muted = !save.muted;
      sfx.muted = save.muted;
      persistSave(save);
    },
    togglePause() {
      paused = !paused;
      sceneCtrl?.setPaused(paused);
    },
    saveProfile(updated) {
      const slot = getActiveSlot();
      slot.profile = updated;
      sceneCtrl?.setProfile(updated);
      persistSave(save);
      overlay.showSpeech('Schick! Mein neuer Look gefällt mir, gell!', 3.0);
    },
    switchSlot(id) {
      save.activeSlotId = id;
      const slot = getActiveSlot();
      sceneCtrl?.setProfile(slot.profile);
      sceneCtrl?.setNeeds(slot.needs);
      sceneCtrl?.setSleeping(slot.isSleeping);
      persistSave(save);
    },
    createNewSlot() {
      const fresh = createSlot(`Mii ${save.slots.length + 1}`);
      fresh.profile = randomizeProfile(fresh.profile);
      save.slots.push(fresh);
      save.activeSlotId = fresh.profile.id;
      sceneCtrl?.setProfile(fresh.profile);
      sceneCtrl?.setNeeds(fresh.needs);
      persistSave(save);
    },
    deleteSlot(id) {
      if (save.slots.length <= 1) return;
      save.slots = save.slots.filter((s) => s.profile.id !== id);
      if (save.activeSlotId === id) save.activeSlotId = save.slots[0].profile.id;
      const slot = getActiveSlot();
      sceneCtrl?.setProfile(slot.profile);
      sceneCtrl?.setNeeds(slot.needs);
      persistSave(save);
    },
  });

  // Mount Three.js 3D Desktop Scene
  const sceneMount = document.createElement('div');
  sceneMount.className = 'fixed inset-0 z-10';
  rootEl.prepend(sceneMount);

  const activeSlot = getActiveSlot();
  sceneCtrl = createDeskMiiScene(
    sceneMount,
    activeSlot.profile,
    {
      onHoverChange(hovered) {
        miiHovered = hovered;
        syncClickThrough();
      },
      onOpenMenu(anchor) {
        overlay.openMenu(anchor, getSnapshot());
      },
      onAnchorUpdate(anchor) {
        overlay.updateAnchor(anchor);
      },
      onSpeak(text, sec) {
        overlay.showSpeech(text, sec);
      },
      onCareDelta: applyCareDelta,
      onDecayNeeds(h, hy, ha, en) {
        const slot = getActiveSlot();
        slot.needs.hunger = Math.max(0, Math.min(100, slot.needs.hunger - h));
        slot.needs.hygiene = Math.max(0, Math.min(100, slot.needs.hygiene - hy));
        slot.needs.happiness = Math.max(0, Math.min(100, slot.needs.happiness - ha));
        slot.needs.energy = Math.max(0, Math.min(100, slot.needs.energy - en));
        sceneCtrl?.setNeeds(slot.needs);
        overlay.refreshIfOpen(getSnapshot());
      },
      async onSlapstickHit(gag) {
        applyCareDelta({ happiness: -6, energy: -4 }, 4, 2);
        const res = await notifyRustSlapstick(gag);
        overlay.showSpeech(res?.reactionLine || LINES.slapstick[gag] || 'Allmächd!', 3.2);
      },
    },
    { isDesktopOverlay }
  );

  if (sceneCtrl) {
    sceneCtrl.setNeeds(activeSlot.needs);
    if (activeSlot.isSleeping) sceneCtrl.setSleeping(true);
  }

  setTimeout(() => overlay.showSpeech(pick(LINES.idle), 4.0), 700);

  // Native Windows Win32 cursor, window/taskbar & Downloads-folder integration inside DeskMii.exe
  if (isTauriRuntime()) {
    syncClickThrough();

    // Fast 50ms global cursor poll so clicking the Mii works IMMEDIATELY even when click-through is ON!
    const pollCursor = async () => {
      const pt = await fetchNativeCursor();
      if (pt && sceneCtrl) {
        sceneCtrl.updateNativeCursor(pt.x, pt.y);
      }
      setTimeout(pollCursor, 50);
    };
    pollCursor();

    // Desktop windows + Windows Taskbar height poll
    let lastSig = '';
    const pollWindows = async () => {
      const data = await fetchNativeWindows();
      if (data) {
        if (data.cursor && sceneCtrl) {
          sceneCtrl.updateNativeCursor(data.cursor.x, data.cursor.y);
        }
        const sig = `${data.activity}|${data.taskbarTop}|${(data.windows || []).map((w) => `${w.id}:${w.x},${w.y},${w.width}`).join(';')}`;
        if (sig !== lastSig) {
          lastSig = sig;
          sceneCtrl?.setDesktopState(data.windows || [], data.taskbarTop ?? null, data.activity || 'none');
        }
      }
      setTimeout(pollWindows, 240);
    };
    pollWindows();

    // Automatic Windows Downloads-folder scan (> 14 days old) shortly after launch & every 30 min
    setTimeout(() => checkDownloads(false), 6000);
    setInterval(() => checkDownloads(false), 30 * 60 * 1000);

    // Handle Windows System Tray right-click actions ("Mii-Menü öffnen" / "Downloads prüfen")
    const listen = window.__TAURI__?.event?.listen;
    if (typeof listen === 'function') {
      listen('tray-action', (evt) => {
        if (evt?.payload === 'open_menu') {
          overlay.openMenu(sceneCtrl?.getScreenAnchor(), getSnapshot());
        } else if (evt?.payload === 'check_downloads') {
          checkDownloads(true);
        }
      }).catch(() => {});
    }
  }

  setInterval(() => persistSave(save), 15000);
}

bootstrap();
