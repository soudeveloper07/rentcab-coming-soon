/* =========================================================
   RentCab.online – Blog
   Posts are written in the admin panel (adminbooking/blog-panel.html) and stored
   in the Supabase table "blog_posts". This file shows them on:
     index.html (slider), blog.html (list), blog-details.html (sidebar)
     and one article: /post/<slug>, a real page with its own share preview, made by the
     Supabase function "publish-blog-page" from blog-post.html. Until that page is ready,
     blog-post.html?post=<slug> shows the same article.
   If Supabase cannot be reached, the pages keep showing the older articles.
   The admin panel also loads this file, only for RCBlog.clean().
   ========================================================= */
(function () {
  'use strict';

  const SUPABASE_URL = 'https://wjimwgfapjqobzamaxxk.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_GNUAc68UgGSO2sMgiwHkiw_bKXAgiia';   // public key: visitors can only read published posts
  const SITE = 'https://rentcab.online/';
  const PHOTOS = 'assets/images/photos/';
  const DEFAULT_COVER = PHOTOS + 'cab-on-road.jpg';
  const PER_PAGE = 8;        // blog.html
  const HOME_CARDS = 8;      // home page slider

  // Articles from before the admin panel (the home page cards are in index.html).
  const OLD_POSTS = [
    { title: 'NJP to Darjeeling by Cab: Route, Fare & Best Stops', date: '2026-12-02', category: 'Travel Guide', cover: 'darjeeling.jpg', excerpt: 'Everything you need for the hill drive: the Rohini vs Pankhabari roads, the best photo stops and what to pack.' },
    { title: 'Kolkata to Digha Road Trip: Travel Time, Toll & Food Stops', date: '2026-11-24', category: 'Road Trips', cover: 'beach.jpg', excerpt: 'Plan the perfect beach weekend with the best departure time, toll plazas and the famous Kolaghat food stops.' },
    { title: 'One-Day Kolkata Sightseeing by Cab: The Perfect 8-Hour Plan', date: '2026-11-15', category: 'Kolkata', cover: 'victoria-memorial.jpg', excerpt: 'Victoria Memorial, Howrah Bridge, Dakshineswar and Park Street, all in one day with a local cab package.' },
    { title: 'Planning a North Bengal & Sikkim Tour by Car', date: '2026-11-06', category: 'Travel Guide', cover: 'himalaya.jpg', excerpt: 'A 6-day itinerary covering Darjeeling, Kalimpong and Gangtok, with cab fares, permits and tips.' },
    { title: 'Airport Transfer Tips: Never Miss a Flight from Kolkata', date: '2026-10-28', category: 'Tips', cover: 'vidyasagar-setu.jpg', excerpt: 'How early to leave from different parts of the city, the traffic hotspots and why pre-booking a cab helps.' },
    { title: 'Sedan or SUV? Choosing the Right Cab for Your Family Trip', date: '2026-10-19', category: 'Tips', cover: 'suv-outstation.jpg', excerpt: 'Seats, luggage space, hill roads and budget: a simple guide to picking the right car for your group.' }
  ].map((p) => ({ ...p, cover: PHOTOS + p.cover, tags: [], url: 'blog-details.html' }));
  const OLD_TAGS = ['Kolkata', 'Digha', 'Darjeeling', 'Outstation', 'Airport', 'Family Trip', 'Sikkim'];

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Safe article HTML ----------
     Rebuilds the article from a short list of allowed tags, so nothing pasted
     into the editor (scripts, styles, odd fonts) can reach the website. */
  const RENAME = { B: 'strong', STRONG: 'strong', I: 'em', EM: 'em', U: 'u', H1: 'h2', H2: 'h2', H3: 'h3', H4: 'h3', H5: 'h3', H6: 'h3',
                   P: 'p', DIV: 'p', UL: 'ul', OL: 'ol', LI: 'li', BLOCKQUOTE: 'blockquote', A: 'a', IMG: 'img', BR: 'br', HR: 'hr' };
  const DROP = /^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|IFRAME|OBJECT|EMBED|SVG|MATH|TITLE|HEAD|META|LINK|FORM|INPUT|BUTTON|SELECT|TEXTAREA|VIDEO|AUDIO)$/i;
  const BLOCKS = 'p,div,h1,h2,h3,h4,h5,h6,ul,ol,blockquote,hr,table';

  function safeUrl(value, protocols) {   // full addresses only: a pasted relative link would point to the wrong place
    try {
      const u = new URL(value);
      return protocols.includes(u.protocol) ? u.href : '';
    } catch (e) { return ''; }
  }
  function copyInto(target, source) {
    source.childNodes.forEach((n) => {
      if (n.nodeType === 3) { target.append(n.nodeValue.replace(/\u00a0/g, ' ')); return; }
      if (n.nodeType !== 1 || DROP.test(n.tagName)) return;
      let tag = RENAME[n.tagName];
      if (n.tagName === 'DIV' && n.querySelector(BLOCKS)) tag = '';                           // wrapper: keep only what is inside
      if (tag === 'strong' && /^(normal|400)$/.test(n.style.fontWeight)) tag = '';            // Google Docs wraps pastes in a fake <b>
      if (!tag) { copyInto(target, n); return; }

      const el = document.createElement(tag);
      if (tag === 'img') {
        const src = safeUrl(n.getAttribute('src') || '', ['https:']);
        if (!src) return;
        el.src = src;
        el.alt = n.getAttribute('alt') || '';
        el.loading = 'lazy';
      } else if (tag === 'a') {
        const href = safeUrl(n.getAttribute('href') || '', ['https:', 'http:', 'tel:', 'mailto:']);
        if (!href) { copyInto(target, n); return; }
        el.href = href;
        if (/^http/.test(href) && new URL(href).hostname !== new URL(SITE).hostname) { el.target = '_blank'; el.rel = 'noopener'; }
      }
      if (!/^(img|br|hr)$/.test(tag)) copyInto(el, n);
      target.append(el);
    });
  }
  function clean(html) {
    const raw = document.createDocumentFragment();
    copyInto(raw, new DOMParser().parseFromString(html || '', 'text/html').body);
    // Loose text and inline tags at the top level go into paragraphs
    const box = document.createElement('div');
    let p = null;
    Array.from(raw.childNodes).forEach((n) => {
      if (n.nodeType === 1 && /^(P|H2|H3|UL|OL|BLOCKQUOTE|HR)$/.test(n.tagName)) { p = null; box.append(n); return; }
      if (!p) { p = document.createElement('p'); box.append(p); }
      p.append(n);
    });
    $$('p,h2,h3,li,blockquote,ul,ol', box).reverse().forEach((el) => { if (!el.textContent.trim() && !$('img', el)) el.remove(); });
    return box;
  }
  window.RCBlog = { clean };

  /* ---------- Data ---------- */
  async function api(query) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/blog_posts?${query}`, { headers: { apikey: SUPABASE_KEY }, signal: ctl.signal });
      if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
      return await r.json();
    } finally { clearTimeout(t); }
  }
  const isLocal = location.protocol === 'file:' || ['localhost', '127.0.0.1', ''].includes(location.hostname);
  const plainUrl = (slug) => `blog-post.html?post=${encodeURIComponent(slug)}`;
  const postUrl = (slug) => (isLocal ? plainUrl(slug) : `post/${encodeURIComponent(slug)}`);   // 404.html covers pages that are not ready yet
  const fromRow = (r) => ({
    title: r.title, date: r.published_at, category: r.category, tags: r.tags || [], excerpt: r.excerpt,
    cover: safeUrl(r.cover_url || '', ['https:']) || DEFAULT_COVER, minutes: r.read_minutes, url: postUrl(r.slug)
  });
  function loadPosts() {
    return api('select=slug,title,excerpt,category,tags,cover_url,read_minutes,published_at&status=eq.published&order=published_at.desc&limit=500')
      .then((rows) => rows.map(fromRow))
      .catch((err) => { console.warn('Blog posts not loaded:', err); return []; });
  }
  const niceDate = (d) => new Date(d).toLocaleDateString('en-US', { timeZone: 'Asia/Kolkata', month: 'short', day: '2-digit', year: 'numeric' });

  /* ---------- Home page: new posts go first in the slider ---------- */
  function renderHome(track, posts) {
    if (!posts.length) return;
    const cards = posts.slice(0, HOME_CARDS).map((p) => `
      <a href="${esc(p.url)}" class="bs-card">
        <div class="bs-img">
          <img src="${esc(p.cover)}" alt="${esc(p.title)}" loading="lazy">
          <span class="bs-tag">${esc(p.category)}</span>
        </div>
        <div class="bs-body">
          <div class="bs-meta"><span><i class="fa-regular fa-calendar"></i> ${esc(niceDate(p.date))}</span><span><i class="fa-regular fa-clock"></i> ${esc(p.minutes)} min read</span></div>
          <h6 class="bs-title">${esc(p.title)}</h6>
          <span class="bs-more">Read story <i class="fa-solid fa-arrow-right"></i></span>
        </div>
      </a>`).join('');
    track.insertAdjacentHTML('afterbegin', cards);
    $$('.bs-card', track).slice(HOME_CARDS).forEach((c) => c.remove());
    track.scrollLeft = 0;
    window.dispatchEvent(new Event('resize'));   // the slider (main.js) recounts its dots
  }

  /* ---------- Sidebar: categories, recent posts, tags ---------- */
  function renderSidebar(posts) {
    const cats = new Map();
    posts.forEach((p) => cats.set(p.category, (cats.get(p.category) || 0) + 1));
    const catBox = $('#blogCats');
    if (catBox) catBox.innerHTML = [...cats].map(([c, n]) => `<li><a href="blog.html?cat=${encodeURIComponent(c)}" data-blog-cat="${esc(c)}"><span><i class="fa-solid fa-chevron-right text-rc-primary me-2 small"></i>${esc(c)}</span><span>(${n})</span></a></li>`).join('');

    const recent = $('#blogRecent');
    if (recent) recent.innerHTML = posts.slice(0, 3).map((p) => `
      <div class="recent-post d-flex gap-3 align-items-center mb-3">
        <img src="${esc(p.cover)}" alt="" loading="lazy">
        <div><a href="${esc(p.url)}">${esc(p.title)}</a><div class="blog-meta mt-1"><i class="fa-regular fa-calendar me-1"></i>${esc(niceDate(p.date))}</div></div>
      </div>`).join('');

    const tagBox = $('#blogTags');
    if (tagBox) {
      const seen = new Map();
      [...posts.flatMap((p) => p.tags), ...OLD_TAGS].forEach((t) => { if (!seen.has(t.toLowerCase())) seen.set(t.toLowerCase(), t); });
      tagBox.innerHTML = tagLinks([...seen.values()].slice(0, 14));
    }
  }
  const tagLinks = (tags) => tags.map((t) => `<a href="blog.html?q=${encodeURIComponent(t)}" data-blog-tag="${esc(t)}">${esc(t)}</a>`).join('');

  /* ---------- blog.html: cards, search, categories, pages ---------- */
  function blogList(grid) {
    const search = $('#blogSearch'), empty = $('#noPosts'), pager = $('#blogPages'), filter = $('#blogFilter');
    const params = new URLSearchParams(location.search);
    const state = { q: params.get('q') || '', cat: params.get('cat') || '', page: 1 };
    let posts = OLD_POSTS;
    search.value = state.q;

    const card = (p) => `
      <div class="col-md-6">
        <article class="blog-card">
          <a href="${esc(p.url)}" class="blog-img d-block">
            <img src="${esc(p.cover)}" alt="${esc(p.title)}" loading="lazy">
            <span class="blog-cat px-3 py-1">${esc(p.category)}</span>
          </a>
          <div class="p-4">
            <div class="blog-meta mb-2"><i class="fa-regular fa-calendar me-1"></i> ${esc(niceDate(p.date))} &nbsp; <i class="fa-regular fa-user me-1"></i> RentCab Team</div>
            <h5 class="mb-2"><a href="${esc(p.url)}">${esc(p.title)}</a></h5>
            <p class="small mb-3">${esc(p.excerpt)}</p>
            <a href="${esc(p.url)}" class="read-more" aria-label="Read more: ${esc(p.title)}">Read More <i class="fa-solid fa-arrow-right ms-1"></i></a>
          </div>
        </article>
      </div>`;

    function render() {
      const q = state.q.trim().toLowerCase();
      const list = posts.filter((p) => (!state.cat || p.category === state.cat) &&
        (!q || [p.title, p.excerpt, p.category, ...p.tags].join(' ').toLowerCase().includes(q)));
      const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
      state.page = Math.min(state.page, pages);
      grid.innerHTML = list.slice((state.page - 1) * PER_PAGE, state.page * PER_PAGE).map(card).join('');
      empty.classList.toggle('d-none', list.length > 0);

      filter.classList.toggle('d-none', !state.cat);
      filter.innerHTML = state.cat ? `<span class="tag-cloud"><a href="blog.html" data-blog-clear>${esc(state.cat)} <i class="fa-solid fa-xmark ms-1"></i><span class="visually-hidden">Clear category</span></a></span>` : '';

      pager.classList.toggle('d-none', pages < 2);
      pager.firstElementChild.innerHTML = Array.from({ length: pages }, (_, i) => i + 1)
        .map((n) => `<li class="page-item"><button type="button" class="btn-circle${n === state.page ? '' : ' outline'}" data-page="${n}" aria-label="Page ${n}"${n === state.page ? ' aria-current="page"' : ''}>${n}</button></li>`).join('');
    }
    const toTop = () => $('#blogTop').scrollIntoView({ behavior: 'smooth', block: 'start' });

    search.addEventListener('input', () => { state.q = search.value; state.page = 1; render(); });
    document.addEventListener('click', (e) => {
      const page = e.target.closest('[data-page]');
      const link = e.target.closest('[data-blog-cat], [data-blog-tag], [data-blog-clear]');
      if (page) state.page = +page.dataset.page;
      else if (link && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        state.cat = link.dataset.blogCat || '';
        state.q = search.value = link.dataset.blogTag || '';
        state.page = 1;
      } else return;
      render();
      toTop();
    });

    if (state.q || state.cat) render();   // opened from a tag / category link
    return (all) => { posts = all; render(); };
  }

  /* ---------- One article: /post/<slug> or blog-post.html?post=<slug> ---------- */
  function setMeta(sel, tag, attrs) {
    let el = $(sel, document.head);
    if (!el) { el = document.createElement(tag); document.head.append(el); }
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  }
  async function blogPost(box) {
    const own = location.pathname.match(/\/post\/([a-z0-9-]+)(?:\.html)?$/);   // on the article's own page
    const slug = own ? own[1] : new URLSearchParams(location.search).get('post') || '';
    if (!slug) { location.replace('blog.html'); return; }
    if (!own && !isLocal && /^[a-z0-9-]+$/.test(slug)) {
      // Move to the article's own page if it is ready, so the link people copy has the right preview
      const ready = await fetch(`post/${slug}.html`, { method: 'HEAD' }).then((r) => r.ok, () => false);
      if (ready) { location.replace(`post/${slug}`); return; }
    }

    const message = (title, text, button) => {
      $('#postTitle').textContent = title;
      $('#postExcerpt').textContent = '';
      box.innerHTML = `<div class="text-center py-5"><i class="fa-regular fa-face-frown fs-1 text-rc-primary mb-3"></i><h2 class="h4">${title}</h2><p>${text}</p>${button}</div>`;
    };
    let row;
    try {
      row = (await api(`select=*&status=eq.published&limit=1&slug=eq.${encodeURIComponent(slug)}`))[0];
    } catch (err) {
      console.warn('Article not loaded:', err);
      if ('ready' in box.dataset) return;   // the page already contains the article
      message('Could not load this article', 'Please check your internet connection and try again.', `<a class="btn-rc btn-rc-sm" href="${esc(location.href)}">Try again</a>`);
      return;
    }
    if (!row) {
      setMeta('meta[name="robots"]', 'meta', { name: 'robots', content: 'noindex, follow' });
      message('Article not found', 'It may have been moved or removed.', '<a class="btn-rc btn-rc-sm" href="blog.html">See all articles</a>');
      return;
    }

    const p = fromRow(row);
    const url = SITE + (own ? `post/${slug}` : plainUrl(slug));
    const image = new URL(p.cover, SITE).href;
    const pageTitle = `${p.title} | Rentcab Online`;
    document.title = pageTitle;
    setMeta('meta[name="description"]', 'meta', { name: 'description', content: p.excerpt });
    setMeta('link[rel="canonical"]', 'link', { rel: 'canonical', href: url });
    setMeta('meta[property="og:title"]', 'meta', { property: 'og:title', content: p.title });
    setMeta('meta[property="og:description"]', 'meta', { property: 'og:description', content: p.excerpt });
    setMeta('meta[property="og:url"]', 'meta', { property: 'og:url', content: url });
    setMeta('meta[property="og:image"]', 'meta', { property: 'og:image', content: image });
    const ld = $('script[type="application/ld+json"]') || document.createElement('script');
    ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.excerpt, image, url,
      datePublished: row.published_at, dateModified: row.updated_at, author: { '@type': 'Organization', name: 'RentCab.online', url: SITE }
    });
    document.head.append(ld);

    $('#postTitle').textContent = p.title;
    $('#postExcerpt').textContent = p.excerpt;
    const share = encodeURIComponent(url), text = encodeURIComponent(p.title);
    box.innerHTML = `
      <img src="${esc(p.cover)}" alt="${esc(p.title)}" class="article-cover mb-4">
      <div class="blog-meta d-flex flex-wrap gap-3 mb-3">
        <span><i class="fa-regular fa-calendar me-1"></i>${esc(niceDate(p.date))}</span>
        <span><i class="fa-regular fa-user me-1"></i>RentCab Team</span>
        <span><i class="fa-regular fa-clock me-1"></i>${esc(p.minutes)} min read</span>
        <span><i class="fa-solid fa-tag me-1"></i>${esc(p.category)}</span>
      </div>
      <div class="article-body"></div>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 py-4 border-top border-bottom my-4">
        <div class="tag-cloud d-flex flex-wrap gap-2">${tagLinks(p.tags)}</div>
        <div class="d-flex align-items-center gap-2">
          <span class="small fw-semibold text-rc-heading">Share:</span>
          <a class="btn-circle outline" href="https://wa.me/?text=${text}%20${share}" target="_blank" rel="noopener" aria-label="Share on WhatsApp"><i class="fa-brands fa-whatsapp"></i></a>
          <a class="btn-circle outline" href="https://www.facebook.com/sharer/sharer.php?u=${share}" target="_blank" rel="noopener" aria-label="Share on Facebook"><i class="fa-brands fa-facebook-f"></i></a>
          <a class="btn-circle outline" href="https://twitter.com/intent/tweet?url=${share}&text=${text}" target="_blank" rel="noopener" aria-label="Share on X"><i class="fa-brands fa-x-twitter"></i></a>
        </div>
      </div>
      <div class="author-box p-4 d-flex gap-3 align-items-center">
        <img src="assets/images/logo.png" alt="RentCab.online">
        <div>
          <h5 class="mb-1">RentCab Team</h5>
          <p class="small mb-0">Local travel experts from Kolkata, sharing road trip guides and cab tips for West Bengal.</p>
        </div>
      </div>`;
    const body = $('.article-body', box);
    body.append(...clean(row.content).childNodes);
    $$('ul', body).forEach((ul) => ul.classList.add('check-list', 'list-unstyled'));
  }

  /* ---------- Start ---------- */
  const track = $('#blog .bs-track');
  const grid = $('#blogGrid');
  const post = $('#blogPost');
  if (!track && !$('#blogCats')) return;   // admin panel: only RCBlog.clean() is needed
  const showList = grid && blogList(grid);
  if (post) blogPost(post);
  loadPosts().then((fresh) => {
    const all = [...fresh, ...OLD_POSTS].sort((a, b) => new Date(b.date) - new Date(a.date));
    if (track) renderHome(track, fresh);
    renderSidebar(all);
    if (showList) showList(all);
  });
})();
