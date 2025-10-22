"use client";

import React, { useState, useEffect } from "react";
import type { QuizQuestion, QuizState, BatchInfo, BatchState } from "../types/quiz";
import { 
  loadSampleQuizData, 
  safeCalculateBatches, 
  safeLoadBatchQuestions,
  validateBatchState,
  formatValidationErrors
} from "../utils/quizUtils";
import { QuestionCard } from "./QuestionCard";
import { FeedbackDisplay } from "./FeedbackDisplay";
import { ProgressIndicator } from "./ProgressIndicator";
import { QuizComplete } from "./QuizComplete";
import { BatchSelector } from "./BatchSelector";
import { BatchResults } from "./BatchResults";
import { LoadingSpinner } from "./LoadingSpinner";
import styles from "./QuizApp.module.css";

export function QuizApp() {
  const [quizState, setQuizState] = useState<QuizState>({
    questions: [],
    currentQuestionIndex: 0,
    selectedAnswer: null,
    showFeedback: false,
    isQuizComplete: false,
    score: 0,
  });

  const [batchState, setBatchState] = useState<BatchState>({
    availableBatches: [],
    selectedBatch: null,
    batchQuestions: [],
  });

  const [isBatchSelected, setIsBatchSelected] = useState(false);
  const [allQuestions, setAllQuestions] = useState<QuizQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBatchLoading, setIsBatchLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize quiz data on component mount with lazy loading
  useEffect(() => {
    const initializeQuiz = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // Lazy loading: Only load question metadata initially, not full questions
        const questions = await loadSampleQuizData();
        
        // Additional validation after loading
        if (!questions || questions.length === 0) {
          throw new Error("No quiz questions available. Please check the quiz data file.");
        }

        // Store all questions for batch processing
        setAllQuestions(questions);

        // Calculate available batches with safe fallback
        const batches = safeCalculateBatches(questions.length);
        
        // Validate that we have valid batches
        if (batches.length === 0 && questions.length > 0) {
          console.warn("No batches calculated, falling back to single quiz mode");
          // Create a fallback single batch
          const fallbackBatch: BatchInfo = {
            batchNumber: 1,
            startIndex: 0,
            endIndex: questions.length - 1,
            questionCount: questions.length,
            label: `1-${questions.length}`
          };
          batches.push(fallbackBatch);
        }
        
        setBatchState({
          availableBatches: batches,
          selectedBatch: null,
          batchQuestions: [],
        });

        // If there are 50 or fewer questions, skip batch selection and proceed directly
        if (questions.length <= 50 && batches.length > 0) {
          const singleBatch = batches[0];
          handleBatchSelection(singleBatch, questions);
        }
      } catch (err) {
        console.error("Quiz initialization error:", err);
        
        let errorMessage = "Failed to load quiz data";
        if (err instanceof Error) {
          errorMessage = err.message;
        } else if (typeof err === "string") {
          errorMessage = err;
        }
        
        // Provide more helpful error messages for common issues
        if (errorMessage.includes("fetch")) {
          errorMessage += "\n\nThis might be due to a network issue or the quiz data file being unavailable.";
        } else if (errorMessage.includes("JSON")) {
          errorMessage += "\n\nThe quiz data file appears to be corrupted or in an invalid format.";
        } else if (errorMessage.includes("batch")) {
          errorMessage += "\n\nThere was an issue organizing the questions into batches. You can try reloading the page.";
        }
        
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    initializeQuiz();
  }, []);

  // Handle batch selection with loading states and lazy loading
  const handleBatchSelection = async (batch: BatchInfo, questions?: QuizQuestion[]) => {
    try {
      setIsBatchLoading(true);
      setError(null);
      
      const questionsToUse = questions || allQuestions;
      
      // Validate inputs before proceeding
      if (!questionsToUse || questionsToUse.length === 0) {
        throw new Error("No questions available for batch selection");
      }
      
      if (!batch) {
        throw new Error("Invalid batch selection: batch is null or undefined");
      }

      // Add a small delay to show loading state for better UX
      await new Promise(resolve => setTimeout(resolve, 150));

      // Validate batch state before loading questions
      const currentBatchState = {
        availableBatches: batchState.availableBatches,
        selectedBatch: batch,
        batchQuestions: []
      };
      
      const validation = validateBatchState(currentBatchState, questionsToUse);
      if (!validation.isValid) {
        console.warn("Batch state validation failed:", validation.errors);
        // Try to proceed anyway with safe loading
      }
      
      // Lazy load only the questions for this specific batch
      const batchQuestions = safeLoadBatchQuestions(questionsToUse, batch);
      
      // Final validation of loaded questions
      if (!batchQuestions || batchQuestions.length === 0) {
        throw new Error("No questions were loaded for the selected batch");
      }
      
      // Update state in a single batch to minimize re-renders
      setBatchState((prevState: BatchState) => ({
        ...prevState,
        selectedBatch: batch,
        batchQuestions,
      }));

      setQuizState({
        questions: batchQuestions,
        currentQuestionIndex: 0,
        selectedAnswer: null,
        showFeedback: false,
        isQuizComplete: false,
        score: 0,
      });

      setIsBatchSelected(true);
    } catch (err) {
      console.error("Batch selection error:", err);
      
      let errorMessage = "Failed to load batch questions";
      if (err instanceof Error) {
        errorMessage = err.message;
      }
      
      // Try fallback to full quiz mode if batch selection fails
      const questionsToUse = questions || allQuestions;
      if (questionsToUse && questionsToUse.length > 0) {
        console.warn("Attempting fallback to full quiz mode");
        try {
          setQuizState({
            questions: questionsToUse,
            currentQuestionIndex: 0,
            selectedAnswer: null,
            showFeedback: false,
            isQuizComplete: false,
            score: 0,
          });
          
          setBatchState({
            availableBatches: [],
            selectedBatch: null,
            batchQuestions: questionsToUse,
          });
          
          setIsBatchSelected(true);
          setError(null);
          
          console.log("Successfully fell back to full quiz mode");
          return;
        } catch (fallbackErr) {
          console.error("Fallback to full quiz mode also failed:", fallbackErr);
          errorMessage += "\n\nFallback to full quiz mode also failed. Please try reloading the page.";
        }
      }
      
      setError(errorMessage);
    } finally {
      setIsBatchLoading(false);
    }
  };

  // Handle returning to batch selection with optimized state updates
  const handleReturnToBatchSelection = () => {
    // Batch state updates to minimize re-renders
    setIsBatchSelected(false);
    setError(null);
    
    // Clear batch-specific state while preserving available batches
    setBatchState((prevState: BatchState) => ({
      ...prevState,
      selectedBatch: null,
      batchQuestions: [], // Clear to free memory
    }));
    
    // Reset quiz state
    setQuizState({
      questions: [],
      currentQuestionIndex: 0,
      selectedAnswer: null,
      showFeedback: false,
      isQuizComplete: false,
      score: 0,
    });
  };

  // Retry loading quiz data
  const handleRetry = async () => {
    setError(null);
    setIsLoading(true);
    setIsBatchSelected(false);
    
    // Reset all state
    setAllQuestions([]);
    setBatchState({
      availableBatches: [],
      selectedBatch: null,
      batchQuestions: [],
    });
    setQuizState({
      questions: [],
      currentQuestionIndex: 0,
      selectedAnswer: null,
      showFeedback: false,
      isQuizComplete: false,
      score: 0,
    });
    
    try {
      await new Promise(resolve => setTimeout(resolve, 100));
      const questions = await loadSampleQuizData();
      
      if (!questions || questions.length === 0) {
        throw new Error("No quiz questions available. Please check the quiz data file.");
      }

      // Store all questions and recalculate batches with safe fallback
      setAllQuestions(questions);
      const batches = safeCalculateBatches(questions.length);
      
      // Ensure we have at least one batch
      if (batches.length === 0 && questions.length > 0) {
        console.warn("No batches calculated during retry, creating fallback batch");
        const fallbackBatch: BatchInfo = {
          batchNumber: 1,
          startIndex: 0,
          endIndex: questions.length - 1,
          questionCount: questions.length,
          label: `1-${questions.length}`
        };
        batches.push(fallbackBatch);
      }
      
      setBatchState({
        availableBatches: batches,
        selectedBatch: null,
        batchQuestions: [],
      });

      // If there are 50 or fewer questions, skip batch selection
      if (questions.length <= 50 && batches.length > 0) {
        const singleBatch = batches[0];
        handleBatchSelection(singleBatch, questions);
      }
    } catch (err) {
      console.error("Quiz retry error:", err);
      
      let errorMessage = "Failed to load quiz data";
      if (err instanceof Error) {
        errorMessage = err.message;
      }
      
      // Provide additional context for retry failures
      errorMessage += "\n\nIf this problem persists, please check your internet connection and try refreshing the page.";
      
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle answer selection
  const handleAnswerSelect = (answerKey: string) => {
    if (quizState.showFeedback) return;

    // Validate that we have a current question and the answer key is valid
    const currentQuestion = quizState.questions[quizState.currentQuestionIndex];
    if (!currentQuestion) {
      setError("Current question is not available. Please restart the quiz.");
      return;
    }

    const validAnswerKeys = ['a', 'b', 'c', 'd'];
    if (!validAnswerKeys.includes(answerKey)) {
      console.error("Invalid answer key selected:", answerKey);
      return;
    }

    setQuizState(prevState => ({
      ...prevState,
      selectedAnswer: answerKey,
      showFeedback: true,
    }));
  };

  // Handle navigation to next question
  const handleNextQuestion = () => {
    const currentQuestion = quizState.questions[quizState.currentQuestionIndex];
    
    // Validate current question exists
    if (!currentQuestion) {
      setError("Current question is not available. Please restart the quiz.");
      return;
    }

    // Validate selected answer exists
    if (!quizState.selectedAnswer) {
      console.error("No answer selected when trying to proceed");
      return;
    }

    const isCorrect = quizState.selectedAnswer === currentQuestion.result;
    const newScore = isCorrect ? quizState.score + 1 : quizState.score;
    const nextQuestionIndex = quizState.currentQuestionIndex + 1;
    const isLastQuestion = nextQuestionIndex >= quizState.questions.length;

    setQuizState(prevState => ({
      ...prevState,
      score: newScore,
      currentQuestionIndex: nextQuestionIndex,
      selectedAnswer: null,
      showFeedback: false,
      isQuizComplete: isLastQuestion,
    }));
  };

  // Handle quiz restart (restart current batch)
  const handleRestartQuiz = () => {
    setQuizState(prevState => ({
      ...prevState,
      currentQuestionIndex: 0,
      selectedAnswer: null,
      showFeedback: false,
      isQuizComplete: false,
      score: 0,
    }));
  };

  // Loading state
  if (isLoading) {
    return (
      <main className={styles.quizContainer} role="main">
        <div 
          className={styles.loadingMessage}
          role="status"
          aria-live="polite"
          aria-label="Loading quiz questions"
        >
          Loading quiz questions...
        </div>
      </main>
    );
  }

  // Error state
  if (error) {
    return (
      <main className={styles.quizContainer} role="main">
        <div 
          className={styles.errorMessage}
          role="alert"
          aria-live="assertive"
        >
          <h2>Error Loading Quiz</h2>
          <p>{error}</p>
          <button 
            className={styles.retryButton}
            onClick={handleRetry}
            type="button"
            aria-label="Retry loading quiz"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  // Loading state during batch transition
  if (isBatchLoading) {
    return (
      <main className={styles.quizContainer} role="main">
        <LoadingSpinner 
          message="Loading batch questions..." 
          size="large"
          className={styles.batchLoadingSpinner}
        />
      </main>
    );
  }

  // Batch selection state (when batches are available but none selected)
  if (!isBatchSelected && batchState.availableBatches.length > 0 && allQuestions.length > 50) {
    return (
      <BatchSelector
        batches={batchState.availableBatches}
        onBatchSelect={handleBatchSelection}
        totalQuestions={allQuestions.length}
        isLoading={isBatchLoading}
        error={error}
        onRetry={handleRetry}
      />
    );
  }

  // Quiz completion state
  if (quizState.isQuizComplete) {
    // Use BatchResults when in batch mode (more than 50 total questions and batch selected)
    if (allQuestions.length > 50 && batchState.selectedBatch) {
      return (
        <main className={styles.quizContainer} role="main">
          <BatchResults
            score={quizState.score}
            batchInfo={batchState.selectedBatch}
            onSelectNewBatch={handleReturnToBatchSelection}
            onRetryBatch={handleRestartQuiz}
          />
        </main>
      );
    }
    
    // Use QuizComplete for single-session mode (50 or fewer questions)
    return (
      <main className={styles.quizContainer} role="main">
        <QuizComplete
          score={quizState.score}
          totalQuestions={quizState.questions.length}
          onRestart={handleRestartQuiz}
        />
      </main>
    );
  }

  // Validate current question exists and is valid
  const currentQuestion = quizState.questions[quizState.currentQuestionIndex];
  
  // Handle case where current question is invalid
  if (!currentQuestion) {
    return (
      <main className={styles.quizContainer} role="main">
        <div 
          className={styles.errorMessage}
          role="alert"
          aria-live="assertive"
        >
          <h2>Quiz Error</h2>
          <p>The current question is not available. This might be due to corrupted quiz data.</p>
          <button 
            className={styles.retryButton}
            onClick={handleRetry}
            type="button"
            aria-label="Restart quiz"
          >
            Restart Quiz
          </button>
        </div>
      </main>
    );
  }

  // Validate question structure at runtime
  if (!currentQuestion.question || !currentQuestion.answers || !currentQuestion.result) {
    return (
      <main className={styles.quizContainer} role="main">
        <div 
          className={styles.errorMessage}
          role="alert"
          aria-live="assertive"
        >
          <h2>Invalid Question Data</h2>
          <p>The current question has missing or invalid data. Please restart the quiz.</p>
          <button 
            className={styles.retryButton}
            onClick={handleRetry}
            type="button"
            aria-label="Restart quiz"
          >
            Restart Quiz
          </button>
        </div>
      </main>
    );
  }

  // Main quiz interface
  const isCorrect = quizState.selectedAnswer === currentQuestion.result;
  const correctAnswerText = currentQuestion.answers[currentQuestion.result];

  return (
    <main className={styles.quizContainer} role="main">
      <h1 className="sr-only">Multi-Choice Quiz Application</h1>
      
      <ProgressIndicator
        currentQuestion={quizState.currentQuestionIndex + 1}
        totalQuestions={quizState.questions.length}
        batchInfo={batchState.selectedBatch}
      />

      <QuestionCard
        question={currentQuestion}
        onAnswerSelect={handleAnswerSelect}
        selectedAnswer={quizState.selectedAnswer}
        showFeedback={quizState.showFeedback}
      />

      {quizState.showFeedback && (
        <FeedbackDisplay
          isCorrect={isCorrect}
          correctAnswer={correctAnswerText}
          onNext={handleNextQuestion}
        />
      )}
    </main>
  );
}