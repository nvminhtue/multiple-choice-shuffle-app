import React from "react";
import { BatchInfo } from "../types/quiz";
import styles from "./BatchResults.module.css";

interface BatchResultsProps {
  score: number;
  batchInfo: BatchInfo;
  onSelectNewBatch: () => void;
  onRetryBatch: () => void;
}

export function BatchResults({ 
  score, 
  batchInfo, 
  onSelectNewBatch, 
  onRetryBatch 
}: BatchResultsProps) {
  const percentage = Math.round((score / batchInfo.questionCount) * 100);
  
  const getPerformanceMessage = () => {
    if (percentage >= 90) return "Excellent work!";
    if (percentage >= 70) return "Good job!";
    if (percentage >= 50) return "Not bad!";
    return "Keep practicing!";
  };

  const getScoreFormat = () => {
    // Use X/50 format for full batches, X/Y for smaller batches
    if (batchInfo.questionCount === 50) {
      return `${score}/50`;
    }
    return `${score}/${batchInfo.questionCount}`;
  };

  return (
    <section 
      className={styles.resultsContainer}
      role="region"
      aria-labelledby="batch-results-title"
      aria-live="polite"
    >
      <h2 id="batch-results-title" className={styles.resultsTitle}>
        Batch {batchInfo.batchNumber} Complete!
      </h2>
      
      <div className={styles.batchInfo}>
        <p className={styles.batchLabel}>
          Questions {batchInfo.label}
        </p>
      </div>
      
      <p 
        className={styles.scoreText} 
        aria-label={`Batch score: ${score} correct out of ${batchInfo.questionCount} questions`}
      >
        {getScoreFormat()} correct answers
      </p>
      
      <p 
        className={styles.percentageText} 
        aria-label={`Percentage score: ${percentage} percent. ${getPerformanceMessage()}`}
      >
        That's {percentage}%! {getPerformanceMessage()}
      </p>
      
      <div className={styles.actionButtons}>
        <button 
          className={styles.retryButton}
          onClick={onRetryBatch}
          type="button"
          aria-label={`Retry batch ${batchInfo.batchNumber} with questions ${batchInfo.label}`}
        >
          Retry This Batch
        </button>
        
        <button 
          className={styles.newBatchButton}
          onClick={onSelectNewBatch}
          type="button"
          aria-label="Return to batch selection to choose a different batch"
          autoFocus
        >
          Select New Batch
        </button>
      </div>
    </section>
  );
}