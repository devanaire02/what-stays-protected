/* The three drawers, and the quiet row of buttons that opens them. A drawer slides over the figures panel, in Present or
   out of it. What a state's drawers say about the state comes from its record, as written. */

var openDrawer, closeDrawer, openers;

(() => {
  const NAMES = { state: 'More about this state', others: 'Other accounts', amounts: 'Your amounts' };
  const OTHERS = [
    ['ownerOnly', 'A 401(k) that covers only an owner'], ['sepSimple', 'SEP and SIMPLE IRAs'],
    ['roth', 'Roth IRAs'], ['inherited', 'An IRA inherited by someone other than a spouse']
  ];

  /* ---------- What they say ---------- */

  const from = (...sources) => `<div class="src">${sources.join('; ')}</div>`;
  const part = (id, title, inside) => `<section data-part="${id}"><h3>${title}</h3>${inside}</section>`;
  const answer = (words, gold) => `<strong${gold ? ' class="gold"' : ''}>${words}</strong>`;
  const title = words => `<h2 class="stmt">${words}</h2>`;
  const more = kind => `<button type="button" class="line" data-opens="${kind}">${NAMES[kind]}</button>`;

  function otherAnswer(code, kind) {
    const rec = STATES[code], { is, why, src } = rec.others[kind];
    return answer(OTHER_ANSWERS[is], is === 'yes') + `<p>${datedWords(code, why)}</p>` + from(sourceLinks(rec, src));
  }

  function stateHtml(code) {
    const rec = STATES[code], say = words => fillFigures(code, words), { label, why } = kindAnswer(code, 'afterTax', Choice.amounts);
    return title(escHtml(rec.name) + ' law') +
      part('claims', 'What can still reach an IRA', `<p>${say(stillReaches(rec))}</p><p>${TAX_CLAIMS}</p>` +
        '<p>Federal law tells states to let their agencies attach retirement funds for overdue child support. Whether an IRA counts isn’t always clear.</p>' +
        from(fedCite('taxLevy'), fedCite('planLevy'), 'for example, ' + fedCite('stateLevy'), fedCite('supportFunds'))) +
      (rec.timing ? part('timing', 'Recent money', `<p>${say(rec.timing.why)}</p>` +
        `<p>${datedWords(code, 'In a bankruptcy, federal law covers retirement funds in an IRA in every state: money rolled over in any amount, and what you added, up to {cap}.')}</p>` + from(fedCite('bankruptcy'), fedCite('rollover'), fedCite('cap'))) : '') +
      part('afterTax', 'After-tax money', answer(label, /^Covered(, if traced)?$/.test(label)) + `<p>${why}${rec.lines.growth ? ' ' + say(rec.lines.growth) : ''}</p>`) +
      (rec.lines.apart ? part('apart', 'Two IRAs, or one', `<div class="rows">${[...new Set(rec.lines.apart)].map((words, i, all) =>
        `<div><span>${all.length < 2 ? 'Apart or together' : i ? 'Mixed together' : 'Kept apart'}</span><em>${fullStop(say(words))}</em></div>`).join('')}</div>`) : '') +
      part('inherited', OTHERS[3][1], otherAnswer(code, 'inherited')) +
      (rec.cases.length ? part('cases', 'Court decisions', rec.cases.map(c => `<p><b>${escHtml(c.name)}</b> (${c.year}). ${say(c.holds)}<span class="src">${link(c.cite, c.url)}</span></p>`).join('')) : '') +
      (rec.unsettled ? part('unsettled', 'What isn’t settled', `<p>${say(rec.unsettled)}</p>`) : '') +
      part('claiming', 'Claiming it', '<p>A state’s exemption often has to be claimed, sometimes within days of a levy. In California, for example, someone served in person generally has 15 days after the notice of levy.</p>' + from(fedCite('claimIt'))) +
      part('whose', 'Which state’s law applies', '<p>A court often uses the law of the state where the case is, which may not be where you live. A bankruptcy generally uses the state where you lived for the two years before filing.</p>' + from(fedCite('forum'), fedCite('domicile'))) +
      part('statute', 'The statute', `<p>${statuteCite(rec)}</p><div class="src">Read on ${longDate(rec.read)}.${rec.copyNote ? ' ' + wholeNumbers(rec.copyNote) : ''}</div>`) +
      more('others');
  }

  function othersHtml(code) {
    const rec = STATES[code], say = words => fillFigures(code, words), extra = {
      ownerOnly: `<p>The federal rule over a 401(k) doesn’t reach a plan that covers only an owner, or an owner and a spouse.</p>${from(fedCite('ownerOnly'))}`,
      // Told once in every state: a state whose own answer is this decision has it already.
      sepSimple: rec.others.sepSimple.src.includes(FED.sepLevy.cite.split(',')[0]) ? '' :
        `<p>In a Michigan case, a federal appeals court let a creditor garnish an employer’s SEP outside a bankruptcy, because federal pension law overrode Michigan’s exemption.</p>${from(fedCite('sepLevy'))}`
    };
    return title(`Under ${escHtml(briefName(rec))} law`) +
      // A limit or a support test is part of the answer. The federal cap is too, where a state follows it, but only for some
      // of these accounts, and each of those says so itself.
      (rec.limit && !rec.limit.follows || rec.need ? `<section><h3>Up to how much?</h3>${answer(say(rec.answers[2][0]))}<p>${lateLimit(code) && lateLimit(code) + ' '}This can still apply where ${escHtml(briefName(rec))} covers one of the accounts below.</p></section>` : '') +
      OTHERS.map(([kind, name]) => part(kind, name, otherAnswer(code, kind) + (extra[kind] || ''))).join('');
  }

  function amountsHtml() {
    return title('What’s in the IRA') + '<p>Every picture and figure follows these three amounts.</p>' +
      KINDS.map(kind => `<div class="field"><label><span>${KIND_NAMES[kind]}</span><input type="text" name="${kind}" inputmode="decimal" autocomplete="off" spellcheck="false" aria-describedby="miss-${kind}"></label><p class="miss" id="miss-${kind}" role="status"></p></div>`).join('') +
      `<div class="rows"><div><span>In all</span><strong class="total" data-of="${KINDS.join('+')}"></strong></div></div><p class="note">${KINDS_NOTE} Type 0 for none.</p>` +
      '<button type="button" class="line" data-reset>Back to the sample amounts</button>';
  }

  const INSIDE = { state: () => stateHtml(Choice.state), others: () => othersHtml(Choice.state), amounts: amountsHtml };

  /* ---------- The row of buttons ---------- */

  /* Puts the row at the top of a panel, the same place in every chapter, and shows the ones this step has. */
  openers = (panel, kinds) => {
    let row = panel.querySelector('.opens');
    if (!row) {
      panel.insertAdjacentHTML('afterbegin', `<div class="opens">${['state', 'amounts', 'others'].map(k => `<button type="button" name="open-${k}" data-opens="${k}">${NAMES[k]}</button>`).join('')}</div>`);
      row = panel.firstElementChild;
    }
    for (const b of row.children) b.hidden = !kinds.includes(b.dataset.opens);
  };

  /* ---------- Opening and closing ---------- */

  let drawer = null, opener = null;      // opener is the button on the panel that gets the focus back: { button, name, mouse }
  const isOpen = () => !!drawer && drawer.classList.contains('open');
  const panel = () => document.getElementById('panel');

  function build() {
    document.querySelector('main').insertAdjacentHTML('beforeend', '<div class="drawers"><section class="drawer" role="dialog" tabindex="-1" inert></section></div>');
    drawer = document.querySelector('.drawer');
    drawer.addEventListener('change', e => { if (isOpen() && e.target.matches('.field input')) accept(e.target); });
    drawer.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.field input')) accept(e.target); });
  }

  openDrawer = kind => {
    if (!INSIDE[kind]) return;
    if (!drawer) build();
    drawer.innerHTML = `<div class="shutbar"><p class="kicker"><span>${NAMES[kind]}</span></p><button type="button" class="line shut">Close</button></div>${INSIDE[kind]()}`;
    drawer.setAttribute('aria-label', kind === 'amounts' ? NAMES[kind] : `${NAMES[kind]}: ${STATES[Choice.state].name}`);
    drawer.scrollTop = 0;
    if (kind === 'amounts') showAmounts();
    void drawer.offsetWidth;             // so the first one ever opened slides in too
    drawer.classList.add('open'); drawer.inert = false; panel().inert = true;
    document.body.dataset.drawer = kind;
    drawer.focus({ preventScroll: true });
  };

  closeDrawer = () => {
    if (!isOpen()) return;
    const at = document.activeElement, here = at === document.body || drawer.contains(at);
    drawer.classList.remove('open');     // first, so a box left with half an amount in it isn't read
    delete document.body.dataset.drawer;
    drawer.inert = true; panel().inert = false;
    const was = opener;
    opener = null;
    if (!was || !here) return;           // someone already on another control stays there
    const back = was.button.isConnected ? was.button : panel().querySelector(`[name="${was.name}"]`);
    if (!back) return;
    // Opened with the mouse, nobody is on the button now: js/present.js lets Space go to the steps.
    if (was.mouse) back.dataset.idle = '';
    back.focus({ preventScroll: true });
  };

  /* ---------- Your amounts ---------- */

  const boxes = () => [...drawer.querySelectorAll('.field input')];
  const shown = box => usd(Choice.amounts[box.name]);
  /* Text in a box that hasn't been accepted. The same amount typed another way is nothing new. */
  const waiting = () => isOpen() && boxes().some(b => b.value !== shown(b) && parseAmount(b.value) !== Choice.amounts[b.name]);

  function complain(box, words) {
    if (words) box.setAttribute('aria-invalid', 'true'); else box.removeAttribute('aria-invalid');
    box.closest('.field').querySelector('.miss').textContent = words;
  }
  /* The boxes and their sum, from the choices. A box that holds something else being typed is left alone. */
  function showAmounts(...done) {
    for (const b of boxes()) if (!b.value || done.includes(b)) { b.value = shown(b); complain(b, ''); }
    drawer.querySelector('.total').textContent = usd(KINDS.reduce((sum, k) => sum + Choice.amounts[k], 0));
  }
  function accept(box) {
    const dollars = parseAmount(box.value), old = Choice.amounts[box.name];
    if (dollars === null) {
      const { rollover } = CHOICE_START.amounts;
      return complain(box, `That didn’t read as an amount, so it’s still ${usd(old)}. Type it like ${usd(rollover)} or ${shortMoney(rollover)}, up to ${usd(AMOUNT_MAX)}.`);
    }
    if (dollars !== old) { Choice.setAmounts({ [box.name]: dollars }); Present.redraw(); }
    showAmounts(box);
  }

  if (typeof document === 'undefined') return;

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-opens], .shut, [data-reset]');
    if (!b) return;
    if (b.matches('.shut')) return closeDrawer();
    if (b.matches('[data-reset]')) { Choice.reset(); showAmounts(...boxes()); Present.redraw(); return; }
    // From inside a drawer, the button on the panel is still the one to go back to.
    if (!drawer || !drawer.contains(b)) opener = { button: b, name: b.name, mouse: e.detail > 0 };
    openDrawer(b.dataset.opens);
  });

  // A click outside closes it, unless a box held text that hadn't been accepted when the button went down. Both ends of the
  // click count, so words can be selected with a drag that ends outside.
  let out = false;
  document.addEventListener('pointerdown', e => { out = isOpen() && !drawer.contains(e.target) && !waiting(); }, true);
  document.addEventListener('click', e => { if (out && isOpen() && !drawer.contains(e.target)) closeDrawer(); out = false; }, true);

  // Heard after js/present.js has let the key go by, so Esc closes the drawer and leaves Present on.
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
  document.addEventListener('focusout', e => { if (e.target.dataset) delete e.target.dataset.idle; });
})();
