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
  const offsetY = Math.sin(angleRad) * CAMERA_DISTANCE;
  const offsetZ = Math.cos(angleRad) * CAMERA_DISTANCE;

  const currentTarget = new THREE.Vector3(0, 0, 0);
  const projVec = new THREE.Vector3();

  function applyTransform() {
    camera.position.set(
      currentTarget.x,
      offsetY,
      currentTarget.z + offsetZ
    );
    camera.lookAt(currentTarget.x, 0, currentTarget.z);
  }

  function snapTo(x, z) {
    currentTarget.set(x, 0, z);
    applyTransform();
  }

  function update(targetX, targetZ, dt) {
    const alpha = 1 - Math.exp(-CAMERA_LERP_SPEED * dt);
    currentTarget.x += (targetX - currentTarget.x) * alpha;
    currentTarget.z += (targetZ - currentTarget.z) * alpha;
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
    snapTo,
    update,
    resize,
    projectToScreen
  };
}