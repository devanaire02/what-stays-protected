/* The drawing the chapters share: motion, words fitted to a beam, one roof, and the two buildings with claims falling on
   them. Each function returns numbers or markup and touches no page, so a chapter can draw into any box. The words
   that belong to one chapter come from that chapter (says, in housesScene).
   A roof has three kinds of bay: solid ('on'), slats ('part', a court or a condition decides) and open ('off').
   Everything is an oblique box: the front face is flat to the page and depth goes up and to the right by dx, dy.
   Widths are to scale, one dollar the same width in both buildings. What's too thin for its label gets a line to it. */

/* ---------- Motion ---------- */

function stillPage() { return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches; }

/* now is an object of numbers that paint(settled, trip) reads; on the way, trip is { from, to }, the numbers it left and
   the ones it's going to. The mover takes them to new values, calmly at both ends, and its promise settles when they
   arrive. A newer move takes over from an older one. ms 0, or reduced motion, goes there at once. */
function mover(now, paint) {
  let latest = 0;
  return (to, ms = 1250) => new Promise((done, fail) => {
    const mine = ++latest, from = { ...now }, trip = { from, to };
    let start = null;
    if (!ms || stillPage()) { Object.assign(now, to); paint(true); done(); return; }
    const frame = t => {
      if (mine !== latest) { done(); return; }
      start ??= t;
      const q = Math.min(1, (t - start) / ms), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(2 - 2 * q, 3) / 2;
      try {
        for (const k in to) now[k] = q === 1 ? to[k] : from[k] + (to[k] - from[k]) * e;
        paint(q === 1, trip);
      } catch (err) { fail(err); return; }
      if (q < 1) requestAnimationFrame(frame); else done();
    };
    paint(false, trip);
    requestAnimationFrame(frame);
  });
}

/* ---------- Words ---------- */

const DRAW_FACES = { serif: "300 $px Newsreader, Georgia, serif", label: "600 $px Archivo, system-ui, sans-serif" };
let drawPen = null;

/* How wide words are at a size, in px. face: 'serif' (beams, big figures) or 'label'. */
function textWidth(words, size, face = 'serif') {
  if (typeof document === 'undefined') return words.length * size * (face === 'serif' ? .46 : .55);
  drawPen ??= document.createElement('canvas').getContext('2d');
  drawPen.font = DRAW_FACES[face].replace('$', size.toFixed(2));
  return drawPen.measureText(words).width * 1.01;
}

/* The size css/site.css gives some of a picture's words, in px, for a drawing that measures them: a building's name (nm),
   what stands under it and on the money (lab), and a state's name under its roof in All states (called). */
function wordSize(kind, rem) { return kind === 'nm' ? rem * 1.75 : Math.max(12, rem * { lab: 1.02, called: .92 }[kind]); }

const BEAM_LEAD = 1.16;   // line height
const beamsSet = new Map();

/* Sets words on one to four lines, as large as fits, up to maxSize: { lines, size }. More lines only when they make the
   words clearly larger. height, if given, is the room for all the lines. Trying every way to split a long beam is most of
   the work in a drawing, so each answer is kept. The words' own width is in its key: it changes once their font is there. */
function fitBeam(words, width, maxSize, height = Infinity) {
  const key = [words, width, maxSize, height, textWidth(words, maxSize)].join('|');
  if (beamsSet.has(key)) return beamsSet.get(key);
  const parts = String(words).split(' '), wides = {};
  const wideOf = line => wides[line] ??= textWidth(line, maxSize);
  const split = (from, n) => {     // parts from here on, on n lines, with the longest line as short as it can be
    if (n === 1) { const line = parts.slice(from).join(' '); return { lines: [line], wide: wideOf(line) }; }
    let best = null;
    for (let i = from + 1; i <= parts.length - n + 1; i++) {
      const first = parts.slice(from, i).join(' '), rest = split(i, n - 1), wide = Math.max(wideOf(first), rest.wide);
      if (!best || wide < best.wide) best = { lines: [first, ...rest.lines], wide };
    }
    return best;
  };
  let best = null;
  for (let n = 1; n <= Math.min(4, parts.length); n++) {
    const { lines } = split(0, n);
    let size = Math.min(maxSize, height / (n * BEAM_LEAD));
    // The face is a little wider in proportion when it's small, so the size is found by trying.
    for (let i = 0; i < 9; i++) {
      const wide = Math.max(...lines.map(l => textWidth(l, size)));
      if (wide <= width) break;
      size *= width / wide * .999;
    }
    if (!best || size > best.size * 1.1) best = { lines, size };
  }
  if (beamsSet.size > 400) beamsSet.clear();
  beamsSet.set(key, best);
  return best;
}

/* A short figure, such as 1.5M or 400K dollars. For the picture only; the panel gives the full amount. */
function shortMoney(n) {
  const trim = (v, places) => String(+v.toFixed(places));
  return '$' + (n >= 999500 ? trim(n / 1e6, 2) + 'M' : n >= 1000 ? trim(n / 1e3, n < 10000 ? 1 : 0) + 'K' : String(n));
}

/* ---------- One roof, one block of money ---------- */

const ROOF_TOP = '#34322d', ROOF_FACE = '#171717', ROOF_SIDE = '#0c0c0c', ROOF_EDGE = '#8a857b';

function drawNum(v) { return Math.round(v * 10) / 10; }
function drawTop(x, y, w, dx, dy, fill, more = '') { return `<path d="M${drawNum(x)} ${drawNum(y)}h${drawNum(w)}l${drawNum(dx)} ${drawNum(dy)}h${drawNum(-w)}z" fill="${fill}" ${more}/>`; }
function drawSide(x, y, h, dx, dy, fill) { return `<path d="M${drawNum(x)} ${drawNum(y)}v${drawNum(h)}l${drawNum(dx)} ${drawNum(dy)}v${drawNum(-h)}z" fill="${fill}"/>`; }

/* A roof seen from the front and above. x, y is the top left corner of its front beam, thick the beam's height.
   bands ({ a, b, st, kind }, in dollars) are the bays, at scale px per dollar from inset px inside the left edge; the
   first and last reach the roof's own edges. words are set in the beam, or beam: a fitBeam result already worked out.
   id marks the roof for whoever reads the drawing. */
function roofSvg({ x, y, width, dx, dy, thick, bands = [], scale = 0, words = '', inset = 0, beam = null, id = '' }) {
  const at = d => x + inset + d * scale;
  let s = '';
  bands.forEach((b, i) => {
    const l = i ? at(b.a) : x, w = (i === bands.length - 1 ? x + width : at(b.b)) - l;
    let bay = '';
    // A solid bay reaches a hair under its neighbor, or the seam between two would show.
    if (b.st === 'on') bay = drawTop(l, y, w + (i < bands.length - 1 ? .6 : 0), dx, dy, ROOF_TOP);
    else if (b.st === 'off') bay = drawTop(l, y, w, dx, dy, 'none', `stroke="${ROOF_EDGE}" stroke-width=".9"`);
    else {
      const n = Math.max(2, Math.round(w / 13)), step = w / n;
      bay = `<path d="M${drawNum(l)} ${drawNum(y)}${i ? 'm' : 'l'}${drawNum(dx)} ${drawNum(dy)}h${drawNum(w)}" fill="none" stroke="${ROOF_EDGE}" stroke-width=".9"/>`;
      for (let j = 0; j < n; j++) bay += drawTop(l + (j + .27) * step, y, step * .46, dx, dy, ROOF_TOP);
    }
    s += `<g class="bay" data-st="${b.st}" data-kind="${b.kind}">${bay}</g>`;
  });
  if (!bands.length) s += drawTop(x, y, width, dx, dy, ROOF_TOP);
  s += `<rect x="${drawNum(x)}" y="${drawNum(y)}" width="${drawNum(width)}" height="${drawNum(thick)}" fill="${ROOF_FACE}"/>` + drawSide(x + width, y, thick, dx, dy, ROOF_SIDE);
  if (words || beam) {
    const { lines, size } = beam || fitBeam(words, width * .94, Math.max(12, thick * .4), thick * .88);
    const lead = size * BEAM_LEAD, base = y + thick / 2 + size * .32 - lead * (lines.length - 1) / 2;
    s += lines.map((l, i) => `<text class="beam" x="${drawNum(x + width / 2)}" y="${drawNum(base + lead * i)}" font-size="${size.toFixed(2)}" text-anchor="middle">${escHtml(l)}</text>`).join('');
  }
  return `<g class="roof" data-roof="${id}">${s}</g>`;
}

/* The client's dollars: rolled over, contributions, after-tax. face, top, side, the lines across the front. */
const MONEY_TONES = {
  rollover: ['#b98f42', '#cfa75c', '#8f6b2a', '#a57c33'],
  added: ['#dec791', '#ead8ad', '#bfa367', '#c9ac6b'],
  afterTax: ['#fdf9f0', '#fffefb', '#e4d9bf', '#d9c79b']
};

/* A block of money. x, y is the top left corner of its front. ghost draws only the dashed edges of where it was. */
function moneySvg({ x, y, width, height, dx, dy, kind, ghost = false, house = '' }) {
  if (width <= 0) return '';
  const rect = `<rect x="${drawNum(x)}" y="${drawNum(y)}" width="${width.toFixed(2)}" height="${drawNum(height)}"`;
  if (ghost) return `<g fill="none" stroke="#b98f42" stroke-dasharray="3 4">${rect}/><path d="M${drawNum(x)} ${drawNum(y)}l${drawNum(dx)} ${drawNum(dy)}h${width.toFixed(2)}l${drawNum(-dx)} ${drawNum(-dy)}m${drawNum(dx)} ${drawNum(dy)}v${drawNum(height)}l${drawNum(-dx)} ${drawNum(-dy)}"/></g>`;
  const [face, top, side, line] = MONEY_TONES[kind], rows = Math.round(height / 7);
  let across = '';
  for (let i = 1; i < rows; i++) across += `M${drawNum(x)} ${drawNum(y + height * i / rows)}h${width.toFixed(2)}`;
  return `<g class="money" data-kind="${kind}" data-house="${house}">` + drawTop(x, y, width, dx, dy, top) + drawSide(x + width, y, height, dx, dy, side) +
    `${rect} fill="${face}"/><path d="${across}" stroke="${line}" stroke-width=".8" fill="none"/>` +
    (kind === 'afterTax' ? `${rect} fill="none" stroke="#b98f42" stroke-width="${width < 4 ? .5 : 1}"/>` : '') + '</g>';
}

/* ---------- The two buildings: what's in them ---------- */

const KIND_WORDS = { rollover: ['Rolled over', 'rolled over'], added: ['Contributions', 'contributions'], afterTax: ['After-tax money', 'after-tax'] };

/* Everything a picture shows for one state and one set of dollars: { code, rec, amt, total, mixed, cap, state, federal,
   planWords, stateWords, federalWords, says }. state and federal are the roofs' bands, from js/law.js. Taken once and
   kept, so a choice made in the middle of a step can't change half a picture.
   says is the chapter's own words for the picture, as markup. Whatever is left out isn't drawn:
     plan: [name, law]; ira: name (its law is the state's)
     federal: the lines beside the second roof
     way: the lines over the covered way, and around: the words under the way outside
     note: a line of the page's own under the IRA's name and law. Only its room is kept here; the page puts it there
     falling: [[at, words]], a few falling claims by name, at 0 to 1 across the picture
     through: [{ at, words, low, stateDecides }], at 0 to 1 across the money; low hangs the words a line lower, and
       stateDecides breaks the line over the IRA */
function housesScene(code, amounts, says = {}) {
  const rec = STATES[code], amt = { ...amounts }, limit = limitOn(code)?.amount, cap = capOn();
  return {
    code, rec, amt, cap, says,
    total: KINDS.reduce((sum, k) => sum + amt[k], 0), mixed: mixedKinds(amt),
    state: roofBands(rec, amt, limit), federal: bankruptcyBands(rec, amt, cap.amount, limit),
    planWords: FED.plan.words, stateWords: fillFigures(code, rec.beam), federalWords: FED.bankruptcy.words
  };
}

/* The bands of a roof in words, for a reader who can't see the picture. */
function bandsInWords(scene, bands, mixed = scene.mixed) {
  return bands.map(b => `${KIND_WORDS[b.kind][0].toLowerCase()}, ${shortMoney(b.b - b.a)}: ${bandLabel(scene.rec, b, mixed)}`).join('; ') || 'no money in it yet';
}

/* The size of a picture's box. One with no size yet (it isn't on the page) gets a usual one; its viewBox does the rest. */
function picBox(el) {
  const r = el.getBoundingClientRect(), rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  return r.width > 60 && r.height > 60 ? { w: r.width, h: r.height, rem } : { w: 1130, h: 930, rem: 17 };
}

/* ---------- Where everything stands ---------- */

/* What keeps the labels' outline (.halo) off the top of the money under them, in label heights. */
const LABEL_AIR = .3;

/* The geometry of the picture in a box { w, h, rem }: both buildings at one scale, the ground, the roofs, where each
   claim falls and where each label goes. Everything a step can show is measured at once, so nothing shifts between steps.
   sky, if given, is how much of the top the first roofs keep clear of, as far as the box allows, for a page with words there.
   share, if given, is the least a beam, the room under the ground and the rows of labels under the roof start from, and how
   much farther the money keeps from those labels (in label heights), { t, zone, rows, air }. With it the drawings of several
   states can have one ground (sharedFrame finds it).
   told, if given, is where the falling claims come into sight at the left, under a page's own words, so their names start there.
   oneRoof is for a picture that never shows the second roof: where the rolled-over money would be too low for its own name,
   the first roofs take some of the room kept for the second. */
function houses({ w: W, h: H, rem, sky = 0, told = 0, share = { t: 0, zone: 0, rows: 1, air: 0 }, oneRoof = false }, scene) {
  const clamp = (a, v, b) => Math.max(a, Math.min(b, v));
  const dx = W * .052, dy = -Math.min(H * .068, W * .05), over = W * .012, pad = W * .017, inset = over + pad, gap = W * .135;
  const { amt, total } = scene, room = W - gap - dx - 4 * inset, least = Math.max(W * .24, rem * 13.5) - 2 * inset;
  // One scale for both. A plan with little or nothing in it keeps enough width for its roof's words.
  let k = total ? room / (amt.rollover + total) : 0;
  if (amt.rollover * k < least) k = total ? (room - least) / total : 0;
  const planW = Math.max(least, amt.rollover * k), iraW = room - planW;
  const plan = { x0: 0, in: inset, w: planW, x1: planW + 2 * inset };
  const ira = { x0: plan.x1 + gap, in: plan.x1 + gap + inset, w: iraW, x1: plan.x1 + gap + iraW + 2 * inset };
  // The beams grow until their words can be read.
  const thick = (least12, most, beams) => {
    for (let t = least12; ; t += 2) {
      const fits = beams.map(([words, wide]) => fitBeam(words, wide * .94, Math.min(rem * 1.6, Math.max(12.2, t * .4)), t * .88));
      if (fits.every(f => f.size >= 12) || t > most) return [t, fits];
    }
  };
  const [t, [planBeam, stateBeam]] = thick(Math.max(share.t, clamp(rem * 2.3, H * .082, rem * 4.3)), rem * 7, [[scene.planWords, plan.x1 - plan.x0], [scene.stateWords, ira.x1 - ira.x0]]);
  const [t2, [federalBeam]] = thick(clamp(rem * 2, H * .068, rem * 3.6), rem * 6, [[scene.federalWords, ira.x1 - ira.x0]]);
  const lift = -dy + rem * .45, lab = wordSize('lab', rem);
  const G = { W, H, rem, told, dx, dy, over, pad, inset, k, plan, ira, t, t2, lift, lab, planBeam, stateBeam, federalBeam };
  // The labels say how much room they take, under the ground and in the building, so both are set by trying. The roofs stand
  // up px higher than usual, as long as that leaves 4rem over them for the claims to fall through. Returns whether they can
  // go no higher.
  const stand = up => {
    let zone = Math.max(share.zone, clamp(rem * 5.6, H * .16, rem * 9)), rows = share.rows;
    const air = up ? LABEL_AIR : share.air;
    let most;
    for (let i = 0; i < 4; i++) {
      const ground = H - zone, usual = Math.min(ground * .5, ground - (t + lift + t2 - dy + rem * 2.5), ground - Math.min(t - dy + sky, ground * .76));
      const limit = ground - (t - dy + rem * 4), bh = Math.max(usual, Math.min(usual + up, limit));
      most = usual + up >= limit;
      const roofY = ground - bh, mh = Math.max(rem, Math.min(bh * .62, bh + dy * .82 - lab * (.35 + air + 1.42 * rows)));
      Object.assign(G, { zone, ground, bh, roofY, mh, top: roofY - t, top2: roofY - t - lift - t2 });
      G.labels = {
        rollover: houseLabels(G, scene, scene.state.filter(b => b.kind === 'rollover'), false, ['rollover']),
        all: houseLabels(G, scene, scene.state, scene.mixed, KINDS), federal: houseLabels(G, scene, scene.federal, scene.mixed, KINDS)
      };
      const takes = what => Math.max(...Object.values(G.labels).map(l => l[what])), under = takes('under') + rem * .7;
      if (under <= zone && takes('rows') <= rows) break;
      zone = Math.max(zone, under); rows = Math.max(rows, takes('rows'));
    }
    return most;
  };
  // The lowest that will do. Under one roof that's money 24 px high, with the rollover's name on it if it's wide enough.
  const lowest = enough => { for (let up = 0; ; up++) { const most = stand(up); if (enough()) return true; if (most) return false; } };
  const high = () => G.mh >= 24, named = () => high() && (!amt.rollover || G.labels.all.named);
  if (!oneRoof || !total) stand(0); else lowest(named) || lowest(high);
  G.way = { x: plan.x1 - over * .4, y: G.ground - G.bh * .56, w: ira.x0 - plan.x1 + over * .8 };
  G.seeds = claimSeeds(G, [scene.state, scene.federal]);
  return G;
}

/* What houses() takes as share, for every one of these scenes to stand on one ground in a box: the deepest beam and labels
   any of them has. A drawing with more room taken from it can set its labels another way, so it's worked out until it holds. */
function sharedFrame(box, scenes) {
  const air = LABEL_AIR;
  let share = { t: 0, zone: 0, rows: 1, air };
  for (let i = 0; i < 5; i++) {
    const all = scenes.map(scene => houses({ ...box, share }, scene)), was = share;
    share = { air, t: Math.max(...all.map(G => G.t)), zone: Math.max(...all.map(G => G.zone)), rows: Math.max(...all.flatMap(G => Object.values(G.labels).map(l => l.rows))) };
    if (share.t === was.t && share.zone === was.zone && share.rows === was.rows) break;
  }
  return share;
}

/* Where a line under a building's name and its law starts and ends, in rem below the ground. */
const NOTE_ROW = [3.85, 5.1];

/* The words on the money and the label for each band, placed so none covers another. A label sits under its own bay
   when it fits there; a thin band's label stands beside it with a line. Returns { svg, under, rows, boxes, named }: how far
   below the ground they reach, how many rows they take under the roof, the place each one takes, { l, r, t, b }, for a
   chapter that draws something among them, and whether the rolled-over money has its name on it. Every label is
   bandLabel's, from js/law.js. */
function houseLabels(G, scene, bands, mixed, kinds) {
  const { rem, dx, dy, ira, over, k, ground, mh, roofY, lab } = G, at = d => ira.in + d * k + dx * .2;
  const wide = words => textWidth(words, lab, 'label'), row = lab * 1.42, first = roofY + lab * 1.35;
  const nameW = textWidth(scene.says.ira || '', wordSize('nm', rem)) + rem * .8, lawW = textWidth(briefName(scene.rec) + ' law', lab, 'label') + rem * .8;
  // A line of the page's own under the two (says.note, the longest it can be).
  const noteW = scene.says.note ? textWidth(scene.says.note, lab, 'label') + rem * .8 : 0;
  let svg = '', under = rem * (noteW ? NOTE_ROW[1] : 4);
  const boxes = [];
  /* Notes the place words take. anchor is the svg's; face as in textWidth. */
  const takes = (words, x, y, anchor, size, face) => {
    const w = textWidth(words, size, face), l = x - (anchor === 'end' ? w : anchor === 'middle' ? w / 2 : 0);
    boxes.push({ l, r: l + w, t: y - size * .8, b: y + size * .25 });
  };
  const leads = (x, y1, y2) => { boxes.push({ l: x - 1, r: x + 1, t: Math.min(y1, y2), b: Math.max(y1, y2) }); return `<path class="lead" d="M${drawNum(x)} ${drawNum(y1)}V${drawNum(y2)}"/>`; };
  // On the money: the amount, and what it is when there's room.
  const named = {};
  let from = 0;
  for (const kind of KINDS) {
    const n = scene.amt[kind], l = at(from), w = n * k;
    from += n;
    if (!n || !kinds.includes(kind)) continue;
    const sum = shortMoney(n), y = ground - mh / 2 + dy * .2, words = KIND_WORDS[kind][1];
    const set = (size, says) => textWidth(says, size) < w - rem * .7 && size * 1.1 < mh;
    const big = [1.9, 1.55, 1.25].map(s => s * rem).filter(s => s >= 12), one = big.find(s => set(s, `${sum} ${words}`)), two = big.find(s => set(s, sum));
    if (one) { takes(`${sum} ${words}`, l + w / 2, y + one * .33, 'middle', one); svg += `<text class="amt" data-of="${kind}" x="${drawNum(l + w / 2)}" y="${drawNum(y + one * .33)}" font-size="${drawNum(one)}" text-anchor="middle">${sum} ${words}</text>`; named[kind] = 2; }
    else if (two) {
      const both = wide(words) < w - rem * .5 && two + lab * 1.5 < mh;
      takes(sum, l + w / 2, y + two * .33 - (both ? lab * .6 : 0), 'middle', two);
      if (both) takes(words, l + w / 2, y + two * .33 + lab * .75, 'middle', lab, 'label');
      svg += `<text class="amt" data-of="${kind}" x="${drawNum(l + w / 2)}" y="${drawNum(y + two * .33 - (both ? lab * .6 : 0))}" font-size="${drawNum(two)}" text-anchor="middle">${sum}</text>`;
      if (both) svg += `<text class="lab" x="${drawNum(l + w / 2)}" y="${drawNum(y + two * .33 + lab * .75)}" text-anchor="middle">${words}</text>`;
      named[kind] = both ? 2 : 1;
    }
  }
  // Under the bays, thin bands at the left first, so a wide neighbor can make room.
  const items = bands.map((b, i) => {
    const same = bands.filter(o => o.kind === b.kind), label = bandLabel(scene.rec, b, mixed), sum = shortMoney(b.b - b.a);
    const part = same.length > 1 ? (same[0] === b ? 'first ' : 'other ') + sum : '';
    return { b, i, label, l: at(b.a), r: at(b.b), mid: at((b.a + b.b) / 2), short: part ? part[0].toUpperCase() + part.slice(1) + ': ' : '', long: `${KIND_WORDS[b.kind][0]}, ${part || sum}: `, tone: b.st === 'off' ? ' cu' : '' };
  });
  const tag = (o, words, x, y, anchor) => takes(words + o.label, x, y, anchor, lab, 'label') || `<text class="lab${anchor === 'end' ? '' : ' halo'}${o.tone}" data-label="${o.label}" data-kind="${o.b.kind}" data-split="${o.b.kind}" data-house="ira" x="${drawNum(x)}" y="${drawNum(y)}" text-anchor="${anchor}">${words}${o.label}</text>`;
  const ends = [ira.x0 + over + rem * .5];   // how far right each row under the roof is taken
  const end = ira.x1 - over - rem * .5, low = [];
  for (const o of items) {
    const l = Math.max(ends[0], o.i ? o.l : ends[0]), r = o.i === items.length - 1 ? end : o.r, w = wide(o.short + o.label);
    // Beside a labeled first part, the other part's label is enough on its own.
    const inRoom = w <= r - l ? o.short : o.short.startsWith('Other') && items[o.i - 1].done && wide(o.label) <= r - l ? '' : null;
    // Dollars at the left with no name of their own can't take a line below the ground: it would run through the
    // building's name. Their label stands beside them in the room and says what they are.
    const left = o.mid < ira.x0 + nameW, bare = named[o.b.kind] !== 2;
    if (inRoom !== null && !(left && bare && o.r < ira.x0 + nameW)) { svg += tag(o, inRoom, (l + r) / 2, first, 'middle'); o.done = true; continue; }
    const says = bare ? o.long : o.short || o.long, need = wide(says + o.label) + rem * .4;
    if (left && o.mid + need < end) {
      // Its line goes up through any row that's free there, and stops under the first that isn't.
      let level = ends.length;
      while (level > 0 && ends[level - 1] < o.mid) level--;
      const y = first + row * level;
      svg += leads(o.mid, ground - mh + dy * .5, y - lab * .75) + tag(o, says, o.mid + rem * .4, y, 'start');
      ends[level] = o.mid + need + rem * 1.2; o.done = true; o.told = says === o.long;
    }
  }
  // A line drops from the middle of its dollars, or past the building's name if they reach that far.
  const drop = (l, r) => { const mid = (l + r) / 2, past = ira.x0 + nameW - rem * .3; return mid < past && past < r - 2 ? past : mid; };
  items.filter(o => !o.done).forEach(o => low.push({ x: drop(o.l, o.r), kind: o.b.kind, words: o.long + o.label, put: (x, y) => tag(o, o.long, x, y, 'end') }));
  // A kind that has its label but no name on its own block gets a line too.
  for (const kind of kinds) {
    if (!scene.amt[kind] || named[kind] === 2 || low.some(q => q.kind === kind)) continue;
    const own = items.filter(o => o.b.kind === kind);
    if (!own.length || own.some(o => o.told)) continue;
    const words = KIND_WORDS[kind][0] + (named[kind] ? '' : ', ' + shortMoney(scene.amt[kind]));
    low.push({ x: drop(own[0].l, own[own.length - 1].r), words, put: (x, y) => takes(words, x, y, 'end', lab, 'label') || `<text class="lab"${named[kind] ? '' : ` data-of="${kind}"`} x="${drawNum(x)}" y="${drawNum(y)}" text-anchor="end">${words}</text>` });
  }
  let next = 0;
  low.sort((a, b) => a.x - b.x).forEach(q => {
    const x = q.x - rem * .45, left = x - wide(q.words), y = r => rem * .75 + lab + row * r;
    const onNote = at => at + lab * .3 > rem * NOTE_ROW[0] && at - lab * .8 < rem * NOTE_ROW[1] && left < ira.x0 + noteW;
    while (onNote(y(next)) || (y(next) - lab < rem * 2.5 ? left < ira.x0 + nameW : y(next) - lab < rem * 3.8 && left < ira.x0 + lawW)) next++;
    // Where a line can't miss the building's name, it breaks off above it and goes on below.
    const line = (a, b) => leads(q.x, ground + a, ground + b), skip = q.x < ira.x0 + lawW ? 3.95 : q.x < ira.x0 + nameW - rem * .6 ? 2.6 : 0;
    svg += (skip ? line(rem * .25, rem * .65) + line(rem * skip, y(next) + 1) : line(rem * .3, y(next) + 1)) + q.put(Math.max(x, wide(q.words) + 2), ground + y(next));
    under = Math.max(under, y(next)); next++;
  });
  return { svg, under, rows: ends.length, boxes, named: named.rollover === 2 };
}

/* ---------- The claims ---------- */

/* The same spread every time, so nothing jumps when a picture is drawn again. */
function drawRandom(i) { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }

/* Where the claims fall: [{ i, x, d }], evenly spaced across the picture, each at a depth d into it (0 front, 1 back).
   A gap too thin for the spacing still gets one: the nearest line moves over it. */
function claimSeeds(G, roofs) {
  const { W, dx, plan, ira, k } = G, n = Math.round(W / 25), out = [], kept = new Set();
  for (let i = 0; i < n; i++) {
    const x = (i + .5) / n * W, on = [plan, ira].find(b => x > b.x0 + 2 && x < b.x1 + dx - 2);
    const lo = on ? Math.max(.26, (x - on.x1) / dx + .04) : .26, hi = on ? Math.min(.76, (x - on.x0) / dx - .04) : .76;
    // At a roof's left and right ends only the very front or the very back is under the line.
    out.push({ i, x, d: lo < hi ? lo + (hi - lo) * drawRandom(i) : hi < .5 ? Math.max(.03, hi * .8) : Math.min(.97, lo) });
  }
  const gaps = roofs.flat().filter(b => b.st !== 'on').map(b => [ira.in + b.a * k, ira.in + b.b * k]);
  for (const [a, b] of gaps) {
    const there = out.find(s => s.d > .24 && s.d < .78 && s.x - s.d * dx > a && s.x - s.d * dx < b);
    if (there) { kept.add(there); continue; }
    const u = (a + b) / 2, far = s => Math.abs(s.x - u - dx * .5);
    const near = out.filter(s => !kept.has(s)).sort((p, q) => far(p) - far(q))[0];
    // Any depth is still in the gap, so the line takes one that stands clear of its neighbors.
    const d = [.5, .4, .6, .32, .68, .26, .74].find(d => out.every(s => s === near || Math.abs(s.x - u - d * dx) >= 6));
    if (!near || !d) continue;
    near.x = u + d * dx; near.d = d; kept.add(near);
  }
  return out;
}

/* What each claim meets. bands are the roof's over the IRA, top the height of that roof's front edge, have the dollars
   in the IRA so far. Returns [{ i, x, d, u, on, y, through, st, kind, land }]: y is where the line stops or enters, u its
   place along the front; when it comes through, land is where it ends, on the money or (kind '') on the bare floor.
   Where the roof is open, a line that would miss every block's place is left out. */
function claimLines(G, bands, { top = G.top, have = Infinity } = {}) {
  const { dx, dy, plan, ira, k, ground, mh } = G, met = new Map(), out = [];
  for (const s of G.seeds) {
    const u = s.x - s.d * dx, q = { ...s, u, on: 'ground', y: ground + s.d * dy, through: false, st: 'on', kind: '', land: 0 };
    if (u >= plan.x0 && u <= plan.x1) { q.on = 'plan'; q.y = G.top + s.d * dy; }
    else if (u >= ira.x0 && u <= ira.x1) {
      q.on = 'ira'; q.y = top + s.d * dy;
      const dollars = (u - ira.in) / (k || 1), band = bands.find(b => dollars < b.b) || bands[bands.length - 1];
      if (band && band.st !== 'on') {
        const count = met.get(band) || 0, inside = dollars >= 0 && dollars <= bands[bands.length - 1].b && s.d > .2 && s.d < .82;
        if (!inside) { if (band.st === 'off') continue; }
        else {
          met.set(band, count + 1);
          if (band.st === 'off' || count % 2 === 0) {
            const money = dollars <= have;
            Object.assign(q, { through: true, st: band.st, kind: money ? band.kind : '', land: ground + s.d * dy - (money ? mh : 0) });
          }
        }
      }
    }
    out.push(q);
  }
  return out;
}

/* A line past the money that came down along its side, to the floor in front of it, would look like a claim on that money.
   How far a line is from doing that, in px: 0 is one that would. What was added, or no money yet, puts it out of the way. */
function besideMoney({ dx, k, ira }, { amt }, { u, d }, V) {
  const have = amt.rollover * V.move, past = u - ira.in - have * k;
  if (!have) return Infinity;
  return Math.max(-past, past + (d - .82) * dx - 1, 0) + dx * (Math.max(0, V.add - .5) * 2 + 1 - V.ira);
}

/* How strongly to draw a line that comes through, 0 to 1. Once the money is still, one beside it is left out. On the way
   there or back that line comes or goes little by little, and any other stays. */
function claimShown(G, scene, line, V, settled, trip) {
  if (settled) return besideMoney(G, scene, line, V) ? 1 : 0;
  const ends = trip ? [trip.from, trip.to].map(v => besideMoney(G, scene, line, { ...HOUSES_VIEW, ...v })) : [];
  if (!ends.includes(0)) return 1;
  const far = Math.max(...ends);
  return far && Math.min(1, besideMoney(G, scene, line, V) / Math.min(far, G.dx));
}

/* ---------- The picture ---------- */

/* What a step shows, each from 0 to 1: claims (fallen), move (how much of the money has crossed), pass (the covered way, for
   a direct rollover), out (no cover: an indirect rollover, with the claims coming down on the money as it crosses),
   ira (the building), add (what was added), federal (the second roof), through (the claims that aren't an ordinary
   creditor's, falling into both buildings). */
const HOUSES_VIEW = { claims: 1, move: 1, pass: 0, out: 0, ira: 1, add: 1, federal: 0, through: 0 };

/* A falling line, one that reaches money, and the same where it crosses a dark roof. */
const CLAIM_GREY = '#a9a294', CLAIM_COPPER = '#b0571c', CLAIM_LIT = '#eea36c';

/* The inside of the picture's svg for a view. settled adds the falling dashes, which only run once a step is still; until
   then trip, from the mover, says where the view is coming from and going. */
function housesSvg(G, scene, view, settled = true, trip = null) {
  const V = { ...HOUSES_VIEW, ...view };
  return `<path d="M0 ${drawNum(G.ground)}H${drawNum(G.W)}" stroke="#b9b2a3" stroke-width="1"/>` +
    buildingsSvg(G, scene, V) + bothRoofsSvg(G, scene, V) + claimsSvg(G, scene, V, settled, trip) + throughSvg(G, scene, V.through) + wordsSvg(G, scene, V);
}

function drawGroup(shown, s, more = '') {
  const a = Math.round(Math.max(0, Math.min(1, shown)) * 100) / 100;
  return a > 0 ? `<g${a < 1 ? ` opacity="${a}"` : ''}${more}>${s}</g>` : '';
}

/* A building's two front posts, or its two back ones, from y1 up to y2. */
function postsSvg({ dx, dy, over }, b, y1, y2, back = false) {
  const n = drawNum, by = back ? .86 : 0, look = back ? `stroke="${ROOF_EDGE}" stroke-width="1.5"` : `stroke="${ROOF_FACE}" stroke-width="2.4"`;
  return [b.x0 + over, b.x1 - over].map(x => `<path d="M${n(x + dx * by)} ${n(y1 + dy * by)}V${n(y2 + dy * by)}" ${look}/>`).join('');
}

/* How high each of the seven lines of money on its way between the buildings is, from the top one, 0, down. */
function goingAt({ ground, bh }, i) { return ground - bh * (.34 - .28 * i / 6); }

/* The two buildings, and the money: what's still in the plan, what has arrived, what was added. */
function buildingsSvg(G, scene, V) {
  const { dx, dy, k, plan, ira, ground, bh, mh, t, roofY, way } = G, { amt } = scene, n = drawNum;
  const money = (x, w, kind, house, ghost = false) => moneySvg({ x: x + dx * .2, y: ground - mh + dy * .2, width: w, height: mh, dx: dx * .62, dy: dy * .62, kind, ghost, house });
  const house = (b, id, inside) => `<g class="house" data-house="${id}"><g class="floor">${drawTop(b.x0, ground, b.x1 - b.x0, dx, dy, '#efe7d6')}</g><path class="front" d="M${n(b.x0)} ${n(ground)}H${n(b.x1)}" stroke="${ROOF_FACE}" stroke-width="1.6"/>${postsSvg(G, b, ground, roofY, true)}${inside}</g>`;
  const all = amt.rollover * k, got = all * V.move;
  let s = house(plan, 'plan', (V.move > .98 && all ? money(plan.in, all, 'rollover', '', true) : '') + money(plan.in + got, all - got, 'rollover', 'plan'));
  if (V.move > .01 && V.move < .99 && all) {
    let lines = '';
    for (let i = 0; i < 7; i++) lines += `M${n(plan.in + plan.w + dx * .5)} ${n(goingAt(G, i))}H${n(ira.in + dx * .2)}`;
    s += `<path class="going" d="${lines}" stroke="#b98f42" stroke-width="2" fill="none"/>`;
  }
  const added = money(ira.in + all, amt.added * k, 'added', 'ira') + money(ira.in + all + amt.added * k, amt.afterTax * k, 'afterTax', 'ira');
  const rise = V.add < 1 ? ` transform="translate(0 ${n((V.add - 1) * bh * .4)})"` : '';
  s += drawGroup(V.ira, house(ira, 'ira', money(ira.in, got, 'rollover', 'ira') + (V.add > .01 ? drawGroup(V.add * 1.4, added, rise) : '')));
  s += drawGroup(V.pass, drawTop(way.x, way.y, way.w, dx * .8, dy * .8, ROOF_TOP) + `<rect x="${n(way.x)}" y="${n(way.y)}" width="${n(way.w)}" height="${n(Math.max(7, t * .24))}" fill="${ROOF_FACE}"/>`, ' class="cover"');
  return s + postsSvg(G, plan, ground, roofY) + drawGroup(V.ira, postsSvg(G, ira, ground, roofY));
}

/* How far to the right of its place the second roof is while it slides in. */
function federalSlide({ W, rem, ira }, V) { return (1 - V.federal) * (W - ira.x0 + rem * 4); }

/* The state roof's bays. With no money in the account there's one, with the answer for a rolled-over dollar. */
function stateBays({ state, rec }) { return state.length ? state : [{ a: 0, b: 0, st: rec.kinds.rollover.st, kind: 'rollover' }]; }

/* The roofs: the plan's, the state's, and the second federal one with its short posts. */
function bothRoofsSvg(G, scene, V) {
  const { dx, dy, k, inset, plan, ira, t, t2, top, top2, lift } = G, size = b => ({ x: b.x0, width: b.x1 - b.x0, dx, dy, scale: k, inset });
  // Past the bankruptcy cap the state's bay takes the bankruptcy answer, so a claim that gets by the second roof isn't
  // drawn through a solid first one.
  const cut = V.federal > .5 && scene.federal.some(b => b.st !== 'on');
  let s = roofSvg({ ...size(plan), y: top, thick: t, beam: G.planBeam, id: 'plan' });
  s += drawGroup(V.ira, roofSvg({ ...size(ira), y: top, thick: t, bands: cut ? cutBands(scene.state, scene.federal) : stateBays(scene), beam: G.stateBeam, id: 'state' }));
  if (V.federal <= .001) return s;
  const slide = federalSlide(G, V);
  return s + `<g${slide ? ` transform="translate(${drawNum(slide)} 0)"` : ''}>` + postsSvg(G, ira, top, top - lift, true) +
    roofSvg({ ...size(ira), y: top2, thick: t2, bands: scene.federal, beam: G.federalBeam, id: 'federal' }) + postsSvg(G, ira, top, top - lift) + '</g>';
}

/* The state's bands, except where the federal roof has a gap: there the federal answer. */
function cutBands(state, federal) {
  const out = [];
  for (const f of federal) for (const b of f.st === 'on' ? state.filter(o => o.kind === f.kind) : [f]) addBand(out, Math.max(b.a, f.a), Math.min(b.b, f.b), b.st, f.kind);
  return out;
}

/* An ordinary creditor's claims. One that's stopped ends in a dot on the roof. One that comes through goes on below it:
   copper onto the client's money, or grey to the bare floor. With no cover over the way across, those between the buildings
   come down on the money there, each on one of its lines. The last step is about other claims, so there the ones that
   come through are left out: drawn grey they would look stopped. */
function claimsSvg(G, scene, V, settled, trip) {
  const { dx, dy, ira, ground, top, top2, lift, roofY, way } = G, n = drawNum;
  const second = V.federal > .001, slide = federalSlide(G, V), here = V.add > .5 ? Infinity : scene.amt.rollover * V.move;
  const lower = claimLines(G, scene.state, { have: here }), upper = second ? claimLines(G, scene.federal, { top: top2 }) : [];
  const lines = G.seeds.map(q => {
    const front = q.x - q.d * dx, under = second && front >= ira.x0 + slide && front <= ira.x1 + slide;
    if (!under) {
      const l = lower.find(l => l.i === q.i);
      if (l) l.shown = l.through ? claimShown(G, scene, l, V, settled, trip) : 1;
      return l?.shown ? l : null;
    }
    const met = upper.find(l => l.i === q.i);
    return met?.on === 'ira' ? met : null;
  }).filter(Boolean);
  const quiet = V.through > .5;
  const crossing = scene.amt.rollover * G.k > 0 && V.move > .01 && V.move < .99 ? V.out : 0;
  let fall = '', dots = '', rain = '', inside = '', behind = '', missed = '', hits = '';
  lines.forEach((l, j) => {
    const floor = ground + l.d * dy, inWay = l.on === 'ground' && l.x - l.d * dx * .8 > way.x && l.x - l.d * dx * .8 < way.x + way.w;
    // Until the second building is there, its claims fall to the ground.
    const covered = inWay ? floor + (way.y + l.d * dy * .8 - floor) * V.pass : 0;
    const y = l.on === 'ira' ? (l.through ? l.y : floor + (l.y - floor) * V.ira) : inWay ? covered + (goingAt(G, Math.round((1 - l.d) * 6)) - covered) * crossing : l.y;
    l.end = l.through && V.ira < 1 ? l.land : y;
    l.hits = inWay ? crossing : 0;
    const fallen = Math.max(0, Math.min(1, V.claims * 1.5 - .5 * drawRandom(l.i + 40)));
    if (l.through && fallen === 1) {
      const high = second && l.y < top2, tone = l.kind ? CLAIM_COPPER : CLAIM_GREY, wide = !l.kind ? 1 : l.st === 'off' ? 1.8 : 1.4;
      const below = `M${n(l.x)} ${n(l.y)}V${n(high ? top2 : top)}${high ? `M${n(l.x)} ${n(top - lift)}V${n(top)}` : ''}M${n(l.x)} ${n(roofY)}V${n(l.land)}`;
      inside += drawGroup(l.shown ?? 1, `<path d="M${n(l.x)} 0V${n(l.y)}" stroke="${CLAIM_GREY}" stroke-width="1" fill="none"/><g class="thru" data-kind="${l.kind}" data-st="${l.st}"><path d="${below}" stroke="${tone}" stroke-width="${wide}" fill="none"${l.kind && l.st === 'part' ? ' stroke-dasharray="4 4"' : ''}/>` +
        (l.kind ? `<circle cx="${n(l.x)}" cy="${n(l.land)}" r="3" fill="${tone}"/>` : `<circle cx="${n(l.x)}" cy="${n(l.land)}" r="2.1" fill="#d9d2c2" stroke="#6d675c" stroke-width=".8"/>`) + '</g>');
      behind += `M${n(l.x)} ${n(top)}V${n(roofY)}`;   // the stretch the beam will hide
    } else if (l.hits && fallen === 1) {
      const lower = `M${n(l.x)} ${n(top)}V${n(l.end)}`;
      fall += `M${n(l.x)} 0V${n(top)}`;
      missed += `<path d="${lower}" stroke="${CLAIM_GREY}" stroke-width="1" fill="none"/><circle cx="${n(l.x)}" cy="${n(l.end)}" r="2.1" fill="#d9d2c2" stroke="#6d675c" stroke-width=".8"/>`;
      hits += `<g class="hit"><path d="${lower}" stroke="${CLAIM_COPPER}" stroke-width="1.6" stroke-dasharray="4 4" fill="none"/><circle cx="${n(l.x)}" cy="${n(l.end)}" r="3" fill="${CLAIM_COPPER}"/></g>`;
    } else {
      fall += `M${n(l.x)} 0V${n(l.end * fallen)}`;
      if (fallen === 1) dots += `<circle cx="${n(l.x)}" cy="${n(l.end)}" r="2.1"/>`;
    }
    if (settled && !stillPage() && V.through < .5 && j % 3 === 1) rain += `<line x1="${n(l.x)}" y1="0" x2="${n(l.x)}" y2="${n(l.end)}" style="--e:${n(-l.end)};animation-duration:${n(5 + drawRandom(l.i + 9) * 5)}s;animation-delay:${n(drawRandom(l.i + 3) * -9)}s"/>`;
  });
  return `<path d="${fall}" stroke="${quiet ? '#d6d0c3' : CLAIM_GREY}" stroke-width="1" fill="none"/><g fill="${quiet ? '#ece7db' : '#d9d2c2'}" stroke="${quiet ? '#c4beb1' : '#6d675c'}" stroke-width=".8">${dots}</g>` +
    drawGroup(1 - V.through * 2.5, inside + drawGroup(1 - V.ira, `<path d="${behind}" stroke="${CLAIM_GREY}" stroke-width="1" fill="none"/>`)) + drawGroup(1 - crossing, missed) + drawGroup(crossing, hits) + (rain ? `<g class="rain">${rain}</g>` : '') +
    drawGroup(V.through < .5 ? V.claims * 2.5 - 1.5 - V.through * 4 : 0, namedClaims(G, scene, lines));
}

/* A few of the falling claims, by name, along the top. */
function namedClaims({ W, lab, told, top }, { says }, lines) {
  let s = '', past = -9;
  for (const [at, words] of says.falling || []) {
    const l = lines.reduce((a, b) => Math.abs(b.x - at * W) < Math.abs(a.x - at * W) ? b : a), w = textWidth(words, lab, 'label');
    if (l.x < past || l.x + w + 14 > W) continue;
    past = l.x + w + 24;
    const to = l.end - (l.end - top) * (l.hits || 0);   // one that reaches the money goes on in copper
    s += `<path d="M${drawNum(l.x)} 0V${drawNum(to)}" stroke="#47433c" stroke-width="1.5"/><rect x="${drawNum(l.x + 3)}" y="${drawNum(told)}" width="${drawNum(w + 13)}" height="${drawNum(lab * 1.6)}" fill="#fffdf8"/><text class="lab" x="${drawNum(l.x + 9)}" y="${drawNum(told + lab * 1.1)}">${words}</text>`;
  }
  return s;
}

/* The claims that aren't an ordinary creditor's, falling into both buildings as far as shown, 0 to 1. Each ends on the
   money, or on the floor where there is none. Their names are drawn after all the lines: in a narrow building one name
   reaches the next claim's line, which then stops short of it. */
function throughSvg(G, scene, shown) {
  const { dx, dy, k, plan, ira, ground, mh, top, roofY, lab } = G, n = drawNum;
  if (shown <= .01) return '';
  let s = '', names = '';
  for (const b of [plan, ira]) for (const { at, words, low, stateDecides } of scene.says.through || []) {
    const full = k * (b === plan ? scene.amt.rollover : scene.total), x = b.in + b.w * at + dx * .5, from = lab * (low ? 3.1 : 1.45);
    const to = from + (ground + dy * .5 - (b.w * at < full ? mh : 0) - from) * shown, dash = stateDecides && b === ira ? ' stroke-dasharray="7 5"' : '';
    const piece = (y1, y2, lit) => to > y1 ? `<path${lit ? ' class="lit"' : ''} d="M${n(x)} ${n(y1)}V${n(Math.min(to, y2))}" stroke="${lit ? CLAIM_LIT : CLAIM_COPPER}" stroke-width="2.4" fill="none"${dash}/>` : '';
    // Coming in from the back edge, a line crosses the roof's top as far as the middle, over one bay or more.
    const bays = b === plan ? [{ b: 0, st: 'on' }] : stateBays(scene), depth = q => (x - b.in - q.b * k) / dx;
    const cuts = [1, ...bays.slice(0, -1).map(depth).filter(e => e > .5 && e < 1).sort((p, q) => q - p), .5];
    s += piece(from, top + dy);
    cuts.slice(1).forEach((e, i) => {
      const mid = (cuts[i] + e) / 2, bay = bays.find(q => depth(q) < mid) || bays[bays.length - 1];
      s += piece(top + dy * cuts[i], top + dy * e, bay.st === 'on');
    });
    s += piece(roofY, Infinity);
    if (shown > .98) s += `<circle class="reach" data-house="${b === plan ? 'plan' : 'ira'}" cx="${n(x)}" cy="${n(to)}" r="4" fill="${CLAIM_COPPER}"/>`;
    names += `<text class="lab cu halo" x="${n(x)}" y="${n(from - lab * .4)}" text-anchor="middle" opacity="${Math.max(0, shown * 2 - 1).toFixed(2)}">${words}</text>`;
  }
  return s + names;
}

/* The words: the buildings' names, the amounts and the answers, and what stands beside the second roof and the crossing. */
function wordsSvg(G, scene, V) {
  const { rem, dx, dy, k, plan, ira, ground, zone, bh, mh, t2, top2, lab, way } = G, { amt, says } = scene, n = drawNum;
  const name = (x, [called, law]) => `<text class="nm" x="${n(x)}" y="${n(ground + rem * 2)}">${called}</text><text class="sub" x="${n(x)}" y="${n(ground + rem * 3.5)}">${law}</text>`;
  let s = (says.plan ? name(plan.x0, says.plan) : '') + (says.ira ? drawGroup(V.ira, name(ira.x0, [says.ira, escHtml(briefName(scene.rec)) + ' law'])) : '');
  const all = amt.rollover * k, sum = shortMoney(amt.rollover), fit = [1.9, 1.55, 1.25].map(v => v * rem).find(v => textWidth(sum, v) < all - rem * .7);
  if (all && fit) s += drawGroup(1 - V.move * 8, `<text class="amt" data-of="rollover" x="${n(plan.in + dx * .2 + all / 2)}" y="${n(ground - mh / 2 + dy * .2 + fit * .33)}" font-size="${n(fit)}" text-anchor="middle">${sum}</text>`);
  s += drawGroup(Math.min((V.move - .8) * 5, 1 - V.add * 5), G.labels.rollover.svg);
  s += drawGroup(Math.min((V.add - .8) * 5, 1 - V.federal * 5, 1 - V.through * 5), G.labels.all.svg) + drawGroup((V.federal - .8) * 5, G.labels.federal.svg);
  s += drawGroup((V.federal - .8) * 5, (says.federal || []).map((w, i) => `<text class="lab halo" x="${n(ira.x0 - rem * .7)}" y="${n(top2 + t2 / 2 + lab * (i * 1.15 - .2))}" text-anchor="end">${w}</text>`).join(''));
  // Which way the money crosses: the name of it between the buildings, and under them who the check is made out to.
  const x = (plan.x1 + ira.x0) / 2, y = way.y + dy * .8 - rem * .8, low = ground + Math.max(zone * .55, rem * 3.6);
  const crossed = (kind, shown, tone, line) => !says[kind] ? '' : drawGroup(shown * 2 - 1, says[kind].name.map((w, i, all) => `<text class="lab ${tone} halo" data-way="${kind}" x="${n(x + dx * .35)}" y="${n(y - lab * 1.15 * (all.length - 1 - i))}" text-anchor="middle">${w}</text>`).join('') +
    `<path d="M${n(x)} ${n(ground + 4)}V${n(low + lab * .25)}" stroke="${line}" stroke-width="1.2" fill="none"/><text class="lab ${tone}" data-way="${kind}" x="${n(x)}" y="${n(low + lab * 1.35)}" text-anchor="middle">${says[kind].check}</text>`);
  return s + crossed('covered', V.pass, 'go', '#b98f42') + crossed('open', V.out, 'cu', CLAIM_COPPER);
}
