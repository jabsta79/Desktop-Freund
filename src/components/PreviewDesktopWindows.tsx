import React, { useEffect, useRef } from 'react';
import { CheckCircle2, Circle, FileText, Folder, FolderDown, Minus, X } from 'lucide-react';
import { DesktopWindowState } from '../types';

interface PreviewDesktopWindowsProps {
  windows: DesktopWindowState[];
  darkMode: boolean;
  onMoveWindow: (id: string, x: number, y: number) => void;
  onFocusWindow: (id: string) => void;
  onCloseWindow: (id: string) => void;
}

const EXPLORER_FOLDERS = [
  {
    name: 'Download',
    count: '14 Elemente',
    iconBg: 'bg-sky-500/15 text-sky-400',
    iconBgLight: 'bg-sky-100 text-sky-600',
    isDownload: true,
  },
  {
    name: 'Dokumente',
    count: '9 Elemente',
    iconBg: 'bg-amber-500/15 text-amber-400',
    iconBgLight: 'bg-amber-100 text-amber-600',
    isDownload: false,
  },
  {
    name: 'Bilder',
    count: '42 Elemente',
    iconBg: 'bg-emerald-500/15 text-emerald-400',
    iconBgLight: 'bg-emerald-100 text-emerald-600',
    isDownload: false,
  },
  {
    name: 'Desktop',
    count: '6 Elemente',
    iconBg: 'bg-indigo-500/15 text-indigo-400',
    iconBgLight: 'bg-indigo-100 text-indigo-600',
    isDownload: false,
  },
  {
    name: 'Musik',
    count: '23 Elemente',
    iconBg: 'bg-rose-500/15 text-rose-400',
    iconBgLight: 'bg-rose-100 text-rose-600',
    isDownload: false,
  },
  {
    name: 'Projekte',
    count: '5 Elemente',
    iconBg: 'bg-teal-500/15 text-teal-400',
    iconBgLight: 'bg-teal-100 text-teal-600',
    isDownload: false,
  },
];

export const PreviewDesktopWindows: React.FC<PreviewDesktopWindowsProps> = ({
  windows,
  darkMode,
  onMoveWindow,
  onFocusWindow,
  onCloseWindow,
}) => {
  const dragRef = useRef<{
    id: string;
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const nx = Math.max(
        18,
        Math.min(vw - drag.width - 18, Math.round(e.clientX - drag.offsetX))
      );
      const ny = Math.max(
        68,
        Math.min(vh - 76, Math.round(e.clientY - drag.offsetY))
      );
      onMoveWindow(drag.id, nx, ny);
    };

    const onPointerUp = () => {
      dragRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [onMoveWindow]);

  const openWins = windows.filter((w) => w.isOpen);
  if (openWins.length === 0) return null;

  return (
    <>
      {openWins.map((win) => {
        const isExplorer = win.id === 'preview-explorer';
        const cssZ = Math.min(29, 15 + win.zIndex);
        return (
          <div
            key={win.id}
            data-ui-interactive="true"
            onPointerDown={() => onFocusWindow(win.id)}
            style={{
              left: win.x,
              top: win.y,
              width: win.width,
              height: win.height,
              zIndex: cssZ,
            }}
            className={`fixed flex flex-col overflow-hidden rounded-2xl border backdrop-blur-2xl select-none transition-shadow duration-200 ${
              darkMode
                ? 'border-white/[0.11] bg-[#141925]/82 text-slate-100 shadow-[0_22px_50px_-14px_rgba(2,6,23,0.72),inset_0_1px_0_rgba(255,255,255,0.08)]'
                : 'border-white/85 bg-white/82 text-slate-900 shadow-[0_20px_46px_-14px_rgba(15,23,42,0.16),0_2px_6px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.95)]'
            }`}
          >
            {/* Draggable frosted titlebar — Mii climbs onto & sits right on top of this bar */}
            <div
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                e.stopPropagation();
                onFocusWindow(win.id);
                dragRef.current = {
                  id: win.id,
                  offsetX: e.clientX - win.x,
                  offsetY: e.clientY - win.y,
                  width: win.width,
                  height: win.height,
                };
              }}
              className={`flex h-10 shrink-0 cursor-grab items-center justify-between border-b px-3.5 active:cursor-grabbing ${
                darkMode
                  ? 'border-white/[0.08] bg-white/[0.04]'
                  : 'border-slate-200/70 bg-white/55'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                    isExplorer
                      ? darkMode
                        ? 'bg-amber-400/15 text-amber-300'
                        : 'bg-amber-100 text-amber-600'
                      : darkMode
                        ? 'bg-sky-400/15 text-sky-300'
                        : 'bg-sky-100 text-sky-600'
                  }`}
                >
                  {isExplorer ? (
                    <Folder className="h-3.5 w-3.5" />
                  ) : (
                    <FileText className="h-3.5 w-3.5" />
                  )}
                </div>
                <span className="truncate text-xs font-semibold tracking-tight">
                  {win.title}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onCloseWindow(win.id)}
                  className={`flex h-6 w-6 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    darkMode
                      ? 'text-slate-400 hover:bg-white/10 hover:text-white'
                      : 'text-slate-500 hover:bg-slate-200/80 hover:text-slate-900'
                  }`}
                  aria-label="Minimieren"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onCloseWindow(win.id)}
                  className={`flex h-6 w-6 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    darkMode
                      ? 'text-slate-400 hover:bg-rose-500/85 hover:text-white'
                      : 'text-slate-500 hover:bg-rose-500 hover:text-white'
                  }`}
                  aria-label="Fenster schließen"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Clean, realistic window interior */}
            <div className="flex-1 overflow-hidden p-3.5 text-xs">
              {isExplorer ? (
                <div className="grid grid-cols-3 gap-2">
                  {EXPLORER_FOLDERS.map((folder) => (
                    <div
                      key={folder.name}
                      className={`group flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-center transition-colors ${
                        darkMode
                          ? 'border-white/[0.06] bg-white/[0.03] hover:border-sky-400/30 hover:bg-white/[0.06]'
                          : 'border-slate-200/70 bg-white/65 hover:border-sky-300 hover:bg-sky-50/50'
                      }`}
                    >
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                          darkMode ? folder.iconBg : folder.iconBgLight
                        }`}
                      >
                        {folder.isDownload ? (
                          <FolderDown className="h-4 w-4" />
                        ) : (
                          <Folder className="h-4 w-4" />
                        )}
                      </div>
                      <span className="w-full truncate text-[11px] font-semibold">
                        {folder.name}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-full flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-bold tracking-tight">
                        Heutige Notizen
                      </span>
                      <span
                        className={`text-[11px] ${
                          darkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        Desktop
                      </span>
                    </div>
                    <ul
                      className={`space-y-2 text-[11.5px] leading-snug ${
                        darkMode ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>Brotzeit für den Mii besorgen</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>Fenster verschieben &amp; klettern lassen</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Circle
                          className={`h-3.5 w-3.5 shrink-0 ${
                            darkMode ? 'text-slate-500' : 'text-slate-400'
                          }`}
                        />
                        <span>Neues Outfit im Shop aussuchen</span>
                      </li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
};
