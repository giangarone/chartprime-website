(() => {
  if (!('IntersectionObserver' in window)) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (!motion.matches && !target.matches(':focus-within')) {
        target.classList.add('marketstream-reveal-animated');
        target.addEventListener('focusin', () => {
          target.classList.remove('marketstream-reveal-animated');
        }, { once: true });
      }
    }
  }, { rootMargin: '-24px 0px' });

  document.addEventListener('DOMContentLoaded', () => {
    const content = document.querySelectorAll(`
      #marketstream .marketstream-showcase__row > :is(.product-showcase__copy, .product-showcase__demo),
      .marketstream-nasdaq > .marketstream-nasdaq__layout,
      .homepage-section-reveal > .new-section-content
    `);
    for (const element of content) {
      observer.observe(element);
    }
  }, { once: true });
})();
