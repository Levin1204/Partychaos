'use strict';
// 50 funny group names and the games a new collection starts with.
const GROUP_NAMES = `🦄 Die Glitzer-Einhörner|🥔 Kartoffelkommando|🐧 Pinguin-Patrouille|🥒 Die Gurkentruppe|🦥 Turbo-Faultiere
🍕 Pizza-Piraten|🐔 Die wilden Hühner|🧦 Einsame Socken|🦖 Dino-Disco|🥨 Brezel-Bande
🐌 Schnecken-Express|🧀 Käse-Kartell|🦩 Flotte Flamingos|🌭 Würstchen-WG|🐸 Frosch-Fraktion
🍌 Bananen-Biegerei|🦝 Waschbär-Wache|🧻 Die letzte Rolle|🐙 Achtarm-Allianz|🥑 Avocado-Armee
🐐 Zickenzone|🍩 Donnerdonuts|🦦 Otter-Orden|🧄 Knoblauch-Klub|🐢 Schildkröten-Sprinter
🌵 Kuschelkakteen|🐹 Hamster im Rad|🥞 Pfannkuchen-Power|🦔 Igel-Umarmer|🍿 Popcorn-Propheten
🐝 Die Hummelflieger|🧅 Zwiebel-Zirkel|🦘 Hüpfburg-Helden|🍄 Pilz-Polizei|🐊 Krokodil-Klatscher
🥕 Möhren-Mafia|🦉 Nachteulen-Nation|🧃 Trinkpäckchen-Trupp|🐿️ Nussknacker-Gang|🍉 Melonen-Monarchie
🦆 Enten-Elite|🌮 Taco-Tornado|🐑 Schäfchen-Schubser|🧁 Muffin-Mutanten|🦂 Skorpion-Schunkler
🍟 Fritten-Freunde|🐳 Planschwale|🥦 Brokkoli-Brigade|🤖 Rostige Roboter|👻 Gespenster-Gewerkschaft`
  .split(/[|\n]/).map(s => ({ emoji: s.slice(0, s.indexOf(' ')), name: s.slice(s.indexOf(' ') + 1) }));

const EMOJIS = ['🎲', '✊', '💪', '🎯', '🥚', '🎈', '🎤', '🎭', '🧠', '🃏', '🏓', '⚽', '🎳', '🥤', '🍪', '🕺', '🧩', '🪑', '🏃', '🤫', '🎵', '🧊', '🪙', '🎉', '🎀', '🐟', '💥'];

// People who often play, to be added with one tap.
const KNOWN_PLAYERS = [
  { name: 'Familie Redel', players: ['Sergej', 'Jana', 'Levin', 'Denny', 'Olivia'] },
  { name: 'Familie Dutt', players: ['Noah', 'Jonas', 'Dominik', 'Eugen', 'Lena'] },
  { name: 'Familie Merk', players: ['Oma Merk', 'Opa Merk'] },
  { name: 'Großeltern Redel', players: ['Oma Redel', 'Opa Redel'] },
];

// `materials`: what the game needs, one entry per thing: 'Schere', 'Glas: 1', 'Trinkhalme: 1 pro Spieler' or 'Pappbecher: 10 pro Gruppe'.
// `usedUp`: things that are broken afterwards, so the next game needs new ones. `seconds`: the timer of games against the clock.
// `scene`: the cartoon in anim.js. `words`: the list in WORDS. Saved games without these fields get them by name, see extra() in logic.js.
// `rules`: what a variant changes about its game, by the name of the variant. `changed`: like `since`, for variants added later.
// `since`: the version of the collection that brought the game; load() adds newer ones to saved collections once.
const COLLECTION = 10;
const STARTER_GAMES = [
  { name: 'Schere, Stein, Papier', emoji: '✊', type: 'duel', points: 1, scene: 'rps', materials: [], desc: 'Der Klassiker. Wer zuerst zwei Runden gewinnt, holt den Punkt.' },
  { name: 'Armdrücken', emoji: '💪', type: 'duel', points: 1, scene: 'arm', materials: ['Tisch'], desc: 'Ellbogen auf den Tisch, Hände fassen, los! Wessen Handrücken zuerst den Tisch berührt, verliert.' },
  { name: 'Becher-Turm', emoji: '🥤', type: 'duel', points: 1, scene: 'tower', materials: ['Pappbecher: 10 pro Gruppe'], desc: 'Baut aus zehn Bechern eine Pyramide. Wessen Turm zuerst steht, gewinnt.' },
  { name: 'Nicht lachen!', emoji: '🤫', type: 'duel', points: 1, scene: 'laugh', materials: [], desc: 'Schaut euch in die Augen. Grimassen sind erlaubt. Wer zuerst lacht, verliert.' },
  { name: 'Münzwurf ins Glas', emoji: '🪙', type: 'duel', points: 1, scene: 'coin', materials: ['Münzen: 3 pro Gruppe', 'Glas: 1'], desc: 'Werft abwechselnd Münzen aus zwei Metern in ein Glas. Der erste Treffer zählt.' },
  { name: 'Pantomime', emoji: '🎭', type: 'group', points: 5, scene: 'mime', materials: [], seconds: 180, words: 'mime', desc: 'Einer spielt vor, die eigene Gruppe rät. Welche Gruppe errät in drei Minuten die meisten Begriffe?' },
  { name: 'Luftballon-Staffel', emoji: '🎈', type: 'group', points: 7, scene: 'balloon', materials: ['Luftballons: 2 pro Gruppe', 'Stühle: 1 pro Gruppe'], desc: 'Lauft mit einem Ballon zwischen den Knien einmal um den Stuhl und übergebt ihn. Die schnellste Gruppe gewinnt.' },
  { name: 'Schleifenregen', emoji: '🎀', type: 'group', points: 2, since: 2,
    variants: ['Jeder fängt eine Schleife', 'Jeder fängt zwei direkt hintereinander', 'Jeder fängt insgesamt zwei'],
    scene: 'bows', materials: ['Geschenkschleifen: 2 pro Spieler', 'Pappbecher: 1 pro Spieler', 'Stühle: 1 pro Gruppe'],
    desc: 'Einer aus jeder Gruppe sitzt mit dem Rücken zu seiner Gruppe und wirft Geschenkschleifen über die Schulter. Die anderen fangen sie mit Pappbechern. Welche Gruppe zuerst alles gefangen hat, gewinnt den Durchgang.' },
  { name: 'Flossen-Flitzer', emoji: '🐟', type: 'duel', points: 1, since: 3,
    variants: ['Auf den Teller', 'Über die Ziellinie, etwa 3 Meter'],
    scene: 'fish', materials: ['Papier', 'Schere', 'Pappteller: 2 pro Gruppe'],
    desc: 'Schneidet pro Gruppe einen Papierfisch aus, etwas kleiner als eine Handfläche. Schlagt mit einem Pappteller auf den Boden oder Tisch, damit der Luftzug den Fisch ins Ziel treibt. Zum Teller startet ihr gleich weit entfernt, zur Ziellinie nebeneinander. Der erste Fisch im Ziel gewinnt.' },
  { name: 'Buchstabensuppe', emoji: '🥤', type: 'group', points: 3, since: 4,
    scene: 'letters', words: 'letters', materials: ['Trinkhalme: 1 pro Spieler', 'Papier', 'Stift', 'Schere', 'Tisch'],
    desc: 'Alle Gruppen legen dasselbe Wort, zum Beispiel „Silvester 2027“. Lauft einzeln los, saugt mit dem Trinkhalm einen Papierbuchstaben an und bringt ihn zum Tisch. Fällt er herunter, muss er zurück und der Lauf beginnt neu. Das erste fertige Wort gewinnt, dann kommt ein neues.' },
  { name: 'Tröten-Express', emoji: '🎉', type: 'group', points: 2, since: 5,
    variants: ['Jeden Durchgang wechselt die Richtung', 'Einmal hin und wieder zurück'],
    scene: 'express', materials: ['Partytröten: 1 pro Spieler', 'Trinkhalme: 1 pro Gruppe', 'Pappbecher: 2 pro Gruppe', 'Stühle: 1 pro Spieler'],
    desc: 'Jede Gruppe sitzt in einer Reihe, an einem Ende ein Becher mit Trinkhalm, am anderen ein leerer. Schnappt den Halm mit der Partytröte und gebt ihn von Tröte zu Tröte weiter. Landet er zuerst im leeren Becher, gewinnt ihr den Durchgang. Der erste läuft von links nach rechts.' },
  { name: 'Becher kaputt machen', emoji: '💥', type: 'duel', points: 1, multi: true, since: 6, changed: 8,
    variants: ['Jeder gegen jeden', 'Team'],
    rules: { Team: { type: 'group', points: 3, multi: true, scene: 'crushTeam', materials: ['Pappbecher: 3 pro Gruppe', 'Augenbinden: 1 pro Gruppe'],
      desc: 'Jede Gruppe hat drei Pappbecher. Mit verbundenen Augen läuft abwechselnd einer aus jeder Gruppe los und zertritt einen Becher der Gegner. Wer zuerst alle drei schafft, gewinnt. Wer später angefangen hat, darf noch einmal. Bei mehr als zwei Gruppen greift jede die nächste an.' } },
    scene: 'crush', materials: ['Pappbecher: 1 pro Spieler', 'Augenbinden: 1 pro Gruppe'], usedUp: ['Pappbecher'],
    desc: 'Vor jedem Spieler steht in etwa fünf Metern ein Pappbecher auf dem Boden. Alle starten gleichzeitig mit verbundenen Augen, gern gegenüber, und haben einen Tritt. Wer seinen Becher zertritt, holt einen Punkt. Wer ihn beim Laufen nur berührt, geht leer aus.' },
  { name: 'Trötenalarm', emoji: '🎯', type: 'group', points: 2, since: 7,
    scene: 'alarm', materials: ['Partytröten: 1 pro Spieler', 'Pappbecher: 10 pro Gruppe', 'Geschenkschleifen: 10 pro Gruppe', 'Tisch'],
    desc: 'Jede Gruppe hat eine Reihe von etwa zehn Bechern auf dem Tisch, auf jedem liegt eine Geschenkschleife. Lauft nacheinander hin und schießt mit der Partytröte eine herunter. Jeder hat nur einen Versuch, dann zurück und abklatschen. Wer zuerst alle abgeschossen hat, gewinnt den Durchgang.' },
  { name: 'Ping-Pong-Express', emoji: '🏓', type: 'group', points: 2, since: 9,
    scene: 'pingpong', materials: ['Tischtennisbälle: 1 pro Gruppe', 'Pappbecher: 1 pro Gruppe', 'Tisch', 'Stühle: 1 pro Spieler'],
    desc: 'Die Gruppen sitzen sich am Tisch gegenüber, jede mit einem Becher und einem Tischtennisball. Der Ball muss einmal auf dem Tisch aufkommen und dann im Becher landen. Wer trifft, gibt Becher und Ball weiter. Die Gruppe, bei der zuerst alle getroffen haben, gewinnt den Durchgang.' },
];

// Games that no longer come with the app, with the version of the collection that dropped them; load() takes them out of saved collections once.
const DROPPED_GAMES = [{ name: 'Lieder raten', dropped: 8 }];

const MATERIAL_ICONS = { Pappbecher: '🥤', Partytröten: '🎉', Trinkhalme: '🧃', Geschenkschleifen: '🎀', Luftballons: '🎈', Tischtennisbälle: '🏓', Pappteller: '🍽️', Augenbinden: '🙈',
  Münzen: '🪙', Glas: '🥛', Papier: '📄', Stift: '✏️', Schere: '✂️', Tisch: '🪵', Stühle: '🪑' };

// Ideas for the games that need words. `mime` is only for the one who acts, `letters` for everybody.
const WORDS = {
  mime: ['Affe', 'Elefant', 'Känguru', 'Pinguin', 'Huhn', 'Schlange', 'Krokodil', 'Katze', 'Kaugummi', 'Zähne putzen', 'Rasen mähen', 'Auto waschen', 'Baby wickeln', 'Pizza backen',
    'Spaghetti essen', 'Eis schlecken', 'Popcorn', 'Fahrrad fahren', 'Skifahren', 'Schwimmen', 'Tennis', 'Boxen', 'Torwart', 'Bowling', 'Angeln', 'Seilspringen', 'Gewichtheben', 'Yoga', 'Friseur',
    'Zahnarzt', 'Feuerwehr', 'Polizist', 'Kellner', 'Dirigent', 'Rockstar', 'Ballett', 'Zauberer', 'Clown', 'Roboter', 'Pirat', 'Gespenst', 'Vampir', 'Cowboy', 'Astronaut', 'Superheld', 'Selfie machen',
    'Handy verloren', 'Schlüssel suchen', 'Bus verpassen', 'Im Stau stehen', 'Achterbahn', 'Karussell', 'Sonnenbrand', 'Schneemann bauen', 'Schlitten fahren', 'Weihnachtsbaum schmücken', 'Geschenk auspacken',
    'Feuerwerk', 'Raclette', 'Sekt öffnen', 'Um Mitternacht anstoßen', 'Wunderkerze', 'Kater am Morgen', 'Luftballon aufblasen', 'Limbo', 'Hochzeit', 'Mücke im Zimmer', 'Heißer Kaffee', 'Zwiebeln schneiden',
    'Regenschirm im Sturm', 'Aufzug', 'Möbel aufbauen', 'Koffer packen', 'Staubsaugen', 'Fernbedienung suchen', 'Schnarchen', 'Mondlandung', 'Dinosaurier', 'Klavier spielen', 'Schlagzeug'],
  letters: ['SILVESTER', 'KONFETTI', 'FEUERWERK', 'RAKETE', 'NEUJAHR', 'PARTY', 'GLÜCK', 'KLEEBLATT', 'RACLETTE', 'FONDUE', 'BOWLE', 'KNALLER', 'LUFTBALLON', 'WUNDERKERZE', 'TANZEN', 'MUSIK', 'FAMILIE', 'FREUNDE',
    'MITTERNACHT', 'GIRLANDE', 'KUCHEN', 'PIZZA', 'TRÖTE', 'CHAOS', 'SIEGER', 'POKAL', 'WINTER', 'SCHNEE', 'JANUAR', 'COUNTDOWN'],
};
