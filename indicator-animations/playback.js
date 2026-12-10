const indicatorParent = window.parent;
const indicatorTargetOrigin = window.origin === 'null' ? '*' : window.origin;
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const waitForParent = indicatorParent !== window && new URLSearchParams(location.search).get('playback') === 'manual';

function startIndicatorAnimation(drawFrame, chart) {
  const start = () => requestAnimationFrame(drawFrame);

  if (indicatorParent !== window) {
    window.addEventListener('load', () => {
      indicatorParent.postMessage('indicator-animation-ready', indicatorTargetOrigin);
    }, { once: true });
  }

  if (waitForParent) {
    function onStart(event) {
      if (event.source !== indicatorParent || event.origin !== window.origin || event.data !== 'indicator-animation-start') return;
      window.removeEventListener('message', onStart);
      start();
    }
    window.addEventListener('message', onStart);
  } else if (chart && indicatorParent === window && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .2) return;
      observer.disconnect();
      start();
    }, { threshold: .2 });
    observer.observe(chart);
  } else {
    start();
  }
}

function revealIndicatorAnnotation(annotation, waitingClass) {
  if (!annotation.classList.contains(waitingClass)) return;
  annotation.classList.remove(waitingClass);
  if (motionPreference.matches || annotation.closest('#oscillator-markers')) return;

  const point = annotation.querySelector('[data-signal-anchor]');
  if (!point && !annotation.matches('.signal, .badge')) return;
  glowIndicatorSignal(point || annotation);
}

function glowIndicatorSignal(marker) {
  const shape = marker.querySelector('use, path, circle') || marker;
  const { fill, stroke } = getComputedStyle(shape);
  const paint = fill === 'none' ? stroke : fill;
  const gradientId = paint.match(/^url\(.*#([^"')]+)["']?\)$/)?.[1];
  const stop = gradientId && document.getElementById(gradientId)?.querySelector('stop');
  const color = stop ? getComputedStyle(stop).stopColor : paint;

  // Keep the blur consistent across the different chart viewBoxes.
  const matrix = marker.getScreenCTM();
  const scale = matrix && Math.hypot(matrix.a, matrix.b);
  if (!scale || color === 'none') return;

  const channels = color.match(/^rgba?\((.+)\)$/)?.[1].split(',');
  const glowColor = channels ? `rgba(${channels.slice(0, 3).join(',')}, .75)` : color;
  const shadowRadii = [2.5, 5.5, 11];
  const shadow = (spread, tint) => shadowRadii
    .map(radius => `drop-shadow(0 0 ${radius * spread / scale}px ${tint})`)
    .join(' ');

  marker.animate([
    { filter: shadow(.4, 'transparent'), easing: 'ease-out' },
    { filter: shadow(1, glowColor), offset: .34, easing: 'ease-in-out' },
    { filter: shadow(1.15, 'transparent') }
  ], { id: 'indicator-signal-glow', duration: 650 });
}

async function finishIndicatorAnimation() {
  if (indicatorParent === window) return;

  // The last candle can still trigger a signal or profile animation.
  const effects = document.getAnimations();
  await Promise.allSettled(effects.map(effect => effect.finished));
  indicatorParent.postMessage('indicator-animation-ended', indicatorTargetOrigin);
}
