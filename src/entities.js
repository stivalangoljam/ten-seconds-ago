// src/entities.js
import * as THREE from 'three';
import {
  CAMERA_VISION_COLOR,
  FIXED_DT,
  GHOST_TRAIL_MAX_POINTS,
  GHOST_TRAIL_TELEPORT_BREAK,
  GUARD_COLOR,
  GUARD_DEFAULT_FOV_DEG,
  GUARD_DEFAULT_RANGE,
  GUARD_DEFAULT_SPEED,
  GUARD_DISTRACT_TICKS,
  GUARD_VISION_COLOR,
  VISION_RAY_SEGMENTS
} from './config.js';

function createClothBumpTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const checker = ((x + y) / 4) % 2 === 0;
      ctx.fillStyle = checker ? '#9a9a9a' : '#686868';
      ctx.fillRect(x, y, 3, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function createHumanoid(color, options = {}) {
  const isGhost = Boolean(options.isGhost);
  const isGuard = Boolean(options.isGuard);
  const group = new THREE.Group();

  const clothBumpTex = isGhost ? null : createClothBumpTexture();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: isGhost ? 0x38bdf8 : isGuard ? 0x334155 : 0x1e293b,
    roughness: 0.75,
    metalness: 0.1,
    bumpMap: clothBumpTex,
    bumpScale: 0.015,
    transparent: isGhost,
    opacity: isGhost ? 0.45 : 1,
    emissive: isGhost ? 0x0284c7 : 0x000000,
    emissiveIntensity: isGhost ? 0.85 : 0,
    depthWrite: !isGhost
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: isGhost ? 0x7dd3fc : 0xe2c6b0,
    roughness: 0.6,
    transparent: isGhost,
    opacity: isGhost ? 0.45 : 1,
    emissive: isGhost ? 0x0284c7 : 0x000000,
    emissiveIntensity: isGhost ? 0.6 : 0,
    depthWrite: !isGhost
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: isGhost ? 0x60a5fa : color,
    roughness: 0.55,
    metalness: 0.1,
    bumpMap: clothBumpTex,
    bumpScale: 0.015,
    transparent: isGhost,
    opacity: isGhost ? 0.45 : 1,
    emissive: isGhost ? 0x38bdf8 : isGuard ? 0x991b1b : 0x000000,
    emissiveIntensity: isGhost ? 1.0 : isGuard ? 0.55 : 0,
    depthWrite: !isGhost
  });

  const darkMat = new THREE.MeshStandardMaterial({
    color: isGhost ? 0x38bdf8 : 0x0f172a,
    roughness: 0.8,
    transparent: isGhost,
    opacity: isGhost ? 0.45 : 1,
    emissive: isGhost ? 0x0284c7 : 0x000000,
    emissiveIntensity: isGhost ? 0.55 : 0,
    depthWrite: !isGhost
  });

  const eyeMat = isGuard
    ? new THREE.MeshBasicMaterial({ color: 0xff3b5c })
    : darkMat;

  const legGeo = new THREE.BoxGeometry(0.11, 0.42, 0.12);
  const armGeo = new THREE.BoxGeometry(0.10, 0.38, 0.10);
  const torsoGeo = new THREE.BoxGeometry(0.32, 0.44, 0.20);
  const headGeo = new THREE.SphereGeometry(0.15, 16, 12);
  const hoodGeo = new THREE.SphereGeometry(0.175, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65);
  const scarfCollarGeo = new THREE.BoxGeometry(0.34, 0.09, 0.23);
  const scarfTailGeo = new THREE.BoxGeometry(0.10, 0.24, 0.05);
  const eyeGeo = new THREE.BoxGeometry(0.035, 0.03, 0.03);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.085, 0.42, 0);
  const leftLeg = new THREE.Mesh(legGeo, darkMat);
  leftLeg.position.y = -0.21;
  leftLegPivot.add(leftLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.085, 0.42, 0);
  const rightLeg = new THREE.Mesh(legGeo, darkMat);
  rightLeg.position.y = -0.21;
  rightLegPivot.add(rightLeg);

  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.set(0, 0.64, 0);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.22, 0.83, 0);
  const leftArm = new THREE.Mesh(armGeo, bodyMat);
  leftArm.position.y = -0.17;
  leftArmPivot.add(leftArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.22, 0.83, 0);
  const rightArm = new THREE.Mesh(armGeo, bodyMat);
  rightArm.position.y = -0.17;
  rightArmPivot.add(rightArm);

  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.set(0, 1.03, 0);

  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.05, 1.04, 0.135);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.05, 1.04, 0.135);

  const hood = new THREE.Mesh(hoodGeo, accentMat);
  hood.position.set(0, 1.04, -0.02);
  hood.rotation.x = -0.35;

  const scarfCollar = new THREE.Mesh(scarfCollarGeo, accentMat);
  scarfCollar.position.set(0, 0.88, 0);

  const scarfTail = new THREE.Mesh(scarfTailGeo, accentMat);
  scarfTail.position.set(0.04, 0.76, -0.13);
  scarfTail.rotation.x = 0.22;

  group.add(
    leftLegPivot,
    rightLegPivot,
    torso,
    leftArmPivot,
    rightArmPivot,
    head,
    leftEye,
    rightEye,
    hood,
    scarfCollar,
    scarfTail
  );

  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = !isGhost;
      child.receiveShadow = !isGhost;
    }
  });

  function setAccentColor(newColor) {
    accentMat.color.set(newColor);
  }

  function setWalkPose(walkPhase, isMoving) {
    const swing = isMoving ? Math.sin(walkPhase) * 0.65 : 0;
    leftLegPivot.rotation.x = swing;
    rightLegPivot.rotation.x = -swing;
    leftArmPivot.rotation.x = -swing * 0.8;
    rightArmPivot.rotation.x = swing * 0.8;
  }

  function dispose() {
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    group.traverse((child) => {
      if (child.isMesh || child.isLine) {
        if (child.geometry) geometries.add(child.geometry);
        if (child.material) {
          materials.add(child.material);
          if (child.material.map) textures.add(child.material.map);
          if (child.material.bumpMap) textures.add(child.material.bumpMap);
        }
      }
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }

  return {
    group,
    setAccentColor,
    setWalkPose,
    dispose
  };
}

export function createPlayer(color) {
  const humanoid = createHumanoid(color);

  return {
    x: 0,
    z: 0,
    rot: 0,
    walkPhase: 0,
    isMoving: false,
    humanoid,
    syncMesh() {
      humanoid.group.position.set(this.x, 0, this.z);
      humanoid.group.rotation.y = this.rot;
      humanoid.setWalkPose(this.walkPhase, this.isMoving);
    }
  };
}

function createGhostTrail() {
  const maxPoints = GHOST_TRAIL_MAX_POINTS;
  const positions = new Float32Array(maxPoints * 2 * 3);
  const colors = new Float32Array(maxPoints * 2 * 3);
  const indices = [];

  for (let i = 0; i < maxPoints - 1; i += 1) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.setDrawRange(0, 0);

  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;

  const history = [];

  function clear() {
    history.length = 0;
    geometry.setDrawRange(0, 0);
  }

  function pushPoint(x, z) {
    const last = history[history.length - 1];
    if (last) {
      const d = Math.hypot(x - last.x, z - last.z);
      if (d < 0.04) {
        return;
      }
      if (d > GHOST_TRAIL_TELEPORT_BREAK) {
        clear();
      }
    }
    history.push({ x, z });
    if (history.length > maxPoints) {
      history.shift();
    }
    rebuildGeometry();
  }

  function rebuildGeometry() {
    const count = history.length;
    if (count < 2) {
      geometry.setDrawRange(0, 0);
      return;
    }

    const posAttr = geometry.getAttribute('position');
    const colAttr = geometry.getAttribute('color');

    for (let i = 0; i < count; i += 1) {
      const p = history[i];
      const prev = history[Math.max(0, i - 1)];
      const next = history[Math.min(count - 1, i + 1)];

      let tx = next.x - prev.x;
      let tz = next.z - prev.z;
      const tLen = Math.hypot(tx, tz) || 1;
      tx /= tLen;
      tz /= tLen;

      const nx = -tz;
      const nz = tx;

      const t = i / (count - 1);
      const halfWidth = 0.02 + t * 0.11;

      const leftIdx = i * 2;
      const rightIdx = leftIdx + 1;

      posAttr.setXYZ(leftIdx, p.x + nx * halfWidth, 0.36, p.z + nz * halfWidth);
      posAttr.setXYZ(rightIdx, p.x - nx * halfWidth, 0.36, p.z - nz * halfWidth);

      const r = t * 0.25;
      const g = t * 0.85;
      const b = t * 1.15;
      colAttr.setXYZ(leftIdx, r, g, b);
      colAttr.setXYZ(rightIdx, r, g, b);
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    geometry.setDrawRange(0, (count - 1) * 6);
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
  }

  return {
    mesh,
    clear,
    pushPoint,
    dispose
  };
}

export function createGhost(name, labelEl) {
  const humanoid = createHumanoid('#38bdf8', { isGhost: true });
  const trail = createGhostTrail();

  return {
    name,
    labelEl,
    x: 0,
    z: 0,
    rot: 0,
    walkPhase: 0,
    isMoving: false,
    humanoid,
    trailMesh: trail.mesh,
    clearTrail() {
      trail.clear();
    },
    pushTrailPoint() {
      trail.pushPoint(this.x, this.z);
    },
    syncMesh() {
      humanoid.group.position.set(this.x, 0, this.z);
      humanoid.group.rotation.y = this.rot;
      humanoid.setWalkPose(this.walkPhase, this.isMoving);
    },
    dispose() {
      humanoid.dispose();
      trail.dispose();
    }
  };
}

function createVisionConeMesh(fovDeg, range, colorHex = GUARD_VISION_COLOR) {
  const segments = VISION_RAY_SEGMENTS;
  const halfFov = ((fovDeg * 0.5) * Math.PI) / 180;

  const positions = new Float32Array((segments + 2) * 3);
  const outlinePositions = new Float32Array((segments + 3) * 3);

  positions[0] = 0;
  positions[1] = 0;
  positions[2] = 0;

  for (let i = 0; i <= segments; i += 1) {
    const angle = -halfFov + (i / segments) * (halfFov * 2);
    const vx = Math.sin(angle) * range;
    const vz = Math.cos(angle) * range;
    const vIdx = (i + 1) * 3;
    positions[vIdx] = vx;
    positions[vIdx + 1] = 0;
    positions[vIdx + 2] = vz;

    outlinePositions[vIdx] = vx;
    outlinePositions[vIdx + 1] = 0;
    outlinePositions[vIdx + 2] = vz;
  }

  const indices = [];
  for (let i = 1; i <= segments; i += 1) {
    indices.push(0, i + 1, i);
  }

  const coneGeo = new THREE.BufferGeometry();
  const conePosAttr = new THREE.BufferAttribute(positions, 3);
  coneGeo.setAttribute('position', conePosAttr);
  coneGeo.setIndex(indices);

  const coneMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const coneMesh = new THREE.Mesh(coneGeo, coneMat);
  coneMesh.position.y = 0.025;
  coneMesh.castShadow = false;
  coneMesh.receiveShadow = false;
  coneMesh.frustumCulled = false;

  const outlineGeo = new THREE.BufferGeometry();
  const outlinePosAttr = new THREE.BufferAttribute(outlinePositions, 3);
  outlineGeo.setAttribute('position', outlinePosAttr);
  const outlineMat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.65
  });
  const outline = new THREE.Line(outlineGeo, outlineMat);
  outline.position.y = 0.03;
  outline.frustumCulled = false;

  const container = new THREE.Group();
  container.add(coneMesh, outline);

  function updateFromRaycast(originX, originZ, originRot, castRay) {
    for (let i = 0; i <= segments; i += 1) {
      const localAngle = -halfFov + (i / segments) * (halfFov * 2);
      const hitDist = castRay(originX, originZ, originRot + localAngle, range);
      const vx = Math.sin(localAngle) * hitDist;
      const vz = Math.cos(localAngle) * hitDist;
      conePosAttr.setXYZ(i + 1, vx, 0, vz);
      outlinePosAttr.setXYZ(i + 1, vx, 0, vz);
    }
    conePosAttr.needsUpdate = true;
    outlinePosAttr.needsUpdate = true;
  }

  return {
    container,
    updateFromRaycast
  };
}

export function createGuard(guardDef, alertLabelEl = null) {
  const path =
    guardDef.path && guardDef.path.length > 0 ? guardDef.path : [[1.5, 1.5]];
  const speed =
    typeof guardDef.speed === 'number' ? guardDef.speed : GUARD_DEFAULT_SPEED;
  const fovDeg =
    typeof guardDef.fovDeg === 'number' ? guardDef.fovDeg : GUARD_DEFAULT_FOV_DEG;
  const range =
    typeof guardDef.range === 'number' ? guardDef.range : GUARD_DEFAULT_RANGE;
  const cosHalfFov = Math.cos(((fovDeg * 0.5) * Math.PI) / 180);

  const humanoid = createHumanoid(GUARD_COLOR, { isGuard: true });
  const visionCone = createVisionConeMesh(fovDeg, range, GUARD_VISION_COLOR);
  humanoid.group.add(visionCone.container);

  const guard = {
    path,
    speed,
    fovDeg,
    range,
    cosHalfFov,
    alertLabelEl,
    waypointIndex: path.length > 1 ? 1 : 0,
    x: path[0][0],
    z: path[0][1],
    rot: 0,
    walkPhase: 0,
    isMoving: false,
    distractedTicks: 0,
    distractGhostIndex: -1,
    noticedGhosts: new Set(),
    humanoid,
    reset() {
      this.x = path[0][0];
      this.z = path[0][1];
      this.waypointIndex = path.length > 1 ? 1 : 0;
      if (path.length > 1) {
        this.rot = Math.atan2(path[1][0] - path[0][0], path[1][1] - path[0][1]);
      } else {
        this.rot = 0;
      }
      this.walkPhase = 0;
      this.isMoving = false;
      this.distractedTicks = 0;
      this.distractGhostIndex = -1;
      this.noticedGhosts.clear();
      this.syncMesh();
    },
    stepTick(ghosts = [], hasLineOfSight = null) {
      for (const idx of Array.from(this.noticedGhosts)) {
        const g = ghosts[idx];
        if (!g || !hasLineOfSight || !this.canSeePoint(g.x, g.z, hasLineOfSight)) {
          this.noticedGhosts.delete(idx);
        }
      }

      if (this.distractedTicks > 0) {
        this.distractedTicks -= 1;
        this.isMoving = false;
        this.walkPhase = 0;

        if (this.distractGhostIndex !== -1 && hasLineOfSight) {
          const g = ghosts[this.distractGhostIndex];
          if (g && this.canSeePoint(g.x, g.z, hasLineOfSight)) {
            const dx = g.x - this.x;
            const dz = g.z - this.z;
            if (Math.hypot(dx, dz) > 1e-5) {
              this.rot = Math.atan2(dx, dz);
            }
          }
        }

        if (this.distractedTicks === 0) {
          this.distractGhostIndex = -1;
        }
        return;
      }

      if (hasLineOfSight) {
        for (let i = 0; i < ghosts.length; i += 1) {
          if (this.noticedGhosts.has(i)) continue;
          const g = ghosts[i];
          if (this.canSeePoint(g.x, g.z, hasLineOfSight)) {
            this.noticedGhosts.add(i);
            this.distractGhostIndex = i;
            this.distractedTicks = GUARD_DISTRACT_TICKS;
            const dx = g.x - this.x;
            const dz = g.z - this.z;
            if (Math.hypot(dx, dz) > 1e-5) {
              this.rot = Math.atan2(dx, dz);
            }
            this.isMoving = false;
            this.walkPhase = 0;
            return;
          }
        }
      }

      if (path.length <= 1) {
        this.isMoving = false;
        this.walkPhase = 0;
        return;
      }

      const target = path[this.waypointIndex];
      const dx = target[0] - this.x;
      const dz = target[1] - this.z;
      const dist = Math.hypot(dx, dz);
      const step = this.speed * FIXED_DT;

      if (dist <= step) {
        this.x = target[0];
        this.z = target[1];
        this.waypointIndex = (this.waypointIndex + 1) % path.length;
        const nextTarget = path[this.waypointIndex];
        const ndx = nextTarget[0] - this.x;
        const ndz = nextTarget[1] - this.z;
        if (Math.hypot(ndx, ndz) > 1e-5) {
          this.rot = Math.atan2(ndx, ndz);
        }
      } else {
        this.x += (dx / dist) * step;
        this.z += (dz / dist) * step;
        this.rot = Math.atan2(dx, dz);
      }

      this.isMoving = true;
      this.walkPhase += FIXED_DT * 8;
    },
    canSeePoint(px, pz, hasLineOfSight) {
      const dx = px - this.x;
      const dz = pz - this.z;
      const dist = Math.hypot(dx, dz);

      if (dist > this.range) {
        return false;
      }
      if (dist < 1e-5) {
        return true;
      }

      const fx = Math.sin(this.rot);
      const fz = Math.cos(this.rot);
      const dot = (dx * fx + dz * fz) / dist;

      if (dot < this.cosHalfFov) {
        return false;
      }

      return hasLineOfSight(this.x, this.z, px, pz);
    },
    updateVisionGeometry(castRay) {
      visionCone.updateFromRaycast(this.x, this.z, this.rot, castRay);
    },
    syncMesh() {
      humanoid.group.position.set(this.x, 0, this.z);
      humanoid.group.rotation.y = this.rot;
      humanoid.setWalkPose(this.walkPhase, this.isMoving);
    }
  };

  guard.reset();
  return guard;
}

export function createSecurityCamera(camDef) {
  const [x, z] = camDef.pos;
  const baseAngleRad = ((camDef.baseAngleDeg || 0) * Math.PI) / 180;
  const halfSweepRad = (((camDef.sweepDeg || 60) * 0.5) * Math.PI) / 180;
  const angularSpeedRad = ((camDef.speedDeg || 50) * Math.PI) / 180;
  const fovDeg = typeof camDef.fovDeg === 'number' ? camDef.fovDeg : 48;
  const range = typeof camDef.range === 'number' ? camDef.range : 5.0;
  const cosHalfFov = Math.cos(((fovDeg * 0.5) * Math.PI) / 180);
  const disabledBy = camDef.disabledBy || null;

  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const postMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.6,
    metalness: 0.5
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.4,
    metalness: 0.6
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: CAMERA_VISION_COLOR,
    emissive: CAMERA_VISION_COLOR,
    emissiveIntensity: 1.3
  });

  const postGeo = new THREE.CylinderGeometry(0.06, 0.08, 1.25, 10);
  const post = new THREE.Mesh(postGeo, postMat);
  post.position.y = 0.625;
  post.castShadow = true;
  group.add(post);

  const headPivot = new THREE.Group();
  headPivot.position.y = 1.25;
  group.add(headPivot);

  const bodyGeo = new THREE.BoxGeometry(0.18, 0.14, 0.28);
  const body = new THREE.Mesh(bodyGeo, headMat);
  body.position.z = 0.08;
  body.castShadow = true;

  const lensGeo = new THREE.SphereGeometry(0.055, 10, 8);
  const lens = new THREE.Mesh(lensGeo, lensMat);
  lens.position.set(0, -0.01, 0.22);

  headPivot.add(body, lens);

  const visionCone = createVisionConeMesh(fovDeg, range, CAMERA_VISION_COLOR);
  const conePivot = new THREE.Group();
  conePivot.add(visionCone.container);
  group.add(conePivot);

  const cam = {
    x,
    z,
    rot: baseAngleRad,
    range,
    cosHalfFov,
    disabledBy,
    active: true,
    group,
    reset() {
      this.rot = baseAngleRad;
      this.active = true;
      this.syncMesh();
    },
    updateAtTick(simTick, isDisabled) {
      this.active = !isDisabled;
      if (this.active) {
        this.rot =
          baseAngleRad +
          Math.sin(simTick * FIXED_DT * angularSpeedRad) * halfSweepRad;
      }
    },
    canSeePoint(px, pz, hasLineOfSight) {
      if (!this.active) return false;
      const dx = px - this.x;
      const dz = pz - this.z;
      const dist = Math.hypot(dx, dz);

      if (dist > this.range) return false;
      if (dist < 1e-5) return true;

      const fx = Math.sin(this.rot);
      const fz = Math.cos(this.rot);
      const dot = (dx * fx + dz * fz) / dist;

      if (dot < this.cosHalfFov) return false;
      return hasLineOfSight(this.x, this.z, px, pz);
    },
    updateVisionGeometry(castRay) {
      visionCone.container.visible = this.active;
      if (this.active) {
        visionCone.updateFromRaycast(this.x, this.z, this.rot, castRay);
      }
    },
    syncMesh() {
      headPivot.rotation.y = this.rot;
      conePivot.rotation.y = this.rot;
      lensMat.emissiveIntensity = this.active ? 1.3 : 0.15;
    },
    dispose() {
      const geometries = new Set();
      const materials = new Set();
      group.traverse((child) => {
        if (child.isMesh || child.isLine) {
          if (child.geometry) geometries.add(child.geometry);
          if (child.material) materials.add(child.material);
        }
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    }
  };

  cam.reset();
  return cam;
}