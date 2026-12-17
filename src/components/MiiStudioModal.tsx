import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Dices,
  FlipHorizontal2,
  Paintbrush,
  Plus,
  RotateCcw,
  Save,
  Shirt,
  Sparkles,
  Trash2,
  Upload,
  User,
  Users,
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

export type StudioTab =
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

interface MiiStudioModalProps {
  slots: SavedMiiSlot[];
  activeSlotId: string;
  savedOutfits: SavedOutfitPreset[];
  initialTab?: StudioTab;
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

/* ==================== AUTHENTIC 2006 WII MII CHANNEL TOKENS ==================== */

const WII_WHITE_WELL =
  'rounded-[18px] border-2 border-[#C2CFD4] bg-white p-3 shadow-[inset_0_2px_4px_rgba(68,88,96,0.07)]';

const WII_TILE_SELECTED =
  'border-[3px] border-[#4B8578] bg-gradient-to-b from-[#49EFBE] via-[#13CC97] to-[#00A776] text-white shadow-[0_2px_6px_rgba(0,150,108,0.28),inset_0_1.5px_0_rgba(255,255,255,0.55)]';

const WII_TILE_IDLE =
  'border-[3px] border-[#7F9197] bg-white text-[#39494F] shadow-[0_2px_0_rgba(78,98,105,0.16)] hover:border-[#00B889] hover:bg-[#F3FCF9]';

const WII_SUBTAB_ACTIVE =
  'border-[3px] border-[#006B4F] bg-gradient-to-b from-[#23CE9D] via-[#009F76] to-[#00825F] text-white shadow-[inset_0_1.5px_0_rgba(255,255,255,0.45)]';

const WII_SUBTAB_IDLE =
  'border-[3px] border-[#7E9096] bg-gradient-to-b from-[#C7D2D6] via-[#B1BFC4] to-[#9AAAB0] text-[#324147] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.55)] hover:from-[#D5DFE2] hover:to-[#A8B7BC]';

const WII_SILVER_BTN =
  'border-[2.5px] border-[#7E9096] bg-gradient-to-b from-[#FFFFFF] via-[#F1F5F7] to-[#DCE5E8] text-[#35454B] shadow-[0_2px_0_rgba(74,94,102,0.20),inset_0_1px_0_#FFFFFF] hover:border-[#00A87D] active:translate-y-[1px]';

const WII_EMERALD_BTN =
  'border-[3px] border-[#006B4F] bg-gradient-to-b from-[#2AD3A1] via-[#00A57A] to-[#008863] text-white shadow-[0_3px_0_rgba(0,90,66,0.25),inset_0_1.5px_0_rgba(255,255,255,0.5)] hover:brightness-105 active:translate-y-[1px]';

const WII_QUIT_BTN =
  'rounded-[13px] border-[3px] border-[#48575C] bg-gradient-to-b from-[#A8B7BC] via-[#809298] to-[#67787E] text-white font-bold shadow-[0_3px_0_rgba(40,56,62,0.28),inset_0_1.5px_0_rgba(255,255,255,0.52)] [text-shadow:0_1px_2px_rgba(24,36,40,0.82)] hover:brightness-105 active:translate-y-[1px]';

/* ==================== CRISP WII SQUIRCLE THUMBNAIL TILE ==================== */

interface MiiPartThumbProps {
  category: MiiPartPreviewCategory;
  itemId: string;
  label: string;
  selected: boolean;
  profile: MiiProfile;
  onClick: () => void;
}

const MiiPartThumb: React.FC<MiiPartThumbProps> = ({
  category,
  itemId,
  label,
  selected,
  profile,
  onClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = 54;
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
      className={`group flex flex-col items-center justify-center rounded-[14px] px-1.5 py-1.5 transition-all cursor-pointer ${
        selected ? WII_TILE_SELECTED : WII_TILE_IDLE
      }`}
      title={label}
    >
      <canvas
        ref={canvasRef}
        style={{ width: 54, height: 44 }}
        className="block pointer-events-none"
      />
      <span
        className={`mt-0.5 w-full truncate text-center text-[10px] font-bold leading-tight ${
          selected ? 'text-white drop-shadow-[0_1px_1px_rgba(0,85,62,0.45)]' : 'text-[#43545B]'
        }`}
      >
        {label}
      </span>
    </button>
  );
};

/* ==================== AUTHENTIC WII MII CHANNEL WHITE SILHOUETTE ICONS ==================== */

const WiiTabIcon: React.FC<{ id: StudioTab }> = ({ id }) => {
  switch (id) {
    case 'head':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6.5 11.2C6.5 7.2 9 4.8 12 4.8s5.5 2.4 5.5 6.4c0 4.2-2.4 7.8-5.5 7.8s-5.5-3.6-5.5-7.8Z" />
          <circle cx="10" cy="11.2" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="14" cy="11.2" r="0.9" fill="currentColor" stroke="none" />
          <path d="M10.2 15c1.1.8 2.5.8 3.6 0" />
        </svg>
      );
    case 'hair':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
          <path d="M5.5 14.2c-.5-5 2.2-9.2 6.5-9.2s7 4.2 6.5 9.2c-.4-2.1-2-4.2-6.5-4.2S5.9 12.1 5.5 14.2Z" />
          <path d="M7.5 13.8c0 3.1 2 5.4 4.5 5.4s4.5-2.3 4.5-5.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'brows':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
          <path d="M3.8 13.5c2-2.2 4.6-2.5 6.4-1.1" />
          <path d="M20.2 13.5c-2-2.2-4.6-2.5-6.4-1.1" />
        </svg>
      );
    case 'eyes':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <ellipse cx="8" cy="12" rx="3.4" ry="2.6" fill="currentColor" fillOpacity="0.18" />
          <circle cx="8" cy="12" r="1.25" fill="currentColor" stroke="none" />
          <ellipse cx="16" cy="12" rx="3.4" ry="2.6" fill="currentColor" fillOpacity="0.18" />
          <circle cx="16" cy="12" r="1.25" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'nose':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 6 9.8 14.6c-.6 1.5.5 3 2.2 3 1.4 0 2.5-.7 2.8-1.6" />
        </svg>
      );
    case 'mouth':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
          <path d="M6.2 12c1.7-2.1 4-2.1 5.8-.9 1.8-1.2 4.1-1.2 5.8.9-1.9 3.4-9.7 3.4-11.6 0Z" />
        </svg>
      );
    case 'beard':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5.5 11.5c0 4.8 2.8 8 6.5 8s6.5-3.2 6.5-8c-1.4 2.2-3.4 3.2-6.5 3.2s-5.1-1-6.5-3.2Z" fill="currentColor" fillOpacity="0.32" />
          <path d="M8.5 11.2c1.1-1 2.4-.9 3.5 0 1.1-.9 2.4-1 3.5 0" />
        </svg>
      );
    case 'jewelry':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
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
}> = ({ profile, size = 44 }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (profile.faceMode === 'photo') return;
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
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
        className="shrink-0 rounded-full border-2 border-[#8EA1A8] object-cover"
      />
    );
  }

  return (
    <canvas
      ref={ref}
      style={{ width: size, height: size }}
      className="shrink-0 rounded-full border-2 border-[#8EA1A8] bg-[#EEF9F6]"
    />
  );
};

/* ==================== WII SLIDER & CHUNKY COLOR SWATCH TRAY ==================== */

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  onChange: (val: number) => void;
}

const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value,
  min,
  max,
  step,
  displayValue,
  onChange,
}) => (
  <div>
    <div className="flex justify-between text-[11px] font-bold text-[#46575E]">
      <span>{label}</span>
      <span className="font-mono-tabular text-[#008C68]">{displayValue}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="wii-slider mt-1.5 w-full"
    />
  </div>
);

interface ColorPaletteRowProps {
  label: string;
  colors: { label: string; value: string }[];
  value: string;
  allowCustom?: boolean;
  extraAction?: React.ReactNode;
  onChange: (val: string) => void;
}

const ColorPaletteRow: React.FC<ColorPaletteRowProps> = ({
  label,
  colors,
  value,
  allowCustom = true,
  extraAction,
  onChange,
}) => (
  <div>
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-bold text-[#3D4E55]">{label}</span>
      {extraAction}
    </div>
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {colors.map((c) => {
        const active = value.toLowerCase() === c.value.toLowerCase();
        return (
          <button
            key={c.value}
            type="button"
            onClick={() => onChange(c.value)}
            className={`h-7 w-9 rounded-[9px] border-[3px] transition-transform cursor-pointer ${
              active
                ? 'scale-105 border-[#00CC96] shadow-[0_0_0_2px_rgba(0,204,150,0.34)]'
                : 'border-[#7C8E94] hover:scale-105'
            }`}
            style={{ backgroundColor: c.value }}
            title={c.label}
          />
        );
      })}
      {allowCustom && (
        <label
          className="ml-0.5 inline-flex cursor-pointer items-center gap-1.5 rounded-[9px] border-[2.5px] border-[#7E9096] bg-gradient-to-b from-white to-[#E6EEF1] px-2.5 py-1 text-[11px] font-bold text-[#3D4E54] hover:border-[#00A87D]"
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

/* ==================== MAIN 2006 NINTENDO WII MII CHANNEL MODAL ==================== */

export const MiiStudioModal: React.FC<MiiStudioModalProps> = ({
  slots,
  activeSlotId,
  savedOutfits,
  initialTab = 'head',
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

  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [headSubTab, setHeadSubTab] = useState<'shape' | 'details'>('shape');
  const [headZoom, setHeadZoom] = useState<boolean>(
    FACE_ZOOM_TABS.has(initialTab)
  );
  const [previewActivity, setPreviewActivity] =
    useState<DesktopActivityKind>('none');
  const [outfitName, setOutfitName] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const faceImgRef = useRef<HTMLImageElement | null>(null);
  const shirtImgRef = useRef<HTMLImageElement | null>(null);
  const pantsImgRef = useRef<HTMLImageElement | null>(null);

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

  // Live animated Mii studio stage
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();

    const loop = (now: number) => {
      const t = (now - start) / 1000;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = 224;
      const h = 252;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const blinkCycle = t % 4.2;
      const blink =
        blinkCycle > 3.95
          ? Math.sin(((blinkCycle - 3.95) / 0.25) * Math.PI)
          : 0;

      const isZoomed = headZoom && previewActivity === 'none';
      const scale = isZoomed ? 1.88 : 1.08;
      const anchorY = isZoomed ? h + 132 : h - 18;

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Mii-Kanal Werkstatt"
    >
      {/* OUTER 2006 WII MII CHANNEL FRAME */}
      <div className="wii-stage-bg flex max-h-[92vh] w-full max-w-[1040px] flex-col overflow-hidden rounded-[26px] border-[3px] border-[#7E9096] text-[#34444A] shadow-[0_26px_65px_rgba(24,44,52,0.36)]">
        {/* TOP HANGING MII CHANNEL CATEGORY RIBBON (Exact match to reference) */}
        <div className="wii-scanlines flex items-end gap-1.5 border-b-[3px] border-[#82949A] px-3 pt-0 pb-2">
          <div className="flex flex-1 items-stretch gap-1 overflow-x-auto pb-0.5">
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTabChange(t.id)}
                  className={`flex min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-b-[13px] border-x-[3px] border-b-[3px] border-t-0 px-2 pt-2.5 pb-1.5 transition-all shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#4D7F73] bg-gradient-to-b from-[#00A27A] via-[#008C68] to-[#007758] text-white shadow-[0_3px_6px_rgba(0,110,82,0.28)]'
                      : 'border-[#798B91] bg-gradient-to-b from-[#BAC7CB] via-[#A4B3B8] to-[#91A1A7] text-white/95 hover:from-[#C7D3D7] hover:to-[#9FB0B6]'
                  }`}
                >
                  <WiiTabIcon id={t.id} />
                  <span className="text-[10px] font-bold tracking-tight whitespace-nowrap leading-none [text-shadow:0_1px_1px_rgba(24,42,46,0.35)]">
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onChangeProfile(randomizeMiiProfile(profile))}
            className={`mb-0.5 inline-flex items-center gap-1.5 rounded-[11px] px-3 py-2 text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${WII_SILVER_BTN}`}
            title="Zufälligen Mii würfeln"
          >
            <Dices className="h-4 w-4 text-[#008C68]" />
            Zufall
          </button>
        </div>

        {/* MAIN SPLIT: Left Luminous Mint-White Mii Stage + Right Silver Scanline Workbench */}
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-hidden p-3.5 sm:p-4 md:grid-cols-[264px_1fr]">
          {/* LEFT MII STAGE (Matches Reference Left Side + Metallic "Fertig / Quit" Button) */}
          <div className="flex flex-col items-center justify-between overflow-y-auto px-1">
            <div className="flex w-full flex-col items-center">
              <div className="relative flex h-[256px] w-full items-center justify-center">
                <div className="pointer-events-none absolute bottom-3 h-6 w-32 rounded-full bg-[#7EC8B8]/25 blur-md" />
                <canvas
                  ref={previewCanvasRef}
                  style={{ width: 224, height: 252 }}
                  className="relative z-10 block"
                />
                <button
                  type="button"
                  onClick={() => {
                    setHeadZoom((z) => !z);
                    setPreviewActivity('none');
                  }}
                  className={`absolute top-1 right-1 z-20 inline-flex items-center gap-1 rounded-[10px] px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${WII_SILVER_BTN}`}
                  title={headZoom ? 'Ganzkörper zeigen' : 'Nahaufnahme Kopf'}
                >
                  {headZoom ? (
                    <>
                      <ZoomOut className="h-3.5 w-3.5 text-[#008C68]" />
                      Körper
                    </>
                  ) : (
                    <>
                      <ZoomIn className="h-3.5 w-3.5 text-[#008C68]" />
                      Kopf
                    </>
                  )}
                </button>
              </div>

              {/* Compact Name + Mode + Pose strip */}
              <div className="mt-1 w-full space-y-2.5">
                <div>
                  <label
                    htmlFor="studio-mii-name"
                    className="block text-[11px] font-bold text-[#53666D]"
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
                    className="mt-1 w-full rounded-[11px] border-[2.5px] border-[#82949A] bg-white px-3 py-1.5 text-sm font-bold text-[#2F3E44] shadow-[inset_0_1px_3px_rgba(40,60,66,0.12)] focus:border-[#00A87D] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeProfile({ ...profile, faceMode: 'mii' })
                    }
                    className={`rounded-[10px] py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                      profile.faceMode !== 'photo'
                        ? WII_SUBTAB_ACTIVE
                        : WII_SUBTAB_IDLE
                    }`}
                  >
                    Mii-Gesicht
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeProfile({ ...profile, faceMode: 'photo' })
                    }
                    className={`inline-flex items-center justify-center gap-1 rounded-[10px] py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                      profile.faceMode === 'photo'
                        ? WII_SUBTAB_ACTIVE
                        : WII_SUBTAB_IDLE
                    }`}
                  >
                    <Camera className="h-3 w-3" />
                    Foto
                  </button>
                </div>

                <div>
                  <span className="block text-[11px] font-bold text-[#53666D]">
                    Aktion testen
                  </span>
                  <div className="mt-1 grid grid-cols-3 gap-1">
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
                        className={`rounded-[9px] px-2 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                          previewActivity === act
                            ? 'border-2 border-[#006B4F] bg-gradient-to-b from-[#3BE5B3] to-[#009E74] text-white'
                            : 'border-2 border-[#8FA0A6] bg-white text-[#415259] hover:border-[#00A87D]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Iconic Bottom-Left Metallic "Fertig" Button (Exact Wii "Quit" Style from Reference!) */}
            <div className="mt-4 w-full pt-1">
              <button
                type="button"
                onClick={onClose}
                className={`w-full py-2.5 text-sm tracking-tight transition-all cursor-pointer ${WII_QUIT_BTN}`}
              >
                Fertig
              </button>
            </div>
          </div>

          {/* RIGHT SILVER SCANLINE WORKBENCH (Exact match to reference right chassis) */}
          <div className="wii-scanlines min-w-0 overflow-y-auto rounded-[22px] border-[3px] border-[#82949A] p-3.5 shadow-[inset_0_2px_0_rgba(255,255,255,0.55)] space-y-3.5">
            {/* ==================== TAB: KOPF & HAUT ==================== */}
            {tab === 'head' && (
              <div className="space-y-3.5">
                {profile.faceMode === 'photo' ? (
                  <div className={WII_WHITE_WELL + ' space-y-3'}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#2F3E44]">
                          Foto-Gesicht
                        </h3>
                        <p className="text-xs text-[#5C6E75]">
                          Eigenes Foto hochladen oder links zurück zum Mii-Gesicht wechseln.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className={`inline-flex items-center gap-1.5 rounded-[11px] px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${WII_EMERALD_BTN}`}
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
                      <p className="text-xs font-semibold text-rose-600">
                        {uploadError}
                      </p>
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
                          className={`flex flex-col items-center rounded-[13px] p-1.5 transition-all cursor-pointer ${
                            profile.facePresetId === pf.id
                              ? WII_TILE_SELECTED
                              : WII_TILE_IDLE
                          }`}
                        >
                          <img
                            src={pf.src}
                            alt={pf.label}
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 rounded-full object-cover"
                          />
                          <span className="mt-1 truncate text-[10.5px] font-bold">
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
                          className={`flex flex-col items-center rounded-[13px] p-1.5 transition-all cursor-pointer ${
                            profile.facePresetId === 'custom'
                              ? WII_TILE_SELECTED
                              : WII_TILE_IDLE
                          }`}
                        >
                          <img
                            src={profile.customFaceDataUrl}
                            alt="Eigenes"
                            className="h-10 w-10 rounded-full object-cover"
                          />
                          <span className="mt-1 text-[10.5px] font-bold">
                            Eigenes
                          </span>
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
                      <SliderControl
                        label="Foto-Zoom"
                        value={profile.crop.scale}
                        min={1.0}
                        max={2.4}
                        step={0.05}
                        displayValue={`${Math.round(profile.crop.scale * 100)}%`}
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
                    {/* Classic Reference Sub-Tabs Row + Side-by-Side Color Tray */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setHeadSubTab('shape')}
                        className={`rounded-[12px] px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                          headSubTab === 'shape'
                            ? WII_SUBTAB_ACTIVE
                            : WII_SUBTAB_IDLE
                        }`}
                      >
                        Gesichtsform ({HEAD_SHAPES.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeadSubTab('details')}
                        className={`rounded-[12px] px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                          headSubTab === 'details'
                            ? WII_SUBTAB_ACTIVE
                            : WII_SUBTAB_IDLE
                        }`}
                      >
                        Wangen &amp; Muttermal
                      </button>
                    </div>

                    {headSubTab === 'shape' ? (
                      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_210px] items-start">
                        <div className={WII_WHITE_WELL}>
                          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {HEAD_SHAPES.map((hs) => (
                              <MiiPartThumb
                                key={hs.id}
                                category="headShape"
                                itemId={hs.id}
                                label={hs.label}
                                selected={face.headShape === hs.id}
                                profile={profile}
                                onClick={() =>
                                  updateFace({
                                    headShape: hs.id as HeadShapeId,
                                  })
                                }
                              />
                            ))}
                          </div>
                        </div>

                        {/* Iconic Wii Right-Side White Skin Tone Tray (Just like reference!) */}
                        <div className={WII_WHITE_WELL}>
                          <ColorPaletteRow
                            label="Hautfarbe"
                            colors={SKIN_TONES}
                            value={profile.skinTone}
                            onChange={(skinTone) =>
                              onChangeProfile({ ...profile, skinTone })
                            }
                          />
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className={WII_WHITE_WELL + ' space-y-3'}>
                          <span className="block text-xs font-bold text-[#3D4E55]">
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
                                onClick={() =>
                                  updateFace({
                                    faceDetail: fd.id as FaceDetailId,
                                  })
                                }
                              />
                            ))}
                          </div>
                        </div>

                        <div className={WII_WHITE_WELL + ' space-y-3'}>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#3D4E55]">
                              Schönheitsfleck (Muttermal)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateFace({ moleEnabled: !face.moleEnabled })
                              }
                              className={`rounded-[10px] px-3.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                                face.moleEnabled
                                  ? WII_SUBTAB_ACTIVE
                                  : WII_SILVER_BTN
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
                                onChange={(moleX) => updateFace({ moleX })}
                              />
                              <SliderControl
                                label="Höhe"
                                value={face.moleY}
                                min={-14}
                                max={26}
                                step={1}
                                displayValue={`${face.moleY}`}
                                onChange={(moleY) => updateFace({ moleY })}
                              />
                              <SliderControl
                                label="Größe"
                                value={face.moleSize}
                                min={1.0}
                                max={3.4}
                                step={0.2}
                                displayValue={face.moleSize.toFixed(1)}
                                onChange={(moleSize) =>
                                  updateFace({ moleSize })
                                }
                              />
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            )}

            {/* ==================== TAB: HAARE ==================== */}
            {tab === 'hair' && (
              <div className="space-y-3.5">
                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#3D4E55]">
                      Frisur ({HAIR_STYLES.length} Styles)
                    </span>
                    <button
                      type="button"
                      onClick={() => updateFace({ hairFlip: !face.hairFlip })}
                      className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                        face.hairFlip ? WII_SUBTAB_ACTIVE : WII_SILVER_BTN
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

                <div className={WII_WHITE_WELL}>
                  <ColorPaletteRow
                    label={`Haarfarbe (${HAIR_COLORS.length} Farben + Frei)`}
                    colors={HAIR_COLORS}
                    value={profile.hairColor}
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
              <div className="space-y-3.5">
                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <span className="block text-xs font-bold text-[#3D4E55]">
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
                        onClick={() =>
                          updateFace({ eyebrowStyle: eb.id as EyebrowStyleId })
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className={WII_WHITE_WELL}>
                  <ColorPaletteRow
                    label="Brauenfarbe"
                    colors={HAIR_COLORS}
                    value={face.eyebrowColor}
                    extraAction={
                      <button
                        type="button"
                        onClick={() =>
                          updateFace({ eyebrowColor: profile.hairColor })
                        }
                        className="text-[11px] font-bold text-[#008C68] hover:underline cursor-pointer"
                      >
                        Wie Haare
                      </button>
                    }
                    onChange={(eyebrowColor) => updateFace({ eyebrowColor })}
                  />
                </div>

                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#3D4E55]">
                      Position &amp; Form
                    </span>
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
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5C6E75] hover:text-[#008C68] cursor-pointer"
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
                      onChange={(eyebrowY) => updateFace({ eyebrowY })}
                    />
                    <SliderControl
                      label="Abstand"
                      value={face.eyebrowSpacing}
                      min={8}
                      max={18}
                      step={0.5}
                      displayValue={`${face.eyebrowSpacing}`}
                      onChange={(eyebrowSpacing) =>
                        updateFace({ eyebrowSpacing })
                      }
                    />
                    <SliderControl
                      label="Größe"
                      value={face.eyebrowSize}
                      min={0.65}
                      max={1.45}
                      step={0.05}
                      displayValue={`${Math.round(face.eyebrowSize * 100)}%`}
                      onChange={(eyebrowSize) => updateFace({ eyebrowSize })}
                    />
                    <SliderControl
                      label="Neigung / Winkel"
                      value={face.eyebrowRotation}
                      min={-0.5}
                      max={0.5}
                      step={0.04}
                      displayValue={`${Math.round(face.eyebrowRotation * 57)}°`}
                      onChange={(eyebrowRotation) =>
                        updateFace({ eyebrowRotation })
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB: AUGEN ==================== */}
            {tab === 'eyes' && (
              <div className="space-y-3.5">
                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <span className="block text-xs font-bold text-[#3D4E55]">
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
                        onClick={() =>
                          updateFace({ eyeStyle: es.id as EyeStyleId })
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className={WII_WHITE_WELL}>
                  <ColorPaletteRow
                    label={`Augenfarbe (${EYE_COLORS.length} Farben + Frei)`}
                    colors={EYE_COLORS}
                    value={face.eyeColor}
                    onChange={(eyeColor) => updateFace({ eyeColor })}
                  />
                </div>

                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#3D4E55]">
                      Position &amp; Größe
                    </span>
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
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5C6E75] hover:text-[#008C68] cursor-pointer"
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
                      onChange={(eyeY) => updateFace({ eyeY })}
                    />
                    <SliderControl
                      label="Abstand"
                      value={face.eyeSpacing}
                      min={8}
                      max={18}
                      step={0.5}
                      displayValue={`${face.eyeSpacing}`}
                      onChange={(eyeSpacing) => updateFace({ eyeSpacing })}
                    />
                    <SliderControl
                      label="Größe"
                      value={face.eyeSize}
                      min={0.65}
                      max={1.45}
                      step={0.05}
                      displayValue={`${Math.round(face.eyeSize * 100)}%`}
                      onChange={(eyeSize) => updateFace({ eyeSize })}
                    />
                    <SliderControl
                      label="Neigung"
                      value={face.eyeRotation}
                      min={-0.45}
                      max={0.45}
                      step={0.03}
                      displayValue={`${Math.round(face.eyeRotation * 57)}°`}
                      onChange={(eyeRotation) => updateFace({ eyeRotation })}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB: NASE ==================== */}
            {tab === 'nose' && (
              <div className="space-y-3.5">
                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <span className="block text-xs font-bold text-[#3D4E55]">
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
                        onClick={() =>
                          updateFace({ noseStyle: ns.id as NoseStyleId })
                        }
                      />
                    ))}
                  </div>
                </div>

                <div
                  className={
                    WII_WHITE_WELL + ' grid grid-cols-1 gap-3 sm:grid-cols-2'
                  }
                >
                  <SliderControl
                    label="Höhe"
                    value={face.noseY}
                    min={-6}
                    max={8}
                    step={0.5}
                    displayValue={`${face.noseY}`}
                    onChange={(noseY) => updateFace({ noseY })}
                  />
                  <SliderControl
                    label="Größe"
                    value={face.noseSize}
                    min={0.65}
                    max={1.45}
                    step={0.05}
                    displayValue={`${Math.round(face.noseSize * 100)}%`}
                    onChange={(noseSize) => updateFace({ noseSize })}
                  />
                </div>
              </div>
            )}

            {/* ==================== TAB: MUND ==================== */}
            {tab === 'mouth' && (
              <div className="space-y-3.5">
                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <span className="block text-xs font-bold text-[#3D4E55]">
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
                        onClick={() =>
                          updateFace({ mouthStyle: ms.id as MouthStyleId })
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className={WII_WHITE_WELL}>
                  <ColorPaletteRow
                    label="Lippenfarbe"
                    colors={MOUTH_COLORS}
                    value={face.mouthColor}
                    onChange={(mouthColor) => updateFace({ mouthColor })}
                  />
                </div>

                <div
                  className={
                    WII_WHITE_WELL + ' grid grid-cols-1 gap-3 sm:grid-cols-2'
                  }
                >
                  <SliderControl
                    label="Höhe"
                    value={face.mouthY}
                    min={-6}
                    max={8}
                    step={0.5}
                    displayValue={`${face.mouthY}`}
                    onChange={(mouthY) => updateFace({ mouthY })}
                  />
                  <SliderControl
                    label="Größe"
                    value={face.mouthSize}
                    min={0.65}
                    max={1.45}
                    step={0.05}
                    displayValue={`${Math.round(face.mouthSize * 100)}%`}
                    onChange={(mouthSize) => updateFace({ mouthSize })}
                  />
                </div>
              </div>
            )}

            {/* ==================== TAB: BART ==================== */}
            {tab === 'beard' && (
              <div className="space-y-3.5">
                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <span className="block text-xs font-bold text-[#3D4E55]">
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
                        onClick={() =>
                          updateFace({
                            mustacheStyle: ms.id as MustacheStyleId,
                          })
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
                        onChange={(mustacheY) => updateFace({ mustacheY })}
                      />
                      <SliderControl
                        label="Schnurrbart-Größe"
                        value={face.mustacheSize}
                        min={0.7}
                        max={1.4}
                        step={0.05}
                        displayValue={`${Math.round(face.mustacheSize * 100)}%`}
                        onChange={(mustacheSize) =>
                          updateFace({ mustacheSize })
                        }
                      />
                    </div>
                  )}
                </div>

                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <span className="block text-xs font-bold text-[#3D4E55]">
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
                        onClick={() =>
                          updateFace({ beardStyle: bs.id as BeardStyleId })
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className={WII_WHITE_WELL}>
                  <ColorPaletteRow
                    label="Bartfarbe"
                    colors={HAIR_COLORS}
                    value={face.facialHairColor}
                    extraAction={
                      <button
                        type="button"
                        onClick={() =>
                          updateFace({ facialHairColor: profile.hairColor })
                        }
                        className="text-[11px] font-bold text-[#008C68] hover:underline cursor-pointer"
                      >
                        Wie Haare
                      </button>
                    }
                    onChange={(facialHairColor) =>
                      updateFace({ facialHairColor })
                    }
                  />
                </div>
              </div>
            )}

            {/* ==================== TAB: SCHMUCK, BRILLE & HÜTE ==================== */}
            {tab === 'jewelry' && (
              <div className="space-y-3.5">
                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <span className="block text-xs font-bold text-[#3D4E55]">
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
                      onChange={(glassesColor) =>
                        onChangeProfile({ ...profile, glassesColor })
                      }
                    />
                  )}
                </div>

                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <span className="block text-xs font-bold text-[#3D4E55]">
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
                        onChange={(hatColor) =>
                          onChangeProfile({ ...profile, hatColor })
                        }
                      />
                    )}
                </div>

                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <span className="block text-xs font-bold text-[#3D4E55]">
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
                      label="Schmuck-Farbe"
                      colors={JEWELRY_COLORS}
                      value={profile.earringsColor}
                      onChange={(earringsColor) =>
                        onChangeProfile({ ...profile, earringsColor })
                      }
                    />
                  )}
                </div>

                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <span className="block text-xs font-bold text-[#3D4E55]">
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
                      onChange={(necklaceColor) =>
                        onChangeProfile({ ...profile, necklaceColor })
                      }
                    />
                  )}
                </div>
              </div>
            )}

            {/* ==================== TAB: KÖRPER & OUTFIT ==================== */}
            {tab === 'outfit' && (
              <div className="space-y-3.5">
                <div className={WII_WHITE_WELL + ' space-y-2.5'}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#3D4E55]">
                      Fertige Ära-Outfits (1-Klick)
                    </span>
                    <span className="text-[11px] font-semibold text-[#647880]">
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
                          className={`flex flex-col items-start rounded-[13px] px-2.5 py-2 text-left transition-all cursor-pointer ${
                            active ? WII_TILE_SELECTED : WII_TILE_IDLE
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <div className="flex items-center gap-1">
                              <span
                                className="h-3.5 w-3.5 rounded-[4px] border border-black/25"
                                style={{ backgroundColor: topHex }}
                              />
                              <span
                                className="h-3.5 w-3.5 rounded-[4px] border border-black/25"
                                style={{ backgroundColor: eo.pantsColor }}
                              />
                            </div>
                            <span
                              className={`text-[9.5px] font-bold ${
                                active ? 'text-white/90' : 'text-[#6A7D85]'
                              }`}
                            >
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

                <div
                  className={
                    WII_WHITE_WELL + ' grid grid-cols-1 gap-4 sm:grid-cols-2'
                  }
                >
                  <SliderControl
                    label="Körpergröße"
                    value={profile.bodyHeight}
                    min={0.85}
                    max={1.2}
                    step={0.02}
                    displayValue={`${Math.round(profile.bodyHeight * 100)}%`}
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
                    onChange={(bodyWidth) =>
                      onChangeProfile({ ...profile, bodyWidth })
                    }
                  />
                </div>

                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#3D4E55]">
                      Oberteil-Stil ({TOP_STYLES.length})
                    </span>
                    <span className="text-[11px] font-semibold text-[#647880]">
                      Ärmel passen sich automatisch an
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {TOP_STYLES.map((ts) => {
                      const active =
                        (profile.topStyle || 'classic_mii') === ts.id;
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
                          className={`flex flex-col items-start rounded-[13px] px-2.5 py-2 text-left transition-all cursor-pointer ${
                            active ? WII_TILE_SELECTED : WII_TILE_IDLE
                          }`}
                        >
                          <span className="w-full truncate text-xs font-bold">
                            {ts.label}
                          </span>
                          <span
                            className={`text-[10px] font-semibold ${
                              active ? 'text-white/85' : 'text-[#6A7D85]'
                            }`}
                          >
                            {ts.era}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#3D4E55]">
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
                          className="text-[11px] font-bold text-[#008C68] hover:underline cursor-pointer"
                        >
                          Bemalung entfernen
                        </button>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {SHIRT_COLORS.map((c) => {
                        const active =
                          profile.shirtColor === c.id &&
                          !profile.shirtTextureDataUrl;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() =>
                              onChangeProfile({
                                ...profile,
                                shirtColor: c.id as ShirtColorId,
                                shirtTextureDataUrl: null,
                              })
                            }
                            className={`h-7 w-9 rounded-[9px] border-[3px] transition-transform cursor-pointer ${
                              active
                                ? 'scale-105 border-[#00CC96] shadow-[0_0_0_2px_rgba(0,204,150,0.34)]'
                                : 'border-[#7C8E94] hover:scale-105'
                            }`}
                            style={{ backgroundColor: c.primary }}
                            title={c.label}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <span className="block text-xs font-bold text-[#3D4E55]">
                    Hosen-Stil ({PANTS_STYLES.length})
                  </span>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {PANTS_STYLES.map((ps) => {
                      const active =
                        (profile.pantsStyle || 'classic') === ps.id;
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
                          className={`flex flex-col items-start rounded-[13px] px-2.5 py-2 text-left transition-all cursor-pointer ${
                            active ? WII_TILE_SELECTED : WII_TILE_IDLE
                          }`}
                        >
                          <span className="w-full truncate text-xs font-bold">
                            {ps.label}
                          </span>
                          <span
                            className={`text-[10px] font-semibold ${
                              active ? 'text-white/85' : 'text-[#6A7D85]'
                            }`}
                          >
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
                    onChange={(pantsColor) =>
                      onChangeProfile({
                        ...profile,
                        pantsColor,
                        pantsTextureDataUrl: null,
                      })
                    }
                  />
                </div>

                <div className={WII_WHITE_WELL + ' space-y-3'}>
                  <span className="block text-xs font-bold text-[#3D4E55]">
                    Schuhe ({SHOES_STYLES.length})
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {SHOES_STYLES.map((ss) => {
                      const active = profile.shoesStyle === ss.id;
                      return (
                        <button
                          key={ss.id}
                          type="button"
                          onClick={() =>
                            onChangeProfile({
                              ...profile,
                              shoesStyle: ss.id as ShoesStyleId,
                            })
                          }
                          className={`rounded-[12px] px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                            active ? WII_TILE_SELECTED : WII_TILE_IDLE
                          }`}
                        >
                          {ss.label}
                        </button>
                      );
                    })}
                  </div>
                  <ColorPaletteRow
                    label="Schuhfarbe"
                    colors={SHOES_COLORS}
                    value={profile.shoesColor}
                    onChange={(shoesColor) =>
                      onChangeProfile({ ...profile, shoesColor })
                    }
                  />
                </div>
              </div>
            )}

            {/* ==================== TAB: OUTFIT MALEN ==================== */}
            {tab === 'paint' && (
              <OutfitPainter profile={profile} onChange={onChangeProfile} />
            )}

            {/* ==================== TAB: GARDEROBE ==================== */}
            {tab === 'outfits' && (
              <div className="space-y-3.5">
                <div className={WII_WHITE_WELL}>
                  <span className="block text-xs font-bold text-[#3D4E55]">
                    Aktuelles Outfit in der Garderobe speichern
                  </span>
                  <p className="mt-0.5 text-xs text-[#60737A]">
                    Speichert Shirt, Bemalung, Hose, Schmuck, Brille, Hut und Schuhe.
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <input
                      type="text"
                      maxLength={24}
                      value={outfitName}
                      onChange={(e) => setOutfitName(e.target.value)}
                      placeholder="z.B. Sommer-Style oder Party-Look"
                      className="flex-1 rounded-[11px] border-[2.5px] border-[#82949A] bg-white px-3 py-1.5 text-xs font-semibold text-[#2F3E44] placeholder:text-[#8A9CA3] focus:border-[#00A87D] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean =
                          outfitName.trim() ||
                          `Outfit ${savedOutfits.length + 1}`;
                        onSaveOutfit(clean);
                        setOutfitName('');
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-[11px] px-4 py-1.5 text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${WII_EMERALD_BTN}`}
                    >
                      <Save className="h-3.5 w-3.5" />
                      Speichern
                    </button>
                  </div>
                </div>

                {savedOutfits.length === 0 ? (
                  <div className="rounded-[18px] border-2 border-dashed border-[#9DB0B6] bg-white/80 p-6 text-center text-xs font-semibold text-[#5B6E75]">
                    Noch keine Outfits gespeichert. Kombiniere Kleidung, Brille, Hut oder Bemalung und speichere deinen Look oben.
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
                          className="flex items-center justify-between gap-3 rounded-[15px] border-[3px] border-[#85979D] bg-white p-3 shadow-[0_2px_0_rgba(74,94,102,0.14)]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex flex-col gap-0.5 shrink-0">
                              <span
                                className="h-4 w-7 rounded-t-[5px] border border-black/20"
                                style={{ backgroundColor: shirtHex }}
                              />
                              <span
                                className="h-3 w-7 rounded-b-[5px] border border-black/20"
                                style={{ backgroundColor: outfit.pantsColor }}
                              />
                            </div>
                            <span className="truncate text-xs font-bold text-[#324248]">
                              {outfit.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onApplyOutfit(outfit)}
                              className={`rounded-[10px] px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${WII_EMERALD_BTN}`}
                            >
                              Anziehen
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteOutfit(outfit.id)}
                              className="flex h-7 w-7 items-center justify-center rounded-[9px] border-2 border-[#D9A2A9] bg-white text-[#C83745] transition-colors hover:bg-[#FDECEE] cursor-pointer"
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
              <div className="space-y-3.5">
                <div className={WII_WHITE_WELL + ' flex items-center justify-between gap-3'}>
                  <div>
                    <h3 className="text-sm font-bold text-[#2F3E44]">
                      Gespeicherte Miis
                    </h3>
                    <p className="text-xs text-[#60737A]">
                      Jedes Mii hat sein eigenes Gesicht, Outfit und Level.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onCreateSlot}
                    className={`inline-flex items-center gap-1.5 rounded-[11px] px-3.5 py-2 text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${WII_EMERALD_BTN}`}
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
                        className={`flex items-center justify-between gap-3 rounded-[16px] p-3 transition-all ${
                          isActive ? WII_TILE_SELECTED : WII_TILE_IDLE
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectSlot(slot.profile.id)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                        >
                          <MiiAvatarThumb profile={slot.profile} size={44} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-bold">
                                {slot.profile.name || 'Ohne Name'}
                              </span>
                              {isActive && (
                                <Check className="h-4 w-4 shrink-0 text-white" />
                              )}
                            </div>
                            <p
                              className={`font-mono-tabular text-xs font-semibold ${
                                isActive ? 'text-white/90' : 'text-[#60737A]'
                              }`}
                            >
                              Lv.{slot.progress.level} · {slot.progress.coins} $
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onDuplicateSlot(slot.profile.id)}
                            className={`flex h-8 w-8 items-center justify-center rounded-[10px] border-2 transition-colors cursor-pointer ${
                              isActive
                                ? 'border-white/50 bg-white/20 text-white hover:bg-white/30'
                                : 'border-[#8FA0A6] bg-[#F4F8F9] text-[#43545B] hover:border-[#00A87D]'
                            }`}
                            title="Mii duplizieren"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          {slots.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeleteSlot(slot.profile.id)}
                              className={`flex h-8 w-8 items-center justify-center rounded-[10px] border-2 transition-colors cursor-pointer ${
                                isActive
                                  ? 'border-white/50 bg-white/20 text-white hover:bg-rose-500/80'
                                  : 'border-[#D9A2A9] bg-white text-[#C83745] hover:bg-[#FDECEE]'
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
      </div>
    </div>
  );
};
