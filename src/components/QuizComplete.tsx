import styles from "./QuizComplete.module.css";

interface QuizCompleteProps {
  score: number;
  totalQuestions: number;
  onRestart: () => void;
}

export function QuizComplete({ score, totalQuestions, onRestart }: QuizCompleteProps) {
  const percentage = Math.round((score / totalQuestions) * 100);
  
  const getPerformanceMessage = () => {
    if (percentage >= 90) return "Excellent work!";
    if (percentage >= 70) return "Good job!";
    if (percentage >= 50) return "Not bad!";
    return "Keep practicing!";
  };

  return (
    <section 
      className={styles.completionContainer}
      role="region"
      aria-labelledby="completion-title"
      aria-live="polite"
    >
      <h2 id="completion-title" className={styles.completionTitle}>
        Quiz Complete!
      </h2>
      <p className={styles.scoreText} aria-label={`Final score: ${score} correct out of ${totalQuestions} total questions`}>
        You scored {score} out of {totalQuestions} questions correctly.
      </p>
      <p className={styles.percentageText} aria-label={`Percentage score: ${percentage} percent. ${getPerformanceMessage()}`}>
        That's {percentage}%! {getPerformanceMessage()}
      </p>
      <button 
        className={styles.restartButton}
        onClick={onRestart}
        type="button"
        aria-label="Start a new quiz from the beginning"
        autoFocus
      >
        Restart Quiz
      </button>
    </section>
  );
}