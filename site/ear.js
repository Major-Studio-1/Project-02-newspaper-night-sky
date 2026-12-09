/* The Audio guide: the night sky by ear (work/ear.js), for the Telescope.

   The sky is the same sky: the stars now shown, in the arrangement now chosen. A visitor who does not see it moves a
   lens over it, with a finger, a mouse or the arrow keys, and hears what the lens holds. The lens looks straight back
   through time (the Telescope draws it as a tube into the distance), so where the hand is, is a place in the
   arrangement, and the sound says what the hand cannot feel (the owner's rule, 4 December 2026: sound must not repeat
   the hand's own position):
     - a star is a plucked string, the music's own (work/music.js), and its note is the town where its story was first
       printed: high in the north, low in the south, on the music's scale, from the left or the right as the town lies
       west or east. A star keeps this voice in every arrangement;
     - louder: printed in more newspapers. Warmer and longer: AI-reviewed against the page scans. Plainer: matched by
       algorithm, not reviewed;
     - more notes: more stars under the lens (by the square root of their number, so that a crowd does not roar). They
       sound when something changes (the lens moves or comes to a new place; the years, the arrangement or a search
       change what it holds) and fall silent within three seconds; while the voice answers, reads or explains, they wait;
     - the announcer names the part of the sky the lens enters: a town, a kind of news, a month; and the middle of a
       ring and its outside, which hold no star but tell a hand where it is;
     - where there is no star, only the room's breath is left (the music's air): a gap sounds like a gap;
     - in Orbit the year can play by itself, and a small bell marks New Year (the music's bell).
   A guide in seven steps teaches this first; every step waits for the visitor. Each arrangement says what it is the
   first time it is chosen, and again when its button is pressed while one is in it. Until the guide ends, the site's
   header and the tools under the sky wait, switched off where they stand.
   Nothing is generated while one listens: the notes are made in the browser, and the voice is the site's recordings
   (work/audio_render.py). The guide's own sentences are work/ear_lines.json, recorded as the clips g:<key>; a sentence
   whose recording cannot be fetched is said by the browser's own voice. One voice at a time: the page's own
   announcements are silent while the guide is on.
   The Telescope (work/telescope.html) gives this script the sky (mount, below) and draws the lens.
   The same string gives a story its days, for every visitor: Day by day in the story view (work/story.js) plays a note
   for each printing at its newspaper's town and a tick for each day (days, below). Threads loads this script for that
   alone.
   In the sky the visitor can also hear the days of the star just asked for, without opening its story (Hear its days),
   and search the sky for a word: the voice says about how many stories have it and which year has the most, the sky
   goes there, and only the stars with the word sound until the search is cleared. Time has a ruler of its own under
   the sky: a finger slides along the forty-one years and hears each year's stars, with a soft bell at each New Year.
   Everything here goes out through the page's one last step (work/radio.js: the volume, then a limiter), and nothing
   starts or stops with a step: a voice that is stopped fades, a passage that is cut ends at nothing, and the breath's
   loop joins smoothly. */
(function () {
'use strict';
if (window.Ear) return;
const TAU = Math.PI * 2, MS = 86400000, EPOCH = Date.UTC(1770, 0, 1), TICK = 80;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- The music's vocabulary, as work/music.js has it (the build stops if this scale is not the music's)
const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36], D3 = 146.832, LAT0 = 32.8, LAT1 = 43.7;
const TABLE = STEPS.map(s => D3 * Math.pow(2, s / 12));   // the sixteen pitches, D3 to D6
const stepOf = lat => Math.max(0, Math.min(15, Math.round((lat - LAT0) / (LAT1 - LAT0) * 15)));
const panOf = lon => Math.max(-.7, Math.min(.7, (lon + 75.2) / 5));
const TAIL = 5.8, keyTau = (f, warm) => (warm ? .62 : .4) * Math.pow(400 / f, .3);
// The plucked string (music.js, pluck), with one thing added. A phone's speaker plays little under 300 Hz, and the
// notes of the southern towns lie there (Charleston's is 147 Hz): through such a speaker the string as the music has it
// is 19 dB softer at Charleston than at Philadelphia, which is as good as silent. So a note under 300 Hz also sounds
// at twice, three and four times its pitch, the more the lower it is, and its filter stays open wider: measured the
// same way, every town is then within 8 dB of Philadelphia, and on a full speaker the notes are as loud as before.
// The ear hears the same pitch.
function pluck(c, t, f, warm) {
  const tau = keyTau(f, warm), env = c.createGain(), lp = c.createBiquadFilter(), low = Math.max(0, Math.min(1, (300 - f) / 150));
  lp.type = 'lowpass'; lp.Q.value = .3;
  lp.frequency.setValueAtTime(f * (warm ? 8 : 5), t); lp.frequency.setTargetAtTime(f * (1.6 + 3.2 * low), t + .005, warm ? .45 : .3);
  env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(1 / (1 + .5 * low), t + .005); env.gain.setTargetAtTime(0, t + .005, tau);
  lp.connect(env).connect(c.destination);
  const parts = (warm ? [['triangle', 1, 1], ['sine', 1.0035, .45], ['sine', 2, .14]] : [['sine', 1, 1], ['sine', 2, .18]]).concat(low ? [['sine', 2, .9 * low], ['sine', 3, .7 * low], ['sine', 4, .4 * low]] : []);
  for (const [type, r, lv] of parts) { const o = c.createOscillator(), og = c.createGain(); o.type = type; o.frequency.value = f * r; og.gain.value = lv; o.connect(og).connect(lp); o.start(t); o.stop(t + .005 + TAIL * tau); }
}
// Every pitch is drawn once into memory, warm and plain (as the music does): a note is then one buffer and one gain.
const BANKS = new Map();
function makeBank(rate) {
  if (!BANKS.has(rate)) BANKS.set(rate, (async () => {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, out = {warm: [], plain: []};
    for (const warm of [true, false]) for (let k = 0; k < TABLE.length; k++) {
      const f = TABLE[k], c = new OAC(1, Math.ceil((.005 + TAIL * keyTau(f, warm)) * rate), rate);
      pluck(c, 0, f, warm);
      out[warm ? 'warm' : 'plain'][k] = await new Promise((res, rej) => { c.oncomplete = e => res(e.renderedBuffer); const p = c.startRendering(); if (p && p.catch) p.catch(rej); });
    }
    return out;
  })());
  return BANKS.get(rate);
}
const loud = p => .06 + .1 * Math.sqrt(Math.min(1, Math.max(0, p - 2) / 12));   // printed in more newspapers: louder
// More stars, more notes a second, but the ear is spared: the square root up to 400 stars, then more slowly still.
const rateOf = n => n <= 0 ? 0 : n <= 400 ? 5 * Math.sqrt(n) / 2.142 : 46.7 + 6 * Math.log2(n / 400);
const count = n => n.toLocaleString('en-US');

// ---- A story's days, for every visitor: Day by day in the story view (work/story.js; the owner, 4 December 2026)
// The picture lets the days pass and lights each printing on its day. The sound says the same: a soft tick is a day
// (the first printing's day and every seventh day from it tick a little firmer: a week), and a note sounds on the day a
// newspaper printed the story, at that newspaper's town, in the voice the stars have in the sky: high in the north, low
// in the south, from the left or the right as the town lies; warm for an AI-reviewed story, plainer for a matched one.
// Where the days pass too fast to be counted (more than eight a second, in about one story in twelve), only the weeks
// tick. Printings of one day follow each other closely, inside their day; many on one day, or many a second, are each
// a little softer, so that a crowd does not roar. Observed facts only: which newspaper printed, and on which day.
const DAY_MIN = .125;   // seconds: a day shorter than this is not ticked; the weeks are
const days = (() => {
  let ctx = null, bank = null, getting = null, now = null; const LOG = [];
  function ready() {   // from a press (a browser lets sound begin only there); the first time, the notes are drawn: a moment
    return getting || (getting = (async () => {
      if (!window.Radio || !(window.OfflineAudioContext || window.webkitOfflineAudioContext)) return false;
      Radio.unlock(); ctx = Radio.context; if (!ctx) return false;
      bank = await makeBank(Math.max(22050, Math.round(ctx.sampleRate / 2)));
      return Radio.ready();
    })().catch(() => false).then(ok => { if (!ok) getting = null; return ok; }));
  }
  function tick(t, firm, dest, keep) {   // a small dry tick, like a clock's
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = firm ? 1900 : 2300;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(firm ? .035 : .02, t + .002); g.gain.setTargetAtTime(0, t + .002, .012);
    o.connect(g).connect(dest); o.start(t); o.stop(t + .12); keep.push(o);
  }
  // plan: seconds (how long the days take), from and to (day numbers: where the picture's time begins and ends), first
  // (the day of the first printing), warm (an AI-reviewed story), printings [{day, lat, lon}] in the order printed.
  // lead: seconds from now to the first moment. Returns the run: stop() (at once, with a short fade), release() (the
  // days are over: what still rings, rings out) and late (seconds the sound reaches the ear after its time, so that the
  // picture can wait for it).
  function play(plan, lead = .12) {
    if (now) now.stop();
    const t0 = ctx.currentTime + lead, per = plan.seconds / Math.max(1, plan.to - plan.from), at = d => t0 + (d - plan.from) * per;
    const bus = ctx.createGain(), keep = [], pans = new Map(), onDay = new Map(), nth = new Map(), everyDay = per >= DAY_MIN;
    bus.connect(Radio.output); let ticks = 0;
    for (let d = plan.from; d <= plan.to; d++) { const week = ((d - plan.first) % 7 + 7) % 7 === 0; if (everyDay || week) { tick(at(d), week, bus, keep); ticks++; } }
    for (const p of plan.printings) onDay.set(p.day, (onDay.get(p.day) || 0) + 1);
    const level = .16 * Math.min(1, Math.sqrt(5 * plan.seconds / Math.max(1, plan.printings.length)));
    for (const p of plan.printings) {
      const k = nth.get(p.day) || 0, many = onDay.get(p.day), pan = panOf(p.lon); nth.set(p.day, k + 1);
      let pn = pans.get(pan);
      if (!pn) { pn = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (pn.pan) pn.pan.value = pan; pn.connect(bus); pans.set(pan, pn); }
      const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = (plan.warm ? bank.warm : bank.plain)[stepOf(p.lat)]; g.gain.value = level * Math.min(1, Math.sqrt(4 / many));
      src.connect(g).connect(pn); src.start(at(p.day) + k * Math.min(.16, .8 * per / many)); keep.push(src);
    }
    LOG.push(`days: ${plan.printings.length} notes, ${ticks} ticks (${everyDay ? 'every day' : 'weeks'}), ${plan.seconds} s`);
    let over = false;
    const end = fade => {
      if (over) return; over = true; if (now === run) now = null;
      const t = ctx.currentTime;
      if (fade) { bus.gain.setTargetAtTime(0, t, .03); for (const n of keep) { try { n.stop(t + .25); } catch (e) {} } }
      setTimeout(() => bus.disconnect(), fade ? 400 : 7000); LOG.push(fade ? 'days stop' : 'days over');
    };
    const run = {stop: () => end(true), release: () => end(false), late: ctx.outputLatency || ctx.baseLatency || 0};
    return (now = run);
  }
  return {ready, play, log: LOG, DAY_MIN};
})();

// sky: what the Telescope gives. D (the stars), towns, fams (the seven kinds of news, by name), famSpan (each one's
// angles around the ring), lines, view and ask (ear_lines.json), mapXY(lat, lon); layout() and setLayout(name);
// shown(f): every star now shown; hits(x, y, r, wedge): how many of them the lens holds, their numbers in buf;
// years(), travel(years), setView(): the guide's own view; open(i): a star's story; busy(): a story is open;
// redraw(), aim(), focus(), left().
function mount(sky) {
  const $ = id => document.getElementById(id), D = sky.D, N = D.count, LOG = [], log = s => { LOG.push(s); if (LOG.length > 4000) LOG.splice(0, 1000); };
  const RP = .075, RR = .15, MID = .2, EDGE = 1.05, RH = .62;   // the lens over the map and over a ring; a ring's middle and its outside; where the lens rides a ring
  const towns = sky.towns.map((t, k) => ({name: t.name, lat: t.lat, lon: t.lon, k, step: stepOf(t.lat), pan: panOf(t.lon), xy: sky.mapXY(t.lat, t.lon)}));
  const townKey = new Map(towns.map(t => [t.lat + ',' + t.lon, t.k])), townOf = new Uint8Array(N).fill(255), famOf = new Int8Array(N).fill(-1), monthOf = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const k = townKey.get(D.flat[i] + ',' + D.flon[i]); if (k !== undefined) townOf[i] = k;
    const tp = D.topic[i]; if (tp >= 0 && D.topics[tp]) famOf[i] = D.topics[tp].family || 0;
    monthOf[i] = new Date(EPOCH + D.first[i] * MS).getUTCMonth();
  }
  const panel = $('ear'), tools = $('ear-tools'), main = $('ear-main'), where = $('ear-where'), head = $('site-header');
  const lens = {x: 0, y: 0, r: RP, show: false, moved: 0, hand: null};   // hand: the angle of Orbit's own hand while the year plays
  let on = false, phase = '', streaming = false, stats = {n: 0, towns: [], fams: [], months: []}, part = '', pending = '', asked = -1, lastCap = '', heard = {};
  let daysRun = null, daysTimer = 0, searchRun = 0;   // a star's days now heard; the search now asked
  let scrub = null, perYear = null, quietYears = false, foundText = '', keyTimer = 0;   // the year under a finger on the ruler; the stars by year; what a search found, as written
  const ring = () => sky.layout() !== 'place', angle = (x, y) => (Math.atan2(x, y) + TAU) % TAU;   // clockwise from the top, as the rings are drawn

  // ---- Sound: this page's one context (radio.js), a bus for the strings, one for the voice
  let ctx = null, out = null, strings = null, dip = null, voices = null, bank = null, ready = null, airNode = null;
  const places = new Map();
  function sound() {   // from a press: a browser lets sound begin only there
    return ready || (ready = (async () => {
      Radio.unlock(); ctx = Radio.context; if (!ctx || !(window.OfflineAudioContext || window.webkitOfflineAudioContext)) throw new Error('no sound');
      out = Radio.output; strings = ctx.createGain(); dip = ctx.createGain(); voices = ctx.createGain(); strings.connect(dip).connect(out); voices.connect(out);
      Radio.live.clips.load(); bank = await makeBank(Math.max(22050, Math.round(ctx.sampleRate / 2))); await Radio.ready(); log('ready'); return true;
    })().catch(() => { ready = null; return false; }));
  }
  function note(t, warm, level, at) {   // one star: its town's note, from its town's side
    let p = places.get(t.k);
    if (!p) { p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (p.pan) p.pan.value = t.pan; p.connect(strings); places.set(t.k, p); }
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = (warm ? bank.warm : bank.plain)[t.step]; g.gain.value = level;
    src.connect(g).connect(p); src.start(at); src.onended = () => { src.disconnect(); g.disconnect(); };
  }
  function air(want) {   // the room's breath (music.js, E.air): a looped dark noise, always there while the guide is on
    if (want && !airNode) {
      // The noise is a loop of four and a half seconds. Its last quarter second turns into the stretch that led up to its
      // first sample, so the loop joins without a step (a step there would tick, faintly, every time around).
      const len = Math.ceil(4.5 * ctx.sampleRate), F = Math.round(.25 * ctx.sampleRate), x = new Float32Array(len + F), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); let last = 0;
      for (let i = 0; i < len + F; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; x[i] = last * 3.5; }
      d.set(x.subarray(F));
      for (let j = 0; j < F; j++) { const w = (j + 1) / F * Math.PI / 2; d[len - F + j] = x[len + j] * Math.cos(w) + x[j] * Math.sin(w); }
      const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = b; src.loop = true; bp.type = 'bandpass'; bp.frequency.value = 650; bp.Q.value = .45;
      g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(.021, ctx.currentTime + 1.5); src.connect(bp).connect(g).connect(out); src.start(); airNode = {src, g};
    } else if (!want && airNode) { const a = airNode; airNode = null; a.g.gain.setTargetAtTime(0, ctx.currentTime, .3); try { a.src.stop(ctx.currentTime + 2); } catch (e) {} }
  }
  // New Year: one stroke of a great bell on D3, as in the music (work/music.js). It was a drum at first: the music's low
  // beat, which a phone's speaker cannot play, then that beat with higher partials, which the owner found ugly (4
  // December 2026: "换成钟声或者其他声音吧"); then a small bell on D5, "不太明显不太低沉", not noticeable and not deep
  // enough. Of three deeper bells in a sketch the owner chose this one ("New year bell use 3"). Its strike note is too
  // low for a small speaker, so most of its strength is in the partials over it (two to eight times the note), which
  // ring long; the strings step well back for the stroke. Through a phone-like speaker it is about 4 dB louder than
  // one star's note. parts: ratio to the strike note, share, seconds to fade by 40 dB.
  const BELL = {f: TABLE[0], level: .2, parts: [[.5, .08, 6], [1, .25, 5.5], [1.2, .22, 4.2], [1.5, .25, 3.6], [2, .6, 4.2], [2.5, .45, 2.8], [3, .55, 2.4], [4, .5, 1.6], [5, .3, 1], [6, .25, .6], [8, .14, .3]]};
  function bell(t) {
    for (const [r, a, fade] of BELL.parts) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = BELL.f * r;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(BELL.level * a, t + .004); g.gain.setTargetAtTime(0, t + .004, fade / 4.6); o.connect(g).connect(out); o.start(t); o.stop(t + fade * 1.6);
      o.onended = () => { o.disconnect(); g.disconnect(); };
    }
    dip.gain.setTargetAtTime(.35, t, .015); dip.gain.setTargetAtTime(1, t + .9, .3); log('bell');
  }

  // ---- Turns. A visitor who does not see the page has a screen reader on, and it speaks too: the name of a button
  // that was pressed, and whatever the page changes under its cursor or writes into a line it reads out by itself. The
  // owner tried the guide with VoiceOver on an iPhone (6 December 2026): its voice and the guide's spoke at once. A
  // page cannot know when a screen reader has finished, so the guide waits after every press before it speaks (about a
  // second where the pointer is a finger or the press came from the keyboard or a screen reader; ?lead=1.5 sets it, in
  // seconds, for trying on a phone), a little longer when the main button has just taken another name, and it gives
  // the screen reader nothing else to read meanwhile.
  // The owner's screen recording of the same evening showed what VoiceOver does after a press: a fifth of a second
  // later it says the pressed button again, its name and "button", at about sixteen letters a second; and the phone
  // lowers every other sound by some 13 dB while it speaks and for a while after: the sound comes back between 1.2 and
  // 1.6 s after its last word. (It also read the button's description each time, thirteen seconds of it: the main
  // button has none any more.) So after a press that a screen reader may have made, the wait is as long as the
  // pressed button's name and the phone's own delay: "Next" two and a half seconds, "What is brightest here?" three and
  // a half.
  // The owner's recording of 8 December 2026 (the whole guide with VoiceOver): the name was not all it said. The main
  // button was the first thing inside the page's <main>, and after every press VoiceOver said "Next, button, main,
  // landmark", 2.1 s: the guide began just as it ended, and its sentence was 5 to 13 dB down at its beginning in five
  // steps of ten. So the strip stands outside <main> now (work/telescope.html), in no landmark of its own, and the
  // phone's delay is counted at a second and a half (it was measured between 1.2 and 1.6 s).
  // Which presses are those? A page cannot ask. But a finger or a mouse goes down on the button itself, somewhere on
  // it; a screen reader presses for its user with no pointer at all, or at the button's very middle, and so does the
  // keyboard. A press a finger really made keeps the second it had; a mouse's hardly waits.
  const LEAD = (() => { const v = parseFloat(sky.lead); return v >= 0 && v <= 5 ? v * 1000 : null; })();   // ?lead=1.5: handed over by the Telescope, whose address is rewritten before this script is given the sky
  let quietUntil = 0, lastLead = 150, reader = false, pressedOn = null;   // reader: a screen reader may have spoken at the last press
  const hold = ms => { quietUntil = Math.max(quietUntil, performance.now() + ms); };
  const sayTime = name => 250 + 60 * (name.length + 8) + 1500;   // a screen reader saying a name and "button", then the phone giving the sound back: milliseconds from the press
  const nameOf = b => (b.getAttribute('aria-label') || b.textContent || '').trim();
  const down = {at: -1e9, on: null, x: 0, y: 0, kind: ''};   // the last time a finger or a mouse went down, and where
  addEventListener('pointerdown', e => { down.at = performance.now(); down.on = e.target; down.x = e.clientX; down.y = e.clientY; down.kind = e.pointerType || 'mouse'; }, true);
  const pressed = (e, b) => {
    pressedOn = b; const r = b.getBoundingClientRect(), own = performance.now() - down.at < 1500 && down.on instanceof Node && b.contains(down.on);
    reader = !own || (Math.abs(down.x - r.left - r.width / 2) <= 6 && Math.abs(down.y - r.top - r.height / 2) <= 6);
    lastLead = LEAD != null ? LEAD : reader ? sayTime(nameOf(b)) : down.kind === 'mouse' ? 150 : 1000; hold(lastLead); down.on = null;   // a press takes its pointer with it: the next press without one is a screen reader's or the keyboard's
  };
  const setText = (el, t) => { if (el.textContent !== t) el.textContent = t; };   // a button's words are written only when they change: what is written again is read again
  // ---- While the guide is coming. Between a press and the guide's first word there may be two or three seconds
  // (above), and more when a recording has to be fetched. Silence there reads as a broken page, and the room's breath
  // does not say "wait" (the owner, 6 December 2026: "ppl may think the website is broken"; "playing the breath noise
  // is not clear indication of waiting either"). So the guide knocks: two soft knocks on wood, again every two thirds
  // of a second, from a third of a second after the press until its voice begins. A knock is not a star's note (it has
  // no town's pitch) and not a day's tick (it comes in twos). A short wait, a mouse's, has none.
  let knocking = 0;
  function knock() {
    const t = ctx.currentTime + .02;
    for (const [dt, level] of [[0, .155], [.14, .11]]) {   // about as loud as the voice's quieter words: a phone lowers it with everything else while a screen reader speaks
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(560, t + dt); o.frequency.exponentialRampToValueAtTime(380, t + dt + .06);
      g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(level, t + dt + .004); g.gain.exponentialRampToValueAtTime(.0004, t + dt + .1);
      o.connect(g).connect(out); o.start(t + dt); o.stop(t + dt + .13); o.onended = () => { o.disconnect(); g.disconnect(); };
    }
    log('knock');
  }
  function coming(yes) {
    if (!yes) { clearTimeout(knocking); knocking = 0; return; }
    if (knocking) return;
    const again = first => { knocking = setTimeout(() => {
      const now = performance.now();
      if (ctx && ctx.state === 'running' && out && !(quietUntil > now && quietUntil - now < 330)) knock();   // not when the voice is a third of a second away
      again(false);
    }, first ? 320 : 680); };
    again(true);
  }
  // ---- The recordings the guide will need, fetched when its card opens and kept (work/radio.js, keepClips): its own
  // lines, all of them; the names it says (towns, months, years); and, once its steps are known, the passage of the
  // star the fourth step asks for. A connection that is gone for a moment then takes no step's voice away (the owner,
  // 6 December 2026: "the user will hear no voice guide reading but just breath or blank maybe").
  let kept = null;
  const keep = () => kept || (kept = Radio.live.clips.load().then(() => {
    let ids = Object.keys(sky.lines).map(k => 'g:' + k);
    for (const t of towns) ids.push('a:town:' + t.name); for (let m = 1; m <= 12; m++) ids.push('a:month:' + m); for (let y = 1770; y <= 1810; y++) ids.push('a:year:' + y);
    ids = [...new Set(ids)].filter(id => Radio.live.clips.has(id));   // each once (two towns may share a name); a name with no recording is said by the browser's own voice
    return Radio.live.clips.keep(ids).then(n => { log('kept ' + n + ' of ' + ids.length); if (n < ids.length) kept = null; return n; });   // not all of them: asked again at the next chance
  }).catch(() => { kept = null; return 0; }));
  // The star the guide's fourth step asks for, in the view as it stands: the brightest of the town it names.
  function keepAsked() {
    const T = stats.towns, t = T.find(x => x.name === sky.ask) || (T.length ? T.reduce((a, b) => b.n > a.n ? b : a) : null); if (!t) return;
    let b = -1; sky.shown(i => { if (townOf[i] === t.k && better(i, b)) b = i; });
    if (b >= 0) Radio.live.clips.keep([(D.kind[b] ? 's:' : 't:') + D.id[b]]).then(n => log('kept the asked star: ' + n));
  }
  // ---- One voice at a time; the stars step back while it speaks
  let voiceRun = 0, voiceNode = null, speaking = false, talking = false;   // talking: an answer or an explanation is being said (it gives way when the lens enters another part of the sky: the hand leads). 2: the stars wait for it; 1: a short announcement, under which they go on
  const duck = to => { if (ctx) strings.gain.setTargetAtTime(to, ctx.currentTime, to < 1 ? .05 : .12); };
  // A voice that is stopped fades over a fortieth of a second: cut dead in the middle of a word, it would click.
  function hush() {
    voiceRun++; speaking = false; talking = false; coming(false);
    if (voiceNode) { const v = voiceNode, t = ctx.currentTime; voiceNode = null; try { v.end.gain.setValueAtTime(1, t); v.end.gain.linearRampToValueAtTime(0, t + .025); v.src.stop(t + .04); } catch (e) {} }
    if (Radio.speaking) Radio.stop(true); duck(1); stopDays();
  }
  const textOf = key => { const l = sky.lines[key]; return !l ? '' : typeof l === 'string' ? l : l.show || l.say; };
  const wait = (sec, my) => new Promise(res => setTimeout(() => res(my === voiceRun), sec * 1000));
  // key: a recording ('g:tour1', 'a:town:Boston', 's:' and a story for its first printing's passage, 't:' and a
  // matched story for its title). cut: seconds after which it fades. text: words for the browser's own voice where
  // there is no recording. Resolves to whether it was said to its end with nothing else taking the voice.
  async function say(key, cut = 0, text = '') {
    const my = voiceRun; let b = null;
    speaking = true;   // from now on: while the recording is fetched nothing else may take the voice (a part's name waits)
    coming(true);   // and until the first word the guide knocks
    try { b = key ? await Radio.live.clips.buffer(key) : null; } catch (e) {}
    if (!b && key && my === voiceRun && Radio.live.clips.has(key) && await wait(1.5, my)) { log('again ' + key); try { b = await Radio.live.clips.buffer(key); } catch (e) {} }   // the connection may have been away for a moment: asked once more
    if (my !== voiceRun) return false;
    if (performance.now() < quietUntil && !await wait((quietUntil - performance.now()) / 1000, my)) return false;   // after a press, a screen reader speaks first
    coming(false);
    if (!b) {
      const m = /^a:(town|month|year):(.+)$/.exec(key);   // a name the announcer would have said: the town, the month, the year
      const words = text || (key.startsWith('g:') ? textOf(key.slice(2)) : m ? (m[1] === 'month' ? MONTHS[m[2] - 1] : m[2]) : ''); log('no clip ' + (key || 'words'));
      if (!words || !Radio.supported || !Radio.hasVoice) { speaking = false; return true; }
      duck(.45); await Radio.sayLine(words); Radio.stop(true); if (my !== voiceRun) return false; speaking = false; duck(1); return true;
    }
    return new Promise(res => {
      const src = ctx.createBufferSource(), g = ctx.createGain(), end = ctx.createGain(), t = ctx.currentTime + .03, d = cut ? Math.min(cut, b.duration) : b.duration;
      src.buffer = b; src.connect(g).connect(end).connect(voices); src.onended = () => { src.disconnect(); g.disconnect(); end.disconnect(); };
      // A passage that is cut fades away, and its last tenth of a second goes down to nothing: it ends without a step.
      if (cut && b.duration > cut) { g.gain.setTargetAtTime(0, t + d - 1.2, .35); g.gain.setValueAtTime(Math.exp(-1.3 / .35), t + d + .1); g.gain.linearRampToValueAtTime(0, t + d + .19); }
      duck(/^[ps]:/.test(key) ? .3 : .45); src.start(t, 0, d + .2); voiceNode = {src, end}; speaking = true; log('say ' + key);
      setTimeout(() => { if (my !== voiceRun) return res(false); speaking = false; voiceNode = null; duck(1); res(true); }, (d + .08) * 1000);
    });
  }

  // ---- What the view holds: the towns, kinds of news and months that have stars now, with their numbers
  function measure() {
    const t = towns.map(() => [0, 0]), f = sky.fams.map(() => 0), m = new Array(12).fill(0); let n = 0;
    sky.shown(i => { n++; const k = townOf[i]; if (k < 255) { t[k][0]++; t[k][1] += D.kind[i] ? 1 : 0; } if (famOf[i] >= 0) f[famOf[i]]++; m[monthOf[i]]++; });
    stats = {n, fams: f, months: m, towns: towns.filter(x => t[x.k][0]).map(x => ({...x, n: t[x.k][0], reviewed: t[x.k][1]})).sort((a, b) => b.lat - a.lat)};   // north to south
  }
  // The part of the sky the lens is in, as the voice names it. On the map: the town whose place is under the lens. In a
  // ring: a kind of news or a month; the middle and the outside hold no star, and are named so that a hand knows them.
  function partAt() {
    if (!ring()) {
      let best = null, bd = RP;
      for (const t of stats.towns) { const d = Math.hypot(t.xy[0] - lens.x, t.xy[1] - lens.y); if (d < bd) { bd = d; best = t; } }
      return best ? {key: 'a:town:' + best.name, name: best.name, n: best.n, town: best} : null;
    }
    const r = Math.hypot(lens.x, lens.y), a = angle(lens.x, lens.y);
    if (r < MID) return {key: 'g:middle', name: 'The middle of the ring', note: 'The stars stand all around you.', still: true};
    if (r > EDGE) return {key: 'g:outside', name: 'Outside the ring', note: 'The stars are toward the middle.', still: true};
    if (sky.layout() === 'orbit') { const m = Math.floor(a / TAU * 12) % 12; return {key: 'a:month:' + (m + 1), name: MONTHS[m], n: stats.months[m]}; }
    const j = sky.famSpan.findIndex(s => s && a >= s[0] && a <= s[1]);
    return j < 0 ? null : {key: 'g:fam' + j, name: sky.fams[j], n: stats.fams[j]};
  }
  const famMids = () => sky.famSpan.map(s => s ? (s[0] + s[1]) / 2 : null).filter(a => a !== null);
  const ringPoint = a => [RH * Math.sin(a), RH * Math.cos(a)];
  function home() {   // where the lens starts in an arrangement: the town with the most stars; the first kind of news; January
    const T = stats.towns, to = !ring() ? (T.length ? T.reduce((a, b) => b.n > a.n ? b : a).xy : [0, 0]) : ringPoint(sky.layout() === 'orbit' ? TAU / 24 : famMids()[0] || 0);
    lens.x = to[0]; lens.y = to[1]; lens.r = ring() ? RR : RP; lens.moved = performance.now(); settle(); sky.redraw();
  }
  function settle() { const h = partAt(); part = h ? h.name : ''; pending = h ? h.key : ''; }   // where the lens stands is named once the voice is free; it has not been entered
  let glideTimer = 0;
  function moveTo(x, y) {
    const lim = ring() ? 1.15 : 1.05; lens.x = Math.max(-lim, Math.min(lim, x)); lens.y = Math.max(-lim, Math.min(lim, y)); lens.moved = performance.now(); sky.redraw();
  }
  function glide(goal, ms = 700) {   // the lens goes there in a moment, so that the way is heard
    clearInterval(glideTimer); const from = [lens.x, lens.y], t0 = performance.now(); if (reduced) ms = 1;
    glideTimer = setInterval(() => { const f = Math.min(1, (performance.now() - t0) / ms), e = f * f * (3 - 2 * f); moveTo(from[0] + (goal[0] - from[0]) * e, from[1] + (goal[1] - from[1]) * e); if (f >= 1) clearInterval(glideTimer); }, 30);
  }

  // ---- The stars under the lens sound when something changes; a part of the sky that comes under it is named once the
  // voice is free.
  // Until 8 December 2026 a lens at rest went on sounding, a quarter as many notes, without end: over Philadelphia in
  // the guide's own view (1,046 stars under the lens) fourteen notes a second, measured on the built site, and as many
  // under the voice that answered or read. The owner, with a recording of 57 such seconds: "the audio is a bit noisy
  // as it is constantly playing the random percussions when in the sky where dense stars are in focus but user not
  // actively changing it or user is listening to the read aloud". So the stars answer a change and then are silent:
  //   - a change is the lens moving or coming to a new place, or the years, the arrangement or a search changing what
  //     it holds (lens.moved is its time). For four tenths of a second the stars sound in full, then they thin out; at
  //     three seconds nothing is left but the room's breath;
  //   - while the voice answers, reads or explains (talking is 2) they wait. Under a part's name or the years, which
  //     are short, they go on;
  //   - after a press that a screen reader may have made they wait until it has spoken (quietUntil), and begin then:
  //     the phone holds every other sound down meanwhile.
  // Orbit's own hand (Play the year) is a change all the time: the year sounds as long as it plays.
  const REST = [400, 1300, 3000];   // milliseconds after a change: in full until the first, a quarter at the second, nothing from the third
  const rest = ms => ms <= REST[0] ? 1 : ms <= REST[1] ? 1 - .75 * (ms - REST[0]) / (REST[1] - REST[0]) : ms < REST[2] ? .25 * (REST[2] - ms) / (REST[2] - REST[1]) : 0;
  function tick() {
    if (!on || !streaming || !bank || sky.busy()) return;
    if (scrub) { yearSound(); return; }   // a finger is on the ruler of years: its year sounds, and the lens waits
    const now = performance.now(), here = partAt(), n = here && here.still ? 0 : lens.hand != null ? sky.hits(lens.hand, 0, TAU / 24, true) : sky.hits(lens.x, lens.y, lens.r, false);
    const woke = reader ? Math.max(lens.moved, quietUntil) : lens.moved;   // when the change may be heard
    if (n && !daysRun && talking !== 2 && now >= woke) {   // while a star's days are heard, the stars under the lens wait
      const moving = lens.hand != null ? .55 : rest(now - woke);
      let k = rateOf(n) * moving * TICK / 1000, whole = Math.floor(k); if (Math.random() < k - whole) whole++;
      for (let j = 0; j < whole; j++) { const i = sky.buf[Math.floor(Math.random() * n)], t = towns[townOf[i]]; if (t) note(t, !!D.kind[i], loud(D.papers[i]), ctx.currentTime + .02 + Math.random() * TICK / 1000); }
      if (whole) log('stars ' + whole);
    }
    const name = here ? here.name : '';
    if (name !== part) { part = name; pending = name ? here.key : ''; if (asked >= 0) { asked = -1; syncAsk(); } if ((talking || daysRun) && phase === 'sky' && now - lens.moved < 600) hush(); }   // the hand leads: what is being said gives way when the lens is moved into another part (not when the sky moves under it)
    if (pending && !speaking) { const k = pending; pending = ''; const again = partAt(); if (again && again.key === k) say(k); }
    caption(here, n);
  }
  setInterval(tick, TICK);
  function caption(here, n) {
    let head, small; const word = sky.query() ? `stories with “${sky.query()}”` : 'stories';   // a search stays a search: the line counts what it found
    if (asked >= 0) { const i = asked, d = new Date(EPOCH + D.first[i] * MS);
      head = D.title[i]; small = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()} · ${D.kind[i] ? 'AI-reviewed against the page scans' : 'Matched by algorithm, not reviewed'} · ${D.papers[i]} newspapers`; }
    else if (here && here.note) { head = here.name; small = here.note; }
    else if (here) { head = here.name; small = ring() ? `${count(here.n)} ${word}; ${count(n)} under the lens` : `${count(here.n)} ${word} first printed here, in this archive`; }
    else if (n) { head = ring() ? 'Between two parts' : 'Between towns'; small = `${count(n)} stars under the lens`; }
    else { head = 'Empty sky'; small = stats.n ? 'No star here.' : 'No star in view with these settings.'; }
    if (foundText) small += ' · ' + foundText;   // a search is on: what it found in all, after what the lens holds
    if (head + '|' + small === lastCap) return; lastCap = head + '|' + small;
    where.replaceChildren(Object.assign(document.createElement('b'), {textContent: head}), ' ', Object.assign(document.createElement('span'), {textContent: small}));
  }

  // ---- What the visitor can do
  // The brightest star here: on the map, of the town under the lens; in a ring, of the stars under the lens. The voice
  // gives its month and year and the number of its newspapers (the owner, 4 December 2026: the answer may say it; the
  // page already writes it), says which tier it belongs to, then reads: an AI-reviewed story's first printing (its
  // opening), a matched story's title.
  const better = (i, j) => j < 0 || D.papers[i] > D.papers[j] || (D.papers[i] === D.papers[j] && (D.kind[i] > D.kind[j] || (D.kind[i] === D.kind[j] && D.first[i] < D.first[j])));   // the brighter of two stars: more newspapers; then AI-reviewed; then the earlier
  async function ask(cut = 12) {
    stopPlay(); hush(); talking = 2; const my = voiceRun, here = partAt(); let b = -1;
    if (!ring()) { if (here) sky.shown(i => { if (townOf[i] === here.town.k && better(i, b)) b = i; }); }
    else if (!(here && here.still)) { const n = sky.hits(lens.x, lens.y, lens.r, false); for (let k = 0; k < n; k++) if (better(sky.buf[k], b)) b = sky.buf[k]; }
    log('ask ' + (b < 0 ? 'empty' : D.id[b]));
    const done = ok => { if (my === voiceRun) talking = false; return ok; };
    if (b < 0) return done(await say(ring() ? 'g:nostar' : 'g:empty'));
    asked = b; syncAsk(); caption(here, 0);
    const d = new Date(EPOCH + D.first[b] * MS);
    if (!await say('a:month:' + (d.getUTCMonth() + 1)) || !await say('a:year:' + d.getUTCFullYear()) || my !== voiceRun) return done(false);
    if (sky.lines['papers' + D.papers[b]] && (!await say('g:papers' + D.papers[b]) || my !== voiceRun)) return done(false);
    if (D.kind[b]) return done(await say('g:reviewed') && await say('s:' + D.id[b], cut));
    if (Radio.live.clips.has('t:' + D.id[b])) return done(await say('g:matched') && await say('t:' + D.id[b]));
    if (Radio.supported && Radio.hasVoice) return done(await say('g:matched') && await say('', 0, Radio.live.firstWords(D.title[b], 24)));
    return done(await say('g:matched0'));
  }
  // An arrangement says what it is: whole (its sentence) the first time and when it is asked again, else by its name alone.
  async function explain(whole) { const line = sky.layout(); hush(); talking = 2; const my = voiceRun; heard[line] = 1; await say('g:' + line + (whole ? '' : '0')); if (my === voiceRun) { talking = false; lens.moved = performance.now(); } }   // said to its end: now the place the lens stands in is heard
  // A control that does not apply stays where it is and is switched off, never hidden: for a visitor who cannot see,
  // nothing may move, appear or disappear when the state changes (the owner, 4 December 2026).
  function syncAsk() { const off = !(asked >= 0 && phase === 'sky'); $('ear-open').disabled = off; $('ear-days').disabled = off; }
  let stepped = 0;
  const step = dir => { const now = performance.now(); if (now - stepped < 120) return; stepped = now; hop(dir); };   // one gesture may arrive twice (a key and a changed value): it is one step
  function hop(dir) {   // to the next part: a town to the north or the south; the next kind of news or month around the ring
    stopPlay(); let goal = null;
    if (!ring()) { const T = stats.towns, to = dir > 0 ? T.find(t => t.xy[1] < lens.y - .004) : [...T].reverse().find(t => t.xy[1] > lens.y + .004); if (to) goal = to.xy; }
    else {
      const mids = sky.layout() === 'orbit' ? MONTHS.map((_, i) => (i + .5) / 12 * TAU) : famMids(), a = Math.hypot(lens.x, lens.y) < .02 ? (dir > 0 ? -1 : TAU + 1) : angle(lens.x, lens.y);
      let to = dir > 0 ? mids.find(m => m > a + .03) : [...mids].reverse().find(m => m < a - .03); if (to === undefined) to = dir > 0 ? mids[0] : mids[mids.length - 1];
      goal = ringPoint(to);
    }
    if (goal) glide(goal); else settle();   // no part farther on: the name of this one is said again
  }
  // Orbit can play by itself: a hand goes around the ring, a month in a little over a second, and the bell marks New
  // Year. turns: how many years (the guide plays one); none: until it is stopped.
  let playTimer = 0, playDone = null;
  function stopPlay() {
    if (lens.hand == null) return; clearInterval(playTimer); lens.hand = null; $('ear-play').textContent = 'Play the year'; log('play stop'); sky.redraw();
    if (playDone) { const f = playDone; playDone = null; f(false); }
  }
  async function play(turns = 0) {
    if (lens.hand != null) { stopPlay(); return false; }
    clearInterval(glideTimer); hush(); const my = voiceRun;
    if (!turns && !heard.play) { heard.play = 1; if (!await say('g:play') || my !== voiceRun) return false; }
    if (reader && quietUntil > performance.now() && !await wait((quietUntil - performance.now()) / 1000, my)) return false;   // a screen reader is still saying the button: the year begins when it has
    lens.hand = 0; let done = 0; $('ear-play').textContent = 'Stop the year'; bell(ctx.currentTime + .05); log('play start');
    return new Promise(res => {
      playDone = res;
      playTimer = setInterval(() => {
        const before = lens.hand; lens.hand = (lens.hand + TAU / 12 / 1.25 * .06) % TAU;
        if (lens.hand < before) { bell(ctx.currentTime + .02); if (turns && ++done >= turns) { playDone = null; stopPlay(); return res(true); } }
        moveTo(RH * Math.sin(lens.hand), RH * Math.cos(lens.hand));
      }, 60);
    });
  }
  async function sayYears(ys) {   // after travelling in time: the years now in view
    hush(); talking = 1; const my = voiceRun;
    if (!ys) await say('g:allyears'); else if (await say('a:year:' + ys[0]) && my === voiceRun && ys[1] !== ys[0] && await say('g:through') && my === voiceRun) await say('a:year:' + ys[1]);
    if (my === voiceRun) talking = false;
  }

  // ---- A star's days, heard where one stands (the owner, 4 December 2026). After asking for the brightest star, its days
  // can be heard without opening its story: the sound Day by day has in an open story (days, above; the plan is the
  // story view's own, work/story.js), led in by a sentence. The stars under the lens wait meanwhile; anything else that
  // takes the voice, or the lens entering another part of the sky, ends it.
  function stopDays() {
    if (!daysRun) return;
    daysRun.stop(); daysRun = null; clearTimeout(daysTimer); $('ear-days').textContent = 'Hear its days'; log('days stop');
  }
  async function hearDays() {
    if (daysRun) { stopDays(); return; }
    if (asked < 0 || phase !== 'sky') return;
    stopPlay(); hush(); talking = 2; const my = voiceRun, i = asked; let plan = null;
    try { plan = await sky.days(i); } catch (e) { log('no days ' + D.id[i]); }
    if (my !== voiceRun) return;
    if (!plan) { talking = false; return; }
    const unit = plan.seconds / Math.max(1, plan.to - plan.from) >= days.DAY_MIN ? 'days' : 'weeks', first = !heard[unit]; heard[unit] = 1;
    if (!await say('g:' + unit + (first ? '' : '0')) || my !== voiceRun || !await days.ready() || my !== voiceRun) return;
    talking = false; const run = daysRun = days.play(plan, .15); $('ear-days').textContent = 'Stop its days'; log('days ' + D.id[i]);
    daysTimer = setTimeout(() => { if (daysRun === run) { run.release(); daysRun = null; $('ear-days').textContent = 'Hear its days'; log('days over'); } }, (plan.seconds + .4) * 1000);
  }

  // ---- A word searched by ear (the owner, 4 December 2026). The Telescope's own search lights every story that has the
  // word, in all years; the guide has a field for it. The voice says about how many stories have the word (rounded as a
  // person would say it: the page writes the exact number) and which year has the most; the sky goes to that year, and
  // the lens to the town that has the most there. From then on only the stars with the word sound, until the search is
  // cleared. The counting is of the stars the view admits (its tiers, its least number of newspapers), in every year.
  const countKey = n => n <= 20 ? 'n' + n : 'a' + (n < 95 ? Math.round(n / 10) * 10 : n < 975 ? Math.round(n / 50) * 50 : n < 9750 ? Math.round(n / 500) * 500 : Math.round(n / 1000) * 1000);
  function syncSearch(text) {   // text: what the search found, as the lens's line writes it after its own words
    const q = sky.query(); if (document.activeElement !== $('ear-q')) $('ear-q').value = q;
    $('ear-clear').disabled = !q; if (text !== undefined) foundText = text; else if (!q) foundText = '';
    perYear = null; lastCap = ''; drawRuler();
  }
  async function tell(q) {   // what the search found: said, written, and the sky taken there
    hush(); talking = 2; const my = voiceRun, perYear = new Map(); let n = 0;
    sky.found(i => { n++; const y = D.year[i]; perYear.set(y, (perYear.get(y) || 0) + 1); });
    log('found ' + n);
    if (!n) { syncSearch(`no story in ${sky.min()} or more newspapers has “${q}”`); await say('g:nothing'); if (my === voiceRun) talking = false; return; }
    let best = 0, top = 0; for (const [y, c] of [...perYear].sort((a, b) => a[0] - b[0])) if (c > top) { top = c; best = y; }
    syncSearch(`${count(n)} with “${q}” in all years, the most in ${best} (${count(top)})`);
    sky.goYear(best); const ys = sky.years(); yearsKey = ys ? ys.join('-') : 'all';   // the sky goes there, and this voice says so itself
    measure(); syncPanel(); asked = -1; syncAsk();
    if (!await say('g:' + countKey(n)) || my !== voiceRun || !await say('g:mostyear') || my !== voiceRun || !await say('a:year:' + best) || my !== voiceRun) return;
    if (!heard.search) { heard.search = 1; if (!await say('g:only') || my !== voiceRun) return; }
    talking = false; clearInterval(glideTimer); home();   // the lens goes to the town that has the most of them (in a ring, to its first part), and its name is said
  }
  async function search(q) {
    q = (q || '').trim(); const was = sky.query(), run = ++searchRun;
    if (!q && !was) return;
    stopPlay(); hush(); talking = 2; const my = voiceRun; clearInterval(glideTimer);
    if (!q) { await sky.search(''); syncSearch(''); measure(); syncPanel(); log('search cleared'); if (my === voiceRun) { await say('g:cleared'); if (my === voiceRun) talking = false; } return; }
    foundText = 'searching…'; lastCap = ''; log('search ' + q);
    const told = say('g:searching');   // said while the search text loads (some megabytes, the first time)
    await sky.search(q); await Promise.race([told, wait(2.5, my)]);   // a voice that is slow to finish does not hold the result back
    if (run !== searchRun || my !== voiceRun) { syncSearch(); return; }
    if (!sky.searching()) { syncSearch('the search could not be loaded'); await say('g:searchfail'); if (my === voiceRun) talking = false; return; }
    return tell(q);
  }

  // ---- Time by ear: a ruler of the forty-one years under the sky (the owner, 4 December 2026: "shall we allow them to
  // slide through the time line? what they suppose to get, feel, or hear?"). The hand's place along it is a year. While a
  // finger slides, the stars of the year under it sound, all of them, as many notes as the lens would give them: a thick
  // year is a shower, a thin one a few drops, and 1784 to 1786 hardly sound (few of their newspapers survive): the shape
  // of the archive through time, which the eye has from the timeline. A soft stroke of the bell marks each New Year
  // passed, and the voice names the year where the finger rests. Let go, and the sky looks back from that year. With a
  // search on, only the stars with the word sound: the word's years are heard. A screen reader meets the ruler as a
  // slider and moves it a year at a time; then the voice stays silent, for the screen reader says the value itself.
  const Y0 = 1770, Y1 = 1810, ruler = $('ear-ruler');
  function years() {   // the stars that would sound, by the year of their first printing (kept until the view or the search changes)
    if (!perYear) { perYear = new Map(); sky.every(i => { const y = D.year[i]; let a = perYear.get(y); if (!a) perYear.set(y, a = []); a.push(i); }); }
    return perYear;
  }
  function drawRuler() {   // for the eye: a bar for each year's stars, the years in view lighter, a line at the year the sky looks back from
    const cv = ruler.firstElementChild, w = ruler.clientWidth, h = ruler.clientHeight, dpr = window.devicePixelRatio || 1; if (!on || !cv || !w || !h) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext('2d'), Y = years(), step = w / (Y1 - Y0 + 1), ys = sky.years() || [Y0, Y1], at = scrub ? scrub.y : ys[1], from = scrub ? Math.max(Y0, at - (ys[1] - ys[0])) : ys[0];
    let most = 1; for (const a of Y.values()) most = Math.max(most, a.length);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(207,233,255,.13)'; g.fillRect((from - Y0) * step, 0, (at - from + 1) * step, h);
    g.fillStyle = 'rgba(237,242,255,.42)';
    for (let y = Y0; y <= Y1; y++) { const c = (Y.get(y) || []).length; if (c) { const bh = Math.max(1.5, Math.sqrt(c / most) * (h - 15)); g.fillRect((y - Y0 + .18) * step, h - 1 - bh, step * .64, bh); } }
    g.fillStyle = '#cfe9ff'; g.fillRect((at - Y0 + .5) * step - 1, 0, 2, h);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    g.font = `${Math.round(rem * .6875)}px ${getComputedStyle(ruler).fontFamily}`; g.fillStyle = '#a2afc8'; g.textBaseline = 'top';
    for (let y = Y0; y <= Y1; y += 10) { g.textAlign = y === Y0 ? 'left' : y === Y1 ? 'right' : 'center'; g.fillText(String(y), y === Y0 ? 3 : y === Y1 ? w - 3 : (y - Y0 + .5) * step, 2); }
  }
  function syncRuler() {
    const ys = sky.years() || [Y0, Y1], y = scrub ? scrub.y : ys[1], from = scrub ? Math.max(Y0, y - (ys[1] - ys[0])) : ys[0];
    ruler.setAttribute('aria-valuenow', String(y)); ruler.setAttribute('aria-valuetext', from === y ? String(y) : `${from} to ${y}`);
    $('ear-years').textContent = scrub ? String(y) : sky.yearsText(); drawRuler();
  }
  function softBell(t) {   // New Year, passed under a finger: the bell's upper partials, short and soft
    for (const [r, a, fade] of BELL.parts) {
      if (r < 2) continue;
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = BELL.f * r;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(BELL.level * a * .3, t + .004); g.gain.setTargetAtTime(0, t + .004, .05); o.connect(g).connect(out); o.start(t); o.stop(t + .8);
      o.onended = () => { o.disconnect(); g.disconnect(); };
    }
    log('year bell');
  }
  function yearSound() {   // the stars of the year under the finger: as many notes as the lens would give them; its name once the finger rests
    const list = years().get(scrub.y) || [], n = list.length, q = sky.query();
    if (n) {
      const k = rateOf(n) * rest(performance.now() - scrub.at) * TICK / 1000; let whole = Math.floor(k); if (Math.random() < k - whole) whole++;   // a year the finger rests on falls silent as the lens's stars do
      for (let j = 0; j < whole; j++) { const i = list[Math.floor(Math.random() * n)], t = towns[townOf[i]]; if (t) note(t, !!D.kind[i], loud(D.papers[i]), ctx.currentTime + .02 + Math.random() * TICK / 1000); }
    }
    if (scrub.spoken && !scrub.named && !speaking && performance.now() - scrub.at > 380) { scrub.named = true; say('a:year:' + scrub.y); }
    const text = scrub.y + '|' + n + '|' + q; if (text === lastCap) return; lastCap = text;
    where.replaceChildren(Object.assign(document.createElement('b'), {textContent: String(scrub.y)}), ' ',
      Object.assign(document.createElement('span'), {textContent: `${count(n)} ${n === 1 ? 'story' : 'stories'}${q ? ` with “${q}”` : ''} first printed in this year, in this archive`}));
  }
  function scrubTo(y, spoken) {   // the finger is on this year. spoken: the voice names it where the finger rests
    if (phase !== 'sky' || !bank) return;
    y = Math.max(Y0, Math.min(Y1, y));
    if (!scrub) {
      stopPlay(); hush(); clearInterval(glideTimer); scrub = {y: 0, at: 0, named: false, spoken};
      if (spoken && !heard.ruler) { heard.ruler = 1; say('g:ruler').then(whole => { if (!whole) heard.ruler = 0; }); }   // the first touch: what the ruler is, said over the year's stars (said again if it was cut short)
    }
    if (scrub.y === y) return;
    if (scrub.y) softBell(ctx.currentTime + .01);
    if (speaking && scrub.named) hush();   // a year's name gives way to the next year; the ruler's own sentence is left to finish
    scrub.y = y; scrub.at = performance.now(); scrub.named = false; log('year ' + y); syncRuler();
  }
  function scrubEnd(quiet) {   // the finger is lifted: the sky looks back from that year (quiet: the years are not said)
    if (!scrub) return;
    const y = scrub.y; scrub = null; hush(); quietYears = !!quiet; lastCap = ''; sky.goYear(y); syncRuler(); log('year set ' + y);
  }
  const yearAt = e => { const r = ruler.getBoundingClientRect(); return Y0 + Math.min(Y1 - Y0, Math.floor(Math.max(0, Math.min(.9999, (e.clientX - r.left) / r.width)) * (Y1 - Y0 + 1))); };
  ruler.addEventListener('pointerdown', e => { if (phase !== 'sky' || !bank) return; e.preventDefault(); clearTimeout(keyTimer); try { ruler.setPointerCapture(e.pointerId); } catch (x) {} scrubTo(yearAt(e), true); });
  ruler.addEventListener('pointermove', e => { if (scrub && scrub.spoken) scrubTo(yearAt(e), true); });
  for (const k of ['pointerup', 'pointercancel']) ruler.addEventListener(k, () => { if (scrub && scrub.spoken) scrubEnd(false); });
  // The keyboard, and a screen reader's own gesture for a slider: a year at a time (Page Up and Page Down five, Home and
  // End the first and the last). The year's stars sound for a moment and the sky follows; the voice does not speak.
  ruler.addEventListener('keydown', e => {
    if (phase !== 'sky' || !bank || e.altKey || e.ctrlKey || e.metaKey) return;
    const now = scrub ? scrub.y : (sky.years() || [Y0, Y1])[1];
    const y = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? now + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? now - 1 : e.key === 'PageUp' ? now + 5 : e.key === 'PageDown' ? now - 5 : e.key === 'Home' ? Y0 : e.key === 'End' ? Y1 : null;
    if (y === null) return;
    e.preventDefault(); e.stopPropagation(); scrubTo(y, false); clearTimeout(keyTimer); keyTimer = setTimeout(() => scrubEnd(true), 700);
  });
  addEventListener('resize', () => { if (on) drawRuler(); });

  // ---- The guide: it says a rule, then lets it be heard; each step waits for the visitor
  const lensTo = xy => glide(xy, 500);
  async function singles(t, n, apart, my) {
    lensTo(t.xy);
    for (let k = 0; k < n; k++) { if (my !== voiceRun) return false; note(t, true, .2, ctx.currentTime + .03); log('note ' + t.name); if (!await wait(apart, my)) return false; }
    return wait(.25, my);
  }
  async function burst(t, seconds, my) {   // a town's stars for a few seconds: as many notes as the lens would give there
    lensTo(t.xy); const n = Math.round(rateOf(t.n) * .786 * seconds), t0 = ctx.currentTime + .05; log('burst ' + t.name + ' ' + n);
    for (let k = 0; k < n; k++) { let x; do { x = Math.random() * 2 - 1; } while (Math.random() > Math.sqrt(1 - x * x)); note(t, Math.random() < t.reviewed / t.n, .07 + .06 * Math.random(), t0 + (x + 1) / 2 * seconds); }
    return wait(seconds + .6, my);
  }
  function emptySpot() {   // out at sea, south-east of the towns
    const T = stats.towns; if (!T.length) return [0, 0]; let x = Math.max(...T.map(t => t.xy[0])), y = Math.min(...T.map(t => t.xy[1]));
    for (let k = 0; k < 6 && sky.hits(x, y, RP, false); k++) x += .08;
    return [Math.min(1, x), y];
  }
  async function around(my) {   // once around the ring of topics: each kind of news says its name and lets its stars be heard
    streaming = true; part = ''; pending = '';
    for (const a of famMids()) { lensTo(ringPoint(a)); if (!await wait(3, my)) { if (phase === 'tour') streaming = false; return false; } }
    streaming = false; return true;
  }
  async function oneYear(my) { streaming = true; part = ''; pending = ''; const whole = await play(1); if (phase === 'tour') streaming = false; return whole; }   // whole: the year went around and was not stopped
  let steps = null, at = 0, prompted = false, starting = false, stepRun = 0;
  // Seven steps, each of one sentence or more: a sentence, then what it says, heard. Until 8 December 2026 every
  // sentence was a step of its own, ten of them: the owner's recording of that day took four minutes and five seconds
  // for the ten, and every press costs a visitor with a screen reader some six seconds ("Press Next.", the press, the
  // screen reader saying the button again, the guide's wait). The sentences are the ones that were recorded (tour1 to
  // tour10): where a note says its town (high in the north, low in the south, the towns from north to south) is one
  // step now, and how many notes there are (more stories, more notes; the empty sky) another.
  function tourSteps() {
    const T = stats.towns, most = T.reduce((a, b) => b.n > a.n ? b : a), least = T.reduce((a, b) => b.n < a.n ? b : a), asks = T.find(t => t.name === sky.ask) || most;
    keepAsked();   // the star the fourth step asks for, in the guide's own view: its recording is fetched now
    return [
      {layout: 'place', parts: [{line: 'tour1', then: my => singles(most, 3, .7, my)}]},
      {layout: 'place', parts: [
        {line: 'tour2', then: async my => await singles(T[0], 4, .4, my) && say('a:town:' + T[0].name)},
        {line: 'tour3', then: async my => await singles(T[T.length - 1], 4, .4, my) && say('a:town:' + T[T.length - 1].name)},
        {line: 'tour4', then: async my => { for (const t of T) { lensTo(t.xy); note(t, true, .22, ctx.currentTime + .03); log('note ' + t.name); if (!await wait(.45, my) || !await say('a:town:' + t.name) || !await wait(.4, my)) return false; } return true; }}]},
      {layout: 'place', parts: [
        {line: 'tour5', then: async my => { for (const t of [least, most]) if (!await say('a:town:' + t.name) || !await burst(t, 2.7, my)) return false; return true; }},
        {line: 'tour6', then: my => { lensTo(emptySpot()); return wait(2.6, my); }}]},
      {layout: 'place', parts: [{line: 'tour7', then: async my => { clearInterval(glideTimer); moveTo(asks.xy[0], asks.xy[1]); return ask(9); }}]},
      {layout: 'topic', parts: [{line: 'tour8', then: around}]},
      {layout: 'orbit', parts: [{line: 'tour9', then: oneYear}]},
      {layout: 'place', parts: [{line: 'tour10', then: async () => true}]},
    ];
  }
  async function go(k) {
    hush(); stopPlay(); clearInterval(glideTimer); streaming = false; coming(true);   // the step's sentence is on its way (the stars may have to change places first)
    const first = !steps; if (first) { sky.setView(); measure(); steps = tourSteps(); syncSearch(''); }
    at = Math.max(0, Math.min(steps.length - 1, k)); const my = voiceRun, s = steps[at], run = ++stepRun;
    $('ear-line').textContent = textOf(s.parts[0].line); $('ear-count').textContent = `Step ${at + 1} of ${steps.length}`; $('ear-back').disabled = at === 0;
    if (first) steady();   // measured with the step's number written: the row it stands in decides how wide the sentence's column is (measured before it, the strip grew by a line at the last step in a window 1,024 px wide)
    log('step ' + (at + 1));
    if (sky.layout() !== s.layout) { sky.setLayout(s.layout); if (!await wait(reduced ? .1 : 1.5, my)) return; }   // the stars go to their places first
    lens.show = true; sky.redraw();
    if (s.layout !== 'place') heard[s.layout] = 1;
    // A step heard to its end says whose turn it is (the owner, 6 December 2026: "the guide does not tell you to hit
    // next once it finishes one step"). The main button is the one the visitor pressed, so a screen reader's cursor is
    // still on it. Said in full once, then in two words.
    // "Heard to its end" is asked of the step, not of the voice: a step's own sounds may take the voice (the star that is
    // asked for, the year that plays).
    // A step's sentences follow each other after a breath, and the strip writes the one that is being said.
    let whole = true;
    for (const [j, p] of s.parts.entries()) {
      const mine = voiceRun;
      if (j) { if (!await wait(.45, mine) || run !== stepRun || phase !== 'tour') { whole = false; break; } $('ear-line').textContent = textOf(p.line); log('say on'); }
      if (!(await say('g:' + p.line) && mine === voiceRun && await p.then(mine)) || run !== stepRun || phase !== 'tour') { whole = false; break; }
    }
    if (whole && await wait(.6, voiceRun) && run === stepRun && phase === 'tour') { const full = !prompted; prompted = true; log('prompt'); await say(full ? 'g:next' : 'g:next0'); }
  }
  // Nothing under a hand moves. The main button is the first thing in the strip, so nothing above it can push it: it
  // stands in one place from the opening to the open sky. From the guide's first step on, the guide's sentence keeps
  // the height of its longest one, and the strip over the sky keeps the height of its taller state (a step of the
  // guide; the lens's line and buttons), so that the sky under it stays where it is and a visitor who cannot see
  // presses where the button was. (The opening card is taller than both and gives its room back when the guide starts:
  // no hand is on the sky yet.)
  function steady() {
    const el = $('ear-line'), was = el.textContent; el.style.minHeight = ''; panel.style.minHeight = '';
    if (!on || phase === 'start') return;
    const tour = $('ear-tour'), lens$ = $('ear-sky'), a = tour.hidden, b = lens$.hidden;
    tour.hidden = false; lens$.hidden = true;   // a step of the guide, measured while it is laid out: its longest sentence first
    let h = 0; for (let k = 1; sky.lines['tour' + k]; k++) { el.textContent = textOf('tour' + k); h = Math.max(h, el.offsetHeight); }
    el.textContent = was; if (h) el.style.minHeight = h + 'px';
    let H = panel.offsetHeight;
    tour.hidden = true; lens$.hidden = false; H = Math.max(H, panel.offsetHeight);   // the lens's line and buttons
    tour.hidden = a; lens$.hidden = b; if (H) panel.style.minHeight = H + 'px';
  }
  addEventListener('resize', () => { if (on) steady(); });
  // The site's header while the guide is on (the owner, 8 December 2026: "the menu is missing in that mode now, user
  // can only work on the sky but nothing else", and then: "we do not need to have the menu in the tour. but after the
  // tour you need to think how blind ppl navigate"). It stands where it stands on every page. Through the opening and
  // the guide's steps it is switched off, dimmed and taken from the screen reader (which then meets the guide's main
  // button first, as it must: work/telescope.html); when the sky is the visitor's it comes on, and nothing has moved.
  const offHead = off => { if (!head) return; head.toggleAttribute('inert', off); if (off) head.setAttribute('aria-hidden', 'true'); else head.removeAttribute('aria-hidden'); };
  // One button leads, from the opening to the open sky. It is the first thing in the strip and it stays: its words say
  // what a press will do next. The other buttons come and go under it. It has a name and nothing else: no description
  // (a screen reader said the opening's words again after every press), and its arrow is for the eye only.
  const MAIN = {start: 'Start the guide', tour: 'Next', sky: 'What is brightest here?'};
  let mainIs = 'start';   // the name the main button wears
  const show = name => {
    for (const k of ['start', 'tour', 'sky']) $('ear-' + k).hidden = k !== name;
    if (mainIs !== name) {   // a screen reader says the new name first
      mainIs = name; main.textContent = MAIN[name];
      if (name === 'tour') { const arrow = document.createElement('span'); arrow.setAttribute('aria-hidden', 'true'); arrow.textContent = ' ›'; main.append(arrow); }
      hold(LEAD != null ? LEAD + 400 : reader ? sayTime(MAIN[name]) : lastLead + 400);
    }
    tools.toggleAttribute('inert', name !== 'sky'); offHead(name !== 'sky'); steady();   // the tools wait, switched off where they stand, until the sky is the visitor's; and so does the site's header
  };
  function syncPanel() {
    setText($('ear-prev'), ring() ? 'Back around' : 'North'); setText($('ear-on'), ring() ? 'On around' : 'South');
    $('ear-play').disabled = sky.layout() !== 'orbit'; syncAsk(); syncSearch(); syncRuler();
  }
  async function begin(tour) {   // from the main button of the opening card, "Go straight to the sky", or "The guide again"
    if (starting) return; starting = true;
    const note = $('ear-wait'), slow = setTimeout(() => { note.textContent = 'Getting the sounds ready…'; }, 1200);   // said only when it takes long: a screen reader reads the line out, and the guide's first words are waiting
    const getting = sound(); coming(true);   // sound may begin from here: the guide knocks while its sounds and recordings come
    const ok = await getting && (await Promise.race([keep(), new Promise(res => setTimeout(res, 12000))]), true); starting = false; clearTimeout(slow);   // its recordings too, unless they take very long (then each is fetched when it is said)
    if (!on) { coming(false); return; }
    if (!ok) { coming(false); note.textContent = 'This browser could not start the sounds.'; return; }
    note.textContent = ''; air(true);
    if (tour) { phase = 'tour'; show('tour'); syncAsk(); steps = null; if (pressedOn !== main && !panel.contains(document.activeElement)) main.focus({preventScroll: true}); go(0); }
    else toSky(false);
  }
  function toSky(taught) {   // the lens is the visitor's
    hush(); stopPlay(); clearInterval(glideTimer); phase = 'sky'; show('sky'); streaming = true; lens.show = true; lens.moved = performance.now(); asked = -1;
    if (taught) heard.place = 1;
    if (!ring() && !partAt()) home(); else settle();
    syncPanel(); if (pressedOn !== main && !panel.contains(document.activeElement)) main.focus({preventScroll: true}); sky.redraw(); log('sky');   // the focus stays on the main button: the lens's keys answer from there (below), and a screen reader is not sent to the sky to read its keys out
    if (sky.query() && sky.searching()) tell(sky.query()); else if (!heard[sky.layout()]) explain(true);   // a search asked for in the address is told first
  }
  // The arrangement was chosen on the Telescope (again: the one it was in already): the lens starts in its first part,
  // and the arrangement says what it is, the first time and whenever it is asked again.
  function arranged(again) {
    if (!on) return; stopPlay(); clearInterval(glideTimer); measure(); asked = -1;
    if (!again) home(); else settle();
    syncPanel(); if (phase !== 'sky') return;
    explain(again || !heard[sky.layout()]);
  }
  let viewTimer = 0, yearsKey = '';
  function viewChanged() {   // the Telescope shows other years or other stories
    if (!on) return; clearTimeout(viewTimer);
    viewTimer = setTimeout(() => {
      if (!on) return; perYear = null; const was = stats.n; measure(); syncPanel(); sky.aim();
      const ys = sky.years(), key = ys ? ys.join('-') : 'all', changed = key !== yearsKey, quiet = quietYears; yearsKey = key; quietYears = false;
      if ((changed || stats.n !== was) && phase === 'sky') lens.moved = performance.now();   // other stars stand under the lens: they are heard
      if (changed && phase === 'sky') { stopPlay(); if (!quiet) sayYears(ys); }   // quiet: the ruler was moved as a slider, and a screen reader says its value
    }, 600);
  }
  function start() {   // the Telescope has set the page for the guide: its opening card, which waits for a press (sound may begin only there)
    if (on) return; on = true; phase = 'start'; heard = {}; steps = null; asked = -1; lastCap = ''; prompted = false; panel.hidden = false; tools.hidden = false; show('start');
    measure(); const ys = sky.years(); yearsKey = ys ? ys.join('-') : 'all'; home(); lens.show = false; syncPanel(); sky.aim(); sky.redraw();
    main.removeAttribute('aria-disabled'); $('ear-wait').textContent = ''; main.focus({preventScroll: true}); log('start');   // the sky has come: the main button answers
    keep(); keepAsked();   // the guide's recordings are fetched from now, before anything is pressed
  }
  function leave() {
    if (!on) return; hush(); stopPlay(); clearInterval(glideTimer); clearTimeout(viewTimer); streaming = false; if (ctx) air(false);
    on = false; phase = ''; lens.show = false; panel.hidden = true; tools.hidden = true; panel.style.minHeight = ''; offHead(false); log('leave'); sky.left();
  }
  for (const el of [panel, tools]) el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pressed(e, b); }, true);   // before the button's own answer: the guide's next words wait
  main.addEventListener('click', () => {
    if (main.getAttribute('aria-disabled') === 'true') return;   // the sky has not come yet
    if (phase === 'start') begin(true);
    else if (phase === 'tour') { if (!steps) return; if (at === steps.length - 1) toSky(true); else go(at + 1); }
    else if (phase === 'sky') ask();
  });
  $('ear-free').addEventListener('click', () => begin(false));
  $('ear-back').addEventListener('click', () => go(at - 1)); $('ear-again').addEventListener('click', () => go(at));
  $('ear-end').addEventListener('click', () => toSky(at >= 2));   // from the third step on, the visitor has heard what a note's place is
  $('ear-prev').addEventListener('click', () => hop(-1)); $('ear-on').addEventListener('click', () => hop(1));
  $('ear-play').addEventListener('click', () => play());
  $('ear-hush').addEventListener('click', () => { stopPlay(); hush(); });
  $('ear-open').addEventListener('click', () => { if (asked >= 0) { stopPlay(); hush(); sky.open(asked); } });
  $('ear-days').addEventListener('click', () => hearDays());
  $('ear-search').addEventListener('submit', e => { e.preventDefault(); search($('ear-q').value); });
  $('ear-clear').addEventListener('click', () => search(''));
  $('ear-guide').addEventListener('click', () => begin(true));
  for (const id of ['ear-quit', 'ear-quit0']) $(id).addEventListener('click', leave);
  // The guide's keys: → and ← lead through its steps (as the tour's do); Esc leaves the guide, unless a story is open
  // (Esc closes the story first: this listener runs before the page's own).
  document.addEventListener('keydown', e => {
    if (!on || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input, textarea, select')) return;
    if (e.key === 'Escape') { if (!sky.busy()) { e.preventDefault(); leave(); } return; }
    if (phase === 'sky') {   // the lens's keys answer wherever the focus stands (it stays on the main button), except on the ruler and on the sky itself, which hear them first
      if (e.key !== ' ' && e.key !== 'Enter' && !e.target.closest('[role=slider], #view') && api.key(e)) e.preventDefault();
      return;
    }
    if (phase !== 'tour' || !steps) return;
    if (e.key === 'ArrowRight') main.click(); else if (e.key === 'ArrowLeft') { if (at > 0) go(at - 1); } else return;
    e.preventDefault();
  }, true);
  const api = window.Ear.guide = {
    get on() { return on; }, get phase() { return phase; }, lens, start, leave, arranged, viewChanged,
    pointer(x, y) { if (phase !== 'sky') return; stopPlay(); clearInterval(glideTimer); moveTo(x, y); },   // a finger or the mouse, on the "now" frame
    // The keys: the arrows take the lens to the next part (a town to the north or the south; the next kind of news or
    // month around the ring), Space asks, Page Up and Page Down travel a year. Until 8 December 2026 the arrows moved
    // the lens a small way; a finger or the mouse still does. From part to part is what a screen reader's own gesture
    // for a slider needs (the sky is one to it while the guide is on: work/telescope.html): on a phone a swipe up or
    // down on a slider reaches the page as one press of an arrow key (WebKit, AccessibilityNodeObject.cpp,
    // postKeyboardKeysForValueChange: ArrowUp and ArrowDown for an upright slider, ArrowRight and ArrowLeft for a level
    // one), and one press must arrive somewhere.
    key(e) {
      if (phase !== 'sky') return false;
      const d = {ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1}[e.key];
      if (d) { step(d); return true; }
      if (e.key === ' ' || e.key === 'Enter') { ask(); return true; }
      if (e.key === 'd' || e.key === 'D') { hearDays(); return true; }
      if (e.key === '/') { $('ear-q').focus({preventScroll: true}); return true; }
      if (e.key === 'PageUp') { sky.travel(-1); return true; }
      if (e.key === 'PageDown') { sky.travel(1); return true; }
      return false;
    },
    turn() { if (phase === 'sky') sky.setLayout({place: 'topic', topic: 'orbit', orbit: 'place'}[sky.layout()]); },   // a tap with two fingers: the next arrangement
    // A screen reader's own ways on the sky. adjust: its gesture for a slider, where the browser changed the slider's
    // value itself instead of sending a key (more: up the map, or on around the ring). press: it pressed the sky for
    // its visitor (a double tap), which asks for the brightest star; it may say the sky's name first, so the answer waits.
    adjust(more) { if (phase === 'sky') step(ring() ? (more ? 1 : -1) : (more ? -1 : 1)); },
    press(name) { if (phase !== 'sky') return; pressedOn = null; reader = true; lastLead = LEAD != null ? LEAD : sayTime(name); hold(lastLead); ask(); },
    // for the silent checks
    log: LOG, get part() { return part; }, get step() { return at + 1; }, get stats() { return stats; }, moveTo, ask, hop, play, go, hearDays, search, scrubTo, scrubEnd,
    get quiet() { return Math.max(0, Math.round(quietUntil - performance.now())); },
  };
  return api;
}
window.Ear = {mount, days, STEPS, D3, LAT0, LAT1};
})();
