// src/main.js
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  AMBIENT_LIGHT_COLOR,
  AMBIENT_LIGHT_INTENSITY,
  BLOOM_RADIUS,
  BLOOM_STRENGTH,
  BLOOM_THRESHOLD,
  DEFAULT_MAX_GHOSTS,
  DEFAULT_PLAYER_NAME,
  DEFAULT_RUN_SECONDS,
  DIR_LIGHT_COLOR,
  DIR_LIGHT_INTENSITY,
  EXIT_TRIGGER_RADIUS,
  FIXED_DT,
  FOG_COLOR,
  FOG_FAR,
  FOG_NEAR,
  GHOST_TRAIL_INTERVAL_TICKS,
  HEMI_GROUND_COLOR,
  HEMI_INTENSITY,
  HEMI_SKY_COLOR,
  CAMERA_DISTANCE,
  MOBILE_CAMERA_DISTANCE,
  LABEL_HEIGHT_OFFSET,
  MAX_TICKS_PER_FRAME,
  PLAYER_SPEED,
  SCENE_BG_COLOR,
  TICK_RATE,
  TREASURE_PICKUP_RADIUS,
  WARP_COOLDOWN_TICKS
} from './config.js';
import { createInput } from './input.js';
import { createCamera } from './camera.js';
import {
  createGhost,
  createGuard,
  createPlayer,
  createSecurityCamera
} from './entities.js';
import {
  createUI,
  loadHighestUnlockedLevel,
  saveHighestUnlockedLevel
} from './ui.js';
import { LEVELS } from './levels.js';
import { createWorld } from './world.js';
import { createRecorder } from './recorder.js';

const canvas = document.getElementById('game-canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(SCENE_BG_COLOR);
scene.fog = new THREE.Fog(FOG_COLOR, FOG_NEAR, FOG_FAR);

const ambientLight = new THREE.AmbientLight(
  AMBIENT_LIGHT_COLOR,
  AMBIENT_LIGHT_INTENSITY
);
scene.add(ambientLight);

const hemiLight = new THREE.HemisphereLight(
  HEMI_SKY_COLOR,
  HEMI_GROUND_COLOR,
  HEMI_INTENSITY
);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(
  DIR_LIGHT_COLOR,
  DIR_LIGHT_INTENSITY
);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 60;
dirLight.shadow.camera.left = -15;
dirLight.shadow.camera.right = 15;
dirLight.shadow.camera.top = 15;
dirLight.shadow.camera.bottom = -15;
dirLight.shadow.bias = -0.0003;
dirLight.shadow.normalBias = 0.02;
scene.add(dirLight);
scene.add(dirLight.target);

const cameraCtrl = createCamera(window.innerWidth / window.innerHeight);

// Phones: fixed, zoomed-in camera (small screens).
const coarseQuery = window.matchMedia ? window.matchMedia('(pointer: coarse)') : null;
function applyDeviceTuning() {
  const mobile = !!(coarseQuery && coarseQuery.matches);
  cameraCtrl.setDistance(mobile ? MOBILE_CAMERA_DISTANCE : CAMERA_DISTANCE);
}
applyDeviceTuning();

const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
composer.setSize(window.innerWidth, window.innerHeight);

const renderPass = new RenderPass(scene, cameraCtrl.camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  BLOOM_STRENGTH,
  BLOOM_RADIUS,
  BLOOM_THRESHOLD
);
composer.addPass(bloomPass);

const outputPass = new OutputPass();
composer.addPass(outputPass);

// WebAudio synth helper
let audioCtx = null;

function ensureAudio() {
  if (!audioCtx) {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioContextCtor) {
      audioCtx = new AudioContextCtor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freqStart, freqEnd, durationSec, type = 'sine', gainPeak = 0.08) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + durationSec);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.01);
}

function playButtonSound() {
  playTone(540, 820, 0.09, 'triangle', 0.07);
}

function playLaserSound(isZap) {
  if (isZap) {
    playTone(520, 110, 0.2, 'sawtooth', 0.09);
  } else {
    playTone(420, 210, 0.12, 'sine', 0.05);
  }
}

function playCaughtSound() {
  playTone(320, 170, 0.22, 'square', 0.07);
}

function playWarpSound() {
  playTone(320, 960, 0.16, 'sine', 0.08);
}

const input = createInput();
const recorder = createRecorder();

let isStarted = false;
let isPaused = false;
let isLevelSelectOpen = false;
let wasPausedBeforeLevelSelect = false;
let heistWon = false;
let currentLevelIndex = 0;
let highestUnlockedLevel = loadHighestUnlockedLevel();
let currentLevelData = LEVELS[0];
let simTick = 0;
let maxRunTicks = DEFAULT_RUN_SECONDS * TICK_RATE;
let maxGhosts = DEFAULT_MAX_GHOSTS;
let runState = 'playing';
let hasTreasure = false;
let warpCooldownTicks = 0;
let world = null;
let playerName = DEFAULT_PLAYER_NAME;
let playerNameLabel = null;
let renderElapsedSec = 0;
let totalGhostsUsed = 0;
let totalTries = 0;
let lastTutorialHint = '';

let panPointerId = null;
let lastPanX = 0;
let lastPanY = 0;

const ghostEntities = [];
const guardEntities = [];
const cameraEntities = [];

const player = createPlayer('#ef4444');
scene.add(player.humanoid.group);

function applyProfileToPlayer(name, color) {
  playerName = name;
  player.humanoid.setAccentColor(color);
  if (playerNameLabel) {
    ui.removeNameLabel(playerNameLabel);
  }
  playerNameLabel = ui.createNameLabel(name, color, false);
}

function setPaused(paused) {
  if (!isStarted || heistWon) return;
  if (paused && runState !== 'playing') return;
  isPaused = paused;
  panPointerId = null;
  ui.setPauseVisible(isPaused);
}

function togglePause() {
  if (isLevelSelectOpen) return;
  setPaused(!isPaused);
}

const ui = createUI({
  levels: LEVELS,
  onPreviewColor: (color) => {
    player.humanoid.setAccentColor(color);
  },
  onStart: ({ name, color }) => {
    ensureAudio();
    applyProfileToPlayer(name, color);
    isStarted = true;
    startNewHeist();
  },
  onSelectLevel: (levelIndex, { name, color }) => {
    ensureAudio();
    isLevelSelectOpen = false;
    wasPausedBeforeLevelSelect = false;
    heistWon = false;
    isPaused = false;
    ui.hideHeistWin();
    if (!isStarted) {
      totalGhostsUsed = 0;
      totalTries = 0;
    }
    applyProfileToPlayer(name, color);
    isStarted = true;
    loadLevel(levelIndex, true);
  },
  onOpenLevelSelect: () => {
    if (isLevelSelectOpen) return;
    isLevelSelectOpen = true;
    wasPausedBeforeLevelSelect = isPaused;
    if (isStarted && !heistWon && runState === 'playing') {
      isPaused = true;
    }
    panPointerId = null;
    ui.showLevelSelect(currentLevelIndex, highestUnlockedLevel);
  },
  onCloseLevelSelect: () => {
    isLevelSelectOpen = false;
    if (isStarted && !wasPausedBeforeLevelSelect) {
      isPaused = false;
      ui.setPauseVisible(false);
    }
  },
  onTogglePause: togglePause,
  onResume: () => setPaused(false),
  onPauseRetry: () => {
    setPaused(false);
    resetRun(true);
  },
  onPauseRestart: () => {
    setPaused(false);
    clearGhostEntities();
    recorder.clearGhosts();
    resetRun(true);
    cameraCtrl.snapTo(player.x, player.z);
  }
});

function getLevel1TutorialHint() {
  const ghostCount = recorder.getGhostCount();
  const doorOpen = world && world.isChannelActive('a');

  if (ghostCount === 0) {
    if (doorOpen) {
      return 'Step 2: Now press R (or tap Rewind) — your Ghost will hold this button for you!';
    }
    return 'Step 1: Walk onto the glowing orange button below, then press R (Rewind).';
  }

  if (player.x < 4.5) {
    if (!doorOpen) {
      return 'Step 3: Wait a moment for your Ghost to step on the button, then cross Door A!';
    }
    return 'Step 3: Door A is open! Walk right through the orange doorway.';
  }

  if (player.x < 11.0) {
    return 'Step 4: Guard below! Stay above the wall — walls block red sight cones (ghosts distract guards!).';
  }

  if (player.x < 13.5) {
    return 'Step 5: Pulsing Laser! Wait for the red beam to turn OFF (watch the amber flash), then cross.';
  }

  if (player.x < 17.5) {
    return 'Step 6: Security Camera! Keep north of its amber cone (cameras ignore ghosts).';
  }

  if (player.x < 22.0) {
    return 'Step 7: Step onto the glowing purple Warp Pad to teleport across the solid wall!';
  }

  if (!hasTreasure) {
    return 'Step 8: Grab the spinning golden Treasure!';
  }

  return 'Final Step: Step into the glowing green Exit to complete the Tutorial!';
}

// Drag anywhere on the canvas to pan and inspect the map
canvas.addEventListener('pointerdown', (e) => {
  if (!isStarted || heistWon || isPaused || isLevelSelectOpen) return;
  if (panPointerId !== null) return;
  // Touch screens: only the right half pans the map, so a slightly-missed
  // joystick touch with the left thumb never drags the camera.
  if (e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.5) return;
  panPointerId = e.pointerId;
  lastPanX = e.clientX;
  lastPanY = e.clientY;
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    // Ignore pointer capture errors on synthetic events.
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== panPointerId) return;
  const dx = e.clientX - lastPanX;
  const dy = e.clientY - lastPanY;
  lastPanX = e.clientX;
  lastPanY = e.clientY;
  cameraCtrl.panByScreenDelta(dx, dy, player.x, player.z, window.innerHeight);
});

function endCanvasPan(e) {
  if (e.pointerId === panPointerId) {
    panPointerId = null;
  }
}

canvas.addEventListener('pointerup', endCanvasPan);
canvas.addEventListener('pointercancel', endCanvasPan);
canvas.addEventListener('dblclick', () => {
  if (isStarted && !heistWon && !isLevelSelectOpen) {
    cameraCtrl.clearPan();
  }
});
window.addEventListener('blur', () => {
  panPointerId = null;
});

function clearGhostEntities() {
  for (const ghost of ghostEntities) {
    scene.remove(ghost.humanoid.group);
    scene.remove(ghost.trailMesh);
    ghost.dispose();
    ui.removeNameLabel(ghost.labelEl);
  }
  ghostEntities.length = 0;
}

function clearGuardEntities() {
  for (const guard of guardEntities) {
    scene.remove(guard.humanoid.group);
    guard.humanoid.dispose();
    if (guard.alertLabelEl) {
      ui.removeNameLabel(guard.alertLabelEl);
    }
  }
  guardEntities.length = 0;
}

function clearCameraEntities() {
  for (const cam of cameraEntities) {
    scene.remove(cam.group);
    cam.dispose();
  }
  cameraEntities.length = 0;
}

function stopAllAnimations() {
  player.isMoving = false;
  player.walkPhase = 0;
  for (const ghost of ghostEntities) {
    ghost.isMoving = false;
    ghost.walkPhase = 0;
  }
  for (const guard of guardEntities) {
    guard.isMoving = false;
    guard.walkPhase = 0;
  }
}

function resetRun(countAsTry = true) {
  simTick = 0;
  runState = 'playing';
  hasTreasure = false;
  warpCooldownTicks = 0;
  isPaused = false;
  panPointerId = null;
  lastTutorialHint = '';

  if (countAsTry) {
    totalTries += 1;
  }

  recorder.startNewRecording();

  player.x = world.startPos.x;
  player.z = world.startPos.z;
  player.rot = 0;
  player.walkPhase = 0;
  player.isMoving = false;
  player.syncMesh();
  cameraCtrl.clearPan();

  for (let i = 0; i < ghostEntities.length; i += 1) {
    const ghost = ghostEntities[i];
    const firstFrame = recorder.getGhostFrame(i, 0);
    if (firstFrame) {
      ghost.x = firstFrame.x;
      ghost.z = firstFrame.z;
      ghost.rot = firstFrame.rot;
    } else {
      ghost.x = world.startPos.x;
      ghost.z = world.startPos.z;
      ghost.rot = 0;
    }
    ghost.walkPhase = 0;
    ghost.isMoving = false;
    ghost.clearTrail();
    ghost.pushTrailPoint();
    ghost.syncMesh();
  }

  for (const guard of guardEntities) {
    guard.reset();
    if (guard.alertLabelEl) {
      guard.alertLabelEl.classList.add('hidden');
    }
  }

  for (const cam of cameraEntities) {
    cam.reset();
  }

  world.resetDynamicState();
  world.updateButtonsAndDoors(player, ghostEntities, simTick);
  world.setTreasureCollected(false);

  ui.setTreasure(false);
  ui.setGhosts(recorder.getGhostCount(), maxGhosts);
  ui.setTimer(maxRunTicks / TICK_RATE);
  ui.setPauseVisible(false);
  ui.setPauseButtonVisible(true);
  ui.hideMessage();
}

function loadLevel(levelIndex, countAsTry = true) {
  clearGhostEntities();
  clearGuardEntities();
  clearCameraEntities();
  recorder.clearGhosts();

  if (world) {
    world.dispose();
    world = null;
  }

  currentLevelIndex = levelIndex;
  currentLevelData = LEVELS[currentLevelIndex];
  maxRunTicks = (currentLevelData.runSeconds || DEFAULT_RUN_SECONDS) * TICK_RATE;
  maxGhosts =
    typeof currentLevelData.maxGhosts === 'number'
      ? currentLevelData.maxGhosts
      : DEFAULT_MAX_GHOSTS;

  world = createWorld(scene, currentLevelData);
  cameraCtrl.setBounds(0, world.cols, 0, world.rows);

  for (const guardDef of currentLevelData.guards || []) {
    const alertLabelEl = ui.createNameLabel('?', null, false);
    alertLabelEl.classList.add('alert', 'hidden');
    const guard = createGuard(guardDef, alertLabelEl);
    scene.add(guard.humanoid.group);
    guardEntities.push(guard);
  }

  for (const camDef of currentLevelData.cameras || []) {
    const cam = createSecurityCamera(camDef);
    scene.add(cam.group);
    cameraEntities.push(cam);
  }

  const shadowExtent = Math.max(world.cols, world.rows) * 0.65 + 2;
  dirLight.position.set(world.centerX + 6, 16, world.centerZ + 8);
  dirLight.target.position.set(world.centerX, 0, world.centerZ);
  dirLight.shadow.camera.left = -shadowExtent;
  dirLight.shadow.camera.right = shadowExtent;
  dirLight.shadow.camera.top = shadowExtent;
  dirLight.shadow.camera.bottom = -shadowExtent;
  dirLight.shadow.camera.updateProjectionMatrix();

  ui.setLevelName(`${currentLevelData.name} (${currentLevelIndex + 1}/${LEVELS.length})`);
  ui.setHint(currentLevelIndex === 0 ? currentLevelData.hint || '' : '');
  resetRun(countAsTry);
  cameraCtrl.snapTo(player.x, player.z);
}

function startNewHeist() {
  heistWon = false;
  isPaused = false;
  totalGhostsUsed = 0;
  totalTries = 0;
  ui.hideHeistWin();
  loadLevel(0, true);
}

const initialProfile = ui.getInitialProfile();
player.humanoid.setAccentColor(initialProfile.color);
loadLevel(0, false);

function handleResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height);
  composer.setPixelRatio(dpr);
  composer.setSize(width, height);
  bloomPass.resolution.set(width, height);
  cameraCtrl.resize(width / height);
  applyDeviceTuning();
}

window.addEventListener('resize', handleResize);
window.addEventListener('keydown', (e) => {
  if (isStarted) {
    ensureAudio();
  }

  if (e.code === 'F3') {
    e.preventDefault();
    ui.toggleDebug();
    return;
  }

  if (isLevelSelectOpen && e.code === 'Escape') {
    e.preventDefault();
    ui.hideLevelSelect();
    isLevelSelectOpen = false;
    if (isStarted && !wasPausedBeforeLevelSelect) {
      isPaused = false;
      ui.setPauseVisible(false);
    }
    return;
  }

  if (isStarted && !heistWon && !isLevelSelectOpen && e.code === 'KeyC' && !e.repeat) {
    cameraCtrl.clearPan();
    return;
  }

  if (
    isStarted &&
    !heistWon &&
    !isLevelSelectOpen &&
    (e.code === 'KeyP' || e.code === 'Escape') &&
    !e.repeat
  ) {
    e.preventDefault();
    togglePause();
    return;
  }

  if (
    isStarted &&
    !heistWon &&
    !isPaused &&
    !isLevelSelectOpen &&
    runState === 'won' &&
    (e.code === 'Enter' || e.code === 'Space') &&
    currentLevelIndex + 1 < LEVELS.length
  ) {
    e.preventDefault();
    loadLevel(currentLevelIndex + 1, true);
  }
});

function spawnGhostEntity(ghostIndex) {
  const labelText = `${playerName} #${ghostIndex + 1}`;
  const labelEl = ui.createNameLabel(labelText, null, true);
  const ghost = createGhost(labelText, labelEl);
  scene.add(ghost.humanoid.group);
  scene.add(ghost.trailMesh);
  ghostEntities.push(ghost);
}

function tick() {
  const {
    moveX,
    moveZ,
    rewindPressed,
    retryPressed,
    restartPressed
  } = input.getState();

  if (heistWon || isPaused || isLevelSelectOpen) {
    return;
  }

  if (restartPressed) {
    clearGhostEntities();
    recorder.clearGhosts();
    resetRun(true);
    cameraCtrl.snapTo(player.x, player.z);
    return;
  }

  if (retryPressed) {
    resetRun(true);
    return;
  }

  if (rewindPressed) {
    if (
      (runState === 'playing' || runState === 'timeUp') &&
      recorder.getGhostCount() < maxGhosts
    ) {
      const saved = recorder.saveCurrentAsGhost(maxGhosts, world.startPos);
      if (saved) {
        spawnGhostEntity(recorder.getGhostCount() - 1);
        resetRun(true);
        return;
      }
    }
  }

  if (runState !== 'playing') {
    stopAllAnimations();
    return;
  }

  for (let i = 0; i < ghostEntities.length; i += 1) {
    const ghost = ghostEntities[i];
    const frame = recorder.getGhostFrame(i, simTick);
    if (frame) {
      const moved =
        Math.hypot(frame.x - ghost.x, frame.z - ghost.z) > 1e-5;
      ghost.x = frame.x;
      ghost.z = frame.z;
      ghost.rot = frame.rot;
      ghost.isMoving = moved;
      ghost.walkPhase = moved ? ghost.walkPhase + FIXED_DT * 11 : 0;
      if (moved && simTick % GHOST_TRAIL_INTERVAL_TICKS === 0) {
        ghost.pushTrailPoint();
      }
    }
  }

  const preEvents = world.updateButtonsAndDoors(player, ghostEntities, simTick);

  for (const guard of guardEntities) {
    guard.stepTick(ghostEntities, world.hasLineOfSight);
  }

  for (const cam of cameraEntities) {
    const disabled = cam.disabledBy ? world.isChannelActive(cam.disabledBy) : false;
    cam.updateAtTick(simTick, disabled);
  }

  const moving = moveX !== 0 || moveZ !== 0;
  player.isMoving = moving;

  if (moving) {
    const dx = moveX * PLAYER_SPEED * FIXED_DT;
    const dz = moveZ * PLAYER_SPEED * FIXED_DT;
    world.resolvePlayerMovement(player, dx, dz);
    player.rot = Math.atan2(moveX, moveZ);
    player.walkPhase += FIXED_DT * 11;
  } else {
    player.walkPhase = 0;
  }

  if (warpCooldownTicks > 0) {
    warpCooldownTicks -= 1;
  } else {
    const warpDest = world.checkTeleporter(player);
    if (warpDest) {
      player.x = warpDest.x;
      player.z = warpDest.z;
      warpCooldownTicks = WARP_COOLDOWN_TICKS;
      cameraCtrl.clearPan();
      playWarpSound();
    }
  }

  const postEvents = world.updateButtonsAndDoors(player, ghostEntities, simTick);
  if (preEvents.buttonPressedNow || postEvents.buttonPressedNow) {
    playButtonSound();
  }
  if (preEvents.laserDisabledNow || postEvents.laserDisabledNow) {
    playLaserSound(false);
  }

  recorder.recordFrame(player.x, player.z, player.rot);

  if (world.checkPlayerHitByLaser(player)) {
    runState = 'caught';
    stopAllAnimations();
    ui.setPauseButtonVisible(false);
    playLaserSound(true);
    ui.showMessage('Zapped by a laser! Press X to retry', true);
    return;
  }

  for (const guard of guardEntities) {
    if (guard.canSeePoint(player.x, player.z, world.hasLineOfSight)) {
      runState = 'caught';
      stopAllAnimations();
      ui.setPauseButtonVisible(false);
      playCaughtSound();
      ui.showMessage('Spotted! Press X to retry', true);
      return;
    }
  }

  for (const cam of cameraEntities) {
    if (cam.canSeePoint(player.x, player.z, world.hasLineOfSight)) {
      runState = 'caught';
      stopAllAnimations();
      ui.setPauseButtonVisible(false);
      playCaughtSound();
      ui.showMessage('Spotted by a camera! Press X to retry', true);
      return;
    }
  }

  if (!hasTreasure && world.treasurePos) {
    const distToTreasure = Math.hypot(
      player.x - world.treasurePos.x,
      player.z - world.treasurePos.z
    );
    if (distToTreasure <= TREASURE_PICKUP_RADIUS) {
      hasTreasure = true;
      world.setTreasureCollected(true);
      ui.setTreasure(true);
    }
  }

  if (hasTreasure && world.exitPos) {
    const distToExit = Math.hypot(
      player.x - world.exitPos.x,
      player.z - world.exitPos.z
    );
    if (distToExit <= EXIT_TRIGGER_RADIUS) {
      runState = 'won';
      stopAllAnimations();
      ui.setPauseButtonVisible(false);
      totalGhostsUsed += recorder.getGhostCount();

      if (currentLevelIndex + 1 < LEVELS.length) {
        if (currentLevelIndex + 1 > highestUnlockedLevel) {
          highestUnlockedLevel = currentLevelIndex + 1;
          saveHighestUnlockedLevel(highestUnlockedLevel);
        }
        ui.showLevelWon('Vault cleared!', () => {
          loadLevel(currentLevelIndex + 1, true);
        });
      } else {
        heistWon = true;
        const summary = `${playerName} pulled off the heist with ${totalGhostsUsed} ghosts in ${totalTries} tries`;
        ui.showHeistWin(summary, startNewHeist);
      }
      return;
    }
  }

  simTick += 1;
  const ticksRemaining = maxRunTicks - simTick;
  ui.setTimer(ticksRemaining / TICK_RATE);

  if (ticksRemaining <= 0) {
    runState = 'timeUp';
    stopAllAnimations();
    ui.setPauseButtonVisible(false);
    ui.showMessage("Time's up! R = rewind, X = retry", true);
  }
}

let fpsFrames = 0;
let fpsElapsed = 0;
let currentFps = 60;

function render(frameDt) {
  const effectiveDt = isPaused || isLevelSelectOpen ? 0 : frameDt;
  renderElapsedSec += effectiveDt;

  fpsFrames += 1;
  fpsElapsed += frameDt;
  if (fpsElapsed >= 0.25) {
    currentFps = fpsFrames / fpsElapsed;
    fpsFrames = 0;
    fpsElapsed = 0;
  }

  if (world) {
    world.updateVisuals(renderElapsedSec, effectiveDt);
  }

  player.syncMesh();
  for (const ghost of ghostEntities) {
    ghost.syncMesh();
  }
  for (const guard of guardEntities) {
    guard.syncMesh();
    if (world) {
      guard.updateVisionGeometry(world.castRay);
    }
  }
  for (const cam of cameraEntities) {
    cam.syncMesh();
    if (world) {
      cam.updateVisionGeometry(world.castRay);
    }
  }

  const isPanningNow = panPointerId !== null;
  const shouldRecenter = !isPanningNow && player.isMoving;
  cameraCtrl.update(player.x, player.z, frameDt, shouldRecenter, isPanningNow);

  const width = window.innerWidth;
  const height = window.innerHeight;

  if (isStarted && playerNameLabel) {
    const projected = cameraCtrl.projectToScreen(
      player.x,
      LABEL_HEIGHT_OFFSET,
      player.z,
      width,
      height
    );
    ui.updateNameLabel(
      playerNameLabel,
      projected.x,
      projected.y,
      projected.visible
    );
  }

  if (isStarted) {
    if (currentLevelIndex === 0 && runState === 'playing') {
      const nextHint = getLevel1TutorialHint();
      if (nextHint !== lastTutorialHint) {
        lastTutorialHint = nextHint;
        ui.setHint(nextHint);
      }
    }

    for (const ghost of ghostEntities) {
      const projected = cameraCtrl.projectToScreen(
        ghost.x,
        LABEL_HEIGHT_OFFSET,
        ghost.z,
        width,
        height
      );
      ui.updateNameLabel(
        ghost.labelEl,
        projected.x,
        projected.y,
        projected.visible
      );
    }

    for (const guard of guardEntities) {
      if (!guard.alertLabelEl) continue;
      if (guard.distractedTicks > 0) {
        const projected = cameraCtrl.projectToScreen(
          guard.x,
          LABEL_HEIGHT_OFFSET,
          guard.z,
          width,
          height
        );
        ui.updateNameLabel(
          guard.alertLabelEl,
          projected.x,
          projected.y,
          projected.visible
        );
      } else {
        ui.updateNameLabel(guard.alertLabelEl, 0, 0, false);
      }
    }

    ui.updateDebug(simTick, currentFps, isPaused ? 'paused' : runState);
  }

  composer.render();
}

let lastTimeMs = performance.now();
let accumulator = 0;

function loop(nowMs) {
  requestAnimationFrame(loop);

  const frameDt = Math.min((nowMs - lastTimeMs) / 1000, 0.25);
  lastTimeMs = nowMs;

  if (isStarted && !isPaused && !isLevelSelectOpen) {
    accumulator += frameDt;
    let steps = 0;
    while (accumulator >= FIXED_DT && steps < MAX_TICKS_PER_FRAME) {
      tick();
      accumulator -= FIXED_DT;
      steps += 1;
    }
    if (steps === MAX_TICKS_PER_FRAME) {
      accumulator = 0;
    }
  } else {
    accumulator = 0;
    input.getState();
  }

  render(frameDt);
}

requestAnimationFrame(loop);