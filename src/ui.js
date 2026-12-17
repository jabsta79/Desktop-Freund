import * as THREE from 'three';
import { sfx } from './audio.js';
import {
  ACTIVITIES,
  BEARD_STYLES,
  EYEBROW_STYLES,
  EYE_STYLES,
  FOODS,
  GLASSES_STYLES,
  HAIR_COLORS,
  HAIR_STYLES,
  HAT_STYLES,
  MOUTH_STYLES,
  OUTFIT_COLORS,
  PANTS_STYLES,
  SHOE_STYLES,
  SKIN_TONES,
  SLAPSTICK_GAGS,
  TOP_STYLES,
  formatFileSize,
  randomizeProfile,
} from './data.js';
import { createMii3DRig } from './mii3d.js';
import { detectSoftwareWebGL } from './scene.js';

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function btn(label, active, onClick, extra = '') {
  const b = el(
    'button',
    `wii-btn rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${active ? 'wii-btn-active' : ''} ${extra}`,
    label
  );
  b.type = 'button';
  b.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
  });
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.click();
    onClick();
  });
  return b;
}

function barColor(val) {
  if (val >= 65) return 'bg-emerald-500';
  if (val >= 35) return 'bg-amber-500';
  return 'bg-rose-500';
}

/* ==================== 360° LIVE 3D STUDIO STAGE ==================== */

function mountStudio3DStage(container, profile) {
  const isSoftwareGl = detectSoftwareWebGL();
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !isSoftwareGl, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'block w-full h-full cursor-grab active:cursor-grabbing';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xf6fbff, 0x8ea0b2, 1.35));
  const key = new THREE.DirectionalLight(0xfff7ec, 1.15);
  key.position.set(3.2, 5.5, 5);
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.2, 40);
  camera.position.set(0, 1.22, 4.4);
  camera.lookAt(0, 1.12, 0);

  const rig = createMii3DRig(profile);
  scene.add(rig.root);

  let yaw = 0.28;
  let targetYaw = 0.28;
  let dragging = false;
  let lastX = 0;
  let disposed = false;
  let frameId = 0;
  let time = 0;

  function resize() {
    const w = Math.max(180, container.clientWidth);
    const h = Math.max(240, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();

  const onDown = (e) => {
    e.stopPropagation();
    dragging = true;
    lastX = e.clientX;
  };
  const onMove = (e) => {
    if (!dragging) return;
    targetYaw += (e.clientX - lastX) * 0.012;
    lastX = e.clientX;
  };
  const onUp = () => { dragging = false; };
  renderer.domElement.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('resize', resize);

  function renderFrame() {
    if (disposed) return;
    time += isSoftwareGl ? 0.08 : 0.016;
    yaw = THREE.MathUtils.damp(yaw, targetYaw, 10, 0.04);
    rig.animate({ time, yaw, walkBlend: 0, mood: 'content', lookX: 0, lookY: 0 }, 0.016);
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      frameId = window.setTimeout(renderFrame, 90);
    } else {
      frameId = requestAnimationFrame(renderFrame);
    }
  }
  renderFrame();

  return {
    updateProfile(p) { rig.rebuild(p); },
    resetAngle() { targetYaw = 0.28; },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', resize);
      rig.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

/* ==================== MAIN UI OVERLAY CONTROLLER ==================== */

export function createWiiOverlay(rootEl, isDesktopOverlay, actions) {
  const layer = el('div', 'pointer-events-none fixed inset-0 z-20');
  rootEl.appendChild(layer);

  // 1. Speech Bubble
  const bubble = el(
    'div',
    'wii-panel pointer-events-none fixed z-20 hidden max-w-[260px] rounded-xl px-3.5 py-2 text-xs font-semibold leading-snug text-slate-800'
  );
  layer.appendChild(bubble);
  let bubbleTimer = 0;

  // 2. Dynamic Wii Context Menu
  const menuBox = el('div', 'wii-panel pointer-events-auto fixed z-30 hidden w-[312px] overflow-hidden rounded-2xl');
  menuBox.addEventListener('pointerdown', (e) => e.stopPropagation());
  layer.appendChild(menuBox);

  let menuOpen = false;
  let menuOpenedAt = 0;
  let menuTab = 'actions';
  let menuAnchor = { x: window.innerWidth / 2, feetY: window.innerHeight - 60, headY: window.innerHeight - 190 };

  // 3. Downloads Cleanup Prompt Card (> 14 Tage alt)
  const downloadCard = el('div', 'wii-panel pointer-events-auto fixed z-[35] hidden w-[332px] overflow-hidden rounded-2xl');
  downloadCard.addEventListener('pointerdown', (e) => e.stopPropagation());
  layer.appendChild(downloadCard);
  let downloadOpen = false;

  // 4. 3D Mii Studio Modal
  const studioBackdrop = el(
    'div',
    'pointer-events-auto fixed inset-0 z-40 hidden items-center justify-center bg-slate-900/45 p-4'
  );
  studioBackdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
  layer.appendChild(studioBackdrop);
  let studioOpen = false;
  let studioStage = null;
  let studioTab = 'face';
  let draftProfile = null;

  // 5. Optional Browser Demo Window (for testing window walking & sitting right in Browser Preview!)
  let demoWindowEl = null;
  let demoWindowState = null;

  function syncUiBlocking() {
    actions.onUiActiveChange?.(menuOpen || studioOpen || downloadOpen || Boolean(demoWindowEl));
  }

  function createDemoWindow() {
    if (demoWindowEl) {
      demoWindowEl.remove();
      demoWindowEl = null;
      demoWindowState = null;
      actions.onDemoWindowsChange([]);
      syncUiBlocking();
      return;
    }
    const w = 390;
    const h = 210;
    const x = Math.max(40, Math.round(window.innerWidth * 0.52));
    const y = Math.max(150, Math.round(window.innerHeight * 0.38));
    demoWindowState = { id: 'demo-win', title: 'Notizen', process: 'notepad', x, y, width: w, height: h, isFullscreen: false };

    const win = el('div', 'wii-panel pointer-events-auto fixed z-10 overflow-hidden rounded-xl');
    win.style.left = `${x}px`;
    win.style.top = `${y}px`;
    win.style.width = `${w}px`;
    win.style.height = `${h}px`;

    const bar = el('div', 'wii-bar flex cursor-move items-center justify-between border-b border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700');
    bar.appendChild(el('span', '', 'Demo-Fenster (Mii läuft & sitzt oben drauf)'));
    const closeB = btn('×', false, () => createDemoWindow(), '!px-2 !py-0.5');
    bar.appendChild(closeB);
    win.appendChild(bar);
    win.appendChild(
      el(
        'div',
        'p-3 text-xs leading-relaxed text-slate-600',
        'Zieh dieses Fenster herum oder klick im Mii-Menü auf „Auf Fenster“ — dein 3D-Mii springt hoch, spaziert auf der Kante und setzt sich ab und zu hin.'
      )
    );

    let drag = false;
    let ox = 0;
    let oy = 0;
    bar.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (e.target === closeB) return;
      drag = true;
      ox = e.clientX - demoWindowState.x;
      oy = e.clientY - demoWindowState.y;
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag || !demoWindowState) return;
      demoWindowState.x = Math.max(12, Math.min(window.innerWidth - demoWindowState.width - 12, e.clientX - ox));
      demoWindowState.y = Math.max(115, Math.min(window.innerHeight - demoWindowState.height - 90, e.clientY - oy));
      win.style.left = `${demoWindowState.x}px`;
      win.style.top = `${demoWindowState.y}px`;
      actions.onDemoWindowsChange([demoWindowState]);
    });
    window.addEventListener('pointerup', () => { drag = false; });

    rootEl.insertBefore(win, layer);
    demoWindowEl = win;
    actions.onDemoWindowsChange([demoWindowState]);
    syncUiBlocking();
  }

  // 6. Slim 44px Browser Preview Taskbar (ONLY in Browser Preview; NEVER shown in transparent Windows EXE!)
  let dockWrap = null;
  if (!isDesktopOverlay) {
    dockWrap = el(
      'div',
      'wii-bar pointer-events-auto fixed inset-x-0 bottom-0 z-30 flex h-[44px] items-center justify-between border-t-2 border-slate-300 px-3 shadow-[0_-2px_10px_rgba(15,29,38,0.08)]'
    );
    dockWrap.addEventListener('pointerdown', (e) => e.stopPropagation());

    const leftBrand = el('div', 'flex items-center gap-2');
    leftBrand.appendChild(el('span', 'text-xs font-extrabold tracking-tight text-slate-800', 'DeskMii'));
    leftBrand.appendChild(el('span', 'hidden sm:inline text-[11px] font-semibold text-slate-500', 'Taskleisten-Vorschau'));

    const dockBar = el('div', 'flex items-center gap-1.5');
    dockBar.appendChild(btn('Mii-Menü', false, () => openMenu(actions.getAnchor(), actions.getSnapshot()), '!py-1'));
    dockBar.appendChild(btn('3D-Studio', true, () => openStudio(actions.getSnapshot()), '!py-1'));
    dockBar.appendChild(btn('Downloads', false, () => actions.checkDownloads(true), '!py-1'));
    dockBar.appendChild(btn('Ball', false, () => actions.throwBall(), '!py-1'));
    dockBar.appendChild(btn('Slapstick', false, () => {
      menuTab = 'slapstick';
      openMenu(actions.getAnchor(), actions.getSnapshot());
    }, '!py-1'));
    dockBar.appendChild(btn('Demo-Fenster', false, () => createDemoWindow(), '!py-1'));

    dockWrap.append(leftBrand, dockBar);
    layer.appendChild(dockWrap);
  }

  /* ---------- Downloads Cleanup Prompt Card ---------- */

  function positionDownloadCard() {
    const pad = 16;
    const cw = 332;
    const ch = downloadCard.offsetHeight || 225;
    let left = menuAnchor.x - cw / 2;
    let top = menuAnchor.headY - ch - 18;
    if (top < pad) top = Math.min(window.innerHeight - ch - pad, menuAnchor.headY + 24);
    if (left < pad) left = pad;
    if (left + cw > window.innerWidth - pad) left = window.innerWidth - cw - pad;
    if (top < pad) top = pad;
    if (top + ch > window.innerHeight - pad) top = Math.max(pad, window.innerHeight - ch - pad);

    downloadCard.style.left = `${Math.round(left)}px`;
    downloadCard.style.top = `${Math.round(top)}px`;
  }

  function showDownloadPrompt(item, index, total) {
    if (!item) {
      closeDownloadPrompt();
      return;
    }
    downloadOpen = true;
    downloadCard.innerHTML = '';

    const head = el('div', 'wii-bar flex items-center justify-between border-b border-slate-300 px-3 py-2');
    const titleWrap = el('div', 'flex items-center gap-2');
    titleWrap.appendChild(el('span', 'text-xs font-extrabold text-slate-900', 'Downloads aufräumen'));
    titleWrap.appendChild(
      el('span', 'tabular-nums rounded-md border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600', `${index + 1} / ${total}`)
    );
    head.appendChild(titleWrap);
    head.appendChild(btn('×', false, () => actions.dismissDownloads(), '!px-2 !py-0.5'));
    downloadCard.appendChild(head);

    const body = el('div', 'p-3');
    body.appendChild(
      el(
        'p',
        'mb-2.5 text-xs font-semibold leading-snug text-slate-800',
        `Ich hab im Downloads-Ordner geschaut — brauchst du ${item.isDir ? 'diesen Ordner' : 'diese Datei'} eigentlich noch?`
      )
    );

    const fileBox = el('div', 'mb-3 rounded-xl border border-slate-300 bg-white px-3 py-2');
    const nameEl = el('div', 'truncate text-xs font-extrabold text-slate-900', item.name);
    nameEl.title = item.path || item.name;
    fileBox.appendChild(nameEl);

    const metaRow = el('div', 'mt-1 flex items-center justify-between text-[11px] font-semibold text-slate-600');
    metaRow.appendChild(el('span', 'tabular-nums', `Vor ${item.ageDays} Tagen geändert`));
    metaRow.appendChild(el('span', 'tabular-nums text-slate-800', `${item.isDir ? 'Ordner · ' : ''}${formatFileSize(item.sizeBytes)}`));
    fileBox.appendChild(metaRow);

    if (item.isDemo) {
      fileBox.appendChild(
        el('div', 'mt-1 text-[10px] font-semibold text-amber-700', 'Browser-Vorschau · In DeskMii.exe wird dein echter Downloads-Ordner gescannt')
      );
    }
    body.appendChild(fileBox);

    const btnGrid = el('div', 'grid grid-cols-2 gap-1.5');
    btnGrid.appendChild(
      btn(
        'In den Papierkorb',
        false,
        () => actions.trashDownload(item),
        '!border-rose-300 !text-rose-700 hover:!bg-rose-50'
      )
    );
    btnGrid.appendChild(btn('Behalten', true, () => actions.keepDownload(item)));
    btnGrid.appendChild(btn('Im Explorer zeigen', false, () => actions.revealDownload(item)));
    btnGrid.appendChild(btn('Später', false, () => actions.dismissDownloads()));
    body.appendChild(btnGrid);

    downloadCard.appendChild(body);
    downloadCard.classList.remove('hidden');
    positionDownloadCard();
    syncUiBlocking();
  }

  function closeDownloadPrompt() {
    if (!downloadOpen) return;
    downloadOpen = false;
    downloadCard.classList.add('hidden');
    syncUiBlocking();
  }

  /* ---------- Menu Positioning & Rendering ---------- */

  function positionMenu() {
    const pad = 14;
    const mw = 312;
    const mh = menuBox.offsetHeight || 360;
    const preferRight = menuAnchor.x < window.innerWidth * 0.56;
    let left = preferRight ? menuAnchor.x + 56 : menuAnchor.x - mw - 56;
    let top = menuAnchor.headY - 24;

    if (left < pad) left = pad;
    if (left + mw > window.innerWidth - pad) left = window.innerWidth - mw - pad;
    if (top < pad) top = pad;
    if (top + mh > window.innerHeight - pad) top = Math.max(pad, window.innerHeight - mh - pad);

    menuBox.style.left = `${Math.round(left)}px`;
    menuBox.style.top = `${Math.round(top)}px`;
  }

  function renderMenu(snap) {
    if (!menuOpen || !snap) return;
    menuBox.innerHTML = '';

    // Header
    const head = el('div', 'wii-bar flex items-center justify-between border-b border-slate-300 px-3 py-2');
    const titleWrap = el('div', 'flex items-baseline gap-2 min-w-0');
    titleWrap.appendChild(el('span', 'truncate text-sm font-extrabold text-slate-900', snap.profile.name));
    titleWrap.appendChild(
      el('span', 'tabular-nums text-[11px] font-semibold text-slate-600 whitespace-nowrap', `Lv.${snap.progress.level} · ${snap.progress.coins} Mz`)
    );
    head.appendChild(titleWrap);
    head.appendChild(btn('×', false, closeMenu, '!px-2 !py-0.5'));
    menuBox.appendChild(head);

    // ALL 4 Status Bars
    const barsWrap = el('div', 'grid grid-cols-2 gap-x-3 gap-y-1.5 border-b border-slate-300/80 px-3 py-2.5');
    const stats = [
      ['Hunger', Math.round(snap.needs.hunger)],
      ['Hygiene', Math.round(snap.needs.hygiene)],
      ['Laune', Math.round(snap.needs.happiness)],
      ['Energie', Math.round(snap.needs.energy)],
    ];
    for (const [label, val] of stats) {
      const row = el('div', 'flex flex-col gap-0.5');
      const top = el('div', 'flex items-center justify-between text-[11px] font-semibold text-slate-700');
      top.append(el('span', '', label), el('span', 'tabular-nums text-slate-900', `${val}%`));
      const track = el('div', 'h-2 w-full overflow-hidden rounded-full border border-slate-300 bg-slate-200');
      const fill = el('div', `h-full rounded-full ${barColor(val)}`);
      fill.style.width = `${Math.max(0, Math.min(100, val))}%`;
      track.appendChild(fill);
      row.append(top, track);
      barsWrap.appendChild(row);
    }
    menuBox.appendChild(barsWrap);

    // Tabs
    const tabBar = el('div', 'grid grid-cols-4 gap-1 border-b border-slate-300/80 bg-slate-100/80 p-1.5');
    for (const [id, lbl] of [
      ['actions', 'Pflege'],
      ['food', 'Essen'],
      ['slapstick', 'Slapstick'],
      ['activity', 'Modus'],
    ]) {
      tabBar.appendChild(btn(lbl, menuTab === id, () => {
        menuTab = id;
        renderMenu(actions.getSnapshot());
      }, '!px-1.5 !py-1 text-[11px]'));
    }
    menuBox.appendChild(tabBar);

    // Body
    const body = el('div', 'p-2.5');
    if (menuTab === 'actions') {
      const grid = el('div', 'grid grid-cols-2 gap-1.5');
      grid.appendChild(btn('Duschen', false, () => { actions.shower(); closeMenu(); }));
      grid.appendChild(btn(snap.toolMode === 'sponge' ? 'Schwamm: AN' : 'Schwamm', snap.toolMode === 'sponge', () => {
        actions.setToolMode(snap.toolMode === 'sponge' ? 'hand' : 'sponge');
        renderMenu(actions.getSnapshot());
      }));
      grid.appendChild(btn('Ball werfen', false, () => { actions.throwBall(); closeMenu(); }));
      grid.appendChild(btn(snap.isSleeping ? 'Aufwecken' : 'Schlafen', snap.isSleeping, () => {
        actions.toggleSleep();
        renderMenu(actions.getSnapshot());
      }));
      grid.appendChild(btn('Auf Fenster', false, () => { actions.climbWindow(); closeMenu(); }));
      grid.appendChild(btn('Runter', false, () => { actions.descend(); closeMenu(); }));
      grid.appendChild(btn(snap.muted ? 'Ton: AUS' : 'Ton: AN', !snap.muted, () => {
        actions.toggleMute();
        renderMenu(actions.getSnapshot());
      }));
      grid.appendChild(btn(snap.paused ? 'Weiter' : 'Pause', snap.paused, () => {
        actions.togglePause();
        renderMenu(actions.getSnapshot());
      }));
      body.appendChild(grid);

      body.appendChild(
        btn('Downloads prüfen (> 2 Wochen)', false, () => {
          closeMenu();
          actions.checkDownloads(true);
        }, 'mt-2 w-full')
      );
      body.appendChild(
        btn('3D-Mii-Studio & Outfits öffnen', true, () => {
          closeMenu();
          openStudio(actions.getSnapshot());
        }, 'mt-1.5 w-full !py-2')
      );
    } else if (menuTab === 'food') {
      const grid = el('div', 'grid grid-cols-2 gap-1.5');
      for (const f of FOODS) {
        const b = btn(`${f.label}`, false, () => {
          actions.feed(f);
          closeMenu();
        }, 'flex items-center justify-between');
        const dot = el('span', 'inline-block h-2.5 w-2.5 rounded-full border border-black/20');
        dot.style.background = f.color;
        b.appendChild(dot);
        grid.appendChild(b);
      }
      body.appendChild(grid);
    } else if (menuTab === 'slapstick') {
      body.appendChild(
        btn(
          snap.toolMode === 'hammer' ? 'Klick-Hammer: AKTIV (Mii anklicken)' : 'Klick-Hammer aktivieren',
          snap.toolMode === 'hammer',
          () => {
            actions.setToolMode(snap.toolMode === 'hammer' ? 'hand' : 'hammer');
            renderMenu(actions.getSnapshot());
          },
          'mb-2 w-full'
        )
      );
      const grid = el('div', 'grid grid-cols-2 gap-1.5');
      for (const g of SLAPSTICK_GAGS) {
        grid.appendChild(btn(g.label, false, () => {
          actions.triggerSlapstick(g.id);
          closeMenu();
        }));
      }
      body.appendChild(grid);
    } else {
      const grid = el('div', 'grid grid-cols-2 gap-1.5');
      for (const a of ACTIVITIES) {
        grid.appendChild(btn(a.label, snap.manualActivity === a.id, () => {
          actions.setManualActivity(a.id);
          renderMenu(actions.getSnapshot());
        }));
      }
      body.appendChild(grid);
    }
    menuBox.appendChild(body);
    positionMenu();
  }

  function openMenu(anchor, snap) {
    menuAnchor = anchor || menuAnchor;
    menuOpen = true;
    menuOpenedAt = performance.now();
    menuBox.classList.remove('hidden');
    renderMenu(snap);
    syncUiBlocking();
  }

  function closeMenu() {
    if (!menuOpen) return;
    menuOpen = false;
    menuBox.classList.add('hidden');
    syncUiBlocking();
  }

  // Safe outside-click close: never race-closes a menu that was just opened or clicked via dock
  window.addEventListener('pointerdown', (e) => {
    if (!menuOpen) return;
    if (performance.now() - menuOpenedAt < 140) return;
    if (menuBox.contains(e.target)) return;
    if (dockWrap && dockWrap.contains(e.target)) return;
    closeMenu();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (studioOpen) closeStudio();
      else if (menuOpen) closeMenu();
      else if (downloadOpen) actions.dismissDownloads();
    }
  });

  /* ---------- 3D Mii Studio Modal ---------- */

  function openStudio(snap) {
    closeMenu();
    closeDownloadPrompt();
    studioOpen = true;
    draftProfile = JSON.parse(JSON.stringify(snap.profile));
    studioBackdrop.classList.remove('hidden');
    studioBackdrop.classList.add('flex');
    renderStudio(snap);
    syncUiBlocking();
  }

  function closeStudio() {
    studioOpen = false;
    studioBackdrop.classList.add('hidden');
    studioBackdrop.classList.remove('flex');
    if (studioStage) {
      studioStage.dispose();
      studioStage = null;
    }
    studioBackdrop.innerHTML = '';
    syncUiBlocking();
  }

  function renderStudio(snap) {
    studioBackdrop.innerHTML = '';
    if (studioStage) {
      studioStage.dispose();
      studioStage = null;
    }

    const modal = el('div', 'wii-panel flex h-[min(640px,90vh)] w-[min(920px,95vw)] flex-col overflow-hidden rounded-2xl');

    const topBar = el('div', 'wii-bar flex items-center justify-between border-b-2 border-slate-300 px-4 py-2.5');
    topBar.appendChild(el('h2', 'text-base font-extrabold tracking-tight text-slate-900', 'DeskMii 3D-Studio'));
    const tabRow = el('div', 'flex items-center gap-1.5');
    const tabDefs = [
      ['face', 'Gesicht'],
      ['hair', 'Frisur'],
      ['clothes', 'Kleidung'],
      ['extras', 'Extras'],
      ['slots', 'Slots'],
    ];
    for (const [id, lbl] of tabDefs) {
      tabRow.appendChild(btn(lbl, studioTab === id, () => {
        studioTab = id;
        renderStudioControls(controlsHost, actions.getSnapshot());
        [...tabRow.children].forEach((c, idx) => {
          c.classList.toggle('wii-btn-active', tabDefs[idx][0] === studioTab);
        });
      }));
    }
    topBar.appendChild(tabRow);
    topBar.appendChild(btn('Schließen', false, closeStudio));
    modal.appendChild(topBar);

    const split = el('div', 'grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[320px_1fr]');
    const leftPane = el('div', 'wii-stage relative flex flex-col border-b border-slate-300 md:border-r md:border-b-0');
    const stageHost = el('div', 'relative min-h-[260px] flex-1');
    leftPane.appendChild(stageHost);
    const stageHint = el('div', 'flex items-center justify-between border-t border-slate-200/80 bg-white/75 px-3 py-1.5 text-[11px] font-semibold text-slate-600');
    stageHint.appendChild(el('span', '', 'Ziehen zum 360°-Drehen'));
    stageHint.appendChild(btn('Zentrieren', false, () => studioStage?.resetAngle(), '!px-2 !py-0.5 text-[11px]'));
    leftPane.appendChild(stageHint);

    const controlsHost = el('div', 'wii-scroll overflow-y-auto p-4');
    split.append(leftPane, controlsHost);
    modal.appendChild(split);

    const footer = el('div', 'wii-bar flex items-center justify-between border-t-2 border-slate-300 px-4 py-2.5');
    footer.appendChild(btn('Zufalls-Look', false, () => {
      draftProfile = randomizeProfile(draftProfile);
      studioStage?.updateProfile(draftProfile);
      renderStudioControls(controlsHost, actions.getSnapshot());
    }));
    const rightBtns = el('div', 'flex items-center gap-2');
    rightBtns.appendChild(btn('Abbrechen', false, closeStudio));
    rightBtns.appendChild(btn('Speichern', true, () => {
      actions.saveProfile(draftProfile);
      closeStudio();
    }, '!px-5'));
    footer.appendChild(rightBtns);
    modal.appendChild(footer);

    studioBackdrop.appendChild(modal);
    studioStage = mountStudio3DStage(stageHost, draftProfile);
    renderStudioControls(controlsHost, snap);
  }

  function addSection(host, title, contentEl) {
    const sec = el('div', 'mb-4');
    sec.appendChild(el('div', 'mb-1.5 text-xs font-bold text-slate-700', title));
    sec.appendChild(contentEl);
    host.appendChild(sec);
  }

  function makeSwatches(colors, current, onPick) {
    const wrap = el('div', 'flex flex-wrap gap-1.5');
    for (const item of colors) {
      const val = typeof item === 'string' ? item : item.value;
      const s = el(
        'button',
        `h-7 w-7 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
          current?.toLowerCase() === val.toLowerCase() ? 'border-emerald-600 ring-2 ring-emerald-300 scale-110' : 'border-slate-400'
        }`
      );
      s.type = 'button';
      s.style.background = val;
      if (typeof item !== 'string' && item.label) s.title = item.label;
      s.addEventListener('pointerdown', (e) => e.stopPropagation());
      s.addEventListener('click', (e) => {
        e.stopPropagation();
        sfx.click();
        onPick(val);
      });
      wrap.appendChild(s);
    }
    return wrap;
  }

  function makeChoiceGrid(items, current, onPick, cols = 'grid-cols-3') {
    const grid = el('div', `grid ${cols} gap-1.5`);
    for (const it of items) {
      grid.appendChild(btn(it.label, current === it.id, () => onPick(it.id), 'truncate text-left'));
    }
    return grid;
  }

  function renderStudioControls(host, snap) {
    host.innerHTML = '';
    const refresh = () => {
      studioStage?.updateProfile(draftProfile);
      renderStudioControls(host, snap);
    };

    if (studioTab === 'face') {
      const nameIn = el('input', 'w-full rounded-lg border-2 border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none');
      nameIn.value = draftProfile.name;
      nameIn.maxLength = 18;
      nameIn.addEventListener('input', () => { draftProfile.name = nameIn.value.trim() || 'Mii'; });
      addSection(host, 'Name', nameIn);

      addSection(host, 'Hautton', makeSwatches(SKIN_TONES, draftProfile.skinTone, (v) => {
        draftProfile.skinTone = v;
        refresh();
      }));

      const propBox = el('div', 'grid grid-cols-2 gap-3');
      for (const [key, lbl] of [['bodyHeight', 'Größe'], ['bodyWidth', 'Statur']]) {
        const box = el('div', 'flex flex-col gap-1');
        const valSpan = el('span', 'tabular-nums text-[11px] font-semibold text-slate-600', `${Math.round((draftProfile[key] || 1) * 100)}%`);
        const row = el('div', 'flex justify-between text-xs font-semibold text-slate-700');
        row.append(el('span', '', lbl), valSpan);
        const sl = el('input', 'wii-slider w-full');
        sl.type = 'range';
        sl.min = '0.85';
        sl.max = '1.20';
        sl.step = '0.02';
        sl.value = String(draftProfile[key] || 1);
        sl.addEventListener('input', () => {
          draftProfile[key] = parseFloat(sl.value);
          valSpan.textContent = `${Math.round(draftProfile[key] * 100)}%`;
          studioStage?.updateProfile(draftProfile);
        });
        box.append(row, sl);
        propBox.appendChild(box);
      }
      addSection(host, 'Körperproportionen', propBox);

      addSection(host, 'Augenform', makeChoiceGrid(EYE_STYLES, draftProfile.miiFace.eyeStyle, (id) => {
        draftProfile.miiFace.eyeStyle = id;
        refresh();
      }));
      addSection(host, 'Augenfarbe', makeSwatches(['#1E293B', '#3B251B', '#2563EB', '#15803D', '#0D9488', '#7C3AED'], draftProfile.miiFace.eyeColor, (v) => {
        draftProfile.miiFace.eyeColor = v;
        refresh();
      }));
      addSection(host, 'Augenbrauen', makeChoiceGrid(EYEBROW_STYLES, draftProfile.miiFace.eyebrowStyle, (id) => {
        draftProfile.miiFace.eyebrowStyle = id;
        refresh();
      }, 'grid-cols-4'));
      addSection(host, 'Mund & Bart', el('div', 'flex flex-col gap-2'));
      host.lastChild.lastChild.appendChild(makeChoiceGrid(MOUTH_STYLES, draftProfile.miiFace.mouthStyle, (id) => {
        draftProfile.miiFace.mouthStyle = id;
        refresh();
      }, 'grid-cols-4'));
      host.lastChild.lastChild.appendChild(makeChoiceGrid(BEARD_STYLES, draftProfile.miiFace.beardStyle, (id) => {
        draftProfile.miiFace.beardStyle = id;
        refresh();
      }, 'grid-cols-4'));

      const detailRow = el('div', 'flex gap-2');
      detailRow.appendChild(btn('Sommersprossen', draftProfile.miiFace.freckles, () => {
        draftProfile.miiFace.freckles = !draftProfile.miiFace.freckles;
        refresh();
      }));
      detailRow.appendChild(btn('Wangenröte', draftProfile.miiFace.blush, () => {
        draftProfile.miiFace.blush = !draftProfile.miiFace.blush;
        refresh();
      }));
      addSection(host, 'Details', detailRow);
    } else if (studioTab === 'hair') {
      addSection(host, 'Haarfarbe', makeSwatches(HAIR_COLORS, draftProfile.hairColor, (v) => {
        draftProfile.hairColor = v;
        refresh();
      }));
      addSection(host, `3D-Frisuren (${HAIR_STYLES.length})`, makeChoiceGrid(HAIR_STYLES, draftProfile.hairStyle, (id) => {
        draftProfile.hairStyle = id;
        refresh();
      }, 'grid-cols-3 sm:grid-cols-4'));
    } else if (studioTab === 'clothes') {
      addSection(host, 'Oberteil', makeChoiceGrid(TOP_STYLES, draftProfile.topStyle, (id) => {
        draftProfile.topStyle = id;
        refresh();
      }, 'grid-cols-3'));
      addSection(host, 'Oberteil-Farbe', makeSwatches(OUTFIT_COLORS, draftProfile.shirtColor, (v) => {
        draftProfile.shirtColor = v;
        refresh();
      }));
      addSection(host, 'Hose / Rock', makeChoiceGrid(PANTS_STYLES, draftProfile.pantsStyle, (id) => {
        draftProfile.pantsStyle = id;
        refresh();
      }, 'grid-cols-4'));
      addSection(host, 'Hosen-Farbe', makeSwatches(OUTFIT_COLORS, draftProfile.pantsColor, (v) => {
        draftProfile.pantsColor = v;
        refresh();
      }));
      addSection(host, 'Schuhe', makeChoiceGrid(SHOE_STYLES, draftProfile.shoesStyle, (id) => {
        draftProfile.shoesStyle = id;
        refresh();
      }, 'grid-cols-4'));
      addSection(host, 'Schuh-Farbe', makeSwatches(OUTFIT_COLORS, draftProfile.shoesColor, (v) => {
        draftProfile.shoesColor = v;
        refresh();
      }));
    } else if (studioTab === 'extras') {
      addSection(host, '3D-Brille', makeChoiceGrid(GLASSES_STYLES, draftProfile.glasses, (id) => {
        draftProfile.glasses = id;
        refresh();
      }, 'grid-cols-3'));
      addSection(host, 'Brillen-Farbe', makeSwatches(['#1F2937', '#78350F', '#D4AF37', '#DC2626', '#2563EB', '#F8FAFC'], draftProfile.glassesColor, (v) => {
        draftProfile.glassesColor = v;
        refresh();
      }));
      addSection(host, 'Kopfbedeckung & Kopfhörer', makeChoiceGrid(HAT_STYLES, draftProfile.hat, (id) => {
        draftProfile.hat = id;
        refresh();
      }, 'grid-cols-3'));
      addSection(host, 'Kopfbedeckung-Farbe', makeSwatches(OUTFIT_COLORS, draftProfile.hatColor, (v) => {
        draftProfile.hatColor = v;
        refresh();
      }));
    } else if (studioTab === 'slots') {
      const list = el('div', 'flex flex-col gap-2');
      for (const slot of snap.slots) {
        const isCurrent = slot.profile.id === snap.activeSlotId;
        const row = el('div', 'flex items-center justify-between rounded-xl border border-slate-300 bg-white px-3 py-2');
        const info = el('div', 'flex flex-col');
        info.appendChild(el('span', 'text-sm font-bold text-slate-900', slot.profile.name));
        info.appendChild(el('span', 'tabular-nums text-[11px] text-slate-500', `Level ${slot.progress.level} · ${slot.progress.coins} Münzen`));
        const act = el('div', 'flex gap-1.5');
        act.appendChild(btn(isCurrent ? 'Aktiv' : 'Wechseln', isCurrent, () => {
          actions.switchSlot(slot.profile.id);
          const next = actions.getSnapshot();
          draftProfile = JSON.parse(JSON.stringify(next.profile));
          studioStage?.updateProfile(draftProfile);
          renderStudioControls(host, next);
        }));
        if (snap.slots.length > 1) {
          act.appendChild(btn('Löschen', false, () => {
            actions.deleteSlot(slot.profile.id);
            const next = actions.getSnapshot();
            draftProfile = JSON.parse(JSON.stringify(next.profile));
            studioStage?.updateProfile(draftProfile);
            renderStudioControls(host, next);
          }));
        }
        row.append(info, act);
        list.appendChild(row);
      }
      addSection(host, 'Gespeicherte Miis', list);
      host.appendChild(btn('+ Neuen Mii erstellen', true, () => {
        actions.createNewSlot();
        const next = actions.getSnapshot();
        draftProfile = JSON.parse(JSON.stringify(next.profile));
        studioStage?.updateProfile(draftProfile);
        renderStudioControls(host, next);
      }));
    }
  }

  /* ---------- Public Overlay API ---------- */

  return {
    openMenu,
    closeMenu,
    openStudio,
    showDownloadPrompt,
    closeDownloadPrompt,
    showSpeech(text, sec = 3.5) {
      bubble.textContent = text;
      bubble.classList.remove('hidden');
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => bubble.classList.add('hidden'), sec * 1000);
    },
    updateAnchor(anchor) {
      menuAnchor = anchor;
      if (!bubble.classList.contains('hidden')) {
        const bw = bubble.offsetWidth || 180;
        const bh = bubble.offsetHeight || 42;
        const left = Math.max(12, Math.min(window.innerWidth - bw - 12, anchor.x - bw / 2));
        const top = Math.max(12, anchor.headY - bh - 14);
        bubble.style.left = `${Math.round(left)}px`;
        bubble.style.top = `${Math.round(top)}px`;
      }
    },
    refreshIfOpen(snap) {
      if (menuOpen) renderMenu(snap);
    },
    isInteractiveOpen: () => menuOpen || studioOpen || downloadOpen || Boolean(demoWindowEl),
  };
}
