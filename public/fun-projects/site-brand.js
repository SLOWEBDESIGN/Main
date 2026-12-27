'use strict';

(() => {
  const host = location.hostname.replace(/^www\\./i, '').toLowerCase();
  const isSanDiego = host === 'sdwebdesign.tech';
  const studio = isSanDiego ? 'San Diego Web Design' : 'SLO Web Design';
  window.SLO_PUBLIC_STUDIO_NAME = studio;
  if (!isSanDiego) return;

  document.documentElement.dataset.studio = 'sdwebdesign';
  document.title = 'Fun Projects | ' + studio;
  const link = document.querySelector('.atelier-brand');
  if (link) {
    link.setAttribute('aria-label', studio + ' home');
    const wordmark = link.querySelector(':scope > span:last-of-type');
    if (wordmark) {
      wordmark.replaceChildren('SAN DIEGO');
      const suffix = document.createElement('small');
      suffix.textContent = 'WEB DESIGN';
      wordmark.append(suffix);
    }
  }
  const back = document.querySelector('.mast > .home');
  if (back) back.lastChild.replaceWith(document.createTextNode(' Back to San Diego'));
  const instructions = document.querySelector('link[rel="describedby"]');
  if (instructions) instructions.href = 'llms-sd.txt';
})();
