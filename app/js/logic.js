// Rules of the game evening. No access to the page or the storage, so everything here can be tested on its own.

export function shuffle(list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Spreads the players at random; the sizes of the groups differ by one at most. `avoid`: names of the previous game. */
export function makeGroups(playerIds, count, names, avoid = [], random = Math.random) {
  const fresh = names.filter(n => !avoid.includes(n.name));
  const picked = shuffle(fresh.length >= count ? fresh : names, random).slice(0, count);
  const groups = picked.map(n => ({ name: n.name, emoji: n.emoji, players: [] }));
  shuffle(playerIds, random).forEach((id, i) => groups[i % count].players.push(id));
  return shuffle(groups, random);
}

/** One player of every group per round. Everybody plays; in smaller groups a random player plays a second time. */
export function makeMatches(groups, random = Math.random) {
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

/** Points per group. Duel: won rounds. Group game: the fixed points for the winner. */
export function groupScores(game, groupCount, winners) {
  const scores = Array(groupCount).fill(0);
  winners.forEach(w => { scores[w] += game.type === 'group' ? game.points : 1; });
  return scores;
}

/** Sum of all finished games per player, best first. Equal points share a place (1, 2, 2, 4). */
export function ranking(players, results) {
  const total = Object.fromEntries(players.map(p => [p.id, 0]));
  results.forEach(r => r.groups.forEach((g, i) => g.players.forEach(id => { total[id] += r.scores[i]; })));
  const list = players.map(p => ({ ...p, points: total[p.id] }))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'de'));
  list.forEach((p, i) => { p.place = i && list[i - 1].points === p.points ? list[i - 1].place : i + 1; });
  return list;
}

/** Starts the next game: new groups and, for duels, the pairings. */
export function startGame(party, names, random = Math.random) {
  const last = party.results[party.results.length - 1];
  const game = party.games[party.results.length];
  const groups = makeGroups(party.players.map(p => p.id), party.groupCount, names, last ? last.groups.map(g => g.name) : [], random);
  party.current = { groups, matches: game.type === 'duel' ? makeMatches(groups, random) : [[]], winners: [] };
  party.screen = 'groups';
}

export const isDecided = party => party.current.winners.length === party.current.matches.length;

/** Books the finished game. */
export function finishGame(party) {
  const game = party.games[party.results.length];
  const { groups, winners } = party.current;
  party.results.push({ game: game.name, emoji: game.emoji, groups, scores: groupScores(game, groups.length, winners) });
  party.current = null;
  party.screen = 'result';
}
