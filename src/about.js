import { $, el } from './dom.js';
import { LANGUAGES } from './reader.js';
import {
  ABOUT_COPY, PRIVACY_NOTICE, LICENSE_COPY, CREDIT_COPY, EDITION_LINKS, HORNER_ABOUT, SCRIPTURE_SOURCES
} from './interface.js';

function safeLink(text, url) {
  const target = new URL(url);
  if (target.protocol !== 'https:' || target.username || target.password) {
    throw new TypeError('Expected a public HTTPS link');
  }
  const a = el('a', text);
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

function projectLink() {
  const site = document.querySelector('link[rel="canonical"]').href;
  const link = safeLink(new URL(site).hostname, site);
  link.dir = 'ltr';
  return link;
}

function documentLink(text, path, name = path.replaceAll('/', '-')) {
  const a = el('a', text);
  a.download = name;
  a.href = path;
  return a;
}

export function renderPrivacyNotice(lang) {
  const { title, paragraphs } = PRIVACY_NOTICE[lang];
  $('privacyTitle').textContent = title;
  $('privacyDescription').replaceChildren(...paragraphs.map(text => el('p', text)));
}

export function renderProjectDescription(lang) {
  const c = ABOUT_COPY[lang],
    area = $('projectDescription');
  $('projectTitle').textContent = c.projectTitle;
  area.replaceChildren(el('p', c.aim), el('p', c.structure), el('p', c.scope));
  const website = el('p', '');
  website.append(projectLink());
  area.append(website);
  const repository = document.querySelector('meta[name="github-repository"]')?.content;
  if (repository) {
    const link = el('p', '');
    link.append(safeLink(c.repository, 'https://github.com/' + repository));
    area.append(link);
  }
}

// Isolate the English credit in right-to-left paragraphs.
function creditParagraph(text) {
  const paragraph = el('p', '');
  const [before, after] = text.split('365hoy Project');
  paragraph.append(document.createTextNode(before), el('bdi', '365hoy Project'), document.createTextNode(after));
  return paragraph;
}

function renderProjectLicense(lang) {
  const c = ABOUT_COPY[lang],
    d = LICENSE_COPY[lang],
    area = $('aboutLicense'),
    heading = el('h3', c.software);
  heading.id = 'projectLicenseTitle';
  area.replaceChildren(heading);
  const mit = el('p', '');
  mit.append(safeLink('MIT', 'https://opensource.org/license/mit'), document.createTextNode(' · '), documentLink(d.txt, 'LICENSE', 'LICENSE-MIT.txt'));
  area.append(mit, el('p', d.mit), el('h3', c.content));
  const cc = el('p', '');
  cc.append(
    el('bdi', '365hoy Project'), document.createTextNode(' · '),
    projectLink(), document.createTextNode(' · '),
    safeLink('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'),
    document.createTextNode(' · '),
    documentLink(d.txt, 'LICENSE-CONTENT', 'LICENSE-CC-BY-4.0.txt')
  );
  area.append(cc, creditParagraph(d.cc), el('p', d.scope));
  const g = CREDIT_COPY[lang];
  area.append(el('h3', g.brand), el('p', g.brandText), el('h3', g.guide), el('p', g.guideText));
  const guide = el('p', '');
  guide.append(documentLink(g.download, 'rights/ATTRIBUTION.txt', '365hoy-ATTRIBUTION.txt'));
  area.append(guide);
  const n = el('p', '');
  n.append(documentLink(d.combined + ' (.txt)', 'rights/NOTICES-AND-TERMS.txt', '365hoy-NOTICES-AND-TERMS.txt'));
  area.append(n, el('p', d.limits));
}

export function renderCredits(lang) {
  renderProjectLicense(lang);
  const area = $('aboutCredits'),
    d = LICENSE_COPY[lang];
  area.replaceChildren(el('h3', ABOUT_COPY[lang].editions));
  for (const l of LANGUAGES) {
    const source = SCRIPTURE_SOURCES[l],
      links = EDITION_LINKS[l],
      p = el('p', '', 'edition-credit');
    const title = safeLink(source.title, links.url);
    title.dir = 'auto';
    p.append(title);
    const meta = el('span', '', 'edition-meta');
    const separator = () => document.createTextNode(' · ');
    if (l === 'cop') {
      // The historical edition and original digitisation have separate terms.
      const copy = HORNER_ABOUT[lang] || HORNER_ABOUT.en;
      meta.append(
        safeLink(CREDIT_COPY[lang].pd, links.terms), separator(),
        el('span', copy.digitized), separator(),
        el('span', CREDIT_COPY[lang].digital), separator(),
        safeLink('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/')
      );
    } else {
      meta.append(safeLink(d[links.label] || links.label, links.terms),
        separator(), document.createTextNode(source.credit));
    }
    meta.append(separator(), documentLink(
      d.sourceRights, 'rights/edition-rights/' + l + '.txt', '365hoy-' + l + '-SOURCE-AND-RIGHTS.txt'
    ));
    p.append(meta);
    area.append(p);
  }
}
