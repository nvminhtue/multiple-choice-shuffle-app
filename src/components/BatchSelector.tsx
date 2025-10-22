"use client";

import React, { memo } from "react";
import type { BatchInfo } from "../types/quiz";
import styles from "./BatchSelector.module.css";

interface BatchSelectorProps {
  batches: BatchInfo[];
  onBatchSelect: (batch: BatchInfo) => void;
  totalQuestions: number;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

const BatchSelectorComponent = ({ 
  batches, 
  onBatchSelect, 
  totalQuestions,
  isLoading = false,
  error = null,
  onRetry
}: BatchSelectorProps) => {
  // Handle keyboard navigation with arrow keys and grid navigation
  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, batch: BatchInfo, index: number) => {
    if (isLoading) return;
    
    const batchButtons = document.querySelectorAll('[data-batch-button]');
    const currentIndex = index;
    
    switch (event.key) {
      case "Enter":
      case " ":
        event.preventDefault();
        onBatchSelect(batch);
        break;
      case "ArrowRight":
      case "ArrowDown":
        event.preventDefault();
        const nextIndex = Math.min(currentIndex + 1, batchButtons.length - 1);
        (batchButtons[nextIndex] as HTMLElement)?.focus();
        break;
      case "ArrowLeft":
      case "ArrowUp":
        event.preventDefault();
        const prevIndex = Math.max(currentIndex - 1, 0);
        (batchButtons[prevIndex] as HTMLElement)?.focus();
        break;
      case "Home":
        event.preventDefault();
        (batchButtons[0] as HTMLElement)?.focus();
        break;
      case "End":
        event.preventDefault();
        (batchButtons[batchButtons.length - 1] as HTMLElement)?.focus();
        break;
    }
  };

  // Handle batch selection with loading state management
  const handleBatchClick = async (batch: BatchInfo) => {
    if (isLoading) return;
    
    // Validate batch before selection
    if (!batch || typeof batch !== 'object') {
      console.error("Invalid batch selected:", batch);
      return;
    }
    
    // Validate batch properties
    if (typeof batch.startIndex !== 'number' || 
        typeof batch.endIndex !== 'number' || 
        typeof batch.questionCount !== 'number' ||
        batch.startIndex < 0 || 
        batch.endIndex < batch.startIndex ||
        batch.questionCount <= 0) {
      console.error("Batch has invalid properties:", batch);
      return;
    }
    
    // Call the async batch selection handler
    await onBatchSelect(batch);
  };

  // Error state
  if (error) {
    return (
      <div className={styles.container} role="main">
        <div className={styles.errorState} role="alert" aria-live="assertive">
          <h2>Error Loading Batches</h2>
          <p>{error}</p>
          {onRetry && (
            <button
              className={styles.retryButton}
              onClick={onRetry}
              type="button"
              aria-label="Retry loading batches"
            >
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  // Empty state
  if (batches.length === 0) {
    return (
      <div className={styles.container} role="main">
        <div className={styles.emptyState} role="status" aria-live="polite">
          <h2>No Questions Available</h2>
          <p>There are no quiz questions to display at this time.</p>
          {onRetry && (
            <button
              className={styles.retryButton}
              onClick={onRetry}
              type="button"
              aria-label="Retry loading questions"
            >
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  // Validate batches before rendering
  const validBatches = batches.filter(batch => {
    if (!batch || typeof batch !== 'object') return false;
    if (typeof batch.startIndex !== 'number' || batch.startIndex < 0) return false;
    if (typeof batch.endIndex !== 'number' || batch.endIndex < batch.startIndex) return false;
    if (typeof batch.questionCount !== 'number' || batch.questionCount <= 0) return false;
    if (!batch.label || typeof batch.label !== 'string') return false;
    return true;
  });

  if (validBatches.length === 0) {
    return (
      <div className={styles.container} role="main">
        <div className={styles.errorState} role="alert" aria-live="assertive">
          <h2>Invalid Batch Data</h2>
          <p>The batch information is corrupted or invalid. Please try reloading the page.</p>
          {onRetry && (
            <button
              className={styles.retryButton}
              onClick={onRetry}
              type="button"
              aria-label="Retry loading batches"
            >
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  // If there's only one batch (50 or fewer questions), we could auto-select it
  // but the component should still render to show the user what's happening
  const shouldShowSingleBatch = validBatches.length === 1 && totalQuestions <= 50;

  return (
    <div className={styles.container} role="main">
      <header className={styles.header}>
        <h1 className={styles.title}>Select Question Batch</h1>
        <p className={styles.subtitle}>
          Choose a batch of questions to practice. Each batch contains up to 50 questions.
        </p>
        <div className={styles.totalQuestions} aria-live="polite">
          Total Questions: <strong>{totalQuestions}</strong>
        </div>
      </header>

      {shouldShowSingleBatch && (
        <div className={styles.singleBatchNotice} role="status" aria-live="polite">
          <p>This quiz has {totalQuestions} question{totalQuestions !== 1 ? 's' : ''} and will proceed directly.</p>
        </div>
      )}

      <div 
        className={styles.batchGrid}
        role="grid"
        aria-label="Available question batches"
      >
        {validBatches.map((batch, index) => (
          <button
            key={batch.batchNumber}
            className={`${styles.batchCard} ${isLoading ? styles.disabled : ''}`}
            onClick={() => handleBatchClick(batch)}
            onKeyDown={(e) => handleKeyDown(e, batch, index)}
            disabled={isLoading}
            role="gridcell"
            aria-label={`Batch ${batch.batchNumber}: Questions ${batch.label} (${batch.questionCount} questions). Use arrow keys to navigate, Enter or Space to select.`}
            data-batch-button
            type="button"
          >
            <div className={styles.batchNumber}>
              Batch {batch.batchNumber}
            </div>
            <div className={styles.batchRange}>
              Questions {batch.label}
            </div>
            <div className={styles.batchCount}>
              {batch.questionCount} question{batch.questionCount !== 1 ? 's' : ''}
            </div>
            {isLoading && (
              <div className={styles.loadingOverlay} aria-hidden="true">
                <div className={styles.spinner}></div>
                <span className="sr-only">Loading batch...</span>
              </div>
            )}
          </button>
        ))}
      </div>

      <footer className={styles.footer}>
        <p className={styles.instructions}>
          Select a batch to begin practicing. You can return to this screen after completing each batch.
        </p>
        <p className={styles.keyboardInstructions}>
          <strong>Keyboard navigation:</strong> Use arrow keys to navigate, Enter or Space to select, Home/End to jump to first/last batch.
        </p>
      </footer>
    </div>
  );
};

// Memoize the component to prevent unnecessary re-renders
export const BatchSelector = memo(BatchSelectorComponent, (prevProps, nextProps) => {
  // Custom comparison function for better performance
  return (
    prevProps.totalQuestions === nextProps.totalQuestions &&
    prevProps.isLoading === nextProps.isLoading &&
    prevProps.error === nextProps.error &&
    prevProps.batches.length === nextProps.batches.length &&
    prevProps.batches.every((batch, index) => 
      batch.batchNumber === nextProps.batches[index]?.batchNumber &&
      batch.startIndex === nextProps.batches[index]?.startIndex &&
      batch.endIndex === nextProps.batches[index]?.endIndex &&
      batch.questionCount === nextProps.batches[index]?.questionCount &&
      batch.label === nextProps.batches[index]?.label
    )
  );
});