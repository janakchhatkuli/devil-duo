// game.js - level lifecycle and per-frame update orchestration

import { RISE_DELAY, WORLD_H } from './config.js';
import { LEVELS } from './levels.js';
import { G, rectsOverlap } from './state.js';
import { progress, saveProgress } from './storage.js';
import { makePlayer, updatePlayer, updatePlatforms, updateBoxes } from './physics.js';
import { updateTraps, checkPlayerDeath, triggerDeath } from './traps.js';
import { showOverlay } from './ui.js';

function deepCopyLevel(src) {
    return JSON.parse(JSON.stringify(src));
}

export function startLevel(idx) {
    G.currentLevel = idx;
    const level = deepCopyLevel(LEVELS[idx]);

    for (const p of level.platforms) {
        p.contactTimer = -1; p.gone = false; p.collapsing = false;
        if (p.type === 'fake') p.touchedOnce = false;
    }
    for (const t of level.traps) {
        t.triggered = false; t.timer = -1; t.active = false; t.flash = 0;
    }
    for (const h of level.hazards) { h.level = WORLD_H; h.start = false; }
    level.elapsed = 0;
    if (level.boxes) for (const b of level.boxes) { b.w = 44; b.h = 44; b.vx = 0; b.vy = 0; b.onGround = false; }

    G.level = level;
    G.players = [makePlayer(1, level.startPositions.p1)];
    if (G.mode === 'coop') G.players.push(makePlayer(2, level.startPositions.p2));
    G.levelDeaths = 0;
    G.levelStartTime = performance.now();
    G.deathFlash = 0;
    G.winHoldTime = 0;
    G.state = 'playing';
    showOverlay(null);
}

function resetLevelSamePositions() {
    const dCount = G.levelDeaths;
    startLevel(G.currentLevel);
    G.levelDeaths = dCount;
}

export function update(dt) {
    if (G.state !== 'playing') return;
    const level = G.level;
    level.elapsed += dt;

    // Death flash / reset handling
    if (G.deathFlash > 0) {
        G.deathFlash -= dt;
        for (const p of G.players) p.blink += dt;
        if (G.deathFlash <= 0) {
            G.levelDeaths++;
            progress.totalDeaths++;
            saveProgress();
            resetLevelSamePositions();
        }
        return;
    }

    // Rising hazards
    for (const h of level.hazards) {
        if (level.elapsed >= RISE_DELAY) {
            h.start = true;
            h.level -= h.speed * dt;
        }
    }

    // Player physics
    for (const p of G.players) {
        if (p.dead) continue;
        updatePlayer(p, dt);
    }

    if (level.boxes) updateBoxes(dt);
    updateTraps(dt);
    updatePlatforms(dt);

    // Death checks
    for (const p of G.players) {
        if (p.dead) continue;
        if (checkPlayerDeath(p)) triggerDeath(p);
    }

    // Win check: all active players inside the door
    const e = level.exits;
    const inDoor = pl => rectsOverlap(pl, e) && !pl.dead;
    if (G.players.length > 0 && G.players.every(inDoor)) {
        G.winHoldTime += dt;
        if (G.winHoldTime > 0.15) winLevel();
    } else {
        G.winHoldTime = 0;
    }
}

function winLevel() {
    G.state = 'levelcomplete';
    const t = (performance.now() - G.levelStartTime) / 1000;

    progress.levelStats[G.currentLevel] = { deaths: G.levelDeaths, time: t };
    if (progress.unlocked < G.currentLevel + 2) {
        progress.unlocked = Math.min(12, G.currentLevel + 2);
    }
    saveProgress();

    document.getElementById('lcDeaths').textContent = G.levelDeaths;
    document.getElementById('lcTime').textContent = t.toFixed(1) + 's';
    showOverlay('levelComplete');

    if (G.currentLevel >= LEVELS.length - 1) {
        setTimeout(() => {
            document.getElementById('gcDeaths').textContent = progress.totalDeaths;
            showOverlay('gameComplete');
            G.state = 'gamecomplete';
        }, 50);
    }
}
