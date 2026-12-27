export const demoCopyFields = {
  visitEyebrow: 'Six-digit screen: small heading',
  visitTitle: 'Six-digit screen: title',
  visitIntro: 'Six-digit screen: instructions',
  visitButton: 'Six-digit screen: button',
  visitError: 'Six-digit screen: code not found',
  mobileNote: 'Six-digit screen: phone instructions',
  accessEyebrow: 'Four-digit screen: small heading',
  accessTitle: 'Four-digit screen: title',
  accessIntro: 'Four-digit screen: instructions',
  accessButton: 'Four-digit screen: button',
  accessNote: 'Four-digit screen: visit explanation',
  accessMobileNote: 'Four-digit screen: phone instructions',
  requestCode: 'Four-digit screen: request-code link',
  previewLabel: 'Unlocked preview: header label',
  previewMessage: 'Unlocked preview: welcome message (optional)',
  visitCta: 'Unlocked preview: contact button',
  expired: 'Visit expired: message',
};

export function defaultDemoCopy(brand = 'slowebdesign') {
  const sd = brand === 'sdwebdesign';
  return {
    visitEyebrow: 'Your private preview',
    visitTitle: 'Have a visit code?',
    visitIntro: 'Enter the six-digit visit code we sent you. Your personal access code comes next.',
    visitButton: 'Find my preview',
    visitError: 'That visit code wasn’t found. Check the six digits in your email.',
    mobileNote: 'For the full preview on your phone, choose “Request Desktop Site” in your browser. You can still continue here.',
    accessEyebrow: 'Made for {company}',
    accessTitle: 'Your next website, imagined.',
    accessIntro: 'A private, independent concept you can explore. Enter the four-digit access code ' + (sd ? 'we sent you.' : 'Ben sent you.'),
    accessButton: 'Explore the preview',
    accessNote: '{visitLimit} visits. An hour to explore each time. This preview stays private.',
    accessMobileNote: 'On your phone? Choose “Request Desktop Site” for the full preview, or continue on this screen. Your access code works either way.',
    requestCode: sd ? 'Need an access code? Email us.' : 'Need an access code? Email Ben.',
    previewLabel: 'Private concept',
    previewMessage: '',
    visitCta: sd ? 'Talk to us' : 'Talk to Ben',
    expired: 'Your one-hour visit has ended. You can use your access code again if you have a visit left. Otherwise, ' + (sd ? 'email us for a new code.' : 'email Ben for a new code.'),
  };
}

export function renderDemoCopy(copy, company, visits = 2) {
  const visitLabel = `${visits} ${visits === 1 ? 'visit' : 'visits'}`;
  return Object.fromEntries(Object.entries(copy).map(([key, value]) => [key,
    value.split('{company}').join(company).split('{visitLimit}').join(visitLabel),
  ]));
}

export function createDemoCopy(store, registry) {
  async function key(brand, code = '') {
    if (!['sdwebdesign', 'slowebdesign'].includes(brand)) throw new Error('Unknown brand.');
    if (code && (!/^\d{6}$/.test(code) || (!registry.some(item => item.code === code) && !(store.hasProject && await store.hasProject(code))))) throw new Error('Unknown demo slot.');
    return `copy/${brand}/${code || 'defaults'}`;
  }
  return {
    async overrides(brand, code = '') { return await store.get(await key(brand, code), { type: 'json' }) || {}; },
    async get(brand, code = '') {
      const globalKey = await key(brand);
      const slotKey = code ? await key(brand, code) : null;
      const defaults = defaultDemoCopy(brand);
      const global = await store.get(globalKey, { type: 'json' });
      const local = slotKey ? await store.get(slotKey, { type: 'json' }) : null;
      return { ...defaults, ...global, ...local };
    },
    async save(brand, code, values) {
      const target = await key(brand, code);
      if (!values || typeof values !== 'object' || Array.isArray(values)) throw new Error('Invalid wording.');
      const clean = {};
      for (const [field, value] of Object.entries(values)) {
        if (!Object.prototype.hasOwnProperty.call(demoCopyFields, field) || typeof value !== 'string' || value.length > 2000 || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value)) throw new Error('Invalid wording field or text longer than 2,000 characters.');
        if (!value.trim() && field !== 'previewMessage') throw new Error('Only the optional welcome message can be blank.');
        clean[field] = value.trim();
      }
      await store.setJSON(target, clean);
    },
  };
}
