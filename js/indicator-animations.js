(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const holdDuration = 5000;
  const fadeDuration = 300;

  document.querySelectorAll('[data-indicator-animations]').forEach(gallery => {
    const clips = gallery.dataset.indicatorAnimations.split(' ');
    let index = 0;
    let frame;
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
      const fade = current.animate({ opacity: [1, 0] }, {
        duration: fadeDuration,
        easing: 'ease',
        fill: 'forwards'
      });
      await fade.finished;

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
        index = 0;
        finishedHolding = false;
        gallery.classList.remove('is-playing');
      } else {
        syncPlayback();
      }
    });
  });
})();
