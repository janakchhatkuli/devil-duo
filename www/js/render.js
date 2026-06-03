// render.js - all canvas drawing (Level Devil flat aesthetic)

import { WORLD_W, WORLD_H, JOY_RADIUS, COL } from './config.js';
import { canvas, ctx } from './dom.js';
import { view } from './view.js';
import { G } from './state.js';
import { joys } from './input.js';

// Muted flat room colors, one per level (cycles if more levels).
const ROOM_TINTS = [
    '#d9cdb6', '#cdb6c4', '#b6c6cd', '#c4cdb6', '#cdbdb6', '#b6cdc7',
    '#c7b6cd', '#cdc7b6', '#b9b6cd', '#cdb6b9', '#b6cdb9', '#bcb6b6',
];

function roundRect(x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
}

export function render() {
    // Clear full canvas (including letterbox) to black frame.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COL.frame;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (G.state === 'menu' || G.state === 'levelselect') return;

    ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);

    const level = G.level;
    if (!level) return;

    drawRoom();
    drawZones(level);
    for (const plat of level.platforms) { if (!plat.gone) drawPlatform(plat); }
    if (level.boxes) for (const b of level.boxes) drawBox(b);
    for (const t of level.traps) drawTrap(t);
    for (const h of level.hazards) drawHazard(h, level);
    drawExit(level.exits);
    for (const p of G.players) drawPlayer(p);
    drawVignette();

    // HUD + overlays in screen space
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawHUD();

    if (G.deathFlash > 0) {
        const a = 0.5 + 0.4 * Math.sin(G.deathFlash * 30);
        ctx.fillStyle = `rgba(226,59,59,${Math.max(0, a * 0.45)})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    drawJoysticks();
}

function drawRoom() {
    const tint = ROOM_TINTS[G.currentLevel % ROOM_TINTS.length];
    ctx.fillStyle = tint;
    roundRect(0, 0, WORLD_W, WORLD_H, 26); ctx.fill();
    // subtle inner frame line
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 3;
    roundRect(8, 8, WORLD_W - 16, WORLD_H - 16, 20); ctx.stroke();
}

function drawVignette() {
    const g = ctx.createRadialGradient(
        WORLD_W / 2, WORLD_H / 2, WORLD_H * 0.35,
        WORLD_W / 2, WORLD_H / 2, WORLD_H * 0.85
    );
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = g;
    roundRect(0, 0, WORLD_W, WORLD_H, 26); ctx.fill();
}

function drawZones(level) {
    for (const z of level.zones) {
        const grav = z.type === 'gravity_flip';
        ctx.fillStyle = grav ? 'rgba(30,120,200,0.10)' : 'rgba(180,40,160,0.10)';
        roundRect(z.x, z.y, z.w, z.h, 10); ctx.fill();
        ctx.strokeStyle = grav ? 'rgba(30,120,200,0.45)' : 'rgba(180,40,160,0.45)';
        ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
        roundRect(z.x, z.y, z.w, z.h, 10); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.font = 'bold 44px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(grav ? '\u21C5' : '\u21C4', z.x + z.w / 2, z.y + 54);
    }
}

function drawPlatform(plat) {
    let body = COL.wall;
    if (plat.flash > 0) body = COL.spike;
    let restore = false;
    if (plat.type === 'disappearing' && plat.contactTimer >= 0) {
        const shake = Math.sin(performance.now() * 0.06) * 2.5;
        ctx.save(); ctx.translate(shake, 0); restore = true;
    }
    // drop shadow for depth
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    roundRect(plat.x, plat.y + 4, plat.w, plat.h, 7); ctx.fill();
    // body
    ctx.fillStyle = body;
    roundRect(plat.x, plat.y, plat.w, plat.h, 7); ctx.fill();
    // moving platform tread marks
    if (plat.type === 'moving') {
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        for (let i = 10; i < plat.w - 10; i += 20) {
            ctx.fillRect(plat.x + i, plat.y + plat.h / 2 - 2, 9, 4);
        }
    }
    if (restore) ctx.restore();
}

function drawBox(b) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    roundRect(b.x, b.y + 4, b.w, b.h, 6); ctx.fill();
    ctx.fillStyle = COL.box;
    roundRect(b.x, b.y, b.w, b.h, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x + 6, b.y + 6); ctx.lineTo(b.x + b.w - 6, b.y + b.h - 6);
    ctx.moveTo(b.x + b.w - 6, b.y + 6); ctx.lineTo(b.x + 6, b.y + b.h - 6);
    ctx.stroke();
}

function drawTrap(t) {
    if ((t.type === 'delayed_spike' || t.type === 'linked_spike') && t.active) {
        drawSpikes(t.x, t.y, t.w, t.h, t.flash > 0);
    }
    // pits & triggers are invisible by design (troll).
}

function drawSpikes(x, y, w, h, flash) {
    ctx.fillStyle = flash ? '#ff5b5b' : COL.spike;
    const n = Math.max(1, Math.round(w / 18));
    const sw = w / n;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
        ctx.moveTo(x + i * sw, y + h);
        ctx.lineTo(x + i * sw + sw / 2, y);
        ctx.lineTo(x + (i + 1) * sw, y + h);
    }
    ctx.closePath();
    ctx.fill();
    // light edge for a crisp look
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
        ctx.moveTo(x + i * sw + sw / 2, y);
        ctx.lineTo(x + i * sw + sw * 0.62, y + h * 0.5);
        ctx.lineTo(x + i * sw + sw / 2, y + h * 0.5);
    }
    ctx.closePath();
    ctx.fill();
}

function drawHazard(h, level) {
    if (h.level >= WORLD_H) return;
    const isLava = h.type === 'rising_lava';
    const grd = ctx.createLinearGradient(0, h.level, 0, WORLD_H);
    if (isLava) { grd.addColorStop(0, '#ff6a2b'); grd.addColorStop(1, '#a81a08'); }
    else { grd.addColorStop(0, '#3a3a44'); grd.addColorStop(1, '#16161d'); }
    ctx.fillStyle = grd;
    ctx.fillRect(0, h.level, WORLD_W, WORLD_H - h.level);
    ctx.fillStyle = isLava ? '#ffb43a' : '#5a5a66';
    const t2 = level.elapsed * 6;
    ctx.beginPath();
    ctx.moveTo(0, h.level);
    for (let x = 0; x <= WORLD_W; x += 18) {
        ctx.lineTo(x, h.level + Math.sin(x * 0.05 + t2) * 7);
    }
    ctx.lineTo(WORLD_W, h.level + 14); ctx.lineTo(0, h.level + 14);
    ctx.closePath(); ctx.fill();
}

function drawExit(e) {
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.005);
    ctx.save();
    ctx.shadowColor = COL.exit;
    ctx.shadowBlur = 18 + pulse * 16;
    // door frame
    ctx.fillStyle = '#0e0e14';
    doorPath(e.x - 4, e.y - 4, e.w + 8, e.h + 4); ctx.fill();
    // door panel
    ctx.fillStyle = COL.exit;
    doorPath(e.x, e.y, e.w, e.h); ctx.fill();
    ctx.restore();
    // inner panel line
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
    doorPath(e.x + 6, e.y + 8, e.w - 12, e.h - 12); ctx.stroke();
    // knob
    ctx.fillStyle = '#0e0e14';
    ctx.beginPath();
    ctx.arc(e.x + e.w - 12, e.y + e.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
}

function doorPath(x, y, w, h) {
    const r = w / 2;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.arc(x + r, y + r, r, Math.PI, 0);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
}

function drawPlayer(p) {
    if (p.dead) {
        const phase = Math.floor(p.blink * 8) % 2;
        if (phase === 0) return; // blink off
    }
    const color = p.num === 1 ? COL.p1 : COL.p2;
    // soft shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    roundRect(p.x, p.y + 3, p.w, p.h, 8); ctx.fill();
    // body
    ctx.fillStyle = color;
    roundRect(p.x, p.y, p.w, p.h, 8); ctx.fill();
    // glossy highlight
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(p.x + 4, p.y + 4, p.w - 8, p.h * 0.32, 6); ctx.fill();
    // eyes (flip vertical placement when gravity flipped)
    const eyeY = p.gravityDir < 0 ? p.y + p.h - 13 : p.y + 12;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(p.x + 9, eyeY, 4, 0, Math.PI * 2);
    ctx.arc(p.x + p.w - 9, eyeY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14141a';
    const pupil = p.facing > 0 ? 1.4 : -1.4;
    ctx.beginPath();
    ctx.arc(p.x + 9 + pupil, eyeY, 2, 0, Math.PI * 2);
    ctx.arc(p.x + p.w - 9 + pupil, eyeY, 2, 0, Math.PI * 2);
    ctx.fill();
}

function drawHUD() {
    const s = view.scale;
    ctx.textAlign = 'left';
    ctx.font = `900 ${Math.round(26 * s)}px sans-serif`;
    ctx.fillStyle = '#fff';
    ctx.fillText(`LV ${G.currentLevel + 1}`, view.ox + 18 * s, view.oy + 38 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = `${Math.round(15 * s)}px sans-serif`;
    ctx.fillText(G.level.name || '', view.ox + 18 * s, view.oy + 60 * s);

    ctx.textAlign = 'center';
    ctx.font = `900 ${Math.round(28 * s)}px sans-serif`;
    ctx.fillStyle = '#fff';
    ctx.fillText(`\uD83D\uDC80 ${G.levelDeaths}`, canvas.width / 2, view.oy + 40 * s);

    const t = (performance.now() - G.levelStartTime) / 1000;
    ctx.textAlign = 'right';
    ctx.font = `900 ${Math.round(20 * s)}px sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText(`${t.toFixed(1)}s`, canvas.width - view.ox - 18 * s, view.oy + 36 * s);
}

function drawJoysticks() {
    for (const num of [1, 2]) {
        const j = joys[num];
        if (!j.active) continue;
        const color = num === 1 ? 'rgba(255,122,24,' : 'rgba(166,75,255,';
        ctx.beginPath();
        ctx.arc(j.baseX, j.baseY, JOY_RADIUS, 0, Math.PI * 2);
        ctx.strokeStyle = color + '0.45)'; ctx.lineWidth = 4; ctx.stroke();
        ctx.fillStyle = color + '0.10)'; ctx.fill();
        let kx = j.curX, ky = j.curY;
        const d = Math.hypot(kx - j.baseX, ky - j.baseY);
        if (d > JOY_RADIUS) {
            kx = j.baseX + (kx - j.baseX) / d * JOY_RADIUS;
            ky = j.baseY + (ky - j.baseY) / d * JOY_RADIUS;
        }
        ctx.beginPath();
        ctx.arc(kx, ky, 28, 0, Math.PI * 2);
        ctx.fillStyle = color + '0.85)'; ctx.fill();
    }
}
