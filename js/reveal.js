(() => {
  if (!('IntersectionObserver' in window)) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || !target.classList.contains('reveal-pending')) continue;
      observer.unobserve(target);
      target.classList.remove('reveal-pending');
      if (!document.hidden) target.classList.add('reveal-animated');
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    if (motion.matches) return;

    const content = document.querySelectorAll(`
      #product-showcase .reveal-row > :is(.product-showcase__copy, .product-showcase__demo),
      .market-data > .market-data__layout,
      .homepage-section-reveal > :is(.new-section-content, .faq-section, .final-section-content)
    `);
    for (const element of content) {
      // Keep content visible during startup. Only animate targets below the viewport.
      if (element.getBoundingClientRect().top < window.innerHeight) continue;
      observer.observe(element);
      element.classList.add('reveal-pending');
    }
  }, { once: true });

  document.addEventListener('focusin', event => {
    const element = event.target.closest('.reveal-pending');
    if (!element) return;
    observer.unobserve(element);
    element.classList.remove('reveal-pending');
  });

  motion.addEventListener('change', () => {
    if (!motion.matches) return;
    observer.disconnect();
    document.querySelectorAll('.reveal-pending').forEach(element => element.classList.remove('reveal-pending'));
  });
})();
