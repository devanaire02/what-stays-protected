/* The steps: the row of step names, the buttons beside it, the keys, and Present. The presenter sets the pace, so
   nothing moves on a timer.
   → / Space / Page Down forward, ← / Page Up back, F the chapter's last step, Esc out of Present on the step it's on.
   They step within the chapter in or out of Present. Only Present goes on: forward at a chapter's last step opens the
   next one at its first, and back at a first step opens the one before at its last.
   A step is moving from its start until render's promise settles. Whatever is pressed meanwhile is dropped, not saved
   up, except that Esc always leaves Present and another tab always wins. */

function Stepper(chapter, ctx, presenting) {
  const last = chapter.steps.length - 1, dropped = () => Promise.resolve(false);
  let waiting = null;      // a redraw asked for while a step was moving: { promise, done }
  const draw = (step, from) => {
    s.step = step; s.busy = true; showSteps();
    if (step !== from) { document.getElementById('panel').scrollTop = 0; showHeadline(); }
    const settle = () => {
      s.busy = false;
      if (!waiting) return;
      const { done } = waiting; waiting = null;
      done(s === Present.stepper ? draw(s.step, s.step) : false);
    };
    return keepFocus(ctx, () => { const drawn = chapter.render(ctx, step, from); if (step !== from) sayHeadline(); return drawn; }).finally(settle).then(() => true);
  };
  const s = {
    chapter, presenting, busy: false, step: 0,
    // On arrival, from is -1.
    arrive(step) { return draw(step, -1); },
    go(step) { return s.busy || step === s.step || !chapter.steps[step] ? dropped() : draw(step, s.step); },
    next() { return s.busy ? dropped() : s.step < last ? s.go(s.step + 1) : Present.cross(1); },
    back() { return s.busy ? dropped() : s.step > 0 ? s.go(s.step - 1) : Present.cross(-1); },
    full() { return s.go(last); },
    // Entering and leaving change how much room there is, so the step is drawn again even when it stays the same.
    enter() {
      if (s.busy || s.presenting) return dropped();
      s.presenting = true; land(0);
      return draw(0, s.step);
    },
    exit() {
      if (!s.presenting) return dropped();
      s.presenting = false; showSteps();
      return s.redraw();
    },
    // Draws the step again with the newest choices. While a step is moving it waits for it to settle, then draws once,
    // however often it was asked. Answers false if the chapter was left before that.
    redraw() {
      if (!s.busy) return draw(s.step, s.step);
      if (!waiting) { let done; const promise = new Promise(r => { done = r; }); waiting = { promise, done }; }
      return waiting.promise;
    }
  };
  return s;
}

var Present = {
  stepper: null,           // null on Start and Sources
  light: null,             // the view and its boxes there

  // A chapter, on a clean page.
  show(chapter, step, presenting) {
    const s = this.stepper = Stepper(chapter, freshBoxes(), presenting);
    this.light = null;
    markView(chapter.id);
    return s.arrive(step);
  },
  // Start or Sources, on a clean page. Neither has steps, so Present ends here.
  showLight(id, view) {
    this.stepper = null;
    this.light = { view, ctx: freshBoxes() };
    markView(id); showSteps();
    return this.drawLight(-1);
  },
  drawLight(from) { const { view, ctx } = this.light; return keepFocus(ctx, () => { const drawn = view.render(ctx, 0, from); if (from < 0) sayHeadline(); return drawn; }).then(() => true); },

  // Starts at the open chapter's first step, or at the first chapter from Start and Sources.
  begin() { return this.stepper ? this.stepper.enter() : this.show(CHAPTERS[CHAPTER_ORDER[0]], 0, true); },
  // The chapter Present goes on to from the one that's open, forward (1) or back (-1), if there is one.
  beside(dir) { const s = this.stepper; return s && s.presenting ? CHAPTER_ORDER[CHAPTER_ORDER.indexOf(s.chapter.id) + dir] : undefined; },
  cross(dir) {
    const id = this.beside(dir);
    if (!id) return Promise.resolve(false);
    const chapter = CHAPTERS[id];
    return this.show(chapter, dir > 0 ? 0 : chapter.steps.length - 1, true);
  },
  // Draws whatever is open again, after a choice changed.
  redraw() { return this.stepper ? this.stepper.redraw() : this.light ? this.drawLight(0) : Promise.resolve(false); }
};

/* In a window lower than its page: a new step's headline comes into view if any of it is above the window, with the page's
   top edge at the window's. One jump, before the step starts to move. If it's in view already the page stays where it is,
   even when the wheel has just begun to turn. */
function showHeadline() {
  const head = document.querySelector('#page .head');
  if (head) land(head.getBoundingClientRect().top < 0 ? scrollY + document.getElementById('page').getBoundingClientRect().top : scrollY);
}

/* For someone who can't see the page: a new step's or view's headline goes into the one line that's read out. A headline
   that stays from step to step isn't said again, and the first one the page opens with is read with the page. */
let lastSaid = null;
function sayHeadline() {
  const words = document.querySelector('#page h1').textContent, first = lastSaid === null;
  if (words !== lastSaid && !first) document.querySelector('.aloud').textContent = words;
  lastSaid = words;
}

/* The step names (past ones marked, the open one current), the buttons, and the page's Present state. */
function showSteps() {
  const s = Present.stepper, rail = document.querySelector('.rail'), at = s ? s.step : 0, steps = s ? s.chapter.steps : [];
  document.body.classList.toggle('presenting', !!s && s.presenting);
  document.getElementById('present').setAttribute('aria-pressed', String(!!s && s.presenting));
  const names = steps.map((t, i) => `<button type="button" data-step="${i}">${escHtml(t.label)}</button>`).join('');
  if (rail.dataset.names !== names) { rail.dataset.names = names; rail.innerHTML = names; }
  [...rail.children].forEach((b, i) => {
    b.classList.toggle('done', i < at);
    if (i === at) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  const ends = { back: at === 0 && !Present.beside(-1), next: at === steps.length - 1 && !Present.beside(1), full: at === steps.length - 1 };
  for (const id in ends) document.getElementById(id).setAttribute('aria-disabled', String(ends[id]));
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', e => {
    const b = e.target.closest('.rail button, .ctl button, #present'), s = Present.stepper;
    if (!b) return;
    letGo(e, b);
    if (b.id === 'present') Present.begin();
    else if (s) b.dataset.step ? s.go(+b.dataset.step) : s[b.id]();   // back, next, full
  });

  // Heard before anything on the page hears it: a drawer that closes itself on this same key still counts as open.
  document.addEventListener('keydown', e => {
    if (document.body.dataset.drawer || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const s = Present.stepper, k = e.key, t = e.target;
    // A clicker sends Page Down and Page Up, and they always move the steps. The other keys belong to a picker, a box or
    // a slider while it has the focus, and Space belongs to a button, unless the button only has the focus back from a
    // drawer the mouse opened (js/drawers.js).
    const clicker = k === 'PageDown' || k === 'PageUp', field = t.isContentEditable || (t.matches('input, select, textarea') && !pickerIdle(t));
    if (!clicker && k !== 'Escape' && (field || (k === ' ' && t.matches('button:not([data-idle]), summary')))) return;
    const forward = k === 'ArrowRight' || k === ' ' || k === 'PageDown', back = k === 'ArrowLeft' || k === 'PageUp';
    let act = null;
    if (s) act = forward ? s.next : back ? s.back : k === 'f' || k === 'F' ? s.full : k === 'Escape' && s.presenting ? s.exit : null;
    else if (forward && document.body.dataset.view === 'start') act = () => Present.begin();
    if (!act) return;
    e.preventDefault();
    if (pickerIdle(t)) t.blur();
    if (!e.repeat) act();   // one press, one step, however long the key is held
  }, true);

  // Pictures are measured to fit, so a window that changes size draws the step again once it stops changing.
  let resized;
  addEventListener('resize', () => { clearTimeout(resized); resized = setTimeout(() => Present.redraw(), 120); });
}
