import React from "react";
import styles from "./ProgressIndicator.module.css";
import type { BatchInfo } from "../types/quiz";

interface ProgressIndicatorProps {
  currentQuestion: number;
  totalQuestions: number;
  batchInfo?: BatchInfo | null;
}

export function ProgressIndicator({ currentQuestion, totalQuestions, batchInfo }: ProgressIndicatorProps) {
  // Calculate batch-relative progress when in batch mode
  const batchRelativeQuestion = batchInfo ? currentQuestion : currentQuestion;
  const batchTotalQuestions = batchInfo ? batchInfo.questionCount : totalQuestions;
  const progressPercentage = (batchRelativeQuestion / batchTotalQuestions) * 100;

  // Generate display text based on whether we're in batch mode
  const displayText = batchInfo 
    ? `Question ${batchRelativeQuestion} of ${batchTotalQuestions}`
    : `Question ${currentQuestion} of ${totalQuestions}`;
  
  const batchLabel = batchInfo 
    ? `Batch ${batchInfo.batchNumber} (${batchInfo.label})`
    : null;

  return (
    <div className={styles.progressContainer}>
      {batchLabel && (
        <div className={styles.batchLabel} id="batch-label">
          {batchLabel}
        </div>
      )}
      <div className={styles.progressText} id="progress-label">
        {displayText}
      </div>
      <div 
        className={styles.progressBar}
        role="progressbar"
        aria-labelledby="progress-label"
        aria-describedby={batchLabel ? "batch-label" : undefined}
        aria-valuenow={batchRelativeQuestion}
        aria-valuemin={1}
        aria-valuemax={batchTotalQuestions}
        aria-valuetext={batchLabel ? `${batchLabel}: ${displayText}` : displayText}
      >
        <div 
          className={styles.progressFill}
          style={{ width: `${progressPercentage}%` }}
          data-testid="progress-fill"
        />
      </div>
    </div>
  );
}