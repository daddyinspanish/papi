/* ===================================================================
   Papi — gas-filled buttons
   Per direct request: the gold "Call now" / "Get a free quote" buttons
   felt old; they should look immersive, like gas. The quote gas is gold smoke
   (a first multi-colour version was distracting).

   One tiny WebGL context renders a domain-warped noise "gas" and each
   button copies its frame into its own 2D canvas. Cheap on purpose:
   1x resolution (gas is soft anyway), 30fps, and it only runs while a
   button is actually on screen. Hover / touch stirs the gas around the
   pointer. No WebGL: the CSS gradient underneath is the fallback.
   Reduced motion: a single still frame. No backdrop-filter anywhere.
=================================================================== */
(function(){
  const buttons = Array.from(document.querySelectorAll('.sticky-cta a, .quote-submit'));
  if(!buttons.length) return;

  const MAX_W = 640, MAX_H = 96;
  const source = document.createElement('canvas');
  source.width = MAX_W; source.height = MAX_H;
  const gl = source.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  if(!gl) return;

  const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
  const FRAG = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform vec2 res, ptr;
    uniform float t, seed, tone, hot;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float fbm(vec2 p){
      float v = 0.0, a = 0.5;
      for(int i = 0; i < 4; i++){ v += a * noise(p); p = p * 2.03 + vec2(11.3, 7.9); a *= 0.5; }
      return v;
    }
    void main(){
      vec2 uv = gl_FragCoord.xy / res;
      float aspect = res.x / res.y;
      // wide buttons get stretched plumes, not more of them
      vec2 p = vec2(uv.x * min(aspect, 3.3), uv.y) * 0.9 + seed;
      // the pointer twists the gas around itself
      vec2 d = vec2((uv.x - ptr.x) * aspect, uv.y - ptr.y);
      float near = exp(-dot(d, d) * 2.2) * hot;
      p += vec2(-d.y, d.x) * near * 0.9;

      vec2 q = vec2(fbm(p + vec2(t * 0.16, t * 0.05)), fbm(p + vec2(5.2, 1.3) - vec2(t * 0.11, t * 0.09)));
      vec2 r = vec2(fbm(p + 2.4 * q + vec2(1.7, 9.2) + t * 0.19), fbm(p + 2.4 * q + vec2(8.3, 2.8) - t * 0.15));
      float f = fbm(p + 2.6 * r);
      float wisp = smoothstep(0.50, 0.80, f);

      vec3 c;
      if(tone < 0.5){
        // one family only: deep bronze smoke lifting into gold and champagne
        c = vec3(0.30, 0.20, 0.035);
        c = mix(c, vec3(0.55, 0.38, 0.06), smoothstep(0.28, 0.68, f));
        c = mix(c, vec3(0.78, 0.57, 0.13), smoothstep(0.44, 0.76, r.y));
        c = mix(c, vec3(0.97, 0.79, 0.37), smoothstep(0.52, 0.82, q.x) * 0.7);
        c += wisp * vec3(0.16, 0.13, 0.07);
      } else {
        c = vec3(0.045, 0.052, 0.072);
        c = mix(c, vec3(0.19, 0.24, 0.36), smoothstep(0.28, 0.68, f));
        c = mix(c, vec3(0.45, 0.55, 0.72), smoothstep(0.46, 0.78, r.y) * 0.8);
        c += wisp * vec3(0.16, 0.18, 0.22);
      }
      c += near * (tone < 0.5 ? vec3(0.30, 0.23, 0.10) : vec3(0.20, 0.22, 0.30));
      // quieter behind the label, brighter toward the rim
      float mid = 1.0 - smoothstep(0.0, 0.55, length((uv - 0.5) * vec2(1.15, 1.0)));
      c *= 1.0 - 0.22 * mid;
      gl_FragColor = vec4(c, 1.0);
    }`;

  let loc = null;
  function build(){
    function shader(type, src){
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    }
    const vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
    if(!vs || !fs) return false;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    loc = {};
    ['res', 'ptr', 't', 'seed', 'tone', 'hot'].forEach((n) => { loc[n] = gl.getUniformLocation(prog, n); });
    return true;
  }
  if(!build()) return;

  const bar = document.getElementById('stickyCta');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const items = buttons.map((el, i) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'gas-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    el.insertBefore(canvas, el.firstChild);
    const it = {
      el, canvas, ctx: canvas.getContext('2d'),
      sticky: !!(bar && bar.contains(el)),
      tone: el.classList.contains('sticky-cta-call') ? 1 : 0,
      seed: 3.1 + i * 7.7,
      clock: i * 4, ptr: [0.5, 0.5], hot: 0, target: 0, inView: false,
    };
    const stir = (e) => {
      const b = el.getBoundingClientRect();
      if(!b.width || !b.height) return;
      it.ptr = [(e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height];
      it.target = 1;
      wake();
    };
    el.addEventListener('pointermove', stir, { passive: true });
    el.addEventListener('pointerdown', stir, { passive: true });
    ['pointerleave', 'pointerup', 'pointercancel', 'blur'].forEach((n) => el.addEventListener(n, () => { it.target = 0; }));
    el.addEventListener('focus', () => { it.ptr = [0.5, 0.5]; it.target = 1; wake(); });
    return it;
  });

  const shown = (it) => it.inView && (!it.sticky || bar.classList.contains('is-visible'));

  function draw(it){
    const w = Math.min(MAX_W, it.el.clientWidth), h = Math.min(MAX_H, it.el.clientHeight);
    if(!w || !h) return;
    if(it.canvas.width !== w || it.canvas.height !== h){ it.canvas.width = w; it.canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(loc.res, w, h);
    gl.uniform2f(loc.ptr, it.ptr[0], it.ptr[1]);
    gl.uniform1f(loc.t, it.clock % 600);
    gl.uniform1f(loc.seed, it.seed);
    gl.uniform1f(loc.tone, it.tone);
    gl.uniform1f(loc.hot, it.hot);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // GL's origin is bottom-left, the 2D canvas reads from the top
    it.ctx.drawImage(source, 0, MAX_H - h, w, h, 0, 0, w, h);
  }

  let raf = 0, last = 0;
  function frame(now){
    raf = 0;
    if(document.hidden || gl.isContextLost()) return;
    const live = items.filter(shown);
    if(!live.length) return;
    if(!reduce) raf = requestAnimationFrame(frame);
    if(last && now - last < 32) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.033;
    last = now;
    live.forEach((it) => {
      it.hot += (it.target - it.hot) * Math.min(1, dt * 6);
      if(!reduce) it.clock += dt * (0.65 + it.hot * 1.6);
      draw(it);
    });
  }
  function wake(){ if(!raf){ last = 0; raf = requestAnimationFrame(frame); } }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const it = items.find((x) => x.el === e.target);
      if(it) it.inView = e.isIntersecting;
    });
    wake();
  });
  items.forEach((it) => io.observe(it.el));

  // the form's buttons play their entrance the first time they're seen
  // (the floating bar's entrance is pure CSS, on .is-visible)
  if(!reduce){
    const arrive = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if(!e.isIntersecting) return;
        e.target.classList.remove('gas-wait');
        e.target.classList.add('gas-in');
        setTimeout(() => e.target.classList.remove('gas-in'), 1800);
        arrive.unobserve(e.target);
      });
    }, { threshold: 0.6 });
    items.filter((it) => !it.sticky).forEach((it) => { it.el.classList.add('gas-wait'); arrive.observe(it.el); });
  }
  if(bar) new MutationObserver(wake).observe(bar, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('resize', wake, { passive: true });
  source.addEventListener('webglcontextlost', (e) => { e.preventDefault(); });
  source.addEventListener('webglcontextrestored', () => { if(build()) wake(); });
})();
