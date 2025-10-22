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

export interface ShuffledAnswer {
  key: "a" | "b" | "c" | "d";
  text: string;
  isCorrect: boolean;
  displayKey?: "a" | "b" | "c" | "d";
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
