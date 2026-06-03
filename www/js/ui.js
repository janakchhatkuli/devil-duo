// ui.js - overlay management and menu wiring

import { G } from './state.js';
import { progress } from './storage.js';
import { LEVELS } from './levels.js';
import { startLevel } from './game.js';

const OVERLAY_IDS = ['menu', 'levelSelect', 'levelComplete', 'gameComplete'];

export function hideAllOverlays() {
    OVERLAY_IDS.forEach(id => document.getElementById(id).classList.add('hidden'));
}

// Pass null to simply hide everything (e.g. when entering gameplay).
export function showOverlay(id) {
    hideAllOverlays();
    if (id) document.getElementById(id).classList.remove('hidden');
}

export function buildLevelSelect() {
    const grid = document.getElementById('levelsGrid');
    grid.innerHTML = '';
    for (let i = 0; i < 12; i++) {
        const cell = document.createElement('div');
        cell.className = 'level-cell';
        const unlocked = (i + 1) <= progress.unlocked;
        const done = progress.levelStats[i] !== undefined;
        if (!unlocked) cell.classList.add('locked');
        if (done) cell.classList.add('done');
        cell.textContent = unlocked ? (i + 1) : '🔒';
        if (unlocked) cell.addEventListener('click', () => startLevel(i));
        grid.appendChild(cell);
    }
}

function openLevelSelect() {
    buildLevelSelect();
    G.state = 'levelselect';
    showOverlay('levelSelect');
}

export function wireMenus() {
    document.getElementById('playBtn').addEventListener('click', openLevelSelect);
    document.getElementById('backToMenu').addEventListener('click', () => {
        G.state = 'menu'; showOverlay('menu');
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
