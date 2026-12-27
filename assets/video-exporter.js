/**
 * re:2026 — Real Browser Video Export Module (MediaRecorder + Canvas Stream)
 *
 * Records a genuine cinematic 1280×720 movie of the entire 2026 recap:
 *  - Opening title screen & photo collage
 *  - Monthly chapters, photos, captions & smooth Ken Burns transitions
 *  - Shared monthly diary entries
 *  - Best of 2026 highlights
 *  - Lessons of the Year
 *  - Personal Letters (animated reveal)
 *  - Goodbye 2026 → Thank you → Hello 2027 finale with gentle particles & confetti
 *  - Mixes selected background music (uploaded audio or ambient tape) when permitted
 *
 * Format honesty:
 *  - Prefers WebM (VP9/VP8 + Opus).
 *  - Offers MP4 only when `MediaRecorder.isTypeSupported` reports real MP4 support.
 *  - Never outputs a fake or empty video file.
 *  - Detects file:// canvas-taint SecurityError gracefully and explains clearly.
 */
(function () {
  const WIDTH = 1280;
  const HEIGHT = 720;
  const FPS = 30;

  const COLORS = {
    cream: '#F8F4EE',
    paper: '#FFFFFF',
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

  function stripHtml(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = String(html || '');
    return (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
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

  function drawCoverImage(ctx, img, x, y, w, h, zoom) {
    const z = zoom || 1;
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const ir = iw / ih;
    const br = w / h;
    let sw = iw, sh = ih, sx = 0, sy = 0;
    if (ir > br) {
      sw = ih * br;
      sx = (iw - sw) / 2;
    } else {
      sh = iw / br;
      sy = (ih - sh) / 2;
    }
    const zw = sw / z;
    const zh = sh / z;
    sx += (sw - zw) / 2;
    sy += (sh - zh) / 2;
    ctx.drawImage(img, sx, sy, zw, zh, x, y, w, h);
  }

  function loadImageSafe(src) {
    return new Promise((resolve) => {
      if (!src) { resolve(null); return; }
      const img = new Image();
      if (/^https?:\/\//i.test(src)) img.crossOrigin = 'anonymous';
      const timer = setTimeout(() => resolve(null), 5000);
      img.onload = () => { clearTimeout(timer); resolve(img); };
      img.onerror = () => { clearTimeout(timer); resolve(null); };
      img.src = src;
    });
  }

  function isCanvasTainted(canvas) {
    try {
      canvas.toDataURL('image/png');
      return false;
    } catch (_) {
      return true;
    }
  }

  /**
   * Builds the ordered storyboard scenes from the user's recap state.
   */
  function buildScenes(state) {
    const scenes = [];

    const st = state.siteText || {};
    // 1. Opening Title Scene
    scenes.push({
      type: 'hero',
      label: 'Opening Title',
      duration: 3800,
      title: st.heroTitle || 'Every Story Deserves to Be Remembered.',
      subtitle: st.heroSubtitle || 'A little space for your memories, your people, and everything that made your year special.',
      images: (state.heroCollage || []).slice(0, 4).map((h) => h.src),
    });

    // 2. Monthly Chapters (memories + shared diaries)
    const months = (state.months || []).filter(
      (m) => !m.skipped && ((m.memories && m.memories.length > 0) || (m.diary && m.diary.visibility === 'shared'))
    );
    months.forEach((m) => {
      (m.memories || []).forEach((mem) => {
        const firstImg = (mem.media || []).find((x) => x.type === 'image' && x.src);
        scenes.push({
          type: 'memory',
          label: `${m.name} — ${mem.title}`,
          duration: 4000,
          monthTag: `${m.name.toUpperCase()} 2026`,
          season: m.season || '',
          date: mem.date || '',
          title: mem.title || m.name,
          description: mem.description || '',
          caption: firstImg ? firstImg.caption || '' : '',
          image: firstImg ? firstImg.src : '',
          hasVoice: Boolean(mem.voiceNotes && mem.voiceNotes.length > 0),
        });
      });

      if (m.diary && m.diary.visibility === 'shared') {
        const text = stripHtml(m.diary.contentHtml);
        if (text) {
          scenes.push({
            type: 'diary',
            label: `${m.name} Diary`,
            duration: 4200,
            monthTag: `${m.name.toUpperCase()} DIARY`,
            title: m.diary.title || `${m.name} Reflections`,
            body: text,
          });
        }
      }
    });

    // 3. Best of 2026 Highlights
    (state.bestOf || []).forEach((cat) => {
      (cat.entries || []).slice(0, 2).forEach((e) => {
        scenes.push({
          type: 'best',
          label: `Best of 2026 — ${cat.label}`,
          duration: 3200,
          category: cat.label,
          title: e.title || cat.label,
          description: e.description || '',
          image: e.image || '',
        });
      });
    });

    // 4. Lessons of the Year
    const filledLessons = (state.lessons || []).filter((l) => l.answer && l.answer.trim());
    if (filledLessons.length > 0) {
      filledLessons.slice(0, 4).forEach((l, idx) => {
        scenes.push({
          type: 'lesson',
          label: `Lesson ${idx + 1}`,
          duration: 3400,
          eyebrow: 'LESSONS OF 2026',
          prompt: l.prompt,
          answer: l.answer,
        });
      });
    }

    // 5. Personal Letters
    (state.letters || []).forEach((lt) => {
      const body = stripHtml(lt.bodyHtml);
      scenes.push({
        type: 'letter',
        label: `Letter to ${lt.recipientName}`,
        duration: 4600,
        recipient: `${lt.recipientName} (${lt.recipientType})`,
        title: lt.title || 'A letter from my heart',
        body: body || 'Thank you for every little moment this year.',
        image: lt.photos && lt.photos[0] ? lt.photos[0].src : '',
      });
    });

    // 6. Cinematic Finale Sequence
    const finBg = (state.finale && state.finale.backgroundImage) || 'images/finale-horizon.jpg';
    const finMsg = (state.finale && state.finale.closingMessage) || st.finaleClosingMessage || '';
    scenes.push({ type: 'finale', label: st.finaleGoodbye || 'Goodbye, 2026.', duration: 2500, phase: 0, image: finBg, message: '', text: st.finaleGoodbye || 'Goodbye, 2026.' });
    scenes.push({ type: 'finale', label: st.finaleGratitude || 'Thank you', duration: 2600, phase: 1, image: finBg, message: '', text: st.finaleGratitude || 'Thank you for every little moment.' });
    scenes.push({ type: 'finale', label: st.finaleHello || 'Hello, 2027!', duration: 4000, phase: 2, image: finBg, message: finMsg, text: st.finaleHello || 'Hello, 2027!', pre: st.finalePre || 'Goodbye, 2026 — thank you for every little moment.' });

    return scenes;
  }

  /**
   * Starts recording a real WebM/MP4 movie.
   * Returns a controller `{ cancel() }` and resolves with `{ blob, ext, mimeType, durationMs, fileName }`.
   */
  function recordRecapVideo(options) {
    const { state, format, includeMusic, track, allowPhotos = true, onProgress } = options;

    let cancelled = false;
    let mediaRecorder = null;
    let audioCtx = null;
    let audioEl = null;
    let ambInterval = null;
    let rafId = 0;

    function cleanupAudio() {
      if (ambInterval) { clearInterval(ambInterval); ambInterval = null; }
      if (audioEl) {
        try { audioEl.pause(); audioEl.src = ''; } catch (_) {}
        audioEl = null;
      }
      if (audioCtx) {
        try { audioCtx.close().catch(() => {}); } catch (_) {}
        audioCtx = null;
      }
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

      const scenes = buildScenes(state);
      const totalMs = scenes.reduce((sum, s) => sum + s.duration, 0);

      // Preload scene images cleanly
      const imgCache = new Map();
      let taintBlocked = false;

      if (allowPhotos) {
        const urls = new Set();
        scenes.forEach((s) => {
          if (s.image) urls.add(s.image);
          if (Array.isArray(s.images)) s.images.forEach((u) => { if (u) urls.add(u); });
        });
        let loadedCount = 0;
        const arr = Array.from(urls);
        for (const u of arr) {
          if (cancelled) throw new Error('CANCELLED');
          loadedCount += 1;
          if (onProgress) {
            onProgress({ percent: Math.round((loadedCount / Math.max(1, arr.length)) * 8), label: 'Preparing photos…', elapsedMs: 0, totalMs });
          }
          const img = await loadImageSafe(u);
          if (img) {
            // Test if drawing this image taints the canvas (common under strict file:// security)
            const testCanvas = document.createElement('canvas');
            testCanvas.width = 4; testCanvas.height = 4;
            const tctx = testCanvas.getContext('2d');
            try {
              tctx.drawImage(img, 0, 0, 4, 4);
              if (isCanvasTainted(testCanvas)) {
                taintBlocked = true;
              } else {
                imgCache.set(u, img);
              }
            } catch (_) {
              taintBlocked = true;
            }
          }
        }
        if (taintBlocked && imgCache.size === 0 && window.location.protocol === 'file:') {
          throw new Error(
            'TAINTED_LOCAL_FILE: Browser security restrictions on file:/// URLs blocked reading local image pixels into a recorded video. Deploy your website to HTTPS for full photo+music video export, or choose "Export Typography-Only Video" below.'
          );
        }
      }

      // Build MediaStream from canvas
      const stream = canvas.captureStream(FPS);

      // Optional audio mixing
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
              // Gentle ambient chords mixed cleanly into the video!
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
                  osc.connect(g);
                  g.connect(master);
                  osc.start(now);
                  osc.stop(now + 5.1);
                });
              };
              playChord();
              ambInterval = setInterval(playChord, 4600);
            }

            dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
          }
        } catch (_) {
          // Proceed silently without audio if blocked
          cleanupAudio();
        }
      }

      // Prepare MediaRecorder
      const chunks = [];
      try {
        mediaRecorder = new MediaRecorder(stream, {
          mimeType: format.mimeType,
          videoBitsPerSecond: 3200000,
        });
      } catch (_) {
        mediaRecorder = new MediaRecorder(stream);
      }

      const stopPromise = new Promise((resolve, reject) => {
        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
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

      // Draw helper for each scene
      function renderScene(scene, t) {
        // Warm cream background
        ctx.fillStyle = COLORS.cream;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        const grad = ctx.createRadialGradient(WIDTH * 0.18, HEIGHT * 0.15, 20, WIDTH * 0.18, HEIGHT * 0.15, 580);
        grad.addColorStop(0, 'rgba(230,199,175,0.38)');
        grad.addColorStop(1, 'rgba(248,244,238,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Smooth fade in/out envelope
        const fadeIn = Math.min(1, t / 0.14);
        const fadeOut = Math.min(1, (1 - t) / 0.14);
        const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
        const slideY = (1 - Math.min(1, t / 0.18)) * 22;

        ctx.save();
        ctx.globalAlpha = scene.type === 'finale' ? 1 : alpha;

        if (scene.type === 'hero') {
          ctx.fillStyle = COLORS.terracotta;
          ctx.font = '600 22px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText('re:2026.', WIDTH / 2, 130 + slideY);

          ctx.fillStyle = COLORS.ink;
          ctx.font = '400 64px Georgia, serif';
          ctx.fillText(scene.title, WIDTH / 2, 222 + slideY);

          ctx.fillStyle = COLORS.inkSoft;
          ctx.font = '400 22px system-ui, sans-serif';
          ctx.fillText(scene.subtitle, WIDTH / 2, 272 + slideY);

          // 4 mini polaroids
          const imgs = (scene.images || []).map((u) => imgCache.get(u)).filter(Boolean);
          const count = imgs.length;
          if (count > 0) {
            const cardW = 200, cardH = 240, gap = 28;
            const totalW = count * cardW + (count - 1) * gap;
            const startX = (WIDTH - totalW) / 2;
            imgs.forEach((im, i) => {
              const cx = startX + i * (cardW + gap) + cardW / 2;
              const cy = 470 + (i % 2 === 0 ? -8 : 12) + slideY;
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate((i % 2 === 0 ? -1 : 1) * 0.035);
              ctx.fillStyle = COLORS.paper;
              ctx.shadowColor = 'rgba(57,51,47,0.14)';
              ctx.shadowBlur = 24;
              ctx.shadowOffsetY = 10;
              drawRoundedRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 20);
              ctx.fill();
              ctx.shadowBlur = 0;
              ctx.save();
              drawRoundedRect(ctx, -cardW / 2 + 10, -cardH / 2 + 10, cardW - 20, cardH - 20, 14);
              ctx.clip();
              drawCoverImage(ctx, im, -cardW / 2 + 10, -cardH / 2 + 10, cardW - 20, cardH - 20, 1 + t * 0.06);
              ctx.restore();
              ctx.restore();
            });
          } else {
            ctx.fillStyle = COLORS.sand;
            ctx.fillRect(WIDTH / 2 - 48, 340, 96, 2);
            ctx.fillStyle = COLORS.inkFaint;
            ctx.font = 'italic 24px Georgia, serif';
            ctx.fillText('A year worth remembering.', WIDTH / 2, 410);
          }
        } else if (scene.type === 'memory') {
          const im = imgCache.get(scene.image);
          if (im) {
            // Left photo card with Ken Burns zoom
            ctx.save();
            ctx.fillStyle = COLORS.paper;
            ctx.shadowColor = 'rgba(57,51,47,0.12)';
            ctx.shadowBlur = 28;
            drawRoundedRect(ctx, 72, 108, 608, 490, 26);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.save();
            drawRoundedRect(ctx, 84, 120, 584, 466, 20);
            ctx.clip();
            drawCoverImage(ctx, im, 84, 120, 584, 466, 1.0 + t * 0.08);
            ctx.restore();
            if (scene.caption) {
              ctx.fillStyle = COLORS.inkSoft;
              ctx.font = 'italic 16px Georgia, serif';
              ctx.textAlign = 'center';
              ctx.fillText(`“${scene.caption.slice(0, 74)}”`, 376, 634);
            }
            ctx.restore();

            // Right story text
            ctx.textAlign = 'left';
            ctx.fillStyle = COLORS.terracotta;
            ctx.font = '500 14px monospace';
            ctx.fillText(scene.monthTag + (scene.date ? ` · ${scene.date}` : ''), 736, 196 + slideY);

            ctx.fillStyle = COLORS.ink;
            ctx.font = '400 42px Georgia, serif';
            const tLines = wrapLines(ctx, scene.title, 470, 3);
            tLines.forEach((ln, i) => ctx.fillText(ln, 736, 256 + i * 52 + slideY));

            const dStart = 256 + tLines.length * 52 + 20;
            ctx.fillStyle = COLORS.inkSoft;
            ctx.font = '400 20px system-ui, sans-serif';
            const dLines = wrapLines(ctx, scene.description, 470, 6);
            dLines.forEach((ln, i) => ctx.fillText(ln, 736, dStart + i * 31 + slideY));

            if (scene.hasVoice) {
              ctx.fillStyle = COLORS.terracotta;
              ctx.font = '500 14px system-ui, sans-serif';
              ctx.fillText('♪ Includes attached voice note', 736, Math.min(600, dStart + dLines.length * 31 + 36));
            }
          } else {
            // Centered typographic memory card
            ctx.textAlign = 'center';
            ctx.fillStyle = COLORS.terracotta;
            ctx.font = '500 15px monospace';
            ctx.fillText(scene.monthTag, WIDTH / 2, 230 + slideY);
            ctx.fillStyle = COLORS.ink;
            ctx.font = '400 54px Georgia, serif';
            wrapLines(ctx, scene.title, 900, 2).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, 304 + i * 64 + slideY));
            ctx.fillStyle = COLORS.inkSoft;
            ctx.font = '400 22px system-ui, sans-serif';
            wrapLines(ctx, scene.description, 820, 4).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, 430 + i * 36 + slideY));
          }
        } else if (scene.type === 'diary' || scene.type === 'lesson') {
          ctx.fillStyle = COLORS.paper;
          ctx.shadowColor = 'rgba(57,51,47,0.10)';
          ctx.shadowBlur = 32;
          drawRoundedRect(ctx, 180, 110, 920, 500, 32);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = COLORS.border;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = COLORS.terracotta;
          ctx.font = '500 14px monospace';
          ctx.fillText(scene.type === 'diary' ? scene.monthTag : scene.eyebrow, WIDTH / 2, 186 + slideY);

          ctx.fillStyle = COLORS.ink;
          ctx.font = '400 40px Georgia, serif';
          const heading = scene.type === 'diary' ? scene.title : scene.prompt;
          const hLines = wrapLines(ctx, heading, 780, 2);
          hLines.forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, 248 + i * 50 + slideY));

          ctx.fillStyle = COLORS.sand;
          ctx.fillRect(WIDTH / 2 - 42, 268 + hLines.length * 46, 84, 2);

          ctx.fillStyle = COLORS.inkSoft;
          ctx.font = 'italic 24px Georgia, serif';
          const bodyText = scene.type === 'diary' ? scene.body : scene.answer;
          wrapLines(ctx, bodyText, 760, 6).forEach((ln, i) =>
            ctx.fillText(ln, WIDTH / 2, 326 + hLines.length * 46 + i * 38 + slideY)
          );
        } else if (scene.type === 'best') {
          const im = imgCache.get(scene.image);
          ctx.textAlign = 'center';
          ctx.fillStyle = COLORS.terracotta;
          ctx.font = '500 14px monospace';
          ctx.fillText(`BEST OF 2026 · ${scene.category.toUpperCase()}`, WIDTH / 2, 92 + slideY);
          if (im) {
            ctx.save();
            drawRoundedRect(ctx, 290, 122, 700, 380, 26);
            ctx.clip();
            drawCoverImage(ctx, im, 290, 122, 700, 380, 1.0 + t * 0.07);
            ctx.restore();
            ctx.fillStyle = COLORS.ink;
            ctx.font = '400 42px Georgia, serif';
            ctx.fillText(scene.title, WIDTH / 2, 562 + slideY);
            ctx.fillStyle = COLORS.inkSoft;
            ctx.font = '400 19px system-ui, sans-serif';
            wrapLines(ctx, scene.description, 740, 2).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, 608 + i * 28 + slideY));
          } else {
            ctx.fillStyle = COLORS.ink;
            ctx.font = '400 54px Georgia, serif';
            ctx.fillText(scene.title, WIDTH / 2, 330 + slideY);
            ctx.fillStyle = COLORS.inkSoft;
            ctx.font = '400 22px system-ui, sans-serif';
            wrapLines(ctx, scene.description, 740, 3).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, 396 + i * 34 + slideY));
          }
        } else if (scene.type === 'letter') {
          ctx.fillStyle = '#EFE5D8';
          drawRoundedRect(ctx, 160, 88, 960, 544, 30);
          ctx.fill();
          ctx.fillStyle = COLORS.paper;
          drawRoundedRect(ctx, 188, 114, 904, 492, 24);
          ctx.fill();

          ctx.textAlign = 'left';
          ctx.fillStyle = COLORS.terracotta;
          ctx.font = '500 13px monospace';
          ctx.fillText(`A LETTER TO ${scene.recipient.toUpperCase()}`, 246, 178 + slideY);

          ctx.fillStyle = COLORS.ink;
          ctx.font = '400 38px Georgia, serif';
          ctx.fillText(scene.title, 246, 234 + slideY);

          ctx.fillStyle = COLORS.inkSoft;
          ctx.font = 'italic 21px Georgia, serif';
          wrapLines(ctx, scene.body, 780, 7).forEach((ln, i) => ctx.fillText(ln, 246, 294 + i * 35 + slideY));
        } else if (scene.type === 'finale') {
          const im = imgCache.get(scene.image);
          ctx.fillStyle = COLORS.ink;
          ctx.fillRect(0, 0, WIDTH, HEIGHT);
          if (im) {
            drawCoverImage(ctx, im, 0, 0, WIDTH, HEIGHT, 1.0 + t * 0.04);
          }
          ctx.fillStyle = 'rgba(38, 32, 28, 0.56)';
          ctx.fillRect(0, 0, WIDTH, HEIGHT);

          ctx.textAlign = 'center';
          ctx.globalAlpha = alpha;
          if (scene.phase === 0) {
            ctx.fillStyle = COLORS.cream;
            ctx.font = '300 84px Georgia, serif';
            wrapLines(ctx, scene.text || 'Goodbye, 2026.', 1040, 2).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, HEIGHT / 2 + 20 + i * 92 + slideY));
          } else if (scene.phase === 1) {
            ctx.fillStyle = COLORS.cream;
            ctx.font = 'italic 300 58px Georgia, serif';
            wrapLines(ctx, scene.text || 'Thank you for every little moment.', 1040, 2).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, HEIGHT / 2 + 16 + i * 68 + slideY));
          } else {
            if (!confettiSpawned) { confettiSpawned = true; spawnConfetti(); }
            ctx.globalAlpha = 1;
            ctx.fillStyle = COLORS.sand;
            ctx.font = 'italic 26px Georgia, serif';
            ctx.fillText(scene.pre || 'Goodbye, 2026 — thank you for every little moment.', WIDTH / 2, HEIGHT / 2 - 68);
            ctx.fillStyle = COLORS.cream;
            ctx.font = '400 104px Georgia, serif';
            ctx.fillText(scene.text || 'Hello, 2027!', WIDTH / 2, HEIGHT / 2 + 34);
            if (scene.message) {
              ctx.fillStyle = 'rgba(248,244,238,0.88)';
              ctx.font = '300 22px system-ui, sans-serif';
              wrapLines(ctx, scene.message, 740, 2).forEach((ln, i) => ctx.fillText(ln, WIDTH / 2, HEIGHT / 2 + 104 + i * 32));
            }
          }

          // Confetti burst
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

        // Subtle watermark corner
        if (scene.type !== 'finale') {
          ctx.fillStyle = 'rgba(154,142,132,0.7)';
          ctx.font = '500 13px Georgia, serif';
          ctx.textAlign = 'right';
          ctx.fillText('re:2026.', WIDTH - 42, HEIGHT - 30);
        }
      }

      // Animation loop stepping through every scene in real time
      const startTime = performance.now();
      let sceneStartOffsets = [];
      let acc = 0;
      for (const s of scenes) { sceneStartOffsets.push(acc); acc += s.duration; }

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
            if (elapsed >= sceneStartOffsets[i] && elapsed < sceneStartOffsets[i] + scenes[i].duration) { si = i; break; }
          }
          const scene = scenes[si];
          const t = Math.max(0, Math.min(1, (elapsed - sceneStartOffsets[si]) / scene.duration));
          renderScene(scene, t);
          if (onProgress) {
            onProgress({
              percent: Math.min(99, 8 + Math.round((elapsed / totalMs) * 91)),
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
      return {
        blob,
        url: URL.createObjectURL(blob),
        ext: format.ext,
        mimeType: blob.type || format.mimeType,
        fileName: `re2026-journey.${format.ext}`,
        durationMs: totalMs,
      };
    })();

    promise.catch(() => {
      cancelAnimationFrame(rafId);
      cleanupAudio();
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
