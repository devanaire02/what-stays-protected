/* Sources: where everything on the page comes from, and when it was read. The federal rules first, with the state rules used
   as examples after them, then the figures that change by date, then every state's statute, cases and anything else it
   cites. Where it is written stands on the left, what it says on the right. A list beside them goes to any state, and the
   chosen one is always one click away. */
(() => {
  // The federal rules in the order the money meets them, each with what it's about. The rules on one page are kept
  // together, so its link is there once.
  const RULES = [
    ['The plan', { plan: 'Money in a plan', qdro: 'A divorce order', ownerOnly: 'A plan with no employees', planLevy: 'A federal tax levy on a plan' }],
    ['The crossing', { directCheck: 'A direct rollover, and a check made out to the IRA',
      withheld: 'An indirect rollover: the 20% withheld', sixtyDays: 'An indirect rollover: the 60 days', form8606: 'The form for after-tax contributions',
      backToPlan: 'What can go back to a plan', pretaxFirst: 'Which dollars go back', form5498: 'The form that shows a direct rollover', cashedOut: 'Money taken out in cash' }],
    ['The account', { ownDeals: 'Using the IRA for yourself', sepLevy: 'A SEP and a state’s own statute' }],
    ['A bankruptcy', { domicile: 'Which state’s exemptions you have', bankruptcy: 'Retirement money', rollover: 'Money that was rolled over', cap: 'The cap', stillOwed: 'Debts it can still be used for' }],
    ['What gets through', { taxLevy: 'A federal tax levy', supportFunds: 'Child support', fines: 'A criminal fine', clawback: 'Transfers before a bankruptcy' }]
  ];
  // The chapters use one state's rule, now and then, as an example of what many states have. Each one's state leads here too.
  const EXAMPLES = { stateLevy: 'MA', stateFraud: 'IL', stateUndone: 'IL', forum: 'CA', claimIt: 'CA' }, EXAMPLES_NAME = 'State rules used as examples';
  const EXAMPLES_ABOUT = { stateLevy: 'A state tax levy', stateFraud: 'Transfers under state law', stateUndone: 'Undoing such a transfer', forum: 'Which state’s law decides', claimIt: 'The time to claim an exemption' };
  // Two of them were read on somebody else's copy, as the federal code was (the line under that heading).
  const COPIES = { sepLevy: 'in the Caselaw Access Project’s public copy', claimIt: 'in California Public Law’s public copy' };

  const day = d => longDate(d).replace(/ /g, '\u00a0');   // a date never breaks across two lines
  const goTo = (at, words, cls) => `<button type="button" class="${cls}" data-goto="${at}">${words}</button>`;

  /* Where each page is linked: the last place it's used. A case listed in several states is linked in the one whose own
     law it's about, which comes last of them, and a state's case that is a federal rule here too is linked in its state. */
  function homes() {
    const at = new Map();
    for (const f of Object.values(FED)) at.set(f.url, EXAMPLES[f.id] ? 'examples' : 'federal');
    // What a state cites from somewhere else first, so a state that has the same case as its own keeps the link.
    for (const code of statesByName()) for (const m of STATES[code].more ?? []) at.set(m.url, code);
    for (const code of statesByName()) for (const url of [STATES[code].url, ...(STATES[code].also ?? []).map(s => s.url), ...STATES[code].cases.map(c => c.url)]) at.set(url, code);
    return at;
  }
  const linkedUnder = at => goTo(at, `Linked under ${at === 'examples' ? EXAMPLES_NAME : escHtml(briefName(STATES[at]))}`, 'there');
  /* A citation, as a link in the one place that has it and as words anywhere else, with the way to the link. */
  function cited(words, url, here, home) {
    const at = home.get(url);
    return at === here ? link(words, url) : `${wholeNumbers(words)} ${linkedUnder(at)}`;
  }
  /* One line of an entry: where it's written, and what it says. */
  const row = (from, what) => `<div class="rule-from"><div class="from">${from}</div><div class="what">${what}</div></div>`;

  /* ---------- The federal rules ---------- */

  /* The rules of a group, page by page: [url, [[id, what it's about], …]]. */
  function pages(rules) {
    const by = new Map();
    for (const [id, about] of Object.entries(rules)) by.set(FED[id].url, [...(by.get(FED[id].url) || []), [id, about]]);
    return [...by];
  }
  function pageRow([url, rules], home, here = 'federal') {
    const all = rules.map(([id]) => FED[id]), one = all.every(f => f.cite === all[0].cite), sameDay = all.every(f => f.checked === all[0].checked);
    // Several subsections of one section share its link, and each has its own number beside its words. So does its date, if they weren't all read on one day.
    const cite = one ? all[0].cite : all[0].cite.replace(/(§ [^(]+).*/, '$1');
    const read = id => `Read ${day(FED[id].checked)}${COPIES[id] ? ', ' + COPIES[id] : ''}.`;
    const beside = id => (one ? '' : ` <span>${wholeNumbers(FED[id].cite.slice(FED[id].cite.indexOf('§')))}</span>`) + (sameDay ? '' : ` <span class="when">${read(id)}</span>`);
    return row(`<p>${cited(cite, url, here, home)}</p>${sameDay ? `<p class="when">${read(rules[0][0])}</p>` : ''}`,
      rules.map(([id, about]) => `<div class="rule"><p><b>${about}</b>${beside(id)}</p><p class="quoted">“${escHtml(FED[id].words)}”</p></div>`).join(''));
  }
  function federalHtml(home) {
    return `<section class="fedlaw" data-at="federal"><h2 tabindex="-1">Federal rules and IRS pages</h2>
      <p class="about">The federal statutes and regulations were read in Cornell Law School’s public copy.</p>
      ${RULES.map(([name, rules]) => `<div class="group"><h3>${name}</h3>${pages(rules).map(page => pageRow(page, home)).join('')}</div>`).join('')}
      <div class="group" data-at="examples"><h3 tabindex="-1">${EXAMPLES_NAME}</h3>${Object.entries(EXAMPLES).map(([id, code]) =>
        pageRow([FED[id].url, [[id, `${EXAMPLES_ABOUT[id]}, in ${escHtml(STATES[code].name)}`]]], home, 'examples')).join('')}</div></section>`;
  }

  /* ---------- The figures ---------- */

  /* A figure's periods, newest first. The ones that share a source share one cell for it. */
  function figureHtml(name, list) {
    const rows = [...list].reverse(), now = periodOn(list, today()).from;
    const body = rows.map((f, i) => {
      const run = rows.slice(i).findIndex(g => g.source !== f.source), span = run < 0 ? rows.length - i : run;
      const source = i && rows[i - 1].source === f.source ? '' : `<td class="origin"${span > 1 ? ` rowspan="${span}"` : ''}>${wholeNumbers(sourceWords(f))}</td>`;
      return `<tr${f.from === now ? ' class="now"' : ''}><th scope="row">${usd(f.amount)}</th><td>${day(f.from)} to ${day(f.until)}</td><td>${day(f.lastVerified)}</td>${source}</tr>`;
    }).join('');
    return `<div class="group"><h3>${name}</h3><table><thead><tr><th scope="col">Amount</th><th scope="col">In force</th><th scope="col">Checked</th><th scope="col">Where it comes from</th></tr></thead><tbody>${body}</tbody></table></div>`;
  }
  function figuresHtml() {
    return figureHtml('The federal cap on IRA money in a bankruptcy', PROT.cap) +
      Object.keys(PROT.states).filter(code => STATES[code]).map(code => figureHtml(`${escHtml(STATES[code].name)}’s limit`, PROT.states[code])).join('');
  }

  /* ---------- The states ---------- */

  /* A state's decisions, its own cases first, each under the day it was read. */
  function decisionsHtml(code, home) {
    const rec = STATES[code], all = [...rec.cases.map(c => ({ ...c, read: rec.read, says: c.holds })), ...(rec.more ?? []).filter(m => m.name)];
    if (!all.length) return '<p class="when">No court decisions are listed.</p>';
    return [...new Set(all.map(c => c.read))].map(read => {
      const own = all.filter(c => c.read === read);
      return `<p class="when">Court ${own.length > 1 ? 'decisions' : 'decision'}, read ${day(read)}</p>` +
        own.map(c => `<div class="case"><p><b>${escHtml(c.name)}</b> <span>${cited(c.cite, c.url, code, home)}</span></p><p>${keepSections(escHtml(c.says))}</p></div>`).join('');
    }).join('');
  }
  function stateHtml(code, home) {
    const rec = STATES[code], sections = (rec.more ?? []).filter(m => !m.name);
    // An example that's a case of its own state is among its decisions already.
    const examples = Object.keys(EXAMPLES).filter(id => EXAMPLES[id] === code && home.get(FED[id].url) === 'examples');
    return `<section class="of" data-at="${code}"><h3 tabindex="-1">${escHtml(rec.name)}</h3>
      ${row(`<p>${statuteCite(rec)}</p>${statuteRead(rec)}`, decisionsHtml(code, home))}
      ${sections.map(m => row(`<p>${cited(m.cite, m.url, code, home)}</p><p class="when">Read ${day(m.read)}.</p>`, `<p>${keepSections(escHtml(m.says))}</p>`)).join('')}
      ${examples.map(id => row(`<p>${wholeNumbers(FED[id].cite)}</p>`, `<p>${EXAMPLES_ABOUT[id]}, used as an example. ${linkedUnder('examples')}</p>`)).join('')}</section>`;
  }

  /* ---------- The page ---------- */

  function indexHtml() {
    return `<nav class="index" aria-label="Go to">${stateSelect()}${goTo('', '', 'line mine')}
      <div class="parts">${goTo('top', 'Top of the page', '')}${goTo('federal', 'Federal rules and IRS pages', '')}${goTo('figures', 'Figures that change by date', '')}</div>
      <div class="places">${statesByName().map(code => `<button type="button" data-goto="${code}" aria-label="${escHtml(STATES[code].name)}"><span>${escHtml(STATES[code].name)}</span><abbr title="${escHtml(STATES[code].name)}">${code}</abbr></button>`).join('')}</div></nav>`;
  }
  function pageHtml() {
    const home = homes();
    return `<div class="src-page">${headline('Sources', 'Where every rule and figure comes from.', 'The statutes and court decisions here were read on the dates shown. The law changes, and courts disagree. An attorney in your state is the person to confirm it.').replace('<h1', '<h1 tabindex="-1"')}
      <div class="shelf">${indexHtml()}<div class="entries">${federalHtml(home)}
      <section class="figures" data-at="figures"><h2 tabindex="-1">Figures that change by date</h2><div class="held">${figuresHtml()}</div></section>
      <h2>The states</h2>${statesByName().map(code => stateHtml(code, home)).join('')}</div></div></div>`;
  }

  /* Marks the chosen state in the list and among the entries. */
  function mark(page) {
    const mine = page.querySelector('.mine');
    mine.dataset.goto = Choice.state; mine.textContent = 'Go to ' + briefName(STATES[Choice.state]);
    page.querySelectorAll('.of').forEach(e => e.classList.toggle('yours', e.dataset.at === Choice.state));
    page.querySelectorAll('.places button').forEach(b => { if (b.dataset.goto === Choice.state) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }
  /* Goes there at once: the page is long, and a long scroll is hard to watch. The keyboard goes along. */
  function go(page, at, focus) {
    // The top is above the title: the tabs are there.
    const place = at === 'top' ? page : page.querySelector(`[data-at="${at}"]`);
    if (at === 'top') land(0); else { place.scrollIntoView(); land(scrollY); }
    if (focus) place.querySelector('[tabindex]').focus({ preventScroll: true });
  }

  let shown = null;        // the state marked now
  VIEWS.sources = { render(ctx, step, from) {
    if (from === -1) {
      ctx.page.addEventListener('click', e => {
        const b = e.target.closest('[data-goto]');
        if (b) { letGo(e, b); go(ctx.page, b.dataset.goto, true); }
      });
      const faded = fadeIn(ctx.page, pageHtml());
      mark(ctx.page); shown = Choice.state;
      return faded;
    }
    // Drawn again: a newer figure came in, the window changed, or another state was chosen, and only that moves the page.
    ctx.page.querySelector('.held').innerHTML = figuresHtml();
    mark(ctx.page);
    if (shown !== Choice.state) { shown = Choice.state; go(ctx.page, shown); }
    return Promise.resolve();
  } };
})();
