// Rules on their own, then a whole party played through the real page. Open via  python3 -m http.server  in the project folder.
const out = []; let bad = 0;
const ok = (c, t) => { if (!c) bad++; out.push(`${c ? 'ok' : 'FAIL'}  ${t}`); };
const KEY = 'partychaos', OLD = 'gruppenchaos', backup = localStorage.getItem(KEY), oldBackup = localStorage.getItem(OLD);
try {
  ok(GROUP_NAMES.length === 50 && new Set(GROUP_NAMES.map(n => n.name)).size === 50 && GROUP_NAMES.every(n => n.emoji && n.name), '50 different group names with an icon');
  let sizes = true, all = true, everyone = true, extraOk = true, row = true, own = true;
  for (let n = 2; n <= 20; n++) for (let g = 2; g <= n; g++) for (let k = 0; k < 15; k++) {
    const ids = Array.from({ length: n }, (_, i) => 'p' + i), groups = makeGroups(ids, g, GROUP_NAMES), s = groups.map(x => x.players.length), m = makeMatches(groups);
    if (Math.max(...s) - Math.min(...s) > 1 || groups.length !== g) sizes = false;
    if (groups.flatMap(x => x.players).sort().join() !== [...ids].sort().join()) all = false;
    if (m.length !== Math.ceil(n / g)) sizes = false;
    groups.forEach((x, i) => {
      const seq = m.map(r => r[i]);
      if (new Set(seq).size !== x.players.length) everyone = false;
      if (seq.some(id => !x.players.includes(id))) own = false;
      if (seq.length - x.players.length > 1) extraOk = false;
      if (x.players.length > 1 && seq.some((id, j) => j && id === seq[j - 1])) row = false;
    });
  }
  ok(sizes, 'groups differ by one player at most, 2 to 20 players'); ok(all, 'every player is in exactly one group');
  ok(everyone, 'everybody plays'); ok(own, 'players only play for their group'); ok(extraOk, 'at most one player plays twice'); ok(row, 'nobody plays twice in a row');
  const first = new Set(); for (let i = 0; i < 200; i++) first.add(makeGroups(['a', 'b', 'c', 'd'], 2, GROUP_NAMES).find(g => g.players.includes('a')).players.sort().join());
  ok(first.size === 3, 'groups are mixed at random');
  const prev = makeGroups(['a', 'b', 'c'], 2, GROUP_NAMES), larger = new Set(); for (let i = 0; i < 200; i++) larger.add(makeGroups(['a', 'b', 'c'], 2, GROUP_NAMES, prev).findIndex(g => g.players.length === 2));
  ok(larger.size === 2, 'the larger group changes although the names stay');
  ok(groupScores({ type: 'duel' }, 2, [0, 0, 1, 0, 0, 1, 0]).join() === '5,2', 'duel: 5 and 2 won rounds give 5 and 2 points');
  ok(groupScores({ type: 'group', points: 7 }, 3, [2]).join() === '0,0,7', 'group game: the winner gets the fixed points');
  ok(groupScores({ type: 'duel', points: 3 }, 2, [0, [0, 1], []]).join() === '6,3', 'the host sets the points of a duel too');
  { const d = { type: 'duel' }, t = { type: 'group', minutes: 12 };
    ok([estimateMinutes(d, 10, 2), estimateMinutes(d, 20, 2), estimateMinutes(d, 14, 3), estimateMinutes(t, 10, 2), estimateMinutes(t, 5, 2), estimateMinutes({ type: 'group', minutes: 1 }, 2, 2)].join() === '10,20,10,12,6,1', 'length: 10 players take 10 minutes, more players take longer'); }
  const rk = ranking(['a', 'b', 'c', 'd'].map(x => ({ id: x, name: x })), [{ groups: [{ players: ['a', 'b'] }, { players: ['c', 'd'] }], scores: [5, 2] }, { groups: [{ players: ['a', 'c'] }, { players: ['b', 'd'] }], scores: [3, 0] }]);
  ok(rk.map(x => `${x.place}${x.id}${x.points}`).join() === '1a8,2b5,2c5,4d2', 'ranking per person, equal points share a place');

  // fair mixing: play whole evenings and count who was with whom
  const evening = (n, g, k, type = 'group') => { const party = { players: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'p' + i })), groupCount: g, games: Array.from({ length: k }, () => ({ name: 'x', type })), results: [] };
    for (let i = 0; i < k; i++) { startGame(party, GROUP_NAMES); party.current.winners = party.current.matches.map(() => 0); finishGame(party); } return party; };
  const never = p => { const m = meetings(p.results).together; let c = 0; for (const a of p.players) for (const b of p.players) if (a.id < b.id && !m[`${a.id}|${b.id}`]) c++; return c; };
  { let left = 0, sizesOk = true, namesOk = true, twice = 0; for (let i = 0; i < 8; i++) { left += never(evening(4, 2, 3)) + never(evening(8, 2, 4)); const p = evening(9, 2, 4); for (const r of p.results) { if (Math.abs(r.groups[0].players.length - r.groups[1].players.length) !== 1) sizesOk = false; if (r.groups.map(g => g.name).join() !== p.results[0].groups.map(g => g.name).join()) namesOk = false; }
      const d = evening(6, 2, 3, 'duel'), seen = {}; for (const r of d.results) for (const m of r.matches) { const k = [...m].sort().join(); if (seen[k]) twice++; seen[k] = 1; } }
    ok(left === 0, 'after 3 games with 4 and 4 games with 8 players everybody was with everybody'); ok(sizesOk && namesOk, 'fair mixing keeps sizes and names'); ok(twice <= 8, `duels: rarely the same opponents (${twice} of 72)`); }
  { const p = evening(5, 2, 2); p.games.push({ name: 'x', type: 'duel' }); p.players[0].gone = true; p.players.push({ id: 'new', name: 'new' }); startGame(p, GROUP_NAMES); const ids = p.current.groups.flatMap(g => g.players);
    ok(!ids.includes('p0') && ids.includes('new') && ids.length === 5, 'who left is not mixed in, who came is'); ok(ranking(p.players, p.results).length === 6, 'who left stays in the ranking');
    for (const x of p.players.slice(1, 4)) x.gone = true; p.groupCount = 4; startGame(p, GROUP_NAMES); ok(p.current.groups.length === 2 && p.current.groups.every(g => g.players.length === 1), 'fewer groups if too few are left'); }
  ok(JSON.stringify(['Pappbecher: 10 pro Gruppe', 'Trinkhalme: 1 pro Spieler', 'Glas: 1', 'Tisch', ' Ball:3 '].map(parseMaterial).map(x => [x.name, x.count, x.per])) === '[["Pappbecher",10,"gruppe"],["Trinkhalme",1,"spieler"],["Glas",1,""],["Tisch",0,""],["Ball",3,""]]', 'material lines are understood');
  { const by = n => STARTER_GAMES.find(g => g.name === n), list = materialList([by('Becher-Turm'), by('Trötenalarm'), by('Becher kaputt machen'), by('Armdrücken')], 9, 2), n = x => list.find(y => y.name === x)?.count;
    ok(n('Pappbecher') === 29 && n('Partytröten') === 9 && n('Tisch') === 0, 'material of the party: the largest amount, plus what gets broken'); ok(missing({ name: 'Armdrücken' }, ['Schere']).join() === 'Tisch' && !missing(by('Armdrücken'), null).length, 'missing material, also for games saved before');
    ok(extra({ ...withVariant(by('Becher kaputt machen'), 1), scene: undefined, variant: 1 }, 'scene') === 'crushTeam', 'a variant has its own cartoon');
    let good = true; for (let i = 0; i < 40; i++) { const m = [30, 60, 90, 120][i % 4], s = suggestGames(STARTER_GAMES, m, () => 10); if (s.length !== m / 10 || new Set(s).size !== s.length) good = false; if (suggestGames(STARTER_GAMES, 60, () => 10, []).some(g => materialNames(g).length)) good = false; } ok(good, 'suggested parties are as long as wanted and need only what is there'); }
  { let good = true; for (const g of STARTER_GAMES) for (const v of g.variants || [0]) { const x = withVariant(g, g.variants ? g.variants.indexOf(v) : 0), c = cartoon(extra(x, 'scene'), { type: x.type }); for (let t = 0; t < 16; t += 1.7) c.at(t); if (c.steps.length < 3 || /NaN|undefined/.test(c.innerHTML)) { good = false; out.push('note  ' + g.name); } }
    ok(good && STARTER_GAMES.every(g => g.scene && g.materials), 'every game has a cartoon and its material'); ok(cartoon('nope', { type: 'group', emoji: '<i>' }).textContent.includes('<i>'), 'own games get a general cartoon'); }
  ok(WORDS.mime.length > 60 && new Set(WORDS.mime).size === WORDS.mime.length && new Set(WORDS.letters).size === WORDS.letters.length, 'words without repeats');

  // ---- through the page ----
  localStorage.removeItem(KEY); localStorage.removeItem(OLD);
  const f = document.getElementById('f'), wait = ms => new Promise(r => setTimeout(r, ms));
  const open = async () => { await new Promise(r => { f.onload = r; f.src = '../app/index.html?' + Math.random(); }); await wait(300); };
  const $$ = q => [...f.contentDocument.querySelectorAll(q)], st = () => JSON.parse(localStorage.getItem(KEY));
  const click = t => { const b = $$('button').find(x => x.textContent.includes(t) || x.getAttribute('aria-label') === t); if (!b) throw Error(`no button "${t}" in: ${f.contentDocument.body.innerText.slice(0, 200)}`); if (b.disabled) throw Error(`"${t}" disabled`); b.click(); };
  const toGames = () => { click('Weiter zum Material'); click('Weiter zu den Spielen'); };
  const start = () => { click('Weiter mit'); click('Party starten'); };
  const plus = (label, i = 0) => $$(`.stepper[aria-label="${label}"]`)[i].lastChild.click();
  const type = (q, v) => { const e = $$(q)[0]; e.value = v; e.dispatchEvent(new f.contentWindow.Event('input')); };
  const fits = t => ok(f.contentDocument.documentElement.scrollWidth <= 390, `fits the iPhone width: ${t}`);
  localStorage.setItem(OLD, JSON.stringify({ games: [{ id: 'x', name: 'Alt', emoji: '🎲', type: 'duel', points: 5, desc: '', image: '' }], lastPlayers: ['A'], party: null }));
  await open(); ok(st().games[0].name === 'Alt' && st().lastPlayers[0] === 'A', 'data saved under the former name of the app is taken over');
  ok(st().games.map(g => g.name).join() === ['Alt', ...STARTER_GAMES.filter(g => g.since).map(g => g.name)].join(), 'a saved collection gets the new games');
  { const s = st(); s.collection = 2; s.games.splice(2); localStorage.setItem(KEY, JSON.stringify(s)); await open(); ok(st().games.map(g => g.name).join() === ['Alt', ...STARTER_GAMES.filter(g => g.since).map(g => g.name)].join(), 'only games that are newer than the collection are added'); }
  click('Spiele verwalten'); click('Schleifenregen'); fits('editor with variants'); click('Spiel löschen'); click('Löschen'); await wait(50); await open(); ok(st().games.length === STARTER_GAMES.filter(g => g.since).length, 'a deleted new game does not come back');
  localStorage.removeItem(KEY); localStorage.removeItem(OLD);
  await open(); fits('start');
  ok(st().games.length === STARTER_GAMES.length, 'a new device starts with sample games');
  click('Spiele verwalten'); click('Neues Spiel'); click('Speichern'); ok(st().games.length === STARTER_GAMES.length, 'a game without a name is not saved');
  type('input[type=text]', '<b>Eierlauf</b>'); type('textarea', 'Mit Löffel & Ei'); click('Gruppenspiel'); plus('Punkte'); fits('editor');
  const cv = document.createElement('canvas'); cv.width = 3000; cv.height = 2000; cv.getContext('2d').fillRect(0, 0, 900, 900);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')), dt = new DataTransfer(); dt.items.add(new File([blob], 'x.png', { type: 'image/png' }));
  const fi = $$('input[type=file]')[0]; fi.files = dt.files; fi.dispatchEvent(new f.contentWindow.Event('change')); for (let i = 0; i < 80 && !$$('.photo img').length; i++) { await wait(100); await fetch('test.html?' + i); } // the request waits for real time in a headless browser
  if (!$$('.photo img').length) out.push('note  ' + f.contentDocument.getElementById('toast').textContent + ' files=' + fi.files.length);
  ok($$('.photo img').length === 1 && $$('input[type=text]')[0].value === '<b>Eierlauf</b>', 'photo is shown, the text stays');
  click('Speichern');
  const egg = st().games.at(-1); ok(egg.points === 3 && egg.type === 'group' && egg.image.startsWith('data:image/jpeg') && egg.image.length < 200000, 'new game saved with a shrunken photo');
  ok($$('.text b').at(-1).textContent === '<b>Eierlauf</b>' && !$$('.text b b').length, 'names are never read as HTML'); fits('collection');
  click('Zurück'); click('Neue Spielparty');
  { const names = () => st().party.players.map(x => x.name).join(); fits('known players');
    click('Familie Redel'); ok(names() === 'Sergej,Jana,Levin,Denny,Olivia', 'a tap on a family adds everybody');
    click('Jana'); ok(names() === 'Sergej,Levin,Denny,Olivia', 'a second tap takes a player out'); click('Familie Redel'); ok(names() === 'Sergej,Levin,Denny,Olivia,Jana', 'a tap on the family adds who is missing');
    click('Oma Merk'); click('Großeltern'); ok(st().party.players.length === 8 && names().endsWith('Oma Merk,Oma Redel,Opa Redel'), 'single players and grandparents'); fits('families chosen');
    click('Großeltern'); click('Familie Redel'); click('Oma Merk'); ok(names() === '', 'everybody can be taken out again');
    ok(new Set(KNOWN_PLAYERS.flatMap(g => g.players)).size === 14, '14 different known players'); }
  const add = n => { $$('input')[0].value = n; $$('form button')[0].click(); };
  for (let i = 1; i <= 14; i++) add('Spieler ' + i); add('spieler 3'); add('   ');
  ok(st().party.players.length === 14, '14 players, no duplicates or empty names'); fits('players');
  click('Weiter'); click('mehr'); ok(st().party.groupCount === 3, 'three groups'); fits('groups');
  toGames(); click('Schere'); click('Pantomime'); click('Eierlauf'); click('Armdr'); click('Armdr');
  plus('Punkte', 1); plus('Punkte', 1); fits('choice of games');
  start(); let p = st().party;
  ok(p.games.map(g => g.points).join() === '1,7,3' && st().games.find(g => g.name === 'Pantomime').points === 5, 'points changed for this evening only');
  ok(p.current.matches.length === 5 && p.current.groups.map(g => g.players.length).sort().join() === '4,5,5', '14 players in 3 groups: 5 rounds'); fits('new groups');
  click('Zum Spiel'); fits('description'); click('Los geht'); fits('duel');
  $$('.fighter')[1].click(); await open(); ok(st().party.current.winners.join() === '1' && $$('.fighter').length === 3, 'a reload continues at the same place');
  click('Letzte Wertung'); ok(st().party.current.winners.length === 0, 'a wrong tap can be taken back');
  [0, 0, 1, 2, 0].forEach(i => $$('.fighter')[i].click()); ok($$('.fighter').length === 0, 'all rounds played');
  const g1 = st().party.current.groups; click('Zur Auswertung'); p = st().party; ok(p.results[0].scores.join() === '3,1,1', 'won rounds are the points'); fits('result');
  click('Nächstes Spiel'); const g2 = st().party.current.groups; ok(g2.map(g => g.emoji + g.name).join() === g1.map(g => g.emoji + g.name).join() && g2.map(g => g.players.join()).join('|') !== g1.map(g => g.players.join()).join('|'), 'players are mixed again, the group names stay');
  click('Zum Spiel'); click('Los geht'); ok($$('.fighter').length === 3 && $$('.vs').length === 0, 'group game: choose the group'); ok($$('footer button')[0].disabled, 'a group game cannot end before the first round'); $$('.fighter')[2].click(); click('Spiel beenden');
  ok(st().party.results[1].scores.join() === '0,0,7', 'the winning group gets 7');
  click('Nächstes Spiel'); ok(st().party.current.groups.map(g => g.name).join() === g1.map(g => g.name).join(), 'the names stay until the last game'); click('Zum Spiel'); ok($$('.intro img').length === 1, 'the photo is shown with the game'); click('Los geht'); $$('.fighter')[0].click(); click('Spiel beenden'); click('Siegerehrung');
  p = st().party; const want = ranking(p.players, p.results).map(x => x.name + x.points).join();
  ok($$('.table li').length === 14 && $$('.table li').map(l => l.children[1].textContent + parseInt(l.children[2].textContent)).join() === want, 'final ranking of all 14 persons');
  ok(want.match(/\d+/g) && p.players.reduce((s, x) => s + ranking(p.players, p.results).find(y => y.id === x.id).points, 0) === p.results.reduce((s, r) => s + r.groups.reduce((a, g, i) => a + g.players.length * r.scores[i], 0), 0), 'the sum of all points is right'); fits('ranking');
  click('Fertig'); ok(st().party !== null && $$('dialog[open]').length === 1, 'closing the ranking asks first'); click('Schließen'); ok(st().party === null, 'the party is closed'); click('Neue Spielparty'); click('letzten Mal'); ok(st().party.players.length === 14, 'players of the last time can be taken over');
  click('Weiter mit'); toGames();
  click('Erklärung: Schleifenregen'); ok($$('dialog[open]').length === 1 && $$('dialog')[0].textContent.includes('Pappbechern') && !st().party.picks.length, 'the explanation opens without choosing the game'); fits('explanation'); click('Schließen'); await wait(50); ok(!$$('dialog').length, 'the explanation closes');
  click('Schleifenregen'); ok($$('.total')[0].textContent.includes('ca. 14 Min.'), 'total length for 14 players'); fits('variants'); click('Jeder fängt insgesamt zwei'); start();
  p = st().party; ok(p.games[0].points === 2 && p.games[0].variant === 2, 'Schleifenregen: 2 points per round, with the chosen variant');
  click('Zum Spiel'); fits('intro'); ok($$('.stepper').length === 0 && $$('.variants').length === 0 && f.contentDocument.body.innerText.includes('Jeder fängt insgesamt zwei'), 'nothing can be changed once the party runs'); click('Los geht');
  ok(f.contentDocument.body.innerText.includes('Jeder fängt insgesamt zwei') && f.contentDocument.body.innerText.includes('Runde 1'), 'variant and round are shown');
  for (const i of [0, 1, 0, 1, 1]) $$('.fighter')[i].click(); click('Letzte Wertung'); click('Letzte Wertung'); ok($$('.progress')[0].textContent === 'Runde 4', 'as many rounds as the players like'); click('Spiel beenden');
  ok(st().party.results[0].scores.join() === '4,2', 'two won rounds give 4 points, one gives 2'); fits('result of rounds');
  click('Siegerehrung'); click('Fertig'); click('Schließen'); click('Neue Spielparty'); click('letzten Mal'); click('Weiter mit'); toGames();
  click('Flossen-Flitzer'); ok($$('.stepper').length === 1 && $$('.variants button').length === 2, 'a duel offers points and variants'); plus('Punkte'); click('Über die Ziellinie'); fits('duel variants'); start(); click('Zum Spiel');
  click('Los geht'); ok(f.contentDocument.body.innerText.includes('Über die Ziellinie'), 'the variant is shown in the duel');
  const n = st().party.current.matches.length; for (let i = 0; i < n; i++) $$('.fighter')[0].click(); click('Zur Auswertung'); ok(st().party.results[0].scores.join() === `${2 * n},0`, 'two points per won duel, as set before the start');
  click('Siegerehrung'); click('Fertig'); click('Schließen'); click('Neue Spielparty'); click('letzten Mal'); click('Weiter mit'); toGames();
  click('Buchstabensuppe'); fits('Buchstabensuppe'); start(); click('Zum Spiel'); click('Los geht'); $$('.fighter')[0].click(); $$('.fighter')[0].click(); click('Spiel beenden');
  ok(st().party.results[0].scores.join() === '6,0', 'Buchstabensuppe: 3 points per round');
  click('Siegerehrung'); click('Fertig'); click('Schließen'); click('Neue Spielparty'); click('letzten Mal'); click('Weiter mit'); toGames();
  click('Tröten-Express'); fits('Tröten-Express'); click('Einmal hin'); start(); click('Zum Spiel'); click('Los geht'); ok(f.contentDocument.body.innerText.includes('Einmal hin'), 'Tröten-Express: the variant is shown');
  $$('.fighter')[0].click(); $$('.fighter')[1].click(); $$('.fighter')[1].click(); click('Spiel beenden'); ok(st().party.results[0].scores.join() === '2,4', 'Tröten-Express: 2 points per round');
  click('Siegerehrung'); click('Fertig'); click('Schließen'); click('Neue Spielparty'); click('letzten Mal'); click('Weiter mit'); toGames();
  click('Becher kaputt'); ok($$('.stepper').length === 1 && $$('.variants button').length === 2, 'Becher kaputt machen starts as a duel with a team variant'); start(); click('Zum Spiel'); fits('Becher kaputt machen'); click('Los geht');
  { const m = st().party.current.matches.length; ok(m === 7, '14 players in 2 groups: 7 rounds');
    $$('.fighter')[0].click(); $$('.fighter')[1].click(); ok(st().party.current.winners.length === 0, 'marking a hit does not end the round'); fits('hits'); click('Weiter mit 2');
    click('Weiter ohne'); click('Letzte Wertung'); $$('.fighter')[1].click(); $$('.fighter')[1].click(); click('Weiter ohne'); $$('.fighter')[1].click(); click('Weiter mit 1');
    for (let i = 3; i < m; i++) click('Weiter ohne'); click('Zur Auswertung');
    ok(st().party.results[0].scores.join() === '1,2', 'Becher kaputt machen: both, one or nobody can score'); }
  { const teams = JSON.stringify(st().party.results[0].groups); click('Noch eine Runde'); fits('replay');
    ok(st().party.results.length === 0 && JSON.stringify(st().party.current.groups) === teams && $$('.score b').map(b => b.textContent).join() === '1,2', 'one more round: same groups, the points so far stay');
    $$('.fighter')[0].click(); click('Weiter mit 1'); await open(); click('Spielparty beenden'); click('Beenden');
    ok(st().party.screen === 'end' && st().party.results.length === 1 && st().party.results[0].scores.join() === '1,2', 'ending in the extra round keeps the points of the game');
    click('Fertig'); click('Schließen'); click('Neue Spielparty'); click('letzten Mal'); click('Weiter mit'); toGames(); click('Schleifenregen'); click('Armdr'); start(); click('Zum Spiel'); click('Los geht');
    for (const i of [0, 0, 1]) $$('.fighter')[i].click(); click('Spiel beenden'); click('Noch eine Runde'); ok(!$$('footer button')[0].disabled, 'an extra round started by mistake can be ended'); for (const i of [1, 1, 1]) $$('.fighter')[i].click(); click('Spiel beenden');
    ok(st().party.results.length === 1 && st().party.results[0].scores.join() === '4,8', 'the points of the extra round are added'); fits('result with both choices');
    click('Noch eine Runde'); for (const i of [0, 1, 0]) $$('.fighter')[i].click(); click('Spiel beenden'); ok(st().party.results[0].scores.join() === '8,10', 'a third round works too');
    click('Nächstes Spiel'); ok(st().party.current.base === undefined && st().party.games[st().party.results.length].name === 'Armdrücken', 'then the next game starts from zero'); }
  { const s = st(), old = s.games.find(g => g.name === 'Becher kaputt machen'); delete old.variants; delete old.rules; old.desc = 'Meins'; s.collection = 7; s.games = s.games.filter(g => g.name !== 'Ping-Pong-Express'); s.party = null; s.games.unshift({ ...old, id: 'l', name: 'Lieder raten' }, { ...old, id: 'e', name: 'Eigenes' }); const had = s.games.length + 1; localStorage.setItem(KEY, JSON.stringify(s));
    await open(); ok(st().games[0].name === 'Eigenes' && !st().games.some(g => g.name === 'Lieder raten') && new Set(st().games.map(g => g.name)).size === had - 1, 'only Lieder raten leaves a saved collection'); const g = st().games.filter(g => g.name === 'Becher kaputt machen'); ok(g.length === 1 && g[0].rules.Team.points === 3 && g[0].desc === 'Meins', 'a saved game gets the new variant and keeps its own text');
    click('Neue Spielparty'); click('letzten Mal'); click('Weiter mit'); toGames(); click('Becher kaputt'); click('Team'); fits('team variant');
    let x = st().party.picks[0]; ok(x.points === 3 && $$('.stepper').length === 1, 'the team variant brings its own points');
    start(); click('Zum Spiel'); let q = () => st().party.games[0]; ok(q().type === 'group' && q().multi && q().desc.includes('drei Pappbecher'), 'it is played as a group game');
    click('Los geht'); fits('team round'); $$('.fighter')[0].click(); $$('.fighter')[1].click(); click('Weiter mit 2'); click('Spiel beenden'); ok(st().party.results[0].scores.join() === '3,3', 'both teams can get the 3 points');
    click('Noch eine Runde'); $$('.fighter')[1].click(); click('Weiter mit 1'); click('Spiel beenden'); ok(st().party.results[0].scores.join() === '3,6', 'or only one of them'); }
  { click('Siegerehrung'); click('Fertig'); click('Schließen'); click('Neue Spielparty'); click('letzten Mal'); click('Weiter mit'); toGames();
    click('Pantomime'); click('Armdr'); click('Ping-Pong'); click('Weiter mit 3'); fits('order'); const names = () => $$('.sort b').map(b => b.textContent).join();
    ok(names() === 'Pantomime,Armdrücken,Ping-Pong-Express' && $$('.sort button')[0].disabled && $$('.sort button').at(-1).disabled, 'the chosen games are listed before the start');
    click('Ping-Pong-Express nach oben'); click('Ping-Pong-Express nach oben'); click('Pantomime nach unten'); ok(names() === 'Ping-Pong-Express,Armdrücken,Pantomime', 'games can be sorted');
    await open(); ok(names() === 'Ping-Pong-Express,Armdrücken,Pantomime', 'the order survives a reload'); click('Zurück'); ok($$('.card.on .tick').map(x => x.textContent).join() === '2,3,1', 'the choice shows the new order'); start();
    ok(st().party.games.map(g => g.name).join() === 'Ping-Pong-Express,Armdrücken,Pantomime', 'and they are played in this order');
    // a party that was running before the rounds became open
    const s = st(); s.collection = 9; s.games.forEach(g => { if (g.type === 'duel') g.points = 5; else g.rounds = 3; }); s.party.games[0].rounds = 3; s.party.games[1].points = 5; s.party.current.matches = [[], [], []]; s.party.current.winners = [0]; s.party.screen = 'play';
    localStorage.setItem(KEY, JSON.stringify(s)); await open(); ok($$('.progress')[0].textContent === 'Runde 2' && st().party.games[1].points === 1 && st().games.every(g => g.type !== 'duel' || g.points === 1) && !JSON.stringify(st()).includes('rounds'), 'a running party of the version before goes on');
    $$('.fighter')[0].click(); click('Spiel beenden'); ok(st().party.results[0].scores[0] === 4, 'with its points'); }
  { const g = st().games.find(g => g.name === 'Ping-Pong-Express'); ok(g.points === 2 && g.type === 'group', 'Ping-Pong-Express: 2 points per round'); }
  { const g = st().games.find(g => g.name === 'Trötenalarm'); ok(g.points === 2 && g.type === 'group', 'Trötenalarm: 2 points per round'); }
  { // the features around the game
    localStorage.removeItem(KEY); await open(); click('Töne an'); ok(st().sound === false, 'sounds can be switched off'); await open(); ok($$('button').some(b => b.textContent.includes('Töne aus')), 'and stay off');
    click('Neue Spielparty'); ['Anna', 'Ben', 'Cem', 'Dana', 'Eli'].forEach(add); click('Weiter mit'); click('Weiter zum Material'); fits('material');
    click('Nichts davon'); ok($$('.total')[0].textContent.startsWith('3 von 14'), 'games that need nothing'); click('Tisch'); ok($$('.total')[0].textContent.startsWith('4 von 14'), 'a table is there: Armdrücken fits'); click('Weiter zu den Spielen');
    ok($$('.games')[0].children.length === 4 && $$('.games')[1].children.length === 10 && $$('.lacks').length === 10, 'fitting games come first, the others tell what is missing'); fits('games by material');
    click('30 Min.'); ok(st().party.picks.length >= 3 && $$('.games')[1].querySelectorAll('.on').length === 0, 'a suggested party uses what is there'); click('1 Std.'); ok(!$$('dialog').length, 'a new suggestion replaces the last one');
    for (const c of $$('.card.on .pick')) $$('.card.on .pick')[0].click(); click('Becher-Turm'); click('1 Std.'); ok($$('dialog').length === 1, 'an own choice is not replaced without asking'); click('Abbrechen');
    click('Pantomime'); click('Buchstabensuppe'); click('Weiter mit 3'); ok($$('.packing').length === 1 && $$('.packing button').some(b => b.textContent.includes('20 × Pappbecher')), 'the material list shows amounts'); $$('.packing button')[0].click(); ok(st().party.packed.length === 1 && $$('.packing button')[0].getAttribute('aria-pressed') === 'true', 'and can be ticked off'); fits('material list');
    click('Pantomime nach oben'); click('Party starten'); click('Zum Spiel'); ok($$('.cartoon svg').length === 1 && $$('.cartoon .dot').length === 4, 'the cartoon is shown before the game'); fits('cartoon'); $$('.cartoon .dot')[2].click(); ok($$('.caption .on')[0].textContent.includes('rät'), 'steps can be chosen'); click('Los geht');
    ok($$('.timer b')[0].textContent === '3:00', 'Pantomime brings a timer of three minutes'); click('kürzer'); ok($$('.timer b')[0].textContent === '2:30', 'the timer can be changed'); click('Timer starten'); await wait(1300); for (let i = 0; i < 30 && $$('.timer b')[0].textContent === '2:30'; i++) { await wait(100); await fetch('test.html?t' + i); } ok(/2:2\d/.test($$('.timer b')[0].textContent), 'it runs'); $$('.fighter')[0].click(); ok($$('[aria-label="Timer anhalten"]').length === 1, 'and goes on when a round is booked'); fits('timer');
    click('Begriff ziehen'); ok($$('.word')[0].textContent === '🙈', 'the word is hidden first'); click('Aufdecken'); ok(WORDS.mime.includes($$('.word')[0].textContent), 'and shown on a tap'); click('Nächster'); ok($$('.word')[0].textContent === '🙈', 'the next one is hidden again'); fits('words'); click('Schließen');
    click('Spiel beenden'); click('Kommt oder geht'); fits('players change'); click('Anna'); click('Lena'); $$('input')[0].value = 'Neu'; $$('form button')[0].click(); click('Fertig, 6'); ok($$('.table li').length === 7, 'who left stays in the ranking'); click('Nächstes Spiel');
    { const p = st().party, ids = p.current.groups.flatMap(g => g.players), id = n => p.players.find(x => x.name === n).id; ok(ids.length === 6 && !ids.includes(id('Anna')) && ids.includes(id('Lena')) && ids.includes(id('Neu')), 'the next game is played by those who are there'); }
    click('Zum Spiel'); click('Los geht'); while ($$('.fighter').length) $$('.fighter')[0].click(); click('Zur Auswertung'); click('Noch eine Runde'); $$('.fighter')[0].click(); while ($$('.fighter').length) $$('.fighter')[1].click(); click('Zur Auswertung'); ok(st().party.results[1].matches.length === 6, 'pairings of the extra round are remembered too');
    click('Spielparty beenden'); click('Beenden'); ok($$('.podium svg').length === 1 && $$('.podium .p1')[0].textContent.length > 3, 'the winners stand on the podium'); fits('podium'); click('Doch weiterspielen'); click('Nächstes Spiel'); click('Spielparty beenden'); click('Beenden'); ok(st().party.results.length === 2, 'an end by mistake can be undone');
    click('Fertig'); click('Schließen'); ok(st().history.length === 1 && st().history[0].games.length === 2 && st().history[0].ranking.length === 7, 'the party is kept in the history'); click('Vergangene Partys'); fits('history'); $$('.card button')[0].click(); ok($$('dialog .table li').length === 7, 'with its ranking'); fits('one past party'); click('Schließen'); click('Verlauf löschen'); click('Löschen'); ok(st().history.length === 0, 'the history can be cleared');
    // renaming a game saved before this version keeps cartoon and material
    const s = st(); for (const g of s.games) for (const k of ['scene', 'materials', 'seconds', 'words', 'usedUp']) { delete g[k]; if (g.rules) for (const r of Object.values(g.rules)) delete r[k]; } localStorage.setItem(KEY, JSON.stringify(s)); await open(); click('Spiele verwalten'); click('Becher kaputt'); ok($$('textarea')[2].value.startsWith('Pappbecher: 1 pro Spieler'), 'the editor shows the material'); type('input[type=text]', 'Knack'); click('Speichern');
    { const g = st().games.find(g => g.name === 'Knack'); ok(g.scene === 'crush' && g.rules.Team.scene === 'crushTeam' && g.materials.length === 2 && g.rules.Team.materials.length === 2, 'a renamed game keeps its cartoon'); } }
  ok(STARTER_GAMES.every(g => g.desc.length <= 300 && g.name.length <= 40 && (g.since || 1) <= COLLECTION), 'the games that come with the app fit the editor');
} catch (e) { bad++; out.push('FAIL  ' + (e.stack || e)); }
if (backup === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, backup);
if (oldBackup !== null) localStorage.setItem(OLD, oldBackup);
document.getElementById('result').textContent = `${bad ? 'FAILED ' + bad : 'PASS'}\n${out.join('\n')}`;
