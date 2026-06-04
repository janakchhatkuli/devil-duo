// render.js - all canvas drawing (Level Devil flat aesthetic)

import { WORLD_W, WORLD_H, COL } from './config.js';
import { canvas, ctx } from './dom.js';
import { G } from './state.js';
import { getTouchLayout, touchButtons } from './input.js';

// Muted flat room colors, one per level (cycles if more levels).
const ROOM_TINTS = [
    '#d9cdb6', '#cdb6c4', '#b6c6cd', '#c4cdb6', '#cdbdb6', '#b6cdc7',
    '#c7b6cd', '#cdc7b6', '#b9b6cd', '#cdb6b9', '#b6cdb9', '#bcb6b6',
];
const CONTROL_STRIP = 76;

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

function clamp(value, min, max) {
    if (min > max) return (min + max) / 2;
    return Math.max(min, Math.min(max, value));
}

export function render() {
    // Clear full canvas (including letterbox) to black frame.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COL.frame;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (G.state === 'menu' || G.state === 'levelselect') return;

    const level = G.level;
    if (!level) return;

    const halfScreen = canvas.height / 2;
    const coOpGameH = Math.max(120, halfScreen - CONTROL_STRIP);
    const viewports = G.mode === 'coop'
        ? [makeViewport(CONTROL_STRIP, coOpGameH, 2), makeViewport(halfScreen, coOpGameH, 1)]
        : [makeViewport(0, canvas.height, 1)];

    for (const viewport of viewports) drawViewport(viewport, level);

    // HUD + overlays in screen space
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const viewport of viewports) drawHUD(viewport);

    if (G.mode === 'coop') drawSplitLine();

    if (G.deathFlash > 0) {
        const a = 0.5 + 0.4 * Math.sin(G.deathFlash * 30);
        ctx.fillStyle = `rgba(226,59,59,${Math.max(0, a * 0.45)})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    if (G.state === 'playing') drawTouchControls();
}

function makeViewport(y, h, playerNum) {
    const split = G.mode === 'coop';
    const scale = split ? Math.max(canvas.width / WORLD_W, h / WORLD_H) : Math.min(canvas.width / WORLD_W, h / WORLD_H);
    const target = G.players.find(p => p.num === playerNum);
    const halfWorldW = canvas.width / (2 * scale);
    const halfWorldH = h / (2 * scale);
    const cameraX = split && target ? clamp(target.x + target.w / 2, halfWorldW, WORLD_W - halfWorldW) : WORLD_W / 2;
    const cameraY = split && target ? clamp(target.y + target.h / 2, halfWorldH, WORLD_H - halfWorldH) : WORLD_H / 2;
    return {
        playerNum,
        x: 0,
        y,
        w: canvas.width,
        h,
        scale,
        cameraX,
        cameraY,
        ox: canvas.width / 2 - cameraX * scale,
        oy: y + h / 2 - cameraY * scale,
        hudX: 18,
        hudY: y + 18,
        rotated: G.mode === 'coop' && playerNum === 2,
    };
}

function drawViewport(viewport, level) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(viewport.x, viewport.y, viewport.w, viewport.h);
    ctx.clip();

    if (viewport.rotated) {
        ctx.setTransform(
            -viewport.scale,
            0,
            0,
            -viewport.scale,
            viewport.x + viewport.w / 2 + viewport.cameraX * viewport.scale,
            viewport.y + viewport.h / 2 + viewport.cameraY * viewport.scale
        );
    } else {
        ctx.setTransform(viewport.scale, 0, 0, viewport.scale, viewport.ox, viewport.oy);
    }

    drawRoom();
    drawZones(level);
    for (const plat of level.platforms) { if (!plat.gone) drawPlatform(plat); }
    if (level.boxes) for (const b of level.boxes) drawBox(b);
    for (const t of level.traps) drawTrap(t);
    for (const h of level.hazards) drawHazard(h, level);
    drawExit(level.exits);
    for (const p of G.players) drawPlayer(p);
    drawVignette();

    ctx.restore();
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
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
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
    ctx.fillStyle = isLava ? '#c93a16' : '#222229';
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

function drawHUD(viewport) {
    if (viewport.rotated) {
        const cx = viewport.x + viewport.w / 2;
        const cy = viewport.y + viewport.h / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI);
        ctx.translate(-cx, -cy);
        drawHUDContent(viewport);
        ctx.restore();
        return;
    }
    drawHUDContent(viewport);
}

function drawHUDContent(viewport) {
    const s = viewport.scale;
    ctx.textAlign = 'left';
    ctx.font = `900 ${Math.round(26 * s)}px sans-serif`;
    ctx.fillStyle = '#fff';
    ctx.fillText(`LV ${G.currentLevel + 1}`, viewport.hudX, viewport.hudY + 20 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = `${Math.round(15 * s)}px sans-serif`;
    const modeLabel = G.mode === 'coop' ? `P${viewport.playerNum}  ` : '';
    ctx.fillText(`${modeLabel}${G.level.name || ''}`, viewport.hudX, viewport.hudY + 42 * s);

    ctx.textAlign = 'center';
    ctx.font = `900 ${Math.round(28 * s)}px sans-serif`;
    ctx.fillStyle = '#fff';
    ctx.fillText(`\uD83D\uDC80 ${G.levelDeaths}`, viewport.x + viewport.w / 2, viewport.hudY + 24 * s);

    const t = (performance.now() - G.levelStartTime) / 1000;
    ctx.textAlign = 'right';
    ctx.font = `900 ${Math.round(20 * s)}px sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText(`${t.toFixed(1)}s`, viewport.x + viewport.w - 18, viewport.hudY + 18 * s);
}

function drawSplitLine() {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, canvas.height / 2 - 2, canvas.width, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(0, 0, canvas.width, CONTROL_STRIP);
    ctx.fillRect(0, canvas.height - CONTROL_STRIP, canvas.width, CONTROL_STRIP);
}

function drawTouchControls() {
    const players = G.mode === 'coop' ? [1, 2] : [1];
    for (const num of players) {
        const layout = getTouchLayout(num);
        drawTouchButton(layout.left, touchButtons[num].left, num);
        drawTouchButton(layout.right, touchButtons[num].right, num);
        drawTouchButton(layout.jump, touchButtons[num].jump, num);
    }
}

function drawTouchButton(button, pressed, playerNum) {
    const color = playerNum === 1 ? '255,122,24' : '166,75,255';
    const angle = iconAngle(button.icon) + (G.mode === 'coop' && playerNum === 2 ? Math.PI : 0);
    ctx.save();
    ctx.translate(button.x, button.y);
    ctx.rotate(angle);

    pentagonPath(0, 0, button.r);
    ctx.fillStyle = `rgba(${color},${pressed ? 0.42 : 0.16})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(${color},${pressed ? 0.95 : 0.58})`;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = `rgba(${color},${pressed ? 0.22 : 0.08})`;
    pentagonPath(0, button.r * 0.08, button.r * 0.72);
    ctx.fill();
    ctx.restore();
}

function iconAngle(icon) {
    if (icon === 'left') return -Math.PI / 2;
    if (icon === 'right') return Math.PI / 2;
    return 0;
}

function pentagonPath(x, y, r) {
    const tipY = y - r * 0.98;
    const shoulderY = y - r * 0.34;
    const hipY = y + r * 0.58;
    const baseY = y + r * 0.84;
    ctx.beginPath();
    ctx.moveTo(x, tipY);
    ctx.quadraticCurveTo(x + r * 0.34, y - r * 0.78, x + r * 0.88, shoulderY);
    ctx.quadraticCurveTo(x + r * 0.82, y + r * 0.22, x + r * 0.48, hipY);
    ctx.quadraticCurveTo(x + r * 0.28, baseY, x, baseY);
    ctx.quadraticCurveTo(x - r * 0.28, baseY, x - r * 0.48, hipY);
    ctx.quadraticCurveTo(x - r * 0.82, y + r * 0.22, x - r * 0.88, shoulderY);
    ctx.quadraticCurveTo(x - r * 0.34, y - r * 0.78, x, tipY);
    ctx.closePath();
}

