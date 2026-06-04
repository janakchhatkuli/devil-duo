// input.js - keyboard + fixed virtual button input

import { G } from './state.js';

const keys = {};
const prevJumpKey = { p1: false, p2: false };

export const touchButtons = {
    1: { left: false, right: false, jump: false, jumpEdge: false },
    2: { left: false, right: false, jump: false, jumpEdge: false },
};

const activeTouches = new Map();
const CONTROL_STRIP = 76;

export function getTouchLayout(playerNum) {
    const split = G.mode === 'coop';
    const laneH = split ? window.innerHeight / 2 : window.innerHeight;
    const laneY = split && playerNum === 1 ? laneH : 0;
    const radius = Math.max(22, Math.min(30, laneH * 0.095));
    const y = split && playerNum === 2
        ? Math.min(laneY + CONTROL_STRIP / 2, laneY + radius + 12)
        : Math.max(laneY + laneH - CONTROL_STRIP / 2, laneY + laneH - radius - 12);
    const leftX = radius + 14;
    const rightX = radius * 3 + 22;
    const jumpX = window.innerWidth - radius - 16;

    if (split && playerNum === 2) {
        return {
            left: { x: window.innerWidth - leftX, y, r: radius, icon: 'left' },
            right: { x: window.innerWidth - rightX, y, r: radius, icon: 'right' },
            jump: { x: radius + 16, y, r: radius, icon: 'up' },
        };
    }

    return {
        left: { x: leftX, y, r: radius, icon: 'left' },
        right: { x: rightX, y, r: radius, icon: 'right' },
        jump: { x: jumpX, y, r: radius, icon: 'up' },
    };
}

function iconAngle(icon) {
    if (icon === 'left') return -Math.PI / 2;
    if (icon === 'right') return Math.PI / 2;
    return 0;
}

function hitButton(sx, sy, button, playerNum) {
    const angle = iconAngle(button.icon) + (G.mode === 'coop' && playerNum === 2 ? Math.PI : 0);
    const dx = sx - button.x;
    const dy = sy - button.y;
    const cos = Math.cos(-angle);
    const sin = Math.sin(-angle);
    const x = dx * cos - dy * sin;
    const y = dx * sin + dy * cos;
    const points = [
        { x: 0, y: -button.r },
        { x: button.r * 0.95, y: -button.r * 0.28 },
        { x: button.r * 0.58, y: button.r * 0.9 },
        { x: -button.r * 0.58, y: button.r * 0.9 },
        { x: -button.r * 0.95, y: -button.r * 0.28 },
    ];
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const pi = points[i];
        const pj = points[j];
        const intersects = ((pi.y > y) !== (pj.y > y)) &&
            (x < (pj.x - pi.x) * (y - pi.y) / (pj.y - pi.y) + pi.x);
        if (intersects) inside = !inside;
    }
    return inside;
}

function buttonForTouch(sx, sy) {
    if (G.state !== 'playing') return null;
    const playerNum = G.mode === 'coop' ? (sy >= window.innerHeight / 2 ? 1 : 2) : 1;
    if (playerNum === 2 && !G.players.some(p => p.num === 2)) return null;
    const layout = getTouchLayout(playerNum);
    for (const action of ['left', 'right', 'jump']) {
        if (hitButton(sx, sy, layout[action], playerNum)) return { playerNum, action };
    }
    return null;
}

function recomputeTouchButtons() {
    for (const playerNum of [1, 2]) {
        touchButtons[playerNum].left = false;
        touchButtons[playerNum].right = false;
        touchButtons[playerNum].jump = false;
    }
    for (const touch of activeTouches.values()) {
        touchButtons[touch.playerNum][touch.action] = true;
    }
}

function handleTouchStart(e) {
    for (const t of e.changedTouches) {
        const hit = buttonForTouch(t.clientX, t.clientY);
        if (hit) {
            activeTouches.set(t.identifier, hit);
            if (hit.action === 'jump' && !touchButtons[hit.playerNum].jump) {
                touchButtons[hit.playerNum].jumpEdge = true;
            }
        }
    }
    recomputeTouchButtons();
    e.preventDefault();
}

function handleTouchMove(e) {
    for (const t of e.changedTouches) {
        if (!activeTouches.has(t.identifier)) continue;
        const previous = activeTouches.get(t.identifier);
        const hit = buttonForTouch(t.clientX, t.clientY);
        if (hit) {
            activeTouches.set(t.identifier, hit);
            if (hit.action === 'jump' && (previous.playerNum !== hit.playerNum || previous.action !== 'jump') && !touchButtons[hit.playerNum].jump) {
                touchButtons[hit.playerNum].jumpEdge = true;
            }
        } else {
            activeTouches.delete(t.identifier);
        }
    }
    recomputeTouchButtons();
    e.preventDefault();
}

function handleTouchEnd(e) {
    for (const t of e.changedTouches) {
        activeTouches.delete(t.identifier);
    }
    recomputeTouchButtons();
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
    const buttons = touchButtons[playerNum];
    if (buttons.left) dx -= 1;
    if (buttons.right) dx += 1;
    if (buttons.jump) jumpHeld = true;
    if (buttons.jumpEdge) {
        jumpPressed = true;
        buttons.jumpEdge = false;
    }
    if (G.mode === 'coop' && playerNum === 2) dx *= -1;
    return { dx, jumpHeld, jumpPressed };
}
