// light to heavy. dev: width, height, device pixel ratio, mobile. q: 0 low, 1 medium, 2 high (fixed, so automatic quality can't change the load)
const P = [896, 414, 3, 1], M = [1440, 900, 2, 0];
module.exports = {
  duel: { mode: 'duel', stage: 'dojo', dev: P }, ffa: { mode: 'ffa', stage: 'meadow', dev: P }, zone: { mode: 'zone', stage: 'forge', dev: P }, infect: { mode: 'infect', stage: 'station', dev: P }, flag: { mode: 'flag', stage: 'gorge', dev: P }, royale: { mode: 'royale', stage: 'oldtown', dev: P }, dark: { mode: 'dark', stage: 'woods', dev: P }, gift: { mode: 'gift', stage: 'fair', dev: P }, mac: { mode: 'royale', stage: 'oldtown', dev: M, q: 2 },
  lake: { mode: 'ffa', stage: 'lake', dev: P }, market: { mode: 'ffa', stage: 'market', dev: P }, scales: { mode: 'ffa', stage: 'scales', dev: P }, throne: { mode: 'king', stage: 'throne', dev: P }, root: { mode: 'royale', stage: 'worldroot', dev: P }, harbor: { mode: 'flag', stage: 'harbor', dev: P },
};
