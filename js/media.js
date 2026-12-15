/*
 * Pagina de Multimedia: pestañas accesibles (Videos/Podcast/Galeria/Recursos)
 * + datos cargados desde data/media.json. Si una lista esta vacia se muestra
 * un mensaje honesto en vez de contenido inventado.
 *
 * Formato de data/media.json:
 *   podcast:   { show: { title, description, links: { spotify, youtube, apple, ... } },
 *                episodes: [{ title, description, date: "AAAA-MM-DD", duration, url, image? }] }
 *   videos:    [{ title, description?, date?, duration?, url, image? }]
 *   resources: [{ title, description?, label? (ej. "PDF"), url, download?: true }]
 *   gallery:   [{ src, alt }]
 * Las imagenes tienen que ser del propio sitio (la CSP bloquea imagenes externas).
 */
(() => {
  'use strict';

  const scriptEl = document.currentScript;
  const BASE_PATH = scriptEl ? scriptEl.src.replace(/js\/media\.js.*$/, '') : '';

  const EMPTY_MESSAGES = {
    videos: 'Todavía no subimos videos propios a esta sección. Mientras tanto, mirá el canal completo en YouTube.',
    podcast: 'El podcast está en camino. Seguinos en Instagram para enterarte apenas lancemos el primer episodio.',
    resources: 'Todavía no hay materiales para descargar. Pronto vamos a sumar guías y documentos.',
  };

  async function loadMedia() {
    try {
      const res = await fetch(BASE_PATH + 'data/media.json');
      if (!res.ok) throw new Error('no data');
      return await res.json();
    } catch (e) {
      return { videos: [], podcast: {}, gallery: [], resources: [] };
    }
  }

  function renderEmpty(list, key) {
    list.innerHTML = `<p class="media-empty">${EMPTY_MESSAGES[key] || 'Todavía no hay contenido acá.'}</p>`;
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

  const ICONS = {
    podcast: '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 11a7 7 0 0014 0M12 18v4M8 22h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    videos: '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 9.5l6 2.5-6 2.5z" fill="currentColor"/></svg>',
    resources: '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h8l5 5v13a2 2 0 01-2 2H6a2 2 0 01-2-2V4a2 2 0 012-2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M14 2v5h5M8 13h8M8 17h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  };

  const PLATFORM_LABELS = {
    spotify: 'Spotify',
    youtube: 'YouTube',
    apple: 'Apple Podcasts',
    ivoox: 'iVoox',
    amazon: 'Amazon Music',
    rss: 'RSS',
  };

  /*
   * Tarjeta generica. item: { title, description, date, duration, url,
   * image, label }. Si hay url, toda la tarjeta es un link.
   */
  function cardHtml(kind, item) {
    const url = safeUrl(item.url);
    const img = safeUrl(item.image);
    const meta = [formatDate(item.date), item.duration, item.label].filter(Boolean).map(esc).join(' · ');
    const media = img
      ? `<div class="media-card-thumb"><img src="${esc(img)}" alt="" loading="lazy"></div>`
      : `<div class="media-card-thumb media-card-thumb--icon media-card-thumb--${kind}">${ICONS[kind] || ''}</div>`;
    const body = `
      ${media}
      <div class="media-card-body">
        ${meta ? `<p class="media-card-meta">${meta}</p>` : ''}
        <h3 class="media-card-title">${esc(item.title)}</h3>
        ${item.description ? `<p class="media-card-desc">${esc(item.description)}</p>` : ''}
        ${url ? `<span class="media-card-cta">${esc(item.cta || (kind === 'resources' ? 'Ver material' : kind === 'podcast' ? 'Escuchar' : 'Ver video'))} ${ARROW}</span>` : ''}
      </div>`;
    if (!url) return `<article class="media-card reveal">${body}</article>`;
    const ext = isExternal(url) ? ' target="_blank" rel="noopener"' : '';
    const dl = item.download && !isExternal(url) ? ' download' : '';
    return `<a class="media-card reveal" href="${esc(url)}"${ext}${dl}>${body}</a>`;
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

  function renderCards(list, kind, items) {
    const valid = (Array.isArray(items) ? items : []).filter((i) => i && i.title);
    if (!valid.length) { renderEmpty(list, kind); return; }
    const ordered = kind === 'resources' ? valid : sortByDateDesc(valid);
    list.innerHTML = ordered.map((item) => cardHtml(kind, item)).join('');
    observeReveal(list);
  }

  /*
   * Podcast: acepta el formato nuevo { show: {...}, episodes: [...] } o un
   * array de episodios (formato viejo). La tarjeta del programa, con los
   * links a cada plataforma, va arriba de la lista de episodios.
   */
  function renderPodcast(list, podcast) {
    const data = Array.isArray(podcast) ? { episodes: podcast } : (podcast || {});
    const show = data.show || {};
    const panel = list.closest('.media-panel');
    const prev = panel && panel.querySelector('.media-featured-card--podcast');
    if (prev) prev.remove();

    const platforms = Object.entries(show.links || {})
      .map(([key, href]) => ({ key, href: safeUrl(href) }))
      .filter((p) => p.href);

    if (show.title && panel) {
      const card = document.createElement('div');
      card.className = 'media-featured-card media-featured-card--podcast';
      card.innerHTML = `
        <div class="media-featured-icon media-featured-icon--podcast">${ICONS.podcast}</div>
        <div class="media-featured-text">
          <h3>${esc(show.title)}</h3>
          ${show.description ? `<p>${esc(show.description)}</p>` : ''}
        </div>
        ${platforms.length ? `<div class="media-platforms">${platforms.map((p, i) =>
          `<a href="${esc(p.href)}" target="_blank" rel="noopener" class="btn ${i === 0 ? 'btn-primary' : 'btn-outline'}">${esc(PLATFORM_LABELS[p.key] || p.key)} ${ARROW}</a>`
        ).join('')}</div>` : ''}`;
      panel.insertBefore(card, list);
    }

    renderCards(list, 'podcast', data.episodes);
  }

  function renderGallery(list, items) {
    if (!items.length) { renderEmpty(list, 'gallery'); return; }
    list.innerHTML = '';
    items.forEach((item) => {
      const fig = document.createElement('button');
      fig.type = 'button';
      fig.className = 'media-gallery-item reveal';
      fig.innerHTML = `<img src="${BASE_PATH}${item.src}" alt="${item.alt.replace(/"/g, '&quot;')}" loading="lazy">`;
      fig.addEventListener('click', () => openLightbox(BASE_PATH + item.src, item.alt));
      list.appendChild(fig);
    });
    observeReveal(list);
  }

  function openLightbox(src, alt) {
    const lightbox = document.querySelector('[data-lightbox]');
    const img = lightbox.querySelector('[data-lightbox-img]');
    img.src = src;
    img.alt = alt;
    lightbox.hidden = false;
    document.body.classList.add('lightbox-open');
    lightbox.querySelector('[data-lightbox-close]').focus();
  }

  function closeLightbox() {
    const lightbox = document.querySelector('[data-lightbox]');
    lightbox.hidden = true;
    lightbox.querySelector('[data-lightbox-img]').src = '';
    document.body.classList.remove('lightbox-open');
  }

  function initLightbox() {
    const lightbox = document.querySelector('[data-lightbox]');
    if (!lightbox) return;
    lightbox.querySelector('[data-lightbox-close]').addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
    });
  }

  function initTabs() {
    const tabs = Array.from(document.querySelectorAll('.media-tab'));
    if (!tabs.length) return;

    function activate(tab) {
      tabs.forEach((t) => {
        const selected = t === tab;
        t.setAttribute('aria-selected', String(selected));
        t.tabIndex = selected ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !selected;
      });
      tab.focus();
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (e) => {
        let target = null;
        if (e.key === 'ArrowRight') target = tabs[(index + 1) % tabs.length];
        else if (e.key === 'ArrowLeft') target = tabs[(index - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') target = tabs[0];
        else if (e.key === 'End') target = tabs[tabs.length - 1];
        if (target) { e.preventDefault(); activate(target); }
      });
    });
  }

  function initHashTab() {
    const map = { recursos: 'tab-resources', videos: 'tab-videos', podcast: 'tab-podcast', galeria: 'tab-gallery' };
    function applyHash() {
      const id = map[window.location.hash.replace('#', '')];
      const tab = id && document.getElementById(id);
      if (tab) tab.click();
    }
    applyHash();
    window.addEventListener('hashchange', applyHash);
  }

  async function init() {
    initTabs();
    initLightbox();
    initHashTab();

    const galleryListEarly = document.querySelector('[data-media-list="gallery"]');
    if (galleryListEarly) {
      galleryListEarly.innerHTML = '<div class="skeleton media-gallery-item"></div>'.repeat(6);
    }

    const data = await loadMedia();

    const videoList = document.querySelector('[data-media-list="videos"]');
    if (videoList) renderCards(videoList, 'videos', data.videos);

    const podcastList = document.querySelector('[data-media-list="podcast"]');
    if (podcastList) renderPodcast(podcastList, data.podcast);

    const galleryList = document.querySelector('[data-media-list="gallery"]');
    if (galleryList) renderGallery(galleryList, data.gallery || []);

    const resourcesList = document.querySelector('[data-media-list="resources"]');
    if (resourcesList) renderCards(resourcesList, 'resources', data.resources);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
