/* ===================================================================
   Papi — FAQ scroll motion
   Per direct request: as someone scrolls the questions, "one moves into the
   other". Each question has an arrival value --q (0..1) that follows its own
   position on screen: it starts low and blurred below the fold and glides up
   into place, sharp, as it climbs. Because every item sits at a different height
   they arrive one after another, and a slow smoothing step (about .5s) turns
   scroll jumps into a soft glide. Once an item has arrived it stays put (items
   leaving at the top are not faded), and scrolling back up reverses it.
   Only transform/opacity/filter on the item are touched, so the accordion's
   own height animation (js/faq.js) is unaffected. Reduced motion: no effect.
=================================================================== */
(function(){
  if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const list = document.getElementById('faqList');
  if(!list) return;
  const items = Array.from(list.querySelectorAll('.faq-item'));
  if(!items.length) return;
  const TAU = 0.5;
  const cur = items.map(() => null);
  let raf = 0, last = 0;
  const smooth = (x) => x * x * (3 - 2 * x);

  function tick(now){
    raf = 0;
    const dt = Math.min(0.1, (now - last) / 1000 || 0.016);
    last = now;
    const vh = window.innerHeight;
    const k = 1 - Math.exp(-dt / TAU);
    let moving = false;
    items.forEach((it, i) => {
      const r = it.getBoundingClientRect();
      // arrival: 0 while the item's top is at/below the bottom edge, 1 once it has
      // climbed ~30% of the screen. Anything above that stays at 1.
      const target = smooth(Math.max(0, Math.min(1, (vh * 0.97 - r.top) / (vh * 0.3))));
      if(cur[i] === null) cur[i] = target;
      cur[i] += (target - cur[i]) * k;
      if(Math.abs(target - cur[i]) > 0.002) moving = true; else cur[i] = target;
      it.style.setProperty('--q', cur[i].toFixed(3));
    });
    if(moving) raf = requestAnimationFrame(tick);
  }
  function kick(){
    if(raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);
  window.addEventListener('load', kick);
  document.documentElement.classList.add('has-faq-motion');
  kick();
})();
