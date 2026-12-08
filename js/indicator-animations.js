(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const holdDuration = 5000;
  const wipeDuration = 400;

  document.querySelectorAll('[data-indicator-animations]').forEach(gallery => {
    const clips = gallery.dataset.indicatorAnimations.split(' ');
    let index = 0;
    let frame;
    let cover;
    let holdTimer;
    let finishedHolding = false;
    let visible = !('IntersectionObserver' in window);

    function play() {
      const next = document.createElement('iframe');
      next.className = 'product-showcase__animation';
      next.title = gallery.dataset.indicatorName + ' chart animation';
      next.tabIndex = -1;
      next.src = 'indicator-animations/' + clips[index];
      frame?.remove();
      frame = next;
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
      play();
    }

    function syncPlayback() {
      if (!visible || document.hidden || motion.matches) return;
      if (!frame) play();
      else if (finishedHolding) advance();
    }

    window.addEventListener('message', event => {
      if (!frame || event.source !== frame.contentWindow || event.origin !== window.origin) return;

      if (event.data === 'indicator-animation-ready') {
        frame.classList.add('is-ready');
        gallery.classList.add('is-playing');

        const currentCover = cover;
        if (currentCover) {
          // Let the incoming iframe paint behind the cover before uncovering it.
          requestAnimationFrame(() => requestAnimationFrame(() => {
            if (cover !== currentCover) return;
            cover.remove();
            cover = undefined;
          }));
        }
      } else if (event.data === 'indicator-animation-ended') {
        holdTimer = setTimeout(() => {
          finishedHolding = true;
          syncPlayback();
        }, holdDuration);
      }
    });

    if ('IntersectionObserver' in window) {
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
        clearTimeout(holdTimer);
        frame?.remove();
        frame = undefined;
        cover?.remove();
        cover = undefined;
        index = 0;
        finishedHolding = false;
        gallery.classList.remove('is-playing');
      } else {
        syncPlayback();
      }
    });
  });
})();
