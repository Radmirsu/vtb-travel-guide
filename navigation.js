const routes = new Set(['home', 'exchange', 'airport', 'prepare', 'problem', 'departure', 'referral']);
const languageValues = new Set(['zh', 'ru']);
const partnerPattern = /^[a-zA-Z0-9_-]{1,64}$/;

export function parseLocation(url) {
  const full = new URL(url, 'https://example.invalid/');
  const [path, query = ''] = full.hash.slice(1).split('?');
  const outer = full.searchParams;
  const inner = new URLSearchParams(query);
  const get = key => inner.get(key) ?? outer.get(key);
  const partner = get('partner') ?? get('from');
  const source = get('source');
  return {
    route: routes.has(path) ? path : 'home',
    city: get('city'), lang: languageValues.has(get('lang')) ? get('lang') : undefined,
    partner: partnerPattern.test(partner ?? '') ? partner : undefined,
    source: ['hotel', 'operator', 'memo'].includes(source) ? source : undefined,
    activeCase: get('case'), view: get('view'),
  };
}

export function makeLink(path, state, extra = {}) {
  const params = new URLSearchParams({ city: state.city, lang: state.lang });
  if (state.partner) params.set('partner', state.partner);
  if (state.source) params.set('source', state.source);
  for (const [key, value] of Object.entries(extra)) if (value) params.set(key, value);
  return '#' + path + '?' + params.toString();
}
