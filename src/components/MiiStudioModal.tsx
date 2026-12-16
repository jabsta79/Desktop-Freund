import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Dices,
  FlipHorizontal2,
  Gem,
  Paintbrush,
  Plus,
  RotateCcw,
  Save,
  Scissors,
  Shirt,
  Smile,
  Sparkles,
  Trash2,
  Upload,
  User,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BEARD_STYLES,
  createDefaultMiiFace,
  CURATED_ERA_OUTFITS,
  EARRING_STYLES,
  EYEBROW_STYLES,
  EYE_COLORS,
  EYE_STYLES,
  FACE_DETAILS,
  GLASSES_COLORS,
  GLASSES_OPTIONS,
  HAIR_COLORS,
  HAIR_STYLES,
  HATS,
  HAT_COLORS,
  HEAD_SHAPES,
  JEWELRY_COLORS,
  MOUTH_COLORS,
  MOUTH_STYLES,
  MUSTACHE_STYLES,
  NECKLACE_STYLES,
  NOSE_STYLES,
  PANTS_COLORS,
  PANTS_STYLES,
  PRESET_FACES,
  randomizeMiiProfile,
  SHIRT_COLORS,
  SHOES_COLORS,
  SHOES_STYLES,
  SKIN_TONES,
  TOP_STYLES,
} from '../constants';
import {
  drawMiiAvatarHead,
  drawMiiPartPreview,
  MiiPartPreviewCategory,
} from '../game/miiFaceRenderer';
import { drawMiiBuddy } from '../game/miiRenderer';
import {
  BeardStyleId,
  DesktopActivityKind,
  EarringStyleId,
  EyebrowStyleId,
  EyeStyleId,
  FaceDetailId,
  GlassesId,
  HairStyleId,
  HatId,
  HeadShapeId,
  MiiFaceConfig,
  MiiProfile,
  MouthStyleId,
  MustacheStyleId,
  NecklaceStyleId,
  NoseStyleId,
  PantsStyleId,
  SavedMiiSlot,
  SavedOutfitPreset,
  ShirtColorId,
  ShoesStyleId,
  TopStyleId,
} from '../types';
import { OutfitPainter } from './OutfitPainter';

interface MiiStudioModalProps {
  slots: SavedMiiSlot[];
  activeSlotId: string;
  savedOutfits: SavedOutfitPreset[];
  darkMode?: boolean;
  onSelectSlot: (slotId: string) => void;
  onCreateSlot: () => void;
  onDuplicateSlot: (slotId: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onChangeProfile: (next: MiiProfile) => void;
  onSaveOutfit: (name: string) => void;
  onApplyOutfit: (outfit: SavedOutfitPreset) => void;
  onDeleteOutfit: (outfitId: string) => void;
  onClose: () => void;
}

type StudioTab =
  | 'head'
  | 'hair'
  | 'brows'
  | 'eyes'
  | 'nose'
  | 'mouth'
  | 'beard'
  | 'jewelry'
  | 'outfit'
  | 'paint'
  | 'outfits'
  | 'miis';

const FACE_ZOOM_TABS = new Set<StudioTab>([
  'head',
  'hair',
  'brows',
  'eyes',
  'nose',
  'mouth',
  'beard',
  'jewelry',
]);

/* ==================== CRISP MINIATURE CANVAS THUMBNAILS ==================== */

interface MiiPartThumbProps {
  category: MiiPartPreviewCategory;
  itemId: string;
  label: string;
  selected: boolean;
  profile: MiiProfile;
  darkMode: boolean;
  onClick: () => void;
}

const MiiPartThumb: React.FC<MiiPartThumbProps> = ({
  category,
  itemId,
  label,
  selected,
  profile,
  darkMode,
  onClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 52;
    const h = 44;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawMiiPartPreview(ctx, category, itemId, profile, w, h);
  }, [
    category,
    itemId,
    profile.skinTone,
    profile.hairColor,
    profile.glassesColor,
    profile.hatColor,
    profile.earringsColor,
    profile.necklaceColor,
    profile.miiFace.eyeColor,
    profile.miiFace.eyebrowColor,
    profile.miiFace.mouthColor,
    profile.miiFace.facialHairColor,
    profile.miiFace.hairFlip,
  ]);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex flex-col items-center justify-center rounded-2xl border-2 px-1.5 py-1.5 transition-all cursor-pointer ${
        selected
          ? darkMode
            ? 'border-emerald-400 bg-gradient-to-b from-emerald-500/35 to-teal-600/25 text-emerald-100 shadow-[0_0_0_2px_rgba(52,211,153,0.28)]'
            : 'border-[#10B981] bg-gradient-to-b from-[#D1FAE5] via-[#A7F3D0]/80 to-[#6EE7B7]/65 text-emerald-950 shadow-[0_2px_0_#059669]'
          : darkMode
            ? 'border-slate-700/80 bg-gradient-to-b from-[#253041] to-[#1B2432] text-slate-300 shadow-[0_2px_0_rgba(2,6,23,0.45)] hover:border-sky-400/60 hover:from-[#2B384C]'
            : 'border-[#CBD5E1] bg-gradient-to-b from-white via-[#F8FAFC] to-[#EEF4F8] text-slate-700 shadow-[0_2px_0_#CBD5E1] hover:border-[#38BDF8] hover:from-white hover:to-[#E0F2FE]/60'
      }`}
      title={label}
    >
      <canvas
        ref={canvasRef}
        style={{ width: 52, height: 44 }}
        className="block pointer-events-none"
      />
      <span className="mt-0.5 w-full truncate text-center text-[10px] font-bold leading-tight">
        {label}
      </span>
    </button>
  );
};

/* ==================== AUTHENTIC WII MII CHANNEL CATEGORY ICONS ==================== */

const WiiTabIcon: React.FC<{ id: StudioTab; active: boolean }> = ({ id, active }) => {
  const stroke = active ? 'currentColor' : 'currentColor';
  switch (id) {
    case 'head':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6.5 11.5C6.5 7.5 9 5 12 5s5.5 2.5 5.5 6.5c0 4.2-2.4 7.5-5.5 7.5s-5.5-3.3-5.5-7.5Z" />
          <circle cx="10" cy="11.5" r="0.8" fill="currentColor" />
          <circle cx="14" cy="11.5" r="0.8" fill="currentColor" />
          <path d="M10.2 15.2c1.1.8 2.5.8 3.6 0" />
        </svg>
      );
    case 'hair':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5.5 14c-.6-4.8 2.2-9 6.5-9s7.1 4.2 6.5 9c-.4-2.4-2.1-4.5-6.5-4.5S5.9 11.6 5.5 14Z" fill="currentColor" fillOpacity="0.22" />
          <path d="M7.5 13.5c0 3.2 2 5.5 4.5 5.5s4.5-2.3 4.5-5.5" />
        </svg>
      );
    case 'brows':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round">
          <path d="M4 13.5c1.8-2.2 4.5-2.6 6.2-1.2" />
          <path d="M20 13.5c-1.8-2.2-4.5-2.6-6.2-1.2" />
        </svg>
      );
    case 'eyes':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="1.9">
          <ellipse cx="8" cy="12" rx="3.4" ry="2.6" />
          <circle cx="8" cy="12" r="1.2" fill="currentColor" />
          <ellipse cx="16" cy="12" rx="3.4" ry="2.6" />
          <circle cx="16" cy="12" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'nose':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12.8 6.5 9.8 14.5c-.6 1.5.5 3 2.2 3 1.4 0 2.5-.7 2.8-1.6" />
        </svg>
      );
    case 'mouth':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6.5 12c1.6-2 3.8-2 5.5-.8 1.7-1.2 3.9-1.2 5.5.8-1.8 3.2-9.2 3.2-11 0Z" fill="currentColor" fillOpacity="0.18" />
          <path d="M7.5 12.2h9" />
        </svg>
      );
    case 'beard':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5.5 11.5c0 4.8 2.8 8 6.5 8s6.5-3.2 6.5-8c-1.4 2.2-3.4 3.2-6.5 3.2s-5.1-1-6.5-3.2Z" fill="currentColor" fillOpacity="0.22" />
          <path d="M8.5 11.2c1.1-1 2.4-.9 3.5 0 1.1-.9 2.4-1 3.5 0" />
        </svg>
      );
    case 'jewelry':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="12" r="3.4" />
          <circle cx="16" cy="12" r="3.4" />
          <path d="M11.4 12h1.2" />
        </svg>
      );
    case 'outfit':
      return <Shirt className="h-5 w-5" />;
    case 'paint':
      return <Paintbrush className="h-5 w-5" />;
    case 'outfits':
      return <Sparkles className="h-5 w-5" />;
    case 'miis':
      return <Users className="h-5 w-5" />;
    default:
      return <User className="h-5 w-5" />;
  }
};

const MiiAvatarThumb: React.FC<{
  profile: MiiProfile;
  size?: number;
  darkMode: boolean;
}> = ({ profile, size = 44, darkMode }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (profile.faceMode === 'photo') return;
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawMiiAvatarHead(ctx, profile, size);
  }, [profile, size]);

  if (profile.faceMode === 'photo') {
    const faceSrc =
      profile.facePresetId === 'custom' && profile.customFaceDataUrl
        ? profile.customFaceDataUrl
        : (PRESET_FACES.find((f) => f.id === profile.facePresetId)?.src ??
          PRESET_FACES[0].src);
    return (
      <img
        src={faceSrc}
        alt={profile.name}
        referrerPolicy="no-referrer"
        style={{ width: size, height: size }}
        className={`shrink-0 rounded-full border object-cover ${
          darkMode ? 'border-slate-700' : 'border-slate-200'
        }`}
      />
    );
  }

  return (
    <canvas
      ref={ref}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-full border ${
        darkMode
          ? 'border-slate-700 bg-[#171C26]'
          : 'border-slate-200 bg-sky-50'
      }`}
    />
  );
};

/* ==================== SLIDER & COLOR PALETTE HELPERS ==================== */

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  darkMode: boolean;
  onChange: (val: number) => void;
}

const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value,
  min,
  max,
  step,
  displayValue,
  darkMode,
  onChange,
}) => (
  <div>
    <div
      className={`flex justify-between text-[11px] font-medium ${
        darkMode ? 'text-slate-300' : 'text-slate-600'
      }`}
    >
      <span>{label}</span>
      <span className="font-mono-tabular opacity-85">{displayValue}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="mt-1 w-full cursor-pointer accent-sky-500"
    />
  </div>
);

interface ColorPaletteRowProps {
  label: string;
  colors: { label: string; value: string }[];
  value: string;
  darkMode: boolean;
  allowCustom?: boolean;
  extraAction?: React.ReactNode;
  onChange: (val: string) => void;
}

const ColorPaletteRow: React.FC<ColorPaletteRowProps> = ({
  label,
  colors,
  value,
  darkMode,
  allowCustom = true,
  extraAction,
  onChange,
}) => (
  <div>
    <div className="flex items-center justify-between gap-2">
      <span
        className={`text-xs font-semibold ${
          darkMode ? 'text-slate-300' : 'text-slate-700'
        }`}
      >
        {label}
      </span>
      {extraAction}
    </div>
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
      {colors.map((c) => {
        const active = value.toLowerCase() === c.value.toLowerCase();
        return (
          <button
            key={c.value}
            type="button"
            onClick={() => onChange(c.value)}
            className={`h-6 w-6 rounded-full border transition-transform ${
              active
                ? darkMode
                  ? 'scale-110 border-white ring-2 ring-sky-400'
                  : 'scale-110 border-slate-900 ring-2 ring-[#2B8AE2]'
                : darkMode
                  ? 'border-slate-600 hover:scale-105'
                  : 'border-slate-300 hover:scale-105'
            }`}
            style={{ backgroundColor: c.value }}
            title={c.label}
          />
        );
      })}
      {allowCustom && (
        <label
          className={`ml-0.5 inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
            darkMode
              ? 'border-slate-700 bg-[#202530] text-slate-300 hover:border-slate-500'
              : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
          }`}
          title="Freie Farbe wählen"
        >
          <span>Frei</span>
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
          />
        </label>
      )}
    </div>
  </div>
);

/* ==================== MAIN MII MAKER STUDIO MODAL ==================== */

export const MiiStudioModal: React.FC<MiiStudioModalProps> = ({
  slots,
  activeSlotId,
  savedOutfits,
  darkMode = true,
  onSelectSlot,
  onCreateSlot,
  onDuplicateSlot,
  onDeleteSlot,
  onChangeProfile,
  onSaveOutfit,
  onApplyOutfit,
  onDeleteOutfit,
  onClose,
}) => {
  const activeSlot =
    slots.find((s) => s.profile.id === activeSlotId) ?? slots[0];
  const profile = activeSlot.profile;
  const face = profile.miiFace;

  const [tab, setTab] = useState<StudioTab>('head');
  const [headZoom, setHeadZoom] = useState<boolean>(true);
  const [previewActivity, setPreviewActivity] =
    useState<DesktopActivityKind>('none');
  const [outfitName, setOutfitName] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const faceImgRef = useRef<HTMLImageElement | null>(null);
  const shirtImgRef = useRef<HTMLImageElement | null>(null);
  const pantsImgRef = useRef<HTMLImageElement | null>(null);

  // Auto-zoom onto head when switching to face/hair/jewelry tabs, zoom out for body/outfit tabs
  const handleTabChange = (next: StudioTab) => {
    setTab(next);
    setHeadZoom(FACE_ZOOM_TABS.has(next));
    if (FACE_ZOOM_TABS.has(next)) {
      setPreviewActivity('none');
    }
  };

  const updateFace = (patch: Partial<MiiFaceConfig>) => {
    onChangeProfile({
      ...profile,
      faceMode: 'mii',
      miiFace: { ...profile.miiFace, ...patch },
    });
  };

  const activeFaceSrc =
    profile.facePresetId === 'custom' && profile.customFaceDataUrl
      ? profile.customFaceDataUrl
      : (PRESET_FACES.find((f) => f.id === profile.facePresetId)?.src ??
        PRESET_FACES[0].src);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = activeFaceSrc;
    img.onload = () => {
      faceImgRef.current = img;
    };
  }, [activeFaceSrc]);

  useEffect(() => {
    if (!profile.shirtTextureDataUrl) {
      shirtImgRef.current = null;
      return;
    }
    const img = new Image();
    img.src = profile.shirtTextureDataUrl;
    img.onload = () => {
      shirtImgRef.current = img;
    };
  }, [profile.shirtTextureDataUrl]);

  useEffect(() => {
    if (!profile.pantsTextureDataUrl) {
      pantsImgRef.current = null;
      return;
    }
    const img = new Image();
    img.src = profile.pantsTextureDataUrl;
    img.onload = () => {
      pantsImgRef.current = img;
    };
  }, [profile.pantsTextureDataUrl]);

  // Smooth live animated Mii preview with dynamic blink & head close-up zoom!
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();

    const loop = (now: number) => {
      const t = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = 220;
      const h = 256;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Gentle periodic blink in studio preview
      const blinkCycle = t % 4.2;
      const blink =
        blinkCycle > 3.95
          ? Math.sin(((blinkCycle - 3.95) / 0.25) * Math.PI)
          : 0;

      const isZoomed = headZoom && previewActivity === 'none';
      const scale = isZoomed ? 1.85 : 1.08;
      const anchorY = isZoomed ? h + 132 : h - 22;

      drawMiiBuddy(
        ctx,
        profile,
        {
          x: w / 2,
          y: anchorY,
          groundY: anchorY,
          facing: 1,
          scale,
          walkPhase: 0,
          isWalking: false,
          isSitting: false,
          isSleeping: false,
          isPickedUp: false,
          isEating: false,
          chewPhase: 0,
          waveTimer: !isZoomed && previewActivity === 'none' ? 1 : 0,
          blushAmount: 0,
          squashX: 1,
          squashY: 1,
          headTilt: Math.sin(t * 1.2) * (isZoomed ? 0.02 : 0.04),
          lookX: Math.sin(t * 0.7) * 0.25,
          lookY: Math.cos(t * 0.5) * 0.12,
          blinkAmount: blink,
          mood: 'happy',
          hygiene: 100,
          hunger: 100,
          time: t,
          dragVelX: 0,
          activity: isZoomed ? 'none' : previewActivity,
          beatPhase: (t * 1.8) % 1,
        },
        {
          face: faceImgRef.current,
          shirt: shirtImgRef.current,
          pants: pantsImgRef.current,
        }
      );

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [profile, previewActivity, headZoom]);

  const handleFaceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Bitte JPG, PNG oder WebP wählen.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!rawUrl) return;
      const img = new Image();
      img.onload = () => {
        const size = 280;
        const off = document.createElement('canvas');
        off.width = size;
        off.height = size;
        const octx = off.getContext('2d');
        if (!octx) return;

        const minSide = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = (img.naturalWidth - minSide) / 2;
        const sy = (img.naturalHeight - minSide) / 2;
        octx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const compressed = off.toDataURL('image/jpeg', 0.82);
        onChangeProfile({
          ...profile,
          faceMode: 'photo',
          facePresetId: 'custom',
          customFaceDataUrl: compressed,
          crop: { scale: 1.35, offsetX: 0, offsetY: 0 },
        });
      };
      img.onerror = () => setUploadError('Bild konnte nicht geladen werden.');
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const panelCardClass = darkMode
    ? 'rounded-2xl border-2 border-slate-700/80 bg-[#1B2432]/95 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
    : 'rounded-2xl border-2 border-[#C8DAE6] bg-white/95 p-3.5 shadow-[0_2px_0_rgba(148,179,199,0.35)]';

  const tabs: { id: StudioTab; label: string }[] = [
    { id: 'head', label: 'Kopf' },
    { id: 'hair', label: 'Haare' },
    { id: 'brows', label: 'Brauen' },
    { id: 'eyes', label: 'Augen' },
    { id: 'nose', label: 'Nase' },
    { id: 'mouth', label: 'Mund' },
    { id: 'beard', label: 'Bart' },
    { id: 'jewelry', label: 'Brille' },
    { id: 'outfit', label: 'Outfit' },
    { id: 'paint', label: 'Malen' },
    { id: 'outfits', label: `Looks (${savedOutfits.length})` },
    { id: 'miis', label: `Miis (${slots.length})` },
  ];

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-2.5 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Mii-Kanal Werkstatt"
    >
      <div
        className={`flex max-h-[92vh] w-full max-w-[1040px] flex-col overflow-hidden rounded-[26px] border-2 shadow-[0_28px_70px_-14px_rgba(2,6,23,0.65)] ${
          darkMode
            ? 'border-[#334861] bg-gradient-to-b from-[#172130] to-[#111824] text-slate-100'
            : 'border-[#9CC3D9] bg-gradient-to-b from-[#F4FAFD] via-[#E8F3F8] to-[#DCEAF2] text-slate-800'
        }`}
      >
        {/* WII / WII U TOP GLOSSY CATEGORY RIBBON (Iconic Wii Mii Channel Style!) */}
        <div
          className={`flex items-center gap-2 border-b-2 px-3.5 py-2.5 ${
            darkMode
              ? 'border-[#2B3D54] bg-gradient-to-b from-[#233246] via-[#1C2839] to-[#16202F]'
              : 'border-[#B6D2E3] bg-gradient-to-b from-[#FFFFFF] via-[#EDF5FA] to-[#D7E8F2]'
          }`}
        >
          <div className="flex flex-1 items-center gap-1.5 overflow-x-auto pb-0.5">
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTabChange(t.id)}
                  className={`flex min-w-[62px] flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-2 py-1.5 transition-all shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#059669] bg-gradient-to-b from-[#34D399] via-[#10B981] to-[#059669] text-white shadow-[0_2px_6px_rgba(5,150,105,0.4),inset_0_1px_0_rgba(255,255,255,0.45)]'
                      : darkMode
                        ? 'border-[#33465E] bg-gradient-to-b from-[#27364A] to-[#1D293A] text-slate-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:border-sky-400/70 hover:text-white'
                        : 'border-[#BBD2E0] bg-gradient-to-b from-white via-[#F6FAFC] to-[#E2EEF5] text-slate-600 shadow-[0_1px_0_#BBD2E0,inset_0_1px_0_#FFFFFF] hover:border-[#38BDF8] hover:text-sky-800'
                  }`}
                >
                  <WiiTabIcon id={t.id} active={active} />
                  <span className="text-[10px] font-bold tracking-tight whitespace-nowrap leading-none">
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Quick Actions (Wii Glossy Randomize + Close) */}
          <div className="flex items-center gap-1.5 pl-1 shrink-0">
            <button
              type="button"
              onClick={() => onChangeProfile(randomizeMiiProfile(profile))}
              className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                darkMode
                  ? 'border-sky-400/60 bg-gradient-to-b from-sky-500/30 to-sky-600/20 text-sky-200 hover:from-sky-500/40'
                  : 'border-[#38BDF8] bg-gradient-to-b from-white to-[#E0F2FE] text-sky-800 shadow-[0_2px_0_#7DD3FC] hover:to-[#BAE6FD]'
              }`}
              title="Zufälligen Mii würfeln"
            >
              <Dices className="h-4 w-4" />
              Zufall
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 transition-colors cursor-pointer ${
                darkMode
                  ? 'border-slate-600 bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                  : 'border-[#C1D5E3] bg-gradient-to-b from-white to-[#E6F0F6] text-slate-600 hover:text-slate-900'
              }`}
              aria-label="Schließen"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Wii / Switch Studio Body: Left Pedestal Stage + Right Bevelled Workbench */}
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-hidden p-4 sm:p-5 md:grid-cols-[252px_1fr]">
          {/* Left Sticky Wii Mii Stage Pedestal */}
          <div className="flex flex-col items-center overflow-y-auto pr-1">
            <div
              className={`relative flex h-[272px] w-[238px] shrink-0 items-center justify-center overflow-hidden rounded-[22px] border-2 ${
                darkMode
                  ? 'border-[#31455E] bg-[radial-gradient(circle_at_50%_35%,#26384F_0%,#182332_68%,#111924_100%)] shadow-[inset_0_2px_12px_rgba(255,255,255,0.06)]'
                  : 'border-[#B6D2E3] bg-[radial-gradient(circle_at_50%_32%,#FFFFFF_0%,#EEF7FC_58%,#D6E9F4_100%)] shadow-[inset_0_2px_10px_rgba(255,255,255,0.9)]'
              }`}
            >
              {/* Soft Wii studio floor spotlight ring */}
              <div
                className={`pointer-events-none absolute bottom-5 h-7 w-36 rounded-full blur-md ${
                  darkMode ? 'bg-sky-400/15' : 'bg-sky-500/15'
                }`}
              />
              <canvas
                ref={previewCanvasRef}
                style={{ width: 220, height: 256 }}
                className="relative z-10 block"
              />
              {/* Glossy Wii Zoom Toggle */}
              <button
                type="button"
                onClick={() => {
                  setHeadZoom((z) => !z);
                  setPreviewActivity('none');
                }}
                className={`absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                  darkMode
                    ? 'border-slate-500/80 bg-slate-900/80 text-slate-100 hover:border-sky-400'
                    : 'border-[#B6D2E3] bg-gradient-to-b from-white to-[#EAF4FA] text-slate-700 shadow-sm hover:border-[#38BDF8]'
                }`}
                title={headZoom ? 'Ganzkörper zeigen' : 'Nahaufnahme Kopf'}
              >
                {headZoom ? (
                  <>
                    <ZoomOut className="h-3.5 w-3.5" />
                    Körper
                  </>
                ) : (
                  <>
                    <ZoomIn className="h-3.5 w-3.5" />
                    Kopf
                  </>
                )}
              </button>
            </div>

            {/* Name quick input */}
            <div className="mt-3 w-full">
              <label
                htmlFor="studio-mii-name"
                className={`block text-[11px] font-semibold ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Mii-Name
              </label>
              <input
                id="studio-mii-name"
                type="text"
                maxLength={18}
                value={profile.name}
                onChange={(e) =>
                  onChangeProfile({ ...profile, name: e.target.value })
                }
                className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-sm font-semibold focus:border-sky-500 focus:outline-none ${
                  darkMode
                    ? 'border-slate-700 bg-[#1F242E] text-slate-100 placeholder:text-slate-500'
                    : 'border-slate-300 bg-white text-slate-900'
                }`}
              />
            </div>

            {/* Mii Face vs Photo Mode Toggle */}
            <div className="mt-3 w-full">
              <div
                className={`grid grid-cols-2 rounded-lg p-1 ${
                  darkMode
                    ? 'border border-slate-800 bg-[#12151B]'
                    : 'bg-slate-200/80'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onChangeProfile({ ...profile, faceMode: 'mii' })}
                  className={`rounded-md py-1 text-[11px] font-semibold transition-colors ${
                    profile.faceMode !== 'photo'
                      ? darkMode
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-white text-slate-900 shadow-sm'
                      : darkMode
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-600'
                  }`}
                >
                  Mii-Gesicht
                </button>
                <button
                  type="button"
                  onClick={() => onChangeProfile({ ...profile, faceMode: 'photo' })}
                  className={`inline-flex items-center justify-center gap-1 rounded-md py-1 text-[11px] font-semibold transition-colors ${
                    profile.faceMode === 'photo'
                      ? darkMode
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-white text-slate-900 shadow-sm'
                      : darkMode
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-600'
                  }`}
                >
                  <Camera className="h-3 w-3" />
                  Foto
                </button>
              </div>
            </div>

            {/* Pose test strip */}
            <div className="mt-3 w-full">
              <span
                className={`block text-[11px] font-semibold ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Aktion testen
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-1">
                {(
                  [
                    ['none', 'Winken'],
                    ['video', 'Popcorn'],
                    ['doc', 'Buch'],
                    ['mail', 'Stift'],
                    ['music', 'Tanz'],
                  ] as const
                ).map(([act, label]) => (
                  <button
                    key={act}
                    type="button"
                    onClick={() => {
                      setPreviewActivity(act);
                      if (act !== 'none') setHeadZoom(false);
                    }}
                    className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                      previewActivity === act
                        ? darkMode
                          ? 'border-sky-500 bg-sky-500 text-slate-950'
                          : 'border-[#2B8AE2] bg-[#2B8AE2] text-white'
                        : darkMode
                          ? 'border-slate-700/80 bg-[#1F242E] text-slate-300 hover:border-slate-600 hover:bg-[#272E3C]'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Scrollable Editor Panel */}
          <div className="min-w-0 overflow-y-auto pr-1 space-y-4">
            {/* ==================== TAB: KOPF & HAUT ==================== */}
            {tab === 'head' && (
              <div className="space-y-4">
                {profile.faceMode === 'photo' ? (
                  <div className={panelCardClass + ' space-y-3'}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold">Foto-Gesicht</h3>
                        <p className="text-xs opacity-70">
                          Lade ein eigenes Foto hoch oder wechsle links wieder zum echten Mii-Gesicht.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2B8AE2] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E72C2]"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Foto hochladen
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFaceUpload}
                        className="hidden"
                      />
                    </div>
                    {uploadError && (
                      <p className="text-xs text-rose-400">{uploadError}</p>
                    )}
                    <div className="grid grid-cols-5 gap-2">
                      {PRESET_FACES.map((pf) => (
                        <button
                          key={pf.id}
                          type="button"
                          onClick={() =>
                            onChangeProfile({
                              ...profile,
                              faceMode: 'photo',
                              facePresetId: pf.id,
                              skinTone: pf.skinTone,
                              crop: { ...pf.defaultCrop },
                            })
                          }
                          className={`flex flex-col items-center rounded-lg border p-1.5 ${
                            profile.facePresetId === pf.id
                              ? 'border-sky-400 bg-sky-500/20'
                              : darkMode
                                ? 'border-slate-700 bg-[#181B22]'
                                : 'border-slate-200 bg-slate-50'
                          }`}
                        >
                          <img
                            src={pf.src}
                            alt={pf.label}
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 rounded-full object-cover"
                          />
                          <span className="mt-1 truncate text-[11px] font-medium">
                            {pf.label}
                          </span>
                        </button>
                      ))}
                      {profile.customFaceDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            onChangeProfile({
                              ...profile,
                              faceMode: 'photo',
                              facePresetId: 'custom',
                            })
                          }
                          className={`flex flex-col items-center rounded-lg border p-1.5 ${
                            profile.facePresetId === 'custom'
                              ? 'border-sky-400 bg-sky-500/20'
                              : darkMode
                                ? 'border-slate-700 bg-[#181B22]'
                                : 'border-slate-200 bg-slate-50'
                          }`}
                        >
                          <img
                            src={profile.customFaceDataUrl}
                            alt="Eigenes"
                            className="h-10 w-10 rounded-full object-cover"
                          />
                          <span className="mt-1 text-[11px] font-medium">Eigenes</span>
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1">
                      <SliderControl
                        label="Foto-Zoom"
                        value={profile.crop.scale}
                        min={1.0}
                        max={2.4}
                        step={0.05}
                        displayValue={`${Math.round(profile.crop.scale * 100)}%`}
                        darkMode={darkMode}
                        onChange={(v) =>
                          onChangeProfile({
                            ...profile,
                            crop: { ...profile.crop, scale: v },
                          })
                        }
                      />
                      <SliderControl
                        label="Foto-Höhe"
                        value={profile.crop.offsetY}
                        min={-0.35}
                        max={0.35}
                        step={0.02}
                        displayValue={`${Math.round(profile.crop.offsetY * 100)}`}
                        darkMode={darkMode}
                        onChange={(v) =>
                          onChangeProfile({
                            ...profile,
                            crop: { ...profile.crop, offsetY: v },
                          })
                        }
                      />
                      <SliderControl
                        label="Links / Rechts"
                        value={profile.crop.offsetX}
                        min={-0.35}
                        max={0.35}
                        step={0.02}
                        displayValue={`${Math.round(profile.crop.offsetX * 100)}`}
                        darkMode={darkMode}
                        onChange={(v) =>
                          onChangeProfile({
                            ...profile,
                            crop: { ...profile.crop, offsetX: v },
                          })
                        }
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className={panelCardClass + ' space-y-3'}>
                      <span className="block text-xs font-bold">
                        Gesichtsform ({HEAD_SHAPES.length})
                      </span>
                      <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                        {HEAD_SHAPES.map((hs) => (
                          <MiiPartThumb
                            key={hs.id}
                            category="headShape"
                            itemId={hs.id}
                            label={hs.label}
                            selected={face.headShape === hs.id}
                            profile={profile}
                            darkMode={darkMode}
                            onClick={() => updateFace({ headShape: hs.id as HeadShapeId })}
                          />
                        ))}
                      </div>
                    </div>

                    <div className={panelCardClass}>
                      <ColorPaletteRow
                        label={`Hautfarbe (${SKIN_TONES.length} Töne + Frei)`}
                        colors={SKIN_TONES}
                        value={profile.skinTone}
                        darkMode={darkMode}
                        onChange={(skinTone) =>
                          onChangeProfile({ ...profile, skinTone })
                        }
                      />
                    </div>

                    <div className={panelCardClass + ' space-y-3'}>
                      <span className="block text-xs font-bold">
                        Wangen, Sommersprossen &amp; Falten ({FACE_DETAILS.length})
                      </span>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                        {FACE_DETAILS.map((fd) => (
                          <MiiPartThumb
                            key={fd.id}
                            category="faceDetail"
                            itemId={fd.id}
                            label={fd.label}
                            selected={face.faceDetail === fd.id}
                            profile={profile}
                            darkMode={darkMode}
                            onClick={() =>
                              updateFace({ faceDetail: fd.id as FaceDetailId })
                            }
                          />
                        ))}
                      </div>
                    </div>

                    <div className={panelCardClass + ' space-y-3'}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold">Schönheitsfleck (Muttermal)</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateFace({ moleEnabled: !face.moleEnabled })
                          }
                          className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                            face.moleEnabled
                              ? 'bg-sky-500 text-slate-950'
                              : darkMode
                                ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {face.moleEnabled ? 'Aktiv' : 'Aus'}
                        </button>
                      </div>
                      {face.moleEnabled && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <SliderControl
                            label="Links / Rechts"
                            value={face.moleX}
                            min={-20}
                            max={20}
                            step={1}
                            displayValue={`${face.moleX}`}
                            darkMode={darkMode}
                            onChange={(moleX) => updateFace({ moleX })}
                          />
                          <SliderControl
                            label="Höhe"
                            value={face.moleY}
                            min={-14}
                            max={26}
                            step={1}
                            displayValue={`${face.moleY}`}
                            darkMode={darkMode}
                            onChange={(moleY) => updateFace({ moleY })}
                          />
                          <SliderControl
                            label="Größe"
                            value={face.moleSize}
                            min={1.0}
                            max={3.4}
                            step={0.2}
                            displayValue={face.moleSize.toFixed(1)}
                            darkMode={darkMode}
                            onChange={(moleSize) => updateFace({ moleSize })}
                          />
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ==================== TAB: HAARE ==================== */}
            {tab === 'hair' && (
              <div className="space-y-4">
                <div className={panelCardClass + ' space-y-3'}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">
                      Frisur ({HAIR_STYLES.length} Styles)
                    </span>
                    <button
                      type="button"
                      onClick={() => updateFace({ hairFlip: !face.hairFlip })}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        face.hairFlip
                          ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                          : darkMode
                            ? 'border-slate-700 bg-[#161920] text-slate-300 hover:border-slate-500'
                            : 'border-slate-300 bg-slate-50 text-slate-700'
                      }`}
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" />
                      Scheitel spiegeln
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {HAIR_STYLES.map((hs) => (
                      <MiiPartThumb
                        key={hs.id}
                        category="hair"
                        itemId={hs.id}
                        label={hs.label}
                        selected={profile.hairStyle === hs.id}
                        profile={profile}
                        darkMode={darkMode}
                        onClick={() =>
                          onChangeProfile({
                            ...profile,
                            hairStyle: hs.id as HairStyleId,
                          })
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className={panelCardClass}>
                  <ColorPaletteRow
                    label={`Haarfarbe (${HAIR_COLORS.length} Farben + Frei)`}
                    colors={HAIR_COLORS}
                    value={profile.hairColor}
                    darkMode={darkMode}
                    onChange={(hairColor) =>
                      onChangeProfile({
                        ...profile,
                        hairColor,
                        miiFace: {
                          ...profile.miiFace,
                          eyebrowColor: hairColor,
                          facialHairColor: hairColor,
                        },
                      })
                    }
                  />
                </div>
              </div>
            )}

            {/* ==================== TAB: AUGENBRAUEN ==================== */}
            {tab === 'brows' && (
              <div className="space-y-4">
                <div className={panelCardClass + ' space-y-3'}>
                  <span className="block text-xs font-bold">
                    Augenbrauen ({EYEBROW_STYLES.length} Formen)
                  </span>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                    {EYEBROW_STYLES.map((eb) => (
                      <MiiPartThumb
                        key={eb.id}
                        category="eyebrow"
                        itemId={eb.id}
                        label={eb.label}
                        selected={face.eyebrowStyle === eb.id}
                        profile={profile}
                        darkMode={darkMode}
                        onClick={() =>
                          updateFace({ eyebrowStyle: eb.id as EyebrowStyleId })
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className={panelCardClass}>
                  <ColorPaletteRow
                    label="Brauenfarbe"
                    colors={HAIR_COLORS}
                    value={face.eyebrowColor}
                    darkMode={darkMode}
                    extraAction={
                      <button
                        type="button"
                        onClick={() =>
                          updateFace({ eyebrowColor: profile.hairColor })
                        }
                        className="text-[11px] font-semibold text-sky-400 hover:underline"
                      >
                        Wie Haare
                      </button>
                    }
                    onChange={(eyebrowColor) => updateFace({ eyebrowColor })}
                  />
                </div>

                <div className={panelCardClass + ' space-y-3'}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Position &amp; Form</span>
                    <button
                      type="button"
                      onClick={() => {
                        const d = createDefaultMiiFace(0);
                        updateFace({
                          eyebrowY: d.eyebrowY,
                          eyebrowSpacing: d.eyebrowSpacing,
                          eyebrowSize: d.eyebrowSize,
                          eyebrowRotation: d.eyebrowRotation,
                        });
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-sky-400"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Standard
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <SliderControl
                      label="Höhe"
                      value={face.eyebrowY}
                      min={-9}
                      max={6}
                      step={0.5}
                      displayValue={`${face.eyebrowY}`}
                      darkMode={darkMode}
                      onChange={(eyebrowY) => updateFace({ eyebrowY })}
                    />
                    <SliderControl
                      label="Abstand"
                      value={face.eyebrowSpacing}
                      min={8}
                      max={18}
                      step={0.5}
                      displayValue={`${face.eyebrowSpacing}`}
                      darkMode={darkMode}
                      onChange={(eyebrowSpacing) => updateFace({ eyebrowSpacing })}
                    />
                    <SliderControl
                      label="Größe"
                      value={face.eyebrowSize}
                      min={0.65}
                      max={1.45}
                      step={0.05}
                      displayValue={`${Math.round(face.eyebrowSize * 100)}%`}
                      darkMode={darkMode}
                      onChange={(eyebrowSize) => updateFace({ eyebrowSize })}
                    />
                    <SliderControl
                      label="Neigung / Winkel"
                      value={face.eyebrowRotation}
                      min={-0.5}
                      max={0.5}
                      step={0.04}
                      displayValue={`${Math.round(face.eyebrowRotation * 57)}°`}
                      darkMode={darkMode}
                      onChange={(eyebrowRotation) => updateFace({ eyebrowRotation })}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB: AUGEN ==================== */}
            {tab === 'eyes' && (
              <div className="space-y-4">
                <div className={panelCardClass + ' space-y-3'}>
                  <span className="block text-xs font-bold">
                    Augenform ({EYE_STYLES.length} Styles)
                  </span>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {EYE_STYLES.map((es) => (
                      <MiiPartThumb
                        key={es.id}
                        category="eye"
                        itemId={es.id}
                        label={es.label}
                        selected={face.eyeStyle === es.id}
                        profile={profile}
                        darkMode={darkMode}
                        onClick={() => updateFace({ eyeStyle: es.id as EyeStyleId })}
                      />
                    ))}
                  </div>
                </div>

                <div className={panelCardClass}>
                  <ColorPaletteRow
                    label={`Augenfarbe (${EYE_COLORS.length} Farben + Frei)`}
                    colors={EYE_COLORS}
                    value={face.eyeColor}
                    darkMode={darkMode}
                    onChange={(eyeColor) => updateFace({ eyeColor })}
                  />
                </div>

                <div className={panelCardClass + ' space-y-3'}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Position &amp; Größe</span>
                    <button
                      type="button"
                      onClick={() => {
                        const d = createDefaultMiiFace(0);
                        updateFace({
                          eyeY: d.eyeY,
                          eyeSpacing: d.eyeSpacing,
                          eyeSize: d.eyeSize,
                          eyeRotation: d.eyeRotation,
                        });
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-sky-400"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Standard
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <SliderControl
                      label="Höhe"
                      value={face.eyeY}
                      min={-8}
                      max={8}
                      step={0.5}
                      displayValue={`${face.eyeY}`}
                      darkMode={darkMode}
                      onChange={(eyeY) => updateFace({ eyeY })}
                    />
                    <SliderControl
                      label="Abstand"
                      value={face.eyeSpacing}
                      min={8}
                      max={18}
                      step={0.5}
                      displayValue={`${face.eyeSpacing}`}
                      darkMode={darkMode}
                      onChange={(eyeSpacing) => updateFace({ eyeSpacing })}
                    />
                    <SliderControl
                      label="Größe"
                      value={face.eyeSize}
                      min={0.65}
                      max={1.45}
                      step={0.05}
                      displayValue={`${Math.round(face.eyeSize * 100)}%`}
                      darkMode={darkMode}
                      onChange={(eyeSize) => updateFace({ eyeSize })}
                    />
                    <SliderControl
                      label="Neigung"
                      value={face.eyeRotation}
                      min={-0.45}
                      max={0.45}
                      step={0.03}
                      displayValue={`${Math.round(face.eyeRotation * 57)}°`}
                      darkMode={darkMode}
                      onChange={(eyeRotation) => updateFace({ eyeRotation })}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB: NASE ==================== */}
            {tab === 'nose' && (
              <div className="space-y-4">
                <div className={panelCardClass + ' space-y-3'}>
                  <span className="block text-xs font-bold">
                    Nasenform ({NOSE_STYLES.length} Styles)
                  </span>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {NOSE_STYLES.map((ns) => (
                      <MiiPartThumb
                        key={ns.id}
                        category="nose"
                        itemId={ns.id}
                        label={ns.label}
                        selected={face.noseStyle === ns.id}
                        profile={profile}
                        darkMode={darkMode}
                        onClick={() => updateFace({ noseStyle: ns.id as NoseStyleId })}
                      />
                    ))}
                  </div>
                </div>

                <div className={panelCardClass + ' grid grid-cols-1 gap-3 sm:grid-cols-2'}>
                  <SliderControl
                    label="Höhe"
                    value={face.noseY}
                    min={-6}
                    max={8}
                    step={0.5}
                    displayValue={`${face.noseY}`}
                    darkMode={darkMode}
                    onChange={(noseY) => updateFace({ noseY })}
                  />
                  <SliderControl
                    label="Größe"
                    value={face.noseSize}
                    min={0.65}
                    max={1.45}
                    step={0.05}
                    displayValue={`${Math.round(face.noseSize * 100)}%`}
                    darkMode={darkMode}
                    onChange={(noseSize) => updateFace({ noseSize })}
                  />
                </div>
              </div>
            )}

            {/* ==================== TAB: MUND ==================== */}
            {tab === 'mouth' && (
              <div className="space-y-4">
                <div className={panelCardClass + ' space-y-3'}>
                  <span className="block text-xs font-bold">
                    Mundform ({MOUTH_STYLES.length} Styles)
                  </span>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {MOUTH_STYLES.map((ms) => (
                      <MiiPartThumb
                        key={ms.id}
                        category="mouth"
                        itemId={ms.id}
                        label={ms.label}
                        selected={face.mouthStyle === ms.id}
                        profile={profile}
                        darkMode={darkMode}
                        onClick={() =>
                          updateFace({ mouthStyle: ms.id as MouthStyleId })
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className={panelCardClass}>
                  <ColorPaletteRow
                    label="Lippenfarbe"
                    colors={MOUTH_COLORS}
                    value={face.mouthColor}
                    darkMode={darkMode}
                    onChange={(mouthColor) => updateFace({ mouthColor })}
                  />
                </div>

                <div className={panelCardClass + ' grid grid-cols-1 gap-3 sm:grid-cols-2'}>
                  <SliderControl
                    label="Höhe"
                    value={face.mouthY}
                    min={-6}
                    max={8}
                    step={0.5}
                    displayValue={`${face.mouthY}`}
                    darkMode={darkMode}
                    onChange={(mouthY) => updateFace({ mouthY })}
                  />
                  <SliderControl
                    label="Größe"
                    value={face.mouthSize}
                    min={0.65}
                    max={1.45}
                    step={0.05}
                    displayValue={`${Math.round(face.mouthSize * 100)}%`}
                    darkMode={darkMode}
                    onChange={(mouthSize) => updateFace({ mouthSize })}
                  />
                </div>
              </div>
            )}

            {/* ==================== TAB: BART ==================== */}
            {tab === 'beard' && (
              <div className="space-y-4">
                <div className={panelCardClass + ' space-y-3'}>
                  <span className="block text-xs font-bold">
                    Schnurrbart ({MUSTACHE_STYLES.length})
                  </span>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {MUSTACHE_STYLES.map((ms) => (
                      <MiiPartThumb
                        key={ms.id}
                        category="mustache"
                        itemId={ms.id}
                        label={ms.label}
                        selected={face.mustacheStyle === ms.id}
                        profile={profile}
                        darkMode={darkMode}
                        onClick={() =>
                          updateFace({ mustacheStyle: ms.id as MustacheStyleId })
                        }
                      />
                    ))}
                  </div>
                  {face.mustacheStyle !== 'none' && (
                    <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                      <SliderControl
                        label="Schnurrbart-Höhe"
                        value={face.mustacheY}
                        min={-4}
                        max={6}
                        step={0.5}
                        displayValue={`${face.mustacheY}`}
                        darkMode={darkMode}
                        onChange={(mustacheY) => updateFace({ mustacheY })}
                      />
                      <SliderControl
                        label="Schnurrbart-Größe"
                        value={face.mustacheSize}
                        min={0.7}
                        max={1.4}
                        step={0.05}
                        displayValue={`${Math.round(face.mustacheSize * 100)}%`}
                        darkMode={darkMode}
                        onChange={(mustacheSize) => updateFace({ mustacheSize })}
                      />
                    </div>
                  )}
                </div>

                <div className={panelCardClass + ' space-y-3'}>
                  <span className="block text-xs font-bold">
                    Kinnbart &amp; Vollbart ({BEARD_STYLES.length})
                  </span>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                    {BEARD_STYLES.map((bs) => (
                      <MiiPartThumb
                        key={bs.id}
                        category="beard"
                        itemId={bs.id}
                        label={bs.label}
                        selected={face.beardStyle === bs.id}
                        profile={profile}
                        darkMode={darkMode}
                        onClick={() =>
                          updateFace({ beardStyle: bs.id as BeardStyleId })
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className={panelCardClass}>
                  <ColorPaletteRow
                    label="Bartfarbe"
                    colors={HAIR_COLORS}
                    value={face.facialHairColor}
                    darkMode={darkMode}
                    extraAction={
                      <button
                        type="button"
                        onClick={() =>
                          updateFace({ facialHairColor: profile.hairColor })
                        }
                        className="text-[11px] font-semibold text-sky-400 hover:underline"
                      >
                        Wie Haare
                      </button>
                    }
                    onChange={(facialHairColor) => updateFace({ facialHairColor })}
                  />
                </div>
              </div>
            )}

            {/* ==================== TAB: SCHMUCK, BRILLE & HÜTE ==================== */}
            {tab === 'jewelry' && (
              <div className="space-y-4">
                <div className={panelCardClass + ' space-y-3'}>
                  <span className="block text-xs font-bold">
                    Ohrringe &amp; Piercings ({EARRING_STYLES.length})
                  </span>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                    {EARRING_STYLES.map((es) => (
                      <MiiPartThumb
                        key={es.id}
                        category="earrings"
                        itemId={es.id}
                        label={es.label}
                        selected={profile.earrings === es.id}
                        profile={profile}
                        darkMode={darkMode}
                        onClick={() =>
                          onChangeProfile({
                            ...profile,
                            earrings: es.id as EarringStyleId,
                          })
                        }
                      />
                    ))}
                  </div>
                  {profile.earrings !== 'none' && (
                    <ColorPaletteRow
                      label="Schmuck-Farbe (Ohrringe / Piercing)"
                      colors={JEWELRY_COLORS}
                      value={profile.earringsColor}
                      darkMode={darkMode}
                      onChange={(earringsColor) =>
                        onChangeProfile({ ...profile, earringsColor })
                      }
                    />
                  )}
                </div>

                <div className={panelCardClass + ' space-y-3'}>
                  <span className="block text-xs font-bold">
                    Halsketten &amp; Schals ({NECKLACE_STYLES.length})
                  </span>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {NECKLACE_STYLES.map((ns) => (
                      <MiiPartThumb
                        key={ns.id}
                        category="necklace"
                        itemId={ns.id}
                        label={ns.label}
                        selected={profile.necklace === ns.id}
                        profile={profile}
                        darkMode={darkMode}
                        onClick={() =>
                          onChangeProfile({
                            ...profile,
                            necklace: ns.id as NecklaceStyleId,
                          })
                        }
                      />
                    ))}
                  </div>
                  {profile.necklace !== 'none' && (
                    <ColorPaletteRow
                      label="Ketten- / Schalfarbe"
                      colors={JEWELRY_COLORS}
                      value={profile.necklaceColor}
                      darkMode={darkMode}
                      onChange={(necklaceColor) =>
                        onChangeProfile({ ...profile, necklaceColor })
                      }
                    />
                  )}
                </div>

                <div className={panelCardClass + ' space-y-3'}>
                  <span className="block text-xs font-bold">
                    Brillen ({GLASSES_OPTIONS.length})
                  </span>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                    {GLASSES_OPTIONS.map((g) => (
                      <MiiPartThumb
                        key={g.id}
                        category="glasses"
                        itemId={g.id}
                        label={g.label}
                        selected={profile.glasses === g.id}
                        profile={profile}
                        darkMode={darkMode}
                        onClick={() =>
                          onChangeProfile({
                            ...profile,
                            glasses: g.id as GlassesId,
                          })
                        }
                      />
                    ))}
                  </div>
                  {profile.glasses !== 'none' && (
                    <ColorPaletteRow
                      label="Brillenfassung"
                      colors={GLASSES_COLORS}
                      value={profile.glassesColor}
                      darkMode={darkMode}
                      onChange={(glassesColor) =>
                        onChangeProfile({ ...profile, glassesColor })
                      }
                    />
                  )}
                </div>

                <div className={panelCardClass + ' space-y-3'}>
                  <span className="block text-xs font-bold">
                    Kopfbedeckung &amp; Extras ({HATS.length})
                  </span>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {HATS.map((h) => (
                      <MiiPartThumb
                        key={h.id}
                        category="hat"
                        itemId={h.id}
                        label={h.label}
                        selected={profile.hat === h.id}
                        profile={profile}
                        darkMode={darkMode}
                        onClick={() =>
                          onChangeProfile({ ...profile, hat: h.id as HatId })
                        }
                      />
                    ))}
                  </div>
                  {profile.hat !== 'none' &&
                    profile.hat !== 'crown' &&
                    profile.hat !== 'halo' && (
                      <ColorPaletteRow
                        label="Hut- / Zubehörfarbe"
                        colors={HAT_COLORS}
                        value={profile.hatColor}
                        darkMode={darkMode}
                        onChange={(hatColor) =>
                          onChangeProfile({ ...profile, hatColor })
                        }
                      />
                    )}
                </div>
              </div>
            )}

            {/* ==================== TAB: KÖRPER & OUTFIT (ALL ERAS + BAGGY JEANS) ==================== */}
            {tab === 'outfit' && (
              <div className="space-y-4">
                {/* 1-Click Curated Era Outfits */}
                <div className={panelCardClass + ' space-y-2.5'}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">
                      Fertige Ära-Outfits (1-Klick)
                    </span>
                    <span className="text-[11px] opacity-65">
                      70er · 80er · 90er · Y2K · Modern
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {CURATED_ERA_OUTFITS.map((eo) => {
                      const topHex =
                        SHIRT_COLORS.find((s) => s.id === eo.shirtColor)
                          ?.primary ?? '#2B8AE2';
                      const active =
                        profile.topStyle === eo.topStyle &&
                        profile.shirtColor === eo.shirtColor &&
                        profile.pantsStyle === eo.pantsStyle &&
                        profile.pantsColor.toLowerCase() ===
                          eo.pantsColor.toLowerCase() &&
                        !profile.shirtTextureDataUrl;
                      return (
                        <button
                          key={eo.id}
                          type="button"
                          onClick={() =>
                            onChangeProfile({
                              ...profile,
                              topStyle: eo.topStyle,
                              shirtColor: eo.shirtColor,
                              pantsStyle: eo.pantsStyle,
                              pantsColor: eo.pantsColor,
                              shoesStyle: eo.shoesStyle,
                              shoesColor: eo.shoesColor,
                              shirtTextureDataUrl: null,
                              pantsTextureDataUrl: null,
                            })
                          }
                          className={`flex flex-col items-start rounded-xl border-2 px-2.5 py-2 text-left transition-all cursor-pointer ${
                            active
                              ? darkMode
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                                : 'border-[#10B981] bg-[#D1FAE5]/80 text-emerald-950 shadow-[0_2px_0_#059669]'
                              : darkMode
                                ? 'border-slate-700/80 bg-[#151D29] text-slate-200 hover:border-sky-400/60'
                                : 'border-[#CBD5E1] bg-gradient-to-b from-white to-[#F1F5F9] text-slate-800 hover:border-[#38BDF8]'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <div className="flex items-center gap-1">
                              <span
                                className="h-3.5 w-3.5 rounded-full border border-black/20"
                                style={{ backgroundColor: topHex }}
                              />
                              <span
                                className="h-3.5 w-3.5 rounded-full border border-black/20"
                                style={{ backgroundColor: eo.pantsColor }}
                              />
                            </div>
                            <span className="text-[9px] font-bold opacity-60">
                              {eo.era}
                            </span>
                          </div>
                          <span className="mt-1.5 w-full truncate text-[11px] font-bold leading-tight">
                            {eo.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Body Height & Width */}
                <div className={panelCardClass + ' grid grid-cols-1 gap-4 sm:grid-cols-2'}>
                  <SliderControl
                    label="Körpergröße"
                    value={profile.bodyHeight}
                    min={0.85}
                    max={1.2}
                    step={0.02}
                    displayValue={`${Math.round(profile.bodyHeight * 100)}%`}
                    darkMode={darkMode}
                    onChange={(bodyHeight) =>
                      onChangeProfile({ ...profile, bodyHeight })
                    }
                  />
                  <SliderControl
                    label="Körperbau"
                    value={profile.bodyWidth}
                    min={0.82}
                    max={1.22}
                    step={0.02}
                    displayValue={`${Math.round(profile.bodyWidth * 100)}%`}
                    darkMode={darkMode}
                    onChange={(bodyWidth) =>
                      onChangeProfile({ ...profile, bodyWidth })
                    }
                  />
                </div>

                {/* Top Style (12 Era Styles) + Top Color (Auto-matches Sleeves!) */}
                <div className={panelCardClass + ' space-y-3'}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">
                      Oberteil-Stil ({TOP_STYLES.length})
                    </span>
                    <span className="text-[11px] opacity-65">
                      Ärmel passen sich automatisch an
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                    {TOP_STYLES.map((ts) => {
                      const active = (profile.topStyle || 'classic_mii') === ts.id;
                      return (
                        <button
                          key={ts.id}
                          type="button"
                          onClick={() =>
                            onChangeProfile({
                              ...profile,
                              topStyle: ts.id as TopStyleId,
                            })
                          }
                          className={`flex flex-col items-start rounded-xl border-2 px-2.5 py-2 text-left transition-all cursor-pointer ${
                            active
                              ? darkMode
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                                : 'border-[#10B981] bg-[#D1FAE5]/85 text-emerald-950 shadow-[0_2px_0_#059669]'
                              : darkMode
                                ? 'border-slate-700/80 bg-[#151D29] text-slate-300 hover:border-sky-400/60'
                                : 'border-[#CBD5E1] bg-gradient-to-b from-white to-[#F1F5F9] text-slate-700 hover:border-[#38BDF8]'
                          }`}
                        >
                          <span className="w-full truncate text-xs font-bold">
                            {ts.label}
                          </span>
                          <span className="text-[10px] opacity-60">
                            {ts.era}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">
                        Oberteil- &amp; Ärmelfarbe ({SHIRT_COLORS.length})
                      </span>
                      {profile.shirtTextureDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            onChangeProfile({
                              ...profile,
                              shirtTextureDataUrl: null,
                            })
                          }
                          className="text-[11px] font-semibold text-sky-500 hover:underline cursor-pointer"
                        >
                          Bemalung entfernen
                        </button>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {SHIRT_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            onChangeProfile({
                              ...profile,
                              shirtColor: c.id as ShirtColorId,
                              // Clear painted shirt overlay so chosen top & sleeve color applies immediately!
                              shirtTextureDataUrl: null,
                            })
                          }
                          className={`h-7 w-7 rounded-full border-2 transition-transform cursor-pointer ${
                            profile.shirtColor === c.id &&
                            !profile.shirtTextureDataUrl
                              ? darkMode
                                ? 'scale-110 border-white ring-2 ring-emerald-400'
                                : 'scale-110 border-slate-900 ring-2 ring-[#10B981]'
                              : darkMode
                                ? 'border-slate-600 hover:scale-105'
                                : 'border-slate-300 hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.primary }}
                          title={c.label}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Pants Style (Baggy Jeans, Cargo, Joggers, Flared, Skirt, Shorts, etc.) + Color */}
                <div className={panelCardClass + ' space-y-3'}>
                  <span className="block text-xs font-bold">
                    Hosen-Stil ({PANTS_STYLES.length})
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {PANTS_STYLES.map((ps) => {
                      const active = (profile.pantsStyle || 'classic') === ps.id;
                      return (
                        <button
                          key={ps.id}
                          type="button"
                          onClick={() =>
                            onChangeProfile({
                              ...profile,
                              pantsStyle: ps.id as PantsStyleId,
                            })
                          }
                          className={`flex flex-col items-start rounded-xl border-2 px-2.5 py-2 text-left transition-all cursor-pointer ${
                            active
                              ? darkMode
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                                : 'border-[#10B981] bg-[#D1FAE5]/85 text-emerald-950 shadow-[0_2px_0_#059669]'
                              : darkMode
                                ? 'border-slate-700/80 bg-[#151D29] text-slate-300 hover:border-sky-400/60'
                                : 'border-[#CBD5E1] bg-gradient-to-b from-white to-[#F1F5F9] text-slate-700 hover:border-[#38BDF8]'
                          }`}
                        >
                          <span className="w-full truncate text-xs font-bold">
                            {ps.label}
                          </span>
                          <span className="text-[10px] opacity-60">
                            {ps.era}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <ColorPaletteRow
                    label="Hosenfarbe"
                    colors={PANTS_COLORS}
                    value={profile.pantsColor}
                    darkMode={darkMode}
                    onChange={(pantsColor) =>
                      onChangeProfile({
                        ...profile,
                        pantsColor,
                        pantsTextureDataUrl: null,
                      })
                    }
                  />
                </div>

                {/* Shoes (7 Styles) + Color */}
                <div className={panelCardClass + ' space-y-3'}>
                  <span className="block text-xs font-bold">
                    Schuhe ({SHOES_STYLES.length})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SHOES_STYLES.map((ss) => (
                      <button
                        key={ss.id}
                        type="button"
                        onClick={() =>
                          onChangeProfile({
                            ...profile,
                            shoesStyle: ss.id as ShoesStyleId,
                          })
                        }
                        className={`rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                          profile.shoesStyle === ss.id
                            ? darkMode
                              ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                              : 'border-[#10B981] bg-[#D1FAE5] text-emerald-950 shadow-[0_2px_0_#059669]'
                            : darkMode
                              ? 'border-slate-700 bg-[#151D29] text-slate-300 hover:border-sky-400/60'
                              : 'border-[#CBD5E1] bg-gradient-to-b from-white to-[#F1F5F9] text-slate-700 hover:border-[#38BDF8]'
                        }`}
                      >
                        {ss.label}
                      </button>
                    ))}
                  </div>
                  <ColorPaletteRow
                    label="Schuhfarbe"
                    colors={SHOES_COLORS}
                    value={profile.shoesColor}
                    darkMode={darkMode}
                    onChange={(shoesColor) =>
                      onChangeProfile({ ...profile, shoesColor })
                    }
                  />
                </div>
              </div>
            )}

            {/* ==================== TAB: OUTFIT MALEN ==================== */}
            {tab === 'paint' && (
              <OutfitPainter
                profile={profile}
                darkMode={darkMode}
                onChange={onChangeProfile}
              />
            )}

            {/* ==================== TAB: GARDEROBE ==================== */}
            {tab === 'outfits' && (
              <div className="space-y-4">
                <div className={panelCardClass}>
                  <span className="block text-xs font-bold">
                    Aktuelles Outfit in der Garderobe speichern
                  </span>
                  <p className="mt-0.5 text-xs opacity-70">
                    Speichert Shirt, Bemalung, Hose, Schmuck, Brille, Hut und Schuhe.
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <input
                      type="text"
                      maxLength={24}
                      value={outfitName}
                      onChange={(e) => setOutfitName(e.target.value)}
                      placeholder="z.B. Sommer-Style oder Party-Look"
                      className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium focus:border-sky-500 focus:outline-none ${
                        darkMode
                          ? 'border-slate-700 bg-[#14171D] text-slate-100 placeholder:text-slate-500'
                          : 'border-slate-300 bg-white text-slate-900'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean =
                          outfitName.trim() || `Outfit ${savedOutfits.length + 1}`;
                        onSaveOutfit(clean);
                        setOutfitName('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#2B8AE2] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E72C2] whitespace-nowrap shrink-0"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Speichern
                    </button>
                  </div>
                </div>

                {savedOutfits.length === 0 ? (
                  <div
                    className={`rounded-xl border border-dashed p-6 text-center text-xs ${
                      darkMode
                        ? 'border-slate-700 text-slate-400'
                        : 'border-slate-300 text-slate-500'
                    }`}
                  >
                    Noch keine Outfits gespeichert. Kombiniere Schmuck, Brille, Hut oder Bemalung und speichere deinen Look oben.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {savedOutfits.map((outfit) => {
                      const shirtHex =
                        SHIRT_COLORS.find((c) => c.id === outfit.shirtColor)
                          ?.primary ?? '#2B8AE2';
                      return (
                        <div
                          key={outfit.id}
                          className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                            darkMode
                              ? 'border-slate-700/80 bg-[#1F242E]'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex flex-col gap-0.5 shrink-0">
                              <span
                                className="h-4 w-6 rounded-t-sm border border-black/20"
                                style={{ backgroundColor: shirtHex }}
                              />
                              <span
                                className="h-3 w-6 rounded-b-sm border border-black/20"
                                style={{ backgroundColor: outfit.pantsColor }}
                              />
                            </div>
                            <span className="truncate text-xs font-bold">
                              {outfit.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onApplyOutfit(outfit)}
                              className="rounded-md bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-sky-400"
                            >
                              Anziehen
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteOutfit(outfit.id)}
                              className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                                darkMode
                                  ? 'text-slate-400 hover:bg-rose-950/60 hover:text-rose-400'
                                  : 'text-slate-500 hover:bg-rose-100 hover:text-rose-600'
                              }`}
                              title="Outfit löschen"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB: MEINE MIIS ==================== */}
            {tab === 'miis' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold">Gespeicherte Miis</h3>
                    <p className="text-xs opacity-70">
                      Jedes Mii hat sein eigenes Gesicht, Schmuck, Outfit und Level.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onCreateSlot}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2B8AE2] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E72C2] whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Neues Mii
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {slots.map((slot) => {
                    const isActive = slot.profile.id === activeSlotId;
                    return (
                      <div
                        key={slot.profile.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors ${
                          isActive
                            ? darkMode
                              ? 'border-sky-500/80 bg-sky-500/15'
                              : 'border-[#2B8AE2] bg-sky-50'
                            : darkMode
                              ? 'border-slate-700/80 bg-[#1F242E] hover:border-slate-600'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectSlot(slot.profile.id)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <MiiAvatarThumb
                            profile={slot.profile}
                            size={44}
                            darkMode={darkMode}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-bold">
                                {slot.profile.name || 'Ohne Name'}
                              </span>
                              {isActive && (
                                <Check
                                  className={`h-3.5 w-3.5 shrink-0 ${
                                    darkMode ? 'text-sky-400' : 'text-[#2B8AE2]'
                                  }`}
                                />
                              )}
                            </div>
                            <p className="font-mono-tabular text-xs opacity-70">
                              Lv.{slot.progress.level} · {slot.progress.coins} $
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onDuplicateSlot(slot.profile.id)}
                            className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                              darkMode
                                ? 'text-slate-400 hover:bg-slate-700/70 hover:text-slate-100'
                                : 'text-slate-500 hover:bg-slate-200/70 hover:text-slate-900'
                            }`}
                            title="Mii duplizieren"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          {slots.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeleteSlot(slot.profile.id)}
                              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                                darkMode
                                  ? 'text-slate-400 hover:bg-rose-950/60 hover:text-rose-400'
                                  : 'text-slate-500 hover:bg-rose-100 hover:text-rose-600'
                              }`}
                              title="Mii löschen"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Wii / Switch Glossy Bottom Action Bar */}
        <div
          className={`flex items-center justify-between border-t-2 px-5 py-3 ${
            darkMode
              ? 'border-[#2B3D54] bg-gradient-to-b from-[#1D2A3B] to-[#141D2B]'
              : 'border-[#B6D2E3] bg-gradient-to-b from-[#F8FCFE] to-[#DEECF4]'
          }`}
        >
          <span
            className={`text-xs font-medium ${
              darkMode ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            Mii-Kanal Werkstatt · Änderungen werden sofort gespeichert
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border-2 border-[#059669] bg-gradient-to-b from-[#34D399] via-[#10B981] to-[#059669] px-7 py-2 text-xs font-bold text-white shadow-[0_3px_0_#047857,inset_0_1px_0_rgba(255,255,255,0.45)] transition-transform hover:brightness-105 active:translate-y-0.5 cursor-pointer"
          >
            Fertig
          </button>
        </div>
      </div>
    </div>
  );
};
