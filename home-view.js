'use strict';

// The interactive page and the offline text edition share the same paper selection.
const HomeView = (() => {
  const iconPaths = {
    news: '<path fill="#a69aba" d="M2 3h15v13H2z"/><path fill="#f4ecd8" d="M1 2h15v13H1z"/><path fill="#725a7d" d="M3 4h11v2H3zM9 8h5v1H9zm0 3h5v1H9z"/><path fill="#dd8e9b" d="M3 8h4v4H3z"/>',
    books: '<path fill="#705b82" d="M1 4h4v12H1zm5-2h4v14H6zm5 3 4-1 3 11-4 1z"/><path fill="#a6cdb6" d="M1 4h3v11H1z"/><path fill="#e5c77c" d="M6 2h3v13H6z"/><path fill="#ce96ac" d="m11 5 3-1 3 10-3 1z"/>',
    chat: '<path fill="#334b47" d="M1 2h13v2h2v8h-2v2H9l-4 4v-4H1z"/><path fill="#9bc8af" d="M3 4h10v1h1v5h-2v2H8l-1 1v-1H3z"/><path fill="#456c60" d="M5 6h6v1H5zm0 3h4v1H5z"/>',
    trophy: '<path fill="#725a7d" d="M1 3h17v6h-2v2h-4v2h2v4H5v-4h2v-2H3V9H1z"/><path fill="#e5c77c" d="M5 2h9v6h-1v2h-3v4h3v2H6v-2h3v-4H6V8H5zM2 4h3v1H3v3h3v1H3V8H2zm12 0h3v4h-1v1h-3V8h3V5h-2z"/><path fill="#f4ecd8" d="M6 3h2v4H6z"/>'
  };
  function pixelIcon(name) {
    return '<svg class="pixel-icon" aria-hidden="true" width="19" height="19" viewBox="0 0 19 19" shape-rendering="crispEdges">' +
      iconPaths[name] + '</svg>';
  }

  function citation(p, index) {
    if (p.bibtex) return p.bibtex;
    const types = { article: 'article', journal: 'article', conference: 'inproceedings', inproceedings: 'inproceedings', incollection: 'incollection', book: 'book', techreport: 'techreport', phdthesis: 'phdthesis', mastersthesis: 'mastersthesis' };
    const type = types[p.type] || 'misc';
    const venueField = { article: 'journal', inproceedings: 'booktitle', incollection: 'booktitle', book: 'publisher', techreport: 'institution', phdthesis: 'school', mastersthesis: 'school' }[type] || 'howpublished';
    const fields = { title: p.title, author: (p.authors || []).filter(Boolean).join(' and '), [venueField]: p.venue, year: p.year, doi: p.doi, url: p.url };
    const lines = Object.entries(fields).filter(([,value]) => value).map(([key,value]) => '  ' + key + ' = {' + value + '}');
    return '@' + type + '{ref' + (p.year || '') + '_' + (index + 1) + ',\n' + lines.join(',\n') + '\n}';
  }

  function escape(value) {
    return String(value ?? '').replace(/[&<>"']/g, char =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }

  function local(value, lang) {
    return typeof value === 'string' ? value : value?.[lang] || value?.en || value?.zh || '';
  }

  function positionLines(profile, lang) {
    const role = local(profile.role, lang);
    const affiliation = local(profile.affiliation, lang);
    if (affiliation) return [role, affiliation].filter(Boolean);
    return role.split(/\s+·\s+/).filter(Boolean);
  }

  function link(text, url) {
    return '<a href="' + escape(url) + '">' + escape(text) + '</a>';
  }

  const bioLinkPattern = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g;

  function bioText(bio, lang) {
    return local(bio, lang).replace(bioLinkPattern, '$1').trim();
  }

  function bioParagraph(paragraph) {
    let offset = 0;
    let html = '';
    for (const match of paragraph.matchAll(bioLinkPattern)) {
      html += escape(paragraph.slice(offset, match.index)) + link(match[1], match[2]);
      offset = match.index + match[0].length;
    }
    return `<p>${html}${escape(paragraph.slice(offset))}</p>`;
  }

  const contactIcons = {
    email: '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="2" y="4.5" width="20" height="15" rx="2.5"/><path d="m3 6 8 6.2a1.6 1.6 0 0 0 2 0L21 6"/></g>',
    scholar: '<path d="M12 0 24 9.5l-5.1 4.1a7.9 7.9 0 0 0-13.8 0L0 9.5z"/><circle cx="12" cy="17.25" r="6.65"/>',
    github: '<path d="M12 .3a12 12 0 0 0-3.794 23.386c.6.111.82-.26.82-.578l-.016-2.234c-3.338.725-4.043-1.416-4.043-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.729.083-.729 1.205.085 1.839 1.237 1.839 1.237 1.07 1.833 2.807 1.303 3.492.996.108-.775.418-1.304.762-1.604-2.665-.304-5.466-1.332-5.466-5.931 0-1.31.468-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.5 11.5 0 0 1 12 6.1c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.654 1.652.243 2.873.119 3.176.77.84 1.234 1.911 1.234 3.221 0 4.61-2.805 5.624-5.478 5.922.43.372.814 1.103.814 2.222l-.015 3.293c0 .321.216.695.825.577A12 12 0 0 0 12 .3Z"/>',
    link: '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m10 13.5 4-4M8 14l-1 1a3.5 3.5 0 0 0 5 5l4-4a3.5 3.5 0 0 0 0-5M16 10l1-1a3.5 3.5 0 0 0-5-5l-4 4a3.5 3.5 0 0 0 0 5"/></g>'
  };

  function contactLink(icon, label, url, id) {
    const mark = Object.hasOwn(contactIcons, icon) ? contactIcons[icon] : contactIcons.link;
    const glyph = `<svg class="contact-icon" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${mark}</svg>`;
    return `<a${id ? ' id="' + escape(id) + '"' : ''} href="${escape(url)}" title="${escape(label)}" aria-label="${escape(label)}">${glyph}</a>`;
  }

  function section(id, headingId, heading, content, icon) {
    if (!content) return '';
    return `<section id="${id}" aria-labelledby="${headingId}">
        <h2 id="${headingId}">${icon ? pixelIcon(icon) : ''}${heading}</h2>
        ${content}
      </section>`;
  }

  function isOwner(author, profile) {
    return Boolean(author) && (author === profile.name?.en || author === profile.name?.zh);
  }

  function authorNames(names, profile) {
    return names.map(name => isOwner(name, profile) ? '<strong>' + escape(name) + '</strong>' : escape(name)).join(', ');
  }

  function educationList(profile, lang) {
    const items = (profile.education || []).filter(study => local(study, lang)).map(study => {
      const period = local(study.period, lang);
      const detail = local(study.detail, lang);
      return '<li>' + (period ? '<span class="study-period">' + escape(period) + '</span>' : '') +
        '<span>' + escape(local(study, lang)) + '</span>' +
        (detail ? '<span class="study-detail">' + escape(detail) + '</span>' : '') + '</li>';
    }).join('');
    return items && '<ul class="education-list">' + items + '</ul>';
  }

  function researchList(profile, lang) {
    const items = (profile.interests || []).map(item => local(item, lang)).filter(Boolean)
      .map(topic => '<li>' + escape(topic) + '</li>').join('');
    return items && '<ul class="research-list">' + items + '</ul>';
  }

  function isUnpublished(paper) {
    if (paper.status) return paper.status === 'unpublished';
    return ['misc', 'preprint', 'unpublished'].includes(paper.type);
  }

  function isSelectedPaper(paper, profile) {
    return Boolean(paper?.title) && !isUnpublished(paper) && isOwner(paper.authors?.[0], profile)
      && ['conference', 'inproceedings', 'journal', 'article'].includes(paper.type);
  }

  function sortedPapers(papers = []) {
    return papers.map((paper, index) => ({ paper, index }))
      .filter(({ paper }) => paper?.title)
      .sort((a, b) => Number(isUnpublished(a.paper)) - Number(isUnpublished(b.paper))
        || (Number(b.paper.year) || 0) - (Number(a.paper.year) || 0));
  }

  function paperCard(paper, index, profile, lang, yearAnchor = '') {
    const names = (paper.authors || []).filter(Boolean);
    let byline = '<p class="authors">' + authorNames(names, profile) + '</p>';
    if (names.length > 8) {
      const count = lang === 'zh' ? '共 ' + names.length + ' 位作者' : names.length + ' authors';
      byline = '<details class="authors"><summary>' + authorNames(names.slice(0, 2), profile) +
        ', … (' + count + ')</summary>' + byline + '</details>';
    }
    const actions = [
      paper.pdf && link('PDF', paper.pdf),
      paper.code && link(lang === 'zh' ? '代码' : 'Code', paper.code),
      `<button type="button" data-citation="${index}">BibTeX</button>`
    ].filter(Boolean).join('');
    const label = isUnpublished(paper) ? (lang === 'zh' ? '预印版' : 'Preprint') : paper.year;
    const year = label ? `<span class="year-chip"${yearAnchor ? ' id="' + escape(yearAnchor) + '"' : ''}>${escape(label)}</span>` : '';
    const award = paper.award ? ` <span class="paper-award" lang="en">[${escape(paper.award)}]</span>` : '';
    return `<article class="paper-card" id="paper-${index}">
      ${year ? '<div class="paper-marker">' + year + '</div>' : ''}
      <div><h3>${escape(paper.title)}</h3>${byline}
        ${paper.venue || award ? '<p class="venue">' + escape(paper.venue) + award + '</p>' : ''}
        <div class="paper-actions">${actions}</div>
      </div>
    </article>`;
  }

  function homepageNews(profile) {
    return [...(profile.news || [])]
      .sort((a, b) => String(b?.date || '').localeCompare(String(a?.date || '')));
  }

  function newsList(items, lang) {
    const rows = (items || []).filter(item => local(item, lang)).map(item => {
      const date = String(item.date || '');
      const time = date ? `<time class="date-chip" datetime="${escape(date)}">${escape(date.replaceAll('-', '.'))}</time>` : '';
      return `<li class="dated-row">${time}<p>${escape(local(item, lang))}</p></li>`;
    }).join('');
    return rows && `<ul id="news-list" class="dated-list">${rows}</ul>`;
  }

  function honorLines(items, lang) {
    return (items || []).flatMap(item => {
      const year = item?.year || String(item?.date || '').slice(0, 4);
      return (item?.titles || [item]).map(title => local(title, lang)).filter(Boolean)
        .map(title => year ? `${title} (${year})` : title);
    });
  }

  function honorItems(profile, lang) {
    return honorLines(profile.honors, lang).map(line => `<li>${escape(line)}</li>`).join('');
  }

  function profilePortrait(photo, name, lang) {
    const image = typeof photo === 'string' ? { src: photo } : photo;
    if (!image?.src) return '<div class="portrait-frame" aria-hidden="true"></div>';

    const size = image.width && image.height ? ` width="${escape(image.width)}" height="${escape(image.height)}"` : '';
    const crop = image.crop;
    const cropStyle = crop?.width > 0 && crop.height > 0 && image.width > 0
      ? ` style="--crop-ratio: ${Number(crop.width)} / ${Number(crop.height)}; --crop-width: ${100 * image.width / crop.width}%; --crop-left: ${-100 * crop.left / crop.width}%; --crop-top: ${-100 * crop.top / crop.height}%"`
      : '';
    const caption = local(image.caption, lang);
    const pin = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>';
    return `<figure class="profile-portrait">
      <div class="portrait-frame${cropStyle ? ' portrait-frame-cropped' : ''}"${cropStyle}><img src="${escape(image.src)}" alt="${escape(name)}"${size}></div>
      ${caption ? `<figcaption class="portrait-caption">${pin}<span>${escape(caption)}</span></figcaption>` : ''}
    </figure>`;
  }

  function home(profile, lang, publicationsUrl) {
    const t = (zh, en) => lang === 'zh' ? zh : en;
    const name = local(profile.name, lang);
    const bio = local(profile.bio, lang).split(/\r?\n\s*\r?\n/)
      .map(paragraph => paragraph.trim()).filter(Boolean).map(bioParagraph).join('');

    const works = sortedPapers(profile.papers);
    const papers = works.filter(({ paper }) => isSelectedPaper(paper, profile))
      .map(({ paper, index }) => paperCard(paper, index, profile, lang)).join('');
    const allPapers = works.length
      ? `<a class="button" id="all-publications" href="${publicationsUrl}">${t('查看全部论文', 'View all publications')}</a>` : '';
    const contacts = [];
    if (profile.email) contacts.push(contactLink('email', t('邮箱：', 'Email: ') + profile.email, 'mailto:' + profile.email, 'contact-email'));
    if (profile.scholarUrl) contacts.push(contactLink('scholar', 'Google Scholar', profile.scholarUrl));
    for (const item of profile.links || []) {
      const label = local(item?.label, lang);
      if (item?.url && label) contacts.push(contactLink(item.icon, label, item.url));
    }

    const honors = honorItems(profile, lang);
    const entries = [
      section('about', 'about-heading', t('个人简介', 'About me'), bio && `<div id="bio">${bio}</div>`, 'chat'),
      section('news', 'news-heading', t('新闻', 'News'), newsList(homepageNews(profile), lang), 'news'),
      section('pubs', 'pub-heading', t('精选论文', 'Selected publications'), (papers && '<div id="paper-list">' + papers + '</div>') + allPapers, 'books'),
      section('honors', 'honors-heading', t('荣誉与奖项', 'Honors & Awards'), honors && `<ul id="honors-list" class="honors-list">${honors}</ul>`, 'trophy')
    ].join('');
    const cvLabel = t('查看简历', 'View CV');
    const cvIcon = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3 1h7v1h1v1h1v1h1v11H3zm2 2v10h6V6H8V3zm1 4h4v1H6zm0 3h4v1H6z"/></svg>';
    let cvControl = '';
    if (profile.cvUrl) {
      cvControl = `<a class="button" href="${escape(profile.cvUrl)}">${cvIcon} ${cvLabel}</a>`;
    } else if (name) {
      cvControl = `<button class="button" type="button" data-action="cv">${cvIcon} ${cvLabel}</button>`;
    }
    const contactLinks = contacts.length ? '<div id="contact-links">' + contacts.join(' ') + '</div>' : '';
    const contact = section('contact', 'contact-heading', t('联系方式', 'Contact'), contactLinks);
    const positions = positionLines(profile, lang).map(line => '<p>' + escape(line) + '</p>').join('');
    return `<div class="sections">
        <aside class="sidebar" aria-label="${t('个人资料', 'Profile')}">
          <div class="profile-card">
            ${profilePortrait(profile.photo, name, lang)}
            <div class="profile-details">
              ${name ? '<h2 class="profile-name">' + escape(name) + '</h2>' : ''}
              ${positions}
              ${cvControl}
            </div>
          </div>
          ${section('education', 'education-heading', t('教育经历', 'Education'), educationList(profile, lang))}
          ${section('research', 'research-heading', t('研究方向', 'Research interests'), researchList(profile, lang))}
          ${contact}
        </aside>
        ${entries ? '<div class="entries" id="entries" tabindex="-1">' + entries + '</div>' : ''}
      </div>`;
  }

  function archive(profile, lang) {
    const destinations = new Map();
    const papers = sortedPapers(profile.papers).map(({ paper, index }) => {
      const year = String(paper.year || '');
      const preprint = isUnpublished(paper);
      const id = preprint ? 'preprints' : year && 'year-' + encodeURIComponent(year);
      let anchor = '';
      if (id && !destinations.has(id)) {
        anchor = id;
        destinations.set(id, preprint ? (lang === 'zh' ? '预印版' : 'Preprints') : year);
      }
      return paperCard(paper, index, profile, lang, anchor);
    }).join('');
    const yearLinks = Array.from(destinations, ([id, label]) => `<a href="#${id}">${escape(label)}</a>`).join('');
    const yearLabel = lang === 'zh' ? '年份' : 'Years';
    return `<div class="sections">
      ${yearLinks ? `<aside class="sidebar"><nav class="year-index" aria-label="${yearLabel}"><h2>${yearLabel}</h2>${yearLinks}</nav></aside>` : ''}
      <div class="entries archive" id="entries" tabindex="-1"><h1 lang="en">Publications</h1><div class="archive-list">${papers}</div></div>
    </div>`;
  }

  function page(profile, lang, route = 'home') {
    const t = (zh, en) => lang === 'zh' ? zh : en;
    const name = local(profile.name, lang);
    const role = positionLines(profile, lang).map(line => '<span>' + escape(line) + '</span>')
      .join('<span class="position-separator" aria-hidden="true"> · </span>');
    const pages = { home: 'Home', publications: 'Publications', blog: 'Blog' };
    const title = [name, route === 'home' ? t('学术主页', 'Academic homepage') : pages[route]].filter(Boolean).join(' · ');
    const url = key => './' + (key === 'home' ? 'index' : key) + '.html?lang=' + lang;
    const nav = Object.entries(pages).map(([key, label]) =>
      `<a href="${url(key)}"${key === route ? ' aria-current="page"' : ''} lang="en">${label}</a>`).join('');
    let body;
    if (route === 'publications') body = archive(profile, lang);
    else if (route === 'blog') body = '<div class="entries blog" id="entries" tabindex="-1"><h1 lang="en">Blog</h1></div>';
    else body = home(profile, lang, url('publications'));
    const nameTag = route === 'home' ? 'h1' : 'p';
    const art = profile.headerArt;
    const html = `<a class="skip" href="#main">${t('跳至正文', 'Skip to content')}</a>
    <header class="masthead">
      <div class="titlebar">
        <div class="masthead-identity">
          <p class="site-label">${t('学术主页', 'Academic homepage')}</p>
          <${nameTag} class="masthead-name"><a class="home-link" id="person-name" href="${url('home')}">${escape(name || pages.home)}</a></${nameTag}>
          ${role ? '<p class="masthead-role" id="role">' + role + '</p>' : ''}
        </div>
        ${art?.src ? `<img class="masthead-art" src="${escape(art.src)}" width="${escape(art.width)}" height="${escape(art.height)}" alt="${escape(local(art.alt, lang))}">` : ''}
      </div>
      <nav aria-label="${t('导航', 'Site navigation')}">${nav}
        <button id="language" type="button" aria-label="${t('Switch to English', '切换到中文')}">${t('EN', '中文')}</button>
      </nav>
    </header>
    <main class="profile-page" id="main" tabindex="-1">${body}
      ${name ? '<footer><span id="copyright">© ' + new Date().getFullYear() + ' ' + escape(name) + '</span></footer>' : ''}
    </main>`;
    const description = route === 'home' ? bioText(profile.bio, lang).split(/\r?\n/)[0] || title : title;
    return { title, description, html };
  }

  function cv(profile, lang) {
    const t = (zh, en) => lang === 'zh' ? zh : en;
    const title = local(profile.name, lang) + t(' · 简历', ' · CV');
    const header = [positionLines(profile, lang).join(' · '), profile.email].filter(Boolean).map(escape).join('<br>');
    const about = local(profile.about, lang);
    const topics = researchList(profile, lang);
    const studies = educationList(profile, lang);
    const papers = (profile.papers || []).filter(p => p?.title).map(p => {
      const venue = [p.venue, p.year].filter(Boolean).map(escape).join(' ');
      return '<li>' + [authorNames((p.authors || []).filter(Boolean), profile), escape(p.title), venue].filter(Boolean).join('. ') + '.</li>';
    }).join('');
    const honors = honorItems(profile, lang);
    const html = [
      header && '<p>' + header + '</p>',
      about && '<p>' + escape(about) + '</p>',
      topics && '<h3>' + t('研究方向', 'Research interests') + '</h3>' + topics,
      studies && '<h3>' + t('教育经历', 'Education') + '</h3>' + studies,
      honors && '<h3>' + t('荣誉与奖项', 'Honors &amp; Awards') + '</h3><ul class="honors-list">' + honors + '</ul>',
      papers && '<h3>' + t('论文', 'Publications') + '</h3><ol>' + papers + '</ol>',
      '<button type="button" class="button" data-action="print">' + t('打印 / 保存 PDF', 'Print / Save PDF') + '</button>'
    ].filter(Boolean).join('');
    return { title, html };
  }

  return { page, cv, citation, isSelectedPaper, isUnpublished, sortedPapers, local, positionLines, homepageNews, honorLines, bioText };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = HomeView;
