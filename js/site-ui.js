/*
 * Small, dependency-free replacements for the Webflow runtime features used on
 * this site: mobile navigation, the Indicators dropdown, and the newsletter /
 * checkout popups.
 */
(() => {
  /* ---------------------------------------------------------------- nav ---- */
  const nav = document.querySelector('.w-nav');
  const navButton = nav && nav.querySelector('.w-nav-button');
  const navMenu = nav && nav.querySelector('.w-nav-menu');
  const mobileNav = window.matchMedia('(max-width: 991px)');

  function setNavOpen(open) {
    if (!nav || !navButton || !navMenu) return;
    nav.classList.toggle('is-nav-open', open);
    navButton.classList.toggle('w--open', open);
    navButton.setAttribute('aria-expanded', String(open));
    navButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    navMenu.classList.toggle('is-open', open);
    document.body.classList.toggle('cp-nav-open', open);
    if (open && mobileNav.matches) {
      const firstLink = navMenu.querySelector('a, [role="button"]');
      if (firstLink) firstLink.focus({ preventScroll: true });
    }
  }

  function toggleNav() {
    setNavOpen(!nav.classList.contains('is-nav-open'));
  }

  if (navButton) {
    navButton.addEventListener('click', event => {
      event.preventDefault();
      toggleNav();
    });
    navButton.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleNav();
      }
    });
  }

  if (navMenu) {
    navMenu.addEventListener('click', event => {
      if (event.target.closest('a') && mobileNav.matches) setNavOpen(false);
    });
  }

  const closeNavOnDesktop = event => {
    if (!event.matches) setNavOpen(false);
  };
  if (typeof mobileNav.addEventListener === 'function') {
    mobileNav.addEventListener('change', closeNavOnDesktop);
  }

  document.addEventListener('click', event => {
    if (!nav || !nav.classList.contains('is-nav-open')) return;
    if (!nav.contains(event.target)) setNavOpen(false);
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !nav || !nav.classList.contains('is-nav-open')) return;
    setNavOpen(false);
    if (navButton) navButton.focus();
  });

  /* ----------------------------------------------------------- dropdown ---- */
  const hoverCapable = window.matchMedia('(hover: hover) and (pointer: fine)');

  document.querySelectorAll('.w-dropdown').forEach(dropdown => {
    const toggle = dropdown.querySelector('.w-dropdown-toggle');
    const list = dropdown.querySelector('.w-dropdown-list');
    if (!toggle || !list) return;

    const setOpen = open => {
      toggle.classList.toggle('w--open', open);
      list.classList.toggle('w--open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };

    let closeTimer = null;

    toggle.addEventListener('click', event => {
      event.preventDefault();
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    toggle.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
        event.preventDefault();
        setOpen(true);
        const firstLink = list.querySelector('a');
        if (firstLink) firstLink.focus();
      } else if (event.key === 'Escape') {
        setOpen(false);
        toggle.focus();
      }
    });

    dropdown.addEventListener('pointerenter', () => {
      if (!hoverCapable.matches || mobileNav.matches) return;
      window.clearTimeout(closeTimer);
      setOpen(true);
    });
    dropdown.addEventListener('pointerleave', () => {
      if (!hoverCapable.matches || mobileNav.matches) return;
      closeTimer = window.setTimeout(() => setOpen(false), 120);
    });

    list.addEventListener('click', event => {
      if (event.target.closest('a')) setOpen(false);
    });
  });

  document.addEventListener('click', event => {
    document.querySelectorAll('.w-dropdown .w-dropdown-toggle.w--open').forEach(toggle => {
      const dropdown = toggle.closest('.w-dropdown');
      if (dropdown && !dropdown.contains(event.target)) {
        toggle.classList.remove('w--open');
        toggle.setAttribute('aria-expanded', 'false');
        const list = dropdown.querySelector('.w-dropdown-list');
        if (list) list.classList.remove('w--open');
      }
    });
  });

  /* ------------------------------------------------------------- popups ---- */
  const focusableSelector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  let activePopup = null;
  let lastFocused = null;

  function focusable(popup) {
    return Array.from(popup.querySelectorAll(focusableSelector)).filter(element => {
      return element.offsetWidth > 0 || element.offsetHeight > 0 || element === document.activeElement;
    });
  }

  function openPopup(popup) {
    if (!popup || activePopup) return;
    lastFocused = document.activeElement;
    activePopup = popup;
    popup.setAttribute('aria-hidden', 'false');
    popup.style.display = 'flex';
    popup.style.opacity = '1';
    document.body.classList.add('cp-popup-open');
    const target = popup.querySelector('[data-cp-popup-close], [data-close-newsletter], .close-btn') || focusable(popup)[0];
    if (target) target.focus({ preventScroll: true });
  }

  function closePopup(popup) {
    if (!popup) return;
    popup.style.opacity = '0';
    popup.setAttribute('aria-hidden', 'true');
    window.setTimeout(() => {
      popup.style.display = 'none';
      popup.style.opacity = '';
    }, 180);
    if (activePopup === popup) {
      activePopup = null;
      document.body.classList.remove('cp-popup-open');
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus({ preventScroll: true });
      }
      lastFocused = null;
    }
  }

  document.querySelectorAll('._w-popup-newsletter, ._w-popup-chargebee').forEach(popup => {
    popup.setAttribute('aria-hidden', 'true');
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-modal', 'true');
    popup.addEventListener('click', event => {
      if (event.target.closest('[data-cp-popup-close], [data-close-newsletter], .dim-blur')) {
        closePopup(popup);
      }
    });
  });

  document.querySelectorAll('[data-cp-popup]').forEach(trigger => {
    trigger.addEventListener('click', event => {
      event.preventDefault();
      const name = trigger.getAttribute('data-cp-popup');
      openPopup(document.querySelector('._w-popup-' + name));
    });
  });

  document.addEventListener('keydown', event => {
    if (!activePopup) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closePopup(activePopup);
      return;
    }
    if (event.key !== 'Tab') return;
    const items = focusable(activePopup);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  /* ------------------------------------------------------- query strings ---- */
  // Carry the current UTM/query string over to outbound links.
  window.addEventListener('DOMContentLoaded', () => {
    const currentQuery = window.location.search;
    if (!currentQuery) return;
    document.querySelectorAll('a[href]').forEach(link => {
      try {
        const linkUrl = new URL(link.href, window.location.origin);
        if (linkUrl.hostname === window.location.hostname) return;
        const params = new URLSearchParams(linkUrl.search);
        new URLSearchParams(currentQuery).forEach((value, key) => params.append(key, value));
        linkUrl.search = params.toString();
        link.href = linkUrl.toString();
      } catch (error) {
        // Ignore malformed href values.
      }
    });
  });
})();
