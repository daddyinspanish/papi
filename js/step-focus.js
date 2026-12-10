/* ===================================================================
   Papi — continuous step focus (both step lists)
   Per direct request: the steps "looked like they were jumping" from one to
   the next. Focus used to flip on/off at a scroll threshold; now every card has
   a focus value --f (0..1) that follows the scroll position continuously:
   1 while the card is near the reading line (a wide sharp plateau, so a step you
   stop on is always readable), falling to 0 (fully blurred and dimmed) one
   card-spacing away. Scrolling from step 1 to step 2 therefore
   blurs step 1 out while step 2 sharpens, in proportion to how far you've
   scrolled. A slow smoothing step (time constant ~.45s) then glides the value
   toward its target, so even a fast flick is a soft cross-dissolve and never a cut.
   The CSS (end of css/style.css) turns --f into blur, brightness and lift.
   Reduced motion: --f stays 1 (everything sharp).
=================================================================== */
(function(){
  if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const GROUPS = [
    { root: '#csTimeline', card: '.cs-card', step: '.cs-step' },
    { root: '.process-timeline', card: '.process-timeline-card', step: '.process-timeline-step' }
  ];
  const TAU = 0.45; // seconds: smoothing time constant
  let items = [];   // { card, step, cur, target }
  let spacing = 300;
  let raf = 0, last = 0;

  function collect(){
    items = [];
    GROUPS.forEach((g) => {
      const root = document.querySelector(g.root);
      if(!root) return;
      root.querySelectorAll(g.card).forEach((card) => {
        const step = card.closest(g.step) || card;
        items.push({ card, step, cur: null, target: 0, group: root });
      });
    });
  }
  const smooth = (x) => x * x * (3 - 2 * x);

  function measure(){
    if(!items.length) collect();
    const vh = window.innerHeight;
    const refY = vh * 0.55;
    // per group: spacing between consecutive step centers = the width of one hand-off
    const byGroup = new Map();
    items.forEach((it) => {
      const r = it.step.getBoundingClientRect();
      it.cy = r.top + r.height / 2;
      (byGroup.get(it.group) || byGroup.set(it.group, []).get(it.group)).push(it);
    });
    byGroup.forEach((list) => {
      let sp = 0;
      for(let i = 1; i < list.length; i++) sp += list[i].cy - list[i - 1].cy;
      sp = list.length > 1 ? sp / (list.length - 1) : 300;
      sp = Math.max(160, Math.abs(sp));
      const lastIt = list[list.length - 1];
      let nearest = null, nearestD = Infinity;
      list.forEach((it) => {
        // distance from the reading line in card-spacings. Fully sharp inside a
        // plateau (so slow scrolling and resting positions always leave a readable
        // step), then ramping to fully blurred one spacing away: the blur only
        // happens in the hand-off between two steps.
        let d = Math.abs(it.cy - refY) / sp;
        // the last step has no next step to hand over to: it stays sharp until it
        // has actually scrolled off the top, instead of blurring while still readable
        if(it === lastIt && it.cy < refY && it.cy + it.step.offsetHeight / 2 > window.innerHeight * 0.15) d = 0;
        const PLATEAU = 0.34;
        it.target = smooth(Math.max(0, Math.min(1, (1 - d) / (1 - PLATEAU))));
        const dy = Math.abs(it.cy - refY);
        if(dy < nearestD && it.cy > vh * 0.08 && it.cy < vh * 0.95){ nearestD = dy; nearest = it; }
      });
      // safety net (phones): whenever the list is on screen, the step nearest the
      // reading line is always close to fully sharp, whatever the exact scroll
      // position or viewport height, so there is never a moment with nothing readable
      if(nearest) nearest.target = Math.max(nearest.target, 0.88);
    });
  }

  function tick(now){
    raf = 0;
    const dt = Math.max(0.001, Math.min(0.1, (now - last) / 1000 || 0.016)); // rAF stamps can precede performance.now() on iOS
    last = now;
    measure();
    const k = 1 - Math.exp(-dt / TAU);
    let moving = false;
    items.forEach((it) => {
      if(it.cur === null) it.cur = it.target; // first frame: no animation from nowhere
      it.cur += (it.target - it.cur) * k;
      if(Math.abs(it.target - it.cur) > 0.002) moving = true; else it.cur = it.target;
      it.card.style.setProperty('--f', it.cur.toFixed(3));
      // fully focused: drop the blur filter entirely so iOS re-rasterizes the text crisp
      it.card.classList.toggle('is-sharp', it.cur > 0.995);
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
  window.addEventListener('orientationchange', kick);
  window.addEventListener('pageshow', kick);
  window.addEventListener('touchend', kick, { passive: true });
  window.addEventListener('touchcancel', kick, { passive: true });
  if(window.visualViewport){
    window.visualViewport.addEventListener('resize', kick);
    window.visualViewport.addEventListener('scroll', kick);
  }
  // iOS can skip the last scroll event of a swipe: re-check shortly after any scroll
  // has stopped, so a step can never be left half-blurred
  let settleT = 0;
  window.addEventListener('scroll', () => {
    clearTimeout(settleT);
    settleT = setTimeout(() => { kick(); setTimeout(kick, 500); }, 140);
  }, { passive: true });
  window.addEventListener('load', () => { collect(); kick(); });
  document.documentElement.classList.add('has-step-focus');
  collect(); kick();
})();
