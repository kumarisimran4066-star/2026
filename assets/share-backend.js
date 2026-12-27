/**
 * re:2026 — Supabase Cloud Backend & Storage Client (Zero Build / GitHub Pages Ready)
 *
 * Uses Supabase PostgREST + Storage REST APIs directly with fetch().
 * Reads configuration from `assets/supabase-config.js` (`window.RE2026_SUPABASE`).
 *
 * Security:
 *  - Uses ONLY the publishable / anon key in the browser (never service_role!).
 *  - Direct table SELECT only returns `visibility = 'public'` rows via RLS.
 *  - Writes/visibility toggles/deletes go through SHA-256 owner-token-verified RPCs.
 *  - Uploaded photos, videos, voice notes & audio files are uploaded as real Blobs
 *    to Supabase Storage (`recap-media` bucket) — temporary `blob:` URLs are NEVER saved.
 */
(function () {
  const rawCfg = window.RE2026_SUPABASE || {};
  const config = {
    url: String(rawCfg.url || '').trim().replace(/\/+$/, ''),
    anonKey: String(rawCfg.anonKey || rawCfg.publishableKey || '').trim(),
    storageBucket: String(rawCfg.storageBucket || 'recap-media').trim(),
    publicBaseUrl: String(rawCfg.publicBaseUrl || '').trim(),
  };

  function isLocalFile() {
    return window.location.protocol === 'file:';
  }

  function isHttpsDeployed() {
    return window.location.protocol === 'https:';
  }

  function looksLikeServiceRoleKey(key) {
    if (!key) return false;
    if (/^sb_secret_/i.test(key)) return true;
    // Detect JWT payload role = "service_role"
    const parts = key.split('.');
    if (parts.length === 3) {
      try {
        const padded = parts[1].replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((parts[1].length + 3) % 4);
        const payload = JSON.parse(atob(padded));
        if (payload && payload.role === 'service_role') return true;
      } catch (_) {}
    }
    return false;
  }

  function isPlaceholder(val) {
    return !val || /YOUR_PROJECT|your-project-ref|YOUR_ANON|paste-here/i.test(val);
  }

  function isBackendConfigured() {
    if (isPlaceholder(config.url) || isPlaceholder(config.anonKey)) return false;
    if (!/^https:\/\//i.test(config.url)) return false;
    if (looksLikeServiceRoleKey(config.anonKey)) return false;
    return true;
  }

  function getShareStatus() {
    if (isLocalFile()) {
      return {
        code: 'local-file',
        canShareLink: false,
        message: 'Publish your website to generate a shareable link.',
        detail: 'Local file paths (file:///) cannot be opened on other devices. Deploy to GitHub Pages (HTTPS) and configure assets/supabase-config.js to publish real shareable links.',
      };
    }
    if (!isHttpsDeployed()) {
      return {
        code: 'needs-https',
        canShareLink: false,
        message: 'Publish your website to generate a shareable link.',
        detail: 'Cross-device sharing requires an HTTPS domain (such as GitHub Pages) and a configured Supabase project.',
      };
    }
    if (looksLikeServiceRoleKey(config.anonKey)) {
      return {
        code: 'unsafe-key',
        canShareLink: false,
        message: 'Security error: service_role/secret key detected.',
        detail: 'Never use a service_role or secret key in frontend JavaScript. Replace it with your Supabase publishable/anon key in assets/supabase-config.js.',
      };
    }
    if (!isBackendConfigured()) {
      return {
        code: 'needs-backend',
        canShareLink: false,
        message: 'Connect Supabase to generate a shareable link.',
        detail: 'Open assets/supabase-config.js and paste your Supabase Project URL and Publishable/anon key, then run supabase/schema.sql in your Supabase SQL Editor.',
      };
    }
    return {
      code: 'ready',
      canShareLink: true,
      message: 'Cloud sharing ready.',
      detail: '',
    };
  }

  function getDeployedBaseUrl() {
    if (config.publicBaseUrl && /^https:\/\//i.test(config.publicBaseUrl)) {
      return config.publicBaseUrl.split('#')[0].split('?')[0];
    }
    return window.location.origin + window.location.pathname;
  }

  function toAbsoluteAssetUrl(src) {
    if (!src) return '';
    if (/^https?:\/\//i.test(src)) return src;
    if (src.startsWith('blob:') || src.startsWith('data:')) return '';
    try {
      return new URL(src, getDeployedBaseUrl()).href;
    } catch (_) {
      return src;
    }
  }

  function generateStoryId() {
    const c = window.crypto;
    if (c && c.randomUUID) {
      return 're26-' + c.randomUUID().replace(/-/g, '').slice(0, 10);
    }
    return 're26-' + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 7);
  }

  function generateOwnerToken() {
    const c = window.crypto;
    if (c && c.getRandomValues) {
      const bytes = new Uint8Array(24);
      c.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    }
    return (
      Math.random().toString(36).slice(2) +
      Math.random().toString(36).slice(2) +
      Date.now().toString(36)
    ).slice(0, 48);
  }

  function supabaseHeaders(extra) {
    const h = { apikey: config.anonKey };
    // Send Authorization Bearer only for legacy JWT anon keys;
    // modern sb_publishable_... keys authenticate directly via apikey.
    if (config.anonKey.split('.').length === 3) {
      h.Authorization = `Bearer ${config.anonKey}`;
    }
    return Object.assign(h, extra || {});
  }

  function inferExtension(blob, fallbackType) {
    const mime = (blob && blob.type) || fallbackType || '';
    const map = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
      'image/heic': 'heic',
      'image/heif': 'heif',
      'video/mp4': 'mp4',
      'video/webm': 'webm',
      'video/quicktime': 'mov',
      'audio/mpeg': 'mp3',
      'audio/mp3': 'mp3',
      'audio/wav': 'wav',
      'audio/ogg': 'ogg',
      'audio/webm': 'webm',
      'audio/mp4': 'm4a',
      'audio/x-m4a': 'm4a',
      'audio/aac': 'aac',
    };
    const base = mime.split(';')[0].trim().toLowerCase();
    return map[base] || 'bin';
  }

  function encodeStoragePath(path) {
    return path.split('/').map(encodeURIComponent).join('/');
  }

  /**
   * Uploads a single real Blob to Supabase Storage and returns its permanent public HTTPS URL.
   */
  async function uploadMediaBlob(blob, recapId, mediaId, fallbackMime) {
    const ext = inferExtension(blob, fallbackMime);
    const safeId = String(mediaId || 'file').replace(/[^a-zA-Z0-9_-]/g, '');
    const storagePath = `${recapId}/${safeId}.${ext}`;
    const contentType = ((blob && blob.type) || fallbackMime || 'application/octet-stream').split(';')[0].trim();

    const uploadUrl = `${config.url}/storage/v1/object/${encodeURIComponent(config.storageBucket)}/${encodeStoragePath(storagePath)}`;
    const res = await fetch(uploadUrl, {
      method: 'POST',
      headers: supabaseHeaders({
        'Content-Type': contentType,
        'x-upsert': 'true',
      }),
      body: blob,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Storage upload failed (HTTP ${res.status})${errText ? ': ' + errText.slice(0, 120) : ''}`);
    }

    return `${config.url}/storage/v1/object/public/${encodeURIComponent(config.storageBucket)}/${encodeStoragePath(storagePath)}`;
  }

  /**
   * Collects every unique local Blob referenced via `mediaId`, uploads it once to Supabase Storage,
   * and returns a clean JSON snapshot with ZERO `blob:` URLs.
   */
  async function buildCloudSnapshot(state, recapId, getBlobFn, onProgress) {
    // Collect unique { mediaId, fallbackMime } references
    const queue = [];
    const seen = new Set();
    function enqueue(mediaId, fallbackMime) {
      if (!mediaId || seen.has(mediaId)) return;
      seen.add(mediaId);
      queue.push({ mediaId, fallbackMime: fallbackMime || '' });
    }

    (state.heroCollage || []).forEach((h) => enqueue(h.mediaId, 'image/jpeg'));
    (state.months || []).filter((m) => !m.skipped).forEach((m) => {
      (m.memories || []).forEach((mem) => {
        (mem.media || []).forEach((x) => enqueue(x.mediaId, x.type === 'video' ? 'video/mp4' : 'image/jpeg'));
        (mem.voiceNotes || []).forEach((v) => enqueue(v.mediaId, 'audio/webm'));
      });
    });
    (state.bestOf || []).forEach((c) => (c.entries || []).forEach((e) => enqueue(e.mediaId, 'image/jpeg')));
    (state.letters || []).forEach((l) => {
      (l.photos || []).forEach((p) => enqueue(p.mediaId, 'image/jpeg'));
      (l.voiceNotes || []).forEach((v) => enqueue(v.mediaId, 'audio/webm'));
    });
    if (state.finale && state.finale.backgroundMediaId) {
      enqueue(state.finale.backgroundMediaId, 'image/jpeg');
    }
    (state.tracks || []).forEach((t) => {
      if (!t.isAmbient && t.mediaId) enqueue(t.mediaId, 'audio/mpeg');
    });

    // Upload blobs one by one with live progress
    const uploadedMap = new Map();
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      if (onProgress) {
        onProgress(`Uploading media ${i + 1} of ${queue.length}…`);
      }
      if (typeof getBlobFn === 'function') {
        const blob = await getBlobFn(item.mediaId);
        if (blob) {
          const publicUrl = await uploadMediaBlob(blob, recapId, item.mediaId, item.fallbackMime);
          uploadedMap.set(item.mediaId, publicUrl);
        }
      }
    }

    function resolveCloudUrl(src, mediaId) {
      if (mediaId && uploadedMap.has(mediaId)) return uploadedMap.get(mediaId);
      if (src && /^https?:\/\//i.test(src)) return src;
      if (src && !src.startsWith('blob:') && !src.startsWith('data:')) {
        return toAbsoluteAssetUrl(src);
      }
      return '';
    }

    return {
      v: 3,
      id: recapId,
      ownerName: state.ownerName || 'My Story',
      isDemo: false,
      storyType: state.storyType || 'personal',
      siteText: Object.assign({}, state.siteText || {}),
      updatedAt: new Date().toISOString(),
      heroCollage: (state.heroCollage || []).slice(0, 4).map((h) => ({
        id: h.id,
        src: resolveCloudUrl(h.src, h.mediaId),
        caption: h.caption || '',
        monthTag: h.monthTag || '2026',
      })).filter((h) => h.src),
      months: (state.months || [])
        .filter((m) => !m.skipped)
        .map((m) => ({
          index: m.index,
          name: m.name,
          shortName: m.shortName,
          season: m.season,
          prompt: m.prompt,
          memories: (m.memories || []).map((mem) => ({
            id: mem.id,
            title: mem.title || '',
            description: mem.description || '',
            date: mem.date || '',
            media: (mem.media || [])
              .map((x) => ({ type: x.type || 'image', src: resolveCloudUrl(x.src, x.mediaId), caption: x.caption || '' }))
              .filter((x) => x.src),
            voiceNotes: (mem.voiceNotes || [])
              .map((v) => ({ id: v.id, name: v.name || 'Voice Note', src: resolveCloudUrl(v.src, v.mediaId), duration: v.duration || 0 }))
              .filter((v) => v.src),
          })),
          diary:
            m.diary && m.diary.visibility === 'shared'
              ? { title: m.diary.title || '', contentHtml: m.diary.contentHtml || '', visibility: 'shared' }
              : undefined,
        })),
      bestOf: (state.bestOf || [])
        .filter((c) => (c.entries || []).length > 0)
        .map((c) => ({
          id: c.id,
          label: c.label,
          subtitle: c.subtitle,
          entries: c.entries.map((e) => ({
            id: e.id,
            title: e.title || '',
            description: e.description || '',
            image: resolveCloudUrl(e.image, e.mediaId),
          })),
        })),
      lessons: (state.lessons || []).filter((l) => l.answer && l.answer.trim()),
      letters: (state.letters || []).map((l) => ({
        id: l.id,
        recipientType: l.recipientType,
        recipientName: l.recipientName,
        title: l.title || '',
        bodyHtml: l.bodyHtml || '',
        photos: (l.photos || [])
          .map((p) => ({ src: resolveCloudUrl(p.src, p.mediaId), caption: p.caption || '' }))
          .filter((p) => p.src),
        voiceNotes: (l.voiceNotes || [])
          .map((v) => ({ id: v.id, name: v.name || 'Voice Note', src: resolveCloudUrl(v.src, v.mediaId), duration: v.duration || 0 }))
          .filter((v) => v.src),
      })),
      finale: {
        backgroundImage: resolveCloudUrl(state.finale && state.finale.backgroundImage, state.finale && state.finale.backgroundMediaId) || toAbsoluteAssetUrl('images/finale-horizon.jpg'),
        closingMessage: (state.finale && state.finale.closingMessage) || '',
      },
      tracks: (state.tracks || []).map((t) => ({
        id: t.id,
        title: t.title,
        artist: t.artist,
        isAmbient: Boolean(t.isAmbient),
        duration: t.duration || 240,
        coverImage: toAbsoluteAssetUrl(t.coverImage || 'images/vinyl-mood.jpg'),
        src: t.isAmbient ? '' : resolveCloudUrl(t.src, t.mediaId),
      })).filter((t) => t.isAmbient || t.src),
      activeTrackId: state.activeTrackId || 'ambient-1',
    };
  }

  /**
   * Local-only preview snapshot (keeps local blob: URLs so Viewer Mode shows everything locally).
   */
  function buildPublicSnapshot(state, options) {
    const opts = options || {};
    const keepLocalUrls = Boolean(opts.keepLocalUrls);
    const filterSrc = (src) => {
      if (!src) return '';
      if (!keepLocalUrls && (src.startsWith('blob:') || src.startsWith('data:'))) return '';
      return src;
    };
    return {
      v: 3,
      id: (state.share && state.share.id) || generateStoryId(),
      ownerName: state.ownerName || 'My Story',
      isDemo: false,
      storyType: state.storyType || 'personal',
      siteText: Object.assign({}, state.siteText || {}),
      heroCollage: (state.heroCollage || []).slice(0, 4).map((h) => ({ id: h.id, src: filterSrc(h.src), caption: h.caption, monthTag: h.monthTag })),
      months: (state.months || []).filter((m) => !m.skipped).map((m) => ({
        index: m.index, name: m.name, shortName: m.shortName, season: m.season, prompt: m.prompt,
        memories: (m.memories || []).map((mem) => ({
          id: mem.id, title: mem.title, description: mem.description, date: mem.date || '',
          media: (mem.media || []).filter((x) => filterSrc(x.src)).map((x) => ({ type: x.type, src: filterSrc(x.src), caption: x.caption })),
          voiceNotes: (mem.voiceNotes || []).filter((x) => filterSrc(x.src)).map((x) => ({ id: x.id, name: x.name, src: filterSrc(x.src), duration: x.duration || 0 })),
        })),
        diary: m.diary && m.diary.visibility === 'shared' ? { title: m.diary.title, contentHtml: m.diary.contentHtml, visibility: 'shared' } : undefined,
      })),
      bestOf: (state.bestOf || []).filter((c) => (c.entries || []).length > 0).map((c) => ({
        id: c.id, label: c.label, subtitle: c.subtitle,
        entries: c.entries.map((e) => ({ id: e.id, title: e.title, description: e.description, image: filterSrc(e.image) })),
      })),
      lessons: (state.lessons || []).filter((l) => l.answer && l.answer.trim()),
      letters: (state.letters || []).map((l) => ({
        id: l.id, recipientType: l.recipientType, recipientName: l.recipientName, title: l.title, bodyHtml: l.bodyHtml,
        photos: (l.photos || []).filter((p) => filterSrc(p.src)).map((p) => ({ src: filterSrc(p.src), caption: p.caption })),
        voiceNotes: (l.voiceNotes || []).filter((v) => filterSrc(v.src)).map((v) => ({ id: v.id, name: v.name, src: filterSrc(v.src), duration: v.duration || 0 })),
      })),
      finale: { backgroundImage: filterSrc(state.finale && state.finale.backgroundImage), closingMessage: (state.finale && state.finale.closingMessage) || '' },
    };
  }

  /**
   * Checks whether a candidate recap ID already exists in Supabase (public rows).
   * Returns true if collision detected, false if free (or table not yet selectable).
   */
  async function idExistsInCloud(candidateId) {
    try {
      const res = await fetch(
        `${config.url}/rest/v1/recaps?id=eq.${encodeURIComponent(candidateId)}&select=id&limit=1`,
        { headers: supabaseHeaders() }
      );
      if (!res.ok) return false;
      const rows = await res.json();
      return Array.isArray(rows) && rows.length > 0;
    } catch (_) {
      return false;
    }
  }

  async function allocateUniqueStoryId() {
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateStoryId();
      const taken = await idExistsInCloud(candidate);
      if (!taken) return candidate;
    }
    return 're26-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  /**
   * Publishes or updates the recap in Supabase (uploads all media blobs first, then upserts row).
   * - Same recap (existing state.share.id + ownerToken) => updates in place, keeping the EXACT same URL.
   * - New recap (no state.share.id) => allocates a fresh unique ID with collision checking.
   */
  async function createShareLink(state, visibility, getBlobFn, onProgress) {
    if (visibility === 'private') {
      throw new Error('Switch visibility to Public to generate a shareable link.');
    }

    const status = getShareStatus();
    if (!status.canShareLink) {
      throw new Error(status.message);
    }

    const isUpdate = Boolean(state.share && state.share.id && state.share.ownerToken);
    const recapId = isUpdate ? state.share.id : await allocateUniqueStoryId();
    const ownerToken = isUpdate ? state.share.ownerToken : generateOwnerToken();

    const snapshot = await buildCloudSnapshot(state, recapId, getBlobFn, onProgress);

    if (onProgress) onProgress(isUpdate ? 'Updating your recap…' : 'Saving your recap…');

    const res = await fetch(`${config.url}/rest/v1/rpc/upsert_recap`, {
      method: 'POST',
      headers: supabaseHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        p_id: recapId,
        p_visibility: 'public',
        p_owner_token: ownerToken,
        p_title: `${state.ownerName || 'My Story'} — re:2026`,
        p_data: snapshot,
      }),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const msg = errBody.message || errBody.error || `Supabase save failed (HTTP ${res.status}).`;
      throw new Error(msg);
    }

    const url = `${getDeployedBaseUrl()}?view=${encodeURIComponent(recapId)}`;
    return { id: recapId, ownerToken, url, isUpdate };
  }

  /**
   * Updates Public <-> Private visibility on an already-published Supabase recap.
   */
  async function updateVisibility(recapId, visibility, ownerToken) {
    if (!isBackendConfigured() || !recapId || !ownerToken) return false;
    const res = await fetch(`${config.url}/rest/v1/rpc/set_recap_visibility`, {
      method: 'POST',
      headers: supabaseHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        p_id: recapId,
        p_visibility: visibility,
        p_owner_token: ownerToken,
      }),
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `Could not update visibility (HTTP ${res.status}).`);
    }
    return true;
  }

  /**
   * Deletes a published recap from Supabase (requires matching owner token).
   */
  async function deleteRecap(recapId, ownerToken) {
    if (!isBackendConfigured() || !recapId || !ownerToken) return false;
    const res = await fetch(`${config.url}/rest/v1/rpc/delete_recap`, {
      method: 'POST',
      headers: supabaseHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ p_id: recapId, p_owner_token: ownerToken }),
    });
    return res.ok;
  }

  /**
   * Loads a shared recap by `?view=<id>` from Supabase.
   * Respects RLS: private recaps are NOT returned publicly unless caller owns the matching token.
   */
  async function loadSharedFromUrl(localOwnerToken, localShareId) {
    const params = new URLSearchParams(window.location.search);
    const viewId = params.get('view');
    if (!viewId) return null;

    if (!isBackendConfigured()) {
      return {
        snapshot: null,
        error: 'Supabase is not configured yet. Please add your Project URL and Publishable key in assets/supabase-config.js.',
        id: viewId,
      };
    }

    try {
      // 1. Standard public read (enforced by RLS: visibility = 'public')
      const res = await fetch(
        `${config.url}/rest/v1/recaps?id=eq.${encodeURIComponent(viewId)}&select=id,visibility,title,data,updated_at`,
        { headers: supabaseHeaders() }
      );

      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length > 0 && rows[0].data) {
          return { snapshot: rows[0].data, id: rows[0].id, visibility: rows[0].visibility };
        }
      }

      // 2. If not publicly readable and THIS browser holds the creator's owner token for this ID
      if (localOwnerToken && localShareId === viewId) {
        const pRes = await fetch(`${config.url}/rest/v1/rpc/get_private_recap`, {
          method: 'POST',
          headers: supabaseHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ p_id: viewId, p_owner_token: localOwnerToken }),
        });
        if (pRes.ok) {
          const privRow = await pRes.json();
          if (privRow && privRow.data) {
            return { snapshot: privRow.data, id: privRow.id, visibility: 'private' };
          }
        }
      }

      return {
        snapshot: null,
        error: 'This recap is private or no longer available.',
        id: viewId,
      };
    } catch (_) {
      return {
        snapshot: null,
        error: 'Network error while loading the shared recap from Supabase.',
        id: viewId,
      };
    }
  }

  function isRealHttpsUrl(url) {
    return Boolean(url && /^https:\/\//i.test(url));
  }

  async function copyText(text) {
    if (!text) return false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function openWhatsApp(url, title) {
    if (!isRealHttpsUrl(url)) return false;
    const text = `${title || 'My 2026 Year Recap — re:2026'}\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    return true;
  }

  function openFacebook(url) {
    if (!isRealHttpsUrl(url)) return false;
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      '_blank',
      'noopener,noreferrer'
    );
    return true;
  }

  async function shareInstagram(url, title) {
    if (!isRealHttpsUrl(url)) return { ok: false, method: 'none' };
    if (navigator.share) {
      try {
        await navigator.share({
          title: title || 're:2026 — My Year, My Story',
          text: `${title || 'My 2026 Year Recap'} — ${url}`,
          url,
        });
        return { ok: true, method: 'native' };
      } catch (err) {
        if (err && err.name === 'AbortError') return { ok: false, method: 'cancelled' };
      }
    }
    const copied = await copyText(url);
    return { ok: copied, method: 'copied' };
  }

  async function shareNative(url, title) {
    if (!isRealHttpsUrl(url)) return { supported: Boolean(navigator.share), shared: false };
    if (!navigator.share) return { supported: false, shared: false };
    try {
      await navigator.share({
        title: title || 're:2026 — My Year, My Story',
        text: 'Step inside my 2026 year recap storybook.',
        url,
      });
      return { supported: true, shared: true };
    } catch (err) {
      return { supported: true, shared: false, cancelled: err && err.name === 'AbortError' };
    }
  }

  window.RE2026ShareBackend = {
    isLocalFile,
    isHttpsDeployed,
    isBackendConfigured,
    getShareStatus,
    isRealHttpsUrl,
    buildPublicSnapshot,
    createShareLink,
    updateVisibility,
    deleteRecap,
    loadSharedFromUrl,
    copyText,
    openWhatsApp,
    openFacebook,
    shareInstagram,
    shareNative,
  };
})();
