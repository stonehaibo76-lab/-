import { ReviewState, SRSGrade } from '../types';

// Default initial state for a new word
export const getInitialReviewState = (wordId: string): ReviewState => ({
  wordId,
  nextReviewDate: Date.now(), // Due immediately
  interval: 0,
  repetition: 0,
  efactor: 2.5,
  history: [],
});

/**
 * Calculates the next review parameters based on the SM-2 algorithm.
 * @param current The current state of the word.
 * @param grade The grade given by the user (0-5).
 */
export const calculateReview = (current: ReviewState, grade: SRSGrade): ReviewState => {
  let { interval, repetition, efactor } = current;
  const nextHistory = [...current.history, { date: Date.now(), grade }];

  if (grade >= 3) {
    if (repetition === 0) {
      interval = 1;
    } else if (repetition === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * efactor);
    }
    repetition += 1;
  } else {
    repetition = 0;
    interval = 1;
  }

  // Update E-Factor
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  efactor = efactor + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02));
  if (efactor < 1.3) efactor = 1.3;

  const nextReviewDate = Date.now() + interval * 24 * 60 * 60 * 1000;

  return {
    wordId: current.wordId,
    nextReviewDate,
    interval,
    repetition,
    efactor,
    history: nextHistory,
  };
};

export const isDue = (review: ReviewState): boolean => {
  return review.nextReviewDate <= Date.now();
};

export const getReviewStatusLabel = (review: ReviewState): string => {
  if (review.repetition === 0) return '新词';
  if (review.interval > 21) return '已掌握';
  return '复习中';
};