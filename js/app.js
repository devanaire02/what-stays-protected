/* What Stays Protected: what every part of the page uses. The scripts are plain ones that share their globals, in the order
   index.html has them. */

/* Text placed into HTML or SVG markup. */
function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ---------- Words and figures, as strings ---------- */

/* A gold label in capitals, from plain text. The letter in 401(k), 403(b) and the like stays small. */
function kickerLine(text) {
  return `<p class="kicker"><span>${escHtml(text).replace(/(\d\()([a-z])(?=\))/g, '$1<span class="low">$2</span>')}</span></p>`;
}

/* A gold kicker over one plain statement, then a line or two. kicker is plain text; statement and lede are markup, so
   <b> can mark a fact to remember. */
function headline(kicker, statement, lede) {
  return `<header class="head">${kickerLine(kicker)}<h1 class="stmt">${statement}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}</header>`;
}

/* A big figure for the panel. number is plain text and words is markup; tone is 'gold', 'copper' or left out.
   One of more than ten characters, eight digits and up, takes the smaller size (.long in css/site.css). of is for a
   figure made of the client's dollars, as made() has it. */
function fig(number, words, tone, of) {
  const long = String(number).length > 10 ? ' long' : '', color = tone === 'gold' || tone === 'copper' ? ' ' + tone : '';
  return `<div class="fig"><div class="n${long}${color}"${of ? ` data-of="${of}"` : ''}>${escHtml(number)}</div><p>${words}</p></div>`;
}

/* A figure made of the client's dollars. of says what it's made of: 'rollover', 'added+afterTax', or 'added+afterTax-cap'
   for what's past the cap. A figure for part of one kind has data-split, the kind, instead. Nothing here reads
   either: they say in the page itself what each figure is made of. */
function made(of, dollars) { return `<span data-of="${of}">${usd(dollars)}</span>`; }
/* '2028-07-01' as July 1, 2028. */
function longDate(day) {
  const [y, m, d] = day.split('-');
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}
/* Plain text as markup in which a section or publication number never breaks across two lines: \u2060 joins what's on
   either side of it. */
function wholeNumbers(words) { return keepSections(escHtml(words)).replace(/(?<=[\dA-Z]-|\))(?=[\dA-Z(])/g, '\u2060'); }
/* A citation that opens its source in a new tab. name is what a screen reader says, where the words alone aren't enough. */
function link(words, url, name = words) {
  return `<a href="${escHtml(url)}" target="_blank" rel="noopener"${name === words ? '' : ` aria-label="${escHtml(name)}"`}>${wholeNumbers(words)}</a>`;
}
/* A federal rule's citation, as its link: id is its name in data/federal.js. */
function fedCite(id) { return link(FED[id].cite, FED[id].url); }
/* A state's citation in parts, in its own order: { words } is plain text, and { words, url, name } opens a section. Each
   section with an address of its own (also) says which words are its link. The main address takes what's left that names a
   section, without the "and", "to", comma or semicolon beside it. */
function citeParts({ cite, url, also = [] }) {
  const parts = []; let from = 0;
  const leave = to => {
    const [, before, words, after] = /^((?:[\s,;]|and\b|to\b)*)(.*?)((?:[\s,;]|\band|\bto)*)$/.exec(cite.slice(from, to));
    // The code's name is in front of the first section only, so a later one says it too
    if (/\d/.test(words)) parts.push({ words: before }, { words, url, name: from ? /^\D*/.exec(cite)[0] + words : words }, { words: after });
    else parts.push({ words: before + words + after });
  };
  for (const s of also.map(s => ({ ...s, at: cite.indexOf(s.words) })).sort((a, b) => a.at - b.at)) {
    leave(s.at); parts.push({ words: s.words, url: s.url, name: s.cite }); from = s.at + s.words.length;
  }
  leave(cite.length);
  return parts.filter(p => p.words);
}
/* A state's citation wherever a page has it: once, with a link in it for each section. */
function statuteCite(rec) {
  return `<span class="statute-cite">${citeParts(rec).map(p => p.url ? link(p.words, p.url, p.name) : wholeNumbers(p.words)).join('')}</span>`;
}
/* The note beside any state's answer: another state's court may be the one that decides. */
function courtNote() {
  const words = 'The court where a creditor collects can apply its own state’s law, even if you live somewhere else';
  return `<p class="note">${words} (${link(FED.forum.cite, FED.forum.url)}).</p>`;
}
/* The note beside the federal cap, wherever a state's own cover is in the picture too. It's no question where the state's
   own statute has the same cap. */
function capNote(rec) {
  return `<p class="note">${rec.limit?.follows === 'cap' ? `${briefName(rec)}’s statute follows the federal rule, so the same cap applies.`
    : 'Courts haven’t settled whether the cap also limits an IRA protected by a state’s own statute.'}</p>`;
}
/* A statute's words over where they are. words is plain text, and cited is markup: statuteCite(rec) for a state's. */
function statuteQuote(words, cited) { return `<div class="say">“${escHtml(words)}”<span class="cite">${cited}</span></div>`; }
/* When a state's words were read and, unless whole is false, where from if it wasn't the state's own site. */
function statuteRead(rec, whole = true) {
  return `<div class="src">Statute read ${longDate(rec.read)}.${whole && rec.copyNote ? ' ' + wholeNumbers(rec.copyNote) : ''}</div>`;
}
/* The states' codes in the order of their names. */
function statesByName() { return Object.keys(STATES).sort((a, b) => STATES[a].name.localeCompare(STATES[b].name)); }
/* A state's name inside a sentence or a heading. The picker, All states and a state's own title have its full name. */
function briefName(rec) { return rec.name === 'District of Columbia' ? 'D.C.' : rec.name; }
/* Words that end a sentence. Some already have their full stop, as D.C. does. */
function fullStop(words) { return words.endsWith('.') ? words : words + '.'; }
/* What a state does with one kind of money in an IRA, for a page that doesn't draw the bands: { label, why, limited }, why as
   markup. Over a dollar limit (limited), the reason is the limit: the record's own sentence is about an IRA within it. */
function kindAnswer(code, kind, amt) {
  const rec = STATES[code], limit = limitOn(code)?.amount ?? rec.limit?.amount, label = limitLabel(rec, kind, mixedKinds(amt), amt, limit),
    limited = label.startsWith('Covered up to');
  return { label, limited, why: !limited ? datedWords(code, rec.kinds[kind].why)
    : (rec.limit.spares ? `Contributions and after-tax money share one cap, ${usd(limit)}, and this IRA has more than that. ${rec.limit.past}`
    : `The limit, ${usd(limit)}, takes in every kind of dollar, and this IRA is over it.`) + (lateLimit(code) && ' ' + lateLimit(code)) };
}
/* ---------- Figures that change ---------- */

/* A line of its own in the panel, if there's anything to say. */
function noteOf(words) { return words && `<p class="note">${words}</p>`; }
/* How long a dated figure holds, and that nothing newer is in, once it has run out. */
function holds(figure) { return `through ${longDate(figure.until)}${figure.stale ? '; the new figure isn’t in yet' : ''}`; }
/* That as a sentence of its own, only for a figure that has run out. whose names it where it isn't right above. */
function lateLine(figure, whose) {
  return !figure?.stale ? '' : whose ? `${usd(figure.amount)} was ${whose} ${holds(figure)}.` : `That figure ran ${holds(figure)}.`;
}
function lateCap() { return lateLine(capOn(), 'the federal cap'); }
/* For the limit a state's roof is drawn with: its own, or the cap where it follows that. */
function lateLimit(code) { return STATES[code].limit?.follows === 'cap' ? lateCap() : lateLine(limitOn(code), `${briefName(STATES[code])}’s limit`); }
/* A record's words with their figures, and after them that one of those has run out. */
function datedWords(code, words) {
  const late = words.includes('{cap}') ? lateCap() : words.includes('{limit}') ? lateLimit(code) : '';
  return fillFigures(code, words) + (late && ' ' + late);
}
/* A state's short answer: a few large words or a figure, the rest of the sentence, and its color. */
function shortAnswer(code) {
  const { big, small } = STATES[code], late = big === '{limit}' ? lateLine(limitOn(code)) : '';
  return [fillFigures(code, big), datedWords(code, small) + (late && ' ' + late), answerTone(code)];
}
/* What's known about dollars past the state's limit, once there are some: those are the bands that don't have their own
   kind's answer. Only a record whose words elsewhere don't cover it has this. */
function pastLimit(rec, bands) { return rec.limit?.past && bands.some(b => b.st !== rec.kinds[b.kind].st) ? rec.limit.past : ''; }
/* What a state's law still lets reach an IRA. Some answers open by saying there's nothing to underline, which is for the
   chapter where the statute's words are marked. */
function stillReaches(rec) { return rec.answers[1][1].replace(/^[^.]*\bunderline\. /, ''); }
/* The claims for unpaid tax, the same in every state. */
var TAX_CLAIMS = 'The IRS can levy a plan or an IRA. In many states, the tax department can reach an IRA too.';
/* A state's answer about another kind of account, in full: the values of others[…].is in data/states.js. */
var OTHER_ANSWERS = { yes: 'Covered', no: 'Not covered', silent: 'The statute isn’t clear', split: 'Courts disagree' };
/* Where such an answer comes from, as markup. A part opens its source when that page is on file: one of the state's cases,
   something else the record cites (more), a federal rule cited the same way, or a section of its statute: the one that
   rec.url opens or one of the others (also). Two sections in one part are two links, or one if only the first is on file. */
function sourceLinks(rec, src) {
  const plain = s => s.replace('§§', '§'), cite = plain(rec.cite);
  // The state's code as it's cited, such as "Va. Code § ", and the section on the page: the one in its address, or the first cited.
  const code = /^(?:.*?§ |(?:\d+ )?\D*)/.exec(cite)[0], cited = cite.slice(code.length).replace(/\([^)]*\)/g, '').split(/[,; ]+/).filter(n => /^\d/.test(n));
  const page = cited.find(n => rec.url.includes(n)) ?? cited[0];
  const { cases, more = [], also = [] } = rec;
  // The page of a section that isn't the first: the list may have it whole where the source names a subsection.
  const pageOf = words => [...also, ...more].find(m => m.cite === words || m.cite === words.replace(/\(.*/, ''))?.url;
  return src.split('; ').map(words => {
    // A decision by its name, which the list may have in full where this has it short: up to its citation, without an abbreviated last word.
    const name = words.split(/[,(]/)[0].trim().replace(/ \S+\.$/, '');
    const found = [...cases, ...more].find(c => c.name?.includes(name)) ?? [...more, ...Object.values(FED)].find(f => f.cite === words);
    if (found) return link(words, found.url);
    const [first, second] = words.split(/ and (?=\d)/), section = plain(first).startsWith(code) ? plain(first).slice(code.length).split(/[(, ]/)[0] : '';
    // Missouri puts a subsection after a full stop: 513.430.1 is in 513.430.
    const own = section === page || (page.includes('.') && section.startsWith(page + '.'));
    const part = (words, url) => url ? link(words, url) : wholeNumbers(words);
    return part(first, own ? rec.url : pageOf(plain(first))) + (second ? ' and ' + part(second, pageOf(code + second)) : '');
  }).join('; ');
}
/* The two buildings' names, and the law over the first one, for housesScene in js/draw.js. */
var HOUSE_NAMES = { plan: ['Your 401(k)', 'Federal law'], ira: 'Your rollover IRA' };
/* The names of the three kinds of dollar, in full. A picture with less room has shorter ones, KIND_WORDS in js/draw.js. */
var KIND_NAMES = { rollover: 'Rolled over from a 401(k)', added: 'Contributions and growth', afterTax: 'After-tax money' };
/* Which of them the growth goes with. */
var KINDS_NOTE = 'Growth on the rollover goes with the rollover. Any other growth goes with contributions. After-tax money is only what you put in.';

/* The state picker. One listener below answers every copy of it, wherever it's drawn. */
function stateSelect() {
  const options = statesByName().map(code =>
    `<option value="${code}"${code === Choice.state ? ' selected' : ''}>${escHtml(STATES[code].name)}</option>`).join('');
  return `<label class="pick"><span>Your state</span><select name="state">${options}</select></label>`;
}

/* Puts new words in a box and fades them in. The promise settles when the fade is over, so a step can wait for it. With
   nothing to wait for it settles at once: under reduced motion (css/site.css), or in a box that's hidden or off the
   page. A fade cut short, by newer words or by its box going, counts as over. */
function fadeIn(box, html) {
  box.innerHTML = html;
  box.classList.remove('fade'); void box.offsetWidth; box.classList.add('fade');
  // Only the fade itself: other motion inside the words may never end.
  const fades = [...box.children].flatMap(e => e.getAnimations()).filter(a => a.animationName === 'fade');
  return Promise.all(fades.map(a => a.finished.catch(() => {}))).then(() => {});
}

/* ---------- Chapters and views ---------- */

/* Chapter scripts register here: CHAPTERS[id] = { id, title, steps: [{ label }], render(ctx, step, from) → Promise }.
   Steps count from 0. from is -1 on arrival, and the step itself when the same step is drawn again.
   ctx is { page, panel }, the two boxes to draw into. ctx.alone, on a printed page, asks for the chosen state by itself.
   VIEWS holds the light pages with no steps: { render(ctx, 0, from) }. */
var CHAPTERS = {};
var VIEWS = {};
var CHAPTER_ORDER = ['move', 'state', 'add', 'keep'];

/* A chapter's name, as its tab shows it. */
function chapterName(id) { return document.querySelector(`#tabs [data-open="${id}"]`).textContent.trim(); }

/* Puts the window at a place at once. Chrome goes on easing a turn of the wheel, or a key that scrolls, for up to half a
   second, from wherever a script has put the page meanwhile. So for that long each scroll nobody asked for is undone,
   within a frame or so: while Chrome is still easing, the page is drawn 1 to 5 px off in some frames, and then rests in the
   right place. The next thing the user does, the wheel included, sets the page free. */
let pushed = -1e9, landed = null;    // when the user last scrolled; and { top, at, until }
function land(top) {
  scrollTo({ top, behavior: 'instant' });
  landed = { top: scrollY, at: performance.now(), until: pushed + 700 };
}
if (typeof document !== 'undefined') {
  addEventListener('scroll', () => {
    if (landed && performance.now() < landed.until && Math.abs(scrollY - landed.top) > .5) scrollTo({ top: landed.top, behavior: 'instant' });
  });
  for (const own of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(own, e => {
    if (own === 'wheel') pushed = performance.now();
    // A turn made just before the page was put there may be heard only after it. That one is still held.
    if (own === 'wheel' && landed && e.timeStamp < landed.at) landed.until = pushed + 700; else landed = null;
  }, { capture: true, passive: true });
  // Heard last: a key that moves a step (js/present.js) doesn't scroll the page.
  addEventListener('keydown', e => {
    if (!e.defaultPrevented && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) pushed = performance.now();
  });
}

/* Every arrival, in Present or out of it, starts at the top of the window, closes the drawer and draws into a pair of
   new, empty boxes. A chapter still moving when its page is left goes on drawing into its own boxes, which are off the
   page by then, so nothing old can show on the new page. */
function freshBoxes() {
  land(0);
  if (typeof closeDrawer === 'function') closeDrawer();
  const box = (id, name) => {
    const e = document.createElement('div'), home = document.getElementById(id);
    e.className = name; home.replaceChildren(e); home.scrollTop = 0;
    return e;
  };
  return { page: box('page', 'pagebox'), panel: box('panel', 'panelbox') };
}

/* Drawing replaces the controls in the boxes. The one the keyboard was on, found again by its name, gets the focus back,
   so a state can be chosen with the arrow keys without the next press moving the steps. A chapter may replace them once
   more before it settles, so the focus is given back then too, unless the user has left the control meanwhile. */
let userLeft = 0;          // how often the user has left a control, or pressed anywhere but on it (counted below)
function keepFocus(ctx, draw) {
  const was = document.activeElement, name = was && was.name && (ctx.page.contains(was) || ctx.panel.contains(was)) ? was.name : null;
  const back = () => {
    if (!name || document.activeElement !== document.body) return;
    const again = [ctx.page, ctx.panel].map(b => b.querySelector(`[name="${CSS.escape(name)}"]`)).find(Boolean);
    if (again) again.focus({ preventScroll: true });
  };
  const drawn = new Promise(done => done(draw()));   // a drawing that throws rejects, like one that fails later
  back();
  const before = userLeft;
  return drawn.finally(() => { if (userLeft === before) back(); });
}

/* Marks the view: css/site.css reads body[data-view], and the tab (or the footer's link) that opens it is current. */
function markView(id) {
  document.body.dataset.view = id;
  document.querySelectorAll('#tabs [data-open], .foot [data-open]').forEach(b => {
    if (b.dataset.open === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
}

/* Any view by name, outside Present: 'start', 'sources', or a chapter at its first step. */
function showView(id) {
  return CHAPTERS[id] ? Present.show(CHAPTERS[id], 0, false) : Present.showLight(id, VIEWS[id]);
}

/* ---------- The page ---------- */

/* The seal: three rosette rings (radii 46, 36, 26; 12 lobes; amplitude 5; alternating phase). */
function drawSeal(svg) {
  svg.innerHTML = [46, 36, 26].map((r, ring) => {
    let d = '';
    for (let k = 0; k <= 720; k++) {
      const a = k / 720 * Math.PI * 2, z = r + 5 * Math.cos(12 * a + ring * Math.PI);
      d += (k ? 'L' : 'M') + (z * Math.cos(a)).toFixed(1) + ' ' + (z * Math.sin(a)).toFixed(1);
    }
    return `<path d="${d}"/>`;
  }).join('');
}

/* A picker that was opened with the mouse and closed again without a choice still has the focus, though nobody is using
   it. Its keys go to the steps, or the next → would change the state instead. */
let pickerPressed = null;   // the one last pressed with the mouse
function pickerIdle(select) { return select === pickerPressed && CSS.supports('selector(:open)') && !select.matches(':open'); }

if (typeof document !== 'undefined') {
  // Anything with data-open opens that view: the logo, the tabs, the footer's Sources, and buttons a chapter draws.
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-open]');
    if (!b) return;
    e.preventDefault(); letGo(e, b);
    showView(b.dataset.open);
  });

  // The state picker. A choice made with the mouse gives the focus up, so a clicker works again straight away.
  let byKey = false;
  document.addEventListener('pointerdown', e => {
    const on = document.activeElement;
    if (!on || on === document.body || !on.contains(e.target)) userLeft++;
    byKey = false; pickerPressed = e.target.closest('.pick select');
  }, true);
  document.addEventListener('keydown', () => { byKey = true; }, true);
  document.addEventListener('change', e => {
    if (!e.target.matches('.pick select[name="state"]')) return;
    if (!byKey) e.target.blur();
    Choice.setState(e.target.value);
    Present.redraw();
  });
  // A control loses the focus when the user leaves it and also when a redraw removes it. Only a control the user left is
  // still on the page a moment later. (One that has the focus still is in a window that was left, not left itself.)
  document.addEventListener('focusout', e => queueMicrotask(() => {
    if (e.target.isConnected && document.activeElement !== e.target) userLeft++;
  }));
  Choice.on(() => document.querySelectorAll('.pick select[name="state"]').forEach(s => { s.value = Choice.state; }));

  document.addEventListener('DOMContentLoaded', () => {
    drawSeal(document.getElementById('seal'));
    // The footer's year is today's; the one written in index.html stays if this never runs.
    document.querySelector('.foot .year').textContent = new Date().getFullYear();
    document.fonts.ready.then(() => showView('start'));   // pictures measure their words, so the fonts come first
  });
}

/* A button pressed with the mouse gives the focus up. Otherwise the next Space would press it again instead of moving on. */
function letGo(e, button) { if (e.detail) button.blur(); }
