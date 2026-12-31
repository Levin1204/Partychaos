'use strict';
// Everything stays in the browser of this device.
const KEY = 'partychaos', OLD_KEY = 'gruppenchaos'; // the former name of the app

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const starter = ({ since, changed, ...g }) => ({ ...g, id: newId(), image: '' });

/** Before version 10 the points of a duel were saved but not used: every win gave one. Group games had a fixed number of rounds. */
function pointsPerRound(saved) {
  const byId = Object.fromEntries(saved.games.map(g => [g.id, g]));
  for (const g of [...saved.games, ...(saved.party?.games || [])]) { if (g.type === 'duel') g.points = 1; delete g.rounds; }
  for (const x of saved.party?.picks || []) { if (byId[x.id] && withVariant(byId[x.id], x.variant).type === 'duel') x.points = 1; }
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY));
    if (saved && Array.isArray(saved.games)) {
      for (const { name, variants, rules } of STARTER_GAMES.filter(g => g.changed > (saved.collection || 1))) {
        const old = saved.games.find(g => g.name === name && !g.variants?.length);
        if (old) Object.assign(old, { variants, rules });
      }
      const gone = DROPPED_GAMES.filter(g => g.dropped > (saved.collection || 1)).map(g => g.name);
      saved.games = saved.games.filter(g => !gone.includes(g.name));
      saved.games.push(...STARTER_GAMES.filter(g => (g.since || 1) > (saved.collection || 1)).map(starter));
      if ((saved.collection || 1) < 10) pointsPerRound(saved);
      saved.collection = COLLECTION;
      return saved;
    }
  } catch { /* unreadable or blocked: start fresh */ }
  return { games: STARTER_GAMES.map(starter), collection: COLLECTION, lastPlayers: [], party: null };
}

/** false: the storage is full or blocked */
function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}

/** Tells a full storage from one that is blocked altogether. */
function storageWorks() {
  try { localStorage.setItem('partychaos-test', ''); return true; } catch { return false; }
}

/** Shrinks a photo so that a whole collection fits into the storage. */
async function shrinkImage(file, max = 720) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const f = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * f));
    c.height = Math.max(1, Math.round(img.naturalHeight * f));
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); // JPEG has no transparency
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.72);
  } finally { URL.revokeObjectURL(url); }
}
