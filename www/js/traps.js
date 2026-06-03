// traps.js - trap activation logic and death detection

import { SPIKE_DELAY, FLASH_TIME, WORLD_H } from './config.js';
import { G, rectsOverlap } from './state.js';

export function updateTraps(dt) {
    for (const t of G.level.traps) {
        if (t.flash > 0) t.flash -= dt;

        if (t.type === 'delayed_spike') {
            if (!t.triggered) {
                const zone = { x: t.triggerX, y: t.triggerY, w: t.tw, h: t.th };
                if (G.players.some(p => !p.dead && rectsOverlap(p, zone))) {
                    t.triggered = true; t.timer = SPIKE_DELAY;
                }
            } else if (!t.active) {
                t.timer -= dt;
                if (t.timer <= 0) { t.active = true; t.flash = 0.3; }
            }
        }

        if (t.type === 'linked_trigger') {
            if (!t.triggered) {
                const zone = { x: t.x, y: t.y, w: t.w, h: t.h };
                if (G.players.some(p => !p.dead && rectsOverlap(p, zone))) {
                    t.triggered = true;
                    const sp = G.level.traps.find(s => s.id === t.linkedTo);
                    if (sp) { sp.active = true; sp.flash = 0.4; }
                }
            }
        }
    }
}

export function checkPlayerDeath(p) {
    // fell out of the world
    if (p.y > WORLD_H + 60 || p.y < -120) return true;

    for (const t of G.level.traps) {
        if (t.type === 'delayed_spike' && t.active &&
            rectsOverlap(p, { x: t.x, y: t.y, w: t.w, h: t.h })) return true;
        if (t.type === 'linked_spike' && t.active &&
            rectsOverlap(p, { x: t.x, y: t.y, w: t.w, h: t.h })) return true;
        if (t.type === 'pit' &&
            rectsOverlap(p, { x: t.x, y: t.y, w: t.w, h: t.h })) return true;
    }

    for (const h of G.level.hazards) {
        if (h.start && p.y + p.h > h.level) return true;
    }
    return false;
}

export function triggerDeath(p) {
    if (G.deathFlash > 0) return;
    p.dead = true; p.blink = 0;
    G.deathFlash = FLASH_TIME;
}
