// main.js - entry point: wiring + the 60fps game loop

import { canvas } from './dom.js';
import { initView } from './view.js';
import { initInput } from './input.js';
import { wireMenus, showOverlay } from './ui.js';
import { update } from './game.js';
import { render } from './render.js';

initView();
initInput(canvas);
wireMenus();
showOverlay('menu');

let lastTime = performance.now();
function loop(now) {
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    if (dt > 0.05) dt = 0.05; // clamp big frame gaps
    update(dt);
    render();
    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
