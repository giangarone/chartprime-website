import { readFileSync, readdirSync } from 'node:fs';

const origin = 'https://chartprime.com';
export const aeoPricingPath = '/pricing';
const checkIcon = '<img src="/images/check-grey.svg" width="16" height="16" alt="">';
const forwardIcon = '<img src="/images/arrow-right.svg" width="20" height="20" alt="">';
const chevron = '<img src="/images/chevron.svg" width="17" height="17" alt="">';
const toolImages = {
  '/products/buy-sell-signals': 'feature-signals-p-500.webp',
  '/products/support-resistance': 'feature-support-resistance-p-500.webp',
  '/products/smart-money-concepts': 'feature-smart-money-concepts-p-500.webp',
};

function escape(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export function readAeoPages(directory) {
  const routes = new Set();
  return readdirSync(directory)
    .filter(file => file.endsWith('.json'))
    .map(file => {
      const page = JSON.parse(readFileSync(new URL(file, directory), 'utf8'));
      if (!/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(page.route) || routes.has(page.route)) {
        throw new Error(`Invalid or duplicate route in ${file}: ${page.route}`);
      }
      routes.add(page.route);
      return page;
    })
    .sort((a, b) => a.route.localeCompare(b.route));
}

function primaryLink(label, href = aeoPricingPath) {
  return `<a class="n-cta-btn aeo-primary" href="${href}"><span>${escape(label)}</span>${forwardIcon}</a>`;
}

function renderFaq(items) {
  return `<section id="faq" class="aeo-section aeo-faq" aria-labelledby="faq-title">
    <h2 id="faq-title">Frequently Asked Questions</h2>
    <div class="faq-items">
      ${items.map(({ question, answer }) => `<details class="faq-disclosure" name="aeo-faq">
        <summary class="faq-question-div"><span class="n-faq-question">${escape(question)}</span>${chevron}</summary>
        <div class="aeo-faq-reveal">
          <div class="faq-disclosure-answer">${answer.map(paragraph => `<p>${paragraph}</p>`).join('')}</div>
        </div>
      </details>`).join('\n      ')}
    </div>
  </section>`;
}

function tableCell(value) {
  if (value.startsWith('✅ ')) {
    return `<span class="aeo-table-status">${checkIcon}${value.slice(2).trim()}</span>`;
  }
  if (value.startsWith('❌ ')) {
    return `<span class="aeo-table-status aeo-table-status--muted">${value.slice(2).trim()}</span>`;
  }
  return value;
}

function renderTable({ headers, rows }, titleId) {
  return `<div class="aeo-table-wrap" role="region" aria-labelledby="${titleId}" tabindex="0">
    <table class="aeo-table">
      <thead><tr>${headers.map(value => `<th scope="col">${tableCell(value)}</th>`).join('')}</tr></thead>
      <tbody>
        ${rows.map(([label, ...cells]) => `<tr><th scope="row">${tableCell(label)}</th>${cells.map(value => `<td>${tableCell(value)}</td>`).join('')}</tr>`).join('\n        ')}
      </tbody>
    </table>
  </div>`;
}

function renderBlock(block, titleId) {
  switch (block.type) {
    case 'p':
      return `<p${block.text.startsWith('*') ? ' class="aeo-note"' : ''}>${block.text}</p>`;
    case 'link':
      return `<a class="aeo-text-link" href="${escape(block.href)}"><span>${escape(block.label)}</span>${forwardIcon}</a>`;
    case 'list':
      return `<ul class="aeo-list">${block.items.map(item => `<li>${item}</li>`).join('')}</ul>`;
    case 'definitions':
      return `<dl class="aeo-definitions">${block.items.map(({ term, description }) =>
        `<div><dt>${escape(term)}</dt><dd>${description}</dd></div>`).join('')}</dl>`;
    case 'steps':
      return `<ol class="aeo-steps" role="list">
        ${block.items.map(({ term, description }, index) => `<li>
          <span class="aeo-step-number" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
          <div>
            <h3>${escape(term)}</h3>
            <p>${description}</p>
          </div>
        </li>`).join('\n        ')}
      </ol>`;
    case 'table':
      return renderTable(block, titleId);
    default:
      throw new Error(`Unsupported AEO content block: ${block.type}`);
  }
}

function renderBlocks(blocks, titleId) {
  const parts = [];
  for (let index = 0; index < blocks.length;) {
    const block = blocks[index];
    if (block.type !== 'topic') {
      parts.push(renderBlock(block, titleId));
      index++;
      continue;
    }

    const topics = [];
    while (blocks[index]?.type === 'topic') topics.push(blocks[index++]);
    const illustrated = topics.length === 3 && topics.every(topic =>
      topic.blocks.some(({ href }) => toolImages[href]));
    parts.push(`<div class="${illustrated ? 'aeo-tool-grid' : 'aeo-topics'}">
      ${topics.map(topic => {
        const image = toolImages[topic.blocks.find(({ href }) => toolImages[href])?.href];
        const figure = illustrated
          ? `<img class="aeo-tool-image" src="/images/${image}" width="500" height="322" loading="lazy" decoding="async" alt="">`
          : '';
        return `<div class="aeo-topic">${figure}<div class="aeo-topic-copy">
          <h3>${escape(topic.title)}</h3>
          ${topic.blocks.map(item => renderBlock(item, titleId)).join('\n          ')}
        </div></div>`;
      }).join('\n      ')}
    </div>`);
  }
  return parts.join('\n');
}

function renderSection(section) {
  const titleId = `${section.id}-title`;
  return `<section id="${section.id}" class="aeo-section${section.id === 'overview' ? ' aeo-answer' : ''}" aria-labelledby="${titleId}">
    <h2 id="${titleId}">${escape(section.title)}</h2>
    <div class="aeo-section-content">
      ${renderBlocks(section.blocks, titleId)}
    </div>
  </section>`;
}

function renderEditorial(page) {
  const visual = page.visual;
  const imageSize = visual.image.startsWith('feature-') ? [800, 515] : [1200, 825];
  const featureAnchor = page.family === 'comparison' ? 'comparison' : 'features';
  return `<main id="main-content" class="aeo-page aeo-page--${page.family}" tabindex="-1">
  <header class="aeo-hero">
    <div class="aeo-shell">
      <div class="aeo-hero-grid">
        <div class="aeo-hero-aurora" data-aurora="${escape(visual.aurora)}" aria-hidden="true">
          <canvas width="480" height="260"></canvas>
        </div>
        <div class="aeo-hero-copy">
          <h1>${escape(page.heading)}</h1>
          <p class="aeo-tagline">${escape(page.tagline)}</p>
          <p>${page.intro.join(' ')}</p>
          <div class="aeo-hero-actions">
            ${primaryLink('View ChartPrime Pricing')}
            <a class="aeo-secondary" href="#${featureAnchor}"><span>${escape(page.featureLink)}</span>${chevron}</a>
          </div>
        </div>
        <figure class="aeo-hero-visual">
          <img src="/images/${visual.image}" width="${imageSize[0]}" height="${imageSize[1]}" alt="${escape(visual.alt)}" fetchpriority="high">
          <figcaption><img src="/images/tradingview-logo.svg" width="28" height="14" alt="">${escape(visual.caption)}</figcaption>
        </figure>
      </div>
    </div>
  </header>
  <div class="aeo-shell aeo-reading">
    <aside class="aeo-rail">
      <nav aria-label="On this page">
        <p>On this page</p>
        <ul>${page.onPage.map(item => `<li><a href="#${item.id}">${escape(item.label)}</a></li>`).join('')}</ul>
      </nav>
    </aside>
    <div class="aeo-body">
      ${page.sections.map(renderSection).join('\n      ')}
      ${renderFaq(page.faq)}
      <section class="aeo-section aeo-close-panel" aria-labelledby="aeo-close-title">
        <h2 id="aeo-close-title">${escape(page.closing.title)}</h2>
        <div class="aeo-section-content">
          ${page.closing.body.map(paragraph => `<p>${paragraph}</p>`).join('\n          ')}
          ${primaryLink('View ChartPrime Pricing')}
        </div>
        <p class="aeo-legal"><strong>Disclaimer:</strong> ${escape(page.closing.legal)}</p>
      </section>
    </div>
  </div>
</main>`;
}

function pageHead(page) {
  const url = `${origin}${page.route}`;
  const title = escape(page.title);
  const description = escape(page.description);
  const image = `${origin}/images/og-chartprime.jpg`;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': page.faq ? 'FAQPage' : 'WebPage',
        '@id': `${url}#webpage`,
        name: page.title,
        description: page.description,
        url,
        isPartOf: { '@id': `${origin}/#website` },
        ...(page.faq && {
          mainEntity: page.faq.map(item => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: { '@type': 'Answer', text: item.answer.map(p => `<p>${p}</p>`).join('') },
          })),
        }),
      },
    ],
  };
  return `  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="ChartPrime">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${image}">
  <script type="application/ld+json">
  ${JSON.stringify(schema, null, 2).replaceAll('<', '\\u003c')}
  </script>`;
}

export function renderAeo(page, checkout, railSrc) {
  return {
    head: pageHead(page) + (page.plans
      ? '\n  <link href="/css/pricing.css" rel="stylesheet">\n  <script src="/js/pricing.js" defer></script>'
      : '\n  <script src="/js/aurora.js" defer></script>\n  <script src="/js/aeo-aurora.js" defer></script>'),
    content: page.plans
      ? `  <main id="main-content" tabindex="-1">\n${checkout}  </main>`
      : renderEditorial(page),
    'after-footer': '  <script src="/js/site-ui.js"></script>' +
      (page.sections ? `\n  <script src="${railSrc}"></script>` : ''),
  };
}
