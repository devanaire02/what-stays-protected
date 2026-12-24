/* Start: the opening. The two buildings once the money has moved, as large as the page allows; the state picker, with that
   state's answer, over the roof it changes; and the four chapters on one line. */
(() => {
  // What each chapter answers, under its name.
  const ASKS = {
    move: 'What covers the money, before and after?',
    state: 'What does your state’s statute say?',
    add: 'What if other money joins the same IRA?',
    keep: 'What keeps the roof on after the move?'
  };
  // The picture's words (housesScene in js/draw.js). Two of the claims are named, over the plan, where the picker isn't.
  // Under the IRA there's room for the link to the amounts, whichever of its two names it has.
  const OPENS = { sample: 'Sample amounts', own: 'Your amounts' };
  const SAYS = { ...HOUSE_NAMES, note: OPENS.sample, falling: [[.03, 'A lawsuit'], [.19, 'A business debt']] };
  // How long one state's roof takes to give way to another's.
  const CHANGE = 1100;

  function pageHtml() {
    return `<div class="opening">${headline('When a 401(k) becomes an IRA', '<span>The money moves.</span> The roof changes.', 'What a creditor can and can’t reach once a 401(k) is rolled over to an IRA.')}
      <div class="pic"><div class="fore">${stateSelect()}<div class="answer"></div></div><svg role="img"></svg><button type="button" class="given" data-opens="amounts"></button></div>
      <nav class="doors" aria-label="The four chapters">${CHAPTER_ORDER.map(id => `<button type="button" class="door" data-open="${id}"><b>${escHtml(chapterName(id))}</b><span>${ASKS[id]}</span></button>`).join('')}</nav></div>`;
  }

  function answerHtml(code) {
    const [big, small, tone] = shortAnswer(code);
    return `<strong class="big ${tone}">${big}</strong><p>${small}</p>`;
  }

  function tells(scene) {
    return `The 401(k), now empty, under federal law. Beside it, the IRA the money moved to, under ${briefName(scene.rec)} law: ${bandsInWords(scene, scene.state)}.`;
  }

  /* How far down the longest of all the states' answers would reach. */
  function reach(m) {
    const all = document.createElement('div');
    all.style.cssText = `position:absolute;visibility:hidden;width:${m.answer.clientWidth}px`;
    all.innerHTML = Object.keys(STATES).map(code => `<div class="answer">${answerHtml(code)}</div>`).join('');
    m.fore.append(all);
    const tallest = Math.max(...[...all.children].map(e => e.offsetHeight));
    all.remove();
    return Math.max(m.fore.offsetHeight, m.answer.offsetTop + tallest);
  }

  /* The box every state's picture is drawn in, { w, h, rem, sky, share, big, left }: under the longest answer, and on the
     ground that leaves room for the deepest labels of any state. So the buildings stand in one place whichever state is
     picked. It takes all fifty-one drawings to find, so it's kept while the window, the amounts and the figures are the
     same. */
  let kept = { key: '' };
  function stage(m, scene) {
    const { w, h, rem } = picBox(m.svg.parentNode), amounts = Choice.amounts;
    const key = JSON.stringify([w, h, rem, amounts, capOn(), Object.keys(PROT.states).map(code => limitOn(code))]);
    if (kept.key !== key) {
      // The picture is chapter 1's own, enlarged where the page has more room than a chapter does.
      const big = Math.max(1, Math.min(1.25, w / rem / 66, h / rem / 40)), room = { w: w / big, h: h / big, rem };
      kept = { ...room, big, key, left: houses(room, scene).ira.x0 * big };
    }
    m.all.style.setProperty('--ira', drawNum(kept.left) + 'px'); m.all.style.setProperty('--big', kept.big);
    if (!kept.share) {   // once the answer is as wide as the building under it
      kept.sky = (reach(m) + rem * 1.6) / kept.big;
      kept.share = sharedFrame(kept, Object.keys(STATES).map(code => housesScene(code, amounts, SAYS)));
    }
    return kept;
  }

  /* Draws the picture for a scene into m.svg. */
  function drawPicture(m, scene) {
    const room = stage(m, scene), told = m.told.offsetHeight, G = houses({ ...room, told: (told + room.rem * .9) / room.big }, scene);
    // The claims that land between the buildings stand evenly there, clear of both and of the words over the IRA.
    const from = G.plan.x1 + G.dx, lands = s => s.x - s.d * G.dx, between = G.seeds.filter(s => lands(s) > G.plan.x1 && lands(s) < G.ira.x0);
    between.forEach((s, i) => { s.x = from + (G.ira.x0 - from) * (i + .5) / between.length; });
    m.clear = m.fore.offsetHeight;
    m.svg.style.setProperty('--fore', drawNum(m.clear) + 'px'); m.svg.style.setProperty('--told', drawNum(told) + 'px');
    m.svg.setAttribute('viewBox', `0 0 ${drawNum(room.w)} ${drawNum(room.h)}`);
    m.svg.setAttribute('aria-label', tells(scene));
    m.given.textContent = Choice.sample ? OPENS.sample : OPENS.own; m.given.style.top = drawNum((G.ground + G.rem * NOTE_ROW[0]) * room.big) + 'px';
    // After the move, with nothing falling. The ground goes on to the edges of the page.
    m.svg.innerHTML = `<path d="M${drawNum(-room.w)} ${drawNum(G.ground)}H${drawNum(room.w * 2)}" stroke="#b9b2a3"/>` + housesSvg(G, scene, {}, false);
  }

  /* Another state: its roof comes up as the last one goes. All the states share one ground (stage), so the 401(k), the
     money and everything else the two have in common stay still. The words that differ, the answer over the roof among
     them, leave in the first half and arrive in the second, so what can be read is always about one state. */
  function change(m, scene) {
    const old = m.svg.cloneNode(true), said = m.answer.cloneNode(true), before = m.clear;
    said.style.cssText = `position:absolute;left:${m.answer.offsetLeft}px;top:${m.answer.offsetTop}px;width:${m.answer.offsetWidth}px;margin:0`;
    for (const e of [old, said]) { e.classList.add('old'); e.setAttribute('aria-hidden', 'true'); }
    m.svg.before(old); m.answer.after(said);
    m.answer.innerHTML = answerHtml(scene.code);
    drawPicture(m, scene);
    const words = [old, m.svg].map(svg => [...svg.querySelectorAll('text')]), same = words.map(l => new Set(l.map(t => t.outerHTML)));
    const going = [said, ...words[0].filter(t => !same[1].has(t.outerHTML))], coming = [m.answer, ...words[1].filter(t => !same[0].has(t.outerHTML))];
    const now = { on: 0 }, go = mover(now, () => {
      const out = Math.min(1, now.on * 2), back = Math.max(0, now.on * 2 - 1);
      m.svg.style.opacity = now.on; old.style.opacity = 1 - now.on;
      for (const e of going) e.style.opacity = 1 - out;
      for (const e of coming) e.style.opacity = back;
      // The claims draw back before a longer answer comes, and follow a shorter one down only once the last has gone.
      const clear = before + (m.clear - before) * (m.clear > before ? out : back);
      for (const svg of [old, m.svg]) svg.style.setProperty('--fore', drawNum(clear) + 'px');
    });
    return go({ on: 1 }, CHANGE).then(() => { old.remove(); said.remove(); for (const e of [m.svg, ...coming]) e.style.opacity = ''; });
  }

  function render(ctx, step, from) {
    let faded = null;
    if (from < 0 || !ctx.start) {
      faded = fadeIn(ctx.page, pageHtml());
      const q = s => ctx.page.querySelector(s);
      ctx.start = { all: q('.opening'), svg: q('.pic svg'), told: q('.lede'), fore: q('.fore'), answer: q('.answer'), given: q('.given'), code: null, moving: null, clear: 0 };   // clear: how far down the picker and the answer reach
    }
    const m = ctx.start;
    if (m.moving) return m.moving.then(() => render(ctx, step, 0));
    const scene = housesScene(Choice.state, Choice.amounts, SAYS), last = m.code;
    m.code = scene.code;
    if (last && last !== scene.code) return m.moving = change(m, scene).finally(() => { m.moving = null; });
    m.answer.innerHTML = answerHtml(scene.code);
    drawPicture(m, scene);
    return faded || Promise.resolve();
  }

  VIEWS.start = { render };
})();
