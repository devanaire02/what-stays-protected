// The rules: a state's record and the client's dollars in, the roof over the IRA out.
// Every picture draws from these, so they stay pure.
// A band is { a, b, st, kind }: dollars a to b, left to right, st 'on', 'part' or 'off'.

const KINDS = ['rollover', 'added', 'afterTax'];   // also the order the dollars lie in

// Adds a to b, leaving out empty bands. Neighboring pieces of one kind with the same
// answer are joined into one band, so a picture never labels the same thing twice.
function addBand(bands, a, b, st, kind) {
  if (b <= a) return;
  const last = bands[bands.length - 1];
  if (last && last.kind === kind && last.st === st) last.b = b;
  else bands.push({ a, b, st, kind });
}

// Whether a kind of dollar counts toward the state's limit.
function fills(rec, kind) { return rec.kinds[kind].st !== 'off' && rec.limit?.spares !== kind; }

// The state's own roof. limitAmount is a newer shared figure for the record's limit. A limit that spares a kind, as
// one that follows the federal cap spares a rollover, isn't filled by that kind and doesn't split it.
function roofBands(rec, amt, limitAmount) {
  const bands = [];
  let at = 0;
  let room = rec.limit ? (limitAmount ?? rec.limit.amount) : Infinity;
  for (const kind of KINDS) {
    const end = at + amt[kind], st = rec.kinds[kind].st;
    if (!fills(rec, kind)) addBand(bands, at, end, st, kind);   // it uses no room
    else {
      const within = Math.min(amt[kind], room);
      room -= within;
      addBand(bands, at, at + within, st, kind);
      if (rec.limit) addBand(bands, at + within, end, rec.limit.over, kind);
    }
    at = end;
  }
  return bands;
}

// The federal roof, the same in every state. Rolled-over money has no cap; the rest
// shares one. traced marks the rolled-over money once the whole account is past the cap:
// without records, all of it could be measured against the cap.
function bankruptcyBands(rec, amt, cap, limitAmount) {
  const state = roofBands(rec, amt, limitAmount);
  const bands = [];
  let at = 0, room = cap;
  for (const kind of KINDS) {
    const end = at + amt[kind];
    const within = kind === 'rollover' ? amt[kind] : Math.min(amt[kind], room);
    if (kind !== 'rollover') room -= within;
    addBand(bands, at, at + within, 'on', kind);
    // Past the cap, an open state roof stays open. Elsewhere courts haven't settled
    // whether the cap also limits a state's exemption.
    for (const s of state) {
      addBand(bands, Math.max(s.a, at + within), Math.min(s.b, end), s.st === 'off' ? 'off' : 'part', kind);
    }
    at = end;
  }
  const past = towardCap(amt, false) > cap;
  return bands.map(b => ({ ...b, federal: true, traced: past && b.kind === 'rollover' }));
}

// Whether more than one kind of dollar is in the IRA. One kind alone has nothing to be told apart from.
function mixedKinds(amt) { return KINDS.filter(k => amt[k] > 0).length > 1; }

// mixed: other kinds of dollar share the IRA, so a traced kind has to be shown.
function coverLabel(rec, kind, mixed) {
  const { st, traced } = rec.kinds[kind];
  if (st === 'off') return 'Not covered';
  if (st === 'part') return 'It depends';
  return traced && mixed ? 'Covered, if traced' : 'Covered';
}

// One kind's answer in the whole IRA, for a page that doesn't show the bands. A dollar limit covers every kind that
// counts toward it until it runs out, so once those are over it none of them is simply covered. A limit that follows the
// federal cap is called the cap.
function limitLabel(rec, kind, mixed, amt, limitAmount) {
  const label = coverLabel(rec, kind, mixed);
  if (!rec.limit || rec.kinds[kind].st !== 'on' || !fills(rec, kind)) return label;
  const counted = KINDS.reduce((sum, k) => sum + (fills(rec, k) ? amt[k] : 0), 0);
  return counted > (limitAmount ?? rec.limit.amount) ? `Covered up to the ${rec.limit.follows ?? 'limit'}` : label;
}

// A band can differ from its kind's answer once a limit splits the kind.
// A federal band carries its own answer, so the state's record isn't read.
function bandLabel(rec, band, mixed) {
  if (band.st === 'on') {
    if (!band.federal) return coverLabel(rec, band.kind, mixed);
    return band.traced && mixed ? 'Covered, if traced' : 'Covered';
  }
  return band.st === 'part' ? 'It depends' : 'Not covered';
}

// Dollars the bankruptcy cap measures. Rolled-over money stays out if it can be traced.
function towardCap(amt, traced) {
  return amt.added + amt.afterTax + (traced ? 0 : amt.rollover);
}

function overCap(amt, cap, traced) {
  return Math.max(0, towardCap(amt, traced) - cap);
}
