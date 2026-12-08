const indicatorParent = window.parent;
const indicatorTargetOrigin = window.origin === 'null' ? '*' : window.origin;

if (indicatorParent !== window) {
  window.addEventListener('load', () => {
    indicatorParent.postMessage('indicator-animation-ready', indicatorTargetOrigin);
  }, { once: true });
}

async function finishIndicatorAnimation() {
  if (indicatorParent === window) return;

  // The last candle can still trigger a signal or profile animation.
  const effects = document.getAnimations();
  await Promise.allSettled(effects.map(effect => effect.finished));
  indicatorParent.postMessage('indicator-animation-ended', indicatorTargetOrigin);
}
