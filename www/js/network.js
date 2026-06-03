// network.js - lightweight LAN multiplayer via WebRTC data channel.

import { G } from './state.js';
import { setRemoteInput } from './input.js';

let pc = null;
let dc = null;
let isHost = false;
let onStatus = () => { };
let roomCode = '----';
let roomMaxPlayers = 2;

const RTC_CFG = {
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

function b64Encode(str) {
    return btoa(unescape(encodeURIComponent(str)));
}

function b64Decode(str) {
    return decodeURIComponent(escape(atob(str)));
}

function encodeSignal(desc) {
    return b64Encode(JSON.stringify(desc));
}

function decodeSignal(code) {
    return JSON.parse(b64Decode(code.trim()));
}

function makeRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
}

function makePacket(type, code, payload) {
    return `ROOM-${code}|${type}|${payload}`;
}

function parsePacket(packet) {
    const raw = String(packet || '').trim();
    const parts = raw.split('|');
    if (parts.length < 3 || !parts[0].startsWith('ROOM-')) {
        throw new Error('Invalid packet format');
    }
    return {
        room: parts[0].replace('ROOM-', '').toUpperCase(),
        type: parts[1],
        payload: parts.slice(2).join('|'),
    };
}

function setStatus(status, text) {
    G.net.status = status;
    onStatus(status, text);
}

function cleanup() {
    if (dc) {
        try { dc.close(); } catch (e) { }
    }
    if (pc) {
        try { pc.close(); } catch (e) { }
    }
    dc = null;
    pc = null;
    isHost = false;
    G.net.latestSnapshot = null;
    setStatus('idle', 'Offline');
}

function waitIceComplete(targetPc) {
    return new Promise(resolve => {
        if (!targetPc || targetPc.iceGatheringState === 'complete') {
            resolve();
            return;
        }
        const onState = () => {
            if (targetPc.iceGatheringState === 'complete') {
                targetPc.removeEventListener('icegatheringstatechange', onState);
                resolve();
            }
        };
        targetPc.addEventListener('icegatheringstatechange', onState);
    });
}

function wireDataChannel(channel) {
    dc = channel;
    dc.onopen = () => setStatus('connected', 'Connected');
    dc.onclose = () => setStatus('idle', 'Disconnected');
    dc.onerror = () => setStatus('idle', 'Connection error');
    dc.onmessage = ev => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch (e) { return; }
        if (msg.type === 'input' && isHost) {
            setRemoteInput(msg.player || 2, msg.input || {});
        } else if (msg.type === 'state' && !isHost) {
            G.net.latestSnapshot = msg.snapshot || null;
        }
    };
}

export function initNetworking(statusCb) {
    onStatus = statusCb || (() => { });
}

export async function createHostOffer() {
    cleanup();
    isHost = true;
    setStatus('signaling', 'Creating host offer...');

    pc = new RTCPeerConnection(RTC_CFG);
    wireDataChannel(pc.createDataChannel('devilsduo', { ordered: true }));

    pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') setStatus('connected', 'Connected');
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
            setStatus('idle', 'Disconnected');
        }
    };

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await waitIceComplete(pc);

    setStatus('signaling', `Room ${roomCode} created. Share host packet.`);
    return makePacket('OFFER', roomCode, encodeSignal(pc.localDescription));
}

export async function hostApplyAnswer(answerCode) {
    if (!pc) throw new Error('Host connection not initialized.');
    const parsed = parsePacket(answerCode);
    if (parsed.room !== roomCode || parsed.type !== 'ANSWER') {
        throw new Error('Room code/type mismatch');
    }
    const answer = decodeSignal(parsed.payload);
    await pc.setRemoteDescription(answer);
    setStatus('signaling', 'Answer accepted. Waiting for peer...');
}

export async function joinWithOffer(offerCode) {
    cleanup();
    isHost = false;
    setStatus('signaling', 'Joining host...');

    pc = new RTCPeerConnection(RTC_CFG);
    pc.ondatachannel = ev => wireDataChannel(ev.channel);

    pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') setStatus('connected', 'Connected');
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
            setStatus('idle', 'Disconnected');
        }
    };

    const parsed = parsePacket(offerCode);
    if (parsed.type !== 'OFFER') throw new Error('Expected host offer packet');
    roomCode = parsed.room;
    const offer = decodeSignal(parsed.payload);
    await pc.setRemoteDescription(offer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await waitIceComplete(pc);

    setStatus('signaling', `Joined room ${roomCode}. Share join packet.`);
    return makePacket('ANSWER', roomCode, encodeSignal(pc.localDescription));
}

export function configureRoom(maxPlayers = 2) {
    roomCode = makeRoomCode();
    roomMaxPlayers = Math.max(2, Math.min(4, Number(maxPlayers) || 2));
    G.net.roomCode = roomCode;
    G.net.maxPlayers = roomMaxPlayers;
}

export function getRoomInfo() {
    return { roomCode, maxPlayers: roomMaxPlayers };
}

export function sendInput(playerNum, input) {
    if (!dc || dc.readyState !== 'open') return;
    dc.send(JSON.stringify({ type: 'input', player: playerNum, input }));
}

export function sendStateSnapshot(snapshot) {
    if (!dc || dc.readyState !== 'open') return;
    dc.send(JSON.stringify({ type: 'state', snapshot }));
}

export function isConnected() {
    return !!dc && dc.readyState === 'open';
}

export function closeNetwork() {
    cleanup();
}
