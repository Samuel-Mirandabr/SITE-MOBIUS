const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#navigation');
function closeMenu() {
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'Abrir menu');
  nav.classList.remove('open');
}
toggle.addEventListener('click', () => {
  if (toggle.getAttribute('aria-expanded') === 'true') closeMenu();
  else {
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Fechar menu');
    nav.classList.add('open');
  }
});
nav.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });


/* ------------------------------------------------------------
   Entrada e revelação no scroll
   ------------------------------------------------------------ */
(() => {
  if (!document.documentElement.classList.contains('js')) return;
  const items = Array.from(document.querySelectorAll('[data-reveal]'));
  if (!items.length) return;

  const revealAll = () => items.forEach((el) => el.classList.add('is-visible'));

  if (!('IntersectionObserver' in window)) { revealAll(); return; }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

  items.forEach((el) => observer.observe(el));
})();


/* Carrossel com clique, roda e arraste */
(() => {
  const viewport = document.querySelector('.carousel');
  const track = document.querySelector('.carousel-track');
  const pauseButton = document.querySelector('.carousel-pause');
  const heroBike = document.querySelector('.hero-bike');
  const heroSource = document.querySelector('.hero-bike-source');
  if (!viewport || !track) return;
  const mediaBase = 'public/landing/';
  const photos = [
    ['carrossel-1', 'Moto elétrica amarela em trilha'],
    ['carrossel-2', 'Moto elétrica em ambiente urbano'],
    ['carrossel-3', 'Moto elétrica na praia'],
    ['carrossel-4', 'Moto elétrica em exposição'],
    ['carrossel-5', 'Moto elétrica em cenário urbano']
  ];
  // Cada imagem tem versão AVIF e reserva WebP (ver <picture> no HTML).
  const heroImages = [
    ['destaque-amarela', 'Moto elétrica amarela'],
    ['destaque-carbono', 'Moto elétrica Carbono'],
    ['v8-pro-recorte', 'Moto elétrica Sport V8 PRO Max'],
    ['destaque-fat-tire', 'Moto elétrica fat-tire'],
    ['destaque-x100', 'Moto elétrica X100']
  ];
  const preloaded = [];
  function preloadHeroImages(extension) {
    heroImages.forEach(([name], index) => {
      const image = new Image();
      image.src = mediaBase + name + extension;
      preloaded[index] = image;
    });
  }
  // A primeira imagem já é buscada pelo HTML; se o navegador decodificar AVIF,
  // pré-carrega as demais nesse formato, senão usa o WebP de reserva.
  const avifProbe = new Image();
  avifProbe.onload = () => preloadHeroImages('.avif');
  avifProbe.onerror = () => preloadHeroImages('.webp');
  avifProbe.src = mediaBase + heroImages[0][0] + '.avif';

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let activeHero = -1;
  function updateHero(index) {
    if (!heroBike || index === activeHero) return;
    const first = activeHero === -1;
    activeHero = index;
    const [name, alt] = heroImages[index];
    if (heroSource) heroSource.srcset = mediaBase + name + '.avif';
    heroBike.src = mediaBase + name + '.webp';
    heroBike.alt = alt;
    // A primeira imagem já entra pela animação do CSS; nas trocas seguintes
    // a mesma entrada é reiniciada para cada nova imagem principal.
    if (first || motion.matches) return;
    heroBike.style.animation = 'none';
    void heroBike.offsetWidth;
    heroBike.style.animation = '';
  }
  for (let copy = 0; copy < 3; copy++) {
    photos.forEach(([name, alt], index) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'carousel-item';
      card.dataset.index = index;
      card.setAttribute('aria-label', alt);
      const picture = document.createElement('picture');
      const source = document.createElement('source');
      source.type = 'image/avif';
      source.srcset = mediaBase + name + '.avif';
      const img = document.createElement('img');
      img.src = mediaBase + name + '.webp';
      img.alt = '';
      img.draggable = false;
      img.loading = 'lazy';
      img.decoding = 'async';
      picture.append(source, img);
      card.append(picture);
      track.append(card);
    });
  }
  const cards = [...track.children];
  let paused = motion.matches, phase = 0, step = 0, width = 0, last = 0;
  let target = null, drag = null, resumeAt = 0;
  const modulo = (n, m) => ((n % m) + m) % m;
  function measure() {
    width = cards[0].offsetWidth;
    step = width + parseFloat(getComputedStyle(track).gap);
  }
  function draw() {
    if (!step) return;
    const x = viewport.clientWidth / 2 - width / 2 - photos.length * step - phase;
    track.style.transform = 'translate3d(' + x + 'px,0,0)';
    const nearest = photos.length + Math.round(phase / step);
    updateHero(modulo(nearest, photos.length));
    cards.forEach((card, i) => {
      card.classList.toggle('is-center', i === nearest);
      card.tabIndex = i >= photos.length && i < photos.length * 2 ? 0 : -1;
    });
  }
  function normalize() {
    const cycle = step * photos.length;
    const shift = phase - modulo(phase, cycle);
    phase -= shift;
    if (target !== null) target -= shift;
  }
  function interact() { resumeAt = performance.now() + 6000; }
  function goTo(index) {
    if (!step) return;
    const current = phase / step;
    const nearest = index + Math.round((current - index) / photos.length) * photos.length;
    target = nearest * step;
    if (motion.matches) { phase = target; target = null; normalize(); draw(); }
    interact();
  }
  function frame(time) {
    const dt = last ? Math.min(time - last, 50) : 0;
    last = time;
    if (step && !drag) {
      if (target !== null) {
        const delta = target - phase;
        phase += delta * (1 - Math.exp(-dt / 150));
        if (Math.abs(delta) < .5) { phase = target; target = null; }
      } else if (!paused && time > resumeAt && !document.hidden) phase += dt * .025;
      normalize();
      draw();
    }
    requestAnimationFrame(frame);
  }
  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return;
    const card = event.target.closest('.carousel-item');
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, phase, axis: null, card, samples: [[event.timeStamp, event.clientX]] };
    target = null;
    viewport.setPointerCapture(event.pointerId);
    interact();
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const distance = event.clientX - drag.x;
    if (!drag.axis) {
      const vertical = Math.abs(event.clientY - drag.y);
      if (Math.max(Math.abs(distance), vertical) < 8) return;
      drag.axis = Math.abs(distance) > vertical ? 'x' : 'y';
    }
    if (drag.axis === 'x') {
      drag.samples.push([event.timeStamp, event.clientX]);
      while (drag.samples.length > 2 && event.timeStamp - drag.samples[0][0] > 100) drag.samples.shift();
      viewport.classList.add('is-dragging');
      phase = drag.phase - distance;
      draw();
    }
  });
  function finish(event, cancelled = false) {
    if (!drag || event.pointerId !== drag.id) return;
    const current = drag;
    drag = null;
    viewport.classList.remove('is-dragging');
    if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
    if (!cancelled && !current.axis && current.card) goTo(Number(current.card.dataset.index));
    else if (step) {
      const sample = current.samples[0];
      const elapsed = event.timeStamp - sample[0];
      const velocity = !cancelled && current.axis === 'x' && elapsed > 0 && elapsed < 120
        ? (event.clientX - sample[1]) / elapsed : 0;
      const momentum = Math.max(-step * .65, Math.min(step * .65, velocity * 110));
      target = Math.round((phase - momentum) / step) * step;
      if (motion.matches) { phase = target; target = null; normalize(); draw(); }
      interact();
    }
  }
  viewport.addEventListener('pointerup', event => finish(event));
  viewport.addEventListener('pointercancel', event => finish(event, true));
  viewport.addEventListener('lostpointercapture', event => finish(event, true));
  viewport.addEventListener('click', event => {
    // Cliques de teclado não passam pelo arraste.
    if (event.detail === 0) {
      const card = event.target.closest('.carousel-item');
      if (card) goTo(Number(card.dataset.index));
    }
  });
  viewport.addEventListener('wheel', event => {
    if (event.ctrlKey || !step || drag) return;
    // A roda vertical continua rolando a página sobre o carrossel.
    const delta = event.shiftKey ? event.deltaY : event.deltaX;
    if (!delta) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 33 : event.deltaMode === 2 ? viewport.clientWidth : 1;
    // Cada giro da roda vira um alvo contínuo; o frame suaviza o movimento até ele.
    const amount = Math.max(-step * 1.5, Math.min(step * 1.5, delta * unit * 2));
    if (target === null) target = phase;
    target = Math.max(phase - step * 2.5, Math.min(phase + step * 2.5, target + amount));
    if (motion.matches) { phase = target; target = null; normalize(); draw(); }
    interact();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {
      if (!step || drag) return;
      target = Math.round((target === null ? phase : target) / step) * step;
      if (motion.matches) { phase = target; target = null; normalize(); draw(); }
    }, 180);
  }, { passive: false });
  let wheelTimer;
  function updatePause() {
    pauseButton.textContent = paused ? '▶' : 'Ⅱ';
    pauseButton.setAttribute('aria-label', paused ? 'Reproduzir carrossel' : 'Pausar carrossel');
    pauseButton.setAttribute('aria-pressed', String(paused));
  }
  pauseButton.addEventListener('click', () => { paused = !paused; resumeAt = 0; updatePause(); });
  motion.addEventListener('change', () => { paused = motion.matches; updatePause(); });
  const resize = () => {
    const old = step;
    measure();
    if (old) phase *= step / old;
    target = null;
    normalize(); draw();
  };
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(viewport);
  else window.addEventListener('resize', resize);
  measure(); draw(); updatePause(); requestAnimationFrame(frame);
})();


/* ------------------------------------------------------------
   Rolagem suave com a roda do mouse
   ------------------------------------------------------------ */
(() => {
  if (!document.documentElement.classList.contains('js')) return;
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const time = 190;              // suavidade: quanto maior, mais longo o deslize
  let target = 0, current = 0, lastSet = 0, raf = 0, last = 0, active = false;

  const maxScroll = () => Math.max(0, root.scrollHeight - innerHeight);
  const clamp = (value) => Math.max(0, Math.min(maxScroll(), value));

  function stop() {
    active = false;
    last = 0;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  // Há algum elemento interno (fora a página) que consegue rolar nesse sentido?
  function innerScroll(node, delta) {
    for (; node && node !== document.body && node !== root; node = node.parentElement) {
      if (node.nodeType !== 1 || node.scrollHeight <= node.clientHeight) continue;
      if (!/auto|scroll/.test(getComputedStyle(node).overflowY)) continue;
      if (delta < 0 ? node.scrollTop > 0 : node.scrollTop + node.clientHeight < node.scrollHeight - 1) return true;
    }
    return false;
  }

  function frame(now) {
    // Barra de rolagem, teclado, toque, âncora ou outro script mexeram na página: solta o controle.
    if (Math.abs(scrollY - lastSet) > 1.5) { stop(); return; }
    const dt = last ? Math.min(now - last, 50) : 16;
    last = now;
    target = clamp(target);
    current += (target - current) * (1 - Math.exp(-dt / time));
    if (Math.abs(target - current) < .4) { current = target; active = false; }
    scrollTo({ top: current, left: 0, behavior: 'instant' });
    lastSet = scrollY;
    raf = active ? requestAnimationFrame(frame) : 0;
    if (!active) last = 0;
  }

  addEventListener('wheel', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (motion.matches || !event.deltaY) return;
    if (event.target.closest && event.target.closest('.carousel')) return;
    const unit = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? innerHeight : 1;
    const delta = event.deltaY * unit;
    if (innerScroll(event.target, delta)) return;
    event.preventDefault();
    if (!active) {
      target = current = lastSet = scrollY;
      last = 0;
      active = true;
      raf = requestAnimationFrame(frame);
    }
    target = clamp(target + delta);
  }, { passive: false });

  // Teclas de rolagem e cliques em âncoras voltam para a rolagem nativa.
  addEventListener('keydown', event => {
    if (active && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) stop();
  }, true);
  document.addEventListener('click', event => {
    if (active && event.target.closest && event.target.closest('a[href^="#"]')) stop();
  }, true);
  addEventListener('touchstart', stop, { passive: true });
  motion.addEventListener('change', () => { if (motion.matches) stop(); });
})();
