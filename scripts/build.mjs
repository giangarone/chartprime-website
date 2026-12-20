import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aeoPricingPath, readAeoPages, renderAeo } from './aeo.mjs';
import { pricingSlots } from './pricing.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const pagesDir = join(root, 'src/pages');
const pagesWithPricing = new Set(['index', 'bravo']);
const pageVariants = [
  { name: 'bravo', template: 'index', pricing: 'bravo' },
];
const args = process.argv.slice(2);
const check = args[0] === '--check';

if (args.length && (!check || args.length > 1)) {
  console.error('Usage: node scripts/build.mjs [--check]');
  process.exit(1);
}

function read(file, directory = root) {
  return readFileSync(join(directory, file), 'utf8');
}

function versionedAsset(path) {
  const version = createHash('sha256').update(read(path.slice(1))).digest('hex').slice(0, 12);
  return `${path}?v=${version}`;
}

function render(template, values) {
  return template.replace(/(^[ \t]+)?<!-- @([a-z-]+) -->(?:\r?\n)?/gm, (marker, indent, name) => {
    if (!Object.hasOwn(values, name)) {
      throw new Error(`Unknown template placeholder: ${marker.trim()}`);
    }
    const value = values[name];
    return indent ? value.replace(/^(?=.)/gm, indent) : value;
  });
}

const layout = read('src/layout.html');
const navbar = read('src/partials/navbar.html');
const footer = read('src/partials/footer.html');
const heroPlatformTemplate = read('src/partials/hero-platform.html');
const heroPlatform = render(heroPlatformTemplate, { 'asset-base': '' });
const checkoutTemplate = read('src/partials/checkout.html');
const pricingSymbols = read('src/partials/pricing-symbols.html');
const aeoPages = readAeoPages(new URL('../src/aeo/', import.meta.url));
const { plans: rates } = aeoPages.find(page => page.route === aeoPricingPath);
const aeoStylesHref = '/css/aeo.css';
const editorialStylesHref = versionedAsset(aeoStylesHref);
const aeoRailSrc = versionedAsset('/js/aeo-rail.js');
const pages = readdirSync(pagesDir, { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .map(({ name }) => ({ name, template: name, pricing: 'standard' }))
  .concat(pageVariants)
  .sort((a, b) => a.name.localeCompare(b.name));

function checkout(variant, standalone = false) {
  const slots = pricingSlots({ variant, rates, standalone });
  return render(checkoutTemplate, {
    ...slots,
    'hero-platform': standalone ? render(heroPlatformTemplate, slots) : heroPlatform,
  });
}

function renderPage({ content, head, afterFooter, isHomepage = false, aeo = false, editorial = false, ctaHref }) {
  const shared = {
    'asset-base': aeo ? '/' : '',
    'marketing-prefix': aeo ? 'https://chartprime.com/' : '',
    'marketing-suffix': aeo ? '' : '.html',
    'home-href': aeo ? '/' : 'index.html',
    'login-href': aeo ? 'https://my.chartprime.com/' : 'https://chartprime.com/login',
  };
  const stylesHref = editorial ? editorialStylesHref : aeoStylesHref;
  return render(layout, {
    ...shared,
    head: head.trimEnd() + '\n',
    'page-styles': aeo ? `  <link rel="stylesheet" href="${stylesHref}">\n` : '',
    'visual-scripts': aeo ? '' : '  <script src="js/reveal.js"></script>\n  <script src="js/aurora.js"></script>\n',
    'chargebee-script': aeo ? '' : '  <script async src="https://js.chargebee.com/v2/chargebee.js" data-cb-site="chartprime" data-cb-ga-enabled="false" data-cb-refersion-enabled="false"></script>\n',
    'body-class': aeo ? ' aeo-layout' : '',
    'before-navbar': aeo ? '  <a class="aeo-skip" href="#main-content">Skip to content</a>\n' : '',
    navbar: render(navbar, {
      ...shared,
      'home-current': isHomepage ? 'aria-current="page" ' : '',
      'home-class': isHomepage ? ' w--current' : '',
      'cta-href': ctaHref,
    }),
    content: content.trimEnd() + '\n',
    footer: render(footer, {
      ...shared,
      'register-href': aeo ? aeoPricingPath : './#register',
    }),
    'after-footer': afterFooter.trimEnd() + '\n',
  });
}

const outputs = pages.map(({ name, template, pricing }) => {
  const pageDir = join(pagesDir, template);
  const html = renderPage({
    isHomepage: name === 'index',
    ctaHref: pagesWithPricing.has(name) ? '#register' : './#register',
    head: read('head.html', pageDir),
    content: render(read('content.html', pageDir), {
      'hero-platform': heroPlatform,
      'pricing-symbols': pricingSymbols,
      checkout: pagesWithPricing.has(name) ? checkout(pricing) : '',
    }),
    afterFooter: read('after-footer.html', pageDir),
  });
  return { file: `${name}.html`, html };
});

for (const page of aeoPages) {
  const sharedCheckout = page.plans ? pricingSymbols + checkout('standard', true) : '';
  const { head, content, 'after-footer': afterFooter } = renderAeo(page, sharedCheckout, aeoRailSrc);
  const html = renderPage({
    aeo: true,
    editorial: Boolean(page.sections),
    ctaHref: page.plans ? '#register' : aeoPricingPath,
    head,
    content,
    afterFooter,
  });
  const siteRoot = '../'.repeat(page.route.slice(1).split('/').length);
  outputs.push({
    file: join(page.route.slice(1), 'index.html'),
    // Resolve assets and internal links within the site, including on GitHub Pages project URLs.
    html: html.replace(/(\s(?:href|src)=["'])\/(?!\/)/g, `$1${siteRoot}`),
  });
}

for (const { file, html } of outputs) {
  const destination = join(root, file);
  if (existsSync(destination) && readFileSync(destination, 'utf8') === html) continue;

  if (check) {
    console.error(`${file} is missing or out of date. Run node scripts/build.mjs.`);
    process.exitCode = 1;
  } else {
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, html);
    console.log(`Generated ${file}`);
  }
}
