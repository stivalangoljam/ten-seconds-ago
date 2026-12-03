// src/ui.js
import {
  DEFAULT_MAX_GHOSTS,
  DEFAULT_PLAYER_NAME,
  DEFAULT_RUN_SECONDS,
  HOOD_SWATCHES,
  MAX_NAME_LENGTH,
  PROGRESS_STORAGE_KEY,
  STORAGE_KEY,
  UNLOCK_ALL_LEVELS
} from './config.js';

export function sanitizeName(raw) {
  if (typeof raw !== 'string') {
    return DEFAULT_PLAYER_NAME;
  }
  const cleaned = raw
    .replace(/[^a-zA-Z0-9 _-]/g, '')
    .trim()
    .slice(0, MAX_NAME_LENGTH);
  return cleaned.length > 0 ? cleaned : DEFAULT_PLAYER_NAME;
}

export function loadProfile() {
  const fallback = {
    name: DEFAULT_PLAYER_NAME,
    color: HOOD_SWATCHES[0].hex
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const validColor = HOOD_SWATCHES.some((s) => s.hex === parsed.color)
      ? parsed.color
      : fallback.color;
    return {
      name: sanitizeName(parsed.name),
      color: validColor
    };
  } catch {
    return fallback;
  }
}

export function saveProfile(name, color) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ name: sanitizeName(name), color })
    );
  } catch {
    // Ignore storage errors when localStorage is unavailable or blocked.
  }
}

export function loadHighestUnlockedLevel() {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveHighestUnlockedLevel(levelIndex) {
  try {
    const prev = loadHighestUnlockedLevel();
    if (levelIndex > prev) {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, String(levelIndex));
    }
  } catch {
    // Ignore storage errors when localStorage is unavailable or blocked.
  }
}

export function createUI({
  levels = [],
  onStart,
  onSelectLevel,
  onPreviewColor,
  onTogglePause,
  onResume,
  onPauseRetry,
  onPauseRestart,
  onOpenLevelSelect,
  onCloseLevelSelect
}) {
  const titleScreen = document.getElementById('title-screen');
  const hud = document.getElementById('hud');
  const hudLevelName = document.getElementById('hud-level-name');
  const hudLevelsBtn = document.getElementById('hud-levels-btn');
  const hudGhosts = document.getElementById('hud-ghosts');
  const hudTreasure = document.getElementById('hud-treasure');
  const hudTimer = document.getElementById('hud-top-center');
  const pauseBtn = document.getElementById('pause-btn');
  const pauseOverlay = document.getElementById('pause-overlay');
  const pauseLevelName = document.getElementById('pause-level-name');
  const resumeBtn = document.getElementById('resume-btn');
  const pauseLevelsBtn = document.getElementById('pause-levels-btn');
  const pauseRetryBtn = document.getElementById('pause-retry-btn');
  const pauseRestartBtn = document.getElementById('pause-restart-btn');
  const levelSelectOverlay = document.getElementById('level-select-overlay');
  const levelSelectGrid = document.getElementById('level-select-grid');
  const levelSelectCloseBtn = document.getElementById('level-select-close-btn');
  const hudMessage = document.getElementById('hud-message');
  const hudMessageText = document.getElementById('hud-message-text');
  const nextLevelBtn = document.getElementById('next-level-btn');
  const hudHint = document.getElementById('hud-hint');
  const debugPanel = document.getElementById('debug-panel');
  const debugTick = document.getElementById('debug-tick');
  const debugFps = document.getElementById('debug-fps');
  const debugState = document.getElementById('debug-state');
  const nameInput = document.getElementById('thief-name-input');
  const swatchRow = document.getElementById('swatch-row');
  const startBtn = document.getElementById('start-btn');
  const titleLevelsBtn = document.getElementById('title-levels-btn');
  const labelsLayer = document.getElementById('labels-layer');
  const heistWinScreen = document.getElementById('heist-win-screen');
  const heistWinSummary = document.getElementById('heist-win-summary');
  const playAgainBtn = document.getElementById('play-again-btn');

  const profile = loadProfile();
  let selectedColor = profile.color;
  let debugVisible = false;
  let nextLevelHandler = null;
  let playAgainHandler = null;
  nameInput.value = profile.name;

  const swatchButtons = [];

  function renderSwatchSelection() {
    for (const item of swatchButtons) {
      item.btn.classList.toggle('selected', item.hex === selectedColor);
    }
  }

  for (const swatch of HOOD_SWATCHES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch-btn';
    btn.style.backgroundColor = swatch.hex;
    btn.title = swatch.name;
    btn.setAttribute('aria-label', swatch.name);
    btn.addEventListener('click', () => {
      selectedColor = swatch.hex;
      renderSwatchSelection();
      if (onPreviewColor) {
        onPreviewColor(selectedColor);
      }
    });
    swatchRow.appendChild(btn);
    swatchButtons.push({ btn, hex: swatch.hex });
  }
  renderSwatchSelection();

  function commitProfileAndRevealHud() {
    const finalName = sanitizeName(nameInput.value);
    nameInput.value = finalName;
    saveProfile(finalName, selectedColor);
    titleScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    return { name: finalName, color: selectedColor };
  }

  function handleStart() {
    const committed = commitProfileAndRevealHud();
    onStart(committed);
  }

  startBtn.addEventListener('click', handleStart);
  nameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      handleStart();
    }
  });

  function renderLevelSelectGrid(currentLevelIndex, highestUnlockedIndex) {
    while (levelSelectGrid.firstChild) {
      levelSelectGrid.removeChild(levelSelectGrid.firstChild);
    }

    for (let i = 0; i < levels.length; i += 1) {
      const lvl = levels[i];
      const unlocked = UNLOCK_ALL_LEVELS || i <= highestUnlockedIndex;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'level-card-btn';
      if (i === currentLevelIndex) {
        card.classList.add('current');
      }
      card.disabled = !unlocked;

      const nameEl = document.createElement('div');
      nameEl.className = 'level-card-name';
      nameEl.textContent = unlocked ? lvl.name : `${lvl.name} (Locked)`;

      const secs = lvl.runSeconds || DEFAULT_RUN_SECONDS;
      const ghosts =
        typeof lvl.maxGhosts === 'number' ? lvl.maxGhosts : DEFAULT_MAX_GHOSTS;
      const metaEl = document.createElement('div');
      metaEl.className = 'level-card-meta';
      metaEl.textContent = `${secs}s • ${ghosts} ${ghosts === 1 ? 'ghost' : 'ghosts'}`;

      card.appendChild(nameEl);
      card.appendChild(metaEl);

      card.addEventListener('click', () => {
        if (!unlocked) return;
        const committed = commitProfileAndRevealHud();
        hideLevelSelect();
        if (onSelectLevel) {
          onSelectLevel(i, committed);
        }
      });

      levelSelectGrid.appendChild(card);
    }
  }

  function showLevelSelect(currentLevelIndex, highestUnlockedIndex) {
    renderLevelSelectGrid(currentLevelIndex, highestUnlockedIndex);
    levelSelectOverlay.classList.remove('hidden');
  }

  function hideLevelSelect() {
    levelSelectOverlay.classList.add('hidden');
  }

  titleLevelsBtn.addEventListener('click', () => {
    titleLevelsBtn.blur();
    if (onOpenLevelSelect) {
      onOpenLevelSelect();
    }
  });

  hudLevelsBtn.addEventListener('click', () => {
    hudLevelsBtn.blur();
    if (onOpenLevelSelect) {
      onOpenLevelSelect();
    }
  });

  pauseLevelsBtn.addEventListener('click', () => {
    pauseLevelsBtn.blur();
    if (onOpenLevelSelect) {
      onOpenLevelSelect();
    }
  });

  levelSelectCloseBtn.addEventListener('click', () => {
    levelSelectCloseBtn.blur();
    hideLevelSelect();
    if (onCloseLevelSelect) {
      onCloseLevelSelect();
    }
  });

  pauseBtn.addEventListener('click', () => {
    pauseBtn.blur();
    if (onTogglePause) {
      onTogglePause();
    }
  });

  resumeBtn.addEventListener('click', () => {
    resumeBtn.blur();
    if (onResume) {
      onResume();
    }
  });

  pauseRetryBtn.addEventListener('click', () => {
    pauseRetryBtn.blur();
    if (onPauseRetry) {
      onPauseRetry();
    }
  });

  pauseRestartBtn.addEventListener('click', () => {
    pauseRestartBtn.blur();
    if (onPauseRestart) {
      onPauseRestart();
    }
  });

  nextLevelBtn.addEventListener('click', () => {
    if (nextLevelHandler) {
      const fn = nextLevelHandler;
      nextLevelHandler = null;
      fn();
    }
  });

  playAgainBtn.addEventListener('click', () => {
    if (playAgainHandler) {
      const fn = playAgainHandler;
      playAgainHandler = null;
      fn();
    }
  });

  function setLevelName(name) {
    hudLevelName.textContent = name;
    pauseLevelName.textContent = name;
  }

  function setGhosts(used, max) {
    hudGhosts.textContent = `Ghosts: ${used}/${max}`;
  }

  function setTreasure(hasTreasure) {
    hudTreasure.textContent = hasTreasure ? 'Treasure: yes' : 'Treasure: no';
    hudTreasure.classList.toggle('collected', hasTreasure);
  }

  function setTimer(secondsRemaining) {
    const clamped = Math.max(0, secondsRemaining);
    hudTimer.textContent = `${clamped.toFixed(1)}s`;
    hudTimer.classList.toggle('low-time', clamped <= 3.0);
  }

  function setHint(text) {
    if (text) {
      hudHint.textContent = text;
      hudHint.classList.remove('hidden');
    } else {
      hudHint.textContent = '';
      hudHint.classList.add('hidden');
    }
  }

  function setPauseVisible(paused) {
    pauseOverlay.classList.toggle('hidden', !paused);
    pauseBtn.textContent = paused ? 'Resume (P)' : 'Pause (P)';
  }

  function setPauseButtonVisible(visible) {
    pauseBtn.classList.toggle('hidden', !visible);
  }

  function showMessage(text, isWarning = false) {
    nextLevelHandler = null;
    nextLevelBtn.classList.add('hidden');
    hudMessageText.textContent = text;
    hudMessage.classList.toggle('warning', isWarning);
    hudMessage.classList.remove('hidden');
  }

  function showLevelWon(text, onNextLevel) {
    nextLevelHandler = onNextLevel;
    hudMessageText.textContent = text;
    hudMessage.classList.remove('warning');
    nextLevelBtn.classList.remove('hidden');
    hudMessage.classList.remove('hidden');
  }

  function hideMessage() {
    nextLevelHandler = null;
    nextLevelBtn.classList.add('hidden');
    hudMessageText.textContent = '';
    hudMessage.classList.remove('warning');
    hudMessage.classList.add('hidden');
  }

  function showHeistWin(summaryText, onPlayAgain) {
    hideMessage();
    setPauseVisible(false);
    setPauseButtonVisible(false);
    playAgainHandler = onPlayAgain;
    heistWinSummary.textContent = summaryText;
    heistWinScreen.classList.remove('hidden');
  }

  function hideHeistWin() {
    playAgainHandler = null;
    heistWinScreen.classList.add('hidden');
  }

  function toggleDebug() {
    debugVisible = !debugVisible;
    debugPanel.classList.toggle('hidden', !debugVisible);
  }

  function updateDebug(tick, fps, state) {
    if (!debugVisible) return;
    debugTick.textContent = `Tick: ${tick}`;
    debugFps.textContent = `FPS: ${Math.round(fps)}`;
    debugState.textContent = `State: ${state}`;
  }

  function createNameLabel(text, accentColor, isGhost = false) {
    const el = document.createElement('div');
    el.className = isGhost ? 'floating-label ghost' : 'floating-label';
    el.textContent = text;
    if (accentColor && !isGhost) {
      el.style.borderColor = accentColor;
    }
    labelsLayer.appendChild(el);
    return el;
  }

  function updateNameLabel(el, screenX, screenY, visible) {
    if (!el) return;
    if (!visible) {
      el.classList.add('hidden');
      return;
    }
    el.classList.remove('hidden');
    el.style.left = `${screenX}px`;
    el.style.top = `${screenY}px`;
  }

  function removeNameLabel(el) {
    if (el && el.parentNode) {
      el.parentNode.removeChild(el);
    }
  }

  return {
    getInitialProfile: () => ({ ...profile }),
    showLevelSelect,
    hideLevelSelect,
    setLevelName,
    setGhosts,
    setTreasure,
    setTimer,
    setHint,
    setPauseVisible,
    setPauseButtonVisible,
    showMessage,
    showLevelWon,
    hideMessage,
    showHeistWin,
    hideHeistWin,
    toggleDebug,
    updateDebug,
    createNameLabel,
    updateNameLabel,
    removeNameLabel
  };
}