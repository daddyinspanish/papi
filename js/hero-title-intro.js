/* ===================================================================
   Papi — hero title entrance
   Per direct request ("make the hero title have a premium animation
   look"): when the hero reveals, the title's words arrive one after
   another — each rising a little, scaling up from 97%, and coming into
   focus from a soft blur — on a long ease-out curve, so it reads as
   settling into place rather than popping in. The subtitle's typing
   (js/hero-subtitle-type.js) starts as the last words land.

   It animates the WORD spans js/scroll-journey-hero.js already builds
   (inline-block, one per word), never the per-letter spans inside them,
   so it can't fight that file's scroll-driven letter glitch or the
   cursor effect in js/hero-letter-fx.js. The blur is applied to ~7
   words, only while they animate (fill-mode `backwards` leaves nothing
   behind afterwards). Reduced motion: no animation, title just shows.
=================================================================== */
(function(){
  const title = document.querySelector('.process-hero-title');
  const hero = document.getElementById('hero');
  if(!title || !hero) return;
  if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const words = Array.from(title.querySelectorAll('.hero-title-word'));
  if(!words.length) return;

  words.forEach((w, i) => w.style.setProperty('--w', i));
  title.classList.add('intro-pending'); // words start hidden — before the hero reveals, so no flash

  function run(){
    title.classList.remove('intro-pending');
    title.classList.add('intro-run');
    // the last word lands at: stagger * (n-1) + its own 1.05s rise; tell the subtitle
    setTimeout(() => document.dispatchEvent(new CustomEvent('papi:titleintro-done')), (words.length - 1) * 95 + 1050);
    setTimeout(() => title.classList.remove('intro-run'), 3200);
  }
  if(hero.classList.contains('is-visible')){ setTimeout(run, 120); }
  else {
    const mo = new MutationObserver(() => {
      if(hero.classList.contains('is-visible')){ mo.disconnect(); setTimeout(run, 120); }
    });
    mo.observe(hero, { attributes: true, attributeFilter: ['class'] });
    // safety net: never leave the title hidden if the reveal class doesn't arrive
    setTimeout(() => { if(title.classList.contains('intro-pending')){ mo.disconnect(); run(); } }, 6000);
  }
})();
