/**
 * ALRASEEM SUDANI | الرسيم السوداني
 * Hybrid Data Engine v2:
 *  - Uses Supabase Cloud when configured
 *  - Uses live Node.js REST API when served via http(s):// (or custom API URL)
 *  - Uses rich persistent on-device store (localStorage + IndexedDB for large images/audio)
 *    with instant Facebook-style social graph (reactions, followers, following, comment likes, messages)
 */
window.DataService = (function () {
  const DB_KEY = 'alraseem_local_db_v2';
  const TOKEN_KEY = 'alraseem_auth_token';
  const USER_KEY = 'alraseem_auth_user';
  const SIGNED_OUT_KEY = 'alraseem_signed_out';
  const API_URL_KEY = 'alraseem_api_url';
  const IDB_NAME = 'alraseem_media_store';
  const IDB_STORE = 'blobs';

  const isLocalFile = location.protocol === 'file:' || location.protocol === 'content:' || location.hostname === 'appassets.androidplatform.net';
  let customApiUrl = localStorage.getItem(API_URL_KEY) || '';
  let mode = customApiUrl ? 'remote' : 'local';

  // ---------- IndexedDB helper for large high-res artworks & voice recordings ----------
  let idbPromise = null;
  function getIdb() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(IDB_STORE)) {
            req.result.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return idbPromise;
  }

  async function saveMedia(id, dataUrl) {
    if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl || '';
    const db = await getIdb();
    if (!db) return dataUrl;
    return new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dataUrl, id);
      tx.oncomplete = () => resolve(`idb:${id}`);
      tx.onerror = () => resolve(dataUrl);
    });
  }

  async function loadMedia(url) {
    if (!url || !url.startsWith('idb:')) return url || '';
    const id = url.slice(4);
    const db = await getIdb();
    if (!db) return '';
    return new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => resolve(req.result || '');
      req.onerror = () => resolve('');
    });
  }

  // ---------- Local DB helpers ----------
  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function ensureCollections(db) {
    if (!Array.isArray(db.comment_likes)) db.comment_likes = [];
    if (!Array.isArray(db.messages)) db.messages = [];
    if (!Array.isArray(db.notifications)) db.notifications = [];
    if (!Array.isArray(db.reports)) db.reports = [];
    if (!Array.isArray(db.followers)) db.followers = [];
    if (!Array.isArray(db.favorites)) db.favorites = [];
    if (!Array.isArray(db.likes)) db.likes = [];
    if (!Array.isArray(db.comments)) db.comments = [];
    return db;
  }

  function loadLocalDb() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) return ensureCollections(JSON.parse(raw));
    } catch {}
    const seeded = ensureCollections(JSON.parse(JSON.stringify(window.ALRASEEM_SEED)));
    saveLocalDb(seeded);
    return seeded;
  }

  function saveLocalDb(db) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (e) {
      console.warn('localStorage quota warning:', e);
    }
  }

  function getApiBase() {
    return customApiUrl ? customApiUrl.replace(/\/+$/, '') : '';
  }

  function getToken() { return localStorage.getItem(TOKEN_KEY) || ''; }
  function setToken(t) { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); }
  function getCachedUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
  }
  function setCachedUser(u) { u ? localStorage.setItem(USER_KEY, JSON.stringify(u)) : localStorage.removeItem(USER_KEY); }

  async function apiFetch(path, opts = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(getApiBase() + path, Object.assign({}, opts, { headers }));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  function localViewer(db) {
    const u = getCachedUser();
    if (!u) return null;
    const found = db.profiles.find((p) => p.id === u.id);
    return (found && !found.is_suspended) ? found : null;
  }

  function isAdmin(u) {
    return Boolean(u && (u.role === 'super_admin' || u.role === 'admin') && !u.is_suspended);
  }

  function sanitizeProfile(p) {
    if (!p) return null;
    const { password_local, password_hash, reset_code, ...safe } = p;
    return safe;
  }

  function enrichCommentLocal(db, c, viewerId) {
    const cLikes = db.comment_likes.filter((cl) => cl.comment_id === c.id);
    return {
      ...c,
      likes_count: cLikes.length,
      is_liked: Boolean(viewerId && cLikes.some((cl) => cl.user_id === viewerId)),
      user: sanitizeProfile(db.profiles.find((p) => p.id === c.user_id)),
    };
  }

  function enrichArtLocal(db, a, viewerId) {
    const artist = db.profiles.find((p) => p.id === a.artist_id);
    const category = db.categories.find((c) => c.id === a.category_id);
    const artLikes = db.likes.filter((l) => l.artwork_id === a.id);
    const myLike = viewerId ? artLikes.find((l) => l.user_id === viewerId) : null;
    const summary = {};
    artLikes.forEach((l) => {
      const r = l.reaction || 'like';
      summary[r] = (summary[r] || 0) + 1;
    });
    const top_reactions = Object.entries(summary)
      .sort((x, y) => y[1] - x[1])
      .slice(0, 3)
      .map(([k]) => k);

    const artComments = db.comments
      .filter((c) => c.artwork_id === a.id)
      .sort((x, y) => new Date(x.created_at) - new Date(y.created_at));

    return {
      ...a,
      post_type: a.post_type || (a.image_url ? 'artwork' : 'status'),
      shares_count: a.shares_count || 0,
      likes_count: artLikes.length,
      reactions_summary: summary,
      top_reactions,
      my_reaction: myLike ? (myLike.reaction || 'like') : '',
      is_liked: Boolean(myLike),
      is_favorited: Boolean(viewerId && db.favorites.some((f) => f.artwork_id === a.id && f.user_id === viewerId)),
      comments_count: artComments.length,
      recent_comments: artComments.filter((c) => !c.parent_id).slice(-2).map((c) => enrichCommentLocal(db, c, viewerId)),
      artist: artist ? enrichProfileLocal(db, artist, viewerId) : null,
      category: category || null,
    };
  }

  function enrichProfileLocal(db, p, viewerId) {
    const pArtIds = new Set(db.artworks.filter((a) => a.artist_id === p.id).map((a) => a.id));
    return {
      ...sanitizeProfile(p),
      followers_count: db.followers.filter((f) => f.following_id === p.id).length,
      following_count: db.followers.filter((f) => f.follower_id === p.id).length,
      artworks_count: db.artworks.filter((a) => a.artist_id === p.id && a.visibility === 'public' && a.post_type !== 'status').length,
      posts_count: db.artworks.filter((a) => a.artist_id === p.id && a.visibility === 'public').length,
      total_likes: db.likes.filter((l) => pArtIds.has(l.artwork_id)).length,
      is_following: Boolean(viewerId && db.followers.some((f) => f.follower_id === viewerId && f.following_id === p.id)),
      follows_me: Boolean(viewerId && db.followers.some((f) => f.follower_id === p.id && f.following_id === viewerId)),
    };
  }

  function pushNotifLocal(db, { recipient_id, actor_id, type, title, message, target_id = '' }) {
    if (!recipient_id || recipient_id === actor_id) return;
    db.notifications.unshift({
      id: uid('ntf'),
      recipient_id,
      actor_id: actor_id || null,
      type,
      title,
      message,
      target_id,
      is_read: false,
      created_at: new Date().toISOString(),
    });
  }

  const sb = () => window.SupabaseAdapter;

  async function init() {
    if (sb() && sb().isConfigured()) {
      try {
        const ok = await sb().testConnection();
        if (ok) {
          mode = 'supabase';
          return { mode, apiUrl: sb().getConfig().url };
        }
      } catch (e) {
        console.warn('Supabase unreachable, falling back:', e.message);
      }
    }
    if (mode === 'remote') {
      try {
        const res = await fetch(getApiBase() + '/api/health', { method: 'GET' });
        if (!res.ok) mode = 'local';
      } catch {
        mode = 'local';
      }
    }
    return { mode, apiUrl: customApiUrl };
  }

  function setApiUrl(url) {
    customApiUrl = (url || '').trim().replace(/\/+$/, '');
    if (customApiUrl) {
      localStorage.setItem(API_URL_KEY, customApiUrl);
      mode = 'remote';
    } else {
      localStorage.removeItem(API_URL_KEY);
      mode = (sb() && sb().isConfigured()) ? 'supabase' : (isLocalFile ? 'local' : 'remote');
    }
  }

  function setSupabaseConfig(url, anonKey) {
    if (sb()) sb().setConfig(url, anonKey);
    if (sb() && sb().isConfigured()) {
      mode = 'supabase';
    } else {
      mode = customApiUrl ? 'remote' : (isLocalFile ? 'local' : 'remote');
    }
  }

  // ---------- UNIFIED PUBLIC API ----------
  const service = {
    getMode: () => mode,
    getApiUrl: () => customApiUrl,
    getSupabaseConfig: () => (sb() ? sb().getConfig() : { url: '', anonKey: '' }),
    setSupabaseConfig,
    setApiUrl,
    init,
    resolveMedia: loadMedia,
    getCurrentUser: getCachedUser,

    async loginAsGuest() {
      const db = loadLocalDb();
      const guestId = window.ALRASEEM_SEED.defaultGuestId || 'usr_guest';
      const found = db.profiles.find((p) => p.id === guestId) || db.profiles.find((p) => p.role === 'artist');
      if (!found) return null;
      localStorage.removeItem(SIGNED_OUT_KEY);
      const user = enrichProfileLocal(db, found, found.id);
      setToken('local_' + found.id);
      setCachedUser(user);
      return user;
    },

    async switchDemoProfile(profileId) {
      const db = loadLocalDb();
      const found = db.profiles.find((p) => p.id === profileId);
      if (!found) throw new Error('الحساب غير موجود');
      if (found.role === 'super_admin' || found.role === 'admin') {
        throw new Error('حساب المشرف يتطلب تسجيل الدخول بكلمة المرور');
      }
      if (found.is_suspended) throw new Error('هذا الحساب موقوف مؤقتاً');
      localStorage.removeItem(SIGNED_OUT_KEY);
      const user = enrichProfileLocal(db, found, found.id);
      setToken('local_' + found.id);
      setCachedUser(user);
      return user;
    },

    getQuickSwitchProfiles() {
      const db = loadLocalDb();
      return db.profiles
        .filter((p) => p.role !== 'super_admin' && p.role !== 'admin' && !p.is_suspended)
        .map((p) => sanitizeProfile(p));
    },

    async refreshMe() {
      if (mode === 'remote') {
        if (!getToken()) return null;
        try {
          const data = await apiFetch('/api/auth/me');
          setCachedUser(data.user);
          return data.user;
        } catch {
          setToken('');
          setCachedUser(null);
          return null;
        }
      }
      const db = loadLocalDb();
      let v = localViewer(db);
      if (!v && localStorage.getItem(SIGNED_OUT_KEY) !== '1') {
        const guestId = window.ALRASEEM_SEED.defaultGuestId || 'usr_guest';
        v = db.profiles.find((p) => p.id === guestId) || null;
        if (v) setToken('local_' + v.id);
      }
      if (!v) return null;
      const enriched = enrichProfileLocal(db, v, v.id);
      setCachedUser(enriched);
      return enriched;
    },

    async register(payload) {
      if (mode === 'remote') {
        const data = await apiFetch('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });
        setToken(data.token);
        setCachedUser(data.user);
        return data.user;
      }
      const db = loadLocalDb();
      const email = String(payload.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) throw new Error('يرجى إدخال بريد إلكتروني صحيح');
      if (String(payload.password || '').length < 6) throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      if (db.profiles.some((p) => p.email.toLowerCase() === email)) throw new Error('هذا البريد الإلكتروني مسجل مسبقاً');
      const username = String(payload.username || email.split('@')[0]).toLowerCase().replace(/[^a-z0-9_.-]/g, '') || uid('u');
      const role = email === window.ALRASEEM_SEED.superAdminEmail ? 'super_admin' : (payload.role === 'user' ? 'user' : 'artist');
      const profile = {
        id: uid('usr'),
        email,
        password_local: String(payload.password),
        username,
        full_name: String(payload.full_name || username).trim(),
        full_name_en: String(payload.full_name || username).trim(),
        bio: String(payload.bio || ''),
        city: String(payload.city || ''),
        country: String(payload.country || 'السودان'),
        specialization: String(payload.specialization || 'فنان تشكيلي'),
        avatar_url: 'assets/brand-logo.jpg',
        cover_url: 'assets/art-khartoum-nile.jpg',
        social_links: {},
        role,
        is_featured: role === 'super_admin',
        is_verified: role === 'super_admin',
        is_suspended: false,
        created_at: new Date().toISOString(),
      };
      db.profiles.push(profile);
      saveLocalDb(db);
      localStorage.removeItem(SIGNED_OUT_KEY);
      const user = enrichProfileLocal(db, profile, profile.id);
      setToken('local_' + profile.id);
      setCachedUser(user);
      return user;
    },

    async login(email, password) {
      if (mode === 'remote') {
        const data = await apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
        setToken(data.token);
        setCachedUser(data.user);
        return data.user;
      }
      const db = loadLocalDb();
      const em = String(email || '').trim().toLowerCase();
      const found = db.profiles.find((p) => p.email.toLowerCase() === em);
      if (!found || found.password_local !== String(password)) {
        throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة');
      }
      if (found.is_suspended) throw new Error('هذا الحساب موقوف مؤقتاً من قبل الإدارة');
      localStorage.removeItem(SIGNED_OUT_KEY);
      const user = enrichProfileLocal(db, found, found.id);
      setToken('local_' + found.id);
      setCachedUser(user);
      return user;
    },

    async recover(email, reset_code, new_password) {
      if (mode === 'remote') {
        return apiFetch('/api/auth/recover', { method: 'POST', body: JSON.stringify({ email, reset_code, new_password }) });
      }
      const db = loadLocalDb();
      const found = db.profiles.find((p) => p.email.toLowerCase() === String(email || '').toLowerCase());
      if (!found) return { ok: true, message: 'إذا كان البريد مسجلاً فسيتم إرسال رمز الاستعادة' };
      if (reset_code && new_password) {
        if (found.reset_code !== String(reset_code).trim()) throw new Error('رمز الاستعادة غير صحيح');
        if (String(new_password).length < 6) throw new Error('كلمة المرور قصيرة جداً');
        found.password_local = String(new_password);
        delete found.reset_code;
        saveLocalDb(db);
        return { ok: true, reset: true };
      }
      found.reset_code = String(Math.floor(100000 + Math.random() * 900000));
      saveLocalDb(db);
      return { ok: true, demo_reset_code: found.reset_code };
    },

    async logout() {
      if (mode === 'remote') {
        try { await apiFetch('/api/auth/logout', { method: 'POST' }); } catch {}
      }
      localStorage.setItem(SIGNED_OUT_KEY, '1');
      setToken('');
      setCachedUser(null);
    },

    async getCategories() {
      if (mode === 'remote') return apiFetch('/api/categories');
      return loadLocalDb().categories.filter((c) => c.is_active !== false).sort((a, b) => a.sort_order - b.sort_order);
    },

    async getArtworks(params = {}) {
      if (mode === 'remote') {
        const qs = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') qs.set(k, v); });
        return apiFetch('/api/artworks?' + qs.toString());
      }
      const db = loadLocalDb();
      const viewer = localViewer(db);
      let list = db.artworks.filter((a) => a.visibility === 'public' || (viewer && (a.artist_id === viewer.id || isAdmin(viewer))));
      if (params.category && params.category !== 'all') list = list.filter((a) => a.category_id === params.category);
      if (params.artist_id) list = list.filter((a) => a.artist_id === params.artist_id);
      if (params.favorites && viewer) {
        const favs = new Set(db.favorites.filter((f) => f.user_id === viewer.id).map((f) => f.artwork_id));
        list = list.filter((a) => favs.has(a.id));
      }
      if (params.search) {
        const s = String(params.search).toLowerCase();
        list = list.filter((a) => {
          const ar = db.profiles.find((p) => p.id === a.artist_id);
          return [a.title, a.title_en, a.description, a.technique, a.materials, ...(a.hashtags || []), ar ? `${ar.full_name} ${ar.username}` : ''].join(' ').toLowerCase().includes(s);
        });
      }
      const out = list.map((a) => enrichArtLocal(db, a, viewer?.id));
      if (params.sort === 'popular') out.sort((a, b) => (b.likes_count * 3 + b.comments_count * 2 + b.views_count) - (a.likes_count * 3 + a.comments_count * 2 + a.views_count));
      else out.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return out;
    },

    async getArtworkDetail(id, incrementView = true) {
      if (mode === 'remote') return apiFetch(`/api/artworks/${id}`);
      const db = loadLocalDb();
      const viewer = localViewer(db);
      const art = db.artworks.find((a) => a.id === id);
      if (!art) throw new Error('العمل غير موجود');
      if (incrementView) {
        art.views_count = (art.views_count || 0) + 1;
        saveLocalDb(db);
      }
      const comments = db.comments
        .filter((c) => c.artwork_id === id)
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
        .map((c) => enrichCommentLocal(db, c, viewer?.id));
      return { ...enrichArtLocal(db, art, viewer?.id), comments };
    },

    async createArtwork(payload) {
      if (mode === 'remote') return apiFetch('/api/artworks', { method: 'POST', body: JSON.stringify(payload) });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!viewer) throw new Error('يرجى تسجيل الدخول لنشر عمل فني');
      const artId = uid('art');
      const rawImg = payload.image_data || payload.image_url || '';
      const storedImg = rawImg ? await saveMedia(`img_${artId}`, rawImg) : '';
      const post_type = storedImg ? 'artwork' : 'status';
      const hashtags = String(payload.hashtags || '').split(/[,،\s]+/).map((h) => h.replace(/^#/, '').trim()).filter(Boolean);
      const art = {
        id: artId,
        artist_id: viewer.id,
        post_type,
        title: String(payload.title || (post_type === 'status' ? (payload.description || '').slice(0, 60) : 'عمل فني جديد')).trim(),
        title_en: String(payload.title_en || payload.title || '').trim(),
        description: String(payload.description || '').trim(),
        category_id: payload.category_id || 'traditional',
        image_url: storedImg,
        technique: String(payload.technique || '').trim(),
        materials: String(payload.materials || '').trim(),
        creation_date: payload.creation_date || new Date().toISOString().slice(0, 10),
        hashtags,
        visibility: payload.visibility === 'private' ? 'private' : 'public',
        allow_download: storedImg ? payload.allow_download !== false : false,
        is_featured: false,
        is_artwork_of_week: false,
        views_count: 1,
        downloads_count: 0,
        shares_count: 0,
        created_at: new Date().toISOString(),
      };
      db.artworks.unshift(art);
      saveLocalDb(db);
      return enrichArtLocal(db, art, viewer.id);
    },

    async updateArtwork(id, payload) {
      if (mode === 'remote') return apiFetch(`/api/artworks/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      const art = db.artworks.find((a) => a.id === id);
      if (!art || !viewer || (art.artist_id !== viewer.id && !isAdmin(viewer))) throw new Error('غير مصرح');
      Object.assign(art, {
        title: payload.title ?? art.title,
        description: payload.description ?? art.description,
        category_id: payload.category_id ?? art.category_id,
        technique: payload.technique ?? art.technique,
        materials: payload.materials ?? art.materials,
        visibility: payload.visibility ?? art.visibility,
        allow_download: payload.allow_download !== undefined ? Boolean(payload.allow_download) : art.allow_download,
      });
      if (payload.hashtags !== undefined) {
        art.hashtags = String(payload.hashtags).split(/[,،\s]+/).map((h) => h.replace(/^#/, '').trim()).filter(Boolean);
      }
      saveLocalDb(db);
      return enrichArtLocal(db, art, viewer.id);
    },

    async deleteArtwork(id) {
      if (mode === 'remote') return apiFetch(`/api/artworks/${id}`, { method: 'DELETE' });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      const art = db.artworks.find((a) => a.id === id);
      if (!art || !viewer || (art.artist_id !== viewer.id && !isAdmin(viewer))) throw new Error('غير مصرح');
      db.artworks = db.artworks.filter((a) => a.id !== id);
      const cmtIds = new Set(db.comments.filter((c) => c.artwork_id === id).map((c) => c.id));
      db.comments = db.comments.filter((c) => c.artwork_id !== id);
      db.comment_likes = db.comment_likes.filter((cl) => !cmtIds.has(cl.comment_id));
      db.likes = db.likes.filter((l) => l.artwork_id !== id);
      db.favorites = db.favorites.filter((f) => f.artwork_id !== id);
      saveLocalDb(db);
      return { ok: true };
    },

    async setReaction(id, reaction = 'like', toggleIfSame = true) {
      if (mode === 'remote') return apiFetch(`/api/artworks/${id}/like`, { method: 'POST' });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!viewer) throw new Error('يرجى تسجيل الدخول للتفاعل');
      const idx = db.likes.findIndex((l) => l.artwork_id === id && l.user_id === viewer.id);
      let my_reaction = '';
      if (idx >= 0) {
        const cur = db.likes[idx].reaction || 'like';
        if (toggleIfSame && cur === reaction) {
          db.likes.splice(idx, 1);
          my_reaction = '';
        } else {
          db.likes[idx].reaction = reaction;
          db.likes[idx].created_at = new Date().toISOString();
          my_reaction = reaction;
        }
      } else {
        db.likes.push({ id: uid('lk'), artwork_id: id, user_id: viewer.id, reaction, created_at: new Date().toISOString() });
        my_reaction = reaction;
        const art = db.artworks.find((a) => a.id === id);
        const emojiMap = { like: '👍', love: '❤️', wow: '😮', fire: '🔥', clap: '👏' };
        if (art) pushNotifLocal(db, {
          recipient_id: art.artist_id, actor_id: viewer.id, type: 'like',
          title: `تفاعل جديد ${emojiMap[reaction] || '❤️'}`,
          message: `تفاعل ${viewer.full_name} مع منشورك "${art.title}"`,
          target_id: art.id,
        });
      }
      saveLocalDb(db);
      const art = db.artworks.find((a) => a.id === id);
      return { liked: Boolean(my_reaction), my_reaction, likes_count: db.likes.filter((l) => l.artwork_id === id).length, artwork: art ? enrichArtLocal(db, art, viewer.id) : null };
    },

    async toggleLike(id) {
      return service.setReaction(id, 'love', true);
    },

    async getReactionsList(artworkId) {
      const db = loadLocalDb();
      const viewer = localViewer(db);
      return db.likes
        .filter((l) => l.artwork_id === artworkId)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map((l) => {
          const p = db.profiles.find((x) => x.id === l.user_id);
          return p ? { reaction: l.reaction || 'like', created_at: l.created_at, user: enrichProfileLocal(db, p, viewer?.id) } : null;
        })
        .filter(Boolean);
    },

    async toggleFavorite(id) {
      if (mode === 'remote') return apiFetch(`/api/artworks/${id}/favorite`, { method: 'POST' });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!viewer) throw new Error('يرجى تسجيل الدخول للحفظ في المفضلة');
      const idx = db.favorites.findIndex((f) => f.artwork_id === id && f.user_id === viewer.id);
      let favorited;
      if (idx >= 0) { db.favorites.splice(idx, 1); favorited = false; }
      else { db.favorites.push({ id: uid('fav'), artwork_id: id, user_id: viewer.id, created_at: new Date().toISOString() }); favorited = true; }
      saveLocalDb(db);
      return { favorited };
    },

    async recordShare(id) {
      if (mode !== 'local') return { ok: true };
      const db = loadLocalDb();
      const art = db.artworks.find((a) => a.id === id);
      if (!art) return { ok: false };
      art.shares_count = (art.shares_count || 0) + 1;
      saveLocalDb(db);
      return { ok: true, shares_count: art.shares_count };
    },

    async recordDownload(id) {
      if (mode === 'remote') return apiFetch(`/api/artworks/${id}/download`, { method: 'POST' });
      const db = loadLocalDb();
      const art = db.artworks.find((a) => a.id === id);
      if (!art) throw new Error('العمل غير موجود');
      if (!art.allow_download) throw new Error('صاحب العمل لا يسمح بالتحميل');
      art.downloads_count = (art.downloads_count || 0) + 1;
      saveLocalDb(db);
      return { ok: true, downloads_count: art.downloads_count, image_url: art.image_url };
    },

    async addComment(artworkId, payload) {
      if (mode === 'remote') return apiFetch(`/api/artworks/${artworkId}/comments`, { method: 'POST', body: JSON.stringify(payload) });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!viewer) throw new Error('يرجى تسجيل الدخول لإضافة تعليق');
      const cid = uid('cmt');
      const audio_url = payload.audio_data ? await saveMedia(`aud_${cid}`, payload.audio_data) : '';
      const comment = {
        id: cid,
        artwork_id: artworkId,
        user_id: viewer.id,
        parent_id: payload.parent_id || null,
        content: String(payload.content || '').trim(),
        audio_url,
        audio_duration_sec: Number(payload.audio_duration_sec || 0),
        created_at: new Date().toISOString(),
      };
      db.comments.push(comment);
      const art = db.artworks.find((a) => a.id === artworkId);
      if (art) {
        if (comment.parent_id) {
          const par = db.comments.find((c) => c.id === comment.parent_id);
          if (par) pushNotifLocal(db, { recipient_id: par.user_id, actor_id: viewer.id, type: 'reply', title: 'رد جديد على تعليقك', message: `رد ${viewer.full_name} على تعليقك في "${art.title}"`, target_id: art.id });
        } else {
          pushNotifLocal(db, { recipient_id: art.artist_id, actor_id: viewer.id, type: 'comment', title: audio_url ? 'تعليق صوتي جديد' : 'تعليق جديد', message: `${viewer.full_name} علّق على "${art.title}"`, target_id: art.id });
        }
      }
      saveLocalDb(db);
      return enrichCommentLocal(db, comment, viewer.id);
    },

    async toggleCommentLike(commentId) {
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!viewer) throw new Error('يرجى تسجيل الدخول للتفاعل مع التعليق');
      const idx = db.comment_likes.findIndex((cl) => cl.comment_id === commentId && cl.user_id === viewer.id);
      let liked;
      if (idx >= 0) { db.comment_likes.splice(idx, 1); liked = false; }
      else {
        db.comment_likes.push({ id: uid('cl'), comment_id: commentId, user_id: viewer.id, created_at: new Date().toISOString() });
        liked = true;
      }
      saveLocalDb(db);
      return { liked, likes_count: db.comment_likes.filter((cl) => cl.comment_id === commentId).length };
    },

    async deleteComment(id) {
      if (mode === 'remote') return apiFetch(`/api/comments/${id}`, { method: 'DELETE' });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      const cmt = db.comments.find((c) => c.id === id);
      if (!cmt || !viewer || (cmt.user_id !== viewer.id && !isAdmin(viewer))) throw new Error('غير مصرح');
      const removedIds = new Set(db.comments.filter((c) => c.id === id || c.parent_id === id).map((c) => c.id));
      db.comments = db.comments.filter((c) => !removedIds.has(c.id));
      db.comment_likes = db.comment_likes.filter((cl) => !removedIds.has(cl.comment_id));
      saveLocalDb(db);
      return { ok: true };
    },

    async getProfiles(search = '') {
      if (mode === 'remote') return apiFetch('/api/profiles' + (search ? `?search=${encodeURIComponent(search)}` : ''));
      const db = loadLocalDb();
      const viewer = localViewer(db);
      let list = db.profiles.filter((p) => !p.is_suspended);
      if (search) {
        const s = search.toLowerCase();
        list = list.filter((p) => `${p.full_name} ${p.full_name_en} ${p.username} ${p.specialization} ${p.city}`.toLowerCase().includes(s));
      }
      return list.map((p) => enrichProfileLocal(db, p, viewer?.id));
    },

    async getProfile(id) {
      if (mode === 'remote') return apiFetch(`/api/profiles/${id}`);
      const db = loadLocalDb();
      const viewer = localViewer(db);
      const p = db.profiles.find((x) => x.id === id);
      if (!p) throw new Error('المستخدم غير موجود');
      return enrichProfileLocal(db, p, viewer?.id);
    },

    async getFollowersList(profileId) {
      const db = loadLocalDb();
      const viewer = localViewer(db);
      const ids = db.followers.filter((f) => f.following_id === profileId).map((f) => f.follower_id);
      return ids
        .map((id) => db.profiles.find((p) => p.id === id))
        .filter((p) => p && !p.is_suspended)
        .map((p) => enrichProfileLocal(db, p, viewer?.id));
    },

    async getFollowingList(profileId) {
      const db = loadLocalDb();
      const viewer = localViewer(db);
      const ids = db.followers.filter((f) => f.follower_id === profileId).map((f) => f.following_id);
      return ids
        .map((id) => db.profiles.find((p) => p.id === id))
        .filter((p) => p && !p.is_suspended)
        .map((p) => enrichProfileLocal(db, p, viewer?.id));
    },

    async getLikedArtworksByArtist(artistId) {
      const db = loadLocalDb();
      const viewer = localViewer(db);
      return db.artworks
        .filter((a) => a.artist_id === artistId && a.visibility === 'public')
        .map((a) => enrichArtLocal(db, a, viewer?.id))
        .sort((a, b) => b.likes_count - a.likes_count);
    },

    async updateProfile(id, payload) {
      if (mode === 'remote') return apiFetch(`/api/profiles/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      const p = db.profiles.find((x) => x.id === id);
      if (!p || !viewer || (viewer.id !== id && !isAdmin(viewer))) throw new Error('غير مصرح');
      if (payload.full_name !== undefined) p.full_name = payload.full_name || p.full_name;
      if (payload.bio !== undefined) p.bio = payload.bio;
      if (payload.city !== undefined) p.city = payload.city;
      if (payload.country !== undefined) p.country = payload.country;
      if (payload.specialization !== undefined) p.specialization = payload.specialization;
      if (payload.social_links) p.social_links = payload.social_links;
      if (payload.avatar_data) p.avatar_url = await saveMedia(`av_${id}_${Date.now()}`, payload.avatar_data);
      if (payload.cover_data) p.cover_url = await saveMedia(`cv_${id}_${Date.now()}`, payload.cover_data);
      saveLocalDb(db);
      const enriched = enrichProfileLocal(db, p, viewer.id);
      if (viewer.id === id) setCachedUser(enriched);
      return enriched;
    },

    async toggleFollow(targetId) {
      if (mode === 'remote') return apiFetch(`/api/profiles/${targetId}/follow`, { method: 'POST' });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!viewer) throw new Error('يرجى تسجيل الدخول للمتابعة');
      if (viewer.id === targetId) throw new Error('لا يمكنك متابعة نفسك');
      const idx = db.followers.findIndex((f) => f.follower_id === viewer.id && f.following_id === targetId);
      let following;
      if (idx >= 0) { db.followers.splice(idx, 1); following = false; }
      else {
        db.followers.push({ id: uid('fl'), follower_id: viewer.id, following_id: targetId, created_at: new Date().toISOString() });
        following = true;
        pushNotifLocal(db, { recipient_id: targetId, actor_id: viewer.id, type: 'follow', title: 'متابع جديد', message: `بدأ ${viewer.full_name} بمتابعة معرضك`, target_id: viewer.id });
      }
      saveLocalDb(db);
      return { following, followers_count: db.followers.filter((f) => f.following_id === targetId).length };
    },

    // ---------- MESSAGING (Messenger-style) ----------
    async getConversations() {
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!viewer) return [];
      const peersMap = new Map();
      db.messages.forEach((m) => {
        if (m.sender_id !== viewer.id && m.recipient_id !== viewer.id) return;
        const peerId = m.sender_id === viewer.id ? m.recipient_id : m.sender_id;
        const existing = peersMap.get(peerId);
        if (!existing || new Date(m.created_at) > new Date(existing.lastMessage.created_at)) {
          peersMap.set(peerId, { peerId, lastMessage: m, unread: 0 });
        }
      });
      db.messages.forEach((m) => {
        if (m.recipient_id === viewer.id && !m.is_read) {
          const item = peersMap.get(m.sender_id);
          if (item) item.unread += 1;
        }
      });
      return Array.from(peersMap.values())
        .map((c) => {
          const p = db.profiles.find((x) => x.id === c.peerId);
          return p ? { ...c, peer: enrichProfileLocal(db, p, viewer.id) } : null;
        })
        .filter(Boolean)
        .sort((a, b) => new Date(b.lastMessage.created_at) - new Date(a.lastMessage.created_at));
    },

    async getMessages(peerId) {
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!viewer) return [];
      return db.messages
        .filter((m) => (m.sender_id === viewer.id && m.recipient_id === peerId) || (m.sender_id === peerId && m.recipient_id === viewer.id))
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    },

    async sendMessage(peerId, content) {
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!viewer) throw new Error('يرجى تسجيل الدخول لإرسال رسالة');
      const txt = String(content || '').trim();
      if (!txt) throw new Error('الرسالة فارغة');
      const msg = {
        id: uid('msg'),
        sender_id: viewer.id,
        recipient_id: peerId,
        content: txt,
        is_read: false,
        created_at: new Date().toISOString(),
      };
      db.messages.push(msg);
      pushNotifLocal(db, {
        recipient_id: peerId, actor_id: viewer.id, type: 'message',
        title: 'رسالة جديدة', message: `أرسل لك ${viewer.full_name}: ${txt.slice(0, 70)}`,
        target_id: viewer.id,
      });
      saveLocalDb(db);
      return msg;
    },

    async markMessagesRead(peerId) {
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!viewer) return { ok: true };
      db.messages.forEach((m) => { if (m.sender_id === peerId && m.recipient_id === viewer.id) m.is_read = true; });
      saveLocalDb(db);
      return { ok: true };
    },

    async getUnreadMessagesCount() {
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!viewer) return 0;
      return db.messages.filter((m) => m.recipient_id === viewer.id && !m.is_read).length;
    },

    async getNotifications() {
      if (mode === 'remote') return apiFetch('/api/notifications');
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!viewer) return [];
      return db.notifications.filter((n) => n.recipient_id === viewer.id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    },

    async markNotificationRead(id) {
      if (mode !== 'local') return { ok: true };
      const db = loadLocalDb();
      const n = db.notifications.find((x) => x.id === id);
      if (n) { n.is_read = true; saveLocalDb(db); }
      return { ok: true };
    },

    async markNotificationsRead() {
      if (mode === 'remote') return apiFetch('/api/notifications/read', { method: 'POST' });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!viewer) return { ok: true };
      db.notifications.forEach((n) => { if (n.recipient_id === viewer.id) n.is_read = true; });
      saveLocalDb(db);
      return { ok: true };
    },

    async getAnnouncements() {
      if (mode === 'remote') return apiFetch('/api/announcements');
      return loadLocalDb().announcements.filter((a) => a.is_active !== false).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    },

    async createReport(payload) {
      if (mode === 'remote') return apiFetch('/api/reports', { method: 'POST', body: JSON.stringify(payload) });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!viewer) throw new Error('يرجى تسجيل الدخول للإبلاغ');
      const rpt = { id: uid('rpt'), reporter_id: viewer.id, target_type: payload.target_type || 'artwork', target_id: payload.target_id, reason: payload.reason || 'محتوى غير مناسب', details: payload.details || '', status: 'pending', created_at: new Date().toISOString() };
      db.reports.unshift(rpt);
      saveLocalDb(db);
      return rpt;
    },

    // ---------- ADMIN ----------
    async getAdminOverview() {
      if (mode === 'remote') return apiFetch('/api/admin/overview');
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!isAdmin(viewer)) throw new Error('غير مصرح');
      return {
        stats: {
          users_count: db.profiles.length,
          artists_count: db.profiles.filter((p) => ['artist', 'admin', 'super_admin'].includes(p.role)).length,
          artworks_count: db.artworks.length,
          comments_count: db.comments.length,
          likes_count: db.likes.length,
          pending_reports: db.reports.filter((r) => r.status === 'pending').length,
          total_views: db.artworks.reduce((s, a) => s + (a.views_count || 0), 0),
          total_downloads: db.artworks.reduce((s, a) => s + (a.downloads_count || 0), 0),
        },
        users: db.profiles.map((p) => enrichProfileLocal(db, p, viewer.id)),
        artworks: db.artworks.map((a) => enrichArtLocal(db, a, viewer.id)),
        comments: db.comments.map((c) => enrichCommentLocal(db, c, viewer.id)),
        reports: db.reports.map((r) => ({ ...r, reporter: sanitizeProfile(db.profiles.find((p) => p.id === r.reporter_id)) })),
        categories: db.categories,
        announcements: db.announcements,
      };
    },

    async adminUpdateUser(id, payload) {
      if (mode === 'remote') return apiFetch(`/api/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!isAdmin(viewer)) throw new Error('غير مصرح');
      const u = db.profiles.find((x) => x.id === id);
      if (!u) throw new Error('غير موجود');
      if (u.email.toLowerCase() === window.ALRASEEM_SEED.superAdminEmail && payload.is_suspended) throw new Error('لا يمكن إيقاف المشرف العام');
      if (payload.role && u.email.toLowerCase() !== window.ALRASEEM_SEED.superAdminEmail) u.role = payload.role;
      if (payload.is_suspended !== undefined) u.is_suspended = Boolean(payload.is_suspended);
      if (payload.is_featured !== undefined) u.is_featured = Boolean(payload.is_featured);
      if (payload.is_verified !== undefined) u.is_verified = Boolean(payload.is_verified);
      saveLocalDb(db);
      return enrichProfileLocal(db, u, viewer.id);
    },

    async adminUpdateArtwork(id, payload) {
      if (mode === 'remote') return apiFetch(`/api/admin/artworks/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!isAdmin(viewer)) throw new Error('غير مصرح');
      const a = db.artworks.find((x) => x.id === id);
      if (!a) throw new Error('غير موجود');
      if (payload.is_featured !== undefined) a.is_featured = Boolean(payload.is_featured);
      if (payload.is_artwork_of_week) {
        db.artworks.forEach((x) => { x.is_artwork_of_week = false; });
        a.is_artwork_of_week = true;
        a.is_featured = true;
      }
      saveLocalDb(db);
      return enrichArtLocal(db, a, viewer.id);
    },

    async adminUpdateReport(id, status) {
      if (mode === 'remote') return apiFetch(`/api/admin/reports/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!isAdmin(viewer)) throw new Error('غير مصرح');
      const r = db.reports.find((x) => x.id === id);
      if (r) { r.status = status; r.reviewed_at = new Date().toISOString(); saveLocalDb(db); }
      return r;
    },

    async adminAddCategory(payload) {
      if (mode === 'remote') return apiFetch('/api/admin/categories', { method: 'POST', body: JSON.stringify(payload) });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!isAdmin(viewer)) throw new Error('غير مصرح');
      const cat = { id: uid('cat'), name_ar: payload.name_ar, name_en: payload.name_en || payload.name_ar, sort_order: db.categories.length + 1, is_active: true };
      db.categories.push(cat);
      saveLocalDb(db);
      return cat;
    },

    async adminAddAnnouncement(payload) {
      if (mode === 'remote') return apiFetch('/api/admin/announcements', { method: 'POST', body: JSON.stringify(payload) });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!isAdmin(viewer)) throw new Error('غير مصرح');
      const ann = {
        id: uid('ann'), author_id: viewer.id, title_ar: payload.title_ar, title_en: payload.title_en || payload.title_ar,
        body_ar: payload.body_ar, body_en: payload.body_en || payload.body_ar, kind: payload.kind || 'announcement',
        deadline: payload.deadline || '', is_pinned: Boolean(payload.is_pinned), is_active: true, created_at: new Date().toISOString(),
      };
      db.announcements.unshift(ann);
      db.profiles.forEach((p) => pushNotifLocal(db, { recipient_id: p.id, actor_id: viewer.id, type: 'announcement', title: ann.title_ar, message: ann.body_ar.slice(0, 120), target_id: ann.id }));
      saveLocalDb(db);
      return ann;
    },

    async adminDeleteAnnouncement(id) {
      if (mode === 'remote') return apiFetch(`/api/admin/announcements/${id}`, { method: 'DELETE' });
      const db = loadLocalDb();
      const viewer = localViewer(db);
      if (!isAdmin(viewer)) throw new Error('غير مصرح');
      db.announcements = db.announcements.filter((a) => a.id !== id);
      saveLocalDb(db);
      return { ok: true };
    },

    exportBackup() {
      const db = loadLocalDb();
      return JSON.stringify(db, null, 2);
    }
  };

  // Wrap API methods so mode === 'supabase' delegates cleanly to SupabaseAdapter
  const supabaseMethods = [
    'refreshMe', 'register', 'login', 'recover', 'logout',
    'getCategories', 'getArtworks', 'getArtworkDetail', 'createArtwork', 'updateArtwork', 'deleteArtwork',
    'toggleLike', 'toggleFavorite', 'recordDownload', 'addComment', 'deleteComment',
    'getProfiles', 'getProfile', 'updateProfile', 'toggleFollow',
    'getNotifications', 'markNotificationsRead', 'getAnnouncements', 'createReport',
    'getAdminOverview', 'adminUpdateUser', 'adminUpdateArtwork', 'adminUpdateReport',
    'adminAddCategory', 'adminAddAnnouncement', 'adminDeleteAnnouncement',
  ];

  supabaseMethods.forEach((name) => {
    const orig = service[name];
    service[name] = async function (...args) {
      if (mode === 'supabase' && sb() && sb().isConfigured() && typeof sb()[name] === 'function') {
        const res = await sb()[name](...args);
        if (name === 'refreshMe' || name === 'login' || name === 'register' || name === 'updateProfile') {
          setCachedUser(res || null);
        }
        if (name === 'logout') {
          setCachedUser(null);
          setToken('');
        }
        return res;
      }
      return orig.apply(service, args);
    };
  });

  return service;
})();
