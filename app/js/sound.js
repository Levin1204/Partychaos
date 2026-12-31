'use strict';
// Short sounds, made by the browser itself. `sound.on` is the switch on the start page; browsers only allow sound after the first tap.
const sound = (() => {
  let audio = null;
  const note = (freq, at, dur, type = 'triangle', loud = .16, to = freq) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur + .02);
  };
  const TUNES = {
    point: () => { note(660, 0, .12); note(990, .09, .22); },
    undo: () => note(420, 0, .22, 'triangle', .12, 210),
    mix: () => { for (let i = 0; i < 7; i++) note(300 + Math.random() * 700, i * .055, .07, 'square', .05); note(880, .42, .25); },
    done: () => { [523, 659, 784].forEach((f, i) => note(f, i * .1, .18)); note(1047, .3, .45); },
    fanfare: () => { [[392, 0], [523, .14], [659, .28], [784, .42], [659, .62], [784, .76]].forEach(([f, t]) => { note(f, t, .2, 'sawtooth', .07); note(f / 2, t, .2, 'triangle', .1); }); [523, 659, 784, 1047].forEach(f => note(f, .94, .9, 'sawtooth', .05)); },
    tick: () => note(880, 0, .07, 'square', .06),
    alarm: () => { for (let i = 0; i < 4; i++) { note(740, i * .34, .15, 'sawtooth', .11, 700); note(560, i * .34 + .16, .16, 'sawtooth', .11, 520); } },
  };
  const play = name => {
    if (!play.on) return;
    try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); TUNES[name](); } catch { /* no sound here */ }
  };
  play.on = true;
  return play;
})();
