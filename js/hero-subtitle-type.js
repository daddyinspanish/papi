/* ===================================================================
   Papi — hero subtitle typewriter
   Per direct request: "make the subtitle of the hero animate as if it
   was being typed". Once the hero has revealed (the title is up), the
   subtitle types itself out letter by letter, with a small blinking caret
   that fades away a moment after it finishes.

   It reuses the per-letter spans js/hero-letter-fx.js already wraps the
   subtitle in (the split runs on every device, even though that file's
   cursor effect is desktop-only). Untyped letters are hidden with opacity
   (not display/visibility), so the line keeps its full size and wrapping
   the whole time — nothing jumps — and screen readers still get the full
   sentence. The caret has zero width, so it never nudges the text.
   Under prefers-reduced-motion the subtitle just shows, fully typed.
=================================================================== */
(function(){
  const sub = document.querySelector('.process-hero-sub');
  const hero = document.getElementById('hero');
  if(!sub || !hero) return;
  const chars = Array.from(sub.querySelectorAll('.hero-sub-char'));
  if(!chars.length) return;
  if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    sub.classList.add('is-typed-done'); // highlights show their underline straight away
    return;
  }

  sub.classList.add('is-typing'); // hides every letter (see css) — before the hero reveals, so no flash

  const caret = document.createElement('span');
  caret.className = 'hero-sub-caret';
  caret.setAttribute('aria-hidden', 'true');

  const START_DELAY = 1900;  // after the hero reveals: the title's word-by-word entrance leads, the typing follows
  const BASE = 19;           // ms per letter (plus up to ~18ms of jitter)
  let i = 0;

  function step(){
    const c = chars[i];
    c.classList.add('is-typed');
    c.after(caret);                       // caret rides right after the newest letter
    const ch = c.textContent;
    i++;
    if(i >= chars.length){
      sub.classList.remove('is-typing');  // nothing left to hide; drop the helper class
      sub.classList.add('is-typed-done'); // the highlighted phrases now draw in their underline
      setTimeout(() => { caret.classList.add('is-done'); }, 1800);
      setTimeout(() => { caret.remove(); }, 2600);
      return;
    }
    // a human-ish rhythm: a short beat after commas, a longer one after full stops
    const pause = (ch === ',') ? 140 : (ch === '.') ? 220 : 0;
    setTimeout(step, BASE + Math.random() * 18 + pause);
  }

  let started = false;
  function start(){
    if(started) return;
    started = true;
    setTimeout(step, START_DELAY);
  }
  if(hero.classList.contains('is-visible')){ start(); }
  else {
    const mo = new MutationObserver(() => {
      if(hero.classList.contains('is-visible')){ mo.disconnect(); start(); }
    });
    mo.observe(hero, { attributes: true, attributeFilter: ['class'] });
    // safety net: if the reveal class never arrives, never leave the text hidden
    setTimeout(() => { if(!started){ mo.disconnect(); start(); } }, 6000);
  }
})();
