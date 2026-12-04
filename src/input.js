// src/input.js
export function createInput() {
  const held = new Set();
  let rewindQueued = false;
  let retryQueued = false;
  let restartQueued = false;

  let joyX = 0;
  let joyZ = 0;
  let joyPointerId = null;

  const MOVEMENT_KEYS = new Set([
    'KeyW', 'KeyS', 'KeyA', 'KeyD',
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'
  ]);

  function isTypingTarget(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
  }

  function injectTouchStyles() {
    if (document.getElementById('touch-controls-style')) {
      return;
    }
    const style = document.createElement('style');
    style.id = 'touch-controls-style';
    style.textContent = `
      #touch-controls {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 25;
      }
      #touch-controls.touch-hidden {
        display: none;
      }
      .touch-joystick {
        position: fixed;
        left: calc(56px + env(safe-area-inset-left, 0px));
        bottom: calc(40px + env(safe-area-inset-bottom, 0px));
        width: 116px;
        height: 116px;
        border-radius: 50%;
        background: rgba(11, 18, 32, 0.55);
        border: 2px solid rgba(96, 165, 250, 0.45);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
        pointer-events: auto;
        touch-action: none;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .touch-joystick-knob {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background: radial-gradient(circle at 35% 35%, #7dd3fc, #2563eb);
        border: 2px solid rgba(255, 255, 255, 0.75);
        box-shadow: 0 0 14px rgba(56, 189, 248, 0.55);
        pointer-events: none;
        transform: translate(0px, 0px);
      }
      .touch-actions {
        position: fixed;
        right: calc(56px + env(safe-area-inset-right, 0px));
        bottom: calc(40px + env(safe-area-inset-bottom, 0px));
        display: flex;
        flex-direction: column;
        gap: 9px;
        pointer-events: none;
      }
      .touch-action-btn {
        min-width: 100px;
        padding: 10px 14px;
        border-radius: 999px;
        border: 2px solid rgba(148, 163, 184, 0.45);
        background: rgba(11, 18, 32, 0.72);
        color: #f8fafc;
        font-family: inherit;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.03em;
        cursor: pointer;
        pointer-events: auto;
        touch-action: none;
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
        transition: transform 0.08s ease, filter 0.1s ease;
      }
      .touch-action-btn:active {
        transform: scale(0.94);
        filter: brightness(1.15);
      }
      .touch-action-btn.rewind {
        border-color: rgba(56, 189, 248, 0.7);
        color: #bae6fd;
      }
      .touch-action-btn.retry {
        border-color: rgba(251, 191, 36, 0.7);
        color: #fde68a;
      }
      .touch-action-btn.restart {
        border-color: rgba(248, 113, 113, 0.7);
        color: #fecaca;
      }
    `;
    document.head.appendChild(style);
  }

  injectTouchStyles();

  const touchRoot = document.createElement('div');
  touchRoot.id = 'touch-controls';
  touchRoot.className = 'touch-hidden';

  const joyBase = document.createElement('div');
  joyBase.className = 'touch-joystick';
  joyBase.setAttribute('aria-label', 'Move joystick');

  const joyKnob = document.createElement('div');
  joyKnob.className = 'touch-joystick-knob';
  joyBase.appendChild(joyKnob);

  const actionsWrap = document.createElement('div');
  actionsWrap.className = 'touch-actions';

  const rewindBtn = document.createElement('button');
  rewindBtn.type = 'button';
  rewindBtn.className = 'touch-action-btn rewind';
  rewindBtn.textContent = 'Rewind (R)';

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.className = 'touch-action-btn retry';
  retryBtn.textContent = 'Retry (X)';

  const restartBtn = document.createElement('button');
  restartBtn.type = 'button';
  restartBtn.className = 'touch-action-btn restart';
  restartBtn.textContent = 'Restart (T)';

  actionsWrap.appendChild(rewindBtn);
  actionsWrap.appendChild(retryBtn);
  actionsWrap.appendChild(restartBtn);
  touchRoot.appendChild(joyBase);
  touchRoot.appendChild(actionsWrap);

  const hudEl = document.getElementById('hud');
  (hudEl || document.body).appendChild(touchRoot);

  const coarseQuery = window.matchMedia
    ? window.matchMedia('(pointer: coarse)')
    : null;

  function detectTouchDevice() {
    const coarse = coarseQuery ? coarseQuery.matches : false;
    const hasTouch =
      'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
    return coarse || hasTouch;
  }

  function updateTouchVisibility(forceShow = false) {
    const visible = forceShow || detectTouchDevice();
    touchRoot.classList.toggle('touch-hidden', !visible);
  }

  updateTouchVisibility(false);

  function onCoarseMediaChange() {
    updateTouchVisibility(false);
  }

  if (coarseQuery && coarseQuery.addEventListener) {
    coarseQuery.addEventListener('change', onCoarseMediaChange);
  }

  function onFirstTouchStart() {
    updateTouchVisibility(true);
  }

  window.addEventListener('touchstart', onFirstTouchStart, { passive: true });

  const JOY_MAX_RADIUS = 40;
  const JOY_DEADZONE = 6;

  function updateJoystickFromClient(clientX, clientY) {
    const rect = joyBase.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);

    if (dist <= JOY_DEADZONE) {
      joyX = 0;
      joyZ = 0;
      joyKnob.style.transform = 'translate(0px, 0px)';
      return;
    }

    const clampedDist = Math.min(dist, JOY_MAX_RADIUS);
    const nx = dx / dist;
    const ny = dy / dist;

    const knobX = nx * clampedDist;
    const knobY = ny * clampedDist;
    joyKnob.style.transform = `translate(${knobX}px, ${knobY}px)`;

    const mag = Math.min(1, (clampedDist - JOY_DEADZONE) / (JOY_MAX_RADIUS * 0.45));
    joyX = nx * mag;
    joyZ = ny * mag;
  }

  function resetJoystick() {
    joyPointerId = null;
    joyX = 0;
    joyZ = 0;
    joyKnob.style.transform = 'translate(0px, 0px)';
  }

  function onJoyPointerDown(e) {
    e.preventDefault();
    if (joyPointerId !== null) return;
    joyPointerId = e.pointerId;
    try {
      joyBase.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors on synthetic events.
    }
    updateJoystickFromClient(e.clientX, e.clientY);
  }

  function onJoyPointerMove(e) {
    if (e.pointerId !== joyPointerId) return;
    e.preventDefault();
    updateJoystickFromClient(e.clientX, e.clientY);
  }

  function onJoyPointerUp(e) {
    if (e.pointerId !== joyPointerId) return;
    e.preventDefault();
    resetJoystick();
  }

  joyBase.addEventListener('pointerdown', onJoyPointerDown);
  joyBase.addEventListener('pointermove', onJoyPointerMove);
  joyBase.addEventListener('pointerup', onJoyPointerUp);
  joyBase.addEventListener('pointercancel', onJoyPointerUp);

  function onRewindPointerDown(e) {
    e.preventDefault();
    e.stopPropagation();
    rewindQueued = true;
  }

  function onRetryPointerDown(e) {
    e.preventDefault();
    e.stopPropagation();
    retryQueued = true;
  }

  function onRestartPointerDown(e) {
    e.preventDefault();
    e.stopPropagation();
    restartQueued = true;
  }

  rewindBtn.addEventListener('pointerdown', onRewindPointerDown);
  retryBtn.addEventListener('pointerdown', onRetryPointerDown);
  restartBtn.addEventListener('pointerdown', onRestartPointerDown);

  function onKeyDown(e) {
    if (isTypingTarget(e.target)) {
      return;
    }

    if (MOVEMENT_KEYS.has(e.code)) {
      e.preventDefault();
      held.add(e.code);
      return;
    }

    if (e.repeat) {
      return;
    }

    if (e.code === 'KeyR') {
      rewindQueued = true;
    } else if (e.code === 'KeyX') {
      retryQueued = true;
    } else if (e.code === 'KeyT') {
      restartQueued = true;
    }
  }

  function onKeyUp(e) {
    held.delete(e.code);
  }

  function onBlur() {
    held.clear();
    resetJoystick();
    rewindQueued = false;
    retryQueued = false;
    restartQueued = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  function getState() {
    let moveX = 0;
    let moveZ = 0;

    if (held.has('KeyA') || held.has('ArrowLeft')) moveX -= 1;
    if (held.has('KeyD') || held.has('ArrowRight')) moveX += 1;
    if (held.has('KeyW') || held.has('ArrowUp')) moveZ -= 1;
    if (held.has('KeyS') || held.has('ArrowDown')) moveZ += 1;

    if (moveX !== 0 || moveZ !== 0) {
      const invLen = 1 / Math.hypot(moveX, moveZ);
      moveX *= invLen;
      moveZ *= invLen;
    } else if (joyX !== 0 || joyZ !== 0) {
      moveX = joyX;
      moveZ = joyZ;
    }

    const rewindPressed = rewindQueued;
    const retryPressed = retryQueued;
    const restartPressed = restartQueued;

    rewindQueued = false;
    retryQueued = false;
    restartQueued = false;

    return {
      moveX,
      moveZ,
      rewindPressed,
      retryPressed,
      restartPressed
    };
  }

  function destroy() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('touchstart', onFirstTouchStart);
    if (coarseQuery && coarseQuery.removeEventListener) {
      coarseQuery.removeEventListener('change', onCoarseMediaChange);
    }
    joyBase.removeEventListener('pointerdown', onJoyPointerDown);
    joyBase.removeEventListener('pointermove', onJoyPointerMove);
    joyBase.removeEventListener('pointerup', onJoyPointerUp);
    joyBase.removeEventListener('pointercancel', onJoyPointerUp);
    rewindBtn.removeEventListener('pointerdown', onRewindPointerDown);
    retryBtn.removeEventListener('pointerdown', onRetryPointerDown);
    restartBtn.removeEventListener('pointerdown', onRestartPointerDown);
    if (touchRoot.parentNode) {
      touchRoot.parentNode.removeChild(touchRoot);
    }
    held.clear();
    resetJoystick();
  }

  return {
    getState,
    destroy
  };
}