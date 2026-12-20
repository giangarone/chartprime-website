const plans = ['pro', 'plus', 'elite', 'ultra'];
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

const whalePass = {
  title: 'Whale Pass Discord',
  note: 'daily trade calls on explosive low caps',
  badge: '1 free month',
};

const aiBuilder = {
  title: 'AI Builder',
  note: 'build your own indicators with AI',
};

const privateCommunity = {
  title: 'Private trading community',
  note: 'learn directly from seasoned traders',
};

const bravoFeatures = [
  { title: 'Whale Kit', note: 'a full lineup of trading indicators built with J Bravo' },
  { title: 'Bravo Kit', note: 'tools and indicators built with J Bravo' },
  { title: 'Bravo Breakout Indicator', note: 'spot setups for breakouts and sharp moves' },
];

function cardFeature({ title, note, badge }, assetBase, featured = false) {
  const icon = featured ? 'check-blue' : '50-check';
  const noteClass = featured ? 'plan-feature-note is-popular' : 'plan-feature-note';
  const badgeClass = featured ? 'plan-feature-tag plan-feature-tag--blue' : 'plan-feature-tag';
  const heading = badge
    ? `<div class="plan-feature-title plan-feature-title--with-tag">
                        <span>${title}</span>
                        <span class="${badgeClass}">${badge}</span>
                      </div>`
    : `<div class="plan-feature-title">${title}</div>`;

  return `                  <div class="plan-feature"><img src="${assetBase}images/${icon}.svg" loading="lazy" alt="" class="plan-feature-icon" width="16" height="16">
                    <div class="plan-feature-text">
                      ${heading}
                      <div class="${noteClass}">${note}</div>
                    </div>
                  </div>
`;
}

const unavailable = '<span class="plan-comparison-unavailable" role="img" aria-label="Not included">—</span>';

function comparisonRow(title, firstPlan, inclusion) {
  const first = plans.indexOf(firstPlan);
  const cells = plans.map((_, index) => `                <td>${index < first ? unavailable : inclusion}</td>`);

  return `              <tr>
                <th scope="row">${title}</th>
${cells.join('\n')}
              </tr>
`;
}

function planPrice(total, months, discount) {
  const monthly = total / months;
  const yearly = months === 12;
  const period = yearly ? 'year' : 'month';
  const suffix = yearly ? 'yr' : 'mo';
  const rate = discount ? monthly * (1 - discount) : monthly;
  const note = discount
    ? `first ${period} ${money.format(total * (1 - discount))}, then ${money.format(total)}/${suffix}`
    : yearly ? `${money.format(total)} billed yearly` : 'Billed monthly';

  return `<div class="plan-price-block">
${discount ? `  <div class="plan-price-original">${money.format(monthly)}</div>\n` : ''}  <div class="plan-price-current">${money.format(rate)}<span class="plan-price-period">/mo</span></div>
  <div class="plan-billing-note">${note}</div>
</div>
`;
}

function planBadge(index, discount) {
  const featured = index === 3;
  const popular = '<div class="plan-badge is-popular">\n  <div class="plan-badge-text">Popular</div>\n</div>\n';
  if (!discount) return featured ? popular : '';

  const badgeClass = featured ? ' plan-badge--discount' : index < 2 ? ' plan-badge--neutral' : '';
  const offer = `<div class="plan-badge${badgeClass}">\n  <div class="plan-badge-text">${Math.round(discount * 100)}% off</div>\n</div>\n`;
  return featured ? `<div class="plan-badge-group">\n${(offer + popular).replace(/^./gm, char => '  ' + char)}</div>\n` : offer;
}

function planCta(name, featured, standalone) {
  const className = featured ? 'plan-cta is-featured inline-block' : 'plan-cta inline-block';
  return standalone
    ? `<a href="https://chartprime.com/#register" class="${className}">\n  <span class="plan-cta-text">Get ChartPrime ${name}</span>\n</a>\n`
    : `<button type="button" class="${className}">\n  <div class="plan-cta-text">Get ChartPrime ${name}</div>\n</button>\n`;
}

function marketStreamFooter(icon) {
  return `<p class="plan-marketstream-footer">
  <img src="images/marketstream-logo.svg" alt="MarketStream" width="104" height="11">
  <span class="plan-marketstream-access">
    <img src="images/${icon}.svg" alt="" width="14" height="14">
    Included
  </span>
</p>
`;
}

export function pricingSlots({ variant, rates, standalone = false }) {
  const isBravo = variant === 'bravo';
  const assetBase = standalone ? '/' : '';
  const included = `<img src="${assetBase}images/50-check.svg" alt="Included" width="16" height="16">`;
  const slots = {
    'asset-base': assetBase,
    'pricing-heading-tag': standalone ? 'h1' : 'h2',
    'comparison-heading-tag': standalone ? 'h2' : 'h3',
    'marketstream-footer': standalone ? '' : marketStreamFooter('check-grey'),
    'featured-marketstream-footer': standalone ? '' : marketStreamFooter('check-blue'),
    'pro-extra-features': cardFeature(privateCommunity, assetBase) + (isBravo ? cardFeature(aiBuilder, assetBase) : ''),
    'plus-extra-features': isBravo ? bravoFeatures.map(feature => cardFeature(feature, assetBase)).join('') : '',
    'ultra-whale-pass': cardFeature(whalePass, assetBase, true),
    'ai-builder-comparison': comparisonRow(aiBuilder.title, isBravo ? 'pro' : 'ultra', included),
    'extra-indicator-comparison': isBravo ? bravoFeatures.map(({ title }) => comparisonRow(title, 'plus', included)).join('') : '',
    'community-comparison': comparisonRow(privateCommunity.title, 'pro', included),
    'whale-pass-comparison': comparisonRow(whalePass.title, 'ultra', whalePass.badge),
  };

  for (const [index, key] of plans.entries()) {
    const { name, monthly, annual } = rates.find(plan => plan.name.toLowerCase() === key);
    const discount = standalone ? 0 : index < 2 ? 0.2 : 0.5;
    slots[`${key}-monthly-price`] = planPrice(monthly, 1, discount);
    slots[`${key}-yearly-price`] = planPrice(annual, 12, discount);
    slots[`${key}-badge`] = planBadge(index, discount);
    slots[`${key}-cta`] = planCta(name, index === 3, standalone);
  }
  return slots;
}
