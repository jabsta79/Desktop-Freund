import {
  BeardStyleId,
  EarringStyleId,
  EyebrowStyleId,
  EyeStyleId,
  FaceDetailId,
  FoodDefinition,
  GlassesId,
  HairStyleId,
  HatDefinition,
  HeadShapeId,
  MiiFaceConfig,
  MiiProfile,
  MouthStyleId,
  MustacheStyleId,
  NecklaceStyleId,
  NeedsState,
  NoseStyleId,
  PantsStyleId,
  PresetFace,
  ShirtColorDefinition,
  ShirtColorId,
  ShoesStyleId,
  TopStyleId,
} from './types';

export const WALLPAPER_MEADOW_SRC =
  '/src/assets/images/desktop_wallpaper_meadow_1797326326332.jpg';

export const PRESET_FACES: PresetFace[] = [
  {
    id: 'max',
    label: 'Max',
    defaultName: 'Max',
    src: '/src/assets/images/face_buddy_max_1797326325093.jpg',
    skinTone: '#F0C5A8',
    defaultCrop: { scale: 1.48, offsetX: 0, offsetY: 0.04 },
  },
  {
    id: 'lena',
    label: 'Lena',
    defaultName: 'Lena',
    src: '/src/assets/images/face_buddy_lena_1797326327877.jpg',
    skinTone: '#F6D5BE',
    defaultCrop: { scale: 1.52, offsetX: 0, offsetY: 0.05 },
  },
  {
    id: 'opa',
    label: 'Opa Heinz',
    defaultName: 'Heinz',
    src: '/src/assets/images/face_buddy_opa_1797326327923.jpg',
    skinTone: '#E5B799',
    defaultCrop: { scale: 1.45, offsetX: 0, offsetY: 0.04 },
  },
  {
    id: 'kevin',
    label: 'Kevin',
    defaultName: 'Kevin',
    src: '/src/assets/images/face_buddy_kevin_1797326328704.jpg',
    skinTone: '#DFAC8B',
    defaultCrop: { scale: 1.5, offsetX: 0, offsetY: 0.04 },
  },
];

export const ACTIVITY_COIN_REWARDS: Record<
  'doc' | 'mail' | 'video' | 'music',
  { amount: number; intervalSec: number; label: string }
> = {
  mail: { amount: 4, intervalSec: 5.0, label: 'Schreiben' },
  doc: { amount: 4, intervalSec: 5.0, label: 'Lesen & Arbeiten' },
  music: { amount: 4, intervalSec: 5.0, label: 'Musik tanzen' },
  video: { amount: 4, intervalSec: 5.0, label: 'Video schauen' },
};

export const IDLE_COIN_INTERVAL_SEC = 15;
export const IDLE_COIN_AMOUNT = 1;

export const FOODS: FoodDefinition[] = [
  {
    id: 'dry_bread',
    label: 'Altes Knäckebrot',
    shortDesc: '+10 Satt · -15 Laune',
    price: 0,
    hungerGain: 10,
    energyGain: -5,
    happinessGain: -15,
    hygieneDelta: -4,
    xpGain: 1,
    isBadFood: true,
  },
  {
    id: 'apple',
    label: 'Apfel',
    shortDesc: '+20 Satt · Frisch',
    price: 15,
    hungerGain: 20,
    energyGain: 8,
    happinessGain: 5,
    hygieneDelta: 4,
    xpGain: 10,
  },
  {
    id: 'donut',
    label: 'Schoko-Donut',
    shortDesc: '+18 Satt · +22 Spaß',
    price: 22,
    hungerGain: 18,
    energyGain: 12,
    happinessGain: 22,
    hygieneDelta: -3,
    xpGain: 12,
  },
  {
    id: 'pretzel',
    label: 'Brezel & Kaffee',
    shortDesc: '+24 Satt · +26 Wach',
    price: 30,
    hungerGain: 24,
    energyGain: 26,
    happinessGain: 8,
    hygieneDelta: -1,
    xpGain: 12,
  },
  {
    id: 'currywurst',
    label: 'Currywurst',
    shortDesc: '+40 Satt · +15 Spaß',
    price: 42,
    hungerGain: 40,
    energyGain: 6,
    happinessGain: 15,
    hygieneDelta: -5,
    xpGain: 16,
  },
  {
    id: 'pizza',
    label: 'Pizza',
    shortDesc: '+35 Satt · +18 Spaß',
    price: 48,
    hungerGain: 35,
    energyGain: 4,
    happinessGain: 18,
    hygieneDelta: -4,
    xpGain: 14,
  },
  {
    id: 'white_monster',
    label: 'Weißes Monster',
    shortDesc: '+50 Wach · +18 Spaß',
    price: 55,
    hungerGain: 8,
    energyGain: 50,
    happinessGain: 18,
    hygieneDelta: 0,
    xpGain: 18,
    isDrink: true,
  },
  {
    id: 'doener',
    label: 'Döner',
    shortDesc: '+46 Satt · Deftig',
    price: 65,
    hungerGain: 46,
    energyGain: 5,
    happinessGain: 16,
    hygieneDelta: -7,
    xpGain: 18,
  },
  {
    id: 'ramen',
    label: 'Ramen',
    shortDesc: '+42 Satt · +16 Wach',
    price: 80,
    hungerGain: 42,
    energyGain: 16,
    happinessGain: 18,
    hygieneDelta: -2,
    xpGain: 20,
  },
];

/* ==================== MII MAKER CATALOGS ==================== */

export const HEAD_SHAPES: { id: HeadShapeId; label: string }[] = [
  { id: 'oval', label: 'Oval' },
  { id: 'round', label: 'Rund' },
  { id: 'square', label: 'Kantig' },
  { id: 'soft_square', label: 'Sanft-Eckig' },
  { id: 'heart', label: 'Herzform' },
  { id: 'long', label: 'Lang' },
  { id: 'chubby', label: 'Pausbackig' },
  { id: 'slim_v', label: 'Schmal V' },
  { id: 'broad_jaw', label: 'Markant' },
  { id: 'diamond', label: 'Diamant' },
];

export const SKIN_TONES: { label: string; value: string }[] = [
  { label: 'Porzellan', value: '#FDE7D9' },
  { label: 'Elfenbein', value: '#F9D8C2' },
  { label: 'Hell-Rosé', value: '#F6C9B0' },
  { label: 'Pfirsich', value: '#F0C5A8' },
  { label: 'Warm', value: '#E6B492' },
  { label: 'Sonnig', value: '#D89E77' },
  { label: 'Olive', value: '#CCA07A' },
  { label: 'Goldbraun', value: '#C68B5E' },
  { label: 'Karamell', value: '#B1734A' },
  { label: 'Bronze', value: '#945B38' },
  { label: 'Kakao', value: '#744329' },
  { label: 'Espresso', value: '#522E1C' },
];

export const FACE_DETAILS: { id: FaceDetailId; label: string }[] = [
  { id: 'none', label: 'Keine' },
  { id: 'blush_soft', label: 'Zartes Rouge' },
  { id: 'blush_rosy', label: 'Rosige Wangen' },
  { id: 'freckles', label: 'Sommersprossen' },
  { id: 'dimples', label: 'Grübchen' },
  { id: 'laugh_lines', label: 'Lachfalten' },
  { id: 'wrinkles', label: 'Falten' },
  { id: 'eye_bags', label: 'Augenringe' },
  { id: 'stubble_shadow', label: 'Bartschatten' },
];

export const EYE_STYLES: { id: EyeStyleId; label: string }[] = [
  { id: 'classic', label: 'Klassik' },
  { id: 'round_big', label: 'Groß & Rund' },
  { id: 'almond', label: 'Mandel' },
  { id: 'happy_arc', label: 'Lächelnd' },
  { id: 'cool_half', label: 'Cool' },
  { id: 'anime_sparkle', label: 'Funkelnd' },
  { id: 'sleepy', label: 'Verschlafen' },
  { id: 'determined', label: 'Entschlossen' },
  { id: 'cat_eye', label: 'Katzenauge' },
  { id: 'lashes_soft', label: 'Wimpern Fein' },
  { id: 'lashes_bold', label: 'Wimpern Stark' },
  { id: 'wide_eyed', label: 'Erstaunt' },
  { id: 'narrow', label: 'Schmal' },
  { id: 'sharp', label: 'Scharf' },
  { id: 'dot_minimal', label: 'Punkt' },
  { id: 'starry', label: 'Sternenauge' },
  { id: 'fierce', label: 'Wild' },
  { id: 'wink_sassy', label: 'Zwinkern' },
];

export const EYE_COLORS: { label: string; value: string }[] = [
  { label: 'Tiefschwarz', value: '#171C26' },
  { label: 'Dunkelbraun', value: '#4A2C1D' },
  { label: 'Haselnuss', value: '#8B5A2B' },
  { label: 'Bernstein', value: '#C98A2E' },
  { label: 'Ozeanblau', value: '#2563EB' },
  { label: 'Eisblau', value: '#38BDF8' },
  { label: 'Smaragd', value: '#15803D' },
  { label: 'Mintgrün', value: '#2DD4BF' },
  { label: 'Grau', value: '#64748B' },
  { label: 'Violett', value: '#7C3AED' },
  { label: 'Rubin', value: '#DC2626' },
  { label: 'Pink', value: '#EC4899' },
];

export const EYEBROW_STYLES: { id: EyebrowStyleId; label: string }[] = [
  { id: 'flat', label: 'Gerade' },
  { id: 'arched', label: 'Geschwungen' },
  { id: 'thick', label: 'Kräftig' },
  { id: 'thin', label: 'Fein' },
  { id: 'bushy', label: 'Buschig' },
  { id: 'angled_fierce', label: 'Markant' },
  { id: 'worried', label: 'Besorgt' },
  { id: 'surprised_high', label: 'Hoch' },
  { id: 'curved_soft', label: 'Weich' },
  { id: 'unibrow', label: 'Monobraue' },
  { id: 'notched', label: 'Mit Cut' },
  { id: 'stubby', label: 'Kurz' },
  { id: 'wavy', label: 'Wellig' },
  { id: 'none', label: 'Ohne' },
];

export const NOSE_STYLES: { id: NoseStyleId; label: string }[] = [
  { id: 'button', label: 'Stupsnase' },
  { id: 'triangle', label: 'Klassik' },
  { id: 'rounded', label: 'Rund' },
  { id: 'wide', label: 'Breit' },
  { id: 'long', label: 'Lang' },
  { id: 'pointed', label: 'Spitz' },
  { id: 'snub', label: 'Klein' },
  { id: 'hook', label: 'Adlernase' },
  { id: 'flat', label: 'Flach' },
  { id: 'dot', label: 'Punkt' },
  { id: 'twin_nostril', label: 'Nasenlöcher' },
  { id: 'sculpted', label: 'Konturiert' },
];

export const MOUTH_STYLES: { id: MouthStyleId; label: string }[] = [
  { id: 'smile', label: 'Lächeln' },
  { id: 'big_grin', label: 'Breites Grinsen' },
  { id: 'open_laugh', label: 'Lachen' },
  { id: 'smirk', label: 'Frech' },
  { id: 'neutral', label: 'Neutral' },
  { id: 'cat_cute', label: 'Kätzchen :3' },
  { id: 'pout', label: 'Schmollmund' },
  { id: 'surprised', label: 'Erstaunt' },
  { id: 'lipstick_full', label: 'Volle Lippen' },
  { id: 'lipstick_thin', label: 'Feine Lippen' },
  { id: 'bucktooth', label: 'Lustig' },
  { id: 'whistle', label: 'Pfeifen' },
  { id: 'tongue_out', label: 'Zunge raus' },
  { id: 'confident', label: 'Cool' },
  { id: 'grumpy', label: 'Grummelig' },
  { id: 'gentle', label: 'Sanft' },
];

export const MOUTH_COLORS: { label: string; value: string }[] = [
  { label: 'Natur', value: '#C66B5E' },
  { label: 'Rosé', value: '#E07A86' },
  { label: 'Koralle', value: '#E85D4F' },
  { label: 'Klassik-Rot', value: '#DC2626' },
  { label: 'Beere', value: '#9D174D' },
  { label: 'Pfirsich', value: '#E68A6E' },
  { label: 'Braun-Nude', value: '#8D584A' },
  { label: 'Schwarz-Goth', value: '#1E293B' },
];

export const HAIR_STYLES: { id: HairStyleId; label: string }[] = [
  { id: 'none', label: 'Glatze' },
  { id: 'short', label: 'Wuschelig' },
  { id: 'parted', label: 'Seitenscheitel' },
  { id: 'spiky', label: 'Stachelig' },
  { id: 'curtain_bangs', label: 'Mittelscheitel' },
  { id: 'side_swept', label: 'Schräger Pony' },
  { id: 'undercut', label: 'Undercut' },
  { id: 'buzz', label: 'Kurzhaar' },
  { id: 'pompadour', label: 'Tolle' },
  { id: 'bob', label: 'Bob' },
  { id: 'wavy_shoulder', label: 'Wellig' },
  { id: 'long_straight', label: 'Lang & Glatt' },
  { id: 'ponytail', label: 'Pferdeschwanz' },
  { id: 'twin_pigtails', label: 'Zwei Zöpfe' },
  { id: 'top_bun', label: 'Dutt' },
  { id: 'curly', label: 'Locken' },
  { id: 'afro', label: 'Afro' },
  { id: 'mohawk', label: 'Irokese' },
];

export const HAIR_COLORS: { label: string; value: string }[] = [
  { label: 'Tiefschwarz', value: '#171C26' },
  { label: 'Dunkelbraun', value: '#3B251B' },
  { label: 'Kastanie', value: '#5C3D2E' },
  { label: 'Hellbraun', value: '#8B5E3C' },
  { label: 'Honigblond', value: '#C69249' },
  { label: 'Goldblond', value: '#E5BD67' },
  { label: 'Platin', value: '#EAE2CC' },
  { label: 'Kupfer', value: '#B84A24' },
  { label: 'Feuerrot', value: '#DC2626' },
  { label: 'Silber', value: '#CBD5E1' },
  { label: 'Anthrazit', value: '#475569' },
  { label: 'Ozeanblau', value: '#2563EB' },
  { label: 'Türkis', value: '#06B6D4' },
  { label: 'Smaragd', value: '#16A34A' },
  { label: 'Lila', value: '#7C3AED' },
  { label: 'Pink', value: '#EC4899' },
];

export const MUSTACHE_STYLES: { id: MustacheStyleId; label: string }[] = [
  { id: 'none', label: 'Keiner' },
  { id: 'pencil', label: 'Fein' },
  { id: 'classic', label: 'Klassik' },
  { id: 'chevron', label: 'Markant' },
  { id: 'handlebar', label: 'Zwirbel' },
  { id: 'walrus', label: 'Walross' },
];

export const BEARD_STYLES: { id: BeardStyleId; label: string }[] = [
  { id: 'none', label: 'Kein Bart' },
  { id: 'stubble', label: '3-Tage-Bart' },
  { id: 'soul_patch', label: 'Soul Patch' },
  { id: 'goatee', label: 'Ziegenbart' },
  { id: 'chin_strap', label: 'Kinn-Kontur' },
  { id: 'short_full', label: 'Vollbart Kurz' },
  { id: 'bushy_full', label: 'Vollbart Lang' },
];

export const EARRING_STYLES: { id: EarringStyleId; label: string }[] = [
  { id: 'none', label: 'Keiner' },
  { id: 'studs_both', label: 'Stecker (2x)' },
  { id: 'stud_single', label: 'Stecker (1x)' },
  { id: 'hoops_small', label: 'Kleine Ringe' },
  { id: 'hoops_large', label: 'Creolen Groß' },
  { id: 'pearl_drop', label: 'Perlenhänger' },
  { id: 'cross_drop', label: 'Kreuz-Hänger' },
  { id: 'star_studs', label: 'Stern-Stecker' },
  { id: 'nose_ring', label: 'Nasenring' },
  { id: 'brow_piercing', label: 'Brauen-Piercing' },
];

export const NECKLACE_STYLES: { id: NecklaceStyleId; label: string }[] = [
  { id: 'none', label: 'Keine' },
  { id: 'chain_thin', label: 'Feine Kette' },
  { id: 'chain_cuban', label: 'Panzerkette' },
  { id: 'pearls', label: 'Perlenkette' },
  { id: 'choker', label: 'Choker' },
  { id: 'pendant_heart', label: 'Herz-Anhänger' },
  { id: 'pendant_cross', label: 'Kreuz-Anhänger' },
  { id: 'pendant_star', label: 'Stern-Anhänger' },
  { id: 'scarf', label: 'Schal / Halstuch' },
];

export const JEWELRY_COLORS: { label: string; value: string }[] = [
  { label: 'Gold', value: '#F5C443' },
  { label: 'Silber', value: '#E2E8F0' },
  { label: 'Roségold', value: '#F0A69B' },
  { label: 'Schwarz', value: '#1E293B' },
  { label: 'Diamant', value: '#BAE6FD' },
  { label: 'Rubin', value: '#EF4444' },
  { label: 'Smaragd', value: '#10B981' },
  { label: 'Saphir', value: '#3B82F6' },
  { label: 'Amethyst', value: '#A855F7' },
  { label: 'Perle', value: '#FFFBEB' },
];

export const GLASSES_OPTIONS: { id: GlassesId; label: string }[] = [
  { id: 'none', label: 'Keine' },
  { id: 'round', label: 'Rund' },
  { id: 'nerd', label: 'Eckig' },
  { id: 'aviator', label: 'Pilotenbrille' },
  { id: 'shades', label: 'Sonnenbrille' },
  { id: 'cat_eye', label: 'Cat-Eye' },
  { id: 'half_rim', label: 'Halbrand' },
  { id: 'star', label: 'Stern-Brille' },
  { id: 'heart', label: 'Herz-Brille' },
  { id: 'monocle', label: 'Monokel' },
];

export const GLASSES_COLORS: { label: string; value: string }[] = [
  { label: 'Schwarz', value: '#171C26' },
  { label: 'Schildpatt', value: '#78350F' },
  { label: 'Gold', value: '#D4A017' },
  { label: 'Silber', value: '#94A3B8' },
  { label: 'Rot', value: '#DC2626' },
  { label: 'Blau', value: '#2563EB' },
  { label: 'Pink', value: '#EC4899' },
  { label: 'Weiß', value: '#F1F5F9' },
];

export const HATS: HatDefinition[] = [
  { id: 'none', label: 'Ohne Hut', minLevel: 1 },
  { id: 'cap', label: 'Basecap', minLevel: 1 },
  { id: 'beanie', label: 'Wollmütze', minLevel: 1 },
  { id: 'headphones', label: 'Kopfhörer', minLevel: 1 },
  { id: 'bucket', label: 'Bucket Hat', minLevel: 1 },
  { id: 'beret', label: 'Baskenmütze', minLevel: 1 },
  { id: 'cowboy', label: 'Cowboyhut', minLevel: 1 },
  { id: 'cat_ears', label: 'Katzenohren', minLevel: 1 },
  { id: 'halo', label: 'Heiligenschein', minLevel: 1 },
  { id: 'devil_horns', label: 'Teufelshörner', minLevel: 1 },
  { id: 'party', label: 'Partyhut', minLevel: 1 },
  { id: 'crown', label: 'Goldkrone', minLevel: 1 },
];

export const HAT_COLORS: { label: string; value: string }[] = [
  { label: 'Rot', value: '#DC2626' },
  { label: 'Schwarz', value: '#1E293B' },
  { label: 'Blau', value: '#2563EB' },
  { label: 'Türkis', value: '#0D9488' },
  { label: 'Beige', value: '#C69C6D' },
  { label: 'Gelb', value: '#EAB308' },
  { label: 'Lila', value: '#7C3AED' },
  { label: 'Pink', value: '#EC4899' },
  { label: 'Weiß', value: '#F1F5F9' },
];

export const SHIRT_COLORS: ShirtColorDefinition[] = [
  {
    id: 'wii-blue',
    label: 'Wii-Blau',
    primary: '#2B8AE2',
    shadow: '#164B8A',
    highlight: '#75C0FF',
  },
  {
    id: 'coral',
    label: 'Koralle',
    primary: '#E65C4F',
    shadow: '#9E2B22',
    highlight: '#FF988E',
  },
  {
    id: 'emerald',
    label: 'Wiesengrün',
    primary: '#2FA36B',
    shadow: '#18633E',
    highlight: '#6FE0A8',
  },
  {
    id: 'sun',
    label: 'Sonnengelb',
    primary: '#E8A825',
    shadow: '#A36B08',
    highlight: '#FFDB78',
  },
  {
    id: 'plum',
    label: 'Beere',
    primary: '#8B5CF6',
    shadow: '#532DA8',
    highlight: '#C2A8FF',
  },
  {
    id: 'slate',
    label: 'Graphit',
    primary: '#475569',
    shadow: '#1E293B',
    highlight: '#899BB4',
  },
  {
    id: 'midnight',
    label: 'Schwarz',
    primary: '#1E2430',
    shadow: '#090C12',
    highlight: '#475569',
  },
  {
    id: 'snow',
    label: 'Weiß',
    primary: '#E8EDF5',
    shadow: '#94A3B8',
    highlight: '#FFFFFF',
  },
  {
    id: 'rose',
    label: 'Pink',
    primary: '#EC4899',
    shadow: '#9D174D',
    highlight: '#F9A8D4',
  },
  {
    id: 'teal',
    label: 'Türkis',
    primary: '#0D9488',
    shadow: '#115E59',
    highlight: '#5EEAD4',
  },
  {
    id: 'orange',
    label: 'Orange',
    primary: '#EA580C',
    shadow: '#9A3412',
    highlight: '#FDBA74',
  },
  {
    id: 'forest',
    label: 'Tannengrün',
    primary: '#166534',
    shadow: '#052E16',
    highlight: '#4ADE80',
  },
];

export const TOP_STYLES: { id: TopStyleId; label: string; era: string }[] = [
  { id: 'classic_mii', label: 'Mii-Klassik', era: 'Wii' },
  { id: 'hoodie', label: 'Hoodie', era: 'Modern' },
  { id: 'oversized_tee', label: 'Oversized Tee', era: '2020s' },
  { id: 'puffer', label: 'Puffer-Jacke', era: 'Modern' },
  { id: 'varsity', label: 'College-Jacke', era: '90s' },
  { id: 'flannel', label: 'Flanellhemd', era: '90s' },
  { id: 'denim_jacket', label: 'Jeansjacke', era: '80s/90s' },
  { id: 'track_jacket', label: 'Trainingsjacke', era: '80s/Y2K' },
  { id: 'jersey', label: 'Sport-Trikot', era: 'Y2K' },
  { id: 'polo', label: 'Poloshirt', era: 'Preppy' },
  { id: 'turtleneck', label: 'Rollkragen', era: '70s/Chic' },
  { id: 'suit', label: 'Anzug', era: 'Business' },
];

export const PANTS_STYLES: { id: PantsStyleId; label: string; era: string }[] = [
  { id: 'baggy_jeans', label: 'Baggy Jeans', era: '90s/2020s' },
  { id: 'classic', label: 'Klassisch', era: 'Wii' },
  { id: 'cargo', label: 'Cargo-Hose', era: 'Y2K/Modern' },
  { id: 'joggers', label: 'Jogginghose', era: 'Street' },
  { id: 'shorts', label: 'Shorts', era: 'Sommer' },
  { id: 'flared', label: 'Schlaghose', era: '70s' },
  { id: 'pleated_skirt', label: 'Faltenrock', era: 'Y2K' },
  { id: 'chinos', label: 'Stoffhose', era: 'Chic' },
];

export const PANTS_COLORS: { label: string; value: string }[] = [
  { label: 'Hell-Denim', value: '#608BC1' },
  { label: 'Blau-Jeans', value: '#3B66A8' },
  { label: 'Indigo-Denim', value: '#273C63' },
  { label: 'Washed Black', value: '#2B303A' },
  { label: 'Tiefschwarz', value: '#151821' },
  { label: 'Oliv-Cargo', value: '#4D5D3B' },
  { label: 'Sand-Beige', value: '#C9B38C' },
  { label: 'Khaki', value: '#9E7E53' },
  { label: 'Grau-Melange', value: '#64748B' },
  { label: 'Cremeweiß', value: '#E6E2D8' },
  { label: 'Weinrot', value: '#7F1D1D' },
  { label: 'Tannengrün', value: '#16533B' },
];

export const SHOES_STYLES: { id: ShoesStyleId; label: string }[] = [
  { id: 'sneaker', label: 'Sneaker' },
  { id: 'chunky', label: 'Chunky' },
  { id: 'hightops', label: 'High-Tops' },
  { id: 'sport', label: 'Runner' },
  { id: 'boots', label: 'Boots' },
  { id: 'loafers', label: 'Loafer' },
  { id: 'slippers', label: 'Slides' },
];

export const SHOES_COLORS: { label: string; value: string }[] = [
  { label: 'Anthrazit', value: '#1E293B' },
  { label: 'Weiß', value: '#F1F5F9' },
  { label: 'Rot', value: '#DC2626' },
  { label: 'Blau', value: '#2563EB' },
  { label: 'Creme', value: '#E7DEC8' },
  { label: 'Braun', value: '#78350F' },
  { label: 'Oliv', value: '#4D5D3B' },
  { label: 'Gelb', value: '#EAB308' },
  { label: 'Pink', value: '#EC4899' },
  { label: 'Grün', value: '#16A34A' },
];

export interface CuratedEraOutfit {
  id: string;
  label: string;
  era: string;
  topStyle: TopStyleId;
  shirtColor: ShirtColorId;
  pantsStyle: PantsStyleId;
  pantsColor: string;
  shoesStyle: ShoesStyleId;
  shoesColor: string;
}

export const CURATED_ERA_OUTFITS: CuratedEraOutfit[] = [
  {
    id: 'street_2020s',
    label: 'Streetwear Baggy',
    era: '2020s',
    topStyle: 'hoodie',
    shirtColor: 'midnight',
    pantsStyle: 'baggy_jeans',
    pantsColor: '#608BC1',
    shoesStyle: 'chunky',
    shoesColor: '#F1F5F9',
  },
  {
    id: 'y2k_skater',
    label: 'Y2K Skater',
    era: '2000s',
    topStyle: 'oversized_tee',
    shirtColor: 'snow',
    pantsStyle: 'baggy_jeans',
    pantsColor: '#2B303A',
    shoesStyle: 'hightops',
    shoesColor: '#DC2626',
  },
  {
    id: 'cargo_puffer',
    label: 'Urban Tech',
    era: 'Modern',
    topStyle: 'puffer',
    shirtColor: 'forest',
    pantsStyle: 'cargo',
    pantsColor: '#2B303A',
    shoesStyle: 'boots',
    shoesColor: '#1E293B',
  },
  {
    id: 'varsity_90s',
    label: '90s College',
    era: '1990s',
    topStyle: 'varsity',
    shirtColor: 'coral',
    pantsStyle: 'baggy_jeans',
    pantsColor: '#3B66A8',
    shoesStyle: 'hightops',
    shoesColor: '#F1F5F9',
  },
  {
    id: 'grunge_90s',
    label: '90s Grunge',
    era: '1990s',
    topStyle: 'flannel',
    shirtColor: 'coral',
    pantsStyle: 'baggy_jeans',
    pantsColor: '#273C63',
    shoesStyle: 'boots',
    shoesColor: '#1E293B',
  },
  {
    id: 'retro_80s',
    label: '80s Track',
    era: '1980s',
    topStyle: 'track_jacket',
    shirtColor: 'teal',
    pantsStyle: 'joggers',
    pantsColor: '#151821',
    shoesStyle: 'sport',
    shoesColor: '#F1F5F9',
  },
  {
    id: 'vintage_70s',
    label: '70s Groovy',
    era: '1970s',
    topStyle: 'turtleneck',
    shirtColor: 'orange',
    pantsStyle: 'flared',
    pantsColor: '#3B66A8',
    shoesStyle: 'loafers',
    shoesColor: '#78350F',
  },
  {
    id: 'classic_wii',
    label: 'Wii Klassiker',
    era: '2006',
    topStyle: 'classic_mii',
    shirtColor: 'wii-blue',
    pantsStyle: 'classic',
    pantsColor: '#2B303A',
    shoesStyle: 'sneaker',
    shoesColor: '#1E293B',
  },
  {
    id: 'business_suit',
    label: 'Smart Business',
    era: 'Klassik',
    topStyle: 'suit',
    shirtColor: 'slate',
    pantsStyle: 'chinos',
    pantsColor: '#151821',
    shoesStyle: 'loafers',
    shoesColor: '#1E293B',
  },
  {
    id: 'y2k_skirt',
    label: 'Y2K Preppy',
    era: '2000s',
    topStyle: 'polo',
    shirtColor: 'rose',
    pantsStyle: 'pleated_skirt',
    pantsColor: '#151821',
    shoesStyle: 'chunky',
    shoesColor: '#F1F5F9',
  },
];

export const MUSIC_TRACKS = [
  { name: 'Wii-Lounge', artist: 'DeskMii Synth', bpm: 108 },
  { name: 'Lo-Fi Desktop', artist: 'Fensterblick', bpm: 92 },
  { name: '8-Bit Funk', artist: 'Taskleisten-Groove', bpm: 124 },
];

export function createDefaultMiiFace(presetIndex = 0): MiiFaceConfig {
  const presets: MiiFaceConfig[] = [
    // 0: Max — classic cheerful Nintendo Mii guy
    {
      headShape: 'oval',
      faceDetail: 'none',
      moleEnabled: false,
      moleX: 12,
      moleY: 14,
      moleSize: 1.8,
      eyeStyle: 'classic',
      eyeColor: '#2563EB',
      eyeY: -2,
      eyeSpacing: 12.5,
      eyeSize: 1.04,
      eyeRotation: 0,
      eyebrowStyle: 'curved_soft',
      eyebrowColor: '#4A2E20',
      eyebrowY: -1,
      eyebrowSpacing: 12.5,
      eyebrowSize: 1.0,
      eyebrowRotation: 0,
      noseStyle: 'triangle',
      noseY: 1,
      noseSize: 1.0,
      mouthStyle: 'smile',
      mouthColor: '#C66B5E',
      mouthY: 0,
      mouthSize: 1.02,
      mustacheStyle: 'none',
      mustacheY: 0,
      mustacheSize: 1.0,
      beardStyle: 'none',
      facialHairColor: '#4A2E20',
      hairFlip: false,
    },
    // 1: Lena — bright eyes, soft lashes, rosy cheeks
    {
      headShape: 'heart',
      faceDetail: 'blush_soft',
      moleEnabled: true,
      moleX: -12,
      moleY: 10,
      moleSize: 1.5,
      eyeStyle: 'lashes_soft',
      eyeColor: '#15803D',
      eyeY: -2,
      eyeSpacing: 12.5,
      eyeSize: 1.08,
      eyeRotation: -0.04,
      eyebrowStyle: 'arched',
      eyebrowColor: '#6B4226',
      eyebrowY: -2,
      eyebrowSpacing: 12.5,
      eyebrowSize: 0.95,
      eyebrowRotation: 0,
      noseStyle: 'button',
      noseY: 1,
      noseSize: 0.9,
      mouthStyle: 'gentle',
      mouthColor: '#E07A86',
      mouthY: 0,
      mouthSize: 1.0,
      mustacheStyle: 'none',
      mustacheY: 0,
      mustacheSize: 1.0,
      beardStyle: 'none',
      facialHairColor: '#6B4226',
      hairFlip: false,
    },
    // 2: Opa Heinz — silver hair, classic mustache, laugh lines
    {
      headShape: 'broad_jaw',
      faceDetail: 'laugh_lines',
      moleEnabled: false,
      moleX: 11,
      moleY: 13,
      moleSize: 1.8,
      eyeStyle: 'happy_arc',
      eyeColor: '#4A2C1D',
      eyeY: -2,
      eyeSpacing: 13,
      eyeSize: 1.0,
      eyeRotation: 0,
      eyebrowStyle: 'bushy',
      eyebrowColor: '#CBD5E1',
      eyebrowY: -2,
      eyebrowSpacing: 13,
      eyebrowSize: 1.15,
      eyebrowRotation: 0.04,
      noseStyle: 'rounded',
      noseY: 1,
      noseSize: 1.15,
      mouthStyle: 'smile',
      mouthColor: '#C66B5E',
      mouthY: 2,
      mouthSize: 0.95,
      mustacheStyle: 'walrus',
      mustacheY: 0,
      mustacheSize: 1.1,
      beardStyle: 'none',
      facialHairColor: '#CBD5E1',
      hairFlip: false,
    },
    // 3: Kevin — cool undercut/spiky, smirk, chain
    {
      headShape: 'soft_square',
      faceDetail: 'none',
      moleEnabled: false,
      moleX: 12,
      moleY: 12,
      moleSize: 1.8,
      eyeStyle: 'cool_half',
      eyeColor: '#8B5A2B',
      eyeY: -2,
      eyeSpacing: 12.5,
      eyeSize: 1.0,
      eyeRotation: 0.05,
      eyebrowStyle: 'notched',
      eyebrowColor: '#171C26',
      eyebrowY: -1,
      eyebrowSpacing: 12.5,
      eyebrowSize: 1.05,
      eyebrowRotation: 0.08,
      noseStyle: 'sculpted',
      noseY: 1,
      noseSize: 1.0,
      mouthStyle: 'smirk',
      mouthColor: '#C66B5E',
      mouthY: 0,
      mouthSize: 1.05,
      mustacheStyle: 'none',
      mustacheY: 0,
      mustacheSize: 1.0,
      beardStyle: 'stubble',
      facialHairColor: '#171C26',
      hairFlip: false,
    },
  ];
  return { ...presets[Math.abs(presetIndex) % presets.length] };
}

export function createDefaultProfile(
  id = 'mii-default',
  presetIndex = 0
): MiiProfile {
  const idx = Math.abs(presetIndex) % PRESET_FACES.length;
  const preset = PRESET_FACES[idx];
  const starterHair: HairStyleId[] = ['short', 'wavy_shoulder', 'parted', 'undercut'];
  const starterHairColor = ['#5C3D2E', '#8B5E3C', '#CBD5E1', '#171C26'];
  const starterShirt: MiiProfile['shirtColor'][] = ['wii-blue', 'coral', 'emerald', 'midnight'];
  const starterEarrings: EarringStyleId[] = ['none', 'hoops_small', 'none', 'stud_single'];
  const starterNecklace: NecklaceStyleId[] = ['none', 'pendant_heart', 'none', 'chain_cuban'];
  const starterGlasses: GlassesId[] = ['none', 'none', 'round', 'none'];

  return {
    id,
    name: preset.defaultName,
    faceMode: 'mii',
    miiFace: createDefaultMiiFace(idx),
    facePresetId: preset.id,
    customFaceDataUrl: null,
    crop: { ...preset.defaultCrop },
    skinTone: preset.skinTone,
    bodyHeight: 1.0,
    bodyWidth: 1.0,
    hairStyle: starterHair[idx],
    hairColor: starterHairColor[idx],
    glasses: starterGlasses[idx],
    glassesColor: '#171C26',
    earrings: starterEarrings[idx],
    earringsColor: '#F5C443',
    necklace: starterNecklace[idx],
    necklaceColor: '#F5C443',
    shoesStyle: 'sneaker',
    shoesColor: '#1E293B',
    topStyle: 'classic_mii',
    shirtColor: starterShirt[idx],
    pantsStyle: 'classic',
    pantsColor: '#334155',
    hat: 'none',
    hatColor: '#DC2626',
    shirtTextureDataUrl: null,
    pantsTextureDataUrl: null,
  };
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randomizeMiiProfile(base: MiiProfile): MiiProfile {
  const hairColor = pickRandom(HAIR_COLORS).value;
  const facialHairRoll = Math.random();
  const hasBeard = facialHairRoll < 0.24;
  const hasMustache = facialHairRoll < 0.18;
  const jewelryColor = pickRandom(JEWELRY_COLORS).value;

  return {
    ...base,
    faceMode: 'mii',
    skinTone: pickRandom(SKIN_TONES).value,
    bodyHeight: Number((0.9 + Math.random() * 0.22).toFixed(2)),
    bodyWidth: Number((0.88 + Math.random() * 0.24).toFixed(2)),
    hairStyle: pickRandom(HAIR_STYLES).id,
    hairColor,
    glasses: Math.random() < 0.35 ? pickRandom(GLASSES_OPTIONS).id : 'none',
    glassesColor: pickRandom(GLASSES_COLORS).value,
    earrings: Math.random() < 0.45 ? pickRandom(EARRING_STYLES).id : 'none',
    earringsColor: jewelryColor,
    necklace: Math.random() < 0.45 ? pickRandom(NECKLACE_STYLES).id : 'none',
    necklaceColor: jewelryColor,
    hat: Math.random() < 0.32 ? pickRandom(HATS).id : 'none',
    hatColor: pickRandom(HAT_COLORS).value,
    topStyle: pickRandom(TOP_STYLES).id,
    shirtColor: pickRandom(SHIRT_COLORS).id,
    pantsStyle: pickRandom(PANTS_STYLES).id,
    pantsColor: pickRandom(PANTS_COLORS).value,
    shoesStyle: pickRandom(SHOES_STYLES).id,
    shoesColor: pickRandom(SHOES_COLORS).value,
    miiFace: {
      headShape: pickRandom(HEAD_SHAPES).id,
      faceDetail: Math.random() < 0.45 ? pickRandom(FACE_DETAILS).id : 'none',
      moleEnabled: Math.random() < 0.25,
      moleX: Math.round((Math.random() - 0.5) * 28),
      moleY: Math.round(2 + Math.random() * 16),
      moleSize: Number((1.4 + Math.random() * 1.1).toFixed(1)),
      eyeStyle: pickRandom(EYE_STYLES).id,
      eyeColor: pickRandom(EYE_COLORS).value,
      eyeY: Math.round(-4 + Math.random() * 6),
      eyeSpacing: Number((10.5 + Math.random() * 4.5).toFixed(1)),
      eyeSize: Number((0.88 + Math.random() * 0.28).toFixed(2)),
      eyeRotation: Number(((Math.random() - 0.5) * 0.24).toFixed(2)),
      eyebrowStyle: pickRandom(EYEBROW_STYLES).id,
      eyebrowColor: hairColor,
      eyebrowY: Math.round(-4 + Math.random() * 5),
      eyebrowSpacing: Number((10.5 + Math.random() * 4.5).toFixed(1)),
      eyebrowSize: Number((0.85 + Math.random() * 0.3).toFixed(2)),
      eyebrowRotation: Number(((Math.random() - 0.5) * 0.28).toFixed(2)),
      noseStyle: pickRandom(NOSE_STYLES).id,
      noseY: Math.round(-2 + Math.random() * 5),
      noseSize: Number((0.85 + Math.random() * 0.3).toFixed(2)),
      mouthStyle: pickRandom(MOUTH_STYLES).id,
      mouthColor: pickRandom(MOUTH_COLORS).value,
      mouthY: Math.round(-2 + Math.random() * 5),
      mouthSize: Number((0.88 + Math.random() * 0.28).toFixed(2)),
      mustacheStyle: hasMustache ? pickRandom(MUSTACHE_STYLES).id : 'none',
      mustacheY: 0,
      mustacheSize: 1.0,
      beardStyle: hasBeard ? pickRandom(BEARD_STYLES).id : 'none',
      facialHairColor: hairColor,
      hairFlip: Math.random() < 0.5,
    },
  };
}

export const INITIAL_NEEDS: NeedsState = {
  hunger: 82,
  hygiene: 88,
  happiness: 84,
  energy: 86,
};

export function xpRequiredForLevel(level: number): number {
  return 60 + (level - 1) * 45;
}

export function getNeedStatusLabel(value: number, type: keyof NeedsState): string {
  if (type === 'hunger') {
    if (value >= 75) return 'Satt';
    if (value >= 45) return 'Okay';
    if (value >= 20) return 'Hungrig';
    return 'Kohldampf';
  }
  if (type === 'hygiene') {
    if (value >= 75) return 'Sauber';
    if (value >= 45) return 'Geht so';
    if (value >= 20) return 'Mief';
    return 'Dreckig';
  }
  if (type === 'happiness') {
    if (value >= 75) return 'Top';
    if (value >= 45) return 'Entspannt';
    if (value >= 20) return 'Öde';
    return 'Traurig';
  }
  if (value >= 75) return 'Wach';
  if (value >= 45) return 'Fit';
  if (value >= 20) return 'Müde';
  return 'K.O.';
}

export const SPEECH_LINES = {
  greeting: [
    'Servus! Na, heut wieder fleißig oder bloß Tabs am Sammeln?',
    'Grüß dich! Bereit für a weng Desktop-Gaudi?',
    'Servusla! Schee, dassd do bist — wos steht heut oo?',
    'Horch amol! Ich halt derweil scho die Stellung do herunten.',
  ],
  pet: [
    'Hehe, basst scho — des is fei gor ned verkehrt!',
    'Obacht, mach mer ned mei scheene Frisur kabudd!',
    'Zehn vo zehn Streichler, fei echt guad.',
    'Na guad, ich gib’s zu — des dut fei richtig wohl.',
    'Allmächd, des kitzelt a weng!',
  ],
  eat: [
    'Allmächd, is des fei guad — genau wos ich braucht hob!',
    'Mmmh, a gscheide Brotzeit! Vergelt’s Gott!',
    'Basst scho! Etz hob ich wieder gscheit Kraft im Tank.',
    'Des geht nunder wie Öl, fei wirklich 1A!',
    'So lässt sich’s aufm Bildschirm fei aushaldn, gell?',
  ],
  whiteMonster: [
    'WEISSES MONSTER!! Allmächd, ich seh auf amol alles in 240 Hz!',
    'Null Zucker, hundert Prozent Vollgas — etzala geht’s rund!',
    'Obacht, etz renn ich glatt durch d’Wänd!',
    'Des zischt fei nei! Mei Herz macht etz scho Kirmes.',
  ],
  badFood: [
    'Uff... staubtrockens Knäckebrod? Spar mer etz auf a Häusla?',
    'Schmeckt a weng wie Bappdeckel, awer basst scho...',
    'Allmächd, wos für a Gebrösel! Nächstmol a Pizza oder a Brodworscht, gell?',
    'Besser als gor nix... awer fei grad so.',
  ],
  broke: [
    'Im Geldbeutel is Ebbe — tipp amol a weng wos, no verdien ich fei mid!',
    'Zu wenig Geld! Schreib gschwind wos, no basst’s wieder.',
    'Dafür langt’s etz noch ned ganz. A paar Dollarla fehlen noch.',
  ],
  clean: [
    'Frisch wie aus der Waschanlach, basst scho!',
    'Ahhh, etz glänz ich fei wieder wie nei!',
    'Riecht direkt nach Sommer und Seifn, schee!',
    'Subber, etz kann ich mich wieder sehn lossn.',
  ],
  ball: [
    'Her mit dem Ball, ich mach etz an Fallrückzieher!',
    'Guader Pass! Guck amol mei Technik oo!',
    'Tooor! Naja, basst scho — fast!',
    'Ned schlecht, mach mer gleich noch a Ründla!',
  ],
  pickup: [
    'Allmächd, is des fei hoch do droben!',
    'Huii! Wo trägst mich denn etzala hi?',
    'Obacht, ich hob a weng Höhenangst, gell!',
    'Freiflug übern Desktop — ned schlecht!',
  ],
  climb: [
    'Do droben host fei die allerbeste Aussicht!',
    'Basst scho, a perfekts Plätzla — do bleib ich etz erstamol.',
    'Richtig gemütlich do auf der Fensterkantn!',
    'Vo do droben hob ich fei alles im Blick.',
    'Kletter-Profi am Werk — und etz erstamol d’Füß baumeln lossn.',
  ],
  windowHop: [
    'Oha, a neis Fensterla! Do muss ich gleich nauf!',
    'Wart amol, ich kletter gschwind num aufs neie Fenster!',
    'Allmächd, a neis Dach! Ich bin scho unterwegs!',
    'Amol gschwind umsteign aufs nächste Fensterla!',
  ],
  hiding: [
    'Psst... ich bin offiziell im Tarnmodus, gell.',
    'Siehst mich? Naa, siehst mich fei ned!',
    'Die beste Deckung aufm ganzen Bildschirm!',
    'Bloß amol gschwind linsen, wos du do so treibst...',
    'Geheimagent DeskMii — horch, mich findt fei keiner!',
  ],
  video: [
    'Ui, Filmabend! Ich hol gschwind s’Popcorn.',
    'Fei echt spannend! Awer nix verratn, gell?',
    'Popcorn steht bereit, kann weitergehn!',
    'Guade Wahl, ich guck amol a weng mit.',
  ],
  doc: [
    'Allmächd, bist du fleißig am Tippen! Ich mach gleich mit.',
    'Schaut fei wichtig aus — ich schreib gschwind mei Notizen dazu.',
    'Schaff-Modus oo! +4 $ laafn nei.',
    'Tipp, tipp, tipp... des pack mer heut locker!',
  ],
  mail: [
    'Klingt fei gscheit professionell — bloß kann Tippfehler neihaun!',
    'Ich schreib nebenher aa amol an wichtigen Brief.',
    'Fleißig am Schreiben! Des füllt unser Brotzeit-Kassla.',
    'D’Tastatur glüht scho! Basst scho, ich bleib dran.',
  ],
  music: [
    'Oh jaa, der Beat geht fei gscheit ins Bein!',
    'Starks Lied! Zeit für d’Taskleisten-Kärwa!',
    'Der Kopf nickt ganz vo allaa mit — basst scho!',
    'Musi oo, Welt aus, etz wird getanzt!',
  ],
  idleChatter: [
    'Schee ruhig do herunten aufm Desktop, basst scho.',
    'Sagst einfach Bscheid, wenn ich bei wos zuguckn soll.',
    'A kleins Brotzeitla zwischendurch wär fei scho schee...',
    'Ich pass derweil do herunten auf dei Taskleistn auf.',
    'Ob heut noch amol a Ball fliegt?',
    'Manchmal is einfach a weng rumhockn des Allerbeste.',
    'Vergiss ned, zwischendurch amol wos zum Trinkn, gell!',
    'Mir gfallt’s fei richtig guad auf deim Bildschirm.',
    'Horch amol, wusstest du, dass ich sogar beim Rumstehn spar?',
    'Wennst wos schreibst, helf ich dir gleich fleißig mit!',
  ],
  perchedChatter: [
    'Ganz ehrlich, die Fensterkantn is fei bequem wie a Sofa.',
    'Ich baumel do einfach noch a weng mit die Füß.',
    'Gscheide Fenster-Bauweis, hält mich locker aus!',
    'Vo do droben schaut d’Taskleistn fei ganz schee weit weg aus.',
    'Do bleib ich etz erstamol ganz entspannt hockn.',
    'Zieh des Fensterla bloß ned zu schnell weg, hehe!',
  ],
  nudgeIcon: ['Huch, Entschuldigung!'],
  nudgeTrash: ['Ordnung muss fei sei!'],
  sleep: [
    'Ich mach etz gschwind d’Augn zu... guade Nacht!',
    'Akku aufladn — weckst mich, wenn’s wos zum Essn gibt, gell?',
    'A kleins Schläfla etzala. Bis gleich!',
  ],
  wake: [
    'Gääähn... basst scho, bin wieder am Start!',
    'Frisch ausgschlafn! Wos hob ich denn verpasst?',
    'Servus! Wieder fit für neie Streich!',
  ],
  hungry: [
    'Mei Magen knurrt scho wie a Bär — host a kleins Brotzeitla?',
    'A kleins Happenla wär etz fei a Traum!',
    'Langsam krieg ich gscheit Kohldampf, gell!',
  ],
  dirty: [
    'Ich könnt fei mal wieder a gscheide Duschn vertragn.',
    'A weng staubig do — Schwamm oder Duschn wär subber!',
    'Zeit für a weng Wellness, ich glänz gor nimma.',
  ],
  bored: [
    'Mir is fei a weng langweilig — werf mer a Ründla Ball?',
    'Lust auf a weng Gaudi aufm Desktop?',
    'Soll mer amol a Fensterla naufklettern oder Ball spieln?',
  ],
  sleepy: [
    'Puh, mei Augn wern langsam ganz schee schwer...',
    'Entweder a kleins Schläfla oder a Weißes Monster!',
    'Ich brauch fei bald amol a kleins Päusla.',
  ],
};
