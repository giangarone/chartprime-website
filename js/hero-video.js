/*
 * Load the Wistia player only when the hero video approaches the viewport.
 * A self-hosted poster keeps the LCP image local and avoids fetching Wistia
 * player code for visitors who never scroll to the video.
 */
(() => {
  const host = document.querySelector('.hero-video-embed[data-wistia-id]');
  if (!host) return;

  const mediaId = host.getAttribute('data-wistia-id');
  const poster = host.querySelector('[data-wistia-play]');
  let loading = false;
  let playOnReady = false;

  function loadScript(src, type) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      if (type) script.type = type;
      script.addEventListener('load', resolve);
      script.addEventListener('error', () => reject(new Error('Failed to load ' + src)));
      document.head.appendChild(script);
    });
  }

  function load() {
    if (loading) return;
    loading = true;
    host.classList.add('is-loading');

    const player = document.createElement('wistia-player');
    player.setAttribute('media-id', mediaId);
    player.setAttribute('aspect', '1.7777777777777777');
    player.className = 'hero-video-player';
    host.appendChild(player);

    const ready = () => {
      host.classList.add('is-ready');
      if (playOnReady && typeof player.play === 'function') {
        player.play().catch(() => {});
      }
    };

    Promise.all([
      loadScript('https://fast.wistia.com/player.js'),
      loadScript('https://fast.wistia.com/embed/' + mediaId + '.js', 'module')
    ]).then(() => {
      if ('customElements' in window && customElements.whenDefined) {
        customElements.whenDefined('wistia-player').then(ready);
      } else {
        ready();
      }
    }).catch(() => {
      loading = false;
      host.classList.remove('is-loading');
    });
  }

  if (poster) {
    poster.addEventListener('click', () => {
      playOnReady = true;
      load();
    });
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(load, { timeout: 2000 });
      } else {
        window.setTimeout(load, 1);
      }
    }, { rootMargin: '300px 0px' });
    observer.observe(host);
  } else {
    load();
  }
})();
