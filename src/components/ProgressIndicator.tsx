import styles from "./ProgressIndicator.module.css";

interface ProgressIndicatorProps {
  currentQuestion: number;
  totalQuestions: number;
}

export function ProgressIndicator({ currentQuestion, totalQuestions }: ProgressIndicatorProps) {
  const progressPercentage = (currentQuestion / totalQuestions) * 100;

  return (
    <div className={styles.progressContainer}>
      <div className={styles.progressText} id="progress-label">
        Question {currentQuestion} of {totalQuestions}
      </div>
      <div 
        className={styles.progressBar}
        role="progressbar"
        aria-labelledby="progress-label"
        aria-valuenow={currentQuestion}
        aria-valuemin={1}
        aria-valuemax={totalQuestions}
        aria-valuetext={`Question ${currentQuestion} of ${totalQuestions}`}
      >
        <div 
          className={styles.progressFill}
          style={{ width: `${progressPercentage}%` }}
        />
      </div>
    </div>
  );
}