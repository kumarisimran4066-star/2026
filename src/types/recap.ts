export interface MediaItem {
  id: string;
  type: 'image' | 'video';
  src: string; // data URL or static /images/... path or object URL backed by mediaId
  mediaId?: string; // key in IndexedDB blobs store
  caption: string;
  name?: string;
}

export interface Memory {
  id: string;
  monthIndex: number; // 0 = January ... 11 = December
  title: string;
  description: string;
  date?: string; // YYYY-MM-DD optional
  media: MediaItem[];
  createdAt: number;
}

export interface DiaryEntry {
  monthIndex: number;
  title: string;
  contentHtml: string;
  visibility: 'shared' | 'private';
  updatedAt: number;
}

export interface MonthData {
  index: number;
  name: string;
  shortName: string;
  season: string;
  prompt: string;
  skipped: boolean;
  memories: Memory[];
  diary?: DiaryEntry;
}

export type BestOfCategoryId =
  | 'best-moment'
  | 'best-person'
  | 'best-people'
  | 'best-month'
  | 'best-day'
  | 'best-trip'
  | 'best-achievement'
  | 'best-memory'
  | 'funniest-moment'
  | 'biggest-surprise'
  | 'favourite-song'
  | 'favourite-place'
  | 'favourite-thing';

export interface BestOfEntry {
  id: string;
  title: string;
  description: string;
  image?: string;
  mediaId?: string;
  createdAt: number;
}

export interface BestOfCategory {
  id: BestOfCategoryId;
  label: string;
  subtitle: string;
  entries: BestOfEntry[];
}

export interface LessonItem {
  id: string;
  prompt: string;
  hint: string;
  answer: string;
  updatedAt?: number;
}

export type RecipientType =
  | 'Myself'
  | 'Best Friend'
  | 'Friends'
  | 'Partner'
  | 'Family'
  | 'Someone Special'
  | 'Custom';

export interface LetterAttachment {
  id: string;
  src: string;
  mediaId?: string;
  caption: string;
}

export interface VoiceNote {
  id: string;
  name: string;
  src: string;
  mediaId?: string;
  duration?: number;
  source: 'recorded' | 'uploaded';
}

export interface Letter {
  id: string;
  recipientType: RecipientType;
  recipientName: string;
  title: string;
  bodyHtml: string;
  photos: LetterAttachment[];
  voiceNotes: VoiceNote[];
  updatedAt: number;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  src?: string; // object URL for uploaded audio
  mediaId?: string; // IndexedDB key for uploaded blob
  duration?: number;
  isAmbient?: boolean;
  coverImage?: string;
}

export interface HeroCollageItem {
  id: string;
  src: string;
  mediaId?: string;
  caption: string;
  monthTag: string;
}

export interface FinaleConfig {
  backgroundImage: string;
  backgroundMediaId?: string;
  closingMessage: string;
}

export interface YearRecapState {
  ownerName: string;
  heroCollage: HeroCollageItem[];
  months: MonthData[];
  bestOf: BestOfCategory[];
  lessons: LessonItem[];
  letters: Letter[];
  finale: FinaleConfig;
  tracks: MusicTrack[];
  activeTrackId?: string;
}
