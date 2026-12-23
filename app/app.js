/* ==========================================================================
   ALRASEEM SUDANI | الرسيم السوداني — v2 Social Edition
   Complete Interactive Digital Art Museum & Facebook-Style Artist Community
   ========================================================================== */
(function () {
  'use strict';

  const DS = window.DataService;
  const LANG_KEY = 'alraseem_lang';

  const REACTIONS = [
    { key: 'like', emoji: '👍', labelKey: 'reactLike', color: '#5DA9FF' },
    { key: 'love', emoji: '❤️', labelKey: 'reactLove', color: '#FF5D7A' },
    { key: 'wow', emoji: '😮', labelKey: 'reactWow', color: '#FFD166' },
    { key: 'fire', emoji: '🔥', labelKey: 'reactFire', color: '#FF8C42' },
    { key: 'clap', emoji: '👏', labelKey: 'reactClap', color: '#D4AF37' },
  ];
  const R_MAP = Object.fromEntries(REACTIONS.map((r) => [r.key, r]));

  const state = {
    lang: localStorage.getItem(LANG_KEY) || 'ar',
    view: 'home', // home | museum | artists | community | messages | favorites | notifications | profile | admin
    adminTab: 'overview',
    profileId: null,
    profileTab: 'works', // works | posts | followers | following | saved | about
    feedTab: 'all', // all | following | top | mine
    chatPeerId: null,
    chatMessages: [],
    conversations: [],
    unreadMessages: 0,
    openTrayArtId: null,
    expandedComments: new Set(),
    inlineReplyTo: {}, // artworkId -> commentId
    profileListCache: { followers: [], following: [] },
    storyTimer: null,
    storyIndex: 0,
    storiesList: [],
    user: null,
    categories: [],
    artworks: [],
    profiles: [],
    announcements: [],
    notifications: [],
    filters: { search: '', category: 'all', sort: 'newest', artistSearch: '' },
    activeArtwork: null,
    replyToId: null,
    composerImage: '',
    mediaCache: new Map(),
    recorder: null,
    recChunks: [],
    recTimer: null,
    recSec: 0,
    longPressTimer: null,
  };

  // ---------- SVG ICONS ----------
  const IC = {
    home: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z"/></svg>`,
    museum: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-6 6-2-2-5 5"/></svg>`,
    artists: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    community: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    msg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    fav: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
    favFill: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
    bell: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    user: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg>`,
    shield: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    upload: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
    image: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>`,
    download: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    heart: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    heartFill: `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    thumb: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/><path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>`,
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
    send: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
    settings: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  };

  // ---------- HELPERS ----------
  const t = (k) => (window.I18N[state.lang] && window.I18N[state.lang][k]) || k;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isAdmin = () => Boolean(state.user && (state.user.role === 'super_admin' || state.user.role === 'admin'));
  const catName = (cat) => cat ? (state.lang === 'ar' ? cat.name_ar : cat.name_en) : '';
  const artTitle = (a) => (state.lang === 'ar' ? a.title : (a.title_en || a.title));
  const artistName = (p) => p ? (state.lang === 'ar' ? p.full_name : (p.full_name_en || p.full_name)) : '';
  const roleLabel = (r) => ({ super_admin: t('superAdminBadge'), admin: t('adminBadge'), artist: t('artistBadge'), user: t('userBadge') }[r] || r);
  const timeAgo = (iso) => {
    const diff = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diff < 60) return state.lang === 'ar' ? 'الآن' : 'Just now';
    if (diff < 3600) return state.lang === 'ar' ? `قبل ${Math.floor(diff / 60)} د` : `${Math.floor(diff / 60)}m`;
    if (diff < 86400) return state.lang === 'ar' ? `قبل ${Math.floor(diff / 3600)} س` : `${Math.floor(diff / 3600)}h`;
    return state.lang === 'ar' ? `قبل ${Math.floor(diff / 86400)} يوم` : `${Math.floor(diff / 86400)}d`;
  };

  function toast(msg, isError = false) {
    if (window.AndroidBridge && typeof window.AndroidBridge.showToast === 'function' && msg.length < 70) {
      try { window.AndroidBridge.showToast(msg); } catch {}
    }
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast' + (isError ? ' error' : '');
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 260); }, 2600);
  }

  function copyText(str) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).catch(() => fallbackCopy(str));
    } else {
      fallbackCopy(str);
    }
  }
  function fallbackCopy(str) {
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch {}
    ta.remove();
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

  function imgTag(src, alt, cls = '', lazy = true, extraAttr = '') {
    const safeSrc = src && src.startsWith('idb:') ? 'assets/brand-logo.jpg' : (src || 'assets/brand-logo.jpg');
    const dataAttr = src && src.startsWith('idb:') ? ` data-media-src="${esc(src)}"` : '';
    return `<img src="${esc(safeSrc)}"${dataAttr} alt="${esc(alt)}" class="${cls}"${lazy ? ' loading="lazy"' : ''}${extraAttr ? ' ' + extraAttr : ''} />`;
  }

  async function ensureUser() {
    if (state.user) return state.user;
    if (DS.getMode() === 'local') {
      state.user = await DS.loginAsGuest();
      await refreshData();
      toast(state.lang === 'ar' ? 'تم تفعيل حساب الزائر التفاعلي' : 'Guest artist session enabled');
      return state.user;
    }
    toast(t('loginRequired'), true);
    openAuthModal('login');
    return null;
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
    state.storiesList = artworks.filter((a) => a.image_url).slice(0, 10);
    if (state.user) {
      const [notifs, convs, unreadMsgs] = await Promise.all([
        DS.getNotifications(),
        DS.getConversations(),
        DS.getUnreadMessagesCount(),
      ]);
      state.notifications = notifs;
      state.conversations = convs;
      state.unreadMessages = unreadMsgs;
      const freshMe = profiles.find((p) => p.id === state.user.id);
      if (freshMe) state.user = freshMe;
    } else {
      state.notifications = [];
      state.conversations = [];
      state.unreadMessages = 0;
    }
  }

  function reactionLabel(key) {
    const r = R_MAP[key];
    return r ? `${r.emoji} ${t(r.labelKey)}` : `${IC.thumb} ${t('reactLike')}`;
  }

  function spawnHeartBurst(container, emoji = '❤️') {
    if (!container) return;
    const b = document.createElement('div');
    b.className = 'heart-burst';
    b.textContent = emoji;
    container.appendChild(b);
    setTimeout(() => b.remove(), 820);
  }

  // ---------- CHROME RENDERING ----------
  function renderTopbar() {
    const unread = state.notifications.filter((n) => !n.is_read).length;
    const navItems = [
      { id: 'home', label: t('navHome'), icon: IC.home },
      { id: 'community', label: t('navCommunity'), icon: IC.community },
      { id: 'museum', label: t('navMuseum'), icon: IC.museum },
      { id: 'artists', label: t('navArtists'), icon: IC.artists },
      { id: 'messages', label: t('navMessages'), icon: IC.msg, badge: state.unreadMessages },
      { id: 'favorites', label: t('navFavorites'), icon: IC.fav },
      { id: 'notifications', label: t('navNotifications'), icon: IC.bell, badge: unread },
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
      { id: 'community', label: t('navCommunity'), icon: IC.community },
      { id: 'museum', label: t('navMuseum'), icon: IC.museum },
      { id: 'artists', label: t('navArtists'), icon: IC.artists },
      { id: 'messages', label: t('navMessages'), icon: IC.msg, badge: state.unreadMessages },
      { id: 'notifications', label: t('navNotifications'), icon: IC.bell, badge: unread },
      { id: 'profile', label: t('navProfile'), icon: IC.user },
    ];
    if (isAdmin()) bNav.splice(5, 1, { id: 'admin', label: t('navAdmin'), icon: IC.shield });

    document.getElementById('bottomNav').innerHTML = bNav.map((n) => `
      <button class="bnav-item ${state.view === n.id ? 'active' : ''}" data-nav="${n.id}">
        ${n.icon}<span>${n.label}</span>
        ${n.badge ? `<span class="nav-badge" style="top:2px;inset-inline-end:6px;">${n.badge}</span>` : ''}
      </button>
    `).join('');

    document.getElementById('siteFooter').innerHTML = `
      <div><strong>${t('brandAr')} — ${t('brandEn')}</strong></div>
      <div style="margin:6px 0">${t('slogan')}</div>
      <div style="font-size:0.78rem;color:var(--text-subtle)">${t('footerRights')} © ${new Date().getFullYear()}</div>
    `;
  }

  // ---------- SHARED SOCIAL SNIPPETS ----------
  function storiesStripHtml(wide = false) {
    const myAv = state.user?.avatar_url || 'assets/brand-logo.jpg';
    return `
      <div class="stories-strip ${wide ? 'wide' : ''}">
        <div class="story-card story-create" id="storyAddBtn">
          ${imgTag(myAv, 'Create', 'story-create-img', false)}
          <div class="story-create-plus">+</div>
          <div class="story-create-label">${state.lang === 'ar' ? 'نشر عمل' : 'Share Art'}</div>
        </div>
        ${state.storiesList.map((a, idx) => `
          <div class="story-card" data-open-story="${idx}">
            ${imgTag(a.image_url, artTitle(a), 'story-bg')}
            <div class="story-ring">${imgTag(a.artist?.avatar_url, artistName(a.artist))}</div>
            <div class="story-name">${esc(artistName(a.artist))}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function composerCardHtml() {
    const av = state.user?.avatar_url || 'assets/brand-logo.jpg';
    return `
      <div class="composer-card">
        <div class="composer-top">
          ${imgTag(av, 'Me', 'composer-avatar', false, 'data-nav="profile" style="cursor:pointer"')}
          <textarea class="composer-textarea" id="composerInput" placeholder="${t('composerPlaceholder')}"></textarea>
        </div>
        ${state.composerImage ? `
          <div class="composer-preview-wrap">
            <img src="${state.composerImage}" alt="Preview" />
            <button type="button" class="icon-btn" id="composerRemoveImg" style="position:absolute;top:8px;inset-inline-end:8px;background:rgba(12,12,12,0.85);">${IC.close}</button>
          </div>
        ` : ''}
        <div class="composer-bar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <label class="btn btn-ghost btn-sm" style="cursor:pointer;">
              ${IC.image} ${t('addPhoto')}
              <input type="file" id="composerFileInput" accept="image/*" style="display:none;" />
            </label>
            <select class="select" id="composerCat" style="height:33px;min-width:120px;font-size:0.78rem;padding:2px 8px;">
              ${state.categories.map((c) => `<option value="${esc(c.id)}">${esc(catName(c))}</option>`).join('')}
            </select>
          </div>
          <button type="button" class="btn btn-gold btn-sm" id="composerSubmitBtn">${IC.send} ${t('publishPost')}</button>
        </div>
      </div>
    `;
  }

  function reactionTrayHtml(artId) {
    if (state.openTrayArtId !== artId) return '';
    return `
      <div class="reaction-tray" onclick="event.stopPropagation()">
        ${REACTIONS.map((r) => `
          <button type="button" class="reaction-emoji-btn" data-react-art="${esc(artId)}" data-react-key="${r.key}" title="${t(r.labelKey)}">${r.emoji}</button>
        `).join('')}
      </div>
    `;
  }

  function artworkCardHtml(a) {
    const myR = a.my_reaction ? R_MAP[a.my_reaction] : null;
    return `
      <article class="art-card">
        <div class="art-thumb media-tap-zone" data-open-art="${esc(a.id)}" data-dbl-like="${esc(a.id)}">
          ${imgTag(a.image_url || 'assets/brand-logo.jpg', artTitle(a))}
          <div class="art-badges">
            ${a.is_artwork_of_week ? `<span class="badge">${IC.star} ${t('artworkOfWeek')}</span>` : (a.is_featured ? `<span class="badge">${IC.star}</span>` : '')}
            ${a.visibility === 'private' ? `<span class="badge badge-muted">Private</span>` : ''}
          </div>
          <div class="art-hover-actions" onclick="event.stopPropagation()">
            <button class="mini-action ${myR ? 'liked' : ''}" data-quick-react="${esc(a.id)}" title="${t('likesLabel')}">
              ${myR ? `<span style="font-size:1.05rem;">${myR.emoji}</span>` : IC.heart}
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
              <button type="button" class="react-badge-btn ${myR ? 'liked' : ''}" data-open-reactions="${esc(a.id)}" title="${t('reactionsTitle')}">
                ${myR ? myR.emoji : IC.heart} <span>${a.likes_count || 0}</span>
              </button>
              <button type="button" class="react-badge-btn" data-open-art="${esc(a.id)}" title="${t('comments')}">
                ${IC.eye} <span>${a.views_count || 0}</span>
              </button>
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
        <img src="${esc(p.cover_url && !p.cover_url.startsWith('idb:') ? p.cover_url : 'assets/art-khartoum-nile.jpg')}" data-media-src="${esc(p.cover_url || '')}" alt="" class="artist-card-cover" loading="lazy" data-open-profile="${esc(p.id)}" style="cursor:pointer;" />
        <div class="artist-card-body">
          ${imgTag(p.avatar_url, artistName(p), 'artist-card-avatar', true, `data-open-profile="${esc(p.id)}"`)}
          <h3 data-open-profile="${esc(p.id)}">${esc(artistName(p))} ${p.is_verified ? IC.verified : ''}</h3>
          <span class="handle" data-open-profile="${esc(p.id)}" style="cursor:pointer;">@${esc(p.username)}</span>
          <span class="spec">${esc(p.specialization || '')} ${p.city ? `• ${esc(p.city)}` : ''}</span>
          <div class="artist-card-nums">
            <button type="button" class="stat-btn" data-open-profile="${esc(p.id)}">
              <strong>${p.artworks_count || 0}</strong><span>${t('artworksLabel')}</span>
            </button>
            <button type="button" class="stat-btn" data-open-followers="${esc(p.id)}">
              <strong>${p.followers_count || 0}</strong><span>${t('followers')}</span>
            </button>
            <button type="button" class="stat-btn" data-open-artist-likes="${esc(p.id)}">
              <strong>${p.total_likes || 0}</strong><span>${t('likesLabel')}</span>
            </button>
          </div>
          <div style="display:flex;gap:6px;width:100%;">
            ${!isMe ? `
              <button type="button" class="btn ${p.is_following ? 'btn-ghost' : 'btn-gold'} btn-sm" style="flex:1" data-follow-id="${esc(p.id)}">${p.is_following ? t('following') : (p.follows_me ? t('followBack') : t('follow'))}</button>
              <button type="button" class="btn btn-outline btn-sm" data-open-chat="${esc(p.id)}" title="${t('messageBtn')}">${IC.msg}</button>
            ` : `<button type="button" class="btn btn-ghost btn-sm" style="width:100%" data-nav="profile">${t('navProfile')}</button>`}
          </div>
        </div>
      </article>
    `;
  }

  function feedCardHtml(a) {
    const isMe = state.user && state.user.id === a.artist_id;
    const myR = a.my_reaction ? R_MAP[a.my_reaction] : null;
    const topEmojis = (a.top_reactions || []).map((k) => R_MAP[k]?.emoji).filter(Boolean);
    const showComments = state.expandedComments.has(a.id) || (a.recent_comments && a.recent_comments.length > 0);
    const commentsList = a.recent_comments || [];
    const replyTarget = state.inlineReplyTo[a.id];

    return `
      <article class="feed-card" data-feed-card="${esc(a.id)}">
        <div class="feed-header">
          <div class="artist-inline" style="flex:1;">
            ${imgTag(a.artist?.avatar_url, artistName(a.artist), '', true, `data-open-profile="${esc(a.artist?.id || '')}"`)}
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong style="color:var(--text);font-size:0.92rem;cursor:pointer;" data-open-profile="${esc(a.artist?.id || '')}">${esc(artistName(a.artist))}</strong>
                ${a.artist?.is_verified ? IC.verified : ''}
                ${!isMe && a.artist ? `
                  <button type="button" class="follow-inline-btn ${a.artist.is_following ? 'is-following' : ''}" data-follow-id="${esc(a.artist.id)}">• ${a.artist.is_following ? t('following') : t('follow')}</button>
                ` : ''}
              </div>
              <div style="font-size:0.75rem;color:var(--text-subtle);">@${esc(a.artist?.username || '')} • ${timeAgo(a.created_at)}</div>
            </div>
          </div>
          <span class="badge badge-muted">${esc(catName(a.category))}</span>
        </div>

        ${a.post_type === 'status' && !a.image_url ? `
          <div class="status-post-body" data-dbl-like="${esc(a.id)}">${esc(a.description || a.title)}</div>
        ` : `
          <div class="media-tap-zone" data-open-art="${esc(a.id)}" data-dbl-like="${esc(a.id)}">
            ${imgTag(a.image_url, artTitle(a), 'feed-media')}
          </div>
        `}

        <div class="feed-content">
          ${a.post_type !== 'status' ? `<h3 class="art-title" data-open-art="${esc(a.id)}">${esc(artTitle(a))}</h3>` : ''}
          ${a.post_type !== 'status' && a.description ? `<p style="margin:0;color:var(--text-muted);font-size:0.9rem;">${esc(a.description)}</p>` : ''}
          ${a.hashtags?.length ? `<div class="tags-row">${a.hashtags.map((tag) => `<span class="tag" data-search-tag="${esc(tag)}">#${esc(tag)}</span>`).join('')}</div>` : ''}

          <!-- Facebook-style Reaction & Stats Summary Row -->
          <div class="reaction-summary-bar">
            <button type="button" class="reaction-count-btn" data-open-reactions="${esc(a.id)}">
              ${topEmojis.length ? `<span class="reaction-stack">${topEmojis.map((em) => `<span class="reaction-dot">${em}</span>`).join('')}</span>` : ''}
              <span>${a.likes_count || 0} ${t('reactionsTitle')}</span>
            </button>
            <div class="summary-right-links">
              <button type="button" data-open-art="${esc(a.id)}">${a.comments_count || 0} ${t('commentsWord')}</button>
              <button type="button" data-share-art="${esc(a.id)}">${a.shares_count || 0} ${t('sharesWord')}</button>
            </div>
          </div>

          <!-- 4-Button Facebook Action Bar -->
          <div class="feed-actions-fb">
            <div class="reaction-wrap" data-tray-zone="${esc(a.id)}">
              ${reactionTrayHtml(a.id)}
              <button type="button" class="action-btn ${myR ? `reaction-active-${myR.key}` : ''}" data-quick-react="${esc(a.id)}" data-tray-btn="${esc(a.id)}">
                ${myR ? `<span style="font-size:1.05rem;">${myR.emoji}</span> <span>${t(myR.labelKey)}</span>` : `${IC.thumb} <span>${t('reactLike')}</span>`}
              </button>
            </div>
            <button type="button" class="action-btn" data-toggle-inline-cmt="${esc(a.id)}">${IC.community} <span>${t('commentBtn')}</span></button>
            <button type="button" class="action-btn ${a.is_favorited ? 'active' : ''}" data-fav-art="${esc(a.id)}">${a.is_favorited ? IC.favFill : IC.fav} <span>${a.is_favorited ? t('savedFav') : t('saveFav')}</span></button>
            <button type="button" class="action-btn" data-share-art="${esc(a.id)}">${IC.share} <span>${t('share')}</span></button>
          </div>

          <!-- Inline Comments directly under each post -->
          ${showComments ? `
            <div class="inline-comments">
              ${a.comments_count > commentsList.length ? `
                <button type="button" style="align-self:flex-start;color:var(--gold);font-size:0.78rem;font-weight:700;" data-open-art="${esc(a.id)}">${t('viewMoreComments')} (${a.comments_count})</button>
              ` : ''}
              ${commentsList.map((c) => `
                <div class="inline-comment-row">
                  ${imgTag(c.user?.avatar_url, artistName(c.user), 'ic-av', true, `data-open-profile="${esc(c.user?.id || '')}"`)}
                  <div style="flex:1;min-width:0;">
                    <div class="inline-comment-bubble">
                      <span class="inline-comment-author" data-open-profile="${esc(c.user?.id || '')}">${esc(artistName(c.user))} ${c.user?.is_verified ? IC.verified : ''}</span>
                      <div>${c.audio_url ? '🎤 ' : ''}${esc(c.content || 'تعليق صوتي')}</div>
                    </div>
                    <div class="comment-actions-row">
                      <span>${timeAgo(c.created_at)}</span>
                      <button type="button" class="${c.is_liked ? 'liked' : ''}" data-like-cmt="${esc(c.id)}">${t('reactLike')}${c.likes_count ? ` (${c.likes_count})` : ''}</button>
                      <button type="button" data-inline-reply="${esc(a.id)}" data-cmt-id="${esc(c.id)}">${t('reply')}</button>
                      ${state.user && (state.user.id === c.user_id || isAdmin()) ? `<button type="button" style="color:#FF8A86;" data-del-cmt-inline="${esc(c.id)}">${t('delete')}</button>` : ''}
                    </div>
                  </div>
                </div>
              `).join('')}

              ${replyTarget ? `<div style="font-size:0.75rem;color:var(--gold);display:flex;justify-content:space-between;"><span>${t('writeReply')}</span><button type="button" data-cancel-inline-reply="${esc(a.id)}" style="color:#FF8A86;">${t('cancel')}</button></div>` : ''}
              <form class="inline-comment-form" data-inline-cmt-form="${esc(a.id)}">
                ${imgTag(state.user?.avatar_url || 'assets/brand-logo.jpg', 'Me', 'ic-av', false, 'style="width:30px;height:30px;border-radius:50%;object-fit:cover;"')}
                <input type="text" placeholder="${replyTarget ? t('writeReply') : t('writeComment')}" required />
                <button type="submit" class="btn btn-gold btn-sm" style="border-radius:99px;padding:0 14px;">${IC.send}</button>
              </form>
            </div>
          ` : ''}
        </div>
      </article>
    `;
  }

  // ---------- VIEWS ----------
  function renderHome() {
    const galleryArts = state.artworks.filter((a) => a.image_url);
    const weekArt = galleryArts.find((a) => a.is_artwork_of_week) || galleryArts[0];
    const featured = galleryArts.filter((a) => a.is_featured).slice(0, 4);
    const latest = [...galleryArts].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 4);
    const trending = [...galleryArts].sort((a, b) => (b.likes_count * 3 + b.comments_count * 2 + b.views_count) - (a.likes_count * 3 + a.comments_count * 2 + a.views_count)).slice(0, 4);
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
              <button class="btn btn-gold" data-nav="community">${IC.community} ${t('navCommunity')}</button>
              <button class="btn btn-outline" data-nav="museum">${IC.museum} ${t('exploreMuseum')}</button>
              <button class="btn btn-ghost" id="heroUploadBtn">${IC.upload} ${t('publishArtwork')}</button>
            </div>
            <div class="hero-stats">
              <button type="button" class="stat-btn" style="align-items:flex-start;padding-inline-start:0;" data-nav="museum"><strong>${galleryArts.length}</strong><span>${t('statArtworks')}</span></button>
              <button type="button" class="stat-btn" style="align-items:flex-start;" data-nav="artists"><strong>${state.profiles.length}</strong><span>${t('statArtists')}</span></button>
              <div class="stat-item"><strong>${totalViews.toLocaleString()}</strong><span>${t('statViews')}</span></div>
            </div>
          </div>
          ${weekArt ? `
            <div class="hero-showcase">
              <div class="featured-frame media-tap-zone" data-open-art="${esc(weekArt.id)}" data-dbl-like="${esc(weekArt.id)}">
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
            <div><h2>${t('storiesTitle')}</h2><div class="gold-rule"></div></div>
            <button class="btn btn-ghost btn-sm" data-nav="community">${t('navCommunity')}</button>
          </div>
          ${storiesStripHtml(true)}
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
              <div class="ann-card ${an.kind === 'competition' ? 'competition' : ''}" data-open-ann="${esc(an.id)}" style="cursor:pointer;">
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

  function filteredMuseumList() {
    const f = state.filters;
    let list = state.artworks.filter((a) => a.image_url);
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
    if (f.sort === 'popular') list.sort((a, b) => (b.likes_count * 3 + b.comments_count * 2 + b.views_count) - (a.likes_count * 3 + a.comments_count * 2 + a.views_count));
    else list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return list;
  }

  function renderMuseum() {
    const f = state.filters;
    const list = filteredMuseumList();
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

        <div id="museumGridWrap">
          ${list.length ? `<div class="art-grid">${list.map(artworkCardHtml).join('')}</div>` : `
            <div class="empty-state">${IC.museum}<h3>${t('noArtworks')}</h3></div>
          `}
        </div>
      </div>
    `;
  }

  function filteredArtistsList() {
    const q = state.filters.artistSearch.toLowerCase();
    return state.profiles.filter((p) => !q || `${p.full_name} ${p.full_name_en} ${p.username} ${p.specialization} ${p.city}`.toLowerCase().includes(q));
  }

  function renderArtists() {
    const list = filteredArtistsList();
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
        <div id="artistsGridWrap">
          <div class="artists-grid">${list.map(artistCardHtml).join('')}</div>
        </div>
      </div>
    `;
  }

  function renderCommunity() {
    let feed = [...state.artworks];
    if (state.feedTab === 'following' && state.user) {
      const followedIds = new Set(state.profiles.filter((p) => p.is_following).map((p) => p.id));
      followedIds.add(state.user.id);
      feed = feed.filter((a) => followedIds.has(a.artist_id));
    } else if (state.feedTab === 'mine' && state.user) {
      feed = feed.filter((a) => a.artist_id === state.user.id);
    }

    if (state.feedTab === 'top') {
      feed.sort((a, b) => (b.likes_count * 4 + b.comments_count * 3 + (b.shares_count || 0) * 2) - (a.likes_count * 4 + a.comments_count * 3 + (a.shares_count || 0) * 2));
    } else {
      feed.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    return `
      <div class="view">
        <div class="section-head" style="max-width:720px;margin:0 auto 14px;">
          <div><h2>${t('navCommunity')}</h2><div class="gold-rule"></div></div>
          <button class="btn btn-gold btn-sm" id="commUploadBtn">${IC.upload} ${t('uploadBtn')}</button>
        </div>

        ${storiesStripHtml(false)}
        ${composerCardHtml()}

        <div class="feed-tabs">
          <button type="button" class="chip ${state.feedTab === 'all' ? 'active' : ''}" data-feed-tab="all">${t('feedAll')}</button>
          <button type="button" class="chip ${state.feedTab === 'following' ? 'active' : ''}" data-feed-tab="following">${t('feedFollowing')}</button>
          <button type="button" class="chip ${state.feedTab === 'top' ? 'active' : ''}" data-feed-tab="top">${t('feedTop')}</button>
          <button type="button" class="chip ${state.feedTab === 'mine' ? 'active' : ''}" data-feed-tab="mine">${t('feedMine')}</button>
        </div>

        <div class="feed-list">
          ${feed.length ? feed.map(feedCardHtml).join('') : `<div class="empty-state">${IC.community}<h3>${t('noFeedPosts')}</h3></div>`}
        </div>
      </div>
    `;
  }

  async function renderMessages() {
    if (!state.user) {
      return `<div class="empty-state">${IC.msg}<h3>${t('loginRequired')}</h3><button class="btn btn-gold" id="msgGuestBtn" style="margin-top:14px;">${t('continueAsGuest')}</button></div>`;
    }
    const otherProfiles = state.profiles.filter((p) => p.id !== state.user.id);
    if (!state.chatPeerId) {
      state.chatPeerId = state.conversations[0]?.peerId || otherProfiles[0]?.id || null;
    }
    const activePeer = state.profiles.find((p) => p.id === state.chatPeerId);
    if (activePeer) {
      await DS.markMessagesRead(activePeer.id);
      state.chatMessages = await DS.getMessages(activePeer.id);
      state.unreadMessages = await DS.getUnreadMessagesCount();
      renderTopbar();
    }

    const peerOrder = [];
    const seen = new Set();
    state.conversations.forEach((c) => { if (!seen.has(c.peerId)) { seen.add(c.peerId); peerOrder.push(c); } });
    otherProfiles.forEach((p) => { if (!seen.has(p.id)) { seen.add(p.id); peerOrder.push({ peerId: p.id, peer: p, lastMessage: null, unread: 0 }); } });

    return `
      <div class="view">
        <div class="section-head">
          <div><h2>${t('messagesTitle')}</h2><div class="gold-rule"></div></div>
        </div>
        <div class="chat-shell">
          <aside class="chat-sidebar">
            ${peerOrder.map((c) => `
              <button type="button" class="chat-peer ${c.peerId === state.chatPeerId ? 'active' : ''}" data-select-peer="${esc(c.peerId)}">
                ${imgTag(c.peer.avatar_url, artistName(c.peer))}
                <div style="min-width:0;flex:1;">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
                    <strong style="font-size:0.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(artistName(c.peer))}</strong>
                    ${c.unread ? `<span class="nav-badge" style="position:static;">${c.unread}</span>` : ''}
                  </div>
                  <div style="font-size:0.74rem;color:var(--text-subtle);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                    ${c.lastMessage ? esc(c.lastMessage.content.slice(0, 34)) : `@${esc(c.peer.username)}`}
                  </div>
                </div>
              </button>
            `).join('')}
          </aside>
          <section class="chat-main">
            ${activePeer ? `
              <div class="chat-head">
                <div class="artist-inline" data-open-profile="${esc(activePeer.id)}">
                  ${imgTag(activePeer.avatar_url, artistName(activePeer))}
                  <div>
                    <div style="font-weight:700;color:var(--text);">${esc(artistName(activePeer))} ${activePeer.is_verified ? IC.verified : ''}</div>
                    <div style="font-size:0.74rem;color:var(--text-subtle);">@${esc(activePeer.username)} • ${esc(activePeer.city || '')}</div>
                  </div>
                </div>
                <button type="button" class="btn ${activePeer.is_following ? 'btn-ghost' : 'btn-outline'} btn-sm" data-follow-id="${esc(activePeer.id)}">${activePeer.is_following ? t('following') : t('follow')}</button>
              </div>
              <div class="chat-messages" id="chatMessagesBox">
                ${state.chatMessages.length ? state.chatMessages.map((m) => `
                  <div class="chat-bubble ${m.sender_id === state.user.id ? 'me' : 'them'}">
                    ${esc(m.content)}
                    <span class="chat-time">${timeAgo(m.created_at)}</span>
                  </div>
                `).join('') : `<div class="empty-state" style="border:none;margin:auto;">${IC.msg}<h3>${t('noMessages')}</h3></div>`}
              </div>
              <form class="chat-input-bar" id="chatSendForm">
                <input type="text" class="input" id="chatMsgInput" placeholder="${t('writeMessage')}" required style="border-radius:99px;" />
                <button type="submit" class="btn btn-gold btn-sm" style="border-radius:99px;padding:0 16px;">${IC.send} ${t('send')}</button>
              </form>
            ` : `<div class="empty-state" style="border:none;margin:auto;"><h3>${t('noMessages')}</h3></div>`}
          </section>
        </div>
      </div>
    `;
  }

  function renderFavorites() {
    if (!state.user) {
      return `<div class="empty-state">${IC.fav}<h3>${t('loginRequired')}</h3><button class="btn btn-gold" id="favLoginBtn" style="margin-top:14px;">${t('continueAsGuest')}</button></div>`;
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
      return `<div class="empty-state">${IC.bell}<h3>${t('loginRequired')}</h3><button class="btn btn-gold" id="ntfLoginBtn" style="margin-top:14px;">${t('continueAsGuest')}</button></div>`;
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
              <div class="notif-item ${n.is_read ? '' : 'unread'}" data-notif-id="${esc(n.id)}" data-notif-target="${esc(n.target_id || '')}" data-notif-type="${esc(n.type)}">
                <div class="notif-dot">${n.type === 'like' ? IC.heartFill : (n.type === 'follow' ? IC.artists : (n.type === 'message' ? IC.msg : IC.bell))}</div>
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

  function peopleListHtml(list, emptyText) {
    if (!list || !list.length) return `<div class="empty-state"><h3>${emptyText}</h3></div>`;
    return `
      <div class="people-list" style="max-height:none;">
        ${list.map((person) => {
          const u = person.user || person;
          const isMe = state.user && state.user.id === u.id;
          const rEmoji = person.reaction ? R_MAP[person.reaction]?.emoji : '';
          return `
            <div class="person-row">
              <div class="person-info" data-open-profile="${esc(u.id)}" data-close-modal="1">
                <div class="person-av-wrap">
                  ${imgTag(u.avatar_url, artistName(u))}
                  ${rEmoji ? `<span class="person-reaction-badge">${rEmoji}</span>` : ''}
                </div>
                <div class="person-text">
                  <div class="person-name">${esc(artistName(u))} ${u.is_verified ? IC.verified : ''}</div>
                  <div class="person-sub">@${esc(u.username)} ${u.city ? `• ${esc(u.city)}` : ''}</div>
                </div>
              </div>
              ${!isMe ? `
                <button type="button" class="btn ${u.is_following ? 'btn-ghost' : 'btn-gold'} btn-sm" data-follow-id="${esc(u.id)}">${u.is_following ? t('following') : (u.follows_me ? t('followBack') : t('follow'))}</button>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  async function renderProfile() {
    const targetId = state.profileId || state.user?.id;
    if (!targetId) {
      return `<div class="empty-state">${IC.user}<h3>${t('loginRequired')}</h3><button class="btn btn-gold" id="profLoginBtn" style="margin-top:14px;">${t('continueAsGuest')}</button></div>`;
    }
    const p = state.profiles.find((x) => x.id === targetId) || (state.user && state.user.id === targetId ? state.user : null);
    if (!p) return `<div class="empty-state"><h3>Profile not found</h3></div>`;
    const isMe = state.user && state.user.id === p.id;
    const allPosts = state.artworks.filter((a) => a.artist_id === p.id);
    const works = allPosts.filter((a) => a.image_url);
    const saved = isMe ? state.artworks.filter((a) => a.is_favorited) : [];

    let tabBody = '';
    if (state.profileTab === 'works') {
      tabBody = works.length ? `<div class="art-grid">${works.map(artworkCardHtml).join('')}</div>` : `<div class="empty-state">${IC.museum}<h3>${t('noArtworks')}</h3></div>`;
    } else if (state.profileTab === 'posts') {
      tabBody = allPosts.length ? `<div class="feed-list">${allPosts.map(feedCardHtml).join('')}</div>` : `<div class="empty-state">${IC.community}<h3>${t('noFeedPosts')}</h3></div>`;
    } else if (state.profileTab === 'followers') {
      const list = await DS.getFollowersList(p.id);
      tabBody = `<div class="panel">${peopleListHtml(list, t('noFollowersYet'))}</div>`;
    } else if (state.profileTab === 'following') {
      const list = await DS.getFollowingList(p.id);
      tabBody = `<div class="panel">${peopleListHtml(list, t('noFollowingYet'))}</div>`;
    } else if (state.profileTab === 'saved') {
      tabBody = saved.length ? `<div class="art-grid">${saved.map(artworkCardHtml).join('')}</div>` : `<div class="empty-state">${IC.fav}<h3>${t('noFavorites')}</h3></div>`;
    } else if (state.profileTab === 'about') {
      tabBody = `
        <div class="panel" style="display:grid;gap:12px;">
          <div><strong style="color:var(--gold);">${t('bio')}:</strong><p style="margin:4px 0 0;color:var(--text-muted);">${esc(p.bio || '—')}</p></div>
          <div class="spec-grid">
            <div><strong>${t('specialization')}</strong>${esc(p.specialization || '—')}</div>
            <div><strong>${t('city')} / ${t('country')}</strong>${esc(`${p.city || '—'} ${p.country ? '• ' + p.country : ''}`)}</div>
            <div><strong>${t('artworksLabel')}</strong>${works.length}</div>
            <div><strong>${t('followers')}</strong>${p.followers_count || 0}</div>
          </div>
        </div>
      `;
    }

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
                <button class="btn btn-gold btn-sm" id="profUploadBtn">${IC.upload} ${t('uploadBtn')}</button>
                <button class="btn btn-outline btn-sm" id="btnEditProfile">${IC.edit} ${t('editProfile')}</button>
                <button class="btn btn-ghost btn-sm" id="btnSwitchAccount">${t('switchAccount')}</button>
                <button class="btn btn-danger btn-sm" id="btnLogout">${t('logoutBtn')}</button>
              ` : `
                <button class="btn ${p.is_following ? 'btn-ghost' : 'btn-gold'} btn-sm" data-follow-id="${esc(p.id)}">${p.is_following ? t('following') : (p.follows_me ? t('followBack') : t('follow'))}</button>
                <button class="btn btn-outline btn-sm" data-open-chat="${esc(p.id)}">${IC.msg} ${t('messageBtn')}</button>
                <button class="btn btn-ghost btn-sm" data-share-profile="${esc(p.id)}">${IC.share}</button>
              `}
            </div>
          </div>
          ${p.bio ? `<div class="profile-bio">${esc(p.bio)}</div>` : ''}
          <div class="profile-stats-bar">
            <button type="button" class="stat-btn" data-prof-tab="works"><strong>${works.length}</strong><span>${t('artworksLabel')}</span></button>
            <button type="button" class="stat-btn" data-prof-tab="followers"><strong>${p.followers_count || 0}</strong><span>${t('followers')}</span></button>
            <button type="button" class="stat-btn" data-prof-tab="following"><strong>${p.following_count || 0}</strong><span>${t('followingLabel')}</span></button>
            <button type="button" class="stat-btn" data-open-artist-likes="${esc(p.id)}"><strong>${p.total_likes || 0}</strong><span>${t('likesLabel')}</span></button>
          </div>
          <div class="profile-tabs">
            <button type="button" class="ptab ${state.profileTab === 'works' ? 'active' : ''}" data-prof-tab="works">${t('artworksLabel')} (${works.length})</button>
            <button type="button" class="ptab ${state.profileTab === 'posts' ? 'active' : ''}" data-prof-tab="posts">${t('postsLabel')} (${allPosts.length})</button>
            <button type="button" class="ptab ${state.profileTab === 'followers' ? 'active' : ''}" data-prof-tab="followers">${t('followers')} (${p.followers_count || 0})</button>
            <button type="button" class="ptab ${state.profileTab === 'following' ? 'active' : ''}" data-prof-tab="following">${t('followingLabel')} (${p.following_count || 0})</button>
            ${isMe ? `<button type="button" class="ptab ${state.profileTab === 'saved' ? 'active' : ''}" data-prof-tab="saved">${t('navFavorites')} (${saved.length})</button>` : ''}
            <button type="button" class="ptab ${state.profileTab === 'about' ? 'active' : ''}" data-prof-tab="about">${t('aboutTab')}</button>
          </div>
        </div>
        ${tabBody}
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
                    ${imgTag(a.image_url || 'assets/brand-logo.jpg', a.title, '', true, 'style="width:44px;height:44px;border-radius:8px;object-fit:cover;"')}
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
  async function render(opts = {}) {
    const prevY = window.scrollY;
    applyLang();
    renderTopbar();
    const main = document.getElementById('appMain');
    if (state.view === 'home') main.innerHTML = renderHome();
    else if (state.view === 'museum') main.innerHTML = renderMuseum();
    else if (state.view === 'artists') main.innerHTML = renderArtists();
    else if (state.view === 'community') main.innerHTML = renderCommunity();
    else if (state.view === 'messages') main.innerHTML = await renderMessages();
    else if (state.view === 'favorites') main.innerHTML = renderFavorites();
    else if (state.view === 'notifications') main.innerHTML = renderNotifications();
    else if (state.view === 'profile') main.innerHTML = await renderProfile();
    else if (state.view === 'admin') main.innerHTML = await renderAdmin();
    hydrateMedia();
    if (state.view === 'messages') {
      const box = document.getElementById('chatMessagesBox');
      if (box) box.scrollTop = box.scrollHeight;
    } else if (opts.preserveScroll) {
      window.scrollTo(0, prevY);
    }
  }

  // ---------- MODALS ----------
  function closeModal() {
    if (state.storyTimer) { clearTimeout(state.storyTimer); state.storyTimer = null; }
    stopVoiceRec(true);
    document.getElementById('modalRoot').innerHTML = '';
    state.activeArtwork = null;
    state.replyToId = null;
  }

  function openModal(innerHtml, wide = false, raw = false) {
    if (state.storyTimer) { clearTimeout(state.storyTimer); state.storyTimer = null; }
    document.getElementById('modalRoot').innerHTML = raw
      ? `<div class="modal-backdrop" id="modalBackdrop">${innerHtml}</div>`
      : `<div class="modal-backdrop" id="modalBackdrop"><div class="modal ${wide ? 'modal-wide' : ''}" onclick="event.stopPropagation()">${innerHtml}</div></div>`;
    document.getElementById('modalBackdrop').addEventListener('click', closeModal);
  }

  function openStoryViewer(index) {
    if (!state.storiesList.length) return;
    state.storyIndex = ((index % state.storiesList.length) + state.storiesList.length) % state.storiesList.length;
    const a = state.storiesList[state.storyIndex];
    const myR = a.my_reaction ? R_MAP[a.my_reaction] : null;
    openModal(`
      <div class="story-viewer" onclick="event.stopPropagation()">
        <div class="story-progress"><div class="story-progress-fill"></div></div>
        <div class="story-viewer-head">
          <div class="artist-inline" data-open-profile="${esc(a.artist?.id || '')}" data-close-modal="1">
            ${imgTag(a.artist?.avatar_url, artistName(a.artist), '', false)}
            <div>
              <div style="color:#fff;font-weight:700;font-size:0.88rem;text-shadow:0 1px 4px #000;">${esc(artistName(a.artist))}</div>
              <div style="color:rgba(255,255,255,0.75);font-size:0.72rem;">${timeAgo(a.created_at)}</div>
            </div>
          </div>
          <button class="icon-btn" id="closeModalBtn" style="background:rgba(0,0,0,0.65);">${IC.close}</button>
        </div>
        ${imgTag(a.image_url, artTitle(a), 'story-viewer-media', false)}
        <div class="story-viewer-foot">
          <div style="color:#fff;font-weight:700;font-size:1.05rem;">${esc(artTitle(a))}</div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            ${REACTIONS.map((r) => `
              <button type="button" class="mini-action ${a.my_reaction === r.key ? 'liked' : ''}" data-story-react="${esc(a.id)}" data-react-key="${r.key}" style="font-size:1.15rem;">${r.emoji}</button>
            `).join('')}
            <button type="button" class="btn btn-gold btn-sm" style="margin-inline-start:auto;" id="storyOpenArt">${t('viewAll')}</button>
          </div>
          <div style="display:flex;justify-content:space-between;">
            <button type="button" class="btn btn-ghost btn-sm" id="storyPrev">‹</button>
            <span style="font-size:0.76rem;color:var(--text-muted);align-self:center;">${state.storyIndex + 1} / ${state.storiesList.length} ${myR ? `• ${myR.emoji}` : ''}</span>
            <button type="button" class="btn btn-ghost btn-sm" id="storyNext">›</button>
          </div>
        </div>
      </div>
    `, false, true);
    hydrateMedia();
    document.getElementById('closeModalBtn').onclick = closeModal;
    document.getElementById('storyOpenArt').onclick = () => openArtworkViewer(a.id);
    document.getElementById('storyPrev').onclick = () => openStoryViewer(state.storyIndex - 1);
    document.getElementById('storyNext').onclick = () => openStoryViewer(state.storyIndex + 1);
    state.storyTimer = setTimeout(() => {
      if (state.storyIndex + 1 < state.storiesList.length) openStoryViewer(state.storyIndex + 1);
      else closeModal();
    }, 6000);
  }

  async function openFollowersModal(profileId, mode = 'followers') {
    const p = state.profiles.find((x) => x.id === profileId);
    const list = mode === 'followers' ? await DS.getFollowersList(profileId) : await DS.getFollowingList(profileId);
    openModal(`
      <div class="modal-head">
        <h2>${mode === 'followers' ? t('followers') : t('followingLabel')} — ${esc(artistName(p) || '')}</h2>
        <button class="icon-btn" id="closeModalBtn">${IC.close}</button>
      </div>
      <div class="people-filter-tabs">
        <button type="button" class="chip ${mode === 'followers' ? 'active' : ''}" id="mdlTabFollowers">${t('followers')} (${p?.followers_count || 0})</button>
        <button type="button" class="chip ${mode === 'following' ? 'active' : ''}" id="mdlTabFollowing">${t('followingLabel')} (${p?.following_count || 0})</button>
      </div>
      <div id="mdlPeopleWrap">${peopleListHtml(list, mode === 'followers' ? t('noFollowersYet') : t('noFollowingYet'))}</div>
    `);
    hydrateMedia();
    document.getElementById('closeModalBtn').onclick = closeModal;
    document.getElementById('mdlTabFollowers').onclick = () => openFollowersModal(profileId, 'followers');
    document.getElementById('mdlTabFollowing').onclick = () => openFollowersModal(profileId, 'following');
  }

  async function openReactionsModal(artworkId, filterKey = 'all') {
    const list = await DS.getReactionsList(artworkId);
    const counts = { all: list.length };
    list.forEach((x) => { counts[x.reaction] = (counts[x.reaction] || 0) + 1; });
    const filtered = filterKey === 'all' ? list : list.filter((x) => x.reaction === filterKey);
    openModal(`
      <div class="modal-head">
        <h2>${t('reactionsTitle')} (${list.length})</h2>
        <button class="icon-btn" id="closeModalBtn">${IC.close}</button>
      </div>
      <div class="people-filter-tabs">
        <button type="button" class="chip ${filterKey === 'all' ? 'active' : ''}" data-rf="all">${t('allReactions')} (${counts.all})</button>
        ${REACTIONS.filter((r) => counts[r.key]).map((r) => `
          <button type="button" class="chip ${filterKey === r.key ? 'active' : ''}" data-rf="${r.key}">${r.emoji} ${counts[r.key]}</button>
        `).join('')}
      </div>
      ${peopleListHtml(filtered, state.lang === 'ar' ? 'لا توجد تفاعلات بعد — كن أول من يتفاعل!' : 'No reactions yet!')}
    `);
    hydrateMedia();
    document.getElementById('closeModalBtn').onclick = closeModal;
    document.querySelectorAll('[data-rf]').forEach((btn) => {
      btn.onclick = () => openReactionsModal(artworkId, btn.getAttribute('data-rf'));
    });
  }

  async function openArtistLikesModal(artistId) {
    const p = state.profiles.find((x) => x.id === artistId);
    const arts = await DS.getLikedArtworksByArtist(artistId);
    openModal(`
      <div class="modal-head">
        <h2>${t('likesLabel')} — ${esc(artistName(p) || '')}</h2>
        <button class="icon-btn" id="closeModalBtn">${IC.close}</button>
      </div>
      <div class="people-list">
        ${arts.map((a) => `
          <div class="person-row" style="cursor:pointer;" data-open-art="${esc(a.id)}">
            <div class="person-info">
              <div class="person-av-wrap">${imgTag(a.image_url || 'assets/brand-logo.jpg', artTitle(a), '', true, 'style="border-radius:10px;"')}</div>
              <div class="person-text">
                <div class="person-name">${esc(artTitle(a))}</div>
                <div class="person-sub">${a.likes_count} ${t('reactionsTitle')} • ${a.comments_count} ${t('commentsWord')}</div>
              </div>
            </div>
            <span class="badge">${(a.top_reactions || []).map((k) => R_MAP[k]?.emoji).join('')} ${a.likes_count}</span>
          </div>
        `).join('')}
      </div>
    `);
    hydrateMedia();
    document.getElementById('closeModalBtn').onclick = closeModal;
  }

  function openAnnouncementModal(annId) {
    const an = state.announcements.find((x) => x.id === annId);
    if (!an) return;
    openModal(`
      <div class="modal-head">
        <span class="badge">${an.kind === 'competition' ? t('competition') : t('announcement')}</span>
        <button class="icon-btn" id="closeModalBtn">${IC.close}</button>
      </div>
      <h2 style="font-family:var(--font-display);margin:0 0 10px;color:var(--gold);">${esc(state.lang === 'ar' ? an.title_ar : (an.title_en || an.title_ar))}</h2>
      <p style="color:var(--text-muted);line-height:1.75;">${esc(state.lang === 'ar' ? an.body_ar : (an.body_en || an.body_ar))}</p>
      ${an.deadline ? `<div style="margin:12px 0;color:var(--gold);font-weight:700;">⏰ ${an.deadline}</div>` : ''}
      <div style="display:flex;gap:8px;margin-top:16px;">
        <button type="button" class="btn btn-gold" id="annJoinBtn">${IC.upload} ${t('publishArtwork')}</button>
        <button type="button" class="btn btn-ghost" id="annCloseBtn">${t('close')}</button>
      </div>
    `);
    document.getElementById('closeModalBtn').onclick = closeModal;
    document.getElementById('annCloseBtn').onclick = closeModal;
    document.getElementById('annJoinBtn').onclick = () => { closeModal(); openUploadModal(); };
  }

  function openAuthModal(tab = 'login') {
    const quickProfiles = DS.getMode() === 'local' ? DS.getQuickSwitchProfiles() : [];
    openModal(`
      <div class="modal-head">
        <h2>${t('authWelcome')}</h2>
        <button class="icon-btn" id="closeModalBtn">${IC.close}</button>
      </div>
      <div style="display:flex;gap:8px;margin-bottom:18px;flex-wrap:wrap;">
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
        ${quickProfiles.length ? `
          <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border);">
            <div style="font-size:0.8rem;color:var(--gold);font-weight:700;">${state.lang === 'ar' ? 'تبديل فوري بنقرة واحدة:' : 'One-Tap Account Switch:'}</div>
            <div class="switch-grid">
              ${quickProfiles.map((qp) => `
                <button type="button" class="switch-chip" data-quick-switch="${esc(qp.id)}">
                  ${imgTag(qp.avatar_url, artistName(qp))}
                  <div style="min-width:0;"><strong>${esc(artistName(qp))}</strong><span>@${esc(qp.username)}</span></div>
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}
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
    hydrateMedia();
    document.getElementById('closeModalBtn').onclick = closeModal;
    document.getElementById('tabLogin').onclick = () => openAuthModal('login');
    document.getElementById('tabSignup').onclick = () => openAuthModal('signup');
    document.getElementById('tabRecover').onclick = () => openAuthModal('recover');

    document.querySelectorAll('[data-quick-switch]').forEach((btn) => {
      btn.onclick = async () => {
        try {
          state.user = await DS.switchDemoProfile(btn.getAttribute('data-quick-switch'));
          state.chatPeerId = null;
          closeModal();
          await refreshData();
          toast(`${t('authWelcome')} — ${artistName(state.user)}`);
          render();
        } catch (err) { toast(err.message, true); }
      };
    });

    const lf = document.getElementById('authLoginForm');
    if (lf) lf.onsubmit = async (e) => {
      e.preventDefault();
      try {
        state.user = await DS.login(lf.email.value, lf.password.value);
        state.chatPeerId = null;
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
        state.chatPeerId = null;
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

  async function openUploadModal(editArt = null) {
    if (!await ensureUser()) return;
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
        reader.onload = () => { chosenDataUrl = reader.result; prev.src = chosenDataUrl; prev.style.display = 'block'; };
        reader.readAsDataURL(file);
      };
    }

    document.getElementById('uploadForm').onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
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
        state.view = chosenDataUrl ? 'museum' : 'community';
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
          <div class="form-group"><label>Avatar</label><input type="file" id="epAvatar" accept="image/*" class="input" /><img id="epAvPrev" style="display:none;width:54px;height:54px;border-radius:50%;object-fit:cover;margin-top:6px;" alt="" /></div>
          <div class="form-group"><label>Cover</label><input type="file" id="epCover" accept="image/*" class="input" /><img id="epCvPrev" style="display:none;width:100%;height:54px;border-radius:8px;object-fit:cover;margin-top:6px;" alt="" /></div>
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
      const r = new FileReader(); r.onload = () => { avatarData = r.result; const img = document.getElementById('epAvPrev'); img.src = r.result; img.style.display = 'block'; }; r.readAsDataURL(f);
    };
    document.getElementById('epCover').onchange = (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const r = new FileReader(); r.onload = () => { coverData = r.result; const img = document.getElementById('epCvPrev'); img.src = r.result; img.style.display = 'block'; }; r.readAsDataURL(f);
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
    const modeLabel = curMode === 'supabase' ? '☁️ SUPABASE CLOUD (متصل بالسحابة)' : (curMode === 'remote' ? '🌐 NODE SERVER' : '📱 LOCAL (يعمل فوراً على الجهاز)');
    openModal(`
      <div class="modal-head">
        <h2>${t('syncSettings')}</h2>
        <button class="icon-btn" id="closeModalBtn">${IC.close}</button>
      </div>
      <div class="badge ${curMode === 'supabase' ? 'badge-success' : ''}" style="margin-bottom:14px;">${modeLabel}</div>
      <p style="font-size:0.84rem;color:var(--text-muted);margin-top:0;">${t('localModeNote')}</p>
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
      } catch (err) { toast('خطأ في الاتصال: ' + err.message, true); }
    };
  }

  // ---------- ARTWORK FULL-SCREEN VIEWER & VOICE COMMENTS ----------
  async function openArtworkViewer(id) {
    try {
      const a = await DS.getArtworkDetail(id, true);
      state.activeArtwork = a;
      state.replyToId = null;
      renderViewerModal();
    } catch (err) { toast(err.message, true); }
  }

  function renderViewerModal() {
    const a = state.activeArtwork;
    if (!a) return;
    const isMe = state.user && state.user.id === a.artist_id;
    const canManage = isMe || isAdmin();
    const myR = a.my_reaction ? R_MAP[a.my_reaction] : null;
    const topComments = (a.comments || []).filter((c) => !c.parent_id);
    const repliesOf = (cid) => (a.comments || []).filter((c) => c.parent_id === cid);

    const renderCmt = (c, isReply = false) => `
      <div class="comment-item ${isReply ? 'reply' : ''}">
        <div class="comment-head">
          <span class="comment-author" style="cursor:pointer;" data-open-profile="${esc(c.user?.id || '')}" data-close-modal="1">${imgTag(c.user?.avatar_url, artistName(c.user))} ${esc(artistName(c.user))} ${c.user?.is_verified ? IC.verified : ''}</span>
          <div style="display:flex;align-items:center;gap:8px;font-size:0.74rem;color:var(--text-subtle);">
            <span>${timeAgo(c.created_at)}</span>
            ${state.user && (state.user.id === c.user_id || isAdmin()) ? `<button type="button" data-del-cmt="${esc(c.id)}" style="color:#FF8A86;">${IC.trash}</button>` : ''}
          </div>
        </div>
        ${c.content ? `<div>${esc(c.content)}</div>` : ''}
        ${c.audio_url ? `<audio controls preload="none" ${c.audio_url.startsWith('idb:') ? `data-media-src="${esc(c.audio_url)}"` : `src="${esc(c.audio_url)}"`}></audio>` : ''}
        <div class="comment-actions-row" style="padding:4px 0 0;">
          <button type="button" class="${c.is_liked ? 'liked' : ''}" data-vw-like-cmt="${esc(c.id)}">${t('reactLike')}${c.likes_count ? ` (${c.likes_count})` : ''}</button>
          ${!isReply ? `<button type="button" data-reply-cmt="${esc(c.id)}" style="color:var(--gold);">${t('reply')}</button>` : ''}
        </div>
      </div>
    `;

    openModal(`
      <div class="viewer-grid">
        <div class="viewer-image-pane media-tap-zone" id="vwMediaPane">
          ${a.image_url ? imgTag(a.image_url, artTitle(a), '', false) : `<div class="status-post-body" style="max-width:90%;">${esc(a.description || a.title)}</div>`}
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

          <h2 style="font-family:var(--font-display);margin:10px 0 6px;font-size:1.55rem;">${esc(artTitle(a))}</h2>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
            <div class="artist-inline" id="vwOpenArtist">
              ${imgTag(a.artist?.avatar_url, artistName(a.artist))}
              <span style="color:var(--gold);font-weight:700;">${esc(artistName(a.artist))} ${a.artist?.is_verified ? IC.verified : ''}</span>
            </div>
            ${!isMe && a.artist ? `
              <button type="button" class="btn ${a.artist.is_following ? 'btn-ghost' : 'btn-gold'} btn-sm" id="vwFollowBtn">${a.artist.is_following ? t('following') : t('follow')}</button>
            ` : ''}
          </div>
          ${a.image_url && a.description ? `<p style="margin:0 0 10px;font-size:0.9rem;color:var(--text-muted);">${esc(a.description)}</p>` : ''}

          <div class="spec-grid">
            <div><strong>${t('technique')}</strong>${esc(a.technique || '—')}</div>
            <div><strong>${t('materials')}</strong>${esc(a.materials || '—')}</div>
            <div><strong>${t('creationDate')}</strong>${esc(a.creation_date || '—')}</div>
            <div><strong>${t('statViews')}</strong>${a.views_count || 0}</div>
          </div>

          <div class="tags-row">${(a.hashtags || []).map((tag) => `<span class="tag" data-search-tag="${esc(tag)}">#${esc(tag)}</span>`).join('')}</div>

          <!-- Reactions Picker Bar inside Viewer -->
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:8px 0;padding:8px;border-radius:12px;background:#141414;border:1px solid var(--border);">
            ${REACTIONS.map((r) => `
              <button type="button" class="mini-action ${a.my_reaction === r.key ? 'liked' : ''}" style="font-size:1.15rem;width:36px;height:36px;" data-vw-react="${r.key}" title="${t(r.labelKey)}">${r.emoji}</button>
            `).join('')}
            <button type="button" class="reaction-count-btn" style="margin-inline-start:auto;color:var(--gold);" id="vwOpenReactions">
              ${a.likes_count || 0} ${t('reactionsTitle')}
            </button>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0;">
            <button class="btn ${a.is_favorited ? 'btn-outline' : 'btn-ghost'} btn-sm" id="vwFavBtn">${a.is_favorited ? IC.favFill : IC.fav} ${a.is_favorited ? t('savedFav') : t('saveFav')}</button>
            ${a.image_url ? `<button class="btn btn-gold btn-sm" id="vwDownloadBtn">${IC.download} ${t('download')}</button>` : ''}
            <button class="btn btn-ghost btn-sm" id="vwWhatsappBtn">${IC.share} ${t('shareWhatsapp')}</button>
            <button class="btn btn-ghost btn-sm" id="vwCopyBtn">${t('copyLink')}</button>
          </div>

          <div class="comments-box">
            <h4 style="margin:0;color:var(--gold);">${t('comments')} (${(a.comments || []).length})</h4>
            ${state.replyToId ? `<div style="font-size:0.78rem;color:var(--gold);display:flex;justify-content:space-between;"><span>${t('writeReply')}</span><button id="cancelReplyBtn" style="color:#FF8A86;">${t('cancel')}</button></div>` : ''}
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
    if (imgEl) {
      imgEl.onclick = () => imgEl.classList.toggle('zoomed');
      imgEl.ondblclick = (ev) => { ev.stopPropagation(); handleReaction(a.id, 'love', true, false); spawnHeartBurst(document.getElementById('vwMediaPane'), '❤️'); };
    }
    document.getElementById('closeModalBtn').onclick = closeModal;
    document.getElementById('vwOpenArtist').onclick = () => { closeModal(); state.profileId = a.artist_id; state.profileTab = 'works'; state.view = 'profile'; render(); };
    document.getElementById('vwOpenReactions').onclick = () => openReactionsModal(a.id);
    const vf = document.getElementById('vwFollowBtn');
    if (vf) vf.onclick = async () => {
      if (!await ensureUser()) return;
      await DS.toggleFollow(a.artist_id);
      await refreshData();
      state.activeArtwork = await DS.getArtworkDetail(a.id, false);
      renderViewerModal();
      render({ preserveScroll: true });
    };
    document.querySelectorAll('[data-vw-react]').forEach((btn) => {
      btn.onclick = () => handleReaction(a.id, btn.getAttribute('data-vw-react'), true, true);
    });
    document.getElementById('vwFavBtn').onclick = () => handleFavorite(a.id, true);
    const dlb = document.getElementById('vwDownloadBtn');
    if (dlb) dlb.onclick = () => handleDownload(a);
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
    document.querySelectorAll('[data-vw-like-cmt]').forEach((b) => {
      b.onclick = async () => {
        if (!await ensureUser()) return;
        await DS.toggleCommentLike(b.getAttribute('data-vw-like-cmt'));
        state.activeArtwork = await DS.getArtworkDetail(a.id, false);
        renderViewerModal();
      };
    });
    document.querySelectorAll('[data-del-cmt]').forEach((b) => {
      b.onclick = async () => {
        await DS.deleteComment(b.getAttribute('data-del-cmt'));
        state.activeArtwork = await DS.getArtworkDetail(a.id, false);
        await refreshData();
        renderViewerModal();
        render({ preserveScroll: true });
      };
    });

    document.getElementById('commentForm').onsubmit = async (e) => {
      e.preventDefault();
      if (!await ensureUser()) return;
      const val = document.getElementById('commentInput').value.trim();
      if (!val) return;
      await DS.addComment(a.id, { content: val, parent_id: state.replyToId });
      state.replyToId = null;
      state.activeArtwork = await DS.getArtworkDetail(a.id, false);
      await refreshData();
      renderViewerModal();
      render({ preserveScroll: true });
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
    if (!await ensureUser()) return;
    if (state.recorder && state.recorder.state === 'recording') { stopVoiceRec(false); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return toast('الميكروفون غير مدعوم في هذا المتصفح', true);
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
          state.activeArtwork = await DS.getArtworkDetail(artworkId, false);
          await refreshData();
          toast('تم إرسال التعليق الصوتي بنجاح');
          renderViewerModal();
          render({ preserveScroll: true });
        };
        reader.readAsDataURL(blob);
      };
      mr.start();
    } catch (err) { toast('تعذر الوصول للميكروفون: ' + err.message, true); }
  }

  // ---------- INTERACTIONS ----------
  async function handleReaction(id, reaction = 'love', inViewer = false, toggleIfSame = true) {
    if (!await ensureUser()) return;
    state.openTrayArtId = null;
    await DS.setReaction(id, reaction, toggleIfSame);
    await refreshData();
    if (inViewer) { state.activeArtwork = await DS.getArtworkDetail(id, false); renderViewerModal(); }
    render({ preserveScroll: true });
  }

  async function handleFavorite(id, inViewer = false) {
    if (!await ensureUser()) return;
    const res = await DS.toggleFavorite(id);
    await refreshData();
    toast(res.favorited ? (state.lang === 'ar' ? 'تم الحفظ في المفضلة ✓' : 'Saved to favorites ✓') : (state.lang === 'ar' ? 'تمت الإزالة من المفضلة' : 'Removed from favorites'));
    if (inViewer) { state.activeArtwork = await DS.getArtworkDetail(id, false); renderViewerModal(); }
    render({ preserveScroll: true });
  }

  async function handleFollow(targetId) {
    if (!await ensureUser()) return;
    try {
      const res = await DS.toggleFollow(targetId);
      await refreshData();
      const target = state.profiles.find((p) => p.id === targetId);
      toast(res.following
        ? (state.lang === 'ar' ? `تتابع الآن ${artistName(target)} ✓` : `Following ${artistName(target)} ✓`)
        : (state.lang === 'ar' ? `تم إلغاء متابعة ${artistName(target)}` : `Unfollowed ${artistName(target)}`));
      // Refresh active modal button state if open
      const modalBtns = document.querySelectorAll(`#modalRoot [data-follow-id="${targetId}"]`);
      modalBtns.forEach((b) => {
        b.classList.toggle('btn-gold', !res.following);
        b.classList.toggle('btn-ghost', res.following);
        b.textContent = res.following ? t('following') : t('follow');
      });
      render({ preserveScroll: true });
    } catch (err) { toast(err.message, true); }
  }

  async function handleDownload(art) {
    if (!art.allow_download) return toast(t('downloadDisabled'), true);
    try {
      await DS.recordDownload(art.id);
      let url = art.image_url;
      if (url.startsWith('idb:')) url = await DS.resolveMedia(url);
      const safeName = `${(art.title || 'alraseem-artwork').replace(/[^\w\u0600-\u06FF-]+/g, '_')}.jpg`;
      if (window.AndroidBridge && typeof window.AndroidBridge.saveArtwork === 'function') {
        window.AndroidBridge.saveArtwork(url, safeName);
        toast(t('downloaded'));
        return;
      }
      const link = document.createElement('a');
      link.href = url;
      link.download = safeName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast(t('downloaded'));
    } catch (err) { toast(err.message, true); }
  }

  async function handleShare(art, forceWhatsapp = false) {
    await DS.recordShare(art.id);
    await refreshData();
    const shareText = `${artTitle(art)} — ${artistName(art.artist)} | ${t('brandAr')}\n${location.origin || 'https://alraseem-sudani.app'}#art=${art.id}`;
    if (!forceWhatsapp && window.AndroidBridge && typeof window.AndroidBridge.shareText === 'function') {
      window.AndroidBridge.shareText(artTitle(art), shareText);
      render({ preserveScroll: true });
      return;
    }
    if (forceWhatsapp) {
      window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener');
      render({ preserveScroll: true });
      return;
    }
    if (navigator.share) {
      navigator.share({ title: artTitle(art), text: shareText }).catch(() => copyShareLink(art));
    } else {
      copyShareLink(art);
    }
    render({ preserveScroll: true });
  }

  function copyShareLink(art) {
    copyText(`${location.origin || 'https://alraseem-sudani.app'}#art=${art.id}`);
    toast(t('linkCopied'));
  }

  async function handleReport(artId) {
    if (!await ensureUser()) return;
    const reason = prompt('سبب الإبلاغ عن المحتوى:', 'محتوى غير مناسب');
    if (!reason) return;
    await DS.createReport({ target_type: 'artwork', target_id: artId, reason });
    toast('تم إرسال البلاغ للإدارة للمراجعة');
  }

  // ---------- GLOBAL LONG-PRESS / HOVER FOR REACTION TRAY ----------
  let lastTapTime = 0;
  let lastTapId = '';

  document.addEventListener('pointerdown', (e) => {
    const tb = e.target.closest('[data-tray-btn]');
    if (!tb) return;
    const artId = tb.getAttribute('data-tray-btn');
    state.longPressTimer = setTimeout(() => {
      state.openTrayArtId = artId;
      render({ preserveScroll: true });
    }, 340);
  });
  document.addEventListener('pointerup', () => {
    if (state.longPressTimer) { clearTimeout(state.longPressTimer); state.longPressTimer = null; }
  });
  document.addEventListener('pointercancel', () => {
    if (state.longPressTimer) { clearTimeout(state.longPressTimer); state.longPressTimer = null; }
  });

  // ---------- GLOBAL CLICK DELEGATION ----------
  document.addEventListener('click', async (e) => {
    // Close open reaction tray when clicking outside
    if (state.openTrayArtId && !e.target.closest('[data-tray-zone]')) {
      state.openTrayArtId = null;
      render({ preserveScroll: true });
    }

    if (e.target.closest('[data-close-modal]')) {
      const profTarget = e.target.closest('[data-open-profile]');
      closeModal();
      if (profTarget) {
        state.profileId = profTarget.getAttribute('data-open-profile');
        state.profileTab = 'works';
        state.view = 'profile';
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    const navEl = e.target.closest('[data-nav]');
    if (navEl) {
      const target = navEl.getAttribute('data-nav');
      if (target === 'profile') {
        state.profileId = state.user?.id || null;
        state.profileTab = 'works';
      }
      state.view = target;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (e.target.closest('#langToggle')) {
      state.lang = state.lang === 'ar' ? 'en' : 'ar';
      localStorage.setItem(LANG_KEY, state.lang);
      render({ preserveScroll: true });
      return;
    }

    if (e.target.closest('#btnOpenUpload, #heroUploadBtn, #museumUploadBtn, #commUploadBtn, #profUploadBtn, #storyAddBtn')) {
      openUploadModal();
      return;
    }
    if (e.target.closest('#btnOpenAuth, #btnSwitchAccount')) { openAuthModal('login'); return; }
    if (e.target.closest('#favLoginBtn, #ntfLoginBtn, #profLoginBtn, #msgGuestBtn')) {
      if (DS.getMode() === 'local') {
        state.user = await DS.loginAsGuest();
        await refreshData();
        toast(t('authWelcome'));
        render();
      } else openAuthModal('login');
      return;
    }
    if (e.target.closest('#btnEditProfile')) { openEditProfileModal(); return; }
    if (e.target.closest('#btnSyncSettings, #btnTopSync')) { openSyncModal(); return; }
    if (e.target.closest('#btnLogout')) {
      await DS.logout();
      state.user = null;
      state.notifications = [];
      state.conversations = [];
      state.unreadMessages = 0;
      state.view = 'home';
      await refreshData();
      toast('تم تسجيل الخروج');
      render();
      return;
    }
    if (e.target.closest('#markAllReadBtn')) {
      await DS.markNotificationsRead();
      state.notifications = await DS.getNotifications();
      render({ preserveScroll: true });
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

    // Stories
    const storyCard = e.target.closest('[data-open-story]');
    if (storyCard) { openStoryViewer(Number(storyCard.getAttribute('data-open-story'))); return; }
    const storyReact = e.target.closest('[data-story-react]');
    if (storyReact) {
      await handleReaction(storyReact.getAttribute('data-story-react'), storyReact.getAttribute('data-react-key'), false, false);
      openStoryViewer(state.storyIndex);
      return;
    }

    // Feed tabs & Profile tabs
    const ftab = e.target.closest('[data-feed-tab]');
    if (ftab) { state.feedTab = ftab.getAttribute('data-feed-tab'); render(); return; }
    const ptab = e.target.closest('[data-prof-tab]');
    if (ptab) { state.profileTab = ptab.getAttribute('data-prof-tab'); render({ preserveScroll: true }); return; }

    // Composer publish
    if (e.target.closest('#composerRemoveImg')) {
      state.composerImage = '';
      render({ preserveScroll: true });
      return;
    }
    if (e.target.closest('#composerSubmitBtn')) {
      if (!await ensureUser()) return;
      const txt = (document.getElementById('composerInput')?.value || '').trim();
      if (!txt && !state.composerImage) return toast(state.lang === 'ar' ? 'اكتب شيئاً أو أضف صورة أولاً' : 'Write something or add a photo first', true);
      const catId = document.getElementById('composerCat')?.value || 'traditional';
      await DS.createArtwork({
        title: txt ? txt.slice(0, 55) : (state.lang === 'ar' ? 'عمل فني جديد' : 'New Artwork'),
        description: txt,
        category_id: catId,
        image_data: state.composerImage,
        allow_download: Boolean(state.composerImage),
      });
      state.composerImage = '';
      await refreshData();
      toast(state.lang === 'ar' ? 'تم نشر مشاركتك في المجتمع ✨' : 'Published to the community ✨');
      render();
      return;
    }

    // Announcement detail
    const annEl = e.target.closest('[data-open-ann]');
    if (annEl) { openAnnouncementModal(annEl.getAttribute('data-open-ann')); return; }

    // Reaction picker emoji click
    const rEmoji = e.target.closest('[data-react-art]');
    if (rEmoji) {
      e.stopPropagation();
      await handleReaction(rEmoji.getAttribute('data-react-art'), rEmoji.getAttribute('data-react-key'), false, false);
      return;
    }

    // Quick react button (tap toggles love/removes, double-hold opens tray)
    const qr = e.target.closest('[data-quick-react]');
    if (qr) {
      e.stopPropagation();
      const artId = qr.getAttribute('data-quick-react');
      if (state.openTrayArtId === artId) return;
      const art = state.artworks.find((x) => x.id === artId);
      await handleReaction(artId, art?.my_reaction || 'love', false, true);
      return;
    }

    // Open reactions list modal
    const orl = e.target.closest('[data-open-reactions]');
    if (orl) { e.stopPropagation(); openReactionsModal(orl.getAttribute('data-open-reactions')); return; }

    // Open followers / following / artist likes modals
    const ofol = e.target.closest('[data-open-followers]');
    if (ofol) { e.stopPropagation(); openFollowersModal(ofol.getAttribute('data-open-followers'), 'followers'); return; }
    const oal = e.target.closest('[data-open-artist-likes]');
    if (oal) { e.stopPropagation(); openArtistLikesModal(oal.getAttribute('data-open-artist-likes')); return; }

    // Direct chat
    const oc = e.target.closest('[data-open-chat]');
    if (oc) {
      if (!await ensureUser()) return;
      state.chatPeerId = oc.getAttribute('data-open-chat');
      state.view = 'messages';
      closeModal();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const sp = e.target.closest('[data-select-peer]');
    if (sp) {
      state.chatPeerId = sp.getAttribute('data-select-peer');
      render();
      return;
    }

    // Share profile
    const spr = e.target.closest('[data-share-profile]');
    if (spr) {
      const pid = spr.getAttribute('data-share-profile');
      copyText(`${location.origin || 'https://alraseem-sudani.app'}#artist=${pid}`);
      toast(t('linkCopied'));
      return;
    }

    // Inline comments toggle, like, reply, delete
    const tic = e.target.closest('[data-toggle-inline-cmt]');
    if (tic) {
      const aid = tic.getAttribute('data-toggle-inline-cmt');
      state.expandedComments.add(aid);
      render({ preserveScroll: true });
      setTimeout(() => document.querySelector(`[data-inline-cmt-form="${aid}"] input`)?.focus(), 60);
      return;
    }
    const lc = e.target.closest('[data-like-cmt]');
    if (lc) {
      if (!await ensureUser()) return;
      await DS.toggleCommentLike(lc.getAttribute('data-like-cmt'));
      await refreshData();
      render({ preserveScroll: true });
      return;
    }
    const ir = e.target.closest('[data-inline-reply]');
    if (ir) {
      const aid = ir.getAttribute('data-inline-reply');
      state.inlineReplyTo[aid] = ir.getAttribute('data-cmt-id');
      state.expandedComments.add(aid);
      render({ preserveScroll: true });
      setTimeout(() => document.querySelector(`[data-inline-cmt-form="${aid}"] input`)?.focus(), 60);
      return;
    }
    const cir = e.target.closest('[data-cancel-inline-reply]');
    if (cir) {
      delete state.inlineReplyTo[cir.getAttribute('data-cancel-inline-reply')];
      render({ preserveScroll: true });
      return;
    }
    const dci = e.target.closest('[data-del-cmt-inline]');
    if (dci) {
      await DS.deleteComment(dci.getAttribute('data-del-cmt-inline'));
      await refreshData();
      render({ preserveScroll: true });
      return;
    }

    // Category / Tag filters
    const pickCat = e.target.closest('[data-pick-cat]');
    if (pickCat) { state.filters.category = pickCat.getAttribute('data-pick-cat'); state.view = 'museum'; render(); return; }
    const catFilter = e.target.closest('[data-cat-filter]');
    if (catFilter) { state.filters.category = catFilter.getAttribute('data-cat-filter'); render({ preserveScroll: true }); return; }
    const tagEl = e.target.closest('[data-search-tag]');
    if (tagEl) {
      closeModal();
      state.filters.search = '#' + tagEl.getAttribute('data-search-tag');
      state.view = 'museum';
      render();
      return;
    }

    // Follow button
    const folBtn = e.target.closest('[data-follow-id]');
    if (folBtn) { e.stopPropagation(); await handleFollow(folBtn.getAttribute('data-follow-id')); return; }

    // Favorite / Share / Download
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

    // Open profile
    const openProf = e.target.closest('[data-open-profile]');
    if (openProf) {
      const pid = openProf.getAttribute('data-open-profile');
      if (pid) { state.profileId = pid; state.profileTab = 'works'; state.view = 'profile'; closeModal(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      return;
    }

    // Open artwork (with double-tap detection for heart burst!)
    const dblZone = e.target.closest('[data-dbl-like]');
    if (dblZone && !e.target.closest('button')) {
      const artId = dblZone.getAttribute('data-dbl-like');
      const now = Date.now();
      if (lastTapId === artId && now - lastTapTime < 280) {
        lastTapId = '';
        spawnHeartBurst(dblZone, '❤️');
        await handleReaction(artId, 'love', false, false);
        return;
      }
      lastTapId = artId;
      lastTapTime = now;
    }

    const openArt = e.target.closest('[data-open-art]');
    if (openArt) {
      const aid = openArt.getAttribute('data-open-art');
      closeModal();
      openArtworkViewer(aid);
      return;
    }

    // Admin actions
    const admTab = e.target.closest('[data-admin-tab]');
    if (admTab) { state.adminTab = admTab.getAttribute('data-admin-tab'); render(); return; }
    const afu = e.target.closest('[data-adm-feat-user]');
    if (afu) { await DS.adminUpdateUser(afu.getAttribute('data-adm-feat-user'), { is_featured: afu.getAttribute('data-val') === 'true' }); await refreshData(); render({ preserveScroll: true }); return; }
    const asu = e.target.closest('[data-adm-suspend]');
    if (asu) { await DS.adminUpdateUser(asu.getAttribute('data-adm-suspend'), { is_suspended: asu.getAttribute('data-val') === 'true' }); await refreshData(); render({ preserveScroll: true }); return; }
    const afa = e.target.closest('[data-adm-feat-art]');
    if (afa) { await DS.adminUpdateArtwork(afa.getAttribute('data-adm-feat-art'), { is_featured: afa.getAttribute('data-val') === 'true' }); await refreshData(); render({ preserveScroll: true }); return; }
    const awk = e.target.closest('[data-adm-week]');
    if (awk) { await DS.adminUpdateArtwork(awk.getAttribute('data-adm-week'), { is_artwork_of_week: true }); await refreshData(); toast('تم تعيين عمل الأسبوع'); render({ preserveScroll: true }); return; }
    const ada = e.target.closest('[data-adm-del-art]');
    if (ada) { if (confirm('حذف العمل؟')) { await DS.deleteArtwork(ada.getAttribute('data-adm-del-art')); await refreshData(); render({ preserveScroll: true }); } return; }
    const adc = e.target.closest('[data-adm-del-cmt]');
    if (adc) { await DS.deleteComment(adc.getAttribute('data-adm-del-cmt')); await refreshData(); render({ preserveScroll: true }); return; }
    const arpt = e.target.closest('[data-adm-rpt]');
    if (arpt) { await DS.adminUpdateReport(arpt.getAttribute('data-adm-rpt'), arpt.getAttribute('data-status')); render({ preserveScroll: true }); return; }
    const adann = e.target.closest('[data-adm-del-ann]');
    if (adann) { await DS.adminDeleteAnnouncement(adann.getAttribute('data-adm-del-ann')); await refreshData(); render({ preserveScroll: true }); return; }

    // Notification item click (marks single notification read!)
    const nItem = e.target.closest('[data-notif-target]');
    if (nItem) {
      const nid = nItem.getAttribute('data-notif-id');
      const tid = nItem.getAttribute('data-notif-target');
      const typ = nItem.getAttribute('data-notif-type');
      if (nid) await DS.markNotificationRead(nid);
      await refreshData();
      if (tid === 'admin' && isAdmin()) { state.view = 'admin'; render(); }
      else if (typ === 'message' && tid) { state.chatPeerId = tid; state.view = 'messages'; render(); }
      else if (['like', 'comment', 'reply'].includes(typ) && tid) { render({ preserveScroll: true }); openArtworkViewer(tid); }
      else if (typ === 'follow' && tid) { state.profileId = tid; state.profileTab = 'works'; state.view = 'profile'; render(); }
      else render({ preserveScroll: true });
    }
  });

  // Live search WITHOUT losing input focus or resetting scroll
  document.addEventListener('input', (e) => {
    if (e.target.id === 'museumSearch') {
      state.filters.search = e.target.value;
      const list = filteredMuseumList();
      const wrap = document.getElementById('museumGridWrap');
      if (wrap) {
        wrap.innerHTML = list.length ? `<div class="art-grid">${list.map(artworkCardHtml).join('')}</div>` : `<div class="empty-state">${IC.museum}<h3>${t('noArtworks')}</h3></div>`;
        hydrateMedia();
      }
    }
    if (e.target.id === 'artistSearch') {
      state.filters.artistSearch = e.target.value;
      const list = filteredArtistsList();
      const wrap = document.getElementById('artistsGridWrap');
      if (wrap) {
        wrap.innerHTML = `<div class="artists-grid">${list.map(artistCardHtml).join('')}</div>`;
        hydrateMedia();
      }
    }
  });

  document.addEventListener('change', async (e) => {
    if (e.target.id === 'museumSort') { state.filters.sort = e.target.value; render({ preserveScroll: true }); }
    if (e.target.id === 'composerFileInput') {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        const draft = document.getElementById('composerInput')?.value || '';
        state.composerImage = r.result;
        render({ preserveScroll: true });
        const ci = document.getElementById('composerInput');
        if (ci) ci.value = draft;
      };
      r.readAsDataURL(f);
    }
    if (e.target.hasAttribute('data-adm-role')) {
      try {
        await DS.adminUpdateUser(e.target.getAttribute('data-adm-role'), { role: e.target.value });
        toast('تم تحديث الصلاحية');
        await refreshData();
        render({ preserveScroll: true });
      } catch (err) { toast(err.message, true); }
    }
  });

  document.addEventListener('submit', async (e) => {
    const icf = e.target.closest('[data-inline-cmt-form]');
    if (icf) {
      e.preventDefault();
      if (!await ensureUser()) return;
      const artId = icf.getAttribute('data-inline-cmt-form');
      const inp = icf.querySelector('input');
      const val = (inp?.value || '').trim();
      if (!val) return;
      await DS.addComment(artId, { content: val, parent_id: state.inlineReplyTo[artId] || null });
      delete state.inlineReplyTo[artId];
      state.expandedComments.add(artId);
      await refreshData();
      toast(state.lang === 'ar' ? 'تم نشر تعليقك' : 'Comment posted');
      render({ preserveScroll: true });
      return;
    }
    if (e.target.id === 'chatSendForm') {
      e.preventDefault();
      if (!state.chatPeerId) return;
      const inp = document.getElementById('chatMsgInput');
      const txt = (inp?.value || '').trim();
      if (!txt) return;
      await DS.sendMessage(state.chatPeerId, txt);
      inp.value = '';
      await refreshData();
      render();
      return;
    }
    if (e.target.id === 'admCatForm') {
      e.preventDefault();
      await DS.adminAddCategory({ name_ar: e.target.name_ar.value, name_en: e.target.name_en.value });
      await refreshData();
      toast('تم إضافة التصنيف');
      render({ preserveScroll: true });
    }
    if (e.target.id === 'admAnnForm') {
      e.preventDefault();
      await DS.adminAddAnnouncement({ title_ar: e.target.title_ar.value, body_ar: e.target.body_ar.value, kind: e.target.kind.value });
      await refreshData();
      toast('تم نشر الإعلان وإرسال الإشعارات للجميع');
      render({ preserveScroll: true });
    }
  });

  // ---------- BOOT ----------
  async function boot() {
    applyLang();
    await DS.init();
    state.user = await DS.refreshMe();
    await refreshData();
    await render();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  boot();
})();
