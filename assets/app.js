/* ============================================================================
   re:2026 — Your Year, Your Story (Pure Static Vanilla JS)
   Zero build steps · Zero Node/npm · Zero localhost required.
   Double-click index.html to launch directly in any modern browser.
   ============================================================================ */
(function () {
  'use strict';

  const Share = window.RE2026ShareBackend;
  const Voice = window.RE2026VoiceRecorder;
  const VideoExp = window.RE2026VideoExporter;
  const DemoStory = window.RE2026DemoStory;

  const DB_NAME = 're2026_static_vault';
  const DB_VERSION = 1;
  const STATE_STORE = 'state';
  const MEDIA_STORE = 'media';
  const STATE_KEY = 'recap_v2';
  const LS_FALLBACK_KEY = 're2026_static_state_v2';

  const MONTH_META = [
    { name: 'January', shortName: 'Jan', season: 'Winter', prompt: 'Slow mornings, fresh notebooks, and quiet promises.' },
    { name: 'February', shortName: 'Feb', season: 'Winter', prompt: 'Soft light returning, small kindnesses, and warm evenings.' },
    { name: 'March', shortName: 'Mar', season: 'Spring', prompt: 'First hints of warmth and ideas finally taking root.' },
    { name: 'April', shortName: 'Apr', season: 'Spring', prompt: 'Open windows, unexpected detours, and blooming energy.' },
    { name: 'May', shortName: 'May', season: 'Spring', prompt: 'Long golden afternoons and laughter that stayed late.' },
    { name: 'June', shortName: 'Jun', season: 'Summer', prompt: 'Sun-drenched starts, road songs, and lighter baggage.' },
    { name: 'July', shortName: 'Jul', season: 'Summer', prompt: 'Peak summer stillness, salt air, and unhurried days.' },
    { name: 'August', shortName: 'Aug', season: 'Summer', prompt: 'Amber evenings, late dinners, and memories worth framing.' },
    { name: 'September', shortName: 'Sep', season: 'Autumn', prompt: 'A gentle reset, crisp mornings, and new chapters.' },
    { name: 'October', shortName: 'Oct', season: 'Autumn', prompt: 'Falling leaves, wool sweaters, and honest conversations.' },
    { name: 'November', shortName: 'Nov', season: 'Autumn', prompt: 'Gratitude in the ordinary, candlelight, and cozy pauses.' },
    { name: 'December', shortName: 'Dec', season: 'Winter', prompt: 'Looking back gently before stepping into 2027.' },
  ];

  const RECIPIENT_OPTIONS = [
    { value: 'Myself', label: 'Myself' },
    { value: 'Best Friend', label: 'Best Friend' },
    { value: 'Friends', label: 'Friends' },
    { value: 'Partner', label: 'Partner' },
    { value: 'Family', label: 'Family' },
    { value: 'Someone Special', label: 'Someone Special' },
    { value: 'Custom', label: 'Custom recipient' },
  ];

  const DEFAULT_SITE_TEXT = {
    // Hero & Opening (Universal, neutral defaults)
    heroBrandTag: 'Universal Recap Maker',
    heroTitle: 'Every Story Deserves to Be Remembered.',
    heroSubtitle: 'A little space for your memories, your people, and everything that made your year special.',
    heroPrimaryBtn: 'View Story →',
    heroSecondaryBtn: 'Start Editing',
    heroQuote: 'Keep the quiet days too.',
    heroQuoteMeta: 'RECAP EDITION',
    heroScrollHint: 'Scroll to begin',
    // Navigation & Footer
    navMonths: 'Months',
    navBestOf: 'Best Moments',
    navLessons: 'Reflections',
    navLetter: 'Letter',
    navShare: 'Share',
    navViewJourney: 'View Story',
    footerNote: 'Saved privately in your browser',
    // Monthly Recap
    monthsEyebrow: 'Chapter 01 — Chapters & Memories',
    monthsTitle: 'Twelve chapters, folded into one story.',
    monthsSubtitle: 'Upload photos, videos, and voice notes for each memory, write private or shared diaries, or gently skip quiet chapters.',
    monthsEmptyTitleSuffix: 'is still waiting for its story',
    monthsEmptyDesc: 'Add a photo, short video, or voice note — or skip this month if it was simply quiet.',
    monthsAddBtn: '＋ Add Memory',
    monthsDiaryBtn: 'Write My Monthly Diary ✍️',
    monthsSkipBtn: 'Skip Month',
    // Best of 2026
    bestEyebrow: 'Chapter 02 — Highlights',
    bestTitle: 'The little things that made it unforgettable.',
    bestSubtitle: 'Curated keepsakes — click any card to read, add multiple favourites, or frame a photo beside the memory.',
    bestEmptyLabel: 'Add a photo & note',
    // Lessons of the Year
    lessonsEyebrow: 'Chapter 03 — Reflections & Prompts',
    lessonsTitle: 'Every chapter leaves us a little wiser.',
    lessonsSubtitle: 'Slow down with guided prompts and leave honest footprints worth revisiting.',
    lessonsIndexLabel: 'Journal Prompts',
    lessonsPlaceholder: 'Take a quiet breath and write whatever comes to mind...',
    lessonsPrevBtn: '← Previous prompt',
    lessonsNextBtn: 'Next prompt →',
    // Letter & Share
    letterEyebrow: 'Chapter 04 — Letter to Someone Special',
    letterTitle: 'A letter from the heart.',
    letterSubtitle: 'Seal a note with photos and a voice memo — click the wax seal to open the envelope and let it unfold.',
    letterSealHint: 'Click seal to open letter',
    letterNewBtn: '＋ Write New Letter',
    shareEyebrow: 'Chapter 05 — Share & Export Your Story',
    shareTitle: 'Share your story, not your editor.',
    shareSubtitle: 'Export a real recap video, save a PDF keepsake, or publish a real HTTPS link.',
    shareCardTitle: 'A Story Worth Remembering',
    // Finale / Ending
    finaleChip: '✦ The Closing Page',
    finaleGoodbye: 'Goodbye, 2026.',
    finaleGratitude: 'Thank you for every little moment.',
    finalePre: 'Goodbye, 2026 — thank you for every little moment.',
    finaleHello: 'Hello, 2027!',
    finaleClosingMessage: 'May the next chapter bring softer mornings, bolder leaps, and people who feel like golden hour.',
    finaleReplayBtn: '↑ Replay Story',
    finaleCelebrationBtn: '↻ Replay Celebration',
    // Viewer Opening
    viewerEyebrow: 're:2026 — A Story in Motion',
    viewerViewStoryBtn: 'View Story →',
    viewerReadQuietlyBtn: 'Read Quietly ↓',
    viewerMusicHint: '♪ Background music starts gently when you click View Story',
  };

  const STORY_TEMPLATES = [
    {
      id: 'friendship',
      icon: '🤝',
      label: 'Friendship Recap',
      desc: 'Inside jokes, road trips, late-night talks, and memories with your favorite people.',
      text: {
        heroBrandTag: 'Friendship Recap',
        heroTitle: 'To All the Laughs We Kept.',
        heroSubtitle: 'A little home for our best moments, inside jokes, photos, and every unforgettable hangout.',
        bestTitle: 'Our favorite moments together.',
        lessonsTitle: 'What our friendship meant this year.',
        letterTitle: 'A note to my favorite people.',
        finaleGoodbye: 'Here is to us.',
        finaleGratitude: 'Thank you for every laugh and late-night call.',
        finaleHello: 'To Many More!',
        finaleClosingMessage: 'Same energy, louder laughs, and even better memories ahead.',
      },
      prompts: [
        'What is the funniest memory we share?',
        'When did you make me laugh the hardest?',
        'What trip or hangout will we always talk about?',
        'What is my favorite thing about our friendship?',
        'A song that instantly reminds me of us:',
        'Something I never thanked you enough for:',
        'What should we definitely do next together?',
      ],
    },
    {
      id: 'school',
      icon: '🎓',
      label: 'School Memories',
      desc: 'Capture classes, friends, campus adventures, achievements, and graduation memories.',
      text: {
        heroBrandTag: 'School Memories',
        heroTitle: 'Hallways, Laughter & Late Nights.',
        heroSubtitle: 'Saving the friendships, wins, chaos, and moments we never want to outgrow.',
        bestTitle: 'The best parts of our school days.',
        lessonsTitle: 'Everything these years taught us.',
        letterTitle: 'A yearbook note from the heart.',
        finaleGoodbye: 'Goodbye to these halls.',
        finaleGratitude: 'Thank you for every class, break, and memory.',
        finaleHello: 'On to Next Chapters!',
        finaleClosingMessage: 'Wherever life takes us next, these memories stay ours forever.',
      },
      prompts: [
        'Most unforgettable day on campus:',
        'A teacher or mentor I will always remember:',
        'Funniest classroom or hallway moment:',
        'My proudest academic or creative win:',
        'Our go-to hangout spot after class:',
        'A habit or lesson I am carrying forward:',
        'A message to my classmates:',
      ],
    },
    {
      id: 'family',
      icon: '🏡',
      label: 'Family Memories',
      desc: 'Gather celebrations, dinners, trips, and everyday moments shared with loved ones.',
      text: {
        heroBrandTag: 'Family Memories',
        heroTitle: 'Home Is Every Story We Share.',
        heroSubtitle: 'A warm collection of our gatherings, traditions, laughter, and quiet moments together.',
        bestTitle: 'Our favorite family moments.',
        lessonsTitle: 'What we are grateful for together.',
        letterTitle: 'A note of love for the family.',
        finaleGoodbye: 'Thank you for this year together.',
        finaleGratitude: 'Grateful for every meal, hug, and story.',
        finaleHello: 'More Memories Ahead!',
        finaleClosingMessage: 'Here is to keeping our table full and our hearts close.',
      },
      prompts: [
        'Favorite family meal or celebration:',
        'A tradition we want to keep forever:',
        'Funniest moment at home this year:',
        'A trip or outing we all loved:',
        'Something we learned from each other:',
        'What I appreciate most about our family:',
        'What we are excited for next year:',
      ],
    },
    {
      id: 'personal',
      icon: '✨',
      label: 'Personal Year Recap',
      desc: 'A quiet editorial journal for your own growth, milestones, photos, and reflections.',
      text: {
        heroBrandTag: 'Personal Year Recap',
        heroTitle: 'Every Story Deserves to Be Remembered.',
        heroSubtitle: 'A little space for your memories, your people, and everything that made your year special.',
      },
      prompts: null,
    },
    {
      id: 'custom',
      icon: '🎨',
      label: 'Custom Story',
      desc: 'Start with clean neutral defaults and customize every single heading, prompt, and note.',
      text: {
        heroBrandTag: 'Custom Story',
        heroTitle: 'Every Story Deserves to Be Remembered.',
        heroSubtitle: 'A little space for your memories, your people, and everything that made your story special.',
        bestTitle: 'Favorite moments and highlights.',
        lessonsTitle: 'Thoughts worth keeping.',
        letterTitle: 'A personal note.',
        finaleGoodbye: 'Thank you for reading.',
        finaleGratitude: 'Every little moment mattered.',
        finaleHello: 'Until Next Time!',
        finaleClosingMessage: 'Write your own ending whenever you are ready.',
      },
      prompts: [
        'What moment started it all?',
        'What surprised you the most?',
        'Who made this story meaningful?',
        'What are you proudest of?',
        'What memory will you revisit first?',
        'What do you want to remember forever?',
        'What comes next?',
      ],
    },
  ];

  function getTxt(source, key) {
    const st = source && source.siteText;
    if (st && typeof st[key] === 'string' && st[key].length > 0) return st[key];
    return DEFAULT_SITE_TEXT[key] || '';
  }

  function createInitialState(templateId) {
    const now = Date.now();
    const tpl = STORY_TEMPLATES.find((t) => t.id === templateId) || STORY_TEMPLATES[3];
    const siteText = Object.assign({}, DEFAULT_SITE_TEXT, tpl.text || {});
    const defaultPrompts = [
      { id: 'les-1', prompt: 'What did I learn this year?', hint: 'Truths that arrived slowly, or all at once.', answer: 'Not everything unfinished is a failure — some things just need a quieter season.' },
      { id: 'les-2', prompt: 'What changed in me?', hint: 'A shift in how you think, love, or spend energy.', answer: '' },
      { id: 'les-3', prompt: 'What am I proud of?', hint: 'Include the quiet wins nobody else clapped for.', answer: '' },
      { id: 'les-4', prompt: 'What was my biggest challenge?', hint: 'What stretched you, and how did you get through it?', answer: '' },
      { id: 'les-5', prompt: 'What would I do differently?', hint: 'With kindness to the version of you who was learning.', answer: '' },
      { id: 'les-6', prompt: 'What do I want to leave behind?', hint: 'Habits, doubts, or weight that does not belong ahead.', answer: '' },
      { id: 'les-7', prompt: 'What do I want to carry into 2027?', hint: 'People, rituals, and feelings worth keeping close.', answer: 'Unrushed dinners, honest phone calls, and the habit of photographing ordinary light.' },
    ];
    const lessons = tpl.prompts
      ? tpl.prompts.map((p, idx) => ({ id: `les-${idx + 1}`, prompt: p, hint: 'Write honestly in your own words.', answer: '' }))
      : defaultPrompts;
    return {
      ownerName: 'My Story',
      storyType: tpl.id,
      siteText,
      heroCollage: [
        { id: 'hc-1', src: 'images/hero-morning.jpg', caption: 'Slow Sunday espresso & blank pages', monthTag: 'JAN 2026' },
        { id: 'hc-2', src: 'images/hero-coast.jpg', caption: 'Golden hour along the sandstone coast', monthTag: 'JUL 2026' },
        { id: 'hc-3', src: 'images/hero-dinner.jpg', caption: 'Candlelight & stories past midnight', monthTag: 'AUG 2026' },
        { id: 'hc-4', src: 'images/dinner-alt.jpg', caption: 'Amber candlelight & rainy Friday talks', monthTag: 'OCT 2026' },
      ],
      months: MONTH_META.map((meta, index) => {
        if (index === 0) {
          return {
            index, ...meta, skipped: false,
            memories: [{
              id: 'mem-jan-1', monthIndex: 0,
              title: 'A quiet start by the east window',
              description: 'Began the year without rushing. Bought a linen notebook, brewed a slow espresso, and wrote down three feelings I wanted more of instead of a rigid list of resolutions.',
              date: '2026-01-12', createdAt: now - 864e5 * 340,
              media: [{ id: 'm-jan-1', type: 'image', src: 'images/hero-morning.jpg', caption: 'Morning shadows on the plaster wall before the city woke up.' }],
              voiceNotes: [],
            }],
            diary: {
              monthIndex: 0,
              title: 'Learning to begin softly',
              contentHtml: '<p>January felt like exhaling after a long sprint. Instead of forcing huge plans, I let myself notice the warmth of morning light and the comfort of small routines.</p><blockquote>“Pace matters more than speed when you want the year to feel like yours.”</blockquote><p>Here is to keeping the rest of 2026 just this intentional.</p>',
              visibility: 'shared',
              updatedAt: now - 864e5 * 330,
            },
          };
        }
        if (index === 6) {
          return {
            index, ...meta, skipped: false,
            memories: [{
              id: 'mem-jul-1', monthIndex: 6,
              title: 'The afternoon we stopped checking the clock',
              description: 'Rented old bicycles along the coastal cliffs and stayed until the sea turned honey-gold. Salt on our shoulders, nowhere urgent to be.',
              date: '2026-07-19', createdAt: now - 864e5 * 160,
              media: [{ id: 'm-jul-1', type: 'image', src: 'images/hero-coast.jpg', caption: 'Overlooking the cove just before sunset.' }],
              voiceNotes: [],
            }],
          };
        }
        if (index === 7) {
          return {
            index, ...meta, skipped: false,
            memories: [{
              id: 'mem-aug-1', monthIndex: 7,
              title: 'Long table under warm string lights',
              description: 'Everyone squeezed around one wooden table with mismatched ceramics and too much sourdough. Laughed until my ribs hurt.',
              date: '2026-08-23', createdAt: now - 864e5 * 125,
              media: [{ id: 'm-aug-1', type: 'image', src: 'images/hero-dinner.jpg', caption: 'Still my favourite evening of the whole summer.' }],
              voiceNotes: [],
            }],
          };
        }
        if (index === 9) {
          return {
            index, ...meta, skipped: false,
            memories: [{
              id: 'mem-oct-1', monthIndex: 9,
              title: 'Lantern light & long October talks',
              description: 'A rainy Friday evening tucked around one glowing table. Glasses clinking, old stories resurfacing, and that warm feeling that autumn always arrives right on time.',
              date: '2026-10-14', createdAt: now - 864e5 * 70,
              media: [{ id: 'm-oct-1', type: 'image', src: 'images/dinner-alt.jpg', caption: 'Candlelight reflecting across the table past ten.' }],
              voiceNotes: [],
            }],
          };
        }
        return { index, ...meta, skipped: false, memories: [] };
      }),
      bestOf: [
        { id: 'best-moment', label: 'Best Moment', subtitle: 'The second you wanted to freeze forever', entries: [{ id: 'bo-moment-1', title: 'Twilight toast under the lights', description: 'Looking around the dinner table and realizing everyone I loved was right there in one frame.', image: 'images/hero-dinner.jpg', createdAt: now - 864e5 * 90 }] },
        { id: 'best-person', label: 'Best Person', subtitle: 'Someone who made the year lighter', entries: [] },
        { id: 'best-people', label: 'Best People', subtitle: 'The circle that held you steady', entries: [] },
        { id: 'best-month', label: 'Best Month', subtitle: 'The chapter you would happily replay', entries: [{ id: 'bo-month-1', title: 'October', description: 'Crisp air, honest conversations, and the sweetest balance between rest and adventure.', image: 'images/dinner-alt.jpg', createdAt: now - 864e5 * 50 }] },
        { id: 'best-day', label: 'Best Day', subtitle: 'From sunrise to last laugh', entries: [] },
        { id: 'best-trip', label: 'Best Trip', subtitle: 'The road that changed your perspective', entries: [{ id: 'bo-trip-1', title: 'The Coastline Loop', description: 'No rigid itinerary — just sea breezes, warm bread, and two-lane cliff roads at golden hour.', image: 'images/hero-coast.jpg', createdAt: now - 864e5 * 120 }] },
        { id: 'best-achievement', label: 'Best Achievement', subtitle: 'Something hard you quietly finished', entries: [] },
        { id: 'best-memory', label: 'Best Memory', subtitle: 'The story you still tell with a smile', entries: [] },
        { id: 'funniest-moment', label: 'Funniest Moment', subtitle: 'Uncontrollable laughter on repeat', entries: [] },
        { id: 'biggest-surprise', label: 'Biggest Surprise', subtitle: 'What you never saw coming', entries: [] },
        { id: 'favourite-song', label: 'Favourite Song', subtitle: 'The soundtrack on loop all year', entries: [{ id: 'bo-song-1', title: 'Late Sunday Vinyl', description: 'The warm record that played through every morning coffee and rainy afternoon.', image: 'images/vinyl-mood.jpg', createdAt: now - 864e5 * 40 }] },
        { id: 'favourite-place', label: 'Favourite Place', subtitle: 'Where your shoulders instantly dropped', entries: [] },
        { id: 'favourite-thing', label: 'Favourite Thing', subtitle: 'A tiny object or ritual you adored', entries: [{ id: 'bo-thing-1', title: 'My Linen Morning Journal', description: 'Ten quiet minutes before the phone screen turned on changed the texture of every day.', image: 'images/hero-morning.jpg', createdAt: now - 864e5 * 20 }] },
      ],
      lessons,
      letters: [{
        id: 'letter-1',
        recipientType: 'Myself',
        recipientName: 'Future Me in 2027',
        title: 'Thank you for staying gentle with yourself',
        bodyHtml: '<p>Dear Future Me,</p><p>If you are opening this on a busy afternoon next year, pause for one full breath. Remember how 2026 taught us that the best moments rarely looked dramatic from the outside — they were warm cups of coffee, long drives with the windows cracked, and friends who stayed for one more story.</p><p>I hope you kept the mornings slow and the table full. You did better than you thought you did.</p><p>With warmth,<br/><em>Me, December 2026</em></p>',
        photos: [{ id: 'la-1', src: 'images/hero-morning.jpg', caption: 'Where most of this year’s quiet thoughts began.' }],
        voiceNotes: [],
        updatedAt: now - 864e5 * 3,
      }],
      finale: {
        backgroundImage: 'images/finale-horizon.jpg',
        closingMessage: 'May 2027 bring softer mornings, bolder leaps, and people who feel like golden hour.',
      },
      share: {
        id: '',
        ownerToken: '',
        visibility: 'public',
        url: '',
        publishedAt: '',
      },
      tracks: [{
        id: 'ambient-1',
        title: 'Golden Hour Tape',
        artist: 're:2026 Ambient Session',
        isAmbient: true,
        duration: 240,
        coverImage: 'images/vinyl-mood.jpg',
      }],
      activeTrackId: 'ambient-1',
    };
  }

  /* --------------------------------------------------------------------------
     STORAGE (IndexedDB with automatic localStorage text fallback)
     -------------------------------------------------------------------------- */
  let dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('No IndexedDB')); return; }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STATE_STORE)) db.createObjectStore(STATE_STORE);
        if (!db.objectStoreNames.contains(MEDIA_STORE)) db.createObjectStore(MEDIA_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function saveBlob(id, blob) {
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(MEDIA_STORE, 'readwrite');
        tx.objectStore(MEDIA_STORE).put(blob, id);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  async function getBlob(id) {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(MEDIA_STORE, 'readonly');
        const req = tx.objectStore(MEDIA_STORE).get(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    } catch (_) { return null; }
  }

  async function deleteBlob(id) {
    if (!id) return;
    try {
      const db = await openDB();
      await new Promise((resolve) => {
        const tx = db.transaction(MEDIA_STORE, 'readwrite');
        tx.objectStore(MEDIA_STORE).delete(id);
        tx.oncomplete = resolve;
        tx.onerror = resolve;
      });
    } catch (_) {}
  }

  async function storeMedia(fileOrBlob, prefix) {
    const mediaId = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await saveBlob(mediaId, fileOrBlob);
    const url = URL.createObjectURL(fileOrBlob);
    return { mediaId, url };
  }

  async function resolveUrl(mediaId, fallback) {
    if (!mediaId) return fallback || '';
    const blob = await getBlob(mediaId);
    if (blob) return URL.createObjectURL(blob);
    return fallback || '';
  }

  function stripEphemeral(s) {
    const clean = (src, mediaId) => (mediaId && String(src || '').startsWith('blob:') ? '' : src);
    return {
      ...s,
      heroCollage: s.heroCollage.map((i) => ({ ...i, src: clean(i.src, i.mediaId) })),
      months: s.months.map((m) => ({
        ...m,
        memories: m.memories.map((mem) => ({
          ...mem,
          media: (mem.media || []).map((x) => ({ ...x, src: clean(x.src, x.mediaId) })),
          voiceNotes: (mem.voiceNotes || []).map((v) => ({ ...v, src: clean(v.src, v.mediaId) })),
        })),
      })),
      bestOf: s.bestOf.map((cat) => ({
        ...cat,
        entries: cat.entries.map((e) => ({ ...e, image: e.image ? clean(e.image, e.mediaId) : e.image })),
      })),
      letters: s.letters.map((l) => ({
        ...l,
        photos: (l.photos || []).map((p) => ({ ...p, src: clean(p.src, p.mediaId) })),
        voiceNotes: (l.voiceNotes || []).map((v) => ({ ...v, src: clean(v.src, v.mediaId) })),
      })),
      finale: { ...s.finale, backgroundImage: clean(s.finale.backgroundImage, s.finale.backgroundMediaId) },
      tracks: s.tracks.map((t) => ({ ...t, src: t.src ? clean(t.src, t.mediaId) : t.src })),
    };
  }

  async function hydrateState(raw) {
    raw.heroCollage = await Promise.all((raw.heroCollage || []).map(async (i) => i.mediaId ? { ...i, src: await resolveUrl(i.mediaId, i.src) } : i));
    raw.months = await Promise.all((raw.months || []).map(async (m) => {
      const memories = await Promise.all((m.memories || []).map(async (mem) => ({
        ...mem,
        media: await Promise.all((mem.media || []).map(async (x) => x.mediaId ? { ...x, src: await resolveUrl(x.mediaId, x.src) } : x)),
        voiceNotes: await Promise.all((mem.voiceNotes || []).map(async (v) => v.mediaId ? { ...v, src: await resolveUrl(v.mediaId, v.src) } : v)),
      })));
      return { ...m, memories };
    }));
    raw.bestOf = await Promise.all((raw.bestOf || []).map(async (cat) => ({
      ...cat,
      entries: await Promise.all((cat.entries || []).map(async (e) => e.mediaId ? { ...e, image: await resolveUrl(e.mediaId, e.image) } : e)),
    })));
    raw.letters = await Promise.all((raw.letters || []).map(async (l) => ({
      ...l,
      photos: await Promise.all((l.photos || []).map(async (p) => p.mediaId ? { ...p, src: await resolveUrl(p.mediaId, p.src) } : p)),
      voiceNotes: await Promise.all((l.voiceNotes || []).map(async (v) => v.mediaId ? { ...v, src: await resolveUrl(v.mediaId, v.src) } : v)),
    })));
    if (raw.finale && raw.finale.backgroundMediaId) {
      raw.finale.backgroundImage = await resolveUrl(raw.finale.backgroundMediaId, raw.finale.backgroundImage);
    }
    raw.tracks = await Promise.all((raw.tracks || []).map(async (t) => t.mediaId ? { ...t, src: await resolveUrl(t.mediaId, t.src) } : t));
    if (!raw.share) raw.share = { id: '', ownerToken: '', visibility: 'public', url: '', publishedAt: '' };
    raw.siteText = Object.assign({}, DEFAULT_SITE_TEXT, raw.siteText || {});
    return raw;
  }

  function createDemoSnapshot() {
    if (DemoStory && typeof DemoStory.createDemoState === 'function') {
      return DemoStory.createDemoState(DEFAULT_SITE_TEXT);
    }
    const fallback = createInitialState('personal');
    fallback.isDemo = true;
    return fallback;
  }

  let saveTimer = null;
  function promoteDemoToPersonal() {
    if (!state.isDemo) return;
    state.isDemo = false;
    if (state.ownerName === 'Sample Story') state.ownerName = 'My Story';
    if (state.siteText && state.siteText.heroBrandTag === 'Sample Story · Demo Preview') {
      state.siteText.heroBrandTag = 'My Personal Recap';
    }
    // Always give the newly forked personal copy a clean share slot (never overwrite anything!)
    state.share = { id: '', ownerToken: '', visibility: 'public', url: '', publishedAt: '' };
  }

  function schedulePersist() {
    // Anytime the user edits something while exploring the demo, fork cleanly into their own personal story.
    // The immutable window.RE2026DemoStory template is NEVER modified.
    if (state.isDemo) {
      promoteDemoToPersonal();
      const b = document.getElementById('demo-banner');
      if (b) b.remove();
    }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      const cleaned = stripEphemeral(state);
      cleaned.isDemo = false;
      try {
        const db = await openDB();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STATE_STORE, 'readwrite');
          tx.objectStore(STATE_STORE).put(cleaned, STATE_KEY);
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
        });
      } catch (_) {}
      try { localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(cleaned)); } catch (_) {}
    }, 300);
  }

  async function loadSavedState() {
    try {
      const db = await openDB();
      const fromDb = await new Promise((resolve) => {
        const tx = db.transaction(STATE_STORE, 'readonly');
        const req = tx.objectStore(STATE_STORE).get(STATE_KEY);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      });
      if (fromDb) return await hydrateState(fromDb);
    } catch (_) {}
    try {
      const raw = localStorage.getItem(LS_FALLBACK_KEY);
      if (raw) return await hydrateState(JSON.parse(raw));
    } catch (_) {}
    return null;
  }

  /* --------------------------------------------------------------------------
     AMBIENT WEB AUDIO ENGINE (for default Golden Hour Tape)
     -------------------------------------------------------------------------- */
  const ambient = {
    ctx: null, gain: null, interval: null, running: false, chordIdx: 0,
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94, 293.66],
      [146.83, 220.0, 261.63, 329.63],
      [130.81, 196.0, 246.94, 293.66],
    ],
    start(vol) {
      if (this.running) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      this.gain = this.ctx.createGain();
      this.gain.gain.value = 0;
      this.gain.gain.linearRampToValueAtTime(vol * 0.14, this.ctx.currentTime + 1.2);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 820;
      this.gain.connect(lp);
      lp.connect(this.ctx.destination);
      this.running = true;
      this.playChord();
      this.interval = setInterval(() => this.playChord(), 4800);
    },
    playChord() {
      if (!this.ctx || !this.gain || !this.running) return;
      const now = this.ctx.currentTime;
      const chord = this.chords[this.chordIdx++ % this.chords.length];
      chord.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const ng = this.ctx.createGain();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        osc.detune.value = (i - 1.5) * 3.5;
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.exponentialRampToValueAtTime(0.28 / chord.length, now + 1.2 + i * 0.14);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 5.1);
        osc.connect(ng);
        ng.connect(this.gain);
        osc.start(now);
        osc.stop(now + 5.3);
      });
    },
    setVolume(vol) {
      if (this.ctx && this.gain && this.running) {
        this.gain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.gain.gain.linearRampToValueAtTime(vol * 0.14, this.ctx.currentTime + 0.15);
      }
    },
    stop() {
      if (!this.running) return;
      this.running = false;
      clearInterval(this.interval);
      if (this.ctx && this.gain) {
        try {
          const c = this.ctx;
          this.gain.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.35);
          setTimeout(() => c.close().catch(() => {}), 420);
        } catch (_) {}
      }
      this.ctx = null; this.gain = null;
    },
  };

  /* --------------------------------------------------------------------------
     UTILS
     -------------------------------------------------------------------------- */
  const uid = (p) => `${p}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  function esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function sanitizeRich(html) {
    return String(html || '')
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/\son\w+="[^"]*"/gi, '')
      .replace(/\son\w+='[^']*'/gi, '');
  }
  function fmtDate(d) {
    if (!d) return '';
    try {
      return new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (_) { return d; }
  }
  function toast(msg) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.3s'; setTimeout(() => el.remove(), 300); }, 2800);
  }
  function computeProgress(s) {
    const active = s.months.filter((m) => !m.skipped);
    const done = active.filter((m) => m.memories.length > 0 || (m.diary && m.diary.contentHtml.replace(/<[^>]*>/g, '').trim().length > 0));
    const total = active.length || 1;
    return { done: done.length, total, pct: Math.min(100, Math.round((done.length / total) * 100)), skipped: s.months.filter((m) => m.skipped).length };
  }

  /* --------------------------------------------------------------------------
     APP RUNTIME STATE
     -------------------------------------------------------------------------- */
  let state = createInitialState();
  let viewMode = 'edit'; // 'edit' | 'shared'
  let activeMonth = 0;
  let activeLessonId = 'les-1';
  let activeLetterId = 'letter-1';
  let envelopeOpen = false;
  let viewerOpen = false;
  let viewerSnapshot = null; // non-null when opened via shared URL
  let viewerEnvelopeOpen = {};
  let finalePhase = 0;
  let finaleTimers = [];
  let finaleLoopStop = null;
  let musicExpanded = false;
  let musicPlaying = false;
  let musicVolume = 0.6;
  let musicMuted = false;
  let musicLoop = true;
  let musicTime = 0;
  let musicDur = 240;
  let musicAmbTimer = null;
  const audioEl = new Audio();
  let mobileMenuOpen = false;

  /* --------------------------------------------------------------------------
     LIGHTBOX
     -------------------------------------------------------------------------- */
  function openLightbox(item) {
    const root = document.getElementById('lightbox-root');
    root.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.addEventListener('click', () => (root.innerHTML = ''));

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'lightbox-close';
    close.innerHTML = '✕';
    close.addEventListener('click', () => (root.innerHTML = ''));
    box.appendChild(close);

    if (item.type === 'video') {
      const v = document.createElement('video');
      v.src = item.src; v.controls = true; v.autoplay = true;
      v.addEventListener('click', (e) => e.stopPropagation());
      box.appendChild(v);
    } else {
      const img = document.createElement('img');
      img.src = item.src; img.alt = item.caption || '';
      img.addEventListener('click', (e) => e.stopPropagation());
      box.appendChild(img);
    }
    if (item.caption) {
      const p = document.createElement('p');
      p.textContent = `“${item.caption}”`;
      box.appendChild(p);
    }
    root.appendChild(box);
  }

  /* --------------------------------------------------------------------------
     RICH TEXT EDITOR BUILDER
     -------------------------------------------------------------------------- */
  function createRichEditor(initialHtml, placeholder, lined, minHeight) {
    const wrap = document.createElement('div');
    wrap.className = 'rich-editor';

    const bar = document.createElement('div');
    bar.className = 'rich-toolbar';

    const area = document.createElement('div');
    area.className = `rich-area ${lined ? 'lined' : ''}`;
    area.contentEditable = 'true';
    area.setAttribute('data-placeholder', placeholder || 'Write freely...');
    if (minHeight) area.style.minHeight = minHeight;
    area.innerHTML = sanitizeRich(initialHtml || '');

    const tools = [
      { label: 'H2', cmd: 'formatBlock', val: '<h2>', title: 'Heading 2' },
      { label: 'H3', cmd: 'formatBlock', val: '<h3>', title: 'Heading 3' },
      { label: '¶', cmd: 'formatBlock', val: '<p>', title: 'Paragraph' },
      'sep',
      { label: 'B', cmd: 'bold', title: 'Bold' },
      { label: 'I', cmd: 'italic', title: 'Italic', style: 'font-style:italic' },
      { label: 'U', cmd: 'underline', title: 'Underline', style: 'text-decoration:underline' },
      'sep',
      { label: '• List', cmd: 'insertUnorderedList', title: 'Bullet list' },
      { label: '1. List', cmd: 'insertOrderedList', title: 'Numbered list' },
      { label: '“ Quote', cmd: 'formatBlock', val: '<blockquote>', title: 'Quote' },
      'sep',
      { label: '↶', cmd: 'undo', title: 'Undo' },
      { label: '↷', cmd: 'redo', title: 'Redo' },
    ];
    tools.forEach((t) => {
      if (t === 'sep') {
        const s = document.createElement('span'); s.className = 'rich-sep'; bar.appendChild(s); return;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rich-tool';
      btn.textContent = t.label;
      btn.title = t.title;
      if (t.style) btn.style.cssText = t.style;
      btn.addEventListener('click', () => {
        area.focus();
        document.execCommand(t.cmd, false, t.val || null);
      });
      bar.appendChild(btn);
    });

    wrap.appendChild(bar);
    wrap.appendChild(area);
    return { el: wrap, getHtml: () => sanitizeRich(area.innerHTML) };
  }

  /* --------------------------------------------------------------------------
     MODAL HELPER
     -------------------------------------------------------------------------- */
  function openModal({ title, subtitle, sizeClass = '', buildBody, buildFooter }) {
    const root = document.getElementById('modal-root');
    root.innerHTML = '';
    document.body.classList.add('modal-open');

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';

    const card = document.createElement('div');
    card.className = `modal-card ${sizeClass}`;
    card.addEventListener('click', (e) => e.stopPropagation());

    const head = document.createElement('div');
    head.className = 'modal-head';
    head.innerHTML = `<div><h3>${esc(title)}</h3>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div>`;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'icon-btn';
    closeBtn.innerHTML = '✕';
    closeBtn.style.border = '1px solid var(--border)';
    closeBtn.style.background = 'var(--paper)';

    const body = document.createElement('div');
    body.className = 'modal-body';

    const foot = document.createElement('div');
    foot.className = 'modal-foot';

    let onCloseCleanup = null;
    function close() {
      if (onCloseCleanup) onCloseCleanup();
      root.innerHTML = '';
      document.body.classList.remove('modal-open');
    }

    closeBtn.addEventListener('click', close);
    backdrop.addEventListener('click', close);
    head.appendChild(closeBtn);
    card.appendChild(head);
    card.appendChild(body);
    onCloseCleanup = buildBody(body, close) || null;
    if (buildFooter) {
      buildFooter(foot, close);
      card.appendChild(foot);
    }
    backdrop.appendChild(card);
    root.appendChild(backdrop);
  }

  /* --------------------------------------------------------------------------
     MODALS: MEMORY (+ VOICE NOTES), DIARY, BEST OF, LETTER (+ VOICE NOTES)
     -------------------------------------------------------------------------- */
  function openMemoryModal(monthIndex, editing) {
    const month = state.months[monthIndex];
    let title = editing ? editing.title : '';
    let desc = editing ? editing.description : '';
    let date = editing ? editing.date || '' : '';
    let media = editing ? (editing.media || []).map((x) => ({ ...x })) : [];
    let voiceNotes = editing ? (editing.voiceNotes || []).map((x) => ({ ...x })) : [];
    let recorderWidget = null;

    openModal({
      title: editing ? `Edit ${month.name} memory` : `Add a memory to ${month.name}`,
      subtitle: 'Upload photos or videos, write captions, and record or attach voice notes.',
      buildBody: (body) => {
        body.innerHTML = `
          <div class="form-grid-3">
            <div class="field"><label>Memory Title</label><input class="input" data-f="title" placeholder="e.g. Coffee before the morning train" value="${esc(title)}" /></div>
            <div class="field"><label>Date (optional)</label><input class="input" type="date" min="2026-01-01" max="2026-12-31" data-f="date" value="${esc(date)}" /></div>
          </div>
          <div class="field"><label>Memory Description</label><textarea class="textarea" rows="3" data-f="desc" placeholder="What happened, who was there, and how did it feel?">${esc(desc)}</textarea></div>
          <div class="field">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
              <label style="margin:0" data-media-count>Photos & Videos (${media.length})</label>
              <div style="display:flex;gap:6px">
                <input type="file" accept="image/*" multiple class="hidden" data-up="img" />
                <input type="file" accept="video/*" multiple class="hidden" data-up="vid" />
                <button type="button" class="btn btn-sm btn-secondary" data-trigger="img">＋ Add Photos</button>
                <button type="button" class="btn btn-sm btn-secondary" data-trigger="vid">▶ Add Video</button>
              </div>
            </div>
            <div data-media-list style="display:flex;flex-direction:column;gap:8px"></div>
          </div>
          <div data-recorder-mount></div>
        `;

        const mediaList = body.querySelector('[data-media-list]');
        const mediaCount = body.querySelector('[data-media-count]');

        function renderMediaList() {
          mediaCount.textContent = `Photos & Videos (${media.length})`;
          mediaList.innerHTML = '';
          if (media.length === 0) {
            mediaList.innerHTML = `<div style="border:1px dashed var(--border);border-radius:14px;padding:16px;text-align:center;font-size:13px;color:var(--ink-faint)">Add one or more photos or short videos — each supports its own caption.</div>`;
            return;
          }
          media.forEach((item) => {
            const row = document.createElement('div');
            row.className = 'media-row-edit';
            const thumb = item.type === 'video' ? document.createElement('video') : document.createElement('img');
            thumb.src = item.src;
            if (item.type === 'video') thumb.muted = true;
            const right = document.createElement('div');
            right.style.flex = '1';
            right.style.display = 'flex';
            right.style.flexDirection = 'column';
            right.style.gap = '6px';
            const cap = document.createElement('input');
            cap.className = 'input';
            cap.style.padding = '7px 10px';
            cap.style.fontSize = '13px';
            cap.placeholder = 'Caption for this frame...';
            cap.value = item.caption || '';
            cap.addEventListener('input', (e) => { item.caption = e.target.value; });
            const rm = document.createElement('button');
            rm.type = 'button'; rm.className = 'btn btn-sm btn-cream'; rm.style.alignSelf = 'flex-end'; rm.textContent = 'Remove';
            rm.addEventListener('click', () => { media = media.filter((x) => x.id !== item.id); renderMediaList(); });
            right.appendChild(cap); right.appendChild(rm);
            row.appendChild(thumb); row.appendChild(right);
            mediaList.appendChild(row);
          });
        }
        renderMediaList();

        body.querySelector('[data-trigger="img"]').addEventListener('click', () => body.querySelector('[data-up="img"]').click());
        body.querySelector('[data-trigger="vid"]').addEventListener('click', () => body.querySelector('[data-up="vid"]').click());
        body.querySelector('[data-up="img"]').addEventListener('change', async (e) => {
          for (const f of Array.from(e.target.files || [])) {
            const s = await storeMedia(f, 'img');
            media.push({ id: uid('med'), type: 'image', src: s.url, mediaId: s.mediaId, caption: '' });
          }
          renderMediaList(); e.target.value = '';
        });
        body.querySelector('[data-up="vid"]').addEventListener('change', async (e) => {
          for (const f of Array.from(e.target.files || [])) {
            const s = await storeMedia(f, 'vid');
            media.push({ id: uid('med'), type: 'video', src: s.url, mediaId: s.mediaId, caption: '' });
          }
          renderMediaList(); e.target.value = '';
        });

        // Mount full Voice Note Recorder for monthly memory
        const recMount = body.querySelector('[data-recorder-mount]');
        recorderWidget = Voice.mountRecorderWidget(recMount, {
          label: 'Memory Voice Notes',
          notes: voiceNotes,
          onSave: async ({ blob, name, duration, source }) => {
            const saved = await storeMedia(blob, 'mem-vn');
            voiceNotes.push({ id: uid('vn'), name, src: saved.url, mediaId: saved.mediaId, duration, source });
            recorderWidget.refresh(voiceNotes);
            toast('Voice note attached to memory');
          },
          onRemove: (id) => {
            voiceNotes = voiceNotes.filter((v) => v.id !== id);
            recorderWidget.refresh(voiceNotes);
          },
        });

        body.querySelector('[data-f="title"]').addEventListener('input', (e) => { title = e.target.value; });
        body.querySelector('[data-f="date"]').addEventListener('change', (e) => { date = e.target.value; });
        body.querySelector('[data-f="desc"]').addEventListener('input', (e) => { desc = e.target.value; });

        return () => { if (recorderWidget) recorderWidget.destroy(); };
      },
      buildFooter: (foot, close) => {
        foot.style.justifyContent = 'flex-end';
        const cancel = document.createElement('button');
        cancel.type = 'button'; cancel.className = 'btn btn-secondary'; cancel.textContent = 'Cancel';
        cancel.addEventListener('click', close);
        const save = document.createElement('button');
        save.type = 'button'; save.className = 'btn btn-primary'; save.textContent = editing ? 'Save Changes' : 'Save Memory';
        save.addEventListener('click', () => {
          if (!title.trim() && media.length === 0 && voiceNotes.length === 0) {
            toast('Add a title, photo, or voice note first'); return;
          }
          const mem = {
            id: editing ? editing.id : uid('mem'),
            monthIndex,
            title: title.trim() || `A ${month.name} moment`,
            description: desc.trim(),
            date: date || undefined,
            media,
            voiceNotes,
            createdAt: editing ? editing.createdAt : Date.now(),
          };
          month.skipped = false;
          if (editing) month.memories = month.memories.map((x) => (x.id === mem.id ? mem : x));
          else month.memories.push(mem);
          schedulePersist();
          close();
          renderApp();
          toast(editing ? 'Memory updated' : `Added to ${month.name}`);
        });
        foot.appendChild(cancel); foot.appendChild(save);
      },
    });
  }

  function openDiaryModal(monthIndex) {
    const month = state.months[monthIndex];
    const existing = month.diary;
    let title = existing ? existing.title : `${month.name}, in my own words`;
    let visibility = existing ? existing.visibility : 'shared';
    let editor = null;

    openModal({
      title: `${month.name} Diary ✍️`,
      subtitle: 'A quiet page for longer reflections, headings, and honest notes.',
      sizeClass: 'wide',
      buildBody: (body) => {
        const f = document.createElement('div');
        f.className = 'field';
        f.innerHTML = `<label>Entry Heading</label><input class="input serif" style="font-size:1.2rem" value="${esc(title)}" />`;
        f.querySelector('input').addEventListener('input', (e) => { title = e.target.value; });
        body.appendChild(f);

        editor = createRichEditor(existing ? existing.contentHtml : '', `Pour ${month.name} onto the page — headings, paragraphs, quotes, or lists...`, false, '175px');
        body.appendChild(editor.el);

        const visBox = document.createElement('div');
        visBox.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;border-radius:16px;border:1px solid var(--border);background:var(--paper)';
        function renderVis() {
          visBox.innerHTML = `
            <div>
              <strong style="font-size:14px">Recap visibility</strong>
              <p style="margin:2px 0 0;font-size:12px;color:var(--ink-soft)">${visibility === 'shared' ? 'Visible inside the Full-Screen Viewer and public shared links.' : 'Private — hidden automatically from Shared View and shared links.'}</p>
            </div>
            <div class="visibility-toggle">
              <button type="button" class="visibility-opt ${visibility === 'shared' ? 'active' : ''}" data-v="shared">🌐 Shared</button>
              <button type="button" class="visibility-opt ${visibility === 'private' ? 'active private' : ''}" data-v="private">🔒 Private</button>
            </div>
          `;
          visBox.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => { visibility = b.dataset.v; renderVis(); }));
        }
        renderVis();
        body.appendChild(visBox);
      },
      buildFooter: (foot, close) => {
        const left = document.createElement('div');
        if (existing) {
          const del = document.createElement('button');
          del.type = 'button'; del.className = 'btn btn-sm btn-cream'; del.style.color = 'var(--danger)'; del.textContent = 'Delete Entry';
          del.addEventListener('click', () => {
            month.diary = undefined;
            schedulePersist(); close(); renderApp(); toast('Diary entry removed');
          });
          left.appendChild(del);
        }
        const right = document.createElement('div');
        right.style.display = 'flex'; right.style.gap = '8px';
        const cancel = document.createElement('button');
        cancel.type = 'button'; cancel.className = 'btn btn-secondary'; cancel.textContent = 'Cancel';
        cancel.addEventListener('click', close);
        const save = document.createElement('button');
        save.type = 'button'; save.className = 'btn btn-primary'; save.textContent = 'Save Diary Entry';
        save.addEventListener('click', () => {
          month.skipped = false;
          month.diary = { monthIndex, title: title.trim() || `${month.name} Diary`, contentHtml: editor.getHtml(), visibility, updatedAt: Date.now() };
          schedulePersist(); close(); renderApp(); toast(`${month.name} diary saved`);
        });
        right.appendChild(cancel); right.appendChild(save);
        foot.appendChild(left); foot.appendChild(right);
      },
    });
  }

  function openBestOfCategory(catId) {
    const cat = state.bestOf.find((c) => c.id === catId);
    if (!cat) return;
    openModal({
      title: cat.label,
      subtitle: cat.subtitle,
      buildBody: (body, close) => {
        if (viewMode === 'edit') {
          const addBtn = document.createElement('button');
          addBtn.type = 'button';
          addBtn.className = 'btn btn-cream';
          addBtn.style.cssText = 'width:100%;border-style:dashed;color:var(--terracotta);padding:12px';
          addBtn.textContent = `＋ Add Another ${cat.label}`;
          addBtn.addEventListener('click', () => { close(); openBestOfForm(catId, null); });
          body.appendChild(addBtn);
        }
        if (cat.entries.length === 0) {
          body.innerHTML += `<p style="text-align:center;color:var(--ink-faint);padding:28px 0">Nothing added here yet. Capture the first favourite whenever you feel ready.</p>`;
          return;
        }
        cat.entries.forEach((e) => {
          const card = document.createElement('div');
          card.style.cssText = 'display:flex;gap:14px;border:1px solid var(--border);border-radius:18px;background:var(--paper);overflow:hidden;flex-wrap:wrap';
          if (e.image) {
            const img = document.createElement('img');
            img.src = e.image; img.style.cssText = 'width:170px;min-height:130px;object-fit:cover;flex-shrink:0';
            card.appendChild(img);
          }
          const info = document.createElement('div');
          info.style.cssText = 'flex:1;min-width:200px;padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:10px';
          info.innerHTML = `<div><h4 class="serif" style="margin:0 0 6px;font-size:1.2rem;font-weight:500">${esc(e.title)}</h4><p style="margin:0;font-size:13.5px;color:var(--ink-soft)">${esc(e.description)}</p></div>`;
          if (viewMode === 'edit') {
            const acts = document.createElement('div');
            acts.style.cssText = 'display:flex;justify-content:flex-end;gap:6px';
            const ed = document.createElement('button'); ed.type = 'button'; ed.className = 'btn btn-sm btn-cream'; ed.textContent = 'Edit';
            ed.addEventListener('click', () => { close(); openBestOfForm(catId, e); });
            const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'btn btn-sm btn-secondary'; rm.style.color = 'var(--danger)'; rm.textContent = 'Delete';
            rm.addEventListener('click', () => {
              if (e.mediaId) deleteBlob(e.mediaId);
              cat.entries = cat.entries.filter((x) => x.id !== e.id);
              schedulePersist(); close(); renderApp(); toast('Entry removed');
            });
            acts.appendChild(ed); acts.appendChild(rm);
            info.appendChild(acts);
          }
          card.appendChild(info);
          body.appendChild(card);
        });
      },
    });
  }

  function openBestOfForm(catId, editing) {
    const cat = state.bestOf.find((c) => c.id === catId);
    if (!cat) return;
    let title = editing ? editing.title : '';
    let desc = editing ? editing.description : '';
    let image = editing ? editing.image : '';
    let mediaId = editing ? editing.mediaId : '';

    openModal({
      title: editing ? `Edit ${cat.label}` : `Add to ${cat.label}`,
      subtitle: 'Add a short description and an optional photo.',
      sizeClass: 'narrow',
      buildBody: (body) => {
        body.innerHTML = `
          <div class="field"><label>Title</label><input class="input" data-f="t" value="${esc(title)}" placeholder="Your ${esc(cat.label.toLowerCase())}" /></div>
          <div class="field"><label>Short Description</label><textarea class="textarea" rows="3" data-f="d" placeholder="Why did this deserve a spot in your 2026?">${esc(desc)}</textarea></div>
          <div class="field"><label>Photo (optional)</label><input type="file" accept="image/*" class="hidden" data-up /><div data-img-slot></div></div>
        `;
        body.querySelector('[data-f="t"]').addEventListener('input', (e) => { title = e.target.value; });
        body.querySelector('[data-f="d"]').addEventListener('input', (e) => { desc = e.target.value; });
        const slot = body.querySelector('[data-img-slot]');
        const up = body.querySelector('[data-up]');
        function renderImg() {
          slot.innerHTML = '';
          if (image) {
            const box = document.createElement('div');
            box.style.cssText = 'position:relative;border-radius:16px;overflow:hidden;border:1px solid var(--border);aspect-ratio:16/9';
            box.innerHTML = `<img src="${esc(image)}" style="width:100%;height:100%;object-fit:cover" />`;
            const btns = document.createElement('div');
            btns.style.cssText = 'position:absolute;bottom:10px;right:10px;display:flex;gap:6px';
            const rep = document.createElement('button'); rep.type = 'button'; rep.className = 'btn btn-sm btn-secondary'; rep.textContent = 'Replace';
            rep.addEventListener('click', () => up.click());
            const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'btn btn-sm btn-ink'; rm.textContent = 'Remove';
            rm.addEventListener('click', () => { image = ''; mediaId = ''; renderImg(); });
            btns.appendChild(rep); btns.appendChild(rm); box.appendChild(btns);
            slot.appendChild(box);
          } else {
            const b = document.createElement('button');
            b.type = 'button';
            b.style.cssText = 'width:100%;padding:26px;border-radius:16px;border:1px dashed var(--border);background:rgba(248,244,238,0.8);color:var(--ink-soft);font-size:13.5px';
            b.textContent = '＋ Upload a photo';
            b.addEventListener('click', () => up.click());
            slot.appendChild(b);
          }
        }
        up.addEventListener('change', async (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          const s = await storeMedia(f, 'best');
          image = s.url; mediaId = s.mediaId; renderImg();
        });
        renderImg();
      },
      buildFooter: (foot, close) => {
        foot.style.justifyContent = 'flex-end';
        const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'btn btn-secondary'; cancel.textContent = 'Cancel';
        cancel.addEventListener('click', close);
        const save = document.createElement('button'); save.type = 'button'; save.className = 'btn btn-primary'; save.textContent = 'Save Entry';
        save.addEventListener('click', () => {
          if (!title.trim() && !desc.trim() && !image) { toast('Add a title, note, or photo'); return; }
          const entry = { id: editing ? editing.id : uid('bo'), title: title.trim() || cat.label, description: desc.trim(), image: image || undefined, mediaId: mediaId || undefined, createdAt: editing ? editing.createdAt : Date.now() };
          if (editing) cat.entries = cat.entries.map((x) => (x.id === entry.id ? entry : x));
          else cat.entries.push(entry);
          schedulePersist(); close(); renderApp(); toast('Saved to Best of 2026');
        });
        foot.appendChild(cancel); foot.appendChild(save);
      },
    });
  }

  function openLetterModal(editing) {
    let recipientType = editing ? editing.recipientType : 'Someone Special';
    let recipientName = editing ? editing.recipientName : '';
    let title = editing ? editing.title : '';
    let photos = editing ? (editing.photos || []).map((x) => ({ ...x })) : [];
    let voiceNotes = editing ? (editing.voiceNotes || []).map((x) => ({ ...x })) : [];
    let editor = null;
    let recWidget = null;

    openModal({
      title: editing ? 'Edit Your Letter' : 'Write a Letter from the Heart',
      subtitle: 'Choose your recipient, write freely, attach photos, and record or upload voice notes.',
      sizeClass: 'wide',
      buildBody: (body) => {
        const recField = document.createElement('div');
        recField.className = 'field';
        recField.innerHTML = `<label>Choose Recipient</label><div style="display:flex;flex-wrap:wrap;gap:6px" data-rec-pills></div>`;
        const pills = recField.querySelector('[data-rec-pills]');
        function renderPills() {
          pills.innerHTML = '';
          RECIPIENT_OPTIONS.forEach((o) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `btn btn-sm ${recipientType === o.value ? 'btn-primary' : 'btn-secondary'}`;
            b.textContent = o.label;
            b.addEventListener('click', () => { recipientType = o.value; renderPills(); });
            pills.appendChild(b);
          });
        }
        renderPills();
        body.appendChild(recField);

        const row = document.createElement('div');
        row.className = 'form-grid-2';
        row.innerHTML = `
          <div class="field"><label>Recipient Name</label><input class="input" data-f="rn" value="${esc(recipientName)}" placeholder="e.g. Maya / Future Me" /></div>
          <div class="field"><label>Custom Letter Title</label><input class="input" data-f="lt" value="${esc(title)}" placeholder="e.g. Thank you for being my safe place" /></div>
        `;
        row.querySelector('[data-f="rn"]').addEventListener('input', (e) => { recipientName = e.target.value; });
        row.querySelector('[data-f="lt"]').addEventListener('input', (e) => { title = e.target.value; });
        body.appendChild(row);

        editor = createRichEditor(editing ? editing.bodyHtml : '', 'Dear...', true, '210px');
        body.appendChild(editor.el);

        // Photos
        const photoWrap = document.createElement('div');
        photoWrap.className = 'field';
        photoWrap.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><label style="margin:0" data-pc>Photo Attachments (${photos.length})</label><input type="file" accept="image/*" multiple class="hidden" data-pu /><button type="button" class="btn btn-sm btn-secondary" data-pb>＋ Attach Photos</button></div><div data-pl class="form-grid-2"></div>`;
        const pl = photoWrap.querySelector('[data-pl]');
        const pc = photoWrap.querySelector('[data-pc]');
        function renderPhotos() {
          pc.textContent = `Photo Attachments (${photos.length})`;
          pl.innerHTML = '';
          photos.forEach((p) => {
            const d = document.createElement('div');
            d.className = 'media-row-edit';
            d.innerHTML = `<img src="${esc(p.src)}" style="width:64px;height:52px" />`;
            const c = document.createElement('input');
            c.className = 'input'; c.style.padding = '6px 9px'; c.style.fontSize = '12px'; c.placeholder = 'Caption...'; c.value = p.caption || '';
            c.addEventListener('input', (e) => { p.caption = e.target.value; });
            const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'icon-btn danger'; rm.textContent = '✕';
            rm.addEventListener('click', () => { photos = photos.filter((x) => x.id !== p.id); renderPhotos(); });
            d.appendChild(c); d.appendChild(rm);
            pl.appendChild(d);
          });
        }
        renderPhotos();
        photoWrap.querySelector('[data-pb]').addEventListener('click', () => photoWrap.querySelector('[data-pu]').click());
        photoWrap.querySelector('[data-pu]').addEventListener('change', async (e) => {
          for (const f of Array.from(e.target.files || [])) {
            const s = await storeMedia(f, 'letter-img');
            photos.push({ id: uid('la'), src: s.url, mediaId: s.mediaId, caption: '' });
          }
          renderPhotos(); e.target.value = '';
        });
        body.appendChild(photoWrap);

        // Voice Note Recorder
        const recMount = document.createElement('div');
        recWidget = Voice.mountRecorderWidget(recMount, {
          label: 'Letter Voice Notes',
          notes: voiceNotes,
          onSave: async ({ blob, name, duration, source }) => {
            const saved = await storeMedia(blob, 'letter-vn');
            voiceNotes.push({ id: uid('vn'), name, src: saved.url, mediaId: saved.mediaId, duration, source });
            recWidget.refresh(voiceNotes);
            toast('Voice note added to letter');
          },
          onRemove: (id) => {
            voiceNotes = voiceNotes.filter((x) => x.id !== id);
            recWidget.refresh(voiceNotes);
          },
        });
        body.appendChild(recMount);

        return () => { if (recWidget) recWidget.destroy(); };
      },
      buildFooter: (foot, close) => {
        foot.style.justifyContent = 'flex-end';
        const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'btn btn-secondary'; cancel.textContent = 'Cancel';
        cancel.addEventListener('click', close);
        const save = document.createElement('button'); save.type = 'button'; save.className = 'btn btn-primary'; save.textContent = 'Seal & Preview Letter';
        save.addEventListener('click', () => {
          const id = editing ? editing.id : uid('letter');
          const payload = { id, recipientType, recipientName: recipientName.trim() || recipientType, title: title.trim() || 'A note before 2026 closes', bodyHtml: editor.getHtml(), photos, voiceNotes, updatedAt: Date.now() };
          if (editing) state.letters = state.letters.map((l) => (l.id === id ? payload : l));
          else state.letters.push(payload);
          activeLetterId = id;
          envelopeOpen = false;
          schedulePersist(); close(); renderApp(); toast('Letter sealed cleanly');
        });
        foot.appendChild(cancel); foot.appendChild(save);
      },
    });
  }

  /* --------------------------------------------------------------------------
     CONFETTI & PARTICLE CANVAS (Shared by Main Finale & Viewer Finale)
     -------------------------------------------------------------------------- */
  function attachFinaleCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    let raf = 0;
    const particles = [];
    let confetti = [];
    const colors = ['#C16C49', '#E6C7AF', '#F8F4EE', '#D98E6E', '#E3B98D', '#FFFFFF'];

    function resize() {
      const p = canvas.parentElement;
      if (!p) return;
      canvas.width = p.clientWidth;
      canvas.height = p.clientHeight;
      if (particles.length === 0) {
        for (let i = 0; i < 42; i++) {
          particles.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: 1 + Math.random() * 2.2, vx: (Math.random() - 0.5) * 0.25, vy: -(0.12 + Math.random() * 0.26), a: 0.18 + Math.random() * 0.42 });
        }
      }
    }
    resize();
    window.addEventListener('resize', resize);

    function spawn() {
      const w = canvas.width, h = canvas.height;
      for (let i = 0; i < 90; i++) {
        const left = i % 2 === 0;
        confetti.push({
          x: left ? w * (0.15 + Math.random() * 0.25) : w * (0.6 + Math.random() * 0.25),
          y: h * (0.42 + Math.random() * 0.22),
          vx: (left ? 1 : -1) * (1.2 + Math.random() * 3.8) + (Math.random() - 0.5) * 2,
          vy: -(3.2 + Math.random() * 4.5),
          size: 4 + Math.random() * 6,
          color: colors[i % colors.length],
          rot: Math.random() * 6.28,
          vr: (Math.random() - 0.5) * 0.12,
          op: 0.92,
          rect: Math.random() > 0.45,
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx; p.y += p.vy;
        if (p.y < -8) { p.y = canvas.height + 8; p.x = Math.random() * canvas.width; }
        if (p.x < -8) p.x = canvas.width + 8;
        if (p.x > canvas.width + 8) p.x = -8;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(248,232,214,${p.a})`; ctx.fill();
      });
      confetti = confetti.filter((c) => c.op > 0.02 && c.y < canvas.height + 40);
      confetti.forEach((c) => {
        c.x += c.vx; c.y += c.vy; c.vy += 0.065; c.vx *= 0.992; c.rot += c.vr; c.op -= 0.0045;
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.globalAlpha = Math.max(0, c.op); ctx.fillStyle = c.color;
        if (c.rect) ctx.fillRect(-c.size / 2, -c.size * 0.3, c.size, c.size * 0.6);
        else { ctx.beginPath(); ctx.arc(0, 0, c.size * 0.42, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      });
      raf = requestAnimationFrame(draw);
    }
    draw();
    return {
      spawn,
      stop() { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); },
    };
  }

  /* --------------------------------------------------------------------------
     PERSISTENT MUSIC PLAYER
     -------------------------------------------------------------------------- */
  let viewerTracks = null;
  let viewerActiveTrackId = '';
  let viewerSoundPopOpen = false;

  function getActiveTrack() {
    const list = (viewerOpen && viewerTracks && viewerTracks.length) ? viewerTracks : (state.tracks || []);
    const targetId = (viewerOpen && viewerActiveTrackId) ? viewerActiveTrackId : state.activeTrackId;
    return list.find((t) => t.id === targetId) || list[0] || null;
  }

  function syncAudio() {
    const effVol = musicMuted ? 0 : musicVolume;
    audioEl.volume = effVol;
    audioEl.loop = musicLoop;
    ambient.setVolume(effVol);
  }

  function applyMusicState() {
    clearInterval(musicAmbTimer);
    const track = getActiveTrack();
    if (!track) { ambient.stop(); audioEl.pause(); return; }
    const effVol = musicMuted ? 0 : musicVolume;

    if (track.isAmbient) {
      audioEl.pause();
      musicDur = track.duration || 240;
      if (musicPlaying) {
        ambient.start(effVol);
        musicAmbTimer = setInterval(() => {
          musicTime = (musicTime + 1) % musicDur;
          updateMusicClockDom();
        }, 1000);
      } else {
        ambient.stop();
      }
    } else {
      ambient.stop();
      if (track.src && audioEl.src !== track.src) { audioEl.src = track.src; audioEl.load(); }
      audioEl.loop = musicLoop;
      audioEl.volume = effVol;
      if (musicPlaying) audioEl.play().catch(() => { musicPlaying = false; renderMusic(); });
      else audioEl.pause();
    }
  }

  audioEl.addEventListener('timeupdate', () => {
    musicTime = audioEl.currentTime;
    updateMusicClockDom();
  });
  audioEl.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(audioEl.duration)) musicDur = audioEl.duration;
    updateMusicClockDom();
  });
  audioEl.addEventListener('ended', () => {
    if (!musicLoop) nextTrack();
  });

  function updateMusicClockDom() {
    const cur = document.getElementById('m-cur');
    const dur = document.getElementById('m-dur');
    const rng = document.getElementById('m-seek');
    if (cur) cur.textContent = Voice.fmtTime(musicTime);
    if (dur) dur.textContent = Voice.fmtTime(musicDur);
    if (rng && !rng.matches(':active')) { rng.max = String(musicDur || 100); rng.value = String(Math.min(musicTime, musicDur || 100)); }
  }

  function togglePlay() {
    musicPlaying = !musicPlaying;
    applyMusicState();
    renderMusic();
    syncViewerSoundBtn();
  }
  function nextTrack() {
    const list = state.tracks || [];
    if (!list.length) return;
    const idx = Math.max(0, list.findIndex((t) => t.id === state.activeTrackId));
    state.activeTrackId = list[(idx + 1) % list.length].id;
    musicTime = 0; musicPlaying = true;
    applyMusicState(); renderMusic();
  }
  function prevTrack() {
    const list = state.tracks || [];
    if (!list.length) return;
    const idx = Math.max(0, list.findIndex((t) => t.id === state.activeTrackId));
    state.activeTrackId = list[(idx - 1 + list.length) % list.length].id;
    musicTime = 0; musicPlaying = true;
    applyMusicState(); renderMusic();
  }

  function renderMusic() {
    const root = document.getElementById('music-root');
    if (!root) return;
    // Hide creator music widget while inside Full-Screen Viewer (viewer has its own subtle sound control)
    if (viewerOpen) { root.classList.add('hidden'); return; }
    root.classList.remove('hidden');

    const track = getActiveTrack();
    root.innerHTML = '';

    if (musicExpanded) {
      const panel = document.createElement('div');
      panel.className = 'music-panel';
      panel.innerHTML = `
        <div class="music-track-row">
          <div class="music-disc ${musicPlaying ? 'spinning' : ''}"><img src="${esc((track && track.coverImage) || 'images/vinyl-mood.jpg')}" alt="" /></div>
          <div class="music-meta"><strong>${esc(track ? track.title : '2026 Soundtrack')}</strong><span>${esc(track ? track.artist : 'Upload audio')}</span></div>
          <button type="button" class="icon-btn" data-min title="Minimize">⌄</button>
        </div>
        <div>
          <input type="range" class="warm-range" id="m-seek" min="0" max="${musicDur || 100}" step="0.5" value="${Math.min(musicTime, musicDur || 100)}" />
          <div class="music-times"><span id="m-cur">${Voice.fmtTime(musicTime)}</span><span id="m-dur">${Voice.fmtTime(musicDur)}</span></div>
        </div>
        <div class="music-controls">
          <button type="button" class="icon-btn" data-loop style="${musicLoop ? 'color:var(--terracotta);background:var(--terracotta-soft)' : ''}" title="Loop">↻</button>
          <div class="music-transport">
            <button type="button" class="icon-btn" data-prev title="Previous">⏮</button>
            <button type="button" class="music-play-btn" data-play title="${musicPlaying ? 'Pause' : 'Play'}">${musicPlaying ? '❚❚' : '▶'}</button>
            <button type="button" class="icon-btn" data-next title="Next">⏭</button>
          </div>
          <button type="button" class="icon-btn" data-mute title="Mute">${musicMuted ? '🔇' : '🔊'}</button>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <span class="mono" style="font-size:10px;color:var(--ink-faint)">VOL</span>
          <input type="range" class="warm-range" data-vol min="0" max="1" step="0.02" value="${musicMuted ? 0 : musicVolume}" />
        </div>
        <div style="border-top:1px solid rgba(226,214,200,0.75);padding-top:12px;display:flex;flex-direction:column;gap:8px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
            <span class="mono" style="font-size:10px;letter-spacing:.12em;color:var(--ink-faint)">SOUNDTRACK (${state.tracks.length})</span>
            <div style="display:flex;gap:5px">
              <input type="file" accept="audio/*" multiple class="hidden" data-up-track />
              ${track && !track.isAmbient && track.src ? `<a class="btn btn-sm btn-cream" style="padding:4px 9px;font-size:11px" href="${esc(track.src)}" download="${esc(track.title)}.mp3">↓ MP3</a>` : ''}
              <button type="button" class="btn btn-sm btn-cream" style="padding:4px 10px;font-size:11px" data-add-track>↑ Upload</button>
            </div>
          </div>
          <div class="music-playlist" data-plist></div>
        </div>
      `;
      panel.querySelector('[data-min]').addEventListener('click', () => { musicExpanded = false; renderMusic(); });
      panel.querySelector('[data-play]').addEventListener('click', togglePlay);
      panel.querySelector('[data-next]').addEventListener('click', nextTrack);
      panel.querySelector('[data-prev]').addEventListener('click', prevTrack);
      panel.querySelector('[data-loop]').addEventListener('click', () => { musicLoop = !musicLoop; audioEl.loop = musicLoop; renderMusic(); });
      panel.querySelector('[data-mute]').addEventListener('click', () => { musicMuted = !musicMuted; syncAudio(); renderMusic(); });
      panel.querySelector('#m-seek').addEventListener('input', (e) => {
        musicTime = Number(e.target.value);
        if (track && !track.isAmbient) audioEl.currentTime = musicTime;
        updateMusicClockDom();
      });
      panel.querySelector('[data-vol]').addEventListener('input', (e) => {
        musicVolume = Number(e.target.value);
        if (musicVolume > 0) musicMuted = false;
        syncAudio();
      });
      panel.querySelector('[data-add-track]').addEventListener('click', () => panel.querySelector('[data-up-track]').click());
      panel.querySelector('[data-up-track]').addEventListener('change', async (e) => {
        for (const f of Array.from(e.target.files || [])) {
          const s = await storeMedia(f, 'trk');
          const id = uid('trk');
          state.tracks.push({ id, title: f.name.replace(/\.[^.]+$/, ''), artist: 'Uploaded Audio', src: s.url, mediaId: s.mediaId, isAmbient: false, coverImage: 'images/vinyl-mood.jpg' });
          state.activeTrackId = id;
        }
        musicTime = 0; musicPlaying = true;
        schedulePersist(); applyMusicState(); renderMusic();
        toast('Audio added to soundtrack');
      });
      const plist = panel.querySelector('[data-plist]');
      state.tracks.forEach((t) => {
        const item = document.createElement('div');
        item.className = `playlist-item ${track && t.id === track.id ? 'active' : ''}`;
        item.innerHTML = `<span>♪ ${esc(t.title)}</span>`;
        item.addEventListener('click', () => { state.activeTrackId = t.id; musicTime = 0; musicPlaying = true; applyMusicState(); renderMusic(); });
        if (!t.isAmbient) {
          const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'icon-btn danger'; rm.style.width = '24px'; rm.style.height = '24px'; rm.textContent = '✕';
          rm.addEventListener('click', (e) => {
            e.stopPropagation();
            if (t.mediaId) deleteBlob(t.mediaId);
            state.tracks = state.tracks.filter((x) => x.id !== t.id);
            if (state.activeTrackId === t.id) state.activeTrackId = state.tracks[0] ? state.tracks[0].id : '';
            schedulePersist(); applyMusicState(); renderMusic();
          });
          item.appendChild(rm);
        }
        plist.appendChild(item);
      });
      root.appendChild(panel);
    }

    const pill = document.createElement('div');
    pill.className = 'music-pill';
    pill.innerHTML = `
      <button type="button" class="music-pill-play" data-pp>${musicPlaying ? '❚❚' : '▶'}</button>
      <button type="button" style="display:flex;align-items:center;gap:8px" data-ex>
        <div class="music-pill-info">
          <strong>${esc(track ? track.title : '2026 Soundtrack')}</strong>
          <span>${musicPlaying ? 'Now Playing' : 'Tap to listen'}</span>
        </div>
        <span style="font-size:12px;color:var(--ink-faint)">${musicExpanded ? '⌄' : '⌃'}</span>
      </button>
    `;
    pill.querySelector('[data-pp]').addEventListener('click', togglePlay);
    pill.querySelector('[data-ex]').addEventListener('click', () => { musicExpanded = !musicExpanded; renderMusic(); });
    root.appendChild(pill);
  }

  /* --------------------------------------------------------------------------
     VIDEO EXPORT MODAL (Real MediaRecorder WebM / MP4)
     -------------------------------------------------------------------------- */
  function openVideoExportModal() {
    const formats = VideoExp ? VideoExp.getSupportedFormats() : [];
    const scenes = VideoExp ? VideoExp.buildScenes(state) : [];
    const estSeconds = Math.round(scenes.reduce((s, x) => s + x.duration, 0) / 1000);
    const activeTrack = getActiveTrack();

    let selectedFormat = formats[0] || null;
    let includeMusic = true;
    let allowPhotos = true;
    let stage = formats.length > 0 ? 'setup' : 'unsupported'; // setup | recording | done | error | unsupported
    let errorMsg = '';
    let isTaintError = false;
    let progress = { percent: 0, label: 'Ready to record', elapsedMs: 0, totalMs: estSeconds * 1000 };
    let result = null;
    let controller = null;

    openModal({
      title: 'Create 2026 Recap Video',
      subtitle: 'Record a real cinematic video movie of your entire journey — opening title, memories, diaries, highlights, lessons, letter & finale.',
      sizeClass: 'wide',
      buildBody: (body, close) => {
        function cleanupResult() {
          if (result && result.url) URL.revokeObjectURL(result.url);
          result = null;
        }

        function fmtSize(bytes) {
          if (!bytes) return '0 KB';
          if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
          return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
        }

        function renderView() {
          body.innerHTML = '';

          if (stage === 'unsupported') {
            body.innerHTML = `
              <div class="rec-notice">
                <strong>Video recording is not supported in this browser.</strong><br/>
                Please open re:2026 in a modern version of Google Chrome, Microsoft Edge, or Firefox to export a WebM or MP4 video with MediaRecorder.
              </div>
            `;
            return;
          }

          if (stage === 'setup') {
            const meta = document.createElement('div');
            meta.className = 'video-meta-strip';
            meta.innerHTML = `<span><strong>${scenes.length}</strong> cinematic scenes</span><span>Estimated length: <strong>~${Voice.fmtTime(estSeconds)}</strong></span><span>Resolution: <strong>1280 × 720 (30fps)</strong></span>`;
            body.appendChild(meta);

            const fmtRow = document.createElement('div');
            fmtRow.className = 'video-option-row';
            fmtRow.innerHTML = `<div><strong style="font-size:14px">Export Format</strong><p style="margin:2px 0 0;font-size:12px;color:var(--ink-soft)">Only formats genuinely supported by your browser are shown.</p></div>`;
            const pills = document.createElement('div');
            pills.className = 'video-format-pills';
            formats.forEach((f) => {
              const b = document.createElement('button');
              b.type = 'button';
              b.className = `btn btn-sm ${selectedFormat && selectedFormat.id === f.id ? 'btn-primary' : 'btn-secondary'}`;
              b.textContent = f.label;
              b.addEventListener('click', () => { selectedFormat = f; renderView(); });
              pills.appendChild(b);
            });
            fmtRow.appendChild(pills);
            body.appendChild(fmtRow);

            const musicRow = document.createElement('div');
            musicRow.className = 'video-option-row';
            musicRow.innerHTML = `
              <div>
                <strong style="font-size:14px">Include Background Music</strong>
                <p style="margin:2px 0 0;font-size:12px;color:var(--ink-soft)">Uses <em>${esc(activeTrack ? activeTrack.title : 'Golden Hour Tape')}</em> when browser audio mixing is permitted.</p>
              </div>
              <div class="visibility-toggle">
                <button type="button" class="visibility-opt ${includeMusic ? 'active' : ''}" data-mu="on">♪ On</button>
                <button type="button" class="visibility-opt ${!includeMusic ? 'active private' : ''}" data-mu="off">Muted</button>
              </div>
            `;
            musicRow.querySelector('[data-mu="on"]').addEventListener('click', () => { includeMusic = true; renderView(); });
            musicRow.querySelector('[data-mu="off"]').addEventListener('click', () => { includeMusic = false; renderView(); });
            body.appendChild(musicRow);

            if (Share.isLocalFile()) {
              const localWarn = document.createElement('div');
              localWarn.className = 'rec-notice';
              localWarn.innerHTML = '<strong>Opened locally (file:///):</strong> Some browsers block reading local image pixels into a recorded video for security. If that happens, you can still export a clean typography-only movie now, or deploy to HTTPS for full photo &amp; music video export.';
              body.appendChild(localWarn);
            }

            const startRow = document.createElement('div');
            startRow.style.cssText = 'display:flex;justify-content:flex-end;gap:10px;padding-top:6px';
            const cancelBtn = document.createElement('button');
            cancelBtn.type = 'button'; cancelBtn.className = 'btn btn-secondary'; cancelBtn.textContent = 'Close';
            cancelBtn.addEventListener('click', close);
            const goBtn = document.createElement('button');
            goBtn.type = 'button'; goBtn.className = 'btn btn-primary'; goBtn.textContent = `● Start Recording (${selectedFormat.ext.toUpperCase()})`;
            goBtn.addEventListener('click', () => startRecording(true));
            startRow.appendChild(cancelBtn);
            startRow.appendChild(goBtn);
            body.appendChild(startRow);
          }

          if (stage === 'recording') {
            const box = document.createElement('div');
            box.className = 'video-progress-box';
            box.innerHTML = `
              <div class="video-progress-head">
                <strong style="display:flex;align-items:center;gap:8px"><span class="rec-dot"></span> Recording your 2026 movie…</strong>
                <span class="mono" data-vp-pct>${progress.percent}%</span>
              </div>
              <div class="progress-track"><div class="progress-fill" data-vp-bar style="width:${progress.percent}%"></div></div>
              <div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--ink-soft)">
                <span data-vp-lbl>${esc(progress.label)}</span>
                <span class="mono" data-vp-time>${Voice.fmtTime(progress.elapsedMs / 1000)} / ${Voice.fmtTime(progress.totalMs / 1000)}</span>
              </div>
              <p style="margin:4px 0 0;font-size:12px;color:var(--ink-faint)">Keep this tab visible while recording finishes.</p>
              <div style="display:flex;justify-content:flex-end">
                <button type="button" class="btn btn-sm btn-secondary" data-vp-cancel>Cancel Recording</button>
              </div>
            `;
            box.querySelector('[data-vp-cancel]').addEventListener('click', () => {
              if (controller) controller.cancel();
              controller = null;
              stage = 'setup';
              renderView();
              toast('Video recording cancelled');
            });
            body.appendChild(box);
          }

          if (stage === 'error') {
            const errBox = document.createElement('div');
            errBox.className = 'rec-notice';
            errBox.innerHTML = `<strong>Could not record video</strong><br/>${esc(errorMsg)}`;
            body.appendChild(errBox);

            const btns = document.createElement('div');
            btns.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px';
            const back = document.createElement('button');
            back.type = 'button'; back.className = 'btn btn-secondary'; back.textContent = 'Back';
            back.addEventListener('click', () => { stage = 'setup'; renderView(); });
            btns.appendChild(back);
            if (isTaintError) {
              const typo = document.createElement('button');
              typo.type = 'button'; typo.className = 'btn btn-primary'; typo.textContent = 'Export Typography-Only Video';
              typo.addEventListener('click', () => startRecording(false));
              btns.appendChild(typo);
            }
            body.appendChild(btns);
          }

          if (stage === 'done' && result) {
            const wrap = document.createElement('div');
            wrap.className = 'video-preview-wrap';
            const v = document.createElement('video');
            v.src = result.url;
            v.controls = true;
            v.playsInline = true;
            wrap.appendChild(v);
            body.appendChild(wrap);

            const info = document.createElement('div');
            info.className = 'video-meta-strip';
            info.innerHTML = `<span>Format: <strong>${result.ext.toUpperCase()}</strong></span><span>Size: <strong>${fmtSize(result.blob.size)}</strong></span><span>Length: <strong>~${Voice.fmtTime(result.durationMs / 1000)}</strong></span>`;
            body.appendChild(info);

            if (result.failedMedia && result.failedMedia.length > 0) {
              const warn = document.createElement('div');
              warn.className = 'rec-notice';
              const items = result.failedMedia.map((f) => `• ${esc(f.type)}: ${esc(f.name)} (${esc(f.reason)})`).join('<br/>');
              warn.innerHTML = `<strong>${result.failedMedia.length} media item(s) could not be included:</strong><br/>${items}`;
              body.appendChild(warn);
            }

            const actions = document.createElement('div');
            actions.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px';

            const again = document.createElement('button');
            again.type = 'button'; again.className = 'btn btn-secondary'; again.textContent = '↻ Record Again';
            again.addEventListener('click', () => { cleanupResult(); stage = 'setup'; renderView(); });

            const shareBtn = document.createElement('button');
            shareBtn.type = 'button'; shareBtn.className = 'btn btn-cream'; shareBtn.textContent = 'Share Video';
            shareBtn.addEventListener('click', async () => {
              const file = new File([result.blob], result.fileName, { type: result.mimeType });
              if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                try {
                  await navigator.share({ title: 'My 2026 Year Recap', text: 'Watch my 2026 journey video.', files: [file] });
                } catch (_) {}
              } else {
                toast('Direct video sharing is unavailable on this browser — use Download Video instead.');
              }
            });

            const dl = document.createElement('a');
            dl.className = 'btn btn-primary';
            dl.href = result.url;
            dl.download = result.fileName;
            dl.textContent = `↓ Download ${result.ext.toUpperCase()}`;

            actions.appendChild(again);
            actions.appendChild(shareBtn);
            actions.appendChild(dl);
            body.appendChild(actions);
          }
        }

        function updateProgressDom(p) {
          progress = p;
          const pctEl = body.querySelector('[data-vp-pct]');
          const barEl = body.querySelector('[data-vp-bar]');
          const lblEl = body.querySelector('[data-vp-lbl]');
          const timeEl = body.querySelector('[data-vp-time]');
          if (pctEl) pctEl.textContent = `${p.percent}%`;
          if (barEl) barEl.style.width = `${p.percent}%`;
          if (lblEl) lblEl.textContent = p.label;
          if (timeEl) timeEl.textContent = `${Voice.fmtTime(p.elapsedMs / 1000)} / ${Voice.fmtTime(p.totalMs / 1000)}`;
        }

        function startRecording(withPhotos) {
          allowPhotos = withPhotos;
          isTaintError = false;
          errorMsg = '';
          cleanupResult();
          stage = 'recording';
          renderView();

          controller = VideoExp.recordRecapVideo({
            state,
            format: selectedFormat,
            includeMusic,
            track: activeTrack,
            allowPhotos,
            onProgress: updateProgressDom,
          });

          controller.promise
            .then((res) => {
              controller = null;
              result = res;
              stage = 'done';
              renderView();
              toast(`Video ready (${fmtSize(res.blob.size)})`);
            })
            .catch((err) => {
              controller = null;
              if (err && err.message === 'CANCELLED') return;
              const msg = (err && err.message) || 'Unknown video export error.';
              isTaintError = msg.startsWith('TAINTED_LOCAL_FILE:');
              errorMsg = msg.replace(/^TAINTED_LOCAL_FILE:\s*/, '');
              stage = 'error';
              renderView();
            });
        }

        renderView();
        return () => {
          if (controller) controller.cancel();
          cleanupResult();
        };
      },
    });
  }

  /* --------------------------------------------------------------------------
     DEDICATED FULL-SCREEN VIEWER EXPERIENCE
     (Zero creator UI, pure cinematic storybook, sound only after interaction)
     -------------------------------------------------------------------------- */
  let viewerFinaleCtrl = null;
  let viewerFinaleTimers = [];
  let viewerObserver = null;

  function syncViewerSoundBtn(failed) {
    const btn = document.getElementById('viewer-sound-btn');
    if (btn) {
      if (failed) btn.innerHTML = '♪ Tap to Play';
      else btn.innerHTML = musicPlaying ? '♪ Music On' : '♪ Play Music';
    }
    const popPlay = document.getElementById('viewer-pop-play');
    if (popPlay) popPlay.textContent = musicPlaying ? 'Pause' : 'Play';
  }

  async function startViewerMusicFromClick() {
    const track = getActiveTrack();
    if (!track) return false;
    musicPlaying = true;
    if (track.isAmbient) {
      try {
        applyMusicState();
        syncViewerSoundBtn(false);
        return true;
      } catch (_) {
        musicPlaying = false;
        syncViewerSoundBtn(true);
        return false;
      }
    }
    // Uploaded audio track: explicitly await play() inside the user gesture
    ambient.stop();
    if (track.src && audioEl.src !== track.src) {
      audioEl.src = track.src;
      audioEl.load();
    }
    audioEl.loop = musicLoop;
    audioEl.volume = musicMuted ? 0 : musicVolume;
    try {
      await audioEl.play();
      syncViewerSoundBtn(false);
      return true;
    } catch (_) {
      musicPlaying = false;
      syncViewerSoundBtn(true);
      toast('Tap "♪ Tap to Play" in the top bar to start the music.');
      return false;
    }
  }

  function openViewer(customSnapshot) {
    viewerSnapshot = customSnapshot || null;
    viewerOpen = true;
    viewerEnvelopeOpen = {};
    viewerSoundPopOpen = false;
    // Load the creator's selected music when viewing a shared recap!
    if (viewerSnapshot && Array.isArray(viewerSnapshot.tracks) && viewerSnapshot.tracks.length > 0) {
      viewerTracks = viewerSnapshot.tracks;
      viewerActiveTrackId = viewerSnapshot.activeTrackId || viewerTracks[0].id;
    } else {
      viewerTracks = null;
      viewerActiveTrackId = '';
    }
    document.body.classList.add('viewer-active');
    renderMusic(); // hides bottom-right creator pill

    const srcMonths = viewerSnapshot
      ? viewerSnapshot.months
      : state.months.filter((m) => !m.skipped && (m.memories.length > 0 || (m.diary && m.diary.visibility === 'shared')));
    const srcBest = viewerSnapshot ? viewerSnapshot.bestOf : state.bestOf.filter((c) => c.entries.length > 0);
    const srcLessons = viewerSnapshot ? viewerSnapshot.lessons : state.lessons.filter((l) => l.answer.trim());
    const srcLetters = viewerSnapshot ? viewerSnapshot.letters : state.letters;
    const srcHero = viewerSnapshot ? viewerSnapshot.heroCollage : state.heroCollage.slice(0, 4);
    const srcFinale = viewerSnapshot ? viewerSnapshot.finale : state.finale;

    const root = document.getElementById('viewer-root');
    root.classList.remove('hidden');
    root.innerHTML = '';

    const overlay = document.createElement('div');
    overlay.className = 'viewer-overlay';

    // Top minimal reading progress line
    const prog = document.createElement('div');
    prog.className = 'viewer-progress-line';
    overlay.appendChild(prog);

    // Subtle floating HUD (Sound, Fullscreen API toggle, Exit)
    const hud = document.createElement('div');
    hud.className = 'viewer-top-hud';

    const soundBtn = document.createElement('button');
    soundBtn.type = 'button';
    soundBtn.id = 'viewer-sound-btn';
    soundBtn.className = 'viewer-hud-btn';
    soundBtn.innerHTML = musicPlaying ? '♪ Music On' : '♪ Play Music';
    soundBtn.addEventListener('click', () => {
      viewerSoundPopOpen = !viewerSoundPopOpen;
      soundPop.classList.toggle('hidden', !viewerSoundPopOpen);
      if (!musicPlaying && viewerSoundPopOpen) {
        startViewerMusicFromClick();
      }
    });

    const soundPop = document.createElement('div');
    soundPop.className = 'viewer-sound-pop hidden';
    const currentTrackObj = getActiveTrack();
    soundPop.innerHTML = `
      <div class="viewer-sound-pop-row">
        <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:130px">${esc(currentTrackObj ? currentTrackObj.title : 'Soundtrack')}</strong>
        <button type="button" class="btn btn-sm btn-primary" style="padding:4px 10px;font-size:11px" id="viewer-pop-play">${musicPlaying ? 'Pause' : 'Play'}</button>
      </div>
      <div class="viewer-sound-pop-row">
        <span class="mono" style="font-size:10px;color:var(--ink-faint)">VOL</span>
        <input type="range" class="warm-range" id="viewer-vol-range" min="0" max="1" step="0.02" value="${musicMuted ? 0 : musicVolume}" />
        <button type="button" class="icon-btn" id="viewer-mute-btn" style="width:28px;height:28px">${musicMuted ? '🔇' : '🔊'}</button>
      </div>
    `;
    soundPop.querySelector('#viewer-pop-play').addEventListener('click', () => {
      if (musicPlaying) togglePlay();
      else startViewerMusicFromClick();
    });
    soundPop.querySelector('#viewer-vol-range').addEventListener('input', (e) => {
      musicVolume = Number(e.target.value);
      if (musicVolume > 0) musicMuted = false;
      soundPop.querySelector('#viewer-mute-btn').textContent = musicMuted ? '🔇' : '🔊';
      syncAudio();
    });
    soundPop.querySelector('#viewer-mute-btn').addEventListener('click', () => {
      musicMuted = !musicMuted;
      soundPop.querySelector('#viewer-mute-btn').textContent = musicMuted ? '🔇' : '🔊';
      soundPop.querySelector('#viewer-vol-range').value = String(musicMuted ? 0 : musicVolume);
      syncAudio();
    });

    const fsBtn = document.createElement('button');
    fsBtn.type = 'button';
    fsBtn.className = 'viewer-hud-btn';
    fsBtn.innerHTML = `⤢ <span class="hide-xs">${document.fullscreenElement ? 'Exit Fullscreen' : 'Fullscreen'}</span>`;
    fsBtn.addEventListener('click', () => {
      if (!document.fullscreenElement && overlay.requestFullscreen) {
        overlay.requestFullscreen().catch(() => toast('Fullscreen unavailable in this window'));
      } else if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    });

    const exitBtn = document.createElement('button');
    exitBtn.type = 'button';
    exitBtn.className = 'viewer-hud-btn';
    exitBtn.style.background = 'var(--ink)';
    exitBtn.style.color = 'var(--cream)';
    exitBtn.style.borderColor = 'var(--ink)';
    exitBtn.textContent = viewerSnapshot ? 'Create My Own' : '✕ Exit';
    exitBtn.addEventListener('click', closeViewer);

    hud.appendChild(soundBtn);
    hud.appendChild(fsBtn);
    hud.appendChild(exitBtn);
    overlay.appendChild(hud);
    overlay.appendChild(soundPop);

    const t = (key) => getTxt(viewerSnapshot || state, key);
    // 1. Cinematic Opening Hero — Music starts ONLY after clicking "View Story"
    const heroEyebrow = viewerSnapshot && viewerSnapshot.isDemo ? 'Sample Story · Demo Preview' : t('viewerEyebrow');
    const hero = document.createElement('section');
    hero.className = 'viewer-hero';
    hero.innerHTML = `
      <span class="eyebrow centered">${esc(heroEyebrow)}</span>
      <h1 class="viewer-hero-title">${esc(t('heroTitle'))}</h1>
      <p class="viewer-hero-sub">${esc(t('heroSubtitle'))}</p>
      <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px">
        <button type="button" class="btn btn-lg btn-primary" data-view-story>${esc(t('viewerViewStoryBtn'))}</button>
        <button type="button" class="btn btn-lg btn-secondary" data-begin-quiet>${esc(t('viewerReadQuietlyBtn'))}</button>
      </div>
      <p class="viewer-music-hint">${esc(t('viewerMusicHint'))}</p>
      <div class="viewer-hero-strip">${srcHero.map((h) => `<img src="${esc(h.src)}" alt="${esc(h.caption)}" />`).join('')}</div>
    `;
    hero.querySelector('[data-view-story]').addEventListener('click', () => {
      startViewerMusicFromClick();
      const next = overlay.querySelector('[data-v-first]');
      if (next) next.scrollIntoView({ behavior: 'smooth' });
    });
    hero.querySelector('[data-begin-quiet]').addEventListener('click', () => {
      const next = overlay.querySelector('[data-v-first]');
      if (next) next.scrollIntoView({ behavior: 'smooth' });
    });
    overlay.appendChild(hero);

    // 2. Monthly Storytelling Chapters
    srcMonths.forEach((m, mi) => {
      const chap = document.createElement('section');
      chap.className = 'viewer-chapter reveal';
      if (mi === 0) chap.setAttribute('data-v-first', '');

      chap.innerHTML = `
        <div class="viewer-month-banner">
          <div class="viewer-divider"></div>
          <span class="m-num">Chapter ${String(m.index + 1).padStart(2, '0')} · ${esc(m.season || '')} 2026</span>
          <h2>${esc(m.name)}</h2>
          <p>${esc(m.prompt || '')}</p>
        </div>
      `;

      (m.memories || []).forEach((mem, memIdx) => {
        const hasMedia = mem.media && mem.media.length > 0;
        const block = document.createElement('div');
        block.className = `viewer-story-block reveal ${!hasMedia ? 'no-media' : memIdx % 2 === 1 ? 'flip' : ''}`;

        if (hasMedia) {
          const mc = document.createElement('div');
          mc.className = 'viewer-story-media';
          const stack = document.createElement('div');
          stack.className = `viewer-media-stack ${mem.media.length > 1 ? 'multi' : ''}`;
          mem.media.forEach((x) => {
            const fig = document.createElement('figure');
            fig.className = 'viewer-story-fig';
            if (x.type === 'video') {
              const v = document.createElement('video');
              v.src = x.src; v.controls = true; v.playsInline = true;
              fig.appendChild(v);
            } else {
              const img = document.createElement('img');
              img.src = x.src; img.alt = x.caption || mem.title;
              img.addEventListener('click', () => openLightbox(x));
              fig.appendChild(img);
            }
            if (x.caption) {
              const fc = document.createElement('figcaption');
              fc.textContent = x.caption;
              fig.appendChild(fc);
            }
            stack.appendChild(fig);
          });
          mc.appendChild(stack);
          block.appendChild(mc);
        }

        const tc = document.createElement('div');
        tc.className = 'viewer-story-text';
        tc.innerHTML = `${mem.date ? `<span class="memory-date">${esc(fmtDate(mem.date))}</span>` : ''}<h3>${esc(mem.title)}</h3>${mem.description ? `<p>${esc(mem.description)}</p>` : ''}`;
        if (mem.voiceNotes && mem.voiceNotes.length > 0) {
          const vl = document.createElement('div');
          vl.className = 'memory-voice-list';
          mem.voiceNotes.forEach((vn) => vl.appendChild(Voice.createAudioPlayer(vn)));
          tc.appendChild(vl);
        }
        block.appendChild(tc);
        chap.appendChild(block);
      });

      if (m.diary && m.diary.visibility === 'shared') {
        const db = document.createElement('div');
        db.className = 'viewer-diary-box reveal';
        db.innerHTML = `<span class="eyebrow">Monthly Diary</span><h3 class="serif" style="margin:0 0 14px;font-size:1.7rem;font-weight:400">${esc(m.diary.title)}</h3><div class="editorial-prose">${sanitizeRich(m.diary.contentHtml)}</div>`;
        chap.appendChild(db);
      }
      overlay.appendChild(chap);
    });

    // 3. Best of 2026 Gallery
    if (srcBest.length > 0) {
      const bSec = document.createElement('section');
      bSec.className = 'viewer-chapter reveal';
      if (!srcMonths.length) bSec.setAttribute('data-v-first', '');
      bSec.innerHTML = `<div class="viewer-month-banner"><div class="viewer-divider"></div><span class="m-num">${esc(t('bestEyebrow'))}</span><h2>${esc(t('bestTitle'))}</h2></div>`;
      const grid = document.createElement('div');
      grid.className = 'viewer-best-grid';
      srcBest.forEach((cat) => {
        cat.entries.forEach((e) => {
          const c = document.createElement('div');
          c.className = 'viewer-best-card';
          c.innerHTML = `${e.image ? `<img src="${esc(e.image)}" alt="${esc(e.title)}" />` : ''}<div class="viewer-best-card-body"><small>${esc(cat.label)}</small><h4>${esc(e.title)}</h4>${e.description ? `<p>${esc(e.description)}</p>` : ''}</div>`;
          grid.appendChild(c);
        });
      });
      bSec.appendChild(grid);
      overlay.appendChild(bSec);
    }

    // 4. Lessons of the Year
    if (srcLessons.length > 0) {
      const lSec = document.createElement('section');
      lSec.className = 'viewer-chapter reveal';
      lSec.innerHTML = `<div class="viewer-month-banner"><div class="viewer-divider"></div><span class="m-num">${esc(t('lessonsEyebrow'))}</span><h2>${esc(t('lessonsTitle'))}</h2></div>`;
      const list = document.createElement('div');
      list.className = 'viewer-lessons-list';
      srcLessons.forEach((l) => {
        const c = document.createElement('div');
        c.className = 'viewer-lesson-card';
        c.innerHTML = `<small>${esc(l.prompt)}</small><p>${esc(l.answer)}</p>`;
        list.appendChild(c);
      });
      lSec.appendChild(list);
      overlay.appendChild(lSec);
    }

    // 5. Animated Letters (interactive envelope opening in Viewer!)
    if (srcLetters.length > 0) {
      const ltSec = document.createElement('section');
      ltSec.className = 'viewer-chapter reveal';
      ltSec.innerHTML = `<div class="viewer-month-banner"><div class="viewer-divider"></div><span class="m-num">${esc(t('letterEyebrow'))}</span><h2>${esc(t('letterTitle'))}</h2></div>`;
      const wrap = document.createElement('div');
      wrap.style.display = 'flex'; wrap.style.flexDirection = 'column'; wrap.style.gap = '34px';

      function renderViewerLetters() {
        wrap.innerHTML = '';
        srcLetters.forEach((lt) => {
          const isOpen = Boolean(viewerEnvelopeOpen[lt.id]);
          const stage = document.createElement('div');
          stage.className = 'envelope-stage';
          if (!isOpen) {
            stage.innerHTML = `
              <div class="envelope-closed">
                <svg viewBox="0 0 600 375" class="envelope-svg" preserveAspectRatio="none">
                  <path d="M0 0 L300 175 L600 0 L600 18 L300 192 L0 18 Z" fill="#DFCCB7" opacity="0.55"/>
                  <path d="M0 0 L300 172 L600 0" fill="#F4ECE1" stroke="#D8C5B0" stroke-width="1.5"/>
                  <path d="M0 375 L220 175 M600 375 L380 175" stroke="#D8C5B0" stroke-width="1.2" fill="none"/>
                </svg>
                <div class="wax-seal">26</div>
                <div class="envelope-label">
                  <small>For ${esc(lt.recipientType)}</small>
                  <strong>${esc(lt.recipientName)}</strong>
                  <span class="hint">${esc(t('letterSealHint'))}</span>
                </div>
              </div>`;
            stage.querySelector('.envelope-closed').addEventListener('click', () => { viewerEnvelopeOpen[lt.id] = true; renderViewerLetters(); });
          } else {
            const box = document.createElement('div');
            box.className = 'letter-opened';
            box.innerHTML = `
              <div class="letter-top-bar">
                <span class="mono" style="font-size:11px;letter-spacing:.14em;color:var(--ink-soft)">TO ${esc(lt.recipientName.toUpperCase())}</span>
                <button type="button" class="btn btn-sm btn-secondary" data-refold>Refold</button>
              </div>
              <div class="letter-paper">
                <div><span class="mono" style="font-size:11px;color:var(--terracotta);letter-spacing:.16em">DECEMBER 2026</span><h3>${esc(lt.title)}</h3></div>
                <div class="editorial-prose serif" style="font-size:17.5px;line-height:1.9">${sanitizeRich(lt.bodyHtml)}</div>
                ${lt.photos && lt.photos.length ? `<div class="letter-photos">${lt.photos.map((p) => `<figure class="letter-photo-frame"><img src="${esc(p.src)}" alt="" />${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}
                <div data-v-lvn style="display:flex;flex-direction:column;gap:10px"></div>
              </div>`;
            box.querySelector('[data-refold]').addEventListener('click', () => { viewerEnvelopeOpen[lt.id] = false; renderViewerLetters(); });
            const vnHost = box.querySelector('[data-v-lvn]');
            (lt.voiceNotes || []).forEach((vn) => vnHost.appendChild(Voice.createAudioPlayer(vn)));
            stage.appendChild(box);
          }
          wrap.appendChild(stage);
        });
      }
      renderViewerLetters();
      ltSec.appendChild(wrap);
      overlay.appendChild(ltSec);
    }

    // 6. Cinematic Goodbye 2026 / Hello 2027 Finale
    const fin = document.createElement('section');
    fin.className = 'finale';
    fin.style.minHeight = '100vh';
    fin.innerHTML = `
      <img class="finale-bg" src="${esc(srcFinale.backgroundImage)}" alt="" />
      <div class="finale-veil"></div>
      <canvas class="finale-canvas"></canvas>
      <div class="finale-content">
        <span class="finale-chip">${esc(t('finaleChip'))}</span>
        <div class="finale-stage" data-vf-stage></div>
        ${srcFinale.closingMessage ? `<p class="finale-msg">${esc(srcFinale.closingMessage)}</p>` : ''}
        <div class="finale-actions">
          <button type="button" class="btn btn-lg btn-secondary" data-vf-replay>${esc(t('finaleReplayBtn'))}</button>
          <button type="button" class="btn btn-lg btn-cream" style="background:rgba(248,244,238,0.14);color:var(--cream);border-color:rgba(248,244,238,0.3)" data-vf-exit>${viewerSnapshot ? 'Create My Own' : 'Return to Editor'}</button>
        </div>
      </div>
    `;
    overlay.appendChild(fin);
    root.appendChild(overlay);

    const vCanvas = fin.querySelector('canvas');
    viewerFinaleCtrl = attachFinaleCanvas(vCanvas);
    const stage = fin.querySelector('[data-vf-stage]');
    let vPhase = 0;
    let vBurst = false;
    function renderVPhase(p) {
      if (p === 0) stage.innerHTML = `<h2 class="finale-heading">${esc(t('finaleGoodbye'))}</h2>`;
      else if (p === 1) stage.innerHTML = `<h2 class="finale-heading mid">${esc(t('finaleGratitude'))}</h2>`;
      else stage.innerHTML = `<p class="finale-pre">${esc(t('finalePre'))}</p><h2 class="finale-heading">${esc(t('finaleHello'))}</h2>`;
    }
    renderVPhase(0);
    fin.querySelector('[data-vf-replay]').addEventListener('click', () => {
      overlay.scrollTo({ top: 0, behavior: 'smooth' });
      vBurst = false;
    });
    fin.querySelector('[data-vf-exit]').addEventListener('click', closeViewer);

    // Reading progress & reveal observer inside viewer
    overlay.addEventListener('scroll', () => {
      const max = overlay.scrollHeight - overlay.clientHeight;
      prog.style.width = max > 0 ? `${Math.min(100, (overlay.scrollTop / max) * 100)}%` : '0%';
    });

    if (viewerObserver) viewerObserver.disconnect();
    viewerObserver = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('visible');
          if (en.target === fin && !vBurst) {
            viewerFinaleTimers.forEach(clearTimeout);
            viewerFinaleTimers = [
              setTimeout(() => renderVPhase(1), 2100),
              setTimeout(() => { renderVPhase(2); vBurst = true; if (viewerFinaleCtrl) viewerFinaleCtrl.spawn(); }, 4400),
            ];
          }
        }
      });
    }, { root: overlay, threshold: 0.12 });
    overlay.querySelectorAll('.reveal').forEach((el) => viewerObserver.observe(el));
    viewerObserver.observe(fin);

    // Also handle Escape key & fullscreenchange
    document.addEventListener('fullscreenchange', () => {
      fsBtn.textContent = document.fullscreenElement ? '⤢ Exit Fullscreen' : '⤢ Fullscreen';
    }, { once: false });
  }

  function closeViewer() {
    viewerOpen = false;
    viewerSnapshot = null;
    viewerTracks = null;
    viewerActiveTrackId = '';
    viewerSoundPopOpen = false;
    viewerFinaleTimers.forEach(clearTimeout);
    viewerFinaleTimers = [];
    if (viewerFinaleCtrl) { viewerFinaleCtrl.stop(); viewerFinaleCtrl = null; }
    if (viewerObserver) { viewerObserver.disconnect(); viewerObserver = null; }
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    const root = document.getElementById('viewer-root');
    root.classList.add('hidden');
    root.innerHTML = '';
    document.body.classList.remove('viewer-active');
    if (new URLSearchParams(window.location.search).has('view')) {
      history.replaceState(null, '', window.location.origin + window.location.pathname);
    }
    renderMusic();
  }

  /* --------------------------------------------------------------------------
     ORGANIZED "EDIT TEXT" MODAL (Makes every user-facing text customizable)
     -------------------------------------------------------------------------- */
  const TEXT_EDITOR_TABS = [
    {
      id: 'hero', label: 'Hero', fields: [
        { key: 'heroBrandTag', label: 'Brand Tagline' },
        { key: 'heroTitle', label: 'Main Heading' },
        { key: 'heroSubtitle', label: 'Subtitle / Description', multi: true },
        { key: 'heroPrimaryBtn', label: 'Primary Button Label' },
        { key: 'heroSecondaryBtn', label: 'Secondary Button Label' },
        { key: 'heroQuote', label: 'Floating Quote Note' },
        { key: 'heroQuoteMeta', label: 'Quote Caption Stamp' },
        { key: 'heroScrollHint', label: 'Scroll Hint' },
      ],
    },
    {
      id: 'nav', label: 'Navigation', fields: [
        { key: 'navMonths', label: 'Months Link' },
        { key: 'navBestOf', label: 'Best of Year Link' },
        { key: 'navLessons', label: 'Lessons Link' },
        { key: 'navLetter', label: 'Letter Link' },
        { key: 'navShare', label: 'Share Link' },
        { key: 'navViewJourney', label: 'View Journey Button' },
        { key: 'footerNote', label: 'Footer Note' },
      ],
    },
    {
      id: 'months', label: 'Months', fields: [
        { key: 'monthsEyebrow', label: 'Section Label' },
        { key: 'monthsTitle', label: 'Section Heading' },
        { key: 'monthsSubtitle', label: 'Section Description', multi: true },
        { key: 'monthsAddBtn', label: 'Add Memory Button' },
        { key: 'monthsDiaryBtn', label: 'Monthly Diary Button' },
        { key: 'monthsSkipBtn', label: 'Skip Month Button' },
        { key: 'monthsEmptyTitleSuffix', label: 'Empty Month Heading Suffix' },
        { key: 'monthsEmptyDesc', label: 'Empty Month Description', multi: true },
      ],
      extra: 'months',
    },
    {
      id: 'best', label: 'Best & Lessons', fields: [
        { key: 'bestEyebrow', label: 'Best Of Section Label' },
        { key: 'bestTitle', label: 'Best Of Heading' },
        { key: 'bestSubtitle', label: 'Best Of Description', multi: true },
        { key: 'bestEmptyLabel', label: 'Best Of Empty Card Label' },
        { key: 'lessonsEyebrow', label: 'Lessons Section Label' },
        { key: 'lessonsTitle', label: 'Lessons Heading' },
        { key: 'lessonsSubtitle', label: 'Lessons Description', multi: true },
        { key: 'lessonsIndexLabel', label: 'Prompts List Heading' },
        { key: 'lessonsPlaceholder', label: 'Journal Answer Placeholder' },
        { key: 'lessonsPrevBtn', label: 'Previous Prompt Button' },
        { key: 'lessonsNextBtn', label: 'Next Prompt Button' },
      ],
      extra: 'lessons',
    },
    {
      id: 'letter', label: 'Letter & Share', fields: [
        { key: 'letterEyebrow', label: 'Letter Section Label' },
        { key: 'letterTitle', label: 'Letter Heading' },
        { key: 'letterSubtitle', label: 'Letter Description', multi: true },
        { key: 'letterSealHint', label: 'Envelope Seal Hint' },
        { key: 'letterNewBtn', label: 'New Letter Button' },
        { key: 'shareEyebrow', label: 'Share Section Label' },
        { key: 'shareTitle', label: 'Share Heading' },
        { key: 'shareSubtitle', label: 'Share Description', multi: true },
        { key: 'shareCardTitle', label: 'Share Preview Card Title' },
      ],
    },
    {
      id: 'ending', label: 'Ending & Viewer', fields: [
        { key: 'finaleChip', label: 'Ending Badge Text' },
        { key: 'finaleGoodbye', label: 'Goodbye 2026 Heading' },
        { key: 'finaleGratitude', label: 'Thank You Transition Text' },
        { key: 'finalePre', label: 'Hello 2027 Subtitle' },
        { key: 'finaleHello', label: 'Hello 2027 Heading' },
        { key: 'finaleClosingMessage', label: 'Ending Closing Message', multi: true },
        { key: 'finaleReplayBtn', label: 'Replay Journey Button' },
        { key: 'finaleCelebrationBtn', label: 'Replay Celebration Button' },
        { key: 'viewerEyebrow', label: 'Viewer Opening Eyebrow' },
        { key: 'viewerViewStoryBtn', label: 'Viewer Start Button' },
        { key: 'viewerReadQuietlyBtn', label: 'Viewer Quiet Button' },
        { key: 'viewerMusicHint', label: 'Viewer Music Hint' },
      ],
    },
  ];

  function openNewStoryModal() {
    let chosen = state.storyType || 'personal';
    openModal({
      title: '✦ Create a New Story',
      subtitle: 'Pick a starting template. Your new recap starts with its own default text and gets a fresh unique shareable link — your previously published links stay safely untouched.',
      sizeClass: 'wide',
      buildBody: (body) => {
        const grid = document.createElement('div');
        grid.className = 'template-grid';
        function renderGrid() {
          grid.innerHTML = '';
          STORY_TEMPLATES.forEach((tpl) => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = `template-card ${chosen === tpl.id ? 'selected' : ''}`;
            card.innerHTML = `<span class="t-icon">${tpl.icon}</span><strong>${esc(tpl.label)}</strong><span>${esc(tpl.desc)}</span>`;
            card.addEventListener('click', () => { chosen = tpl.id; renderGrid(); });
            grid.appendChild(card);
          });
        }
        renderGrid();
        body.appendChild(grid);
      },
      buildFooter: (foot, close) => {
        foot.style.justifyContent = 'flex-end';
        const cancel = document.createElement('button');
        cancel.type = 'button'; cancel.className = 'btn btn-secondary'; cancel.textContent = 'Cancel';
        cancel.addEventListener('click', close);
        const start = document.createElement('button');
        start.type = 'button'; start.className = 'btn btn-primary'; start.textContent = 'Start This Story';
        start.addEventListener('click', () => {
          const tpl = STORY_TEMPLATES.find((x) => x.id === chosen) || STORY_TEMPLATES[3];
          const fresh = createInitialState(chosen);
          // Start clean personal story with its own defaults & fresh share ID (zero demo mixing!)
          fresh.isDemo = false;
          fresh.share = { id: '', ownerToken: '', visibility: 'public', url: '', publishedAt: '' };
          if (chosen !== 'personal') {
            fresh.months.forEach((m) => { m.memories = []; m.diary = undefined; });
            fresh.bestOf.forEach((c) => { c.entries = []; });
            fresh.letters = [];
          } else {
            // Fresh blank personal year recap (keep clean neutral copy, no leftover sample memories!)
            fresh.months.forEach((m) => { m.memories = []; m.diary = undefined; });
            fresh.bestOf.forEach((c) => { c.entries = []; });
            fresh.letters = [];
            fresh.lessons.forEach((l) => { l.answer = ''; });
          }
          fresh.finale.closingMessage = fresh.siteText.finaleClosingMessage || DEFAULT_SITE_TEXT.finaleClosingMessage;
          state = fresh;
          activeMonth = 0;
          activeLessonId = state.lessons[0] ? state.lessons[0].id : 'les-1';
          activeLetterId = state.letters[0] ? state.letters[0].id : '';
          envelopeOpen = false;
          schedulePersist();
          close();
          renderApp();
          toast(`Created your new ${tpl.label}!`);
        });
        foot.appendChild(cancel);
        foot.appendChild(start);
      },
    });
  }

  function openTextEditorModal(initialTab) {
    if (!state.siteText) state.siteText = { ...DEFAULT_SITE_TEXT };
    const draft = Object.assign({}, DEFAULT_SITE_TEXT, state.siteText, {
      finaleClosingMessage: (state.finale && state.finale.closingMessage) || state.siteText.finaleClosingMessage || DEFAULT_SITE_TEXT.finaleClosingMessage,
    });
    const monthDrafts = state.months.map((m) => ({ name: m.name, prompt: m.prompt }));
    const lessonDrafts = state.lessons.map((l) => ({ prompt: l.prompt, hint: l.hint }));
    const catDrafts = state.bestOf.map((c) => ({ label: c.label, subtitle: c.subtitle }));
    let curTab = initialTab || 'hero';

    openModal({
      title: '✎ Customize Story & Edit Text',
      subtitle: 'Every heading, subtitle, button, prompt, and ending message is editable. Watch the live preview update as you type.',
      sizeClass: 'wide',
      buildBody: (body) => {
        function updatePreview(box) {
          if (!box) return;
          if (curTab === 'ending') {
            box.innerHTML = `<small>Live Ending Preview</small><strong>${esc(draft.finaleGoodbye)} → ${esc(draft.finaleHello)}</strong><p>${esc(draft.finaleClosingMessage)}</p>`;
          } else if (curTab === 'months') {
            box.innerHTML = `<small>Live Section Preview</small><strong>${esc(draft.monthsTitle)}</strong><p>${esc(draft.monthsSubtitle)}</p>`;
          } else if (curTab === 'best') {
            box.innerHTML = `<small>Live Section Preview</small><strong>${esc(draft.lessonsTitle)}</strong><p>${esc(draft.lessonsSubtitle)}</p>`;
          } else if (curTab === 'letter') {
            box.innerHTML = `<small>Live Letter Preview</small><strong>${esc(draft.letterTitle)}</strong><p>${esc(draft.letterSubtitle)}</p>`;
          } else if (curTab === 'nav') {
            box.innerHTML = `<small>Live Navigation Preview</small><strong>${esc(draft.navMonths)} · ${esc(draft.navBestOf)} · ${esc(draft.navLessons)} · ${esc(draft.navLetter)} · ${esc(draft.navShare)}</strong><p>Footer: ${esc(draft.footerNote)}</p>`;
          } else {
            box.innerHTML = `<small>Live Hero Preview</small><strong>${esc(draft.heroTitle)}</strong><p>${esc(draft.heroSubtitle)}</p>`;
          }
        }

        function render() {
          body.innerHTML = '';
          const tabBar = document.createElement('div');
          tabBar.className = 'text-tabs';
          TEXT_EDITOR_TABS.forEach((t) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `text-tab ${curTab === t.id ? 'active' : ''}`;
            b.textContent = t.label;
            b.addEventListener('click', () => { curTab = t.id; render(); });
            tabBar.appendChild(b);
          });
          body.appendChild(tabBar);

          const previewBox = document.createElement('div');
          previewBox.className = 'live-preview-box';
          updatePreview(previewBox);
          body.appendChild(previewBox);

          const tabObj = TEXT_EDITOR_TABS.find((x) => x.id === curTab) || TEXT_EDITOR_TABS[0];
          const grid = document.createElement('div');
          grid.style.cssText = 'display:flex;flex-direction:column;gap:14px';

          tabObj.fields.forEach((f) => {
            const row = document.createElement('div');
            row.className = 'text-field-row';
            const head = document.createElement('div');
            head.className = 'text-field-head';
            head.innerHTML = `<label style="margin:0;font-family:var(--font-mono);font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--ink-faint)">${esc(f.label)}</label>`;
            const rst = document.createElement('button');
            rst.type = 'button'; rst.className = 'text-reset-link'; rst.textContent = 'Reset';
            const inp = f.multi ? document.createElement('textarea') : document.createElement('input');
            inp.className = f.multi ? 'textarea' : 'input';
            if (f.multi) inp.rows = 2;
            inp.value = draft[f.key] || '';
            inp.addEventListener('input', (e) => { draft[f.key] = e.target.value; updatePreview(previewBox); });
            rst.addEventListener('click', () => { draft[f.key] = DEFAULT_SITE_TEXT[f.key]; inp.value = DEFAULT_SITE_TEXT[f.key]; updatePreview(previewBox); });
            head.appendChild(rst);
            row.appendChild(head);
            row.appendChild(inp);
            grid.appendChild(row);
          });

          if (tabObj.extra === 'months') {
            const hdr = document.createElement('div');
            hdr.style.cssText = 'padding-top:14px;border-top:1px solid var(--border);font-family:var(--font-mono);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--terracotta)';
            hdr.textContent = 'Monthly Titles & Introductory Descriptions';
            grid.appendChild(hdr);
            monthDrafts.forEach((md, idx) => {
              const pair = document.createElement('div');
              pair.className = 'form-grid-3';
              pair.innerHTML = `<input class="input" value="${esc(md.prompt)}" placeholder="Month intro..." /><input class="input" value="${esc(md.name)}" placeholder="Month title..." />`;
              pair.children[0].addEventListener('input', (e) => { md.prompt = e.target.value; });
              pair.children[1].addEventListener('input', (e) => { md.name = e.target.value; });
              pair.style.order = String(idx);
              // Swap so name is left, prompt is right
              pair.innerHTML = '';
              const nIn = document.createElement('input'); nIn.className = 'input'; nIn.value = md.name; nIn.placeholder = MONTH_META[idx].name;
              const pIn = document.createElement('input'); pIn.className = 'input'; pIn.value = md.prompt; pIn.placeholder = MONTH_META[idx].prompt;
              nIn.addEventListener('input', (e) => { md.name = e.target.value; });
              pIn.addEventListener('input', (e) => { md.prompt = e.target.value; });
              pair.style.gridTemplateColumns = '1fr 2fr';
              pair.appendChild(nIn); pair.appendChild(pIn);
              grid.appendChild(pair);
            });
          }

          if (tabObj.extra === 'lessons') {
            const hdr1 = document.createElement('div');
            hdr1.style.cssText = 'padding-top:14px;border-top:1px solid var(--border);font-family:var(--font-mono);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--terracotta)';
            hdr1.textContent = 'Journal Prompts & Hints';
            grid.appendChild(hdr1);
            lessonDrafts.forEach((ld) => {
              const pair = document.createElement('div');
              pair.className = 'form-grid-2';
              const q = document.createElement('input'); q.className = 'input'; q.value = ld.prompt; q.placeholder = 'Prompt question...';
              const h = document.createElement('input'); h.className = 'input'; h.value = ld.hint; h.placeholder = 'Hint text...';
              q.addEventListener('input', (e) => { ld.prompt = e.target.value; });
              h.addEventListener('input', (e) => { ld.hint = e.target.value; });
              pair.appendChild(q); pair.appendChild(h);
              grid.appendChild(pair);
            });

            const hdr2 = document.createElement('div');
            hdr2.style.cssText = 'padding-top:14px;border-top:1px solid var(--border);font-family:var(--font-mono);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--terracotta)';
            hdr2.textContent = 'Best of 2026 Category Titles & Descriptions';
            grid.appendChild(hdr2);
            catDrafts.forEach((cd) => {
              const pair = document.createElement('div');
              pair.className = 'form-grid-2';
              const l = document.createElement('input'); l.className = 'input'; l.value = cd.label; l.placeholder = 'Category title...';
              const s = document.createElement('input'); s.className = 'input'; s.value = cd.subtitle; s.placeholder = 'Short description...';
              l.addEventListener('input', (e) => { cd.label = e.target.value; });
              s.addEventListener('input', (e) => { cd.subtitle = e.target.value; });
              pair.appendChild(l); pair.appendChild(s);
              grid.appendChild(pair);
            });
          }

          body.appendChild(grid);
        }
        render();
      },
      buildFooter: (foot, close) => {
        const restoreAll = document.createElement('button');
        restoreAll.type = 'button';
        restoreAll.className = 'btn btn-sm btn-cream';
        restoreAll.textContent = '↺ Restore All Defaults';
        restoreAll.addEventListener('click', () => {
          if (!confirm('Restore all website labels, headings, and prompts back to default text?')) return;
          state.siteText = { ...DEFAULT_SITE_TEXT };
          state.months.forEach((m, i) => { m.name = MONTH_META[i].name; m.prompt = MONTH_META[i].prompt; });
          schedulePersist(); close(); renderApp(); toast('Default text restored');
        });

        const right = document.createElement('div');
        right.style.display = 'flex'; right.style.gap = '8px';
        const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'btn btn-secondary'; cancel.textContent = 'Cancel';
        cancel.addEventListener('click', close);
        const save = document.createElement('button'); save.type = 'button'; save.className = 'btn btn-primary'; save.textContent = 'Save All Text';
        save.addEventListener('click', () => {
          state.siteText = Object.assign({}, DEFAULT_SITE_TEXT, draft);
          if (draft.finaleClosingMessage !== undefined) {
            state.finale.closingMessage = draft.finaleClosingMessage;
          }
          state.months.forEach((m, i) => {
            if (monthDrafts[i]) {
              m.name = monthDrafts[i].name.trim() || MONTH_META[i].name;
              m.prompt = monthDrafts[i].prompt.trim();
            }
          });
          state.lessons.forEach((l, i) => {
            if (lessonDrafts[i]) {
              l.prompt = lessonDrafts[i].prompt.trim() || l.prompt;
              l.hint = lessonDrafts[i].hint.trim();
            }
          });
          state.bestOf.forEach((c, i) => {
            if (catDrafts[i]) {
              c.label = catDrafts[i].label.trim() || c.label;
              c.subtitle = catDrafts[i].subtitle.trim();
            }
          });
          schedulePersist(); close(); renderApp(); toast('Website text saved!');
        });
        right.appendChild(cancel); right.appendChild(save);
        foot.appendChild(restoreAll); foot.appendChild(right);
      },
    });
  }

  /* --------------------------------------------------------------------------
     MAIN CREATOR / EDITOR RENDER
     -------------------------------------------------------------------------- */
  let mainObserver = null;
  let mainFinaleCtrl = null;

  function renderApp() {
    const app = document.getElementById('app');
    if (mainObserver) { mainObserver.disconnect(); mainObserver = null; }
    if (mainFinaleCtrl) { mainFinaleCtrl.stop(); mainFinaleCtrl = null; }
    finaleTimers.forEach(clearTimeout); finaleTimers = [];

    const prog = computeProgress(state);
    const totalMemories = state.months.reduce((s, m) => s + m.memories.length, 0);
    const totalDiaries = state.months.filter((m) => m.diary && m.diary.contentHtml.trim()).length;
    const activeCatMonths = viewMode === 'shared' ? state.months.filter((m) => !m.skipped) : state.months;
    const activeBest = viewMode === 'shared' ? state.bestOf.filter((c) => c.entries.length > 0) : state.bestOf;
    const activeLessonIdx = Math.max(0, state.lessons.findIndex((l) => l.id === activeLessonId));
    const activeLesson = state.lessons[activeLessonIdx];
    const answeredCount = state.lessons.filter((l) => l.answer.trim()).length;
    const activeLetter = state.letters.find((l) => l.id === activeLetterId) || state.letters[0] || null;
    const shareStatus = Share.getShareStatus();
    const hasRealShareUrl = shareStatus.canShareLink && Share.isRealHttpsUrl(state.share.url) && state.share.visibility === 'public';
    const tx = (key) => getTxt(state, key);

    app.innerHTML = `
      <!-- NAVBAR -->
      <header class="navbar" id="navbar">
        <div class="navbar-inner">
          <a href="#top" class="logo">re:<span class="text-terracotta">2026</span>.<span class="edition">Edition</span></a>
          <nav class="nav-links">
            <a href="#months">${esc(tx('navMonths'))}</a>
            <a href="#best-of">${esc(tx('navBestOf'))}</a>
            <a href="#lessons">${esc(tx('navLessons'))}</a>
            <a href="#letter">${esc(tx('navLetter'))}</a>
            <a href="#share">${esc(tx('navShare'))}</a>
          </nav>
          <div class="nav-actions">
            <span class="nav-progress"><span class="dot"></span><span class="mono">${prog.pct}%</span> captured</span>
            ${viewMode === 'edit' ? `<button type="button" class="btn btn-sm btn-cream" data-open-text-editor title="Edit all website text">✎ <span class="hide-xs">Edit Text</span></button>` : ''}
            <button type="button" class="btn btn-sm btn-primary" data-open-viewer>✦ <span class="hide-xs">${esc(tx('navViewJourney'))}</span></button>
            <button type="button" class="btn btn-sm btn-secondary" data-toggle-mode>${viewMode === 'shared' ? '👁<span class="hide-xs"> Shared</span>' : '✎<span class="hide-xs"> Mode</span>'}</button>
            <button type="button" class="mobile-menu-btn" data-mobile-toggle aria-label="Menu">☰</button>
          </div>
        </div>
        <div class="mobile-drawer ${mobileMenuOpen ? 'open' : ''}" id="mobile-drawer">
          <a href="#months">${esc(tx('navMonths'))}</a>
          <a href="#best-of">${esc(tx('navBestOf'))}</a>
          <a href="#lessons">${esc(tx('navLessons'))}</a>
          <a href="#letter">${esc(tx('navLetter'))}</a>
          <a href="#share">${esc(tx('navShare'))}</a>
          <a href="#finale">${esc(tx('finaleGoodbye'))}</a>
          ${viewMode === 'edit' ? `<button type="button" class="btn btn-sm btn-cream" style="margin-top:6px" data-open-text-editor>✎ Edit Website Text</button>` : ''}
        </div>
      </header>

      <!-- HERO -->
      <section id="top" class="hero">
        <div class="hero-glow-1"></div><div class="hero-glow-2"></div>
        <input type="file" accept="image/*" class="hidden" id="hero-upload-input" />
        ${state.isDemo && viewMode === 'edit' ? `
          <div class="demo-banner" id="demo-banner">
            <div class="demo-banner-left">
              <span class="demo-badge">✦ Sample Story</span>
              <span>Exploring a pre-filled demo recap — edit anything to make it yours, or start fresh.</span>
            </div>
            <div class="demo-banner-actions">
              <button type="button" class="btn btn-sm btn-secondary" data-explore-demo>Explore Sample Story</button>
              <button type="button" class="btn btn-sm btn-primary" data-open-new-story>Create My Story</button>
            </div>
          </div>
        ` : ''}
        <div class="hero-grid">
          <div class="hero-copy">
            <div class="hero-brand-pill"><strong>re:<span class="text-terracotta">2026</span>.</strong><span class="sep"></span><span>${esc(tx('heroBrandTag'))}</span></div>
            <h1 class="hero-title">${esc(tx('heroTitle'))}</h1>
            <p class="hero-subtitle">${esc(tx('heroSubtitle'))}</p>
            <div class="hero-cta">
              <button type="button" class="btn btn-lg btn-primary" data-open-new-story>Create My Story →</button>
              <button type="button" class="btn btn-lg btn-secondary" data-explore-demo>Explore Sample Story</button>
            </div>
            ${viewMode === 'edit' ? `
              <div class="creator-story-bar">
                <button type="button" class="btn btn-sm btn-cream" data-open-viewer>✦ Preview Current Story</button>
                <button type="button" class="btn btn-sm btn-cream" data-open-text-editor>✎ Customize Story Text</button>
              </div>
            ` : ''}
            <div class="hero-stats">
              <div class="hero-stat"><strong>12</strong><span>Chapters</span></div>
              <div class="hero-stat"><strong>${totalMemories}</strong><span>Memories</span></div>
              <div class="hero-stat"><strong>${totalDiaries}</strong><span>Diary Notes</span></div>
              <div class="hero-stat"><strong>365</strong><span>Days Lived</span></div>
            </div>
          </div>
          <div class="hero-collage-wrap">
            <div class="hero-collage" id="hero-collage"></div>
            <div class="hero-quote-chip"><div class="mark">“</div><div><p>${esc(tx('heroQuote'))}</p><span>${esc(tx('heroQuoteMeta'))}</span></div></div>
            ${viewMode === 'edit' ? `<button type="button" class="btn btn-sm btn-secondary hero-collage-add" data-hero-add>＋ Replace / Add Collage</button>` : ''}
          </div>
        </div>
        <div class="scroll-hint"><a href="#months"><span>${esc(tx('heroScrollHint'))}</span><span class="arrow-circle">↓</span></a></div>
      </section>

      <!-- MONTHLY RECAP -->
      <section id="months" class="section">
        <div class="container">
          <div class="section-header-row reveal">
            <div>
              <span class="eyebrow">${esc(tx('monthsEyebrow'))}</span>
              <h2 class="section-title">${esc(tx('monthsTitle'))}</h2>
              <p class="section-subtitle">${esc(tx('monthsSubtitle'))}</p>
            </div>
            <div class="progress-card">
              <div class="progress-top"><span>Year Progress</span><strong>${prog.pct}%</strong></div>
              <div class="progress-track"><div class="progress-fill" style="width:${prog.pct}%"></div></div>
              <p class="progress-note"><strong>${prog.done}</strong> of <strong>${prog.total}</strong> active months captured${prog.skipped ? ` · ${prog.skipped} skipped` : ''}</p>
            </div>
          </div>
          <div class="month-timeline-bar"><div class="month-timeline no-scrollbar" id="month-timeline"></div></div>
          <div class="months-stack" id="months-stack"></div>
        </div>
      </section>

      <!-- BEST OF 2026 -->
      <section id="best-of" class="section alt">
        <div class="container">
          <div class="reveal" style="margin-bottom:44px">
            <span class="eyebrow">${esc(tx('bestEyebrow'))}</span>
            <h2 class="section-title">${esc(tx('bestTitle'))}</h2>
            <p class="section-subtitle">${esc(tx('bestSubtitle'))}</p>
          </div>
          <div class="best-grid" id="best-grid"></div>
        </div>
      </section>

      <!-- LESSONS OF THE YEAR -->
      <section id="lessons" class="section">
        <div class="container">
          <div class="section-header-row reveal">
            <div>
              <span class="eyebrow">${esc(tx('lessonsEyebrow'))}</span>
              <h2 class="section-title">${esc(tx('lessonsTitle'))}</h2>
              <p class="section-subtitle">${esc(tx('lessonsSubtitle'))}</p>
            </div>
            <span class="pill-badge accent" style="padding:8px 15px;font-size:12px">✒ ${answeredCount} / ${state.lessons.length} written</span>
          </div>
          <div class="journal-spread reveal" id="journal-spread"></div>
        </div>
      </section>

      <!-- LETTER TO SOMEONE SPECIAL -->
      <section id="letter" class="section alt">
        <div class="container" style="max-width:1020px">
          <div class="reveal" style="text-align:center;margin-bottom:36px">
            <span class="eyebrow centered">${esc(tx('letterEyebrow'))}</span>
            <h2 class="section-title">${esc(tx('letterTitle'))}</h2>
            <p class="section-subtitle" style="margin:14px auto 0">${esc(tx('letterSubtitle'))}</p>
          </div>
          <div class="letter-pills" id="letter-pills"></div>
          <div class="envelope-stage" id="envelope-stage"></div>
        </div>
      </section>

      <!-- SHARE MY 2026 JOURNEY -->
      <section id="share" class="section">
        <div class="container">
          <div class="reveal" style="margin-bottom:36px">
            <span class="eyebrow">${esc(tx('shareEyebrow'))}</span>
            <h2 class="section-title">${esc(tx('shareTitle'))}</h2>
            <p class="section-subtitle">${esc(tx('shareSubtitle'))}</p>
          </div>
          <div class="share-card reveal" id="share-card">
            <div>
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">
                <strong class="serif" style="font-size:1.3rem;font-weight:500">Shareable Link</strong>
                <div class="visibility-toggle">
                  <button type="button" class="visibility-opt ${state.share.visibility !== 'private' ? 'active' : ''}" data-sv="public">🌐 Public</button>
                  <button type="button" class="visibility-opt ${state.share.visibility === 'private' ? 'active private' : ''}" data-sv="private">🔒 Private</button>
                </div>
              </div>

              ${viewMode === 'edit' && !shareStatus.canShareLink ? `
                <div class="share-status-banner">
                  <strong>${esc(shareStatus.message)}</strong>
                  <span>${esc(shareStatus.detail)}</span>
                </div>
              ` : ''}

              <div class="share-link-box">
                <input type="text" class="share-link-input" id="share-url-input" readonly value="${hasRealShareUrl ? esc(state.share.url) : ''}" placeholder="${shareStatus.canShareLink ? 'Click Generate Link to create your unique URL' : esc(shareStatus.message)}" />
                <button type="button" class="btn btn-sm btn-primary" data-gen-link ${!shareStatus.canShareLink || state.share.visibility === 'private' ? 'disabled' : ''}>${hasRealShareUrl ? 'Update Link' : 'Generate Link'}</button>
                <button type="button" class="btn btn-sm btn-secondary" data-copy-link ${!hasRealShareUrl ? 'disabled' : ''}>Copy Link</button>
              </div>
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;min-height:20px;margin:6px 4px 0">
                <p id="share-progress-msg" style="margin:0;font-size:12px;color:var(--terracotta)">${state.share.publishedAt && hasRealShareUrl ? `Last updated ${esc(new Date(state.share.publishedAt).toLocaleString())} · ID: ${esc(state.share.id)}` : ''}</p>
                ${viewMode === 'edit' && hasRealShareUrl ? `<button type="button" style="font-size:11.5px;color:var(--ink-soft);text-decoration:underline" data-new-share-id>+ New Recap URL</button>` : ''}
              </div>

              <div class="share-platform-grid">
                <button type="button" class="share-plat-btn" data-share-wa ${!hasRealShareUrl ? 'disabled' : ''}>WhatsApp</button>
                <button type="button" class="share-plat-btn" data-share-fb ${!hasRealShareUrl ? 'disabled' : ''}>Facebook</button>
                <button type="button" class="share-plat-btn" data-share-ig ${!hasRealShareUrl ? 'disabled' : ''}>Instagram</button>
                <button type="button" class="share-plat-btn" data-share-native ${!hasRealShareUrl ? 'disabled' : ''}>Device Share</button>
              </div>

              <div class="export-row" style="padding-top:14px;border-top:1px solid rgba(226,214,200,0.75)">
                <button type="button" class="btn btn-primary" data-create-video>🎬 Create Video</button>
                <button type="button" class="btn btn-secondary" data-open-viewer>✦ View My Journey</button>
                <button type="button" class="btn btn-cream" data-export-pdf>↓ Save as PDF</button>
                <button type="button" class="btn btn-cream" data-export-json>↓ Backup JSON</button>
              </div>
            </div>

            <div class="share-preview-card">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span class="serif" style="font-weight:600;font-size:1.15rem">re:<span class="text-terracotta">2026</span>.</span>
                <span class="pill-badge ${state.share.visibility === 'private' ? 'dark' : shareStatus.canShareLink ? 'accent' : ''}">${state.share.visibility === 'private' ? 'Private' : shareStatus.canShareLink ? 'Cloud Ready' : 'Local Mode'}</span>
              </div>
              <div class="share-mini-collage">
                ${state.heroCollage.slice(0, 3).map((h) => `<img src="${esc(h.src)}" alt="" />`).join('')}
              </div>
              <div>
                <h4 class="serif" style="margin:0;font-size:1.3rem;font-weight:400">${esc(tx('shareCardTitle'))}</h4>
                <p style="margin:4px 0 0;font-size:12.5px;color:var(--ink-soft)">${totalMemories} memories · ${state.bestOf.reduce((a, c) => a + c.entries.length, 0)} highlights · ${state.letters.length} letter(s)</p>
              </div>
              ${viewMode === 'edit' ? `
                <div class="cap-grid">
                  <div class="cap-item local"><strong>Works Locally</strong>Editing, Full-Screen Viewer, PDF export, JSON backup, audio upload, diary &amp; local storage.</div>
                  <div class="cap-item cloud"><strong>Needs HTTPS / Backend</strong>Real cross-device share links, live mic recording &amp; photo-rich video export across browsers.</div>
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      </section>

      <!-- FINALE -->
      <section id="finale" class="finale">
        <img class="finale-bg" src="${esc(state.finale.backgroundImage)}" alt="Horizon" />
        <div class="finale-veil"></div>
        <canvas class="finale-canvas" id="main-finale-canvas"></canvas>
        ${viewMode === 'edit' ? `<input type="file" accept="image/*" class="hidden" id="finale-bg-input" /><button type="button" class="finale-bg-btn" data-finale-bg>📷 Change Background Photo</button>` : ''}
        <div class="finale-content">
          <span class="finale-chip">${esc(tx('finaleChip'))}</span>
          <div class="finale-stage" id="main-finale-stage"></div>
          <p class="finale-msg" id="main-finale-msg">${esc(state.finale.closingMessage)}</p>
          ${viewMode === 'edit' ? `<button type="button" style="font-size:12px;color:var(--sand)" data-edit-finale-msg>✎ Edit final message</button>` : ''}
          <div class="finale-actions">
            <a href="#top" class="btn btn-lg btn-secondary">${esc(tx('finaleReplayBtn'))}</a>
            <button type="button" class="btn btn-lg btn-cream" style="background:rgba(248,244,238,0.14);color:var(--cream);border-color:rgba(248,244,238,0.3)" data-replay-finale>${esc(tx('finaleCelebrationBtn'))}</button>
          </div>
          <div class="finale-phases">
            <button type="button" class="finale-phase-btn" data-fp="0">Goodbye</button>
            <button type="button" class="finale-phase-btn" data-fp="1">Gratitude</button>
            <button type="button" class="finale-phase-btn" data-fp="2">2027</button>
          </div>
        </div>
      </section>

      <footer class="site-footer">
        <div class="footer-inner">
          <div><strong class="serif" style="color:var(--ink);font-size:1.05rem">re:<span class="text-terracotta">2026</span>.</strong> — ${esc(tx('footerNote'))}</div>
          <div class="footer-links">
            <a href="#top">Back to top</a>
            <button type="button" data-open-viewer>View My Journey</button>
            ${viewMode === 'edit' ? `<button type="button" data-reset-demo>Reset to Sample Story</button>` : ''}
          </div>
        </div>
      </footer>
    `;

    // Bind navbar & global triggers
    app.querySelectorAll('[data-open-viewer]').forEach((b) => b.addEventListener('click', () => openViewer(null)));
    app.querySelectorAll('[data-explore-demo]').forEach((b) => b.addEventListener('click', () => openViewer(createDemoSnapshot())));
    app.querySelectorAll('[data-open-text-editor]').forEach((b) => b.addEventListener('click', () => openTextEditorModal('hero')));
    app.querySelectorAll('[data-open-new-story]').forEach((b) => b.addEventListener('click', openNewStoryModal));
    app.querySelector('[data-toggle-mode]').addEventListener('click', () => { viewMode = viewMode === 'edit' ? 'shared' : 'edit'; renderApp(); });
    app.querySelector('[data-mobile-toggle]').addEventListener('click', () => {
      mobileMenuOpen = !mobileMenuOpen;
      document.getElementById('mobile-drawer').classList.toggle('open', mobileMenuOpen);
    });
    const resetBtn = app.querySelector('[data-reset-demo]');
    if (resetBtn) resetBtn.addEventListener('click', () => {
      if (confirm('Return to the original Sample Story? This clears your current local draft.')) {
        (async () => {
          try {
            const db = await openDB();
            await new Promise((resolve) => {
              const tx = db.transaction(STATE_STORE, 'readwrite');
              tx.objectStore(STATE_STORE).delete(STATE_KEY);
              tx.oncomplete = resolve;
              tx.onerror = resolve;
            });
          } catch (_) {}
          try { localStorage.removeItem(LS_FALLBACK_KEY); } catch (_) {}
          state = createDemoSnapshot();
          activeMonth = 0;
          activeLessonId = 'les-1';
          activeLetterId = 'demo-letter-1';
          envelopeOpen = false;
          renderApp(); renderMusic();
          toast('Sample Story restored');
        })();
      }
    });

    // Hero collage
    const collageEl = document.getElementById('hero-collage');
    const heroInput = document.getElementById('hero-upload-input');
    let replaceHeroId = null;
    state.heroCollage.slice(0, 4).forEach((item) => {
      const fig = document.createElement('figure');
      fig.className = 'collage-card';
      fig.innerHTML = `<div class="collage-frame"><img src="${esc(item.src)}" alt="${esc(item.caption)}" /><span class="collage-tag">${esc(item.monthTag)}</span>${viewMode === 'edit' ? `<button type="button" class="collage-replace" title="Replace photo">📷</button>` : ''}<figcaption class="collage-caption">${esc(item.caption)}</figcaption></div>`;
      const rb = fig.querySelector('.collage-replace');
      if (rb) rb.addEventListener('click', () => { replaceHeroId = item.id; heroInput.click(); });
      collageEl.appendChild(fig);
    });
    const addHero = app.querySelector('[data-hero-add]');
    if (addHero) addHero.addEventListener('click', () => { replaceHeroId = null; heroInput.click(); });
    heroInput.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const s = await storeMedia(f, 'hero');
      if (replaceHeroId) state.heroCollage = state.heroCollage.map((x) => (x.id === replaceHeroId ? { ...x, src: s.url, mediaId: s.mediaId } : x));
      else state.heroCollage[0] = { id: uid('hc'), src: s.url, mediaId: s.mediaId, caption: f.name.replace(/\.[^.]+$/, ''), monthTag: '2026' };
      schedulePersist(); renderApp(); toast('Collage photo updated');
    });

    // Monthly timeline & cards
    const tl = document.getElementById('month-timeline');
    state.months.forEach((m) => {
      const filled = m.memories.length > 0 || (m.diary && m.diary.contentHtml.replace(/<[^>]*>/g, '').trim());
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `month-pill ${activeMonth === m.index ? 'active' : ''} ${m.skipped ? 'skipped' : ''}`;
      btn.innerHTML = `<span class="num">${String(m.index + 1).padStart(2, '0')}</span><span>${m.shortName}</span>${filled && !m.skipped ? '<span class="status-dot"></span>' : ''}`;
      btn.addEventListener('click', () => {
        activeMonth = m.index;
        tl.querySelectorAll('.month-pill').forEach((p, idx) => p.classList.toggle('active', idx === m.index));
        const target = document.getElementById(`month-${m.index}`);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      tl.appendChild(btn);
    });

    const stack = document.getElementById('months-stack');
    activeCatMonths.forEach((m) => {
      const card = document.createElement('article');
      card.id = `month-${m.index}`;
      card.className = `month-card reveal ${m.skipped ? 'skipped' : ''}`;
      card.dataset.monthIndex = String(m.index);

      const head = document.createElement('div');
      head.className = 'month-head';
      head.innerHTML = `
        <div class="month-title-group">
          <div class="month-badge"><span class="yr">2026</span><span class="idx">${String(m.index + 1).padStart(2, '0')}</span></div>
          <div>
            <div class="month-title-row"><h3>${m.name}</h3><span class="pill-badge">${m.season}</span>${m.skipped ? '<span class="pill-badge">Skipped</span>' : ''}</div>
            <p class="month-prompt">${m.prompt}</p>
          </div>
        </div>
        <div class="month-actions"></div>
      `;
      const acts = head.querySelector('.month-actions');
      if (viewMode === 'edit') {
        if (!m.skipped) {
          const addM = document.createElement('button'); addM.type = 'button'; addM.className = 'btn btn-sm btn-primary'; addM.textContent = tx('monthsAddBtn');
          addM.addEventListener('click', () => openMemoryModal(m.index, null));
          const addD = document.createElement('button'); addD.type = 'button'; addD.className = 'btn btn-sm btn-cream'; addD.textContent = tx('monthsDiaryBtn');
          addD.addEventListener('click', () => openDiaryModal(m.index));
          acts.appendChild(addM); acts.appendChild(addD);
        }
        if (m.memories.length === 0 && !m.diary) {
          const sk = document.createElement('button'); sk.type = 'button'; sk.className = 'btn btn-sm btn-secondary'; sk.textContent = m.skipped ? '↺ Restore' : `⏭ ${tx('monthsSkipBtn')}`;
          sk.addEventListener('click', () => { m.skipped = !m.skipped; schedulePersist(); renderApp(); });
          acts.appendChild(sk);
        }
      }
      card.appendChild(head);

      if (!m.skipped) {
        const body = document.createElement('div');
        body.className = 'month-body';
        if (m.memories.length > 0) {
          m.memories.forEach((mem, memIdx) => {
            const hasMedia = mem.media && mem.media.length > 0;
            const row = document.createElement('div');
            row.className = `memory-item ${!hasMedia ? 'no-media' : memIdx % 2 === 1 ? 'flip' : ''}`;

            if (hasMedia) {
              const mc = document.createElement('div');
              mc.className = 'memory-media-col';
              const mg = document.createElement('div');
              mg.className = `media-grid ${mem.media.length === 1 ? 'count-1' : mem.media.length === 2 ? 'count-2' : 'count-many'}`;
              mem.media.forEach((x) => {
                const fig = document.createElement('figure'); fig.className = 'media-fig';
                const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'media-thumb';
                if (x.type === 'video') btn.innerHTML = `<video src="${esc(x.src)}" muted playsinline></video><span class="media-play-badge"><span>▶</span></span>`;
                else btn.innerHTML = `<img src="${esc(x.src)}" alt="${esc(x.caption || mem.title)}" />`;
                btn.addEventListener('click', () => openLightbox(x));
                fig.appendChild(btn);
                if (x.caption) { const fc = document.createElement('figcaption'); fc.className = 'media-caption'; fc.textContent = x.caption; fig.appendChild(fc); }
                mg.appendChild(fig);
              });
              mc.appendChild(mg); row.appendChild(mc);
            }

            const tc = document.createElement('div');
            tc.className = 'memory-text-col';
            tc.innerHTML = `
              <div class="memory-meta-row">
                <span class="memory-date">${mem.date ? `📅 ${esc(fmtDate(mem.date))}` : `${m.name} Memory`}</span>
                ${viewMode === 'edit' ? `<div style="display:flex;gap:4px"><button type="button" class="icon-btn" data-em title="Edit">✎</button><button type="button" class="icon-btn danger" data-dm title="Delete">🗑</button></div>` : ''}
              </div>
              <h4 class="memory-title">${esc(mem.title)}</h4>
              ${mem.description ? `<p class="memory-desc">${esc(mem.description)}</p>` : ''}
            `;
            if (mem.voiceNotes && mem.voiceNotes.length > 0) {
              const vl = document.createElement('div'); vl.className = 'memory-voice-list';
              mem.voiceNotes.forEach((vn) => vl.appendChild(Voice.createAudioPlayer(vn)));
              tc.appendChild(vl);
            }
            const em = tc.querySelector('[data-em]');
            if (em) em.addEventListener('click', () => openMemoryModal(m.index, mem));
            const dm = tc.querySelector('[data-dm]');
            if (dm) dm.addEventListener('click', () => {
              (mem.media || []).forEach((x) => deleteBlob(x.mediaId));
              (mem.voiceNotes || []).forEach((x) => deleteBlob(x.mediaId));
              m.memories = m.memories.filter((x) => x.id !== mem.id);
              schedulePersist(); renderApp(); toast('Memory deleted');
            });
            row.appendChild(tc);
            body.appendChild(row);
          });
        } else {
          const empty = document.createElement('div');
          empty.className = 'empty-month';
          empty.innerHTML = `<h4>${esc(m.name)} ${esc(tx('monthsEmptyTitleSuffix'))}</h4><p>${esc(tx('monthsEmptyDesc'))}</p>`;
          if (viewMode === 'edit') {
            const ea = document.createElement('div'); ea.className = 'empty-month-actions';
            const b1 = document.createElement('button'); b1.type = 'button'; b1.className = 'btn btn-sm btn-primary'; b1.textContent = '＋ Add First Memory';
            b1.addEventListener('click', () => openMemoryModal(m.index, null));
            const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'btn btn-sm btn-secondary'; b2.textContent = `⏭ Skip ${m.name}`;
            b2.addEventListener('click', () => { m.skipped = true; schedulePersist(); renderApp(); });
            ea.appendChild(b1); ea.appendChild(b2); empty.appendChild(ea);
          }
          body.appendChild(empty);
        }

        if (m.diary && (viewMode === 'edit' || m.diary.visibility === 'shared')) {
          const dc = document.createElement('div'); dc.className = 'diary-card';
          dc.innerHTML = `
            <div class="diary-head">
              <div class="diary-head-left"><span class="diary-icon">📖</span><div><small>Monthly Diary</small><h5>${esc(m.diary.title)}</h5></div></div>
              <div style="display:flex;align-items:center;gap:8px">
                <span class="pill-badge ${m.diary.visibility === 'private' ? 'dark' : 'accent'}">${m.diary.visibility === 'private' ? '🔒 Private' : '🌐 Shared Recap'}</span>
                ${viewMode === 'edit' ? `<button type="button" class="btn btn-sm btn-secondary" data-ed>Edit Diary</button>` : ''}
              </div>
            </div>
            <div class="editorial-prose">${sanitizeRich(m.diary.contentHtml)}</div>
          `;
          const ed = dc.querySelector('[data-ed]');
          if (ed) ed.addEventListener('click', () => openDiaryModal(m.index));
          body.appendChild(dc);
        }
        card.appendChild(body);
      }
      stack.appendChild(card);
    });

    // Best of 2026
    const bGrid = document.getElementById('best-grid');
    activeBest.forEach((cat, idx) => {
      const cover = (cat.entries.find((e) => e.image) || {}).image;
      const lead = cat.entries[0];
      const isFeat = viewMode === 'edit' && (idx === 0 || idx === 5 || idx === 12);
      const card = document.createElement('div');
      card.className = `best-card reveal ${isFeat ? 'feature' : ''}`;
      card.innerHTML = `
        <div class="best-media">
          ${cover ? `<img src="${esc(cover)}" alt="${esc(lead ? lead.title : cat.label)}" />` : `<div class="best-placeholder"><span>✦</span><span>${viewMode === 'edit' ? esc(tx('bestEmptyLabel')) : 'No entry yet'}</span></div>`}
          <span class="best-tag">${String(idx + 1).padStart(2, '0')} · ${cat.entries.length} ${cat.entries.length === 1 ? 'entry' : 'entries'}</span>
          ${viewMode === 'edit' ? `<button type="button" class="best-add" title="Add to ${esc(cat.label)}">＋</button>` : ''}
        </div>
        <div class="best-body">
          <h3>${esc(cat.label)}</h3>
          ${lead ? `<p class="lead">${esc(lead.title)}</p>${lead.description ? `<p class="desc">${esc(lead.description)}</p>` : ''}` : `<p class="desc">${esc(cat.subtitle)}</p>`}
        </div>
      `;
      card.addEventListener('click', () => openBestOfCategory(cat.id));
      const ab = card.querySelector('.best-add');
      if (ab) ab.addEventListener('click', (e) => { e.stopPropagation(); openBestOfForm(cat.id, null); });
      bGrid.appendChild(card);
    });

    // Lessons Digital Journal
    const jSpread = document.getElementById('journal-spread');
    const jIdx = document.createElement('div'); jIdx.className = 'journal-index';
    jIdx.innerHTML = `<div class="journal-index-label">${esc(tx('lessonsIndexLabel'))}</div>`;
    state.lessons.forEach((l, i) => {
      const filled = l.answer.trim().length > 0;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `prompt-btn ${l.id === activeLesson.id ? 'active' : ''} ${filled ? 'filled' : ''}`;
      b.innerHTML = `<span class="prompt-num">${filled ? '✓' : i + 1}</span><div><strong>${esc(l.prompt)}</strong>${filled ? `<small>${esc(l.answer)}</small>` : ''}</div>`;
      b.addEventListener('click', () => { activeLessonId = l.id; renderApp(); });
      jIdx.appendChild(b);
    });
    const jPage = document.createElement('div'); jPage.className = 'journal-page';
    jPage.innerHTML = `
      <div>
        <div class="journal-page-top">
          <span class="mono" style="font-size:11px;letter-spacing:.16em;color:var(--terracotta)">REFLECTION ${String(activeLessonIdx + 1).padStart(2, '0')} OF 07</span>
          <span class="mono" id="lesson-saved-ind" style="font-size:11px;color:var(--sage)">${activeLesson.answer.trim() ? '✓ Saved' : ''}</span>
        </div>
        <h3>${esc(activeLesson.prompt)}</h3>
        <p class="journal-hint">${esc(activeLesson.hint)}</p>
        ${viewMode === 'edit'
          ? `<textarea class="journal-textarea" id="lesson-ta" placeholder="${esc(tx('lessonsPlaceholder'))}">${esc(activeLesson.answer)}</textarea>`
          : `<div class="journal-textarea" style="white-space:pre-wrap">${activeLesson.answer.trim() ? esc(activeLesson.answer) : '<span style="color:var(--ink-faint);font-style:italic">Left quietly blank for now.</span>'}</div>`}
      </div>
      <div class="journal-nav">
        <button type="button" class="btn btn-sm btn-cream" ${activeLessonIdx === 0 ? 'disabled' : ''} data-lp="prev">${esc(tx('lessonsPrevBtn'))}</button>
        <button type="button" class="btn btn-sm btn-secondary" style="color:var(--terracotta)" ${activeLessonIdx === state.lessons.length - 1 ? 'disabled' : ''} data-lp="next">${esc(tx('lessonsNextBtn'))}</button>
      </div>
    `;
    const ta = jPage.querySelector('#lesson-ta');
    if (ta) {
      const autoGrow = () => {
        ta.style.height = 'auto';
        ta.style.height = `${Math.max(224, ta.scrollHeight)}px`;
      };
      autoGrow();
      ta.addEventListener('input', (e) => {
        activeLesson.answer = e.target.value;
        autoGrow();
        const ind = document.getElementById('lesson-saved-ind');
        if (ind) ind.textContent = e.target.value.trim() ? '✓ Saved' : '';
        schedulePersist();
      });
    }
    const lpPrev = jPage.querySelector('[data-lp="prev"]');
    if (lpPrev) lpPrev.addEventListener('click', () => { if (activeLessonIdx > 0) { activeLessonId = state.lessons[activeLessonIdx - 1].id; renderApp(); } });
    const lpNext = jPage.querySelector('[data-lp="next"]');
    if (lpNext) lpNext.addEventListener('click', () => { if (activeLessonIdx < state.lessons.length - 1) { activeLessonId = state.lessons[activeLessonIdx + 1].id; renderApp(); } });
    jSpread.appendChild(jIdx); jSpread.appendChild(jPage);

    // Letter section
    const lPills = document.getElementById('letter-pills');
    state.letters.forEach((l) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = `btn btn-sm ${activeLetter && l.id === activeLetter.id ? 'btn-ink' : 'btn-secondary'}`;
      b.textContent = `✉ To: ${l.recipientName}`;
      b.addEventListener('click', () => { activeLetterId = l.id; envelopeOpen = false; renderApp(); });
      lPills.appendChild(b);
    });
    if (viewMode === 'edit') {
      const nw = document.createElement('button'); nw.type = 'button'; nw.className = 'btn btn-sm btn-primary'; nw.textContent = tx('letterNewBtn');
      nw.addEventListener('click', () => openLetterModal(null));
      lPills.appendChild(nw);
    }

    const stage = document.getElementById('envelope-stage');
    if (activeLetter) {
      if (!envelopeOpen) {
        stage.innerHTML = `
          <div class="envelope-closed" data-open-env>
            <svg viewBox="0 0 600 375" class="envelope-svg" preserveAspectRatio="none">
              <path d="M0 0 L300 175 L600 0 L600 18 L300 192 L0 18 Z" fill="#DFCCB7" opacity="0.55"/>
              <path d="M0 0 L300 172 L600 0" fill="#F4ECE1" stroke="#D8C5B0" stroke-width="1.5"/>
              <path d="M0 375 L220 175 M600 375 L380 175" stroke="#D8C5B0" stroke-width="1.2" fill="none"/>
            </svg>
            <div class="wax-seal">26</div>
            <div class="envelope-label">
              <small>For ${esc(activeLetter.recipientType)}</small>
              <strong>${esc(activeLetter.recipientName)}</strong>
              <span class="hint">${esc(tx('letterSealHint'))}</span>
            </div>
          </div>`;
        stage.querySelector('[data-open-env]').addEventListener('click', () => { envelopeOpen = true; renderApp(); });
      } else {
        const box = document.createElement('div'); box.className = 'letter-opened';
        box.innerHTML = `
          <div class="letter-top-bar">
            <span class="mono" style="font-size:11px;letter-spacing:.14em;color:var(--ink-soft)">TO ${esc(activeLetter.recipientName.toUpperCase())} · ${esc(activeLetter.recipientType.toUpperCase())}</span>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn btn-sm btn-secondary" data-refold>Refold Envelope</button>
              ${viewMode === 'edit' ? `<button type="button" class="btn btn-sm btn-secondary" data-el>✎ Edit</button><button type="button" class="btn btn-sm btn-cream" style="color:var(--danger)" data-dl>Delete</button>` : ''}
            </div>
          </div>
          <div class="letter-paper">
            <div><span class="mono" style="font-size:11px;letter-spacing:.16em;color:var(--terracotta)">DECEMBER 2026</span><h3>${esc(activeLetter.title)}</h3></div>
            <div class="editorial-prose serif" style="font-size:17px;line-height:1.9">${sanitizeRich(activeLetter.bodyHtml || '<p><em>(An empty page, waiting for your words.)</em></p>')}</div>
            ${activeLetter.photos && activeLetter.photos.length ? `<div class="letter-photos">${activeLetter.photos.map((p) => `<figure class="letter-photo-frame"><img src="${esc(p.src)}" alt="" />${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}
            <div data-lvn style="display:flex;flex-direction:column;gap:10px"></div>
          </div>`;
        box.querySelector('[data-refold]').addEventListener('click', () => { envelopeOpen = false; renderApp(); });
        const elBtn = box.querySelector('[data-el]'); if (elBtn) elBtn.addEventListener('click', () => openLetterModal(activeLetter));
        const dlBtn = box.querySelector('[data-dl]'); if (dlBtn) dlBtn.addEventListener('click', () => {
          state.letters = state.letters.filter((l) => l.id !== activeLetter.id);
          activeLetterId = state.letters[0] ? state.letters[0].id : '';
          envelopeOpen = false; schedulePersist(); renderApp(); toast('Letter deleted');
        });
        const lvn = box.querySelector('[data-lvn]');
        (activeLetter.voiceNotes || []).forEach((vn) => lvn.appendChild(Voice.createAudioPlayer(vn)));
        stage.appendChild(box);
      }
    }

    // Share & Video Export section actions
    app.querySelectorAll('[data-create-video]').forEach((b) => b.addEventListener('click', openVideoExportModal));

    app.querySelectorAll('[data-sv]').forEach((b) => b.addEventListener('click', async () => {
      const nextVis = b.dataset.sv;
      if (state.share.visibility === nextVis) return;

      const progMsg = document.getElementById('share-progress-msg');
      if (state.share.id && state.share.ownerToken && Share.isBackendConfigured()) {
        try {
          if (progMsg) progMsg.textContent = 'Updating privacy setting in Supabase…';
          await Share.updateVisibility(state.share.id, nextVis, state.share.ownerToken);
          toast(nextVis === 'private' ? 'Recap is now Private (hidden from public links).' : 'Recap is now Public again.');
        } catch (err) {
          toast(err && err.message ? err.message : 'Could not update visibility in Supabase.');
          if (progMsg) progMsg.textContent = err && err.message ? err.message : 'Visibility update failed.';
          return;
        }
      }

      state.share.visibility = nextVis;
      if (nextVis === 'private') state.share.url = '';
      else if (state.share.id && Share.isBackendConfigured()) {
        state.share.url = `${window.location.origin + window.location.pathname}?view=${encodeURIComponent(state.share.id)}`;
      }
      schedulePersist(); renderApp();
    }));

    const genBtn = app.querySelector('[data-gen-link]');
    if (genBtn) genBtn.addEventListener('click', async () => {
      const progMsg = document.getElementById('share-progress-msg');
      genBtn.disabled = true;
      genBtn.textContent = 'Publishing…';
      if (progMsg) {
        progMsg.style.color = 'var(--terracotta)';
        progMsg.textContent = 'Preparing your recap & media for Supabase…';
      }
      try {
        const res = await Share.createShareLink(
          state,
          state.share.visibility || 'public',
          getBlob,
          (stepText) => { if (progMsg) progMsg.textContent = stepText; }
        );
        state.share.id = res.id;
        state.share.ownerToken = res.ownerToken;
        state.share.url = res.url;
        state.share.publishedAt = new Date().toISOString();
        schedulePersist();
        renderApp();
        toast(res.isUpdate ? 'Recap updated! Your share link stays the same.' : 'Unique share link created!');
      } catch (err) {
        genBtn.disabled = false;
        genBtn.textContent = hasRealShareUrl ? 'Update Link' : 'Generate Link';
        const msg = err && err.message ? err.message : 'Could not publish recap.';
        if (progMsg) {
          progMsg.style.color = 'var(--danger)';
          progMsg.textContent = msg;
        }
        toast(msg);
      }
    });

    const newShareBtn = app.querySelector('[data-new-share-id]');
    if (newShareBtn) newShareBtn.addEventListener('click', () => {
      if (confirm('Start a brand-new recap URL? Your previous published link stays saved online untouched, and custom website text resets to defaults for this new recap.')) {
        state.share = { id: '', ownerToken: '', visibility: 'public', url: '', publishedAt: '' };
        state.siteText = { ...DEFAULT_SITE_TEXT };
        schedulePersist();
        renderApp();
        toast('Ready to create a new recap with default text and a unique URL');
      }
    });

    const copyBtn = app.querySelector('[data-copy-link]');
    if (copyBtn) copyBtn.addEventListener('click', async () => {
      if (!hasRealShareUrl) { toast('Publish your website to generate a shareable link.'); return; }
      const ok = await Share.copyText(state.share.url);
      toast(ok ? 'Share link copied to clipboard!' : 'Could not copy link automatically.');
    });

    const waBtn = app.querySelector('[data-share-wa]');
    if (waBtn) waBtn.addEventListener('click', () => {
      if (!hasRealShareUrl) { toast('Publish your website to generate a shareable link.'); return; }
      Share.openWhatsApp(state.share.url, 'My 2026 Year Recap — re:2026');
    });

    const fbBtn = app.querySelector('[data-share-fb]');
    if (fbBtn) fbBtn.addEventListener('click', () => {
      if (!hasRealShareUrl) { toast('Publish your website to generate a shareable link.'); return; }
      Share.openFacebook(state.share.url);
    });

    const igBtn = app.querySelector('[data-share-ig]');
    if (igBtn) igBtn.addEventListener('click', async () => {
      if (!hasRealShareUrl) { toast('Publish your website to generate a shareable link.'); return; }
      const r = await Share.shareInstagram(state.share.url, 'My 2026 Journey on re:2026');
      if (r.method === 'copied') toast(r.ok ? 'Link copied! Paste it into your Instagram Story or Bio.' : 'Could not copy link.');
    });

    const nativeBtn = app.querySelector('[data-share-native]');
    if (nativeBtn) nativeBtn.addEventListener('click', async () => {
      if (!hasRealShareUrl) { toast('Publish your website to generate a shareable link.'); return; }
      const res = await Share.shareNative(state.share.url, 're:2026 — My Year, My Story');
      if (!res.supported) {
        const ok = await Share.copyText(state.share.url);
        toast(ok ? 'Native share unavailable — link copied instead!' : 'Could not copy link.');
      }
    });

    app.querySelector('[data-export-pdf]').addEventListener('click', () => {
      toast('Opening print dialog — choose "Save as PDF"');
      setTimeout(() => window.print(), 300);
    });

    app.querySelector('[data-export-json]').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(stripEphemeral(state), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 're2026-backup.json';
      a.click();
      toast('Recap backup exported');
    });

    // Finale canvas & phase sequence
    const fCanvas = document.getElementById('main-finale-canvas');
    mainFinaleCtrl = attachFinaleCanvas(fCanvas);
    const fStage = document.getElementById('main-finale-stage');
    function renderFinalePhase(p) {
      finalePhase = p;
      if (p === 0) fStage.innerHTML = `<h2 class="finale-heading">${esc(tx('finaleGoodbye'))}</h2>`;
      else if (p === 1) fStage.innerHTML = `<h2 class="finale-heading mid">${esc(tx('finaleGratitude'))}</h2>`;
      else fStage.innerHTML = `<p class="finale-pre">${esc(tx('finalePre'))}</p><h2 class="finale-heading">${esc(tx('finaleHello'))}</h2>`;
      app.querySelectorAll('[data-fp]').forEach((b) => b.classList.toggle('active', Number(b.dataset.fp) === p));
    }
    renderFinalePhase(finalePhase);

    app.querySelectorAll('[data-fp]').forEach((b) => b.addEventListener('click', () => {
      const p = Number(b.dataset.fp);
      renderFinalePhase(p);
      if (p === 2 && mainFinaleCtrl) mainFinaleCtrl.spawn();
    }));
    app.querySelector('[data-replay-finale]').addEventListener('click', () => {
      finaleTimers.forEach(clearTimeout);
      renderFinalePhase(0);
      finaleTimers = [
        setTimeout(() => renderFinalePhase(1), 1900),
        setTimeout(() => { renderFinalePhase(2); if (mainFinaleCtrl) mainFinaleCtrl.spawn(); }, 4000),
      ];
    });
    const bgBtn = app.querySelector('[data-finale-bg]');
    if (bgBtn) {
      const bgIn = document.getElementById('finale-bg-input');
      bgBtn.addEventListener('click', () => bgIn.click());
      bgIn.addEventListener('change', async (e) => {
        const f = e.target.files && e.target.files[0]; if (!f) return;
        const s = await storeMedia(f, 'finbg');
        state.finale.backgroundImage = s.url; state.finale.backgroundMediaId = s.mediaId;
        schedulePersist(); renderApp(); toast('Finale background updated');
      });
    }
    const msgBtn = app.querySelector('[data-edit-finale-msg]');
    if (msgBtn) msgBtn.addEventListener('click', () => openTextEditorModal('ending'));

    // Scroll reveal + finale auto-sequence
    let finaleStarted = false;
    mainObserver = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('visible');
          if (en.target.id === 'finale' && !finaleStarted) {
            finaleStarted = true;
            finaleTimers = [
              setTimeout(() => renderFinalePhase(1), 2200),
              setTimeout(() => { renderFinalePhase(2); if (mainFinaleCtrl) mainFinaleCtrl.spawn(); }, 4600),
            ];
          }
          if (en.target.dataset.monthIndex !== undefined) {
            activeMonth = Number(en.target.dataset.monthIndex);
            document.querySelectorAll('#month-timeline .month-pill').forEach((p, idx) => p.classList.toggle('active', idx === activeMonth));
          }
        }
      });
    }, { threshold: 0.08 });
    app.querySelectorAll('.reveal, [data-month-index], #finale').forEach((el) => mainObserver.observe(el));

    // Navbar scroll styling
    const nb = document.getElementById('navbar');
    nb.classList.toggle('scrolled', window.scrollY > 28);
  }

  window.addEventListener('scroll', () => {
    const nb = document.getElementById('navbar');
    if (nb) nb.classList.toggle('scrolled', window.scrollY > 28);
  }, { passive: true });

  /* --------------------------------------------------------------------------
     BOOT
     -------------------------------------------------------------------------- */
  async function boot() {
    const saved = await loadSavedState();
    if (saved) {
      state = saved;
      state.isDemo = false; // always treat persisted browser data as the user's own story
    } else {
      // First-time visitor: show a fresh untouched clone of the Sample Demo Story
      // without writing over personal storage until they edit or click Create My Story!
      state = createDemoSnapshot();
    }
    if (state.letters && state.letters.length && !state.letters.some((l) => l.id === activeLetterId)) {
      activeLetterId = state.letters[0].id;
    }
    renderApp();
    renderMusic();

    // Check if opened directly via a real shared recap URL (?view=<id>)
    const params = new URLSearchParams(window.location.search);
    if (params.has('view')) {
      toast('Loading your 2026 story…');
    }
    const shared = await Share.loadSharedFromUrl(state.share && state.share.ownerToken, state.share && state.share.id);
    if (shared && shared.snapshot) {
      openViewer(shared.snapshot);
    } else if (shared && shared.error) {
      toast(shared.error);
    }
  }

  boot();
})();
