(() => {
  const list = document.querySelector('.aeo-rail ul');
  if (!list) return;

  const sections = Array.from(list.querySelectorAll('a[href^="#"]'), link => ({
    link,
    target: document.getElementById(link.hash.slice(1)),
  })).filter(section => section.target);
  if (!sections.length) return;

  let activeLink;
  let frame = 0;
  let activationLine;

  function update() {
    frame = 0;
    let nextLink = sections[0].link;
    for (const { link, target } of sections) {
      if (target.getBoundingClientRect().top > activationLine) break;
      nextLink = link;
    }
    if (nextLink === activeLink) return;

    activeLink?.removeAttribute('aria-current');
    nextLink.setAttribute('aria-current', 'location');
    activeLink = nextLink;

    // Keep the indicator visible inside the rail without scrolling the page.
    const item = nextLink.getBoundingClientRect();
    const rail = list.getBoundingClientRect();
    if (item.left < rail.left) list.scrollLeft += item.left - rail.left - 3;
    if (item.right > rail.right) list.scrollLeft += item.right - rail.right + 3;
    if (item.top < rail.top) list.scrollTop += item.top - rail.top - 3;
    if (item.bottom > rail.bottom) list.scrollTop += item.bottom - rail.bottom + 3;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function measure() {
    activationLine = parseFloat(getComputedStyle(sections[0].target).scrollMarginTop) + 4;
    schedule();
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('hashchange', schedule);
  window.addEventListener('load', schedule);
  measure();
})();
