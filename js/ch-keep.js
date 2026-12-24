/* Chapter 4, Keep it covered: the first chapter's two buildings after the move, with six marks on them. Each step adds
   one mark, and its line in the panel. */
(() => {
  // The money has crossed by the covered way, and what was added is in (HOUSES_VIEW in js/draw.js).
  const SHOWN = { claims: 1, move: 1, pass: 1, out: 0, ira: 1, add: 1, federal: 0, through: 0 };
  const CLOSING = 'Protection is one part of the decision. Costs, investment choices, and access before 59½ can differ too.';
  const LAST = 5;

  /* Six things to keep: the name of its step, its title and its line, where its mark is, for a reader who can't see the
     picture, and the rule behind it, if it's a federal one. A mark on money that isn't there says where it would be. The
     last line is the state's own answer. */
  const KEEPS = [
    { step: 'Move it directly', title: 'Move it directly.', line: 'Plan to IRA. If there’s a check, it’s made out to the IRA, not to you.', where: () => 'on the way between the buildings', rule: 'directCheck' },
    { step: 'Leave it in', title: 'Leave it in until you spend it.', line: 'Money moved to a bank or brokerage account can lose its cover.', where: amt => amt.rollover ? 'on the rolled-over money' : 'where rolled-over money would be', rule: 'cashedOut' },
    { step: 'Keep the statement', title: 'Keep the rollover statement.', line: 'It shows which dollars came from the plan. In states that ask, it’s the proof.', where: amt => amt.rollover && amt.added + amt.afterTax ? 'where the rolled-over money meets the rest' : 'where rolled-over money would meet the rest', rule: 'form5498' },
    { step: 'Form 8606', title: 'File Form 8606 for after-tax money.', line: 'It keeps those dollars from being taxed twice.', where: amt => amt.afterTax ? 'on the after-tax money' : 'where after-tax money would be', rule: 'form8606' },
    { step: 'No deals with it', title: 'No deals with your own IRA.', line: 'Borrowing from it or using it for yourself can end the IRA.', where: () => 'on a post that holds up the roof', rule: 'ownDeals' },
    { step: 'Who inherits it', title: 'Plan for who inherits it.', where: () => 'beside the IRA' }
  ];

  /* ---------- The words ---------- */

  function inheritedLine(rec, say) {
    const { is, why } = rec.others.inherited;
    return `An IRA left to someone other than a spouse, in ${escHtml(briefName(rec))}: <b class="is">${OTHER_ANSWERS[is]}</b>. ${say(why)}`;
  }

  /* All six, so the panel's lines never move. render hides the ones still to come. */
  function listHtml(scene) {
    const say = words => fillFigures(scene.code, words);
    return `<ol class="list keeps">${KEEPS.map(k => `<li><span><b>${k.title}</b> ${k.line || inheritedLine(scene.rec, say)}</span></li>`).join('')}</ol>`;
  }
  /* The rule behind each line, by its number, which stays on the source's line. They're under the picture, because the six lines fill the panel. */
  function sourcesHtml(scene) {
    return KEEPS.map((k, i) => `<span>${i + 1}.\u00a0${k.rule ? link(FED[k.rule].cite, FED[k.rule].url) : sourceLinks(scene.rec, scene.rec.others.inherited.src)}</span>`).join(' ');
  }

  function tells(scene, step) {
    return `The 401(k), now empty, and the IRA it moved to, under ${briefName(scene.rec)} law. ` +
      (step ? `Marks 1 to ${step + 1}` : 'Mark 1') + ': ' + KEEPS.slice(0, step + 1).map(k => k.where(scene.amt)).join('; ') + '.';
  }

  /* ---------- The marks ---------- */

  /* Where the six stand: [{ x, y }], each as near its own spot as it can be without covering any words. Worked out from
     the drawing's numbers, so it's right in a box that isn't on the page. */
  function placeMarks(G, scene, r) {
    const { rem, dx, dy, k, over, plan, ira, ground, zone, bh, mh, roofY, lab, t, way, W } = G, { amt } = scene;
    const left = ira.in + dx * .2, seam = left + amt.rollover * k, last = seam + amt.added * k, right = last + amt.afterTax * k, top = ground - mh + dy * .2;
    const taken = [...G.labels.all.boxes], put = [];
    // The two names under the ground, as wordsSvg in js/draw.js sets them.
    for (const [b, words, law] of [[plan, ...HOUSE_NAMES.plan], [ira, HOUSE_NAMES.ira, briefName(scene.rec) + ' law']])
      taken.push({ l: b.x0, r: b.x0 + textWidth(words, wordSize('nm', rem)), t: ground + rem * .5, b: ground + rem * 2.5 }, { l: b.x0, r: b.x0 + textWidth(law, lab, 'label'), t: ground + rem * 2.6, b: ground + rem * 3.9 });
    const clear = (x, y) => x - r > 1 && x + r < W - 1 && y + r < ground + zone - 1 &&
      taken.every(t => Math.hypot(x - Math.max(t.l, Math.min(t.r, x)), y - Math.max(t.t, Math.min(t.b, y))) > r + 3) && put.every(p => Math.hypot(p.x - x, p.y - y) > r * 2 + 5);
    // Where a mark goes when there's no room for it anywhere in the building: under it.
    const under = { l: ira.x0, r: ira.x1 + dx * .6, t: ground + r + 3, b: ground + zone - r };
    /* The free place nearest to x, y inside a box; if there's none, in a wider one around it; then under the building. */
    const near = (x, y, box, wider) => {
      for (const b of [box, wider, under]) {
        let best = null;
        const step = r / 3, across = Math.max(0, Math.ceil((b.r - b.l) / step)), down = Math.max(0, Math.ceil((b.b - b.t) / step));
        for (let i = 0; i <= across; i++) for (let j = 0; j <= down; j++) {
          const p = { x: b.l + (across ? (b.r - b.l) * i / across : 0), y: b.t + (down ? (b.b - b.t) * j / down : 0) }, far = Math.hypot(p.x - x, p.y - y);
          if ((!best || far < best.far) && clear(p.x, p.y)) best = { ...p, far };
        }
        if (clear(x, y)) best = { x, y };
        if (best) return put[put.push({ x: best.x, y: best.y }) - 1];
      }
      return put[put.push({ x, y }) - 1];
    };
    const room = { l: ira.x0 + over + r, r: ira.x1 - over - r, t: roofY + r, b: ground - r };
    const between = { l: plan.x1 + r, r: ira.x0 - r, t: roofY + r, b: ground - r };
    const block = (a, b) => b - a > r * 2 ? { l: a + r, r: b - r, t: top + r, b: ground - r } : { l: (a + b) / 2, r: (a + b) / 2, t: top, b: ground - r };
    near(way.x + way.w / 2, way.y + t * .12, between, between);
    near(left + Math.min(amt.rollover * k * .5, r * 4), top + r * 1.6, block(left, seam), room);
    near(seam, top, { l: seam, r: seam, t: top - r, b: ground - r }, room);
    near((last + right) / 2, ground - mh * .22, block(last, right), room);
    near(ira.x1 - over, roofY + bh * .2, { l: ira.x1 - over, r: ira.x1 - over, t: roofY + r, b: ground - r }, { ...room, r: ira.x1 + dx * .5 });
    near(ira.x1 - r, ground + rem * 1.5, { l: ira.x1 - rem * 9, r: ira.x1 + dx * .6, t: under.t, b: under.b }, under);
    return put;
  }

  /* The marks up to step. The newest is gold; the ones from after fresh on grow to their size as grown goes from 0 to 1. */
  function marksSvg(spots, r, step, fresh, grown) {
    const n = drawNum;
    return spots.slice(0, step + 1).map(({ x, y }, i) => {
      const now = i === step, size = i > fresh ? grown : 1;
      return `<g class="mark${now ? ' now' : ''}" data-n="${i + 1}" transform="translate(${n(x)} ${n(y)})${size < 1 ? ` scale(${(.4 + .6 * size).toFixed(3)})` : ''}"${size < 1 ? ` opacity="${size.toFixed(2)}"` : ''}>` +
        `<circle r="${n(r)}"/><text y="${n(r * .39)}" text-anchor="middle" font-size="${n(Math.max(12, r * 1.12))}">${i + 1}</text></g>`;
    }).join('');
  }

  /* ---------- Drawing a step ---------- */

  function render(ctx, step, from) {
    const still = from === step, arriving = from < 0 || !ctx.keep;
    let faded = [];
    if (arriving) {
      ctx.page.innerHTML = '<div class="told once"></div><div class="pic"><svg role="img"><g></g><g></g></svg></div><p class="raised"></p><p class="closing"></p><p class="src"></p>';
      ctx.panel.innerHTML = stateSelect() + '<div class="said"></div>';
      openers(ctx.panel, ['state', 'amounts', 'others']);
      const svg = ctx.page.querySelector('.pic svg'), [scene, marks] = svg.children;
      const m = ctx.keep = { svg, said: ctx.panel.querySelector('.said'), late: ctx.page.querySelector('.raised'), closing: ctx.page.querySelector('.closing'), sources: ctx.page.querySelector('.src'), now: { claims: 0, mark: 0 } };
      m.go = mover(m.now, settled => {
        // Once the claims are down the buildings stay as they are, and a step draws only its mark.
        if (!m.whole) { scene.innerHTML = housesSvg(m.G, m.scene, { ...SHOWN, claims: m.now.claims }, settled); m.whole = settled; }
        marks.innerHTML = marksSvg(m.spots, m.r, m.step, m.fresh, Math.max(0, m.now.mark * 2 - 1));
      });
      m.closing.textContent = CLOSING;
      const told = ctx.page.querySelector('.told'), words = headline('After the move', 'Six things keep the roof on.', 'The protection comes with the account. These are the places it can be lost, or be hard to prove later.');
      if (still) told.innerHTML = words; else faded = [fadeIn(told, words)];
    }
    const m = ctx.keep, anew = arriving || still;
    if (anew) {
      // The sources first: a long one leaves the picture a line less.
      m.scene = housesScene(Choice.state, Choice.amounts, HOUSE_NAMES); m.sources.innerHTML = sourcesHtml(m.scene); m.late.textContent = lateLimit(Choice.state);
      const box = picBox(m.svg.parentNode);
      m.G = houses({ ...box, oneRoof: true }, m.scene); m.r = Math.max(11.5, box.rem * .95); m.spots = placeMarks(m.G, m.scene, m.r); m.whole = false;
      m.svg.setAttribute('viewBox', `0 0 ${drawNum(box.w)} ${drawNum(box.h)}`);
      if (still) { m.said.classList.remove('fade'); m.said.innerHTML = listHtml(m.scene); } else faded.push(fadeIn(m.said, listHtml(m.scene)));
    }
    [m.said.querySelector('.list'), m.sources].forEach(list => [...list.children].forEach((e, i) => { e.classList.toggle('out', i > step); e.classList.toggle('now', i === step); }));
    m.svg.setAttribute('aria-label', tells(m.scene, step));
    m.closing.classList.toggle('out', step < LAST);
    m.step = step; m.fresh = arriving ? -1 : from;
    if (!still) m.now.mark = 0;
    return Promise.all([m.go({ claims: 1, mark: 1 }, still ? 0 : arriving ? 1700 : 750), ...faded]);
  }

  CHAPTERS.keep = { id: 'keep', title: 'Keep it covered', steps: KEEPS.map(k => ({ label: k.step })), render };
})();
