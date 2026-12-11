const plans = ['pro', 'plus', 'elite', 'ultra'];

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
  { title: 'Whale Kit', note: 'a full lineup of trading indicators built with J Bravo.' },
  { title: 'Bravo Kit', note: 'tools and indicators built with J Bravo.' },
  { title: 'Bravo Breakout Indicator', note: 'spot setups for breakouts and sharp moves.' },
];

function cardFeature({ title, note, badge }, featured = false) {
  const icon = featured ? 'check-blue' : '50-check';
  const noteClass = featured ? 'plan-feature-note is-popular' : 'plan-feature-note';
  const badgeClass = featured ? 'plan-feature-tag plan-feature-tag--blue' : 'plan-feature-tag';
  const heading = badge
    ? `<div class="plan-feature-title plan-feature-title--with-tag">
                        <span>${title}</span>
                        <span class="${badgeClass}">${badge}</span>
                      </div>`
    : `<div class="plan-feature-title">${title}</div>`;

  return `                  <div class="plan-feature"><img src="images/${icon}.svg" loading="lazy" alt="" class="plan-feature-icon" width="16" height="16">
                    <div class="plan-feature-text">
                      ${heading}
                      <div class="${noteClass}">${note}</div>
                    </div>
                  </div>
`;
}

const included = '<img src="images/50-check.svg" alt="Included" width="16" height="16">';
const unavailable = '<span class="plan-comparison-unavailable" role="img" aria-label="Not included">—</span>';

function comparisonRow(title, firstPlan, inclusion = included) {
  const first = plans.indexOf(firstPlan);
  const cells = plans.map((_, index) => `                <td>${index < first ? unavailable : inclusion}</td>`);

  return `              <tr>
                <th scope="row">${title}</th>
${cells.join('\n')}
              </tr>
`;
}

export function pricingSlots(pricing) {
  const isBravo = pricing === 'bravo';

  return {
    'pro-extra-features': cardFeature(privateCommunity) + (isBravo ? cardFeature(aiBuilder) : ''),
    'plus-extra-features': isBravo ? bravoFeatures.map(feature => cardFeature(feature)).join('') : '',
    'ultra-whale-pass': cardFeature(whalePass, true),
    'ai-builder-comparison': comparisonRow(aiBuilder.title, isBravo ? 'pro' : 'ultra'),
    'extra-indicator-comparison': isBravo ? bravoFeatures.map(({ title }) => comparisonRow(title, 'plus')).join('') : '',
    'community-comparison': comparisonRow(privateCommunity.title, 'pro'),
    'whale-pass-comparison': comparisonRow(whalePass.title, 'ultra', whalePass.badge),
  };
}
