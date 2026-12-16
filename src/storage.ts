import { createDefaultProfile, INITIAL_NEEDS } from './constants';
import {
  BuddyProgress,
  MiiProfile,
  SavedGameData,
  SavedMiiSlot,
} from './types';

const STORAGE_KEY_V2 = 'deskmii_save_v2';
const STORAGE_KEY_V1 = 'deskmii_save_v1';

export function createFreshSlot(
  id = `mii-${Date.now()}`,
  presetIndex = 0
): SavedMiiSlot {
  const now = Date.now();
  const progress: BuddyProgress = {
    level: 1,
    xp: 0,
    coins: 5,
    careActions: 0,
    bestBallCombo: 0,
    createdAt: now,
  };
  return {
    profile: createDefaultProfile(id, presetIndex),
    needs: { ...INITIAL_NEEDS },
    progress,
    isSleeping: false,
  };
}

export function createFreshSave(): SavedGameData {
  const firstSlot = createFreshSlot('mii-1', 0);
  return {
    slots: [firstSlot],
    activeSlotId: firstSlot.profile.id,
    savedOutfits: [],
    viewMode: 'DESKTOP',
    muted: true,
    windowsBridgeEnabled: true,
    lastSavedAt: Date.now(),
  };
}

export interface LoadedSaveResult {
  data: SavedGameData;
  returningAfterMinutes: number;
  hadExistingSave: boolean;
}

function hydrateProfile(raw: Partial<MiiProfile> | undefined, fallbackId: string): MiiProfile {
  const base = createDefaultProfile(fallbackId, 0);
  const hasCustomPhoto =
    raw?.facePresetId === 'custom' && Boolean(raw?.customFaceDataUrl);
  const resolvedFaceMode =
    raw?.faceMode === 'mii' || raw?.faceMode === 'photo'
      ? raw.faceMode
      : hasCustomPhoto
        ? 'photo'
        : 'mii';
  const resolvedHairStyle =
    raw?.faceMode === undefined &&
    resolvedFaceMode === 'mii' &&
    (!raw?.hairStyle || raw.hairStyle === 'none')
      ? base.hairStyle
      : (raw?.hairStyle ?? base.hairStyle);

  return {
    ...base,
    ...(raw ?? {}),
    id: raw?.id || fallbackId,
    faceMode: resolvedFaceMode,
    hairStyle: resolvedHairStyle,
    miiFace: {
      ...base.miiFace,
      ...(raw?.miiFace ?? {}),
    },
    crop: {
      ...base.crop,
      ...(raw?.crop ?? {}),
    },
    bodyHeight: clampNum(raw?.bodyHeight ?? base.bodyHeight, 0.85, 1.2),
    bodyWidth: clampNum(raw?.bodyWidth ?? base.bodyWidth, 0.82, 1.22),
    topStyle: raw?.topStyle ?? base.topStyle,
    pantsStyle: raw?.pantsStyle ?? base.pantsStyle,
  };
}

export function loadGameData(): LoadedSaveResult {
  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY_V2);
    const rawV1 = !rawV2 ? window.localStorage.getItem(STORAGE_KEY_V1) : null;
    if (!rawV2 && !rawV1) {
      return {
        data: createFreshSave(),
        returningAfterMinutes: 0,
        hadExistingSave: false,
      };
    }

    const now = Date.now();

    // Migrate v1 single-buddy save smoothly into v2 multi-slot format
    if (rawV1 && !rawV2) {
      const old = JSON.parse(rawV1) as {
        profile?: Partial<MiiProfile>;
        needs?: Partial<SavedMiiSlot['needs']>;
        progress?: Partial<BuddyProgress>;
        isSleeping?: boolean;
        viewMode?: 'DESKTOP' | 'WIDGET';
        muted?: boolean;
        lastSavedAt?: number;
      };
      const slot = createFreshSlot('mii-1', 0);
      slot.profile = hydrateProfile(old.profile, 'mii-1');
      slot.needs = {
        hunger: clampNeed(old.needs?.hunger ?? INITIAL_NEEDS.hunger),
        hygiene: clampNeed(old.needs?.hygiene ?? INITIAL_NEEDS.hygiene),
        happiness: clampNeed(old.needs?.happiness ?? INITIAL_NEEDS.happiness),
        energy: clampNeed(old.needs?.energy ?? INITIAL_NEEDS.energy),
      };
      slot.progress = {
        ...slot.progress,
        ...(old.progress ?? {}),
      };
      slot.isSleeping = Boolean(old.isSleeping);
      const elapsedMinutes = Math.max(
        0,
        (now - (old.lastSavedAt ?? now)) / 60000
      );
      applyOfflineDecay(slot, elapsedMinutes);
      return {
        data: {
          slots: [slot],
          activeSlotId: slot.profile.id,
          savedOutfits: [],
          viewMode: old.viewMode === 'WIDGET' ? 'WIDGET' : 'DESKTOP',
          muted: Boolean(old.muted),
          windowsBridgeEnabled: false,
          lastSavedAt: now,
        },
        returningAfterMinutes: Math.floor(elapsedMinutes),
        hadExistingSave: true,
      };
    }

    const parsed = JSON.parse(rawV2!) as Partial<SavedGameData>;
    const lastSavedAt = typeof parsed.lastSavedAt === 'number' ? parsed.lastSavedAt : now;
    const elapsedMinutes = Math.max(0, (now - lastSavedAt) / 60000);

    const rawSlots = Array.isArray(parsed.slots) && parsed.slots.length > 0
      ? parsed.slots
      : [createFreshSlot('mii-1', 0)];

    const slots: SavedMiiSlot[] = rawSlots.map((s, idx) => {
      const base = createFreshSlot(`mii-${idx + 1}`, idx);
      const hydrated: SavedMiiSlot = {
        profile: hydrateProfile(s.profile, `mii-${idx + 1}`),
        needs: {
          hunger: clampNeed(s.needs?.hunger ?? base.needs.hunger),
          hygiene: clampNeed(s.needs?.hygiene ?? base.needs.hygiene),
          happiness: clampNeed(s.needs?.happiness ?? base.needs.happiness),
          energy: clampNeed(s.needs?.energy ?? base.needs.energy),
        },
        progress: {
          ...base.progress,
          ...(s.progress ?? {}),
        },
        isSleeping: Boolean(s.isSleeping),
      };
      applyOfflineDecay(hydrated, elapsedMinutes);
      return hydrated;
    });

    const activeExists = slots.some((s) => s.profile.id === parsed.activeSlotId);
    const activeSlotId = activeExists ? parsed.activeSlotId! : slots[0].profile.id;

    return {
      data: {
        slots,
        activeSlotId,
        savedOutfits: Array.isArray(parsed.savedOutfits) ? parsed.savedOutfits : [],
        viewMode: parsed.viewMode === 'WIDGET' ? 'WIDGET' : 'DESKTOP',
        muted: Boolean(parsed.muted),
        windowsBridgeEnabled: Boolean(parsed.windowsBridgeEnabled),
        lastSavedAt: now,
      },
      returningAfterMinutes: Math.floor(elapsedMinutes),
      hadExistingSave: true,
    };
  } catch {
    return {
      data: createFreshSave(),
      returningAfterMinutes: 0,
      hadExistingSave: false,
    };
  }
}

function applyOfflineDecay(slot: SavedMiiSlot, elapsedMinutes: number): void {
  const cappedMinutes = Math.min(elapsedMinutes, 360);
  if (cappedMinutes < 2) return;

  if (slot.isSleeping) {
    slot.needs.energy = clampNeed(slot.needs.energy + cappedMinutes * 0.65);
    slot.needs.hunger = clampNeed(slot.needs.hunger - cappedMinutes * 0.14);
    slot.needs.hygiene = clampNeed(slot.needs.hygiene - cappedMinutes * 0.08);
    slot.needs.happiness = clampNeed(slot.needs.happiness - cappedMinutes * 0.06);
  } else {
    slot.needs.hunger = clampNeed(slot.needs.hunger - cappedMinutes * 0.22);
    slot.needs.hygiene = clampNeed(slot.needs.hygiene - cappedMinutes * 0.15);
    slot.needs.happiness = clampNeed(slot.needs.happiness - cappedMinutes * 0.18);
    slot.needs.energy = clampNeed(slot.needs.energy - cappedMinutes * 0.16);
  }
  slot.needs.hunger = Math.max(14, slot.needs.hunger);
  slot.needs.hygiene = Math.max(16, slot.needs.hygiene);
  slot.needs.happiness = Math.max(16, slot.needs.happiness);
  slot.needs.energy = Math.max(15, slot.needs.energy);
  if (slot.needs.energy >= 96) {
    slot.isSleeping = false;
  }
}

export function saveGameData(data: SavedGameData): boolean {
  try {
    const payload: SavedGameData = {
      ...data,
      lastSavedAt: Date.now(),
    };
    window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearGameData(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY_V2);
    window.localStorage.removeItem(STORAGE_KEY_V1);
  } catch {
    // noop
  }
}

function clampNeed(val: number): number {
  if (!Number.isFinite(val)) return 80;
  return Math.max(0, Math.min(100, val));
}

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return (min + max) / 2;
  return Math.max(min, Math.min(max, val));
}
