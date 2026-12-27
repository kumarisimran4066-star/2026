import { YearRecapState } from '../types/recap';

export const MONTH_META = [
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

export const INITIAL_STATE: YearRecapState = {
  ownerName: 'My Story',
  heroCollage: [
    {
      id: 'hc-1',
      src: '/images/hero-morning.jpg',
      caption: 'Slow Sunday espresso & blank pages',
      monthTag: 'JAN 2026',
    },
    {
      id: 'hc-2',
      src: '/images/hero-coast.jpg',
      caption: 'Golden hour along the sandstone coast',
      monthTag: 'JUL 2026',
    },
    {
      id: 'hc-3',
      src: '/images/hero-dinner.jpg',
      caption: 'Candlelight & stories past midnight',
      monthTag: 'AUG 2026',
    },
    {
      id: 'hc-4',
      src: '/images/dinner-alt.jpg',
      caption: 'Amber candlelight & rainy Friday talks',
      monthTag: 'OCT 2026',
    },
  ],
  months: MONTH_META.map((meta, index) => {
    if (index === 0) {
      return {
        index,
        ...meta,
        skipped: false,
        memories: [
          {
            id: 'mem-jan-1',
            monthIndex: 0,
            title: 'A quiet start by the east window',
            description:
              'Began the year without rushing. Bought a linen notebook, brewed a slow espresso, and wrote down three feelings I wanted more of instead of a rigid list of resolutions.',
            date: '2026-01-12',
            createdAt: Date.now() - 1000 * 60 * 60 * 24 * 340,
            media: [
              {
                id: 'm-jan-1',
                type: 'image',
                src: '/images/hero-morning.jpg',
                caption: 'Morning shadows on the plaster wall before the city woke up.',
              },
            ],
          },
        ],
        diary: {
          monthIndex: 0,
          title: 'Learning to begin softly',
          contentHtml:
            '<p>January felt like exhaling after a long sprint. Instead of forcing huge plans, I let myself notice the warmth of morning light and the comfort of small routines.</p><blockquote>“Pace matters more than speed when you want the year to feel like yours.”</blockquote><p>Here is to keeping the rest of 2026 just this intentional.</p>',
          visibility: 'shared',
          updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 330,
        },
      };
    }
    if (index === 6) {
      return {
        index,
        ...meta,
        skipped: false,
        memories: [
          {
            id: 'mem-jul-1',
            monthIndex: 6,
            title: 'The afternoon we stopped checking the clock',
            description:
              'Rented old bicycles along the coastal cliffs and stayed until the sea turned honey-gold. Salt on our shoulders, nowhere urgent to be.',
            date: '2026-07-19',
            createdAt: Date.now() - 1000 * 60 * 60 * 24 * 160,
            media: [
              {
                id: 'm-jul-1',
                type: 'image',
                src: '/images/hero-coast.jpg',
                caption: 'Overlooking the cove just before sunset.',
              },
            ],
          },
        ],
      };
    }
    if (index === 7) {
      return {
        index,
        ...meta,
        skipped: false,
        memories: [
          {
            id: 'mem-aug-1',
            monthIndex: 7,
            title: 'Long table under warm string lights',
            description:
              'Everyone squeezed around one wooden table with mismatched ceramics and too much sourdough. Laughed until my ribs hurt.',
            date: '2026-08-23',
            createdAt: Date.now() - 1000 * 60 * 60 * 24 * 125,
            media: [
              {
                id: 'm-aug-1',
                type: 'image',
                src: '/images/hero-dinner.jpg',
                caption: 'Still my favourite evening of the whole summer.',
              },
            ],
          },
        ],
      };
    }
    if (index === 9) {
      return {
        index,
        ...meta,
        skipped: false,
        memories: [
          {
            id: 'mem-oct-1',
            monthIndex: 9,
            title: 'Lantern light & long October talks',
            description:
              'A rainy Friday evening tucked around one glowing table. Glasses clinking, old stories resurfacing, and that warm feeling that autumn always arrives right on time.',
            date: '2026-10-14',
            createdAt: Date.now() - 1000 * 60 * 60 * 24 * 70,
            media: [
              {
                id: 'm-oct-1',
                type: 'image',
                src: '/images/dinner-alt.jpg',
                caption: 'Candlelight reflecting across the table past ten.',
              },
            ],
          },
        ],
      };
    }
    return {
      index,
      ...meta,
      skipped: false,
      memories: [],
    };
  }),
  bestOf: [
    {
      id: 'best-moment',
      label: 'Best Moment',
      subtitle: 'The second you wanted to freeze forever',
      entries: [
        {
          id: 'bo-moment-1',
          title: 'Twilight toast under the lights',
          description: 'Looking around the dinner table and realizing everyone I loved was right there in one frame.',
          image: '/images/hero-dinner.jpg',
          createdAt: Date.now() - 1000 * 60 * 60 * 24 * 90,
        },
      ],
    },
    {
      id: 'best-person',
      label: 'Best Person',
      subtitle: 'Someone who made the year lighter',
      entries: [],
    },
    {
      id: 'best-people',
      label: 'Best People',
      subtitle: 'The circle that held you steady',
      entries: [],
    },
    {
      id: 'best-month',
      label: 'Best Month',
      subtitle: 'The chapter you would happily replay',
      entries: [
        {
          id: 'bo-month-1',
          title: 'October',
          description: 'Crisp air, honest conversations, and the sweetest balance between rest and adventure.',
          image: '/images/dinner-alt.jpg',
          createdAt: Date.now() - 1000 * 60 * 60 * 24 * 50,
        },
      ],
    },
    {
      id: 'best-day',
      label: 'Best Day',
      subtitle: 'From sunrise to last laugh',
      entries: [],
    },
    {
      id: 'best-trip',
      label: 'Best Trip',
      subtitle: 'The road that changed your perspective',
      entries: [
        {
          id: 'bo-trip-1',
          title: 'The Coastline Loop',
          description: 'No rigid itinerary — just sea breezes, warm bread, and two-lane cliff roads at golden hour.',
          image: '/images/hero-coast.jpg',
          createdAt: Date.now() - 1000 * 60 * 60 * 24 * 120,
        },
      ],
    },
    {
      id: 'best-achievement',
      label: 'Best Achievement',
      subtitle: 'Something hard you quietly finished',
      entries: [],
    },
    {
      id: 'best-memory',
      label: 'Best Memory',
      subtitle: 'The story you still tell with a smile',
      entries: [],
    },
    {
      id: 'funniest-moment',
      label: 'Funniest Moment',
      subtitle: 'Uncontrollable laughter on repeat',
      entries: [],
    },
    {
      id: 'biggest-surprise',
      label: 'Biggest Surprise',
      subtitle: 'What you never saw coming',
      entries: [],
    },
    {
      id: 'favourite-song',
      label: 'Favourite Song',
      subtitle: 'The soundtrack on loop all year',
      entries: [
        {
          id: 'bo-song-1',
          title: 'Late Sunday Vinyl',
          description: 'The warm record that played through every morning coffee and rainy afternoon.',
          image: '/images/vinyl-mood.jpg',
          createdAt: Date.now() - 1000 * 60 * 60 * 24 * 40,
        },
      ],
    },
    {
      id: 'favourite-place',
      label: 'Favourite Place',
      subtitle: 'Where your shoulders instantly dropped',
      entries: [],
    },
    {
      id: 'favourite-thing',
      label: 'Favourite Thing',
      subtitle: 'A tiny object or ritual you adored',
      entries: [
        {
          id: 'bo-thing-1',
          title: 'My Linen Morning Journal',
          description: 'Ten quiet minutes before the phone screen turned on changed the texture of every day.',
          image: '/images/hero-morning.jpg',
          createdAt: Date.now() - 1000 * 60 * 60 * 24 * 20,
        },
      ],
    },
  ],
  lessons: [
    {
      id: 'les-1',
      prompt: 'What did I learn this year?',
      hint: 'Truths that arrived slowly, or all at once.',
      answer: 'Not everything unfinished is a failure — some things just need a quieter season.',
      updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 10,
    },
    {
      id: 'les-2',
      prompt: 'What changed in me?',
      hint: 'A shift in how you think, love, or spend energy.',
      answer: '',
    },
    {
      id: 'les-3',
      prompt: 'What am I proud of?',
      hint: 'Include the quiet wins nobody else clapped for.',
      answer: '',
    },
    {
      id: 'les-4',
      prompt: 'What was my biggest challenge?',
      hint: 'What stretched you, and how did you get through it?',
      answer: '',
    },
    {
      id: 'les-5',
      prompt: 'What would I do differently?',
      hint: 'With kindness to the version of you who was learning.',
      answer: '',
    },
    {
      id: 'les-6',
      prompt: 'What do I want to leave behind?',
      hint: 'Habits, doubts, or weight that does not belong in 2027.',
      answer: '',
    },
    {
      id: 'les-7',
      prompt: 'What do I want to carry into 2027?',
      hint: 'People, rituals, and feelings worth keeping close.',
      answer: 'Unrushed dinners, honest phone calls, and the habit of photographing ordinary light.',
      updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 5,
    },
  ],
  letters: [
    {
      id: 'letter-1',
      recipientType: 'Myself',
      recipientName: 'Future Me in 2027',
      title: 'Thank you for staying gentle with yourself',
      bodyHtml:
        '<p>Dear Future Me,</p><p>If you are opening this on a busy afternoon next year, pause for one full breath. Remember how 2026 taught us that the best moments rarely looked dramatic from the outside — they were warm cups of coffee, long drives with the windows cracked, and friends who stayed for one more story.</p><p>I hope you kept the mornings slow and the table full. You did better than you thought you did.</p><p>With warmth,<br/><em>Me, December 2026</em></p>',
      photos: [
        {
          id: 'la-1',
          src: '/images/hero-morning.jpg',
          caption: 'Where most of this year’s quiet thoughts began.',
        },
      ],
      voiceNotes: [],
      updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 3,
    },
  ],
  finale: {
    backgroundImage: '/images/finale-horizon.jpg',
    closingMessage: 'May 2027 bring softer mornings, bolder leaps, and people who feel like golden hour.',
  },
  tracks: [
    {
      id: 'ambient-1',
      title: 'Golden Hour Tape',
      artist: 're:2026 Ambient Session',
      isAmbient: true,
      duration: 240,
      coverImage: '/images/vinyl-mood.jpg',
    },
  ],
  activeTrackId: 'ambient-1',
};
