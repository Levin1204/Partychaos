'use strict';
{ // own scope: names like "top" already exist in every browser window
const state = load();
let curtain = null;                        // the show that lies above the page right now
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
/** The cartoon and below it (or beside it, on wide screens) what there is to know about the game. `g` is the game as its variant plays it. */
function about(g, image, ...more) {
  const things = materialList([g], active(state.party).length, state.party.groupCount);
  return h('section.intro.explain', {}, cartoon(extra(g, 'scene'), { emoji: g.emoji, type: g.type, multi: g.multi, variant: g.variant || 0 }),
    h('div.about', {}, h('h2', !image && `${g.emoji} `, g.name), image && picture({ image }, '.large'), more,
      g.desc && h('p.desc', g.desc), things.length > 0 && h('p.needs', {}, h('b', 'Ihr braucht: '), things.map(amount).join(', '))));
}
const amount = x => (x.count ? `${x.count} × ${x.name}` : x.name);
/** Explains a game without choosing it. */
function explain(g, minutes) {
  const d = h('dialog.info', { 'aria-label': g.name, onclick: e => { if (e.target === d) shut(d); } },
    about(g, g.image, h('p.badge', typeLabel(g)), h('p.badge', `⏱ ${duration(minutes)}`)),
    !g.desc && h('p.small.center', 'Für dieses Spiel gibt es noch keine Erklärung.'),
    g.variants?.length > 0 && h('div.kinds', {}, h('b', 'Spielvarianten'), h('ul', {}, g.variants.map((v, i) => h('li', i === (g.variant || 0) ? `${v} (gewählt)` : v, g.rules?.[v]?.desc && g.rules[v].desc !== g.desc ? `: ${g.rules[v].desc}` : '')))),
    h('button.plain.wide', { type: 'button', onclick: () => shut(d) }, 'Schließen'));
  openDialog(d);
}
const duration = m => `ca. ${m < 60 ? '' : `${Math.floor(m / 60)} Std.`}${m >= 60 && m % 60 ? ' ' : ''}${m % 60 ? `${m % 60} Min.` : ''}`;
function show(next = page) {
  const same = next === page && root.dataset.view === viewKey(next);
  page = next;
  if (viewKey(next) !== 'party-play') stopTimer();
  if (!same) curtain?.end();
  setFormat();
  if (!same) document.getElementById('toast').className = ''; // before keep(), which may have something to say
  keep();
  root.replaceChildren(...views[page]().flat().filter(Boolean));
  root.dataset.view = viewKey(page);
  if (!same) { window.scrollTo(0, 0); root.classList.remove('enter'); void root.offsetWidth; root.classList.add('enter'); }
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
  state.party = { screen: 'players', players: [], groupCount: 2, picks: [], games: [], results: [], current: null, have: state.materials || null };
  show('party');
}
const soundText = () => (sound.on ? '🔊 Töne an' : '🔇 Töne aus');
function home() {
  return [h('section.home', {},
    h('div.brand', {}, h('img.logo', { src: 'icon.svg', alt: '' }), h('h1.title', {}, h('span', 'Party'), h('span', 'chaos'))),
    h('div.menu', {}, h('p.lead', 'Bunt gemischte Gruppen, verrückte Spiele und am Ende ein Sieger.'),
      h('button.big', { onclick: newParty }, '🎉 Neue Spielparty'),
      h('button.big.plain', { onclick: () => show('settings') }, '⚙️ Spiele verwalten'),
      state.history?.length > 0 && h('button.big.plain', { onclick: () => show('history') }, '📜 Vergangene Partys'),
      h('div.pair', {}, h('button.plain.formattext', { onclick: switchFormat }, formatText()),
        h('button.plain', { onclick: () => { sound.on = !sound.on; state.sound = sound.on; show(); sound('point'); } }, soundText())),
      h('p.small', `${state.games.length} Spiele in deiner Sammlung`)))];
}

// ---------- past parties ----------
const day = date => new Date(date).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
const winnersOf = list => list.filter(x => x.place === 1).map(x => x.name);
const several = names => (names.length > 3 ? `${names.length} Spieler` : names.join(' & '));
function history() {
  const open = x => {
    const d = h('dialog.info.past', { 'aria-label': day(x.date), onclick: e => { if (e.target === d) shut(d); } }, h('h2.sub', day(x.date)), h('p.small', x.games.join(', ')), table(x.ranking),
      h('button.plain.wide', { type: 'button', onclick: () => shut(d) }, 'Schließen'));
    openDialog(d);
  };
  return [top('Vergangene Partys', () => show('home')),
    h('ul.games', {}, state.history.map(x => h('li.card', {}, h('button.pick', { onclick: () => open(x) }, h('span.pic', '👑'),
      h('span.text', {}, h('b', several(winnersOf(x.ranking))), h('small', day(x.date)), h('small', `${x.ranking.length} Spieler, ${x.games.length} ${x.games.length === 1 ? 'Spiel' : 'Spiele'}`)), h('span.arrow', '›'))))),
    bottom(h('button.danger.wide', { onclick: () => ask('Alle vergangenen Partys löschen?', 'Löschen', () => { state.history = []; show('home'); }) }, '🗑 Verlauf löschen'))];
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
    const known = p.players.find(x => x.name.toLowerCase() === name.toLowerCase());
    if (known?.gone) { delete known.gone; continue; }
    if (known) { toast(`${name} ist schon dabei.`); continue; }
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
    bottom(h('button.big', { onclick: () => go('materials') }, 'Weiter zum Material'))];
}
const icon = name => MATERIAL_ICONS[name] || '📦';
/** What is there? null: does not matter; a list: only these things. */
function materials() {
  const p = state.party, have = p.have || null, all = [...new Set(state.games.flatMap(g => [g, ...Object.keys(g.rules || {}).map(v => withVariant(g, g.variants.indexOf(v)))].flatMap(materialNames)))].sort((a, b) => a.localeCompare(b, 'de'));
  const set = list => { p.have = state.materials = list; show(); };
  const isIn = name => !!have?.some(x => x.toLowerCase() === name.toLowerCase());
  const fit = state.games.filter(g => !missing(withVariant(g), have).length).length;
  return [top('Was habt ihr da?', () => go('count')),
    h('p.small', 'Tippe an, was ihr zur Hand habt. Die passenden Spiele stehen dann oben.'),
    h('div.choice', {}, h('button', { 'aria-pressed': String(!have), onclick: () => set(null) }, h('span', '🤷'), 'Egal, zeig alles'), h('button', { 'aria-pressed': String(have?.length === 0), onclick: () => set([]) }, h('span', '🙅'), 'Nichts davon')),
    h('div.things', {}, all.map(name => h('button', { 'aria-pressed': String(isIn(name)), onclick: () => set(isIn(name) ? have.filter(x => x.toLowerCase() !== name.toLowerCase()) : [...(have || []), name]) }, h('span', icon(name)), name))),
    bottom(h('p.total', have ? `${fit} von ${state.games.length} Spielen passen` : `${state.games.length} Spiele zur Auswahl`), h('button.big', { onclick: () => go('games') }, 'Weiter zu den Spielen'))];
}
function pickGames() {
  const p = state.party;
  p.picks = p.picks.filter(x => state.games.some(g => g.id === x.id));
  const toggle = g => {
    const i = p.picks.findIndex(x => x.id === g.id);
    if (i < 0) p.picks.push({ id: g.id, points: g.points, variant: 0 }); else p.picks.splice(i, 1);
    show();
  };
  const pickOf = g => p.picks.find(x => x.id === g.id), asPicked = g => ({ ...withVariant(g, pickOf(g)?.variant), variant: pickOf(g)?.variant || 0 });
  const minutes = g => lengthOf(asPicked(g)), lacks = g => missing(asPicked(g), p.have), ids = () => p.picks.map(x => x.id).join();
  const suggest = m => {
    const make = () => {
      const list = suggestGames(state.games, m, lengthOf, p.have);
      if (!list.length) { toast('Mit eurem Material passt kein Spiel. Tippe selbst welche an.'); return; }
      p.picks = list.map(g => ({ id: g.id, points: g.points, variant: 0 })); p.suggested = ids(); show();
      toast(`${list.length} ${list.length === 1 ? 'Spiel' : 'Spiele'} gewählt. Noch einmal tippen mischt neu.`);
    };
    if (p.picks.length && p.suggested !== ids()) ask('Deine Auswahl durch einen Vorschlag ersetzen?', 'Ersetzen', make); else make();
  };
  const card = g => {
    const pick = pickOf(g), now = asPicked(g), gone = lacks(g);
    return h(`li.card${pick ? '.on' : ''}`, {},
      h('div.line', {},
        h('button.open', { onclick: () => explain(now, minutes(g)), 'aria-label': `Erklärung: ${g.name}` }, picture(g), h('i', '?')),
        h('button.pick', { onclick: () => toggle(g), 'aria-pressed': String(!!pick) },
          h('span.text', {}, h('b', g.name), h('small', kind(now)), h('small', `⏱ ${duration(minutes(g))}`), gone.length > 0 && h('small.lacks', `Es fehlt: ${gone.join(', ')}`)),
          h('span.tick', pick ? p.picks.indexOf(pick) + 1 : ''))),
      pick && options(pick, now, v => {
        Object.assign(pick, v);
        if ('variant' in v && g.rules) pick.points = withVariant(g, v.variant).points;
        show();
      }));
  };
  const ready = state.games.filter(g => !lacks(g).length), rest = state.games.filter(g => lacks(g).length);
  return [top('Welche Spiele?', () => go('materials'), h('button.round', { onclick: () => show('settings'), 'aria-label': 'Spiele verwalten' }, '⚙️')),
    h('p.small', 'Tippe die Spiele an, die ihr spielen wollt. Ein Tipp auf das Bild links zeigt die Animation und die Erklärung.'),
    state.games.length > 0 && h('div.suggest', { role: 'group', 'aria-label': 'Party vorschlagen' }, h('b', '✨ Vorschlag für'), h('span', {}, [[30, '30 Min.'], [60, '1 Std.'], [90, '1½ Std.'], [120, '2 Std.']].map(([m, text]) => h('button', { onclick: () => suggest(m) }, text)))),
    !state.games.length && h('p.empty', {}, h('span', '🫙'), 'Deine Sammlung ist leer. Lege über ⚙️ Spiele an.'),
    ready.length > 0 && h('ul.games', {}, ready.map(card)),
    rest.length > 0 && h('h2.sub', 'Dafür fehlt euch noch etwas'), rest.length > 0 && h('ul.games', {}, rest.map(card)),
    bottom(p.picks.length > 0 && totalLength(), h('button.big', { disabled: !p.picks.length, onclick: () => go('order') }, p.picks.length ? `Weiter mit ${p.picks.length} ${p.picks.length === 1 ? 'Spiel' : 'Spielen'}` : 'Weiter'))];
}
/** The chosen games in the order of play, each as its variant plays it, with the points for this party. */
const chosen = () => state.party.picks.map(x => ({ ...withVariant(state.games.find(g => g.id === x.id), x.variant), points: x.points, variant: x.variant || 0 }));
const lengthOf = g => estimateMinutes(withVariant(g, g.variant), state.party.players.length, state.party.groupCount);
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
    packing(),
    bottom(totalLength(), h('button.big', { onclick: begin }, '🚀 Party starten'))];
}
/** What to get ready for the whole party, to tick off. */
function packing() {
  const p = state.party, list = materialList(chosen(), p.players.length, p.groupCount), packed = p.packed || [];
  if (!list.length) return h('section.packing', {}, h('h2.sub', '🎒 Material'), h('p', 'Für diese Spiele braucht ihr gar nichts.'));
  return h('section.packing', {}, h('h2.sub', '🎒 Material für die ganze Party'),
    h('ul', {}, list.map(x => { const on = packed.includes(x.name);
      return h('li', {}, h('button', { 'aria-pressed': String(on), title: x.games.join(', '), onclick: () => { p.packed = on ? packed.filter(n => n !== x.name) : [...packed, x.name]; show(); } }, h('span', on ? '✅' : icon(x.name)), amount(x))); })),
    h('p.small', 'Hake ab, was bereitliegt. Für Zusatzrunden und kaputte Sachen legt etwas mehr hin.'));
}
function begin() {
  const p = state.party;
  // a copy: later changes to the collection do not touch a running party
  p.games = chosen().map(g => {
    const { id, name, emoji, type, desc, multi = false, variants = [], variant, points } = g, more = {};
    for (const key of ['scene', 'materials', 'seconds', 'words']) { const v = extra(g, key); if (v !== undefined) more[key] = v; }
    return { id, name, emoji, type, desc, multi, variants, variant: variants[variant] ? variant : 0, points, ...more };
  });
  state.lastPlayers = p.players.map(x => x.name);
  startGame(p, GROUP_NAMES); show(); mixShow();
}

// ---------- playing ----------
const progress = () => h('p.progress', `Spiel ${state.party.results.length + 1} von ${state.party.games.length}`);
const menu = () => h('button.round', { 'aria-label': 'Spielparty beenden', onclick: endEarly }, '🏁');
function endEarly() {
  const p = state.party;
  if (!p.results.length && !p.current?.base) return leave();
  ask(`Spielparty jetzt beenden und die Rangliste zeigen?${p.current ? ` ${p.current.base ? 'Die laufende Zusatzrunde' : 'Das laufende Spiel'} zählt nicht.` : ''}`, 'Beenden', () => { cancelGame(p); go('end'); endShow(); });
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
    about(g, image, h('p.badge', typeLabel(g)), g.variants?.length > 0 && h('p.badge', g.variants[g.variant])),
    bottom(h('button.big', { onclick: () => { go('play'); countdown(); } }, 'Los geht’s!'))];
}
function win(i) {
  const c = state.party.current, g = currentGame(), one = [i].flat(), names = one.map(x => (g.type === 'duel' ? playerName(c.matches[c.winners.length]?.[x] ?? c.matches[0][x]) : c.groups[x].name));
  if (isDecided(state.party)) return;
  c.winners.push(i); delete c.hits; show(); if (!Array.isArray(i) || i.length) sound('point');
  if (one.length) winShow(several(names), one[0], g.points);
  if (g.type === 'group' && calm()) toast(one.map(x => `${c.groups[x].name}: +${points(g.points)}`).join(', '));
}
/** Games where everybody can score: mark any number of players, then book the round. */
function toggleHit(i) {
  const c = state.party.current, hits = c.hits || [];
  c.hits = hits.includes(i) ? hits.filter(x => x !== i) : [...hits, i]; show();
}
function undo() {
  const c = state.party.current, last = c.winners.pop();
  if (Array.isArray(last)) c.hits = last;
  show(); sound('undo');
}
// ---------- timer and words ----------
let timer = null, ticking; // { total, left, end }: seconds; `end` is set while it runs
const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function stopTimer() { clearInterval(ticking); timer = null; }
function timerBar(g) {
  const seconds = extra(g, 'seconds');
  if (!timer && !seconds) return h('button.plain', { onclick: () => { timer = { total: 60, left: 60 }; show(); } }, '⏱ Timer');
  timer ||= { total: seconds, left: seconds };
  const t = timer, set = by => { t.total = Math.min(1800, Math.max(10, t.total + by)); t.left = t.total; show(); };
  const run = () => {
    if (t.end) { clearInterval(ticking); t.end = null; show(); return; }
    if (t.left <= 0) t.left = t.total;
    t.end = Date.now() + t.left * 1000; sound('tick');
    ticking = setInterval(() => {
      const left = Math.max(0, Math.ceil((t.end - Date.now()) / 1000));
      if (left === t.left) return;
      t.left = left; if (left && left <= 5) sound('tick');
      if (!left) { clearInterval(ticking); t.end = null; sound('alarm'); show(); toast('⏰ Die Zeit ist um!'); return; }
      const b = root.querySelector('.timer b'); if (b) { b.textContent = clock(left); b.parentNode.classList.toggle('soon', left <= 10); }
    }, 200);
    show();
  };
  return h(`div.timer${t.end && t.left <= 10 ? '.soon' : ''}`, { role: 'group', 'aria-label': 'Timer' },
    !t.end && h('button', { onclick: () => set(t.total <= 30 ? -10 : -30), disabled: t.total <= 10, 'aria-label': 'kürzer' }, '−'), h('b', { role: 'timer' }, clock(t.left)), !t.end && h('button', { onclick: () => set(t.total < 30 ? 10 : 30), 'aria-label': 'länger' }, '+'),
    h('button.go', { onclick: run, 'aria-label': t.end ? 'Timer anhalten' : 'Timer starten' }, t.end ? '⏸' : '▶'));
}
const stack = {}; // the words still to come, so that none comes twice before all had their turn
const nextWord = list => { if (!stack[list]?.length) stack[list] = shuffle(WORDS[list]); return stack[list].pop(); };
/** Pantomime: only the one who acts may look. Letters: everybody lays the same word. */
function wordDialog(list) {
  const secret = list === 'mime', box = h('div.word', { 'aria-live': 'polite' });
  let word = nextWord(list), shown = !secret;
  const reveal = h('button.plain', { type: 'button', onclick: () => { shown = !shown; draw(); } });
  const draw = () => { box.replaceChildren(shown ? word : '🙈'); reveal.textContent = shown ? 'Verdecken' : 'Aufdecken'; };
  const d = h('dialog.words', { 'aria-label': secret ? 'Begriff' : 'Wort' }, h('p', secret ? 'Nur wer vorspielt, schaut hin!' : 'Legt dieses Wort:'), box,
    h('div.choice', {}, secret && reveal, h('button.plain', { type: 'button', onclick: () => { word = nextWord(list); shown = !secret; draw(); } }, secret ? 'Nächster Begriff' : 'Neues Wort'),
      h('button.yes', { type: 'button', onclick: () => shut(d) }, 'Schließen')));
  draw(); openDialog(d);
}
const tools = g => h('div.tools', {}, timerBar(g), WORDS[extra(g, 'words')] && h('button.plain', { onclick: () => wordDialog(extra(g, 'words')) }, extra(g, 'words') === 'mime' ? '🎭 Begriff ziehen' : '🔤 Wort ziehen'));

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
        h(`button.fighter${c.hits ? '' : duel ? '.dash' : '.pop'}`, { style: color(i), onclick: () => (multi ? toggleHit(i) : win(i)), 'aria-pressed': multi ? String(hits.includes(i)) : null }, h('span', hits.includes(i) ? '✅' : x.emoji),
          h('b', duel ? playerName(c.matches[r][i]) : x.name),
          h('small', duel ? x.name + (twice(i) ? ' · zweiter Einsatz' : '') : x.players.map(playerName).join(', ')))])),
    !done && h('p.small.center', multi ? (duel ? 'Tippe alle an, die es geschafft haben.' : 'Tippe alle Gruppen an, die es geschafft haben.') : duel ? 'Tippe auf den Sieger.' : 'Tippe auf die Gruppe, die die Runde gewonnen hat. Spielt so viele Runden, wie ihr wollt.'),
    !done && tools(g),
    scoreboard(c),
    h('button.plain.wide', { onclick: undo, disabled: !r, style: r ? '' : 'visibility:hidden' }, '↩︎ Letzte Wertung zurücknehmen'), // keeps its place, so that nothing jumps
    duel && !done && multi && bottom(h('button.big', { onclick: () => win(hits) }, hits.length ? `Weiter mit ${hits.length} Treffer${hits.length > 1 ? 'n' : ''}` : 'Weiter ohne Treffer')),
    !duel && hits.length > 0 && bottom(h('button.big', { onclick: () => win(hits) }, `Weiter mit ${hits.length} ${hits.length > 1 ? 'Siegergruppen' : 'Siegergruppe'}`)),
    (done || (!duel && !hits.length)) && bottom(h('button.big', { disabled: !r && !c.base, onclick: () => { finishGame(p); show(); gameShow(); } }, duel ? 'Zur Auswertung' : 'Spiel beenden'))];
}
function result() {
  const p = state.party, r = p.results[p.results.length - 1], best = Math.max(...r.scores), more = p.results.length < p.games.length;
  const order = r.groups.map((g, i) => ({ g, i, s: r.scores[i] })).sort((a, b) => b.s - a.s);
  return [top('Auswertung', null, more && menu()), h('p.progress', `${r.emoji} ${r.game}`),
    h('div.groups', {}, order.map(({ g, i, s }) => h('section.group', { style: color(i) },
      h('h2', {}, h('span', best > 0 && s === best ? '🏆' : g.emoji), g.name), h('p.plus', `+${s} für jeden`), h('ul', {}, g.players.map(id => h('li', playerName(id))))))),
    h('h2.sub', 'Zwischenstand'), table(ranking(p.players, p.results)),
    more && h('button.plain.wide', { onclick: () => go('change') }, '🙋 Kommt oder geht jemand?'),
    bottom(h('button.plain.wide', { onclick: () => { replayGame(p); show(); } }, '🔁 Noch eine Runde'), more
      ? h('button.big', { onclick: () => { startGame(p, GROUP_NAMES); show(); mixShow(); } }, '🔀 Nächstes Spiel')
      : h('button.big', { onclick: () => { go('end'); endShow(); } }, '🏆 Zur Siegerehrung'))];
}
/** Between two games: players come and go. Points stay, names of the groups too. */
function change() {
  const p = state.party, here = active(p), played = id => p.results.some(r => r.groups.some(g => g.players.includes(id)));
  const flip = x => {
    if (x.gone) delete x.gone; else if (played(x.id)) x.gone = true; else p.players = p.players.filter(y => y !== x);
    show();
  };
  const input = h('input', { type: 'text', placeholder: 'Neuer Spieler', maxlength: 30, enterkeyhint: 'done', autocomplete: 'off', autocapitalize: 'words', 'aria-label': 'Name des neuen Spielers', onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) add(e); } });
  const add = e => { e.preventDefault(); addPlayers([input.value]); show(); root.querySelector('input').focus(); };
  const others = KNOWN_PLAYERS.flatMap(g => g.players).filter(n => !p.players.some(x => x.name.toLowerCase() === n.toLowerCase()));
  return [top('Wer spielt weiter?', here.length > 1 ? () => go('result') : null),
    h('p.small', 'Tippe an, wer geht oder wiederkommt. Wer geht, behält seine Punkte. Wer neu ist, startet bei 0. Es gilt ab dem nächsten Spiel.'),
    h('div.things', {}, p.players.map(x => h('button', { 'aria-pressed': String(!x.gone), onclick: () => flip(x) }, h('span', x.gone ? '💤' : '✅'), x.name))),
    h('form.row', { onsubmit: add }, input, h('button.square', { type: 'button', onclick: add, 'aria-label': 'Hinzufügen' }, '+')),
    others.length > 0 && h('div.things.new', {}, others.map(n => h('button', { onclick: () => { addPlayers([n]); show(); } }, `+ ${n}`))),
    bottom(h('button.big', { disabled: here.length < 2, onclick: () => go('result') }, here.length < 2 ? 'Mindestens zwei Spieler' : `Fertig, ${here.length} spielen mit`))];
}
const medal = n => ['🥇', '🥈', '🥉'][n - 1] || `${n}.`;
const table = list => h('ol.table', {}, list.map(x => h('li', {}, h('span.place', medal(x.place)), h('b', x.name), h('span', points(x.points)))));
/** The best three places on a cartoon podium; equal points share a step. */
function podium(list) {
  const steps = [1, 2, 3].map(place => ({ place, on: list.filter(x => x.place === place) })).filter(x => x.on.length).map(({ place, on }) => ({ place, names: on.map(x => x.name), points: points(on[0].points) }));
  return h('section.podium', {}, cartoon.once('podium', { steps }), h('div', {}, [2, 1, 3].map(place => { const x = steps.find(s => s.place === place); return h(`b.p${place}`, x ? `${medal(place)} ${several(x.names)}` : ''); })));
}
function end() {
  const p = state.party, list = ranking(p.players, p.results);
  const close = () => {
    state.history = [summary(p, Date.now()), ...(state.history || [])].slice(0, 20);
    state.party = null; show('home');
  };
  return [top('Siegerehrung'), h('p.progress', `Nach ${p.results.length} ${p.results.length === 1 ? 'Spiel' : 'Spielen'}`),
    h('div.finale', {}, podium(list), table(list)),
    bottom(p.results.length < p.games.length && h('button.plain.wide', { onclick: () => go('result') }, '↩︎ Doch weiterspielen'),
      h('button.big', { onclick: () => { ask('Diese Party abschließen? Die Rangliste findest du danach unter „Vergangene Partys“.', 'Schließen', close); } }, 'Fertig'))];
}

// ---------- collection of games ----------
const fromSettings = () => show(state.party ? 'party' : 'home');
function edit(game) {
  const own = game && STARTER_GAMES.find(g => g.name === game.name), more = {};
  if (own) { // fields that came later than the saved game, so that they stay when it gets another name
    for (const key of ['scene', 'seconds', 'words', 'usedUp']) { const v = game[key] ?? own[key]; if (v !== undefined) more[key] = v; }
    if (game.rules && own.rules) more.rules = Object.fromEntries(Object.entries(game.rules).map(([v, x]) => [v, { ...own.rules[v], ...x }]));
  }
  draft = game ? { ...game, ...more, variantText: (game.variants || []).join('\n'), materialText: ((game.materials ?? own?.materials) || []).join('\n') }
    : { id: '', name: '', emoji: '🎲', type: 'duel', points: 1, desc: '', variantText: '', materialText: '', image: '' };
  show('edit');
}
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
    const { variantText, materialText, ...game } = d, lines = text => text.split('\n').map(v => v.trim()).filter(Boolean);
    game.variants = lines(variantText); game.materials = lines(materialText);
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
    h('label.field', {}, 'Material, eins pro Zeile', textarea(d, 'materialText', 500, 'Zum Beispiel\nPappbecher: 10 pro Gruppe\nTrinkhalme: 1 pro Spieler\nTisch')),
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

const partyViews = { players, count, materials, change, games: pickGames, order, groups, intro, play, result, end };
const views = { home, history, settings, edit: editor, party: () => partyViews[state.party.screen]() };

// ---------- small shows in between ----------
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = i => getComputedStyle(document.documentElement).getPropertyValue(`--g${i % 8}`).trim();
/** Lies above the page for a moment and lets every tap through, so nobody has to wait for it. The next tap closes it. */
function interlude(ms, cls, ...content) {
  curtain?.end();
  if (calm()) return;
  const el = h(`div.show.${cls}`, { 'aria-hidden': 'true' }, content), timers = [];
  const end = () => { timers.forEach(clearTimeout); removeEventListener('pointerdown', end, true); el.remove(); if (curtain?.el === el) curtain = null; };
  timers.push(setTimeout(() => el.classList.add('out'), ms - 220), setTimeout(end, ms));
  curtain = { el, end, later: (f, t) => timers.push(setTimeout(f, t)) };
  document.body.append(el);
  setTimeout(() => { if (curtain?.el === el) addEventListener('pointerdown', end, true); }, 60);
}
/** The names whirl around the middle of the screen and fly into their groups. */
function mixShow() {
  sound('mix');
  if (calm()) return;
  root.querySelectorAll('.group.pop').forEach(g => g.classList.remove('pop')); // still growing, so the places would be wrong
  const items = [...root.querySelectorAll('.group li')], n = items.length, cx = innerWidth / 2, cy = innerHeight * .46, rx = Math.min(innerWidth * .33, 420), ry = Math.min(innerHeight * .24, 260), time = 1900;
  const deal = shuffle(items.map((_, i) => i));
  const chips = items.map((li, i) => {
    const b = li.getBoundingClientRect(), size = b.height, chip = h('span.chip', { style: `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${size}px;font-size:${size * .56}px;background:var(--g${i % 8})` }, li.textContent);
    li.style.visibility = 'hidden';
    const from = deal[i] / n * Math.PI * 2, frames = [], mx = cx - b.left - b.width / 2, my = cy - b.top - size / 2;
    for (let k = 0; k <= 16; k++) { const p = k / 16, a = from + p * p * Math.PI * 5, r = k === 0 ? 0 : .55 + .45 * Math.sin(p * Math.PI * 3 + i); frames.push({ offset: p * .7, transform: `translate(${mx + Math.cos(a) * rx * r}px,${my + Math.sin(a) * ry * r}px) scale(${k === 0 ? 0 : 1.15}) rotate(${Math.sin(a * 2) * 12}deg)` }); }
    const land = .74 + .22 * i / n; // one after the other
    frames.push({ offset: land, transform: 'translate(0,0) scale(1.25)' }, { offset: Math.min(1, land + .04), transform: 'none' }, { offset: 1, transform: 'none' });
    chip.animate?.(frames, { duration: time, fill: 'both', easing: 'linear' });
    return chip;
  });
  interlude(time + 260, 'mix', h('span.dice', '🎲'), chips);
  const mine = curtain; // the names themselves come back whatever ends the show
  const watch = new MutationObserver(() => { if (!mine.el.isConnected) { items.forEach(li => { li.style.visibility = ''; }); watch.disconnect(); } });
  watch.observe(document.body, { childList: true });
}
function countdown() {
  interlude(2500, 'count321', ['3', '2', '1', 'LOS!'].map((t, i) => h('b', { style: `animation-delay:${i * .6}s;color:var(--g${[0, 4, 1, 5][i]})` }, t)));
  [0, 600, 1200].forEach(t => curtain?.later(() => sound('tick'), t)); curtain?.later(() => sound('point'), 1800);
}
/** Who has just won a round. */
function winShow(name, i, gained) {
  interlude(1500, 'won', cartoon.once('win', { color: css(i), look: name.length }), h('b', name), h('i', `+${points(gained)}`));
}
function gameShow() {
  const p = state.party, r = p.results[p.results.length - 1], best = Math.max(...r.scores), top = r.groups.map((g, i) => ({ g, i })).filter(x => best > 0 && r.scores[x.i] === best);
  sound('done');
  if (!top.length) return;
  interlude(2900, 'won.team', cartoon.once('team', { color: css(top[0].i), size: top.length > 1 ? 5 : top[0].g.players.length, look: p.results.length }), h('b', top.length > 1 ? 'Gleichstand!' : `${top[0].g.emoji} ${top[0].g.name}`), h('i', top.length > 1 ? top.map(x => x.g.name).join(' & ') : 'gewinnt das Spiel!'));
  curtain?.later(() => confetti(90), 350);
}
function endShow() {
  const wait = calm() ? 0 : 2500;
  if (wait) [700, 1500].forEach(t => setTimeout(() => sound('point'), t));
  setTimeout(() => { if (state.party?.screen === 'end') { confetti(240); sound('fanfare'); } }, wait);
}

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

sound.on = state.sound !== false;
show();
// If the page is replaced by a new version while it is open: what was being edited comes back, and the whole party where nothing can be stored.
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ page, draft, state: storageWorks() ? null : state }));
hot?.ready?.(old => {
  if (old?.state?.games) Object.assign(state, old.state);
  else if (old?.page !== 'edit' || !old.draft) return;
  if (old.draft) draft = old.draft;
  show(old.page === 'party' && !state.party ? 'home' : old.page);
});
}
