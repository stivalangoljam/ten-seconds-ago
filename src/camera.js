// src/camera.js
import * as THREE from 'three';
import {
  CAMERA_ANGLE_DEG,
  CAMERA_DISTANCE,
  CAMERA_FOV,
  CAMERA_LERP_SPEED
} from './config.js';

export function createCamera(aspect) {
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, aspect, 0.1, 100);

  const angleRad = (CAMERA_ANGLE_DEG * Math.PI) / 180;
  const sinAngle = Math.sin(angleRad);
  let distance = CAMERA_DISTANCE;
  let offsetY = sinAngle * distance;
  let offsetZ = Math.cos(angleRad) * distance;
  const halfFovTan = Math.tan(((CAMERA_FOV * 0.5) * Math.PI) / 180);

  const currentTarget = new THREE.Vector3(0, 0, 0);
  const projVec = new THREE.Vector3();

  let panX = 0;
  let panZ = 0;
  let bounds = null;

  function clampPoint(x, z) {
    if (!bounds) return { x, z };
    return {
      x: Math.max(bounds.minX, Math.min(bounds.maxX, x)),
      z: Math.max(bounds.minZ, Math.min(bounds.maxZ, z))
    };
  }

  function applyTransform() {
    camera.position.set(
      currentTarget.x,
      offsetY,
      currentTarget.z + offsetZ
    );
    camera.lookAt(currentTarget.x, 0, currentTarget.z);
  }

  function setDistance(d) {
    if (!Number.isFinite(d) || d <= 0 || d === distance) return;
    distance = d;
    offsetY = sinAngle * distance;
    offsetZ = Math.cos(angleRad) * distance;
    applyTransform();
  }

  function setBounds(minX, maxX, minZ, maxZ) {
    bounds = { minX, maxX, minZ, maxZ };
  }

  function clearPan() {
    panX = 0;
    panZ = 0;
  }

  function snapTo(x, z) {
    clearPan();
    currentTarget.set(x, 0, z);
    applyTransform();
  }

  function panByScreenDelta(dxPx, dyPx, anchorX, anchorZ, viewportHeight) {
    const worldPerPx = (2 * distance * halfFovTan) / Math.max(300, viewportHeight);
    const rawX = anchorX + panX - dxPx * worldPerPx;
    const rawZ = anchorZ + panZ - (dyPx * worldPerPx) / (sinAngle || 1);
    const clamped = clampPoint(rawX, rawZ);
    panX = clamped.x - anchorX;
    panZ = clamped.z - anchorZ;
  }

  function update(anchorX, anchorZ, dt, recenter = false, fastPan = false) {
    if (recenter && (panX !== 0 || panZ !== 0)) {
      const recenterAlpha = 1 - Math.exp(-CAMERA_LERP_SPEED * dt);
      panX *= 1 - recenterAlpha;
      panZ *= 1 - recenterAlpha;
      if (Math.hypot(panX, panZ) < 0.01) {
        panX = 0;
        panZ = 0;
      }
    }

    const desired = clampPoint(anchorX + panX, anchorZ + panZ);
    const speed = fastPan ? CAMERA_LERP_SPEED * 2.5 : CAMERA_LERP_SPEED;
    const alpha = 1 - Math.exp(-speed * dt);
    currentTarget.x += (desired.x - currentTarget.x) * alpha;
    currentTarget.z += (desired.z - currentTarget.z) * alpha;
    applyTransform();
  }

  function resize(newAspect) {
    camera.aspect = newAspect;
    camera.updateProjectionMatrix();
  }

  function projectToScreen(x, y, z, width, height) {
    projVec.set(x, y, z);
    projVec.project(camera);

    const visible = projVec.z >= -1 && projVec.z <= 1;
    const screenX = (projVec.x * 0.5 + 0.5) * width;
    const screenY = (-projVec.y * 0.5 + 0.5) * height;

    return { x: screenX, y: screenY, visible };
  }

  applyTransform();

  return {
    camera,
    setBounds,
    setDistance,
    clearPan,
    snapTo,
    panByScreenDelta,
    update,
    resize,
    projectToScreen
  };
}