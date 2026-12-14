/* Shared volumetric aurora renderer.
 *
 * The hero, product showcase and checkout backgrounds all render the same
 * raymarched aurora shader. This module owns the GLSL source, the WebGL2
 * boilerplate (noise texture, program setup, resize/RAF loops) so each page
 * section only has to describe its palette and loop policy.
 *
 * Usage:
 *   cpAurora.createScene(canvas, { palette, starGain })  // self-contained animated canvas
 *   cpAurora.createRenderer(canvas, { steps })           // bare renderer for custom loops
 */
window.cpAurora = (() => {
  const NOISE_SIZE = 32;
  // Star tint used when a scene does not read one from CSS.
  const STAR_COLOR = [0.45, 0.32, 0.75];

  const vertexSource = `#version 300 es
    in vec2 aPosition;
    out vec2 vUv;
    void main() {
      vUv = aPosition * 0.5 + 0.5;
      gl_Position = vec4(aPosition, 0.0, 1.0);
    }
  `;

  // Hero framing is independent of the color palette.
  const fragmentSource = (steps, brandHero) => `#version 300 es
    #define BRAND_HERO ${brandHero ? 1 : 0}
    precision highp float;
    precision highp sampler3D;
    in vec2 vUv;
    out vec4 fragColor;
    uniform float uTime;
    uniform float uAspect;
    uniform vec3 uBackground;
    uniform vec3 uBase;
    uniform vec3 uHighlight;
    uniform vec3 uAmber;
    uniform vec3 uVermilion;
    uniform float uUseBrandPalette;
    uniform vec3 uStarsColor;
    uniform float uStarGain;
    uniform sampler3D uNoise;
    const int STEPS = ${steps};
    const vec3 VOLUME_LOW = vec3(-250.0, 50.0, -500.0);
    const vec3 VOLUME_HIGH = vec3(250.0, 125.0, 500.0);
    const vec3 EYE = vec3(0.0, 10.0, 0.0);
    float hash(vec3 p) {
      p = fract(p * vec3(0.1031, 0.1030, 0.0973));
      p += dot(p, p.yxz + 33.33);
      return fract((p.x + p.y) * p.z);
    }
    float lineGradient(float cell) {
      vec3 p = fract(vec3(cell) * 0.1031);
      p += dot(p, p.yzx + 19.19);
      float h = fract((p.x + p.y) * p.z);
      return mod(floor(h * 1e4), 2.0) == 0.0 ? 1.0 : -1.0;
    }
    float lineNoise(float point) {
      float cell = floor(point);
      float t = fract(point);
      float weight = t * t * t * (t * (6.0 * t - 15.0) + 10.0);
      return 2.0 * mix(lineGradient(cell) * t, lineGradient(cell + 1.0) * (t - 1.0), weight);
    }
    float volumeNoise(vec3 point) {
      vec3 t = fract(point);
      // Hardware trilinear sampling replaces eight hashes per noise sample.
      vec3 cell = floor(point) + t * t * (3.0 - 2.0 * t);
      return texture(uNoise, (cell + 0.5) / ${NOISE_SIZE}.0).r;
    }
    float curtainDensity(vec3 point, float timeFlow) {
      float height = (point.y - VOLUME_LOW.y) / (VOLUME_HIGH.y - VOLUME_LOW.y);
      vec3 warped = 0.04 * vec3(point.x, 2.0 * timeFlow, 0.225 * point.z + timeFlow * 0.5);
      warped.xz += 19.6 * vec2(17.3, 29.1);
      warped.x += 0.3 * height + 5.5 * cos(0.005 * point.z);
      warped.x += 0.02 * lineNoise(0.1 * point.z + timeFlow * 2.0);
      float noise = 1.0 - (volumeNoise(warped)
        + 0.5 * volumeNoise(2.0 * warped) + 0.25 * volumeNoise(4.0 * warped)) / 1.75;
      float vertical = 0.48 + 0.006 * (point.y - VOLUME_LOW.y)
        + 0.015 * (lineNoise(timeFlow + warped.z) + lineNoise(-2.0 * timeFlow + warped.z));
      float radiance = pow(0.3025 / (2.0 * noise * noise + vertical * vertical), 6.0);
      return radiance * max(0.0, cos(0.13 * warped.x));
    }
    vec2 traceAurora(vec3 direction) {
      vec3 a = (VOLUME_LOW - EYE) / direction;
      vec3 b = (VOLUME_HIGH - EYE) / direction;
      vec3 nearPlane = min(a, b);
      vec3 farPlane = max(a, b);
      float nearDist = max(max(nearPlane.x, nearPlane.y), max(nearPlane.z, 10.0));
      float farDist = min(min(farPlane.x, farPlane.y), farPlane.z);
      if (farDist <= nearDist) return vec2(0.0);
      float stepSize = (farDist - nearDist) / float(STEPS);
      float offset = 0.35 + 0.3 * hash(vec3(gl_FragCoord.xy, 7.0));
      vec3 point = EYE + direction * (nearDist + offset * stepSize);
      vec3 stepVector = direction * stepSize;
      float timeFlow = uTime * 0.65;
      vec2 light = vec2(0.0);
      for (int i = 0; i < STEPS; i++) {
        float height = (point.y - VOLUME_LOW.y) / (VOLUME_HIGH.y - VOLUME_LOW.y);
        light += curtainDensity(point, timeFlow) * vec2(1.0 - height, height);
        point += stepVector;
      }
      return 0.05 * stepSize * light;
    }
    vec3 toneMap(vec3 light) {
      return clamp((light * (2.51 * light + 0.03)) / (light * (2.43 * light + 0.59) + 0.14), 0.0, 1.0);
    }
    float stars(vec3 direction) {
      vec3 cell = direction * 180.0;
      float star = step(0.994, hash(floor(cell)));
      return star * (1.0 - smoothstep(0.06, 0.36, length(fract(cell) - 0.5)));
    }
    vec3 brandPalette(float hue) {
      vec3 indigoToPurple = mix(uBase, uHighlight, smoothstep(0.08, 0.35, hue));
      vec3 amberToVermilion = mix(uAmber, uVermilion, smoothstep(0.65, 0.94, hue));
      return mix(indigoToPurple, amberToVermilion, smoothstep(0.35, 0.65, hue));
    }
    void main() {
      vec2 sceneUv = vUv;
      float aspect = uAspect;
      #if BRAND_HERO
        const float curtainHeight = 0.70;
        sceneUv.y = (vUv.y - (1.0 - curtainHeight)) / curtainHeight;
        aspect /= curtainHeight;
      #endif
      float fade = smoothstep(0.04, 0.40, sceneUv.y);
      if (fade <= 0.0) {
        fragColor = vec4(uBackground, 1.0);
        return;
      }
      // Keep the curtains in view as the canvas gets taller relative to its width.
      float pitch = mix(0.31, 0.45, smoothstep(0.6, 1.6, aspect));
      vec3 forward = normalize(vec3(
        -0.4 + sin(uTime * 0.1) * 0.1,
        pitch + cos(uTime * 0.05) * 0.05,
        -1.0
      ));
      vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
      vec3 up = cross(right, forward);
      vec2 screen = (2.0 * sceneUv - 1.0) * vec2(aspect, 1.0);
      vec3 direction = normalize(forward * 1.73205 + right * screen.x + up * screen.y);
      // Give the headline some separation from the brightest parts of the curtains.
      float exposure = mix(0.55, 0.82, smoothstep(0.0, 0.9, abs(2.0 * sceneUv.x - 1.0)));
      vec2 glow = traceAurora(direction);
      vec3 light;
      if (uUseBrandPalette > 0.5) {
        vec2 fadedGlow = glow * fade;
        float hue = sceneUv.x + 0.12 * (sceneUv.y - 0.5) + 0.025 * sin(4.0 * sceneUv.y + uTime * 0.2);
        vec3 aurora = brandPalette(hue) * toneMap(vec3(fadedGlow.x + fadedGlow.y));
        light = pow(aurora, vec3(1.0 / 2.2)) * exposure;
      } else {
        vec3 aurora = pow(toneMap((uBase * glow.x + uHighlight * glow.y) * fade), vec3(1.0 / 2.2));
        light = aurora * exposure + uStarsColor * (uStarGain * stars(direction) * fade);
      }
      fragColor = vec4(uBackground + (1.0 - uBackground) * light, 1.0);
    }
  `;

  /* Read a #rrggbb CSS custom property as 0-1 RGB components. */
  function readColor(style, property) {
    const hex = parseInt(style.getPropertyValue(property).trim().slice(1), 16);
    return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map(channel => channel / 255);
  }

  /* Approximate sRGB -> linear conversion used for the curtain colors. */
  function toLinear(rgb) {
    return rgb.map(channel => channel ** 2.2);
  }

  function createNoiseTexture(gl) {
    const texture = gl.createTexture();
    if (!texture) return null;
    const values = new Uint8Array(NOISE_SIZE ** 3);
    const fraction = value => value - Math.floor(value);
    let index = 0;
    for (let z = 0; z < NOISE_SIZE; z++) {
      for (let y = 0; y < NOISE_SIZE; y++) {
        for (let x = 0; x < NOISE_SIZE; x++) {
          const px = fraction(x * 0.1031);
          const py = fraction(y * 0.1030);
          const pz = fraction(z * 0.0973);
          const offset = px * (py + 33.33) + py * (px + 33.33) + pz * (pz + 33.33);
          values[index++] = Math.round(255 * fraction((px + py + 2 * offset) * (pz + offset)));
        }
      }
    }
    gl.bindTexture(gl.TEXTURE_3D, texture);
    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R8, NOISE_SIZE, NOISE_SIZE, NOISE_SIZE);
    gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, NOISE_SIZE, NOISE_SIZE, NOISE_SIZE, gl.RED, gl.UNSIGNED_BYTE, values);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return texture;
  }

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }

  /* Bare renderer: program, noise texture and a fullscreen triangle.
   * Returns null when WebGL2 or shader compilation is unavailable. */
  function createRenderer(canvas, { steps = 44, brandHero = false } = {}) {
    if (!canvas) return null;
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      depth: false,
      stencil: false,
      antialias: false,
      powerPreference: 'low-power'
    });
    if (!gl) return null;
    const program = gl.createProgram();
    if (!program) return null;
    const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource(steps, brandHero));
    if (vertex && fragment) {
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
    }
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    const buffer = gl.createBuffer();
    if (!buffer) {
      gl.deleteProgram(program);
      return null;
    }
    if (!createNoiseTexture(gl)) {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      return null;
    }
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program, 'uNoise'), 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const locations = {};
    for (const name of ['uTime', 'uAspect', 'uBackground', 'uBase', 'uHighlight', 'uAmber', 'uVermilion', 'uUseBrandPalette', 'uStarsColor', 'uStarGain']) {
      locations[name] = gl.getUniformLocation(program, name);
    }
    gl.uniform3fv(locations.uStarsColor, STAR_COLOR);
    gl.uniform1f(locations.uStarGain, 0);
    gl.uniform1f(locations.uUseBrandPalette, brandHero ? 1 : 0);
    return {
      gl,
      setUniform3(name, rgb) {
        gl.uniform3fv(locations[name], rgb);
      },
      setUniform1(name, value) {
        gl.uniform1f(locations[name], value);
      },
      resize(width, height, aspect = width / height) {
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        gl.viewport(0, 0, width, height);
        gl.uniform1f(locations.uAspect, aspect);
      },
      draw(time) {
        gl.uniform1f(locations.uTime, time);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  }

  /* Self-contained animated canvas.
   * options.palette: [[uniformName, cssProperty, linearSpace], ...]
   * options.starGain: 0-1 star brightness (default 0.22).
   * options.brandHero: use the homepage hero's curtain framing.
   * options.useBrandPalette: use the four-color rainbow palette independently of framing.
   * Animation pauses offscreen, in hidden tabs and under reduced motion. */
  function createScene(canvas, options = {}) {
    const { steps = 44, palette = [], starGain = 0.22, brandHero = false, useBrandPalette = brandHero } = options;
    let renderer = null;

    function build() {
      renderer = createRenderer(canvas, { steps, brandHero });
      if (!renderer) return false;
      const style = getComputedStyle(canvas);
      for (const [uniform, property, linear] of palette) {
        const rgb = readColor(style, property);
        renderer.setUniform3(uniform, linear ? toLinear(rgb) : rgb);
      }
      renderer.setUniform1('uStarGain', starGain);
      renderer.setUniform1('uUseBrandPalette', useBrandPalette ? 1 : 0);
      return true;
    }

    if (!build()) return null;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let time = 0;
    let inView = false;
    let frameId = null;
    let lastFrame = null;

    function draw() {
      renderer.draw(time);
    }
    function resize() {
      if (!renderer) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      // Bound the raymarch cost independently of device pixel ratio.
      const scale = brandHero
        ? Math.min(0.5, 720 / width, 480 / height)
        : Math.min(0.6, 640 / width, 360 / height);
      const bufferWidth = Math.max(1, Math.round(width * scale));
      const bufferHeight = Math.max(1, Math.round(height * scale));
      const aspect = brandHero ? bufferWidth / bufferHeight : width / height;
      renderer.resize(bufferWidth, bufferHeight, aspect);
      draw();
      canvas.classList.add('is-ready');
    }
    function animate(now) {
      frameId = requestAnimationFrame(animate);
      if (lastFrame === null) lastFrame = now;
      const elapsed = now - lastFrame;
      if (elapsed < 40) return;
      time += Math.min(elapsed, 100) / 1000;
      lastFrame = now;
      draw();
    }
    function updateMotion() {
      const shouldAnimate = renderer && inView && !document.hidden && !reducedMotion.matches;
      if (shouldAnimate && frameId === null) {
        frameId = requestAnimationFrame(animate);
      } else if (!shouldAnimate && frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
        lastFrame = null;
      }
    }
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      renderer = null;
      canvas.classList.remove('is-ready');
      updateMotion();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      build();
      resize();
      updateMotion();
    });
    resize();
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        inView = entries[entries.length - 1].isIntersecting;
        updateMotion();
      });
      observer.observe(canvas);
    }
    reducedMotion.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateMotion);
    return { resize, updateMotion };
  }

  function createBrandScene(canvas, { brandHero = true } = {}) {
    return createScene(canvas, {
      brandHero,
      useBrandPalette: true,
      palette: [
        ['uBackground', '--aurora-background', false],
        ['uBase', '--aurora-base', true],
        ['uHighlight', '--aurora-highlight', true],
        ['uAmber', '--aurora-amber', true],
        ['uVermilion', '--aurora-vermilion', true]
      ]
    });
  }

  return { createRenderer, createScene, createBrandScene, readColor, toLinear, STAR_COLOR };
})();
