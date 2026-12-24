/* The chosen state and the client's dollars: read, checked, saved and announced. Every chapter draws from these.
   Nothing here draws. Whoever changes a choice asks for the page again with Present.redraw(). */

var CHOICE_KEY = 'wsp-v1', AMOUNT_MAX = 50000000;
var CHOICE_START = { state: 'IL', amounts: { rollover: 1500000, added: 400000, afterTax: 100000 } };

/* "$1.5M", "1,500,000", "800k" or "1.5 million" in whole dollars. Anything else, a comma out of place, or more than
   AMOUNT_MAX is null, so the caller keeps the amount it had. */
function parseAmount(text) {
  const m = /^\$?\s*((?:\d{1,3}(?:[,\s]\d{3})+|\d+)(?:\.\d*)?|\.\d+)\s*(k|thousand|mm?|mil|million)?$/i.exec(String(text ?? '').trim());
  if (!m) return null;
  const times = !m[2] ? 1 : /^(k|thousand)$/i.test(m[2]) ? 1e3 : 1e6;
  const dollars = Math.round(m[1].replace(/[,\s]/g, '') * times);
  return dollars <= AMOUNT_MAX ? dollars : null;
}

var Choice = (() => {
  const isState = code => typeof code === 'string' && Object.hasOwn(STATES, code);
  const isAmount = v => Number.isInteger(v) && v >= 0 && v <= AMOUNT_MAX;
  const kinds = Object.keys(CHOICE_START.amounts), listeners = new Set();
  let state = CHOICE_START.state, amounts = { ...CHOICE_START.amounts };

  // What was saved last time. A state or a set of amounts that no longer fits is left at its default.
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(CHOICE_KEY)); } catch {}
  if (saved && isState(saved.state)) state = saved.state;
  if (saved && saved.amounts && kinds.every(k => isAmount(saved.amounts[k]))) kinds.forEach(k => { amounts[k] = saved.amounts[k]; });

  const changed = () => {
    try { localStorage.setItem(CHOICE_KEY, JSON.stringify({ state, amounts })); } catch {}
    listeners.forEach(fn => fn());
  };
  return {
    get state() { return state; },
    get amounts() { return { ...amounts }; },
    // The amounts are the ones the page came with, so a chapter can call them sample amounts.
    get sample() { return kinds.every(k => amounts[k] === CHOICE_START.amounts[k]); },
    // Both answer whether the choice was taken. One that isn't changes nothing.
    setState(code) {
      if (!isState(code)) return false;
      state = code; changed();
      return true;
    },
    setAmounts(some) {
      if (!some || !Object.keys(some).every(k => kinds.includes(k) && isAmount(some[k]))) return false;
      amounts = { ...amounts, ...some }; changed();
      return true;
    },
    // The amounts go back to their defaults. The state stays.
    reset() { amounts = { ...CHOICE_START.amounts }; changed(); },
    // fn runs after every change. The answer stops it.
    on(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; }
  };
})();
