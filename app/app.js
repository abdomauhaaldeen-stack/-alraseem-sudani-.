/* ==========================================================================
   ALRASEEM SUDANI | الرسيم السوداني
   Complete Interactive Museum & Sudanese Artists Community Application
   ========================================================================== */
(function () {
  'use strict';

  const DS = window.DataService;
  const LANG_KEY = 'alraseem_lang';

  const state = {
    lang: localStorage.getItem(LANG_KEY) || 'ar',
    view: 'home', // home | museum | artists | community | favorites | notifications | profile | admin
    adminTab: 'overview',
    profileId: null,
    user: null,
    categories: [],
    artworks: [],
    profiles: [],
    announcements: [],
    notifications: [],
    filters: { search: '', category: 'all', sort: 'newest', artistSearch: '' },
    activeArtwork: null,
    replyToId: null,
    mediaCache: new Map(),
    recorder: null,
    recChunks: [],
    recTimer: null,
    recSec: 0,
  };

  // ---------- SVG ICONS ----------
  const IC = {
    home: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z"/></svg>`,
    museum: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-6 6-2-2-5 5"/></svg>`,
    artists: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    community: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    fav: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
    favFill: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
    bell: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    user: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg>`,
    shield: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    upload: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
    download: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    heart: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    heartFill: `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    search: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    share: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`,
    mic: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`,
    eye: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
    close: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    flag: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`,
    verified: `<svg width="15" height="15" viewBox="0 0 24 24" fill="#D4AF37"><path d="M12 2l2.4 2.4 3.4-.3.9 3.3 3 1.7-1.1 3.2 1.1 3.2-3 1.7-.9 3.3-3.4-.3L12 22l-2.4-2.4-3.4.3-.9-3.3-3-1.7 1.1-3.2-1.1-3.2 3-1.7.9-3.3 3.4.3L12 2zm-1.2 13.6l5.2-5.2-1.4-1.4-3.8 3.8-1.8-1.8-1.4 1.4 3.2 3.2z"/></svg>`,
    trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>`,
    edit: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
    star: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    settings: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  };

  // ---------- HELPERS ----------
  const t = (k) => (window.I18N[state.lang] && window.I18N[state.lang][k]) || k;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isAdmin = () => Boolean(state.user && (state.user.role === 'super_admin' || state.user.role === 'admin'));
  const catName = (cat) => cat ? (state.lang === 'ar' ? cat.name_ar : cat.name_en) : '';
  const artTitle = (a) => (state.lang === 'ar' ? a.title : (a.title_en || a.title));
  const artistName = (p) => p ? (state.lang === 'ar' ? p.full_name : (p.full_name_en || p.full_name)) : '';
  const timeAgo = (iso) => {
    const diff = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diff < 60) return state.lang === 'ar' ? 'الآن' : 'Just now';
    if (diff < 3600) return state.lang === 'ar' ? `قبل ${Math.floor(diff / 60)} د` : `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return state.lang === 'ar' ? `قبل ${Math.floor(diff / 3600)} س` : `${Math.floor(diff / 3600)}h ago`;
    return state.lang === 'ar' ? `قبل ${Math.floor(diff / 86400)} يوم` : `${Math.floor(diff / 86400)}d ago`;
  };
  const roleLabel = (r) => ({ super_admin: t('superAdminBadge'), admin: t('adminBadge'), artist: t('artistBadge'), user: t('userBadge') }[r] || r);

  function toast(msg, isError = false) {
    if (window.AndroidBridge && typeof window.AndroidBridge.showToast === 'function' && msg.length < 70) {
      try { window.AndroidBridge.showToast(msg); } catch {}
    }
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = 'toast' + (isError ? ' error' : '');
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 260); }, 2900);
  }

  function applyLang() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    document.title = state.lang === 'ar' ? 'الرسيم السوداني | ALRASEEM SUDANI' : 'ALRASEEM SUDANI | الرسيم السوداني';
  }

  async function hydrateMedia() {
    const els = document.querySelectorAll('[data-media-src]');
    for (const el of els) {
      const key = el.getAttribute('data-media-src');
      if (!key) continue;
      if (!key.startsWith('idb:')) {
        if (el.src !== key) el.src = key;
        continue;
      }
      if (state.mediaCache.has(key)) {
        el.src = state.mediaCache.get(key);
      } else {
        const resolved = await DS.resolveMedia(key);
        if (resolved) {
          state.mediaCache.set(key, resolved);
          el.src = resolved;
        }
      }
    }
  }

  function imgTag(src, alt, cls = '', lazy = true) {
    const safeSrc = src && src.startsWith('idb:') ? 'assets/brand-logo.jpg' : (src || 'assets/brand-logo.jpg');
    const dataAttr = src && src.startsWith('idb:') ? ` data-media-src="${esc(src)}"` : '';
    return `<img src="${esc(safeSrc)}"${dataAttr} alt="${esc(alt)}" class="${cls}"${lazy ? ' loading="lazy"' : ''} />`;
  }

  async function refreshData() {
    const [categories, artworks, profiles, announcements] = await Promise.all([
      DS.getCategories(),
      DS.getArtworks({}),
      DS.getProfiles(''),
      DS.getAnnouncements(),
    ]);
    state.categories = categories;
    state.artworks = artworks;
    state.profiles = profiles;
    state.announcements = announcements;
    if (state.user) {
      state.notifications = await DS.getNotifications();
    } else {
      state.notifications = [];
    }
  }

  // ---------- CHROME RENDERING ----------
  function renderTopbar() {
    const unread = state.notifications.filter((n) => !n.is_read).length;
    const navItems = [
      { id: 'home', label: t('navHome'), icon: IC.home },
      { id: 'museum', label: t('navMuseum'), icon: IC.museum },
      { id: 'artists', label: t('navArtists'), icon: IC.artists },
      { id: 'community', label: t('navCommunity'), icon: IC.community },
      { id: 'favorites', label: t('navFavorites'), icon: IC.fav },
      { id: 'notifications', label: t('navNotifications'), icon: IC.bell, badge: unread },
      { id: 'profile', label: t('navProfile'), icon: IC.user },
    ];
    if (isAdmin()) navItems.push({ id: 'admin', label: t('navAdmin'), icon: IC.shield });

    document.getElementById('topbar').innerHTML = `
      <div class="topbar-inner">
        <div class="brand" data-nav="home">
          <img src="assets/brand-logo.jpg" alt="ALRASEEM SUDANI" class="brand-logo" />
          <div class="brand-text">
            <span class="brand-ar">${t('brandAr')}</span>
            <span class="brand-en">${t('brandEn')}</span>
          </div>
        </div>

        <nav class="desktop-nav" aria-label="Main Navigation">
          ${navItems.map((n) => `
            <button class="nav-link ${state.view === n.id ? 'active' : ''}" data-nav="${n.id}">
              ${n.icon}<span>${n.label}</span>
              ${n.badge ? `<span class="nav-badge">${n.badge}</span>` : ''}
            </button>
          `).join('')}
        </nav>

        <div class="topbar-actions">
          <button class="icon-btn" id="btnTopSync" title="${t('syncSettings')}" style="${DS.getMode() === 'supabase' ? 'border-color:rgba(75,174,125,0.6);color:#7EE0AD;' : ''}">${IC.settings}</button>
          <button class="lang-btn" id="langToggle" title="AR / EN">${state.lang === 'ar' ? 'EN' : 'عربي'}</button>
          <button class="btn btn-gold btn-sm" id="btnOpenUpload">${IC.upload}<span class="upload-label-text">${t('uploadBtn')}</span></button>
          ${state.user
            ? `<img src="${esc(state.user.avatar_url && !state.user.avatar_url.startsWith('idb:') ? state.user.avatar_url : 'assets/brand-logo.jpg')}" data-media-src="${esc(state.user.avatar_url || '')}" alt="${esc(state.user.full_name)}" class="topbar-avatar" data-nav="profile" title="${esc(state.user.full_name)}" />`
            : `<button class="btn btn-outline btn-sm" id="btnOpenAuth">${t('loginBtn')}</button>`
          }
        </div>
      </div>
    `;

    const bNav = [
      { id: 'home', label: t('navHome'), icon: IC.home },
      { id: 'museum', label: t('navMuseum'), icon: IC.museum },
      { id: 'artists', label: t('navArtists'), icon: IC.artists },
      { id: 'community', label: t('navCommunity'), icon: IC.community },
      { id: 'notifications', label: t('navNotifications'), icon: IC.bell, badge: unread },
      { id: 'profile', label: t('navProfile'), icon: IC.user },
    ];
    if (isAdmin()) bNav.splice(4, 1, { id: 'admin', label: t('navAdmin'), icon: IC.shield });

    document.getElementById('bottomNav').innerHTML = bNav.map((n) => `
      <button class="bnav-item ${state.view === n.id ? 'active' : ''}" data-nav="${n.id}">
        ${n.icon}<span>${n.label}</span>
        ${n.badge ? `<span class="nav-badge" style="top:2px;inset-inline-end:8px;">${n.badge}</span>` : ''}
      </button>
    `).join('');

    document.getElementById('siteFooter').innerHTML = `
      <div><strong>${t('brandAr')} — ${t('brandEn')}</strong></div>
      <div style="margin:6px 0">${t('slogan')}</div>
      <div style="font-size:0.78rem;color:var(--text-subtle)">${t('footerRights')} © ${new Date().getFullYear()}</div>
    `;
  }

  // ---------- CARD TEMPLATES ----------
  function artworkCardHtml(a) {
    return `
      <article class="art-card">
        <div class="art-thumb" data-open-art="${esc(a.id)}">
          ${imgTag(a.image_url, artTitle(a))}
          <div class="art-badges">
            ${a.is_artwork_of_week ? `<span class="badge">${IC.star} ${t('artworkOfWeek')}</span>` : (a.is_featured ? `<span class="badge">${IC.star}</span>` : '')}
            ${a.visibility === 'private' ? `<span class="badge badge-muted">Private</span>` : ''}
          </div>
          <div class="art-hover-actions" onclick="event.stopPropagation()">
            <button class="mini-action ${a.is_liked ? 'liked' : ''}" data-like-art="${esc(a.id)}" title="${t('likesLabel')}">
              ${a.is_liked ? IC.heartFill : IC.heart}
            </button>
            <button class="mini-action ${a.is_favorited ? 'active' : ''}" data-fav-art="${esc(a.id)}" title="${t('saveFav')}">
              ${a.is_favorited ? IC.favFill : IC.fav}
            </button>
          </div>
        </div>
        <div class="art-body">
          <h3 class="art-title" data-open-art="${esc(a.id)}">${esc(artTitle(a))}</h3>
          <div class="art-meta-row">
            <div class="artist-inline" data-open-profile="${esc(a.artist?.id || '')}">
              ${imgTag(a.artist?.avatar_url, artistName(a.artist))}
              <span>${esc(artistName(a.artist))}</span>
            </div>
            <div class="art-stats-mini">
              <span>${IC.heart} ${a.likes_count || 0}</span>
              <span>${IC.eye} ${a.views_count || 0}</span>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function artistCardHtml(p) {
    const isMe = state.user && state.user.id === p.id;
    return `
      <article class="artist-card">
        <img src="${esc(p.cover_url && !p.cover_url.startsWith('idb:') ? p.cover_url : 'assets/art-khartoum-nile.jpg')}" data-media-src="${esc(p.cover_url || '')}" alt="" class="artist-card-cover" loading="lazy" />
        <div class="artist-card-body">
          ${imgTag(p.avatar_url, artistName(p), 'artist-card-avatar')}
          <h3 data-open-profile="${esc(p.id)}">${esc(artistName(p))} ${p.is_verified ? IC.verified : ''}</h3>
          <span class="handle">@${esc(p.username)}</span>
          <span class="spec">${esc(p.specialization || '')} ${p.city ? `• ${esc(p.city)}` : ''}</span>
          <div class="artist-card-nums">
            <div><strong>${p.artworks_count || 0}</strong>${t('artworksLabel')}</div>
            <div><strong>${p.followers_count || 0}</strong>${t('followers')}</div>
            <div><strong>${p.total_likes || 0}</strong>${t('likesLabel')}</div>
          </div>
          ${!isMe ? `<button class="btn ${p.is_following ? 'btn-ghost' : 'btn-outline'} btn-sm" style="width:100%" data-follow-id="${esc(p.id)}">${p.is_following ? t('following') : t('follow')}</button>` : `<button class="btn btn-ghost btn-sm" style="width:100%" data-nav="profile">${t('navProfile')}</button>`}
        </div>
      </article>
    `;
  }

  // ---------- VIEWS ----------
  function renderHome() {
    const weekArt = state.artworks.find((a) => a.is_artwork_of_week) || state.artworks[0];
    const featured = state.artworks.filter((a) => a.is_featured).slice(0, 4);
    const latest = [...state.artworks].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 4);
    const trending = [...state.artworks].sort((a, b) => (b.likes_count * 3 + b.views_count) - (a.likes_count * 3 + a.views_count)).slice(0, 4);
    const topArtists = state.profiles.filter((p) => p.is_featured || p.artworks_count > 0).slice(0, 4);
    const totalViews = state.artworks.reduce((s, a) => s + (a.views_count || 0), 0);

    return `
      <div class="view">
        <section class="hero">
          <div class="hero-copy">
            <span class="hero-kicker">${IC.star} ${t('heroKicker')}</span>
            <h1 class="hero-title">${t('brandAr')}<br><span style="color:var(--gold);font-size:0.64em;letter-spacing:0.06em;">${t('subSlogan')}</span></h1>
            <p class="hero-slogan">${t('slogan')}</p>
            <div class="hero-actions">
              <button class="btn btn-gold" data-nav="museum">${IC.museum} ${t('exploreMuseum')}</button>
              <button class="btn btn-outline" id="heroUploadBtn">${IC.upload} ${t('publishArtwork')}</button>
            </div>
            <div class="hero-stats">
              <div class="stat-item"><strong>${state.artworks.length}</strong><span>${t('statArtworks')}</span></div>
              <div class="stat-item"><strong>${state.profiles.length}</strong><span>${t('statArtists')}</span></div>
              <div class="stat-item"><strong>${totalViews.toLocaleString()}</strong><span>${t('statViews')}</span></div>
            </div>
          </div>
          ${weekArt ? `
            <div class="hero-showcase">
              <div class="featured-frame" data-open-art="${esc(weekArt.id)}">
                ${imgTag(weekArt.image_url, artTitle(weekArt), '', false)}
                <div class="featured-caption">
                  <div class="featured-label">${IC.star} ${t('artworkOfWeek')}</div>
                  <h3>${esc(artTitle(weekArt))}</h3>
                  <p>${esc(artistName(weekArt.artist))}</p>
                </div>
              </div>
            </div>
          ` : ''}
        </section>

        <section class="section">
          <div class="section-head">
            <div><h2>${t('artCategories')}</h2><div class="gold-rule"></div></div>
          </div>
          <div class="chips-row">
            <button class="chip active" data-pick-cat="all">${t('allCategories')}</button>
            ${state.categories.map((c) => `<button class="chip" data-pick-cat="${esc(c.id)}">${esc(catName(c))}</button>`).join('')}
          </div>
        </section>

        <section class="section">
          <div class="section-head">
            <div><h2>${t('featuredArtworks')}</h2><p>${t('featuredArtworksSub')}</p><div class="gold-rule"></div></div>
            <button class="btn btn-ghost btn-sm" data-nav="museum">${t('viewAll')}</button>
          </div>
          <div class="art-grid">${(featured.length ? featured : latest).map(artworkCardHtml).join('')}</div>
        </section>

        <section class="section">
          <div class="section-head">
            <div><h2>${t('popularArtists')}</h2><div class="gold-rule"></div></div>
            <button class="btn btn-ghost btn-sm" data-nav="artists">${t('viewAll')}</button>
          </div>
          <div class="artists-grid">${topArtists.map(artistCardHtml).join('')}</div>
        </section>

        <section class="section">
          <div class="section-head">
            <div><h2>${t('trendingArtworks')}</h2><div class="gold-rule"></div></div>
            <button class="btn btn-ghost btn-sm" data-nav="museum">${t('viewAll')}</button>
          </div>
          <div class="art-grid">${trending.map(artworkCardHtml).join('')}</div>
        </section>

        <section class="section">
          <div class="section-head">
            <div><h2>${t('announcementsTitle')}</h2><div class="gold-rule"></div></div>
          </div>
          <div class="announcements-grid">
            ${state.announcements.slice(0, 4).map((an) => `
              <div class="ann-card ${an.kind === 'competition' ? 'competition' : ''}">
                <span class="badge" style="align-self:flex-start">${an.kind === 'competition' ? t('competition') : t('announcement')}</span>
                <h3>${esc(state.lang === 'ar' ? an.title_ar : (an.title_en || an.title_ar))}</h3>
                <p>${esc(state.lang === 'ar' ? an.body_ar : (an.body_en || an.body_ar))}</p>
                ${an.deadline ? `<div style="font-size:0.78rem;color:var(--gold);margin-top:4px;">${an.deadline}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function renderMuseum() {
    const f = state.filters;
    let list = [...state.artworks];
    if (f.category && f.category !== 'all') list = list.filter((a) => a.category_id === f.category);
    if (f.search) {
      const q = f.search.toLowerCase().replace(/^#/, '');
      list = list.filter((a) => [
        a.title, a.title_en, a.description, a.technique, a.materials,
        ...(a.hashtags || []),
        a.artist ? `${a.artist.full_name} ${a.artist.full_name_en} ${a.artist.username}` : '',
        a.category ? `${a.category.name_ar} ${a.category.name_en}` : '',
      ].join(' ').toLowerCase().includes(q));
    }
    if (f.sort === 'popular') list.sort((a, b) => (b.likes_count * 3 + b.views_count) - (a.likes_count * 3 + a.views_count));
    else list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return `
      <div class="view">
        <div class="section-head">
          <div><h2>${t('navMuseum')}</h2><p>${t('featuredArtworksSub')}</p><div class="gold-rule"></div></div>
          <button class="btn btn-gold btn-sm" id="museumUploadBtn">${IC.upload} ${t('uploadBtn')}</button>
        </div>

        <div class="toolbar">
          <div class="search-box">
            ${IC.search}
            <input type="search" class="input" id="museumSearch" value="${esc(f.search)}" placeholder="${t('searchPlaceholder')}" />
          </div>
          <select class="select" id="museumSort">
            <option value="newest" ${f.sort === 'newest' ? 'selected' : ''}>${t('sortNewest')}</option>
            <option value="popular" ${f.sort === 'popular' ? 'selected' : ''}>${t('sortPopular')}</option>
          </select>
        </div>

        <div class="chips-row" style="margin-bottom:20px;">
          <button class="chip ${f.category === 'all' ? 'active' : ''}" data-cat-filter="all">${t('allCategories')}</button>
          ${state.categories.map((c) => `<button class="chip ${f.category === c.id ? 'active' : ''}" data-cat-filter="${esc(c.id)}">${esc(catName(c))}</button>`).join('')}
        </div>

        ${list.length ? `<div class="art-grid">${list.map(artworkCardHtml).join('')}</div>` : `
          <div class="empty-state">${IC.museum}<h3>${t('noArtworks')}</h3></div>
        `}
      </div>
    `;
  }

  function renderArtists() {
    const q = state.filters.artistSearch.toLowerCase();
    const list = state.profiles.filter((p) => !q || `${p.full_name} ${p.full_name_en} ${p.username} ${p.specialization} ${p.city}`.toLowerCase().includes(q));
    return `
      <div class="view">
        <div class="section-head">
          <div><h2>${t('navArtists')}</h2><div class="gold-rule"></div></div>
        </div>
        <div class="toolbar">
          <div class="search-box">
            ${IC.search}
            <input type="search" class="input" id="artistSearch" value="${esc(state.filters.artistSearch)}" placeholder="${t('searchArtistsPlaceholder')}" />
          </div>
        </div>
        <div class="artists-grid">${list.map(artistCardHtml).join('')}</div>
      </div>
    `;
  }

  function renderCommunity() {
    const feed = [...state.artworks].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return `
      <div class="view">
        <div class="section-head" style="max-width:720px;margin:0 auto 20px;">
          <div><h2>${t('navCommunity')}</h2><div class="gold-rule"></div></div>
          <button class="btn btn-gold btn-sm" id="commUploadBtn">${IC.upload} ${t('uploadBtn')}</button>
        </div>
        <div class="feed-list">
          ${feed.map((a) => `
            <article class="feed-card">
              <div class="feed-header">
                <div class="artist-inline" data-open-profile="${esc(a.artist?.id || '')}">
                  ${imgTag(a.artist?.avatar_url, artistName(a.artist))}
                  <div>
                    <div style="font-weight:700;color:var(--text);font-size:0.9rem;">${esc(artistName(a.artist))} ${a.artist?.is_verified ? IC.verified : ''}</div>
                    <div style="font-size:0.75rem;color:var(--text-subtle);">@${esc(a.artist?.username || '')} • ${timeAgo(a.created_at)}</div>
                  </div>
                </div>
                <span class="badge badge-muted">${esc(catName(a.category))}</span>
              </div>
              <div data-open-art="${esc(a.id)}">${imgTag(a.image_url, artTitle(a), 'feed-media')}</div>
              <div class="feed-content">
                <h3 class="art-title" data-open-art="${esc(a.id)}">${esc(artTitle(a))}</h3>
                ${a.description ? `<p style="margin:0;color:var(--text-muted);font-size:0.9rem;">${esc(a.description)}</p>` : ''}
                <div class="tags-row">${(a.hashtags || []).map((tag) => `<span class="tag" data-search-tag="${esc(tag)}">#${esc(tag)}</span>`).join('')}</div>
                <div class="feed-actions">
                  <button class="action-btn ${a.is_liked ? 'liked' : ''}" data-like-art="${esc(a.id)}">${a.is_liked ? IC.heartFill : IC.heart} <span>${a.likes_count || 0}</span></button>
                  <button class="action-btn" data-open-art="${esc(a.id)}">${IC.community} <span>${a.comments_count || 0}</span></button>
                  <button class="action-btn ${a.is_favorited ? 'active' : ''}" data-fav-art="${esc(a.id)}">${a.is_favorited ? IC.favFill : IC.fav} <span>${a.is_favorited ? t('savedFav') : t('saveFav')}</span></button>
                  <button class="action-btn" data-share-art="${esc(a.id)}">${IC.share}</button>
                  ${a.allow_download ? `<button class="action-btn" style="margin-inline-start:auto;color:var(--gold);" data-download-art="${esc(a.id)}">${IC.download}</button>` : ''}
                </div>
              </div>
            </article>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderFavorites() {
    if (!state.user) {
      return `<div class="empty-state">${IC.fav}<h3>${t('loginRequired')}</h3><button class="btn btn-gold" id="favLoginBtn" style="margin-top:14px;">${t('loginBtn')}</button></div>`;
    }
    const favs = state.artworks.filter((a) => a.is_favorited);
    return `
      <div class="view">
        <div class="section-head"><div><h2>${t('navFavorites')}</h2><div class="gold-rule"></div></div></div>
        ${favs.length ? `<div class="art-grid">${favs.map(artworkCardHtml).join('')}</div>` : `<div class="empty-state">${IC.fav}<h3>${t('noFavorites')}</h3></div>`}
      </div>
    `;
  }

  function renderNotifications() {
    if (!state.user) {
      return `<div class="empty-state">${IC.bell}<h3>${t('loginRequired')}</h3><button class="btn btn-gold" id="ntfLoginBtn" style="margin-top:14px;">${t('loginBtn')}</button></div>`;
    }
    return `
      <div class="view">
        <div class="section-head">
          <div><h2>${t('navNotifications')}</h2><div class="gold-rule"></div></div>
          ${state.notifications.length ? `<button class="btn btn-outline btn-sm" id="markAllReadBtn">${t('markAllRead')}</button>` : ''}
        </div>
        ${state.notifications.length ? `
          <div class="notif-list">
            ${state.notifications.map((n) => `
              <div class="notif-item ${n.is_read ? '' : 'unread'}" data-notif-target="${esc(n.target_id || '')}" data-notif-type="${esc(n.type)}">
                <div class="notif-dot">${n.type === 'like' ? IC.heart : (n.type === 'follow' ? IC.artists : IC.bell)}</div>
                <div style="flex:1;">
                  <div style="font-weight:700;color:var(--text);">${esc(n.title)}</div>
                  <div style="font-size:0.86rem;color:var(--text-muted);">${esc(n.message)}</div>
                  <div style="font-size:0.74rem;color:var(--text-subtle);margin-top:4px;">${timeAgo(n.created_at)}</div>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `<div class="empty-state">${IC.bell}<h3>${t('noNotifications')}</h3></div>`}
      </div>
    `;
  }

  function renderProfile() {
    const targetId = state.profileId || state.user?.id;
    if (!targetId) {
      return `<div class="empty-state">${IC.user}<h3>${t('loginRequired')}</h3><button class="btn btn-gold" id="profLoginBtn" style="margin-top:14px;">${t('loginBtn')}</button></div>`;
    }
    const p = state.profiles.find((x) => x.id === targetId) || (state.user && state.user.id === targetId ? state.user : null);
    if (!p) return `<div class="empty-state"><h3>Profile not found</h3></div>`;
    const isMe = state.user && state.user.id === p.id;
    const works = state.artworks.filter((a) => a.artist_id === p.id);

    return `
      <div class="view">
        <div class="profile-hero">
          <img src="${esc(p.cover_url && !p.cover_url.startsWith('idb:') ? p.cover_url : 'assets/art-khartoum-nile.jpg')}" data-media-src="${esc(p.cover_url || '')}" alt="" class="profile-cover" />
          <div class="profile-info">
            <div class="profile-identity">
              ${imgTag(p.avatar_url, artistName(p), 'profile-avatar')}
              <div class="profile-details">
                <h1>${esc(artistName(p))} ${p.is_verified ? IC.verified : ''}</h1>
                <div class="handle">@${esc(p.username)} • <span class="badge">${roleLabel(p.role)}</span></div>
                <div style="font-size:0.86rem;color:var(--text-muted);margin-top:4px;">${esc(p.specialization || '')} ${p.city ? `• ${esc(p.city)}, ${esc(p.country || '')}` : ''}</div>
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${isMe ? `
                <button class="btn btn-outline btn-sm" id="btnEditProfile">${IC.edit} ${t('editProfile')}</button>
                <button class="btn btn-ghost btn-sm" id="btnSyncSettings">${IC.settings}</button>
                <button class="btn btn-danger btn-sm" id="btnLogout">${t('logoutBtn')}</button>
              ` : `
                <button class="btn ${p.is_following ? 'btn-ghost' : 'btn-gold'} btn-sm" data-follow-id="${esc(p.id)}">${p.is_following ? t('following') : t('follow')}</button>
              `}
            </div>
          </div>
          ${p.bio ? `<div class="profile-bio">${esc(p.bio)}</div>` : ''}
          <div class="profile-stats-bar">
            <div class="stat-item"><strong>${works.length}</strong><span>${t('artworksLabel')}</span></div>
            <div class="stat-item"><strong>${p.followers_count || 0}</strong><span>${t('followers')}</span></div>
            <div class="stat-item"><strong>${p.following_count || 0}</strong><span>${t('following')}</span></div>
            <div class="stat-item"><strong>${p.total_likes || 0}</strong><span>${t('likesLabel')}</span></div>
          </div>
        </div>

        <div class="section-head">
          <div><h2>${t('navMuseum')} — ${esc(artistName(p))}</h2><div class="gold-rule"></div></div>
          ${isMe ? `<button class="btn btn-gold btn-sm" id="profUploadBtn">${IC.upload} ${t('uploadBtn')}</button>` : ''}
        </div>
        ${works.length ? `<div class="art-grid">${works.map(artworkCardHtml).join('')}</div>` : `<div class="empty-state">${IC.museum}<h3>${t('noArtworks')}</h3></div>`}
      </div>
    `;
  }

  async function renderAdmin() {
    if (!isAdmin()) {
      return `<div class="empty-state">${IC.shield}<h3>هذه اللوحة مخصصة للمشرفين المصرح لهم فقط</h3></div>`;
    }
    const data = await DS.getAdminOverview();
    const tabs = [
      { id: 'overview', label: t('adminOverview') },
      { id: 'users', label: t('adminUsers') },
      { id: 'artworks', label: t('adminArtworks') },
      { id: 'comments', label: t('adminComments') },
      { id: 'reports', label: `${t('adminReports')} (${data.stats.pending_reports})` },
      { id: 'categories', label: t('adminCategories') },
      { id: 'announcements', label: t('adminAnnouncements') },
      { id: 'stats', label: t('adminStats') },
    ];

    let panelHtml = '';
    if (state.adminTab === 'overview' || state.adminTab === 'stats') {
      const catCounts = data.categories.map((c) => ({
        name: catName(c),
        count: data.artworks.filter((a) => a.category_id === c.id).length,
      }));
      const maxC = Math.max(1, ...catCounts.map((x) => x.count));
      panelHtml = `
        <div class="kpi-grid">
          <div class="kpi-card"><span>${t('adminUsers')}</span><strong>${data.stats.users_count}</strong></div>
          <div class="kpi-card"><span>${t('statArtworks')}</span><strong>${data.stats.artworks_count}</strong></div>
          <div class="kpi-card"><span>${t('statViews')}</span><strong>${data.stats.total_views.toLocaleString()}</strong></div>
          <div class="kpi-card"><span>${t('download')}</span><strong>${data.stats.total_downloads.toLocaleString()}</strong></div>
          <div class="kpi-card"><span>${t('likesLabel')}</span><strong>${data.stats.likes_count}</strong></div>
          <div class="kpi-card"><span>${t('comments')}</span><strong>${data.stats.comments_count}</strong></div>
        </div>
        <div class="panel">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px;">
            <h3 style="margin:0;color:var(--gold);">${t('artCategories')}</h3>
            <button class="btn btn-outline btn-sm" id="btnExportBackup">${IC.download} ${t('backupJson')}</button>
          </div>
          <div class="bar-chart">
            ${catCounts.map((c) => `
              <div class="bar-row">
                <span>${esc(c.name)}</span>
                <div class="bar-track"><div class="bar-fill" style="width:${Math.max(4, Math.round((c.count / maxC) * 100))}%"></div></div>
                <strong style="color:var(--gold);text-align:end;">${c.count}</strong>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    } else if (state.adminTab === 'users') {
      panelHtml = `
        <div class="panel">
          <table class="data-table">
            <thead><tr><th>${t('fullName')}</th><th>${t('email')}</th><th>Role</th><th>Actions</th></tr></thead>
            <tbody>
              ${data.users.map((u) => `
                <tr>
                  <td><strong>${esc(u.full_name)}</strong><br><span style="color:var(--text-subtle);font-size:0.78rem;">@${esc(u.username)}</span></td>
                  <td>${esc(u.email)}</td>
                  <td>
                    <select class="select" style="height:32px;min-width:110px;padding:2px 8px;" data-adm-role="${esc(u.id)}" ${u.email.toLowerCase() === 'abdomauhaaldeen@gmail.com' ? 'disabled' : ''}>
                      ${['super_admin', 'admin', 'artist', 'user'].map((r) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${roleLabel(r)}</option>`).join('')}
                    </select>
                    ${u.is_suspended ? `<span class="badge badge-danger">${t('suspendedBadge')}</span>` : ''}
                  </td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button class="btn btn-ghost btn-sm" data-adm-feat-user="${esc(u.id)}" data-val="${!u.is_featured}">${u.is_featured ? t('unfeature') : t('feature')}</button>
                      ${u.email.toLowerCase() !== 'abdomauhaaldeen@gmail.com' ? `<button class="btn ${u.is_suspended ? 'btn-outline' : 'btn-danger'} btn-sm" data-adm-suspend="${esc(u.id)}" data-val="${!u.is_suspended}">${u.is_suspended ? t('restore') : t('suspend')}</button>` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (state.adminTab === 'artworks') {
      panelHtml = `
        <div class="panel">
          <table class="data-table">
            <thead><tr><th>Work</th><th>Artist</th><th>Stats</th><th>Actions</th></tr></thead>
            <tbody>
              ${data.artworks.map((a) => `
                <tr>
                  <td style="display:flex;align-items:center;gap:10px;">
                    ${imgTag(a.image_url, a.title, '')}
                    <style>.data-table img{width:44px;height:44px;border-radius:8px;object-fit:cover;}</style>
                    <div><strong>${esc(a.title)}</strong>${a.is_artwork_of_week ? `<br><span class="badge">${t('artworkOfWeek')}</span>` : ''}</div>
                  </td>
                  <td>${esc(a.artist?.full_name || '')}</td>
                  <td>${a.likes_count} ♥ / ${a.views_count} 👁</td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button class="btn btn-ghost btn-sm" data-adm-feat-art="${esc(a.id)}" data-val="${!a.is_featured}">${a.is_featured ? t('unfeature') : t('feature')}</button>
                      <button class="btn btn-outline btn-sm" data-adm-week="${esc(a.id)}">${t('setWeek')}</button>
                      <button class="btn btn-danger btn-sm" data-adm-del-art="${esc(a.id)}">${t('delete')}</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (state.adminTab === 'comments') {
      panelHtml = `
        <div class="panel">
          <table class="data-table">
            <thead><tr><th>User</th><th>Comment</th><th>Actions</th></tr></thead>
            <tbody>
              ${data.comments.map((c) => `
                <tr>
                  <td>${esc(c.user?.full_name || '')}</td>
                  <td>${c.audio_url ? '🎤 ' : ''}${esc(c.content || 'Voice comment')}</td>
                  <td><button class="btn btn-danger btn-sm" data-adm-del-cmt="${esc(c.id)}">${t('delete')}</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (state.adminTab === 'reports') {
      panelHtml = `
        <div class="panel">
          ${data.reports.length ? `
            <table class="data-table">
              <thead><tr><th>Reporter</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${data.reports.map((r) => `
                  <tr>
                    <td>${esc(r.reporter?.full_name || '')}</td>
                    <td><strong>${esc(r.reason)}</strong><br>${esc(r.details)}</td>
                    <td><span class="badge ${r.status === 'approved' ? 'badge-success' : (r.status === 'rejected' ? 'badge-danger' : '')}">${esc(r.status)}</span></td>
                    <td>
                      <div style="display:flex;gap:6px;">
                        <button class="btn btn-outline btn-sm" data-adm-rpt="${esc(r.id)}" data-status="approved">${t('approve')}</button>
                        <button class="btn btn-danger btn-sm" data-adm-rpt="${esc(r.id)}" data-status="rejected">${t('reject')}</button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : `<div class="empty-state" style="border:none;"><h3>لا توجد بلاغات معلّقة</h3></div>`}
        </div>
      `;
    } else if (state.adminTab === 'categories') {
      panelHtml = `
        <div class="panel">
          <form id="admCatForm" class="form-row" style="margin-bottom:16px;">
            <input class="input" name="name_ar" placeholder="الاسم بالعربية" required />
            <div style="display:flex;gap:8px;">
              <input class="input" name="name_en" placeholder="English Name" />
              <button class="btn btn-gold" type="submit">${t('addCategory')}</button>
            </div>
          </form>
          <div class="tags-row">${data.categories.map((c) => `<span class="badge">${esc(c.name_ar)} / ${esc(c.name_en)}</span>`).join('')}</div>
        </div>
      `;
    } else if (state.adminTab === 'announcements') {
      panelHtml = `
        <div class="panel">
          <form id="admAnnForm" style="margin-bottom:20px;">
            <div class="form-row">
              <div class="form-group"><label>${t('artworkTitle')}</label><input class="input" name="title_ar" required /></div>
              <div class="form-group"><label>Type</label>
                <select class="select" name="kind" style="width:100%">
                  <option value="announcement">${t('announcement')}</option>
                  <option value="competition">${t('competition')}</option>
                </select>
              </div>
            </div>
            <div class="form-group"><label>${t('artworkDesc')}</label><textarea class="textarea" name="body_ar" required></textarea></div>
            <button class="btn btn-gold" type="submit">${t('publishAnn')}</button>
          </form>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${data.announcements.map((an) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border:1px solid var(--border);border-radius:10px;">
                <div><strong>${esc(an.title_ar)}</strong><div style="font-size:0.82rem;color:var(--text-muted);">${esc(an.body_ar.slice(0, 90))}</div></div>
                <button class="btn btn-danger btn-sm" data-adm-del-ann="${esc(an.id)}">${t('delete')}</button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    return `
      <div class="view">
        <div class="section-head">
          <div><h2>${t('adminTitle')}</h2><p style="color:var(--gold);">${esc(state.user.email)} — ${roleLabel(state.user.role)}</p><div class="gold-rule"></div></div>
        </div>
        <div class="admin-shell">
          <aside class="admin-sidebar">
            ${tabs.map((tb) => `<button class="admin-tab ${state.adminTab === tb.id ? 'active' : ''}" data-admin-tab="${tb.id}">${tb.label}</button>`).join('')}
          </aside>
          <div>${panelHtml}</div>
        </div>
      </div>
    `;
  }

  // ---------- RENDER DISPATCH ----------
  async function render() {
    applyLang();
    renderTopbar();
    const main = document.getElementById('appMain');
    if (state.view === 'home') main.innerHTML = renderHome();
    else if (state.view === 'museum') main.innerHTML = renderMuseum();
    else if (state.view === 'artists') main.innerHTML = renderArtists();
    else if (state.view === 'community') main.innerHTML = renderCommunity();
    else if (state.view === 'favorites') main.innerHTML = renderFavorites();
    else if (state.view === 'notifications') main.innerHTML = renderNotifications();
    else if (state.view === 'profile') main.innerHTML = renderProfile();
    else if (state.view === 'admin') main.innerHTML = await renderAdmin();
    hydrateMedia();
  }

  // ---------- MODALS ----------
  function closeModal() {
    stopVoiceRec(true);
    document.getElementById('modalRoot').innerHTML = '';
    state.activeArtwork = null;
    state.replyToId = null;
  }

  function openModal(innerHtml, wide = false) {
    document.getElementById('modalRoot').innerHTML = `
      <div class="modal-backdrop" id="modalBackdrop">
        <div class="modal ${wide ? 'modal-wide' : ''}" onclick="event.stopPropagation()">${innerHtml}</div>
      </div>
    `;
    document.getElementById('modalBackdrop').addEventListener('click', closeModal);
  }

  function openAuthModal(tab = 'login') {
    openModal(`
      <div class="modal-head">
        <h2>${t('authWelcome')}</h2>
        <button class="icon-btn" id="closeModalBtn">${IC.close}</button>
      </div>
      <div style="display:flex;gap:8px;margin-bottom:18px;">
        <button class="btn ${tab === 'login' ? 'btn-gold' : 'btn-ghost'} btn-sm" id="tabLogin">${t('loginBtn')}</button>
        <button class="btn ${tab === 'signup' ? 'btn-gold' : 'btn-ghost'} btn-sm" id="tabSignup">${t('signupBtn')}</button>
        <button class="btn ${tab === 'recover' ? 'btn-gold' : 'btn-ghost'} btn-sm" id="tabRecover">${t('recoverPassword')}</button>
      </div>
      ${tab === 'login' ? `
        <form id="authLoginForm">
          <div class="form-group"><label>${t('email')}</label><input type="email" class="input" name="email" required placeholder="name@example.com" /></div>
          <div class="form-group"><label>${t('password')}</label><input type="password" class="input" name="password" required /></div>
          <button type="submit" class="btn btn-gold" style="width:100%;">${t('loginBtn')}</button>
        </form>
        <div style="margin-top:14px;padding:12px;border-radius:10px;background:#141414;border:1px solid var(--border);font-size:0.78rem;color:var(--text-muted);">
          <strong style="color:var(--gold);">Super Admin:</strong> abdomauhaaldeen@gmail.com<br>
          <span style="opacity:0.85;">Demo Artist: amina.elhassan@alraseem.sd</span>
        </div>
      ` : tab === 'signup' ? `
        <form id="authSignupForm">
          <div class="form-row">
            <div class="form-group"><label>${t('fullName')}</label><input class="input" name="full_name" required /></div>
            <div class="form-group"><label>${t('username')}</label><input class="input" name="username" required /></div>
          </div>
          <div class="form-group"><label>${t('email')}</label><input type="email" class="input" name="email" required /></div>
          <div class="form-row">
            <div class="form-group"><label>${t('password')}</label><input type="password" class="input" name="password" minlength="6" required /></div>
            <div class="form-group"><label>${t('specialization')}</label><input class="input" name="specialization" placeholder="فنان تشكيلي / رسام رقمي" /></div>
          </div>
          <div class="form-group"><label>${t('city')}</label><input class="input" name="city" placeholder="الخرطوم / أم درمان" /></div>
          <button type="submit" class="btn btn-gold" style="width:100%;">${t('signupBtn')}</button>
        </form>
      ` : `
        <form id="authRecoverForm">
          <div class="form-group"><label>${t('email')}</label><input type="email" class="input" name="email" required /></div>
          <div class="form-group"><label>${t('resetCode')} (بعد الطلب الأول)</label><input class="input" name="reset_code" /></div>
          <div class="form-group"><label>${t('newPassword')}</label><input type="password" class="input" name="new_password" /></div>
          <button type="submit" class="btn btn-gold" style="width:100%;">${t('recoverPassword')}</button>
        </form>
      `}
    `);
    document.getElementById('closeModalBtn').onclick = closeModal;
    document.getElementById('tabLogin').onclick = () => openAuthModal('login');
    document.getElementById('tabSignup').onclick = () => openAuthModal('signup');
    document.getElementById('tabRecover').onclick = () => openAuthModal('recover');

    const lf = document.getElementById('authLoginForm');
    if (lf) lf.onsubmit = async (e) => {
      e.preventDefault();
      try {
        state.user = await DS.login(lf.email.value, lf.password.value);
        closeModal();
        await refreshData();
        toast(`${t('authWelcome')} — ${state.user.full_name}`);
        render();
      } catch (err) { toast(err.message, true); }
    };

    const sf = document.getElementById('authSignupForm');
    if (sf) sf.onsubmit = async (e) => {
      e.preventDefault();
      try {
        state.user = await DS.register({
          full_name: sf.full_name.value, username: sf.username.value, email: sf.email.value,
          password: sf.password.value, specialization: sf.specialization.value, city: sf.city.value,
        });
        closeModal();
        await refreshData();
        toast(`${t('authWelcome')} — ${state.user.full_name}`);
        render();
      } catch (err) { toast(err.message, true); }
    };

    const rf = document.getElementById('authRecoverForm');
    if (rf) rf.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await DS.recover(rf.email.value, rf.reset_code.value, rf.new_password.value);
        if (res.reset) { toast('تم تغيير كلمة المرور بنجاح'); openAuthModal('login'); }
        else if (res.demo_reset_code) toast(`رمز الاستعادة: ${res.demo_reset_code}`);
        else toast(res.message || 'تم الإرسال');
      } catch (err) { toast(err.message, true); }
    };
  }

  function openUploadModal(editArt = null) {
    if (!state.user) { toast(t('loginRequired'), true); return openAuthModal('login'); }
    let chosenDataUrl = editArt ? editArt.image_url : '';
    openModal(`
      <div class="modal-head">
        <h2>${editArt ? t('editArtworkTitle') : t('uploadModalTitle')}</h2>
        <button class="icon-btn" id="closeModalBtn">${IC.close}</button>
      </div>
      <form id="uploadForm">
        ${!editArt ? `
          <div class="upload-dropzone" id="dropZone">
            ${IC.upload}
            <div style="font-weight:700;margin-top:6px;">${t('dropImage')}</div>
            <div style="font-size:0.78rem;color:var(--text-subtle);margin-top:3px;">${t('preserveQuality')}</div>
            <input type="file" id="artFileInput" accept="image/*" style="display:none;" />
            <img id="uploadPreview" class="upload-preview" style="display:none;" alt="Preview" />
          </div>
        ` : ''}
        <div class="form-group" style="margin-top:14px;"><label>${t('artworkTitle')}</label><input class="input" name="title" value="${esc(editArt?.title || '')}" required /></div>
        <div class="form-group"><label>${t('artworkDesc')}</label><textarea class="textarea" name="description">${esc(editArt?.description || '')}</textarea></div>
        <div class="form-row">
          <div class="form-group"><label>${t('artworkCat')}</label>
            <select class="select" name="category_id" style="width:100%">
              ${state.categories.map((c) => `<option value="${esc(c.id)}" ${editArt?.category_id === c.id ? 'selected' : ''}>${esc(catName(c))}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label>${t('creationDate')}</label><input type="date" class="input" name="creation_date" value="${esc(editArt?.creation_date || new Date().toISOString().slice(0, 10))}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>${t('technique')}</label><input class="input" name="technique" value="${esc(editArt?.technique || '')}" placeholder="زيت / رقمي / فحم" /></div>
          <div class="form-group"><label>${t('materials')}</label><input class="input" name="materials" value="${esc(editArt?.materials || '')}" placeholder="كانفاس / ورق قطني" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>${t('hashtags')}</label><input class="input" name="hashtags" value="${esc((editArt?.hashtags || []).join(', '))}" placeholder="سودان, نيل, تراث" /></div>
          <div class="form-group"><label>${t('visibility')}</label>
            <select class="select" name="visibility" style="width:100%">
              <option value="public" ${editArt?.visibility !== 'private' ? 'selected' : ''}>${t('publicOpt')}</option>
              <option value="private" ${editArt?.visibility === 'private' ? 'selected' : ''}>${t('privateOpt')}</option>
            </select>
          </div>
        </div>
        <label style="display:flex;align-items:center;gap:8px;margin-bottom:16px;font-size:0.86rem;color:var(--text-muted);cursor:pointer;">
          <input type="checkbox" name="allow_download" ${editArt?.allow_download !== false ? 'checked' : ''} style="accent-color:var(--gold);width:17px;height:17px;" />
          ${t('allowDownload')}
        </label>
        <button type="submit" class="btn btn-gold" style="width:100%;">${t('submit')}</button>
      </form>
    `);
    document.getElementById('closeModalBtn').onclick = closeModal;

    if (!editArt) {
      const dz = document.getElementById('dropZone');
      const inp = document.getElementById('artFileInput');
      const prev = document.getElementById('uploadPreview');
      dz.onclick = () => inp.click();
      inp.onchange = () => {
        const file = inp.files && inp.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          chosenDataUrl = reader.result;
          prev.src = chosenDataUrl;
          prev.style.display = 'block';
        };
        reader.readAsDataURL(file);
      };
    }

    document.getElementById('uploadForm').onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      if (!editArt && !chosenDataUrl) return toast('يرجى اختيار صورة العمل الفني أولاً', true);
      try {
        const payload = {
          title: f.title.value, description: f.description.value, category_id: f.category_id.value,
          creation_date: f.creation_date.value, technique: f.technique.value, materials: f.materials.value,
          hashtags: f.hashtags.value, visibility: f.visibility.value, allow_download: f.allow_download.checked,
          image_data: editArt ? undefined : chosenDataUrl,
        };
        if (editArt) await DS.updateArtwork(editArt.id, payload);
        else await DS.createArtwork(payload);
        closeModal();
        await refreshData();
        toast(editArt ? 'تم تحديث العمل الفني' : 'تم نشر العمل الفني بنجاح');
        state.view = 'museum';
        render();
      } catch (err) { toast(err.message, true); }
    };
  }

  function openEditProfileModal() {
    const p = state.user;
    if (!p) return;
    let avatarData = '';
    let coverData = '';
    openModal(`
      <div class="modal-head">
        <h2>${t('editProfile')}</h2>
        <button class="icon-btn" id="closeModalBtn">${IC.close}</button>
      </div>
      <form id="editProfileForm">
        <div class="form-row">
          <div class="form-group"><label>Avatar</label><input type="file" id="epAvatar" accept="image/*" class="input" /></div>
          <div class="form-group"><label>Cover</label><input type="file" id="epCover" accept="image/*" class="input" /></div>
        </div>
        <div class="form-group"><label>${t('fullName')}</label><input class="input" name="full_name" value="${esc(p.full_name)}" required /></div>
        <div class="form-group"><label>${t('bio')}</label><textarea class="textarea" name="bio">${esc(p.bio || '')}</textarea></div>
        <div class="form-row">
          <div class="form-group"><label>${t('city')}</label><input class="input" name="city" value="${esc(p.city || '')}" /></div>
          <div class="form-group"><label>${t('country')}</label><input class="input" name="country" value="${esc(p.country || 'السودان')}" /></div>
        </div>
        <div class="form-group"><label>${t('specialization')}</label><input class="input" name="specialization" value="${esc(p.specialization || '')}" /></div>
        <button type="submit" class="btn btn-gold" style="width:100%;">${t('submit')}</button>
      </form>
    `);
    document.getElementById('closeModalBtn').onclick = closeModal;
    document.getElementById('epAvatar').onchange = (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const r = new FileReader(); r.onload = () => { avatarData = r.result; }; r.readAsDataURL(f);
    };
    document.getElementById('epCover').onchange = (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const r = new FileReader(); r.onload = () => { coverData = r.result; }; r.readAsDataURL(f);
    };
    document.getElementById('editProfileForm').onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      try {
        state.user = await DS.updateProfile(p.id, {
          full_name: f.full_name.value, bio: f.bio.value, city: f.city.value,
          country: f.country.value, specialization: f.specialization.value,
          avatar_data: avatarData || undefined, cover_data: coverData || undefined,
        });
        closeModal();
        await refreshData();
        toast('تم تحديث الملف الشخصي');
        render();
      } catch (err) { toast(err.message, true); }
    };
  }

  function openSyncModal() {
    const sbCfg = DS.getSupabaseConfig();
    const curMode = DS.getMode();
    const modeLabel = curMode === 'supabase' ? '☁️ SUPABASE CLOUD (متصل بالسحابة)' : (curMode === 'remote' ? '🌐 NODE SERVER' : '📱 LOCAL (بدون إنترنت)');
    openModal(`
      <div class="modal-head">
        <h2>${t('syncSettings')}</h2>
        <button class="icon-btn" id="closeModalBtn">${IC.close}</button>
      </div>
      <div class="badge ${curMode === 'supabase' ? 'badge-success' : ''}" style="margin-bottom:14px;">${modeLabel}</div>
      <p style="font-size:0.84rem;color:var(--text-muted);margin-top:0;">
        أدخل بيانات مشروع <strong>Supabase</strong> المجاني لتفعيل المزامنة السحابية الحية لجميع المستخدمين (تسجيل، رفع أعمال بدقة كاملة، تعليقات صوتية، إشعارات، ولوحة الإدارة).
      </p>
      <form id="syncForm">
        <div class="form-group">
          <label>Supabase Project URL</label>
          <input class="input" name="sbUrl" value="${esc(sbCfg.url)}" placeholder="https://xxxxxxxxxxxx.supabase.co" dir="ltr" />
        </div>
        <div class="form-group">
          <label>Supabase Anon Public Key</label>
          <textarea class="textarea" name="sbKey" style="min-height:70px;font-size:0.78rem;" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." dir="ltr">${esc(sbCfg.anonKey)}</textarea>
        </div>
        <div class="form-group">
          <label>${t('apiUrlLabel')}</label>
          <input class="input" name="apiUrl" value="${esc(DS.getApiUrl())}" placeholder="https://your-node-server.com" dir="ltr" />
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-gold" type="submit" style="flex:1;">حفظ واختبار الاتصال</button>
          <button class="btn btn-ghost" type="button" id="resetLocalModeBtn">الوضع المحلي</button>
        </div>
      </form>
    `);
    document.getElementById('closeModalBtn').onclick = closeModal;
    document.getElementById('resetLocalModeBtn').onclick = async () => {
      DS.setSupabaseConfig('', '');
      DS.setApiUrl('');
      await DS.init();
      state.user = await DS.refreshMe();
      await refreshData();
      closeModal();
      toast('تم التحويل إلى الوضع المحلي');
      render();
    };
    document.getElementById('syncForm').onsubmit = async (e) => {
      e.preventDefault();
      const sbUrl = e.target.sbUrl.value.trim();
      const sbKey = e.target.sbKey.value.trim();
      const apiUrl = e.target.apiUrl.value.trim();
      try {
        DS.setSupabaseConfig(sbUrl, sbKey);
        if (!sbUrl) DS.setApiUrl(apiUrl);
        const info = await DS.init();
        if (sbUrl && info.mode !== 'supabase') {
          toast('تعذر الاتصال بـ Supabase — تأكد من الرابط والمفتاح وتشغيل schema.sql', true);
          return;
        }
        state.user = await DS.refreshMe();
        await refreshData();
        closeModal();
        toast(info.mode === 'supabase' ? 'تم الاتصال بخادم Supabase السحابي بنجاح!' : `Mode: ${info.mode.toUpperCase()}`);
        render();
      } catch (err) {
        toast('خطأ في الاتصال: ' + err.message, true);
      }
    };
  }

  // ---------- ARTWORK FULL-SCREEN VIEWER & VOICE COMMENTS ----------
  async function openArtworkViewer(id) {
    try {
      const a = await DS.getArtworkDetail(id);
      state.activeArtwork = a;
      state.replyToId = null;
      renderViewerModal();
    } catch (err) { toast(err.message, true); }
  }

  function renderViewerModal() {
    const a = state.activeArtwork;
    if (!a) return;
    const canManage = state.user && (state.user.id === a.artist_id || isAdmin());
    const topComments = (a.comments || []).filter((c) => !c.parent_id);
    const repliesOf = (cid) => (a.comments || []).filter((c) => c.parent_id === cid);

    const renderCmt = (c, isReply = false) => `
      <div class="comment-item ${isReply ? 'reply' : ''}">
        <div class="comment-head">
          <span class="comment-author">${imgTag(c.user?.avatar_url, artistName(c.user))} ${esc(artistName(c.user))}</span>
          <div style="display:flex;align-items:center;gap:8px;font-size:0.74rem;color:var(--text-subtle);">
            <span>${timeAgo(c.created_at)}</span>
            ${!isReply ? `<button data-reply-cmt="${esc(c.id)}" style="color:var(--gold);font-weight:700;">${t('reply')}</button>` : ''}
            ${state.user && (state.user.id === c.user_id || isAdmin()) ? `<button data-del-cmt="${esc(c.id)}" style="color:#FF8A86;">${IC.trash}</button>` : ''}
          </div>
        </div>
        ${c.content ? `<div>${esc(c.content)}</div>` : ''}
        ${c.audio_url ? `<audio controls preload="none" ${c.audio_url.startsWith('idb:') ? `data-media-src="${esc(c.audio_url)}"` : `src="${esc(c.audio_url)}"`}></audio>` : ''}
      </div>
    `;

    openModal(`
      <div class="viewer-grid">
        <div class="viewer-image-pane">
          ${imgTag(a.image_url, artTitle(a), '', false)}
          <button class="icon-btn" id="closeModalBtn" style="position:absolute;top:14px;inset-inline-end:14px;background:rgba(12,12,12,0.85);">${IC.close}</button>
        </div>
        <div class="viewer-side">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <span class="badge">${esc(catName(a.category))}</span>
            <div style="display:flex;gap:6px;">
              ${canManage ? `
                <button class="icon-btn" id="vwEditArt" title="${t('edit')}">${IC.edit}</button>
                <button class="icon-btn" id="vwDelArt" style="color:#FF8A86;" title="${t('delete')}">${IC.trash}</button>
              ` : ''}
              <button class="icon-btn" id="vwReportArt" title="${t('report')}">${IC.flag}</button>
            </div>
          </div>

          <h2 style="font-family:var(--font-display);margin:10px 0 4px;font-size:1.55rem;">${esc(artTitle(a))}</h2>
          <div class="artist-inline" id="vwOpenArtist" style="margin-bottom:10px;">
            ${imgTag(a.artist?.avatar_url, artistName(a.artist))}
            <span style="color:var(--gold);font-weight:700;">${esc(artistName(a.artist))} ${a.artist?.is_verified ? IC.verified : ''}</span>
          </div>
          ${a.description ? `<p style="margin:0 0 10px;font-size:0.9rem;color:var(--text-muted);">${esc(a.description)}</p>` : ''}

          <div class="spec-grid">
            <div><strong>${t('technique')}</strong>${esc(a.technique || '—')}</div>
            <div><strong>${t('materials')}</strong>${esc(a.materials || '—')}</div>
            <div><strong>${t('creationDate')}</strong>${esc(a.creation_date || '—')}</div>
            <div><strong>${t('statViews')}</strong>${a.views_count || 0}</div>
          </div>

          <div class="tags-row">${(a.hashtags || []).map((tag) => `<span class="tag" data-search-tag="${esc(tag)}">#${esc(tag)}</span>`).join('')}</div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;">
            <button class="btn ${a.is_liked ? 'btn-gold' : 'btn-ghost'} btn-sm" id="vwLikeBtn">${a.is_liked ? IC.heartFill : IC.heart} ${a.likes_count || 0}</button>
            <button class="btn ${a.is_favorited ? 'btn-outline' : 'btn-ghost'} btn-sm" id="vwFavBtn">${a.is_favorited ? IC.favFill : IC.fav} ${a.is_favorited ? t('savedFav') : t('saveFav')}</button>
            <button class="btn btn-gold btn-sm" id="vwDownloadBtn">${IC.download} ${t('download')}</button>
            <button class="btn btn-ghost btn-sm" id="vwWhatsappBtn">${IC.share} ${t('shareWhatsapp')}</button>
            <button class="btn btn-ghost btn-sm" id="vwCopyBtn">${t('copyLink')}</button>
          </div>

          <div class="comments-box">
            <h4 style="margin:0;color:var(--gold);">${t('comments')} (${(a.comments || []).length})</h4>
            ${state.replyToId ? `<div style="font-size:0.78rem;color:var(--gold);display:flex;justify-content:space-between;"><span>رد على تعليق</span><button id="cancelReplyBtn" style="color:#FF8A86;">${t('cancel')}</button></div>` : ''}
            <div id="voiceRecContainer"></div>
            <form id="commentForm" style="display:flex;gap:8px;">
              <input class="input" id="commentInput" placeholder="${t('writeComment')}" />
              <button type="button" class="icon-btn" id="voiceBtn" title="${t('recordVoice')}">${IC.mic}</button>
              <button type="submit" class="btn btn-gold btn-sm">${t('send')}</button>
            </form>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:6px;">
              ${topComments.length ? topComments.map((c) => renderCmt(c) + repliesOf(c.id).map((r) => renderCmt(r, true)).join('')).join('') : `<div style="font-size:0.84rem;color:var(--text-subtle);">كن أول من يضيف تعليقاً فنياً أو صوتياً.</div>`}
            </div>
          </div>
        </div>
      </div>
    `, true);

    hydrateMedia();
    const imgEl = document.querySelector('.viewer-image-pane img');
    if (imgEl) imgEl.onclick = () => imgEl.classList.toggle('zoomed');
    document.getElementById('closeModalBtn').onclick = closeModal;
    document.getElementById('vwOpenArtist').onclick = () => { closeModal(); state.profileId = a.artist_id; state.view = 'profile'; render(); };
    document.getElementById('vwLikeBtn').onclick = () => handleLike(a.id, true);
    document.getElementById('vwFavBtn').onclick = () => handleFavorite(a.id, true);
    document.getElementById('vwDownloadBtn').onclick = () => handleDownload(a);
    document.getElementById('vwWhatsappBtn').onclick = () => handleShare(a, true);
    document.getElementById('vwCopyBtn').onclick = () => copyShareLink(a);
    document.getElementById('vwReportArt').onclick = () => handleReport(a.id);

    const ed = document.getElementById('vwEditArt');
    if (ed) ed.onclick = () => openUploadModal(a);
    const dl = document.getElementById('vwDelArt');
    if (dl) dl.onclick = async () => {
      if (!confirm('هل تريد حذف هذا العمل الفني نهائياً؟')) return;
      await DS.deleteArtwork(a.id);
      closeModal();
      await refreshData();
      toast('تم حذف العمل الفني');
      render();
    };
    const cr = document.getElementById('cancelReplyBtn');
    if (cr) cr.onclick = () => { state.replyToId = null; renderViewerModal(); };

    document.querySelectorAll('[data-reply-cmt]').forEach((b) => {
      b.onclick = () => { state.replyToId = b.getAttribute('data-reply-cmt'); renderViewerModal(); document.getElementById('commentInput')?.focus(); };
    });
    document.querySelectorAll('[data-del-cmt]').forEach((b) => {
      b.onclick = async () => {
        await DS.deleteComment(b.getAttribute('data-del-cmt'));
        state.activeArtwork = await DS.getArtworkDetail(a.id);
        renderViewerModal();
      };
    });

    document.getElementById('commentForm').onsubmit = async (e) => {
      e.preventDefault();
      if (!state.user) { toast(t('loginRequired'), true); return openAuthModal('login'); }
      const val = document.getElementById('commentInput').value.trim();
      if (!val) return;
      await DS.addComment(a.id, { content: val, parent_id: state.replyToId });
      state.replyToId = null;
      state.activeArtwork = await DS.getArtworkDetail(a.id);
      await refreshData();
      renderViewerModal();
      renderTopbar();
    };

    document.getElementById('voiceBtn').onclick = () => toggleVoiceRecording(a.id);
  }

  function stopVoiceRec(discard = false) {
    if (state.recTimer) { clearInterval(state.recTimer); state.recTimer = null; }
    if (state.recorder && state.recorder.state !== 'inactive') {
      state.recorder._discard = discard;
      state.recorder.stop();
    }
    state.recorder = null;
  }

  async function toggleVoiceRecording(artworkId) {
    if (!state.user) { toast(t('loginRequired'), true); return openAuthModal('login'); }
    if (state.recorder && state.recorder.state === 'recording') {
      stopVoiceRec(false);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return toast('الميكروفون غير مدعوم في هذا المتصفح', true);
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      state.recChunks = [];
      state.recSec = 0;
      state.recorder = mr;
      const box = document.getElementById('voiceRecContainer');
      const paint = () => {
        if (box) box.innerHTML = `<div class="voice-bar"><span class="rec-dot"></span><span>${t('recording')} ${state.recSec}s</span><button class="btn btn-gold btn-sm" style="margin-inline-start:auto;" id="stopRecInline">${t('stopRecording')}</button></div>`;
        const sb = document.getElementById('stopRecInline');
        if (sb) sb.onclick = () => stopVoiceRec(false);
      };
      paint();
      state.recTimer = setInterval(() => { state.recSec++; paint(); }, 1000);
      mr.ondataavailable = (ev) => { if (ev.data.size > 0) state.recChunks.push(ev.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        if (box) box.innerHTML = '';
        if (mr._discard || !state.recChunks.length) return;
        const blob = new Blob(state.recChunks, { type: mr.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = async () => {
          await DS.addComment(artworkId, { content: '', audio_data: reader.result, audio_duration_sec: state.recSec, parent_id: state.replyToId });
          state.replyToId = null;
          state.activeArtwork = await DS.getArtworkDetail(artworkId);
          toast('تم إرسال التعليق الصوتي بنجاح');
          renderViewerModal();
        };
        reader.readAsDataURL(blob);
      };
      mr.start();
    } catch (err) {
      toast('تعذر الوصول للميكروفون: ' + err.message, true);
    }
  }

  // ---------- INTERACTIONS ----------
  async function handleLike(id, inViewer = false) {
    if (!state.user) { toast(t('loginRequired'), true); return openAuthModal('login'); }
    await DS.toggleLike(id);
    await refreshData();
    if (inViewer) { state.activeArtwork = await DS.getArtworkDetail(id); renderViewerModal(); }
    render();
  }

  async function handleFavorite(id, inViewer = false) {
    if (!state.user) { toast(t('loginRequired'), true); return openAuthModal('login'); }
    await DS.toggleFavorite(id);
    await refreshData();
    if (inViewer) { state.activeArtwork = await DS.getArtworkDetail(id); renderViewerModal(); }
    render();
  }

  async function handleDownload(art) {
    if (!art.allow_download) return toast(t('downloadDisabled'), true);
    try {
      await DS.recordDownload(art.id);
      let url = art.image_url;
      if (url.startsWith('idb:')) url = await DS.resolveMedia(url);
      const safeName = `${(art.title || 'alraseem-artwork').replace(/[^\w\u0600-\u06FF-]+/g, '_')}.jpg`;
      // Native Android APK direct save to Gallery/Downloads
      if (window.AndroidBridge && typeof window.AndroidBridge.saveArtwork === 'function') {
        window.AndroidBridge.saveArtwork(url, safeName);
        toast(t('downloaded'));
        return;
      }
      // Browser / PWA download
      const link = document.createElement('a');
      link.href = url;
      link.download = safeName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast(t('downloaded'));
    } catch (err) { toast(err.message, true); }
  }

  function handleShare(art, forceWhatsapp = false) {
    const shareText = `${artTitle(art)} — ${artistName(art.artist)} | ${t('brandAr')}\n${location.origin || 'https://alraseem-sudani.app'}#art=${art.id}`;
    if (!forceWhatsapp && window.AndroidBridge && typeof window.AndroidBridge.shareText === 'function') {
      window.AndroidBridge.shareText(artTitle(art), shareText);
      return;
    }
    if (forceWhatsapp) {
      window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener');
      return;
    }
    if (navigator.share) {
      navigator.share({ title: artTitle(art), text: shareText }).catch(() => {});
    } else {
      copyShareLink(art);
    }
  }

  function copyShareLink(art) {
    const url = `${location.origin || 'https://alraseem-sudani.app'}#art=${art.id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    toast(t('linkCopied'));
  }

  async function handleReport(artId) {
    if (!state.user) { toast(t('loginRequired'), true); return openAuthModal('login'); }
    const reason = prompt('سبب الإبلاغ عن المحتوى:', 'محتوى غير مناسب');
    if (!reason) return;
    await DS.createReport({ target_type: 'artwork', target_id: artId, reason });
    toast('تم إرسال البلاغ للإدارة للمراجعة');
  }

  // ---------- GLOBAL EVENT DELEGATION ----------
  document.addEventListener('click', async (e) => {
    const navEl = e.target.closest('[data-nav]');
    if (navEl) {
      const target = navEl.getAttribute('data-nav');
      if (target === 'profile') state.profileId = state.user?.id || null;
      state.view = target;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (e.target.closest('#langToggle')) {
      state.lang = state.lang === 'ar' ? 'en' : 'ar';
      localStorage.setItem(LANG_KEY, state.lang);
      render();
      return;
    }
    if (e.target.closest('#btnOpenUpload, #heroUploadBtn, #museumUploadBtn, #commUploadBtn, #profUploadBtn')) {
      openUploadModal();
      return;
    }
    if (e.target.closest('#btnOpenAuth, #favLoginBtn, #ntfLoginBtn, #profLoginBtn')) {
      openAuthModal('login');
      return;
    }
    if (e.target.closest('#btnEditProfile')) { openEditProfileModal(); return; }
    if (e.target.closest('#btnSyncSettings, #btnTopSync')) { openSyncModal(); return; }
    if (e.target.closest('#btnLogout')) {
      await DS.logout();
      state.user = null;
      state.notifications = [];
      state.view = 'home';
      await refreshData();
      toast('تم تسجيل الخروج');
      render();
      return;
    }
    if (e.target.closest('#markAllReadBtn')) {
      await DS.markNotificationsRead();
      state.notifications = await DS.getNotifications();
      render();
      return;
    }
    if (e.target.closest('#btnExportBackup')) {
      const json = DS.exportBackup();
      const blob = new Blob([json], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `alraseem-sudani-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      toast(t('exportReady'));
      return;
    }

    const pickCat = e.target.closest('[data-pick-cat]');
    if (pickCat) { state.filters.category = pickCat.getAttribute('data-pick-cat'); state.view = 'museum'; render(); return; }

    const catFilter = e.target.closest('[data-cat-filter]');
    if (catFilter) { state.filters.category = catFilter.getAttribute('data-cat-filter'); render(); return; }

    const tagEl = e.target.closest('[data-search-tag]');
    if (tagEl) {
      closeModal();
      state.filters.search = '#' + tagEl.getAttribute('data-search-tag');
      state.view = 'museum';
      render();
      return;
    }

    const openArt = e.target.closest('[data-open-art]');
    if (openArt) { openArtworkViewer(openArt.getAttribute('data-open-art')); return; }

    const openProf = e.target.closest('[data-open-profile]');
    if (openProf) {
      const pid = openProf.getAttribute('data-open-profile');
      if (pid) { state.profileId = pid; state.view = 'profile'; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      return;
    }

    const likeBtn = e.target.closest('[data-like-art]');
    if (likeBtn) { e.stopPropagation(); handleLike(likeBtn.getAttribute('data-like-art')); return; }

    const favBtn = e.target.closest('[data-fav-art]');
    if (favBtn) { e.stopPropagation(); handleFavorite(favBtn.getAttribute('data-fav-art')); return; }

    const shareBtn = e.target.closest('[data-share-art]');
    if (shareBtn) {
      const art = state.artworks.find((x) => x.id === shareBtn.getAttribute('data-share-art'));
      if (art) handleShare(art);
      return;
    }

    const dlBtn = e.target.closest('[data-download-art]');
    if (dlBtn) {
      const art = state.artworks.find((x) => x.id === dlBtn.getAttribute('data-download-art'));
      if (art) handleDownload(art);
      return;
    }

    const folBtn = e.target.closest('[data-follow-id]');
    if (folBtn) {
      if (!state.user) { toast(t('loginRequired'), true); return openAuthModal('login'); }
      await DS.toggleFollow(folBtn.getAttribute('data-follow-id'));
      await refreshData();
      render();
      return;
    }

    const admTab = e.target.closest('[data-admin-tab]');
    if (admTab) { state.adminTab = admTab.getAttribute('data-admin-tab'); render(); return; }

    // Admin actions
    const afu = e.target.closest('[data-adm-feat-user]');
    if (afu) { await DS.adminUpdateUser(afu.getAttribute('data-adm-feat-user'), { is_featured: afu.getAttribute('data-val') === 'true' }); await refreshData(); render(); return; }
    const asu = e.target.closest('[data-adm-suspend]');
    if (asu) { await DS.adminUpdateUser(asu.getAttribute('data-adm-suspend'), { is_suspended: asu.getAttribute('data-val') === 'true' }); await refreshData(); render(); return; }
    const afa = e.target.closest('[data-adm-feat-art]');
    if (afa) { await DS.adminUpdateArtwork(afa.getAttribute('data-adm-feat-art'), { is_featured: afa.getAttribute('data-val') === 'true' }); await refreshData(); render(); return; }
    const awk = e.target.closest('[data-adm-week]');
    if (awk) { await DS.adminUpdateArtwork(awk.getAttribute('data-adm-week'), { is_artwork_of_week: true }); await refreshData(); toast('تم تعيين عمل الأسبوع'); render(); return; }
    const ada = e.target.closest('[data-adm-del-art]');
    if (ada) { if (confirm('حذف العمل؟')) { await DS.deleteArtwork(ada.getAttribute('data-adm-del-art')); await refreshData(); render(); } return; }
    const adc = e.target.closest('[data-adm-del-cmt]');
    if (adc) { await DS.deleteComment(adc.getAttribute('data-adm-del-cmt')); await refreshData(); render(); return; }
    const arpt = e.target.closest('[data-adm-rpt]');
    if (arpt) { await DS.adminUpdateReport(arpt.getAttribute('data-adm-rpt'), arpt.getAttribute('data-status')); render(); return; }
    const adann = e.target.closest('[data-adm-del-ann]');
    if (adann) { await DS.adminDeleteAnnouncement(adann.getAttribute('data-adm-del-ann')); await refreshData(); render(); return; }

    const nItem = e.target.closest('[data-notif-target]');
    if (nItem) {
      const tid = nItem.getAttribute('data-notif-target');
      const typ = nItem.getAttribute('data-notif-type');
      if (tid === 'admin' && isAdmin()) { state.view = 'admin'; render(); }
      else if (['like', 'comment', 'reply'].includes(typ) && tid) openArtworkViewer(tid);
      else if (typ === 'follow' && tid) { state.profileId = tid; state.view = 'profile'; render(); }
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'museumSearch') {
      state.filters.search = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const inp = document.getElementById('museumSearch');
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    }
    if (e.target.id === 'artistSearch') {
      state.filters.artistSearch = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const inp = document.getElementById('artistSearch');
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    }
  });

  document.addEventListener('change', async (e) => {
    if (e.target.id === 'museumSort') { state.filters.sort = e.target.value; render(); }
    if (e.target.hasAttribute('data-adm-role')) {
      try {
        await DS.adminUpdateUser(e.target.getAttribute('data-adm-role'), { role: e.target.value });
        toast('تم تحديث الصلاحية');
        await refreshData();
        render();
      } catch (err) { toast(err.message, true); }
    }
  });

  document.addEventListener('submit', async (e) => {
    if (e.target.id === 'admCatForm') {
      e.preventDefault();
      await DS.adminAddCategory({ name_ar: e.target.name_ar.value, name_en: e.target.name_en.value });
      await refreshData();
      toast('تم إضافة التصنيف');
      render();
    }
    if (e.target.id === 'admAnnForm') {
      e.preventDefault();
      await DS.adminAddAnnouncement({ title_ar: e.target.title_ar.value, body_ar: e.target.body_ar.value, kind: e.target.kind.value });
      await refreshData();
      toast('تم نشر الإعلان وإرسال الإشعارات للجميع');
      render();
    }
  });

  // ---------- BOOT ----------
  async function boot() {
    applyLang();
    await DS.init();
    state.user = await DS.refreshMe();
    await refreshData();
    render();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  boot();
})();
