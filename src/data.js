const STORAGE_KEY = 'deskmii_v3_save';

export const SKIN_TONES = [
  { id: 'porcelain', label: 'Hell', value: '#FDE4D0' },
  { id: 'ivory', label: 'Elfenbein', value: '#F7D2B8' },
  { id: 'peach', label: 'Pfirsich', value: '#F0BC98' },
  { id: 'warm', label: 'Warm', value: '#DF9F74' },
  { id: 'tan', label: 'Gebräunt', value: '#C68256' },
  { id: 'caramel', label: 'Karamell', value: '#A5643D' },
  { id: 'chestnut', label: 'Kastanie', value: '#7C472B' },
  { id: 'espresso', label: 'Tiefbraun', value: '#522E1C' },
];

export const HAIR_COLORS = [
  { label: 'Tiefschwarz', value: '#1A1E26' },
  { label: 'Dunkelbraun', value: '#38241B' },
  { label: 'Kastanie', value: '#5E3A28' },
  { label: 'Hellbraun', value: '#8C5C3C' },
  { label: 'Honigblond', value: '#C9944B' },
  { label: 'Goldblond', value: '#E4BD69' },
  { label: 'Platin', value: '#E8E0CC' },
  { label: 'Kupferrot', value: '#A84226' },
  { label: 'Kirschrot', value: '#9F1D35' },
  { label: 'Silbergrau', value: '#9BA4B0' },
  { label: 'Ozeanblau', value: '#2563EB' },
  { label: 'Waldgrün', value: '#1E7A56' },
];

export const OUTFIT_COLORS = [
  '#1F2937', '#334155', '#E2E8F0', '#F8FAFC',
  '#DC2626', '#EA580C', '#D97706', '#16A34A',
  '#0D9488', '#2563EB', '#4F46E5', '#7C3AED',
  '#DB2777', '#78350F', '#3F6212', '#1E3A5F',
];

export const HAIR_STYLES = [
  { id: 'none', label: 'Glatze' },
  { id: 'short', label: 'Wuschelig' },
  { id: 'fluffy_fringe', label: 'Fluffy Fringe' },
  { id: 'low_taper', label: 'Taper Fade' },
  { id: 'messy_quiff', label: 'Messy Quiff' },
  { id: 'slick_back', label: 'Slick Back' },
  { id: 'parted', label: 'Seitenscheitel' },
  { id: 'curtain_bangs', label: 'Mittelscheitel' },
  { id: 'side_swept', label: 'Schräger Pony' },
  { id: 'undercut', label: 'Undercut' },
  { id: 'spiky', label: 'Stachelig' },
  { id: 'buzz', label: 'Kurzhaar' },
  { id: 'pompadour', label: 'Tolle' },
  { id: 'wolf_cut', label: 'Wolf Cut' },
  { id: 'bob', label: 'Bob' },
  { id: 'wavy_shoulder', label: 'Wellig' },
  { id: 'beach_waves', label: 'Beach Waves' },
  { id: 'long_straight', label: 'Lang & Glatt' },
  { id: 'layered_long', label: 'Stufenlang' },
  { id: 'ponytail', label: 'Pferdeschwanz' },
  { id: 'high_ponytail', label: 'Hoher Zopf' },
  { id: 'twin_pigtails', label: 'Zwei Zöpfe' },
  { id: 'braids', label: 'Flechtzöpfe' },
  { id: 'top_bun', label: 'Dutt' },
  { id: 'curly', label: 'Locken' },
  { id: 'afro', label: 'Afro' },
  { id: 'dreadlocks', label: 'Dreadlocks' },
  { id: 'mohawk', label: 'Irokese' },
];

export const TOP_STYLES = [
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'tshirt', label: 'T-Shirt' },
  { id: 'puffer', label: 'Daunenjacke' },
  { id: 'denim', label: 'Jeansjacke' },
  { id: 'varsity', label: 'College-Jacke' },
  { id: 'flannel', label: 'Karo-Flanell' },
  { id: 'suit', label: 'Anzug & Krawatte' },
  { id: 'sweater', label: 'Strickpulli' },
  { id: 'track', label: 'Trainingsjacke' },
  { id: 'polo', label: 'Poloshirt' },
  { id: 'turtleneck', label: 'Rollkragen' },
  { id: 'jacket', label: 'Lederjacke' },
];

export const PANTS_STYLES = [
  { id: 'jeans', label: 'Jeans' },
  { id: 'baggy', label: 'Baggy Jeans' },
  { id: 'cargo', label: 'Cargo-Hose' },
  { id: 'joggers', label: 'Jogginghose' },
  { id: 'chinos', label: 'Chino' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'flared', label: 'Schlaghose' },
  { id: 'skirt', label: 'Faltenrock' },
];

export const SHOE_STYLES = [
  { id: 'sneaker', label: 'Sneaker' },
  { id: 'chunky', label: 'Chunky' },
  { id: 'hightops', label: 'High-Tops' },
  { id: 'boots', label: 'Stiefel' },
  { id: 'loafers', label: 'Loafer' },
  { id: 'sport', label: 'Laufschuh' },
  { id: 'slippers', label: 'Schlappen' },
];

export const GLASSES_STYLES = [
  { id: 'none', label: 'Keine' },
  { id: 'round', label: 'Rund' },
  { id: 'nerd', label: 'Eckig' },
  { id: 'aviator', label: 'Pilotenbrille' },
  { id: 'shades', label: 'Sonnenbrille' },
];

export const HAT_STYLES = [
  { id: 'none', label: 'Keine' },
  { id: 'cap', label: 'Cap' },
  { id: 'beanie', label: 'Beanie' },
  { id: 'crown', label: 'Krone' },
  { id: 'headphones', label: 'Kopfhörer' },
];

export const EYE_STYLES = [
  { id: 'round', label: 'Klassisch' },
  { id: 'almond', label: 'Mandel' },
  { id: 'anime', label: 'Glanz' },
  { id: 'relaxed', label: 'Entspannt' },
  { id: 'sharp', label: 'Wach' },
];

export const EYEBROW_STYLES = [
  { id: 'natural', label: 'Natürlich' },
  { id: 'thick', label: 'Kräftig' },
  { id: 'arched', label: 'Geschwungen' },
  { id: 'flat', label: 'Gerade' },
];

export const MOUTH_STYLES = [
  { id: 'smile', label: 'Lächeln' },
  { id: 'grin', label: 'Grinsen' },
  { id: 'neutral', label: 'Ruhig' },
  { id: 'smirk', label: 'Schmunzeln' },
];

export const BEARD_STYLES = [
  { id: 'none', label: 'Glatt' },
  { id: 'stubble', label: 'Dreitagebart' },
  { id: 'goatee', label: 'Ziegenbart' },
  { id: 'full', label: 'Vollbart' },
];

export const FOODS = [
  { id: 'pretzel', label: 'Breze', hunger: 26, energy: 8, happy: 12, color: '#B46927' },
  { id: 'burger', label: 'Burger', hunger: 38, energy: 6, happy: 16, color: '#D97706' },
  { id: 'ramen', label: 'Ramen', hunger: 34, energy: 14, happy: 14, color: '#EF4444' },
  { id: 'pizza', label: 'Pizza', hunger: 32, energy: 8, happy: 18, color: '#F59E0B' },
  { id: 'apple', label: 'Apfel', hunger: 18, energy: 10, happy: 8, color: '#DC2626' },
  { id: 'donut', label: 'Donut', hunger: 16, energy: 14, happy: 20, color: '#EC4899' },
  { id: 'coffee', label: 'Kaffee', hunger: 6, energy: 30, happy: 10, color: '#6B3E26' },
  { id: 'monster', label: 'Energy', hunger: 4, energy: 45, happy: 14, color: '#22C55E' },
];

export const SLAPSTICK_GAGS = [
  { id: 'hammer', label: 'Gummihammer' },
  { id: 'boxing_glove', label: 'Boxhandschuh' },
  { id: 'anvil', label: 'Amboss' },
  { id: 'zap', label: 'Elektro-Zap' },
];

export const ACTIVITIES = [
  { id: 'none', label: 'Auto' },
  { id: 'doc', label: 'Lesen' },
  { id: 'mail', label: 'Brief' },
  { id: 'video', label: 'Popcorn' },
  { id: 'music', label: 'Tanzen' },
];

export const LINES = {
  idle: [
    'Servus! Alles fit bei dir am Rechner?',
    'Mei, is des heut a scheener Tag aufm Desktop!',
    'Basst scho, ich dreh mal mei Rundn.',
    'Wennst an Kaffee brauchst, sag Bescheid, gell!',
  ],
  pet: [
    'Heehee, des kitzelt awer fei!',
    'Allmächd, des tut gut!',
    'Bist scho a Guter, dankschee!',
  ],
  food: [
    'Mmmh, a gscheide Brotzeit! Schmeckt wunderbar!',
    'Nom nom… des haut nei!',
    'So a Stärkung hab ich braucht, vergelt’s Gott!',
  ],
  shower: [
    'Brrr, schee frisch! Etz glänz ich wieder!',
    'Sauberer geht’s nimmer, mei Frisur sitzt!',
  ],
  ball: [
    'Her mit der Kugel! Ich fang’n!',
    'Olé! Schau dir des Ballgefühl an!',
  ],
  sleep: [
    'Chrrr… ich mach mal a Nickerchen…',
    'Gute Nacht, weck mich wenn’s Pressack gibt…',
  ],
  wake: [
    'Gähn… bin wieder hellwach, auf geht’s!',
  ],
  climb: [
    'Hoppala! Von hier oben hab ich den besten Blick!',
    'Schau her, ich sitz auf deim Fenster!',
  ],
  pickup: [
    'Huiii! Wo trägst mich denn hi?!',
    'Allmächd, ich kann fliegen!',
  ],
  slapstick: {
    hammer: 'BONK! Mei Birn brummt wie a Bienenstock!',
    boxing_glove: 'POW! Wo kummt denn der Boxhandschuh her?!',
    anvil: 'KLONK! Hundert Tonnen auf mei scheene Frisur!',
    zap: 'BZZZT! Mei Haar steht ja zu Berg!',
  },
  activity: {
    doc: 'Ich les mal a weng mit… spannend!',
    mail: 'Fleißig am Tippen? Ich schreib a Postkartn!',
    video: 'Film ab! Ich hol mir Popcorn!',
    music: 'Gute Mucke! Etz wird abgetanzt!',
  },
  downloads: {
    found: 'Hey, ich hab alte Sachen im Downloads-Ordner gefunden (> 2 Wochen)!',
    trashed: 'Ab in den Papierkorb damit! Wieder mehr Platz auf der Platte!',
    kept: 'Basst, ich merk mir des und frag nimmer danach.',
    clean: 'Dein Downloads-Ordner is blitzsauber — nix älter als 2 Wochen!',
    allDone: 'Super, dein Downloads-Ordner is etz wieder ordentlich!',
  },
};

export const DEMO_OLD_DOWNLOADS = [
  { name: 'Setup_Treiber_Alt_v2.4.exe', path: 'demo://Setup_Treiber_Alt_v2.4.exe', sizeBytes: 84_520_960, ageDays: 31, isDir: false, isDemo: true },
  { name: 'Urlaub_Fotos_Archiv.zip', path: 'demo://Urlaub_Fotos_Archiv.zip', sizeBytes: 245_100_000, ageDays: 22, isDir: false, isDemo: true },
  { name: 'Rechnung_Entwurf_2025.pdf', path: 'demo://Rechnung_Entwurf_2025.pdf', sizeBytes: 1_420_000, ageDays: 16, isDir: false, isDemo: true },
];

export function formatFileSize(bytes) {
  const b = Math.max(0, Number(bytes) || 0);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  return `${(b / (1024 * 1024 * 1024)).toFixed(2).replace('.', ',')} GB`;
}

export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function createDefaultProfile(name = 'Schorsch') {
  return {
    id: `mii-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    faceMode: 'mii',
    miiFace: {
      eyeStyle: 'round',
      eyeColor: '#2563EB',
      eyebrowStyle: 'natural',
      mouthStyle: 'smile',
      beardStyle: 'none',
      freckles: false,
      blush: true,
    },
    facePresetId: 'default',
    customFaceDataUrl: null,
    crop: { scale: 1, offsetX: 0, offsetY: 0 },
    skinTone: '#F0BC98',
    bodyHeight: 1.0,
    bodyWidth: 1.0,
    hairStyle: 'fluffy_fringe',
    hairColor: '#38241B',
    glasses: 'none',
    glassesColor: '#1F2937',
    earrings: 'none',
    earringsColor: '#F59E0B',
    necklace: 'none',
    necklaceColor: '#F59E0B',
    shoesStyle: 'sneaker',
    shoesColor: '#F8FAFC',
    topStyle: 'hoodie',
    shirtColor: '#2563EB',
    pantsStyle: 'baggy',
    pantsColor: '#1E3A5F',
    hat: 'none',
    hatColor: '#DC2626',
    shirtTextureDataUrl: null,
    pantsTextureDataUrl: null,
  };
}

export function randomizeProfile(base) {
  const names = ['Schorsch', 'Sepp', 'Resi', 'Wastl', 'Leni', 'Benni', 'Kathi', 'Michl'];
  return {
    ...base,
    name: base.name || pick(names),
    skinTone: pick(SKIN_TONES).value,
    bodyHeight: Number((0.9 + Math.random() * 0.24).toFixed(2)),
    bodyWidth: Number((0.9 + Math.random() * 0.22).toFixed(2)),
    hairStyle: pick(HAIR_STYLES.slice(1)).id,
    hairColor: pick(HAIR_COLORS).value,
    topStyle: pick(TOP_STYLES).id,
    shirtColor: pick(OUTFIT_COLORS),
    pantsStyle: pick(PANTS_STYLES).id,
    pantsColor: pick(OUTFIT_COLORS),
    shoesStyle: pick(SHOE_STYLES).id,
    shoesColor: pick(['#F8FAFC', '#1F2937', '#DC2626', '#78350F', '#2563EB']),
    glasses: Math.random() < 0.28 ? pick(GLASSES_STYLES.slice(1)).id : 'none',
    hat: Math.random() < 0.22 ? pick(HAT_STYLES.slice(1)).id : 'none',
    hatColor: pick(OUTFIT_COLORS),
    miiFace: {
      ...base.miiFace,
      eyeStyle: pick(EYE_STYLES).id,
      eyeColor: pick(['#1E293B', '#3B251B', '#2563EB', '#15803D', '#6D28D9']),
      eyebrowStyle: pick(EYEBROW_STYLES).id,
      mouthStyle: pick(MOUTH_STYLES).id,
      beardStyle: Math.random() < 0.25 ? pick(BEARD_STYLES.slice(1)).id : 'none',
      freckles: Math.random() < 0.22,
      blush: Math.random() < 0.65,
    },
  };
}

export function createSlot(name = 'Schorsch') {
  return {
    profile: createDefaultProfile(name),
    needs: { hunger: 84, hygiene: 88, happiness: 86, energy: 90 },
    progress: { level: 1, xp: 0, coins: 120, careActions: 0, bestBallCombo: 0, createdAt: Date.now() },
    isSleeping: false,
  };
}

export function createFreshSave() {
  const slot = createSlot('Schorsch');
  return {
    slots: [slot],
    activeSlotId: slot.profile.id,
    savedOutfits: [],
    viewMode: 'DESKTOP',
    muted: false,
    windowsBridgeEnabled: true,
    keptDownloadPaths: [],
    lastSavedAt: Date.now(),
  };
}

/* ---------- Tauri v2 Native Rust IPC + LocalStorage Persistence ---------- */

function tauriInvoke(cmd, args = {}) {
  const fn = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
  return typeof fn === 'function' ? fn(cmd, args) : null;
}

export function isTauriRuntime() {
  return Boolean(window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke);
}

let lastClickThrough = null;
export function setNativeClickThrough(ignore) {
  if (lastClickThrough === ignore) return;
  lastClickThrough = ignore;
  const p = tauriInvoke('set_click_through', { ignore: Boolean(ignore) });
  if (p) p.catch(() => {});
}

export async function loadInitialSave() {
  const nativePromise = tauriInvoke('load_game_state');
  if (nativePromise) {
    try {
      const nativeData = await nativePromise;
      if (nativeData?.slots?.length) return normalizeSave(nativeData);
    } catch {
      // Fallback to localStorage
    }
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.slots?.length) return normalizeSave(parsed);
    }
  } catch {
    // Ignore corrupt local save
  }
  return createFreshSave();
}

function normalizeSave(data) {
  const fresh = createDefaultProfile();
  const slots = data.slots.map((s) => ({
    profile: {
      ...fresh,
      ...s.profile,
      miiFace: { ...fresh.miiFace, ...(s.profile?.miiFace || {}) },
      crop: { ...fresh.crop, ...(s.profile?.crop || {}) },
    },
    needs: { hunger: 80, hygiene: 80, happiness: 80, energy: 80, ...(s.needs || {}) },
    progress: { level: 1, xp: 0, coins: 100, careActions: 0, bestBallCombo: 0, createdAt: Date.now(), ...(s.progress || {}) },
    isSleeping: Boolean(s.isSleeping),
  }));
  const activeSlotId = slots.some((s) => s.profile.id === data.activeSlotId)
    ? data.activeSlotId
    : slots[0].profile.id;
  return {
    slots,
    activeSlotId,
    savedOutfits: Array.isArray(data.savedOutfits) ? data.savedOutfits : [],
    viewMode: data.viewMode || 'DESKTOP',
    muted: Boolean(data.muted),
    windowsBridgeEnabled: data.windowsBridgeEnabled !== false,
    keptDownloadPaths: Array.isArray(data.keptDownloadPaths) ? data.keptDownloadPaths : [],
    lastSavedAt: data.lastSavedAt || Date.now(),
  };
}

let saveTimer = 0;
export function persistSave(data) {
  data.lastSavedAt = Date.now();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Quota ignored
  }
  if (!isTauriRuntime()) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const p = tauriInvoke('save_game_state', { data });
    if (p) p.catch(() => {});
  }, 350);
}

export async function fetchNativeWindows() {
  const p = tauriInvoke('get_desktop_windows');
  if (!p) return null;
  try {
    return await p;
  } catch {
    return null;
  }
}

export async function fetchNativeCursor() {
  const p = tauriInvoke('get_cursor_pos');
  if (!p) return null;
  try {
    return await p;
  } catch {
    return null;
  }
}

export async function scanOldDownloads(minDays = 14) {
  const p = tauriInvoke('scan_old_downloads', { minDays });
  if (!p) return null;
  try {
    const res = await p;
    return Array.isArray(res) ? res : [];
  } catch {
    return [];
  }
}

export async function trashDownloadItem(path) {
  const p = tauriInvoke('delete_download_item', { path });
  if (!p) return { ok: true };
  try {
    await p;
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

export async function openDownloadInExplorer(path) {
  const p = tauriInvoke('open_download_in_explorer', { path });
  if (!p) return { ok: false };
  try {
    await p;
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

export async function notifyRustSlapstick(gag) {
  const p = tauriInvoke('record_slapstick', { gag });
  if (!p) return null;
  try {
    return await p;
  } catch {
    return null;
  }
}
