// 50 funny group names and the games a new collection starts with.
export const GROUP_NAMES = `🦄 Die Glitzer-Einhörner|🥔 Kartoffelkommando|🐧 Pinguin-Patrouille|🥒 Die Gurkentruppe|🦥 Turbo-Faultiere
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

export const EMOJIS = ['🎲', '✊', '💪', '🎯', '🥚', '🎈', '🎤', '🎭', '🧠', '🃏', '🏓', '⚽', '🎳', '🥤', '🍪', '🕺', '🧩', '🪑', '🏃', '🤫', '🎵', '🧊', '🪙', '🎉'];

export const STARTER_GAMES = [
  { name: 'Schere, Stein, Papier', emoji: '✊', type: 'duel', points: 5, desc: 'Der Klassiker. Wer zuerst zwei Runden gewinnt, holt den Punkt.' },
  { name: 'Armdrücken', emoji: '💪', type: 'duel', points: 5, desc: 'Ellbogen auf den Tisch, Hände fassen, los! Wessen Handrücken zuerst den Tisch berührt, verliert.' },
  { name: 'Becher-Turm', emoji: '🥤', type: 'duel', points: 5, desc: 'Baut aus zehn Bechern eine Pyramide. Wessen Turm zuerst steht, gewinnt.' },
  { name: 'Nicht lachen!', emoji: '🤫', type: 'duel', points: 5, desc: 'Schaut euch in die Augen. Grimassen sind erlaubt. Wer zuerst lacht, verliert.' },
  { name: 'Münzwurf ins Glas', emoji: '🪙', type: 'duel', points: 5, desc: 'Werft abwechselnd Münzen aus zwei Metern in ein Glas. Der erste Treffer zählt.' },
  { name: 'Pantomime', emoji: '🎭', type: 'group', points: 5, desc: 'Einer spielt vor, die eigene Gruppe rät. Welche Gruppe errät in drei Minuten die meisten Begriffe?' },
  { name: 'Lieder raten', emoji: '🎵', type: 'group', points: 5, desc: 'Der Spielmacher spielt Lieder an. Die Gruppe, die zuerst fünf Titel errät, gewinnt.' },
  { name: 'Luftballon-Staffel', emoji: '🎈', type: 'group', points: 7, desc: 'Lauft mit einem Ballon zwischen den Knien einmal um den Stuhl und übergebt ihn. Die schnellste Gruppe gewinnt.' },
];
