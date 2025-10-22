import React from "react";
import styles from "./FeedbackDisplay.module.css";

interface FeedbackDisplayProps {
  isCorrect: boolean;
  correctAnswer: string;
  onNext: () => void;
}

export function FeedbackDisplay({
  isCorrect,
  correctAnswer,
  onNext,
}: FeedbackDisplayProps) {
  return (
    <section 
      className={styles.feedbackContainer}
      id="feedback-region"
      role="status"
      aria-live="polite"
      aria-label="Answer feedback"
    >
      <div 
        className={`${styles.feedbackMessage} ${isCorrect ? styles.correct : styles.incorrect}`}
        role="alert"
      >
        {isCorrect ? (
          <div className={styles.correctFeedback}>
            <span className={styles.icon} aria-hidden="true">✓</span>
            <span className={styles.message}>Correct!</span>
          </div>
        ) : (
          <div className={styles.incorrectFeedback}>
            <span className={styles.icon} aria-hidden="true">✗</span>
            <div className={styles.messageContainer}>
              <span className={styles.message}>Incorrect</span>
              <span className={styles.correctAnswerText}>
                The correct answer is: <strong>{correctAnswer}</strong>
              </span>
            </div>
          </div>
        )}
      </div>
      
      <button 
        className={styles.nextButton}
        onClick={onNext}
        type="button"
        aria-label="Continue to next question"
        autoFocus
      >
        Next Question
      </button>
    </section>
  );
}