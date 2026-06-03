// levels.js - level definitions (1-12)

import { WORLD_W, WORLD_H } from './config.js';

// Helper: full-width ground from y down to the world floor.
function GROUND(y) { return { x: 0, y: y, w: WORLD_W, h: WORLD_H - y, type: 'solid' }; }

export const LEVELS = [
    // 1 - Tutorial: simple platforms, one disappearing floor before exit
    {
        name: "Tutorial",
        platforms: [
            GROUND(660),
            { x: 120, y: 560, w: 200, h: 24, type: 'solid' },
            { x: 420, y: 480, w: 200, h: 24, type: 'solid' },
            { x: 720, y: 560, w: 180, h: 24, type: 'solid' },
            { x: 980, y: 560, w: 200, h: 24, type: 'disappearing' },
        ],
        traps: [], hazards: [], zones: [], boxes: [],
        exits: { x: 1120, y: 480, w: 70, h: 80 },
        startPositions: { p1: { x: 60, y: 600 }, p2: { x: 110, y: 600 } },
    },
    // 2 - First fake wall: P2 falls through (and the floor is a deadly drop)
    {
        name: "Don't Trust Walls",
        platforms: [
            { x: 0, y: 420, w: 520, h: 24, type: 'solid' },
            { x: 520, y: 300, w: 40, h: 360, type: 'fake' },
            { x: 560, y: 420, w: 720, h: 24, type: 'solid' },
            { x: 760, y: 300, w: 160, h: 24, type: 'solid' },
        ],
        traps: [], hazards: [], zones: [], boxes: [],
        exits: { x: 1150, y: 340, w: 70, h: 80 },
        startPositions: { p1: { x: 60, y: 360 }, p2: { x: 140, y: 360 } },
    },
    // 3 - Delayed spikes corridor
    {
        name: "Tunnel of Teeth",
        platforms: [
            GROUND(660),
            { x: 0, y: 400, w: 1280, h: 24, type: 'solid' },
        ],
        traps: [
            { type: 'delayed_spike', x: 300, y: 612, w: 60, h: 48, triggerX: 160, triggerY: 560, tw: 200, th: 120 },
            { type: 'delayed_spike', x: 520, y: 612, w: 60, h: 48, triggerX: 430, triggerY: 560, tw: 200, th: 120 },
            { type: 'delayed_spike', x: 760, y: 612, w: 60, h: 48, triggerX: 660, triggerY: 560, tw: 200, th: 120 },
            { type: 'delayed_spike', x: 980, y: 612, w: 60, h: 48, triggerX: 880, triggerY: 560, tw: 220, th: 120 },
        ],
        hazards: [], zones: [], boxes: [],
        exits: { x: 1180, y: 580, w: 60, h: 80 },
        startPositions: { p1: { x: 40, y: 600 }, p2: { x: 90, y: 600 } },
    },
    // 4 - Chain collapse: run!
    {
        name: "Run For It",
        platforms: [
            { x: 0, y: 600, w: 160, h: 120, type: 'solid' },
            { x: 160, y: 600, w: 140, h: 24, type: 'chain', chainId: 'A', chainOrder: 0, chainFallTime: 0.62, chainDelayStep: 0.36 },
            { x: 300, y: 600, w: 140, h: 24, type: 'chain', chainId: 'A', chainOrder: 1, chainFallTime: 0.62, chainDelayStep: 0.36 },
            { x: 440, y: 600, w: 140, h: 24, type: 'chain', chainId: 'A', chainOrder: 2, chainFallTime: 0.62, chainDelayStep: 0.36 },
            { x: 580, y: 600, w: 140, h: 24, type: 'chain', chainId: 'A', chainOrder: 3, chainFallTime: 0.62, chainDelayStep: 0.36 },
            { x: 720, y: 600, w: 140, h: 24, type: 'chain', chainId: 'A', chainOrder: 4, chainFallTime: 0.62, chainDelayStep: 0.36 },
            { x: 860, y: 600, w: 140, h: 24, type: 'chain', chainId: 'A', chainOrder: 5, chainFallTime: 0.62, chainDelayStep: 0.36 },
            { x: 1000, y: 600, w: 280, h: 120, type: 'solid' },
        ],
        traps: [], hazards: [], zones: [], boxes: [],
        exits: { x: 1180, y: 520, w: 60, h: 80 },
        startPositions: { p1: { x: 30, y: 540 }, p2: { x: 80, y: 540 } },
    },
    // 5 - Moving platform betrayal
    {
        name: "Cold Feet",
        platforms: [
            { x: 0, y: 560, w: 300, h: 160, type: 'solid' },
            { x: 1000, y: 560, w: 280, h: 160, type: 'solid' },
            {
                x: 520, y: 520, w: 160, h: 24, type: 'moving',
                betray: true, minX: 360, maxX: 820, mvSpeed: 140, dir: 1
            },
        ],
        traps: [], hazards: [], zones: [], boxes: [],
        exits: { x: 1170, y: 480, w: 60, h: 80 },
        startPositions: { p1: { x: 40, y: 500 }, p2: { x: 120, y: 500 } },
    },
    // 6 - Linked trap
    {
        name: "Your Fault",
        platforms: [
            GROUND(660),
            { x: 140, y: 520, w: 240, h: 24, type: 'solid' },
            { x: 880, y: 520, w: 260, h: 24, type: 'solid' },
        ],
        traps: [
            { type: 'linked_trigger', x: 220, y: 500, w: 80, h: 20, linkedTo: 'L1' },
            { type: 'linked_spike', id: 'L1', x: 960, y: 472, w: 60, h: 48, dir: 'down' },
            { type: 'linked_trigger', x: 960, y: 500, w: 80, h: 20, linkedTo: 'L2' },
            { type: 'linked_spike', id: 'L2', x: 240, y: 472, w: 60, h: 48, dir: 'down' },
        ],
        hazards: [], zones: [], boxes: [],
        exits: { x: 600, y: 580, w: 80, h: 80 },
        startPositions: { p1: { x: 160, y: 460 }, p2: { x: 1080, y: 460 } },
    },
    // 7 - Rising lava
    {
        name: "The Floor is Lava",
        platforms: [
            { x: 0, y: 640, w: 200, h: 80, type: 'solid' },
            { x: 260, y: 560, w: 160, h: 24, type: 'solid' },
            { x: 480, y: 470, w: 160, h: 24, type: 'solid' },
            { x: 700, y: 380, w: 160, h: 24, type: 'solid' },
            { x: 920, y: 290, w: 160, h: 24, type: 'solid' },
            { x: 1120, y: 210, w: 160, h: 24, type: 'solid' },
        ],
        traps: [],
        hazards: [{ type: 'rising_lava', speed: 78 }],
        zones: [], boxes: [],
        exits: { x: 1180, y: 130, w: 60, h: 80 },
        startPositions: { p1: { x: 40, y: 580 }, p2: { x: 110, y: 580 } },
    },
    // 8 - Betrayal box
    {
        name: "After You",
        platforms: [
            { x: 0, y: 600, w: 620, h: 120, type: 'solid' },
            // deadly pit between 620 and 820
            { x: 820, y: 600, w: 460, h: 120, type: 'solid' },
            { x: 500, y: 430, w: 200, h: 24, type: 'solid' },
        ],
        traps: [
            { type: 'pit', x: 620, y: 660, w: 200, h: 60 },
        ],
        hazards: [], zones: [],
        boxes: [{ x: 560, y: 556 }],
        exits: { x: 1180, y: 520, w: 60, h: 80 },
        startPositions: { p1: { x: 60, y: 540 }, p2: { x: 300, y: 540 } },
    },
    // 9 - Gravity flip zone (P1 only, right half)
    {
        name: "Upside Down",
        platforms: [
            GROUND(660),
            { x: 0, y: 60, w: 1280, h: 24, type: 'solid' },
            { x: 680, y: 300, w: 200, h: 24, type: 'solid' },
            { x: 200, y: 480, w: 200, h: 24, type: 'solid' },
        ],
        traps: [], hazards: [],
        zones: [{ type: 'gravity_flip', affectsPlayer: 1, x: 640, y: 0, w: 640, h: 720 }],
        boxes: [],
        exits: { x: 1180, y: 96, w: 60, h: 80 },
        startPositions: { p1: { x: 60, y: 600 }, p2: { x: 120, y: 600 } },
    },
    // 10 - Mirror controls zone (P2)
    {
        name: "Wrong Way",
        platforms: [
            GROUND(660),
            { x: 300, y: 520, w: 680, h: 24, type: 'solid' },
        ],
        traps: [
            { type: 'pit', x: 0, y: 700, w: 300, h: 20 },
            { type: 'pit', x: 980, y: 700, w: 300, h: 20 },
        ],
        hazards: [],
        zones: [{ type: 'mirror_controls', affectsPlayer: 2, x: 300, y: 300, w: 680, h: 360 }],
        boxes: [],
        exits: { x: 600, y: 440, w: 80, h: 80 },
        startPositions: { p1: { x: 340, y: 460 }, p2: { x: 900, y: 460 } },
    },
    // 11 - Combined: disappearing + delayed spikes + linked trap
    {
        name: "Triple Threat",
        platforms: [
            { x: 0, y: 640, w: 160, h: 80, type: 'solid' },
            { x: 200, y: 560, w: 140, h: 24, type: 'disappearing' },
            { x: 380, y: 560, w: 140, h: 24, type: 'disappearing' },
            { x: 560, y: 560, w: 160, h: 24, type: 'solid' },
            { x: 780, y: 560, w: 140, h: 24, type: 'disappearing' },
            { x: 980, y: 560, w: 300, h: 160, type: 'solid' },
            { x: 560, y: 380, w: 160, h: 24, type: 'solid' },
        ],
        traps: [
            { type: 'delayed_spike', x: 980, y: 512, w: 60, h: 48, triggerX: 880, triggerY: 480, tw: 260, th: 120 },
            { type: 'linked_trigger', x: 600, y: 360, w: 80, h: 20, linkedTo: 'L1' },
            { type: 'linked_spike', id: 'L1', x: 1140, y: 512, w: 60, h: 48, dir: 'down' },
        ],
        hazards: [], zones: [], boxes: [],
        exits: { x: 1180, y: 480, w: 60, h: 80 },
        startPositions: { p1: { x: 30, y: 580 }, p2: { x: 90, y: 580 } },
    },
    // 12 - Gauntlet
    {
        name: "The Gauntlet",
        platforms: [
            // Room 1: chain collapse
            { x: 0, y: 600, w: 120, h: 120, type: 'solid' },
            { x: 120, y: 600, w: 90, h: 24, type: 'chain', chainId: 'A', chainOrder: 0 },
            { x: 210, y: 600, w: 90, h: 24, type: 'chain', chainId: 'A', chainOrder: 1 },
            { x: 300, y: 600, w: 90, h: 24, type: 'chain', chainId: 'A', chainOrder: 2 },
            { x: 390, y: 600, w: 90, h: 24, type: 'chain', chainId: 'A', chainOrder: 3 },
            { x: 480, y: 600, w: 60, h: 120, type: 'solid' },
            // Room 2: linked trap + rising lava (climb)
            { x: 540, y: 600, w: 120, h: 120, type: 'solid' },
            { x: 700, y: 500, w: 120, h: 24, type: 'solid' },
            { x: 560, y: 400, w: 120, h: 24, type: 'solid' },
            { x: 720, y: 300, w: 140, h: 24, type: 'solid' },
            // Room 3: fake floor finale
            { x: 900, y: 260, w: 180, h: 24, type: 'solid' },
            { x: 1080, y: 260, w: 120, h: 24, type: 'fake' },
            { x: 1180, y: 260, w: 100, h: 24, type: 'solid' },
        ],
        traps: [
            { type: 'linked_trigger', x: 740, y: 480, w: 70, h: 20, linkedTo: 'G1' },
            { type: 'linked_spike', id: 'G1', x: 580, y: 352, w: 60, h: 48, dir: 'down' },
        ],
        hazards: [{ type: 'rising_lava', speed: 54 }],
        zones: [], boxes: [],
        exits: { x: 1200, y: 180, w: 60, h: 80 },
        startPositions: { p1: { x: 20, y: 540 }, p2: { x: 60, y: 540 } },
    },
];
