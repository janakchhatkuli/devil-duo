// config.js - shared constants and tuning values

// Logical world size (levels are designed in this coordinate space).
export const WORLD_W = 1280;
export const WORLD_H = 720;

// Physics - tuned snappy & punishing (Level Devil feel)
export const GRAVITY = 2700;     // px/s^2
export const MOVE_SPEED = 390;   // px/s
export const JUMP_VEL = 900;     // px/s
export const MAX_FALL = 1500;    // px/s

// Player size
export const PW = 28;
export const PH = 36;

// Trap / hazard timing - short fuses leave little reaction time
export const DISAPPEAR_DELAY = 0.45;
export const SPIKE_DELAY = 0.45;
export const RISE_DELAY = 1.6;
export const FLASH_TIME = 0.7;

// ===== Level Devil flat palette =====
export const COL = {
    wall: '#16161d',        // solid platform/wall body
    wallEdge: '#0e0e14',    // subtle darker edge
    frame: '#000000',       // room frame / letterbox
    spike: '#e23b3b',       // triggered hazard red
    spikeIdle: '#16161d',   // hidden hazard (blends with walls)
    exit: '#39d353',        // door green
    p1: '#ff7a18',          // player 1 orange
    p2: '#a64bff',          // player 2 purple
    box: '#caa46a',         // pushable box
};

// Virtual joystick tuning
export const JOY_RADIUS = 84;
export const JOY_DEAD = 8;
export const JOY_JUMP_THRESHOLD = 22;

// Persistence
export const SAVE_KEY = 'devilsduo_progress_v1';
