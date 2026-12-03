// src/world.js
import * as THREE from 'three';
import {
  BUTTON_TRIGGER_RADIUS,
  CHANNEL_COLORS,
  COLLISION_EPSILON,
  DOOR_SLIDE_SPEED,
  EXIT_COLOR,
  GRID_COLOR_PRIMARY,
  GRID_COLOR_SECONDARY,
  LASER_COLOR,
  LASER_CORE_COLOR,
  LASER_HIT_RADIUS,
  LEVEL_FLOOR_COLOR,
  PLAYER_RADIUS,
  START_PAD_COLOR,
  TREASURE_COLOR,
  WALL_COLOR,
  WALL_HEIGHT,
  WALL_TOP_COLOR,
  WARP_COLOR,
  WARP_CORE_COLOR,
  WARP_TRIGGER_RADIUS
} from './config.js';

const NON_DOOR_UPPER = new Set(['P', 'E', 'T']);

function getChannelColor(id) {
  return CHANNEL_COLORS[id] || 0xff7a18;
}

function isLowerButton(ch) {
  return ch >= 'a' && ch <= 'z';
}

function isUpperDoor(ch) {
  return ch >= 'A' && ch <= 'Z' && !NON_DOOR_UPPER.has(ch);
}

function distPointToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  let t = 0;
  if (lenSq > 0) {
    t = ((px - ax) * vx + (pz - az) * vz) / lenSq;
    t = Math.max(0, Math.min(1, t));
  }
  const cx = ax + t * vx;
  const cz = az + t * vz;
  return Math.hypot(px - cx, pz - cz);
}

function createCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function makeTiledTexture(canvas, cols, rows, isColor) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(cols, rows);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

function buildFloorMaps(cols, rows, trackTex) {
  const size = 256;

  // Color map: beveled dark vault tile with subtle grain & corner bolts
  const colorCanvas = createCanvas(size);
  const cCtx = colorCanvas.getContext('2d');
  cCtx.fillStyle = '#1b2c4d';
  cCtx.fillRect(0, 0, size, size);

  // Subtle brushed metal streaks
  for (let y = 0; y < size; y += 4) {
    cCtx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.03)';
    cCtx.fillRect(0, y, size, 2);
  }

  // Outer grout seam & inner bevel
  cCtx.strokeStyle = '#101b34';
  cCtx.lineWidth = 10;
  cCtx.strokeRect(0, 0, size, size);

  cCtx.strokeStyle = 'rgba(125, 211, 252, 0.08)';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(8, 8, size - 16, size - 16);

  // Inner plate border
  cCtx.strokeStyle = 'rgba(20, 32, 58, 0.75)';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(24, 24, size - 48, size - 48);

  // Corner bolts
  cCtx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  for (const [bx, by] of [[18, 18], [size - 18, 18], [18, size - 18], [size - 18, size - 18]]) {
    cCtx.beginPath();
    cCtx.arc(bx, by, 3, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Roughness map: glossy centers, matte seams
  const roughCanvas = createCanvas(size);
  const rCtx = roughCanvas.getContext('2d');
  rCtx.fillStyle = '#969696';
  rCtx.fillRect(0, 0, size, size);
  rCtx.strokeStyle = '#f0f0f0';
  rCtx.lineWidth = 12;
  rCtx.strokeRect(0, 0, size, size);
  rCtx.strokeStyle = '#c8c8c8';
  rCtx.lineWidth = 3;
  rCtx.strokeRect(24, 24, size - 48, size - 48);

  // Bump map: recessed seams & subtle plate lines
  const bumpCanvas = createCanvas(size);
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#b4b4b4';
  bCtx.fillRect(0, 0, size, size);
  bCtx.strokeStyle = '#303030';
  bCtx.lineWidth = 10;
  bCtx.strokeRect(0, 0, size, size);
  bCtx.strokeStyle = '#707070';
  bCtx.lineWidth = 2;
  bCtx.strokeRect(24, 24, size - 48, size - 48);

  return {
    map: trackTex(makeTiledTexture(colorCanvas, cols, rows, true)),
    roughnessMap: trackTex(makeTiledTexture(roughCanvas, cols, rows, false)),
    bumpMap: trackTex(makeTiledTexture(bumpCanvas, cols, rows, false))
  };
}

function buildWallMaps(trackTex) {
  const size = 256;

  // Wall side texture
  const sideCanvas = createCanvas(size);
  const sCtx = sideCanvas.getContext('2d');
  sCtx.fillStyle = '#3a5278';
  sCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    sCtx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
    sCtx.fillRect(0, y, size, 1.5);
  }

  // Horizontal & vertical steel armor seams
  sCtx.strokeStyle = '#22314d';
  sCtx.lineWidth = 6;
  sCtx.strokeRect(3, 3, size - 6, size - 6);
  sCtx.beginPath();
  sCtx.moveTo(0, size * 0.5);
  sCtx.lineTo(size, size * 0.5);
  sCtx.moveTo(size * 0.5, 0);
  sCtx.lineTo(size * 0.5, size);
  sCtx.stroke();

  sCtx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  sCtx.lineWidth = 2;
  sCtx.strokeRect(10, 10, size - 20, size - 20);

  // Wall rivets
  sCtx.fillStyle = 'rgba(203, 213, 225, 0.25)';
  for (const [rx, ry] of [
    [18, 18], [size - 18, 18], [18, size - 18], [size - 18, size - 18],
    [size * 0.5 - 12, 18], [size * 0.5 + 12, 18],
    [size * 0.5 - 12, size - 18], [size * 0.5 + 12, size - 18]
  ]) {
    sCtx.beginPath();
    sCtx.arc(rx, ry, 3, 0, Math.PI * 2);
    sCtx.fill();
  }

  // Wall bump map
  const bumpCanvas = createCanvas(size);
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#b0b0b0';
  bCtx.fillRect(0, 0, size, size);
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 6;
  bCtx.strokeRect(3, 3, size - 6, size - 6);
  bCtx.beginPath();
  bCtx.moveTo(0, size * 0.5);
  bCtx.lineTo(size, size * 0.5);
  bCtx.moveTo(size * 0.5, 0);
  bCtx.lineTo(size * 0.5, size);
  bCtx.stroke();

  // Top cap texture
  const capCanvas = createCanvas(size);
  const cCtx = capCanvas.getContext('2d');
  cCtx.fillStyle = '#5a739b';
  cCtx.fillRect(0, 0, size, size);
  cCtx.strokeStyle = '#2f4263';
  cCtx.lineWidth = 10;
  cCtx.strokeRect(5, 5, size - 10, size - 10);
  cCtx.fillStyle = '#425a82';
  cCtx.fillRect(28, 28, size - 56, size - 56);
  cCtx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(28, 28, size - 56, size - 56);

  const sideMap = trackTex(makeTiledTexture(sideCanvas, 1, 1, true));
  const bumpMap = trackTex(makeTiledTexture(bumpCanvas, 1, 1, false));
  const capMap = trackTex(makeTiledTexture(capCanvas, 1, 1, true));

  return { sideMap, bumpMap, capMap };
}

function buildDoorHazardTexture(trackTex) {
  const size = 256;
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0c1322';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#ffffff';
  const stripeW = 32;
  for (let i = -size; i < size * 2; i += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + stripeW, 0);
    ctx.lineTo(i + stripeW - size, size);
    ctx.lineTo(i - size, size);
    ctx.closePath();
    ctx.fill();
  }

  // Metal frame border so edges stay crisp
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 16;
  ctx.strokeRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function buildExitPadTexture(trackTex) {
  const size = 256;
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
  ctx.beginPath();
  ctx.arc(cx, cy, 104, 0, Math.PI * 2);
  ctx.fill();

  // Concentric chevrons pointing inward
  ctx.strokeStyle = '#a7f3d0';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const offset of [-28, 8]) {
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy + offset + 22);
    ctx.lineTo(cx, cy + offset - 14);
    ctx.lineTo(cx + 38, cy + offset + 22);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function buildWarpPadTexture(trackTex) {
  const size = 256;
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 118);
  grad.addColorStop(0, 'rgba(216, 180, 254, 0.85)');
  grad.addColorStop(0.55, 'rgba(168, 85, 247, 0.45)');
  grad.addColorStop(1, 'rgba(168, 85, 247, 0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#e9d5ff';
  ctx.lineWidth = 8;
  ctx.setLineDash([28, 16]);
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([18, 14]);
  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 58, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

export function createWorld(scene, levelData) {
  const group = new THREE.Group();
  scene.add(group);

  const rows = levelData.map.length;
  const cols = levelData.map.reduce((max, row) => Math.max(max, row.length), 0);
  const centerX = cols / 2;
  const centerZ = rows / 2;

  const grid = Array.from({ length: rows }, (_, r) => {
    const rowStr = levelData.map[r] || '';
    return Array.from({ length: cols }, (_, c) => rowStr[c] || '#');
  });

  let startPos = { x: 1.5, z: 1.5 };
  let treasurePos = null;
  let exitPos = null;

  const buttons = [];
  const doors = [];
  const lasers = [];
  const teleporters = [];
  const warpVisualRings = [];
  const warpPadDiscs = [];
  const doorOpenState = {};

  const geometries = [];
  const materials = [];
  const textures = [];

  function trackGeo(geo) {
    geometries.push(geo);
    return geo;
  }

  function trackMat(mat) {
    materials.push(mat);
    return mat;
  }

  function trackTex(tex) {
    textures.push(tex);
    return tex;
  }

  const floorMaps = buildFloorMaps(cols, rows, trackTex);
  const wallMaps = buildWallMaps(trackTex);
  const doorHazardTex = buildDoorHazardTexture(trackTex);
  const exitPadTex = buildExitPadTexture(trackTex);
  const warpPadTex = buildWarpPadTexture(trackTex);

  // Room floor
  const floorGeo = trackGeo(new THREE.PlaneGeometry(cols, rows));
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: floorMaps.map,
      roughnessMap: floorMaps.roughnessMap,
      bumpMap: floorMaps.bumpMap,
      bumpScale: 0.025,
      roughness: 0.85,
      metalness: 0.2
    })
  );
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(centerX, 0, centerZ);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Faint cell grid overlay on floor
  const gridPoints = [];
  for (let c = 0; c <= cols; c += 1) {
    gridPoints.push(new THREE.Vector3(c, 0.003, 0));
    gridPoints.push(new THREE.Vector3(c, 0.003, rows));
  }
  for (let r = 0; r <= rows; r += 1) {
    gridPoints.push(new THREE.Vector3(0, 0.003, r));
    gridPoints.push(new THREE.Vector3(cols, 0.003, r));
  }
  const gridGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(gridPoints));
  const gridMat = trackMat(
    new THREE.LineBasicMaterial({
      color: GRID_COLOR_PRIMARY,
      transparent: true,
      opacity: 0.35
    })
  );
  const gridLines = new THREE.LineSegments(gridGeo, gridMat);
  group.add(gridLines);

  // Subtle dark border trim under outer floor
  const baseGeo = trackGeo(new THREE.BoxGeometry(cols + 0.4, 0.2, rows + 0.4));
  const baseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: GRID_COLOR_SECONDARY,
      roughness: 0.95
    })
  );
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.set(centerX, -0.105, centerZ);
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // Shared wall geometry and textured materials
  const wallGeo = trackGeo(new THREE.BoxGeometry(1, WALL_HEIGHT, 1));
  const wallCapGeo = trackGeo(new THREE.BoxGeometry(1.01, 0.08, 1.01));
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: wallMaps.sideMap,
      bumpMap: wallMaps.bumpMap,
      bumpScale: 0.03,
      roughness: 0.72,
      metalness: 0.28
    })
  );
  const wallCapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: wallMaps.capMap,
      roughness: 0.58,
      metalness: 0.32
    })
  );

  // Shared button and frame geometries/materials
  const btnBaseGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.4, 0.04, 24));
  const btnPadGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 24));
  const btnBaseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.7,
      metalness: 0.3
    })
  );
  const frameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.6,
      metalness: 0.5
    })
  );

  // Pad geometries
  const padGeo = trackGeo(new THREE.RingGeometry(0.24, 0.38, 24));
  const startMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: START_PAD_COLOR,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65
    })
  );

  let treasureMesh = null;
  let treasureRingMesh = null;
  let exitRingMesh = null;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const ch = grid[r][c];
      const cellX = c + 0.5;
      const cellZ = r + 0.5;

      if (ch === '#') {
        const wall = new THREE.Mesh(wallGeo, wallMat);
        wall.position.set(cellX, WALL_HEIGHT / 2, cellZ);
        wall.castShadow = true;
        wall.receiveShadow = true;
        group.add(wall);

        const cap = new THREE.Mesh(wallCapGeo, wallCapMat);
        cap.position.set(cellX, WALL_HEIGHT - 0.03, cellZ);
        cap.receiveShadow = true;
        group.add(cap);
      } else if (ch === 'P') {
        startPos = { x: cellX, z: cellZ };
        const startPad = new THREE.Mesh(padGeo, startMat);
        startPad.rotation.x = -Math.PI / 2;
        startPad.position.set(cellX, 0.01, cellZ);
        group.add(startPad);
      } else if (ch === 'T') {
        treasurePos = { x: cellX, z: cellZ };

        const pedestalGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 20));
        const pedestalMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            roughness: 0.6,
            metalness: 0.3
          })
        );
        const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
        pedestal.position.set(cellX, 0.04, cellZ);
        pedestal.receiveShadow = true;
        group.add(pedestal);

        const treasureRingGeo = trackGeo(new THREE.RingGeometry(0.36, 0.46, 24));
        const treasureRingMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: TREASURE_COLOR,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.75
          })
        );
        treasureRingMesh = new THREE.Mesh(treasureRingGeo, treasureRingMat);
        treasureRingMesh.rotation.x = -Math.PI / 2;
        treasureRingMesh.position.set(cellX, 0.012, cellZ);
        group.add(treasureRingMesh);

        const gemGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 0));
        const gemMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: TREASURE_COLOR,
            emissive: 0xf59e0b,
            emissiveIntensity: 1.25,
            roughness: 0.25,
            metalness: 0.65
          })
        );
        treasureMesh = new THREE.Mesh(gemGeo, gemMat);
        treasureMesh.position.set(cellX, 0.5, cellZ);
        treasureMesh.castShadow = true;
        group.add(treasureMesh);
      } else if (ch === 'E') {
        exitPos = { x: cellX, z: cellZ };

        const exitDiscGeo = trackGeo(new THREE.PlaneGeometry(0.9, 0.9));
        const exitDiscMat = trackMat(
          new THREE.MeshBasicMaterial({
            map: exitPadTex,
            transparent: true,
            depthWrite: false
          })
        );
        const exitDisc = new THREE.Mesh(exitDiscGeo, exitDiscMat);
        exitDisc.rotation.x = -Math.PI / 2;
        exitDisc.position.set(cellX, 0.012, cellZ);
        group.add(exitDisc);

        const exitBeaconGeo = trackGeo(
          new THREE.CylinderGeometry(0.34, 0.38, 1.0, 24, 1, true)
        );
        const exitBeaconMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x34d399,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.22,
            depthWrite: false
          })
        );
        const exitBeacon = new THREE.Mesh(exitBeaconGeo, exitBeaconMat);
        exitBeacon.position.set(cellX, 0.5, cellZ);
        group.add(exitBeacon);

        const exitRingMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x6ee7b7,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.9
          })
        );
        exitRingMesh = new THREE.Mesh(padGeo, exitRingMat);
        exitRingMesh.rotation.x = -Math.PI / 2;
        exitRingMesh.position.set(cellX, 0.08, cellZ);
        group.add(exitRingMesh);
      } else if (isLowerButton(ch)) {
        const channelColor = getChannelColor(ch);

        const base = new THREE.Mesh(btnBaseGeo, btnBaseMat);
        base.position.set(cellX, 0.02, cellZ);
        base.receiveShadow = true;
        group.add(base);

        const padMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: channelColor,
            emissive: channelColor,
            emissiveIntensity: 0.35,
            roughness: 0.35,
            metalness: 0.2
          })
        );
        const padMesh = new THREE.Mesh(btnPadGeo, padMat);
        padMesh.position.set(cellX, 0.055, cellZ);
        padMesh.receiveShadow = true;
        group.add(padMesh);

        const glowRingGeo = trackGeo(new THREE.RingGeometry(0.32, 0.44, 24));
        const glowRingMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: channelColor,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.25
          })
        );
        const glowRing = new THREE.Mesh(glowRingGeo, glowRingMat);
        glowRing.rotation.x = -Math.PI / 2;
        glowRing.position.set(cellX, 0.012, cellZ);
        group.add(glowRing);

        buttons.push({
          id: ch,
          x: cellX,
          z: cellZ,
          isPressed: false,
          padMesh,
          padMat,
          glowRingMat
        });
      } else if (isUpperDoor(ch)) {
        const id = ch.toLowerCase();
        doorOpenState[id] = false;
        const channelColor = getChannelColor(id);

        const wallUp = r > 0 && grid[r - 1][c] === '#';
        const wallDown = r < rows - 1 && grid[r + 1][c] === '#';
        const verticalWall = wallUp || wallDown;

        // Threshold strip on floor
        const stripGeo = trackGeo(
          verticalWall
            ? new THREE.PlaneGeometry(0.34, 0.96)
            : new THREE.PlaneGeometry(0.96, 0.34)
        );
        const stripMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: channelColor,
            transparent: true,
            opacity: 0.45
          })
        );
        const strip = new THREE.Mesh(stripGeo, stripMat);
        strip.rotation.x = -Math.PI / 2;
        strip.position.set(cellX, 0.009, cellZ);
        group.add(strip);

        // Dark metal door frame posts
        const postGeo = trackGeo(
          verticalWall
            ? new THREE.BoxGeometry(0.36, WALL_HEIGHT, 0.06)
            : new THREE.BoxGeometry(0.06, WALL_HEIGHT, 0.36)
        );
        const postA = new THREE.Mesh(postGeo, frameMat);
        const postB = new THREE.Mesh(postGeo, frameMat);
        if (verticalWall) {
          postA.position.set(cellX, WALL_HEIGHT / 2, cellZ - 0.47);
          postB.position.set(cellX, WALL_HEIGHT / 2, cellZ + 0.47);
        } else {
          postA.position.set(cellX - 0.47, WALL_HEIGHT / 2, cellZ);
          postB.position.set(cellX + 0.47, WALL_HEIGHT / 2, cellZ);
        }
        group.add(postA, postB);

        // Hazard-striped glowing split sliding door leaves
        const leafGeo = trackGeo(
          verticalWall
            ? new THREE.BoxGeometry(0.24, WALL_HEIGHT - 0.06, 0.46)
            : new THREE.BoxGeometry(0.46, WALL_HEIGHT - 0.06, 0.24)
        );
        const leafMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: channelColor,
            map: doorHazardTex,
            emissive: channelColor,
            emissiveMap: doorHazardTex,
            emissiveIntensity: 0.9,
            roughness: 0.4,
            metalness: 0.35
          })
        );

        const leafA = new THREE.Mesh(leafGeo, leafMat);
        const leafB = new THREE.Mesh(leafGeo, leafMat);
        leafA.castShadow = true;
        leafA.receiveShadow = true;
        leafB.castShadow = true;
        leafB.receiveShadow = true;

        group.add(leafA, leafB);

        const door = {
          id,
          cellX,
          cellZ,
          verticalWall,
          leafA,
          leafB,
          openAmount: 0
        };
        positionDoorLeaves(door);
        doors.push(door);
      }
    }
  }

  // Build lasers
  const emitterPostGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 1.0, 12));
  const emitterCapGeo = trackGeo(new THREE.SphereGeometry(0.075, 10, 8));

  for (const laserDef of levelData.lasers || []) {
    const [fromX, fromZ] = laserDef.from;
    const [toX, toZ] = laserDef.to;
    const disabledBy = laserDef.disabledBy || null;
    const cycleTicks = laserDef.cycleTicks || 0;
    const onTicks = laserDef.onTicks || 0;
    const phaseTicks = laserDef.phaseTicks || 0;

    if (disabledBy && !(disabledBy in doorOpenState)) {
      doorOpenState[disabledBy] = false;
    }

    const dx = toX - fromX;
    const dz = toZ - fromZ;
    const length = Math.hypot(dx, dz);
    const midX = (fromX + toX) / 2;
    const midZ = (fromZ + toZ) / 2;
    const angleY = Math.atan2(dx, dz);

    const emitterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: LASER_COLOR,
        emissive: LASER_COLOR,
        emissiveIntensity: 1.2,
        roughness: 0.3
      })
    );

    const postA = new THREE.Mesh(emitterPostGeo, frameMat);
    postA.position.set(fromX, 0.5, fromZ);
    const capA = new THREE.Mesh(emitterCapGeo, emitterMat);
    capA.position.set(fromX, 1.0, fromZ);

    const postB = new THREE.Mesh(emitterPostGeo, frameMat);
    postB.position.set(toX, 0.5, toZ);
    const capB = new THREE.Mesh(emitterCapGeo, emitterMat);
    capB.position.set(toX, 1.0, toZ);

    group.add(postA, capA, postB, capB);

    const beamGroup = new THREE.Group();
    beamGroup.position.set(midX, 0, midZ);
    beamGroup.rotation.y = angleY;
    group.add(beamGroup);

    const coreGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, length, 8));
    coreGeo.rotateX(Math.PI / 2);
    const coreMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: LASER_CORE_COLOR
      })
    );

    const glowGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, length, 10));
    glowGeo.rotateX(Math.PI / 2);
    const glowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: LASER_COLOR,
        transparent: true,
        opacity: 0.55,
        depthWrite: false
      })
    );

    for (const beamY of [0.42, 0.78]) {
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      coreMesh.position.y = beamY;
      const glowMesh = new THREE.Mesh(glowGeo, glowMat);
      glowMesh.position.y = beamY;
      beamGroup.add(coreMesh, glowMesh);
    }

    const floorStripGeo = trackGeo(new THREE.PlaneGeometry(0.18, length));
    floorStripGeo.rotateX(-Math.PI / 2);
    const floorStripMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: LASER_COLOR,
        transparent: true,
        opacity: 0.3,
        depthWrite: false
      })
    );
    const floorStrip = new THREE.Mesh(floorStripGeo, floorStripMat);
    floorStrip.position.y = 0.013;
    beamGroup.add(floorStrip);

    lasers.push({
      fromX,
      fromZ,
      toX,
      toZ,
      disabledBy,
      cycleTicks,
      onTicks,
      phaseTicks,
      active: true,
      warning: false,
      beamGroup,
      emitterMat,
      glowMat,
      floorStripMat
    });
  }

  // Build paired warp pads (teleporters) with textured rune decals
  const warpDiscGeo = trackGeo(new THREE.PlaneGeometry(0.92, 0.92));
  const warpOuterRingGeo = trackGeo(new THREE.RingGeometry(0.32, 0.42, 24));
  const warpFloatRingGeo = trackGeo(new THREE.TorusGeometry(0.28, 0.03, 10, 24));

  for (const tp of levelData.teleporters || []) {
    const [ax, az] = tp.a;
    const [bx, bz] = tp.b;

    for (const [px, pz] of [[ax, az], [bx, bz]]) {
      const discMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: warpPadTex,
          transparent: true,
          depthWrite: false
        })
      );
      const disc = new THREE.Mesh(warpDiscGeo, discMat);
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(px, 0.012, pz);
      group.add(disc);
      warpPadDiscs.push(disc);

      const outerMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: WARP_CORE_COLOR,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9
        })
      );
      const outer = new THREE.Mesh(warpOuterRingGeo, outerMat);
      outer.rotation.x = -Math.PI / 2;
      outer.position.set(px, 0.016, pz);
      group.add(outer);

      const floatMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: WARP_CORE_COLOR,
          emissive: WARP_COLOR,
          emissiveIntensity: 1.35,
          roughness: 0.2
        })
      );
      const floatRing = new THREE.Mesh(warpFloatRingGeo, floatMat);
      floatRing.rotation.x = Math.PI / 2;
      floatRing.position.set(px, 0.22, pz);
      group.add(floatRing);
      warpVisualRings.push(floatRing);
    }

    teleporters.push({ ax, az, bx, bz });
  }

  function positionDoorLeaves(door) {
    const offset = 0.23 + door.openAmount * 0.46;
    const y = (WALL_HEIGHT - 0.06) / 2;
    if (door.verticalWall) {
      door.leafA.position.set(door.cellX, y, door.cellZ - offset);
      door.leafB.position.set(door.cellX, y, door.cellZ + offset);
    } else {
      door.leafA.position.set(door.cellX - offset, y, door.cellZ);
      door.leafB.position.set(door.cellX + offset, y, door.cellZ);
    }
  }

  function isSolidCell(col, row) {
    if (row < 0 || row >= rows || col < 0 || col >= cols) {
      return true;
    }
    const ch = grid[row][col];
    if (ch === '#') {
      return true;
    }
    if (isUpperDoor(ch)) {
      const id = ch.toLowerCase();
      return !doorOpenState[id];
    }
    return false;
  }

  function isChannelActive(id) {
    return Boolean(doorOpenState[id]);
  }

  function hasLineOfSight(x0, z0, x1, z1) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const totalDist = Math.hypot(dx, dz);
    if (totalDist < 1e-6) return true;

    let col = Math.floor(x0);
    let row = Math.floor(z0);
    const endCol = Math.floor(x1);
    const endRow = Math.floor(z1);

    const stepCol = dx > 0 ? 1 : dx < 0 ? -1 : 0;
    const stepRow = dz > 0 ? 1 : dz < 0 ? -1 : 0;

    const tDeltaX = stepCol !== 0 ? Math.abs(1 / dx) : Infinity;
    const tDeltaZ = stepRow !== 0 ? Math.abs(1 / dz) : Infinity;

    let tMaxX =
      stepCol > 0
        ? (col + 1 - x0) * tDeltaX
        : stepCol < 0
        ? (x0 - col) * tDeltaX
        : Infinity;
    let tMaxZ =
      stepRow > 0
        ? (row + 1 - z0) * tDeltaZ
        : stepRow < 0
        ? (z0 - row) * tDeltaZ
        : Infinity;

    const maxSteps = 128;
    for (let i = 0; i < maxSteps; i += 1) {
      if (col === endCol && row === endRow) {
        return true;
      }
      if (tMaxX < tMaxZ) {
        if (tMaxX > 1) return true;
        col += stepCol;
        tMaxX += tDeltaX;
      } else {
        if (tMaxZ > 1) return true;
        row += stepRow;
        tMaxZ += tDeltaZ;
      }
      if (isSolidCell(col, row)) {
        return false;
      }
    }
    return true;
  }

  function castRay(originX, originZ, angleRad, maxRange) {
    const dirX = Math.sin(angleRad);
    const dirZ = Math.cos(angleRad);

    let col = Math.floor(originX);
    let row = Math.floor(originZ);

    if (isSolidCell(col, row)) {
      return 0;
    }

    const stepCol = dirX > 0 ? 1 : dirX < 0 ? -1 : 0;
    const stepRow = dirZ > 0 ? 1 : dirZ < 0 ? -1 : 0;

    const tDeltaX = stepCol !== 0 ? Math.abs(1 / dirX) : Infinity;
    const tDeltaZ = stepRow !== 0 ? Math.abs(1 / dirZ) : Infinity;

    let tMaxX =
      stepCol > 0
        ? (col + 1 - originX) * tDeltaX
        : stepCol < 0
        ? (originX - col) * tDeltaX
        : Infinity;
    let tMaxZ =
      stepRow > 0
        ? (row + 1 - originZ) * tDeltaZ
        : stepRow < 0
        ? (originZ - row) * tDeltaZ
        : Infinity;

    let dist = 0;
    const maxSteps = 64;
    for (let i = 0; i < maxSteps; i += 1) {
      if (tMaxX < tMaxZ) {
        dist = tMaxX;
        if (dist >= maxRange) return maxRange;
        col += stepCol;
        tMaxX += tDeltaX;
      } else {
        dist = tMaxZ;
        if (dist >= maxRange) return maxRange;
        row += stepRow;
        tMaxZ += tDeltaZ;
      }
      if (isSolidCell(col, row)) {
        return dist;
      }
    }
    return maxRange;
  }

  function resolvePlayerMovement(player, dx, dz) {
    const r = PLAYER_RADIUS;

    if (dx !== 0) {
      const prevX = player.x;
      player.x += dx;

      const minRow = Math.floor(player.z - r + COLLISION_EPSILON);
      const maxRow = Math.floor(player.z + r - COLLISION_EPSILON);
      const minCol = Math.floor(player.x - r + COLLISION_EPSILON);
      const maxCol = Math.floor(player.x + r - COLLISION_EPSILON);

      for (let row = minRow; row <= maxRow; row += 1) {
        for (let col = minCol; col <= maxCol; col += 1) {
          if (!isSolidCell(col, row)) continue;
          if (dx > 0 && prevX + r <= col + COLLISION_EPSILON) {
            player.x = Math.min(player.x, col - r);
          } else if (dx < 0 && prevX - r >= col + 1 - COLLISION_EPSILON) {
            player.x = Math.max(player.x, col + 1 + r);
          }
        }
      }
    }

    if (dz !== 0) {
      const prevZ = player.z;
      player.z += dz;

      const minCol = Math.floor(player.x - r + COLLISION_EPSILON);
      const maxCol = Math.floor(player.x + r - COLLISION_EPSILON);
      const minRow = Math.floor(player.z - r + COLLISION_EPSILON);
      const maxRow = Math.floor(player.z + r - COLLISION_EPSILON);

      for (let row = minRow; row <= maxRow; row += 1) {
        for (let col = minCol; col <= maxCol; col += 1) {
          if (!isSolidCell(col, row)) continue;
          if (dz > 0 && prevZ + r <= row + COLLISION_EPSILON) {
            player.z = Math.min(player.z, row - r);
          } else if (dz < 0 && prevZ - r >= row + 1 - COLLISION_EPSILON) {
            player.z = Math.max(player.z, row + 1 + r);
          }
        }
      }
    }
  }

  function updateButtonsAndDoors(player, ghosts, simTick = 0) {
    for (const key of Object.keys(doorOpenState)) {
      doorOpenState[key] = false;
    }

    let buttonPressedNow = false;

    for (const btn of buttons) {
      const wasPressed = btn.isPressed;
      let pressed =
        Math.hypot(player.x - btn.x, player.z - btn.z) <= BUTTON_TRIGGER_RADIUS;

      if (!pressed) {
        for (let i = 0; i < ghosts.length; i += 1) {
          const g = ghosts[i];
          if (Math.hypot(g.x - btn.x, g.z - btn.z) <= BUTTON_TRIGGER_RADIUS) {
            pressed = true;
            break;
          }
        }
      }

      btn.isPressed = pressed;
      if (pressed) {
        doorOpenState[btn.id] = true;
        if (!wasPressed) {
          buttonPressedNow = true;
        }
      }
    }

    let laserDisabledNow = false;
    for (const laser of lasers) {
      const wasActive = laser.active;
      let nowActive = true;
      let nowWarning = false;

      if (laser.disabledBy && doorOpenState[laser.disabledBy]) {
        nowActive = false;
      } else if (laser.cycleTicks > 0) {
        const cyclePos = (simTick + laser.phaseTicks) % laser.cycleTicks;
        nowActive = cyclePos < laser.onTicks;
        nowWarning = !nowActive && cyclePos >= laser.cycleTicks - 24;
      }

      laser.active = nowActive;
      laser.warning = nowWarning;
      if (wasActive && !nowActive && laser.disabledBy && doorOpenState[laser.disabledBy]) {
        laserDisabledNow = true;
      }
    }

    return {
      buttonPressedNow,
      laserDisabledNow
    };
  }

  function checkPlayerHitByLaser(player) {
    for (const laser of lasers) {
      if (!laser.active) continue;
      const dist = distPointToSegment(
        player.x,
        player.z,
        laser.fromX,
        laser.fromZ,
        laser.toX,
        laser.toZ
      );
      if (dist <= LASER_HIT_RADIUS) {
        return true;
      }
    }
    return false;
  }

  function checkTeleporter(player) {
    for (const tp of teleporters) {
      if (Math.hypot(player.x - tp.ax, player.z - tp.az) <= WARP_TRIGGER_RADIUS) {
        return { x: tp.bx, z: tp.bz };
      }
      if (Math.hypot(player.x - tp.bx, player.z - tp.bz) <= WARP_TRIGGER_RADIUS) {
        return { x: tp.ax, z: tp.az };
      }
    }
    return null;
  }

  function resetDynamicState() {
    for (const key of Object.keys(doorOpenState)) {
      doorOpenState[key] = false;
    }
    for (const btn of buttons) {
      btn.isPressed = false;
      btn.padMesh.position.y = 0.055;
      btn.padMat.emissiveIntensity = 0.35;
      btn.glowRingMat.opacity = 0.25;
    }
    for (const door of doors) {
      door.openAmount = 0;
      positionDoorLeaves(door);
    }
    for (const laser of lasers) {
      const startActive =
        laser.cycleTicks > 0
          ? (laser.phaseTicks % laser.cycleTicks) < laser.onTicks
          : true;
      laser.active = startActive;
      laser.warning = false;
      laser.beamGroup.visible = startActive;
      laser.emitterMat.emissiveIntensity = startActive ? 1.2 : 0.2;
    }
  }

  function setTreasureCollected(collected) {
    if (treasureMesh) {
      treasureMesh.visible = !collected;
    }
    if (treasureRingMesh) {
      treasureRingMesh.visible = !collected;
    }
  }

  function updateVisuals(elapsedSec, frameDt = 0) {
    if (treasureMesh && treasureMesh.visible) {
      treasureMesh.rotation.y = elapsedSec * 2.2;
      treasureMesh.position.y = 0.5 + Math.sin(elapsedSec * 3) * 0.08;
    }
    if (exitRingMesh) {
      const pulse = 1 + Math.sin(elapsedSec * 3.5) * 0.07;
      exitRingMesh.scale.set(pulse, pulse, 1);
    }

    for (let i = 0; i < warpVisualRings.length; i += 1) {
      const ring = warpVisualRings[i];
      ring.position.y = 0.22 + Math.sin(elapsedSec * 4 + i) * 0.07;
      const s = 0.92 + Math.sin(elapsedSec * 5 + i) * 0.1;
      ring.scale.set(s, s, 1);
    }

    for (let i = 0; i < warpPadDiscs.length; i += 1) {
      warpPadDiscs[i].rotation.z = elapsedSec * (i % 2 === 0 ? 1.4 : -1.4);
    }

    for (const btn of buttons) {
      btn.padMesh.position.y = btn.isPressed ? 0.025 : 0.055;
      btn.padMat.emissiveIntensity = btn.isPressed ? 1.85 : 0.35;
      btn.glowRingMat.opacity = btn.isPressed ? 0.95 : 0.25;
    }

    const slideAlpha = 1 - Math.exp(-DOOR_SLIDE_SPEED * frameDt);
    for (const door of doors) {
      const target = doorOpenState[door.id] ? 1 : 0;
      door.openAmount += (target - door.openAmount) * slideAlpha;
      positionDoorLeaves(door);
    }

    const laserPulse = 0.45 + Math.sin(elapsedSec * 12) * 0.12;
    const warnPulse = 0.7 + Math.sin(elapsedSec * 28) * 0.7;
    for (const laser of lasers) {
      laser.beamGroup.visible = laser.active;
      if (laser.active) {
        laser.glowMat.opacity = laserPulse;
        laser.floorStripMat.opacity = laserPulse * 0.65;
        laser.emitterMat.color.setHex(LASER_COLOR);
        laser.emitterMat.emissive.setHex(LASER_COLOR);
        laser.emitterMat.emissiveIntensity = 1.2;
      } else if (laser.warning) {
        laser.emitterMat.color.setHex(0xfbbf24);
        laser.emitterMat.emissive.setHex(0xfbbf24);
        laser.emitterMat.emissiveIntensity = Math.max(0.2, warnPulse);
      } else {
        laser.emitterMat.color.setHex(LASER_COLOR);
        laser.emitterMat.emissive.setHex(LASER_COLOR);
        laser.emitterMat.emissiveIntensity = 0.15;
      }
    }
  }

  function dispose() {
    scene.remove(group);
    for (const geo of geometries) {
      geo.dispose();
    }
    for (const mat of materials) {
      mat.dispose();
    }
    for (const tex of textures) {
      tex.dispose();
    }
  }

  return {
    cols,
    rows,
    startPos,
    treasurePos,
    exitPos,
    centerX,
    centerZ,
    isSolidCell,
    isChannelActive,
    hasLineOfSight,
    castRay,
    resolvePlayerMovement,
    updateButtonsAndDoors,
    checkPlayerHitByLaser,
    checkTeleporter,
    resetDynamicState,
    setTreasureCollected,
    updateVisuals,
    dispose
  };
}