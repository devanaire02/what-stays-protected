/* Print: the chosen state on paper, whatever is on screen. Five pages, each a chapter's own step drawn whole: the crossing,
   the two roofs over everything in the IRA, the statute with its five answers, apart or together, and the six steps. All
   States comes last when it's the page that's open. They are drawn into #print just before printing and go when it's over.
   A page has one size, and so has its type (css/print.css), so it's the same from any window. */
var buildPrint;

(() => {
  // What each page is called, and the chapter and step that draw it.
  const PAGES = [['crossing', 'move', 1], ['roofs', 'move', 3], ['statute', 'state', 6], ['weigh', 'add', 6], ['keep', 'keep', 5]];
  const MAP = ['map', 'state', 7];

  /* The page's own footer line, and what stands beside it, without the button. */
  function footWords() {
    const [line, beside] = document.querySelectorAll('.foot > span');
    return [line.textContent.trim(), [...beside.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join('').replace(/[·\s]+$/, '').trim()];
  }

  /* An empty page: whose law it is and when it was read at the top, the footer line, and between them a chapter's two boxes. */
  function addSheet(box, name) {
    const rec = STATES[Choice.state], [line, beside] = footWords(), sheet = document.createElement('section');
    sheet.className = 'sheet'; sheet.dataset.sheet = name;
    sheet.innerHTML = `<header class="ptop"><svg class="pseal" viewBox="-52 -52 104 104"></svg><span class="word"><b>A.A.I.</b> Research Intelligence</span><span class="tool">What Stays Protected</span>
      <p><b>${escHtml(rec.name)} law</b><span>Read on ${longDate(rec.read)}</span></p></header>
      <div class="ppage pagebox"></div><aside class="ppanel panelbox"></aside>
      <footer class="pfoot"><span>${escHtml(line)}</span><span>${beside ? escHtml(beside) + ' · ' : ''}<span class="pnum"></span></span></footer>`;
    drawSeal(sheet.querySelector('.pseal'));
    box.append(sheet);
    return sheet;
  }

  /* A statute that doesn't fit even in its smallest type goes on to more pages. Each shows whole lines only, and starts
     with the line after the last one before it. */
  function continueStatute(box, first) {
    const law = first.querySelector('.law');
    if (!law.classList.contains('long')) return;
    const read = law.querySelector('.read'), body = law.querySelector('.body'), top = body.getBoundingClientRect().top, room = read.clientHeight, lines = [];
    for (const quote of body.querySelectorAll('.quote')) {
      const words = document.createRange(); words.selectNodeContents(quote);
      for (const r of words.getClientRects()) lines.push({ top: r.top - top, bottom: r.bottom - top });
    }
    const end = Math.max(...lines.map(l => l.bottom)), starts = [0], stops = [];
    for (let at = 0; end - at > room;) {
      const next = Math.min(...lines.filter(l => l.bottom - at > room).map(l => l.top));
      if (next <= at) break;                            // one line taller than a page: never, but never forever either
      stops.push((Math.max(...lines.filter(l => l.bottom - at <= room).map(l => l.bottom)) + next) / 2);   // between two lines
      starts.push(at = next);
    }
    stops.push(end);
    starts.forEach((start, i) => {
      const sheet = i ? first.cloneNode(true) : first, view = sheet.querySelector('.read');
      sheet.dataset.part = i + 1;
      if (i) box.append(sheet);
      if (starts.length > 1) sheet.querySelector('.stmt').textContent = `${briefName(STATES[Choice.state])} law${i ? ', continued' : ''}.`;   // not "on one page"
      view.style.height = Math.ceil(stops[i] - start) + 'px'; view.firstElementChild.style.marginTop = -start + 'px';
    });
  }

  /* Draws the pages. Everything is measured in the page's own type size, so the window's is put aside while they're drawn,
     and whatever that moves on screen is put back. */
  function drawPages(box) {
    const map = Present.stepper && Present.stepper.chapter.id === MAP[1] && Present.stepper.step === MAP[2];
    for (const [name, id, step] of map ? [...PAGES, MAP] : PAGES) {
      const sheet = addSheet(box, name), ctx = { page: sheet.querySelector('.ppage'), panel: sheet.querySelector('.ppanel'), alone: true };
      // A step drawn from itself is still: whole, and at once.
      CHAPTERS[id].render(ctx, step, step);
      if (name === 'statute') continueStatute(box, sheet);
    }
    const all = box.querySelectorAll('.pnum');
    all.forEach((e, i) => { e.textContent = `${i + 1} of ${all.length}`; });
  }

  buildPrint = () => {
    clearPrint();
    const root = document.documentElement, was = root.getAttribute('style'), scrolled = [...document.querySelectorAll('body *')].filter(e => e.scrollTop).map(e => [e, e.scrollTop]), y = scrollY;
    const box = document.createElement('div');
    box.id = 'print'; box.inert = true; box.setAttribute('aria-hidden', 'true');
    document.body.append(box);
    root.style.fontSize = getComputedStyle(box).fontSize;
    try { drawPages(box); }
    finally {
      if (was === null) root.removeAttribute('style'); else root.setAttribute('style', was);
      scrolled.forEach(([e, top]) => { e.scrollTop = top; }); scrollTo(0, y);
    }
  };
  function clearPrint() { document.getElementById('print')?.remove(); }

  if (typeof document === 'undefined') return;
  /* The pages are drawn at beforeprint and stay until afterprint: a print dialog draws its preview again after every setting
     and may say each only once, while the media goes to print and back each time. A change of media with no beforeprint draws
     them too, and only then clears them. That comes after the browser has counted its pages, so it's only for looking at
     them; every browser that can run these scripts says beforeprint when it prints. */
  let by = '', y = 0;       // what drew the pages that are there: 'event' or 'media'
  const paper = matchMedia('print');
  const start = who => { if (!by) y = scrollY; buildPrint(); by = who; };
  const over = () => { if (by) { by = ''; clearPrint(); scrollTo(0, y); } };
  addEventListener('beforeprint', () => start('event'));
  addEventListener('afterprint', over);
  paper.addEventListener('change', () => { if (paper.matches) { if (!by) start('media'); } else if (by === 'media') over(); });
})();
