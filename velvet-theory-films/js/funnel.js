/* Velvet Theory Films: ad funnel (version OFFER).
   Form composes a WhatsApp enquiry, packages prefill it, everything else
   moves on transform and opacity only. */

(() => {
  'use strict';

  /* ================================================================
     REPLACE BEFORE LAUNCH: country code + WhatsApp number, digits only.
     Single source of truth: HTML wa.me/tel: links are rewritten from it.
     ================================================================ */
  const WA_NUMBER = '919999999999';
  const WA_TEXT_DEFAULT =
    'Hi Velvet Theory Films, I’d like to book a pre-wedding film.';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Wire every WhatsApp link from the one number */
  const waHref = (text) =>
    `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
  $$('[data-wa]').forEach((a) => { a.href = waHref(WA_TEXT_DEFAULT); });
  $$('a[href^="tel:"]').forEach((a) => { a.href = `tel:+${WA_NUMBER}`; });

  /* ------------------------------------------------------------------
     Scroll reveals
     ------------------------------------------------------------------ */
  const reveals = $$('.reveal');
  if (reveals.length) {
    if (reducedMotion.matches || !('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('is-in'));
    } else {
      const groups = new Map();
      reveals.forEach((el) => {
        const section = el.closest('section, footer') || document.body;
        if (!groups.has(section)) groups.set(section, []);
        groups.get(section).push(el);
      });
      groups.forEach((els) => {
        els.forEach((el, i) => {
          el.style.setProperty('--d', `${Math.min(i * 80, 320)}ms`);
        });
      });
      const io = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          });
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.1 }
      );
      reveals.forEach((el) => io.observe(el));
    }
  }

  /* ------------------------------------------------------------------
     Showreel: cover plate starts playback
     ------------------------------------------------------------------ */
  const reelFrame = $('.reel-frame');
  const reelVideo = $('.reel-video');
  const reelCover = $('[data-reel-play]');
  reelCover?.addEventListener('click', () => {
    reelFrame.classList.add('is-playing');
    reelVideo.controls = true;
    const play = reelVideo.play();
    if (play && typeof play.catch === 'function') play.catch(() => {});
    reelVideo.focus({ preventScroll: true });
  });

  /* ------------------------------------------------------------------
     Portfolio strip: arrows + drag
     ------------------------------------------------------------------ */
  const rail = $('[data-strip-rail]');
  if (rail) {
    const step = () => {
      const first = rail.firstElementChild;
      if (!first) return rail.clientWidth * 0.8;
      const gap = parseFloat(getComputedStyle(rail).columnGap) || 20;
      return first.getBoundingClientRect().width + gap;
    };
    const sync = () => {
      const max = rail.scrollWidth - rail.clientWidth - 2;
      const prev = $('[data-strip-prev]');
      const next = $('[data-strip-next]');
      if (prev) prev.disabled = rail.scrollLeft <= 2;
      if (next) next.disabled = rail.scrollLeft >= max;
    };
    $('[data-strip-prev]')?.addEventListener('click', () =>
      rail.scrollBy({ left: -step(), behavior: reducedMotion.matches ? 'auto' : 'smooth' })
    );
    $('[data-strip-next]')?.addEventListener('click', () =>
      rail.scrollBy({ left: step(), behavior: reducedMotion.matches ? 'auto' : 'smooth' })
    );
    rail.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();

    let dragging = false, startX = 0, startLeft = 0, moved = false;
    rail.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true; moved = false;
      startX = e.clientX; startLeft = rail.scrollLeft;
      rail.classList.add('is-dragging');
    });
    rail.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const delta = e.clientX - startX;
      if (Math.abs(delta) > 6) moved = true;
      rail.scrollLeft = startLeft - delta;
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      rail.classList.remove('is-dragging');
    };
    rail.addEventListener('pointerup', endDrag);
    rail.addEventListener('pointercancel', endDrag);
    rail.addEventListener('pointerleave', endDrag);
    rail.addEventListener('click', (e) => {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);
  }

  /* ------------------------------------------------------------------
     Package rows prefill the form
     ------------------------------------------------------------------ */
  const pkgSelect = $('#f-pkg');
  $$('.pkg-row').forEach((row) => {
    row.addEventListener('click', () => {
      if (pkgSelect && row.dataset.pkg) pkgSelect.value = row.dataset.pkg;
      const book = $('#book');
      if (book) {
        book.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      }
      window.setTimeout(() => $('#f-name')?.focus({ preventScroll: true }), 600);
    });
  });

  /* ------------------------------------------------------------------
     Enquiry form → composed WhatsApp message
     ------------------------------------------------------------------ */
  const form = $('#enquiry');
  const errorBox = $('[data-form-error]');

  form?.addEventListener('submit', (event) => {
    event.preventDefault();

    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const date = String(data.get('date') || '').trim();
    const city = String(data.get('city') || '').trim();
    const pkg = String(data.get('package') || '').trim();
    const msg = String(data.get('message') || '').trim();

    const phoneDigits = phone.replace(/\D/g, '');
    const valid = name.length >= 2 && phoneDigits.length >= 7 && date;

    if (!valid) {
      if (errorBox) errorBox.hidden = false;
      const focusTarget = !name
        ? $('#f-name')
        : phoneDigits.length < 7
          ? $('#f-phone')
          : $('#f-date');
      focusTarget?.focus({ preventScroll: true });
      return;
    }
    if (errorBox) errorBox.hidden = true;

    const lines = [
      'Hi Velvet Theory Films! New enquiry from your booking page.',
      '',
      `Name: ${name}`,
      `WhatsApp: ${phone}`,
      `Date: ${date}`,
      city ? `City: ${city}` : null,
      `Package: ${pkg}`,
      msg ? `Note: ${msg}` : null,
      '',
      'Offer code: FIRST CUT',
    ].filter(Boolean);

    window.open(waHref(lines.join('\n')), '_blank', 'noopener');
  });

  /* Clear the error as soon as the visitor fixes the fields */
  form?.addEventListener('input', () => {
    if (errorBox && !errorBox.hidden) errorBox.hidden = true;
  });
})();
