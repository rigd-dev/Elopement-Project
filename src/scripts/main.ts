import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE, waLink } from '../config/site';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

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
    yPercent: 12, ease: 'none',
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
    gsap.set(spans, { opacity: 0.16, willChange: 'opacity' }); // own tiny layer: opacity changes never repaint text
    gsap.to(spans, {
      opacity: 1, ease: 'none', stagger: 0.12,
      scrollTrigger: { trigger: manifesto, start: 'top 78%', end: 'bottom 52%', scrub: true },
    });
  }

  // Image reveals (experiences panels on desktop are handled with the horizontal scroll)
  $$('.reveal-img').forEach((el) => {
    prepReveal(el);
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

/** Adds the curtain (once) and pre-scales the photo. Everything animated here is transform-only. */
function prepReveal(el: Element) {
  if (el.classList.contains('is-in') || $('.reveal-cover', el)) return;
  const cover = document.createElement('span');
  cover.className = 'reveal-cover';
  cover.setAttribute('aria-hidden', 'true');
  el.appendChild(cover);
  const img = $('img', el);
  if (img) gsap.set(img, { scale: 1.2 });
}

function revealImage(el: Element) {
  if (el.classList.contains('is-in')) return;
  el.classList.add('is-in');
  const cover = $('.reveal-cover', el);
  const img = $('img', el);
  if (cover) gsap.to(cover, { scaleY: 0, duration: 1.4, ease: 'expo.out', onComplete: () => { cover.hidden = true; cover.style.display = 'none'; } });
  if (img) gsap.to(img, { scale: 1, duration: 1.9, ease: 'expo.out', onComplete: () => { gsap.set(img, { clearProps: 'transform,willChange' }); } });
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
        pin: true, scrub: true, anticipatePin: 1, invalidateOnRefresh: true,
      },
    });
    // each panel image wipes in when the horizontal track brings it into view
    $$('.exp .reveal-img').forEach((el) => {
      prepReveal(el);
      ScrollTrigger.create({
        trigger: el, containerAnimation: tween, start: 'left 92%', onEnter: () => revealImage(el), onLeave: () => revealImage(el),
      });
    });
  });
}

/* ------------------------------------------------------------------ */
/* Fireflies — plain elements animated with CSS transform/opacity only */
/* (compositor-only: no canvas, no per-frame JavaScript or repaints)   */
/* ------------------------------------------------------------------ */
function fireflies() {
  const host = $('#fireflies');
  if (!host) return;
  if (reduceMotion) { host.hidden = true; return; }

  const count = window.innerWidth < 640 ? 12 : 26;
  const rnd = (min: number, max: number) => min + Math.random() * (max - min);
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const f = document.createElement('i');
    f.className = 'ff';
    f.style.cssText =
      `--x:${rnd(0, 100).toFixed(1)}%;--y:${rnd(8, 100).toFixed(1)}%;--s:${rnd(16, 44).toFixed(0)}px;` +
      `--dx:${rnd(-70, 70).toFixed(0)}px;--dy:${rnd(-190, -50).toFixed(0)}px;` +
      `--d:${rnd(9, 18).toFixed(1)}s;--g:${rnd(2.6, 5.5).toFixed(1)}s;--delay:${(-rnd(0, 12)).toFixed(1)}s`;
    frag.appendChild(f);
  }
  host.appendChild(frag);

  // Pause the animations while the section is offscreen.
  new IntersectionObserver(([entry]) => {
    host.classList.toggle('is-paused', !entry.isIntersecting);
  }, { rootMargin: '80px' }).observe(host);
}

/* ------------------------------------------------------------------ */
/* Cursor + magnetic buttons (desktop only)                            */
/* ------------------------------------------------------------------ */
function pointerEffects() {
  if (!finePointer || reduceMotion) return;
  const dot = $('#cursor');
  const ring = $('#cursor-ring');
  if (dot && ring) {
    document.documentElement.classList.add('has-cursor');
    let mx = 0, my = 0, rx = 0, ry = 0, raf = 0, shown = false;
    // The ring eases toward the pointer; the loop sleeps as soon as it arrives.
    const loop = () => {
      rx += (mx - rx) * 0.22; ry += (my - ry) * 0.22;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = Math.abs(mx - rx) > 0.15 || Math.abs(my - ry) > 0.15 ? requestAnimationFrame(loop) : 0;
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`; // no lag: feels like the real pointer
      if (!shown) { shown = true; rx = mx; ry = my; dot.classList.add('is-active'); ring.classList.add('is-active'); }
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => {
      shown = false; dot.classList.toggle('is-active', false); ring.classList.toggle('is-active', false);
    });
    document.addEventListener('pointerover', (e) => {
      ring.classList.toggle('is-hover', !!(e.target as Element).closest('a, button, [data-lightbox], label'));
    }, { passive: true });
  }

  $$('[data-magnetic]').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const my = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    let rect: DOMRect | null = null; // measured once on enter, not on every move (avoids forced layout)
    el.addEventListener('pointerenter', () => { rect = el.getBoundingClientRect(); });
    el.addEventListener('pointermove', (e) => {
      if (!rect) return;
      mx(((e as PointerEvent).clientX - (rect.left + rect.width / 2)) * 0.28);
      my(((e as PointerEvent).clientY - (rect.top + rect.height / 2)) * 0.4);
    }, { passive: true });
    el.addEventListener('pointerleave', () => { rect = null; mx(0); my(0); });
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
