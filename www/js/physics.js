// physics.js - player creation, player physics, platform & box updates

import {
    GRAVITY, MOVE_SPEED, JUMP_VEL, MAX_FALL, PW, PH,
    DISAPPEAR_DELAY, WORLD_W,
} from './config.js';
import { getInput } from './input.js';
import { G, rectsOverlap, collidablePlatforms } from './state.js';

export function makePlayer(num, pos) {
    return {
        num, x: pos.x, y: pos.y, w: PW, h: PH,
        vx: 0, vy: 0, onGround: false, gravityDir: 1, // 1 down, -1 up
        dead: false, deadTimer: 0, blink: 0,
        facing: 1,
    };
}

// Active zone effects for a player.
function zoneFor(p) {
    let gravFlip = false, mirror = false;
    for (const z of G.level.zones) {
        if (z.affectsPlayer !== p.num) continue;
        if (rectsOverlap(p, z)) {
            if (z.type === 'gravity_flip') gravFlip = true;
            if (z.type === 'mirror_controls') mirror = true;
        }
    }
    return { gravFlip, mirror };
}

export function updatePlayer(p, dt) {
    const inp = getInput(p.num);
    const zf = zoneFor(p);
    p.gravityDir = zf.gravFlip ? -1 : 1;

    let mvx = inp.dx;
    if (zf.mirror) mvx = -mvx;

    p.vx = mvx * MOVE_SPEED;
    if (mvx !== 0) p.facing = mvx > 0 ? 1 : -1;

    // Jump
    if ((inp.jumpPressed || inp.jumpHeld) && p.onGround) {
        p.vy = -JUMP_VEL * p.gravityDir;
        p.onGround = false;
    }

    // Gravity
    p.vy += GRAVITY * p.gravityDir * dt;
    if (p.vy > MAX_FALL) p.vy = MAX_FALL;
    if (p.vy < -MAX_FALL) p.vy = -MAX_FALL;

    // Horizontal move + collide
    p.x += p.vx * dt;
    resolveHorizontal(p);

    // Vertical move + collide
    p.y += p.vy * dt;
    p.onGround = false;
    resolveVertical(p);
    resolveBoxVertical(p);

    // Box pushing (horizontal)
    if (G.level.boxes) {
        for (const b of G.level.boxes) {
            if (rectsOverlap(p, b)) {
                if (p.vx > 0 && p.x + p.w - b.x < 20) {
                    b.x = p.x + p.w; b.vx = p.vx;
                    p.x = b.x - p.w;
                } else if (p.vx < 0 && b.x + b.w - p.x < 20) {
                    b.x = p.x - b.w; b.vx = p.vx;
                    p.x = b.x + b.w;
                }
            }
        }
    }
}

function resolveBoxVertical(p) {
    if (!G.level.boxes) return;
    for (const box of G.level.boxes) {
        if (!rectsOverlap(p, box)) continue;
        if (p.vy > 0) {
            p.y = box.y - p.h;
            p.vy = 0;
            p.onGround = true;
        } else if (p.vy < 0) {
            p.y = box.y + box.h;
            p.vy = 0;
        }
    }
}

function resolveHorizontal(p) {
    for (const plat of collidablePlatforms()) {
        if (plat.type === 'fake' && plat.touchedOnce) continue;
        if (!rectsOverlap(p, plat)) continue;
        if (plat.type === 'fake') { plat.touchedOnce = true; plat.flash = 0.3; }
        if (p.vx > 0) p.x = plat.x - p.w;
        else if (p.vx < 0) p.x = plat.x + plat.w;
        p.vx = 0;
    }
    if (p.x < 0) p.x = 0;
    if (p.x + p.w > WORLD_W) p.x = WORLD_W - p.w;
}

function resolveVertical(p) {
    for (const plat of collidablePlatforms()) {
        if (plat.type === 'fake' && plat.touchedOnce) continue;
        if (!rectsOverlap(p, plat)) continue;
        if (plat.type === 'fake') { plat.touchedOnce = true; plat.flash = 0.3; }
        if (p.vy > 0) { // moving down
            p.y = plat.y - p.h; p.vy = 0; p.onGround = true;
            onPlatformContact(plat);
        } else if (p.vy < 0) { // moving up
            p.y = plat.y + plat.h; p.vy = 0;
            if (p.gravityDir < 0) { p.onGround = true; onPlatformContact(plat); }
        }
    }
}

function onPlatformContact(plat) {
    if (plat.type === 'disappearing' && plat.contactTimer < 0) {
        plat.contactTimer = DISAPPEAR_DELAY;
    }
    if (plat.type === 'chain' && !plat.collapsing && !plat.gone) {
        triggerChain(plat.chainId);
    }
}

function triggerChain(chainId) {
    const chain = G.level.platforms.filter(p => p.type === 'chain' && p.chainId === chainId);
    chain.sort((a, b) => a.chainOrder - b.chainOrder);
    const baseFallTime = chain.length ? (chain[0].chainFallTime ?? 0.35) : 0.35;
    const delayStep = chain.length ? (chain[0].chainDelayStep ?? 0.28) : 0.28;
    for (let i = 0; i < chain.length; i++) {
        if (chain[i].collapsing || chain[i].gone) continue;
        chain[i].collapsing = true;
        chain[i].contactTimer = chain[i].chainFallTime ?? baseFallTime;
        chain[i].collapseDelay = i * (chain[i].chainDelayStep ?? delayStep);
    }
}

export function updatePlatforms(dt) {
    for (const plat of G.level.platforms) {
        if (plat.flash > 0) plat.flash -= dt;

        if (plat.type === 'moving') {
            let speed = plat.mvSpeed * plat.dir;
            const standing = G.players.some(p => !p.dead && p.onGround &&
                Math.abs((p.x + p.w / 2) - (plat.x + plat.w / 2)) < plat.w / 2 + 4 &&
                Math.abs((p.y + p.h) - plat.y) < 8);
            if (plat.betray && standing) {
                const ref = G.players.find(p => !p.dead);
                const px = ref ? ref.x : plat.x;
                plat.dir = (plat.x + plat.w / 2) > px ? 1 : -1;
                speed = plat.mvSpeed * 1.8 * plat.dir;
            }
            const oldX = plat.x;
            plat.x += speed * dt;
            if (plat.x < plat.minX) { plat.x = plat.minX; plat.dir = 1; }
            if (plat.x + plat.w > plat.maxX) { plat.x = plat.maxX - plat.w; plat.dir = -1; }
            const movedBy = plat.x - oldX;
            for (const p of G.players) {
                if (!p.dead && Math.abs((p.y + p.h) - plat.y) < 6 &&
                    p.x + p.w > plat.x && p.x < plat.x + plat.w) {
                    p.x += movedBy;
                }
            }
        }

        // Disappearing / chain countdown
        if (plat.contactTimer >= 0 && !plat.gone) {
            if (plat.type === 'chain' && plat.collapseDelay > 0) {
                plat.collapseDelay -= dt;
            } else {
                plat.contactTimer -= dt;
                if (plat.contactTimer <= 0) plat.gone = true;
            }
        }
    }
}

export function updateBoxes(dt) {
    for (const b of G.level.boxes) {
        // gravity
        b.vy += GRAVITY * dt;
        b.x += b.vx * dt;
        for (const plat of collidablePlatforms()) {
            if (plat.type === 'fake' && plat.touchedOnce) continue;
            if (rectsOverlap(b, plat)) {
                if (b.vx > 0) b.x = plat.x - b.w;
                else if (b.vx < 0) b.x = plat.x + plat.w;
                b.vx = 0;
            }
        }
        b.vx *= 0.85;
        if (Math.abs(b.vx) < 5) b.vx = 0;

        b.y += b.vy * dt;
        b.onGround = false;
        for (const plat of collidablePlatforms()) {
            if (plat.type === 'fake' && plat.touchedOnce) continue;
            if (rectsOverlap(b, plat)) {
                if (b.vy > 0) { b.y = plat.y - b.h; b.vy = 0; b.onGround = true; }
                else if (b.vy < 0) { b.y = plat.y + plat.h; b.vy = 0; }
            }
        }
        if (b.x < 0) { b.x = 0; b.vx = 0; }
        if (b.x + b.w > WORLD_W) { b.x = WORLD_W - b.w; b.vx = 0; }

        // Box shoves players horizontally while sliding.
        if (Math.abs(b.vx) > 5) {
            for (const p of G.players) {
                if (!p.dead && rectsOverlap(b, p)) p.x += b.vx * dt;
            }
        }
    }
}
