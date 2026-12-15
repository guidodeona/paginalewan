/*
 * Pagina de Podcast: muestra el programa y sus episodios desde data/media.json.
 * Si no hay episodios se muestra un mensaje honesto en vez de contenido inventado.
 *
 * Formato de data/media.json:
 *   podcast: { show: { title, description, links: { youtube, spotify, apple, ... } },
 *              episodes: [{ title, description?, date: "AAAA-MM-DD", duration?, url, image?, cta? }] }
 * "cta" es el texto del link de la tarjeta (por defecto, "Escuchar").
 * Las imagenes tienen que ser del propio sitio (la CSP bloquea imagenes externas).
 */
(() => {
  'use strict';

  const scriptEl = document.currentScript;
  const BASE_PATH = scriptEl ? scriptEl.src.replace(/js\/podcast\.js.*$/, '') : '';

  const EMPTY_MESSAGE = 'El podcast está en camino. Seguinos en Instagram para enterarte apenas lancemos el primer episodio.';

  async function loadMedia() {
    try {
      const res = await fetch(BASE_PATH + 'data/media.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('no data');
      return await res.json();
    } catch (e) {
      return {};
    }
  }

  // ---- Helpers ------------------------------------------------------------

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Solo links https o rutas del propio sitio (evita javascript:, data:, etc.).
  function safeUrl(url) {
    if (!url || typeof url !== 'string') return '';
    if (/^https:\/\//i.test(url)) return url;
    if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//')) return '';
    return BASE_PATH + url.replace(/^\/+/, '');
  }

  function isExternal(url) { return /^https:\/\//i.test(url); }

  function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso + 'T12:00:00');
    if (isNaN(d)) return '';
    return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  const ARROW = '<svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true"><path d="M1 5h11.5M8 1l4.5 4L8 9" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const ICON_MIC = '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 11a7 7 0 0014 0M12 18v4M8 22h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  const PLATFORM_LABELS = {
    spotify: 'Spotify',
    youtube: 'YouTube',
    apple: 'Apple Podcasts',
    ivoox: 'iVoox',
    amazon: 'Amazon Music',
    rss: 'RSS',
  };

  // Tarjeta de un episodio. Si hay url, toda la tarjeta es un link.
  function cardHtml(item) {
    const url = safeUrl(item.url);
    const img = safeUrl(item.image);
    const meta = [formatDate(item.date), item.duration].filter(Boolean).map(esc).join(' · ');
    const media = img
      ? `<div class="media-card-thumb"><img src="${esc(img)}" alt="" loading="lazy"></div>`
      : `<div class="media-card-thumb media-card-thumb--icon">${ICON_MIC}</div>`;
    const body = `
      ${media}
      <div class="media-card-body">
        ${meta ? `<p class="media-card-meta">${meta}</p>` : ''}
        <h3 class="media-card-title">${esc(item.title)}</h3>
        ${item.description ? `<p class="media-card-desc">${esc(item.description)}</p>` : ''}
        ${url ? `<span class="media-card-cta">${esc(item.cta || 'Escuchar')} ${ARROW}</span>` : ''}
      </div>`;
    if (!url) return `<article class="media-card reveal">${body}</article>`;
    const ext = isExternal(url) ? ' target="_blank" rel="noopener"' : '';
    return `<a class="media-card reveal" href="${esc(url)}"${ext}>${body}</a>`;
  }

  function observeReveal(list) {
    const items = list.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    items.forEach((el) => observer.observe(el));
  }

  function sortByDateDesc(items) {
    return items.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }

  function renderShow(root, list, show) {
    if (!show.title) return;
    const platforms = Object.entries(show.links || {})
      .map(([key, href]) => ({ key, href: safeUrl(href) }))
      .filter((p) => p.href);

    const card = document.createElement('div');
    card.className = 'media-featured-card';
    card.innerHTML = `
      <div class="media-featured-icon">${ICON_MIC}</div>
      <div class="media-featured-text">
        <h2>${esc(show.title)}</h2>
        ${show.description ? `<p>${esc(show.description)}</p>` : ''}
      </div>
      ${platforms.length ? `<div class="media-platforms">${platforms.map((p, i) =>
        `<a href="${esc(p.href)}" target="_blank" rel="noopener" class="btn ${i === 0 ? 'btn-primary' : 'btn-outline'}">${esc(PLATFORM_LABELS[p.key] || p.key)} ${ARROW}</a>`
      ).join('')}</div>` : ''}`;
    root.insertBefore(card, list);
  }

  function renderEpisodes(list, episodes) {
    const valid = (Array.isArray(episodes) ? episodes : []).filter((e) => e && e.title);
    if (!valid.length) {
      list.innerHTML = `<p class="media-empty">${EMPTY_MESSAGE}</p>`;
      return;
    }
    list.innerHTML = sortByDateDesc(valid).map(cardHtml).join('');
    observeReveal(list);
  }

  async function init() {
    const root = document.querySelector('[data-podcast]');
    const list = root && root.querySelector('[data-podcast-episodes]');
    if (!list) return;
    const podcast = (await loadMedia()).podcast || {};
    renderShow(root, list, podcast.show || {});
    renderEpisodes(list, podcast.episodes);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
