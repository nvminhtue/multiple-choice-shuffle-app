"use client";

import { useState, useEffect } from "react";
import type { QuizQuestion, QuizState } from "../types";
import { loadSampleQuizData } from "../utils/quizUtils";
import { QuestionCard } from "./QuestionCard";
import { FeedbackDisplay } from "./FeedbackDisplay";
import { ProgressIndicator } from "./ProgressIndicator";
import { QuizComplete } from "./QuizComplete";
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

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize quiz data on component mount
  useEffect(() => {
    const initializeQuiz = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // Add a small delay to show loading state (for UX)
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const questions = await loadSampleQuizData();
        
        // Additional validation after loading
        if (!questions || questions.length === 0) {
          throw new Error("No quiz questions available. Please check the quiz data file.");
        }

        setQuizState(prevState => ({
          ...prevState,
          questions,
          currentQuestionIndex: 0,
          selectedAnswer: null,
          showFeedback: false,
          isQuizComplete: false,
          score: 0,
        }));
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
        }
        
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    initializeQuiz();
  }, []);

  // Retry loading quiz data
  const handleRetry = async () => {
    setError(null);
    setIsLoading(true);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 100));
      const questions = await loadSampleQuizData();
      
      if (!questions || questions.length === 0) {
        throw new Error("No quiz questions available. Please check the quiz data file.");
      }

      setQuizState(prevState => ({
        ...prevState,
        questions,
        currentQuestionIndex: 0,
        selectedAnswer: null,
        showFeedback: false,
        isQuizComplete: false,
        score: 0,
      }));
    } catch (err) {
      console.error("Quiz retry error:", err);
      
      let errorMessage = "Failed to load quiz data";
      if (err instanceof Error) {
        errorMessage = err.message;
      }
      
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

  // Handle quiz restart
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

  // Quiz completion state
  if (quizState.isQuizComplete) {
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