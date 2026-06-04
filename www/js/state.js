// state.js - shared mutable game state + generic geometry helpers

// Central game state object, mutated by the rest of the modules.
export const G = {
    state: 'menu',       // menu | levelselect | playing | paused | levelcomplete | gamecomplete
    mode: 'single',      // single | coop
    currentLevel: 0,
    level: null,         // active runtime level (deep copy of a LEVELS entry)
    players: [],
    levelStartTime: 0,
    levelDeaths: 0,
    deathFlash: 0,       // >0 means flashing/resetting
    winHoldTime: 0,      // time both players have been inside the door
};

export function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Platforms a player can currently collide against.
export function collidablePlatforms() {
    return G.level.platforms.filter(p => !p.gone);
}
