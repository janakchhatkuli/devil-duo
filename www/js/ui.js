// ui.js - overlay management and menu wiring

import { G } from './state.js';
import { progress } from './storage.js';
import { LEVELS } from './levels.js';
import { startLevel } from './game.js';

const OVERLAY_IDS = ['menu', 'levelSelect', 'pauseMenu', 'levelComplete', 'gameComplete'];

function updatePauseButton() {
    const pauseBtn = document.getElementById('pauseBtn');
    pauseBtn.classList.toggle('hidden', G.state !== 'playing');
}

export function hideAllOverlays() {
    OVERLAY_IDS.forEach(id => document.getElementById(id).classList.add('hidden'));
}

// Pass null to simply hide everything (e.g. when entering gameplay).
export function showOverlay(id) {
    hideAllOverlays();
    if (id) document.getElementById(id).classList.remove('hidden');
    updatePauseButton();
}

export function buildLevelSelect() {
    const grid = document.getElementById('levelsGrid');
    grid.innerHTML = '';
    const points = [
        [12, 82], [24, 66], [39, 78], [54, 58],
        [72, 68], [83, 48], [67, 34], [49, 43],
        [32, 30], [17, 42], [28, 15], [52, 18],
    ];

    for (let i = 0; i < points.length - 1; i++) {
        const [x1, y1] = points[i];
        const [x2, y2] = points[i + 1];
        const dx = x2 - x1;
        const dy = y2 - y1;
        const segment = document.createElement('div');
        segment.className = 'map-segment';
        if (progress.levelStats[i] !== undefined) segment.classList.add('done');
        segment.style.left = `${x1}%`;
        segment.style.top = `${y1}%`;
        segment.style.width = `${Math.hypot(dx, dy)}%`;
        segment.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
        grid.appendChild(segment);
    }

    for (let i = 0; i < points.length; i++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'level-cell';
        const unlocked = (i + 1) <= progress.unlocked;
        const done = progress.levelStats[i] !== undefined;
        if (!unlocked) cell.classList.add('locked');
        if (done) cell.classList.add('done');
        if (unlocked && !done && i + 1 === progress.unlocked) cell.classList.add('current');
        if (i === points.length - 1) cell.classList.add('boss');
        cell.style.left = `calc(${points[i][0]}% - var(--level-node-size) / 2)`;
        cell.style.top = `calc(${points[i][1]}% - var(--level-node-size) / 2)`;
        cell.disabled = !unlocked;
        cell.setAttribute('aria-label', unlocked ? `Start level ${i + 1}` : `Level ${i + 1} locked`);
        cell.textContent = unlocked ? (i + 1) : '🔒';
        if (unlocked) {
            let pointerStarted = false;
            cell.addEventListener('pointerdown', (event) => {
                pointerStarted = true;
                event.preventDefault();
            });
            cell.addEventListener('pointerup', (event) => {
                event.preventDefault();
                if (pointerStarted) startLevel(i);
                pointerStarted = false;
            });
            cell.addEventListener('pointercancel', () => {
                pointerStarted = false;
            });
            cell.addEventListener('click', (event) => {
                event.preventDefault();
                if (event.detail === 0) startLevel(i);
            });
        }
        grid.appendChild(cell);
    }
}

function openLevelSelect() {
    buildLevelSelect();
    G.state = 'levelselect';
    showOverlay('levelSelect');
}

function requestOrientation(mode) {
    if (screen.orientation?.lock) {
        screen.orientation.lock(mode === 'coop' ? 'portrait' : 'landscape').catch(() => { });
    }
}

function chooseMode(mode) {
    G.mode = mode;
    requestOrientation(mode);
    openLevelSelect();
}

export function wireMenus() {
    document.getElementById('singlePlayerBtn').addEventListener('click', () => chooseMode('single'));
    document.getElementById('localCoopBtn').addEventListener('click', () => chooseMode('coop'));
    document.getElementById('backToMenu').addEventListener('click', () => {
        G.state = 'menu'; showOverlay('menu');
    });
    document.getElementById('pauseBtn').addEventListener('click', () => {
        if (G.state !== 'playing') return;
        G.state = 'paused';
        showOverlay('pauseMenu');
    });
    document.getElementById('resumeBtn').addEventListener('click', () => {
        if (!G.level) return;
        G.state = 'playing';
        showOverlay(null);
    });
    document.getElementById('retryBtn').addEventListener('click', () => {
        startLevel(G.currentLevel);
    });
    document.getElementById('pauseMainMenuBtn').addEventListener('click', () => {
        G.state = 'menu';
        showOverlay('menu');
    });
    document.getElementById('lcLevelSelect').addEventListener('click', openLevelSelect);
    document.getElementById('nextLevelBtn').addEventListener('click', () => {
        const next = G.currentLevel + 1;
        if (next < LEVELS.length) startLevel(next);
        else openLevelSelect();
    });
    document.getElementById('gcMenu').addEventListener('click', () => {
        G.state = 'menu'; showOverlay('menu');
    });
}
