/* Chapter 3, What you add: a stack of plates, one plate for each round amount of the client's money. The plates mix,
   sort themselves and mix again, and each keeps its color, because a dollar keeps its source. The one place the colors
   go is the step where no record shows them.
   Here are the words, where the plates stand at each step, how they're drawn, and how they get there. */
(() => {
  const ALL = KINDS.join('+');      // every dollar in the stack, as made() in js/app.js has it
  const APART = 0, MIXED = 1, STATE = 2, BANKRUPT = 3, WITHOUT = 4, AFTERTAX = 5, WEIGH = 6;
  // The most each slider allows, and how far one press of an arrow key goes. A larger amount typed elsewhere stays.
  const SLIDERS = { rollover: [4000000, 50000], added: [1000000, 25000], afterTax: [300000, 25000] };
  // Which of the client's papers shows each kind of dollar. Form 5498 shows what went in, not what it grew to.
  const RECORDS = { rollover: 'Shown by the rollover statement and Form 5498', added: 'Contributions shown by Form 5498, year by year', afterTax: 'Shown by Form 8606' };
  const ANSWER = { Covered: 'go', 'Covered, if traced': 'go', 'It depends': '', 'Not covered': 'cu' };   // an answer's color on the page

  const money = amt => amt.rollover + amt.added + amt.afterTax;
  const upper = words => words[0].toUpperCase() + words.slice(1);

  /* ---------- What a step is about ---------- */

  /* Everything the page shows for one state and one set of dollars, taken once, so a choice made in the middle of a step
     can't change half a picture. */
  function sceneOf(code, amt) {
    const rec = STATES[code], newer = limitOn(code)?.amount, cap = capOn(), say = words => fillFigures(code, words);
    return {
      code, rec, amt, cap, total: money(amt), say,
      limit: rec.limit && !rec.limit.spares ? newer ?? rec.limit.amount : null,      // only one that every dollar in the stack is measured against
      growth: say(rec.lines.growth ?? ''),      // only where the state leaves out some of the growth on after-tax money
      state: roofBands(rec, amt, newer), federal: bankruptcyBands(rec, amt, cap.amount, newer),
      unit: plateOf(money(amt)), plates: platesOf(amt)
    };
  }

  /* The bands by answer: { label, st, total, kinds }, in the order the answers first come up. Everything here is about one
     IRA that holds it all, so a kind that has to be traced says so once another kind is in there with it. */
  function byAnswer(s, bands) {
    const out = [], mixed = mixedKinds(s.amt);
    for (const b of bands) {
      const label = bandLabel(s.rec, b, mixed);
      let g = out.find(o => o.label === label);
      if (!g) out.push(g = { label, st: b.st, total: 0, kinds: [] });
      g.total += b.b - b.a;
      if (!g.kinds.includes(b.kind)) g.kinds.push(b.kind);
    }
    return out;
  }
  /* What's over the cap when nothing shows the source, by answer. With a rollover in there nobody can say which dollars those
     are, so they have one answer. With none, they're the ones past the cap in the step before, and so are their answers. */
  function overIt(s) {
    if (!s.amt.rollover) return byAnswer(s, s.federal.filter(b => b.st !== 'on'));
    const total = overCap(s.amt, s.cap.amount, false), off = s.state.every(b => b.st === 'off');      // the state covers none of it
    return total ? [{ label: off ? 'Not covered' : 'It depends', st: off ? 'off' : 'part', total, kinds: KINDS }] : [];
  }
  /* The federal answers, a row for each, with the dollars that get it. */
  function answerRows(s) {
    const rows = byAnswer(s, s.federal);
    return rows.length ? `<div class="rows">${rows.map(g => `<div data-total="${g.total}"><span>${usd(g.total)}</span>${strong(g.label)}<em>${named(g.kinds)}</em></div>`).join('')}</div>` : '';
  }
  const named = kinds => upper(kinds.map((k, i) => i ? KIND_NAMES[k][0].toLowerCase() + KIND_NAMES[k].slice(1) : KIND_NAMES[k]).join(', '));

  /* ---------- The words: [kicker, statement, lede, panel] ---------- */

  const NUMBERS = ['no', 'one', 'two', 'three'];

  const WORDS = [
    s => {
      const iras = (s.amt.rollover > 0) + (s.amt.added + s.amt.afterTax > 0), kinds = KINDS.filter(k => s.amt[k]).length;
      return ['Before you mix them',
        iras ? `${upper(NUMBERS[iras])} IRA${iras > 1 ? 's' : ''}, ${NUMBERS[kinds]} kind${kinds > 1 ? 's' : ''} of dollars.` : 'Nothing in either IRA yet.',
        'One IRA takes the money <b>rolled over from a 401(k)</b>. The other takes what you add: yearly <b>contributions</b>, and <b>after-tax money</b> you didn’t deduct.',
        sliders(s)];
    },

    s => ['Mixed together', 'Every dollar keeps its source.',
      'Contributions and rolled-over money can share one IRA. The account won’t show which is which. <b>Your records will.</b>',
      '<ol class="list">' + [
        ['The rollover statement', 'What left the 401(k), and when.'],
        ['Form 5498', 'The IRA’s custodian files one each year. A rollover and yearly contributions go in separate boxes.'],
        ['Form 8606', 'Your own report to the IRS of money that was already taxed.']
      ].map(([a, b]) => `<li><span><b>${a}</b>${b}</span></li>`).join('') + `</ol><div class="src">${fedCite('form5498')}. Form 8606: ${fedCite('form8606')}</div>`],

    s => [`What ${briefName(s.rec)} asks`,
      s.rec.row === 'account' ? 'Is the money in a retirement account?' : s.rec.row === 'source' ? 'Where did the money come from?' : s.limit ? 'How much is there?' : 'What’s necessary for support?',
      s.say(s.rec.lines.add),
      statuteQuote(s.say(s.rec.beam), statuteCite(s.rec)) +
      aside('Recent money', s.say(s.rec.timing?.why ?? '')) + aside('Past the cap', pastLimit(s.rec, s.state)) + noteOf(lateLimit(s.code)) +
      courtNote() + statuteRead(s.rec)],

    s => {
      const { amount } = s.cap, counts = towardCap(s.amt, true), past = overCap(s.amt, amount, true);
      return ['What a bankruptcy asks', 'Where did the money come from?',
        `Money rolled over from a 401(k) stays out of the federal cap, in any amount. What you added shares <b>one cap of ${usd(amount)}</b> across your IRAs.`,
        fig(usd(counts), `counts toward the cap, ${past ? `which is ${made('added+afterTax-cap', past)} past it` : `which leaves ${made('cap-added-afterTax', amount - counts)} of room`}. The figure holds ${holds(s.cap)}.`, past ? '' : 'gold', 'added+afterTax') +
        answerRows(s) +
        // A rollover alone is covered in any amount, so its answer doesn't say what the next step does.
        (s.amt.rollover > amount && !mixedKinds(s.amt) ? '<p class="note">Records of the rollover are what keep it outside the cap.</p>' : '') +
        capNote(s.rec) + `<div class="src">${fedCite('bankruptcy')}, ${link('(b)(4)', FED.rollover.url)} and ${link('(n)', FED.cap.url)}</div>`];
    },

    s => {
      const { amount } = s.cap, all = towardCap(s.amt, false), past = overCap(s.amt, amount, false), copper = overIt(s).every(g => g.st === 'off'), shown = towardCap(s.amt, true);
      return ['Without records', 'Every dollar could count.',
        s.amt.rollover ? 'This is <b>the worst case</b>: if none of the rollover can be shown, the whole IRA could count toward the cap. It’s what could happen, not what does.'
          : 'With nothing rolled over, there’s nothing to show. Everything here already counts toward the cap.',
        (past ? fig(usd(past), `over the cap${s.amt.rollover ? ', if nothing shows what was rolled over' : ''}.`, copper ? 'copper' : '', ALL + '-cap')
          : fig(usd(amount - all), 'of room under the cap, even so.', 'gold', 'cap-rollover-added-afterTax')) +
        (s.amt.rollover ? fig(usd(all), `measured against the cap, instead of ${made('added+afterTax', shown)}.`, '', ALL) : answerRows(s)) +
        noteOf(lateCap()) + capNote(s.rec) + `<div class="src">${fedCite('cap')}</div>`];
    },

    s => {
      const pre = s.amt.rollover + s.amt.added, { label, why, limited } = kindAnswer(s.code, 'afterTax', s.amt);
      return ['After-tax money', 'Only pre-tax money can go back to a 401(k).',
        s.amt.afterTax ? 'If the plan takes rollovers, the pre-tax part can go back <b>even after mixing</b>. After-tax money stays in the IRA, and <b>Form 8606</b> tells the IRS it was already taxed.'
          : 'If the plan takes rollovers, the pre-tax part can go back. After-tax money would stay in the IRA, and <b>Form 8606</b> would tell the IRS it was already taxed.',
        (pre ? fig(usd(pre), 'is pre-tax, and can go back into a 401(k) if the plan takes it.', 'gold', 'rollover+added') : '') +
        `<div class="rows"><div${limited ? ' class="under"' : ''}><span>State law</span>${strong(label)}<em>${why}</em></div></div>` +
        // Not where the state's own limit is that cap already.
        (label.startsWith('Covered') && !limited || s.rec.limit?.follows ? '' : '<p class="note">In a bankruptcy, federal law still covers it, up to the cap.</p>') +
        `<div class="src">${fedCite('backToPlan')} and ${link('(H)', FED.pretaxFirst.url)}. Form 8606: ${fedCite('form8606')}</div>`];
    },

    s => {
      const two = s.amt.rollover > 0;      // without a rollover there's nothing to keep apart from the rest
      return ['Apart or together', two ? 'Each way makes something easier.' : 'With one IRA, there’s nothing to keep apart.',
        two ? 'The law allows both. Two IRAs keep the sources apart on their own. In one IRA, <b>your records</b> do it.'
          : 'Nothing was rolled over, so there’s only what you add. <b>Your records</b> still show which dollars were already taxed.',
        (s.total ? fig(usd(s.total), two ? 'the same dollars, either way.' : 'in one IRA.', 'gold', ALL) : '') +
        `<p class="note">${two ? 'Either way, the same papers show the source: the rollover statement, Form 5498, and Form 8606 for after-tax money.' : 'Form 5498 shows each year’s contributions, and Form 8606 shows after-tax money.'}</p>` +
        `<div class="src">${statuteCite(s.rec)}; ${s.rec.cite.includes(FED.cap.cite) ? '' : fedCite('cap') + '; '}${fedCite('backToPlan')}</div>`];
    }
  ];

  /* A short name and a sentence of the state's own, where it has one. */
  function aside(name, why) { return why ? `<div class="rows"><div><span><b>${name}</b></span><em>${why}</em></div></div>` : ''; }
  function strong(label) { return `<strong${ANSWER[label] ? ` class="${ANSWER[label] === 'go' ? 'gold' : 'copper'}"` : ''}>${label}</strong>`; }

  function sliders(s) {
    return '<div class="mixes">' + KINDS.map(k => {
      const [most, step] = SLIDERS[k], at = Math.min(most, s.amt[k]);
      return `<div class="mix">${chip(k)}<span>${KIND_NAMES[k]}</span><output data-of="${k}">${usd(s.amt[k])}</output><input type="range" name="${k}" aria-label="${KIND_NAMES[k]}" aria-valuetext="${usd(s.amt[k])}" min="0" max="${most}" step="${step}" value="${at}" style="--at:${at / most}"></div>`;
    }).join('') + '</div>' + `<p class="note">${sliderNote(s)}</p>`;
  }
  function sliderNote(s) {
    return `${s.total ? `Each plate is ${usd(s.unit)}. ` : ''}${KINDS_NOTE} ${s.growth}`.trim();
  }

  /* Apart or together, for the state: [id, name, kept apart, mixed together], or one sentence for both. A state whose law
     makes the two ways differ on its own says how in its record, and what its rule comes to when there's only one IRA. Both
     sides of a row say what can happen, not which is better. With nothing rolled over there are no two ways to compare. */
  function weighs(s) {
    const { rollover, added, afterTax } = s.amt, kinds = KINDS.map(k => s.rec.kinds[k]), alike = kinds.every(k => k.st === kinds[0].st && !k.traced);
    const none = 'Nothing was rolled over', alone = 'nothing was added to the rollover';
    const same = why => [rollover ? `The same either way${why ? ': ' + why : ''}` : why || 'The same in one IRA or two'];
    return [
      ['cover', `Cover in ${briefName(s.rec)}`, ...(s.rec.lines.apart ? (rollover ? s.rec.lines.apart : [s.rec.lines.one]).map(s.say) : alike ? same(s.limit ? `${rollover ? 'one' : 'One'} limit across all your IRAs` : '') : !rollover ? same() : !added && !afterTax ? same(alone)
        : ['Easier to show where the money came from', 'Takes records to show where it came from'])],
      ['cap', 'The bankruptcy cap', ...(!rollover ? same(`${none}, so everything counts toward the cap`) : !added && !afterTax ? same(alone) : ['Easier to show what was rolled over', 'Takes records to show what was rolled over'])],
      ['back', 'Moving back to a 401(k)', ...(!rollover ? same(`${none}, and ${!added ? 'none of it' : afterTax ? 'the pre-tax part' : 'all of it'} can go back`)
        : !afterTax ? same('it’s all pre-tax, so all of it can go back')
        : ['The pre-tax money can go back. The rollover IRA has no after-tax money to separate', 'The pre-tax money can go back. Form 8606 shows what stays'])],
      ['upkeep', 'Statements and upkeep', ...(rollover ? ['Two statements, two sets of investments'] : []), 'One statement, one set of investments']
    ];
  }

  /* ---------- The plates ---------- */

  /* The round amount one plate stands for: at most 50 full plates, and rarely fewer than 20. */
  function plateOf(total) {
    for (let ten = 1; ; ten *= 10) for (const by of ten === 1 ? [1, 2, 5] : [1, 2.5, 5]) if (total <= by * ten * 50) return by * ten;
  }

  /* The plates, bottom to top in the mixed stack: { id, kind, n } with n in dollars. What's left after the full plates is a
     thinner plate, or thickens the last one when it's next to nothing. Each kind is spread evenly through the stack, a
     little unevenly, the way shuffled things lie. */
  function platesOf(amt) {
    const unit = plateOf(money(amt)), out = [];
    for (const kind of KINDS) {
      const full = Math.floor(amt[kind] / unit), rest = amt[kind] - full * unit, sizes = Array(full).fill(unit);
      if (full && rest < unit * .1) sizes[full - 1] += rest; else if (rest) sizes.push(rest);
      sizes.forEach((n, i) => out.push({ id: kind + i, kind, n, at: (i + .5 + (drawRandom(out.length + 3) - .5) * .7) / sizes.length }));
    }
    return out.sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  }

  // face, top, side, the line between two plates. Grey is for what can't be shown or isn't settled; copper is open to a creditor.
  const TONES = {
    ...MONEY_TONES,
    lost: ['#cdc8bc', '#e0dcd1', '#a8a294', '#b5afa1'],
    part: ['#ece6d9', '#f3eee3', '#b9b2a3', '#c9c2b3'],
    off: ['#b0571c', '#c4703a', '#7c3c12', '#8f4615']
  };
  const px = v => +v.toFixed(2), n = drawNum;

  /* One plate, with its front bottom left corner at 0, 0. pieces, bottom to top, are { a, b, tone }: from a to b of its
     thickness. A line across the stack can cut a plate, and then the two parts have different colors. */
  function plateSvg({ w, dx, dy }, h, pieces) {
    // The top runs on a little behind the front, so the page can't show through where they meet.
    const lap = px(Math.min(.5, h));
    let s = `<path d="M0 ${px(lap - h)}h${px(w)}v${-lap}l${px(dx)} ${px(-dy)}h${px(-w)}l${px(-dx)} ${px(dy)}z" fill="${TONES[pieces[pieces.length - 1].tone][1]}"/>`;
    const thin = Math.min(1, h * .12);
    for (const { a, b, tone } of pieces) {
      const y = px(-h * b), t = px(h * (b - a)), [face, , side, line] = TONES[tone];
      s += `<path d="M${px(w)} ${y}v${t}l${px(dx)} ${px(-dy)}v${-t}z" fill="${side}"/><rect class="face" data-tone="${tone}" y="${y}" width="${px(w)}" height="${t}" fill="${face}"/>`;
      if (tone === 'part') {      // slats, as in a roof where a court decides
        const slats = Math.round(w / 13), step = w / slats;
        let d = '';
        for (let i = 0; i < slats; i++) d += `M${px((i + .27) * step)} ${y}h${px(step * .46)}v${t}h${px(-step * .46)}z`;
        s += `<path d="${d}" fill="#a39d90"/>`;
      }
      if (h > 2) s += `<path d="M0 ${px(-h * a)}h${px(w)}l${px(dx)} ${px(-dy)}" fill="none" stroke="${line}" stroke-width="${px(thin)}"/>`;
      if (tone === 'afterTax' && h > 2) s += `<rect x=".5" y="${px(y + thin / 2)}" width="${px(w - 1)}" height="${px(Math.max(0, t - thin))}" fill="none" stroke="#b98f42" stroke-width="${px(thin)}"/>`;
    }
    return s;
  }

  /* A small plate beside the name of its kind. */
  function chip(tone) { return `<svg class="chip" viewBox="-1 -13 42 15" aria-hidden="true">${plateSvg({ w: 34, dx: 6, dy: 4.5 }, 7.5, [{ a: 0, b: 1, tone }])}</svg>`; }

  /* ---------- Where everything stands ---------- */

  /* The two places a stack can stand, left and right, in a box { w, h, rem }. They're the same at every step but the last. */
  function roomOf({ w: W, h: H, rem }) {
    const w = Math.min(W * .31, H * .72), dx = w * .16, dy = dx * .62, big = Math.min(rem * 3.3, Math.max(rem * 2.35, H * .052));
    const head = big * .8 + rem * 2.35, ground = H - rem * 4.2;
    return { W, H, rem, w, dx, dy, big, head, ground, tall: ground - head - dy, left: 0, right: W * .56, beside: W * .43,
      grow: Math.min(1.3, Math.max(1, H / rem / 38)) };   // how much larger the words beside the stack are in a tall window
  }

  /* What a step shows, measured: { spots, under, names, over, cut }. spots says where each plate goes, by its id;
     under and names are pieces of the drawing behind the plates and in front of them; over is the page's own text laid on
     the picture. measure is the box that text goes in, so a table's height can be known before the plates are placed. */
  function viewOf(G, s, step, measure) {
    const { W, H, rem: r, w, dx, dy, ground, left, right } = G;
    const line = step === STATE ? s.limit : step === BANKRUPT || step === WITHOUT ? s.cap.amount : null, scale = G.tall / Math.max(s.total, line || 0, 1);
    const view = { spots: new Map(), under: [], names: [], over: '', cut: null };
    let cutAt = null;      // { x, y }: the stack a line runs through, and the line's height
    let level = [0, W];    // from where to where the ground's line runs
    const only = kinds => s.plates.filter(p => kinds.includes(p.kind));      // as they lie in the mix
    const sorted = kinds => kinds.flatMap(k => only([k]));

    /* Stands plates in a pile, bottom first. marks ({ from, to, tone }, in dollars up from the bottom) recolor a part of
       it. A kind with any money can be seen: it's never less than 3 px thick. Answers where the pile's top is, and
       high(dollars), how far up its front that many dollars reach. */
    function stand(list, x, { marks = [], base = null, k = 1, at = ground } = {}) {
      let dollars = 0, up = 0;
      const steps = [[0, 0]];
      for (const p of list) {
        const h = p.n * Math.max(3, s.amt[p.kind] * scale) / s.amt[p.kind], cuts = [0, p.n], pieces = [];
        for (const m of marks) for (const d of [m.from - dollars, m.to - dollars]) if (d > 0 && d < p.n) cuts.push(d);
        cuts.sort((a, b) => a - b).slice(1).forEach((b, i) => {
          const a = cuts[i], mid = dollars + (a + b) / 2, last = pieces[pieces.length - 1];
          const tone = marks.find(m => mid > m.from && mid < m.to)?.tone || base || p.kind;
          if (last && last.tone === tone) last.b = b / p.n; else if (b > a) pieces.push({ a: a / p.n, b: b / p.n, tone });
        });
        view.spots.set(p.id, { x, y: at - up * k, h, k, pieces, kind: p.kind });
        dollars += p.n; up += h; steps.push([dollars, up]);
      }
      const high = d => {
        const i = steps.findIndex(q => q[0] >= d);
        if (i <= 0) return i ? Math.max(up, d * scale) : 0;
        const [[d0, u0], [d1, u1]] = [steps[i - 1], steps[i]];
        return u0 + (u1 - u0) * (d - d0) / (d1 - d0);
      };
      return { x, top: at - up * k, high, empty: !list.length };
    }

    const words = (type, x, y, says, more = '') => `<text class="${type}" x="${n(x)}" y="${n(y)}"${more}>${says}</text>`, sized = size => ` style="font-size:${n(size)}px"`;
    const amount = (x, y, dollars, size = G.big, of = '') => words('amt', x, y, usd(dollars), ` font-size="${n(size)}"${of && ` data-of="${of}"`}`);

    // An account: the tray its stack stands on, and its name under that.
    function account(x, name, sub) {
      const x0 = x ? x - r * .5 : 0, wide = x + w + r * .5 - x0;
      view.under.push(`<path d="M${n(x0)} ${n(ground)}h${n(wide)}l${n(dx * 1.15)} ${n(-dy * 1.15)}h${n(-wide)}z" fill="#e9e1cd"/>`);
      view.names.push(`<path d="M${n(x0)} ${n(ground)}h${n(wide)}" stroke="#171717" stroke-width="1.6"/>`, words('nm', x, ground + r * 2.1, name) + (sub ? words('sub', x, ground + r * 3.65, sub) : ''));
    }
    // An amount and a few words over a stack, or only the words where there's none. Where the line across the stack
    // would run through them, they go above it.
    // of is what the amount is made of (made() in js/app.js); by is how much larger than usual the words are.
    function crown(q, dollars, of, says, by = 1) {
      if (q.empty) { view.names.push(words('lab', q.x, ground - dy * 1.15 - r * .8, says)); return; }
      let y = q.top - dy;
      if (cutAt && cutAt.x === q.x && cutAt.y < q.top && cutAt.y > y - G.head * by - r * .3) y = cutAt.y - dy;
      view.names.push(amount(q.x, y - r * 2.2 * by, dollars, G.big * by, of) + words('lab', q.x, y - r * .8 * by, says, sized(wordSize('lab', r * by))));
    }
    // Two shorter stacks leave room above them, and the words over them grow into it: up to the size of the words beside
    // the stack at the other steps, and never wider than their own side. wide is [how wide the words are now, their room].
    function growth(stacks, ...wide) {
      const above = Math.min(...stacks.filter(q => !q.empty).map(q => q.top - dy)), most = r * 2.7 * G.grow / G.big;
      return Math.max(1, Math.min(most, above / G.head, ...wide.map(([w, room]) => room / w)));
    }
    // A line across a stack at a number of dollars, from x0 to x1, as if a level sheet were cut into it.
    function cut(what, q, dollars, x0, x1 = q.x + w) {
      const y = ground - q.high(dollars);
      cutAt = { x: q.x, y };
      view.cut = { x0, y, line: `<path class="cut" data-what="${what}" d="M${n(x0)} ${n(y)}H${n(x1)}M${n(q.x + w)} ${n(y)}l${n(dx)} ${n(-dy)}" fill="none" stroke="#171717" stroke-width="1.6"/>` };
      if (y < q.top - .5) view.names.push(`<path d="M${n(q.x)} ${n(y)}h${n(w)}l${n(dx)} ${n(-dy)}h${n(-w)}z" fill="#e4e2dc"/>`);
      view.names.push(view.cut.line);
    }
    // What's over the line, by answer, and what's under it: an amount, a few words, the answer, larger where the window is
    // tall. Two answers over the line stand side by side, short of the stack. Near the bottom of the picture the words go
    // beside the amount, and the ground's line stops short of them.
    function sides(x, above, below) {
      const y = cutAt.y, u = r * G.grow, big = G.big * G.grow;
      const say = (g, x, y1, x2, y2, y3, fit = 1) => view.names.push(`<g data-label="${g.label}" data-total="${g.total}">${amount(x, y1, g.total, big * fit)}${words('lab', x2, y2, g.says, sized(wordSize('lab', u * fit)))}${words('ans ' + ANSWER[g.label], x2, y3, g.label, sized(u * 1.75 * fit))}</g>`);
      const wide = g => Math.max(textWidth(usd(g.total), big), textWidth(g.says, wordSize('lab', u), 'label'), textWidth(g.label, u * 1.75)) + u * 1.6;
      const fit = Math.min(1, (right - r * .5 - x) / above.reduce((sum, g) => sum + wide(g), 0));
      above.reduce((at, g) => { say(g, at, y - u * 4.35, at, y - u * 2.85, y - u * .85, above.length > 1 ? fit : 1); return at + wide(g) * fit; }, x);
      if (!below) return;
      const first = y + u * .8 + big * .72, beside = first + u * 3.8 > H, last = first + u * (beside ? .35 : 3.45);
      if (beside) say(below, x, first, x + textWidth(usd(below.total), big) + u * .9, first - u * 1.3, last); else say(below, x, first, x, first + u * 1.5, last);
      if (last + u * .5 > ground) level = x ? [0, x - r] : [right - r, W];
    }

    [apart, oneAccount, oneAccount, underTheCap, withoutRecords, backToPlan, bothWays][step]();
    if (step !== WEIGH) view.under.unshift(`<path d="M${n(level[0])} ${n(ground)}H${n(level[1])}" stroke="#d5ccb8"/>`);
    return view;

    function apart() {
      const l = stand(only(['rollover']), left), q = stand(sorted(['added', 'afterTax']), right), mine = ['added', 'afterTax'].filter(k => s.amt[k]);
      const sw = r * 1.9, long = k => textWidth(KIND_WORDS[k][0], wordSize('lab', r), 'label');
      const by = growth([l, q], [textWidth(usd(s.amt.rollover), G.big), right - r * 2], ...mine.map(k => [sw + r * 1.1 + textWidth(usd(s.amt[k]), r * 1.6) + long(k), W - right]));
      crown(l, s.amt.rollover, 'rollover', l.empty ? 'Nothing rolled over' : KIND_NAMES.rollover, by); account(left, 'Your rollover IRA', 'What left the 401(k)');
      if (q.empty) crown(q, 0, '', 'Nothing added');
      // The two kinds already share this one, so each has its own line, in the order they lie.
      const u = r * by, x = right + (sw + r * .6) * by;
      mine.forEach((k, i) => {
        const y = q.top - dy - u * .95 - u * 1.95 * i, size = u * 1.6, lab = wordSize('lab', u);
        const room = W - x - u * .5 - textWidth(KIND_WORDS[k][0], lab, 'label'), wide = textWidth(usd(s.amt[k]), size), fit = Math.min(1, room / wide);
        view.names.push(`<g transform="translate(${n(right)} ${n(y)})">${plateSvg({ w: sw * .8 * by, dx: sw * .16 * by, dy: sw * .12 * by }, u * .5, [{ a: 0, b: 1, tone: k }])}</g>` +
          amount(x, y, s.amt[k], size * fit, k) + words('lab', x + wide * fit + u * .5, y, KIND_WORDS[k][0], sized(lab)));
      });
      account(right, 'Your other IRA', 'What you put in yourself');
    }

    function oneAccount() {
      const asked = step === STATE;
      const q = stand(s.plates, left, { marks: asked && s.limit ? [{ from: s.limit, to: Infinity, tone: s.rec.limit.over }] : [] });
      // With one limit for everything, all three kinds are covered until it's reached. Otherwise a plate takes the answer its
      // own dollars get, and where a limit is for some kinds only, the higher plates of those are the ones past it.
      if (asked && !s.limit) answered();
      if (asked && s.limit) cut('limit', q, s.limit, left, W);
      crown(q, s.total, ALL, q.empty ? 'Nothing in it yet' : 'In one IRA');
      account(left, 'Your IRA', s.total ? `Each plate is ${usd(s.unit)}` : '');
      if (q.empty) return;
      const groups = byAnswer(s, s.state);
      if (asked && s.limit) {
        const under = groups.find(g => g.label === 'Covered'), past = groups.find(g => g !== under);
        sides(G.beside, past ? [{ ...past, says: 'over the limit' }] : [], { ...under, says: past ? 'up to the limit' : `under the limit of ${usd(s.limit)}` });
        return;
      }
      // One row for each kind and the paper that shows it, or for each answer and the kinds that get it. The small plate by
      // a name looks like that kind's plates in the stack.
      const look = (g, k) => g.st === 'on' ? k : g.st, much = (dollars, of) => `<span class="much"${of ? ` data-of="${of}"` : ''}>${usd(dollars)}</span>`;
      // What happens to the growth on after-tax money goes under the answer for that money.
      const leftOut = g => s.growth && g.kinds.includes('afterTax');
      const rows = asked ? groups.map(g => `<div data-label="${g.label}" data-total="${g.total}">${much(g.total)}<strong class="${ANSWER[g.label]}">${g.label}</strong>${g.kinds.map(k => `<span class="kind">${chip(look(g, k))}<b>${KIND_NAMES[k]}</b></span>`).join('')}${leftOut(g) ? `<small>${s.growth}</small>` : ''}</div>`)
        : KINDS.filter(k => s.amt[k]).map(k => `<div>${much(s.amt[k], k)}<span class="kind">${chip(k)}<b>${KIND_NAMES[k]}</b></span><small>${RECORDS[k]}</small></div>`);
      // What the rows take one under another, in ems. Where there isn't the height, the words go beside the amounts.
      const em = r * G.grow, tall = asked ? groups.reduce((sum, g) => sum + 5.3 + 1.9 * g.kinds.length + (leftOut(g) ? 3.2 : 0), 0) : rows.length * 6.4;
      const low = tall + (rows.length - 1) * 4.4 > (G.tall + dy) / em, wide = Math.max(...(asked ? groups.map(g => g.total) : KINDS.map(k => s.amt[k])).map(d => textWidth(usd(d), em * 2)));
      view.over = `<div class="holds${low ? ' low' : ''}" style="left:${n(G.beside)}px;top:${n(ground - G.tall - dy)}px;width:${n(W - G.beside)}px;height:${n(G.tall + dy)}px;font-size:${n(em)}px;--wide:${n(wide)}px">${rows.join('')}</div>`;
    }

    /* Colors each plate by its own dollars' answer: plates of a kind fill its bands in the order they lie. */
    function answered() {
      const past = { rollover: 0, added: 0, afterTax: 0 };
      for (const { id, kind, n } of s.plates) {
        const bands = s.state.filter(b => b.kind === kind), from = bands[0].a + past[kind], to = from + n;
        past[kind] += n;
        view.spots.get(id).pieces = bands.filter(b => b.b > from && b.a < to).map(b => ({ a: (Math.max(b.a, from) - from) / n, b: (Math.min(b.b, to) - from) / n, tone: b.st === 'on' ? kind : b.st }));
      }
    }

    function underTheCap() {
      const l = stand(only(['rollover']), left), before = s.amt.rollover, x = W * .38;
      const marks = s.federal.filter(b => b.kind !== 'rollover' && b.st !== 'on').map(b => ({ from: b.a - before, to: b.b - before, tone: b.st }));
      const q = stand(sorted(['added', 'afterTax']), right, { marks });
      cut('cap', q, line, x);
      const answers = kinds => byAnswer(s, s.federal.filter(b => kinds.includes(b.kind))).map(g => g.label), added = answers(['added', 'afterTax']);
      const out = towardCap(s.amt, true), by = growth([l, q], [textWidth(usd(s.amt.rollover), G.big), x - r * 1.5], [textWidth(usd(out), G.big), W - right], [textWidth(usd(line), r * 1.4), right - x - r]);
      // The line's name over it and its figure under it, or both over it where the ground is too near.
      const { y } = cutAt, u = r * by, low = y + u * 2.1 > ground;
      view.names.push(words('lab', x, y - u * (low ? 2.1 : .6), 'The cap', sized(wordSize('lab', u))) + amount(x, y + u * (low ? -.6 : 1.55), line, u * 1.4));
      crown(l, s.amt.rollover, 'rollover', l.empty ? 'Nothing rolled over' : 'Outside the cap', by); account(left, 'What you rolled over', answers(['rollover'])[0]);
      crown(q, out, 'added+afterTax', q.empty ? 'Nothing added' : 'Counts toward the cap', by); account(right, 'What you added', added.length > 1 ? 'Covered up to the cap' : added[0]);
    }

    /* With nothing rolled over, the stack is the one the step before has: the same plates in the same order and colors. */
    function withoutRecords() {
      const over = overIt(s), rolled = s.amt.rollover > 0, past = s.federal.filter(b => b.st !== 'on').map(b => ({ from: b.a, to: b.b, tone: b.st }));
      const q = rolled ? stand(s.plates, right, { base: 'lost', marks: over.map(g => ({ from: line, to: Infinity, tone: g.st })) }) : stand(sorted(['added', 'afterTax']), right, { marks: past });
      cut('cap', q, line, 0);
      crown(q, s.total, ALL, q.empty ? 'Nothing in it yet' : 'Measured against the cap'); account(right, 'Your IRA', rolled ? 'No plate shows its source' : '');
      const kindsOf = { added: 'of contributions', afterTax: 'of after-tax money' };
      if (s.total) sides(0, over.map(g => ({ ...g, says: over.length > 1 ? kindsOf[g.kinds[0]] : 'over the cap' })),
        { label: 'Covered', total: Math.min(s.total, line), says: over.length ? 'up to the cap' : `under the cap of ${usd(line)}` });
    }

    function backToPlan() {
      const l = stand(only(['rollover', 'added']), left), q = stand(only(['afterTax']), right);
      crown(l, s.amt.rollover + s.amt.added, 'rollover+added', l.empty ? 'No pre-tax money' : 'Can go back into a 401(k)'); account(left, 'Pre-tax money', 'If the plan takes rollovers');
      crown(q, s.amt.afterTax, 'afterTax', q.empty ? 'No after-tax money' : 'Stays in the IRA'); account(right, 'After-tax money', 'Already taxed');
    }

    /* A table, and over its two columns the same money both ways, or over both of them the one IRA there is without a
       rollover. The table is measured first: the plates get the room it leaves, and it takes whatever they can't use. */
    function bothWays() {
      const two = s.amt.rollover > 0;
      const cells = weighs(s).map(([id, name, a, b]) => `<tr data-row="${id}"><th scope="row">${name}</th>${b ? `<td>${a}</td><td>${b}</td>` : `<td colspan="2">${a}</td>`}</tr>`).join('');
      const table = high => `<table class="weigh" style="font-size:${n(r * G.grow)}px${high ? `;height:${n(high)}px` : ''}"><thead><tr><td></td>${two ? '<th scope="col">Kept apart</th><th scope="col">Mixed together</th>' : '<th scope="col">Your IRA</th><td></td>'}</tr></thead><tbody>${cells}</tbody></table>`;
      const was = measure.innerHTML;
      measure.innerHTML = table(0);
      const least = measure.firstChild.offsetHeight || H * .5, wide = W * .38, gap = r * .9;
      measure.innerHTML = was;
      const k = Math.max(.05, Math.min((H - least - gap) / (G.tall + dy), (wide * .9 - r) / (2 * (w + dx)))), at = (G.tall + dy) * k, x1 = W * .24, x2 = x1 + wide;
      view.over = table(H - at - gap);
      const one = (w + dx) * k;
      view.names = (two ? [[x1, one * 2 + r], [x2, one]] : [[x1, one]]).map(([x, long]) => `<path d="M${n(x)} ${n(at)}h${n(long)}" stroke="#171717" stroke-width="1.6"/>`);
      if (!two) { stand(s.plates, x1, { k, at }); return; }
      // The same plates mixed, drawn as a copy. The ones that have been moving all along are the two stacks beside it.
      stand(s.plates, x2, { k, at });
      view.under.push(`<g class="copy">${s.plates.map(p => plateGroup(p.id, view.spots.get(p.id), skin(G, view.spots.get(p.id)))).join('')}</g>`);
      view.spots.clear();
      stand(only(['rollover']), x1, { k, at }); stand(sorted(['added', 'afterTax']), x1 + one + r, { k, at });
    }
  }

  const skin = (G, spot) => plateSvg(G, spot.h, spot.pieces);
  const placed = ({ x, y, k }) => `translate(${px(x)} ${px(y)})${k === 1 ? '' : ` scale(${k.toFixed(4)})`}`;
  const toneOf = spot => spot.pieces.map(c => c.tone).join(' ');
  function plateGroup(id, spot, inner) { return `<g class="plate" data-id="${id}" data-kind="${spot.kind}" data-tone="${toneOf(spot)}" transform="${placed(spot)}">${inner}</g>`; }

  /* ---------- Getting there ---------- */

  /* The mover eases a whole step. Here each plate has its own start and its own ease, so the step's is taken back out. */
  const evenly = q => q < .5 ? Math.cbrt(q / 4) : 1 - Math.cbrt(2 * (1 - q)) / 2;
  // How far along something is that starts at a and takes b, calm at both ends.
  const during = (t, a, b) => { const q = Math.max(0, Math.min(1, (t - a) / b)); return q * q * q * (q * (6 * q - 15) + 10); };

  /* Every plate at rest, in the order that draws the lower ones first. A plate that was there already stays the same
     element, so nothing blinks, and whatever way a step was reached its drawing comes out the same. */
  function settlePlates(m) {
    const { G, view, stack } = m, order = [...view.spots].sort(([a, p], [b, q]) => q.y - p.y || p.x - q.x || (a < b ? -1 : 1)), next = new Map();
    order.forEach(([id, spot], i) => {
      const inner = skin(G, spot);
      let plate = m.plates.get(id);
      if (!plate) { stack.insertAdjacentHTML('beforeend', plateGroup(id, spot, inner)); plate = { e: stack.lastChild, inner }; }
      const { e } = plate;
      if (plate.inner !== inner) e.innerHTML = plate.inner = inner;
      e.removeAttribute('opacity'); e.dataset.tone = toneOf(spot); e.setAttribute('transform', placed(spot));
      if (stack.children[i] !== e) stack.insertBefore(e, stack.children[i]);
      plate.spot = spot; next.set(id, plate); m.plates.delete(id);
    });
    for (const { e } of m.plates.values()) e.remove();
    m.plates = next;
  }

  /* The pairs of kinds that share a stack. */
  function pairs(view) {
    const x = {};
    for (const spot of view.spots.values()) x[spot.kind] = spot.x;
    return KINDS.flatMap((a, i) => KINDS.slice(i + 1).filter(b => a in x && x[a] === x[b]).map(b => a + ' ' + b));
  }

  /* What kind of move it is, from the pairs of kinds that part and the pairs that come together. With both, contributions
     change stacks: out of the rollover's, or into it. */
  function wayOf(was, view) {
    const old = pairs(was), now = pairs(view), part = old.filter(p => !now.includes(p)), join = now.filter(p => !old.includes(p));
    if (!part.length) return join.length ? 'mix' : 'together';
    if (!join.length) return 'sort';
    return part.includes('rollover added') ? 'out' : 'in';
  }

  /* Plans the way from what's shown to view, for paint to follow: when each plate goes across (x) and when it goes up or
     down (y), as [start, length] in a step that lasts from 0 to 1. Plates that share a stack don't pass through one another.
     To mix, they first rise to their places with room between them, and then slide in, from the bottom up. To sort
     themselves they slide out first and settle after. On arrival they come down into place. */
  function plan(m, view, arriving) {
    const was = m.view, trip = { plates: [], fades: [], arriving }, spots = [...view.spots];
    const top = Math.min(...spots.map(([, q]) => q.y)), low = Math.max(...spots.map(([, q]) => q.y));
    m.view = view;
    if (arriving) settlePlates(m);
    const way = arriving ? 'drop' : wayOf(was, view);
    trip.ms = { drop: 1700, together: 1700, mix: 2200 }[way] || 1900;
    for (const [id, to] of spots) {
      const plate = m.plates.get(id), rank = low > top ? (low - to.y) / (low - top) : 0, from = arriving ? { ...to, y: to.y - m.G.rem * 2.2 } : plate.spot, added = to.kind === 'added';
      const [x, y] = {
        drop: [[0, 1], [.4 * rank, .46]],
        mix: [[.36 + .2 * rank, .36], [.05, .42]],
        sort: [[.05 + .17 * (1 - rank), .38], [.47, .42]],
        together: [[.04, .84], [.04, .84]],
        // Contributions leave the rollover and join the after-tax money, or the other way around.
        out: [added ? [.05, .4] : [.42, .46], [.42, .46]],
        in: [added ? [.48, .42] : [.05, .46], [.05, .46]]
      }[way];
      const p = { plate, from, to, x, y, grows: Math.abs(from.h - to.h) > .01, recolors: toneOf(from) !== toneOf(to) || from.pieces.length !== to.pieces.length };
      if (p.recolors && !p.grows) { plate.inner = null; plate.e.innerHTML = skin(m.G, { ...from, h: to.h }) + `<g opacity="0">${skin(m.G, to)}</g>`; }
      trip.plates.push(p);
    }
    // Drawing that's the same before and after stays as it is. The rest goes out, and then what's new comes in.
    // The cap's line is longer at one step than at the next: the part they share stays, and the rest comes or goes.
    const kept = !arriving && was.cut && view.cut && Math.abs(was.cut.y - view.cut.y) < .1 ? (was.cut.x0 > view.cut.x0 ? was : view).cut.line : null;
    for (const part of ['under', 'names']) {
      const old = arriving ? [] : was[part].filter(s => s !== kept && !view[part].includes(s)), fresh = view[part].filter(s => s !== kept && (arriving || !was[part].includes(s))), box = m[part];
      const same = view[part].filter(s => !fresh.includes(s));
      if (part === 'names' && kept && !same.includes(kept)) same.push(kept);
      box.innerHTML = same.join('') + `<g>${old.join('')}</g><g opacity="0">${fresh.join('')}</g>`;
      trip.fades.push([box.children[box.children.length - 2], box.lastChild]);
    }
    trip.over = arriving ? '' : was.over;
    return trip;
  }

  function paint(m, settled) {
    const { view, trip, stack } = m;
    if (settled) {
      m.trip = null; settlePlates(m);
      m.under.innerHTML = view.under.join(''); m.names.innerHTML = view.names.join('');
      m.over.innerHTML = m.shown = view.over; m.over.removeAttribute('style');
      return;
    }
    if (!trip) return;
    const t = evenly(m.now.q), mid = (a, b, q) => a + (b - a) * q, out = 1 - during(t, 0, .2), back = during(t, .78, .22);
    for (const p of trip.plates) {
      const { plate, from, to } = p, rise = during(t, ...p.y), k = from.k === to.k ? to.k : mid(from.k, to.k, rise);
      p.now = mid(from.y, to.y, rise);
      plate.e.setAttribute('transform', placed({ x: mid(from.x, to.x, during(t, ...p.x)), y: p.now, k }));
      if (trip.arriving) plate.e.setAttribute('opacity', px(during(t, p.y[0], .3)));
      const shade = p.recolors ? px(during(t, .3, .6)) : 0;
      if (p.grows) { const h = mid(from.h, to.h, rise); plate.inner = null; plate.e.innerHTML = skin(m.G, { ...from, h }) + (p.recolors ? `<g opacity="${shade}">${skin(m.G, { ...to, h })}</g>` : ''); }
      else if (p.recolors) plate.e.lastChild.setAttribute('opacity', shade);
    }
    // A lower plate is drawn before a higher one, all the way. Few change places in one frame.
    trip.plates.sort((a, b) => b.now - a.now);
    trip.plates.forEach(({ plate: { e } }, i) => { if (stack.children[i] !== e) stack.insertBefore(e, stack.children[i]); });
    for (const [old, fresh] of trip.fades) { old.setAttribute('opacity', px(out)); fresh.setAttribute('opacity', px(back)); }
    const words = back > 0 ? view.over : trip.over;
    if (m.shown !== words) m.over.innerHTML = m.shown = words;
    m.over.setAttribute('style', `opacity:${px(back > 0 ? back : out)}`);
  }

  /* ---------- The picture in words, for a reader who can't see it ---------- */

  /* Only of the money there is: with nothing rolled over, say, there's one stack and nothing beside the cap. */
  function tells(s, step) {
    const { rollover, added, afterTax } = s.amt, says = { rollover: 'rolled over', added: 'of contributions and growth', afterTax: 'of after-tax money' }, cap = usd(s.cap.amount), law = briefName(s.rec);
    const kinds = KINDS.filter(k => s.amt[k]).map(k => `${usd(s.amt[k])} ${says[k]}`).join(', '), told = groups => groups.map(g => `${g.label}, ${usd(g.total)}`).join('; ');
    const both = rollover && added + afterTax, over = overIt(s), past = overCap(s.amt, s.cap.amount, false), limit = s.limit ? ` A line across the stack marks the limit, ${usd(s.limit)}.` : '';
    if (!s.total) return ['Two IRAs, with no money in either yet.', 'One IRA, with no money in it yet.', `The same IRA under ${law} law, with no money in it yet.`, `Nothing was rolled over, and nothing was added to measure against the federal cap of ${cap}.`,
      `One IRA, with no money in it yet to measure against the federal cap of ${cap}.`, 'There’s no pre-tax money, and no after-tax money.', 'A table about one IRA, with no money in it yet.'][step];
    return [
      `${both ? 'Two stacks of plates, one for each IRA.' : `One stack of plates, in the IRA for ${rollover ? 'the rollover. Nothing is in the other one.' : 'what’s added. Nothing was rolled over.'}`} Every plate is the same amount of money, and its color shows its source: ${kinds}.`,
      `The plates ${both ? 'of both IRAs mixed into one stack' : 'in one IRA, in one stack'}. Each keeps the color of its source: ${kinds}.`,
      `The same stack under ${law} law. ${told(byAnswer(s, s.state))}.${s.growth && afterTax ? ' ' + s.growth : ''}${limit}`,
      rollover ? `The rollover stands outside the federal cap of ${cap}. ${added + afterTax ? `What was added is measured against it: ${usd(towardCap(s.amt, true))}` : 'Nothing was added to measure against it'}.`
        : `Nothing was rolled over. What was added is measured against the federal cap of ${cap}: ${usd(towardCap(s.amt, true))}.`,
      `${rollover ? 'All the plates in one grey stack, with nothing to show their source, measured' : 'The same plates, measured'} against the cap of ${cap}: ${past ? `${usd(past)} is over it${rollover ? '' : ': ' + told(over)}` : 'none of it is over'}.`,
      `${rollover + added ? `The pre-tax plates, ${usd(rollover + added)}, stand apart: they can go back into a 401(k).` : 'There’s no pre-tax money.'} ${afterTax ? `The after-tax plates, ${usd(afterTax)}, stay in the IRA.` : 'There’s no after-tax money.'}`,
      both ? 'The same plates shown twice, small: kept in two stacks, and mixed in one. A table under them compares the two ways.'
        : rollover ? 'The same stack shown twice, small, since nothing was added to the rollover. A table under it compares the two ways.' : 'The same plates in one stack, small, since nothing was rolled over. A table under it is about one IRA.'
    ][step];
  }

  /* ---------- Drawing a step ---------- */

  function render(ctx, step, from) {
    const still = from === step, arriving = from < 0 || !ctx.add;
    if (arriving) {
      ctx.page.innerHTML = '<div class="told"></div><div class="pic"><svg role="img"><g></g><g></g><g></g></svg><div class="over"></div></div>';
      ctx.panel.innerHTML = stateSelect() + '<div class="said"></div>';
      const svg = ctx.page.querySelector('.pic svg'), [under, stack, names] = svg.children;
      const m = ctx.add = { told: ctx.page.querySelector('.told'), said: ctx.panel.querySelector('.said'), over: ctx.page.querySelector('.over'), svg, under, stack, names, plates: new Map(), shown: '', now: { q: 0 } };
      m.go = mover(m.now, settled => paint(m, settled));
      follow(m);
    }
    openers(ctx.panel, step === APART ? [] : ['amounts']);   // the first step has the sliders
    const m = ctx.add, scene = sceneOf(Choice.state, Choice.amounts), [kicker, statement, lede, panel] = WORDS[step](scene), words = headline(kicker, statement, lede);
    let faded = [];
    if (still) for (const [box, html] of [[m.told, words], [m.said, panel]]) { box.classList.remove('fade'); box.innerHTML = html; }
    else faded = [fadeIn(m.told, words), fadeIn(m.said, panel)];
    // A choice made since the last drawing can bring plates that aren't there yet. The step being left is drawn with it
    // first, at once, so every plate has a place to start from.
    if (!still && !arriving && (m.scene.code !== scene.code || KINDS.some(k => m.scene.amt[k] !== scene.amt[k]))) { m.view = measured(m, scene, from); paint(m, true); }
    const view = measured(m, scene, step);
    if (still) { m.view = view; return m.go({ q: 1 }, 0); }
    m.trip = plan(m, view, arriving); m.now.q = 0;
    return Promise.all([m.go({ q: 1 }, m.trip.ms), ...faded]);
  }

  /* Measured each time: the window, or Present, may have changed the room. */
  function measured(m, scene, step) {
    const box = picBox(m.svg.parentNode);
    m.G = roomOf(box); m.scene = scene;
    m.svg.setAttribute('viewBox', `0 0 ${n(box.w)} ${n(box.h)}`);
    m.svg.setAttribute('aria-label', tells(scene, step));
    return viewOf(m.G, scene, step, m.over);
  }

  /* The sliders. The picture and the words follow the thumb at once, and the slider under the hand stays the same one. */
  function follow(m) {
    m.said.addEventListener('input', e => {
      const kind = e.target.name;
      if (!SLIDERS[kind]) return;
      Choice.setAmounts({ [kind]: +e.target.value });
      const s = sceneOf(Choice.state, Choice.amounts), row = e.target.closest('.mix');
      e.target.style.setProperty('--at', e.target.value / SLIDERS[kind][0]); e.target.setAttribute('aria-valuetext', usd(s.amt[kind]));
      row.querySelector('output').textContent = usd(s.amt[kind]);
      m.said.querySelector('.note').innerHTML = sliderNote(s);
      m.told.querySelector('.stmt').innerHTML = WORDS[APART](s)[1];
      m.view = measured(m, s, APART); m.go({ q: 1 }, 0);
    });
    // Let go of the thumb and the keys go back to the steps, so a clicker works again straight away.
    m.said.addEventListener('pointerdown', e => {
      if (!e.target.matches('.mix input')) return;
      const done = () => { removeEventListener('pointerup', done); removeEventListener('pointercancel', done); e.target.blur(); };
      addEventListener('pointerup', done); addEventListener('pointercancel', done);
    });
  }

  CHAPTERS.add = {
    id: 'add', title: 'What you add',
    steps: ['Two accounts', 'Mixed together', 'What the state asks', 'What bankruptcy asks', 'Without records', 'After-tax money', 'Apart or together'].map(label => ({ label })),
    render
  };
})();
