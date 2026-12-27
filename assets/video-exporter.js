/**
 * re:2026 — Real Browser Video Export Module (MediaRecorder + Canvas Stream)
 *
 * Fixes:
 *  - Preserves original aspect ratio of ALL photos & videos (contain-fit, zero distortion/crop).
 *  - Includes EVERY uploaded video in exact saved order, awaits metadata/frames,
 *    plays and renders live video frames directly onto the export canvas.
 *  - Includes ALL photos in each memory (not just the first photo).
 *  - Paginates COMPLETE letters, diaries, and lessons across multiple readable pages
 *    using exact pixel-measured line wrapping (ZERO text truncation!).
 *  - Reports any media items that failed to load/export honestly instead of silently skipping.
 *  - Prefers WebM; offers MP4 only when `MediaRecorder.isTypeSupported` confirms MP4 support.
 */
(function () {
  const WIDTH = 1280;
  const HEIGHT = 720;
  const FPS = 30;
  const MAX_VIDEO_CLIP_MS = 15000; // cap single uploaded clip cleanly so export stays manageable
  const DEFAULT_VIDEO_CLIP_MS = 5000;

  const COLORS = {
    cream: '#F8F4EE',
    paper: '#FFFFFF',
    frameBg: '#F3ECE3',
    terracotta: '#C16C49',
    terracottaSoft: '#F2E3D9',
    sand: '#E6C7AF',
    muted: '#EDE4D9',
    border: '#E2D6C8',
    ink: '#39332F',
    inkSoft: '#6B6058',
    inkFaint: '#9A8E84',
  };

  function getSupportedFormats() {
    if (!window.MediaRecorder || typeof MediaRecorder.isTypeSupported !== 'function') {
      return [];
    }
    const formats = [];
    const webmCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const webmMime = webmCandidates.find((m) => MediaRecorder.isTypeSupported(m));
    if (webmMime) {
      formats.push({ id: 'webm', label: 'WebM (Recommended)', ext: 'webm', mimeType: webmMime });
    }

    const mp4Candidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
    ];
    const mp4Mime = mp4Candidates.find((m) => MediaRecorder.isTypeSupported(m));
    if (mp4Mime) {
      formats.push({ id: 'mp4', label: 'MP4', ext: 'mp4', mimeType: mp4Mime });
    }
    return formats;
  }

  /**
   * Converts rich HTML into clean paragraphs preserving line breaks, blockquotes, and list items.
   */
  function htmlToParagraphs(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = String(html || '')
      .replace(/<\s*br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|h1|h2|h3|h4|li|blockquote)>/gi, '\n\n')
      .replace(/<\s*li[^>]*>/gi, '• ');
    const raw = (tmp.textContent || tmp.innerText || '').replace(/\r/g, '');
    return raw
      .split(/\n{2,}/)
      .map((block) => block.replace(/[ \t]+/g, ' ').replace(/\n+/g, '\n').trim())
      .filter(Boolean);
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = w;
        if (maxLines && lines.length >= maxLines) {
          lines[lines.length - 1] = lines[lines.length - 1].replace(/[.,;: ]*$/, '…');
          return lines;
        }
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  /**
   * Splits arbitrarily long rich text (letters, diaries, lessons) into exact full pages
   * using real canvas font metrics — ZERO truncation or lost lines!
   */
  function paginateParagraphs(ctx, paragraphs, maxWidth, linesPerPage) {
    const allLines = [];
    paragraphs.forEach((para, pIdx) => {
      const subLines = String(para).split('\n');
      subLines.forEach((sl) => {
        const trimmed = sl.trim();
        if (!trimmed) { allLines.push(''); return; }
        const wrapped = wrapLines(ctx, trimmed, maxWidth, 0);
        wrapped.forEach((ln) => allLines.push(ln));
      });
      if (pIdx < paragraphs.length - 1) allLines.push(''); // blank line between paragraphs
    });

    const pages = [];
    let cur = [];
    for (const ln of allLines) {
      // Avoid leading blank line on a fresh page
      if (cur.length === 0 && ln === '') continue;
      cur.push(ln);
      if (cur.length >= linesPerPage) {
        while (cur.length > 0 && cur[cur.length - 1] === '') cur.pop();
        if (cur.length > 0) pages.push(cur);
        cur = [];
      }
    }
    while (cur.length > 0 && cur[cur.length - 1] === '') cur.pop();
    if (cur.length > 0) pages.push(cur);
    return pages;
  }

  function readingDurationMs(lines, baseMs) {
    const words = lines.join(' ').split(/\s+/).filter(Boolean).length;
    return Math.max(baseMs || 4200, Math.min(11000, 2200 + words * 310));
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  /**
   * Preserves original aspect ratio completely (ZERO stretching, squashing, or cropping).
   */
  function drawContainMedia(ctx, el, x, y, w, h, zoom) {
    const iw = el.videoWidth || el.naturalWidth || el.width;
    const ih = el.videoHeight || el.naturalHeight || el.height;
    if (!iw || !ih) return;
    const scale = Math.min(w / iw, h / ih) * (zoom || 1);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = x + (w - dw) / 2;
    const dy = y + (h - dh) / 2;
    ctx.drawImage(el, dx, dy, dw, dh);
  }

  /**
   * Decorative cover fill ONLY for full-bleed scenic backgrounds.
   */
  function drawCoverBackground(ctx, img, x, y, w, h, zoom) {
    const z = zoom || 1;
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const ir = iw / ih;
    const br = w / h;
    let sw = iw, sh = ih, sx = 0, sy = 0;
    if (ir > br) { sw = ih * br; sx = (iw - sw) / 2; }
    else { sh = iw / br; sy = (ih - sh) / 2; }
    const zw = sw / z;
    const zh = sh / z;
    sx += (sw - zw) / 2;
    sy += (sh - zh) / 2;
    ctx.drawImage(img, sx, sy, zw, zh, x, y, w, h);
  }

  function loadImageSafe(src) {
    return new Promise((resolve) => {
      if (!src) { resolve({ ok: false, reason: 'Missing URL' }); return; }
      const img = new Image();
      if (/^https?:\/\//i.test(src)) img.crossOrigin = 'anonymous';
      const timer = setTimeout(() => resolve({ ok: false, reason: 'Timed out loading image' }), 8000);
      img.onload = () => { clearTimeout(timer); resolve({ ok: true, img }); };
      img.onerror = () => { clearTimeout(timer); resolve({ ok: false, reason: 'Image failed to load' }); };
      img.src = src;
    });
  }

  function loadVideoSafe(src) {
    return new Promise((resolve) => {
      if (!src) { resolve({ ok: false, reason: 'Missing video URL' }); return; }
      const video = document.createElement('video');
      video.playsInline = true;
      video.muted = true; // allows reliable playback across browsers
      video.preload = 'auto';
      if (/^https?:\/\//i.test(src)) video.crossOrigin = 'anonymous';

      let settled = false;
      function finish(result) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        video.removeEventListener('canplay', onReady);
        video.removeEventListener('loadeddata', onReady);
        video.removeEventListener('error', onErr);
        resolve(result);
      }

      function onReady() {
        if (video.readyState >= 2 && video.videoWidth > 0) {
          finish({ ok: true, video, duration: Number.isFinite(video.duration) ? video.duration : 0 });
        }
      }
      function onErr() {
        finish({ ok: false, reason: 'Video could not be decoded or CORS blocked it' });
      }

      const timer = setTimeout(() => {
        if (video.readyState >= 1 && video.videoWidth > 0) {
          finish({ ok: true, video, duration: Number.isFinite(video.duration) ? video.duration : 0 });
        } else {
          finish({ ok: false, reason: 'Video timed out while loading' });
        }
      }, 12000);

      video.addEventListener('canplay', onReady);
      video.addEventListener('loadeddata', onReady);
      video.addEventListener('error', onErr);
      video.src = src;
      video.load();
    });
  }

  function isCanvasTainted(canvas) {
    try { canvas.toDataURL('image/png'); return false; }
    catch (_) { return true; }
  }

  /**
   * Measures text using an offscreen canvas so scenes & page counts are 100% accurate
   * even BEFORE recording starts.
   */
  function getMeasureCtx() {
    const c = document.createElement('canvas');
    c.width = WIDTH;
    c.height = HEIGHT;
    return c.getContext('2d');
  }

  /**
   * Builds the complete ordered storyboard scenes from the recap state.
   * - Includes EVERY uploaded photo AND video in exact order.
   * - Splits long letters, diaries, and lessons into complete multi-page scenes.
   */
  function buildScenes(state, videoDurationsMap) {
    const mctx = getMeasureCtx();
    const scenes = [];
    const st = state.siteText || {};
    const durs = videoDurationsMap || new Map();

    // 1. Opening Title Scene
    scenes.push({
      type: 'hero',
      label: 'Opening Title',
      duration: 3800,
      title: st.heroTitle || 'Every Story Deserves to Be Remembered.',
      subtitle: st.heroSubtitle || 'A little space for your memories, your people, and everything that made your year special.',
      images: (state.heroCollage || []).slice(0, 4).map((h) => h.src),
    });

    // 2. Monthly Chapters — EVERY photo & EVERY uploaded video in exact order + full paginated diaries
    const months = (state.months || []).filter(
      (m) => !m.skipped && ((m.memories && m.memories.length > 0) || (m.diary && m.diary.visibility === 'shared'))
    );
    months.forEach((m) => {
      (m.memories || []).forEach((mem) => {
        const items = (mem.media || []).filter((x) => x && x.src);
        if (items.length === 0) {
          scenes.push({
            type: 'memory',
            mediaType: 'none',
            label: `${m.name} — ${mem.title}`,
            duration: 4200,
            monthTag: `${m.name.toUpperCase()} 2026`,
            date: mem.date || '',
            title: mem.title || m.name,
            description: mem.description || '',
            hasVoice: Boolean(mem.voiceNotes && mem.voiceNotes.length > 0),
          });
        } else {
          items.forEach((item, idx) => {
            const isVid = item.type === 'video';
            const clipSec = durs.get(item.src) || 0;
            const clipMs = isVid
              ? Math.max(2500, Math.min(MAX_VIDEO_CLIP_MS, clipSec > 0 ? Math.round(clipSec * 1000) : DEFAULT_VIDEO_CLIP_MS))
              : 4000;
            scenes.push({
              type: 'memory',
              mediaType: isVid ? 'video' : 'image',
              label: `${m.name} — ${mem.title}${items.length > 1 ? ` (${idx + 1}/${items.length})` : ''}`,
              duration: clipMs,
              monthTag: `${m.name.toUpperCase()} 2026`,
              date: mem.date || '',
              title: mem.title || m.name,
              description: idx === 0 ? (mem.description || '') : (item.caption || mem.description || ''),
              caption: item.caption || '',
              src: item.src,
              mediaName: item.name || item.caption || `${m.name} ${isVid ? 'video' : 'photo'}`,
              hasVoice: idx === 0 && Boolean(mem.voiceNotes && mem.voiceNotes.length > 0),
              partIndex: idx,
              partTotal: items.length,
            });
          });
        }
      });

      if (m.diary && m.diary.visibility === 'shared') {
        const paras = htmlToParagraphs(m.diary.contentHtml);
        if (paras.length > 0) {
          mctx.font = 'italic 23px Georgia, serif';
          const pages = paginateParagraphs(mctx, paras, 820, 8);
          pages.forEach((lines, pi) => {
            scenes.push({
              type: 'diary',
              label: `${m.name} Diary${pages.length > 1 ? ` (${pi + 1}/${pages.length})` : ''}`,
              duration: readingDurationMs(lines, 4400),
              monthTag: `${m.name.toUpperCase()} DIARY`,
              title: m.diary.title || `${m.name} Reflections`,
              lines,
              pageNum: pi + 1,
              pageTotal: pages.length,
            });
          });
        }
      }
    });

    // 3. Best of 2026 Highlights (all entries!)
    (state.bestOf || []).forEach((cat) => {
      (cat.entries || []).forEach((e) => {
        scenes.push({
          type: 'best',
          label: `Best of 2026 — ${cat.label}`,
          duration: 3400,
          category: cat.label,
          title: e.title || cat.label,
          description: e.description || '',
          image: e.image || '',
        });
      });
    });

    // 4. Lessons of the Year (all filled reflections, fully paginated!)
    (state.lessons || [])
      .filter((l) => l.answer && l.answer.trim())
      .forEach((l, idx) => {
        mctx.font = 'italic 23px Georgia, serif';
        const pages = paginateParagraphs(mctx, [l.answer.trim()], 820, 8);
        pages.forEach((lines, pi) => {
          scenes.push({
            type: 'lesson',
            label: `Reflection ${idx + 1}${pages.length > 1 ? ` (${pi + 1}/${pages.length})` : ''}`,
            duration: readingDurationMs(lines, 3800),
            eyebrow: 'REFLECTIONS & LESSONS',
            prompt: l.prompt,
            lines,
            pageNum: pi + 1,
            pageTotal: pages.length,
          });
        });
      });

    // 5. Personal Letters — COMPLETE letter split into readable pages + attached photos!
    (state.letters || []).forEach((lt) => {
      const paras = htmlToParagraphs(lt.bodyHtml);
      const bodyParas = paras.length > 0 ? paras : ['Thank you for every little moment this year.'];
      mctx.font = 'italic 22px Georgia, serif';
      const pages = paginateParagraphs(mctx, bodyParas, 840, 10);

      pages.forEach((lines, pi) => {
        scenes.push({
          type: 'letter',
          label: `Letter to ${lt.recipientName}${pages.length > 1 ? ` (${pi + 1}/${pages.length})` : ''}`,
          duration: readingDurationMs(lines, 4600),
          recipient: `${lt.recipientName} (${lt.recipientType})`,
          title: lt.title || 'A letter from my heart',
          lines,
          pageNum: pi + 1,
          pageTotal: pages.length,
        });
      });

      // Attached letter photos each get their own full clean frame
      (lt.photos || []).forEach((p, idx) => {
        if (!p || !p.src) return;
        scenes.push({
          type: 'letter-photo',
          label: `Letter photo ${idx + 1} (${lt.recipientName})`,
          duration: 3600,
          recipient: `${lt.recipientName}`,
          src: p.src,
          caption: p.caption || '',
        });
      });
    });

    // 6. Cinematic Finale Sequence
    const finBg = (state.finale && state.finale.backgroundImage) || 'images/finale-horizon.jpg';
    const finMsg = (state.finale && state.finale.closingMessage) || st.finaleClosingMessage || '';
    scenes.push({ type: 'finale', label: st.finaleGoodbye || 'Goodbye, 2026.', duration: 2500, phase: 0, image: finBg, message: '', text: st.finaleGoodbye || 'Goodbye, 2026.' });
    scenes.push({ type: 'finale', label: st.finaleGratitude || 'Thank you', duration: 2600, phase: 1, image: finBg, message: '', text: st.finaleGratitude || 'Thank you for every little moment.' });
    scenes.push({ type: 'finale', label: st.finaleHello || 'Hello, 2027!', duration: 4200, phase: 2, image: finBg, message: finMsg, text: st.finaleHello || 'Hello, 2027!', pre: st.finalePre || 'Goodbye, 2026 — thank you for every little moment.' });

    return scenes;
  }

  /**
   * Records a genuine WebM/MP4 video with real live uploaded video frames & complete paginated text.
   */
  function recordRecapVideo(options) {
    const { state, format, includeMusic, track, allowPhotos = true, onProgress } = options;

    let cancelled = false;
    let mediaRecorder = null;
    let audioCtx = null;
    let audioEl = null;
    let ambInterval = null;
    let rafId = 0;
    const videoCache = new Map();

    function cleanupVideos() {
      videoCache.forEach((v) => {
        try { v.pause(); v.removeAttribute('src'); v.load(); } catch (_) {}
      });
      videoCache.clear();
    }

    function cleanupAudio() {
      if (ambInterval) { clearInterval(ambInterval); ambInterval = null; }
      if (audioEl) { try { audioEl.pause(); audioEl.src = ''; } catch (_) {} audioEl = null; }
      if (audioCtx) { try { audioCtx.close().catch(() => {}); } catch (_) {} audioCtx = null; }
    }

    const promise = (async () => {
      if (!format || !window.MediaRecorder) {
        throw new Error('This browser does not support MediaRecorder video export. Please try Chrome, Edge, or Firefox.');
      }

      const canvas = document.createElement('canvas');
      canvas.width = WIDTH;
      canvas.height = HEIGHT;
      if (!canvas.captureStream) {
        throw new Error('This browser does not support canvas.captureStream() for video recording.');
      }
      const ctx = canvas.getContext('2d');

      const imgCache = new Map();
      const videoDurations = new Map();
      const failedMedia = [];
      let taintBlocked = false;

      // Preliminary scene list to discover ALL images and videos in exact order
      const draftScenes = buildScenes(state, videoDurations);

      if (allowPhotos) {
        const imgUrls = new Set();
        const vidItems = [];
        const seenVids = new Set();

        draftScenes.forEach((s) => {
          if (s.type === 'memory' && s.mediaType === 'video' && s.src && !seenVids.has(s.src)) {
            seenVids.add(s.src);
            vidItems.push({ src: s.src, name: s.mediaName || s.label });
          } else {
            if (s.image) imgUrls.add(s.image);
            if (s.src && s.mediaType !== 'video') imgUrls.add(s.src);
            if (Array.isArray(s.images)) s.images.forEach((u) => { if (u) imgUrls.add(u); });
          }
        });

        const totalAssets = imgUrls.size + vidItems.length;
        let doneAssets = 0;

        // 1. Preload ALL photos with taint detection
        for (const u of imgUrls) {
          if (cancelled) throw new Error('CANCELLED');
          doneAssets += 1;
          if (onProgress) {
            onProgress({ percent: Math.round((doneAssets / Math.max(1, totalAssets)) * 10), label: `Loading photos (${doneAssets}/${totalAssets})…`, elapsedMs: 0, totalMs: 1 });
          }
          const res = await loadImageSafe(u);
          if (res.ok && res.img) {
            const testCanvas = document.createElement('canvas');
            testCanvas.width = 4; testCanvas.height = 4;
            try {
              testCanvas.getContext('2d').drawImage(res.img, 0, 0, 4, 4);
              if (isCanvasTainted(testCanvas)) {
                taintBlocked = true;
                failedMedia.push({ type: 'image', name: u.slice(0, 60), reason: 'Blocked by file:// security' });
              } else {
                imgCache.set(u, res.img);
              }
            } catch (_) {
              taintBlocked = true;
              failedMedia.push({ type: 'image', name: u.slice(0, 60), reason: 'Canvas read blocked' });
            }
          } else {
            failedMedia.push({ type: 'image', name: u.slice(0, 60), reason: res.reason });
          }
        }

        // 2. Preload EVERY uploaded video and read its real duration!
        for (const vItem of vidItems) {
          if (cancelled) throw new Error('CANCELLED');
          doneAssets += 1;
          if (onProgress) {
            onProgress({ percent: Math.round((doneAssets / Math.max(1, totalAssets)) * 14), label: `Loading video: ${vItem.name}…`, elapsedMs: 0, totalMs: 1 });
          }
          const vRes = await loadVideoSafe(vItem.src);
          if (vRes.ok && vRes.video) {
            // Check canvas taint for video frame
            const testCanvas = document.createElement('canvas');
            testCanvas.width = 4; testCanvas.height = 4;
            try {
              testCanvas.getContext('2d').drawImage(vRes.video, 0, 0, 4, 4);
              if (isCanvasTainted(testCanvas)) {
                taintBlocked = true;
                failedMedia.push({ type: 'video', name: vItem.name, reason: 'Blocked by cross-origin or file:// security' });
              } else {
                videoCache.set(vItem.src, vRes.video);
                videoDurations.set(vItem.src, vRes.duration || 0);
              }
            } catch (_) {
              taintBlocked = true;
              failedMedia.push({ type: 'video', name: vItem.name, reason: 'Browser blocked reading video frames' });
            }
          } else {
            failedMedia.push({ type: 'video', name: vItem.name, reason: vRes.reason });
          }
        }

        if (taintBlocked && imgCache.size === 0 && videoCache.size === 0 && window.location.protocol === 'file:') {
          throw new Error(
            'TAINTED_LOCAL_FILE: Browser security restrictions on file:/// URLs blocked reading local image/video pixels into a recorded movie. Open your deployed HTTPS website for full photo & video export, or choose "Export Typography-Only Video" below.'
          );
        }
      }

      // Rebuild final scenes now that REAL video clip durations are known!
      const scenes = buildScenes(state, videoDurations);
      const totalMs = scenes.reduce((sum, s) => sum + s.duration, 0);

      // Build MediaStream from canvas
      const stream = canvas.captureStream(FPS);

      // Mix selected background music cleanly
      if (includeMusic) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) {
            audioCtx = new AC();
            if (audioCtx.state === 'suspended') await audioCtx.resume().catch(() => {});
            const dest = audioCtx.createMediaStreamDestination();

            if (track && !track.isAmbient && track.src) {
              audioEl = new Audio();
              audioEl.crossOrigin = 'anonymous';
              audioEl.src = track.src;
              audioEl.loop = true;
              const srcNode = audioCtx.createMediaElementSource(audioEl);
              const gain = audioCtx.createGain();
              gain.gain.value = 0.7;
              srcNode.connect(gain);
              gain.connect(dest);
              await audioEl.play().catch(() => {});
            } else {
              const master = audioCtx.createGain();
              master.gain.value = 0.14;
              const lp = audioCtx.createBiquadFilter();
              lp.type = 'lowpass';
              lp.frequency.value = 820;
              master.connect(lp);
              lp.connect(dest);
              const chords = [
                [174.61, 220.0, 261.63, 329.63],
                [164.81, 196.0, 246.94, 293.66],
                [146.83, 220.0, 261.63, 329.63],
                [130.81, 196.0, 246.94, 329.63],
              ];
              let ci = 0;
              const playChord = () => {
                if (!audioCtx || audioCtx.state === 'closed') return;
                const now = audioCtx.currentTime;
                const c = chords[ci++ % chords.length];
                c.forEach((f, idx) => {
                  const osc = audioCtx.createOscillator();
                  const g = audioCtx.createGain();
                  osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
                  osc.frequency.value = f;
                  g.gain.setValueAtTime(0.0001, now);
                  g.gain.exponentialRampToValueAtTime(0.28 / c.length, now + 1.0 + idx * 0.12);
                  g.gain.exponentialRampToValueAtTime(0.0001, now + 4.9);
                  osc.connect(g); g.connect(master);
                  osc.start(now); osc.stop(now + 5.1);
                });
              };
              playChord();
              ambInterval = setInterval(playChord, 4600);
            }
            dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
          }
        } catch (_) {
          cleanupAudio();
        }
      }

      const chunks = [];
      try {
        mediaRecorder = new MediaRecorder(stream, { mimeType: format.mimeType, videoBitsPerSecond: 3600000 });
      } catch (_) {
        mediaRecorder = new MediaRecorder(stream);
      }

      const stopPromise = new Promise((resolve, reject) => {
        mediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
        mediaRecorder.onerror = () => reject(new Error('MediaRecorder encountered an encoding error.'));
        mediaRecorder.onstop = () => {
          const blob = new Blob(chunks, { type: mediaRecorder.mimeType || format.mimeType });
          if (blob.size === 0) reject(new Error('Recording produced an empty video file.'));
          else resolve(blob);
        };
      });

      mediaRecorder.start(250);

      // Gentle confetti particles for final scene
      const confetti = [];
      const confettiColors = ['#C16C49', '#E6C7AF', '#F8F4EE', '#D98E6E', '#FFFFFF'];
      let confettiSpawned = false;
      function spawnConfetti() {
        for (let i = 0; i < 80; i++) {
          const left = i % 2 === 0;
          confetti.push({
            x: left ? WIDTH * 0.25 : WIDTH * 0.75,
            y: HEIGHT * 0.55,
            vx: (left ? 1 : -1) * (2 + Math.random() * 6) + (Math.random() - 0.5) * 3,
            vy: -(4 + Math.random() * 6),
            size: 5 + Math.random() * 7,
            color: confettiColors[i % confettiColors.length],
            rot: Math.random() * 6.28,
            vr: (Math.random() - 0.5) * 0.14,
            op: 0.95,
          });
        }
      }

      // Active video scene playback lifecycle
      let activeSceneIdx = -1;
      let activeVideoEl = null;

      function activateSceneMedia(si, scene) {
        if (activeVideoEl) {
          try { activeVideoEl.pause(); } catch (_) {}
          activeVideoEl = null;
        }
        if (scene.type === 'memory' && scene.mediaType === 'video' && videoCache.has(scene.src)) {
          const v = videoCache.get(scene.src);
          try {
            v.currentTime = 0;
            v.muted = true;
            const p = v.play();
            if (p && p.catch) p.catch(() => {});
          } catch (_) {}
          activeVideoEl = v;
        }
        activeSceneIdx = si;
      }

      function drawSoftPaperBackdrop() {
        ctx.fillStyle = COLORS.cream;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        const grad = ctx.createRadialGradient(WIDTH * 0.18, HEIGHT * 0.15, 20, WIDTH * 0.18, HEIGHT * 0.15, 580);
        grad.addColorStop(0, 'rgba(230,199,175,0.38)');
        grad.addColorStop(1, 'rgba(248,244,238,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }

      function renderScene(scene, t) {
        drawSoftPaperBackdrop();
        const fadeIn = Math.min(1, t / 0.12);
        const fadeOut = Math.min(1, (1 - t) / 0.12);
        const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
        const slideY = (1 - Math.min(1, t / 0.16)) * 18;

        ctx.save();
        ctx.globalAlpha = scene.type === 'finale' ? 1 : alpha;

        if (scene.type === 'hero') {
          ctx.fillStyle = COLORS.terracotta;
          ctx.font = '600 22px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText('re:2026.', WIDTH / 2, 118 + slideY);

          ctx.fillStyle = COLORS.ink;
          ctx.font = '400 56px Georgia, serif';
          const hLines = wrapLines(ctx, scene.title, 1060, 2);
          hLines.forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, 198 + i * 66 + slideY));

          const subY = 198 + hLines.length * 66 + 10;
          ctx.fillStyle = COLORS.inkSoft;
          ctx.font = '400 21px system-ui, sans-serif';
          wrapLines(ctx, scene.subtitle, 880, 2).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, subY + i * 30 + slideY));

          const imgs = (scene.images || []).map((u) => imgCache.get(u)).filter(Boolean);
          if (imgs.length > 0) {
            const cardW = 210, cardH = 220, gap = 24;
            const totalW = imgs.length * cardW + (imgs.length - 1) * gap;
            const startX = (WIDTH - totalW) / 2;
            imgs.forEach((im, i) => {
              const cx = startX + i * (cardW + gap) + cardW / 2;
              const cy = Math.max(subY + 180, 495) + (i % 2 === 0 ? -6 : 8) + slideY;
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate((i % 2 === 0 ? -1 : 1) * 0.028);
              ctx.fillStyle = COLORS.paper;
              ctx.shadowColor = 'rgba(57,51,47,0.12)';
              ctx.shadowBlur = 22;
              drawRoundedRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 18);
              ctx.fill();
              ctx.shadowBlur = 0;
              ctx.fillStyle = COLORS.frameBg;
              drawRoundedRect(ctx, -cardW / 2 + 8, -cardH / 2 + 8, cardW - 16, cardH - 16, 12);
              ctx.fill();
              drawContainMedia(ctx, im, -cardW / 2 + 12, -cardH / 2 + 12, cardW - 24, cardH - 24, 1);
              ctx.restore();
            });
          }
        } else if (scene.type === 'memory') {
          const mediaEl = scene.mediaType === 'video' ? videoCache.get(scene.src) : imgCache.get(scene.src);
          if (mediaEl) {
            // Left framed media container preserving exact aspect ratio (object-fit: contain)
            ctx.save();
            ctx.fillStyle = COLORS.paper;
            ctx.shadowColor = 'rgba(57,51,47,0.12)';
            ctx.shadowBlur = 28;
            drawRoundedRect(ctx, 64, 92, 640, 512, 26);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = COLORS.frameBg;
            drawRoundedRect(ctx, 78, 106, 612, 484, 18);
            ctx.fill();
            drawContainMedia(ctx, mediaEl, 86, 114, 596, 468, scene.mediaType === 'image' ? 1.0 : 1.0);
            if (scene.caption) {
              ctx.fillStyle = COLORS.inkSoft;
              ctx.font = 'italic 16px Georgia, serif';
              ctx.textAlign = 'center';
              wrapLines(ctx, `“${scene.caption}”`, 600, 2).forEach((ln, i) => ctx.fillText(ln, 384, 634 + i * 22));
            }
            ctx.restore();

            // Right story text
            ctx.textAlign = 'left';
            ctx.fillStyle = COLORS.terracotta;
            ctx.font = '500 13px monospace';
            const tag = `${scene.monthTag}${scene.date ? ` · ${scene.date}` : ''}${scene.partTotal > 1 ? ` · ${scene.partIndex + 1}/${scene.partTotal}` : ''}`;
            ctx.fillText(tag, 748, 186 + slideY);

            ctx.fillStyle = COLORS.ink;
            ctx.font = '400 38px Georgia, serif';
            const tLines = wrapLines(ctx, scene.title, 468, 3);
            tLines.forEach((ln, i) => ctx.fillText(ln, 748, 242 + i * 48 + slideY));

            const dStart = 242 + tLines.length * 48 + 18;
            ctx.fillStyle = COLORS.inkSoft;
            ctx.font = '400 19px system-ui, sans-serif';
            const dLines = wrapLines(ctx, scene.description, 468, 8);
            dLines.forEach((ln, i) => ctx.fillText(ln, 748, dStart + i * 29 + slideY));

            if (scene.hasVoice) {
              ctx.fillStyle = COLORS.terracotta;
              ctx.font = '500 14px system-ui, sans-serif';
              ctx.fillText('♪ Includes attached voice note', 748, Math.min(620, dStart + dLines.length * 29 + 30));
            }
          } else {
            // Clean typographic fallback if memory has no media or failed to load
            ctx.textAlign = 'center';
            ctx.fillStyle = COLORS.terracotta;
            ctx.font = '500 14px monospace';
            ctx.fillText(scene.monthTag, WIDTH / 2, 220 + slideY);
            ctx.fillStyle = COLORS.ink;
            ctx.font = '400 48px Georgia, serif';
            wrapLines(ctx, scene.title, 900, 2).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, 290 + i * 58 + slideY));
            ctx.fillStyle = COLORS.inkSoft;
            ctx.font = '400 22px system-ui, sans-serif';
            wrapLines(ctx, scene.description, 840, 6).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, 420 + i * 34 + slideY));
            if (scene.mediaType === 'video' && scene.src) {
              ctx.fillStyle = COLORS.terracotta;
              ctx.font = 'italic 15px Georgia, serif';
              ctx.fillText('(Video clip could not be loaded for export — see summary after export)', WIDTH / 2, 650);
            }
          }
        } else if (scene.type === 'diary' || scene.type === 'lesson') {
          ctx.fillStyle = COLORS.paper;
          ctx.shadowColor = 'rgba(57,51,47,0.10)';
          ctx.shadowBlur = 32;
          drawRoundedRect(ctx, 160, 80, 960, 560, 30);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = COLORS.border;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = COLORS.terracotta;
          ctx.font = '500 13px monospace';
          const pageBadge = scene.pageTotal > 1 ? ` · PAGE ${scene.pageNum} OF ${scene.pageTotal}` : '';
          ctx.fillText((scene.type === 'diary' ? scene.monthTag : scene.eyebrow) + pageBadge, WIDTH / 2, 148 + slideY);

          ctx.fillStyle = COLORS.ink;
          ctx.font = '400 36px Georgia, serif';
          const hLines = wrapLines(ctx, scene.type === 'diary' ? scene.title : scene.prompt, 840, 2);
          hLines.forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, 204 + i * 44 + slideY));

          ctx.fillStyle = COLORS.sand;
          ctx.fillRect(WIDTH / 2 - 42, 222 + hLines.length * 42, 84, 2);

          ctx.fillStyle = COLORS.inkSoft;
          ctx.font = 'italic 23px Georgia, serif';
          let y = 272 + hLines.length * 42 + slideY;
          (scene.lines || []).forEach((ln) => {
            if (ln) ctx.fillText(ln, WIDTH / 2, y);
            y += ln ? 35 : 18;
          });
        } else if (scene.type === 'best') {
          const im = imgCache.get(scene.image);
          ctx.textAlign = 'center';
          ctx.fillStyle = COLORS.terracotta;
          ctx.font = '500 14px monospace';
          ctx.fillText(`HIGHLIGHT · ${scene.category.toUpperCase()}`, WIDTH / 2, 84 + slideY);
          if (im) {
            ctx.fillStyle = COLORS.paper;
            drawRoundedRect(ctx, 260, 108, 760, 410, 24);
            ctx.fill();
            ctx.fillStyle = COLORS.frameBg;
            drawRoundedRect(ctx, 272, 120, 736, 386, 18);
            ctx.fill();
            drawContainMedia(ctx, im, 280, 128, 720, 370, 1);

            ctx.fillStyle = COLORS.ink;
            ctx.font = '400 38px Georgia, serif';
            ctx.fillText(scene.title, WIDTH / 2, 574 + slideY);
            ctx.fillStyle = COLORS.inkSoft;
            ctx.font = '400 19px system-ui, sans-serif';
            wrapLines(ctx, scene.description, 780, 2).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, 616 + i * 28 + slideY));
          } else {
            ctx.fillStyle = COLORS.ink;
            ctx.font = '400 50px Georgia, serif';
            wrapLines(ctx, scene.title, 860, 2).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, 310 + i * 60 + slideY));
            ctx.fillStyle = COLORS.inkSoft;
            ctx.font = '400 22px system-ui, sans-serif';
            wrapLines(ctx, scene.description, 780, 4).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, 430 + i * 34 + slideY));
          }
        } else if (scene.type === 'letter') {
          // Envelope stationery card displaying FULL paginated letter text
          ctx.fillStyle = '#EFE5D8';
          drawRoundedRect(ctx, 136, 62, 1008, 596, 30);
          ctx.fill();
          ctx.fillStyle = COLORS.paper;
          drawRoundedRect(ctx, 162, 86, 956, 548, 24);
          ctx.fill();

          ctx.textAlign = 'left';
          ctx.fillStyle = COLORS.terracotta;
          ctx.font = '500 13px monospace';
          const badge = scene.pageTotal > 1 ? ` · PAGE ${scene.pageNum} OF ${scene.pageTotal}` : '';
          ctx.fillText(`A LETTER TO ${scene.recipient.toUpperCase()}${badge}`, 220, 144 + slideY);

          ctx.fillStyle = COLORS.ink;
          ctx.font = '400 34px Georgia, serif';
          const ltLines = wrapLines(ctx, scene.title, 840, 2);
          if (scene.pageNum === 1) {
            ltLines.forEach((ln, i) => ctx.fillText(ln, 220, 194 + i * 42 + slideY));
          }

          const bodyStart = scene.pageNum === 1 ? 194 + ltLines.length * 42 + 24 : 196;
          ctx.fillStyle = COLORS.inkSoft;
          ctx.font = 'italic 22px Georgia, serif';
          let y = bodyStart + slideY;
          (scene.lines || []).forEach((ln) => {
            if (ln) ctx.fillText(ln, 220, y);
            y += ln ? 34 : 18;
          });

          if (scene.pageTotal > 1) {
            ctx.textAlign = 'right';
            ctx.fillStyle = COLORS.inkFaint;
            ctx.font = '400 13px monospace';
            ctx.fillText(`${scene.pageNum} / ${scene.pageTotal}`, 1060, 604);
          }
        } else if (scene.type === 'letter-photo') {
          const im = imgCache.get(scene.src);
          ctx.textAlign = 'center';
          ctx.fillStyle = COLORS.terracotta;
          ctx.font = '500 13px monospace';
          ctx.fillText(`TUCKED INSIDE THE LETTER FOR ${scene.recipient.toUpperCase()}`, WIDTH / 2, 74 + slideY);
          if (im) {
            ctx.fillStyle = COLORS.paper;
            drawRoundedRect(ctx, 220, 102, 840, 500, 24);
            ctx.fill();
            ctx.fillStyle = COLORS.frameBg;
            drawRoundedRect(ctx, 236, 118, 808, 468, 16);
            ctx.fill();
            drawContainMedia(ctx, im, 246, 128, 788, 448, 1);
          }
          if (scene.caption) {
            ctx.fillStyle = COLORS.inkSoft;
            ctx.font = 'italic 19px Georgia, serif';
            wrapLines(ctx, `“${scene.caption}”`, 820, 2).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, 646 + i * 26));
          }
        } else if (scene.type === 'finale') {
          const im = imgCache.get(scene.image);
          ctx.fillStyle = COLORS.ink;
          ctx.fillRect(0, 0, WIDTH, HEIGHT);
          if (im) drawCoverBackground(ctx, im, 0, 0, WIDTH, HEIGHT, 1.0 + t * 0.04);
          ctx.fillStyle = 'rgba(38, 32, 28, 0.56)';
          ctx.fillRect(0, 0, WIDTH, HEIGHT);

          ctx.textAlign = 'center';
          ctx.globalAlpha = alpha;
          if (scene.phase === 0) {
            ctx.fillStyle = COLORS.cream;
            ctx.font = '300 76px Georgia, serif';
            wrapLines(ctx, scene.text || 'Goodbye, 2026.', 1040, 2).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, HEIGHT / 2 + 12 + i * 86 + slideY));
          } else if (scene.phase === 1) {
            ctx.fillStyle = COLORS.cream;
            ctx.font = 'italic 300 54px Georgia, serif';
            wrapLines(ctx, scene.text || 'Thank you for every little moment.', 1040, 2).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, HEIGHT / 2 + 8 + i * 64 + slideY));
          } else {
            if (!confettiSpawned) { confettiSpawned = true; spawnConfetti(); }
            ctx.globalAlpha = 1;
            ctx.fillStyle = COLORS.sand;
            ctx.font = 'italic 24px Georgia, serif';
            ctx.fillText(scene.pre || 'Goodbye, 2026 — thank you for every little moment.', WIDTH / 2, HEIGHT / 2 - 72);
            ctx.fillStyle = COLORS.cream;
            ctx.font = '400 92px Georgia, serif';
            ctx.fillText(scene.text || 'Hello, 2027!', WIDTH / 2, HEIGHT / 2 + 26);
            if (scene.message) {
              ctx.fillStyle = 'rgba(248,244,238,0.88)';
              ctx.font = '300 21px system-ui, sans-serif';
              wrapLines(ctx, scene.message, 820, 3).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, HEIGHT / 2 + 92 + i * 30));
            }
          }

          confetti.forEach((c) => {
            c.x += c.vx; c.y += c.vy; c.vy += 0.12; c.rot += c.vr; c.op -= 0.005;
            if (c.op > 0.02) {
              ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
              ctx.globalAlpha = c.op; ctx.fillStyle = c.color;
              ctx.fillRect(-c.size / 2, -c.size * 0.3, c.size, c.size * 0.6);
              ctx.restore();
            }
          });
        }

        ctx.restore();

        if (scene.type !== 'finale') {
          ctx.fillStyle = 'rgba(154,142,132,0.72)';
          ctx.font = '500 13px Georgia, serif';
          ctx.textAlign = 'right';
          ctx.fillText('re:2026.', WIDTH - 42, HEIGHT - 28);
        }
      }

      const startTime = performance.now();
      const offsets = [];
      let acc = 0;
      for (const s of scenes) { offsets.push(acc); acc += s.duration; }

      await new Promise((resolve, reject) => {
        function tick(now) {
          if (cancelled) { reject(new Error('CANCELLED')); return; }
          const elapsed = now - startTime;
          if (elapsed >= totalMs) {
            if (onProgress) onProgress({ percent: 100, label: 'Finalizing video…', elapsedMs: totalMs, totalMs });
            resolve();
            return;
          }
          let si = scenes.length - 1;
          for (let i = 0; i < scenes.length; i++) {
            if (elapsed >= offsets[i] && elapsed < offsets[i] + scenes[i].duration) { si = i; break; }
          }
          if (si !== activeSceneIdx) activateSceneMedia(si, scenes[si]);
          const scene = scenes[si];
          const t = Math.max(0, Math.min(1, (elapsed - offsets[si]) / scene.duration));
          renderScene(scene, t);
          if (onProgress) {
            onProgress({
              percent: Math.min(99, 14 + Math.round((elapsed / totalMs) * 85)),
              label: scene.label,
              elapsedMs: elapsed,
              totalMs,
            });
          }
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
      });

      if (mediaRecorder.state !== 'inactive') mediaRecorder.stop();
      const blob = await stopPromise;
      cleanupAudio();
      cleanupVideos();
      return {
        blob,
        url: URL.createObjectURL(blob),
        ext: format.ext,
        mimeType: blob.type || format.mimeType,
        fileName: `re2026-journey.${format.ext}`,
        durationMs: totalMs,
        failedMedia,
        videosIncluded: videoCache.size,
      };
    })();

    promise.catch(() => {
      cancelAnimationFrame(rafId);
      cleanupAudio();
      cleanupVideos();
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        try { mediaRecorder.stop(); } catch (_) {}
      }
    });

    return {
      promise,
      cancel() {
        cancelled = true;
        cancelAnimationFrame(rafId);
        cleanupAudio();
        cleanupVideos();
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
          try { mediaRecorder.stop(); } catch (_) {}
        }
      },
    };
  }

  window.RE2026VideoExporter = {
    getSupportedFormats,
    recordRecapVideo,
    buildScenes,
  };
})();
