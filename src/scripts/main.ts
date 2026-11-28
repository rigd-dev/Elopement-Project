import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE, waLink } from '../config/site';

gsap.registerPlugin(ScrollTrigger);

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll<T>(sel));

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ------------------------------------------------------------------ */
/* Smooth scroll (Lenis) wired to ScrollTrigger                        */
/* ------------------------------------------------------------------ */
let lenis: Lenis | null = null;
if (!reduceMotion) {
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

const lockScroll = (lock: boolean) => {
  if (lenis) (lock ? lenis.stop() : lenis.start());
  document.documentElement.style.overflow = lock && !lenis ? 'hidden' : '';
};

/** In-page anchors */
$$<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const hash = a.getAttribute('href')!;
    if (hash.length < 2) return;
    const target = hash === '#inicio' ? 0 : $(hash);
    if (target === null) return;
    e.preventDefault();
    closeMenu();
    if (lenis) lenis.scrollTo(target as HTMLElement | number, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else (target instanceof HTMLElement ? target : document.body).scrollIntoView({ behavior: 'auto' });
    history.replaceState(null, '', hash);
  });
});

/* ------------------------------------------------------------------ */
/* Text splitting (masked word reveal, grouped by visual line)         */
/* ------------------------------------------------------------------ */
function splitWords(el: HTMLElement) {
  const walk = (node: Node): Node => {
    if (node.nodeType === Node.TEXT_NODE) {
      const frag = document.createDocumentFragment();
      (node.textContent ?? '').split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span'); w.className = 'w';
        const wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = part;
        w.appendChild(wi); frag.appendChild(w);
      });
      return frag;
    }
    const clone = (node as Element).cloneNode(false) as Element;
    node.childNodes.forEach((c) => clone.appendChild(walk(c)));
    return clone;
  };
  const tmp = document.createElement('div');
  tmp.innerHTML = el.innerHTML.replace(/<br\b[^>]*>/gi, ' ');
  const label = (tmp.textContent ?? '').replace(/\s+/g, ' ');
  const out = document.createDocumentFragment();
  el.childNodes.forEach((c) => out.appendChild(walk(c)));
  el.textContent = '';
  el.appendChild(out);
  el.setAttribute('aria-label', label.trim());
  $$('.w', el).forEach((w) => w.setAttribute('aria-hidden', 'true'));
  el.classList.add('is-split');

  // group by line
  const inners = $$<HTMLElement>('.wi', el);
  const tops: number[] = [];
  const lines = inners.map((wi) => {
    const top = Math.round((wi.parentElement as HTMLElement).offsetTop);
    let idx = tops.findIndex((t) => Math.abs(t - top) < 6);
    if (idx === -1) { tops.push(top); idx = tops.length - 1; }
    return idx;
  });
  return { inners, lines };
}

function revealSplit(el: HTMLElement, opts: { trigger?: boolean; delay?: number } = {}) {
  const { inners, lines } = splitWords(el);
  gsap.set(inners, { yPercent: 115 });
  let played = false;
  const play = () => {
    played = true;
    return gsap.to(inners, {
      yPercent: 0, duration: 1.25, ease: 'expo.out', delay: opts.delay ?? 0,
      stagger: (i) => lines[i] * 0.12 + (i % 3) * 0.02,
    });
  };
  if (opts.trigger === false) return play;
  // onLeave covers the case where the user jumps past the element (anchor links, fast scroll)
  const once = () => { if (!played) play(); };
  ScrollTrigger.create({ trigger: el, start: 'top 88%', onEnter: once, onLeave: once });
  return play;
}

/* ------------------------------------------------------------------ */
/* Intro loader + hero                                                 */
/* ------------------------------------------------------------------ */
const loader = $('#loader');
let heroPlay: (() => gsap.core.Tween) | null = null;

function intro() {
  const heroTitle = $('[data-hero-title]');
  const fades = $$('[data-hero-fade]');

  if (reduceMotion) {
    loader?.remove();
    return;
  }
  if (heroTitle) heroPlay = revealSplit(heroTitle, { trigger: false, delay: 0.05 });
  gsap.set(fades, { opacity: 0, y: 24 });

  const bar = $('#loader-bar');
  const tl = gsap.timeline();
  tl.to(bar, { scaleX: 1, duration: 0.85, ease: 'power2.inOut' })
    .to(loader, { yPercent: -100, duration: 0.7, ease: 'expo.inOut' })
    .add(() => { heroPlay?.(); }, '-=0.35')
    .to(fades, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12 }, '-=0.6')
    .add(() => loader?.remove());
}

/* ------------------------------------------------------------------ */
/* Scroll animations                                                   */
/* ------------------------------------------------------------------ */
function scrollAnimations() {
  if (reduceMotion) return;

  // Section headlines
  $$('[data-split]').forEach((el) => { if (!el.hasAttribute('data-hero-title')) revealSplit(el); });

  // Hero parallax
  gsap.to('[data-hero-media]', {
    yPercent: 16, ease: 'none',
    scrollTrigger: { trigger: '#inicio', start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.to('[data-hero-content]', {
    opacity: 0.1, y: -60, ease: 'none',
    scrollTrigger: { trigger: '#inicio', start: '55% top', end: 'bottom top', scrub: true },
  });
  // Venue parallax
  gsap.fromTo('[data-venue-media]', { yPercent: -5 }, {
    yPercent: 5, ease: 'none',
    scrollTrigger: { trigger: '#lugar', start: 'top bottom', end: 'bottom top', scrub: true },
  });

  // Manifesto: words light up with scroll
  const manifesto = $('[data-manifesto]');
  if (manifesto) {
    const words = (manifesto.textContent ?? '').trim().split(/\s+/);
    manifesto.textContent = '';
    const spans = words.map((w, i) => {
      const s = document.createElement('span');
      s.textContent = w;
      manifesto.appendChild(s);
      if (i < words.length - 1) manifesto.appendChild(document.createTextNode(' '));
      return s;
    });
    gsap.set(spans, { opacity: 0.16 });
    gsap.to(spans, {
      opacity: 1, ease: 'none', stagger: 0.12,
      scrollTrigger: { trigger: manifesto, start: 'top 78%', end: 'bottom 52%', scrub: 0.6 },
    });
  }

  // Image clip-path reveals (experiences panels are handled with the horizontal scroll)
  $$('.reveal-img').forEach((el) => {
    if (el.closest('.exp') && matchMedia('(min-width: 1024px)').matches) return;
    ScrollTrigger.create({ trigger: el, start: 'top 90%', onEnter: () => revealImage(el), onLeave: () => revealImage(el) });
  });

  // Packages cards
  gsap.from('[data-reveal]', {
    y: 60, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.15,
    scrollTrigger: { trigger: '#paquetes [data-reveal]', start: 'top 88%', once: true },
  });

  // Process: line draws between steps + steps fade in
  const proc = $('[data-process]');
  if (proc) {
    $$('[data-line]', proc).forEach((line) => {
      const horizontal = line.dataset.line === 'x';
      gsap.fromTo(line, horizontal ? { scaleX: 0 } : { scaleY: 0 }, {
        ...(horizontal ? { scaleX: 1 } : { scaleY: 1 }), ease: 'none',
        scrollTrigger: { trigger: proc, start: 'top 68%', end: 'bottom 72%', scrub: true },
      });
    });
    $$('[data-step]', proc).forEach((step, i) => {
      gsap.from(step, {
        y: 50, opacity: 0, duration: 1.1, ease: 'expo.out',
        scrollTrigger: { trigger: step, start: 'top 88%', once: true },
        delay: matchMedia('(min-width: 1024px)').matches ? i * 0.12 : 0,
      });
    });
  }
}

function revealImage(el: Element) {
  if (el.classList.contains('is-in')) return;
  const img = $('img', el);
  gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, {
    clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.out',
    onComplete: () => { gsap.set(el, { clearProps: 'clipPath' }); },
  });
  el.classList.add('is-in');
  if (img) gsap.fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.9, ease: 'expo.out', onComplete: () => { gsap.set(img, { clearProps: 'transform' }); } });
}

/* Pinned horizontal scroll for experiences (desktop only) */
function horizontalExperiences() {
  const pin = $('.exp-pin');
  const track = $('.exp-track');
  if (!pin || !track) return;

  if (reduceMotion) {
    pin.classList.add('exp-native');
    $$('.exp .reveal-img').forEach((el) => el.classList.add('is-in'));
    return;
  }

  const mm = gsap.matchMedia();
  mm.add('(min-width: 1024px)', () => {
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const tween = gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: {
        trigger: pin, start: 'top top', end: () => `+=${distance()}`,
        pin: true, scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true,
      },
    });
    // each panel image wipes in when the horizontal track brings it into view
    $$('.exp .reveal-img').forEach((el) => {
      ScrollTrigger.create({
        trigger: el, containerAnimation: tween, start: 'left 92%', onEnter: () => revealImage(el), onLeave: () => revealImage(el),
      });
    });
    return () => { $$('.exp .reveal-img').forEach((el) => { gsap.set(el, { clearProps: 'all' }); }); };
  });
}

/* ------------------------------------------------------------------ */
/* Fireflies (canvas, pauses offscreen)                                */
/* ------------------------------------------------------------------ */
function fireflies() {
  const canvas = $<HTMLCanvasElement>('#fireflies');
  if (!canvas) return;
  if (reduceMotion) { canvas.remove(); return; }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  type Fly = { x: number; y: number; r: number; vx: number; vy: number; phase: number; speed: number };
  let w = 0, h = 0, flies: Fly[] = [], running = false, raf = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = rect.width; h = rect.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = w < 640 ? 18 : 38;
    flies = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: 1.2 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.25, vy: -0.05 - Math.random() * 0.25,
      phase: Math.random() * Math.PI * 2, speed: 0.4 + Math.random() * 0.9,
    }));
  };

  const frame = (t: number) => {
    ctx.clearRect(0, 0, w, h);
    for (const f of flies) {
      f.x += f.vx + Math.sin(t / 1800 + f.phase) * 0.15;
      f.y += f.vy;
      if (f.y < -20) { f.y = h + 20; f.x = Math.random() * w; }
      if (f.x < -20) f.x = w + 20; else if (f.x > w + 20) f.x = -20;
      const a = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t / 1000 * f.speed + f.phase));
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 7);
      g.addColorStop(0, `rgba(240, 207, 138, ${a})`);
      g.addColorStop(0.3, `rgba(216, 180, 106, ${a * 0.35})`);
      g.addColorStop(1, 'rgba(216, 180, 106, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255, 243, 207, ${a})`;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    if (running) raf = requestAnimationFrame(frame);
  };

  resize();
  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(resize, 200); });
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !running) { running = true; raf = requestAnimationFrame(frame); }
    else if (!entry.isIntersecting) { running = false; cancelAnimationFrame(raf); }
  }, { rootMargin: '80px' }).observe(canvas);
}

/* ------------------------------------------------------------------ */
/* Cursor + magnetic buttons (desktop only)                            */
/* ------------------------------------------------------------------ */
function pointerEffects() {
  if (!finePointer || reduceMotion) return;
  const cursor = $('#cursor');
  if (cursor) {
    document.documentElement.classList.add('has-cursor');
    const x = gsap.quickTo(cursor, 'x', { duration: 0.25, ease: 'power3' });
    const y = gsap.quickTo(cursor, 'y', { duration: 0.25, ease: 'power3' });
    window.addEventListener('mousemove', (e) => { cursor.classList.add('is-active'); x(e.clientX); y(e.clientY); }, { passive: true });
    document.addEventListener('mouseleave', () => cursor.classList.remove('is-active'));
    document.addEventListener('mouseover', (e) => {
      const hit = (e.target as Element).closest('a, button, [data-lightbox], label');
      cursor.classList.toggle('is-hover', !!hit);
    });
  }
  $$('[data-magnetic]').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const my = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      mx((e.clientX - (r.left + r.width / 2)) * 0.28);
      my((e.clientY - (r.top + r.height / 2)) * 0.4);
    });
    el.addEventListener('mouseleave', () => { mx(0); my(0); });
  });
}

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */
const nav = $('#nav');
const menu = $('#menu');
const menuBtn = $<HTMLButtonElement>('#menu-btn');

function setMenu(open: boolean) {
  if (!menu || !menuBtn) return;
  menu.classList.toggle('is-open', open);
  if (open) menu.removeAttribute('inert'); else menu.setAttribute('inert', '');
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  const [b1, b2] = [$('[data-bar="1"]', menuBtn), $('[data-bar="2"]', menuBtn)];
  if (b1 && b2) {
    b1.style.transform = open ? 'translateY(5.5px) rotate(45deg)' : '';
    b2.style.transform = open ? 'translateY(-5.5px) rotate(-45deg)' : '';
  }
  nav?.classList.toggle('is-open', open);
  lockScroll(open);
  if (open) window.setTimeout(() => $<HTMLElement>('.menu-link', menu)?.focus(), 400);
}
function closeMenu() { if (menu?.classList.contains('is-open')) { setMenu(false); menuBtn?.focus(); } }
menuBtn?.addEventListener('click', () => setMenu(!menu?.classList.contains('is-open')));
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

let lastY = 0;
const onScroll = () => {
  const y = window.scrollY;
  nav?.classList.toggle('is-solid', y > 40);
  const menuOpen = menu?.classList.contains('is-open');
  nav?.classList.toggle('is-hidden', !menuOpen && y > 500 && y > lastY + 4);
  if (y < lastY - 4) nav?.classList.remove('is-hidden');
  lastY = y;
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ------------------------------------------------------------------ */
/* Lightbox                                                            */
/* ------------------------------------------------------------------ */
function lightbox() {
  const box = $('#lightbox');
  const img = $<HTMLImageElement>('#lb-img');
  const cap = $('#lb-cap');
  const closeBtn = $<HTMLButtonElement>('#lb-close');
  const prevBtn = $<HTMLButtonElement>('#lb-prev');
  const nextBtn = $<HTMLButtonElement>('#lb-next');
  const items = $$<HTMLButtonElement>('[data-lightbox]');
  if (!box || !img || !cap || !closeBtn || !prevBtn || !nextBtn || !items.length) return;

  let index = 0;
  let opener: HTMLElement | null = null;
  const show = (i: number) => {
    index = (i + items.length) % items.length;
    const it = items[index];
    img.style.opacity = '0';
    const src = it.dataset.full ?? '';
    const loaded = new Image();
    loaded.onload = loaded.onerror = () => { img.src = src; img.alt = it.dataset.alt ?? ''; cap.textContent = `${index + 1} / ${items.length} · ${it.dataset.alt ?? ''}`; img.style.opacity = '1'; };
    loaded.src = src;
    [items[(index + 1) % items.length], items[(index - 1 + items.length) % items.length]].forEach((n) => { new Image().src = n.dataset.full ?? ''; });
  };
  const open = (i: number) => {
    opener = document.activeElement as HTMLElement;
    box.removeAttribute('inert'); box.setAttribute('aria-hidden', 'false');
    box.classList.add('is-open'); lockScroll(true); show(i); closeBtn.focus({ preventScroll: true });
  };
  const close = () => {
    box.classList.remove('is-open'); box.setAttribute('aria-hidden', 'true'); box.setAttribute('inert', '');
    lockScroll(false); opener?.focus({ preventScroll: true });
  };

  items.forEach((it, i) => it.addEventListener('click', () => open(i)));
  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', () => show(index - 1));
  nextBtn.addEventListener('click', () => show(index + 1));
  box.addEventListener('click', (e) => { if (e.target === box) close(); });

  window.addEventListener('keydown', (e) => {
    if (!box.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') show(index + 1);
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'Tab') {
      const f = [closeBtn, prevBtn, nextBtn];
      const i = f.indexOf(document.activeElement as HTMLButtonElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });

  let sx = 0, sy = 0;
  box.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - sx; const dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close();
  }, { passive: true });
}

/* ------------------------------------------------------------------ */
/* FAQ accordion                                                       */
/* ------------------------------------------------------------------ */
function accordion() {
  const items = $$('#faq .acc-item');
  items.forEach((item) => {
    const btn = $<HTMLButtonElement>('button', item)!;
    btn.addEventListener('click', () => {
      const willOpen = item.dataset.open !== 'true';
      items.forEach((o) => { o.dataset.open = 'false'; $('button', o)?.setAttribute('aria-expanded', 'false'); });
      item.dataset.open = String(willOpen);
      btn.setAttribute('aria-expanded', String(willOpen));
      window.setTimeout(() => ScrollTrigger.refresh(), 700);
    });
  });
}

/* ------------------------------------------------------------------ */
/* Contact form -> wa.me link (no backend)                             */
/* ------------------------------------------------------------------ */
function contactForm() {
  const form = $<HTMLFormElement>('#contact-form');
  const err = $('#form-error');
  if (!form || !err) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const val = (k: string) => String(data.get(k) ?? '').trim();
    const nombres = val('nombres'), tipo = val('tipo');
    if (!nombres || !tipo) {
      err.textContent = 'Cuéntennos sus nombres y qué desean celebrar para poder responderles.';
      (!nombres ? $<HTMLElement>('#f-nombres') : $<HTMLElement>('#f-tipo'))?.focus();
      return;
    }
    err.textContent = '';
    const fecha = val('fecha');
    const fechaTxt = fecha
      ? new Date(`${fecha}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })
      : 'Aún por definir';
    const lines = [
      `Hola, ${SITE.ownerFirstName}. Somos ${nombres} y nos gustaría información sobre ${SITE.name}.`,
      '',
      `• Celebración: ${tipo}`,
      `• Fecha tentativa: ${fechaTxt}`,
      `• Invitados: ${val('invitados') || 'Solo nosotros dos'}`,
    ];
    if (val('mensaje')) lines.push(`• Mensaje: ${val('mensaje')}`);
    window.open(waLink(lines.join('\n')), '_blank', 'noopener');
  });
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */
lightbox();
accordion();
contactForm();
pointerEffects();

const boot = () => {
  horizontalExperiences();
  scrollAnimations();
  fireflies();
  intro();
  ScrollTrigger.refresh();
};
(document.fonts?.ready ?? Promise.resolve()).then(boot);
window.addEventListener('load', () => ScrollTrigger.refresh());
