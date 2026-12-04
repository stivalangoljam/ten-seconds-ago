// src/config.js
export const TICK_RATE = 60;
export const FIXED_DT = 1 / TICK_RATE;
export const MAX_TICKS_PER_FRAME = 5;

export const PLAYER_SPEED = 3.5;
export const PLAYER_RADIUS = 0.3;
export const WALL_HEIGHT = 1.5;
export const DEFAULT_RUN_SECONDS = 12;
export const DEFAULT_MAX_GHOSTS = 3;

// Set to false when ready to require clearing each level to unlock the next.
export const UNLOCK_ALL_LEVELS = false;

export const SCENE_BG_COLOR = 0x070b14;
export const FOG_COLOR = 0x070b14;
export const FOG_NEAR = 22;
export const FOG_FAR = 50;

export const FLOOR_SIZE = 40;
export const FLOOR_COLOR = 0x0f172a;
export const LEVEL_FLOOR_COLOR = 0x111c33;
export const GRID_COLOR_PRIMARY = 0x1e293b;
export const GRID_COLOR_SECONDARY = 0x141e33;

export const WALL_COLOR = 0x273549;
export const WALL_TOP_COLOR = 0x3b4c66;
export const TREASURE_COLOR = 0xfbbf24;
export const EXIT_COLOR = 0x10b981;
export const START_PAD_COLOR = 0x3b82f6;
export const LASER_COLOR = 0xff1e42;
export const LASER_CORE_COLOR = 0xff9eb0;
export const WARP_COLOR = 0xa855f7;
export const WARP_CORE_COLOR = 0xd8b4fe;

export const GUARD_COLOR = '#ef4444';
export const GUARD_VISION_COLOR = 0xef4444;
export const GUARD_DEFAULT_SPEED = 2.0;
export const GUARD_DEFAULT_FOV_DEG = 70;
export const GUARD_DEFAULT_RANGE = 4.5;
export const GUARD_DISTRACT_SECONDS = 2;
export const GUARD_DISTRACT_TICKS = GUARD_DISTRACT_SECONDS * TICK_RATE;
export const CAMERA_VISION_COLOR = 0xf59e0b;
export const VISION_RAY_SEGMENTS = 48;

export const GHOST_TRAIL_MAX_POINTS = 22;
export const GHOST_TRAIL_INTERVAL_TICKS = 2;
export const GHOST_TRAIL_TELEPORT_BREAK = 1.5;

export const TREASURE_PICKUP_RADIUS = 0.75;
export const EXIT_TRIGGER_RADIUS = 0.45;
export const BUTTON_TRIGGER_RADIUS = 0.4;
export const LASER_HIT_RADIUS = 0.3;
export const WARP_TRIGGER_RADIUS = 0.42;
export const WARP_COOLDOWN_TICKS = 45;
export const DOOR_SLIDE_SPEED = 10;
export const COLLISION_EPSILON = 1e-5;

export const CHANNEL_COLORS = {
  a: 0xff7a18,
  b: 0xec4899,
  c: 0xa855f7
};

export const AMBIENT_LIGHT_COLOR = 0x3f5273;
export const AMBIENT_LIGHT_INTENSITY = 0.75;
export const HEMI_SKY_COLOR = 0x60a5fa;
export const HEMI_GROUND_COLOR = 0x0b1120;
export const HEMI_INTENSITY = 0.35;
export const DIR_LIGHT_COLOR = 0x7dd3fc;
export const DIR_LIGHT_INTENSITY = 1.45;

export const BLOOM_STRENGTH = 0.42;
export const BLOOM_RADIUS = 0.32;
export const BLOOM_THRESHOLD = 0.72;

export const CAMERA_FOV = 40;
export const CAMERA_ANGLE_DEG = 55;
export const CAMERA_DISTANCE = 15;
export const CAMERA_LERP_SPEED = 8;

// Phone / touch tuning (lower = more zoomed in; desktop uses CAMERA_DISTANCE)
export const MOBILE_CAMERA_DISTANCE = 12.5;

export const DEFAULT_PLAYER_NAME = 'Shade';
export const MAX_NAME_LENGTH = 14;
export const STORAGE_KEY = 'ten_seconds_ago_profile';
export const PROGRESS_STORAGE_KEY = 'ten_seconds_ago_unlocked';

export const LABEL_HEIGHT_OFFSET = 1.5;

export const HOOD_SWATCHES = [
  { name: 'Crimson', hex: '#ef4444' },
  { name: 'Cyan', hex: '#06b6d4' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Violet', hex: '#a855f7' },
  { name: 'Silver', hex: '#cbd5e1' }
];