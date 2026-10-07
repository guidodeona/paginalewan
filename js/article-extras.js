/*
 * Extras de cada articulo:
 * - Botones para compartir (WhatsApp, X, Facebook, copiar link y, en el
 *   celular, el menu nativo de compartir). Van arriba, junto al "me gusta",
 *   y abajo, al terminar de leer.
 * - "Segui leyendo": hasta 3 notas relacionadas antes de los comentarios
 *   (primero las de la misma tematica, despues las mas recientes).
 *
 * No carga nada de terceros: los botones son links comunes a cada red, que
 * se abren recien cuando la persona hace clic (sin scripts ni cookies de
 * Facebook/X en el sitio).
 */
(() => {
  'use strict';

  const scriptEl = document.currentScript;
  const BASE_PATH = scriptEl ? scriptEl.src.replace(/js\/article-extras\.js.*$/, '') : '';
  const MAX_RELATED = 3;

  const ICONS = {
    whatsapp: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2A9.8 9.8 0 003.6 17l-1.4 4.8 4.9-1.3A9.8 9.8 0 1012 2.2zm0 17.8a8 8 0 01-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1112 20zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 01-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 00-.6.3 2.7 2.7 0 00-.9 2 4.7 4.7 0 001 2.5 10.8 10.8 0 004.2 3.7c1.5.7 2.2.7 3 .6a2.6 2.6 0 001.7-1.2 2.1 2.1 0 00.1-1.2c0-.1-.2-.2-.4-.3z" fill="currentColor"/></svg>',
    x: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L1.9 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z" fill="currentColor"/></svg>',
    facebook: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4a20 20 0 00-2.2-.1c-2.2 0-3.7 1.3-3.7 3.8v2.3H8v3h2.5V21h3z" fill="currentColor"/></svg>',
    link: '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.5 4.5 0 006.4 0l3-3a4.5 4.5 0 00-6.4-6.4l-1.2 1.2M14 10a4.5 4.5 0 00-6.4 0l-3 3a4.5 4.5 0 006.4 6.4l1.2-1.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    share: '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="18" cy="19" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4" stroke="currentColor" stroke-width="2"/></svg>',
  };

  // La URL publica (canonical) y no location.href: asi el link compartido es
  // siempre el del sitio publicado, sin parametros ni anclas.
  function pageUrl() {
    const canonical = document.querySelector('link[rel="canonical"]');
    return canonical ? canonical.href : window.location.href.split('#')[0];
  }

  function pageTitle() {
    const h1 = document.querySelector('.article-title');
    return h1 ? h1.textContent.trim() : document.title;
  }

  function shareLink(className, href, label, icon) {
    const a = document.createElement('a');
    a.className = `share-btn ${className}`;
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.setAttribute('aria-label', label);
    a.title = label;
    a.innerHTML = icon;
    return a;
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      // Navegadores viejos o sin permiso: copia con un campo temporal.
      const input = document.createElement('textarea');
      input.value = text;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      const ok = document.execCommand('copy');
      input.remove();
      return ok;
    }
  }

  function buildShareBar(variant) {
    const url = pageUrl();
    const title = pageTitle();
    const u = encodeURIComponent(url);

    const bar = document.createElement('div');
    bar.className = `share-bar share-bar--${variant}`;
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Compartir esta nota');

    const label = document.createElement('span');
    label.className = 'share-bar-label';
    label.textContent = variant === 'end' ? '¿Te gustó? Compartila' : 'Compartir';
    bar.appendChild(label);

    const buttons = document.createElement('div');
    buttons.className = 'share-bar-buttons';
    buttons.appendChild(shareLink('share-btn--whatsapp', `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`, 'Compartir por WhatsApp', ICONS.whatsapp));
    buttons.appendChild(shareLink('share-btn--x', `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${u}`, 'Compartir en X', ICONS.x));
    buttons.appendChild(shareLink('share-btn--facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`, 'Compartir en Facebook', ICONS.facebook));

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'share-btn share-btn--copy';
    copyBtn.setAttribute('aria-label', 'Copiar el link de la nota');
    copyBtn.title = 'Copiar link';
    copyBtn.innerHTML = ICONS.link;
    buttons.appendChild(copyBtn);

    // Menu nativo (Instagram, Telegram, etc.), sobre todo en el celular.
    if (navigator.share) {
      const nativeBtn = document.createElement('button');
      nativeBtn.type = 'button';
      nativeBtn.className = 'share-btn share-btn--native';
      nativeBtn.setAttribute('aria-label', 'Más opciones para compartir');
      nativeBtn.title = 'Más opciones';
      nativeBtn.innerHTML = ICONS.share;
      nativeBtn.addEventListener('click', () => {
        navigator.share({ title, url }).catch(() => { /* la persona cancelo */ });
      });
      buttons.appendChild(nativeBtn);
    }
    bar.appendChild(buttons);

    const feedback = document.createElement('span');
    feedback.className = 'share-bar-feedback';
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-live', 'polite');
    bar.appendChild(feedback);

    let timer = null;
    copyBtn.addEventListener('click', async () => {
      const ok = await copyToClipboard(url);
      feedback.textContent = ok ? '¡Link copiado!' : 'No se pudo copiar el link';
      clearTimeout(timer);
      timer = setTimeout(() => { feedback.textContent = ''; }, 2500);
    });

    return bar;
  }

  // --- Segui leyendo -------------------------------------------------------
  async function loadArticles() {
    try {
      const res = await fetch(BASE_PATH + 'data/articles.json');
      if (!res.ok) throw new Error('no data');
      return (await res.json()).articles || [];
    } catch (e) {
      return [];
    }
  }

  function categoriesOf(article) {
    return [article.category, ...(article.secondaryCategories || [])];
  }

  function pickRelated(articles, currentId) {
    const current = articles.find((a) => a.id === currentId);
    const others = articles
      .filter((a) => a.id !== currentId)
      .sort((a, b) => b.publishDate.localeCompare(a.publishDate));
    if (!current) return others.slice(0, MAX_RELATED);
    const mine = categoriesOf(current);
    const sameTopic = others.filter((a) => categoriesOf(a).some((c) => mine.includes(c)));
    const rest = others.filter((a) => !sameTopic.includes(a));
    return [...sameTopic, ...rest].slice(0, MAX_RELATED);
  }

  function formatDate(iso) {
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function buildCard(article) {
    const card = document.createElement('article');
    card.className = 'card';

    const thumb = document.createElement('a');
    thumb.className = 'card-thumb';
    thumb.href = BASE_PATH + article.url;
    thumb.tabIndex = -1;
    thumb.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img');
    img.src = BASE_PATH + article.image;
    img.alt = '';
    img.loading = 'lazy';
    img.width = 900;
    img.height = 600;
    thumb.appendChild(img);
    const tag = document.createElement('span');
    tag.className = `card-tag card-tag--${article.categoryColor || 'pink'}`;
    tag.textContent = article.category;
    thumb.appendChild(tag);
    card.appendChild(thumb);

    const body = document.createElement('div');
    body.className = 'card-body';
    const date = document.createElement('p');
    date.className = 'card-date';
    date.textContent = `${formatDate(article.publishDate)} · ${article.readingMinutes} min`;
    body.appendChild(date);
    const h3 = document.createElement('h3');
    h3.textContent = article.title;
    body.appendChild(h3);
    const link = document.createElement('a');
    link.className = 'card-link';
    link.href = BASE_PATH + article.url;
    link.innerHTML = 'Leer nota <svg width="12" height="9" viewBox="0 0 14 10" aria-hidden="true"><path d="M1 5h11.5M8 1l4.5 4L8 9" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    body.appendChild(link);
    card.appendChild(body);
    return card;
  }

  async function renderRelated(articleId) {
    const comments = document.querySelector('.comments-section');
    const anchor = comments || document.querySelector('main article');
    if (!anchor) return;
    const related = pickRelated(await loadArticles(), articleId);
    if (!related.length) return;

    const section = document.createElement('section');
    section.className = 'related-section';
    section.setAttribute('aria-labelledby', 'relatedTitle');
    const container = document.createElement('div');
    container.className = 'container';
    const h2 = document.createElement('h2');
    h2.id = 'relatedTitle';
    h2.className = 'related-title';
    h2.textContent = 'Seguí leyendo';
    container.appendChild(h2);
    const grid = document.createElement('div');
    grid.className = 'topics-cards related-cards';
    related.forEach((a) => grid.appendChild(buildCard(a)));
    container.appendChild(grid);
    section.appendChild(container);

    if (comments) comments.insertAdjacentElement('beforebegin', section);
    else anchor.insertAdjacentElement('afterend', section);
  }

  function init() {
    const meta = document.querySelector('[data-article-id]');
    if (!meta) return;

    const likeBar = document.querySelector('.article-like-bar');
    if (likeBar) likeBar.insertAdjacentElement('afterend', buildShareBar('top'));

    const endBlock = document.querySelector('.article-share');
    if (endBlock) endBlock.insertAdjacentElement('afterbegin', buildShareBar('end'));

    renderRelated(meta.getAttribute('data-article-id'));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
