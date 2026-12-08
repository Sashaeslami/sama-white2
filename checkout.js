// Reserve buttons post to the ticketing site, which opens the RSVP form (guests pay at the venue).
// While card payments are paused, there is no online checkout.
// Ambassador links (samatopia.com/?ref=CODE) pass their code along with every Reserve button.
const forms = [...document.querySelectorAll('form[data-ticket-form]')];
const linkedCode = new URLSearchParams(location.search).get('ref')?.trim().toUpperCase() || '';
const code = /^[A-Z0-9][A-Z0-9-]{2,31}$/.test(linkedCode) ? linkedCode : '';

// Where did this visitor come from? One label per visit: an ad's utm_source, a code link (ref:CODE),
// the site that linked here, or "direct". The ticketing site counts unique visitors per label, and the
// Reserve buttons carry the label along so each reservation shows its source in the admin.
const TRACK = 'https://tickets.samatopia.com/api/visit';
const params = new URLSearchParams(location.search);
const host = (() => { try { const h = new URL(document.referrer).hostname.replace(/^(www|m|l|lm|web)\./, ''); return /(^|\.)samatopia\.com$/.test(h) ? '' : h; } catch { return ''; } })();
const utm = (params.get('utm_source') || '').trim().toLowerCase();
const label = utm || (code ? 'ref:' + code.toLowerCase() : '') || (params.has('fbclid') ? 'facebook.com' : '') || (params.has('gclid') ? 'google ads' : '') || host || 'direct';
const campaign = (params.get('utm_campaign') || '').trim().toLowerCase();
let source = label;
try {
  // Reservations credit the last real link (not "direct") a visitor arrived from within 14 days.
  const saved = JSON.parse(localStorage.getItem('sama_src') || 'null');
  if (label !== 'direct') localStorage.setItem('sama_src', JSON.stringify({ source: label, at: Date.now() }));
  else if (saved && Date.now() - saved.at < 14 * 86400000) source = saved.source;
} catch { /* private mode: use this visit's label */ }
try {
  let visitor = localStorage.getItem('sama_vid');
  if (!/^[a-f0-9]{32}$/.test(visitor || '')) {
    visitor = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('sama_vid', visitor);
  }
  if (!navigator.webdriver) navigator.sendBeacon(TRACK, JSON.stringify({ visitor, source: label, campaign, event: 'sama' }));
} catch { /* counting must never break the page */ }

let attempt = '';
let startedAt = 0;
for (const form of forms) {
  form.addEventListener('submit', () => {
    // Reuse the attempt while its 31-minute hold is open, so coming back and pressing again keeps one place.
    if (!attempt || Date.now() - startedAt > 25 * 60000) {
      attempt = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
      startedAt = Date.now();
    }
    form.elements.namedItem('attempt').value = attempt;
    form.elements.namedItem('ref').value = code;
    let src = form.elements.namedItem('src');
    if (!src) { src = document.createElement('input'); src.type = 'hidden'; src.name = 'src'; form.append(src); }
    src.value = source;
  });
}

// Show the tier on sale right now, its price and places left, read live from the ticketing site.
// If it can't be reached, the line simply stays as "Limited capacity".
(async () => {
  const spots = document.querySelectorAll('[data-price-now]');
  if (!spots.length) return;
  try {
    const response = await fetch('https://tickets.samatopia.com/api/events/sama', { cache: 'no-store' });
    if (!response.ok) return;
    const { event } = await response.json();
    const now = Date.now();
    const tiers = [...(event.tiers || [])].sort((a, b) => a.position - b.position);
    const open = tiers.find(t => (t.closeMode === 'quantity' || now < Date.parse(t.deadline)) && (t.quota == null || (t.sold || 0) + (t.held || 0) < t.quota));
    const price = (value) => 'Rp ' + Number(value).toLocaleString('id-ID');
    let text;
    if (!open) text = 'All releases are spoken for right now · ';
    else {
      const left = open.quota == null ? null : open.quota - (open.sold || 0) - (open.held || 0);
      text = `${open.name} · ${price(open.price)}, pay at the venue${left !== null && left <= 10 ? ` · only ${left} left` : ''} · `;
    }
    spots.forEach(spot => { spot.textContent = text; });
  } catch { /* keep the static text */ }
})();
