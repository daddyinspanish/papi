/* ===================================================================
   Papi — section title entrances
   Per direct request: the section titles after the hero (Content
   strategy, the live demo, how it's built, FAQ, the quote form...) get a
   premium entrance like the hero's. When a title scrolls into view its
   words rise out of a clipped mask one after another — each also easing
   out of a soft blur and a slight tilt — on a long ease-out curve. The
   small label above it (the "eyebrow") fades up while thin gold rules draw
   out beside it, just before the title lands.

   The words are real inline-block spans wrapped around the title's own text
   nodes, so <em>/<span> styling inside a title (the gold italic phrases) is
   kept as is, and wrapping and centering behave exactly as before. Titles
   start hidden (class st-pending) and a one-shot IntersectionObserver
   releases them. The testimonials heading keeps its own typewriter
   (js/testimonials.js); only its eyebrow is handled here. Reduced motion:
   nothing is hidden, nothing animates.
=================================================================== */
(function(){
  if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if(!('IntersectionObserver' in window)) return;

  const TITLES = ['.content-film-title', '.cs-title', '.live-demo-title', '.our-process-title', '.faq-title', '.quote-heading'];
  const EYEBROWS = ['.content-film-eyebrow', '.cs-eyebrow', '.live-demo-eyebrow', '.our-process-eyebrow', '.testimonials-eyebrow', '.faq-eyebrow', '.quote-eyebrow'];

  function splitWords(el){
    const nodes = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while(walker.nextNode()) nodes.push(walker.currentNode);
    let i = 0;
    nodes.forEach((node) => {
      if(!node.nodeValue.trim()) return;
      const frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach((part) => {
        if(!part) return;
        if(/^\s+$/.test(part)){ frag.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span');
        w.className = 'st-word';
        const inner = document.createElement('span');
        inner.className = 'st-in';
        inner.style.setProperty('--i', i++);
        inner.textContent = part;
        w.appendChild(inner);
        frag.appendChild(w);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return i;
  }

  const items = [];
  TITLES.forEach((sel) => document.querySelectorAll(sel).forEach((el) => {
    splitWords(el);
    el.classList.add('st-title', 'st-pending');
    items.push(el);
  }));
  EYEBROWS.forEach((sel) => document.querySelectorAll(sel).forEach((el) => {
    el.classList.add('st-eyebrow', 'st-pending');
    if(getComputedStyle(el).textAlign === 'center') el.classList.add('st-center');
    items.push(el);
  }));

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if(!entry.isIntersecting) return;
      const el = entry.target;
      io.unobserve(el);
      el.classList.remove('st-pending');
      el.classList.add('st-run');
      // the animation is done well inside 3s; drop the helper class afterwards
      setTimeout(() => el.classList.remove('st-run'), 3200);
    });
  }, { threshold: 0.3, rootMargin: '0px 0px -8% 0px' });
  items.forEach((el) => io.observe(el));
})();
