import * as THREE from 'three';
import { sfx } from './audio.js';
import { LINES, pick } from './data.js';
import { createMii3DRig } from './mii3d.js';

export function detectSoftwareWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createFoodMesh(food) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: food.color });
  if (food.id === 'pretzel' || food.id === 'donut') {
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.055, 8, 14), mat));
  } else if (food.id === 'burger') {
    const bun = new THREE.MeshLambertMaterial({ color: '#D97706' });
    const patty = new THREE.MeshLambertMaterial({ color: '#5C2D16' });
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), bun);
    top.position.y = 0.04;
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 10), patty);
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.05, 10), bun);
    bot.position.y = -0.05;
    g.add(top, mid, bot);
  } else if (food.id === 'coffee' || food.id === 'monster') {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.24, 10), mat);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 10), new THREE.MeshLambertMaterial({ color: '#E2E8F0' }));
    lid.position.y = 0.13;
    g.add(can, lid);
  } else {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mat));
  }
  return g;
}

function createSlapstickMesh(gag) {
  const g = new THREE.Group();
  if (gag === 'hammer') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.92, 8), new THREE.MeshLambertMaterial({ color: '#92400E' }));
    handle.position.y = -0.38;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.48, 12), new THREE.MeshLambertMaterial({ color: '#DC2626' }));
    head.rotation.z = Math.PI / 2;
    head.position.y = 0.1;
    g.add(handle, head);
  } else if (gag === 'boxing_glove') {
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.30, 12, 10), new THREE.MeshLambertMaterial({ color: '#DC2626' }));
    glove.scale.set(1.2, 0.95, 0.95);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.20, 10), new THREE.MeshLambertMaterial({ color: '#F8FAFC' }));
    cuff.rotation.z = Math.PI / 2;
    cuff.position.x = -0.32;
    g.add(glove, cuff);
  } else if (gag === 'anvil') {
    const iron = new THREE.MeshLambertMaterial({ color: '#334155' });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.15, 0.34), iron);
    base.position.y = -0.17;
    const waist = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.19, 0.26), iron);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.17, 0.32), iron);
    top.position.y = 0.15;
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 8), iron);
    horn.rotation.z = -Math.PI / 2;
    horn.position.set(0.52, 0.15, 0);
    g.add(base, waist, top, horn);
  } else if (gag === 'zap') {
    const mat = new THREE.MeshBasicMaterial({ color: '#38BDF8' });
    for (let i = 0; i < 4; i++) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 5), mat);
      bolt.position.set((i - 1.5) * 0.24, 0.2 + (i % 2) * 0.15, 0.15);
      bolt.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.38;
      g.add(bolt);
    }
  }
  return g;
}

// Target height of a standard-height (bodyHeight = 1.0) desktop buddy in CSS pixels
const TARGET_BUDDY_HEIGHT_PX = 118;
const BASE_LOCAL_HEIGHT = 2.28;
const PX_PER_LOCAL = TARGET_BUDDY_HEIGHT_PX / BASE_LOCAL_HEIGHT; // ~51.75 px per local unit

export function createDeskMiiScene(mountEl, initialProfile, callbacks, options = {}) {
  const isDesktopOverlay = Boolean(options.isDesktopOverlay);
  const isSoftwareGl = detectSoftwareWebGL();
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isSoftwareGl,
      powerPreference: 'low-power',
    });
  } catch {
    mountEl.innerHTML =
      '<div class="flex h-full w-full items-center justify-center p-6"><div class="wii-panel rounded-xl px-6 py-4 text-sm font-semibold text-slate-700">WebGL ist auf diesem Gerät aktuell nicht aktiv.</div></div>';
    return null;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = false;
  renderer.domElement.className = 'block w-full h-full';
  mountEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  // Lightweight 2-light warm Wii lighting (zero PMREM/IBL/shadow-map GPU load!)
  scene.add(new THREE.HemisphereLight(0xf6fbff, 0x8ea0b2, 1.35));
  const keyLight = new THREE.DirectionalLight(0xfff7ec, 1.15);
  keyLight.position.set(160, 280, 320);
  scene.add(keyLight);

  // Pixel-exact OrthographicCamera: 1 world unit === 1 CSS pixel!
  // Zero perspective foot-sinking into the Windows taskbar or distortion at screen edges!
  let vw = Math.max(320, mountEl.clientWidth || window.innerWidth);
  let vh = Math.max(240, mountEl.clientHeight || window.innerHeight);
  const camera = new THREE.OrthographicCamera(-vw / 2, vw / 2, vh / 2, -vh / 2, -500, 500);
  camera.position.set(0, 0, 260);
  camera.lookAt(0, 0, 0);

  const rig = createMii3DRig(initialProfile);
  rig.root.scale.setScalar(PX_PER_LOCAL);
  scene.add(rig.root);

  // World props (scaled to match pixel units)
  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.23, 12, 10),
    new THREE.MeshLambertMaterial({ color: '#EF4444' })
  );
  ballMesh.scale.setScalar(PX_PER_LOCAL);
  ballMesh.visible = false;
  scene.add(ballMesh);

  const particleGroup = new THREE.Group();
  scene.add(particleGroup);

  const raycaster = new THREE.Raycaster();
  raycaster.layers.set(1);
  const _ndc = new THREE.Vector2();

  // Exact CSS-pixel <-> Orthographic-world conversions (origin = screen center, Y up)
  const screenToWorldX = (sx) => sx - vw * 0.5;
  const screenToWorldY = (sy) => vh * 0.5 - sy;
  const worldToScreenX = (wx) => wx + vw * 0.5;
  const worldToScreenY = (wy) => vh * 0.5 - wy;

  // Simulation state (all positions & velocities in CSS pixels / px-per-sec!)
  const sim = {
    x: 0, // world X in px (0 = screen center)
    y: 0, // world Y in px (feet outsole position!)
    vx: 0,
    vy: 0,
    facing: 1,
    walkPhase: 0,
    walkBlend: 0,
    targetX: 0,
    wanderTimer: 2.8,
    pickedUp: false,
    sitting: false,
    sitTimer: 0,
    surfaceWinId: null, // null = taskbar floor; string = walking/sitting on open window top edge
    windowRoamTimer: 22,
    autoHopTimer: 28,
    taskbarTopPx: null,
    browserBarHeightPx: 44,
    windows: [],
    activity: 'none',
    manualActivity: 'none',
    isSleeping: false,
    toolMode: 'hand',
    hovered: false,
    petTimer: 0,
    petEnergy: 0,
    lastPetX: 0,
    dizzyTimer: 0,
    zapTimer: 0,
    hurtTimer: 0,
    squashX: 1,
    squashY: 1,
    shakeTimer: 0,
    pointerX: vw * 0.5,
    pointerY: vh * 0.5,
    dragStartX: 0,
    dragStartY: 0,
    dragMoved: false,
    pointerDown: false,
    talkingTimer: 0,
    foodAnim: null,
    slapstickAnim: null,
    ball: { active: false, x: 0, y: 0, vx: 0, vy: 0, combo: 0 },
    particles: [],
    needs: { hunger: 84, hygiene: 88, happiness: 86, energy: 90 },
    paused: false,
    time: 0,
  };

  function getTaskbarTopPx() {
    if (sim.taskbarTopPx != null && sim.taskbarTopPx > 140 && sim.taskbarTopPx <= vh) {
      return sim.taskbarTopPx;
    }
    // In Browser Preview stand directly ON TOP of the slim bottom bar; on Windows fallback 48px
    return isDesktopOverlay ? vh - 48 : vh - sim.browserBarHeightPx;
  }

  function getFloorWorldY() {
    return screenToWorldY(getTaskbarTopPx());
  }

  function getWalkableWindows() {
    const floorPx = getTaskbarTopPx();
    return sim.windows.filter(
      (w) =>
        !w.isFullscreen &&
        w.width >= 150 &&
        w.height >= 90 &&
        w.y >= 112 &&
        w.y <= floorPx - 48 &&
        w.x + w.width > 90 &&
        w.x < vw - 90
    );
  }

  function getWindowBoundsWorld(win) {
    const marginPx = Math.min(36, Math.max(20, win.width * 0.1));
    const minX = screenToWorldX(Math.max(30, win.x + marginPx));
    const maxX = screenToWorldX(Math.min(vw - 30, win.x + win.width - marginPx));
    return {
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      y: screenToWorldY(win.y),
    };
  }

  function resize() {
    vw = Math.max(320, mountEl.clientWidth || window.innerWidth);
    vh = Math.max(240, mountEl.clientHeight || window.innerHeight);
    camera.left = -vw / 2;
    camera.right = vw / 2;
    camera.top = vh / 2;
    camera.bottom = -vh / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(vw, vh, false);
    if (!sim.surfaceWinId && !sim.pickedUp && sim.vy === 0) {
      sim.y = getFloorWorldY();
    }
    const maxX = Math.max(40, vw * 0.5 - 42);
    sim.x = THREE.MathUtils.clamp(sim.x, -maxX, maxX);
  }

  resize();
  sim.y = getFloorWorldY();
  sim.targetX = 0;

  // Particle helper (pixel space)
  const pGeo = new THREE.SphereGeometry(4.2, 6, 5);
  function spawnParticles(wx, wy, color, count = 7, spread = 130, rise = 110) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 });
      const mesh = new THREE.Mesh(pGeo, mat);
      mesh.position.set(wx + (Math.random() - 0.5) * 24, wy + (Math.random() - 0.5) * 18, 30);
      particleGroup.add(mesh);
      sim.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * spread,
        vy: rise * (0.45 + Math.random() * 0.8),
        life: 0.7 + Math.random() * 0.5,
        maxLife: 1.15,
      });
    }
  }

  function say(text, sec = 3.6) {
    sim.talkingTimer = Math.min(2.2, sec);
    callbacks.onSpeak?.(text, sec);
  }

  function getScreenAnchor() {
    const heightPx = rig.getLocalHeight() * PX_PER_LOCAL;
    const x = worldToScreenX(sim.x);
    const feetY = worldToScreenY(sim.y);
    return { x, feetY, headY: feetY - heightPx, heightPx };
  }

  // Exact pixel-space hit-test (plus raycaster fallback)
  function hitTestMii(clientX, clientY, extraPad = 14) {
    const a = getScreenAnchor();
    const halfW = Math.max(34, a.heightPx * 0.34) + extraPad;
    if (
      clientX >= a.x - halfW &&
      clientX <= a.x + halfW &&
      clientY >= a.headY - extraPad &&
      clientY <= a.feetY + extraPad * 0.5
    ) {
      return true;
    }
    _ndc.set((clientX / vw) * 2 - 1, -(clientY / vh) * 2 + 1);
    raycaster.setFromCamera(_ndc, camera);
    return raycaster.intersectObject(rig.hitbox, false).length > 0;
  }

  function setHoverState(hit) {
    if (hit !== sim.hovered) {
      sim.hovered = hit;
      renderer.domElement.style.cursor = hit
        ? sim.toolMode === 'hammer'
          ? 'crosshair'
          : sim.pickedUp
            ? 'grabbing'
            : 'pointer'
        : 'default';
      callbacks.onHoverChange?.(hit);
    }
  }

  function onPointerDown(e) {
    if (e.button === 2) return;
    if (!hitTestMii(e.clientX, e.clientY, 16)) return;
    e.stopPropagation();

    sim.pointerDown = true;
    sim.dragStartX = e.clientX;
    sim.dragStartY = e.clientY;
    sim.dragMoved = false;

    if (sim.toolMode === 'hammer') {
      triggerSlapstick('hammer');
      sim.pointerDown = false;
      return;
    }
    if (sim.toolMode === 'sponge') {
      scrubClean();
    }
  }

  function onPointerMove(e) {
    sim.pointerX = e.clientX;
    sim.pointerY = e.clientY;
    const hit = hitTestMii(e.clientX, e.clientY, 14);
    setHoverState(hit);

    if (sim.pointerDown && sim.toolMode === 'hand') {
      const dx = e.clientX - sim.dragStartX;
      const dy = e.clientY - sim.dragStartY;
      if (!sim.dragMoved && Math.hypot(dx, dy) > 7) {
        sim.dragMoved = true;
        sim.pickedUp = true;
        sim.sitting = false;
        sim.surfaceWinId = null;
        sim.vx = 0;
        sim.vy = 0;
        renderer.domElement.style.cursor = 'grabbing';
        sfx.click();
        say(pick(LINES.pickup), 2.4);
      }
      if (sim.pickedUp) {
        const nx = screenToWorldX(e.clientX);
        const ny = screenToWorldY(e.clientY) - rig.getLocalHeight() * PX_PER_LOCAL * 0.5;
        sim.vx = THREE.MathUtils.clamp((nx - sim.x) * 10, -560, 560);
        sim.vy = THREE.MathUtils.clamp((ny - sim.y) * 10, -560, 560);
        sim.x = nx;
        sim.y = ny;
      }
      return;
    }

    if (hit && !sim.isSleeping && !sim.pickedUp) {
      const step = Math.abs(e.clientX - sim.lastPetX);
      sim.lastPetX = e.clientX;
      if (step > 4 && step < 90) {
        sim.petEnergy += step;
        if (sim.toolMode === 'sponge' && sim.petEnergy > 45) {
          sim.petEnergy = 0;
          scrubClean();
        } else if (sim.toolMode === 'hand' && sim.petEnergy > 140) {
          sim.petEnergy = 0;
          sim.petTimer = 1.4;
          sfx.pet();
          spawnParticles(sim.x, sim.y + rig.getLocalHeight() * PX_PER_LOCAL * 0.9, '#FB7185', 6, 95, 95);
          callbacks.onCareDelta?.({ happiness: 8 }, 8, 5);
          say(pick(LINES.pet), 2.8);
        }
      }
    }
  }

  function onPointerUp() {
    if (!sim.pointerDown) return;
    sim.pointerDown = false;
    if (sim.pickedUp) {
      sim.pickedUp = false;
      renderer.domElement.style.cursor = sim.hovered ? 'pointer' : 'default';
      const feetX = worldToScreenX(sim.x);
      const feetY = worldToScreenY(sim.y);
      for (const win of getWalkableWindows()) {
        if (feetX >= win.x + 14 && feetX <= win.x + win.width - 14 && Math.abs(feetY - win.y) <= 46) {
          landOnWindow(win, false);
          return;
        }
      }
    } else if (!sim.dragMoved && sim.toolMode === 'hand') {
      sfx.click();
      callbacks.onOpenMenu?.(getScreenAnchor());
    }
  }

  function onContextMenu(e) {
    if (hitTestMii(e.clientX, e.clientY, 18)) {
      e.preventDefault();
      e.stopPropagation();
      sfx.click();
      callbacks.onOpenMenu?.(getScreenAnchor());
    }
  }

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('resize', resize);

  let contextLost = false;
  const onCtxLost = (e) => { e.preventDefault(); contextLost = true; };
  const onCtxRestored = () => { contextLost = false; };
  renderer.domElement.addEventListener('webglcontextlost', onCtxLost);
  renderer.domElement.addEventListener('webglcontextrestored', onCtxRestored);

  /* ---------- Surface & Window-Walking Helpers ---------- */

  function landOnWindow(win, sitInitially = false) {
    const bounds = getWindowBoundsWorld(win);
    sim.surfaceWinId = win.id;
    sim.y = bounds.y;
    sim.x = THREE.MathUtils.clamp(sim.x, bounds.minX, bounds.maxX);
    sim.vx = 0;
    sim.vy = 0;
    sim.sitting = sitInitially;
    sim.sitTimer = sitInitially ? 7 + Math.random() * 6 : 0;
    sim.targetX = THREE.MathUtils.lerp(bounds.minX, bounds.maxX, 0.2 + Math.random() * 0.6);
    sim.wanderTimer = 3.0 + Math.random() * 4.0;
    sim.windowRoamTimer = 24 + Math.random() * 18;
    sim.squashX = 1.12;
    sim.squashY = 0.88;
    sfx.step();
  }

  function hopToWindow(win, announce = false) {
    const bounds = getWindowBoundsWorld(win);
    sim.isSleeping = false;
    sim.sitting = false;
    sim.surfaceWinId = null;
    const destX = THREE.MathUtils.clamp(
      THREE.MathUtils.lerp(bounds.minX, bounds.maxX, 0.25 + Math.random() * 0.5),
      bounds.minX,
      bounds.maxX
    );
    const dy = bounds.y - sim.y;
    const grav = 980;
    const peakDy = Math.max(48, dy + 44);
    const vy0 = Math.sqrt(2 * grav * peakDy);
    const tFlight = Math.max(0.45, (vy0 + Math.sqrt(Math.max(4, vy0 * vy0 - 2 * grav * dy))) / grav);
    sim.vx = THREE.MathUtils.clamp((destX - sim.x) / tFlight, -360, 360);
    sim.vy = vy0;
    sim.facing = destX >= sim.x ? 1 : -1;
    sim.squashX = 0.88;
    sim.squashY = 1.14;
    sfx.bounce();
    if (announce) say(pick(LINES.climb), 3.0);
  }

  /* ---------- Actions ---------- */

  function feed(food) {
    if (sim.foodAnim) scene.remove(sim.foodAnim.mesh);
    sim.isSleeping = false;
    const mesh = createFoodMesh(food);
    mesh.scale.setScalar(PX_PER_LOCAL);
    const startX = sim.x + (sim.facing > 0 ? 115 : -115);
    const startY = sim.y + 150;
    mesh.position.set(startX, startY, 35);
    scene.add(mesh);
    sim.foodAnim = { mesh, food, t: 0, startX, startY };
    sfx.click();
  }

  function scrubClean() {
    sfx.bubble();
    spawnParticles(sim.x, sim.y + 72, '#7DD3FC', 8, 120, 100);
    callbacks.onCareDelta?.({ hygiene: 12, happiness: 3 }, 6, 4);
  }

  function shower() {
    sim.isSleeping = false;
    sfx.bubble();
    spawnParticles(sim.x, sim.y + 115, '#38BDF8', 14, 100, -75);
    spawnParticles(sim.x, sim.y + 75, '#BAE6FD', 8, 120, 115);
    callbacks.onCareDelta?.({ hygiene: 42, happiness: 8 }, 16, 10);
    say(pick(LINES.shower), 3.4);
  }

  function throwBall() {
    sim.isSleeping = false;
    sim.sitting = false;
    sim.surfaceWinId = null;
    sim.ball.active = true;
    sim.ball.x = sim.x + (sim.x > 0 ? -155 : 155);
    sim.ball.y = sim.y + 165;
    sim.ball.vx = sim.x > 0 ? 215 : -215;
    sim.ball.vy = 140;
    sim.ball.combo = 0;
    ballMesh.visible = true;
    sfx.bounce();
    say(pick(LINES.ball), 2.8);
  }

  function triggerSlapstick(gag) {
    sim.isSleeping = false;
    if (sim.slapstickAnim) scene.remove(sim.slapstickAnim.mesh);
    const mesh = createSlapstickMesh(gag);
    mesh.scale.setScalar(PX_PER_LOCAL);
    scene.add(mesh);
    sim.slapstickAnim = { gag, mesh, t: 0, struck: false };
  }

  function climbNearestWindow() {
    const candidates = getWalkableWindows();
    if (!candidates.length) {
      say('Grad is koa Fenster zum Klettern da!', 2.8);
      return;
    }
    const myScreenX = worldToScreenX(sim.x);
    const sorted = [...candidates].sort((a, b) => Math.abs(a.x + a.width * 0.5 - myScreenX) - Math.abs(b.x + b.width * 0.5 - myScreenX));
    const target = sorted.find((w) => w.id !== sim.surfaceWinId) || sorted[0];
    hopToWindow(target, true);
  }

  function descendToTaskbar() {
    if (!sim.surfaceWinId && !sim.sitting) return;
    sim.sitting = false;
    sim.surfaceWinId = null;
    sim.vy = 135;
    sim.vx = (Math.random() < 0.5 ? -1 : 1) * 90;
    sfx.bounce();
  }

  /* ---------- Ultra-Lightweight Adaptive Frame Loop (<1% GPU in background!) ---------- */

  let frameId = 0;
  let lastRenderTime = performance.now();
  let needTick = 0;
  let anchorTick = 0;
  let disposed = false;

  function stepSimulation(dt) {
    if (sim.paused) return;
    sim.time += dt;
    if (sim.petTimer > 0) sim.petTimer = Math.max(0, sim.petTimer - dt);
    if (sim.dizzyTimer > 0) sim.dizzyTimer = Math.max(0, sim.dizzyTimer - dt);
    if (sim.zapTimer > 0) sim.zapTimer = Math.max(0, sim.zapTimer - dt);
    if (sim.hurtTimer > 0) sim.hurtTimer = Math.max(0, sim.hurtTimer - dt);
    if (sim.talkingTimer > 0) sim.talkingTimer = Math.max(0, sim.talkingTimer - dt);
    if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);

    sim.squashX = THREE.MathUtils.damp(sim.squashX, 1, 9, dt);
    sim.squashY = THREE.MathUtils.damp(sim.squashY, 1, 9, dt);

    needTick += dt;
    if (needTick >= 2.0) {
      needTick = 0;
      const mult = sim.isSleeping ? 0.35 : 1;
      callbacks.onDecayNeeds?.(0.32 * mult, 0.16 * mult, 0.18 * mult, sim.isSleeping ? -1.4 : 0.22);
    }

    const floorY = getFloorWorldY();
    const halfBound = Math.max(60, vw * 0.5 - 42);
    const busy = sim.isSleeping || sim.hurtTimer > 0 || sim.zapTimer > 0 || sim.manualActivity !== 'none';

    const currentWin = sim.surfaceWinId
      ? getWalkableWindows().find((w) => w.id === sim.surfaceWinId)
      : null;

    if (sim.surfaceWinId && !currentWin) {
      sim.surfaceWinId = null;
      sim.sitting = false;
      sim.vy = 35;
    }

    if (currentWin && !sim.pickedUp) {
      // Relaxed strolling & sitting on open window top edge
      const bounds = getWindowBoundsWorld(currentWin);
      sim.y = bounds.y;
      sim.vy = 0;

      if (sim.ball.active) {
        descendToTaskbar();
      } else {
        sim.windowRoamTimer -= dt;
        if (sim.windowRoamTimer <= 0 && !busy) {
          descendToTaskbar();
        } else if (sim.sitting) {
          sim.vx = THREE.MathUtils.damp(sim.vx, 0, 12, dt);
          sim.walkBlend = THREE.MathUtils.damp(sim.walkBlend, 0, 10, dt);
          sim.sitTimer -= dt;
          if (sim.sitTimer <= 0 && !busy) {
            sim.sitting = false;
            sim.targetX = THREE.MathUtils.lerp(bounds.minX, bounds.maxX, 0.12 + Math.random() * 0.76);
            sim.wanderTimer = 3.5 + Math.random() * 4.5;
          }
        } else {
          if (!busy) {
            sim.wanderTimer -= dt;
            if (sim.wanderTimer <= 0) {
              if (Math.random() < 0.38) {
                sim.sitting = true;
                sim.sitTimer = 8.0 + Math.random() * 7.0;
                sim.targetX = sim.x;
              } else {
                sim.wanderTimer = 4.5 + Math.random() * 5.0;
                sim.targetX = THREE.MathUtils.lerp(bounds.minX, bounds.maxX, 0.1 + Math.random() * 0.8);
              }
            }
          } else {
            sim.targetX = sim.x;
          }

          sim.targetX = THREE.MathUtils.clamp(sim.targetX, bounds.minX, bounds.maxX);
          const dist = sim.targetX - sim.x;
          const maxSpeed = 68;
          const desiredVx = Math.abs(dist) > 5 ? Math.sign(dist) * Math.min(maxSpeed, Math.abs(dist) * 2.4) : 0;
          sim.vx = THREE.MathUtils.damp(sim.vx, desiredVx, 7.5, dt);
          const stepDx = sim.vx * dt;
          sim.x = THREE.MathUtils.clamp(sim.x + stepDx, bounds.minX, bounds.maxX);

          const speed = Math.abs(sim.vx);
          if (speed > 4) {
            sim.facing = sim.vx >= 0 ? 1 : -1;
            sim.walkPhase += Math.abs(stepDx) * 0.095;
          }
          sim.walkBlend = THREE.MathUtils.damp(sim.walkBlend, Math.min(1, speed / 58), 9, dt);
        }
      }
    } else if (!sim.pickedUp) {
      // Airborne gravity OR calm relaxed walking along the Windows Taskbar!
      if (sim.y > floorY + 0.5 || sim.vy > 0) {
        sim.vy -= 980 * dt;
        sim.x = THREE.MathUtils.clamp(sim.x + sim.vx * dt, -halfBound, halfBound);
        sim.y += sim.vy * dt;
        sim.walkBlend = THREE.MathUtils.damp(sim.walkBlend, 0, 8, dt);

        if (sim.vy < 0) {
          const sx = worldToScreenX(sim.x);
          for (const win of getWalkableWindows()) {
            const ledgeY = screenToWorldY(win.y);
            if (sx >= win.x + 18 && sx <= win.x + win.width - 18 && sim.y <= ledgeY + 10 && sim.y >= ledgeY - 26) {
              landOnWindow(win, Math.random() < 0.35);
              break;
            }
          }
        }

        if (!sim.surfaceWinId && sim.y <= floorY) {
          sim.y = floorY;
          if (sim.vy < -180) {
            sim.squashX = 1.16;
            sim.squashY = 0.84;
            sfx.step();
          }
          sim.vy = 0;
          sim.vx *= 0.35;
        }
      } else {
        // EXACT PIXEL-FLUSH TASKBAR WALKING (relaxed, chill pacing!)
        sim.y = floorY;
        sim.sitting = false;

        if (sim.ball.active) {
          sim.targetX = THREE.MathUtils.clamp(sim.ball.x, -halfBound, halfBound);
        } else if (!busy) {
          sim.wanderTimer -= dt;
          if (sim.wanderTimer <= 0) {
            // Relaxed rhythm: either take a calm 3-6s pause OR stroll to a new spot on the taskbar
            if (Math.random() < 0.25 && Math.abs(sim.vx) < 8) {
              sim.wanderTimer = 3.5 + Math.random() * 3.5;
              sim.targetX = sim.x;
            } else {
              sim.wanderTimer = 5.0 + Math.random() * 5.5;
              let nextX = (Math.random() - 0.5) * halfBound * 1.82;
              if (Math.abs(nextX - sim.x) < vw * 0.14) {
                nextX = sim.x > 0 ? -halfBound * (0.3 + Math.random() * 0.5) : halfBound * (0.3 + Math.random() * 0.5);
              }
              sim.targetX = THREE.MathUtils.clamp(nextX, -halfBound, halfBound);
            }
          }

          const climbable = getWalkableWindows();
          if (climbable.length > 0) {
            sim.autoHopTimer -= dt;
            if (sim.autoHopTimer <= 0) {
              sim.autoHopTimer = 28 + Math.random() * 18;
              hopToWindow(pick(climbable), false);
            }
          }
        } else {
          sim.targetX = sim.x;
        }

        const dist = sim.targetX - sim.x;
        const maxSpeed = sim.ball.active ? 220 : 76;
        const desiredVx = Math.abs(dist) > 5 ? Math.sign(dist) * Math.min(maxSpeed, Math.abs(dist) * 2.4) : 0;
        sim.vx = THREE.MathUtils.damp(sim.vx, desiredVx, 7.0, dt);
        const stepDx = sim.vx * dt;
        sim.x = THREE.MathUtils.clamp(sim.x + stepDx, -halfBound, halfBound);

        const speed = Math.abs(sim.vx);
        if (speed > 4) {
          sim.facing = sim.vx >= 0 ? 1 : -1;
          sim.walkPhase += Math.abs(stepDx) * 0.092;
        }
        sim.walkBlend = THREE.MathUtils.damp(sim.walkBlend, Math.min(1, speed / 60), 9, dt);
      }
    }

    // 3D Ball physics
    if (sim.ball.active) {
      const b = sim.ball;
      const ballR = 0.23 * PX_PER_LOCAL;
      b.vy -= 760 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -halfBound) { b.x = -halfBound; b.vx = Math.abs(b.vx) * 0.85; sfx.bounce(); }
      if (b.x > halfBound) { b.x = halfBound; b.vx = -Math.abs(b.vx) * 0.85; sfx.bounce(); }
      if (b.y <= floorY + ballR) {
        b.y = floorY + ballR;
        b.vy = Math.abs(b.vy) * 0.72;
        b.vx *= 0.88;
        if (b.vy > 36) sfx.bounce();
        if (b.vy < 28 && Math.abs(b.vx) < 22) {
          b.active = false;
          ballMesh.visible = false;
        }
      }
      if (Math.hypot(b.x - sim.x, b.y - (sim.y + 62)) < 46 && b.vy < 24) {
        b.vy = 320 + Math.random() * 80;
        b.vx = (Math.random() - 0.5) * 340;
        b.combo += 1;
        sim.squashX = 0.88;
        sim.squashY = 1.14;
        sfx.bounce();
        spawnParticles(b.x, b.y, '#FACC15', 5, 110, 100);
        callbacks.onCareDelta?.({ happiness: 6, energy: -2 }, 8, 6, b.combo);
      }
      ballMesh.position.set(b.x, b.y, 18);
      ballMesh.rotation.z -= (b.vx / PX_PER_LOCAL) * dt * 2;
    }

    // Flying food animation
    if (sim.foodAnim) {
      const fa = sim.foodAnim;
      fa.t += dt * 1.65;
      const p = Math.min(1, fa.t);
      const targetX = sim.x;
      const targetY = sim.y + 84;
      fa.mesh.position.set(
        THREE.MathUtils.lerp(fa.startX, targetX, p),
        THREE.MathUtils.lerp(fa.startY, targetY, p) + Math.sin(p * Math.PI) * 58,
        36
      );
      fa.mesh.rotation.y += dt * 4;
      if (p >= 1) {
        scene.remove(fa.mesh);
        sfx.munch();
        spawnParticles(targetX, targetY, fa.food.color, 8, 110, 90);
        callbacks.onCareDelta?.(
          { hunger: fa.food.hunger, energy: fa.food.energy, happiness: fa.food.happy },
          14,
          6
        );
        say(pick(LINES.food), 3.0);
        sim.foodAnim = null;
      }
    }

    // Kick-the-Buddy Slapstick choreography
    if (sim.slapstickAnim) {
      const sa = sim.slapstickAnim;
      sa.t += dt;
      const hitAt = sa.gag === 'zap' ? 0.08 : 0.24;

      if (sa.gag === 'hammer') {
        const swing = Math.min(1, sa.t / hitAt);
        sa.mesh.position.set(sim.x + 34, sim.y + 110, 32);
        sa.mesh.rotation.z = THREE.MathUtils.lerp(-1.1, 0.72, swing * swing);
      } else if (sa.gag === 'boxing_glove') {
        const punch = Math.min(1, sa.t / hitAt);
        sa.mesh.position.set(THREE.MathUtils.lerp(sim.x - 135, sim.x - 18, punch), sim.y + 78, 32);
      } else if (sa.gag === 'anvil') {
        const drop = Math.min(1, sa.t / hitAt);
        sa.mesh.position.set(sim.x, THREE.MathUtils.lerp(sim.y + 270, sim.y + 102, drop * drop), 22);
      } else if (sa.gag === 'zap') {
        sa.mesh.position.set(sim.x, sim.y + 72, 32);
        sa.mesh.rotation.y = sim.time * 24;
      }

      if (!sa.struck && sa.t >= hitAt) {
        sa.struck = true;
        sim.hurtTimer = 1.2;
        sim.dizzyTimer = 3.2;
        sim.shakeTimer = 0.24;
        if (sa.gag === 'hammer') {
          sfx.bonk();
          sim.squashX = 1.28;
          sim.squashY = 0.72;
          spawnParticles(sim.x, sim.y + 108, '#FACC15', 9, 160, 120);
        } else if (sa.gag === 'boxing_glove') {
          sfx.pow();
          sim.surfaceWinId = null;
          sim.sitting = false;
          sim.vx = 360;
          sim.vy = 220;
          spawnParticles(sim.x, sim.y + 82, '#EF4444', 9, 175, 115);
        } else if (sa.gag === 'anvil') {
          sfx.anvil();
          sim.squashX = 1.50;
          sim.squashY = 0.46;
          spawnParticles(sim.x, sim.y + 98, '#94A3B8', 11, 180, 100);
        } else if (sa.gag === 'zap') {
          sfx.zap();
          sim.zapTimer = 1.3;
          spawnParticles(sim.x, sim.y + 82, '#38BDF8', 12, 190, 140);
        }
        callbacks.onSlapstickHit?.(sa.gag);
      }

      if (sa.t > 0.78) {
        scene.remove(sa.mesh);
        sim.slapstickAnim = null;
      }
    }

    // Particles
    for (let i = sim.particles.length - 1; i >= 0; i--) {
      const p = sim.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particleGroup.remove(p.mesh);
        p.mesh.material.dispose();
        sim.particles.splice(i, 1);
        continue;
      }
      p.vy -= 220 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.1, ratio));
      p.mesh.material.opacity = ratio;
    }

    // Subtle screen shake
    if (sim.shakeTimer > 0) {
      camera.position.x = (Math.random() - 0.5) * 8;
      camera.position.y = (Math.random() - 0.5) * 8;
    } else {
      camera.position.x = 0;
      camera.position.y = 0;
    }

    // Mood + cursor tracking
    const activeActivity = sim.manualActivity !== 'none' ? sim.manualActivity : sim.activity;
    const mood = sim.hurtTimer > 0
      ? 'hurt'
      : sim.isSleeping
        ? 'sleeping'
        : sim.petTimer > 0
          ? 'happy'
          : sim.foodAnim
            ? 'eating'
            : sim.needs.hunger < 25
              ? 'hungry'
              : 'content';

    const lookX = THREE.MathUtils.clamp((screenToWorldX(sim.pointerX) - sim.x) / 180, -1, 1);
    const lookY = THREE.MathUtils.clamp((screenToWorldY(sim.pointerY) - (sim.y + 88)) / 180, -1, 1);

    rig.root.position.set(sim.x, sim.y, 0);
    const targetYaw = sim.walkBlend > 0.12 ? sim.facing * 0.82 : lookX * 0.34;

    rig.animate(
      {
        time: sim.time,
        walkBlend: sim.walkBlend,
        walkPhase: sim.walkPhase,
        facing: sim.facing,
        yaw: targetYaw,
        pickedUp: sim.pickedUp,
        sitting: sim.sitting,
        mood,
        activity: activeActivity,
        talking: sim.talkingTimer > 0,
        lookX,
        lookY,
        petTimer: sim.petTimer,
        dizzyTimer: sim.dizzyTimer,
        zapTimer: sim.zapTimer,
        squashX: sim.squashX,
        squashY: sim.squashY,
        airHeight: sim.surfaceWinId ? 0 : Math.max(0, (sim.y - floorY) / PX_PER_LOCAL),
      },
      dt
    );

    anchorTick += dt;
    if (anchorTick >= 0.04) {
      anchorTick = 0;
      callbacks.onAnchorUpdate?.(getScreenAnchor());
    }
  }

  function tick(now = performance.now()) {
    if (disposed) return;
    frameId = requestAnimationFrame(tick);

    // Adaptive FPS: 60fps during active drag/play/slapstick, calm 30fps (or 15fps in software GL) in background!
    const highActivity = sim.pickedUp || sim.ball.active || Boolean(sim.slapstickAnim) || Boolean(sim.foodAnim) || sim.particles.length > 0;
    const minIntervalMs = isSoftwareGl ? 66 : highActivity ? 16 : 33;
    const elapsedMs = now - lastRenderTime;
    if (elapsedMs < minIntervalMs) return;

    lastRenderTime = now;
    const dt = Math.min(0.05, Math.max(0.004, elapsedMs / 1000));
    stepSimulation(dt);
    if (!contextLost) renderer.render(scene, camera);
  }

  frameId = requestAnimationFrame(tick);

  return {
    setProfile(profile) {
      rig.rebuild(profile);
    },
    setNeeds(needs) { sim.needs = needs; },
    setSleeping(sleeping) {
      sim.isSleeping = sleeping;
      say(pick(sleeping ? LINES.sleep : LINES.wake), 3.0);
    },
    setToolMode(mode) { sim.toolMode = mode; },
    setManualActivity(act) {
      sim.manualActivity = act;
      if (act !== 'none' && LINES.activity[act]) say(LINES.activity[act], 3.0);
    },
    setPaused(paused) { sim.paused = paused; },
    setBrowserBarHeight(px) {
      sim.browserBarHeightPx = px;
      if (!isDesktopOverlay && !sim.surfaceWinId && !sim.pickedUp && sim.vy === 0) {
        sim.y = getFloorWorldY();
      }
    },
    setDesktopState(windows, taskbarTopPx, activity) {
      sim.windows = windows || [];
      if (taskbarTopPx != null) sim.taskbarTopPx = taskbarTopPx;
      if (activity && activity !== sim.activity) {
        sim.activity = activity;
        if (sim.manualActivity === 'none' && activity !== 'none' && LINES.activity[activity]) {
          say(LINES.activity[activity], 3.0);
        }
      }
      if (!sim.surfaceWinId && !sim.pickedUp && sim.vy === 0) {
        sim.y = getFloorWorldY();
      }
    },
    updateNativeCursor(cx, cy) {
      sim.pointerX = cx;
      sim.pointerY = cy;
      const hit = hitTestMii(cx, cy, 22);
      setHoverState(hit);
    },
    feed,
    shower,
    throwBall,
    triggerSlapstick,
    climbNearestWindow,
    descendToTaskbar,
    getScreenAnchor,
    isHovered: () => sim.hovered || sim.pickedUp,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('webglcontextlost', onCtxLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onCtxRestored);
      rig.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
