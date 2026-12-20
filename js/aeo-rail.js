(() => {
  const list = document.querySelector('.aeo-rail ul');
  if (!list) return;

  const sections = Array.from(list.querySelectorAll('a[href^="#"]'), link => ({
    link,
    target: document.getElementById(link.hash.slice(1)),
  })).filter(section => section.target);
  if (!sections.length) return;

  let activeLink;
  let selectedSection = null;
  let frame = 0;
  let anchorOffset;

  function setActive(nextLink) {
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

  function update() {
    frame = 0;
    if (selectedSection) {
      const root = document.scrollingElement;
      const anchorTop = root.scrollTop + selectedSection.target.getBoundingClientRect().top;
      const maxScroll = root.scrollHeight - root.clientHeight;
      const destination = Math.max(0, Math.min(anchorTop - anchorOffset, maxScroll));
      // Keep the clicked item active as the native smooth scroll passes other sections.
      if (Math.abs(root.scrollTop - destination) <= 1) selectedSection = null;
      return;
    }

    let nextLink = sections[0].link;
    for (const { link, target } of sections) {
      if (target.getBoundingClientRect().top > anchorOffset + 4) break;
      nextLink = link;
    }
    setActive(nextLink);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function measure() {
    anchorOffset = parseFloat(getComputedStyle(sections[0].target).scrollMarginTop);
    schedule();
  }

  function resumeTracking() {
    if (!selectedSection) return;
    selectedSection = null;
    schedule();
  }

  list.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a');
    const section = sections.find(item => item.link === link);
    if (!section) return;

    selectedSection = section;
    setActive(link);
    schedule();
  });

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('wheel', resumeTracking, { passive: true });
  window.addEventListener('touchmove', resumeTracking, { passive: true });
  window.addEventListener('keydown', event => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) resumeTracking();
  });
  window.addEventListener('resize', measure);
  window.addEventListener('hashchange', () => {
    if (selectedSection && selectedSection.link.hash !== location.hash) resumeTracking();
    schedule();
  });
  window.addEventListener('load', schedule);
  measure();
})();
