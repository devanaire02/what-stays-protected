/* ===================== DATED FIGURES =====================
   Two kinds of figure change on a set date: the federal bankruptcy cap on IRA money, and a state's indexed limit.
   PROT_BUILT is the page's own copy of the published file (PROT_URL), every period, so the page always opens. PROT is what's
   in use: that copy, with the published file over it once pull() has it. Nothing else on the page may type these numbers. */
var PROT_BUILT = {
  cap: [
    { amount: 1245475, from: '2013-04-01', until: '2016-03-31', lastVerified: '2026-12-22',
      source: '11 U.S.C. §522(n) as adjusted under §104; Judicial Conference of the U.S. notice, 78 FR 12089 (Feb. 21, 2013)' },
    { amount: 1283025, from: '2016-04-01', until: '2019-03-31', lastVerified: '2026-12-22',
      source: '11 U.S.C. §522(n) as adjusted under §104; Judicial Conference of the U.S. notice, 81 FR 8748 (Feb. 22, 2016)' },
    { amount: 1362800, from: '2019-04-01', until: '2022-03-31', lastVerified: '2026-12-22',
      source: '11 U.S.C. §522(n) as adjusted under §104; Judicial Conference of the U.S. notice, 84 FR 3488 (Feb. 12, 2019)' },
    { amount: 1512350, from: '2022-04-01', until: '2025-03-31', lastVerified: '2026-12-22',
      source: '11 U.S.C. §522(n) as adjusted under §104; Judicial Conference of the U.S. notice, 87 FR 6625 (Feb. 4, 2022)' },
    { amount: 1711975, from: '2025-04-01', until: '2028-03-31', lastVerified: '2026-12-22',
      source: '11 U.S.C. §522(n) as adjusted under §104; Judicial Conference of the U.S. notice, 90 FR 8941 (Feb. 4, 2025)' }
  ],
  states: {
    ME: [
    { amount: 1000000, from: '2017-11-01', until: '2021-10-17', lastVerified: '2026-12-22',
      source: '14 M.R.S. §4422(13-A), as enacted by PL 2017, c. 177, §4 (general effective date November 1, 2017)' },
    { amount: 1054550, from: '2021-10-18', until: '2024-10-23', lastVerified: '2026-12-22',
      source: '14 M.R.S. §4422(13-A), as amended by PL 2021, c. 382, §2 (general effective date October 18, 2021)' },
    { amount: 1242600, from: '2024-10-24', until: '2027-03-31', lastVerified: '2026-12-22',
      source: '14 M.R.S. §4422(13-A), adjusted every three years under the last paragraph of §4422; Maine Supreme Judicial Court, Administrative Order JB-24-02 (effective Oct. 24, 2024)' }
    ],
    MN: [
    { amount: 69000, from: '2012-07-01', until: '2018-06-30', lastVerified: '2026-12-22',
      source: 'Minn. Stat. §550.37, subd. 24, indexed under subd. 4a; Minnesota Commerce Department, Historic Adjustments table (June 25, 2026)' },
    { amount: 72000, from: '2018-07-01', until: '2020-06-30', lastVerified: '2026-12-22',
      source: 'Minn. Stat. §550.37, subd. 24, indexed under subd. 4a; Minnesota Commerce Department, Historic Adjustments table (June 25, 2026)' },
    { amount: 75000, from: '2020-07-01', until: '2022-06-30', lastVerified: '2026-12-22',
      source: 'Minn. Stat. §550.37, subd. 24, indexed under subd. 4a; Minnesota Commerce Department, Historic Adjustments table (June 25, 2026)' },
    { amount: 78000, from: '2022-07-01', until: '2024-06-30', lastVerified: '2026-12-22',
      source: 'Minn. Stat. §550.37, subd. 24, indexed under subd. 4a; Minnesota Commerce Department, Historic Adjustments table (June 25, 2026)' },
    { amount: 81000, from: '2024-07-01', until: '2026-06-30', lastVerified: '2026-12-22',
      source: 'Minn. Stat. §550.37, subd. 24, indexed under subd. 4a; Minnesota Commerce Department, Historic Adjustments table (June 25, 2026)' },
    { amount: 84000, from: '2026-07-01', until: '2028-06-30', lastVerified: '2026-12-22',
      source: 'Minn. Stat. §550.37, subd. 24, indexed under subd. 4a; Minnesota Commerce Department, Official Notice, State Register vol. 50, no. 52 (June 29, 2026)' }
    ]
  }
};
/* ========================================================== */

var PROT = PROT_BUILT;
var PROT_URL = 'https://devanaire02.github.io/figures/creditor-protection.json', PROT_KEY = 'wsp-figures';
var protUsed = 'built-in';   // which copy is in use: 'built-in', 'saved' or 'published'

/* Dollars, the way the page writes them. */
function usd(n) { return '$' + n.toLocaleString('en-US'); }
/* Where a figure comes from, as shown: the shared file has no space after a section sign, and the rest of the page does. */
function sourceWords(f) { return f.source.replace(/§(?=[^\s§])/g, '§ '); }
/* A section sign keeps to its number, so no line ends on one. */
function keepSections(words) { return String(words).replace(/(?<=§) /g, '\u00a0'); }

/* ---------- Which figure is in force ---------- */

/* 'YYYY-MM-DD' where the page is being read. Days in that form compare as strings. */
function dayOf(d) { return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); }
function today() { return dayOf(new Date()); }

/* The last period that has started, or the first before any has. stale: it has run out and no newer one is in. */
function periodOn(list, day) {
  const p = list.filter(x => x.from <= day).pop() || list[0];
  return { amount: p.amount, from: p.from, until: p.until, stale: day > p.until };
}
function capOn(day = today()) { return periodOn(PROT.cap, day); }
/* A state's own dollar limit, if it changes on a schedule. One that follows the federal cap is always the cap. */
function limitOn(code, day = today()) {
  if (Object.hasOwn(STATES, code) && STATES[code].limit?.follows === 'cap') return capOn(day);
  return Object.hasOwn(PROT.states, code) ? periodOn(PROT.states[code], day) : null;
}

/* A record's words, as the page shows them: the figures for that day in place of {cap} and {limit}. A limit that never
   changes is only in the record; with no figure anywhere the words say "the limit", never a brace. */
function fillFigures(code, words, day = today()) {
  return keepSections(words).replace(/\{(cap|limit)\}/g, (_, what) => {
    if (what === 'cap') return usd(capOn(day).amount);
    const n = limitOn(code, day)?.amount ?? (Object.hasOwn(STATES, code) ? STATES[code].limit?.amount : null);
    return n ? usd(n) : 'the limit';
  });
}

/* A state's short answer (big, in its record) is gold when the rolled-over money is covered, by a limit or without one. */
function answerTone(code) { return STATES[code].kinds.rollover.st === 'on' ? 'gold' : ''; }

/* ---------- Taking a newer copy ---------- */

/* A real day, written YYYY-MM-DD; after is how many days later to give instead. */
function protDay(s, after = 0) {
  const m = typeof s === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
  if (d.toISOString().slice(0, 10) !== s) return null;
  d.setUTCDate(d.getUTCDate() + after);
  return d.toISOString().slice(0, 10);
}

function protPeriod(p) {
  return !!p && typeof p === 'object' && Number.isInteger(p.amount) && p.amount > 0 && p.amount < 1e8 &&
    !!protDay(p.from) && !!protDay(p.until) && !!protDay(p.lastVerified) && p.from <= p.until &&
    typeof p.source === 'string' && !!p.source.trim() && !/[<>]/.test(p.source);
}

/* Whether an amount could be the next one after another, or the same one put right: from .8 of it to twice it. A digit too
   many or too few isn't. */
function protNear(amount, other) { return amount * 5 >= other * 4 && amount <= other * 2; }

/* One run of periods, in date order, each starting the day after the one before; anything else is null. */
function protList(list) {
  if (!Array.isArray(list) || !list.length || !list.every(protPeriod)) return null;
  const out = list.map(({ amount, from, until, lastVerified, source }) => ({ amount, from, until, lastVerified, source }))
    .sort((a, b) => a.from < b.from ? -1 : 1);
  return out.every((p, i) => !i || p.from === protDay(out[i - 1].until, 1) && protNear(p.amount, out[i - 1].amount)) ? out : null;
}

/* The built-in periods with the published ones over them. Where the two cover the same days the published one is used, unless
   the built-in one was checked later. null means one of them is out of range, or the result wouldn't be one unbroken run. */
function protJoin(built, published) {
  const both = (a, b) => a.from <= b.until && b.from <= a.until;
  const used = published.filter(p => !built.some(b => both(p, b) && b.lastVerified > p.lastVerified));
  const near = p => { const was = built.filter(b => both(p, b)); return !was.length || was.some(b => protNear(p.amount, b.amount)); };
  return used.every(near) ? protList([...built.filter(b => !used.some(p => both(p, b))), ...used]) : null;
}

/* What the page would use with this document over its built-in copy. It's taken whole: null if any part is unsound. */
function protWith(doc) {
  if (!doc || typeof doc !== 'object' || !doc.states || typeof doc.states !== 'object' || Array.isArray(doc.states)) return null;
  const join = (built, list) => { const sound = protList(list); return sound && protJoin(built, sound); };
  const cap = join(PROT_BUILT.cap, doc.cap), states = { ...PROT_BUILT.states };
  // A state with no built-in figure is taken too.
  for (const [code, list] of Object.entries(doc.states))
    if (!/^[A-Z]{2}$/.test(code) || !(states[code] = join(PROT_BUILT.states[code] ?? [], list))) return null;
  return cap && { cap, states };
}

/* Storage can be missing or refuse, at any step. */
function protSave(doc) { try { localStorage.setItem(PROT_KEY, JSON.stringify(doc)); } catch {} }
function protSaved() { try { return protWith(JSON.parse(localStorage.getItem(PROT_KEY))); } catch { return null; } }

/* Asks once for the published file, and draws the page again if it changes anything. A sound file is saved whole, in place of
   the last one, and the saved one is used only when the request fails or what comes back isn't sound. So a figure put right
   there is right here on the next visit. Never throws. A drawing that fails is its own error, reported as one; the new
   figures are in. */
async function pull(fetchFn, timeoutMs = 4000) {
  let next = null, timer;
  try {
    const get = fetchFn || fetch, ctl = new AbortController();
    const stop = new Promise((_, no) => { timer = setTimeout(() => { ctl.abort(); no(new Error('timed out')); }, timeoutMs); });
    const r = await Promise.race([get(PROT_URL, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctl.signal }), stop]);
    if (r && r.ok) { const doc = await Promise.race([r.json(), stop]); next = protWith(doc); if (next) { protUsed = 'published'; protSave(doc); } }
  } catch {}
  clearTimeout(timer);
  if (!next && (next = protSaved())) protUsed = 'saved';
  const changed = next && JSON.stringify(next) !== JSON.stringify(PROT);
  if (changed) PROT = next;
  if (changed && typeof Present !== 'undefined') new Promise(done => done(Present.redraw())).catch(e => console.error(e));
  return { used: protUsed };
}

/* Once the page is there to be drawn again. */
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => { pull(); });
