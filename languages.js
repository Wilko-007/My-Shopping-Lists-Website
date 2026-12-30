(() => {
  const languages = new Map([
    ['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['de', 'Deutsch'],
    ['it', 'Italiano'], ['pt', 'Português'], ['ar', 'العربية'], ['hi', 'हिन्दी'],
    ['zh-Hans', '简体中文'],
  ]);
  const current = new URL(location.href);
  const requested = current.searchParams.get('lang');
  const language = languages.has(requested) ? requested : 'en';
  const nav = document.createElement('nav');
  nav.className = 'site-languages';
  nav.setAttribute('aria-label', 'Choose a language');
  const list = document.createElement('ul');
  for (const [code, name] of languages) {
    const link = document.createElement('a');
    const url = new URL(current);
    if (code === 'en') url.searchParams.delete('lang');
    else url.searchParams.set('lang', code);
    link.href = url.href;
    link.lang = code;
    link.dir = 'auto';
    link.textContent = name;
    if (code === language) link.setAttribute('aria-current', 'true');
    const item = document.createElement('li');
    item.append(link);
    list.append(item);
  }
  nav.append(list);
  const skipLink = document.body.querySelector(':scope > .skip-link');
  if (skipLink) skipLink.after(nav);
  else document.body.prepend(nav);
  if (language === 'en') return;

  const translatedPaths = new Set([
    '/', '/app-help', '/delete-data', '/download', '/family-grocery-list', '/gift-budget-guide',
    '/household-budget-guide', '/join', '/privacy', '/shared-calendar-for-shift-workers',
    '/shared-shopping-list', '/shop-by-aisle', '/shopping-list-no-subscription', '/support',
    '/sync-guide', '/terms', '/wedding-gift-list', '/weekly-grocery-list',
    '/watch/barcode-scanning', '/watch/christmas-gift-tracking',
    '/watch/shift-worker-shopping-list', '/watch/wedding-gift-list',
  ]);

  const ignored = 'script, style, svg, code, noscript, .site-languages';
  const attributes = ['alt', 'title', 'aria-label', 'placeholder'];
  const keyFor = value => value.trim().replace(/\s+/g, ' ');

  async function translatePage() {
    const file = language === 'zh-Hans' ? 'zh' : language;
    const response = await fetch('/translations/' + file + '.json');
    if (!response.ok) throw new Error('Language unavailable');
    const dictionary = new Map(Object.entries(await response.json()));
    const translated = value => dictionary.get(keyFor(value)) || value;
    const translateText = node => {
      if (node.parentElement?.closest(ignored)) return;
      const raw = node.nodeValue;
      const output = translated(raw);
      if (output !== raw && output !== keyFor(raw)) node.nodeValue = raw.replace(/\S[\s\S]*\S|\S/, () => output);
    };

    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.title = translated(document.title);
    nav.setAttribute('aria-label', translated('Choose a language'));
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) translateText(node);
    for (const element of document.body.querySelectorAll(attributes.map(name => '[' + name + ']').join(','))) {
      if (element.closest(ignored)) continue;
      for (const attribute of attributes) {
        if (element.hasAttribute(attribute)) element.setAttribute(attribute, translated(element.getAttribute(attribute)));
      }
    }
    for (const link of document.querySelectorAll('a[href]')) {
      if (link.closest('.site-languages') || link.getAttribute('href').startsWith('#')) continue;
      const url = new URL(link.href, current);
      const path = url.pathname === '/index.html' ? '/' :
        url.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
      if (url.origin === current.origin && translatedPaths.has(path)) {
        url.searchParams.set('lang', language);
        link.href = url.href;
      }
    }
    for (const status of document.querySelectorAll('[role="status"], [aria-live], #status, #suggestion-status, #download-status')) {
      const observer = new MutationObserver(() => {
        for (const child of status.childNodes) {
          if (child.nodeType === Node.TEXT_NODE) translateText(child);
        }
      });
      observer.observe(status, { childList: true, characterData: true, subtree: true });
    }
  }
  translatePage().catch(() => { nav.querySelector('[aria-current]')?.removeAttribute('aria-current'); });
})();
