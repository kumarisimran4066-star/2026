/**
 * re:2026 — Immutable Sample Demo Story
 *
 * Always returns a fresh deep clone via `createDemoState()` so editing, deleting,
 * or replacing sample content inside a user's Personal Story NEVER mutates this
 * original template.
 *
 * Includes:
 *  - Landscape (3:2), Portrait (3:4), and Square (1:1) photos
 *  - A real playable local CC0 MP4 video clip (`images/demo-clip.mp4`)
 *  - Monthly memories across 6 months with dates, captions & descriptions
 *  - Shared AND private diary entries
 *  - Best moments & highlights across 7 categories
 *  - Reflections & lessons
 *  - A complete, multi-paragraph sample final letter with attached photos
 *  - Closing finale section
 */
(function () {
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
    { name: 'October', shortName: 'Oct', season: 'Autumn', prompt: 'Lantern light, wool sweaters, and honest conversations.' },
    { name: 'November', shortName: 'Nov', season: 'Autumn', prompt: 'Gratitude in the ordinary, candlelight, and cozy pauses.' },
    { name: 'December', shortName: 'Dec', season: 'Winter', prompt: 'Looking back gently before stepping into the next chapter.' },
  ];

  function buildRawDemo(defaultSiteText) {
    const baseTime = 1767225600000; // deterministic base timestamp
    return {
      isDemo: true,
      ownerName: 'Sample Story',
      storyType: 'personal',
      siteText: Object.assign({}, defaultSiteText || {}, {
        heroBrandTag: 'Sample Story · Demo Preview',
        heroTitle: 'Every Story Deserves to Be Remembered.',
        heroSubtitle: 'A little space for your memories, your people, and everything that made your year special.',
      }),
      heroCollage: [
        { id: 'demo-hc-1', src: 'images/demo-portrait.jpg', caption: 'Portrait frame — slow Sunday morning pages', monthTag: 'JAN 2026' },
        { id: 'demo-hc-2', src: 'images/hero-coast.jpg', caption: 'Landscape frame — golden hour along the coast', monthTag: 'JUL 2026' },
        { id: 'demo-hc-3', src: 'images/hero-dinner.jpg', caption: 'Landscape frame — candlelight & late stories', monthTag: 'AUG 2026' },
        { id: 'demo-hc-4', src: 'images/demo-square.jpg', caption: 'Square frame — analog records & quiet afternoons', monthTag: 'OCT 2026' },
      ],
      months: MONTH_META.map((meta, index) => {
        if (index === 0) {
          return {
            index, ...meta, skipped: false,
            memories: [{
              id: 'demo-mem-jan-1', monthIndex: 0,
              title: 'A quiet start by the morning window',
              description: 'Began the year without rushing. Opened a fresh linen notebook, brewed a slow espresso, and wrote down three feelings to chase more often instead of a rigid checklist.',
              date: '2026-01-12', createdAt: baseTime + 864e5 * 11,
              media: [
                { id: 'demo-m-jan-1', type: 'image', src: 'images/demo-portrait.jpg', caption: 'Portrait (3:4): Morning notebook before the city woke up.' },
                { id: 'demo-m-jan-2', type: 'image', src: 'images/hero-morning.jpg', caption: 'Landscape (3:2): Same quiet desk, wider frame.' },
              ],
              voiceNotes: [],
            }],
            diary: {
              monthIndex: 0,
              title: 'Learning to begin softly',
              contentHtml: '<p>January felt like exhaling after a long sprint. Instead of forcing huge plans, I let myself notice the warmth of morning light and the comfort of small rituals.</p><blockquote>“Pace matters more than speed when you want the year to feel like yours.”</blockquote><p>Here is to keeping the rest of the year just this intentional.</p>',
              visibility: 'shared',
              updatedAt: baseTime + 864e5 * 20,
            },
          };
        }
        if (index === 2) {
          return {
            index, ...meta, skipped: false,
            memories: [{
              id: 'demo-mem-mar-1', monthIndex: 2,
              title: 'Private notes from a rainy afternoon',
              description: 'Put the phone away, spun an old record, and spent two uninterrupted hours sketching ideas for the spring ahead.',
              date: '2026-03-18', createdAt: baseTime + 864e5 * 77,
              media: [
                { id: 'demo-m-mar-1', type: 'image', src: 'images/demo-square.jpg', caption: 'Square (1:1): Vintage sleeves and headphones on repeat.' },
              ],
              voiceNotes: [],
            }],
            diary: {
              monthIndex: 2,
              title: 'A private check-in (hidden in Shared View)',
              contentHtml: '<p>This sample diary entry is marked <strong>Private</strong>. Switch between Edit Mode and Shared View — or open <em>Explore Sample Story</em> — to see how private diary notes stay hidden from viewers automatically.</p>',
              visibility: 'private',
              updatedAt: baseTime + 864e5 * 78,
            },
          };
        }
        if (index === 4) {
          return {
            index, ...meta, skipped: false,
            memories: [{
              id: 'demo-mem-may-1', monthIndex: 4,
              title: 'Afternoon bloom (sample video clip)',
              description: 'Every memory supports both photos and short uploaded videos. This sample clip plays right inside the website, inside Full-Screen Viewer, and in exported recap videos.',
              date: '2026-05-09', createdAt: baseTime + 864e5 * 129,
              media: [
                { id: 'demo-m-may-v1', type: 'video', src: 'images/demo-clip.mp4', name: 'sample-bloom-clip.mp4', caption: 'Sample MP4 video — replace it with your own clip anytime.' },
              ],
              voiceNotes: [],
            }],
          };
        }
        if (index === 6) {
          return {
            index, ...meta, skipped: false,
            memories: [{
              id: 'demo-mem-jul-1', monthIndex: 6,
              title: 'The afternoon we stopped checking the clock',
              description: 'Followed a quiet coastal path until the sky turned honey-gold. Salt in the breeze, nowhere urgent to be, and cameras full of light.',
              date: '2026-07-19', createdAt: baseTime + 864e5 * 200,
              media: [
                { id: 'demo-m-jul-1', type: 'image', src: 'images/hero-coast.jpg', caption: 'Landscape (3:2): Overlooking the cove just before sunset.' },
                { id: 'demo-m-jul-2', type: 'image', src: 'images/demo-portrait-coast.jpg', caption: 'Portrait (3:4): Cliffside light fading into dusk.' },
              ],
              voiceNotes: [],
            }],
          };
        }
        if (index === 7) {
          return {
            index, ...meta, skipped: false,
            memories: [{
              id: 'demo-mem-aug-1', monthIndex: 7,
              title: 'Long table under warm candlelight',
              description: 'Everyone gathered around one table with mismatched plates, eucalyptus stems, and stories that stretched past midnight.',
              date: '2026-08-23', createdAt: baseTime + 864e5 * 235,
              media: [
                { id: 'demo-m-aug-1', type: 'image', src: 'images/hero-dinner.jpg', caption: 'Still the warmest evening of the entire summer.' },
              ],
              voiceNotes: [],
            }],
          };
        }
        if (index === 9) {
          return {
            index, ...meta, skipped: false,
            memories: [{
              id: 'demo-mem-oct-1', monthIndex: 9,
              title: 'Lantern light & long October talks',
              description: 'A crisp Friday evening tucked around one glowing table. Old stories resurfacing, easy laughter, and that familiar sense that autumn arrived right on time.',
              date: '2026-10-14', createdAt: baseTime + 864e5 * 287,
              media: [
                { id: 'demo-m-oct-1', type: 'image', src: 'images/dinner-alt.jpg', caption: 'Candlelight reflecting across the table past ten.' },
              ],
              voiceNotes: [],
            }],
            diary: {
              monthIndex: 9,
              title: 'Noticing what stayed',
              contentHtml: '<p>By October, the loudest plans had faded into the things that actually mattered: unhurried dinners, checking in on people we love, and taking the long walk home.</p><p>If you are making your own recap, try writing even three honest lines here — future you will be glad you did.</p>',
              visibility: 'shared',
              updatedAt: baseTime + 864e5 * 288,
            },
          };
        }
        return { index, ...meta, skipped: false, memories: [] };
      }),
      bestOf: [
        { id: 'best-moment', label: 'Best Moment', subtitle: 'The second you wanted to freeze forever', entries: [{ id: 'demo-bo-1', title: 'Twilight toast under the candles', description: 'Looking around the table and realizing everyone who mattered was right there in one frame.', image: 'images/hero-dinner.jpg', createdAt: baseTime + 864e5 * 240 }] },
        { id: 'best-person', label: 'Best Person', subtitle: 'Someone who made the year lighter', entries: [] },
        { id: 'best-people', label: 'Best People', subtitle: 'The circle that held you steady', entries: [{ id: 'demo-bo-2', title: 'The Late-Night Table Crew', description: 'The friends who turned ordinary Fridays into stories we still laugh about.', image: 'images/dinner-alt.jpg', createdAt: baseTime + 864e5 * 290 }] },
        { id: 'best-month', label: 'Best Month', subtitle: 'The chapter you would happily replay', entries: [{ id: 'demo-bo-3', title: 'October', description: 'Crisp air, honest conversations, and the sweetest balance between rest and adventure.', image: 'images/demo-portrait-coast.jpg', createdAt: baseTime + 864e5 * 300 }] },
        { id: 'best-day', label: 'Best Day', subtitle: 'From sunrise to last laugh', entries: [] },
        { id: 'best-trip', label: 'Best Trip', subtitle: 'The road that changed your perspective', entries: [{ id: 'demo-bo-4', title: 'The Coastline Loop', description: 'No rigid itinerary — just sea breezes, warm bread, and two-lane cliff roads at golden hour.', image: 'images/hero-coast.jpg', createdAt: baseTime + 864e5 * 205 }] },
        { id: 'best-achievement', label: 'Best Achievement', subtitle: 'Something hard you quietly finished', entries: [] },
        { id: 'best-memory', label: 'Best Memory', subtitle: 'The story you still tell with a smile', entries: [] },
        { id: 'funniest-moment', label: 'Funniest Moment', subtitle: 'Uncontrollable laughter on repeat', entries: [] },
        { id: 'biggest-surprise', label: 'Biggest Surprise', subtitle: 'What you never saw coming', entries: [] },
        { id: 'favourite-song', label: 'Favourite Song', subtitle: 'The soundtrack on loop all year', entries: [{ id: 'demo-bo-5', title: 'Late Sunday Vinyl', description: 'The warm record that played through every morning coffee and rainy afternoon.', image: 'images/demo-square.jpg', createdAt: baseTime + 864e5 * 140 }] },
        { id: 'favourite-place', label: 'Favourite Place', subtitle: 'Where your shoulders instantly dropped', entries: [{ id: 'demo-bo-6', title: 'Overlooking the Horizon', description: 'The ridge where we watched the sky fade from honey apricot into quiet dusk.', image: 'images/finale-horizon.jpg', createdAt: baseTime + 864e5 * 310 }] },
        { id: 'favourite-thing', label: 'Favourite Thing', subtitle: 'A tiny object or ritual you adored', entries: [{ id: 'demo-bo-7', title: 'The Linen Morning Journal', description: 'Ten quiet minutes before turning on a screen changed the texture of every single day.', image: 'images/demo-portrait.jpg', createdAt: baseTime + 864e5 * 320 }] },
      ],
      lessons: [
        { id: 'les-1', prompt: 'What did I learn this year?', hint: 'Truths that arrived slowly, or all at once.', answer: 'Not everything unfinished is a failure — some things simply need a quieter season before they bloom.' },
        { id: 'les-2', prompt: 'What changed in me?', hint: 'A shift in how you think, love, or spend energy.', answer: 'I learned to say yes more slowly and enjoy where I already am instead of rushing toward the next milestone.' },
        { id: 'les-3', prompt: 'What am I proud of?', hint: 'Include the quiet wins nobody else clapped for.', answer: '' },
        { id: 'les-4', prompt: 'What was my biggest challenge?', hint: 'What stretched you, and how did you get through it?', answer: '' },
        { id: 'les-5', prompt: 'What would I do differently?', hint: 'With kindness to the version of you who was learning.', answer: '' },
        { id: 'les-6', prompt: 'What do I want to leave behind?', hint: 'Habits, doubts, or weight that does not belong ahead.', answer: 'Hurrying through good moments just to document them instead of living inside them first.' },
        { id: 'les-7', prompt: 'What do I want to carry into 2027?', hint: 'People, rituals, and feelings worth keeping close.', answer: 'Unrushed dinners, honest phone calls, morning pages by the window, and photographing ordinary light.' },
      ],
      letters: [{
        id: 'demo-letter-1',
        recipientType: 'Someone Special',
        recipientName: 'Future Us',
        title: 'Thank you for every small, ordinary day',
        bodyHtml:
          '<p>Dear Future Us,</p>' +
          '<p>If you are opening this on a busy afternoon next year, pause for one full breath before scrolling away. Remember how easy it is to forget the gentle days — the ones that never looked dramatic from the outside, yet somehow shaped everything we loved.</p>' +
          '<p>This year taught us that joy rarely arrives with fireworks. It sits quietly at candlelit dinner tables, rides shotgun down coastal roads, hums softly through old records, and waits in the first ten minutes of a calm morning before the world gets loud.</p>' +
          '<p>Thank you for laughing through the detours, forgiving the unfinished plans, and holding onto the people who made even the hardest weeks feel lighter. Keep the mornings slow, the door open, and the stories worth saving.</p>' +
          '<p>With warmth and gratitude,<br/><em>December 2026 (Sample Story)</em></p>',
        photos: [
          { id: 'demo-la-1', src: 'images/demo-portrait.jpg', caption: 'Portrait frame tucked inside the envelope.' },
          { id: 'demo-la-2', src: 'images/demo-square.jpg', caption: 'Square frame — soundtrack of the whole year.' },
        ],
        voiceNotes: [],
        updatedAt: baseTime + 864e5 * 355,
      }],
      finale: {
        backgroundImage: 'images/finale-horizon.jpg',
        closingMessage: 'May the next chapter bring softer mornings, bolder leaps, and people who feel like golden hour.',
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

  window.RE2026DemoStory = {
    createDemoState(defaultSiteText) {
      return JSON.parse(JSON.stringify(buildRawDemo(defaultSiteText)));
    },
  };
})();
