/**
 * Core data types for the multi-choice quiz application
 */

export interface QuizQuestion {
  question: string;
  answers: {
    a: string;
    b: string;
    c: string;
    d: string;
  };
  result: "a" | "b" | "c" | "d";
}



export interface QuizState {
  questions: QuizQuestion[];
  currentQuestionIndex: number;
  selectedAnswer: string | null;
  showFeedback: boolean;
  isQuizComplete: boolean;
  score: number;
}

export type AnswerKey = "a" | "b" | "c" | "d";

/**
 * Batch-related types for quiz batching functionality
 */

export interface BatchInfo {
  batchNumber: number;
  startIndex: number;
  endIndex: number;
  questionCount: number;
  label: string; // e.g., "1-50", "251-270"
}

export interface BatchState {
  availableBatches: BatchInfo[];
  selectedBatch: BatchInfo | null;
  batchQuestions: QuizQuestion[];
}

export interface EnhancedQuizState extends QuizState {
  batchState: BatchState;
  isBatchSelected: boolean;
}

/**
 * Function signatures for batch calculation and management
 */

export type CalculateBatchesFunction = (totalQuestions: number) => BatchInfo[];

export type LoadBatchQuestionsFunction = (
  allQuestions: QuizQuestion[], 
  batch: BatchInfo
) => QuizQuestion[];
