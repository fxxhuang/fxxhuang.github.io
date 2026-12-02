'use strict';

(() => {
  const site = document.getElementById('site');
  const dialog = document.getElementById('detail-dialog');
  const heading = document.getElementById('dialog-heading');
  const content = document.getElementById('dialog-content');
  const closeButton = document.getElementById('close-dialog');
  const status = document.getElementById('load-status');
  const description = document.querySelector('meta[name="description"]');

  let profile;
  let language = 'en';
  let opener = null;
  const expandedLists = new Set();
  const requestedLanguage = new URLSearchParams(location.search).get('lang');
  try {
    if (localStorage.getItem('scholar-language') === 'zh') language = 'zh';
  } catch { /* Storage may be disabled for local documents. */ }
  if (requestedLanguage === 'en' || requestedLanguage === 'zh') language = requestedLanguage;
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
  if (status && language === 'zh') status.textContent = '正在读取资料…';

  function showLoadError() {
    if (!status) return;
    status.hidden = false;
    status.textContent = language === 'zh'
      ? '主页资料未能加载，请刷新重试。'
      : 'Could not load the profile. Refresh to try again.';
  }

  if (!site || !status || !dialog || !heading || !content || !closeButton || typeof HomeView === 'undefined') {
    showLoadError();
    return;
  }

  function readingPosition() {
    if (!profile || !scrollY) return null;
    const scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const threshold = scrollPadding + 1;
    let current = document.getElementById('main');
    if (current.getBoundingClientRect().top > threshold) return null;
    for (const element of site.querySelectorAll('.entries section[id], .paper-card[id]')) {
      if (element.getBoundingClientRect().top <= threshold) current = element;
    }
    return { id: current.id, offset: current.getBoundingClientRect().top };
  }

  function scrollToFragment(behavior) {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior });
  }

  function addListToggle(list, lang) {
    const extra = Array.from(list.children).slice(6);
    if (!extra.length) return;
    for (const row of extra) row.classList.add('list-extra');

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'list-toggle';
    button.setAttribute('aria-controls', list.id);
    const labels = lang === 'zh' ? ['展开全部', '收起'] : ['Show all', 'Show less'];
    function setExpanded(expanded) {
      list.classList.toggle('is-collapsed', !expanded);
      button.setAttribute('aria-expanded', String(expanded));
      button.textContent = expanded ? labels[1] : labels[0];
    }
    setExpanded(expandedLists.has(list.id));
    button.addEventListener('click', () => {
      const expand = !expandedLists.has(list.id);
      if (expand) expandedLists.add(list.id);
      else expandedLists.delete(list.id);
      setExpanded(expand);
    });
    list.after(button);
  }

  function render(data, lang) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new TypeError('Invalid profile');
    const page = HomeView.page(data, lang, document.body.dataset.page);

    const firstRender = !profile;
    const previous = readingPosition();
    const atBottom = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
    site.innerHTML = page.html;
    for (const list of site.querySelectorAll('#news-list, #honors-list')) addListToggle(list, lang);
    profile = data;
    language = lang;
    document.title = page.title;
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    if (description) description.content = page.description;
    status.hidden = true;
    if (firstRender) {
      scrollToFragment('instant');
    } else if (atBottom) {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
    } else if (previous) {
      const target = document.getElementById(previous.id);
      if (target) {
        const offset = target.getBoundingClientRect().top;
        window.scrollBy({ top: offset - previous.offset, behavior: 'instant' });
      }
    }
  }

  window.addEventListener('hashchange', () => scrollToFragment('auto'));

  function openDialog(button, title) {
    opener = button;
    heading.textContent = title;
    closeButton.setAttribute('aria-label', language === 'zh' ? '关闭' : 'Close');
    dialog.showModal();
    closeButton.focus({ preventScroll: true });
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.id === 'language') {
      render(profile, language === 'zh' ? 'en' : 'zh');
      document.getElementById('language')?.focus({ preventScroll: true });
      try { localStorage.setItem('scholar-language', language); } catch {}
      const url = new URL(location.href);
      url.searchParams.set('lang', language);
      try { history.replaceState(history.state, '', url); } catch { /* Some local files restrict history updates. */ }
    } else if (button === closeButton) {
      dialog.close();
    } else if (button.dataset.action === 'cv') {
      const cv = HomeView.cv(profile, language);
      content.innerHTML = cv.html;
      openDialog(button, cv.title);
    } else if (button.dataset.action === 'print') {
      window.print();
    } else if (button.dataset.citation !== undefined) {
      const index = Number(button.dataset.citation);
      const paper = profile.papers?.[index];
      if (!paper) return;
      const pre = document.createElement('pre');
      const code = document.createElement('code');
      code.textContent = HomeView.citation(paper, index);
      pre.append(code);
      content.replaceChildren(pre);
      openDialog(button, 'BibTeX');
    }
  });

  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });

  dialog.addEventListener('close', () => {
    opener?.focus({ preventScroll: true });
    opener = null;
  });

  function loadOfflineProfile() {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = './content/generated/profile-data.js';
      script.onload = () => resolve(window.homepageOfflineProfile);
      script.onerror = () => reject(new Error('Offline profile unavailable'));
      document.head.append(script);
    });
  }

  async function loadProfile() {
    if (location.protocol === 'https:' || location.protocol === 'http:') {
      try {
        const response = await fetch('./content/profile.json', { cache: 'no-cache' });
        if (response.ok) {
          render(await response.json(), language);
          return;
        }
      } catch { /* Fall back to the bundled profile if JSON cannot be loaded. */ }
    }
    try {
      render(await loadOfflineProfile(), language);
    } catch {
      showLoadError();
    }
  }

  void loadProfile();
})();
