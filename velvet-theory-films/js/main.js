/* Velvet Theory Films: interactions.
   Everything moves on transform and opacity; expo-out only. */

(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------
     Header: glass state on scroll + current section marker
     ------------------------------------------------------------------ */
  const header = $('.site-header');

  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const navLinks = $$('.site-nav a');
  const sectionsForNav = navLinks
    .map((link) => $(link.getAttribute('href')))
    .filter(Boolean);

  if (sectionsForNav.length && 'IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => {
            link.classList.toggle(
              'is-current',
              link.getAttribute('href') === `#${entry.target.id}`
            );
          });
        });
      },
      { rootMargin: '-40% 0px -55% 0px', threshold: 0 }
    );
    sectionsForNav.forEach((section) => sectionObserver.observe(section));
  }

  /* ------------------------------------------------------------------
     Mobile menu
     ------------------------------------------------------------------ */
  const menuToggle = $('.menu-toggle');
  const mobileMenu = $('#mobile-menu');

  const setMenu = (open) => {
    menuToggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
    if (open) {
      mobileMenu.hidden = false;
      requestAnimationFrame(() => mobileMenu.classList.add('is-open'));
      const firstLink = $('a', mobileMenu);
      if (firstLink) firstLink.focus({ preventScroll: true });
    } else {
      mobileMenu.classList.remove('is-open');
      window.setTimeout(() => {
        if (!mobileMenu.classList.contains('is-open')) mobileMenu.hidden = true;
      }, 420);
    }
  };

  menuToggle.addEventListener('click', () => {
    setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
  });

  $$('a', mobileMenu).forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
  });

  /* ------------------------------------------------------------------
     Origin marquee: duplicate the track once for a seamless loop
     ------------------------------------------------------------------ */
  const marqueeTrack = $('.origin-track');
  if (marqueeTrack) {
    const items = Array.from(marqueeTrack.children);
    items.forEach((item) => {
      const clone = item.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      marqueeTrack.appendChild(clone);
    });
  }

  /* ------------------------------------------------------------------
     Generic horizontal rail helper (gallery + films)
     ------------------------------------------------------------------ */
  const makeRail = (rail, prevBtn, nextBtn) => {
    if (!rail) return null;

    const step = () => {
      const first = rail.firstElementChild;
      if (!first) return rail.clientWidth * 0.8;
      const gap = parseFloat(getComputedStyle(rail).columnGap) || 24;
      return first.getBoundingClientRect().width + gap;
    };

    const sync = () => {
      const max = rail.scrollWidth - rail.clientWidth - 2;
      if (prevBtn) prevBtn.disabled = rail.scrollLeft <= 2;
      if (nextBtn) nextBtn.disabled = rail.scrollLeft >= max;
    };

    prevBtn?.addEventListener('click', () => {
      rail.scrollBy({ left: -step(), behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
    nextBtn?.addEventListener('click', () => {
      rail.scrollBy({ left: step(), behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });

    rail.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();

    /* Drag to scroll (pointer devices only, keeps clicks working) */
    let dragging = false;
    let startX = 0;
    let startLeft = 0;
    let moved = false;

    rail.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      dragging = true;
      moved = false;
      startX = event.clientX;
      startLeft = rail.scrollLeft;
      rail.classList.add('is-dragging');
    });

    rail.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      const delta = event.clientX - startX;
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

    rail.addEventListener(
      'click',
      (event) => {
        if (moved) {
          event.preventDefault();
          event.stopPropagation();
          moved = false;
        }
      },
      true
    );

    /* Keyboard support when the rail itself is focused */
    rail.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      rail.scrollBy({
        left: event.key === 'ArrowLeft' ? -step() : step(),
        behavior: reducedMotion.matches ? 'auto' : 'smooth',
      });
    });

    return { sync };
  };

  makeRail($('[data-gallery-rail]'), $('[data-gallery-prev]'), $('[data-gallery-next]'));
  makeRail($('[data-films-rail]'), $('[data-films-prev]'), $('[data-films-next]'));

  /* ------------------------------------------------------------------
     Love notes carousel
     ------------------------------------------------------------------ */
  const quotesRoot = $('[data-quotes]');
  if (quotesRoot) {
    const quotes = $$('[data-quote]', quotesRoot);
    const dots = $$('[data-quote-dot]');
    const prevBtn = $('[data-quote-prev]');
    const nextBtn = $('[data-quote-next]');
    const loveSection = $('#love-notes');
    let index = 0;
    let timer = null;

    const show = (next) => {
      index = (next + quotes.length) % quotes.length;
      quotes.forEach((quote, i) => {
        const active = i === index;
        quote.hidden = !active;
        quote.classList.toggle('is-active', active);
      });
      dots.forEach((dot, i) => {
        const active = i === index;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', String(active));
      });
    };

    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = null;
    };
    const start = () => {
      stop();
      if (reducedMotion.matches) return;
      timer = window.setInterval(() => show(index + 1), 7000);
    };

    prevBtn?.addEventListener('click', () => { show(index - 1); start(); });
    nextBtn?.addEventListener('click', () => { show(index + 1); start(); });
    dots.forEach((dot) =>
      dot.addEventListener('click', () => {
        show(Number(dot.dataset.quoteDot));
        start();
      })
    );

    loveSection?.addEventListener('mouseenter', stop);
    loveSection?.addEventListener('mouseleave', start);
    loveSection?.addEventListener('focusin', stop);
    loveSection?.addEventListener('focusout', start);

    show(0);
    start();
  }

  /* ------------------------------------------------------------------
     Background videos: shared play / pause toggle + reduced motion
     ------------------------------------------------------------------ */
  const bgVideos = $$('.hero-video, .love-video, .cta-video');
  const videoToggle = $('[data-video-toggle]');
  const videoToggleLabel = $('.video-toggle-label', videoToggle || document);

  const setPaused = (paused) => {
    bgVideos.forEach((video) => {
      if (paused) {
        video.pause();
      } else {
        const play = video.play();
        if (play && typeof play.catch === 'function') play.catch(() => {});
      }
    });
    if (videoToggle) {
      videoToggle.classList.toggle('is-paused', paused);
      videoToggle.setAttribute(
        'aria-label',
        paused ? 'Play background video' : 'Pause background video'
      );
    }
    if (videoToggleLabel) videoToggleLabel.textContent = paused ? 'Play film' : 'Pause film';
  };

  videoToggle?.addEventListener('click', () => {
    const hero = $('.hero-video');
    setPaused(!(hero && hero.paused));
  });

  if (reducedMotion.matches) setPaused(true);
  reducedMotion.addEventListener?.('change', (event) => setPaused(event.matches));

  /* ------------------------------------------------------------------
     Showreel modal
     ------------------------------------------------------------------ */
  const modal = $('[data-reel-modal]');
  if (modal) {
    const reelVideo = $('.reel-video', modal);
    const reelName = $('[data-reel-name]', modal);
    let lastFocus = null;

    const openModal = (name) => {
      lastFocus = document.activeElement;
      if (reelName) reelName.textContent = name || 'Showreel';
      modal.hidden = false;
      document.body.classList.add('modal-open');
      $('.reel-close', modal)?.focus({ preventScroll: true });
      if (reelVideo) {
        reelVideo.currentTime = 0;
        const play = reelVideo.play();
        if (play && typeof play.catch === 'function') play.catch(() => {});
      }
    };

    const closeModal = () => {
      modal.hidden = true;
      document.body.classList.remove('modal-open');
      if (reelVideo) reelVideo.pause();
      if (lastFocus && typeof lastFocus.focus === 'function') {
        lastFocus.focus({ preventScroll: true });
      }
    };

    $$('[data-open-reel]').forEach((trigger) => {
      trigger.addEventListener('click', () => openModal(trigger.dataset.film));
    });
    $$('[data-reel-close]', modal).forEach((el) => {
      el.addEventListener('click', closeModal);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !modal.hidden) closeModal();
      if (event.key === 'Escape' && mobileMenu.classList.contains('is-open')) setMenu(false);

      /* Keep Tab inside the reel panel while it is open */
      if (event.key === 'Tab' && !modal.hidden) {
        const focusable = $$(
          'button, [href], video[controls], [tabindex]:not([tabindex="-1"])',
          modal
        ).filter((el) => el.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* ------------------------------------------------------------------
     Scroll reveals with a small stagger inside each section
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
          el.style.setProperty('--d', `${Math.min(i * 90, 360)}ms`);
        });
      });

      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          });
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
      );
      reveals.forEach((el) => revealObserver.observe(el));
    }
  }

  /* ------------------------------------------------------------------
     Back to top
     ------------------------------------------------------------------ */
  $('[data-to-top]')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  });
})();
