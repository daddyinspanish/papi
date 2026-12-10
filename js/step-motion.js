/* ===================================================================
   Papi — step card motion blur
   Per direct request: the step cards pop up and settle back "a lot smoother,
   with more motion blur". The movement itself is a long CSS transition
   (see the STEP MOTION block at the end of css/style.css); this file only
   adds the blur. Whenever a card gains or loses .is-active (the scroll
   scripts js/content-strategy.js and js/process-hero.js toggle it), the card
   gets .is-moving for the length of that movement, and the CSS animates a
   brief blur that peaks while the card travels fastest and clears as it
   settles. One observer covers both timelines. Reduced motion: no blur.
=================================================================== */
(function(){
  if(!('MutationObserver' in window)) return;
  if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cards = Array.from(document.querySelectorAll('.cs-card, .process-timeline-card'));
  const MOVE_MS = 1200;
  const timers = new WeakMap();
  const mo = new MutationObserver((records) => {
    records.forEach((r) => {
      const el = r.target;
      const was = (r.oldValue || '').split(/\s+/).includes('is-active');
      const now = el.classList.contains('is-active');
      if(was === now) return; // a change in some other class (including our own is-moving)
      el.classList.add('is-moving');
      clearTimeout(timers.get(el));
      timers.set(el, setTimeout(() => el.classList.remove('is-moving'), MOVE_MS));
    });
  });
  cards.forEach((c) => mo.observe(c, { attributes: true, attributeFilter: ['class'], attributeOldValue: true }));
})();
