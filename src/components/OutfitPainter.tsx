import React, { useEffect, useRef, useState } from 'react';
import { Eraser, ImagePlus, PaintBucket, Paintbrush, Trash2, Undo2 } from 'lucide-react';
import { SHIRT_COLORS } from '../constants';
import { MiiProfile } from '../types';

interface OutfitPainterProps {
  profile: MiiProfile;
  darkMode?: boolean;
  onChange: (next: MiiProfile) => void;
}

type PaintTarget = 'shirt' | 'pants';
type PaintTool = 'brush' | 'eraser' | 'fill';

const QUICK_COLORS = [
  '#FFFFFF',
  '#0F172A',
  '#EF4444',
  '#F97316',
  '#FACC15',
  '#22C55E',
  '#06B6D4',
  '#2563EB',
  '#8B5CF6',
  '#EC4899',
];

const TEX_SIZE = 128;

export const OutfitPainter: React.FC<OutfitPainterProps> = ({
  profile,
  darkMode = true,
  onChange,
}) => {
  const [target, setTarget] = useState<PaintTarget>('shirt');
  const [tool, setTool] = useState<PaintTool>('brush');
  const [color, setColor] = useState<string>('#FACC15');
  const [brushSize, setBrushSize] = useState<number>(8);
  const [history, setHistory] = useState<string[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const stickerInputRef = useRef<HTMLInputElement | null>(null);

  const activeTexture =
    target === 'shirt' ? profile.shirtTextureDataUrl : profile.pantsTextureDataUrl;
  const baseFillColor =
    target === 'shirt'
      ? (SHIRT_COLORS.find((c) => c.id === profile.shirtColor)?.primary ?? '#2B8AE2')
      : profile.pantsColor;

  // Sync offscreen painting canvas whenever target or external texture changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, TEX_SIZE, TEX_SIZE);
    if (activeTexture) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, TEX_SIZE, TEX_SIZE);
        ctx.drawImage(img, 0, 0, TEX_SIZE, TEX_SIZE);
      };
      img.src = activeTexture;
    }
  }, [target, activeTexture]);

  const commitCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    if (target === 'shirt') {
      onChange({ ...profile, shirtTextureDataUrl: url });
    } else {
      onChange({ ...profile, pantsTextureDataUrl: url });
    }
  };

  const pushHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const snap = canvas.toDataURL('image/png');
    setHistory((prev) => [...prev.slice(-14), snap]);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prevUrl = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    if (target === 'shirt') {
      onChange({ ...profile, shirtTextureDataUrl: prevUrl });
    } else {
      onChange({ ...profile, pantsTextureDataUrl: prevUrl });
    }
  };

  const handleClear = () => {
    pushHistory();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, TEX_SIZE, TEX_SIZE);
    }
    if (target === 'shirt') {
      onChange({ ...profile, shirtTextureDataUrl: null });
    } else {
      onChange({ ...profile, pantsTextureDataUrl: null });
    }
  };

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * TEX_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * TEX_SIZE,
    };
  };

  const drawSegment = (x0: number, y0: number, x1: number, y1: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushSize;

    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = color;
    }

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pushHistory();
    const pt = getCoords(e);

    if (tool === 'fill') {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
        commitCanvas();
      }
      return;
    }

    drawingRef.current = { active: true, lastX: pt.x, lastY: pt.y };
    drawSegment(pt.x, pt.y, pt.x + 0.1, pt.y + 0.1);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current.active) return;
    const pt = getCoords(e);
    drawSegment(drawingRef.current.lastX, drawingRef.current.lastY, pt.x, pt.y);
    drawingRef.current.lastX = pt.x;
    drawingRef.current.lastY = pt.y;
  };

  const onPointerUp = () => {
    if (!drawingRef.current.active) return;
    drawingRef.current.active = false;
    commitCanvas();
  };

  const stampPattern = (pattern: 'stripes' | 'heart' | 'star' | 'bolt' | 'checker') => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    pushHistory();

    ctx.save();
    ctx.fillStyle = color;

    if (pattern === 'stripes') {
      for (let y = 10; y < TEX_SIZE; y += 22) {
        ctx.fillRect(0, y, TEX_SIZE, 9);
      }
    } else if (pattern === 'checker') {
      const cell = 16;
      for (let y = 0; y < TEX_SIZE; y += cell) {
        for (let x = 0; x < TEX_SIZE; x += cell) {
          if (((x + y) / cell) % 2 === 0) {
            ctx.fillRect(x, y, cell, cell);
          }
        }
      }
    } else if (pattern === 'heart') {
      ctx.translate(TEX_SIZE / 2, TEX_SIZE / 2 + 4);
      const s = 32;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.65);
      ctx.bezierCurveTo(-s * 1.1, -s * 0.1, -s * 0.65, -s, 0, -s * 0.35);
      ctx.bezierCurveTo(s * 0.65, -s, s * 1.1, -s * 0.1, 0, s * 0.65);
      ctx.fill();
    } else if (pattern === 'star') {
      ctx.translate(TEX_SIZE / 2, TEX_SIZE / 2);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 34 : 15;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    } else if (pattern === 'bolt') {
      ctx.beginPath();
      ctx.moveTo(72, 18);
      ctx.lineTo(42, 68);
      ctx.lineTo(62, 68);
      ctx.lineTo(52, 112);
      ctx.lineTo(88, 56);
      ctx.lineTo(66, 56);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
    commitCanvas();
  };

  const handleStickerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : null;
      if (!url) return;
      const img = new Image();
      img.onload = () => {
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) return;
        pushHistory();
        const pad = 18;
        const box = TEX_SIZE - pad * 2;
        const ratio = Math.min(box / img.naturalWidth, box / img.naturalHeight);
        const w = img.naturalWidth * ratio;
        const h = img.naturalHeight * ratio;
        ctx.drawImage(img, (TEX_SIZE - w) / 2, (TEX_SIZE - h) / 2, w, h);
        commitCanvas();
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Target switch: Shirt vs Hose */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className={`inline-flex rounded-lg p-1 ${
            darkMode ? 'bg-[#14171D] border border-slate-800' : 'bg-slate-200/80'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setTarget('shirt');
              setHistory([]);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              target === 'shirt'
                ? darkMode
                  ? 'bg-[#262D3B] text-white shadow-sm'
                  : 'bg-white text-slate-900 shadow-sm'
                : darkMode
                  ? 'text-slate-400 hover:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Shirt bemalen
          </button>
          <button
            type="button"
            onClick={() => {
              setTarget('pants');
              setHistory([]);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              target === 'pants'
                ? darkMode
                  ? 'bg-[#262D3B] text-white shadow-sm'
                  : 'bg-white text-slate-900 shadow-sm'
                : darkMode
                  ? 'text-slate-400 hover:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Hose bemalen
          </button>
        </div>

        <button
          type="button"
          onClick={() => stickerInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2B8AE2] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E72C2] whitespace-nowrap shrink-0"
        >
          <ImagePlus className="h-3.5 w-3.5" />
          Bild aufdrucken
        </button>
        <input
          ref={stickerInputRef}
          type="file"
          accept="image/*"
          onChange={handleStickerUpload}
          className="hidden"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[200px_1fr]">
        {/* Interactive Canvas Pad */}
        <div className="flex flex-col items-center">
          <div
            className={`relative h-[196px] w-[196px] overflow-hidden rounded-xl border-2 shadow-inner ${
              darkMode ? 'border-slate-600' : 'border-slate-300'
            }`}
            style={{ backgroundColor: baseFillColor }}
          >
            {/* Subtle silhouette guide so user sees where chest / center lands */}
            <svg
              viewBox="0 0 128 128"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
              aria-hidden="true"
            >
              {target === 'shirt' ? (
                <path
                  d="M28 10 Q64 4 100 10 Q116 54 112 114 Q64 122 16 114 Q12 54 28 10 Z"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                  strokeDasharray="5 4"
                />
              ) : (
                <rect
                  x="16"
                  y="14"
                  width="96"
                  height="100"
                  rx="10"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                  strokeDasharray="5 4"
                />
              )}
            </svg>

            <canvas
              ref={canvasRef}
              width={TEX_SIZE}
              height={TEX_SIZE}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className="relative z-10 h-full w-full cursor-crosshair touch-none"
            />
          </div>
          <p
            className={`mt-1.5 text-[11px] ${
              darkMode ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            Direkt hier malen – erscheint sofort am Mii
          </p>
        </div>

        {/* Tools & Colors */}
        <div className="space-y-3.5">
          {/* Tool Row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTool('brush')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                tool === 'brush'
                  ? darkMode
                    ? 'border-sky-500 bg-sky-500 text-slate-950'
                    : 'border-slate-900 bg-slate-900 text-white'
                  : darkMode
                    ? 'border-slate-700/80 bg-[#202530] text-slate-200 hover:border-slate-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <Paintbrush className="h-3.5 w-3.5" />
              Pinsel
            </button>
            <button
              type="button"
              onClick={() => setTool('fill')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                tool === 'fill'
                  ? darkMode
                    ? 'border-sky-500 bg-sky-500 text-slate-950'
                    : 'border-slate-900 bg-slate-900 text-white'
                  : darkMode
                    ? 'border-slate-700/80 bg-[#202530] text-slate-200 hover:border-slate-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <PaintBucket className="h-3.5 w-3.5" />
              Füllen
            </button>
            <button
              type="button"
              onClick={() => setTool('eraser')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                tool === 'eraser'
                  ? darkMode
                    ? 'border-sky-500 bg-sky-500 text-slate-950'
                    : 'border-slate-900 bg-slate-900 text-white'
                  : darkMode
                    ? 'border-slate-700/80 bg-[#202530] text-slate-200 hover:border-slate-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <Eraser className="h-3.5 w-3.5" />
              Radierer
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
                darkMode
                  ? 'border-slate-700/80 bg-[#202530] text-slate-200 hover:border-slate-600'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
              title="Rückgängig"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                darkMode
                  ? 'border-slate-700/80 bg-[#202530] text-rose-400 hover:bg-rose-950/50'
                  : 'border-slate-200 bg-white text-rose-600 hover:bg-rose-50'
              }`}
              title="Bemalung löschen"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Brush size */}
          <div>
            <div
              className={`flex justify-between text-xs ${
                darkMode ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              <span>Pinselgröße</span>
              <span className="font-mono-tabular">{brushSize}px</span>
            </div>
            <input
              type="range"
              min={3}
              max={24}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="mt-1 w-full accent-[#2B8AE2]"
            />
          </div>

          {/* Color Swatches + Custom Color Picker */}
          <div>
            <span
              className={`block text-xs font-semibold ${
                darkMode ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              Farbe
            </span>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {QUICK_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setColor(c);
                    if (tool === 'eraser') setTool('brush');
                  }}
                  className={`h-6 w-6 rounded-full border transition-transform ${
                    color === c
                      ? darkMode
                        ? 'scale-110 border-white ring-2 ring-sky-400'
                        : 'scale-110 border-slate-900 ring-2 ring-[#2B8AE2]'
                      : darkMode
                        ? 'border-slate-600'
                        : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Farbe ${c}`}
                />
              ))}
              <label
                className={`ml-1 inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                  darkMode
                    ? 'border-slate-700 bg-[#202530] text-slate-200'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                <span>Frei</span>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => {
                    setColor(e.target.value);
                    if (tool === 'eraser') setTool('brush');
                  }}
                  className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>
          </div>

          {/* Pattern Stamps */}
          <div>
            <span
              className={`block text-xs font-semibold ${
                darkMode ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              Muster &amp; Stempel
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {(
                [
                  ['stripes', 'Streifen'],
                  ['checker', 'Karo'],
                  ['heart', 'Herz'],
                  ['star', 'Stern'],
                  ['bolt', 'Blitz'],
                ] as const
              ).map(([pat, label]) => (
                <button
                  key={pat}
                  type="button"
                  onClick={() => stampPattern(pat)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    darkMode
                      ? 'border-slate-700/80 bg-[#202530] text-slate-200 hover:border-sky-500/70 hover:bg-[#282F3D]'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-[#2B8AE2] hover:bg-sky-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
