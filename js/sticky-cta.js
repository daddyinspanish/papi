/* ===================================================================
   Papi — sticky "Call now" / "Get a free quote" bar
   Per direct request: two buttons that are always within reach once
   someone starts scrolling. Shows after the visitor has scrolled a
   little past the top of the hero, and hides again while the quote
   form itself is on screen (the bar would be redundant there).
   "Call now" is a plain tel: link. "Get a free quote" scrolls to
   #quoteSection with a tween that re-reads the target's position every
   frame, because the pinned sections above it (hero, live demo) change
   the page's layout while scrolling and a one-shot measurement drifts.
   While the bar is up it adds body.has-cta-bar so the chat launcher and
   newsletter tab lift clear of it.
=================================================================== */
(function(){
  const bar = document.getElementById('stickyCta');
  const quote = document.getElementById('quoteSection');
  if(!bar) return;
  const links = Array.from(bar.querySelectorAll('a'));

  let scrolled = false, quoteInView = false;
  function apply(){
    const show = scrolled && !quoteInView;
    bar.classList.toggle('is-visible', show);
    document.body.classList.toggle('has-cta-bar', show);
    bar.setAttribute('aria-hidden', show ? 'false' : 'true');
    links.forEach(a => a.tabIndex = show ? 0 : -1);
  }
  function onScroll(){
    const s = window.scrollY > Math.min(320, window.innerHeight * 0.4);
    if(s !== scrolled){ scrolled = s; apply(); }
  }
  window.addEventListener('scroll', onScroll, { passive:true });
  onScroll();

  if(quote && 'IntersectionObserver' in window){
    new IntersectionObserver((e) => { quoteInView = e[0].isIntersecting; apply(); }, { threshold: 0.15 }).observe(quote);
  }

  const quoteLink = bar.querySelector('.sticky-cta-quote');
  if(quoteLink && quote){
    quoteLink.addEventListener('click', (e) => {
      e.preventDefault();
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const targetY = () => quote.getBoundingClientRect().top + window.scrollY;
      if(reduce || !window.gsap){ window.scrollTo(0, targetY()); return; }
      const startY = window.scrollY;
      const dist = Math.abs(targetY() - startY);
      const state = { p: 0 };
      gsap.to(state, {
        p: 1,
        duration: Math.min(1.8, Math.max(0.8, dist / 4000)),
        ease: 'power2.inOut',
        onUpdate: () => window.scrollTo(0, startY + (targetY() - startY) * state.p),
      });
    });
  }
})();
