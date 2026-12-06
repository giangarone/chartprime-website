(() => {
  if (!('IntersectionObserver' in window)) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;

  // Set before the body parses so the pre-reveal state applies to the first paint.
  // This lets a high threshold animate from hidden instead of resetting visible content.
  document.documentElement.classList.add('reveal-ready');

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || target.classList.contains('reveal-visible')) continue;
      observer.unobserve(target);
      target.classList.add('reveal-animated');
    }
  }, { threshold: 0.3, rootMargin: '-24px 0px' });

  document.addEventListener('DOMContentLoaded', () => {
    const content = document.querySelectorAll(`
      #product-showcase .reveal-row > :is(.product-showcase__copy, .product-showcase__demo),
      .market-data > .market-data__layout,
      .homepage-section-reveal > :is(.new-section-content, .faq-section, .final-section-content)
    `);
    for (const element of content) {
      element.addEventListener('focusin', () => {
        observer.unobserve(element);
        element.classList.add('reveal-visible');
      }, { once: true });
      observer.observe(element);
    }
  }, { once: true });

  motion.addEventListener('change', () => {
    if (!motion.matches) return;
    observer.disconnect();
    document.documentElement.classList.remove('reveal-ready');
  });
})();
