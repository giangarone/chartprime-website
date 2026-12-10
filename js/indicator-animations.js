(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const targetOrigin = window.origin === 'null' ? '*' : window.origin;
  const loadTimeout = 8000;
  const holdDuration = 5000;
  const wipeDuration = 400;

  document.querySelectorAll('[data-indicator-animations]').forEach(gallery => {
    const clips = gallery.dataset.indicatorAnimations.split(' ');
    let index = 0;
    let frame;
    let cover;
    let loadTimer;
    let holdTimer;
    let readyToPlay = false;
    let finishedHolding = false;
    let failed = false;
    let visible = !('IntersectionObserver' in window);
    let nearViewport = visible;

    function showFallback() {
      clearTimeout(loadTimer);
      clearTimeout(holdTimer);
      frame?.remove();
      frame = undefined;
      cover?.remove();
      cover = undefined;
      index = 0;
      readyToPlay = false;
      finishedHolding = false;
      gallery.classList.remove('uses-animated-chart');
    }

    function loadClip() {
      const next = document.createElement('iframe');
      next.className = 'product-showcase__animation';
      next.title = gallery.dataset.indicatorName + ' chart animation';
      next.tabIndex = -1;
      next.src = 'indicator-animations/' + clips[index] + '?playback=manual';
      frame?.remove();
      frame = next;
      loadTimer = setTimeout(() => {
        failed = true;
        showFallback();
      }, loadTimeout);
      gallery.append(frame);
    }

    async function advance() {
      finishedHolding = false;
      const current = frame;
      cover = document.createElement('div');
      cover.className = 'product-showcase__wipe';
      cover.setAttribute('aria-hidden', 'true');
      gallery.append(cover);
      const wipe = cover.animate({ transform: ['scaleX(0)', 'scaleX(1)'] }, {
        duration: wipeDuration,
        easing: 'ease-in-out',
        fill: 'forwards'
      });
      await wipe.finished;

      if (frame !== current) return;
      index = (index + 1) % clips.length;
      loadClip();
    }

    function syncPlayback() {
      if (document.hidden || motion.matches || failed) return;
      if (!frame && (nearViewport || visible)) loadClip();
      if (!visible) return;

      if (readyToPlay) {
        readyToPlay = false;
        frame.contentWindow.postMessage('indicator-animation-start', targetOrigin);
      } else if (finishedHolding) {
        advance();
      }
    }

    window.addEventListener('message', event => {
      if (!frame || event.source !== frame.contentWindow || event.origin !== window.origin) return;

      if (event.data === 'indicator-animation-ready') {
        clearTimeout(loadTimer);
        frame.classList.add('is-ready');

        // Give the opening frame a chance to paint before starting the candles.
        const current = frame;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (frame !== current) return;
          cover?.remove();
          cover = undefined;
          readyToPlay = true;
          syncPlayback();
        }));
      } else if (event.data === 'indicator-animation-ended') {
        holdTimer = setTimeout(() => {
          finishedHolding = true;
          syncPlayback();
        }, holdDuration);
      }
    });

    gallery.classList.toggle('uses-animated-chart', !motion.matches);

    if ('IntersectionObserver' in window) {
      const preloadObserver = new IntersectionObserver(([entry]) => {
        nearViewport = entry.isIntersecting;
        syncPlayback();
      }, { rootMargin: '400px 0px' });
      preloadObserver.observe(gallery);

      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= 0.25;
        syncPlayback();
      }, { threshold: 0.25 });
      observer.observe(gallery);
    } else {
      syncPlayback();
    }

    document.addEventListener('visibilitychange', syncPlayback);
    motion.addEventListener('change', () => {
      if (motion.matches) {
        failed = false;
        showFallback();
      } else {
        gallery.classList.add('uses-animated-chart');
        syncPlayback();
      }
    });
  });
})();
