'use strict';
// Rules of the game evening. No access to the page or the storage, so everything here can be tested on its own.

function shuffle(list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** How often two players were in the same group, and how often they faced each other in a duel, by "a|b" in both directions. The last game weighs a little more. */
function meetings(results) {
  const together = {}, against = {}, extra = {}, add = (map, a, b, n) => { map[`${a}|${b}`] = (map[`${a}|${b}`] || 0) + n; };
  results.forEach((r, i) => {
    const n = i === results.length - 1 ? 1.5 : 1;
    for (const g of r.groups) for (const a of g.players) for (const b of g.players) if (a !== b) add(together, a, b, n);
    const turns = {};
    for (const m of r.matches || []) for (const a of m) { turns[a] = (turns[a] || 0) + 1; for (const b of m) if (a !== b) add(against, a, b, 1); }
    for (const a in turns) extra[a] = (extra[a] || 0) + turns[a] - 1;
  });
  return { together, against, extra };
}

/**
 * Spreads the players; the sizes of the groups differ by one at most. `previous`: groups whose names and order stay.
 * `results`: the games so far. Of many random spreads, each improved by swapping players, the one wins where the fewest have already been together,
 * so that sooner or later everybody plays with everybody. The first game is purely random.
 */
function makeGroups(playerIds, count, names, previous = null, random = Math.random, results = []) {
  const picked = previous ? previous.slice(0, count) : shuffle(names, random).slice(0, count);
  const { together } = meetings(results), cost = (a, b) => { const n = together[`${a}|${b}`] || 0; return n && n ** 2 + 3; }; // the 3 favours pairs that never met
  let best = null, least = Infinity;
  for (let attempt = 0; attempt < (results.length ? (playerIds.length > 20 ? 10 : 24) : 1) && least > 0; attempt++) {
    const spread = Array.from({ length: count }, () => []), order = shuffle(spread, random); // so that the larger groups are not always the same ones
    shuffle(playerIds, random).forEach((id, i) => order[i % count].push(id));
    const load = (id, group, without) => group.reduce((sum, x) => (x === id || x === without ? sum : sum + cost(id, x)), 0);
    for (let better = results.length > 0; better;) {
      better = false;
      for (const A of spread) for (const B of spread) if (A !== B) for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) {
        const a = A[i], b = B[j];
        if (load(a, B, b) + load(b, A, a) < load(a, A) + load(b, B) - 1e-9) { A[i] = b; B[j] = a; better = true; }
      }
    }
    const sum = spread.reduce((s, g) => s + g.reduce((t, id) => t + load(id, g), 0), 0);
    if (sum < least) { least = sum; best = spread; }
  }
  return picked.map((n, i) => ({ name: n.name, emoji: n.emoji, players: shuffle(best[i], random) }));
}

/** One player of every group per round. Everybody plays; in smaller groups somebody plays a second time. New opponents and those who had no extra turn yet come first. */
function makeMatches(groups, random = Math.random, results = []) {
  const rounds = Math.max(...groups.map(g => g.players.length)), { against, extra } = meetings(results);
  const draw = () => {
    const orders = groups.map(g => {
      const order = shuffle(g.players, random);
      while (order.length < rounds) {
        const others = g.players.filter(id => id !== order[order.length - 1]); // not twice in a row
        order.push(shuffle(others.length ? others : g.players, random)[0]);
      }
      return order;
    });
    return Array.from({ length: rounds }, (_, r) => orders.map(o => o[r]));
  };
  const cost = matches => {
    const turns = {};
    let sum = 0;
    for (const m of matches) m.forEach((a, i) => {
      for (const b of m.slice(i + 1)) sum += (against[`${a}|${b}`] || 0) ** 2 * 2;
      if (turns[a]) sum += extra[a] || 0;
      turns[a] = true;
    });
    return sum;
  };
  let best = draw(), least = cost(best);
  for (let i = 0; i < 150 && least > 0; i++) { const next = draw(), c = cost(next); if (c < least) { best = next; least = c; } }
  return best;
}

/** The game as its chosen variant plays it. */
const withVariant = (game, variant = 0) => ({ ...game, ...game.rules?.[game.variants?.[variant]] });

/** A field that came later than the saved game: taken from the game of the same name that comes with the app. */
function extra(game, key) {
  const own = STARTER_GAMES.find(g => g.name === game.name);
  return game[key] ?? (own && withVariant(own, game.variant)[key]);
}

/** 'Pappbecher: 10 pro Gruppe' -> { name, count, per } */
function parseMaterial(text) {
  const [, name, count, per] = /^(.*?)(?::\s*(\d+)\s*(?:pro\s+(Spieler|Gruppe))?.*)?$/i.exec(text.trim());
  return { name: name.trim(), count: count ? Number(count) : 0, per: (per || '').toLowerCase() };
}
const materialNames = game => (extra(game, 'materials') || []).map(t => parseMaterial(t).name);
/** What is missing for a game. `have`: the names of what is there, or null if that does not matter. */
const missing = (game, have) => (have ? materialNames(game).filter(n => !have.some(x => x.toLowerCase() === n.toLowerCase())) : []);

/** Everything a party needs. Things are used again in the next game, so the largest amount counts; what gets broken is needed on top. `count` 0: no amount given. */
function materialList(games, playerCount, groupCount) {
  const list = new Map();
  for (const g of games) for (const text of extra(g, 'materials') || []) {
    const { name, count, per } = parseMaterial(text), n = count * (per === 'spieler' ? playerCount : per === 'gruppe' ? groupCount : 1);
    const x = list.get(name.toLowerCase()) || { name, keep: 0, broken: 0, games: [] };
    if ((extra(g, 'usedUp') || []).includes(name)) x.broken += n; else x.keep = Math.max(x.keep, n);
    x.games.push(g.name);
    list.set(name.toLowerCase(), x);
  }
  return [...list.values()].map(({ name, keep, broken, games: used }) => ({ name, count: keep + broken, games: used }));
}

/** A party of about `minutes`: random games for which everything is there, duels and group games in turn. `length` tells how long a game takes. */
function suggestGames(games, minutes, length, have = null, random = Math.random) {
  const fitting = shuffle(games.filter(g => !missing(g, have).length), random), list = [];
  let left = minutes;
  while (fitting.length) {
    const last = list[list.length - 1], other = fitting.filter(g => g.type !== last?.type), pool = other.length ? other : fitting;
    const next = pool.find(g => length(g) <= left + 3) || fitting.find(g => length(g) <= left + 3);
    if (!next && list.length) break;
    const game = next || fitting.reduce((a, b) => (length(b) < length(a) ? b : a));
    list.push(game); left -= length(game); fitting.splice(fitting.indexOf(game), 1);
    if (left < 3) break;
  }
  return list;
}

/** Points per group. Every won round gives the points that the host has set for the game.
 *  An entry of `winners` is one group, or a list of groups where everybody who succeeds scores (`game.multi`). */
function groupScores(game, groupCount, winners) {
  const scores = Array(groupCount).fill(0);
  winners.flat().forEach(w => { scores[w] += game.points ?? 1; });
  return scores;
}

/**
 * Rough length of a game. `game.minutes` holds for 10 players: a duel then has 5 rounds (two groups).
 * Duels grow with the rounds that the groups need, group games with the players, as their number of rounds is open.
 */
const DEFAULT_MINUTES = 10;
function estimateMinutes(game, playerCount, groupCount) {
  const factor = game.type === 'duel' ? Math.ceil(playerCount / groupCount) / 5 : playerCount / 10;
  return Math.max(1, Math.round((game.minutes || DEFAULT_MINUTES) * factor));
}

/** Sum of all finished games per player, best first. Equal points share a place (1, 2, 2, 4). */
function ranking(players, results) {
  const total = Object.fromEntries(players.map(p => [p.id, 0]));
  results.forEach(r => r.groups.forEach((g, i) => g.players.forEach(id => { total[id] += r.scores[i]; })));
  const list = players.map(p => ({ ...p, points: total[p.id] }))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'de'));
  list.forEach((p, i) => { p.place = i && list[i - 1].points === p.points ? list[i - 1].place : i + 1; });
  return list;
}

/** Those who take part right now; who left keeps the points and the place in the ranking. */
const active = party => party.players.filter(p => !p.gone);

/** Starts the next game: the players are mixed again, the group names stay for the whole party. For duels also the pairings. */
function startGame(party, names, random = Math.random) {
  const ids = active(party).map(p => p.id), game = party.games[party.results.length];
  // if players left, there may be fewer groups for a while; the first names come back as soon as there are enough again
  const teams = party.results.reduce((a, r) => (r.groups.length > (a?.length || 0) ? r.groups : a), null);
  const groups = makeGroups(ids, Math.min(party.groupCount, ids.length), names, teams, random, party.results);
  party.current = { groups, matches: game.type === 'duel' ? makeMatches(groups, random, party.results) : [], winners: [] };
  party.screen = 'groups';
}

/** Plays the game just finished once more: same groups, new pairings. `base` keeps the points won so far, `earlier` the pairings. */
function replayGame(party, random = Math.random) {
  const last = party.results[party.results.length - 1], game = party.games[party.results.length - 1];
  const matches = game.type === 'duel' ? makeMatches(last.groups, random, party.results) : [];
  party.results.pop();
  party.current = { groups: last.groups, matches, winners: [], base: last.scores, earlier: last.matches || [] };
  party.screen = 'play';
}

/** Points of the running game, with those of the rounds before a replay. */
function currentScores(party) {
  const { groups, winners, base } = party.current;
  return groupScores(party.games[party.results.length], groups.length, winners).map((s, i) => s + (base ? base[i] : 0));
}

/** Drops the running game. In a replay only the replay is lost. */
function cancelGame(party) {
  if (party.current && party.current.base) { party.current.winners = []; finishGame(party); }
  party.current = null;
}

/** A duel is over when everybody has played. Group games go on until the host ends them. */
const isDecided = party => party.games[party.results.length].type === 'duel' && party.current.winners.length === party.current.matches.length;

/** Books the finished game. */
function finishGame(party) {
  const game = party.games[party.results.length];
  party.results.push({ game: game.name, emoji: game.emoji, groups: party.current.groups, scores: currentScores(party), matches: [...(party.current.earlier || []), ...party.current.matches.slice(0, party.current.winners.length)] });
  party.current = null;
  party.screen = 'result';
}

/** What stays of a party when it is over. */
const summary = (party, date) => ({ date, games: party.results.map(r => `${r.emoji} ${r.game}`), ranking: ranking(party.players, party.results).map(({ name, points, place }) => ({ name, points, place })) });
