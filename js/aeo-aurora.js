(() => {
  const canvas = document.querySelector('.aeo-hero-aurora > canvas');
  if (!canvas || !window.cpAurora) return;

  window.cpAurora.createScene(canvas, {
    steps: 32,
    starGain: 0,
    palette: [
      ['uBackground', '--aurora-background', false],
      ['uBase', '--aurora-base', true],
      ['uHighlight', '--aurora-highlight', true],
    ],
  });
})();
