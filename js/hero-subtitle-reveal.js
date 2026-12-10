/* ===================================================================
   Papi — hero sequence: title -> subtitle -> button
   Per direct request: after the title's entrance finishes, the subtitle
   animates up with a motion blur (each word rises, stretches slightly
   and sharpens out of a blur, one after another) over a soft paper-colored
   halo that quiets the grid lines behind the text so it reads easily; and
   once the subtitle has finished, the "View our work" button appears.
   (This replaced the earlier letter-by-letter typing.)

   It reuses the word spans js/hero-letter-fx.js wraps the subtitle in (the
   split runs on every device). Words are hidden with opacity only, so the
   paragraph keeps its size and wrapping throughout and screen readers still
   get the full sentence. The title's script (js/hero-title-intro.js) fires
   "papi:titleintro-done" when its last word lands; if that never arrives
   a timer starts the sequence anyway, so nothing stays hidden.
   Reduced motion: everything just shows.
=================================================================== */
(function(){
  const sub = document.querySelector('.process-hero-sub');
  const hero = document.getElementById('hero');
  const cta = document.querySelector('.process-hero-cta');
  if(!sub || !hero) return;
  const words = Array.from(sub.querySelectorAll('.hero-sub-word'));
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!words.length || reduce){
    sub.classList.add('is-typed-done');   // highlights show their underline straight away
    return;
  }

  const STAGGER = 46;     // ms between words
  const WORD_MS = 950;    // each word's own rise (keep in sync with css)
  words.forEach((w, i) => w.style.setProperty('--wi', i));
  sub.classList.add('is-pending');         // hidden before the hero reveals, so no flash
  if(cta) cta.classList.add('is-pending');

  let started = false;
  function reveal(){
    if(started) return;
    started = true;
    sub.classList.remove('is-pending');
    sub.classList.add('is-revealing');
    const total = (words.length - 1) * STAGGER + WORD_MS;
    setTimeout(() => {
      sub.classList.add('is-typed-done'); // the highlighted phrases draw their underline
      sub.classList.remove('is-revealing');
    }, total);
    // the button arrives once the subtitle has finished
    setTimeout(() => {
      if(cta){
        cta.classList.remove('is-pending');
        cta.classList.add('is-in');
        setTimeout(() => cta.classList.remove('is-in'), 1400);
      }
      // the gold ball joins the scene once everything else has arrived
      setTimeout(() => document.dispatchEvent(new CustomEvent('papi:hero-sequence-done')), 700);
    }, total + 150);
  }

  document.addEventListener('papi:titleintro-done', () => setTimeout(reveal, 120), { once: true });
  // safety net: if the title never reports back, start anyway once the hero has been up a while
  function arm(){ setTimeout(reveal, 5200); }
  if(hero.classList.contains('is-visible')) arm();
  else {
    const mo = new MutationObserver(() => {
      if(hero.classList.contains('is-visible')){ mo.disconnect(); arm(); }
    });
    mo.observe(hero, { attributes: true, attributeFilter: ['class'] });
    setTimeout(() => { mo.disconnect(); arm(); }, 6000);
  }
})();
