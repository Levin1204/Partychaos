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

/** Spreads the players at random; the sizes of the groups differ by one at most. `previous`: groups whose names and order stay. */
function makeGroups(playerIds, count, names, previous = null, random = Math.random) {
  const picked = previous || shuffle(names, random).slice(0, count);
  const groups = picked.map(n => ({ name: n.name, emoji: n.emoji, players: [] }));
  const order = shuffle(groups, random); // so that the larger groups are not always the same ones
  shuffle(playerIds, random).forEach((id, i) => order[i % count].players.push(id));
  return groups;
}

/** One player of every group per round. Everybody plays; in smaller groups a random player plays a second time. */
function makeMatches(groups, random = Math.random) {
  const rounds = Math.max(...groups.map(g => g.players.length));
  const orders = groups.map(g => {
    const order = shuffle(g.players, random);
    while (order.length < rounds) {
      const others = g.players.filter(id => id !== order[order.length - 1]); // not twice in a row
      order.push(shuffle(others.length ? others : g.players, random)[0]);
    }
    return order;
  });
  return Array.from({ length: rounds }, (_, r) => orders.map(o => o[r]));
}

/** The game as its chosen variant plays it. */
const withVariant = (game, variant = 0) => ({ ...game, ...game.rules?.[game.variants?.[variant]] });

/** Group games: the host sets the number of rounds, and nobody in particular plays them. */
const groupRounds = game => Array.from({ length: game.rounds || 1 }, () => []);

/** Points per group. Duel: won rounds. Group game: the fixed points for every won round.
 *  An entry of `winners` is one group, or a list of groups where everybody who succeeds scores (`game.multi`). */
function groupScores(game, groupCount, winners) {
  const scores = Array(groupCount).fill(0);
  winners.flat().forEach(w => { scores[w] += game.type === 'group' ? game.points : 1; });
  return scores;
}

/**
 * Rough length of a game. `game.minutes` holds for 10 players: a duel then has 5 rounds (two groups), a group game its usual rounds.
 * Duels grow with the rounds that the groups need, group games with the players and the chosen rounds.
 */
const DEFAULT_MINUTES = 10;
function estimateMinutes(game, playerCount, groupCount, rounds = game.rounds || 1) {
  const factor = game.type === 'duel' ? Math.ceil(playerCount / groupCount) / 5 : playerCount / 10 * rounds / (game.rounds || 1);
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

/** Starts the next game: the players are mixed again, the group names stay for the whole party. For duels also the pairings. */
function startGame(party, names, random = Math.random) {
  const last = party.results[party.results.length - 1];
  const game = party.games[party.results.length];
  const groups = makeGroups(party.players.map(p => p.id), party.groupCount, names, last ? last.groups : null, random);
  party.current = { groups, matches: game.type === 'duel' ? makeMatches(groups, random) : groupRounds(game), winners: [] };
  party.screen = 'groups';
}

/** Plays the game just finished once more: same groups, new pairings. `base` keeps the points won so far. */
function replayGame(party, random = Math.random) {
  const { groups, scores } = party.results.pop(), game = party.games[party.results.length];
  party.current = { groups, matches: game.type === 'duel' ? makeMatches(groups, random) : groupRounds(game), winners: [], base: scores };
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

const isDecided = party => party.current.winners.length === party.current.matches.length;

/** Books the finished game. */
function finishGame(party) {
  const game = party.games[party.results.length];
  party.results.push({ game: game.name, emoji: game.emoji, groups: party.current.groups, scores: currentScores(party) });
  party.current = null;
  party.screen = 'result';
}
