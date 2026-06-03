// storage.js - LocalStorage progress persistence

import { SAVE_KEY } from './config.js';

function loadProgress() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) return JSON.parse(raw);
    } catch (e) { }
    return { unlocked: 1, totalDeaths: 0, levelStats: {} };
}

// Live binding: fields are mutated in place by the rest of the game.
export const progress = loadProgress();

export function saveProgress() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch (e) { }
}
