// view.js - responsive canvas scaling + screen<->world mapping

import { WORLD_W, WORLD_H } from './config.js';
import { canvas } from './dom.js';

export const view = { scale: 1, ox: 0, oy: 0 };

export function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    canvas.width = w; canvas.height = h;
    const scale = Math.min(w / WORLD_W, h / WORLD_H);
    view.scale = scale;
    view.ox = (w - WORLD_W * scale) / 2;
    view.oy = (h - WORLD_H * scale) / 2;
}

export function screenToWorld(sx, sy) {
    return { x: (sx - view.ox) / view.scale, y: (sy - view.oy) / view.scale };
}

export function initView() {
    resize();
    window.addEventListener('resize', resize);
}
