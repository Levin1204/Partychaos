'use strict';
// Small cartoons that explain the games. Everything is drawn as SVG and depends only on the time, so every step can be shown at once.
// A scene is a function that puts figures and things on the stage and says step by step where they go. The stage is 400 wide, 225 high, the floor lies at 192.
const cartoon = (() => {
  const INK = '#1b1b3a', A = '#ff6b6b', B = '#2fd0c0', FLOOR = 192;
  const st = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const rad = a => a * Math.PI / 180;

  // ---------- things ----------
  const cup = (c = A) => `<path d="M-9-22L9-22L6.5 0L-6.5 0Z" fill="${c}" ${st(2.5)}/><path d="M-8-15.5L8-15.5" stroke="#fff" stroke-width="3" opacity=".8"/><path d="M-10-22L10-22" ${st(3.5)}/>`;
  const table = (w, h) => `<path d="M${-w / 2 + 10} 0V${-h}M${w / 2 - 10} 0V${-h}" ${st(6)}/><rect x="${-w / 2}" y="${-h - 5}" width="${w}" height="10" rx="4" fill="#d99a5b" ${st()}/>`;
  const chair = () => `<path d="M-13 0V-17M13 0V-17M-14-17V-52" ${st(5)}/><rect x="-17" y="-21" width="34" height="7" rx="3" fill="#b98bff" ${st(2.5)}/><rect x="-19" y="-54" width="8" height="26" rx="4" fill="#b98bff" ${st(2.5)}/>`;
  const balloon = c => `<path d="M0 0q4 8 0 14" fill="none" ${st(2)}/><ellipse cy="-14" rx="12.5" ry="15" fill="${c}" ${st(2.5)}/><path d="M-3 2L3 2L0-1Z" fill="${c}" ${st(2)}/><path d="M-6-20q2-4 5-4" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`;
  const bow = (c = '#ff8ad4') => `<path d="M0 0C-6-11-16-9-14 0C-16 9-6 11 0 0C6-11 16-9 14 0C16 9 6 11 0 0Z" fill="${c}" ${st(2)}/><circle r="3.5" fill="#fff" ${st(2)}/>`;
  const straw = () => `<rect x="-2" y="-17" width="4" height="34" rx="2" fill="#fff" ${st(1.8)}/><path d="M-2-9L2-12M-2 0L2-3M-2 9L2 6" stroke="#e5333f" stroke-width="2.5"/>`;
  const ball = () => `<circle r="5.5" fill="#fff" ${st(2.2)}/>`;
  const plate = () => `<ellipse rx="26" ry="8" fill="#fff" ${st(2.5)}/><ellipse rx="16" ry="4.5" fill="none" stroke="${INK}" stroke-width="1.5" opacity=".5"/>`;
  const fish = c => `<path d="M-10 0L-19-7L-19 7Z" fill="${c}" ${st(2.2)}/><ellipse rx="13" ry="7.5" fill="${c}" ${st(2.2)}/><circle cx="7" cy="-2" r="1.8" fill="${INK}"/><path d="M-2-4q3 4 0 8" fill="none" ${st(1.5)}/>`;
  const coin = () => `<circle r="6.5" fill="#ffd23f" ${st(2.2)}/><path d="M0-3V3" ${st(2)}/>`;
  const glass = () => `<path d="M-15-36L15-36L11 0L-11 0Z" fill="#dff6ff" fill-opacity=".75" ${st()}/><path d="M-8-29L-6-8" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`;
  const tile = l => `<rect x="-10" y="-10" width="20" height="20" rx="3" fill="#fff" ${st(2.2)}/>${text(l, 15, 5.5)}`;
  const text = (t, size = 20, y = 0, fill = INK, halo = 0) => `<text y="${y}" text-anchor="middle" font-size="${size}" font-weight="900" fill="${fill}"${halo ? ` stroke="${INK}" stroke-width="${halo}" stroke-linejoin="round" paint-order="stroke"` : ''}>${t}</text>`;
  const shout = (t, size = 34, c = '#fff') => text(t, size, size / 3, c, 7);
  const bubble = (t, w = 76, side = -1, size = 17) => `<path d="M${side * 12} 14L${side * 24} 30L${side * -2} 16Z" fill="#fff" ${st(2.5)}/><rect x="${-w / 2}" y="-17" width="${w}" height="34" rx="16" fill="#fff" ${st(2.5)}/><path d="M${side * 13} 14.5L${side * -1} 14.5" stroke="#fff" stroke-width="4"/>${text(t, size, size / 3)}`;
  const cloud = t => `<circle cx="-20" cy="34" r="3.5" fill="#fff" ${st(2)}/><circle cx="-13" cy="25" r="5" fill="#fff" ${st(2)}/><ellipse rx="33" ry="22" fill="#fff" ${st(2.5)}/><text y="9" text-anchor="middle" font-size="27">${t}</text>`;
  const burst = (c = '#ffd23f') => { let d = ''; for (let i = 0; i < 20; i++) { const r = i % 2 ? 19 : 34, a = i * Math.PI / 10; d += `${i ? 'L' : 'M'}${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`; } return `<path d="${d}Z" fill="${c}" ${st()}/>`; };
  const crown = () => `<path d="M-13 0L-16-15L-7-8L0-19L7-8L16-15L13 0Z" fill="#ffd23f" ${st(2.5)}/>`;
  const cone = c => `<path d="M-5 0V-34" ${st(3.5)}/><path d="M-5-34L16-27L-5-19Z" fill="${c}" ${st(2.5)}/>`;
  const puff = () => `<path d="M0-9q9 9 0 18M8-6q6 6 0 12" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`;
  const checks = () => { let o = ''; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) o += `<rect x="${j * 7}" y="${i * 7 - 21}" width="7" height="7" fill="${(i + j) % 2 ? '#fff' : INK}"/>`; return `${o}<rect y="-21" width="14" height="42" fill="none" ${st(2)}/>`; };
  const clock = () => `<circle r="19" fill="#fff" ${st()}/><path d="M-4-24H4" ${st(5)}/>`;

  // ---------- figures ----------
  const HAIR = [
    c => `<path d="M-19-88C-20-110 18-112 19-90C12-99 2-98-4-99C-6-93-12-90-19-88Z" fill="${c}" ${st(2.5)}/>`,
    c => `<circle cx="-13" cy="-107" r="8" fill="${c}" ${st(2.5)}/><path d="M-19-86C-21-110 17-112 19-91C8-94-2-97-9-99C-10-92-14-88-19-86Z" fill="${c}" ${st(2.5)}/>`,
    c => `<path d="M-19-86L-23-100L-14-99L-13-112L-3-103L4-114L9-103L19-106L18-91C8-96-6-97-12-94Z" fill="${c}" ${st(2.5)}/>`,
    c => `<path d="M-14-103C-30-98-27-70-22-64L-11-68L-14-90C-4-95 8-97 19-90C18-112-6-112-14-103Z" fill="${c}" ${st(2.5)}/>`,
    c => `<path d="M-19-84C-24-88-22-99-14-101C-11-94-13-88-19-84Z" fill="${c}" ${st(2.5)}/><g fill="none" ${st(2)}><circle cx="3" cy="-88" r="5.5"/><circle cx="14" cy="-88" r="4.5"/></g>`,
  ];
  const LOOKS = [['#ffd0a8', '#6b3f24', 0], ['#ffdcc0', '#f2b134', 1], ['#c98a5b', '#2b2140', 2], ['#ffd0a8', '#c2452d', 3], ['#ffdcc0', '#d9d9e3', 4], ['#e0a878', '#2b2140', 0], ['#ffdcc0', '#6b3f24', 3]];
  const REST = { aL: -8, aR: 12, eL: 10, eR: 14, lL: -4, lR: 5, kL: 0, kR: 0, head: 0, m: 0, b: 0, horn: 0, crown: 0 };
  const limb = (cls, x, y, len, w, skin, sleeve, end) => `<g data-j="${cls}" data-x="${x}" data-y="${y}"><path d="M0 0V${len}" ${st(w + 5)}/><path d="M0 0V${len}" stroke="${sleeve}" stroke-width="${w}" stroke-linecap="round"/><g data-j="${cls}2" data-x="0" data-y="${len}"><path d="M0 0V${len}" ${st(w + 5)}/><path d="M0 0V${len}" stroke="${skin}" stroke-width="${w}" stroke-linecap="round"/>${end}<g data-slot="${cls}" transform="translate(0 ${len + 3})"></g></g></g>`;
  function figure(look, shirt) {
    const [skin, hair, cut] = LOOKS[look % LOOKS.length], hand = `<circle cy="18" r="5" fill="${skin}" ${st(2.5)}/>`, shoe = `<path d="M-5 13H5Q12 14 12 20H-5Z" fill="#fff" ${st(2.5)}/>`, jeans = '#4b5b9e';
    return `${limb('aL', -3, -57, 16, 6, skin, shirt, hand)}${limb('lL', -5, -35, 16, 8, jeans, jeans, shoe)}${limb('lR', 5, -35, 16, 8, jeans, jeans, shoe)}
      <path d="M-13-34L-12-58Q-11-67 0-67Q11-67 12-58L13-34Q0-28-13-34Z" fill="${shirt}" ${st()}/>
      <g data-j="head" data-x="0" data-y="-66"><g transform="translate(0 66)">
        <circle cy="-86" r="20" fill="${skin}" ${st()}/>${HAIR[cut](hair)}
        <g data-eyes><circle cx="4" cy="-87" r="2.6" fill="${INK}"/><circle cx="14" cy="-87" r="2.6" fill="${INK}"/></g>
        <g fill="none" ${st(2.5)}><path data-m="0" d="M3-77q6 6 12 0"/><path data-m="1" d="M2-79Q9-77 16-79Q15-68 9-68Q3-68 2-79Z" fill="#a8243a"/><path data-m="2" d="M5-75H14"/><circle data-m="3" cx="13" cy="-76" r="3" fill="#a8243a"/><path data-m="4" d="M4-73q5-6 11 0"/><g data-m="5"><path d="M3-77H16"/><path d="M7-77V-70Q10-66 13-70V-77Z" fill="#ff8a9b"/></g></g>
        <path data-blind d="M-20-92L19-95L20-83L-20-81Z" fill="#fff" ${st(2.5)}/>
        <g data-horn transform="translate(17 -76)"><path data-hornline d="" fill="none" ${st(9)}/><path data-horncolor d="" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" stroke-dasharray="6 5"/><circle data-roll r="6" fill="#ffd23f" ${st(2.5)}/><path d="M-3 0H5" ${st(5)}/></g>
        <g data-crown transform="translate(0 -104)">${crown()}</g>
      </g></g>
      ${limb('aR', 2, -57, 16, 6, skin, shirt, hand)}`;
  }

  // ---------- stage ----------
  const EASE = { io: p => (p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2), lin: p => p, back: p => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2, in: p => p * p };
  function stage(scene, info) {
    const actors = {}, order = [], steps = [];
    let from = 0, end = 0;
    const s = {
      A, B, FLOOR, cup, table, chair, balloon, bow, straw, ball, plate, fish, coin, glass, tile, text, shout, bubble, cloud, burst, cone, puff, checks, clock, info,
      /** A thing. `slot` puts it into the hand (aL, aR) of a figure, or onto another thing. */
      add(id, svg, p = {}, parent = null, slot = null) { actors[id] = { id, svg, parent, slot, base: { x: 0, y: 0, r: 0, s: 1, f: 1, q: 1, o: 1, ...p }, tracks: {}, waves: [] }; order.push(id); return id; },
      person(id, look, shirt, p = {}) { s.add(id, figure(look, shirt), { ...REST, y: FLOOR, s: .92, ...p }); actors[id].person = true; return id; },
      sit: (id, x, f = 1, p = {}) => ({ x, y: FLOOR + 15, f, lL: 84, lR: 90, kL: -84, kR: -90, ...p }),
      step(caption, seconds) { from = end; end += seconds; steps.push({ caption, from, end }); return s; },
      to(id, props, at = 0, dur = .5, ease = 'io') { for (const id1 of [id].flat()) for (const k in props) (actors[id1].tracks[k] ??= []).push({ t: from + at, d: dur, to: props[k], ease: EASE[ease] }); return s; },
      set: (id, props, at = 0) => s.to(id, props, at, 0),
      /** Swings a value; fades in and out so that nothing jumps. */
      wave(id, prop, amp, freq, at = 0, dur = end - from - at, shift = 0) { for (const id1 of [id].flat()) actors[id1].waves.push({ prop, t: from + at, d: dur, f: p => amp * Math.sin(2 * Math.PI * (freq * p * dur + shift)) * Math.min(1, p * dur / .12, (1 - p) * dur / .12) }); return s; },
      hop(id, height, at = 0, dur = .4, times = 1) { for (const id1 of [id].flat()) actors[id1].waves.push({ prop: 'y', t: from + at, d: dur * times, f: p => -height * 4 * ((p * times) % 1) * (1 - (p * times) % 1) }); return s; },
      toss(id, to, height, at = 0, dur = .7) { return s.to(id, to, at, dur, 'lin').hop(id, height, at, dur); },
      walk(id, x, at = 0, dur = 1, f = null) {
        if (f) s.set(id, { f }, at);
        const n = Math.max(1, Math.round(dur * 2.2)) / dur;
        s.to(id, { x }, at, dur, 'lin').wave(id, 'lL', 30, n, at, dur).wave(id, 'lR', 30, n, at, dur, .5).wave(id, 'kL', 22, n, at, dur, .3).wave(id, 'kR', 22, n, at, dur, .8).wave(id, 'aL', 26, n, at, dur, .5).hop(id, 4, at, 1 / n / 2, Math.round(dur * n * 2));
        return s;
      },
      pop: (id, at = 0, dur = .3) => s.to(id, { s: actors[id].base.s || 1 }, at, dur, 'back'),
      gone: (id, at = 0, dur = .15) => s.to(id, { o: 0 }, at, dur),
      /** Shouts that appear and vanish again. */
      flash(id, svg, x, y, at = 0, dur = .9) { s.add(id, svg, { x, y, s: 0 }); return s.to(id, { s: 1 }, at, .25, 'back').gone(id, at + dur - .15); },
      cheer(id, at = 0, dur = 2) { for (const i of [id].flat()) s.to(i, { aL: -128, aR: 128, eL: -12, eR: 12, crown: 1 }, at, .25, 'back').set(i, { m: 1 }, at).hop(i, 13, at + .1, .42, Math.floor((dur - .1) / .42)); return s; },
      sad(id, at = 0) { for (const i of [id].flat()) s.to(i, { head: 12, aL: 4, aR: 4, eL: 0, eR: 0 }, at, .3).set(i, { m: 4 }, at); return s; },
      /** Where a hand (aL, aR) or the end of the horn is at a moment of the current step. */
      spot(id, part, at = 0) {
        const p = values(actors[id], from + at); let x, y;
        if (part === 'horn') { x = 17 + 8 + hornLength(p.horn); y = -76; const a = rad(p.head), dy = y + 66; [x, y] = [x * Math.cos(a) - dy * Math.sin(a), -66 + x * Math.sin(a) + dy * Math.cos(a)]; }
        else { const a = rad(p[part]), b = a + rad(p[part.replace('a', 'e')]); x = (part === 'aL' ? -3 : 2) + 16 * Math.sin(a) + 19 * Math.sin(b); y = -57 + 16 * Math.cos(a) + 19 * Math.cos(b); }
        const r = rad(p.r); x *= p.s * p.f; y *= p.s;
        return { x: p.x + x * Math.cos(r) - y * Math.sin(r), y: p.y + x * Math.sin(r) + y * Math.cos(r) };
      },
    };
    scene(s);
    return { actors, order, steps, length: end };
  }
  const hornLength = h => 34 * h;
  function values(a, t) {
    const v = { ...a.base };
    for (const k in a.tracks) for (const e of a.tracks[k].sort((x, y) => x.t - y.t)) {
      if (t < e.t) break;
      v[k] = t >= e.t + e.d ? e.to : v[k] + (e.to - v[k]) * e.ease((t - e.t) / e.d);
    }
    for (const w of a.waves) if (t >= w.t && t < w.t + w.d) v[w.prop] += w.f((t - w.t) / w.d);
    return v;
  }
  function place(el, x, y, r, sx, sy) { el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${r.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`); }
  const NS = 'http://www.w3.org/2000/svg';
  const show = (el, on) => { el.style.display = on ? '' : 'none'; };
  function paint(a, t) {
    const v = values(a, t);
    show(a.el, v.o > .01 && v.s > .01);
    a.el.style.opacity = v.o;
    place(a.el, v.x, v.y, v.r, v.s * v.f * (1 + (1 - v.q) * .7), v.s * v.q);
    if (!a.person) return;
    const J = a.joints ??= Object.fromEntries([...a.el.querySelectorAll('[data-j]')].map(e => [e.dataset.j, e]));
    const turn = (j, deg) => J[j].setAttribute('transform', `translate(${J[j].dataset.x} ${J[j].dataset.y}) rotate(${deg.toFixed(1)})`);
    for (const [j, k] of [['aL', 'eL'], ['aR', 'eR'], ['lL', 'kL'], ['lR', 'kR']]) { turn(j, -v[j]); turn(`${j}2`, -v[k]); }
    turn('head', v.head);
    const q = a.parts ??= { mouths: [...a.el.querySelectorAll('[data-m]')], eyes: a.el.querySelector('[data-eyes]'), blind: a.el.querySelector('[data-blind]'), horn: a.el.querySelector('[data-horn]'), line: a.el.querySelector('[data-hornline]'), stripe: a.el.querySelector('[data-horncolor]'), roll: a.el.querySelector('[data-roll]'), crown: a.el.querySelector('[data-crown]') };
    q.mouths.forEach(m => show(m, Number(m.dataset.m) === Math.round(v.m)));
    const blink = (t + a.base.x * .013) % 2.9 < .12;
    q.eyes.setAttribute('transform', blink ? 'translate(0 -78) scale(1 .1)' : '');
    show(q.blind, v.b > .5);
    show(q.horn, v.horn > 0);
    if (v.horn > 0) { const l = hornLength(v.horn), d = `M4 0H${(6 + l).toFixed(1)}`; q.line.setAttribute('d', d); q.stripe.setAttribute('d', d); q.roll.setAttribute('cx', 8 + l); q.roll.setAttribute('r', (6.5 - 3 * Math.min(1, v.horn)).toFixed(1)); }
    show(q.crown, v.crown > .01); q.crown.setAttribute('transform', `translate(0 -104) scale(${Math.max(0, v.crown).toFixed(2)})`);
  }
  const wall = (c, floor = 176) => `<rect width="400" height="225" fill="${c}"/><g fill="#fff" opacity=".22">${Array.from({ length: 24 }, (_, i) => `<circle cx="${(i % 8) * 54 + (Math.floor(i / 8) % 2) * 27 + 8}" cy="${Math.floor(i / 8) * 46 + 44}" r="4"/>`).join('')}</g>
    <path d="M0 ${floor}H400V225H0Z" fill="#f2c078"/><path d="M0 ${floor}H400" ${st()}/><path d="M-5 5Q100 30 200 8T405 5" fill="none" ${st(2)}/>${Array.from({ length: 12 }, (_, i) => { const x = 14 + i * 34, y = 9 + 10 * Math.abs(Math.sin(x / 64)); return `<path d="M${x - 8} ${y}L${x + 8} ${y}L${x} ${y + 15}Z" fill="${['#ff6b6b', '#ffd23f', '#2fd0c0', '#ffffff'][i % 4]}" ${st(2)}/>`; }).join('')}`;

  // ---------- the scenes ----------
  const scenes = {
    rps(s) {
      s.person('a', 0, A, { x: -40, f: 1 }); s.person('b', 1, B, { x: 440, f: -1 });
      s.step('Stellt euch gegenüber auf und macht eine Faust.', 2.6).walk('a', 128, .1, 1.3).walk('b', 272, .1, 1.3).to(['a', 'b'], { aR: 55, eR: 55 }, 1.6, .3).set(['a', 'b'], { m: 2 }, 1.6);
      s.step('Schwingt die Faust: Schere, Stein, Papier!', 2.8);
      ['Schere', 'Stein', 'Papier!'].forEach((w, i) => { s.flash('w' + i, s.shout(w, 30, ['#ffd23f', '#fff', '#ff8ad4'][i]), 200, 62, .15 + i * .75, .75); s.to(['a', 'b'], { aR: 90 }, .1 + i * .75, .25).to(['a', 'b'], { aR: 40 }, .38 + i * .75, .2); });
      s.add('ha', s.cloud('✌️'), { x: 170, y: 64, s: 0 }); s.add('hb', s.cloud('✋'), { x: 230, y: 64, s: 0, f: 1 });
      s.step('Zeigt gleichzeitig euer Zeichen. Schere schneidet Papier.', 2.8).to(['a', 'b'], { aR: 85, eR: 5 }, 0, .2).pop('ha', .1).pop('hb', .1).set('a', { m: 1 }, 1).set('b', { m: 4 }, 1).to('ha', { x: 196, r: 12 }, 1, .25).to('hb', { x: 262, r: 16, o: .55 }, 1.1, .3);
      s.add('n', s.shout('2 : 0', 38, '#ffd23f'), { x: 200, y: 66, s: 0 });
      s.step('Wer zuerst zwei Runden gewinnt, holt den Punkt.', 2.8).gone('ha').gone('hb').pop('n', .2).cheer('a', .3, 2.4).sad('b', .3);
    },
    arm(s) {
      const arm = (dir, sleeve, skin) => `<path d="M${dir * 27} 0L0-34" ${st(15)}/><path d="M${dir * 27} 0L0-34" stroke="${skin}" stroke-width="10" stroke-linecap="round"/><circle cx="${dir * 27}" r="6" fill="${sleeve}" ${st(2.5)}/>`;
      s.person('a', 2, A, { x: -50, s: 1.15 }); s.person('b', 4, B, { x: 450, f: -1, s: 1.15 });
      s.add('t', s.table(150, 48), { x: 200, y: 196 });
      s.add('l', arm(-1, A, LOOKS[2][0]) + arm(1, B, LOOKS[4][0]) + `<circle cy="-36" r="9" fill="${LOOKS[2][0]}" ${st(2.5)}/><path d="M-3-41V-34M2-42V-35" ${st(2)}/>`, { x: 200, y: 142, s: 0 });
      const lying = (x1, x2, y, sleeve, skin) => `<path d="M${x1} 0L${x2} ${y}" ${st(15)}/><path d="M${x1} 0L${x2} ${y}" stroke="${skin}" stroke-width="10" stroke-linecap="round"/><circle cx="${x1}" r="6" fill="${sleeve}" ${st(2.5)}/>`;
      s.add('l2', lying(38, 14, -3, B, LOOKS[4][0]) + lying(-27, 16, -13, A, LOOKS[2][0]) + `<circle cx="17" cy="-13" r="9" fill="${LOOKS[2][0]}" ${st(2.5)}/>`, { x: 200, y: 142, o: 0 });
      s.step('Stellt euch an den Tisch.', 2).walk('a', 146, .1, 1.3).walk('b', 254, .1, 1.3);
      s.step('Ellbogen auf den Tisch und Hände fassen.', 2.2).to(['a', 'b'], { aR: 48, eR: 0 }, .1, .4).pop('l', .4).set(['a', 'b'], { m: 2 }, .5);
      s.step('Los! Drückt so fest, wie ihr könnt.', 3).flash('go', s.shout('LOS!', 36, '#ffd23f'), 200, 62, .05, .8).wave('l', 'r', 10, .9, .5, 2.4).wave(['a', 'b'], 'r', 4, .9, .5, 2.4).wave(['a', 'b'], 'head', 5, 5, .5, 2.4);
      s.step('Wessen Handrücken den Tisch berührt, der verliert.', 3).to('l', { r: 30 }, .1, .3, 'in').set('l', { o: 0 }, .4).set('l2', { o: 1 }, .4).to('a', { r: 9 }, .1, .35).flash('bam', s.burst() + s.shout('RUMS', 19), 222, 100, .42, 1.2).to('a', { r: 0 }, 1, .3).gone('l2', 1.5).cheer('a', 1.5, 1.4).sad('b', .6);
    },
    tower(s) {
      const spots = []; for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++) spots.push([(i - (3 - row) / 2) * 19, -row * 21.5]);
      s.person('a', 3, A, { x: 58 }); s.person('b', 5, B, { x: 342, f: -1 });
      spots.forEach((_, i) => { s.add('a' + i, s.cup(A), { x: 98, y: 194 - i * 3.5 }); s.add('b' + i, s.cup(B), { x: 302, y: 194 - i * 3.5 }); });
      s.step('Jeder bekommt zehn Becher.', 1.8).wave(['a', 'b'], 'aR', 12, 1, .2, 1.4).flash('ten', s.shout('10 Becher', 30, '#ffd23f'), 200, 62, .2, 1.5);
      const put = (p, i, x, at) => { const c = 9 - i; s.to(p + c, { x: x + spots[i][0] }, at, .26, 'lin').to(p + c, { y: 194 + spots[i][1] }, at, .26, 'lin').hop(p + c, 16, at, .26); };
      s.step('Los! Baut eine Pyramide: erst vier, dann drei, zwei, einer.', 4.2).flash('go', s.shout('LOS!', 36, '#ffd23f'), 200, 58, 0, .7).to(['a', 'b'], { aR: 65, eR: 10, aL: 60 }, .1, .2).wave(['a', 'b'], 'aR', 30, 2.4, .3, 3.7).wave(['a', 'b'], 'aL', 30, 2.4, .3, 3.7, .5).set(['a', 'b'], { m: 2 });
      for (let i = 0; i < 10; i++) put('a', i, 150, .4 + i * .36);
      for (let i = 0; i < 7; i++) put('b', i, 250, .4 + i * .53);
      s.step('Wessen Turm zuerst steht, der gewinnt.', 2.8).to('a', { x: 62 }, 0, .2).cheer('a', .1, 2.6).sad('b', .3).flash('ok', s.burst() + s.shout('FERTIG', 17), 206, 74, .1, 2.6);
    },
    laugh(s) {
      s.person('a', 1, A, { x: 120, y: 268, s: 1.75 }); s.person('b', 2, B, { x: 280, y: 268, f: -1, s: 1.75 });
      s.step('Schaut euch fest in die Augen.', 2.2).set(['a', 'b'], { m: 2 }).to('a', { x: 138 }, .3, .5).to('b', { x: 262 }, .3, .5);
      s.step('Grimassen sind erlaubt. Bloß nicht lachen!', 3.2).set('a', { m: 5 }, .3).wave('a', 'head', 14, 1.6, .3, 1.2).to('a', { aL: 150, aR: 150, eL: 40, eR: 40 }, .3, .25).to('a', { aL: -8, aR: 12, eL: 10, eR: 14 }, 1.6, .25).set('a', { m: 2 }, 1.6).set('b', { m: 3 }, 1.7).wave('b', 'r', 6, 2.2, 1.7, 1.3).to('b', { q: 1.06 }, 1.7, .3).to('b', { q: 1 }, 2.7, .3);
      s.step('Wer zuerst lacht, verliert.', 3).set('b', { m: 1 }, .2).wave('b', 'head', 10, 4, .2, 2.6).wave('b', 'y', 5, 5, .2, 2.6).flash('h1', s.shout('HA', 34, '#ffd23f'), 330, 62, .2, 2.6).flash('h2', s.shout('HA', 28), 215, 48, .5, 2.3).flash('h3', s.shout('HA', 24, '#ff8ad4'), 372, 100, .8, 2).to('a', { crown: 1, aR: 140, eR: 10 }, .9, .3, 'back').set('a', { m: 0 }, .9);
    },
    coin(s) {
      s.person('b', 6, B, { x: 24 }); s.person('a', 0, A, { x: 74 });
      s.add('t', s.table(70, 34), { x: 334, y: 194 }); s.add('c1', s.coin(), { s: 0, o: 0 }); s.add('c2', s.coin(), { s: 0, o: 0 }); s.add('g', s.glass(), { x: 334, y: 155 });
      s.add('d', `<path d="M-110 0H110M-110-6V6M110-6V6" ${st(2.5)}/><rect x="-34" y="-12" width="68" height="24" rx="12" fill="#fff" ${st(2)}/>${s.text('2 Meter', 14, 5)}`, { x: 206, y: 211, s: 0 });
      s.step('Stellt ein Glas etwa zwei Meter entfernt auf.', 2.2).pop('d', .3).wave('g', 'r', 6, 2, .3, .8);
      const wind = (id, at) => s.to(id, { aR: 150, eR: 30 }, at, .4).to(id, { aR: 70, eR: 0 }, at + .45, .13).set(id, { m: 2 }, at);
      wind; s.step('Werft abwechselnd eine Münze.', 2.8); wind('a', .1);
      let h = s.spot('a', 'aR', .55); s.set('c1', { x: h.x, y: h.y, s: 1, o: 1 }, .52).toss('c1', { x: 292, y: 192, r: 720 }, 74, .53, .8).to('c1', { x: 270 }, 1.34, .4).hop('c1', 14, 1.34, .4).flash('no', s.shout('Daneben', 22), 270, 150, 1.4, 1.2).sad('a', 1.4);
      s.step('Der Nächste ist dran …', 2.6).walk('a', 20, 0, .7, -1).walk('b', 78, .1, .7).set('a', { f: 1 }, .75).to('a', { head: 0 }, .8, .2).set('a', { m: 0 }, .8); wind('b', 1);
      h = s.spot('b', 'aR', 1.45); s.set('c2', { x: h.x, y: h.y, s: 1, o: 1 }, 1.42).toss('c2', { x: 334, y: 148, r: 720 }, 66, 1.43, .85);
      s.step('Der erste Treffer zählt.', 2.6).flash('k', s.shout('KLING!', 32, '#ffd23f'), 320, 84, 0, 1.6).wave('g', 'r', 7, 5, 0, .5).cheer('b', .2, 2.3);
    },
    mime(s) {
      s.person('a', 3, A, { x: 96, s: 1.05 }); s.person('c', 4, A, { x: 262, f: -1, s: .82 }); s.person('d', 2, A, { x: 312, f: -1, s: .82 }); s.person('e', 1, A, { x: 360, f: -1, s: .82 });
      s.add('z', `<rect x="-26" y="-14" width="52" height="28" rx="3" fill="#fff" ${st(2.5)}/>${s.text('Vogel', 15, 5)}`, { x: 96, y: 58, s: 0 });
      s.step('Einer aus der Gruppe sieht heimlich einen Begriff.', 2.6).pop('z', .3).to('a', { head: -10 }, .3, .3).to('z', { x: 150, y: 50, r: 10 }, .3, .01).gone('z', 2.2);
      s.step('Vorspielen ohne Worte! Nur Bewegungen.', 3).to('a', { aL: -90, aR: 90, eL: 0, eR: 0, head: 0 }, 0, .25).set('a', { m: 3 }).wave('a', 'aR', 42, 1.8, .2, 2.8).wave('a', 'aL', -42, 1.8, .2, 2.8).hop('a', 17, .2, .55, 5);
      s.step('Die eigene Gruppe rät, so schnell sie kann.', 3.2).wave('a', 'aR', 42, 1.8, 0, 2.2).wave('a', 'aL', -42, 1.8, 0, 2.2).hop('a', 17, 0, .55, 4).flash('b1', s.bubble('Flugzeug?', 96, 1, 16), 236, 84, .2, 1.1).flash('b2', s.bubble('Vogel!', 76, 1), 312, 82, 1.4, 1.8).hop('d', 12, 1.4, .4, 2).set(['c', 'd', 'e'], { m: 1 }, 1.5).to('a', { aR: 150, aL: -150 }, 2.3, .25).set('a', { m: 1 }, 2.3);
      s.add('u', s.clock(), { x: 190, y: 72, s: 0 }); s.add('uh', `<path d="M0 0V-13" ${st(3)}/>`, { x: 190, y: 72, s: 0 }); s.add('ut', s.shout('3 Minuten', 22, '#ffd23f'), { x: 190, y: 112, s: 0 });
      s.step('Wer in drei Minuten die meisten Begriffe errät, gewinnt.', 3).pop('u', .1).pop('uh', .1).pop('ut', .2).to('uh', { r: 720 }, .3, 2.4, 'lin').cheer(['c', 'd', 'e', 'a'], .6, 2.3);
    },
    balloon(s) {
      s.add('h', s.chair(), { x: 322, y: 194, f: -1 }); s.person('b', 4, A, { x: 30 }); s.person('a', 1, A, { x: 82 });
      s.add('k', s.balloon('#ff8ad4'), { x: 90, y: 60, s: 0 });
      s.step('Klemmt einen Luftballon zwischen die Knie.', 2.4).pop('k', .1).to('k', { x: 85, y: 180, s: .82 }, .9, .7).to('a', { lL: -16, lR: 24, kL: 14, kR: -20 }, 1.2, .4);
      const carry = (at, dur, x, f, n) => s.set('a', { f }, at).to('a', { x }, at, dur, 'lin').hop('a', 15, at, dur / n, n).to('k', { x: x + 3 * f }, at, dur, 'lin').hop('k', 15, at, dur / n, n);
      s.step('Hüpft damit einmal um den Stuhl. Nicht mit den Händen festhalten!', 4).to('a', { aL: -70, aR: 70 }, 0, .2); carry(.1, 1.6, 362, 1, 5);
      s.to(['a', 'k'], { s: .8 }, 1.7, .2).to('a', { y: 184 }, 1.7, .2).to('k', { y: 172 }, 1.7, .2); carry(1.9, 1.7, 92, -1, 5); s.to('a', { s: .92, y: 192 }, 2.4, .5).to('k', { s: .82, y: 180 }, 2.4, .5);
      s.step('Übergebt den Ballon an den Nächsten.', 2.6).to('k', { x: 62, y: 150 }, .2, .35).to('a', { aR: 40, aL: 40, lL: -4, lR: 5, kL: 0, kR: 0 }, .1, .25).to('b', { aR: 55, aL: 55 }, .1, .25).to('k', { x: 34, y: 180 }, .8, .4).to('b', { lL: -16, lR: 24, kL: 14, kR: -20 }, .8, .4).to('b', { aR: 70, aL: -70 }, 1.3, .2).to('b', { x: 150 }, 1.5, .9, 'lin').hop('b', 15, 1.5, .3, 3).to('k', { x: 154 }, 1.5, .9, 'lin').hop('k', 15, 1.5, .3, 3);
      s.step('Die Gruppe, bei der zuerst alle durch sind, gewinnt.', 2.6).gone('k', 0).to('b', { lL: -4, lR: 5, kL: 0, kR: 0 }, 0, .2).cheer(['a', 'b'], .2, 2.3);
    },
    bows(s) {
      s.add('h', s.chair(), { x: 78, y: 194, f: -1 }); s.person('a', 0, A, s.sit('a', 78, -1));
      const team = [[216, 5], [280, 1], [344, 2]];
      team.forEach(([x, look], i) => { s.person('p' + i, look, A, { x, f: -1, s: .88 }); s.add('c' + i, s.cup('#fff'), { r: 0, y: 8 }, 'p' + i, 'aR'); });
      s.step('Einer sitzt mit dem Rücken zu seiner Gruppe.', 2.4).wave('a', 'head', 6, .8, .2, 2);
      s.step('Die anderen halten Pappbecher bereit.', 2);
      team.forEach((_, i) => s.to('p' + i, { aR: 100, eR: 30 }, .1 + i * .15, .3).to('c' + i, { r: 130 }, .1 + i * .15, .3).set('p' + i, { m: 1 }, .3));
      s.step('Schleifen über die Schulter werfen und mit dem Becher fangen!', 4);
      team.forEach((_, i) => {
        const at = .2 + i * 1.2, h = s.spot('p' + i, 'aR', at + .9), colors = ['#ff8ad4', '#ffd23f', '#8fdc6a'];
        s.to('a', { aR: 60, eR: 40 }, at - .15, .15).to('a', { aR: 190, eR: 20 }, at + .05, .2);
        s.add('s' + i, s.bow(colors[i]), { x: 78, y: 86, o: 0, s: .9 }).valueOf(); s.set('s' + i, { o: 1 }, at + .2).toss('s' + i, { x: h.x - 1, y: h.y - 22, r: 360 }, 62, at + .2, .8).to('s' + i, { s: .55 }, at + .9, .15).hop('p' + i, 9, at + .8, .35);
      });
      s.step('Wer zuerst alles gefangen hat, gewinnt den Durchgang.', 2.8).cheer(['p0', 'p1', 'p2'], .1, 2.6).cheer('a', .1, 0);
      team.forEach((_, i) => s.gone('s' + i, 0));
    },
    fish(s) {
      const line = s.info.variant === 1, goal = 340;
      if (line) { s.add('g1', s.checks(), { x: goal - 6, y: 156, s: .8 }); s.add('g2', s.checks(), { x: goal - 6, y: 205, s: .9 }); }
      else { s.add('g1', s.plate(), { x: goal, y: 158, s: .85 }); s.add('g2', s.plate(), { x: goal, y: 212 }); }
      s.person('b', 3, B, { x: 44, y: 158, s: .72 }); s.add('fb', s.fish(B), { x: 96, y: 154, s: .9 }); s.add('wb', s.puff(), { x: 0, y: 150, o: 0 });
      s.person('a', 2, A, { x: 44, y: 218, s: .86 }); s.add('fa', s.fish(A), { x: 96, y: 213 }); s.add('wa', s.puff(), { x: 0, y: 206, o: 0 });
      for (const p of ['a', 'b']) s.add('t' + p, `<ellipse rx="7" ry="15" fill="#fff" ${st(2.5)}/>`, { y: 12, r: 90 }, p, 'aR');
      s.step('Schneidet pro Gruppe einen kleinen Papierfisch aus.', 2.4).hop(['fa', 'fb'], 26, .3, .6, 3).wave(['fa', 'fb'], 'r', 14, 1.6, .3, 1.8);
      s.step('Schlagt mit dem Pappteller auf den Boden. Der Wind schiebt den Fisch!', 4.2).to(['a', 'b'], { r: 16 }, 0, .2).set(['a', 'b'], { m: 3 });
      const flap = (p, n, gap, stride, y) => { for (let i = 0; i < n; i++) { const at = .3 + i * gap, x = 96 + (i + 1) * stride;
        s.to(p, { aR: 120, eR: 20 }, at, gap * .4).to(p, { aR: 48, eR: 0 }, at + gap * .4, gap * .2, 'in').set('w' + p, { o: 1, x: x - stride - 24 }, at + gap * .6).to('w' + p, { x: x - 26, o: 0 }, at + gap * .62, gap * .36, 'lin').to('f' + p, { x }, at + gap * .62, gap * .36).wave('f' + p, 'r', 12, 6, at + gap * .62, gap * .36).walk(p, x - 50, at + gap * .62, gap * .36); } };
      flap('a', 5, .74, line ? 42 : 40); flap('b', 4, .92, 40);
      s.step(line ? 'Der erste Fisch über der Ziellinie gewinnt.' : 'Der erste Fisch auf dem Teller gewinnt.', 3).to('a', { aR: 120 }, 0, .2).to('a', { aR: 48 }, .2, .12, 'in').to('fa', { x: line ? goal + 26 : goal }, .32, .3).hop('fa', 12, .32, .3).to('a', { r: 0 }, .6, .2).to('b', { r: 0 }, .6, .2).gone('ta', .6).gone('tb', .6).cheer('a', .8, 2.1).sad('b', .8).flash('z', s.burst() + s.shout('ZIEL!', 21), goal - 10, 112, .6, 2.3);
    },
    letters(s) {
      s.add('t', s.table(134, 44), { x: 318, y: 194 }); s.add('t0', s.table(62, 26), { x: 42, y: 194 });
      const word = 'PARTY', slot = i => 268 + i * 25;
      s.person('a', 6, A, { x: 92, f: -1 });
      s.add('st', `<g transform="rotate(90)">${s.straw()}</g>`, { x: 0, y: 0, s: 0, o: 0 });
      [...word].forEach((l, i) => s.add('l' + i, s.tile(l), i < 3 ? { x: slot(i), y: 134 } : { x: 24 + (i - 3) * 22, y: 153 }));
      const straw = 26, head = { m: 3 };
      const hold = (at, dur, x, f, l) => { s.set('a', { f }, at).walk('a', x, at, dur).set('st', { f }, at).to('st', { x: x + f * 34 }, at, dur, 'lin'); if (l) s.to(l, { x: x + f * (34 + straw) }, at, dur, 'lin'); };
      s.step('Alle legen dasselbe Wort. Saugt mit dem Trinkhalm einen Buchstaben an.', 3).set('a', head).set('st', { x: 58, y: 122, s: 1, o: 1, r: 0 }).flash('w', s.shout('PARTY', 26, '#ffd23f'), 318, 74, .2, 2.7).to('l4', { x: 32, y: 122, r: 8 }, 1.4, .5).wave('l4', 'r', 6, 5, 1.9, 1);
      s.step('Vorsichtig zum Tisch laufen. Fällt er herunter, geht es zurück!', 4.6); hold(.1, .9, 160, 1, 'l4');
      s.to('l4', { y: 186, r: 200 }, 1, .4, 'in').flash('o', s.shout('Oh nein!', 24), 220, 84, 1.1, 1.1).set('a', { m: 4 }, 1.1).set('l4', { r: 0 }, 2).to('l4', { x: 164 - 60 + 8, y: 122 }, 2, .01).set('a', { m: 3 }, 1.9);
      hold(2, .6, 104, -1, null); s.to('l4', { x: 104 - 60 }, 2, .6, 'lin'); hold(2.8, 1.5, 214, 1, 'l4');
      s.step('Buchstaben ablegen, dann läuft der Nächste.', 2.2).to('l4', { x: slot(4), y: 134, r: 0 }, .1, .5).gone('st', .3).set('a', { m: 1 }, .5).person('b', 2, A, { x: -40 }); s.walk('b', 92, .3, .9).set('st', { x: 126, f: 1, o: 1 }, 1.2).to('l3', { x: 152, y: 122 }, 1.3, .4);
      s.step('Das erste fertige Wort gewinnt.', 2.8).walk('b', 150, 0, .6).to('st', { x: 184 }, 0, .6, 'lin').to('l3', { x: 210 }, 0, .6, 'lin').to('l3', { x: slot(3), y: 134 }, .65, .3).gone('st', .7).cheer(['a', 'b'], .95, 1.8).flash('f', s.burst() + s.shout('FERTIG', 17), 318, 84, .95, 1.8);
      for (let i = 0; i < 5; i++) s.hop('l' + i, 12, 1 + i * .1, .4, 2);
    },
    express(s) {
      const X = [116, 200, 284];
      s.add('t1', s.table(34, 60), { x: 42, y: 194 }); s.add('t2', s.table(34, 60), { x: 358, y: 194 });
      X.forEach((x, i) => { s.add('h' + i, s.chair(), { x, y: 194 }); s.person('p' + i, [0, 3, 5][i], A, s.sit('', x, 1, { horn: .1, m: 3, aR: 40, eR: 60 })); });
      s.add('k', s.straw(), { x: 42, y: 106 }); s.add('c1', s.cup(B), { x: 42, y: 130 }); s.add('c2', s.cup('#fff'), { x: 358, y: 130 });
      const turn = (i, f, at) => { s.set('p' + i, { f }, at).set('h' + i, { f: 1 }, at); };
      s.step('Sitzt in einer Reihe. Links steckt ein Trinkhalm im Becher, rechts ist er leer.', 2.8).hop('k', 10, .4, .4, 2).wave(['p0', 'p1', 'p2'], 'head', 5, 1, .2, 2.4);
      const y = 126;
      s.step('Schnappt den Halm mit der Tröte.', 2.4); turn(0, -1, .1); s.to('p0', { horn: 1.1 }, .5, .3).to('p0', { horn: .55 }, 1.2, .3).to('k', { x: 62, y: 112 }, 1.2, .35).flash('tr', s.shout('Tröööt!', 24, '#ffd23f'), 96, 66, .5, 1.5);
      s.step('Gebt ihn von Tröte zu Tröte weiter.', 4.4);
      turn(0, 1, .2); s.to('k', { x: 170, y }, .2, .35).to('p0', { horn: .55 }, .2, .1); turn(1, -1, .2); s.to('p1', { horn: .4 }, .5, .25).to('p0', { horn: .1 }, 1.1, .2);
      turn(1, 1, 1.4); s.to('k', { x: 254 }, 1.4, .35).to('p1', { horn: .55 }, 1.4, .1); turn(2, -1, 1.4); s.to('p2', { horn: .4 }, 1.7, .25).to('p1', { horn: .1 }, 2.3, .2);
      turn(2, 1, 2.6); s.to('p2', { horn: .9 }, 2.6, .3).to('k', { x: 354, y: 92 }, 2.6, .4).flash('tr2', s.shout('Tröööt!', 24, '#ffd23f'), 290, 66, 2.7, 1.4);
      s.step('Landet er zuerst im leeren Becher, gewinnt ihr den Durchgang.', 2.8).to('k', { y: 107, x: 358 }, .1, .25, 'in').to('p2', { horn: .1 }, .3, .2).hop('c2', 8, .35, .3).set(['p0', 'p1', 'p2'], { horn: 0 }, .5).cheer(['p0', 'p1', 'p2'], .5, 2.2);
    },
    crush(s) {
      s.person('b', 1, B, { x: 356, y: 158, s: .74, f: -1 }); s.add('cb', s.cup(B), { x: 96, y: 160 });
      s.person('a', 2, A, { x: 44, y: 217, s: .92 }); s.add('ca', s.cup(A), { x: 304, y: 218 });
      s.add('d', `<path d="M-100 0H100M-100-6V6M100-6V6" ${st(2.5)}/><rect x="-46" y="-12" width="92" height="24" rx="12" fill="#fff" ${st(2)}/>${s.text('etwa 5 Meter', 13, 4.5)}`, { x: 200, y: 58, s: 0 });
      s.step('Vor jedem steht in etwa fünf Metern ein Pappbecher.', 2.6).pop('d', .2).hop(['ca', 'cb'], 10, .5, .4, 2);
      s.step('Augen verbinden!', 1.8).set(['a', 'b'], { b: 1 }, .5).wave(['a', 'b'], 'head', 10, 1.5, .5, 1.2).gone('d', 0);
      s.step('Alle laufen gleichzeitig los.', 3).to(['a', 'b'], { aL: 75, aR: 85, eR: 0, eL: 0 }, 0, .3).walk('a', 284, .3, 2.6).walk('b', 62, .3, 2.6).set(['a', 'b'], { m: 2 });
      s.step('Jeder hat nur einen Tritt.', 2.4).to(['a', 'b'], { lR: 75, kR: -60 }, .1, .5).hop('a', 16, .4, .4).to('a', { x: 298 }, .4, .3).to(['a', 'b'], { lR: 8, kR: 0 }, .65, .12, 'in').to('ca', { q: .25 }, .75, .1).flash('k', s.burst() + s.shout('KNACK!', 17), 352, 172, .78, 1.4).flash('m', s.shout('daneben', 17), 66, 78, .8, 1.4);
      s.step('Wer seinen Becher zertritt, holt einen Punkt.', 2.8).set(['a', 'b'], { b: 0 }, .2).cheer('a', .4, 2.2).sad('b', .4);
    },
    crushTeam(s) {
      for (let i = 0; i < 3; i++) { s.add('ca' + i, s.cup(A), { x: 106 + i * 24, y: 160 }); s.add('cb' + i, s.cup(B), { x: 304 + i * 26, y: 218 }); }
      s.person('b', 4, B, { x: 372, y: 160, s: .74, f: -1 }); s.person('b2', 6, B, { x: 340, y: 157, s: .7, f: -1 }); s.person('a2', 3, A, { x: 24, y: 212, s: .84 }); s.person('a', 0, A, { x: 66, y: 218, s: .9 });
      s.step('Jede Gruppe hat drei Becher.', 2.4).hop(['ca0', 'ca1', 'ca2', 'cb0', 'cb1', 'cb2'], 10, .4, .4, 3);
      s.step('Mit verbundenen Augen läuft einer los und zertritt einen Becher der Gegner.', 4).set('a', { b: 1, m: 2 }, .2).to('a', { aL: 75, aR: 85, eR: 0 }, .3, .3).walk('a', 282, .5, 2).to('a', { lR: 75, kR: -60 }, 2.5, .4).to('a', { x: 298, lR: 8, kR: 0 }, 2.95, .12, 'in').to('cb0', { q: .25 }, 3.03, .1).flash('k', s.burst() + s.shout('KNACK!', 17), 356, 176, 3.05, .9);
      s.step('Dann ist die andere Gruppe dran, immer abwechselnd.', 4).set('a', { b: 0, m: 1 }, 0).walk('a', 70, .1, 1.2, -1).set('a', { f: 1 }, 1.35).set('b2', { b: 1, m: 2 }, .4).to('b2', { aL: 75, aR: 85, eR: 0 }, .5, .3).walk('b2', 168, .8, 1.9).to('b2', { lR: 75, kR: -60 }, 2.7, .4).to('b2', { x: 158, lR: 8, kR: 0 }, 3.15, .12, 'in').to('ca2', { q: .25 }, 3.23, .1).flash('k2', s.burst() + s.shout('KNACK!', 17), 204, 116, 3.25, .75);
      s.step('Wer zuerst alle drei schafft, gewinnt.', 2.8).set('b2', { b: 0 }).to('cb1', { q: .25 }, .2, .1).to('cb2', { q: .25 }, .5, .1).cheer(['a', 'a2'], .6, 2.1).sad(['b', 'b2'], .6);
    },
    alarm(s) {
      s.add('t', s.table(170, 46), { x: 296, y: 194 });
      for (let i = 0; i < 6; i++) { s.add('c' + i, s.cup(i % 2 ? '#fff' : A), { x: 226 + i * 28, y: 144 }); s.add('b' + i, s.bow(['#ff8ad4', '#ffd23f', '#8fdc6a'][i % 3]), { x: 226 + i * 28, y: 117, s: .8 }); }
      s.person('q', 4, A, { x: 24 }); s.person('p', 1, A, { x: 70 });
      s.step('Auf jedem Becher liegt eine Geschenkschleife.', 2.4); for (let i = 0; i < 6; i++) s.hop('b' + i, 10, .3 + i * .12, .4);
      s.step('Lauft hin und schießt eine Schleife mit der Tröte herunter.', 3.2).set('p', { horn: .1, m: 3 }).walk('p', 180, .1, 1.1).to('p', { aR: 50, eR: 60, head: 0 }, 1.2, .2).to('p', { horn: 1 }, 1.5, .16).toss('b0', { x: 252, y: 214, r: 300 }, 46, 1.62, .7).to('p', { horn: .1 }, 1.9, .3).flash('t1', s.shout('Tröööt!', 28, '#ffd23f'), 180, 62, 1.5, 1.5);
      s.step('Jeder hat nur einen Versuch. Zurück und abklatschen!', 3.4).walk('p', 62, .1, .9, -1).to('p', { aR: 130, eR: 0 }, .9, .2).to('q', { aR: 130, eR: 0 }, .9, .2).flash('kl', s.burst() + s.shout('KLATSCH', 14), 43, 74, 1.1, .8).to(['p', 'q'], { aR: 12, eR: 14 }, 1.7, .2).set('p', { horn: 0, m: 0 }, 1.2).set('q', { horn: .1, m: 3 }, 1.7).walk('q', 208, 1.9, 1.1).set('p', { f: 1 }, 2).to('q', { horn: 1 }, 3.05, .15).toss('b1', { x: 300, y: 214, r: 300 }, 46, 3.15, .7);
      s.step('Wer zuerst alle abgeschossen hat, gewinnt.', 3).set('q', { horn: 0 }, .3); for (let i = 2; i < 6; i++) s.toss('b' + i, { x: 252 + i * 24, y: 216, r: 300 }, 40, .1 + i * .13, .6); s.cheer(['p', 'q'], .9, 2);
    },
    pingpong(s) {
      const seat = (id, look, c, x, f, y = 0) => { s.add('h' + id, s.chair(), { x, y: 194 + y, f }); s.person(id, look, c, { ...s.sit('', x, f), y: s.FLOOR + 15 + y }); };
      seat('a2', 3, A, 34, 1, -4); seat('b2', 4, B, 366, -1, -4); seat('a', 0, A, 84, 1); seat('b', 2, B, 316, -1);
      s.add('t', s.table(158, 46), { x: 200, y: 200 }); s.add('ca', s.cup(A), { x: 240, y: 149 }); s.add('cb', s.cup(B), { x: 160, y: 149 });
      s.add('x', s.ball(), { x: 112, y: 140 }); s.add('y', s.ball(), { x: 288, y: 140 });
      s.step('Jede Gruppe hat einen Becher und einen Tischtennisball.', 2.6).hop(['ca', 'cb'], 9, .3, .4, 2).hop(['x', 'y'], 14, 1.1, .4, 2);
      const throwIt = (p, at) => s.to(p, { aR: 120, eR: 40 }, at, .3).to(p, { aR: 65, eR: 0 }, at + .32, .12).set(p, { m: 2 }, at);
      s.step('Der Ball muss einmal auf dem Tisch aufkommen und dann im Becher landen.', 4.4);
      throwIt('b', .1); s.toss('y', { x: 210, y: 144 }, 30, .5, .4).toss('y', { x: 132, y: 144 }, 26, .9, .4).toss('y', { x: 116, y: 192 }, 8, 1.3, .3).flash('no', s.shout('Daneben', 20), 150, 84, 1.2, .9).sad('b', 1.3).to('y', { o: 0 }, 1.7, .2);
      throwIt('a', 2.2); s.toss('x', { x: 192, y: 144 }, 34, 2.62, .5).flash('p1', s.shout('Pling', 18, '#ffd23f'), 192, 116, 3.1, .6).toss('x', { x: 240, y: 134 }, 40, 3.12, .55).set('x', { o: 0 }, 3.68).flash('dr', s.shout('DRIN!', 28, '#ffd23f'), 240, 84, 3.65, .75).hop('ca', 6, 3.68, .25);
      s.step('Wer trifft, gibt Becher und Ball weiter.', 2.6).to('ca', { x: 110 }, .1, .5).set('a', { m: 1 }).to('ca', { x: 58, y: 126 }, .8, .5).to('a', { aL: -70 }, .7, .3).to('a2', { aR: 60, eR: 20, m: 1 }, .9, .3).set('x', { o: 1, x: 58, y: 100 }, .8).hop('x', 14, 1.3, .4, 3).to('a', { aL: -8 }, 1.6, .3);
      s.step('Die Gruppe, bei der zuerst alle getroffen haben, gewinnt.', 2.8).gone('x', 0).gone('ca', 0).cheer(['a', 'a2'], .2, 2.4).sad(['b', 'b2'], .3);
    },
    /** The end of the party: info.steps = [{ place, names, points }], best first. Third, second and first place come up one after the other. */
    podium(s) {
      const X = { 1: 200, 2: 92, 3: 308 }, H = { 1: 74, 2: 50, 3: 34 }, C = { 1: '#ffb703', 2: '#dfe5f1', 3: '#f0a868' }, SHIRT = { 1: A, 2: B, 3: '#c39bff' };
      s.add('ray', Array.from({ length: 12 }, (_, i) => `<path d="M0 0L-16-240L16-240Z" fill="#fff" opacity=".28" transform="rotate(${i * 30})"/>`).join(''), { x: 200, y: 112, o: 0 });
      s.step('', 4.4).to('ray', { o: 1 }, 2.5, .3).to('ray', { r: 60 }, 2.5, 5, 'lin');
      const order = [...s.info.steps].reverse();
      order.forEach(({ place, names }) => {
        const at = { 3: .1, 2: .9, 1: 1.8 }[place], x = X[place], top = 206 - H[place], few = names.slice(0, 3), size = place === 1 ? .82 : .7;
        s.add('s' + place, `<rect x="-52" y="${-H[place]}" width="104" height="${H[place] + 30}" rx="8" fill="${C[place]}" ${st()}/>${s.text(place, place === 1 ? 34 : 26, -H[place] + (place === 1 ? 36 : 29))}<text y="14" text-anchor="middle" font-size="11.5" font-weight="800" fill="${INK}" data-text="${place}p"></text>`, { x, y: 320 });
        s.to('s' + place, { y: 206 }, at, .45, 'back');
        few.forEach((_, i) => {
          const id = `w${place}${i}`, px = x + (i - (few.length - 1) / 2) * 32;
          s.person(id, place + i * 2 + 1, SHIRT[place], { x: px, y: -30, s: size, aL: -110, aR: 110 });
          s.to(id, { y: top }, at + .4 + i * .08, .4, 'in').to(id, { q: .8 }, at + .8 + i * .08, .08).to(id, { q: 1 }, at + .88 + i * .08, .15);
          if (place === 1) s.cheer(id, at + 1.05, 1.5); else s.set(id, { m: 1 }, at + 1).hop(id, 5, 3, .42, 3);
        });
      });
    },
    /** A player who has just won a round jumps up from below. */
    win(s) {
      s.add('b', s.burst(), { x: 200, y: 112, s: 0 }); s.person('a', s.info.look || 0, s.info.color || A, { x: 200, y: 360, s: 1.35 });
      s.step('', 1.7).to('b', { s: 3.2 }, .1, .3, 'back').wave('b', 'r', 8, 1.5, .3, 1.3).to('a', { y: 214 }, 0, .28, 'back').cheer('a', .2, 1.3);
    },
    /** The team that won a game. */
    team(s) {
      const n = Math.min(5, Math.max(1, s.info.size || 3)), ids = [];
      s.add('ray', Array.from({ length: 12 }, (_, i) => `<path d="M0 0L-18-260L18-260Z" fill="#fff" opacity=".3" transform="rotate(${i * 30})"/>`).join(''), { x: 200, y: 130 });
      for (let i = 0; i < n; i++) ids.push(s.person('t' + i, i + (s.info.look || 0), s.info.color || A, { x: 200 + (i - (n - 1) / 2) * 62, y: 330 }));
      s.step('', 2.8).to('ray', { r: 50 }, 0, 2.8, 'lin'); ids.forEach((id, i) => s.to(id, { y: 206 }, .05 + i * .09, .3, 'back').cheer(id, .35 + i * .09, 2.2));
    },
    /** For games that the host made up. */
    duel(s) {
      s.person('a', 0, A, { x: -40 }); s.person('b', 1, B, { x: 440, f: -1 }); s.person('a2', 3, A, { x: 40, s: .8, y: 180 }); s.person('b2', 2, B, { x: 360, s: .8, y: 180, f: -1 });
      s.add('e', `<circle r="34" fill="#fff" ${st()}/><text y="13" text-anchor="middle" font-size="38" data-emoji></text>`, { x: 200, y: 80, s: 0 });
      s.step('Aus jeder Gruppe tritt einer an.', 2.4).walk('a', 122, .1, 1.3).walk('b', 278, .1, 1.3).pop('e', 1.2);
      s.step('Spielt gegeneinander!', 2.8).flash('v', s.shout('LOS!', 34, '#ffd23f'), 200, 146, .1, 2.4).wave('e', 'r', 14, 1.5).hop(['a', 'b'], 10, .2, .4, 6).to(['a', 'b'], { aR: 80, eR: 30 }, .1, .3);
      s.step(s.info.multi ? 'Jeder, der es schafft, bekommt die Punkte.' : 'Wer gewinnt, holt die Punkte für seine Gruppe.', 2.8).cheer('a', .2, 2.5).cheer('a2', .4, 2.2);
      if (s.info.multi) s.cheer(['b', 'b2'], .3, 2.4); else s.sad('b', .3);
    },
    group(s) {
      [0, 1, 2].forEach(i => { s.person('a' + i, [0, 3, 4][i], A, { x: -120 + i * 44, s: .84, y: 184 + (i % 2) * 10 }); s.person('b' + i, [1, 2, 6][i], B, { x: 520 - i * 44, s: .84, y: 184 + (i % 2) * 10, f: -1 }); });
      const a = ['a0', 'a1', 'a2'], b = ['b0', 'b1', 'b2'];
      s.add('e', `<circle r="32" fill="#fff" ${st()}/><text y="13" text-anchor="middle" font-size="36" data-emoji></text>`, { x: 200, y: 72, s: 0 });
      s.step('Alle Gruppen spielen gleichzeitig.', 2.4); a.forEach((p, i) => s.walk(p, 40 + i * 42, .1, 1.3)); b.forEach((p, i) => s.walk(p, 360 - i * 42, .1, 1.3)); s.pop('e', 1.2);
      s.step('Haltet zusammen, jeder zählt!', 2.8).wave('e', 'r', 14, 1.5).flash('v', s.shout('LOS!', 32, '#ffd23f'), 200, 128, .1, 2.4); [...a, ...b].forEach((p, i) => s.hop(p, 11, .1 + (i % 3) * .13, .42, 5).to(p, { aR: 70, eR: 40 }, .1, .2));
      s.step(s.info.multi ? 'Jede Gruppe, die es schafft, bekommt die Punkte.' : 'Die Siegergruppe bekommt die Punkte, für jeden im Team.', 2.8).cheer(a, .2, 2.5);
      if (s.info.multi) s.cheer(b, .3, 2.4); else s.sad(b, .3);
    },
  };
  const WALLS = { podium: '#8f7bff', rps: '#9bdcff', arm: '#ffb3a7', tower: '#c9b6ff', laugh: '#ffd0ec', coin: '#a8ecd2', mime: '#ffcf9e', balloon: '#a9e2ff', bows: '#d4c4ff', fish: '#8fdcf0', letters: '#ffc4b5', express: '#b7ecc0', crush: '#ffc3dc', crushTeam: '#c5d6ff', alarm: '#aee6e0', pingpong: '#c9e79f', duel: '#ffc1b0', group: '#bfe3ff' };

  function picture(play, name, info) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 400 225'); svg.setAttribute('aria-hidden', 'true');
    if (WALLS[name]) svg.innerHTML = wall(WALLS[name], ['fish', 'crush', 'crushTeam'].includes(name) ? 134 : 176);
    for (const id of play.order) {
      const a = play.actors[id]; a.el = document.createElementNS(NS, 'g'); a.el.innerHTML = a.svg;
      (a.parent ? play.actors[a.parent].el.querySelector(`[data-slot="${a.slot}"]`) : svg).append(a.el);
    }
    svg.querySelectorAll('[data-emoji]').forEach(e => { e.textContent = info.emoji || '🎲'; });
    for (const { place, points } of info.steps || []) svg.querySelector(`[data-text="${place}p"]`).textContent = points;
    return svg;
  }
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  /**
   * The cartoon as an element: the picture, below it the step in words, and buttons to pause and to jump to a step.
   * `scene`: a name from above; unknown ones get the general cartoon for duels or group games. `info`: { emoji, variant, multi, type }.
   */
  const make = function (scene, info = {}) {
    const name = Object.hasOwn(scenes, scene || '') ? scene : info.type === 'group' ? 'group' : 'duel', play = stage(scenes[name], info);
    const svg = picture(play, name, info);
    const make = (tag, cls, ...c) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...c); return e; };
    const caption = make('p', 'caption'), toggle = make('button', 'playpause'), dots = play.steps.map((x, i) => { const b = make('button', 'dot', String(i + 1)); b.type = 'button'; b.setAttribute('aria-label', `Schritt ${i + 1}: ${x.caption}`); b.onclick = () => jump(i); return b; });
    // all captions lie on top of each other, so the box is always as high as the longest one
    const lines = play.steps.map(x => make('span', '', x.caption)); caption.append(...lines);
    toggle.type = 'button';
    const el = make('div', 'cartoon', svg, caption, make('div', 'steps', toggle, ...dots));
    let time = 0, running = !still(), last = null, step = -1;
    const draw = () => {
      for (const id of play.order) paint(play.actors[id], time);
      const now = Math.max(0, play.steps.findLastIndex(x => time >= x.from));
      if (now !== step) { step = now; lines.forEach((l, i) => l.classList.toggle('on', i === now)); dots.forEach((d, i) => d.setAttribute('aria-current', String(i === now))); }
    };
    const label = () => { toggle.textContent = running ? '⏸' : '▶'; toggle.setAttribute('aria-label', running ? 'Animation anhalten' : 'Animation abspielen'); };
    const tick = t => {
      if (!running || !el.isConnected) { last = null; return; } // a closed page stops its cartoon
      if (last !== null) time += Math.min(.1, (t - last) / 1000);
      last = t;
      if (time > play.length + 1.2) time = 0;
      draw(); requestAnimationFrame(tick);
    };
    const run = () => { running = true; last = null; label(); requestAnimationFrame(tick); };
    const jump = i => { time = still() ? play.steps[i].end - .5 : play.steps[i].from; draw(); };
    toggle.onclick = () => { if (running) { running = false; label(); } else { if (time >= play.length) time = 0; run(); } };
    el.jump = jump; el.steps = play.steps; el.at = t => { running = false; time = t; draw(); label(); };
    if (running) { draw(); label(); requestAnimationFrame(tick); } else { jump(0); label(); }
    return el;
  };
  /** Only the picture, played once: for the moments between the games. With reduced motion the last picture stands still. */
  make.once = function (name, info = {}) {
    const play = stage(scenes[name], info), svg = picture(play, name, info), draw = t => play.order.forEach(id => paint(play.actors[id], t));
    if (still()) { draw(play.length - .3); return svg; }
    let start = null;
    const tick = now => {
      start ??= now; const t = (now - start) / 1000;
      draw(Math.min(t, play.length));
      if (t < play.length && svg.isConnected) requestAnimationFrame(tick);
    };
    draw(0); requestAnimationFrame(tick);
    return svg;
  };
  return make;
})();
