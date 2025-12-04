export enum SRSGrade {
  AGAIN = 0, // Complete blackout
  HARD = 3,  // Remembered with difficulty
  GOOD = 4,  // Remembered with hesitation
  EASY = 5   // Perfect recall
}

export interface Deck {
  id: string;
  name: string;
  description: string;
  createdAt: number;
}

export interface Word {
  id: string;
  deckId: string; // Foreign key to Deck
  term: string;
  phonetic?: string;
  definition: string;
  translation: string; // User asked in Chinese, so explicit translation field
  mnemonics?: string; // Memory aid
  exampleSentence: string;
  exampleTranslation: string;
  tags: string[];
  createdAt: number;
}

export interface ReviewState {
  wordId: string;
  nextReviewDate: number; // Timestamp
  interval: number; // Days
  repetition: number;
  efactor: number; // Ease factor (SM-2)
  history: { date: number; grade: SRSGrade }[];
}

export interface DailyStat {
  date: string; // YYYY-MM-DD
  count: number;
}

export type View = 'dashboard' | 'library' | 'study' | 'settings';