'use strict';
{ // own scope: names like "top" already exist in every browser window
const state = load();
let page = state.party ? 'party' : 'home'; // home | party | settings | edit
let draft = null;                          // the game being edited
const root = document.getElementById('app');

// ---------- helpers ----------
/** h('button.big', {onclick}, children…): builds elements; text is never read as HTML */
function h(tag, props, ...children) {
  if (props instanceof Node || typeof props !== 'object' || Array.isArray(props) || props === null) { children.unshift(props); props = {}; }
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el[k] = v;
    else if (k === 'style') el.style.cssText = v;
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...children.flat(3).filter(c => c != null && c !== false).map(c => (c instanceof Node ? c : String(c))));
  return el;
}
const points = n => `${n} ${n === 1 ? 'Punkt' : 'Punkte'}`;
const pointsLabel = g => `${points(g.points)} pro ${g.type === 'duel' ? 'Sieg' : 'Runde'}`;
const kind = g => (g.type === 'duel' ? '⚔️ Jeder gegen jeden' : '👥 Gruppenspiel');
const typeLabel = g => `${kind(g)} · ${pointsLabel(g)}`;
const color = i => `--c:var(--g${i % 8})`;
const playerName = id => state.party.players.find(p => p.id === id).name;
const currentGame = () => state.party.games[state.party.results.length];

let toastTimer;
function toast(text) {
  const t = document.getElementById('toast');
  t.textContent = text; t.className = 'on';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = ''; }, 3200);
}
let warned = false;
function keep() {
  if (save(state)) return;
  if (storageWorks()) toast('Der Speicher ist voll. Entferne ein paar Bilder.');
  else if (!warned) { warned = true; toast('Hier kann nichts gespeichert werden. Lass die Seite offen, bis ihr fertig seid.'); }
}
/** Own dialog instead of confirm(), which browsers ignore when the page runs embedded, for example as an artifact. */
function ask(text, yes, action) {
  const d = h('dialog', { 'aria-label': text }, h('p', text),
    h('div.choice', {}, h('button.plain', { type: 'button', onclick: () => shut(d) }, 'Abbrechen'),
      h('button.yes', { type: 'button', onclick: () => { shut(d); action(); } }, yes)));
  openDialog(d);
}
const shut = d => { d.close(); d.remove(); };
function openDialog(d) {
  d.onclose = () => d.remove();
  document.body.append(d);
  d.showModal();
  d.scrollTop = 0; // the focus on the button may have scrolled a long text
}
/** Explains a game without choosing it. */
function explain(g, minutes) {
  const d = h('dialog.info', { 'aria-label': g.name, onclick: e => { if (e.target === d) shut(d); } }, h('div.intro', {},
    picture(g, '.huge'), h('h2', g.name), h('p.badge', typeLabel(g)), h('p.badge', `⏱ ${duration(minutes)}`),
    h('p.desc', g.desc || 'Für dieses Spiel gibt es noch keine Erklärung.'),
    g.variants?.length > 0 && h('div', {}, h('b', 'Spielvarianten'), h('ul', {}, g.variants.map(v => h('li', v, g.rules?.[v]?.desc && g.rules[v].desc !== g.desc ? `: ${g.rules[v].desc}` : '')))),
    h('button.plain.wide', { type: 'button', onclick: () => shut(d) }, 'Schließen')));
  openDialog(d);
}
const duration = m => `ca. ${m < 60 ? '' : `${Math.floor(m / 60)} Std.`}${m >= 60 && m % 60 ? ' ' : ''}${m % 60 ? `${m % 60} Min.` : ''}`;
function show(next = page) {
  const same = next === page && root.dataset.view === viewKey(next);
  page = next;
  setFormat();
  if (!same) document.getElementById('toast').className = ''; // before keep(), which may have something to say
  keep();
  root.replaceChildren(...views[page]().flat().filter(Boolean));
  root.dataset.view = viewKey(page);
  if (!same) window.scrollTo(0, 0);
  fit();
}

// ---------- phone and television ----------
/** Television format: chosen by hand, otherwise on large screens. Upright it makes no sense. */
const isTv = () => innerWidth > innerHeight && (state.format ? state.format === 'tv' : innerWidth >= 1200 && innerHeight >= 600);
function setFormat() {
  const c = document.documentElement.classList;
  c.toggle('tv', isTv());
  c.toggle('across', isTv() || matchMedia('(orientation:landscape) and (max-height:560px)').matches);
}
/** Television: the largest size at which the whole page is visible. Very long pages, such as the editor, still scroll at the smallest size. */
function fit() {
  const page = document.documentElement, set = (k, v) => page.style.setProperty(k, v);
  if (!page.classList.contains('tv')) return;
  const small = Math.min(innerWidth / 1920, innerHeight / 900);
  set('--vh', `${innerHeight}px`);
  for (let s = Math.min(innerWidth / 760, innerHeight / 380); ; s *= .95) {
    set('--s', Math.max(s, small));
    if (s <= small || (page.scrollHeight <= innerHeight + 1 && page.scrollWidth <= innerWidth)) break;
  }
}
function switchFormat() {
  if (innerWidth <= innerHeight) {
    state.format = state.format === 'tv' ? 'phone' : 'tv'; show();
    if (state.format === 'tv') toast('Fernsehformat ist an. Dreh das Handy quer.');
    return;
  }
  state.format = isTv() ? 'phone' : 'tv'; show();
}
const formatButton = () => h('button.round.tvswitch', { onclick: switchFormat, 'aria-label': isTv() ? 'Zum Handyformat wechseln' : 'Zum Fernsehformat wechseln' }, isTv() ? '📱' : '📺');
let lastWidth = innerWidth;
addEventListener('resize', () => {
  const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && innerWidth === lastWidth; // only the keyboard came up
  if (typing) return;
  lastWidth = innerWidth;
  const b = root.querySelector('.tvswitch'); setFormat(); fit();
  if (b) b.replaceWith(formatButton());
  const text = root.querySelector('.formattext'); if (text) text.textContent = formatText();
});
root.addEventListener('load', fit, true); // pictures arrive after the page is built
const formatText = () => ((innerWidth > innerHeight ? isTv() : state.format === 'tv') ? '📱 Zum Handyformat' : '📺 Zum Fernsehformat');
const viewKey = p => (p === 'party' && state.party ? `party-${state.party.screen}` : p);

const top = (title, back, extra) => h('header', {},
  back ? h('button.round', { onclick: back, 'aria-label': 'Zurück' }, '←') : h('span.round.none'),
  h('h1', title), formatButton(), extra || h('span.round.none'));
const bottom = (...c) => h('footer', {}, c);
const stepper = (value, min, max, change, label) => h('span.stepper', { role: 'group', 'aria-label': label },
  h('button', { onclick: () => change(value - 1), disabled: value <= min, 'aria-label': 'weniger' }, '−'),
  h('b', value),
  h('button', { onclick: () => change(value + 1), disabled: value >= max, 'aria-label': 'mehr' }, '+'));
const picture = (g, cls = '') => h(`span.pic${cls}`, {}, g.image ? h('img', { src: g.image, alt: '' }) : g.emoji);

/** Settings of a game for this party: `x` holds the points and the chosen variant. Once the party runs they are fixed. */
const options = (x, { type, variants }, change) => h('div.options', {},
  h('div.points', {}, `Punkte pro ${type === 'duel' ? 'Sieg' : 'Runde'}`, stepper(x.points, 1, 99, v => change({ points: v }), 'Punkte')),
  variants?.length > 0 && h('div.variants', { role: 'group', 'aria-label': 'Spielvariante' }, h('b', 'Spielvariante'),
    variants.map((v, i) => h('button', { 'aria-pressed': String((x.variant || 0) === i), onclick: () => change({ variant: i }) }, v))));

// ---------- start page ----------
function newParty() {
  state.party = { screen: 'players', players: [], groupCount: 2, picks: [], games: [], results: [], current: null };
  show('party');
}
function home() {
  return [h('section.home', {},
    h('img.logo', { src: 'icon.svg', alt: '' }),
    h('h1.title', {}, h('span', 'Party'), h('span', 'chaos')),
    h('p.lead', 'Zufällige Gruppen, verrückte Spiele und am Ende ein Sieger.'),
    h('button.big', { onclick: newParty }, '🎉 Neue Spielparty'),
    h('button.big.plain', { onclick: () => show('settings') }, '⚙️ Spiele verwalten'),
    h('button.big.plain.formattext', { onclick: switchFormat }, formatText()),
    h('p.small', `${state.games.length} Spiele in deiner Sammlung`))];
}

// ---------- preparing a party ----------
function leave() {
  const p = state.party, drop = () => { state.party = null; show('home'); };
  if (p.results.length || p.current || p.players.length) ask('Diese Spielparty wirklich verwerfen?', 'Verwerfen', drop);
  else drop();
}
const go = screen => { state.party.screen = screen; show(); };

function addPlayers(names) {
  const p = state.party;
  for (const raw of names) {
    const name = raw.trim().replace(/\s+/g, ' ');
    if (!name) continue;
    if (p.players.some(x => x.name.toLowerCase() === name.toLowerCase())) { toast(`${name} ist schon dabei.`); continue; }
    p.players.push({ id: newId(), name });
  }
}
/** Groups and single players to tap: a second tap takes them out again. */
function knownPlayers() {
  const p = state.party, same = (x, name) => x.name.toLowerCase() === name.toLowerCase(), isIn = name => p.players.some(x => same(x, name));
  const toggle = names => {
    if (names.every(isIn)) p.players = p.players.filter(x => !names.some(name => same(x, name)));
    else addPlayers(names.filter(name => !isIn(name)));
    show();
  };
  return h('div.known', {}, KNOWN_PLAYERS.map(g => h('section', { role: 'group', 'aria-label': g.name },
    h('button.all', { onclick: () => toggle(g.players), 'aria-pressed': String(g.players.every(isIn)) }, h('span', g.players.every(isIn) ? '✓' : '+'), g.name),
    h('div', {}, g.players.map(name => h('button', { onclick: () => toggle([name]), 'aria-pressed': String(isIn(name)) }, name))))));
}
function players() {
  const p = state.party;
  const input = h('input', { type: 'text', placeholder: 'Name des Spielers', maxlength: 30, enterkeyhint: 'done', autocomplete: 'off', autocapitalize: 'words', 'aria-label': 'Name des Spielers',
    onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) add(e); } }); // not only onsubmit: embedded pages may not send forms
  const add = e => { e.preventDefault(); addPlayers([input.value]); show(); root.querySelector('input').focus(); };
  return [top('Wer spielt mit?', leave),
    h('form.row', { onsubmit: add }, input, h('button.square', { type: 'button', onclick: add, 'aria-label': 'Hinzufügen' }, '+')),
    knownPlayers(),
    !p.players.length && state.lastPlayers.length > 1 && h('button.plain.wide', { onclick: () => { addPlayers(state.lastPlayers); show(); } }, `🔁 Runde vom letzten Mal (${state.lastPlayers.length})`),
    p.players.length
      ? h('ul.chips', {}, p.players.map((x, i) => h('li', { style: color(i) }, h('span', x.name),
        h('button', { 'aria-label': `${x.name} entfernen`, onclick: () => { p.players.splice(i, 1); show(); } }, '×'))))
      : h('p.empty', {}, h('span', '🙋'), 'Tippe alle an, die mitspielen, oder trag sie oben ein. Mindestens zwei.'),
    bottom(h('button.big', { disabled: p.players.length < 2, onclick: () => { p.groupCount = Math.min(Math.max(2, p.groupCount), p.players.length); go('count'); } },
      p.players.length < 2 ? 'Weiter' : `Weiter mit ${p.players.length} Spielern`))];
}
function count() {
  const p = state.party, n = p.players.length, g = p.groupCount, small = Math.floor(n / g), rest = n % g;
  return [top('Wie viele Gruppen?', () => go('players')),
    h('div.count', {}, stepper(g, 2, n, v => { p.groupCount = v; show(); }, 'Zahl der Gruppen')),
    h('div.dots', { 'aria-hidden': 'true' }, Array.from({ length: g }, (_, i) => h('span', { style: color(i) }, Array.from({ length: small + (i < rest) }, () => h('i'))))),
    h('p.lead', rest
      ? `${rest} × ${small + 1} und ${g - rest} × ${small} Spieler. Bei „Jeder gegen jeden“ tritt in den kleineren Gruppen jemand ein zweites Mal an.`
      : `Jede Gruppe hat ${small} Spieler.`),
    bottom(h('button.big', { onclick: () => go('games') }, 'Weiter zu den Spielen'))];
}
function pickGames() {
  const p = state.party;
  p.picks = p.picks.filter(x => state.games.some(g => g.id === x.id));
  const toggle = g => {
    const i = p.picks.findIndex(x => x.id === g.id);
    if (i < 0) p.picks.push({ id: g.id, points: g.points, variant: 0 }); else p.picks.splice(i, 1);
    show();
  };
  const minutes = g => { const x = p.picks.find(x => x.id === g.id); return estimateMinutes(withVariant(g, x?.variant), p.players.length, p.groupCount); };
  return [top('Welche Spiele?', () => go('count'), h('button.round', { onclick: () => show('settings'), 'aria-label': 'Spiele verwalten' }, '⚙️')),
    h('p.small', 'Tippe die Spiele an, die ihr spielen wollt. Die Reihenfolge kannst du danach noch ändern. Ein Tipp auf das Bild links zeigt die Erklärung.'),
    state.games.length ? h('ul.games', {}, state.games.map(g => {
      const i = p.picks.findIndex(x => x.id === g.id), pick = p.picks[i], now = withVariant(g, pick?.variant);
      return h(`li.card${pick ? '.on' : ''}`, {},
        h('div.line', {},
          h('button.open', { onclick: () => explain(g, minutes(g)), 'aria-label': `Erklärung: ${g.name}` }, picture(g), h('i', '?')),
          h('button.pick', { onclick: () => toggle(g), 'aria-pressed': String(!!pick) },
            h('span.text', {}, h('b', g.name), h('small', kind(now)), h('small', `⏱ ${duration(minutes(g))}`)),
            h('span.tick', pick ? i + 1 : ''))),
        pick && options(pick, now, v => {
          Object.assign(pick, v);
          if ('variant' in v && g.rules) pick.points = withVariant(g, v.variant).points;
          show();
        }));
    })) : h('p.empty', {}, h('span', '🫙'), 'Deine Sammlung ist leer. Lege über ⚙️ Spiele an.'),
    bottom(p.picks.length > 0 && totalLength(), h('button.big', { disabled: !p.picks.length, onclick: () => go('order') }, p.picks.length ? `Weiter mit ${p.picks.length} ${p.picks.length === 1 ? 'Spiel' : 'Spielen'}` : 'Weiter'))];
}
/** The chosen games in the order of play, each as its variant plays it, with the points for this party. */
const chosen = () => state.party.picks.map(x => ({ ...withVariant(state.games.find(g => g.id === x.id), x.variant), points: x.points, variant: x.variant || 0 }));
const lengthOf = g => estimateMinutes(g, state.party.players.length, state.party.groupCount);
const totalLength = () => h('p.total', `⏱ Spieldauer insgesamt ${duration(chosen().reduce((sum, g) => sum + lengthOf(g), 0))}`);
function order() {
  const p = state.party;
  p.picks = p.picks.filter(x => state.games.some(g => g.id === x.id));
  if (!p.picks.length) { p.screen = 'games'; return pickGames(); }
  const move = (i, by) => { const [x] = p.picks.splice(i, 1); p.picks.splice(i + by, 0, x); show(); };
  return [top('Eure Spiele', () => go('games')),
    h('p.small', p.picks.length > 1 ? 'Hier legst du die Reihenfolge fest. Nach dem Start lässt sich nichts mehr verstellen.' : 'Nach dem Start lässt sich nichts mehr verstellen.'),
    h('ol.games', {}, chosen().map((g, i, all) => h('li.card.sort', {}, h('span.tick', i + 1), h('span.pic.little', {}, g.image ? h('img', { src: g.image, alt: '' }) : g.emoji),
      h('span.text', {}, h('b', g.name), h('small', `${pointsLabel(g)} · ${duration(lengthOf(g))}`), g.variants?.length > 0 && h('small', g.variants[g.variant])),
      all.length > 1 && h('span.move', {}, h('button', { disabled: i === 0, onclick: () => move(i, -1), 'aria-label': `${g.name} nach oben` }, '↑'),
        h('button', { disabled: i === all.length - 1, onclick: () => move(i, 1), 'aria-label': `${g.name} nach unten` }, '↓'))))),
    bottom(totalLength(), h('button.big', { onclick: begin }, '🚀 Party starten'))];
}
function begin() {
  const p = state.party;
  // a copy: later changes to the collection do not touch a running party
  p.games = chosen().map(({ id, name, emoji, type, desc, multi = false, variants = [], variant, points }) => ({ id, name, emoji, type, desc, multi, variants, variant: variants[variant] ? variant : 0, points }));
  state.lastPlayers = p.players.map(x => x.name);
  startGame(p, GROUP_NAMES); show();
}

// ---------- playing ----------
const progress = () => h('p.progress', `Spiel ${state.party.results.length + 1} von ${state.party.games.length}`);
const menu = () => h('button.round', { 'aria-label': 'Spielparty beenden', onclick: endEarly }, '🏁');
function endEarly() {
  const p = state.party;
  if (!p.results.length && !p.current?.base) return leave();
  ask(`Spielparty jetzt beenden und die Rangliste zeigen?${p.current ? ` ${p.current.base ? 'Die laufende Zusatzrunde' : 'Das laufende Spiel'} zählt nicht.` : ''}`, 'Beenden', () => { cancelGame(p); go('end'); });
}
function groups() {
  const p = state.party;
  return [top(p.results.length ? 'Neu gemischt!' : 'Eure Gruppen!', null, menu()), progress(),
    h('div.groups', {}, p.current.groups.map((g, i) => h('section.group.pop', { style: `${color(i)};animation-delay:${i * 120}ms` },
      h('h2', {}, h('span', g.emoji), g.name), h('ul', {}, g.players.map(id => h('li', playerName(id))))))),
    bottom(h('button.big', { onclick: () => go('intro') }, 'Zum Spiel'))];
}
function intro() {
  const g = currentGame(), image = (state.games.find(x => x.id === g.id) || {}).image;
  return [top('Nächstes Spiel', () => go('groups'), menu()), progress(),
    h('section.intro', {}, picture({ ...g, image }, '.huge'), h('h2', g.name), h('p.badge', typeLabel(g)), g.variants?.length > 0 && h('p.badge', g.variants[g.variant]), g.desc && h('p.desc', g.desc)),
    bottom(h('button.big', { onclick: () => go('play') }, 'Los geht’s!'))];
}
function win(i) {
  const c = state.party.current;
  if (isDecided(state.party)) return;
  c.winners.push(i); delete c.hits; show();
  if (currentGame().type === 'group') toast([i].flat().map(x => `${c.groups[x].name}: +${points(currentGame().points)}`).join(', '));
}
/** Games where everybody can score: mark any number of players, then book the round. */
function toggleHit(i) {
  const c = state.party.current, hits = c.hits || [];
  c.hits = hits.includes(i) ? hits.filter(x => x !== i) : [...hits, i]; show();
}
function undo() {
  const c = state.party.current, last = c.winners.pop();
  if (Array.isArray(last)) c.hits = last;
  show();
}
function scoreboard(c) {
  const s = currentScores(state.party);
  return h('div.score', {}, c.groups.map((g, i) => h('div', { style: color(i) }, h('span', g.emoji), h('b', s[i]), h('small', g.name))));
}
function play() {
  const p = state.party, c = p.current, g = currentGame(), done = isDecided(p), duel = g.type === 'duel', r = c.winners.length, multi = g.multi, hits = c.hits || [];
  const twice = i => { const m = c.matches[r][i]; return c.matches.slice(0, r).some(x => x[i] === m); };
  return [top(g.name, () => (r ? undo() : go('intro')), menu()),
    c.base && h('p.lead', '🔁 Zusatzrunde: Die Punkte kommen zu den bisherigen dazu.'),
    done ? h('p.progress', 'Alle Durchgänge gespielt') : h('p.progress', duel ? `Durchgang ${r + 1} von ${c.matches.length}` : `Runde ${r + 1}`),
    !done && g.variants?.length > 0 && h('p.lead', `${g.emoji} ${g.variants[g.variant]}`),
    done ? h('section.intro', {}, h('span.pic.huge', '🥁'), h('h2', 'Alles entschieden!'))
      : h(`div.duel${duel ? '' : '.team'}`, {}, c.groups.map((x, i) => [i > 0 && duel && h('span.vs', 'gegen'),
        h(`button.fighter${c.hits ? '' : '.pop'}`, { style: color(i), onclick: () => (multi ? toggleHit(i) : win(i)), 'aria-pressed': multi ? String(hits.includes(i)) : null }, h('span', hits.includes(i) ? '✅' : x.emoji),
          h('b', duel ? playerName(c.matches[r][i]) : x.name),
          h('small', duel ? x.name + (twice(i) ? ' · zweiter Einsatz' : '') : x.players.map(playerName).join(', ')))])),
    !done && h('p.small.center', multi ? (duel ? 'Tippe alle an, die es geschafft haben.' : 'Tippe alle Gruppen an, die es geschafft haben.') : duel ? 'Tippe auf den Sieger.' : 'Tippe auf die Gruppe, die die Runde gewonnen hat. Spielt so viele Runden, wie ihr wollt.'),
    scoreboard(c),
    h('button.plain.wide', { onclick: undo, disabled: !r, style: r ? '' : 'visibility:hidden' }, '↩︎ Letzte Wertung zurücknehmen'), // keeps its place, so that nothing jumps
    duel && !done && multi && bottom(h('button.big', { onclick: () => win(hits) }, hits.length ? `Weiter mit ${hits.length} Treffer${hits.length > 1 ? 'n' : ''}` : 'Weiter ohne Treffer')),
    !duel && hits.length > 0 && bottom(h('button.big', { onclick: () => win(hits) }, `Weiter mit ${hits.length} ${hits.length > 1 ? 'Siegergruppen' : 'Siegergruppe'}`)),
    (done || (!duel && !hits.length)) && bottom(h('button.big', { disabled: !r && !c.base, onclick: () => { finishGame(p); show(); confetti(60); } }, duel ? 'Zur Auswertung' : 'Spiel beenden'))];
}
function result() {
  const p = state.party, r = p.results[p.results.length - 1], best = Math.max(...r.scores), more = p.results.length < p.games.length;
  const order = r.groups.map((g, i) => ({ g, i, s: r.scores[i] })).sort((a, b) => b.s - a.s);
  return [top('Auswertung', null, more && menu()), h('p.progress', `${r.emoji} ${r.game}`),
    h('div.groups', {}, order.map(({ g, i, s }) => h('section.group', { style: color(i) },
      h('h2', {}, h('span', best > 0 && s === best ? '🏆' : g.emoji), g.name), h('p.plus', `+${s} für jeden`), h('ul', {}, g.players.map(id => h('li', playerName(id))))))),
    h('h2.sub', 'Zwischenstand'), table(ranking(p.players, p.results)),
    bottom(h('button.plain.wide', { onclick: () => { replayGame(p); show(); } }, '🔁 Noch eine Runde'), more
      ? h('button.big', { onclick: () => { startGame(p, GROUP_NAMES); show(); } }, '🔀 Nächstes Spiel')
      : h('button.big', { onclick: () => { go('end'); confetti(220); } }, '🏆 Zur Siegerehrung'))];
}
const medal = n => ['🥇', '🥈', '🥉'][n - 1] || `${n}.`;
const table = list => h('ol.table', {}, list.map(x => h('li', {}, h('span.place', medal(x.place)), h('b', x.name), h('span', points(x.points)))));
function end() {
  const p = state.party, list = ranking(p.players, p.results), winners = list.filter(x => x.place === 1);
  return [top('Rangliste'),
    h('section.intro', {}, h('span.pic.huge', '👑'), h('h2', winners.length > 3 ? `${winners.length} Spieler auf Platz 1` : winners.map(x => x.name).join(' & ')),
      h('p.badge', `${points(winners[0].points)} aus ${p.results.length} ${p.results.length === 1 ? 'Spiel' : 'Spielen'}`)),
    table(list),
    bottom(h('button.big', { onclick: () => { ask('Diese Rangliste schließen? Sie wird nicht aufbewahrt.', 'Schließen', () => { state.party = null; show('home'); }); } }, 'Fertig'))];
}

// ---------- collection of games ----------
const fromSettings = () => show(state.party ? 'party' : 'home');
function edit(game) { draft = game ? { ...game, variantText: (game.variants || []).join('\n') } : { id: '', name: '', emoji: '🎲', type: 'duel', points: 1, desc: '', variantText: '', image: '' }; show('edit'); }
function settings() {
  return [top('Spielesammlung', fromSettings),
    state.games.length ? h('ul.games', {}, state.games.map(g => h('li.card', {}, h('button.pick', { onclick: () => edit(g) }, picture(g),
      h('span.text', {}, h('b', g.name), h('small', typeLabel(g))), h('span.arrow', '›')))))
      : h('p.empty', {}, h('span', '🫙'), 'Noch keine Spiele.'),
    bottom(h('button.big', { onclick: () => edit() }, '+ Neues Spiel'))];
}
function editor() {
  const d = draft, isNew = !d.id;
  const choice = (type, icon, text) => h('button', { type: 'button', 'aria-pressed': String(d.type === type), onclick: () => { if (isNew && d.type !== type) d.points = type === 'duel' ? 1 : 2; d.type = type; show(); } }, h('span', icon), text);
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async e => {
    if (!e.target.files[0]) return;
    try { d.image = await shrinkImage(e.target.files[0]); } catch { toast('Dieses Bild lässt sich nicht lesen.'); }
    if (draft === d) show();
  } });
  const saveGame = () => {
    d.name = d.name.trim(); d.desc = d.desc.trim();
    if (!d.name) { toast('Das Spiel braucht einen Namen.'); root.querySelector('input').focus(); return; }
    const { variantText, ...game } = d;
    game.variants = variantText.split('\n').map(v => v.trim()).filter(Boolean);
    const before = state.games;
    state.games = isNew ? [...before, { ...game, id: newId() }] : before.map(g => (g.id === d.id ? game : g));
    if (!save(state)) { state.games = before; toast('Der Speicher ist voll. Nimm das Bild heraus oder lösche andere.'); return; }
    show('settings');
  };
  return [top(isNew ? 'Neues Spiel' : 'Spiel ändern', () => show('settings')),
    h('label.field', {}, 'Name', h('input', { type: 'text', value: d.name, maxlength: 40, placeholder: 'Zum Beispiel Eierlauf', autocomplete: 'off', oninput: e => { d.name = e.target.value; } })),
    h('label.field', {}, 'Kurze Beschreibung', textarea(d, 'desc', 300, 'Worum geht es, und wer gewinnt?')),
    h('div.field', {}, 'Art des Spiels', h('div.choice', {}, choice('duel', '⚔️', 'Jeder gegen jeden'), choice('group', '👥', 'Gruppenspiel'))),
    h('div.field.line', {}, `Punkte pro ${d.type === 'duel' ? 'Sieg' : 'Runde'}`, stepper(d.points, 1, 99, v => { d.points = v; show(); }, 'Punkte')),
    h('div.field', {}, 'Wer bekommt pro Runde Punkte?', h('div.choice', {}, [[false, '🥇', 'Nur der Sieger'], [true, '🙌', 'Jeder, der es schafft']].map(([v, icon, text]) =>
      h('button', { type: 'button', 'aria-pressed': String(!!d.multi === v), onclick: () => { d.multi = v; show(); } }, h('span', icon), text)))),
    h('div.field.line', {}, 'Minuten bei 10 Spielern', stepper(d.minutes || DEFAULT_MINUTES, 1, 120, v => { d.minutes = v; show(); }, 'Minuten')),
    h('label.field', {}, 'Spielvarianten, eine pro Zeile', textarea(d, 'variantText', 400, 'Kann leer bleiben')),
    h('div.field', {}, 'Bild oder Foto', h('div.photo', {}, picture(d, '.large'), file,
      h('span', {}, h('button.plain', { type: 'button', onclick: () => file.click() }, '📷 Bild wählen'),
        d.image && h('button.plain', { type: 'button', onclick: () => { d.image = ''; show(); } }, 'Bild entfernen')))),
    !d.image && h('div.field', {}, 'Oder ein Symbol', h('div.emojis', {}, EMOJIS.map(e => h('button', { type: 'button', 'aria-pressed': String(d.emoji === e), onclick: () => { d.emoji = e; show(); } }, e)))),
    !isNew && h('button.danger.wide', { onclick: () => { ask(`„${d.name}“ löschen?`, 'Löschen', () => { state.games = state.games.filter(g => g.id !== d.id); show('settings'); }); } }, '🗑 Spiel löschen'),
    bottom(h('button.big', { onclick: saveGame }, 'Speichern'))];
}
function textarea(d, key, maxlength, placeholder) {
  const t = h('textarea', { rows: 3, maxlength, placeholder, oninput: e => { d[key] = e.target.value; } });
  t.value = d[key];
  return t;
}

const partyViews = { players, count, games: pickGames, order, groups, intro, play, result, end };
const views = { home, settings, edit: editor, party: () => partyViews[state.party.screen]() };

// ---------- confetti ----------
function confetti(n) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.getElementById('confetti'), g = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const colors = ['#ff5d5d', '#17c3b2', '#4d7cff', '#ff8ad4', '#ffffff', '#ff9f1c'];
  const bits = Array.from({ length: n }, () => ({ x: Math.random() * c.width, y: -Math.random() * c.height * .6, v: 3 + Math.random() * 4, s: 6 + Math.random() * 8, a: Math.random() * 6, c: colors[Math.floor(Math.random() * colors.length)] }));
  const start = performance.now();
  (function draw(t) {
    g.clearRect(0, 0, c.width, c.height);
    if (t - start > 4500) return;
    for (const b of bits) {
      b.y += b.v; b.a += .1; b.x += Math.sin(b.a) * 1.5;
      g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); g.restore();
    }
    requestAnimationFrame(draw);
  })(start);
}

show();
}
