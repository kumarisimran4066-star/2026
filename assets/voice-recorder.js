/**
 * re:2026 — Voice Note Recorder & Editorial Audio Player Module
 * Supports:
 *  - Start / Pause / Resume / Stop live recording via MediaRecorder
 *  - Listen-before-saving preview with custom waveform audio player
 *  - Delete & re-record
 *  - Upload existing audio files (mp3, wav, m4a, ogg, webm)
 *  - Graceful handling of file:// restrictions, denied permissions, & unsupported browsers
 */
(function () {
  function fmtTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function escapeAttr(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function getSupportedMimeType() {
    if (!window.MediaRecorder) return '';
    const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (const c of candidates) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(c)) return c;
    }
    return '';
  }

  function checkSupport() {
    const isFile = window.location.protocol === 'file:';
    const hasApi = Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    return { isFile, hasApi, secure: window.isSecureContext };
  }

  // Deterministic gentle waveform heights so bars look editorial and organic
  function barHeights(seedStr, count) {
    let seed = 0;
    for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) % 997;
    const heights = [];
    for (let i = 0; i < count; i++) {
      seed = (seed * 37 + 17) % 100;
      const wave = 28 + Math.round(Math.sin(i * 0.65) * 18 + (seed % 42));
      heights.push(Math.max(20, Math.min(96, wave)));
    }
    return heights;
  }

  /**
   * Renders a beautiful custom editorial audio player DOM node.
   * Works identically in Creator Mode and Full-Screen Viewer Mode.
   */
  function createAudioPlayer(note) {
    const wrap = document.createElement('div');
    wrap.className = 'voice-player';

    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = note.src || '';

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'voice-player-play';
    playBtn.setAttribute('aria-label', `Play ${note.name || 'voice note'}`);
    playBtn.innerHTML = playIconSvg();

    const body = document.createElement('div');
    body.className = 'voice-player-body';

    const top = document.createElement('div');
    top.className = 'voice-player-top';

    const title = document.createElement('span');
    title.className = 'voice-player-title';
    title.textContent = note.name || 'Voice Note';

    const time = document.createElement('span');
    time.className = 'voice-player-time';
    const initialDur = note.duration ? fmtTime(note.duration) : '0:00';
    time.textContent = `0:00 / ${initialDur}`;

    top.appendChild(title);
    top.appendChild(time);

    const waveRow = document.createElement('div');
    waveRow.className = 'voice-wave-row';
    const bars = [];
    const heights = barHeights(note.id || note.name || 're2026', 28);
    heights.forEach((h) => {
      const b = document.createElement('div');
      b.className = 'voice-bar';
      b.style.height = `${h}%`;
      waveRow.appendChild(b);
      bars.push(b);
    });

    function updateProgress() {
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : note.duration || 0;
      const cur = audio.currentTime || 0;
      const ratio = dur > 0 ? Math.min(1, cur / dur) : 0;
      const activeCount = Math.floor(ratio * bars.length);
      bars.forEach((b, idx) => b.classList.toggle('active', idx < activeCount));
      time.textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
    }

    waveRow.addEventListener('click', (e) => {
      const rect = waveRow.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
      if (dur > 0) {
        audio.currentTime = ratio * dur;
        updateProgress();
      }
    });

    audio.addEventListener('loadedmetadata', updateProgress);
    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('ended', () => {
      playBtn.innerHTML = playIconSvg();
      audio.currentTime = 0;
      updateProgress();
    });

    playBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!note.src) return;
      if (audio.paused) {
        // Pause any other playing voice notes globally
        document.querySelectorAll('audio.__re26_vn').forEach((el) => {
          if (el !== audio) el.pause();
        });
        audio.play().then(() => {
          playBtn.innerHTML = pauseIconSvg();
        }).catch(() => {});
      } else {
        audio.pause();
        playBtn.innerHTML = playIconSvg();
      }
    });

    audio.addEventListener('pause', () => {
      playBtn.innerHTML = playIconSvg();
    });
    audio.className = '__re26_vn';

    body.appendChild(top);
    body.appendChild(waveRow);
    wrap.appendChild(playBtn);
    wrap.appendChild(body);
    wrap.appendChild(audio);
    return wrap;
  }

  function playIconSvg() {
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
  }
  function pauseIconSvg() {
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
  }

  /**
   * Mounts a full interactive Voice Note Recorder widget into `container`.
   * Calls `onSave({ id, name, blob, src, duration, source })` when user confirms Save,
   * and `onRemove(id)` when user removes an existing saved note from `notes`.
   */
  function mountRecorderWidget(container, options) {
    const { notes, onSave, onRemove, label = 'Voice Notes' } = options;

    let status = 'idle'; // idle | recording | paused | preview
    let recorder = null;
    let stream = null;
    let chunks = [];
    let seconds = 0;
    let timerId = null;
    let previewBlob = null;
    let previewUrl = '';
    let previewName = '';
    let notice = '';

    const support = checkSupport();

    function cleanupStream() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
      }
    }

    function clearPreview() {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewBlob = null;
      previewUrl = '';
      previewName = '';
    }

    async function startRecording() {
      notice = '';
      if (!support.hasApi) {
        notice = support.isFile
          ? 'Live microphone recording requires HTTPS or a supported browser context. When opened directly via file://, browsers may block mic access — you can upload an audio file anytime below, and live recording works automatically once deployed to HTTPS.'
          : 'Your browser does not support MediaRecorder voice recording. You can still upload an existing MP3, WAV, M4A, or OGG voice note below.';
        render();
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mimeType = getSupportedMimeType();
        recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
        chunks = [];
        seconds = 0;

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onstop = () => {
          const type = (recorder && recorder.mimeType) || 'audio/webm';
          previewBlob = new Blob(chunks, { type });
          previewUrl = URL.createObjectURL(previewBlob);
          previewName = `Voice note (${fmtTime(seconds)})`;
          status = 'preview';
          cleanupStream();
          render();
        };

        recorder.start(200);
        status = 'recording';
        timerId = setInterval(() => {
          seconds += 1;
          const clock = container.querySelector('[data-rec-clock]');
          if (clock) clock.textContent = fmtTime(seconds);
        }, 1000);
        render();
      } catch (err) {
        cleanupStream();
        if (err && err.name === 'NotAllowedError') {
          notice = 'Microphone permission was denied. Allow microphone access in your browser settings to record, or upload an existing audio file instead.';
        } else if (err && err.name === 'NotFoundError') {
          notice = 'No microphone was detected on this device. You can upload an existing audio file instead.';
        } else if (support.isFile) {
          notice = 'This browser blocked microphone access on a file:// URL. Upload an audio file now, and live recording will work cleanly once hosted on HTTPS.';
        } else {
          notice = 'Could not start microphone recording. You can upload an existing audio file instead.';
        }
        status = 'idle';
        render();
      }
    }

    function pauseRecording() {
      if (recorder && recorder.state === 'recording') {
        recorder.pause();
        if (timerId) {
          clearInterval(timerId);
          timerId = null;
        }
        status = 'paused';
        render();
      }
    }

    function resumeRecording() {
      if (recorder && recorder.state === 'paused') {
        recorder.resume();
        timerId = setInterval(() => {
          seconds += 1;
          const clock = container.querySelector('[data-rec-clock]');
          if (clock) clock.textContent = fmtTime(seconds);
        }, 1000);
        status = 'recording';
        render();
      }
    }

    function stopRecording() {
      if (recorder && (recorder.state === 'recording' || recorder.state === 'paused')) {
        recorder.stop();
      } else {
        cleanupStream();
        status = 'idle';
        render();
      }
    }

    function handleUploadFile(file) {
      if (!file) return;
      notice = '';
      clearPreview();
      previewBlob = file;
      previewUrl = URL.createObjectURL(file);
      previewName = file.name.replace(/\.[^.]+$/, '') || 'Uploaded Voice Note';
      status = 'preview';
      render();
    }

    async function savePreview() {
      if (!previewBlob) return;
      const input = container.querySelector('[data-preview-name]');
      const finalName = (input && input.value.trim()) || previewName || 'Voice Note';
      await onSave({
        blob: previewBlob,
        name: finalName,
        duration: seconds || 0,
        source: status === 'preview' && chunks.length ? 'recorded' : 'uploaded',
      });
      chunks = [];
      seconds = 0;
      clearPreview();
      status = 'idle';
      render();
    }

    function discardPreview() {
      chunks = [];
      seconds = 0;
      clearPreview();
      status = 'idle';
      render();
    }

    function render() {
      container.innerHTML = '';
      container.className = 'recorder-box';

      // Head bar
      const head = document.createElement('div');
      head.className = 'recorder-head';

      const titleEl = document.createElement('span');
      titleEl.className = 'recorder-title';
      titleEl.innerHTML = `🎙 ${escapeAttr(label)} (${notes.length})`;

      const ctrls = document.createElement('div');
      ctrls.className = 'recorder-controls';

      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'audio/*';
      fileInput.className = 'hidden';
      fileInput.addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        if (f) handleUploadFile(f);
        e.target.value = '';
      });

      if (status === 'idle') {
        const recBtn = document.createElement('button');
        recBtn.type = 'button';
        recBtn.className = 'btn btn-sm btn-primary';
        recBtn.textContent = '● Record Voice Note';
        recBtn.addEventListener('click', startRecording);

        const upBtn = document.createElement('button');
        upBtn.type = 'button';
        upBtn.className = 'btn btn-sm btn-cream';
        upBtn.textContent = '↑ Upload Audio';
        upBtn.addEventListener('click', () => fileInput.click());

        ctrls.appendChild(recBtn);
        ctrls.appendChild(upBtn);
      }

      head.appendChild(titleEl);
      head.appendChild(ctrls);
      container.appendChild(head);
      container.appendChild(fileInput);

      // HTTPS / permission notice
      if (notice) {
        const n = document.createElement('div');
        n.className = 'rec-notice';
        n.textContent = notice;
        container.appendChild(n);
      }

      // Live recording controls (Pause / Resume / Stop)
      if (status === 'recording' || status === 'paused') {
        const live = document.createElement('div');
        live.className = 'rec-live-bar';

        const left = document.createElement('div');
        left.style.display = 'flex';
        left.style.alignItems = 'center';
        left.style.gap = '10px';
        left.innerHTML = `<span class="rec-dot ${status === 'paused' ? 'paused' : ''}"></span>
          <strong style="font-size:13px">${status === 'paused' ? 'Paused' : 'Recording'}</strong>
          <span class="mono" style="font-size:12.5px" data-rec-clock>${fmtTime(seconds)}</span>`;

        const right = document.createElement('div');
        right.style.display = 'flex';
        right.style.gap = '6px';

        if (status === 'recording') {
          const pauseBtn = document.createElement('button');
          pauseBtn.type = 'button';
          pauseBtn.className = 'btn btn-sm btn-secondary';
          pauseBtn.textContent = 'Pause';
          pauseBtn.addEventListener('click', pauseRecording);
          right.appendChild(pauseBtn);
        } else {
          const resumeBtn = document.createElement('button');
          resumeBtn.type = 'button';
          resumeBtn.className = 'btn btn-sm btn-primary';
          resumeBtn.textContent = 'Resume';
          resumeBtn.addEventListener('click', resumeRecording);
          right.appendChild(resumeBtn);
        }

        const stopBtn = document.createElement('button');
        stopBtn.type = 'button';
        stopBtn.className = 'btn btn-sm btn-ink';
        stopBtn.textContent = '■ Stop & Preview';
        stopBtn.addEventListener('click', stopRecording);
        right.appendChild(stopBtn);

        live.appendChild(left);
        live.appendChild(right);
        container.appendChild(live);
      }

      // Listen-before-saving preview
      if (status === 'preview' && previewUrl) {
        const prev = document.createElement('div');
        prev.className = 'rec-preview';

        const cap = document.createElement('div');
        cap.style.fontSize = '11.5px';
        cap.style.fontFamily = 'var(--font-mono)';
        cap.style.color = 'var(--terracotta)';
        cap.textContent = 'LISTEN BEFORE SAVING';
        prev.appendChild(cap);

        prev.appendChild(
          createAudioPlayer({
            id: 'preview-tmp',
            name: previewName,
            src: previewUrl,
            duration: seconds,
          })
        );

        const actions = document.createElement('div');
        actions.className = 'rec-preview-actions';

        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.className = 'rec-preview-name';
        nameInput.value = previewName;
        nameInput.placeholder = 'Name this voice note...';
        nameInput.setAttribute('data-preview-name', '');

        const btnGroup = document.createElement('div');
        btnGroup.style.display = 'flex';
        btnGroup.style.gap = '6px';

        const reBtn = document.createElement('button');
        reBtn.type = 'button';
        reBtn.className = 'btn btn-sm btn-cream';
        reBtn.textContent = 'Delete & Re-record';
        reBtn.addEventListener('click', () => {
          discardPreview();
          startRecording();
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-sm btn-secondary';
        delBtn.textContent = 'Discard';
        delBtn.addEventListener('click', discardPreview);

        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'btn btn-sm btn-primary';
        saveBtn.textContent = 'Save Voice Note';
        saveBtn.addEventListener('click', savePreview);

        btnGroup.appendChild(reBtn);
        btnGroup.appendChild(delBtn);
        btnGroup.appendChild(saveBtn);
        actions.appendChild(nameInput);
        actions.appendChild(btnGroup);
        prev.appendChild(actions);
        container.appendChild(prev);
      }

      // Existing saved notes
      if (notes.length > 0) {
        const list = document.createElement('div');
        list.style.display = 'flex';
        list.style.flexDirection = 'column';
        list.style.gap = '8px';

        notes.forEach((n) => {
          const row = document.createElement('div');
          row.className = 'voice-chip-item';
          row.appendChild(createAudioPlayer(n));

          const rm = document.createElement('button');
          rm.type = 'button';
          rm.className = 'icon-btn danger';
          rm.title = 'Delete voice note';
          rm.innerHTML = '✕';
          rm.addEventListener('click', () => {
            onRemove(n.id);
          });
          row.appendChild(rm);
          list.appendChild(row);
        });
        container.appendChild(list);
      }
    }

    render();

    return {
      destroy() {
        cleanupStream();
        clearPreview();
      },
      refresh(newNotes) {
        options.notes = newNotes;
        render();
      },
    };
  }

  window.RE2026VoiceRecorder = {
    createAudioPlayer,
    mountRecorderWidget,
    fmtTime,
    checkSupport,
  };
})();
