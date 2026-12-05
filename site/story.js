// The story view (1 December 2026): one look for one story, wherever it is named. A star of the Telescope opens it
// beside the sky, and a row of a thread opens it in place; a link (telescope.html?story=...) opens it too.
// From the top it says: which tier the story belongs to and what it is · where and when it was printed · its words
// beside the scan, one printing at a time · every printing as a table. The words are the newspapers' own; the site
// adds a title, counted facts and what the scan check found.
//
// The picture of where and when is the one Listen draws for its music: a row is a newspaper, north to south; across
// is time; a small dot is a surviving issue of that newspaper; a large dot is a printing of this story. No line joins
// one newspaper to another: the archive shows who printed and when, not who copied whom.
//
// Data: reviewed/YEAR.json for a reviewed story (each printing with the scan check's grade), years/YEAR.json for a
// matched one (matched by algorithm, not reviewed). One file is fetched when a story of that year is first opened.
// Styles: site.css (.sv). Two sounds, neither made here: a page that can read a printing aloud passes its own control
// (listen); and where the page has loaded work/ear.js, Day by day is heard as well as seen, when the visitor presses it
// (Ear.days: a tick for a day, a note for a printing at its newspaper's town).
(() => {
  if (window.Story) return;
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const day = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
  const isoOf = d => new Date(d * 864e5).toISOString().slice(0, 10);
  const fmt = (s, year) => `${+s.slice(8, 10)} ${MONTHS[+s.slice(5, 7) - 1]}${year ? ' ' + s.slice(0, 4) : ''}`;
  const short = s => `${+s.slice(8, 10)} ${MONTHS[+s.slice(5, 7) - 1].slice(0, 3)}`;
  const span = (a, b) => a === b ? fmt(a, 1) : a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8, 10)}–${fmt(b, 1)}` : a.slice(0, 4) === b.slice(0, 4) ? `${fmt(a)} – ${fmt(b, 1)}` : `${fmt(a, 1)} – ${fmt(b, 1)}`;
  const town = place => (place || '').split(',')[0].trim();
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const h = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const k in attrs || {}) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
    return e;
  };
  const html = (tag, cls, markup) => { const e = document.createElement(tag); e.className = cls; e.innerHTML = markup; return e; };   // for the build's own sentences
  const S = (tag, attrs, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };
  // What the scan check found of one printing's transcription, in the words of the errata on Findings.
  const CHECK = {faithful: ['matches the scan', 'The transcription matches the scan.'],
                 minor_errors: ['small misreadings', 'The transcription has small misreadings; the scan is right.'],
                 major_problem: ['changes the text', 'The transcription changes the text here: read the scan.']};
  const SAME = /^Same item as the other printings\.?$/;     // a note that says nothing of this page
  const PLAY = '▶ Day by day';   // the picture's own button: the days pass, and each printing appears on its day ("Play" until 2 December 2026, which was taken for the reading aloud)
  const speaker = () => { const v = S('svg', {class: 'sv-ico', viewBox: '0 0 20 20', 'aria-hidden': 'true', focusable: 'false'});
    v.append(S('path', {d: 'M3 7.6h3.1l4.1-3.3v11.4l-4.1-3.3H3z', fill: 'currentColor'}), S('path', {d: 'M12.8 7.3a3.9 3.9 0 0 1 0 5.4M15 5.2a7 7 0 0 1 0 9.6', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round'})); return v; };

  // One story's days pass at a time on a page, and none while the page is hidden (its sound rests then: work/radio.js).
  let passing = null;
  document.addEventListener('visibilitychange', () => { if (document.hidden && passing) passing(); });

  // ---- The data ----------------------------------------------------------------------------------------------
  const files = new Map();
  const file = url => { if (!files.has(url)) files.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); }).catch(e => { files.delete(url); throw e; })); return files.get(url); };
  function shape(s, Y) {
    const papers = new Map(Y.newspapers.map(p => [p.lccn, p])), issues = new Map();
    for (const c of Y.coverage) { const l = c.newspaper_id.replace('paper:', ''); if (!issues.has(l)) issues.set(l, new Set()); issues.get(l).add(day(c.publication_date)); }
    s.printings.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.page - b.page);
    const firstBy = new Map(); s.printings.forEach(p => { if (!firstBy.has(p.lccn)) firstBy.set(p.lccn, p.date); });
    s.paper = l => papers.get(l) || {lccn: l, name: l, place: '', lat: 0};
    s.papers = [...firstBy.keys()].map(s.paper).sort((a, b) => b.lat - a.lat || (firstBy.get(a.lccn) < firstBy.get(b.lccn) ? -1 : 1));   // north to south
    s.first = s.printings[0].date; s.last = s.printings[s.printings.length - 1].date; s.days = day(s.last) - day(s.first) + 1;
    s.issues = l => issues.get(l) || new Set();
    const a = day(s.first), b = day(s.last);   // the newspapers with a surviving issue from those days and no printing of it
    s.others = [...papers.values()].filter(p => !firstBy.has(p.lccn)).map(p => ({p, n: [...(issues.get(p.lccn) || [])].filter(d => d >= a && d <= b).length})).filter(x => x.n).sort((x, y) => y.p.lat - x.p.lat);
    return s;
  }
  // id: 'group:...' (a reviewed story; opts.year is its reviewed year) or 'R1776-0034' (a matched one, kept by its first year).
  async function load(id, opts = {}) {
    const stamps = opts.stamps || {};
    if (id.startsWith('group:')) {
      const Y = await file(`reviewed/${opts.year}.json${stamps.reviewed ? '?v=' + stamps.reviewed : ''}`), g = Y.groups.find(x => x.id === id);
      if (!g) throw new Error('no reviewed story ' + id);
      const obs = new Map(Y.observations.map(o => [o.id, o])), ids = new Set(g.members.map(m => m.id));
      return shape({id, tier: 'reviewed', title: g.label, year: Y.year, definition: g.definition || '', origin: g.origin || null,
        category: (Y.categories.find(c => c.id === g.category) || {}).label || '',
        printings: g.members.map(m => { const o = obs.get(m.id); return o && {oid: m.id, lid: o.legacy_id, date: o.date, lccn: o.node, page: o.page, excerpt: o.excerpt || '', scans: o.scans || [], pdf: o.source_url, note: SAME.test(o.note || '') ? '' : o.note || '',
          check: o.check || '', errors: o.errors || [], part: m.roles.some(r => r === 'document_excerpt' || r === 'condensed_report' || r === 'attributed_summary')}; }).filter(Boolean),
        // its texts: the sub-stories whose printings all belong to it
        texts: Y.groups.filter(c => c.child && c.id !== id && c.members.length && c.members.every(m => ids.has(m.id))).map(c => ({id: c.id, label: c.label, origin: c.origin || null, members: new Set(c.members.map(m => m.id))}))}, Y);
    }
    const m = /^(?:auto:)?(R(\d{4})-\d+)$/.exec(id); if (!m) throw new Error('unknown story ' + id);
    const Y = await file(`years/${m[2]}.json${stamps.years ? '?v=' + stamps.years : ''}`), g = Y.groups.find(x => x.id === 'auto:' + m[1]);
    if (!g) throw new Error('no matched story ' + id);
    const obs = new Map(Y.observations.map(o => [o.id, o]));
    return shape({id: m[1], tier: 'matched', title: g.label, year: Y.year, definition: '', origin: null, category: '', texts: [],
      // ids and scans keep the date the collection filed the issue under (fd), where that differs from the printed date
      printings: g.members.map(k => { const o = obs.get(k); return o && {oid: k, date: o.date, lccn: o.node, page: o.page, excerpt: o.excerpt || '', scans: [], pdf: `${Y.scan_base}${o.node}/${o.fd || o.date}_${o.ed}_${o.page}.pdf?download=true`, note: '', check: '', errors: [], part: false}; }).filter(Boolean)}, Y);
  }

  // How a story's days are played, for the eye and for the ear (work/ear.js, days): where its time begins and ends (some
  // air on each side, and the day its text is dated where a thread gives it), and how long the days take (longer for
  // more printings). plan() is what the sound is given: the story's printings, or those of them that are lit.
  function frame(s) {
    const origins = [s.origin, ...s.texts.map(t => t.origin)].filter(o => o && day(o.date) <= day(s.first) && day(s.first) - day(o.date) < 400);
    const pad = Math.max(2, Math.round((s.days - 1) * 0.08));
    return {origins, from: Math.min(day(s.first), ...origins.map(o => day(o.date))) - pad, to: day(s.last) + pad, T: Math.min(12000, Math.max(6000, 4000 + 450 * s.printings.length))};
  }
  const plan = (s, printings) => { const f = frame(s); return {seconds: f.T / 1000, from: f.from, to: f.to, first: day(s.first), warm: s.tier === 'reviewed',
    printings: (printings || s.printings).map(p => { const paper = s.paper(p.lccn); return {day: day(p.date), lat: paper.lat || 0, lon: paper.lon || 0}; })}; };

  // ---- The view ----------------------------------------------------------------------------------------------
  // opts: text (the id of one of the story's texts, lit from the start and kept: a thread's row) · lit (the same, but the
  // reader may light another or all of them: a link to one text) · onText (id or '': the reader lit a text) · first (the legacy id of the
  // printing to show first: the one a thread's ledger quotes) · notes {legacy id: html} (the ledger's notes on single
  // printings) · says (html: a thread's sentence on what the text says) · thread {href, title} · sky (href) ·
  // listen {can(p): 'recorded' | 'voice' | '', on(p), toggle(p, paper), stop()} (a page's own reading aloud of the
  // printing shown) · onClose · foot (nodes for the foot) · prefer (a scan grade, such as 'major_problem': the earliest
  // printing with it is shown first) · lead (a sentence a screen reader is told with the first printing: the Telescope's
  // finding that is this story) · level (the heading level of the story's title where the page puts it: 2 beside the
  // sky, 4 in a thread's row; its parts are one level deeper)
  function render(el, s, opts = {}) {
    const rev = s.tier === 'reviewed', N = s.printings.length, P = s.papers.length;
    const state = {sel: 0, text: Math.max(-1, s.texts.findIndex(t => t.id === (opts.text || opts.lit))), timer: 0};
    const fixed = state.text >= 0 && !!opts.text;       // a thread's row shows one text; the story's others stay dimmed
    const lit = p => state.text < 0 || s.texts[state.text].members.has(p.oid);
    const originOf = () => { const o = state.text >= 0 ? s.texts[state.text].origin : s.origin; return o && day(o.date) <= day(s.first) && day(s.first) - day(o.date) < 400 ? o : null; };
    const {origins, from, to, T} = frame(s), level = opts.level || 3;
    el.replaceChildren(); el.classList.add('sv'); el.classList.toggle('sv-matched', !rev);

    // 1. Which tier, and what it is. Close has a corner of its own and stays there while the story is scrolled (the
    // owner, 2 December 2026: on a phone it was "hidden among many other buttons on top").
    const copy = h('button', {type: 'button', class: 'sv-btn', title: 'Copy a link that opens this story', onclick: () => {
      const url = new URL('telescope.html?story=' + encodeURIComponent(s.id), location.href).href;
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { copy.textContent = 'Copied'; setTimeout(() => copy.textContent = 'Copy link', 1600); }, () => prompt('Copy this link', url));
    }}, 'Copy link');
    const close = opts.onClose && h('div', {class: 'sv-closebar'}, h('button', {type: 'button', class: 'sv-close', 'aria-label': 'Close this story', title: 'Close (Esc)', onclick: opts.onClose}, '✕'));
    const head = h('div', {class: 'sv-head'},
      h('div', {class: 'sv-top'},
        h('p', {class: 'sv-tier'}, h('i', {class: 'sv-dot'}), h('a', {href: 'method.html#' + (rev ? 'reviewed' : 'matched'), title: 'How we know'}, h('b', {}, rev ? 'AI-reviewed' : 'Matched by algorithm')),
          rev ? '· every printing compared with its page scan' : '· not reviewed'),
        h('div', {class: 'sv-tools'}, copy)),
      h('h3', {class: 'sv-title', tabindex: '-1', 'aria-level': String(level)}, s.title.replace(/ …$/, '\u00a0…')),   // a cut title keeps its ellipsis with its last word
      h('p', {class: 'sv-facts'}, ...(rev
        ? [h('b', {}, `${P} newspapers`), ` printed it${N > P ? ` ${N} times` : ''} in `, h('b', {}, s.days === 1 ? 'one day' : `${s.days} days`), `, ${span(s.first, s.last)}.`]
        : ['The algorithm found this wording in ', h('b', {}, `${P} newspapers`), `${N > P ? ` (${N} passages)` : ''}, ${span(s.first, s.last)}.`])),
      opts.says && html('p', 'sv-says', opts.says));

    // 2. Where and when it was printed
    const RH = P > 10 ? 14 : P > 6 ? 17 : 20, AX = 22, H = P * RH + AX;
    // Day by day takes longer for more printings. Where the page can sound it (work/ear.js), a tick is a day, or a week
    // where the days pass too fast to count, and the button and the key under the picture say which.
    const snd = window.Ear && window.Ear.days || null, unit = snd && T / 1000 / Math.max(1, to - from) >= snd.DAY_MIN ? 'day' : 'week';
    const play = (!still.matches || snd) && h('button', {type: 'button', class: 'sv-btn sv-main', title: 'The days pass, and each printing appears on the day it was printed.' + (snd ? ` You also hear them: a tick is a ${unit}, and a note is a printing, high in the north and low in the south.` : ''),
      onclick: () => state.timer || state.wait ? stop() : start(true)}, PLAY);
    const dateOut = h('span', {class: 'sv-date'});
    const labs = h('div', {class: 'sv-labs', 'aria-hidden': 'true'}, s.papers.map(p => h('div', {class: 'sv-lab', style: `height:${RH / 16}rem`, title: `${p.name}, ${p.place}`}, h('b', {}, town(p.place)), h('span', {}, p.name))));
    const svg = S('svg', {class: 'sv-strip', role: 'group', 'aria-label': `Where and when it was printed: ${P} newspapers from north to south, ${span(s.first, s.last)}. The arrow keys go from one printing to the next. The table of every printing below says the same in words.`});
    const texts = (s.texts.length > 1 || state.text >= 0) && !fixed && h('div', {class: 'sv-texts', role: 'group', 'aria-label': 'The texts of this story'},
      [h('button', {type: 'button', class: 'sv-btn', 'aria-pressed': String(state.text < 0), onclick: e => setText(-1, e.currentTarget)}, `All ${N} printings`),
       ...s.texts.map((t, k) => h('button', {type: 'button', class: 'sv-btn', 'aria-pressed': String(state.text === k), title: t.label, onclick: e => setText(k, e.currentTarget)}, `${t.label.length > 44 ? t.label.slice(0, 42) + '…' : t.label} · ${t.members.size}`))]);
    const keyOrigin = h('span', {});
    const key = h('p', {class: 'sv-key'},
      h('span', {}, h('i', {}, '● '), rev ? 'printed it' : 'its wording matched here'),
      s.printings.some(p => p.part) && h('span', {}, h('i', {}, '○ '), 'part of it, or a summary'),
      h('span', {}, h('i', {class: 'q'}, '· '), 'a surviving issue'), keyOrigin, h('span', {}, 'north at the top'),
      snd && h('span', {}, h('i', {class: 'q'}, '♪ '), `Day by day: a tick is a ${unit}, a note is a printing, high in the north`));
    const travel = h('section', {class: 'sv-travel'}, h('div', {class: 'sv-bar'}, play, h('h4', {'aria-level': String(level + 1)}, 'Where and when it was printed'), dateOut), texts, h('div', {class: 'sv-grid'}, labs, svg), key);

    // 3. The words, beside the scan, one printing at a time; then every printing, and the newspapers without it
    const words = h('section', {class: 'sv-words'});
    // What a screen reader is told when the printing changes: which printing it is, not its whole passage (the passage is
    // there to be read, and Read aloud reads it: one voice at a time).
    const said = h('p', {class: 'sr-only', 'aria-live': 'polite'});
    const rowsOut = h('tbody');
    const all = h('details', {class: 'sv-fold'}, h('summary', {}, `All ${N} printings, as a table`),
      h('table', {}, h('thead', {}, h('tr', {}, ['Day', 'Newspaper', 'Town', 'Page', rev ? 'The scan check' : ''].map(t => h('th', {scope: 'col'}, t)))), rowsOut));
    const others = h('details', {class: 'sv-fold'},
      h('summary', {}, s.others.length ? `${rev ? 'No printing found in' : 'Not matched in'} ${s.others.length} other newspaper${s.others.length > 1 ? 's' : ''} with issues from these days` : `Every newspaper with a surviving issue from these days ${rev ? 'printed it' : 'is above'}`),
      s.others.length ? h('ul', {}, s.others.map(o => h('li', {}, `${o.p.name}, ${o.p.place}: ${o.n} issue${o.n > 1 ? 's' : ''}`))) : null);
    const foot = h('div', {class: 'sv-foot'},
      !opts.says && s.definition && h('span', {class: 'sv-wide'}, `What counts as this story: ${s.definition}`),
      opts.thread && h('a', {href: opts.thread.href, title: opts.thread.title || null}, 'Read the thread →'),
      opts.sky && h('a', {href: opts.sky}, 'See it in the sky →'),
      s.category && h('span', {}, `${s.year} · ${s.category}`),
      ...(opts.foot || []));
    el.classList.toggle('sv-closable', !!close); el.append(close || '', head, travel, said, words, all, others, foot.childNodes.length ? foot : '');

    // The strip is drawn in design pixels, one unit each, and shown at the page's scale (1 on a laptop, more on a large
    // screen: the root font size in sixteenths), so its rows keep step with the names beside them, which are set in rem.
    const u = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
    const W = Math.max(180, (svg.getBoundingClientRect().width || 360) / u);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = `${H / 16}rem`;
    const X = d => 9 + (d - from) / Math.max(1, to - from) * (W - 18), rowY = new Map(s.papers.map((p, r) => [p.lccn, r * RH + RH / 2]));
    const step = to - from <= 12 ? 2 : to - from <= 45 ? 7 : to - from <= 150 ? 14 : to - from <= 400 ? 30 : 91;
    for (let d = day(s.first), prev = ''; d <= to; d += step) {
      const t = isoOf(d); svg.append(S('line', {class: 'sv-t', x1: X(d), x2: X(d), y1: 0, y2: P * RH + 4}));
      svg.append(S('text', {class: 'sv-tl', x: X(d), y: H - 5, 'text-anchor': 'middle'}, short(t) + (prev && prev !== t.slice(0, 4) ? ' ' + t.slice(0, 4) : ''))); prev = t.slice(0, 4);
    }
    s.papers.forEach(p => { const y = rowY.get(p.lccn); svg.append(S('line', {class: 'sv-g', x1: 0, x2: W, y1: y, y2: y})); for (const d of s.issues(p.lccn)) if (d >= from && d <= to) svg.append(S('circle', {class: 'sv-i', cx: X(d), cy: y, r: 1.5})); });
    const mark = S('g', {}); svg.append(mark);       // the day the text is dated, where a thread's ledger gives it
    const ring = S('circle', {class: 'sv-sel', r: 8}), now = S('line', {class: 'sv-now', y1: 0, y2: P * RH + 4, visibility: 'hidden'}), seen = new Map(), dots = [];
    s.printings.forEach((p, k) => {
      const kk = p.lccn + p.date, n = seen.get(kk) || 0; seen.set(kk, n + 1);
      const paper = s.paper(p.lccn), c = S('circle', {class: 'sv-p' + (p.part ? ' part' : ''), cx: X(day(p.date)) + n * 7, cy: rowY.get(p.lccn), r: 4.4, tabindex: -1, role: 'button', 'aria-label': `${fmt(p.date, 1)}, ${paper.name}, ${town(paper.place)}${p.part ? ', part or summary' : ''}`});
      c.append(S('title', {}, `${fmt(p.date, 1)} · ${paper.name}, ${town(paper.place)}`));
      c.addEventListener('click', () => show(k, true));
      // The printings are one stop for Tab, at the printing shown (show, below); the arrow keys go from one to the next
      // among those that are lit, Home and End to the first and the last, and the words follow.
      c.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(k, true); return; }
        const lits = s.printings.map((q, j) => j).filter(j => lit(s.printings[j])), here = lits.indexOf(k);
        const go = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? lits[Math.min(lits.length - 1, here + 1)] : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? lits[Math.max(0, here - 1)]
          : e.key === 'Home' ? lits[0] : e.key === 'End' ? lits[lits.length - 1] : undefined;
        if (go === undefined) return;
        e.preventDefault(); if (go !== k) show(go); dots[go].focus({preventScroll: true});
      });
      c._d = day(p.date); dots.push(c);
    });
    svg.append(ring, ...dots, now);
    function mood() {       // the lit text, and the day it is dated
      dots.forEach((c, k) => c.classList.toggle('dim', !lit(s.printings[k])));
      const o = originOf(); mark.replaceChildren(); keyOrigin.replaceChildren();
      if (o) { const x = X(day(o.date)); mark.append(S('line', {class: 'sv-ol', x1: x, x2: x, y1: 0, y2: P * RH + 2}), S('path', {class: 'sv-o', d: `M${x} ${P * RH + 1}l4.5 4.5-4.5 4.5-4.5-4.5z`})); keyOrigin.append(h('i', {class: 'q'}, '◇ '), o.label); }
    }
    function setText(k, btn) { state.text = k; for (const b of texts.children) b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); mood(); if (!lit(s.printings[state.sel])) show(best()); if (opts.onText) opts.onText(k < 0 ? '' : s.texts[k].id); }
    // The printing shown first: the earliest whose transcription the scan check found faithful, else the earliest. A page
    // about another grade asks for it (opts.prefer: the Telescope's finding on misreadings opens on a misread printing).
    const best = () => {
      const q = opts.first ? s.printings.findIndex(p => p.lid === opts.first && lit(p)) : -1, w = q < 0 && opts.prefer ? s.printings.findIndex(p => lit(p) && p.check === opts.prefer) : -1;
      const k = q >= 0 ? q : w >= 0 ? w : s.printings.findIndex(p => lit(p) && p.check === 'faithful'); return k >= 0 ? k : s.printings.findIndex(lit);
    };

    // Read aloud stands at the printing shown, since it is that printing's words that are read (the owner, 2 December
    // 2026: "Hear", at the top beside Copy link, was hard to find and easy to take for Play). The page says whether it
    // can read this printing ('recorded': its own recording; 'voice': the browser's own voice) and does the reading.
    let readBtn = null, readP = null, readKind = '';
    const syncListen = () => {
      if (!opts.listen || !readP) return;
      if ((opts.listen.can(readP) || '') !== readKind) return show(state.sel);   // a recording or a voice has turned up since
      if (!readBtn) return;
      const on = opts.listen.on(readP); readBtn.lastChild.textContent = on ? 'Stop reading' : 'Read aloud'; readBtn.setAttribute('aria-pressed', String(on));
    };
    function show(k, byHand) {
      if (k < 0) return; state.sel = k;
      const p = s.printings[k], paper = s.paper(p.lccn), shown = s.printings.filter(lit), at = shown.indexOf(p);
      if (opts.listen && opts.listen.on() && !opts.listen.on(p)) opts.listen.stop();   // the reading of another printing ends when the reader moves on
      readP = p; readKind = opts.listen ? opts.listen.can(p) || '' : ''; readBtn = null;
      const near = d => { let j = k; do { j = (j + d + N) % N; } while (!lit(s.printings[j]) && j !== k); return j; };
      ring.setAttribute('cx', dots[k].getAttribute('cx')); ring.setAttribute('cy', dots[k].getAttribute('cy'));
      dots.forEach((c, j) => c.setAttribute('tabindex', j === k ? '0' : '-1'));
      const grade = CHECK[p.check], had = words.contains(document.activeElement) ? document.activeElement : null;
      const held = !had ? '' : had.classList.contains('sv-read') ? '.sv-read' : had.getAttribute('aria-label') ? '.sv-step[aria-label="' + had.getAttribute('aria-label') + '"]' : '';   // the button under the reader's hand: it is drawn again with the words
      words.replaceChildren(...[       // an empty part is left out: replaceChildren would write its null as a word
        h('div', {class: 'sv-which'},
          h('button', {type: 'button', class: 'sv-step', 'aria-label': 'The printing before', onclick: () => show(near(-1))}, '‹'),
          h('span', {class: 'sv-count'}, `${at + 1} of ${shown.length}`),
          h('button', {type: 'button', class: 'sv-step', 'aria-label': 'The next printing', onclick: () => show(near(1))}, '›'),
          h('b', {}, paper.name), `· ${town(paper.place)} · ${fmt(p.date, 1)} · page ${p.page}`, p.part && h('span', {class: 'sv-pill'}, 'part or summary')),
        readKind && h('div', {class: 'sv-listen'},
          (readBtn = h('button', {type: 'button', class: 'sv-btn sv-read', 'aria-pressed': 'false', onclick: () => { if (state.timer || state.wait) stop(); opts.listen.toggle(p, paper); syncListen(); }}, speaker(), h('span', {}, 'Read aloud'))),
          h('span', {}, readKind === 'recorded' ? 'A recorded voice reads this passage.' : 'Your browser’s own voice reads this passage: it has no recording.')),
        h('div', {class: 'sv-ev'},
          h('blockquote', {}, p.excerpt + (/[.!?…”"’']$/.test(p.excerpt.trim()) ? '' : ' …'),
            h('cite', {}, rev ? 'The opening, as transcribed. ' + (grade ? grade[1] : 'Compared with the scan beside it.') : 'The passage the algorithm matched in this newspaper, from its machine transcription. Not reviewed.')),
          p.scans.length ? h('figure', {class: 'sv-scan'}, p.scans.map(src => h('img', {src, alt: `Scan of the ${paper.name}, ${fmt(p.date, 1)}, page ${p.page}`})), h('figcaption', {}, 'Cut from the scan · ', h('a', {href: p.pdf, target: '_blank', rel: 'noopener'}, 'the whole page (PDF)')))
                         : h('p', {class: 'sv-nocrop'}, 'No scan here: this story has not been reviewed. To check it yourself, open ', h('a', {href: p.pdf, target: '_blank', rel: 'noopener'}, 'the whole page (PDF)'), '.')),
        p.errors.length ? h('p', {class: 'sv-note'}, h('b', {}, 'Misread'), p.errors.slice(0, 3).join(' · ') + (p.errors.length > 3 ? ` · and ${p.errors.length - 3} more` : '')) : null,
        (opts.notes || {})[p.lid] ? html('p', 'sv-note', '<b>On the page</b>' + opts.notes[p.lid]) : p.note && h('p', {class: 'sv-note'}, h('b', {}, 'On the page'), p.note)].filter(Boolean));
      if (held && words.querySelector(held)) words.querySelector(held).focus({preventScroll: true});
      if (said._k !== k) { const lead = said._k === undefined && opts.lead ? opts.lead + ' ' : ''; said._k = k; said.textContent = lead + `Printing ${at + 1} of ${shown.length}: ${paper.name}, ${town(paper.place)}, ${fmt(p.date, 1)}, page ${p.page}${p.part ? ', a part or summary' : ''}.`; }
      for (const r of rowsOut.children) { r.dataset.on = r._k === k ? '1' : ''; r._b.setAttribute('aria-pressed', r._k === k ? 'true' : 'false'); }
      syncListen();
      if (byHand) words.scrollIntoView({block: 'nearest', behavior: still.matches ? 'auto' : 'smooth'});   // a printing chosen by hand brings its words and scan into view
    }
    s.printings.forEach((p, k) => {
      const paper = s.paper(p.lccn), said = rev ? [p.part ? 'Part or summary.' : '', CHECK[p.check] ? CHECK[p.check][0][0].toUpperCase() + CHECK[p.check][0].slice(1) + '.' : '', p.note].filter(Boolean).join(' ') : '';
      // The day is a button, so that the keyboard and a screen reader can choose a row as a mouse can anywhere on it.
      const pick = h('button', {type: 'button', class: 'sv-rowbtn', 'aria-pressed': 'false', title: 'Show this printing', onclick: e => { e.stopPropagation(); show(k, true); }}, fmt(p.date, 1));
      const r = h('tr', {onclick: () => show(k, true)}, h('td', {}, pick), h('td', {}, paper.name), h('td', {}, town(paper.place)), h('td', {}, String(p.page)), h('td', {}, said)); r._k = k; r._b = pick; rowsOut.append(r);
    });

    // Day by day: the days pass, and each printing appears on its day. Pressed by the visitor, it is also heard where the
    // page has the sound for it (work/ear.js, days): a tick for a day, a note for a printing at its newspaper's town, for
    // the printings that are lit. One sound at a time: a reading aloud ends when the days begin, and the days end when a
    // reading begins. With reduced motion the picture stays as it is: the days are heard, and the date is written.
    function setNow(f) {
      const d = from + f * (to - from); dateOut.textContent = fmt(isoOf(Math.floor(d)), 1);
      if (still.matches) return;
      el.classList.add('sv-playing'); now.setAttribute('x1', X(d)); now.setAttribute('x2', X(d)); now.setAttribute('visibility', 'visible');
      dots.forEach(c => { const on = c._d <= d; if (on && !c.classList.contains('on')) { c.classList.add('on', 'flash'); setTimeout(() => c.classList.remove('flash'), 650); } else if (!on) c.classList.remove('on'); });
    }
    let heard = null;   // the sound of the days now passing
    // pressed: by the visitor's own press, which may sound. The tour and the exhibition start the picture alone.
    async function start(pressed) {
      if (!play || state.timer || state.wait || (still.matches && !pressed)) return;
      if (passing) passing();
      passing = stop;
      const run = (state.run = {}); play.textContent = '■ Stop'; let sound = false;
      if (pressed && snd) {
        if (opts.listen && opts.listen.on()) { opts.listen.stop(); syncListen(); }
        // the first press draws the notes, which takes a moment: picture and sound then start together
        state.wait = true; sound = await snd.ready(); if (state.run !== run) return; state.wait = false;
      }
      let t0 = Date.now();
      if (sound) {
        heard = snd.play(plan(s, s.printings.filter(lit)), .12);
        t0 += 120 + Math.min(300, heard.late * 1000);
      }
      if (!still.matches) dots.forEach(c => c.classList.remove('on'));
      state.timer = setInterval(() => { const f = (Date.now() - t0) / T; if (f < 0) return; setNow(Math.min(1, f)); if (f >= 1) stop(true); }, 40);
    }
    // over: the days reached their end, and what still rings may ring out; otherwise the sound stops with the picture.
    function stop(over) {
      clearInterval(state.timer); state.timer = 0; state.wait = false; state.run = null; if (passing === stop) passing = null;
      if (heard) { if (over === true) heard.release(); else heard.stop(); heard = null; }
      if (play) play.textContent = PLAY; el.classList.remove('sv-playing'); now.setAttribute('visibility', 'hidden'); dateOut.textContent = ''; dots.forEach(c => c.classList.add('on'));
    }
    mood(); show(best());
    return (el._story = {story: s, show, start, stop, setNow, syncListen, focus: () => head.querySelector('.sv-title').focus({preventScroll: true})});
  }

  // Open a story in an element: a line while its year loads, then the view (or a plain word if it cannot be read).
  async function open(el, id, opts = {}) {
    const token = (el._storyToken = {});
    if (el._story) el._story.stop();
    el.classList.add('sv'); el.replaceChildren(h('p', {class: 'sv-wait'}, 'Opening the story…'));
    try { const s = await load(id, opts); if (el._storyToken !== token) return null; return render(el, s, opts); }
    catch (e) { console.error(e); if (el._storyToken === token) el.replaceChildren(h('p', {class: 'sv-wait'}, 'This story could not be opened just now. Reload the page to try again.')); return null; }   // the reason goes to the console, where a check can read it
  }
  window.Story = {load, render, open, plan};
})();
