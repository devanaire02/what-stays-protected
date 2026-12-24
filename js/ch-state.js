/* Chapter 2, Your state: the statute's own words in large type, five questions that find their answers in them, and
   then every state's roof together. Steps 0 to 6 are The words, with a second state beside the first if one is picked;
   step 7 is All states. */

/* Makes a state the chosen one and shows its words, on their own, in Present or out of it. A code that isn't a state
   changes nothing and answers false. */
var openWords;

(() => {
  const ALL5 = 6, MAP = 7;
  const ASKS = ['Which accounts?', 'Against which claims?', 'Up to how much?', 'Does it ask where the money came from?', 'What are the conditions?'];
  const NUMBERS = ['one', 'two', 'three', 'four', 'five'];
  const LEDES = [
    'Once the money leaves the 401(k), the account has to be on the state’s list.',
    'The words here decide what a creditor with a judgment can do.',
    'Look for a dollar figure, or a test that works like one.',
    'This is the one that decides whether mixing dollars matters.',
    'What has to stay true, and which claims get through.'
  ];
  const ROWS = { account: 'It looks at the account', source: 'It asks where the money came from', limit: 'It sets a limit or asks what’s necessary' };
  // The statute's type in rem, and its line height: least and most. A passage that doesn't fit at the least scrolls in its
  // own column, and in a very low window it gives up a little more, down to tight, so that a whole phrase shows at once.
  // The most stays under the headline's own size.
  const TYPE = { alone: { size: [1.4, 3.3], line: [1.46, 1.66], tight: 1.2 }, beside: { size: [1.3, 2.4], line: [1.42, 1.6], tight: 1.1 } };

  let other = '';          // the second state, while there is one

  const questions = q => [q ?? []].flat();          // a phrase can answer more than one

  /* ---------- The words around the statute ---------- */

  function telling(step, codes) {
    const [a, b] = codes.map(c => escHtml(briefName(STATES[c])));
    if (step === 0) return b ? ['Two statutes', fullStop(`${a}, next to ${b}`), 'These are the words a court reads in each state. Five questions sort out what they do.']
      : ['The statute', `What ${a} law says about your IRA.`, 'These are the words a court reads. Five questions sort out what they do.'];
    if (step === MAP) return ['All 50 states and D.C.', 'If you move, the roof can change.',
      `Each roof is drawn for ${Choice.sample || !hasMoney() ? 'sample amounts' : 'your dollars'}. From left: rolled over, contributions, after-tax.<span class="onscreen"> Pick a state to read its words.</span>`];
    if (step < ALL5) return ['Question ' + NUMBERS[step - 1], ASKS[step - 1], LEDES[step - 1]];
    const found = STATES[codes[0]].text.flat().flatMap(([, q]) => questions(q)), silent = [1, 2, 3, 4, 5].filter(q => !found.includes(q));
    return ['All five', b ? fullStop(`${a} and ${b}`) : `${a}, on one page.`,
      'The underlined words carry the answers.' + (silent.length && !b ? ` No phrase answers question ${silent.join(' or ')}.` : '')];
  }

  function besideSelect() {
    const options = statesByName().filter(c => c !== Choice.state).map(c =>
      `<option value="${c}"${c === other ? ' selected' : ''}>${escHtml(STATES[c].name)}</option>`).join('');
    return `<label class="pick next"><span>Next to</span><select name="other"><option value="">No other state</option>${options}</select></label>`;
  }

  /* The panel's list: a line for each question, then each state's answer, and more under it if there is any. Without out,
     the answers wait unseen for their step. */
  function asksHtml(codes, rows, out = '') {
    const names = codes.length > 1 ? `<div class="names">${codes.map(c => `<b>${escHtml(briefName(STATES[c]))}</b>`).join('')}</div>` : '';
    return `<div class="asks${codes.length > 1 ? ' two' : ''}">${names}${rows.map(([ask, answers, more], i) =>
      `<div class="ask${out}" data-q="${i + 1}"><span>${ask}</span>${answers.map(a => `<strong>${a}</strong>`).join('')}${more ? `<p>${more}</p>` : ''}</div>`).join('')}</div>`;
  }
  /* The five questions. A printed page has no steps to bring out each whole answer, so there it stands under the short one. */
  const fiveAsks = (codes, whole) => asksHtml(codes, ASKS.map((ask, i) =>
    [`<small class="nr">${i + 1}</small>${ask}`, codes.map(c => fillFigures(c, STATES[c].answers[i][0])), whole && datedWords(codes[0], STATES[codes[0]].answers[i][1])]));

  /* ---------- The statute ---------- */

  /* The line under a quote whose figure isn't the one in force. The quote itself is never changed. */
  function raisedLine(rec, code) {
    const now = rec.limit?.indexed && limitOn(code);
    if (!now) return '';
    const newer = !rec.text.flat().some(([words]) => words.includes(usd(now.amount)));
    if (!newer && !now.stale) return '';
    return `<p class="raised">${newer ? `Raised to <b>${usd(now.amount)}</b> on ${longDate(now.from)}${now.stale ? ', ' + holds(now) : ''}.`
      : `The figure above ran ${holds(now)}.`}</p>`;
  }

  /* When the statute was read, and what its marks mean. */
  function sourceLine(rec) {
    const quoted = rec.text.flat().map(([words]) => words).join('');
    return [
      `Statute read ${longDate(rec.read)}.`,
      quoted.includes('…') && 'Shortened where you see “…”.',
      quoted.includes('[') && 'Words in square brackets come from elsewhere in the same law.',
      rec.copyNote && wholeNumbers(rec.copyNote)
    ].filter(Boolean).join(' ');
  }

  function lawHtml(code) {
    const rec = STATES[code], shown = words => keepSections(escHtml(words)), phrase = ([words, q]) => questions(q).length ? `<mark data-q="${questions(q).join(' ')}">${shown(words)}</mark>` : shown(words);
    const quote = rec.text.map(p => `<p class="quote">${p.map(phrase).join('')}</p>`).join('');
    const answers = rec.answers.map(([big, more], i) => {
      const found = rec.text.flat().some(([, q]) => questions(q).includes(i + 1));
      const says = `<strong>${fillFigures(code, big)}</strong><p>${datedWords(code, more)}</p>`;
      return `<div class="gloss${found ? '' : ' none'}" data-q="${i + 1}"><div class="in">${says}</div></div>`;
    }).join('');
    return `<article class="law" data-code="${code}"><h2>${escHtml(rec.name)} ${statuteCite(rec)}</h2>
      <div class="hold"><div class="read"><div class="body">${quote}</div></div></div>
      ${raisedLine(rec, code) || '<p></p>'}
      <div class="band">${answers}<div class="gloss note" data-q="0"><div class="in">${sourceLine(rec)}</div></div>
        <button type="button" class="more" hidden></button></div></article>`;
  }

  /* What a step shows: which phrases are underlined, whether the rest is grey, which answer is out. With no answer
     under the statute, a long passage has its room too (.whole). */
  function dress(m, step) {
    const ask = step >= 1 && step < ALL5 ? step : 0, laws = m.stage.firstElementChild;
    laws.classList.toggle('asking', ask > 0); laws.classList.toggle('whole', !ask); laws.classList.toggle('all', step === ALL5);
    laws.querySelectorAll('mark').forEach(k => k.classList.toggle('on', step === ALL5 || k.dataset.q.split(' ').includes(String(ask))));
    laws.querySelectorAll('.gloss').forEach(g => g.classList.toggle('now', +g.dataset.q === ask));
    m.said.querySelectorAll('.ask').forEach(e => {
      const q = +e.dataset.q;
      e.classList.toggle('out', step === ALL5 || q <= step); e.classList.toggle('now', q === ask);
    });
  }

  const spills = r => r.scrollHeight > r.clientHeight + 1;
  /* Sets the largest value from least to most at which set(value) says everything fits, or the least. */
  function largest([least, most], set) {
    if (set(most)) return true;
    let lo = least, hi = most;
    if (set(least)) for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; if (set(mid)) lo = mid; else hi = mid; }
    set(lo);
    return false;
  }
  const lineOf = law => parseFloat(getComputedStyle(law.querySelector('.body')).lineHeight);
  /* Where a question's phrases start and how tall they are together, from the first to the last. */
  function reach(marks) {
    const at = marks.map(k => k.getBoundingClientRect()), top = Math.min(...at.map(b => b.top));
    return { top, tall: Math.max(...at.map(b => b.bottom)) - top };
  }
  const EDGE = .5;        // lines kept between a phrase and the column's faded edges
  const showsPhrases = law => ASKS.every((_, i) => {
    const marks = [...law.querySelectorAll('mark')].filter(k => k.dataset.q.split(' ').includes(String(i + 1)));
    return !marks.length || reach(marks).tall + 2 * EDGE * lineOf(law) <= reader(law).clientHeight;
  });
  /* The largest type at which every passage fits over its answer, the same size for both. A short one that has room left at
     the largest size opens its lines too. */
  function fitType(laws, rem) {
    const each = [...laws.querySelectorAll('.law')], whole = laws.classList.contains('whole'), type = TYPE[each.length > 1 ? 'beside' : 'alone'];
    const fits = () => !each.some(law => spills(reader(law))), phrases = () => each.every(showsPhrases);
    const set = (name, unit, good) => v => { laws.style.setProperty(name, v.toFixed(3) + unit); return good(); };
    laws.classList.remove('whole');
    set('--line', '', fits)(type.line[0]);
    if (largest(type.size.map(v => v * rem), set('--fs', 'px', fits))) largest(type.line, set('--line', '', fits));
    else if (!fits() && !phrases()) largest([type.tight * rem, type.size[0] * rem], set('--fs', 'px', phrases));
    laws.classList.toggle('whole', whole);
  }
  /* A passage that still doesn't fit scrolls, gets the button that says so, and can be scrolled from the keyboard. */
  function markLong(law) {
    const r = reader(law), long = spills(r);
    law.classList.toggle('long', long); law.querySelector('.more').hidden = !long;
    const says = { tabindex: 0, role: 'region', 'aria-label': `${briefName(STATES[law.dataset.code])} statute` };
    for (const name in says) if (long) r.setAttribute(name, says[name]); else r.removeAttribute(name);
    edges(law);
  }

  /* The questions' numbers, in the margin beside the line where each phrase starts. */
  function numberLines(law) {
    const body = law.querySelector('.body'), top = body.getBoundingClientRect().top, lines = new Map();
    for (const k of law.querySelectorAll('mark')) {
      const r = k.getClientRects()[0], y = r ? Math.round(r.top - top + r.height / 2) : 0;
      lines.set(y, new Set([...(lines.get(y) || []), ...k.dataset.q.split(' ')]));
    }
    body.insertAdjacentHTML('beforeend', [...lines].map(([y, qs]) => `<span class="no" style="top:${y}px">${[...qs].sort().join(', ')}</span>`).join(''));
  }

  /* ---------- A passage longer than its column ---------- */

  const reader = law => law.querySelector('.read');
  function edges(law) {
    const r = reader(law), most = r.scrollHeight - r.clientHeight, down = r.scrollTop < most - 1;
    law.classList.toggle('up', r.scrollTop > 1); law.classList.toggle('down', down && law.classList.contains('long'));
    law.querySelector('.more').textContent = down ? 'More below' : 'Back to the top';
  }
  const gliders = new WeakMap();          // one for each column, so a newer move takes over from an older one
  function glide(r, to, ms) {
    if (!gliders.has(r)) { const now = { y: 0 }; gliders.set(r, { now, go: mover(now, () => { r.scrollTop = now.y; }) }); }
    const g = gliders.get(r);
    g.now.y = r.scrollTop;
    return Math.abs(r.scrollTop - to) < 1 ? Promise.resolve() : g.go({ y: to }, ms);
  }
  /* Brings a step's phrase to the middle of the column, or its start to the top if it's taller than the column. The other
     steps start at the top. */
  function bring(law, step, ms) {
    const r = reader(law);
    if (!law.classList.contains('long')) return null;
    const on = step === ALL5 ? [] : [...law.querySelectorAll('mark.on')], box = r.getBoundingClientRect();
    if (!on.length) return glide(r, 0, ms);
    const { top, tall } = reach(on), above = Math.max(lineOf(law) * EDGE, (box.height - tall) / 2);
    return glide(r, Math.max(0, Math.min(r.scrollHeight - r.clientHeight, top - box.top + r.scrollTop - above)), ms);
  }
  function readOn(law) {
    const r = reader(law), most = r.scrollHeight - r.clientHeight, on = Math.max(lineOf(law), r.clientHeight - 1.6 * lineOf(law));
    glide(r, r.scrollTop >= most - 1 ? 0 : Math.min(most, r.scrollTop + on), 700);
  }

  /* ---------- All states ---------- */

  const hasMoney = () => KINDS.some(k => Choice.amounts[k] > 0);
  const mapDollars = () => hasMoney() ? Choice.amounts : CHOICE_START.amounts;
  const bandsOf = code => roofBands(STATES[code], mapDollars(), limitOn(code)?.amount);
  /* What a state's roof says about each kind of dollar: [kind, [{ says, which }]]. A limit can give one kind two answers;
     which then tells the dollars apart. */
  function answersFor(code) {
    const amt = mapDollars(), kinds = KINDS.filter(k => amt[k] > 0), bands = bandsOf(code);
    return kinds.map(kind => [kind, bands.filter(b => b.kind === kind).map((b, i, own) => ({
      says: bandLabel(STATES[code], b, kinds.length > 1),
      which: own.length > 1 ? `${i ? 'The other' : 'The first'} ${usd(b.b - b.a)}` : ''
    }))]);
  }
  function dollarsHtml(codes) {
    const each = codes.map(c => new Map(answersFor(c)));
    const answer = (list, k) => list.map(({ says, which }) => which ? `<span class="part">${says} <small data-split="${k}">${which}</small></span>` : says).join('');
    return (codes.length > 1 ? '' : fig(...shortAnswer(codes[0]))) +
      asksHtml(codes, [...each[0].keys()].map(k => [KIND_NAMES[k], each.map(a => answer(a.get(k), k))]), ' out') + (codes.length > 1 ? codes.map(c => noteOf(lateLimit(c))).join('') : '') + courtNote();
  }

  /* The bands as a small roof draws them, from 0 to front. Each has its share, but none is so thin that its kind can't be
     read: what the thin ones gain, the others give up in proportion. */
  function drawnBands(bands, front) {
    const share = bands.map(b => b.b - b.a), least = Math.min(Math.max(11, front * .1), front / bands.length), thin = new Set();
    const wide = i => {
      const rest = share.reduce((sum, v, j) => thin.has(j) ? sum : sum + v, 0);
      return thin.has(i) ? least : share[i] / rest * (front - thin.size * least);
    };
    for (let i; (i = share.findIndex((v, j) => !thin.has(j) && wide(j) < least - .01)) >= 0;) thin.add(i);
    let at = 0;
    return bands.map((b, i) => ({ ...b, a: at, b: at += wide(i) }));
  }

  /* One small roof over the client's dollars, w wide and h tall in all. */
  const SHAPE = [.34, .54];        // how low and how tall a roof may be, for a width of 1
  function smallRoof(w, h, code) {
    const dx = w * .15, dy = -h * .33, thick = w * .07, front = w - dx, ground = h - 1, money = h * .22, n = drawNum;
    const bands = drawnBands(bandsOf(code), front);
    const blocks = KINDS.map(kind => {
      const own = bands.filter(b => b.kind === kind);
      if (!own.length) return '';
      const edge = kind === 'afterTax' ? ' stroke="#b98f42" stroke-width=".7"' : '', wide = own.at(-1).b - own[0].a;
      return `<rect data-dollars="${kind}" x="${n(own[0].a)}" y="${n(ground - money)}" width="${n(wide)}" height="${n(money)}" fill="${MONEY_TONES[kind][0]}"${edge}/>`;
    }).join('');
    const post = x => `M${n(x)} ${n(-dy + thick)}V${n(ground)}`;
    const posts = `<path d="${post(.6)}${post(front - .6)}" stroke="${ROOF_FACE}" stroke-width="1.2"/>`;
    const roof = roofSvg({ x: 0, y: -dy, width: front, dx, dy, thick, bands, scale: 1, id: code });
    return `<svg width="${n(w)}" height="${n(h)}" viewBox="0 0 ${n(w)} ${n(h)}" aria-hidden="true">${blocks}${posts}${roof}</svg>`;
  }

  /* A state's button on All states. Its roof is drawn once the room is known (fitRoofs); its label says what the roof shows. */
  function roofButton(code, second) {
    const { name } = STATES[code], answer = ({ says, which }) => says + (which && `, ${which[0].toLowerCase()}${which.slice(1)}`);
    const label = [name, ...answersFor(code).map(([k, list]) => `${KIND_WORDS[k][0]}: ${list.map(answer).join('; ')}`)].join('. ');
    const marks = (code === second ? ' class="second"' : '') + (code === Choice.state ? ' aria-current="true"' : '');
    return `<button type="button" data-code="${code}"${marks} aria-label="${escHtml(label)}"><span class="called">${escHtml(name)}</span></button>`;
  }
  /* What the three kinds of bay mean. */
  function keyHtml() {
    const bay = st => roofSvg({ x: 0, y: 9, width: 37, dx: 8, dy: -8, thick: 3.5, bands: [{ a: 0, b: 1, st, kind: '' }], scale: 37 });
    return `<div class="key">${[['on', 'Covered'], ['part', 'It depends'], ['off', 'Not covered']].map(([st, words]) =>
      `<span><svg width="46" height="13" viewBox="0 0 46 13" aria-hidden="true">${bay(st)}</svg>${words}</span>`).join('')}</div>`;
  }
  function mapHtml([, second]) {
    return `<div class="map">${Object.entries(ROWS).map(([row, title], i) => {
      const codes = statesByName().filter(c => STATES[c].row === row);
      return `<section class="group" data-row="${row}">
        <div class="ghead"><h2><span class="many">${codes.length}</span> ${title}</h2>${i ? '' : keyHtml()}</div>
        <div class="roofs">${codes.map(code => roofButton(code, second)).join('')}</div></section>`;
    }).join('')}</div>`;
  }

  /* The titles above their roofs or to the left of them, and as many columns, as make the roofs largest in the room
     there is. Every name but the longest stays on one line. */
  function fitRoofs(map) {
    const { w, h, rem } = picBox(map), groups = [...map.querySelectorAll('.roofs')], counts = groups.map(g => g.children.length);
    // The names are lighter than the label face textWidth measures, and so a little narrower.
    const size = wordSize('called', rem), names = Object.values(STATES).map(s => textWidth(s.name, size, 'label') * .95).sort((a, b) => b - a);
    // Under each roof: its name, and the space around it (.called and .roofs in css/site.css).
    const under = size * 1.2 + rem * .7;
    let best = null;
    for (const side of [false, true]) {
      map.classList.toggle('side', side);
      const across = groups[0].clientWidth || w, heads = [...map.querySelectorAll('.ghead')].map(e => e.offsetHeight || rem * 2.6);
      const titles = side ? rem * 2.6 : heads.reduce((sum, v) => sum + v, rem);
      for (let cols = 5; cols <= 17; cols++) {
        const pitch = across / cols, rows = counts.reduce((sum, c) => sum + Math.ceil(c / cols), 0);
        if (pitch < names[1] + 5) break;
        const room = (h - titles - size * 1.2) / rows - under, wide = Math.min(pitch - rem * 1.1, room / SHAPE[0]), tall = Math.min(room, wide * SHAPE[1]);
        if (!best || wide * tall > best.wide * best.tall) best = { side, cols, wide, tall, pitch };
      }
    }
    map.classList.toggle('side', best.side);
    map.style.setProperty('--cols', best.cols);
    map.style.setProperty('--pitch', best.pitch.toFixed(1) + 'px');
    map.style.setProperty('--name', Math.ceil(names[1] / .95) + 'px');      // room for the second longest, in the chosen state's weight
    map.querySelectorAll('.roofs button').forEach(b => b.insertAdjacentHTML('afterbegin', smallRoof(best.wide, best.tall, b.dataset.code)));
  }

  /* ---------- Drawing a step ---------- */

  const moving = box => Promise.all(box.getAnimations({ subtree: true }).map(a => a.finished.catch(() => {})));

  /* The parts that stay from step to step, and what they answer. */
  function frame(ctx) {
    const views = '<button type="button" data-view="0">The words</button><button type="button" data-view="7">All states</button>';
    ctx.page.innerHTML = `<div class="heading"><div class="told"></div><div class="views">${views}</div></div><div class="stage"></div>`;
    ctx.panel.innerHTML = '<div class="picks"></div><div class="said"></div>';
    const [told, viewsBox, stage] = ['.told', '.views', '.stage'].map(c => ctx.page.querySelector(c));
    const [picks, said] = ['.picks', '.said'].map(c => ctx.panel.querySelector(c));
    const m = ctx.state = { step: 0, picks, said, told, views: viewsBox, stage };
    ctx.page.addEventListener('click', e => {
      const b = e.target.closest('.views button, .more, .roofs button');
      if (!b) return;
      letGo(e, b);
      if (b.classList.contains('more')) readOn(b.closest('.law'));
      else if (b.dataset.code) openWords(b.dataset.code);
      else if (Present.stepper && (b.dataset.view === '7') !== (m.step === MAP)) Present.stepper.go(+b.dataset.view);
    });
    // Scrolling doesn't bubble, so it's heard on the way down.
    ctx.page.addEventListener('scroll', e => { const law = e.target.closest('.law'); if (law) edges(law); }, true);
    ctx.panel.addEventListener('change', e => {
      if (e.target.name !== 'other') return;
      if (pickerPressed === e.target) e.target.blur();   // chosen with the mouse: the keys go back to the steps
      other = e.target.value;
      Present.redraw();
    });
    return m;
  }

  function render(ctx, step, from) {
    const still = from === step, arriving = from < 0 || !ctx.state, m = arriving ? frame(ctx) : ctx.state, map = step === MAP;
    if (other === Choice.state) other = '';
    openers(ctx.panel, map ? ['state', 'amounts'] : ['state']);   // the roofs are drawn for the client's dollars
    const codes = other && !ctx.alone ? [Choice.state, other] : [Choice.state], anew = arriving || still || map !== (from === MAP);
    const put = (box, html) => { if (!still) return fadeIn(box, html); box.classList.remove('fade'); box.innerHTML = html; };
    m.step = step;
    const over = [put(m.told, headline(...telling(step, codes)))];
    m.views.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.view === '7') === map)));
    if (arriving || still) m.picks.innerHTML = stateSelect() + besideSelect();
    if (anew) {
      over.push(put(m.said, map ? dollarsHtml(codes) : fiveAsks(codes, ctx.alone)));
      over.push(put(m.stage, map ? mapHtml(codes) : `<div class="laws${codes.length > 1 ? ' two' : ''}">${codes.map(lawHtml).join('')}</div>`));
    }
    const inside = m.stage.firstElementChild;
    if (map) { if (anew) fitRoofs(inside); return Promise.all(over); }
    if (!anew) inside.classList.add('moving');         // a statute that's new comes in whole; after that, its marks move
    dress(m, step);
    const laws = [...inside.children];
    if (anew) { fitType(inside, picBox(m.stage).rem); laws.forEach(numberLines); }
    laws.forEach(markLong);
    laws.forEach(law => over.push(bring(law, step, still || anew ? 0 : 800)));
    return Promise.all([...over, still ? null : moving(inside)]);
  }

  openWords = code => {
    if (!Choice.setState(code)) return false;
    other = '';
    return Present.show(CHAPTERS.state, 0, !!(Present.stepper && Present.stepper.presenting));
  };

  CHAPTERS.state = {
    id: 'state', title: 'Your state',
    steps: ['The words', 'Which accounts', 'Which claims', 'How much', 'Where it came from', 'Conditions', 'All five', 'All states'].map(label => ({ label })),
    render
  };
})();
