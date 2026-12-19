import { readFileSync, readdirSync } from 'node:fs';

const origin = 'https://chartprime.com';
const pricingPath = '/pricing';
const checkIcon = '<img src="/images/check-blue.svg" width="16" height="16" alt="">';
const forwardIcon = '<img src="/images/arrow-right.svg" width="20" height="20" alt="">';
const chevron = '<img src="/images/chevron.svg" width="17" height="17" alt="">';
const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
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

function primaryLink(label, href = pricingPath) {
  return `<a class="n-cta-btn aeo-primary" href="${href}"><span>${escape(label)}</span>${forwardIcon}</a>`;
}

function breadcrumbs(page) {
  return `<nav class="aeo-breadcrumb" aria-label="Breadcrumb">
    <a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">${escape(page.label)}</span>
  </nav>`;
}

function renderFaq(items) {
  return `<section id="faq" class="aeo-section aeo-faq" aria-labelledby="faq-title">
    <h2 id="faq-title">Frequently asked questions</h2>
    <div class="faq-items">
      ${items.map(({ question, answer }) => `<details class="faq-disclosure" name="aeo-faq">
        <summary class="faq-question-div"><span class="n-faq-question">${escape(question)}</span>${chevron}</summary>
        <div class="faq-disclosure-answer">${answer.map(paragraph => `<p>${paragraph}</p>`).join('')}</div>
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
  const workflow = headers[0] === 'Step';
  return `<div class="aeo-table-wrap" role="region" aria-labelledby="${titleId}" tabindex="0">
    <table class="aeo-table${workflow ? ' aeo-table--workflow' : ''}">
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
      return `<ol class="aeo-steps">${block.items.map(({ term, description }) =>
        `<li><h3>${escape(term)}</h3><p>${description}</p></li>`).join('')}</ol>`;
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
      ${breadcrumbs(page)}
      <div class="aeo-hero-grid">
        <div class="aeo-hero-copy">
          <h1>${escape(page.heading)}</h1>
          <p class="aeo-tagline">${escape(page.tagline)}</p>
          ${page.intro.map(paragraph => `<p>${paragraph}</p>`).join('\n          ')}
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
    </div>
  </div>
  <div class="aeo-shell aeo-close">
    <section class="aeo-close-panel" aria-labelledby="aeo-close-title">
      <div>
        <h2 id="aeo-close-title">${escape(page.closing.title)}</h2>
        ${page.closing.body.map(paragraph => `<p>${paragraph}</p>`).join('\n        ')}
      </div>
      ${primaryLink('View ChartPrime Pricing')}
    </section>
    <p class="aeo-legal">${escape(page.closing.legal)}</p>
  </div>
</main>`;
}

function renderPrice(plan) {
  const name = plan.name.toLowerCase();
  return `<article id="plan-${name}" class="aeo-plan aeo-plan--${name}">
    <div class="aeo-plan-lead">
      <h2>${escape(plan.name)}</h2>
      <p>${escape(plan.summary)}</p>
      <div class="aeo-price aeo-price--monthly">
        <p><strong>${money.format(plan.monthly)}</strong><span> / month</span></p>
        <p class="aeo-billing-term">Billed monthly</p>
      </div>
      <div class="aeo-price aeo-price--yearly">
        <p><strong>${money.format(plan.annual / 12)}</strong><span> / month</span></p>
        <p class="aeo-billing-term">${money.format(plan.annual)} billed yearly</p>
      </div>
      <a class="aeo-plan-link" href="${origin}/#register">
        <span>Get ChartPrime ${escape(plan.name)}</span>${forwardIcon}
      </a>
    </div>
    <div class="aeo-plan-detail">
      ${plan.includes ? `<p>${escape(plan.includes)}</p>` : ''}
      <ul>${plan.features.map(feature => `<li>${checkIcon}<span>${escape(feature)}</span></li>`).join('')}</ul>
    </div>
  </article>`;
}

function renderPricing(page) {
  return `<main id="main-content" class="aeo-page aeo-page--pricing" tabindex="-1">
  <header class="aeo-hero aeo-pricing-hero">
    <div class="aeo-shell">
      ${breadcrumbs(page)}
      <div class="aeo-pricing-intro">
        <h1>${escape(page.heading)}</h1>
        <p>${escape(page.intro)}</p>
      </div>
    </div>
  </header>
  <section id="plans" class="aeo-shell aeo-pricing" aria-label="Compare ChartPrime plans">
    <fieldset class="aeo-billing">
      <legend class="aeo-sr-only">Billing period</legend>
      <input type="radio" name="billing-period" id="billing-monthly" value="monthly" checked>
      <label for="billing-monthly">Monthly</label>
      <input type="radio" name="billing-period" id="billing-yearly" value="yearly">
      <label for="billing-yearly">Yearly</label>
    </fieldset>
    <p class="aeo-refund">${escape(page.refund)}</p>
    <nav class="aeo-plan-jump" aria-label="Jump to a plan">
      ${page.plans.map(plan => `<a href="#plan-${plan.name.toLowerCase()}">${escape(plan.name)}</a>`).join('')}
    </nav>
    <div class="aeo-plan-grid">${page.plans.map(renderPrice).join('\n    ')}</div>
    <p class="aeo-legal">Standard rates are shown here. Confirm your plan and any offer during signup. ${escape(page.legal)}</p>
  </section>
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
        breadcrumb: { '@id': `${url}#breadcrumb` },
        ...(page.faq && {
          mainEntity: page.faq.map(item => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: { '@type': 'Answer', text: item.answer.map(p => `<p>${p}</p>`).join('') },
          })),
        }),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: page.label, item: url },
        ],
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

export function renderAeo(page) {
  return {
    head: pageHead(page),
    content: page.plans ? renderPricing(page) : renderEditorial(page),
    'after-footer': '  <script src="/js/site-ui.js"></script>',
  };
}

export function aeoFooterLinks(pages) {
  const groups = [
    { title: 'Trading guides', pages: ['day-trading', 'swing-trading', 'forex', 'crypto'] },
    { title: 'Indicators', pages: ['smart-money-concepts', 'buy-sell-signals', 'support-resistance'] },
    { title: 'Compare ChartPrime', pages: ['chartprime-vs-luxalgo', 'chartprime-vs-trendspider', 'pricing'] },
  ];
  const bySlug = new Map(pages.map(page => [page.route.split('/').at(-1), page]));
  return `<nav class="aeo-footer-resources" aria-label="ChartPrime resources">
  ${groups.map(group => `<div><p>${group.title}</p><ul>${group.pages.map(slug => {
    const page = bySlug.get(slug);
    return `<li><a href="${page.route}">${escape(page.label)}</a></li>`;
  }).join('')}</ul></div>`).join('\n  ')}
</nav>`;
}
