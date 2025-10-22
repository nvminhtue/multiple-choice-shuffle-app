import { describe, it, expect, vi, beforeEach } from 'vitest';
import { validateBatchState, safeCalculateBatches, safeLoadBatchQuestions } from '../quizUtils';
import type { QuizQuestion, BatchInfo, BatchState } from '../../types/quiz';

describe('Batch State Management and Transitions', () => {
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
      result: 'a' as const
    }));
  };

  // Helper function to create valid batch info
  const createValidBatch = (batchNumber: number, startIndex: number, endIndex: number): BatchInfo => ({
    batchNumber,
    startIndex,
    endIndex,
    questionCount: endIndex - startIndex + 1,
    label: `${startIndex + 1}-${endIndex + 1}`
  });

  // Helper function to create valid batch state
  const createValidBatchState = (
    batches: BatchInfo[],
    selectedBatch: BatchInfo | null = null,
    batchQuestions: QuizQuestion[] = []
  ): BatchState => ({
    availableBatches: batches,
    selectedBatch,
    batchQuestions
  });

  describe('Batch State Validation', () => {
    it('should validate correct batch state', () => {
      const questions = createMockQuestions(100);
      const batches = [
        createValidBatch(1, 0, 49),
        createValidBatch(2, 50, 99)
      ];
      const selectedBatch = batches[0];
      const batchQuestions = questions.slice(0, 50);
      
      const batchState = createValidBatchState(batches, selectedBatch, batchQuestions);
      
      const validation = validateBatchState(batchState, questions);
      
      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
      expect(validation.suggestions).toHaveLength(0);
    });

    it('should detect missing batch state', () => {
      const questions = createMockQuestions(50);
      
      const validation1 = validateBatchState(null as any, questions);
      expect(validation1.isValid).toBe(false);
      expect(validation1.errors).toContain('Batch state is missing or invalid');
      expect(validation1.suggestions).toContain('Restart the quiz to reinitialize batch state');

      const validation2 = validateBatchState(undefined as any, questions);
      expect(validation2.isValid).toBe(false);
      expect(validation2.errors).toContain('Batch state is missing or invalid');

      const validation3 = validateBatchState('invalid' as any, questions);
      expect(validation3.isValid).toBe(false);
      expect(validation3.errors).toContain('Batch state is missing or invalid');
    });

    it('should detect invalid available batches', () => {
      const questions = createMockQuestions(100);
      
      // Missing availableBatches
      const batchState1 = { selectedBatch: null, batchQuestions: [] } as any;
      const validation1 = validateBatchState(batchState1, questions);
      expect(validation1.isValid).toBe(false);
      expect(validation1.errors).toContain('Available batches list is missing or invalid');
      expect(validation1.suggestions).toContain('Recalculate batches from question data');

      // Non-array availableBatches
      const batchState2 = { availableBatches: 'not an array', selectedBatch: null, batchQuestions: [] } as any;
      const validation2 = validateBatchState(batchState2, questions);
      expect(validation2.isValid).toBe(false);
      expect(validation2.errors).toContain('Available batches list is missing or invalid');

      // Empty batches when questions exist
      const batchState3 = createValidBatchState([], null, []);
      const validation3 = validateBatchState(batchState3, questions);
      expect(validation3.isValid).toBe(false);
      expect(validation3.errors).toContain('No batches available despite having questions');
      expect(validation3.suggestions).toContain('Recalculate batches or switch to single quiz mode');
    });

    it('should detect invalid selected batch', () => {
      const questions = createMockQuestions(100);
      const batches = [createValidBatch(1, 0, 49)];

      // Invalid startIndex
      const invalidBatch1 = { ...batches[0], startIndex: -1 };
      const batchState1 = createValidBatchState(batches, invalidBatch1, []);
      const validation1 = validateBatchState(batchState1, questions);
      expect(validation1.isValid).toBe(false);
      expect(validation1.errors).toContain('Selected batch has invalid start index');
      expect(validation1.suggestions).toContain('Reselect a valid batch');

      // Invalid endIndex (less than startIndex)
      const invalidBatch2 = { ...batches[0], endIndex: -1 };
      const batchState2 = createValidBatchState(batches, invalidBatch2, []);
      const validation2 = validateBatchState(batchState2, questions);
      expect(validation2.isValid).toBe(false);
      expect(validation2.errors).toContain('Selected batch has invalid end index');

      // Indices beyond available questions
      const invalidBatch3 = { ...batches[0], startIndex: 100, endIndex: 149 };
      const batchState3 = createValidBatchState(batches, invalidBatch3, []);
      const validation3 = validateBatchState(batchState3, questions);
      expect(validation3.isValid).toBe(false);
      expect(validation3.errors).toContain('Selected batch indices exceed available questions');
      expect(validation3.suggestions).toContain('Recalculate batches or select a different batch');
    });

    it('should detect invalid batch questions', () => {
      const questions = createMockQuestions(100);
      const batches = [createValidBatch(1, 0, 49)];
      const selectedBatch = batches[0];

      // No questions loaded for selected batch
      const batchState1 = createValidBatchState(batches, selectedBatch, []);
      const validation1 = validateBatchState(batchState1, questions);
      expect(validation1.isValid).toBe(false);
      expect(validation1.errors).toContain('Selected batch has no questions loaded');
      expect(validation1.suggestions).toContain('Reload questions for the selected batch');

      // Wrong number of questions loaded
      const wrongQuestions = questions.slice(0, 25); // Only 25 instead of 50
      const batchState2 = createValidBatchState(batches, selectedBatch, wrongQuestions);
      const validation2 = validateBatchState(batchState2, questions);
      expect(validation2.isValid).toBe(false);
      expect(validation2.errors).toContain('Loaded batch questions count does not match expected count');
      expect(validation2.suggestions).toContain('Reload questions for the selected batch');
    });

    it('should handle edge cases in validation', () => {
      const questions = createMockQuestions(1);
      const batches = [createValidBatch(1, 0, 0)];
      const selectedBatch = batches[0];
      const batchQuestions = questions.slice(0, 1);

      const batchState = createValidBatchState(batches, selectedBatch, batchQuestions);
      const validation = validateBatchState(batchState, questions);

      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });
  });

  describe('Safe Batch Operations', () => {
    it('should safely calculate batches with fallback', () => {
      // Valid input
      const validResult = safeCalculateBatches(100);
      expect(validResult).toHaveLength(2);
      expect(validResult[0].questionCount).toBe(50);
      expect(validResult[1].questionCount).toBe(50);

      // Invalid inputs should not throw
      const negativeResult = safeCalculateBatches(-1);
      expect(Array.isArray(negativeResult)).toBe(true);

      const nanResult = safeCalculateBatches(NaN);
      expect(Array.isArray(nanResult)).toBe(true);

      const infinityResult = safeCalculateBatches(Infinity);
      expect(Array.isArray(infinityResult)).toBe(true);

      // Zero should return empty array
      const zeroResult = safeCalculateBatches(0);
      expect(zeroResult).toEqual([]);
    });

    it('should safely load batch questions with fallback', () => {
      const questions = createMockQuestions(100);
      const validBatch = createValidBatch(1, 0, 49);

      // Valid operation
      const validResult = safeLoadBatchQuestions(questions, validBatch);
      expect(validResult).toHaveLength(50);
      expect(validResult[0].question).toBe('Question 1');

      // Invalid batch should attempt fallback and succeed
      const invalidBatch = { ...validBatch, startIndex: -1 };
      const fallbackResult = safeLoadBatchQuestions(questions, invalidBatch);
      expect(Array.isArray(fallbackResult)).toBe(true);

      // Empty questions array
      expect(() => safeLoadBatchQuestions([], validBatch)).toThrow();

      // Null/undefined inputs
      expect(() => safeLoadBatchQuestions(null as any, validBatch)).toThrow();
      expect(() => safeLoadBatchQuestions(questions, null as any)).toThrow();
    });

    it('should handle fallback scenarios in safe operations', () => {
      const questions = createMockQuestions(50);
      
      // Test fallback for batch calculation
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      // This should trigger fallback behavior
      const fallbackResult = safeCalculateBatches(50.5); // Non-integer
      expect(Array.isArray(fallbackResult)).toBe(true);
      
      consoleSpy.mockRestore();
    });
  });

  describe('State Transition Scenarios', () => {
    it('should handle initial state setup', () => {
      const questions = createMockQuestions(150);
      
      // Initial state: no batches calculated yet
      const initialState: BatchState = {
        availableBatches: [],
        selectedBatch: null,
        batchQuestions: []
      };

      const validation1 = validateBatchState(initialState, questions);
      expect(validation1.isValid).toBe(false);
      expect(validation1.errors).toContain('No batches available despite having questions');

      // After calculating batches
      const batches = safeCalculateBatches(150);
      const stateWithBatches: BatchState = {
        availableBatches: batches,
        selectedBatch: null,
        batchQuestions: []
      };

      const validation2 = validateBatchState(stateWithBatches, questions);
      expect(validation2.isValid).toBe(true);
    });

    it('should handle batch selection transition', () => {
      const questions = createMockQuestions(100);
      const batches = safeCalculateBatches(100);
      
      // State after batch selection but before loading questions
      const selectedBatch = batches[0];
      const stateAfterSelection: BatchState = {
        availableBatches: batches,
        selectedBatch,
        batchQuestions: []
      };

      const validation1 = validateBatchState(stateAfterSelection, questions);
      expect(validation1.isValid).toBe(false);
      expect(validation1.errors).toContain('Selected batch has no questions loaded');

      // State after loading questions
      const batchQuestions = safeLoadBatchQuestions(questions, selectedBatch);
      const stateAfterLoading: BatchState = {
        availableBatches: batches,
        selectedBatch,
        batchQuestions
      };

      const validation2 = validateBatchState(stateAfterLoading, questions);
      expect(validation2.isValid).toBe(true);
    });

    it('should handle quiz completion and reset transitions', () => {
      const questions = createMockQuestions(100);
      const batches = safeCalculateBatches(100);
      const selectedBatch = batches[0];
      const batchQuestions = safeLoadBatchQuestions(questions, selectedBatch);

      // State during quiz
      const duringQuizState: BatchState = {
        availableBatches: batches,
        selectedBatch,
        batchQuestions
      };

      const validation1 = validateBatchState(duringQuizState, questions);
      expect(validation1.isValid).toBe(true);

      // State after quiz completion (before reset)
      // This state should still be valid
      const afterCompletionState: BatchState = {
        availableBatches: batches,
        selectedBatch,
        batchQuestions
      };

      const validation2 = validateBatchState(afterCompletionState, questions);
      expect(validation2.isValid).toBe(true);

      // State after reset for new batch selection
      const resetState: BatchState = {
        availableBatches: batches,
        selectedBatch: null,
        batchQuestions: []
      };

      const validation3 = validateBatchState(resetState, questions);
      expect(validation3.isValid).toBe(true);
    });

    it('should handle batch switching transitions', () => {
      const questions = createMockQuestions(150);
      const batches = safeCalculateBatches(150);

      // Start with first batch
      const firstBatch = batches[0];
      const firstBatchQuestions = safeLoadBatchQuestions(questions, firstBatch);
      
      const stateWithFirstBatch: BatchState = {
        availableBatches: batches,
        selectedBatch: firstBatch,
        batchQuestions: firstBatchQuestions
      };

      const validation1 = validateBatchState(stateWithFirstBatch, questions);
      expect(validation1.isValid).toBe(true);

      // Switch to second batch
      const secondBatch = batches[1];
      const secondBatchQuestions = safeLoadBatchQuestions(questions, secondBatch);
      
      const stateWithSecondBatch: BatchState = {
        availableBatches: batches,
        selectedBatch: secondBatch,
        batchQuestions: secondBatchQuestions
      };

      const validation2 = validateBatchState(stateWithSecondBatch, questions);
      expect(validation2.isValid).toBe(true);

      // Verify different batches have different content
      expect(firstBatchQuestions[0].question).toBe('Question 1');
      expect(secondBatchQuestions[0].question).toBe('Question 51');
    });
  });

  describe('Error Recovery Scenarios', () => {
    it('should provide appropriate recovery suggestions for common errors', () => {
      const questions = createMockQuestions(100);

      // Scenario 1: Corrupted batch state
      const corruptedState = {
        availableBatches: 'corrupted',
        selectedBatch: { invalid: 'data' },
        batchQuestions: 'not an array'
      } as any;

      const validation1 = validateBatchState(corruptedState, questions);
      expect(validation1.isValid).toBe(false);
      expect(validation1.suggestions).toContain('Recalculate batches from question data');

      // Scenario 2: Batch indices out of sync with questions
      const batches = [createValidBatch(1, 0, 149)]; // Trying to access 150 questions
      const outOfSyncBatch = batches[0];
      const outOfSyncState: BatchState = {
        availableBatches: batches,
        selectedBatch: outOfSyncBatch,
        batchQuestions: []
      };

      const validation2 = validateBatchState(outOfSyncState, questions);
      expect(validation2.isValid).toBe(false);
      expect(validation2.suggestions).toContain('Recalculate batches or select a different batch');

      // Scenario 3: Missing questions for selected batch
      const validBatches = safeCalculateBatches(100);
      const missingQuestionsState: BatchState = {
        availableBatches: validBatches,
        selectedBatch: validBatches[0],
        batchQuestions: []
      };

      const validation3 = validateBatchState(missingQuestionsState, questions);
      expect(validation3.isValid).toBe(false);
      expect(validation3.suggestions).toContain('Reload questions for the selected batch');
    });

    it('should handle recovery from invalid question data', () => {
      // Empty questions array
      const emptyQuestions: QuizQuestion[] = [];
      const batches = safeCalculateBatches(0);
      const emptyState: BatchState = {
        availableBatches: batches,
        selectedBatch: null,
        batchQuestions: []
      };

      const validation1 = validateBatchState(emptyState, emptyQuestions);
      expect(validation1.isValid).toBe(true); // Empty state is valid for empty questions

      // Mismatched question count
      const questions = createMockQuestions(50);
      const batchesFor100 = safeCalculateBatches(100); // Calculated for 100 but only 50 available
      const mismatchedState: BatchState = {
        availableBatches: batchesFor100,
        selectedBatch: null,
        batchQuestions: []
      };

      const validation2 = validateBatchState(mismatchedState, questions);
      expect(validation2.isValid).toBe(true); // No selected batch, so no immediate error
    });
  });

  describe('Concurrent State Management', () => {
    it('should handle multiple simultaneous state validations', () => {
      const questions = createMockQuestions(200);
      const batches = safeCalculateBatches(200);

      // Create multiple different states
      const states = batches.map(batch => ({
        availableBatches: batches,
        selectedBatch: batch,
        batchQuestions: safeLoadBatchQuestions(questions, batch)
      }));

      // Validate all states concurrently
      const validations = states.map(state => validateBatchState(state, questions));

      // All should be valid
      validations.forEach(validation => {
        expect(validation.isValid).toBe(true);
      });

      // Verify each state is independent
      for (let i = 0; i < states.length; i++) {
        expect(states[i].selectedBatch?.batchNumber).toBe(i + 1);
        expect(states[i].batchQuestions[0].question).toBe(`Question ${i * 50 + 1}`);
      }
    });

    it('should maintain state consistency under rapid transitions', () => {
      const questions = createMockQuestions(100);
      const batches = safeCalculateBatches(100);

      // Simulate rapid batch switching
      const transitions = [
        { batch: batches[0], expectedFirstQuestion: 'Question 1' },
        { batch: batches[1], expectedFirstQuestion: 'Question 51' },
        { batch: batches[0], expectedFirstQuestion: 'Question 1' },
        { batch: batches[1], expectedFirstQuestion: 'Question 51' },
      ];

      transitions.forEach(({ batch, expectedFirstQuestion }) => {
        const batchQuestions = safeLoadBatchQuestions(questions, batch);
        const state: BatchState = {
          availableBatches: batches,
          selectedBatch: batch,
          batchQuestions
        };

        const validation = validateBatchState(state, questions);
        expect(validation.isValid).toBe(true);
        expect(batchQuestions[0].question).toBe(expectedFirstQuestion);
      });
    });
  });

  describe('Memory and Performance Considerations', () => {
    it('should validate large batch states efficiently', () => {
      const questions = createMockQuestions(1000);
      const batches = safeCalculateBatches(1000);
      const selectedBatch = batches[10]; // Middle batch
      const batchQuestions = safeLoadBatchQuestions(questions, selectedBatch);

      const largeState: BatchState = {
        availableBatches: batches,
        selectedBatch,
        batchQuestions
      };

      const startTime = performance.now();
      const validation = validateBatchState(largeState, questions);
      const endTime = performance.now();

      expect(validation.isValid).toBe(true);
      expect(endTime - startTime).toBeLessThan(10); // Should complete quickly
    });

    it('should handle state validation with minimal memory overhead', () => {
      const questions = createMockQuestions(500);
      const batches = safeCalculateBatches(500);

      // Validate multiple states without accumulating memory
      for (let i = 0; i < batches.length; i++) {
        const batchQuestions = safeLoadBatchQuestions(questions, batches[i]);
        const state: BatchState = {
          availableBatches: batches,
          selectedBatch: batches[i],
          batchQuestions
        };

        const validation = validateBatchState(state, questions);
        expect(validation.isValid).toBe(true);
        
        // Clear references to help GC
        state.batchQuestions = [];
      }
    });
  });
});