(() => {
  const starLayers = [
    { seed: 71087, areaPerStar: 1560, speed: 2.8, diameter: 0.8, brightness: 0.72 },
    { seed: 28181, areaPerStar: 4800, speed: 4.9, diameter: 1.1, brightness: 0.84 },
  ];
  const edgeMargin = 4;

  function createLayer(width, height, dpr, config) {
    let seed = config.seed;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0x100000000;
    };

    const count = Math.round(width * height / (dpr ** 2 * config.areaPerStar));
    const stars = Array.from({ length: count }, () => {
      const x = width * random();
      const y = height * random();
      const brightness = random();
      const tint = random();
      const diameter = brightness > 0.97 ? 1.5 : config.diameter;
      return {
        x,
        y,
        size: Math.max(1, Math.round(diameter * dpr)),
        opacity: config.brightness * (0.24 + 0.76 * brightness ** 2),
        color: tint < 0.09 ? '#ffe1c8' : tint < 0.27 ? '#d6e3ff' : '#eeeaff',
        phase: 2 * Math.PI * random(),
        twinkleRate: 0.8 + 1.5 * random(),
      };
    });
    return { stars, speed: config.speed * dpr };
  }

  function initHeroStars(canvas) {
    const context = canvas.getContext('2d');
    if (!context) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView = !('IntersectionObserver' in window);
    let frame;
    let previous;
    let time = 0;
    let lastDpr = 0;
    let layers = [];

    const draw = () => {
      const { width, height } = canvas;
      const margin = edgeMargin * lastDpr;
      const spanWidth = width + 2 * margin;
      const spanHeight = height + 2 * margin;
      const slope = 0.36 + 0.38 * (1 - Math.min(1, width / height));
      context.clearRect(0, 0, width, height);

      for (const layer of layers) {
        const offset = time * layer.speed;
        for (const star of layer.stars) {
          // Wrap beyond the visible edges so points can enter and leave without a jump.
          const x = (star.x + offset) % spanWidth - margin;
          const y = (star.y + offset * slope) % spanHeight - margin;
          if (x < -star.size || x >= width || y < -star.size || y >= height) continue;

          const pulse = time * star.twinkleRate;
          const shimmer = 0.7 * Math.sin(pulse + star.phase)
            + 0.3 * Math.sin(pulse * 1.73 + star.phase * 2.37);
          context.globalAlpha = star.opacity * (1 + (0.10 + 0.10 * y / height) * shimmer);
          context.fillStyle = star.color;
          context.fillRect(x, y, star.size, star.size);
        }
      }
    };

    function paint(now) {
      const elapsed = now - (previous ?? now);
      if (previous === undefined || elapsed >= 32) {
        time += Math.min(elapsed, 100) / 1000;
        previous = now;
        draw();
      }
      frame = requestAnimationFrame(paint);
    }

    function syncPlayback() {
      const active = inView && !document.hidden && !motion.matches;
      if (active && frame === undefined) {
        frame = requestAnimationFrame(paint);
      } else if (!active && frame !== undefined) {
        cancelAnimationFrame(frame);
        frame = undefined;
        previous = undefined;
      }
    }

    const resize = () => {
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight) return;

      const dpr = window.devicePixelRatio || 1;
      const width = Math.round(clientWidth * dpr);
      const height = Math.round(clientHeight * dpr);
      if (width === canvas.width && height === canvas.height && dpr === lastDpr) return;
      lastDpr = dpr;
      canvas.width = width;
      canvas.height = height;
      const padding = 2 * edgeMargin * dpr;
      layers = starLayers.map(config => createLayer(width + padding, height + padding, dpr, config));
      draw();
    };

    resize();
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        syncPlayback();
      }).observe(canvas);
    }
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', syncPlayback);
    motion.addEventListener('change', syncPlayback);
    syncPlayback();
  }

  function initHeroEntrance(hero) {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches || !('IntersectionObserver' in window) || !('animate' in Element.prototype)) return;

    const elements = [...hero.querySelectorAll('.hero-stage > *, .main-hero-video')];
    const animations = new WeakMap();
    const pending = 'data-hero-entrance-pending';
    const bottomInset = Math.min(100, window.innerHeight * 0.12);

    function showImmediately(element) {
      observer.unobserve(element);
      element.removeAttribute(pending);
      animations.get(element)?.cancel();
      animations.delete(element);
    }

    const observer = new IntersectionObserver(entries => {
      let stageIndex = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || !target.hasAttribute(pending)) continue;
        if (motion.matches || document.hidden) {
          showImmediately(target);
          continue;
        }

        observer.unobserve(target);
        const isVideo = target.classList.contains('main-hero-video');
        const animation = target.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: isVideo ? 900 : 720,
          delay: isVideo ? 0 : Math.min(stageIndex++ * 75, 225),
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'backwards',
        });
        target.removeAttribute(pending);
        animations.set(target, animation);
      }
    }, { threshold: 0, rootMargin: `0px 0px -${bottomInset}px 0px` });

    for (const element of elements) {
      if (element.getBoundingClientRect().bottom <= 0) continue;
      element.setAttribute(pending, '');
      observer.observe(element);
    }

    hero.addEventListener('focusin', ({ target }) => {
      const element = elements.find(element => element.contains(target));
      if (element) showImmediately(element);
    });
    motion.addEventListener('change', () => {
      if (!motion.matches) return;
      observer.disconnect();
      elements.forEach(showImmediately);
    });
  }

  function initHeroStats(group) {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches || !('IntersectionObserver' in window)) return;

    const counters = [...group.querySelectorAll('[data-count-to]')].flatMap(element => {
      const target = Number(element.dataset.countTo);
      const text = element.firstChild;
      if (!(text instanceof Text) || !Number.isFinite(target) || target <= 0) return [];
      const decimals = Number.isInteger(target) ? 0 : 1;
      const formatter = new Intl.NumberFormat('en', {
        notation: target >= 1000 ? 'compact' : 'standard',
        minimumFractionDigits: decimals,
        maximumFractionDigits: target >= 1000 ? 1 : decimals,
      });
      const prefix = element.dataset.countPrefix ?? '';
      const format = value => prefix + formatter.format(value);
      return [{ text, target, format, finalText: text.data }];
    });
    if (!counters.length) return;

    let frame = 0;
    let started = false;
    let startedAt = 0;
    const duration = 1600;
    const delay = 225;

    function finish() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      counters.forEach(counter => { counter.text.data = counter.finalText; });
      motion.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }

    function tick(now) {
      const progress = Math.min(1, Math.max(0, (now - startedAt - delay) / duration));
      if (progress === 1) {
        finish();
        return;
      }
      // A stronger ease-out moves quickly at first, then settles more gradually.
      const eased = 1 - (1 - progress) ** 4;
      for (const counter of counters) {
        // Round down so the final value arrives only when the animation lands.
        const precision = Number.isInteger(counter.target) ? 1 : 10;
        const value = Math.floor(counter.target * eased * precision) / precision;
        counter.text.data = counter.format(value);
      }
      frame = requestAnimationFrame(tick);
    }

    function onMotionChange() {
      if (motion.matches) finish();
    }

    function onVisibilityChange() {
      if (document.hidden && started) finish();
    }

    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting) || started) return;
      if (document.hidden || motion.matches) {
        finish();
        return;
      }
      started = true;
      observer.disconnect();
      startedAt = performance.now();
      counters.forEach(counter => { counter.text.data = counter.format(0); });
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.35 });

    motion.addEventListener('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    observer.observe(group);
  }

  function initHomepageSky(section) {
    window.cpAurora?.createScene(section.querySelector('.hero-aurora canvas'), {
      brandHero: true,
      palette: [
        ['uBackground', '--aurora-background', false],
        ['uBase', '--aurora-base', true],
        ['uHighlight', '--aurora-highlight', true],
        ['uAmber', '--aurora-amber', true],
        ['uVermilion', '--aurora-vermilion', true]
      ]
    });
    initHeroStars(section.querySelector('.hero-stars'));
  }

  const hero = document.querySelector('.homepage-hero');
  if (!hero) return;

  initHeroEntrance(hero);
  initHomepageSky(hero);
  document.addEventListener('DOMContentLoaded', () => {
    const finalSection = document.querySelector('#home-last-section.homepage-sky');
    if (finalSection) initHomepageSky(finalSection);
  }, { once: true });
  initHeroStats(hero.querySelector('.hero-stats'));

  const videoFrame = hero.querySelector('.n-hero-video-stroke');
  if ('IntersectionObserver' in window) {
    let inView = false;
    const syncBorder = () => {
      videoFrame.classList.toggle('cp-video-border-active', inView && !document.hidden);
    };
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncBorder();
    }).observe(videoFrame);
    document.addEventListener('visibilitychange', syncBorder);
  }
})();
