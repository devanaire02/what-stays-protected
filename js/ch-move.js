/* Chapter 1, The move: a 401(k) crosses to an IRA, and the roof over it changes. One picture for all seven steps, drawn by
   js/draw.js; here are the words beside it, and what each step shows. */
(() => {
  // What the picture shows at each step (HOUSES_VIEW in js/draw.js says what the numbers mean).
  const SHOWS = [
    { claims: 1, move: 0, pass: 0, out: 0, ira: 0, add: 0, federal: 0, through: 0 },
    { claims: 1, move: .45, pass: 1, out: 0, ira: 1, add: 0, federal: 0, through: 0 },
    { claims: 1, move: .45, pass: 0, out: 1, ira: 1, add: 0, federal: 0, through: 0 },
    { claims: 1, move: 1, pass: 0, out: 0, ira: 1, add: 0, federal: 0, through: 0 },
    { claims: 1, move: 1, pass: 0, out: 0, ira: 1, add: 1, federal: 0, through: 0 },
    { claims: 1, move: 1, pass: 0, out: 0, ira: 1, add: 1, federal: 1, through: 0 },
    { claims: 1, move: 1, pass: 0, out: 0, ira: 1, add: 1, federal: 0, through: 1 }
  ];
  // The picture's own words (housesScene in js/draw.js says where each goes).
  const SAYS = {
    ...HOUSE_NAMES, federal: ['Federal law,', 'in a bankruptcy'],
    covered: { name: ['Direct', 'rollover'], check: 'Any check is made out to the IRA' }, open: { name: ['Indirect', 'rollover'], check: 'The check is made out to you' },
    falling: [[.055, 'A lawsuit'], [.235, 'A business debt'], [.52, 'A personal guarantee'], [.79, 'An unpaid loan']],
    through: [{ at: .1, words: 'The IRS' }, { at: .48, words: 'Divorce or support', low: true, stateDecides: true }, { at: .88, words: 'Federal fines' }]
  };
  // The steps that say what a state's law does. Their panel has the button for more about it.
  const OF_STATE = [3, 4, 6];
  const TONES = { on: ' class="gold"', part: '', off: ' class="copper"' };


  /* ---------- The words: [kicker, statement, lede, panel] ---------- */

  const WORDS = [
    () => ['Inside your 401(k)', 'Federal law is the roof.',
      'An ordinary creditor can win a judgment and still not reach what’s in the plan. There’s <b>no dollar limit</b>, and the rule is the same in every state.',
      fig('No limit', 'on what a 401(k) can hold out of an ordinary creditor’s reach.', 'gold') + statuteQuote(FED.plan.words, link(FED.plan.cite, FED.plan.url)) +
      `<p class="note">A plan that covers only an owner, or an owner and a spouse, isn’t under this federal rule; see ${fedCite('ownerOnly')}. State law may cover it instead.</p>`],

    () => ['A direct rollover', 'The plan pays the IRA, not you.',
      'The money goes straight from the plan to the IRA. If there’s a check, <b>it’s made out to the IRA</b>, not to you.',
      fig('0%', 'withheld for federal tax in a direct rollover.', 'gold') + statuteQuote(FED.directCheck.words, link(FED.directCheck.cite, FED.directCheck.url))],

    s => ['An indirect rollover', 'The plan pays you, and a clock starts.',
      'The check is made out to you, and you put the money into the IRA yourself. <b>Cashed-out money can lose its cover</b> while it’s out.',
      fig('20%', 'withheld for federal tax when the check is made out to you.', 'copper') +
      fig('60 days', 'to put all of it into the IRA, including the part that was withheld. The IRS calls this a 60-day rollover.', 'copper') + whileOut(s.rec) +
      `<div class="src">${fedCite('withheld')}. Its name: ${fedCite('directCheck')}. Money withdrawn and left in a checking account: ${fedCite('cashedOut')}.</div>`],

    s => ['Inside your rollover IRA', 'Now your state is the roof.', s.say(s.rec.lines.ira),
      fig(...shortAnswer(s.code)) + statuteQuote(s.stateWords, statuteCite(s.rec)) +
      courtNote() + statuteRead(s.rec)],

    s => ['Adding to the same IRA', s.say(s.rec.lines.addHead), s.say(s.rec.lines.add),
      // A limit adds rows. Then the statute's words are only on the roof, and the panel keeps the link to them.
      bandRows(s) + noteOf(lateLimit(s.code)) + (s.state.length < 4 ? statuteQuote(s.stateWords, statuteCite(s.rec)) : `<p class="cite">${statuteCite(s.rec)}</p>`) +
      (s.amt.afterTax ? `<p class="note">After-tax money has ${KINDS.some(k => s.rec.kinds[k].traced) ? 'a second trail to keep' : 'its own paperwork'}: Form 8606 tells the IRS it was already taxed (${fedCite('form8606')}).</p>` : '') + statuteRead(s.rec, false)],

    s => {
      const { amount } = s.cap, counts = towardCap(s.amt, true), past = overCap(s.amt, amount, true), rolled = s.amt.rollover, first = PROT.cap[0];
      const years = `${first.from.slice(0, 4)} to ${first.until.slice(0, 4)}`;
      return ['If it becomes a bankruptcy', 'Federal law adds a second roof.',
        `It covers IRAs in every state. Rolled-over dollars are covered in any amount, and what you added is covered up to <b>${usd(amount)}</b>.`,
        fig(usd(amount), `per person, ${holds(s.cap)}. It was ${usd(first.amount)} from ${years}, the $${(first.amount / 1e6).toFixed(2)} million many people quote.`, 'gold') +
        fig(usd(counts), `counts toward it${past ? `, which is ${made('added+afterTax-cap', past)} past it` : ''}. ${rolled ? `The ${made('rollover', rolled)} rolled over from a 401(k) doesn’t, if you can show which dollars those are.` : 'Money rolled over from a 401(k) wouldn’t.'}`, past ? 'copper' : '', 'added+afterTax') +
        capNote(s.rec) +
        `<div class="src">${fedCite('bankruptcy')}, ${link('(b)(4)', FED.rollover.url)} and ${link('(n)', FED.cap.url)}</div>`];
    },

    s => {
      const rows = [
        ['Unpaid tax', TAX_CLAIMS],
        ['Divorce or support', 'A plan answers to a qualified domestic relations order. For an IRA, state law decides.'],
        ['Federal criminal fines and restitution', 'Few kinds of property are exempt.', 'roomy'],
        ['Money moved to defraud', 'A transfer meant to defraud a creditor can be undone, in a bankruptcy or under state law.'],
        [`${escHtml(briefName(s.rec))}, on an IRA`, s.say(stillReaches(s.rec))]
      ];
      return ['Beyond ordinary creditors', 'Some claims reach both accounts.',
        'Most of these claims can reach the money whether it’s in the plan or in an IRA.',
        `<div class="rows">${rows.map(([a, b, when]) => `<div><span><b>${a}</b></span><em${when ? ` class="${when}"` : ''}>${b}</em></div>`).join('')}</div>` +
        `<div class="src">${['taxLevy', 'planLevy', 'qdro', 'fines', 'clawback'].map(fedCite).join('; ')}. States’ own laws, for example: ${fedCite('stateLevy')}; ${fedCite('stateFraud')} and ${link('160/8', FED.stateUndone.url)}</div>`];
    }
  ];

  /* The few states whose law says it covers money that's out, on its way to a rollover. */
  function whileOut(rec) {
    const [says, name] = rec.lines.out ?? [], held = rec.cases.find(c => c.name === name);
    return says ? `<p class="note">${says.replace(/\.$/, '')} (${held ? link(`${held.name}, ${held.cite}`, held.url) : statuteCite(rec)}).</p>` : '';
  }

  /* What each kind of dollar gets, a row for each band of the roof. A limit can split a kind into two. */
  function bandRows(s) {
    if (!s.state.length) return '<p class="note">There’s no money in the IRA yet.</p>';
    const past = pastLimit(s.rec, s.state);
    return `<div class="rows">${s.state.map((b, i) => {
      const split = s.state.filter(o => o.kind === b.kind).length > 1, second = split && s.state[i - 1]?.kind === b.kind;
      return `<div><span>${KIND_NAMES[b.kind]}</span><strong${TONES[b.st]}>${bandLabel(s.rec, b, s.mixed)}</strong><em data-split="${b.kind}">${split ? (second ? 'The other ' : 'The first ') : ''}${usd(b.b - b.a)}</em></div>`;
    }).join('')}</div>${past ? `<p class="note">${past}</p>` : ''}`;
  }

  /* The picture in words, for a reader who can't see it. */
  function tells(s, step) {
    return [
      'A 401(k) drawn as a building. Claims fall on its roof, federal law, and stop there.',
      'A direct rollover: the money crosses from the 401(k) to an IRA next to it through a covered way, and claims stop on the cover. Any check is made out to the IRA.',
      'An indirect rollover: the check is made out to you. The money crosses with no cover over it, and a claim can reach it.',
      s.amt.rollover ? `The rolled-over money is in an IRA under a new roof, ${briefName(s.rec)} law: ${bandsInWords(s, s.state.filter(b => b.kind === 'rollover'), false)}.`
        : `An IRA under a new roof, ${briefName(s.rec)} law, with no rolled-over money in it.`,
      `The IRA under ${briefName(s.rec)} law with what was added: ${bandsInWords(s, s.state)}.`,
      `A second roof, federal bankruptcy law, slides in above ${briefName(s.rec)} law: ${bandsInWords(s, s.federal)}.`,
      'Three claims come through the roofs of both buildings: the IRS, divorce or support, and federal fines.'
    ][step];
  }

  /* ---------- Drawing a step ---------- */

  function render(ctx, step, from) {
    const still = from === step, arriving = from < 0 || !ctx.move;
    if (arriving) {
      ctx.page.innerHTML = '<div class="told"></div><div class="pic"><svg role="img"></svg></div>';
      ctx.panel.innerHTML = stateSelect() + '<div class="said"></div>';
      const m = ctx.move = { told: ctx.page.querySelector('.told'), svg: ctx.page.querySelector('.pic svg'), said: ctx.panel.querySelector('.said'), view: { ...SHOWS[step], claims: 0 } };
      m.go = mover(m.view, (settled, trip) => { m.svg.innerHTML = housesSvg(m.G, m.scene, m.view, settled, trip); });
    }
    openers(ctx.panel, OF_STATE.includes(step) ? ['state', 'amounts'] : ['amounts']);
    const m = ctx.move, scene = m.scene = housesScene(Choice.state, Choice.amounts, SAYS);
    scene.say = words => fillFigures(scene.code, words);
    const [kicker, statement, lede, panel] = WORDS[step](scene), words = headline(kicker, statement, lede);
    let faded = [];
    if (still) for (const [box, html] of [[m.told, words], [m.said, panel]]) { box.classList.remove('fade'); box.innerHTML = html; }
    else faded = [fadeIn(m.told, words), fadeIn(m.said, panel)];
    // Measured each time: the window, or Present, may have changed the room. The choices may have changed the buildings.
    const box = picBox(m.svg.parentNode);
    m.G = houses(box, scene);
    m.svg.setAttribute('viewBox', `0 0 ${drawNum(box.w)} ${drawNum(box.h)}`);
    m.svg.setAttribute('aria-label', tells(scene, step));
    const far = arriving || Math.abs(step - from) > 1;
    return Promise.all([m.go(SHOWS[step], still ? 0 : far ? 1500 : 1250), ...faded]);
  }

  CHAPTERS.move = {
    id: 'move', title: 'The move',
    steps: ['In the plan', 'A direct rollover', 'An indirect rollover', 'Under your state’s roof', 'With what you add', 'In a bankruptcy', 'What gets through'].map(label => ({ label })),
    render
  };
})();
