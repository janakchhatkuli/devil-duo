// input.js - keyboard + dual virtual joystick input

import { JOY_RADIUS, JOY_DEAD, JOY_JUMP_THRESHOLD } from './config.js';

const keys = {};
const prevJumpKey = { p1: false, p2: false };

// One floating joystick per player half of the screen.
export const joys = {
    1: { active: false, id: null, baseX: 0, baseY: 0, curX: 0, curY: 0, dx: 0, jump: false, jumpEdge: false },
    2: { active: false, id: null, baseX: 0, baseY: 0, curX: 0, curY: 0, dx: 0, jump: false, jumpEdge: false },
};

function touchPlayer(sx) { return sx < window.innerWidth / 2 ? 1 : 2; }

function handleTouchStart(e) {
    for (const t of e.changedTouches) {
        const p = touchPlayer(t.clientX);
        const j = joys[p];
        if (!j.active) {
            j.active = true; j.id = t.identifier;
            j.baseX = t.clientX; j.baseY = t.clientY;
            j.curX = t.clientX; j.curY = t.clientY;
            j.dx = 0; j.jump = false; j.jumpEdge = false;
        }
    }
    e.preventDefault();
}

function handleTouchMove(e) {
    for (const t of e.changedTouches) {
        for (const p of [1, 2]) {
            const j = joys[p];
            if (j.active && j.id === t.identifier) {
                j.curX = t.clientX; j.curY = t.clientY;
                let ddx = j.curX - j.baseX;
                let ddy = j.curY - j.baseY;
                const dist = Math.hypot(ddx, ddy);
                if (dist > JOY_RADIUS) {
                    // Keep base fixed where touch began; only clamp knob travel.
                    ddx = ddx / dist * JOY_RADIUS;
                    ddy = ddy / dist * JOY_RADIUS;
                }
                j.dx = Math.abs(ddx) > JOY_DEAD ? Math.max(-1, Math.min(1, ddx / JOY_RADIUS)) : 0;
                const wantJump = ddy < -JOY_JUMP_THRESHOLD;
                if (wantJump && !j.jump) j.jumpEdge = true;
                j.jump = wantJump;
            }
        }
    }
    e.preventDefault();
}

function handleTouchEnd(e) {
    for (const t of e.changedTouches) {
        for (const p of [1, 2]) {
            const j = joys[p];
            if (j.active && j.id === t.identifier) {
                j.active = false; j.id = null; j.dx = 0; j.jump = false; j.jumpEdge = false;
            }
        }
    }
    e.preventDefault();
}

export function initInput(canvas) {
    window.addEventListener('keydown', e => {
        keys[e.key.toLowerCase()] = true;
        if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) e.preventDefault();
    });
    window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', handleTouchEnd, { passive: false });
}

// Returns input state for a player: { dx, jumpHeld, jumpPressed }
export function getInput(playerNum) {
    let dx = 0, jumpHeld = false, jumpPressed = false;
    if (playerNum === 1) {
        if (keys['a']) dx -= 1;
        if (keys['d']) dx += 1;
        if (keys['w']) { jumpHeld = true; if (!prevJumpKey.p1) jumpPressed = true; }
        prevJumpKey.p1 = keys['w'] || false;
    } else {
        if (keys['arrowleft']) dx -= 1;
        if (keys['arrowright']) dx += 1;
        if (keys['arrowup']) { jumpHeld = true; if (!prevJumpKey.p2) jumpPressed = true; }
        prevJumpKey.p2 = keys['arrowup'] || false;
    }
    const j = joys[playerNum];
    if (j.active) {
        if (j.dx !== 0) dx = j.dx;
        if (j.jump) jumpHeld = true;
        if (j.jumpEdge) { jumpPressed = true; j.jumpEdge = false; }
    }
    return { dx, jumpHeld, jumpPressed };
}
