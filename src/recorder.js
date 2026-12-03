// src/recorder.js
export function createRecorder() {
  let currentFrames = [];
  let savedGhosts = [];

  function startNewRecording() {
    currentFrames = [];
  }

  function recordFrame(x, z, rot) {
    currentFrames.push({ x, z, rot });
  }

  function saveCurrentAsGhost(maxGhosts, fallbackPos) {
    if (savedGhosts.length >= maxGhosts) {
      return false;
    }

    const framesToSave =
      currentFrames.length > 0
        ? currentFrames.slice()
        : [{ x: fallbackPos.x, z: fallbackPos.z, rot: 0 }];

    savedGhosts.push(framesToSave);
    currentFrames = [];
    return true;
  }

  function clearGhosts() {
    savedGhosts = [];
    currentFrames = [];
  }

  function getGhostCount() {
    return savedGhosts.length;
  }

  function getGhostFrame(ghostIndex, tickIndex) {
    const frames = savedGhosts[ghostIndex];
    if (!frames || frames.length === 0) {
      return null;
    }
    const clampedIndex = Math.min(Math.max(0, tickIndex), frames.length - 1);
    return frames[clampedIndex];
  }

  return {
    startNewRecording,
    recordFrame,
    saveCurrentAsGhost,
    clearGhosts,
    getGhostCount,
    getGhostFrame
  };
}