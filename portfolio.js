(function () {
  'use strict';

  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Colour scheme: light drafting paper by default, dark on request ---------- */
  const schemeBtn = document.getElementById('scheme-toggle');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  function readStoredScheme() {
    try { return localStorage.getItem('scheme'); } catch { return null; }
  }

  function storeScheme(value) {
    try { localStorage.setItem('scheme', value); } catch { /* storage unavailable */ }
  }

  function applyScheme(isDark) {
    root.classList.toggle('dark', isDark);
    if (themeColorMeta) themeColorMeta.setAttribute('content', isDark ? '#0F1416' : '#F2F4F0');
    if (schemeBtn) {
      schemeBtn.textContent = isDark ? 'Light mode' : 'Dark mode';
      schemeBtn.setAttribute('aria-label', isDark ? 'Switch to light colour scheme' : 'Switch to dark colour scheme');
    }
  }

  applyScheme(readStoredScheme() === 'dark');

  if (schemeBtn) {
    schemeBtn.addEventListener('click', () => {
      const isDark = !root.classList.contains('dark');
      applyScheme(isDark);
      storeScheme(isDark ? 'dark' : 'light');
    });
  }

  /* ---------- Mobile navigation ---------- */
  const menuToggle = document.getElementById('menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');

  if (menuToggle && mobileMenu) {
    function setMenu(isOpen) {
      mobileMenu.hidden = !isOpen;
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
      menuToggle.textContent = isOpen ? 'Close' : 'Menu';
    }

    menuToggle.addEventListener('click', () => setMenu(mobileMenu.hidden));

    mobileMenu.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', () => setMenu(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !mobileMenu.hidden) {
        setMenu(false);
        menuToggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 980 && !mobileMenu.hidden) setMenu(false);
    }, { passive: true });
  }

  /* ---------- Focus loop: reveal once when scrolled into view ---------- */
  const focusBoards = document.querySelectorAll('.focus-board');
  if (focusBoards.length) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      focusBoards.forEach((board) => board.classList.add('is-visible'));
    } else {
      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.28 });
      focusBoards.forEach((board) => revealObserver.observe(board));
    }
  }

  /* ---------- Current section in navigation ---------- */
  const sections = Array.from(document.querySelectorAll('main section[id]'));
  const navLinks = Array.from(document.querySelectorAll('.nav-link[href^="#"]'));

  if (sections.length && navLinks.length) {
    let ticking = false;

    function updateActiveNav() {
      let current = sections[0].id;
      const marker = window.scrollY + 148;

      for (const section of sections) {
        if (section.offsetTop <= marker) current = section.id;
      }

      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atBottom) current = sections[sections.length - 1].id;

      navLinks.forEach((link) => {
        const isCurrent = link.getAttribute('href') === '#' + current;
        if (isCurrent) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }

    function requestNavUpdate() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        updateActiveNav();
        ticking = false;
      });
    }

    window.addEventListener('scroll', requestNavUpdate, { passive: true });
    window.addEventListener('resize', requestNavUpdate, { passive: true });
    updateActiveNav();
  }
})();
