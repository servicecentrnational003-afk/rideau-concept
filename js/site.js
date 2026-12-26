// The blind: 0 is up, 1 is down. Down puts the phone to sleep; a few seconds later it goes up by itself on the lagoon.
const $ = id => document.getElementById(id), trip = $('trip'), phone = $('phone'), blind = $('blind'), grip = $('grip'), now = $('now'), pull = $('pull');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const UP = -92.35, DOWN = -10.1, HALF = -41;           // % of the blind's own height
let p = 0, state = 'dusk', raf = 0, wake = 0, grab = null;
const hush = document.querySelector('.hush');

function show(v) {
  p = Math.min(1, Math.max(0, v));
  blind.style.setProperty('--y', UP + ((state === 'morning' ? HALF : DOWN) - UP) * p + '%');
  trip.style.setProperty('--p', p.toFixed(3));
  hush.style.opacity = state === 'morning' ? .72 * p ** 1.5 : 0;
  if (document.activeElement !== grip || grab) grip.value = Math.round(p * 100);
}
function go(to, ms, done) {
  cancelAnimationFrame(raf);
  const from = p, t0 = performance.now(); if (calm) ms = 1;
  const step = t => { const u = Math.min(1, Math.max(0, (t - t0) / ms)); show(from + (to - from) * u * u * (3 - 2 * u)); u < 1 ? raf = requestAnimationFrame(step) : done && done(); };
  raf = requestAnimationFrame(step);
}
function set(s, words, button) { state = trip.dataset.state = s; now.textContent = words; pull.textContent = button; }
function sleep() {
  if (state !== 'dusk') return;
  set('asleep', 'Asleep. The blind goes up by itself before your stop.', 'Wake up now');
  wake = setTimeout(morning, 4200);
}
function morning() {
  clearTimeout(wake); cancelAnimationFrame(raf);
  set('morning', 'Good morning. Twenty minutes ago you were still asleep.', 'Take the trip again');
  show(1); setTimeout(() => go(0, 1900), calm ? 0 : 500);
}
function dusk() { clearTimeout(wake); cancelAnimationFrame(raf); set('dusk', 'Pull the blind down by its strap.', 'Pull the blind'); show(0); }

pull.addEventListener('click', () => state === 'dusk' ? go(1, 1300, sleep) : state === 'asleep' ? morning() : dusk());
grip.addEventListener('pointerdown', e => {
  if (state === 'morning' || e.button) return; e.preventDefault();
  if (state === 'asleep') return morning();
  cancelAnimationFrame(raf); grab = { y: e.clientY, p, moved: false }; grip.setPointerCapture(e.pointerId); trip.classList.add('held');
});
grip.addEventListener('pointermove', e => {
  if (!grab) return; const d = e.clientY - grab.y; if (Math.abs(d) > 4) grab.moved = true;
  show(grab.p + d / (phone.clientHeight * .551));
});
const drop = () => {
  if (!grab) return; const moved = grab.moved; grab = null; trip.classList.remove('held');
  !moved || p > .45 ? go(1, moved ? 250 + 700 * (1 - p) : 1300, sleep) : go(0, 450);
};
grip.addEventListener('pointerup', drop); grip.addEventListener('pointercancel', drop);
grip.addEventListener('input', () => { if (grab || state !== 'dusk') return; cancelAnimationFrame(raf); show(grip.value / 100); if (p > .97) sleep(); });
show(0);

// The film: a moment in the list starts it from there
const video = $('video'), steps = [...document.querySelectorAll('[data-at]')];
steps.forEach(b => b.addEventListener('click', () => {
  const at = +b.dataset.at, play = () => { video.currentTime = at; video.play().catch(() => {}); };
  if (video.readyState) play(); else { video.preload = 'metadata'; video.addEventListener('loadedmetadata', play, { once: true }); video.load(); }
  if (innerWidth <= 860) video.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
}));
video.addEventListener('timeupdate', () => { let k = -1; steps.forEach((b, i) => { if (video.currentTime >= +b.dataset.at - .1) k = i; }); steps.forEach((b, i) => b.classList.toggle('on', i === k)); });
