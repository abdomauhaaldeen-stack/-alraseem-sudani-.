/**
 * ALRASEEM SUDANI | الرسيم السوداني
 * Zero-Dependency Native Supabase Cloud Adapter (Auth + PostgREST + Storage)
 * Works seamlessly in Browser, PWA, and offline-capable Android WebView APK.
 */
window.SupabaseAdapter = (function () {
  const SESS_KEY = 'alraseem_sb_session';
  const CFG_KEY = 'alraseem_sb_config';

  function getConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(CFG_KEY) || 'null');
      if (saved && saved.url && saved.anonKey) {
        return { url: saved.url.replace(/\/+$/, ''), anonKey: saved.anonKey.trim() };
      }
    } catch {}
    const base = window.SUPABASE_CONFIG || {};
    return {
      url: String(base.url || '').replace(/\/+$/, ''),
      anonKey: String(base.anonKey || '').trim(),
    };
  }

  function isConfigured() {
    const c = getConfig();
    return Boolean(c.url && c.url.startsWith('https://') && c.anonKey.length > 20);
  }

  function setConfig(url, anonKey) {
    const cleanUrl = String(url || '').trim().replace(/\/+$/, '');
    const cleanKey = String(anonKey || '').trim();
    if (cleanUrl && cleanKey) {
      localStorage.setItem(CFG_KEY, JSON.stringify({ url: cleanUrl, anonKey: cleanKey }));
    } else {
      localStorage.removeItem(CFG_KEY);
      localStorage.removeItem(SESS_KEY);
    }
  }

  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESS_KEY) || 'null'); } catch { return null; }
  }

  function saveSession(s) {
    if (s && s.access_token) localStorage.setItem(SESS_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESS_KEY);
  }

  async function req(path, opts = {}, useAuth = true) {
    const cfg = getConfig();
    const headers = Object.assign({
      apikey: cfg.anonKey,
    }, opts.headers || {});
    if (!headers['Content-Type'] && !(opts.body instanceof Blob)) {
      headers['Content-Type'] = 'application/json';
    }
    const sess = getSession();
    if (useAuth && sess && sess.access_token) {
      headers.Authorization = `Bearer ${sess.access_token}`;
    } else if (!headers.Authorization) {
      headers.Authorization = `Bearer ${cfg.anonKey}`;
    }

    const res = await fetch(cfg.url + path, Object.assign({}, opts, { headers }));
    if (res.status === 204) return null;
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (!res.ok) {
      const msg = (data && (data.msg || data.message || data.error_description || data.error)) || `HTTP ${res.status}`;
      throw new Error(msg);
    }
    return data;
  }

  async function ensureFreshSession() {
    const sess = getSession();
    if (!sess) return null;
    const expiresAt = sess.expires_at ? sess.expires_at * 1000 : 0;
    if (expiresAt && Date.now() < expiresAt - 60000) return sess;
    if (!sess.refresh_token) return sess;
    try {
      const next = await req('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: sess.refresh_token }),
      }, false);
      if (next && next.access_token) {
        saveSession(next);
        return next;
      }
    } catch {
      saveSession(null);
      return null;
    }
    return sess;
  }

  function dataUrlToBlob(dataUrl) {
    const [meta, b64] = dataUrl.split(',');
    const mimeMatch = meta.match(/data:([^;]+)/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return { blob: new Blob([arr], { type: mime }), mime };
  }

  async function uploadDataUrl(bucket, dataUrl, prefix = 'file') {
    if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl || '';
    const sess = await ensureFreshSession();
    if (!sess) throw new Error('يرجى تسجيل الدخول أولاً لرفع الملفات');
    const cfg = getConfig();
    const { blob, mime } = dataUrlToBlob(dataUrl);
    const extMap = {
      'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
      'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/wav': 'wav',
    };
    const ext = extMap[mime] || (mime.startsWith('audio/') ? 'webm' : 'jpg');
    const uid = sess.user?.id || 'user';
    const path = `${uid}/${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.${ext}`;
    await req(`/storage/v1/object/${bucket}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': mime, 'x-upsert': 'true' },
      body: blob,
    });
    return `${cfg.url}/storage/v1/object/public/${bucket}/${path}`;
  }

  async function getViewerProfile() {
    const sess = await ensureFreshSession();
    if (!sess || !sess.user?.id) return null;
    const rows = await req(`/rest/v1/profiles?id=eq.${sess.user.id}&select=*`);
    const p = rows && rows[0];
    if (!p || p.is_suspended) return null;
    return p;
  }

  function isAdminRole(p) {
    return Boolean(p && (p.role === 'super_admin' || p.role === 'admin') && !p.is_suspended);
  }

  async function fetchMetaCounts() {
    const [likes, comments, follows, favorites] = await Promise.all([
      req('/rest/v1/likes?select=artwork_id,user_id'),
      req('/rest/v1/comments?select=id,artwork_id'),
      req('/rest/v1/followers?select=follower_id,following_id'),
      getSession() ? req('/rest/v1/favorites?select=artwork_id,user_id').catch(() => []) : Promise.resolve([]),
    ]);
    return { likes: likes || [], comments: comments || [], follows: follows || [], favorites: favorites || [] };
  }

  async function pushNotif({ recipient_id, actor_id, type, title, message, target_id = '' }) {
    if (!recipient_id || recipient_id === actor_id) return;
    try {
      await req('/rest/v1/notifications', {
        method: 'POST',
        body: JSON.stringify({ recipient_id, actor_id, type, title, message, target_id }),
      });
    } catch {}
  }

  function enrichArt(a, profilesMap, catsMap, meta, viewerId) {
    const likesFor = meta.likes.filter((l) => l.artwork_id === a.id);
    const cmtsFor = meta.comments.filter((c) => c.artwork_id === a.id);
    return {
      ...a,
      likes_count: likesFor.length,
      comments_count: cmtsFor.length,
      is_liked: Boolean(viewerId && likesFor.some((l) => l.user_id === viewerId)),
      is_favorited: Boolean(viewerId && meta.favorites.some((f) => f.artwork_id === a.id && f.user_id === viewerId)),
      artist: profilesMap.get(a.artist_id) || null,
      category: catsMap.get(a.category_id) || null,
    };
  }

  function enrichProf(p, artworks, meta, viewerId) {
    const followersCount = meta.follows.filter((f) => f.following_id === p.id).length;
    const followingCount = meta.follows.filter((f) => f.follower_id === p.id).length;
    const myArts = artworks.filter((a) => a.artist_id === p.id && a.visibility === 'public');
    const totalLikes = myArts.reduce((s, a) => s + meta.likes.filter((l) => l.artwork_id === a.id).length, 0);
    return {
      ...p,
      followers_count: followersCount,
      following_count: followingCount,
      artworks_count: myArts.length,
      total_likes: totalLikes,
      is_following: Boolean(viewerId && meta.follows.some((f) => f.follower_id === viewerId && f.following_id === p.id)),
    };
  }

  return {
    getConfig,
    isConfigured,
    setConfig,

    async testConnection() {
      const rows = await req('/rest/v1/categories?select=id&limit=1', {}, false);
      return Array.isArray(rows);
    },

    async refreshMe() {
      const p = await getViewerProfile();
      if (!p) return null;
      const [arts, meta] = await Promise.all([
        req(`/rest/v1/artworks?artist_id=eq.${p.id}&select=id,artist_id,visibility`),
        fetchMetaCounts(),
      ]);
      return enrichProf(p, arts || [], meta, p.id);
    },

    async register(payload) {
      const res = await req('/auth/v1/signup', {
        method: 'POST',
        body: JSON.stringify({
          email: String(payload.email || '').trim().toLowerCase(),
          password: String(payload.password || ''),
          data: {
            full_name: payload.full_name,
            username: payload.username,
            city: payload.city || '',
            specialization: payload.specialization || 'فنان تشكيلي',
          },
        }),
      }, false);
      if (res.access_token) {
        saveSession(res);
        // brief pause for trigger row creation
        await new Promise((r) => setTimeout(r, 350));
        return this.refreshMe();
      }
      throw new Error('تم إنشاء الحساب! تحقق من بريدك الإلكتروني لتفعيل الحساب ثم سجّل الدخول.');
    },

    async login(email, password) {
      const res = await req('/auth/v1/token?grant_type=password', {
        method: 'POST',
        body: JSON.stringify({ email: String(email || '').trim().toLowerCase(), password: String(password || '') }),
      }, false);
      saveSession(res);
      const me = await this.refreshMe();
      if (!me) {
        saveSession(null);
        throw new Error('الحساب غير مفعّل أو موقوف من قبل الإدارة');
      }
      return me;
    },

    async recover(email) {
      await req('/auth/v1/recover', { method: 'POST', body: JSON.stringify({ email: String(email || '').trim().toLowerCase() }) }, false);
      return { ok: true, message: 'تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني' };
    },

    async logout() {
      try { await req('/auth/v1/logout', { method: 'POST' }); } catch {}
      saveSession(null);
    },

    async getCategories() {
      const rows = await req('/rest/v1/categories?is_active=eq.true&order=sort_order.asc');
      return rows || [];
    },

    async getArtworks(params = {}) {
      const viewer = await getViewerProfile();
      const [arts, profs, cats, meta] = await Promise.all([
        req('/rest/v1/artworks?select=*&order=created_at.desc'),
        req('/rest/v1/profiles?select=*'),
        req('/rest/v1/categories?select=*'),
        fetchMetaCounts(),
      ]);
      const pMap = new Map((profs || []).map((p) => [p.id, p]));
      const cMap = new Map((cats || []).map((c) => [c.id, c]));
      let list = (arts || []).map((a) => enrichArt(a, pMap, cMap, meta, viewer?.id));
      if (params.category && params.category !== 'all') list = list.filter((a) => a.category_id === params.category);
      if (params.artist_id) list = list.filter((a) => a.artist_id === params.artist_id);
      if (params.favorites) list = list.filter((a) => a.is_favorited);
      if (params.search) {
        const s = String(params.search).toLowerCase();
        list = list.filter((a) => [a.title, a.title_en, a.description, a.technique, a.materials, ...(a.hashtags || []), a.artist?.full_name || '', a.artist?.username || ''].join(' ').toLowerCase().includes(s));
      }
      if (params.sort === 'popular') list.sort((a, b) => (b.likes_count * 3 + b.views_count) - (a.likes_count * 3 + a.views_count));
      return list;
    },

    async getArtworkDetail(id) {
      const viewer = await getViewerProfile();
      req('/rest/v1/rpc/increment_artwork_views', { method: 'POST', body: JSON.stringify({ target_id: id }) }).catch(() => {});
      const [artRows, profs, cats, meta, cmts] = await Promise.all([
        req(`/rest/v1/artworks?id=eq.${id}&select=*`),
        req('/rest/v1/profiles?select=*'),
        req('/rest/v1/categories?select=*'),
        fetchMetaCounts(),
        req(`/rest/v1/comments?artwork_id=eq.${id}&select=*&order=created_at.asc`),
      ]);
      if (!artRows || !artRows[0]) throw new Error('العمل غير موجود');
      const pMap = new Map((profs || []).map((p) => [p.id, p]));
      const cMap = new Map((cats || []).map((c) => [c.id, c]));
      return {
        ...enrichArt(artRows[0], pMap, cMap, meta, viewer?.id),
        comments: (cmts || []).map((c) => ({ ...c, user: pMap.get(c.user_id) || null })),
      };
    },

    async createArtwork(payload) {
      const viewer = await getViewerProfile();
      if (!viewer) throw new Error('يرجى تسجيل الدخول لنشر عمل فني');
      const imageUrl = await uploadDataUrl('artworks', payload.image_data || payload.image_url, 'art');
      const hashtags = String(payload.hashtags || '').split(/[,،\s]+/).map((h) => h.replace(/^#/, '').trim()).filter(Boolean);
      const rows = await req('/rest/v1/artworks', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          artist_id: viewer.id,
          title: String(payload.title || '').trim(),
          title_en: String(payload.title_en || payload.title || '').trim(),
          description: String(payload.description || '').trim(),
          category_id: payload.category_id || 'traditional',
          image_url: imageUrl,
          technique: String(payload.technique || '').trim(),
          materials: String(payload.materials || '').trim(),
          creation_date: payload.creation_date || new Date().toISOString().slice(0, 10),
          hashtags,
          visibility: payload.visibility === 'private' ? 'private' : 'public',
          allow_download: payload.allow_download !== false,
        }),
      });
      return rows && rows[0];
    },

    async updateArtwork(id, payload) {
      const hashtags = payload.hashtags !== undefined
        ? String(payload.hashtags).split(/[,،\s]+/).map((h) => h.replace(/^#/, '').trim()).filter(Boolean)
        : undefined;
      const body = {};
      if (payload.title !== undefined) body.title = payload.title;
      if (payload.description !== undefined) body.description = payload.description;
      if (payload.category_id !== undefined) body.category_id = payload.category_id;
      if (payload.technique !== undefined) body.technique = payload.technique;
      if (payload.materials !== undefined) body.materials = payload.materials;
      if (payload.visibility !== undefined) body.visibility = payload.visibility;
      if (payload.allow_download !== undefined) body.allow_download = Boolean(payload.allow_download);
      if (hashtags !== undefined) body.hashtags = hashtags;
      const rows = await req(`/rest/v1/artworks?id=eq.${id}`, {
        method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(body),
      });
      return rows && rows[0];
    },

    async deleteArtwork(id) {
      await req(`/rest/v1/artworks?id=eq.${id}`, { method: 'DELETE' });
      return { ok: true };
    },

    async toggleLike(artworkId) {
      const viewer = await getViewerProfile();
      if (!viewer) throw new Error('يرجى تسجيل الدخول للإعجاب');
      const existing = await req(`/rest/v1/likes?artwork_id=eq.${artworkId}&user_id=eq.${viewer.id}&select=id`);
      if (existing && existing[0]) {
        await req(`/rest/v1/likes?id=eq.${existing[0].id}`, { method: 'DELETE' });
        return { liked: false };
      }
      await req('/rest/v1/likes', { method: 'POST', body: JSON.stringify({ artwork_id: artworkId, user_id: viewer.id }) });
      const arts = await req(`/rest/v1/artworks?id=eq.${artworkId}&select=artist_id,title`);
      if (arts && arts[0]) {
        await pushNotif({ recipient_id: arts[0].artist_id, actor_id: viewer.id, type: 'like', title: 'إعجاب جديد بعملك', message: `أعجب ${viewer.full_name} بعملك "${arts[0].title}"`, target_id: artworkId });
      }
      return { liked: true };
    },

    async toggleFavorite(artworkId) {
      const viewer = await getViewerProfile();
      if (!viewer) throw new Error('يرجى تسجيل الدخول للحفظ في المفضلة');
      const existing = await req(`/rest/v1/favorites?artwork_id=eq.${artworkId}&user_id=eq.${viewer.id}&select=id`);
      if (existing && existing[0]) {
        await req(`/rest/v1/favorites?id=eq.${existing[0].id}`, { method: 'DELETE' });
        return { favorited: false };
      }
      await req('/rest/v1/favorites', { method: 'POST', body: JSON.stringify({ artwork_id: artworkId, user_id: viewer.id }) });
      return { favorited: true };
    },

    async recordDownload(id) {
      const count = await req('/rest/v1/rpc/increment_artwork_downloads', { method: 'POST', body: JSON.stringify({ target_id: id }) });
      return { ok: true, downloads_count: count };
    },

    async addComment(artworkId, payload) {
      const viewer = await getViewerProfile();
      if (!viewer) throw new Error('يرجى تسجيل الدخول لإضافة تعليق');
      const audio_url = payload.audio_data ? await uploadDataUrl('voice-comments', payload.audio_data, 'voice') : '';
      const rows = await req('/rest/v1/comments', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          artwork_id: artworkId,
          user_id: viewer.id,
          parent_id: payload.parent_id || null,
          content: String(payload.content || '').trim(),
          audio_url,
          audio_duration_sec: Number(payload.audio_duration_sec || 0),
        }),
      });
      const arts = await req(`/rest/v1/artworks?id=eq.${artworkId}&select=artist_id,title`);
      if (arts && arts[0]) {
        await pushNotif({
          recipient_id: arts[0].artist_id,
          actor_id: viewer.id,
          type: payload.parent_id ? 'reply' : 'comment',
          title: audio_url ? 'تعليق صوتي جديد' : 'تعليق جديد',
          message: `${viewer.full_name} علّق على "${arts[0].title}"`,
          target_id: artworkId,
        });
      }
      return rows && rows[0];
    },

    async deleteComment(id) {
      await req(`/rest/v1/comments?id=eq.${id}`, { method: 'DELETE' });
      return { ok: true };
    },

    async getProfiles(search = '') {
      const viewer = await getViewerProfile();
      const [profs, arts, meta] = await Promise.all([
        req('/rest/v1/profiles?is_suspended=eq.false&select=*'),
        req('/rest/v1/artworks?select=id,artist_id,visibility'),
        fetchMetaCounts(),
      ]);
      let list = (profs || []).map((p) => enrichProf(p, arts || [], meta, viewer?.id));
      if (search) {
        const s = search.toLowerCase();
        list = list.filter((p) => `${p.full_name} ${p.username} ${p.specialization} ${p.city}`.toLowerCase().includes(s));
      }
      return list;
    },

    async getProfile(id) {
      const viewer = await getViewerProfile();
      const [rows, arts, meta] = await Promise.all([
        req(`/rest/v1/profiles?id=eq.${id}&select=*`),
        req(`/rest/v1/artworks?artist_id=eq.${id}&select=id,artist_id,visibility`),
        fetchMetaCounts(),
      ]);
      if (!rows || !rows[0]) throw new Error('المستخدم غير موجود');
      return enrichProf(rows[0], arts || [], meta, viewer?.id);
    },

    async updateProfile(id, payload) {
      const body = {};
      if (payload.full_name !== undefined) body.full_name = payload.full_name;
      if (payload.bio !== undefined) body.bio = payload.bio;
      if (payload.city !== undefined) body.city = payload.city;
      if (payload.country !== undefined) body.country = payload.country;
      if (payload.specialization !== undefined) body.specialization = payload.specialization;
      if (payload.social_links) body.social_links = payload.social_links;
      if (payload.avatar_data) body.avatar_url = await uploadDataUrl('avatars', payload.avatar_data, 'avatar');
      if (payload.cover_data) body.cover_url = await uploadDataUrl('avatars', payload.cover_data, 'cover');
      await req(`/rest/v1/profiles?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      return this.refreshMe();
    },

    async toggleFollow(targetId) {
      const viewer = await getViewerProfile();
      if (!viewer) throw new Error('يرجى تسجيل الدخول للمتابعة');
      const existing = await req(`/rest/v1/followers?follower_id=eq.${viewer.id}&following_id=eq.${targetId}&select=id`);
      if (existing && existing[0]) {
        await req(`/rest/v1/followers?id=eq.${existing[0].id}`, { method: 'DELETE' });
        return { following: false };
      }
      await req('/rest/v1/followers', { method: 'POST', body: JSON.stringify({ follower_id: viewer.id, following_id: targetId }) });
      await pushNotif({ recipient_id: targetId, actor_id: viewer.id, type: 'follow', title: 'متابع جديد', message: `بدأ ${viewer.full_name} بمتابعة معرضك`, target_id: viewer.id });
      return { following: true };
    },

    async getNotifications() {
      const viewer = await getViewerProfile();
      if (!viewer) return [];
      return (await req(`/rest/v1/notifications?recipient_id=eq.${viewer.id}&select=*&order=created_at.desc`)) || [];
    },

    async markNotificationsRead() {
      const viewer = await getViewerProfile();
      if (!viewer) return { ok: true };
      await req(`/rest/v1/notifications?recipient_id=eq.${viewer.id}&is_read=eq.false`, { method: 'PATCH', body: JSON.stringify({ is_read: true }) });
      return { ok: true };
    },

    async getAnnouncements() {
      return (await req('/rest/v1/announcements?is_active=eq.true&select=*&order=created_at.desc')) || [];
    },

    async createReport(payload) {
      const viewer = await getViewerProfile();
      if (!viewer) throw new Error('يرجى تسجيل الدخول للإبلاغ');
      return req('/rest/v1/reports', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          reporter_id: viewer.id,
          target_type: payload.target_type || 'artwork',
          target_id: payload.target_id,
          reason: payload.reason || 'محتوى غير مناسب',
          details: payload.details || '',
        }),
      });
    },

    // ---------- ADMIN ----------
    async getAdminOverview() {
      const viewer = await getViewerProfile();
      if (!isAdminRole(viewer)) throw new Error('غير مصرح');
      const [users, arts, cats, cmts, rpts, anns, meta] = await Promise.all([
        req('/rest/v1/profiles?select=*&order=created_at.desc'),
        req('/rest/v1/artworks?select=*&order=created_at.desc'),
        req('/rest/v1/categories?select=*&order=sort_order.asc'),
        req('/rest/v1/comments?select=*&order=created_at.desc'),
        req('/rest/v1/reports?select=*&order=created_at.desc'),
        req('/rest/v1/announcements?select=*&order=created_at.desc'),
        fetchMetaCounts(),
      ]);
      const pMap = new Map((users || []).map((u) => [u.id, u]));
      const cMap = new Map((cats || []).map((c) => [c.id, c]));
      return {
        stats: {
          users_count: (users || []).length,
          artists_count: (users || []).filter((u) => ['artist', 'admin', 'super_admin'].includes(u.role)).length,
          artworks_count: (arts || []).length,
          comments_count: (cmts || []).length,
          likes_count: meta.likes.length,
          pending_reports: (rpts || []).filter((r) => r.status === 'pending').length,
          total_views: (arts || []).reduce((s, a) => s + (a.views_count || 0), 0),
          total_downloads: (arts || []).reduce((s, a) => s + (a.downloads_count || 0), 0),
        },
        users: (users || []).map((u) => enrichProf(u, arts || [], meta, viewer.id)),
        artworks: (arts || []).map((a) => enrichArt(a, pMap, cMap, meta, viewer.id)),
        comments: (cmts || []).map((c) => ({ ...c, user: pMap.get(c.user_id) || null })),
        reports: (rpts || []).map((r) => ({ ...r, reporter: pMap.get(r.reporter_id) || null })),
        categories: cats || [],
        announcements: anns || [],
      };
    },

    async adminUpdateUser(id, payload) {
      return req(`/rest/v1/profiles?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    },

    async adminUpdateArtwork(id, payload) {
      if (payload.is_artwork_of_week) {
        return req('/rest/v1/rpc/set_artwork_of_week', { method: 'POST', body: JSON.stringify({ target_id: id }) });
      }
      return req(`/rest/v1/artworks?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    },

    async adminUpdateReport(id, status) {
      const viewer = await getViewerProfile();
      return req(`/rest/v1/reports?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status, reviewed_by: viewer?.id, reviewed_at: new Date().toISOString() }) });
    },

    async adminAddCategory(payload) {
      const id = String(payload.name_en || payload.name_ar).toLowerCase().replace(/[^a-z0-9]+/g, '_') || ('cat_' + Date.now());
      return req('/rest/v1/categories', { method: 'POST', body: JSON.stringify({ id, name_ar: payload.name_ar, name_en: payload.name_en || payload.name_ar, is_active: true }) });
    },

    async adminAddAnnouncement(payload) {
      const viewer = await getViewerProfile();
      return req('/rest/v1/announcements', {
        method: 'POST',
        body: JSON.stringify({
          author_id: viewer?.id,
          title_ar: payload.title_ar,
          title_en: payload.title_en || payload.title_ar,
          body_ar: payload.body_ar,
          body_en: payload.body_en || payload.body_ar,
          kind: payload.kind || 'announcement',
          is_active: true,
        }),
      });
    },

    async adminDeleteAnnouncement(id) {
      return req(`/rest/v1/announcements?id=eq.${id}`, { method: 'DELETE' });
    },
  };
})();
