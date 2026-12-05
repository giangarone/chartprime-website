(() => {
  if (!('IntersectionObserver' in window)) return;

  const threshold = 0.4;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, intersectionRatio, boundingClientRect, rootBounds } of entries) {
      if (!isIntersecting) continue;
      const crossedThreshold = intersectionRatio >= threshold;
      // Show tall rows without animation if the viewport can never fit 40% of them.
      const viewportTooShort = rootBounds && rootBounds.height < boundingClientRect.height * threshold;
      if (crossedThreshold || viewportTooShort) reveal(target, crossedThreshold);
    }
  }, { threshold: [0, threshold] });

  function reveal(row, animate) {
    if (row.classList.contains('marketstream-revealed')) return;
    row.classList.add('marketstream-revealed');
    if (animate && !motion.matches) row.classList.add('marketstream-reveal-animated');
    observer.unobserve(row);
  }

  document.documentElement.classList.add('has-marketstream-reveal');
  document.addEventListener('DOMContentLoaded', () => {
    const rows = document.querySelectorAll('#marketstream :is(.marketstream-showcase__row, .marketstream-nasdaq)');
    for (const row of rows) {
      row.addEventListener('focusin', () => reveal(row, false), { once: true });
      observer.observe(row);
    }
  }, { once: true });
})();
