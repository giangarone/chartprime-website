import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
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
const heroPlatform = read('src/partials/hero-platform.html');
const pages = readdirSync(pagesDir, { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .map(({ name }) => ({ name, template: name, pricing: 'standard' }))
  .concat(pageVariants)
  .sort((a, b) => a.name.localeCompare(b.name));

const outputs = pages.map(({ name, template, pricing }) => {
  const pageDir = join(pagesDir, template);
  const isHomepage = name === 'index';
  const html = render(layout, {
    head: read('head.html', pageDir),
    navbar: render(navbar, {
      'home-current': isHomepage ? 'aria-current="page" ' : '',
      'home-class': isHomepage ? ' w--current' : '',
      'cta-href': pagesWithPricing.has(name) ? '#register' : './#register',
    }),
    content: render(read('content.html', pageDir), {
      'hero-platform': heroPlatform,
      ...pricingSlots(pricing),
    }),
    footer,
    'after-footer': read('after-footer.html', pageDir),
  });
  return { file: `${name}.html`, html };
});

for (const { file, html } of outputs) {
  const destination = join(root, file);
  if (existsSync(destination) && readFileSync(destination, 'utf8') === html) continue;

  if (check) {
    console.error(`${file} is missing or out of date. Run node scripts/build.mjs.`);
    process.exitCode = 1;
  } else {
    writeFileSync(destination, html);
    console.log(`Generated ${file}`);
  }
}
