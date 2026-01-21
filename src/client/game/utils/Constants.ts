// Game configuration constants

export const BOARD_SIZE = 8;
export const INITIAL_MOVES = 30;
export const GEM_SPACING = 1.2;
export const GEM_SIZE = 0.5;

// Scoring
export const BASE_MATCH_SCORE = 10;
export const COMBO_MULTIPLIER_INCREMENT = 0.5;

// Animation durations (ms)
export const ANIM_SWAP_DURATION = 200;
export const ANIM_SWAP_BACK_DURATION = 150;
export const ANIM_DESTROY_DURATION = 300;
export const ANIM_FALL_DURATION_PER_CELL = 80;
export const ANIM_SPAWN_DURATION = 250;
export const ANIM_SELECTION_PULSE_DURATION = 500;

// Camera settings
export const CAMERA_FOV = 50;
export const CAMERA_NEAR = 0.1;
export const CAMERA_FAR = 1000;
export const CAMERA_DISTANCE = 12;

// Lighting
export const AMBIENT_LIGHT_INTENSITY = 0.6;
export const POINT_LIGHT_INTENSITY = 1.0;

// Particle effects
export const PARTICLE_COUNT = 15;
export const PARTICLE_LIFETIME = 500;

// Colors for each gem type (hex values)
export const GEM_COLORS: Record<number, number> = {
  0: 0xff3b3b, // Red
  1: 0x3b8bff, // Blue
  2: 0x3bff5e, // Green
  3: 0xffd93b, // Yellow
  4: 0xb33bff, // Purple
  5: 0xff8f3b, // Orange
};

// Emissive colors (slightly darker for glow effect)
export const GEM_EMISSIVE_COLORS: Record<number, number> = {
  0: 0x661616, // Red
  1: 0x163866, // Blue
  2: 0x166626, // Green
  3: 0x665816, // Yellow
  4: 0x481666, // Purple
  5: 0x663a16, // Orange
};
