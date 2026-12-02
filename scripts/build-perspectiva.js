// Regenera la página editorial y sus fichas estáticas a partir de archivo.json.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const section = '/desde-mi-perspectiva/';
const site = 'https://www.noticiascima.com';
const { portrait, portraitCredit, articles } = require('../desde-mi-perspectiva/archivo.json');
const author = 'Tata López';
const role = 'Directora de LBM Comunicaciones y fundadora de Premios CIMA';
const description = 'Columnas de Tata López sobre mercadeo, comunicación y la industria creativa venezolana.';
const dateFormat = new Intl.DateTimeFormat('es-VE', { dateStyle: 'long', timeZone: 'UTC' });
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = value => String(value).replace(/[&<>"']/g, char => entities[char]);
const localPath = article => article.internalPath || section + article.id + '/';
const hasBody = article => article.republicationApproved === true && article.body?.length > 0;
const fullText = article => Boolean(article.internalPath || hasBody(article));
const yearOf = article => article.date?.slice(0, 4) || String(article.year || '');
const verified = article => Boolean(article.date || article.sources?.length || fullText(article));

function dateLine(article) {
  if (article.date) {
    return `<time datetime="${esc(article.date)}">${dateFormat.format(new Date(article.date))}</time>`;
  }
  if (!article.year) return 'Año por confirmar';
  return `${article.year}${article.sources?.length ? '' : ' · año del manuscrito'}`;
}

function share(article) {
  const url = site + localPath(article);
  const whatsApp = encodeURIComponent(article.title + ' ' + url);
  const linkedin = encodeURIComponent(url);
  return `<div class="share" role="group" aria-label="Compartir ${esc(article.title)}">
      <a href="https://wa.me/?text=${whatsApp}" target="_blank" rel="noopener noreferrer" aria-label="Compartir ${esc(article.title)} por WhatsApp">WhatsApp</a>
      <a href="https://www.linkedin.com/sharing/share-offsite/?url=${linkedin}" target="_blank" rel="noopener noreferrer" aria-label="Compartir ${esc(article.title)} por LinkedIn">LinkedIn</a>
    </div>`;
}

function shell({ title, summary, route, home = false, indexable = true, article, content }) {
  const url = site + route;
  const person = {
    '@type': 'Person',
    name: author,
    url: site + section,
    jobTitle: role,
    sameAs: ['https://www.linkedin.com/in/tata-lopez/']
  };
  const schema = {
    '@context': 'https://schema.org',
    '@type': home ? 'CollectionPage' : fullText(article) ? 'Article' : 'WebPage',
    name: title,
    description: summary,
    url,
    ...(home ? { about: person } : { author: person }),
    ...(article?.date && fullText(article) ? { datePublished: article.date } : {})
  };

  return `<!doctype html>
<html lang="es-VE">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} · Noticias CIMA</title>
  <meta name="description" content="${esc(summary)}">
  ${indexable ? '' : '<meta name="robots" content="noindex, follow">'}
  <link rel="canonical" href="${esc(url)}">
  <meta property="og:site_name" content="Noticias CIMA">
  <meta property="og:locale" content="es_VE">
  <meta property="og:type" content="${home || !fullText(article) ? 'website' : 'article'}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(summary)}">
  <meta property="og:url" content="${esc(url)}">
  <meta property="og:image" content="${esc(site + portrait)}">
  <meta property="og:image:alt" content="Retrato de Tata López">
  <link rel="icon" type="image/png" href="/img/favicon-32.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800&amp;family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,500&amp;display=swap">
  <link rel="stylesheet" href="${section}editorial.css">
  <script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>
  ${home ? `<script src="${section}filtros.js" defer></script>` : ''}
</head>
<body>
  <a class="skip" href="#contenido">Ir al contenido</a>
  <header class="masthead"><div class="shell">
    <a class="brand" href="/" aria-label="Noticias CIMA, portada"><img src="/img/logo-cima-blanco.svg" alt="" width="36" height="36"><span>NOTICIAS <b>CIMA</b></span></a>
    <nav aria-label="Secciones"><a href="/">Portada</a><a href="/#articulos">Artículos</a><a href="${section}"${home ? ' aria-current="page"' : ''}>Desde mi perspectiva</a></nav>
  </div></header>
  <main id="contenido">
    ${content}
  </main>
  <footer class="site-footer"><div class="shell">
    <a href="/#etica">Ética y correcciones</a><p>© 2026 Noticias CIMA.</p>
  </div></footer>
</body>
</html>
`.replace(/^[ \t]+$/gm, '');
}

function readAction(article) {
  if (fullText(article)) return 'Leer artículo';
  return article.sources?.length ? 'Ver ficha y fuentes' : 'Ver ficha';
}

function card(article) {
  const href = esc(localPath(article));
  return `<article class="card" data-year="${yearOf(article) || 'sin-fecha'}" data-topic="${esc(article.topic)}">
      <div class="meta"><span>${esc(article.topic)}</span> · ${dateLine(article)}</div>
      <h3><a href="${href}">${esc(article.title)}</a></h3>
      <p>${esc(article.summary)}</p>
      <a class="action" href="${href}" aria-label="${readAction(article)}: ${esc(article.title)}">${readAction(article)}</a>
      ${share(article)}
    </article>`;
}

function homePage() {
  const sorted = articles.map((article, index) => ({ article, index }))
    .sort((a, b) => {
      const key = item => item.date || item.manuscriptDate || yearOf(item);
      return key(b.article).localeCompare(key(a.article)) || b.index - a.index;
    }).map(item => item.article);
  const featured = sorted.find(verified);
  const years = [...new Set(sorted.map(yearOf).filter(Boolean))];
  const topics = [...new Set(sorted.map(article => article.topic))].sort((a, b) => a.localeCompare(b, 'es'));
  return shell({
    title: 'Desde mi perspectiva · Tata López',
    summary: description,
    home: true,
    route: section,
    content: `<section class="hero shell" aria-labelledby="titulo">
      <div>
        <p class="eyebrow">Opinión</p>
        <h1 id="titulo">Desde mi<br><em>perspectiva</em></h1>
        <p class="byline">Por ${author}</p>
        <p class="bio">${role}. Escribe sobre mercadeo, comunicación y el trabajo de la industria creativa venezolana.</p>
      </div>
      <figure>
        <img src="${esc(portrait)}" alt="Retrato de Tata López" width="740" height="760" fetchpriority="high">
        <figcaption>Fotografía · ${esc(portraitCredit)}</figcaption>
      </figure>
    </section>
    <article class="featured shell" aria-labelledby="destacado">
      <div class="eyebrow">Artículo más reciente</div>
      <h2 id="destacado"><a href="${esc(localPath(featured))}">${esc(featured.title)}</a></h2>
      <div class="feature-details">
        <p>${esc(featured.summary)}</p>
        <a class="action" href="${esc(localPath(featured))}">${readAction(featured)}</a>
      </div>
    </article>
    <section id="archivo" class="archive shell" aria-labelledby="archivo-titulo">
      <div class="archive-head">
        <h2 id="archivo-titulo">Archivo de artículos</h2>
        <form id="filters" class="filters" aria-label="Filtrar el archivo" hidden>
          <label for="anio">Año<select id="anio" name="anio"><option value="">Todos</option>${years.map(year => `<option>${year}</option>`).join('')}${sorted.some(article => !yearOf(article)) ? '<option value="sin-fecha">Por confirmar</option>' : ''}</select></label>
          <label for="tema">Temática<select id="tema" name="tema"><option value="">Todas</option>${topics.map(topic => `<option>${esc(topic)}</option>`).join('')}</select></label>
        </form>
      </div>
      <p class="results" id="results" role="status">${sorted.length} artículos</p>
      <p class="empty" id="empty" hidden>No hay artículos con estos filtros.</p>
      <div class="archive-list">${sorted.map(card).join('\n')}</div>
    </section>`
  });
}

function articlePage(article) {
  const sources = article.sources || [];
  return shell({
    title: article.title,
    summary: article.summary,
    route: localPath(article),
    indexable: verified(article),
    article,
    content: `<article class="reader">
      <a class="back" href="${section}#archivo">Volver al archivo</a>
      <header>
        <p class="eyebrow">Opinión · ${esc(article.topic)}</p>
        <h1>${esc(article.title)}</h1>
        ${article.subtitle ? `<p class="subtitle">${esc(article.subtitle)}</p>` : ''}
        <p class="summary">${esc(article.summary)}</p>
        <p class="byline">Por <a href="${section}">${author}</a></p>
        <p class="meta">${role} · ${dateLine(article)}</p>
        ${share(article)}
      </header>
      ${hasBody(article) ? `<div class="prose">${article.body.map(block => block.heading ? `<h2>${esc(block.heading)}</h2>` : `<p>${esc(block.text)}</p>`).join('\n')}</div>` : ''}
      ${sources.length ? `<section class="sources" aria-labelledby="fuentes">
        <h2 id="fuentes">${sources.length === 1 ? 'Publicación original' : 'Publicaciones del artículo'}</h2>
        <ul>${sources.map(source => `<li><a href="${esc(source.url)}">${esc(source.name)}</a></li>`).join('')}</ul>
      </section>` : ''}
      ${hasBody(article) || sources.length ? '' : '<p class="note">El enlace a la publicación original está por confirmar.</p>'}
    </article>`
  });
}

function sitemapEntries() {
  const indexable = articles.filter(article => !article.internalPath && verified(article));
  return [section, ...indexable.map(localPath)].map(route => `<url><loc>${site + route}</loc></url>`);
}

function build() {
  const paths = new Set();
  for (const article of articles) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.id) || paths.has(localPath(article))) {
      throw new Error(`Ruta inválida o duplicada: ${article.id}`);
    }
    paths.add(localPath(article));
    if (article.body && !hasBody(article)) throw new Error(`Falta autorización: ${article.id}`);
  }
  fs.writeFileSync(path.join(root, section, 'index.html'), homePage());
  for (const article of articles.filter(article => !article.internalPath)) {
    const dir = path.join(root, localPath(article));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), articlePage(article));
  }
  const sitemapFile = path.join(root, 'sitemap.xml');
  const sitemap = fs.readFileSync(sitemapFile, 'utf8')
    .split('\n').filter(line => !line.includes(`<loc>${site + section}`)).join('\n');
  fs.writeFileSync(sitemapFile, sitemap.replace('</urlset>', sitemapEntries().join('\n') + '\n</urlset>'));
  console.log(`Archivo editorial: ${articles.length} artículos, ${articles.filter(fullText).length} con lectura íntegra.`);
}

if (require.main === module) build();
module.exports = { sitemapEntries };
