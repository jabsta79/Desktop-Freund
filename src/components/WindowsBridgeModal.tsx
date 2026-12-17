import React, { useState } from 'react';
import { Check, Copy, Cpu, Monitor, PlugZap, Terminal, X } from 'lucide-react';
import { RustBackendHealth } from '../api/rustBackend';
import { ExternalWindowsState } from '../types';

interface WindowsBridgeModalProps {
  enabled: boolean;
  bridgeState: ExternalWindowsState;
  rustHealth?: RustBackendHealth | null;
  darkMode?: boolean;
  onToggleEnabled: (next: boolean) => void;
  onClose: () => void;
}

function downloadWindowsTextFile(filename: string, content: string): void {
  const crlfContent = content.replace(/\r?\n/g, '\r\n');
  const blob = new Blob([crlfContent], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function toWrappedBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(binary);
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += 76) {
    lines.push(b64.slice(i, i + 76));
  }
  return lines.join('\r\n');
}

// Pure Win32 PowerShell streamer: writes 1 compact JSON line every 120ms to stdout.
// Zero HttpListener, zero Admin rights required, zero Windows Firewall prompts!
const POWERSHELL_WATCHER_STREAM_SCRIPT = `$OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

[StructLayout(LayoutKind.Sequential)]
public struct DESKMII_RECT {
  public int Left;
  public int Top;
  public int Right;
  public int Bottom;
}

[StructLayout(LayoutKind.Sequential)]
public struct DESKMII_POINT {
  public int X;
  public int Y;
}

public class DeskMiiWinInfo {
  public string Id;
  public string Title;
  public string Process;
  public int X;
  public int Y;
  public int Width;
  public int Height;
  public int ZIndex;
  public bool IsMaximized;
}

public class DeskMiiWin32 {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr dpiContext);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int nIndex);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out DESKMII_POINT lpPoint);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr hWnd);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out DESKMII_RECT lpRect);
  [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int vKey);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr hwnd, int dwAttribute, out DESKMII_RECT pvAttribute, int cbAttribute);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr hwnd, int dwAttribute, out int pvAttribute, int cbAttribute);

  private static DateTime _lastTypingUtc = DateTime.MinValue;
  private static readonly int[] _typingKeys = new int[] {
    0x08, 0x09, 0x0D, 0x20,
    0x30, 0x31, 0x32, 0x33, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39,
    0x41, 0x42, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49, 0x4A, 0x4B, 0x4C, 0x4D,
    0x4E, 0x4F, 0x50, 0x51, 0x52, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5A,
    0x60, 0x61, 0x62, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6A, 0x6B, 0x6D, 0x6E, 0x6F,
    0xBA, 0xBB, 0xBC, 0xBD, 0xBE, 0xBF, 0xC0, 0xDB, 0xDC, 0xDD, 0xDE, 0xE2
  };

  public static bool CheckIsActivelyTyping() {
    for (int i = 0; i < _typingKeys.Length; i++) {
      if ((GetAsyncKeyState(_typingKeys[i]) & 0x8001) != 0) {
        _lastTypingUtc = DateTime.UtcNow;
      }
    }
    return (DateTime.UtcNow - _lastTypingUtc).TotalMilliseconds < 4000.0;
  }

  public static void EnablePerMonitorDpi() {
    try {
      // DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2 = -4
      if (SetProcessDpiAwarenessContext(new IntPtr(-4))) return;
    } catch {}
    try { SetProcessDPIAware(); } catch {}
  }

  public static bool TryGetAccurateRect(IntPtr hWnd, out DESKMII_RECT rect) {
    if (DwmGetWindowAttribute(hWnd, 9, out rect, Marshal.SizeOf(typeof(DESKMII_RECT))) == 0) {
      return true;
    }
    return GetWindowRect(hWnd, out rect);
  }

  public static bool IsCloaked(IntPtr hWnd) {
    int cloaked = 0;
    if (DwmGetWindowAttribute(hWnd, 14, out cloaked, Marshal.SizeOf(typeof(int))) == 0) {
      return cloaked != 0;
    }
    return false;
  }

  public static List<DeskMiiWinInfo> GetVisibleWindows(int maxCount) {
    var result = new List<DeskMiiWinInfo>();
    int zOrder = 100;
    EnumWindows((hWnd, lParam) => {
      if (result.Count >= maxCount) return false;
      if (!IsWindowVisible(hWnd) || IsIconic(hWnd) || IsCloaked(hWnd)) return true;

      var titleSb = new StringBuilder(256);
      GetWindowText(hWnd, titleSb, titleSb.Capacity);
      string title = titleSb.ToString().Trim();
      if (string.IsNullOrEmpty(title)) return true;

      var classSb = new StringBuilder(128);
      GetClassName(hWnd, classSb, classSb.Capacity);
      string cls = classSb.ToString();
      if (cls == "Progman" || cls == "WorkerW" || cls == "Shell_TrayWnd" || cls == "Windows.UI.Core.CoreWindow") return true;

      uint pid = 0;
      GetWindowThreadProcessId(hWnd, out pid);
      string procName = "";
      try { procName = System.Diagnostics.Process.GetProcessById((int)pid).ProcessName; } catch {}
      string procLow = procName.ToLowerInvariant();
      if (procLow == "electron" || procLow == "textinputhost" || procLow == "applicationframehost") return true;

      DESKMII_RECT r;
      if (!TryGetAccurateRect(hWnd, out r)) return true;
      int w = r.Right - r.Left;
      int h = r.Bottom - r.Top;
      if (w < 160 || h < 110) return true;

      result.Add(new DeskMiiWinInfo {
        Id = "win-" + hWnd.ToInt64().ToString(),
        Title = title,
        Process = procName,
        X = r.Left,
        Y = r.Top,
        Width = w,
        Height = h,
        ZIndex = zOrder--,
        IsMaximized = IsZoomed(hWnd)
      });
      return true;
    }, IntPtr.Zero);
    return result;
  }
}
"@

[DeskMiiWin32]::EnablePerMonitorDpi()

while ($true) {
  try {
    $screenW = [DeskMiiWin32]::GetSystemMetrics(0)
    $screenH = [DeskMiiWin32]::GetSystemMetrics(1)

    $pt = New-Object DESKMII_POINT
    $cursorObj = $null
    if ([DeskMiiWin32]::GetCursorPos([ref]$pt)) {
      $cursorObj = @{ x = $pt.X; y = $pt.Y }
    }

    $taskbarTop = $null
    $tbHwnd = [DeskMiiWin32]::FindWindow("Shell_TrayWnd", $null)
    if ($tbHwnd -ne [IntPtr]::Zero) {
      $tbRect = New-Object DESKMII_RECT
      if ([DeskMiiWin32]::GetWindowRect($tbHwnd, [ref]$tbRect)) {
        if ($tbRect.Top -gt 100 -and $tbRect.Top -lt $screenH) {
          $taskbarTop = $tbRect.Top
        }
      }
    }

    $hwnd = [DeskMiiWin32]::GetForegroundWindow()
    $sb = New-Object System.Text.StringBuilder 512
    [void][DeskMiiWin32]::GetWindowText($hwnd, $sb, $sb.Capacity)
    $title = $sb.ToString()

    $pidOut = 0
    [void][DeskMiiWin32]::GetWindowThreadProcessId($hwnd, [ref]$pidOut)
    $procName = ""
    try { $procName = (Get-Process -Id $pidOut -ErrorAction Stop).ProcessName } catch {}

    $allWins = [DeskMiiWin32]::GetVisibleWindows(12)
    $winsPayload = @()
    foreach ($w in $allWins) {
      $winsPayload += @{
        id = $w.Id
        title = $w.Title
        process = $w.Process
        x = $w.X
        y = $w.Y
        width = $w.Width
        height = $w.Height
        zIndex = $w.ZIndex
        isMaximized = $w.IsMaximized
      }
    }

    $low = ($title + " " + $procName).ToLower()
    $activity = "none"
    if ($low -match "youtube|netflix|twitch|vlc|media player|prime video|disney") { $activity = "video" }
    elseif ($low -match "spotify|itunes|music|soundcloud|deezer|foobar") { $activity = "music" }
    elseif ($low -match "outlook|thunderbird|mail|gmail|postfach|teams|discord|whatsapp") { $activity = "mail" }
    elseif ($low -match "word|winword|notepad|code|docs|notion|obsidian|libreoffice|pdf|acrobat") { $activity = "doc" }

    $isTyping = [DeskMiiWin32]::CheckIsActivelyTyping()

    $payload = @{
      title = $title
      process = $procName
      activity = $activity
      isTyping = $isTyping
      screenWidth = $screenW
      screenHeight = $screenH
      taskbarTop = $taskbarTop
      cursor = $cursorObj
      windows = $winsPayload
    } | ConvertTo-Json -Compress -Depth 5

    [Console]::WriteLine($payload)
  } catch {}
  Start-Sleep -Milliseconds 120
}
`;

function buildOverlayUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    u.searchParams.set('overlay', '1');
    return u.toString();
  } catch {
    const sep = rawUrl.includes('?') ? '&' : '?';
    return `${rawUrl}${sep}overlay=1`;
  }
}

function buildElectronOverlayScript(appUrl: string): string {
  const overlayUrl = buildOverlayUrl(appUrl);
  const safeUrlJson = JSON.stringify(overlayUrl);

  return `// DeskMii Echtes Windows-Desktop-Overlay (Electron)
// - 100% transparent, rahmenlos & klickdurchlaessig
// - Eingebauter lokaler HTTP-Server (127.0.0.1:47821) + Win32 Watcher ohne Adminrechte
// - System-Tray-Symbol + automatisches Login-Fenster falls URL Google-Anmeldung braucht

const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawn } = require('child_process');
const { app, BrowserWindow, ipcMain, Menu, nativeImage, screen, Tray } = require('electron');

// Alles im DeskMii-Ordner auf dem Desktop speichern (kein AppData-Zugriff noetig)
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
app.setPath('userData', dataDir);

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

const APP_URL = ${safeUrlJson};
const TARGET_HOST = (() => {
  try { return new URL(APP_URL).host; } catch { return ''; }
})();

const preloadPath = path.join(__dirname, 'preload.js');
fs.writeFileSync(
  preloadPath,
  "const { contextBridge, ipcRenderer } = require('electron');\\n" +
    "contextBridge.exposeInMainWorld('deskMiiOverlay', {\\n" +
    "  setClickThrough: (ignore) => ipcRenderer.send('deskmii-clickthrough', Boolean(ignore)),\\n" +
    "});\\n",
  'utf8'
);

let latestRawState = {
  title: '',
  process: '',
  activity: 'none',
  windows: [],
};

let watcherProc = null;
let httpServer = null;
let overlayWin = null;
let loginWin = null;
let tray = null;

function physRectToOverlayDip(r, display) {
  try {
    if (typeof screen.screenToDipRect === 'function') {
      const d = screen.screenToDipRect(overlayWin || null, {
        x: Math.round(r.x),
        y: Math.round(r.y),
        width: Math.max(1, Math.round(r.width)),
        height: Math.max(1, Math.round(r.height)),
      });
      return {
        x: Math.round(d.x - display.bounds.x),
        y: Math.round(d.y - display.bounds.y),
        width: Math.round(d.width),
        height: Math.round(d.height),
      };
    }
  } catch {}
  const sf = display.scaleFactor || 1;
  return {
    x: Math.round(r.x / sf - display.bounds.x),
    y: Math.round(r.y / sf - display.bounds.y),
    width: Math.round(r.width / sf),
    height: Math.round(r.height / sf),
  };
}

function buildScaledStateJson() {
  const display = screen.getPrimaryDisplay();
  const bounds = display.bounds;
  const work = display.workArea;

  // Exakte Taskleisten-Oberkante direkt von Windows/Electron in DIP-Pixeln (unabhaengig von 100%/125%/150%/200% Skalierung!)
  const workBottom = work.y + work.height - bounds.y;
  const taskbarTop = workBottom > 140 && workBottom < bounds.height
    ? Math.round(workBottom)
    : Math.max(200, bounds.height - 1);

  let cursor = null;
  try {
    const pt = screen.getCursorScreenPoint();
    cursor = {
      x: Math.round(pt.x - bounds.x),
      y: Math.round(pt.y - bounds.y),
    };
  } catch {}

  const rawWins = Array.isArray(latestRawState.windows)
    ? latestRawState.windows
    : latestRawState.windows
      ? [latestRawState.windows]
      : [];

  const dipWindows = [];
  for (const w of rawWins) {
    if (!w || typeof w.x !== 'number' || typeof w.y !== 'number') continue;
    const dip = physRectToOverlayDip(w, display);
    // Fenster ignorieren, die komplett auf einem anderen Monitor liegen
    if (
      dip.x + dip.width <= 12 ||
      dip.x >= bounds.width - 12 ||
      dip.y + dip.height <= 12 ||
      dip.y >= bounds.height - 12
    ) {
      continue;
    }

    const coversWorkArea =
      dip.width >= work.width - 36 && dip.height >= work.height - 36;
    const coversFullWidthAtTop =
      dip.y <= 10 && dip.width >= bounds.width - 40;
    const isFullscreen =
      Boolean(w.isMaximized) || coversWorkArea || coversFullWidthAtTop;

    dipWindows.push({
      id: w.id,
      title: w.title || '',
      process: w.process || '',
      x: dip.x,
      y: dip.y,
      width: dip.width,
      height: dip.height,
      zIndex: w.zIndex,
      isFullscreen,
    });
  }

  return JSON.stringify({
    coordsAreDip: true,
    title: latestRawState.title || '',
    process: latestRawState.process || '',
    activity: latestRawState.activity || 'none',
    isTyping: Boolean(latestRawState.isTyping),
    screenWidth: bounds.width,
    screenHeight: bounds.height,
    taskbarTop,
    cursor,
    windows: dipWindows,
  });
}

function startWin32Watcher() {
  const watcherScript = path.join(__dirname, 'watcher.ps1');
  if (!fs.existsSync(watcherScript)) {
    console.log('[DeskMii] Hinweis: watcher.ps1 nicht gefunden, starte ohne Fenster-Erkennung.');
    return;
  }

  watcherProc = spawn(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', watcherScript],
    { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }
  );

  let buf = '';
  watcherProc.stdout.on('data', (chunk) => {
    buf += chunk.toString('utf8');
    let idx;
    while ((idx = buf.indexOf('\\n')) !== -1) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (line.startsWith('{') && line.endsWith('}')) {
        try {
          latestRawState = JSON.parse(line);
        } catch {}
      }
    }
  });

  watcherProc.on('error', (err) => {
    console.error('[DeskMii] Watcher Fehler:', err.message);
  });
}

function startLocalBridgeServer() {
  httpServer = http.createServer((_req, res) => {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
    });
    res.end(buildScaledStateJson());
  });

  httpServer.on('error', (err) => {
    console.log('[DeskMii] Lokaler Port 47821 bereits belegt oder Fehler:', err.message);
  });

  httpServer.listen(47821, '127.0.0.1', () => {
    console.log('[DeskMii] Lokale Windows-Bruecke aktiv auf http://127.0.0.1:47821/state');
  });
}

function openLoginWindow(authUrl) {
  if (loginWin && !loginWin.isDestroyed()) {
    loginWin.focus();
    return;
  }
  console.log('[DeskMii] Anmeldung erforderlich - oeffne Anmeldefenster...');
  if (overlayWin && !overlayWin.isDestroyed()) {
    overlayWin.hide();
  }

  loginWin = new BrowserWindow({
    width: 520,
    height: 680,
    title: 'DeskMii — Einmalig anmelden',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      partition: 'persist:deskmii',
    },
  });

  loginWin.loadURL(authUrl || APP_URL);

  const checkDone = (url) => {
    try {
      const u = new URL(url);
      if (TARGET_HOST && u.host === TARGET_HOST) {
        if (loginWin && !loginWin.isDestroyed()) loginWin.close();
        if (overlayWin && !overlayWin.isDestroyed()) {
          overlayWin.loadURL(APP_URL);
          overlayWin.showInactive();
        }
      }
    } catch {}
  };

  loginWin.webContents.on('did-navigate', (_e, url) => checkDone(url));
  loginWin.webContents.on('did-redirect-navigation', (_e, url) => checkDone(url));
  loginWin.on('closed', () => {
    loginWin = null;
  });
}

function createTray() {
  // Tiny 16x16 blue DeskMii PNG icon
  const iconDataUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAWUlEQVR4nGNgGAUjA/z//z8dSDMC8f8GBgYGRqAGBiBmgfL//2dgYGhAEmcEYiYkNSBDmIAYl4b/yP6E0YzE2ECWBiR7mIg1gBGbBoY/yAEH3wC84Y7q5lEAAF0hI+810e+eAAAAAElFTkSuQmCC';
  const img = nativeImage.createFromDataURL(iconDataUrl);
  tray = new Tray(img);
  tray.setToolTip('DeskMii — Rechtsklick auf deinen Mii fuer das Menue');

  const menu = Menu.buildFromTemplate([
    { label: 'DeskMii aktiv auf deinem Desktop', enabled: false },
    { type: 'separator' },
    {
      label: 'Neu laden',
      click: () => {
        if (overlayWin && !overlayWin.isDestroyed()) {
          overlayWin.loadURL(APP_URL);
          overlayWin.showInactive();
        }
      },
    },
    {
      label: 'Anmeldung oeffnen (falls Mii unsichtbar)',
      click: () => openLoginWindow(APP_URL),
    },
    { type: 'separator' },
    { label: 'DeskMii beenden', click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
}

app.whenReady().then(() => {
  startWin32Watcher();
  startLocalBridgeServer();
  createTray();

  const display = screen.getPrimaryDisplay();
  const { x, y, width, height } = display.bounds;

  // Wichtig unter Windows: KEIN backgroundColor bei transparent:true und 1px kleiner als Fullscreen,
  // damit Windows DWM niemals in den undurchsichtigen Vollbildmodus schaltet!
  overlayWin = new BrowserWindow({
    x,
    y,
    width,
    height: Math.max(400, height - 1),
    transparent: true,
    frame: false,
    thickFrame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    hasShadow: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      partition: 'persist:deskmii',
      preload: preloadPath,
    },
  });

  overlayWin.setIgnoreMouseEvents(true, { forward: true });
  overlayWin.setAlwaysOnTop(true, 'floating');

  // Bei Aenderung von Windows-Skalierung, Aufloesung oder Taskleiste Overlay sofort anpassen
  screen.on('display-metrics-changed', () => {
    if (!overlayWin || overlayWin.isDestroyed()) return;
    const d = screen.getPrimaryDisplay().bounds;
    overlayWin.setBounds({
      x: d.x,
      y: d.y,
      width: d.width,
      height: Math.max(400, d.height - 1),
    });
  });

  ipcMain.on('deskmii-clickthrough', (_event, ignore) => {
    if (overlayWin && !overlayWin.isDestroyed()) {
      overlayWin.setIgnoreMouseEvents(Boolean(ignore), { forward: true });
    }
  });

  const handleAuthRedirect = (url) => {
    try {
      const host = new URL(url).host;
      if (
        host.includes('accounts.google.') ||
        host.includes('accounts.youtube.') ||
        (TARGET_HOST && host !== TARGET_HOST && !host.includes('localhost') && !host.includes('127.0.0.1'))
      ) {
        openLoginWindow(url);
      }
    } catch {}
  };

  overlayWin.webContents.on('did-navigate', (_e, url) => handleAuthRedirect(url));
  overlayWin.webContents.on('did-redirect-navigation', (_e, url) => handleAuthRedirect(url));
  overlayWin.webContents.on('did-fail-load', (_e, code, desc) => {
    console.error('[DeskMii] Laden fehlgeschlagen:', code, desc);
  });
  overlayWin.webContents.on('did-finish-load', () => {
    overlayWin.webContents
      .insertCSS('html, body, #root { background: transparent !important; background-color: transparent !important; }')
      .catch(() => {});
    overlayWin.setIgnoreMouseEvents(true, { forward: true });
    console.log('[DeskMii] Bereit! Nur dein Mii ist jetzt sichtbar, alle Programme dahinter bleiben frei bedienbar.');
  });

  console.log('[DeskMii] Lade:', APP_URL);
  overlayWin.loadURL(APP_URL);
});

app.on('will-quit', () => {
  try { if (watcherProc) watcherProc.kill(); } catch {}
  try { if (httpServer) httpServer.close(); } catch {}
});
`;
}

const LAUNCHER_CS_SCRIPT = `using System;
using System.Diagnostics;
using System.IO;

class Program {
  [STAThread]
  static void Main() {
    string dir = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "DeskMii");
    string exe = Path.Combine(dir, "node_modules", "electron", "dist", "electron.exe");
    string app = Path.Combine(dir, "overlay.js");
    if (!File.Exists(exe) || !File.Exists(app)) return;
    var psi = new ProcessStartInfo(exe, "\\"" + app + "\\"");
    psi.WorkingDirectory = dir;
    psi.UseShellExecute = false;
    psi.CreateNoWindow = true;
    Process.Start(psi);
  }
}
`;

function buildOneClickBat(appUrl: string): string {
  const watcherB64 = toWrappedBase64(POWERSHELL_WATCHER_STREAM_SCRIPT);
  const overlayB64 = toWrappedBase64(buildElectronOverlayScript(appUrl));
  const launcherB64 = toWrappedBase64(LAUNCHER_CS_SCRIPT);

  const lines = [
    '@echo off',
    'chcp 65001 >nul',
    'title DeskMii - Windows Desktop Starter',
    'echo ==================================================',
    'echo   DeskMii - Echtes Windows-Desktop-Overlay',
    'echo ==================================================',
    'echo.',
    'where node >nul 2>&1',
    'if errorlevel 1 goto NO_NODE',
    'goto HAS_NODE',
    '',
    ':NO_NODE',
    'echo [HINWEIS] Node.js ist auf diesem PC noch nicht installiert.',
    'echo DeskMii benoetigt Node.js einmalig fuer das transparente Desktop-Overlay.',
    'echo.',
    'where winget >nul 2>&1',
    'if errorlevel 1 goto MANUAL_NODE',
    'set /p INSTALL_NODE=Soll Node.js jetzt automatisch ueber Windows installiert werden? (J/N): ',
    'if /i "%INSTALL_NODE%"=="J" goto RUN_WINGET',
    'goto MANUAL_NODE',
    '',
    ':RUN_WINGET',
    'echo Installiere Node.js LTS...',
    'winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements',
    'echo.',
    'echo Fertig! Bitte dieses Fenster schliessen und DeskMii-Auf-Desktop.bat erneut starten.',
    'pause',
    'exit /b 0',
    '',
    ':MANUAL_NODE',
    'echo Bitte Node.js (LTS) hier herunterladen und installieren: https://nodejs.org',
    'echo Danach DeskMii-Auf-Desktop.bat einfach erneut doppelt anklicken.',
    'start "" https://nodejs.org',
    'pause',
    'exit /b 1',
    '',
    ':HAS_NODE',
    'set "DESKTOP_DIR=C:\\Users\\Administrator\\Desktop"',
    'if not exist "C:\\Users\\Administrator\\Desktop" if exist "C:\\Benutzer\\Administrator\\Desktop" set "DESKTOP_DIR=C:\\Benutzer\\Administrator\\Desktop"',
    'if not exist "C:\\Users\\Administrator\\Desktop" if not exist "C:\\Benutzer\\Administrator\\Desktop" set "DESKTOP_DIR=%USERPROFILE%\\Desktop"',
    'set "DESKMII_DIR=%DESKTOP_DIR%\\DeskMii"',
    'if not exist "%DESKMII_DIR%" mkdir "%DESKMII_DIR%"',
    'if not exist "%DESKMII_DIR%\\tmp" mkdir "%DESKMII_DIR%\\tmp"',
    'if not exist "%DESKMII_DIR%\\electron-cache" mkdir "%DESKMII_DIR%\\electron-cache"',
    'set "TEMP=%DESKMII_DIR%\\tmp"',
    'set "TMP=%DESKMII_DIR%\\tmp"',
    'set "ELECTRON_CACHE=%DESKMII_DIR%\\electron-cache"',
    'set "BAT_SELF=%~f0"',
    'echo [1/4] Entpacke DeskMii nach %DESKMII_DIR% ...',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "$c=[IO.File]::ReadAllText($env:BAT_SELF); $u=New-Object Text.UTF8Encoding($false); $wS=\'===\'+ \'WATCHER_START===\'; $wE=\'===\'+ \'WATCHER_END===\'; $oS=\'===\'+ \'OVERLAY_START===\'; $oE=\'===\'+ \'OVERLAY_END===\'; $lS=\'===\'+ \'LAUNCHER_START===\'; $lE=\'===\'+ \'LAUNCHER_END===\'; $m1=[regex]::Match($c,(\'(?s)\'+$wS+\'(.*?)\'+$wE)); $m2=[regex]::Match($c,(\'(?s)\'+$oS+\'(.*?)\'+$oE)); $m3=[regex]::Match($c,(\'(?s)\'+$lS+\'(.*?)\'+$lE)); if(-not $m1.Success -or -not $m2.Success -or -not $m3.Success){throw \'Dateien konnten nicht entpackt werden\'}; [IO.File]::WriteAllText((Join-Path $env:DESKMII_DIR \'watcher.ps1\'),[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($m1.Groups[1].Value -replace \'\\s\',\'\'))),$u); [IO.File]::WriteAllText((Join-Path $env:DESKMII_DIR \'overlay.js\'),[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($m2.Groups[1].Value -replace \'\\s\',\'\'))),$u); [IO.File]::WriteAllText((Join-Path $env:DESKMII_DIR \'launcher.cs\'),[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($m3.Groups[1].Value -replace \'\\s\',\'\'))),$u)"',
    'if errorlevel 1 goto FAIL',
    '',
    'cd /d "%DESKMII_DIR%"',
    'if exist "%DESKMII_DIR%\\node_modules\\electron\\dist\\electron.exe" goto BUILD_EXE',
    'echo [2/4] Installiere Electron einmalig in %DESKMII_DIR% (dauert ca. 20-40 Sekunden)...',
    'if not exist "%DESKMII_DIR%\\package.json" call npm init -y >nul 2>&1',
    'if not exist "%DESKMII_DIR%\\node_modules\\electron\\install.js" call npm install electron --ignore-scripts=false --no-audit --no-fund --cache "%DESKMII_DIR%\\npm-cache"',
    'if errorlevel 1 goto FAIL',
    'if exist "%DESKMII_DIR%\\node_modules\\electron\\dist\\electron.exe" goto BUILD_EXE',
    'echo Lade Electron-Programmdatei herunter (ca. 100 MB)...',
    'node "%DESKMII_DIR%\\node_modules\\electron\\install.js"',
    'if errorlevel 1 goto FAIL',
    'if not exist "%DESKMII_DIR%\\node_modules\\electron\\dist\\electron.exe" goto NO_ELECTRON_EXE',
    '',
    ':BUILD_EXE',
    'echo [3/4] Erstelle DeskMii.exe direkt auf deinem Desktop...',
    'set "CSC_EXE=%SystemRoot%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe"',
    'if not exist "%CSC_EXE%" set "CSC_EXE=%SystemRoot%\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe"',
    'if not exist "%CSC_EXE%" goto RUN_DIRECT',
    '"%CSC_EXE%" /nologo /target:winexe /out:"%DESKTOP_DIR%\\DeskMii.exe" "%DESKMII_DIR%\\launcher.cs" >nul 2>&1',
    'if not exist "%DESKTOP_DIR%\\DeskMii.exe" goto RUN_DIRECT',
    'echo [4/4] Fertig! Starte DeskMii.exe (ab jetzt einfach DeskMii.exe auf dem Desktop doppelklicken)...',
    'start "" "%DESKTOP_DIR%\\DeskMii.exe"',
    'exit /b 0',
    '',
    ':RUN_DIRECT',
    'echo [4/4] Starte DeskMii transparent auf deinem Windows-Desktop...',
    'start "" "%DESKMII_DIR%\\node_modules\\electron\\dist\\electron.exe" "%DESKMII_DIR%\\overlay.js"',
    'exit /b 0',
    '',
    ':NO_ELECTRON_EXE',
    'echo [FEHLER] electron.exe wurde nach der Installation nicht gefunden.',
    'echo Pruefe bitte Internetverbindung oder Antivirus fuer %DESKMII_DIR%.',
    'pause',
    'exit /b 1',
    '',
    ':FAIL',
    'echo.',
    'echo [FEHLER] Start fehlgeschlagen. Bitte pruefe die Meldung oben.',
    'pause',
    'exit /b 1',
    '',
    '===WATCHER_START===',
    watcherB64,
    '===WATCHER_END===',
    '===OVERLAY_START===',
    overlayB64,
    '===OVERLAY_END===',
    '===LAUNCHER_START===',
    launcherB64,
    '===LAUNCHER_END===',
  ];

  return lines.join('\r\n') + '\r\n';
}

export const WindowsBridgeModal: React.FC<WindowsBridgeModalProps> = ({
  enabled,
  bridgeState,
  rustHealth,
  onToggleEnabled,
  onClose,
}) => {
  const [copiedRustCmd, setCopiedRustCmd] = useState(false);
  const currentUrl =
    typeof window !== 'undefined' ? window.location.href : 'http://localhost:3000';
  const detectedWinCount = bridgeState.windows?.length ?? 0;
  const rustRunCmd = 'npm run tauri:build';

  const handleCopyRustCmd = () => {
    void navigator.clipboard?.writeText(rustRunCmd);
    setCopiedRustCmd(true);
    window.setTimeout(() => setCopiedRustCmd(false), 1800);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Direkt auf deinem Windows-Desktop starten"
    >
      <div className="wii-scanlines w-full max-w-xl overflow-hidden rounded-[24px] border-[3px] border-[#7E9096] text-[#34444A] shadow-[0_24px_60px_rgba(24,44,52,0.34)]">
        {/* Classic Wii Channel Header */}
        <div className="flex items-center justify-between border-b-[3px] border-[#82949A] bg-gradient-to-b from-[#FFFFFF] via-[#F0F6F8] to-[#DCE6E9] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-[2.5px] border-[#006B4F] bg-gradient-to-b from-[#2AD3A1] via-[#00A57A] to-[#008863] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]">
              <Monitor className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#2D3C42]">
                Direkt auf deinem Windows-Desktop starten
              </h2>
              <p className="text-xs font-medium text-[#5A6D74]">
                Eine einzige DeskMii.exe (Rust + Tauri) · nichts extra starten
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-[11px] border-[2.5px] border-[#7E9096] bg-gradient-to-b from-white to-[#DCE5E8] text-[#43545B] transition-all hover:border-[#00A87D] cursor-pointer"
            aria-label="Schließen"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5 p-4 text-sm">
          {/* Native Single-EXE Rust + Tauri Card */}
          <div className="rounded-[18px] border-2 border-[#BFCED3] bg-white p-4 shadow-[inset_0_2px_4px_rgba(68,88,96,0.06)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-bold text-[#2D3C42]">
                  <Cpu
                    className={`h-4 w-4 ${
                      rustHealth ? 'text-[#00A57A]' : 'text-[#008C68]'
                    }`}
                  />
                  <span>1-Datei DeskMii.exe (Rust + Tauri)</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#5A6D74]">
                  {rustHealth
                    ? `Läuft nativ als ${rustHealth.engine} v${rustHealth.version} · Spielstände & Win32-Fenster laufen komplett in der EXE.`
                    : 'Frontend, Rust-Backend und Win32-Fenstererkennung sind komplett in einer einzigen DeskMii.exe gebündelt. Per GitHub Actions wird die EXE bei jedem Push automatisch gebaut — einfach herunterladen & doppelklicken.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyRustCmd}
                className="inline-flex items-center gap-1.5 rounded-[10px] border-2 border-[#8CA0A6] bg-gradient-to-b from-white to-[#DFE8EB] px-3 py-1.5 text-[11px] font-bold text-[#35454B] hover:border-[#00A87D] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedRustCmd ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#008C68]" />
                    Kopiert
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Build-Befehl
                  </>
                )}
              </button>
            </div>
            <div className="mt-2.5 rounded-[10px] border border-[#CFDCE0] bg-[#F2F7F9] px-3 py-1.5 font-mono-tabular text-[11px] font-semibold text-[#33444B]">
              {rustRunCmd}
            </div>
          </div>

          {/* Optional Legacy 1-Click Installer Fallback */}
          <div className="rounded-[18px] border-2 border-[#BFCED3] bg-white p-3.5 shadow-[inset_0_2px_4px_rgba(68,88,96,0.06)]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-xs font-bold text-[#2D3C42]">
                  Alternative: Schnell-Installer ohne GitHub-Build
                </h3>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#55686F]">
                  Lädt diese Live-URL direkt als transparentes Overlay auf deinem Desktop.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadWindowsTextFile(
                    'DeskMii-Installer.bat',
                    buildOneClickBat(currentUrl)
                  )
                }
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[11px] border-[2.5px] border-[#006B4F] bg-gradient-to-b from-[#2AD3A1] via-[#00A57A] to-[#008863] px-3.5 text-xs font-bold text-white shadow-[0_2px_0_rgba(0,90,66,0.22),inset_0_1px_0_rgba(255,255,255,0.5)] transition-all hover:brightness-105 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Terminal className="h-3.5 w-3.5" />
                Installer laden
              </button>
            </div>
          </div>

          {/* Native Window Tracking Live Status */}
          <div className="flex items-center justify-between gap-4 rounded-[18px] border-2 border-[#BFCED3] bg-white p-3.5 shadow-[inset_0_2px_4px_rgba(68,88,96,0.06)]">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-bold text-[#2D3C42]">
                <PlugZap
                  className={`h-4 w-4 ${
                    bridgeState.connected ? 'text-[#00A57A]' : 'text-[#6A7F87]'
                  }`}
                />
                <span>Echte Windows-Fenster erkennen</span>
              </div>
              <p className="mt-1 truncate text-xs text-[#5A6D74]">
                {!enabled
                  ? 'Ausgeschaltet'
                  : bridgeState.connected
                    ? `Verbunden · ${detectedWinCount} echte Fenster erkannt · Aktiv: ${
                        bridgeState.activeTitle || bridgeState.processName || 'Desktop'
                      }`
                    : 'Aktiviert sich automatisch beim Start von DeskMii.exe.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleEnabled(!enabled)}
              className={`rounded-[11px] px-4 py-2 text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                enabled
                  ? 'border-[3px] border-[#006B4F] bg-gradient-to-b from-[#23CE9D] via-[#009F76] to-[#00825F] text-white shadow-[inset_0_1.5px_0_rgba(255,255,255,0.45)]'
                  : 'border-[2.5px] border-[#7E9096] bg-gradient-to-b from-white to-[#DCE5E8] text-[#35454B] hover:border-[#00A87D]'
              }`}
            >
              {enabled ? 'Aktiv' : 'Aktivieren'}
            </button>
          </div>
        </div>

        {/* Classic Wii Metallic Quit Footer */}
        <div className="flex items-center justify-end border-t-[3px] border-[#82949A] bg-gradient-to-b from-[#EEF4F6] to-[#D6E1E5] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[12px] border-[3px] border-[#48575C] bg-gradient-to-b from-[#A8B7BC] via-[#809298] to-[#67787E] px-6 py-2 text-sm font-bold text-white shadow-[0_3px_0_rgba(40,56,62,0.25),inset_0_1.5px_0_rgba(255,255,255,0.52)] [text-shadow:0_1px_2px_rgba(24,36,40,0.82)] transition-all hover:brightness-105 active:translate-y-[1px] cursor-pointer"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
};
