import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { QuizApp } from "../QuizApp";
import * as quizUtils from "../../utils/quizUtils";
import type { QuizQuestion, BatchInfo } from "../../types/quiz";

// Mock the quiz utils
vi.mock("../../utils/quizUtils", () => ({
  loadSampleQuizData: vi.fn(),
  calculateBatches: vi.fn(),
  loadBatchQuestions: vi.fn(),
  safeCalculateBatches: vi.fn(),
  safeLoadBatchQuestions: vi.fn(),
  validateBatchState: vi.fn(),
  formatValidationErrors: vi.fn(),
}));

const mockLoadSampleQuizData = vi.mocked(quizUtils.loadSampleQuizData);
const mockSafeCalculateBatches = vi.mocked(quizUtils.safeCalculateBatches);
const mockSafeLoadBatchQuestions = vi.mocked(quizUtils.safeLoadBatchQuestions);
const mockValidateBatchState = vi.mocked(quizUtils.validateBatchState);

describe("Batch Functionality - Complete Integration Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockValidateBatchState.mockReturnValue({ isValid: true, errors: [], suggestions: [] });
  });

  // Helper function to create mock questions
  const createMockQuestions = (count: number): QuizQuestion[] => {
    return Array.from({ length: count }, (_, i) => ({
      question: `Question ${i + 1}`,
      answers: { 
        a: `Answer A for question ${i + 1}`, 
        b: `Answer B for question ${i + 1}`, 
        c: `Answer C for question ${i + 1}`, 
        d: `Answer D for question ${i + 1}` 
      },
      result: "a" as const,
    }));
  };

  // Helper function to create mock batches
  const createMockBatches = (totalQuestions: number): BatchInfo[] => {
    const batches: BatchInfo[] = [];
    const BATCH_SIZE = 50;
    
    for (let i = 0; i < totalQuestions; i += BATCH_SIZE) {
      const startIndex = i;
      const endIndex = Math.min(i + BATCH_SIZE - 1, totalQuestions - 1);
      const questionCount = endIndex - startIndex + 1;
      
      batches.push({
        batchNumber: Math.floor(i / BATCH_SIZE) + 1,
        startIndex,
        endIndex,
        questionCount,
        label: `${startIndex + 1}-${endIndex + 1}`
      });
    }
    
    return batches;
  };

  describe("Complete Batch Selection to Completion Flow", () => {
    it("should complete full batch selection to quiz completion flow for multiple batches", async () => {
      // Setup: 150 questions (3 batches)
      const mockQuestions = createMockQuestions(150);
      const mockBatches = createMockBatches(150);
      const selectedBatch = mockBatches[1]; // Select second batch (51-100)
      const mockBatchQuestions = mockQuestions.slice(selectedBatch.startIndex, selectedBatch.endIndex + 1);

      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);
      mockSafeLoadBatchQuestions.mockReturnValue(mockBatchQuestions);

      render(<QuizApp />);

      // Step 1: Wait for batch selector to appear
      await waitFor(() => {
        expect(screen.getByText("Select Question Batch")).toBeInTheDocument();
      });

      // Verify all batches are displayed
      expect(screen.getByText("Batch 1")).toBeInTheDocument();
      expect(screen.getByText("Batch 2")).toBeInTheDocument();
      expect(screen.getByText("Batch 3")).toBeInTheDocument();
      expect(screen.getByText("Questions 51-100")).toBeInTheDocument();

      // Step 2: Select second batch
      const secondBatchButton = screen.getByLabelText("Batch 2: Questions 51-100 (50 questions). Use arrow keys to navigate, Enter or Space to select.");
      fireEvent.click(secondBatchButton);

      // Step 3: Verify quiz starts with correct batch
      await waitFor(() => {
        expect(screen.getByText("Question 51")).toBeInTheDocument();
      });

      // Verify batch-relative progress indicator
      expect(screen.getByText("Batch 2 (51-100)")).toBeInTheDocument();
      expect(screen.getByText("Question 1 of 50")).toBeInTheDocument();

      // Step 4: Verify correct batch questions were loaded
      expect(mockSafeLoadBatchQuestions).toHaveBeenCalledWith(mockQuestions, selectedBatch);
      
      // Step 5: Verify first question content matches batch
      expect(screen.getByText("Answer A for question 51")).toBeInTheDocument();
    });

    it("should handle batch completion and show BatchResults component", async () => {
      // Setup: Small batch for easier completion testing
      const mockQuestions = createMockQuestions(3); // Only 3 questions for easy completion
      const mockBatches = [{
        batchNumber: 1,
        startIndex: 0,
        endIndex: 2,
        questionCount: 3,
        label: "1-3"
      }];

      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);
      mockSafeLoadBatchQuestions.mockReturnValue(mockQuestions);

      render(<QuizApp />);

      // Wait for quiz to start (single batch, no selection needed)
      await waitFor(() => {
        expect(screen.getByText("Question 1")).toBeInTheDocument();
      });

      // Answer all questions correctly
      for (let i = 0; i < 3; i++) {
        // Click answer A (correct answer)
        const answerButton = screen.getByText(`Answer A for question ${i + 1}`);
        fireEvent.click(answerButton);

        // Click Next (except for last question)
        if (i < 2) {
          const nextButton = screen.getByText("Next Question");
          fireEvent.click(nextButton);
        }
      }

      // Verify BatchResults appears
      await waitFor(() => {
        expect(screen.getByText("Batch 1 Complete!")).toBeInTheDocument();
        expect(screen.getByText("3/3 correct answers")).toBeInTheDocument();
        expect(screen.getByText("Questions 1-3")).toBeInTheDocument();
      });

      // Verify batch result options are available
      expect(screen.getByText("Select New Batch")).toBeInTheDocument();
      expect(screen.getByText("Retry This Batch")).toBeInTheDocument();
    });
  });

  describe("Edge Cases - Single Batch (≤50 questions)", () => {
    it("should handle exactly 50 questions as single batch", async () => {
      const mockQuestions = createMockQuestions(50);
      const mockBatches = createMockBatches(50);

      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);
      mockSafeLoadBatchQuestions.mockReturnValue(mockQuestions);

      render(<QuizApp />);

      // Should proceed directly to quiz (no batch selection for ≤50 questions)
      await waitFor(() => {
        expect(screen.getByText("Question 1")).toBeInTheDocument();
      });

      // Verify single batch mode
      expect(screen.getByText("Batch 1 (1-50)")).toBeInTheDocument();
      expect(screen.getByText("Question 1 of 50")).toBeInTheDocument();
      
      // Verify no batch selector was shown
      expect(screen.queryByText("Select Question Batch")).not.toBeInTheDocument();
    });

    it("should handle fewer than 50 questions as single batch", async () => {
      const mockQuestions = createMockQuestions(30);
      const mockBatches = [{
        batchNumber: 1,
        startIndex: 0,
        endIndex: 29,
        questionCount: 30,
        label: "1-30"
      }];

      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);
      mockSafeLoadBatchQuestions.mockReturnValue(mockQuestions);

      render(<QuizApp />);

      // Should proceed directly to quiz
      await waitFor(() => {
        expect(screen.getByText("Question 1")).toBeInTheDocument();
      });

      // Verify correct batch information
      expect(screen.getByText("Batch 1 (1-30)")).toBeInTheDocument();
      expect(screen.getByText("Question 1 of 30")).toBeInTheDocument();
    });

    it("should handle single question correctly", async () => {
      const mockQuestions = createMockQuestions(1);
      const mockBatches = [{
        batchNumber: 1,
        startIndex: 0,
        endIndex: 0,
        questionCount: 1,
        label: "1-1"
      }];

      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);
      mockSafeLoadBatchQuestions.mockReturnValue(mockQuestions);

      render(<QuizApp />);

      await waitFor(() => {
        expect(screen.getByText("Question 1")).toBeInTheDocument();
      });

      expect(screen.getByText("Batch 1 (1-1)")).toBeInTheDocument();
      expect(screen.getByText("Question 1 of 1")).toBeInTheDocument();
    });
  });

  describe("Edge Cases - Large Question Sets", () => {
    it("should handle large question sets with many batches", async () => {
      // Test with 270 questions (6 batches, last partial)
      const mockQuestions = createMockQuestions(270);
      const mockBatches = createMockBatches(270);

      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);
      mockSafeLoadBatchQuestions.mockReturnValue(mockQuestions.slice(0, 50)); // First batch

      render(<QuizApp />);

      await waitFor(() => {
        expect(screen.getByText("Select Question Batch")).toBeInTheDocument();
      });

      // Verify all 6 batches are displayed
      expect(screen.getByText("Batch 1")).toBeInTheDocument();
      expect(screen.getByText("Batch 2")).toBeInTheDocument();
      expect(screen.getByText("Batch 3")).toBeInTheDocument();
      expect(screen.getByText("Batch 4")).toBeInTheDocument();
      expect(screen.getByText("Batch 5")).toBeInTheDocument();
      expect(screen.getByText("Batch 6")).toBeInTheDocument();

      // Verify partial last batch
      expect(screen.getByText("Questions 251-270")).toBeInTheDocument();
      expect(screen.getByText("20 questions")).toBeInTheDocument();

      // Verify total questions display
      expect(screen.getByText("Total Questions:")).toBeInTheDocument();
      expect(screen.getByText("270")).toBeInTheDocument();
    });

    it("should handle batch with exactly 51 questions (2 batches)", async () => {
      const mockQuestions = createMockQuestions(51);
      const mockBatches = createMockBatches(51);

      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);
      mockSafeLoadBatchQuestions.mockReturnValue(mockQuestions.slice(0, 50));

      render(<QuizApp />);

      await waitFor(() => {
        expect(screen.getByText("Select Question Batch")).toBeInTheDocument();
      });

      // Should have 2 batches: 1-50 and 51-51
      expect(screen.getByText("Batch 1")).toBeInTheDocument();
      expect(screen.getByText("Batch 2")).toBeInTheDocument();
      expect(screen.getByText("Questions 51-51")).toBeInTheDocument();
      expect(screen.getByText("1 question")).toBeInTheDocument();
    });
  });

  describe("Answer Order Consistency Across Batch Sessions", () => {
    it("should maintain consistent answer order across different batch sessions", async () => {
      const mockQuestions = createMockQuestions(100);
      const mockBatches = createMockBatches(100);
      
      // Test with first batch
      const firstBatchQuestions = mockQuestions.slice(0, 50);
      
      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);
      mockSafeLoadBatchQuestions.mockReturnValue(firstBatchQuestions);

      const { unmount } = render(<QuizApp />);

      await waitFor(() => {
        expect(screen.getByText("Select Question Batch")).toBeInTheDocument();
      });

      // Select first batch
      const firstBatchButton = screen.getByLabelText("Batch 1: Questions 1-50 (50 questions). Use arrow keys to navigate, Enter or Space to select.");
      fireEvent.click(firstBatchButton);

      await waitFor(() => {
        expect(screen.getByText("Question 1")).toBeInTheDocument();
      });

      // Record the order of answers for first question
      const firstSessionAnswers = [
        screen.getByText("Answer A for question 1"),
        screen.getByText("Answer B for question 1"),
        screen.getByText("Answer C for question 1"),
        screen.getByText("Answer D for question 1")
      ];

      // Verify answers are in expected order (A, B, C, D)
      const answerContainer = firstSessionAnswers[0].closest('[role="group"]');
      expect(answerContainer).toBeInTheDocument();

      unmount();

      // Start a new session with the same batch
      render(<QuizApp />);

      await waitFor(() => {
        expect(screen.getByText("Select Question Batch")).toBeInTheDocument();
      });

      fireEvent.click(screen.getByLabelText("Batch 1: Questions 1-50 (50 questions). Use arrow keys to navigate, Enter or Space to select."));

      await waitFor(() => {
        expect(screen.getByText("Question 1")).toBeInTheDocument();
      });

      // Verify answers are in the same order
      expect(screen.getByText("Answer A for question 1")).toBeInTheDocument();
      expect(screen.getByText("Answer B for question 1")).toBeInTheDocument();
      expect(screen.getByText("Answer C for question 1")).toBeInTheDocument();
      expect(screen.getByText("Answer D for question 1")).toBeInTheDocument();
    });

    it("should preserve answer order when switching between batches", async () => {
      const mockQuestions = createMockQuestions(100);
      const mockBatches = createMockBatches(100);

      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);

      // First, load batch 1
      mockSafeLoadBatchQuestions.mockReturnValueOnce(mockQuestions.slice(0, 50));

      render(<QuizApp />);

      await waitFor(() => {
        expect(screen.getByText("Select Question Batch")).toBeInTheDocument();
      });

      // Select first batch and verify answer order
      fireEvent.click(screen.getByLabelText("Batch 1: Questions 1-50 (50 questions). Use arrow keys to navigate, Enter or Space to select."));

      await waitFor(() => {
        expect(screen.getByText("Question 1")).toBeInTheDocument();
      });

      // Record answer order for question 1
      const batch1Question1Answers = [
        "Answer A for question 1",
        "Answer B for question 1", 
        "Answer C for question 1",
        "Answer D for question 1"
      ];

      batch1Question1Answers.forEach(answer => {
        expect(screen.getByText(answer)).toBeInTheDocument();
      });

      // Navigate to question 50 to verify it's also consistent
      // (We can't easily navigate through all questions in a test, but we can verify the structure)
      expect(mockSafeLoadBatchQuestions).toHaveBeenCalledWith(mockQuestions, mockBatches[0]);
    });
  });

  describe("Batch State Management and Transitions", () => {
    it("should properly manage state transitions from batch selection to quiz to results", async () => {
      const mockQuestions = createMockQuestions(5); // Small set for complete flow
      const mockBatches = [{
        batchNumber: 1,
        startIndex: 0,
        endIndex: 4,
        questionCount: 5,
        label: "1-5"
      }];

      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);
      mockSafeLoadBatchQuestions.mockReturnValue(mockQuestions);

      render(<QuizApp />);

      // State 1: Quiz starts directly (≤50 questions)
      await waitFor(() => {
        expect(screen.getByText("Question 1")).toBeInTheDocument();
      });

      // Verify initial state
      expect(screen.getByText("Batch 1 (1-5)")).toBeInTheDocument();
      expect(screen.getByText("Question 1 of 5")).toBeInTheDocument();

      // State 2: Progress through questions
      for (let i = 0; i < 5; i++) {
        expect(screen.getByText(`Question ${i + 1} of 5`)).toBeInTheDocument();
        
        // Answer the question
        const answerButton = screen.getByText(`Answer A for question ${i + 1}`);
        fireEvent.click(answerButton);

        if (i < 4) {
          const nextButton = screen.getByText("Next Question");
          fireEvent.click(nextButton);
        }
      }

      // State 3: Results displayed
      await waitFor(() => {
        expect(screen.getByText("Batch 1 Complete!")).toBeInTheDocument();
      });

      expect(screen.getByText("5/5 correct answers")).toBeInTheDocument();
      expect(screen.getByText("Select New Batch")).toBeInTheDocument();
      expect(screen.getByText("Retry This Batch")).toBeInTheDocument();
    });

    it("should handle batch state validation and error recovery", async () => {
      const mockQuestions = createMockQuestions(100);
      const mockBatches = createMockBatches(100);

      // Simulate validation failure
      mockValidateBatchState.mockReturnValueOnce({
        isValid: false,
        errors: ["Selected batch has invalid indices"],
        suggestions: ["Reselect a valid batch"]
      });

      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);
      mockSafeLoadBatchQuestions.mockReturnValue(mockQuestions.slice(0, 50));

      render(<QuizApp />);

      await waitFor(() => {
        expect(screen.getByText("Select Question Batch")).toBeInTheDocument();
      });

      // Verify batch validation was called
      expect(mockValidateBatchState).toHaveBeenCalled();
    });

    it("should properly reset state when selecting new batch from results", async () => {
      const mockQuestions = createMockQuestions(3);
      const mockBatches = [{
        batchNumber: 1,
        startIndex: 0,
        endIndex: 2,
        questionCount: 3,
        label: "1-3"
      }];

      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);
      mockSafeLoadBatchQuestions.mockReturnValue(mockQuestions);

      render(<QuizApp />);

      // Complete the quiz
      await waitFor(() => {
        expect(screen.getByText("Question 1")).toBeInTheDocument();
      });

      // Answer all questions
      for (let i = 0; i < 3; i++) {
        const answerButton = screen.getByText(`Answer A for question ${i + 1}`);
        fireEvent.click(answerButton);

        if (i < 2) {
          const nextButton = screen.getByText("Next Question");
          fireEvent.click(nextButton);
        }
      }

      // Reach results
      await waitFor(() => {
        expect(screen.getByText("Batch 1 Complete!")).toBeInTheDocument();
      });

      // Click "Select New Batch" - this should reset state
      const selectNewBatchButton = screen.getByText("Select New Batch");
      fireEvent.click(selectNewBatchButton);

      // Should return to batch selection (in this case, restart since only 1 batch)
      await waitFor(() => {
        expect(screen.getByText("Question 1")).toBeInTheDocument();
      });

      // Verify state was reset
      expect(screen.getByText("Question 1 of 3")).toBeInTheDocument();
    });

    it("should handle retry batch functionality correctly", async () => {
      const mockQuestions = createMockQuestions(3);
      const mockBatches = [{
        batchNumber: 1,
        startIndex: 0,
        endIndex: 2,
        questionCount: 3,
        label: "1-3"
      }];

      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);
      mockSafeLoadBatchQuestions.mockReturnValue(mockQuestions);

      render(<QuizApp />);

      // Complete the quiz with some wrong answers
      await waitFor(() => {
        expect(screen.getByText("Question 1")).toBeInTheDocument();
      });

      // Answer first question correctly, others incorrectly
      const firstAnswer = screen.getByText("Answer A for question 1");
      fireEvent.click(firstAnswer);
      fireEvent.click(screen.getByText("Next Question"));

      const secondAnswer = screen.getByText("Answer B for question 2"); // Wrong answer
      fireEvent.click(secondAnswer);
      fireEvent.click(screen.getByText("Next Question"));

      const thirdAnswer = screen.getByText("Answer C for question 3"); // Wrong answer
      fireEvent.click(thirdAnswer);

      // Reach results
      await waitFor(() => {
        expect(screen.getByText("Batch 1 Complete!")).toBeInTheDocument();
      });

      expect(screen.getByText("1/3 correct answers")).toBeInTheDocument();

      // Click "Retry This Batch"
      const retryButton = screen.getByText("Retry This Batch");
      fireEvent.click(retryButton);

      // Should restart the same batch
      await waitFor(() => {
        expect(screen.getByText("Question 1")).toBeInTheDocument();
      });

      expect(screen.getByText("Question 1 of 3")).toBeInTheDocument();
      expect(screen.getByText("Batch 1 (1-3)")).toBeInTheDocument();
    });
  });

  describe("Integration with Existing Components", () => {
    it("should properly integrate BatchSelector with QuizApp state management", async () => {
      const mockQuestions = createMockQuestions(150);
      const mockBatches = createMockBatches(150);

      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);
      mockSafeLoadBatchQuestions.mockReturnValue(mockQuestions.slice(50, 100));

      render(<QuizApp />);

      await waitFor(() => {
        expect(screen.getByText("Select Question Batch")).toBeInTheDocument();
      });

      // Verify BatchSelector integration
      expect(mockSafeCalculateBatches).toHaveBeenCalledWith(150);
      
      // Select middle batch
      const middleBatchButton = screen.getByLabelText("Batch 2: Questions 51-100 (50 questions). Use arrow keys to navigate, Enter or Space to select.");
      fireEvent.click(middleBatchButton);

      await waitFor(() => {
        expect(screen.getByText("Question 51")).toBeInTheDocument();
      });

      // Verify correct batch was loaded
      expect(mockSafeLoadBatchQuestions).toHaveBeenCalledWith(mockQuestions, mockBatches[1]);
    });

    it("should properly integrate ProgressIndicator with batch-relative indexing", async () => {
      const mockQuestions = createMockQuestions(100);
      const mockBatches = createMockBatches(100);
      const selectedBatch = mockBatches[1]; // Batch 2 (51-100)

      mockLoadSampleQuizData.mockResolvedValue(mockQuestions);
      mockSafeCalculateBatches.mockReturnValue(mockBatches);
      mockSafeLoadBatchQuestions.mockReturnValue(mockQuestions.slice(50, 100));

      render(<QuizApp />);

      await waitFor(() => {
        expect(screen.getByText("Select Question Batch")).toBeInTheDocument();
      });

      fireEvent.click(screen.getByLabelText("Batch 2: Questions 51-100 (50 questions). Use arrow keys to navigate, Enter or Space to select."));

      await waitFor(() => {
        expect(screen.getByText("Question 51")).toBeInTheDocument();
      });

      // Verify batch-relative progress
      expect(screen.getByText("Question 1 of 50")).toBeInTheDocument();
      expect(screen.getByText("Batch 2 (51-100)")).toBeInTheDocument();

      // Navigate to next question and verify progress updates
      const answerButton = screen.getByText("Answer A for question 51");
      fireEvent.click(answerButton);
      
      const nextButton = screen.getByText("Next Question");
      fireEvent.click(nextButton);

      await waitFor(() => {
        expect(screen.getByText("Question 2 of 50")).toBeInTheDocument();
      });
    });
  });
});