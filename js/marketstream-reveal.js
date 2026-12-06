(() => {
  if (!('IntersectionObserver' in window)) return;

  const threshold = 0.3;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, intersectionRatio, boundingClientRect, rootBounds } of entries) {
      if (!isIntersecting) continue;
      const crossedThreshold = intersectionRatio >= threshold;
      // Reveal tall sections on their first intersection if they cannot reach the threshold.
      const viewportTooShort = rootBounds && rootBounds.height < boundingClientRect.height * threshold;
      if (crossedThreshold || viewportTooShort) {
        reveal(target, crossedThreshold || target.classList.contains('homepage-section-reveal'));
      }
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
    const rows = document.querySelectorAll('#marketstream .marketstream-showcase__row, .marketstream-nasdaq, .homepage-section-reveal');
    for (const row of rows) {
      row.addEventListener('focusin', () => reveal(row, false), { once: true });
      observer.observe(row);
    }
  }, { once: true });
})();
