export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'NEGLECTED';

export type ViewMode = 'DESKTOP' | 'WIDGET';

export type ToolMode = 'HAND' | 'SPONGE' | 'HAMMER';

export type SlapstickGagId = 'boxing_glove' | 'anvil' | 'zap';

export type FoodId =
  | 'dry_bread'
  | 'white_monster'
  | 'doener'
  | 'pizza'
  | 'currywurst'
  | 'ramen'
  | 'pretzel'
  | 'apple'
  | 'donut';

export type FaceMode = 'mii' | 'photo';

export type HeadShapeId =
  | 'oval'
  | 'round'
  | 'square'
  | 'soft_square'
  | 'heart'
  | 'long'
  | 'chubby'
  | 'slim_v'
  | 'broad_jaw'
  | 'diamond';

export type FaceDetailId =
  | 'none'
  | 'blush_soft'
  | 'blush_rosy'
  | 'freckles'
  | 'dimples'
  | 'laugh_lines'
  | 'wrinkles'
  | 'eye_bags'
  | 'stubble_shadow';

export type EyeStyleId =
  | 'classic'
  | 'round_big'
  | 'almond'
  | 'happy_arc'
  | 'cool_half'
  | 'anime_sparkle'
  | 'sleepy'
  | 'determined'
  | 'cat_eye'
  | 'lashes_soft'
  | 'lashes_bold'
  | 'wide_eyed'
  | 'narrow'
  | 'sharp'
  | 'dot_minimal'
  | 'starry'
  | 'fierce'
  | 'wink_sassy';

export type EyebrowStyleId =
  | 'flat'
  | 'arched'
  | 'thick'
  | 'thin'
  | 'bushy'
  | 'angled_fierce'
  | 'worried'
  | 'surprised_high'
  | 'curved_soft'
  | 'unibrow'
  | 'notched'
  | 'stubby'
  | 'wavy'
  | 'none';

export type NoseStyleId =
  | 'button'
  | 'triangle'
  | 'rounded'
  | 'wide'
  | 'long'
  | 'pointed'
  | 'snub'
  | 'hook'
  | 'flat'
  | 'dot'
  | 'twin_nostril'
  | 'sculpted';

export type MouthStyleId =
  | 'smile'
  | 'big_grin'
  | 'open_laugh'
  | 'smirk'
  | 'neutral'
  | 'cat_cute'
  | 'pout'
  | 'surprised'
  | 'lipstick_full'
  | 'lipstick_thin'
  | 'bucktooth'
  | 'whistle'
  | 'tongue_out'
  | 'confident'
  | 'grumpy'
  | 'gentle';

export type MustacheStyleId =
  | 'none'
  | 'pencil'
  | 'classic'
  | 'handlebar'
  | 'walrus'
  | 'chevron';

export type BeardStyleId =
  | 'none'
  | 'stubble'
  | 'soul_patch'
  | 'goatee'
  | 'chin_strap'
  | 'short_full'
  | 'bushy_full';

export type EarringStyleId =
  | 'none'
  | 'studs_both'
  | 'stud_single'
  | 'hoops_small'
  | 'hoops_large'
  | 'pearl_drop'
  | 'cross_drop'
  | 'star_studs'
  | 'nose_ring'
  | 'brow_piercing';

export type NecklaceStyleId =
  | 'none'
  | 'chain_thin'
  | 'chain_cuban'
  | 'pearls'
  | 'choker'
  | 'pendant_heart'
  | 'pendant_cross'
  | 'pendant_star'
  | 'scarf';

export type HatId =
  | 'none'
  | 'cap'
  | 'beanie'
  | 'headphones'
  | 'bucket'
  | 'beret'
  | 'cowboy'
  | 'cat_ears'
  | 'halo'
  | 'devil_horns'
  | 'party'
  | 'crown';

export type ShirtColorId =
  | 'wii-blue'
  | 'coral'
  | 'emerald'
  | 'sun'
  | 'plum'
  | 'slate'
  | 'midnight'
  | 'snow'
  | 'rose'
  | 'teal'
  | 'orange'
  | 'forest';

export type HairStyleId =
  | 'none'
  | 'short'
  | 'parted'
  | 'spiky'
  | 'bob'
  | 'long_straight'
  | 'wavy_shoulder'
  | 'ponytail'
  | 'twin_pigtails'
  | 'top_bun'
  | 'curly'
  | 'afro'
  | 'side_swept'
  | 'undercut'
  | 'buzz'
  | 'mohawk'
  | 'pompadour'
  | 'curtain_bangs';

export type GlassesId =
  | 'none'
  | 'round'
  | 'nerd'
  | 'aviator'
  | 'shades'
  | 'cat_eye'
  | 'half_rim'
  | 'star'
  | 'heart'
  | 'monocle';

export type TopStyleId =
  | 'classic_mii'
  | 'oversized_tee'
  | 'hoodie'
  | 'varsity'
  | 'denim_jacket'
  | 'puffer'
  | 'flannel'
  | 'polo'
  | 'suit'
  | 'turtleneck'
  | 'jersey'
  | 'track_jacket';

export type PantsStyleId =
  | 'classic'
  | 'baggy_jeans'
  | 'cargo'
  | 'joggers'
  | 'shorts'
  | 'flared'
  | 'pleated_skirt'
  | 'chinos';

export type ShoesStyleId =
  | 'sneaker'
  | 'chunky'
  | 'hightops'
  | 'sport'
  | 'boots'
  | 'loafers'
  | 'slippers';

export type DesktopWindowKind = 'video' | 'doc' | 'mail' | 'music';

export type DesktopActivityKind = 'none' | DesktopWindowKind;

export type MoodState =
  | 'happy'
  | 'content'
  | 'hungry'
  | 'dirty'
  | 'sleepy'
  | 'sleeping'
  | 'playing'
  | 'picked_up'
  | 'climbing'
  | 'hiding'
  | 'watching_video'
  | 'reading_doc'
  | 'writing_mail'
  | 'dancing_music'
  | 'energized'
  | 'critical';

export interface FaceCrop {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface PresetFace {
  id: string;
  label: string;
  defaultName: string;
  src: string;
  skinTone: string;
  defaultCrop: FaceCrop;
}

export interface MiiFaceConfig {
  headShape: HeadShapeId;
  faceDetail: FaceDetailId;
  moleEnabled: boolean;
  moleX: number;
  moleY: number;
  moleSize: number;
  eyeStyle: EyeStyleId;
  eyeColor: string;
  eyeY: number;
  eyeSpacing: number;
  eyeSize: number;
  eyeRotation: number;
  eyebrowStyle: EyebrowStyleId;
  eyebrowColor: string;
  eyebrowY: number;
  eyebrowSpacing: number;
  eyebrowSize: number;
  eyebrowRotation: number;
  noseStyle: NoseStyleId;
  noseY: number;
  noseSize: number;
  mouthStyle: MouthStyleId;
  mouthColor: string;
  mouthY: number;
  mouthSize: number;
  mustacheStyle: MustacheStyleId;
  mustacheY: number;
  mustacheSize: number;
  beardStyle: BeardStyleId;
  facialHairColor: string;
  hairFlip: boolean;
}

export interface MiiProfile {
  id: string;
  name: string;
  faceMode: FaceMode;
  miiFace: MiiFaceConfig;
  facePresetId: string;
  customFaceDataUrl: string | null;
  crop: FaceCrop;
  skinTone: string;
  bodyHeight: number;
  bodyWidth: number;
  hairStyle: HairStyleId;
  hairColor: string;
  glasses: GlassesId;
  glassesColor: string;
  earrings: EarringStyleId;
  earringsColor: string;
  necklace: NecklaceStyleId;
  necklaceColor: string;
  shoesStyle: ShoesStyleId;
  shoesColor: string;
  topStyle: TopStyleId;
  shirtColor: ShirtColorId;
  pantsStyle: PantsStyleId;
  pantsColor: string;
  hat: HatId;
  hatColor: string;
  shirtTextureDataUrl: string | null;
  pantsTextureDataUrl: string | null;
}

export interface SavedOutfitPreset {
  id: string;
  name: string;
  topStyle?: TopStyleId;
  shirtColor: ShirtColorId;
  pantsStyle?: PantsStyleId;
  pantsColor: string;
  hat: HatId;
  hatColor?: string;
  glasses: GlassesId;
  glassesColor?: string;
  earrings?: EarringStyleId;
  earringsColor?: string;
  necklace?: NecklaceStyleId;
  necklaceColor?: string;
  shoesStyle: ShoesStyleId;
  shoesColor: string;
  shirtTextureDataUrl: string | null;
  pantsTextureDataUrl: string | null;
}

export interface NeedsState {
  hunger: number;
  hygiene: number;
  happiness: number;
  energy: number;
}

export interface BuddyProgress {
  level: number;
  xp: number;
  coins: number;
  careActions: number;
  bestBallCombo: number;
  createdAt: number;
}

export interface SavedMiiSlot {
  profile: MiiProfile;
  needs: NeedsState;
  progress: BuddyProgress;
  isSleeping: boolean;
}

export interface SavedGameData {
  slots: SavedMiiSlot[];
  activeSlotId: string;
  savedOutfits: SavedOutfitPreset[];
  viewMode: ViewMode;
  muted: boolean;
  windowsBridgeEnabled: boolean;
  lastSavedAt: number;
}

export interface DesktopWindowState {
  id: string;
  kind: DesktopWindowKind;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isOpen: boolean;
  isFullscreen?: boolean;
  isPlaying?: boolean;
  textContent?: string;
  mailSubject?: string;
  mailBody?: string;
  trackIndex?: number;
}

export interface DesktopIconDescriptor {
  id: string;
  label: string;
  kind: DesktopWindowKind | 'trash' | 'studio';
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RealWindowsRect {
  id: string;
  title: string;
  process: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isFullscreen?: boolean;
}

export interface ExternalWindowsState {
  connected: boolean;
  activeTitle: string;
  processName: string;
  activity: DesktopActivityKind;
  windowRect?: {
    x: number;
    y: number;
    width: number;
    height: number;
  } | null;
  windows?: RealWindowsRect[];
  taskbarTop?: number | null;
  cursor?: { x: number; y: number } | null;
  isTyping?: boolean;
}

export interface HudSnapshot {
  needs: NeedsState;
  progress: BuddyProgress;
  mood: MoodState;
  isSleeping: boolean;
  ballCombo: number;
  speechText: string | null;
  neglectedSeconds: number;
  activeActivity: DesktopActivityKind;
  isClimbingOrPerched: boolean;
  isHidingBehindWindow: boolean;
}

export interface FoodDefinition {
  id: FoodId;
  label: string;
  shortDesc: string;
  price: number;
  hungerGain: number;
  energyGain: number;
  happinessGain: number;
  hygieneDelta: number;
  xpGain: number;
  isDrink?: boolean;
  isBadFood?: boolean;
}

export interface HatDefinition {
  id: HatId;
  label: string;
  minLevel: number;
}

export interface ShirtColorDefinition {
  id: ShirtColorId;
  label: string;
  primary: string;
  shadow: string;
  highlight: string;
}
