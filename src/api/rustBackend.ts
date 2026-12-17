import {
  DesktopActivityKind,
  RealWindowsRect,
  SavedGameData,
  SlapstickGagId,
} from '../types';

export interface RustBackendHealth {
  status: string;
  engine: string;
  version: string;
  nativeWin32Bridge: boolean;
  hasSavedState: boolean;
  timestampUtc: string;
}

export interface DesktopBridgeRawPayload {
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
}

interface TauriGlobal {
  core?: {
    invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  };
}

declare global {
  interface Window {
    __TAURI__?: TauriGlobal;
  }
}

export function isTauriRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.__TAURI__?.core?.invoke === 'function'
  );
}

function invokeTauri<T>(
  cmd: string,
  args?: Record<string, unknown>
): Promise<T> {
  const fn = window.__TAURI__?.core?.invoke;
  if (!fn) {
    return Promise.reject(new Error('Tauri runtime unavailable'));
  }
  return fn<T>(cmd, args);
}

const DEFAULT_RUST_API_BASE = 'http://127.0.0.1:47821';

export function getRustApiBase(): string {
  const configured = import.meta.env.VITE_RUST_API_URL as string | undefined;
  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return DEFAULT_RUST_API_BASE;
}

export async function setNativeClickThrough(ignore: boolean): Promise<void> {
  if (isTauriRuntime()) {
    try {
      await invokeTauri<void>('set_click_through', { ignore });
    } catch {
      // Ignore transient window state errors
    }
    return;
  }
  window.deskMiiOverlay?.setClickThrough(ignore);
}

export async function checkRustBackendHealth(): Promise<RustBackendHealth | null> {
  if (isTauriRuntime()) {
    try {
      return await invokeTauri<RustBackendHealth>('get_backend_health');
    } catch {
      return null;
    }
  }
  return null;
}

export async function loadStateFromRustBackend(): Promise<SavedGameData | null> {
  if (!isTauriRuntime()) return null;
  try {
    const data = await invokeTauri<SavedGameData | null>('load_game_state');
    if (!data || !Array.isArray(data.slots) || data.slots.length === 0) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export async function saveStateToRustBackend(
  data: SavedGameData
): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    await invokeTauri('save_game_state', { data });
    return true;
  } catch {
    return false;
  }
}

export async function clearRustBackendState(): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    await invokeTauri('clear_game_state');
    return true;
  } catch {
    return false;
  }
}

export async function notifyRustSlapstick(gag: SlapstickGagId): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invokeTauri('record_slapstick', { gag });
  } catch {
    // Non-blocking
  }
}

export async function fetchNativeDesktopWindows(
  signal?: AbortSignal
): Promise<DesktopBridgeRawPayload | null> {
  if (isTauriRuntime()) {
    try {
      return await invokeTauri<DesktopBridgeRawPayload>('get_desktop_windows');
    } catch {
      return null;
    }
  }

  try {
    const res = await fetch(`${getRustApiBase()}/state`, { signal });
    if (!res.ok) return null;
    return (await res.json()) as DesktopBridgeRawPayload;
  } catch {
    return null;
  }
}
