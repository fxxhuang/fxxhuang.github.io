'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { isSelectedPaper, isUnpublished, local, positionLines, sortedPapers, homepageNews, honorLines, bioText } = require('../home-view.js');
const root = path.resolve(__dirname, '..');
const contentDir = path.join(root, 'content');
const profile = JSON.parse(fs.readFileSync(path.join(contentDir, 'profile.json'), 'utf8'));
const siteDir = path.join(root, 'dist');
const outputDir = path.join(siteDir, 'content', 'generated');
fs.mkdirSync(outputDir, { recursive: true });
for (const entry of ['index.html', 'publications.html', 'blog.html', 'style.css', 'home-view.js', 'desktop.js', 'assets', 'content/profile.json', '.nojekyll']) {
  fs.cpSync(path.join(root, entry), path.join(siteDir, entry), { recursive: true });
}

// Classic scripts can load local siblings when the browser disallows file:// fetch.
const dataScript = '// Generated from ../profile.json for offline viewing.\n' +
  'window.homepageOfflineProfile = ' + JSON.stringify(profile, null, 2) + ';\n';
fs.writeFileSync(path.join(outputDir, 'profile-data.js'), dataScript);

function section(title, entries, separator = '\n') {
  return entries.length ? title + '\n' + entries.join(separator) : '';
}
function paperText(paper, preprintLabel) {
  const yearLabel = isUnpublished(paper) ? preprintLabel : paper.year;
  const venue = [paper.venue, yearLabel].filter(Boolean).join(', ');
  const reference = [venue, paper.award && `[${paper.award}]`].filter(Boolean).join(' ');
  return [paper.title, (paper.authors || []).join(', '), reference].filter(Boolean).join('\n');
}
const allPapers = sortedPapers(profile.papers || []).map(entry => entry.paper);
for (const lang of ['en', 'zh']) {
  const label = (zh, en) => lang === 'zh' ? zh : en;
  const translate = value => local(value, lang);
  const formatPaper = paper => paperText(paper, label('预印版', 'Preprint'));
  const selected = allPapers.filter(paper => isSelectedPaper(paper, profile)).map(formatPaper);
  const news = homepageNews(profile).filter(translate)
    .map(item => [item.date, translate(item)].filter(Boolean).join('  '));
  const text = [
    translate(profile.name),
    [...positionLines(profile, lang), bioText(profile.bio, lang)].filter(Boolean).join('\n'),
    section(label('教育经历', 'Education'), (profile.education || []).map(item =>
      [item.period, item, item.detail].map(translate).filter(Boolean).join('  '))),
    section(label('研究方向', 'Research interests'), (profile.interests || []).map(translate).filter(Boolean).map(topic => '• ' + topic)),
    section(label('联系方式', 'Contact'), [
      profile.email,
      profile.scholarUrl && 'Google Scholar  ' + profile.scholarUrl,
      ...(profile.links || []).filter(item => item?.url && translate(item.label)).map(item => translate(item.label) + '  ' + item.url)
    ].filter(Boolean)),
    section(label('新闻', 'News'), news),
    section(label('论文', 'Selected publications'), selected, '\n\n'),
    section(label('荣誉与奖项', 'Honors & Awards'), honorLines(profile.honors, lang).map(line => '• ' + line))
  ].filter(Boolean).join('\n\n');
  const suffix = lang === 'en' ? '.en.txt' : '.txt';
  fs.writeFileSync(path.join(outputDir, 'profile' + suffix), text + '\n');
  const publications = ['Publications', ...allPapers.map(formatPaper)].join('\n\n');
  fs.writeFileSync(path.join(outputDir, 'publications' + suffix), publications + '\n');
}
