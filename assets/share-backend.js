/**
 * re:2026 — Real Share Link & Cloud Backend Adapter
 *
 * IMPORTANT:
 *  - Never generates fake `file:///?view=...#story=...` links.
 *  - Never shows a success state unless a real HTTPS share link was created by the backend.
 *  - When you deploy re:2026 to your own HTTPS domain, configure `window.RE2026_CONFIG`
 *    (or edit DEFAULT_CONFIG below) to connect your backend (Supabase, Firebase, Cloudflare Workers,
 *    or custom REST API).
 *
 * Expected Backend Contract:
 *  - POST {apiEndpoint}
 *      Body: { id, visibility: 'public', snapshot }
 *      Returns JSON: { id, url } (if `url` is omitted, we construct `{publicBaseUrl}?view={id}`)
 *  - GET  {apiEndpoint}/{id}
 *      Returns JSON: { snapshot } (or snapshot directly)
 */
(function () {
  const DEFAULT_CONFIG = {
    // e.g. 'https://api.yourdomain.com/re2026/shares'
    apiEndpoint: '',
    // Optional API key / Bearer token
    apiKey: '',
    // Optional deployed base URL (defaults to current HTTPS origin + pathname)
    publicBaseUrl: '',
  };

  const config = Object.assign({}, DEFAULT_CONFIG, window.RE2026_CONFIG || {});

  function isLocalFile() {
    return window.location.protocol === 'file:';
  }

  function isHttpsDeployed() {
    return window.location.protocol === 'https:';
  }

  function isBackendConfigured() {
    return Boolean(config.apiEndpoint && /^https:\/\//i.test(config.apiEndpoint));
  }

  /**
   * Returns honest sharing environment readiness:
   *  - 'local-file'       -> opened directly from disk (file://)
   *  - 'needs-https'      -> served over http:// (not HTTPS)
   *  - 'needs-backend'    -> deployed on HTTPS, waiting for backend config
   *  - 'ready'            -> HTTPS + backend connected, real share links available
   */
  function getShareStatus() {
    if (isLocalFile()) {
      return {
        code: 'local-file',
        canShareLink: false,
        message: 'Publish your website to generate a shareable link.',
        detail: 'Local file paths (file:///) cannot be opened by other devices. Deploy these static files to an HTTPS domain and connect a backend to create real shareable URLs.',
      };
    }
    if (!isHttpsDeployed()) {
      return {
        code: 'needs-https',
        canShareLink: false,
        message: 'Publish your website to generate a shareable link.',
        detail: 'Cross-device sharing requires an HTTPS domain and a configured cloud backend.',
      };
    }
    if (!isBackendConfigured()) {
      return {
        code: 'needs-backend',
        canShareLink: false,
        message: 'Connect a cloud backend to generate a shareable link.',
        detail: 'Your site is live on HTTPS. Set apiEndpoint in assets/share-backend.js to save recaps to cloud storage and generate links that work across devices.',
      };
    }
    return {
      code: 'ready',
      canShareLink: true,
      message: 'Ready to publish your unique recap link.',
      detail: 'Links are saved to your configured cloud backend and open directly in Full-Screen Viewer Mode on any device.',
    };
  }

  function getDeployedBaseUrl() {
    if (config.publicBaseUrl && /^https:\/\//i.test(config.publicBaseUrl)) {
      return config.publicBaseUrl.split('#')[0].split('?')[0];
    }
    return window.location.origin + window.location.pathname;
  }

  function generateStoryId() {
    if (window.crypto && crypto.randomUUID) {
      return 're26-' + crypto.randomUUID().slice(0, 8);
    }
    return 're26-' + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 6);
  }

  /**
   * Builds a clean read-only snapshot for cloud publishing.
   * Excludes private diary entries and ephemeral blob: URLs (backend/cloud storage
   * should upload attached Blobs to persistent HTTPS URLs before saving if media is included).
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
      v: 2,
      id: (state.share && state.share.id) || generateStoryId(),
      ownerName: state.ownerName || 'My Story',
      createdAt: new Date().toISOString(),
      heroCollage: (state.heroCollage || []).slice(0, 4).map((h) => ({
        id: h.id,
        src: filterSrc(h.src),
        caption: h.caption,
        monthTag: h.monthTag,
      })),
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
            title: mem.title,
            description: mem.description,
            date: mem.date || '',
            media: (mem.media || [])
              .filter((x) => filterSrc(x.src))
              .map((x) => ({ type: x.type, src: filterSrc(x.src), caption: x.caption })),
            voiceNotes: (mem.voiceNotes || [])
              .filter((x) => filterSrc(x.src))
              .map((x) => ({ id: x.id, name: x.name, src: filterSrc(x.src), duration: x.duration || 0 })),
          })),
          diary:
            m.diary && m.diary.visibility === 'shared'
              ? { title: m.diary.title, contentHtml: m.diary.contentHtml, visibility: 'shared' }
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
            title: e.title,
            description: e.description,
            image: filterSrc(e.image),
          })),
        })),
      lessons: (state.lessons || []).filter((l) => l.answer && l.answer.trim()),
      letters: (state.letters || []).map((l) => ({
        id: l.id,
        recipientType: l.recipientType,
        recipientName: l.recipientName,
        title: l.title,
        bodyHtml: l.bodyHtml,
        photos: (l.photos || [])
          .filter((p) => filterSrc(p.src))
          .map((p) => ({ src: filterSrc(p.src), caption: p.caption })),
        voiceNotes: (l.voiceNotes || [])
          .filter((v) => filterSrc(v.src))
          .map((v) => ({ id: v.id, name: v.name, src: filterSrc(v.src), duration: v.duration || 0 })),
      })),
      finale: {
        backgroundImage: filterSrc(state.finale && state.finale.backgroundImage),
        closingMessage: (state.finale && state.finale.closingMessage) || '',
      },
    };
  }

  /**
   * Creates a REAL share link via the configured HTTPS cloud backend.
   * Throws an explicit error if local/unconfigured/offline — never fakes a link!
   */
  async function createShareLink(state, visibility) {
    if (visibility === 'private') {
      throw new Error('Switch sharing visibility to Public before creating a shareable link.');
    }

    const status = getShareStatus();
    if (!status.canShareLink) {
      throw new Error(status.message);
    }

    const storyId = (state.share && state.share.id) || generateStoryId();
    const snapshot = buildPublicSnapshot(Object.assign({}, state, { share: { id: storyId } }), {
      keepLocalUrls: false,
    });

    const headers = { 'Content-Type': 'application/json' };
    if (config.apiKey) headers['Authorization'] = `Bearer ${config.apiKey}`;

    const res = await fetch(config.apiEndpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ id: storyId, visibility: 'public', snapshot }),
    });

    if (!res.ok) {
      throw new Error(`Could not save your recap to the cloud (HTTP ${res.status}).`);
    }

    const data = await res.json().catch(() => ({}));
    const confirmedId = data.id || storyId;
    const confirmedUrl =
      data.url && /^https:\/\//i.test(data.url)
        ? data.url
        : `${getDeployedBaseUrl()}?view=${encodeURIComponent(confirmedId)}`;

    return {
      id: confirmedId,
      url: confirmedUrl,
    };
  }

  /**
   * Loads a shared recap from the configured HTTPS cloud backend when ?view=<id> is present.
   */
  async function loadSharedFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const viewId = params.get('view');
    if (!viewId) return null;

    if (!isBackendConfigured()) {
      return {
        snapshot: null,
        error: 'This shared recap link requires a configured cloud backend to load.',
        id: viewId,
      };
    }

    try {
      const headers = {};
      if (config.apiKey) headers['Authorization'] = `Bearer ${config.apiKey}`;
      const res = await fetch(
        `${config.apiEndpoint.replace(/\/$/, '')}/${encodeURIComponent(viewId)}`,
        { headers }
      );
      if (!res.ok) {
        return {
          snapshot: null,
          error: `Could not load this recap (HTTP ${res.status}). It may be private or removed.`,
          id: viewId,
        };
      }
      const data = await res.json();
      const snapshot = data.snapshot || data;
      if (!snapshot || !Array.isArray(snapshot.months)) {
        return { snapshot: null, error: 'Shared recap data appears incomplete.', id: viewId };
      }
      return { snapshot, id: viewId };
    } catch (err) {
      return {
        snapshot: null,
        error: 'Network error while loading the shared recap.',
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

  /**
   * Instagram: uses the native share sheet where supported, otherwise copies the real link.
   */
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
    loadSharedFromUrl,
    copyText,
    openWhatsApp,
    openFacebook,
    shareInstagram,
    shareNative,
  };
})();
