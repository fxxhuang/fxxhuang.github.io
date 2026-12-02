'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { isSelectedPaper, isUnpublished, local, positionLines, sortedPapers, homepageNews, honorLines, bioText } = require('../home-view.js');
const root = path.resolve(__dirname, '..');
const contentDir = path.join(root, 'content');
const profile = JSON.parse(fs.readFileSync(path.join(contentDir, 'profile.json'), 'utf8'));
const outputDir = path.join(contentDir, 'generated');
fs.mkdirSync(outputDir, { recursive: true });

// Classic scripts can load local siblings when the browser disallows file:// fetch.
const dataScript = '// Generated from ../profile.json for offline viewing.\n' +
  'window.homepageOfflineProfile = ' + JSON.stringify(profile, null, 2) + ';\n';
fs.writeFileSync(path.join(outputDir, 'profile-data.js'), dataScript);

const zh = value => local(value, 'zh');
function section(title, entries, separator = '\n') {
  return entries.length ? title + '\n' + entries.join(separator) : '';
}
function datedLines(items) {
  return (items || []).filter(item => zh(item)).map(item => [item.date, zh(item)].filter(Boolean).join('  '));
}
function paperText(paper) {
  const yearLabel = isUnpublished(paper) ? '预印版' : paper.year;
  const venue = [paper.venue, yearLabel].filter(Boolean).join(', ');
  const reference = [venue, paper.award && `[${paper.award}]`].filter(Boolean).join(' ');
  return [paper.title, (paper.authors || []).join(', '), reference].filter(Boolean).join('\n');
}
const allPapers = sortedPapers(profile.papers || []).map(entry => entry.paper);
const papers = allPapers.filter(paper => isSelectedPaper(paper, profile)).map(paperText);
const text = [
  zh(profile.name),
  [...positionLines(profile, 'zh'), bioText(profile.bio, 'zh')].filter(Boolean).join('\n'),
  section('教育经历', (profile.education || []).map(item => [zh(item.period), zh(item), zh(item.detail)].filter(Boolean).join('  '))),
  section('研究方向', (profile.interests || []).map(zh).filter(Boolean).map(topic => '• ' + topic)),
  section('联系方式', [
    profile.email,
    profile.scholarUrl && 'Google Scholar  ' + profile.scholarUrl,
    ...(profile.links || []).filter(item => item?.url && zh(item.label)).map(item => zh(item.label) + '  ' + item.url)
  ].filter(Boolean)),
  section('新闻', datedLines(homepageNews(profile))),
  section('论文', papers, '\n\n'),
  section('荣誉与奖项', honorLines(profile.honors, 'zh').map(line => '• ' + line))
].filter(Boolean).join('\n\n');
fs.writeFileSync(path.join(outputDir, 'profile.txt'), text + '\n');
const archive = ['Publications', ...allPapers.map(paperText)].join('\n\n');
fs.writeFileSync(path.join(outputDir, 'publications.txt'), archive + '\n');

// Both secondary pages share the home shell, scripts and relative asset paths.
const shell = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
function writePage(id, title, fallback) {
  const html = shell.replace('<!doctype html>', '<!doctype html>\n<!-- Generated from index.html by scripts/build.cjs. -->')
    .replace('<body data-page="home">', '<body data-page="' + id + '">')
    .replace(/<title>[^<]*<\/title>/, '<title>' + title + '</title>')
    .replace(/<section class="text-edition">[\s\S]*?<\/section>/, '<section class="text-edition">' + fallback + '</section>');
  fs.writeFileSync(path.join(root, id + '.html'), html);
}
writePage('publications', 'Publications', `
        <h1 lang="en">Publications</h1>
        <a href="./content/generated/publications.txt">打开全部论文文字版</a>
        <iframe src="./content/generated/publications.txt" title="全部论文文字版"></iframe>
      `);
writePage('blog', 'Blog', '<h1 lang="en">Blog</h1>');
