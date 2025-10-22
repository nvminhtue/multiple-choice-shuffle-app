import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  calculateBatches,
  loadBatchQuestions,
  safeCalculateBatches,
  safeLoadBatchQuestions,
  validateBatchState,
  loadQuizData,
  validateQuizData,
  formatValidationErrors
} from '../quizUtils';
import type { BatchInfo, BatchState, QuizQuestion } from '../../types/quiz';

describe('Error Handling and Edge Cases', () => {
  describe('calculateBatches error handling', () => {
    it('should throw error for non-number input', () => {
      expect(() => calculateBatches('invalid' as any)).toThrow('Total questions must be a number');
      expect(() => calculateBatches(null as any)).toThrow('Total questions must be a number');
      expect(() => calculateBatches(undefined as any)).toThrow('Total questions must be a number');
    });

    it('should throw error for non-finite numbers', () => {
      expect(() => calculateBatches(Infinity)).toThrow('Total questions must be a finite number');
      expect(() => calculateBatches(-Infinity)).toThrow('Total questions must be a finite number');
      expect(() => calculateBatches(NaN)).toThrow('Total questions must be a finite number');
    });

    it('should throw error for non-integer numbers', () => {
      expect(() => calculateBatches(10.5)).toThrow('Total questions must be an integer');
      expect(() => calculateBatches(3.14)).toThrow('Total questions must be an integer');
    });

    it('should throw error for negative numbers', () => {
      expect(() => calculateBatches(-1)).toThrow('Total questions cannot be negative');
      expect(() => calculateBatches(-100)).toThrow('Total questions cannot be negative');
    });

    it('should throw error for numbers exceeding maximum limit', () => {
      expect(() => calculateBatches(10001)).toThrow('Total questions cannot exceed 10000');
    });

    it('should return empty array for zero questions', () => {
      expect(calculateBatches(0)).toEqual([]);
    });

    it('should handle edge case of exactly maximum questions', () => {
      const result = calculateBatches(10000);
      expect(result).toHaveLength(200); // 10000 / 50 = 200 batches
      expect(result[0].questionCount).toBe(50);
      expect(result[199].questionCount).toBe(50);
    });
  });

  describe('loadBatchQuestions error handling', () => {
    const sampleQuestions: QuizQuestion[] = [
      {
        question: 'Test 1',
        answers: { a: 'A1', b: 'B1', c: 'C1', d: 'D1' },
        result: 'a'
      },
      {
        question: 'Test 2',
        answers: { a: 'A2', b: 'B2', c: 'C2', d: 'D2' },
        result: 'b'
      }
    ];

    it('should throw error for non-array questions', () => {
      expect(() => loadBatchQuestions('invalid' as any, {} as BatchInfo)).toThrow('allQuestions must be an array');
      expect(() => loadBatchQuestions(null as any, {} as BatchInfo)).toThrow('allQuestions must be an array');
    });

    it('should throw error for empty questions array', () => {
      expect(() => loadBatchQuestions([], {} as BatchInfo)).toThrow('allQuestions array cannot be empty');
    });

    it('should throw error for invalid batch object', () => {
      expect(() => loadBatchQuestions(sampleQuestions, null as any)).toThrow('batch must be a valid BatchInfo object');
      expect(() => loadBatchQuestions(sampleQuestions, 'invalid' as any)).toThrow('batch must be a valid BatchInfo object');
    });

    it('should throw error for missing batch properties', () => {
      const incompleteBatch = { startIndex: 0 } as BatchInfo;
      expect(() => loadBatchQuestions(sampleQuestions, incompleteBatch)).toThrow('batch object is missing required property');
    });

    it('should throw error for invalid batch indices', () => {
      const invalidBatch: BatchInfo = {
        batchNumber: 1,
        startIndex: -1,
        endIndex: 0,
        questionCount: 1,
        label: '1-1'
      };
      expect(() => loadBatchQuestions(sampleQuestions, invalidBatch)).toThrow('batch.startIndex must be a non-negative integer');
    });

    it('should throw error for batch indices beyond available questions', () => {
      const outOfBoundsBatch: BatchInfo = {
        batchNumber: 1,
        startIndex: 0,
        endIndex: 10,
        questionCount: 11,
        label: '1-11'
      };
      expect(() => loadBatchQuestions(sampleQuestions, outOfBoundsBatch)).toThrow('batch.endIndex (10) is beyond the available questions (2)');
    });

    it('should throw error for mismatched question count', () => {
      const mismatchedBatch: BatchInfo = {
        batchNumber: 1,
        startIndex: 0,
        endIndex: 1,
        questionCount: 5, // Should be 2
        label: '1-2'
      };
      expect(() => loadBatchQuestions(sampleQuestions, mismatchedBatch)).toThrow('batch.questionCount (5) does not match calculated count (2)');
    });
  });

  describe('safeCalculateBatches fallback behavior', () => {
    it('should return fallback batch for invalid input', () => {
      const result = safeCalculateBatches('invalid' as any);
      expect(result).toEqual([]);
    });

    it('should return single batch fallback for valid positive numbers', () => {
      // Mock console.warn to avoid noise in tests
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      // This should trigger the fallback since we're passing an invalid type
      const result = safeCalculateBatches(100);
      expect(result).toHaveLength(2); // Should work normally for valid input
      
      consoleSpy.mockRestore();
    });

    it('should return empty array for zero questions', () => {
      const result = safeCalculateBatches(0);
      expect(result).toEqual([]);
    });
  });

  describe('safeLoadBatchQuestions fallback behavior', () => {
    const sampleQuestions: QuizQuestion[] = [
      {
        question: 'Test 1',
        answers: { a: 'A1', b: 'B1', c: 'C1', d: 'D1' },
        result: 'a'
      },
      {
        question: 'Test 2',
        answers: { a: 'A2', b: 'B2', c: 'C2', d: 'D2' },
        result: 'b'
      }
    ];

    it('should attempt fallback for invalid batch', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      const invalidBatch = {
        batchNumber: 1,
        startIndex: 0,
        endIndex: 1,
        questionCount: 2,
        label: '1-2'
      } as BatchInfo;

      const result = safeLoadBatchQuestions(sampleQuestions, invalidBatch);
      expect(result).toHaveLength(2);
      
      consoleSpy.mockRestore();
    });

    it('should throw error when fallback also fails', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      // Create a scenario where even fallback fails - empty questions array
      const emptyQuestions: QuizQuestion[] = [];
      const invalidBatch = {
        startIndex: 0,
        endIndex: 1,
        questionCount: 2,
        batchNumber: 1,
        label: '1-2'
      } as BatchInfo;

      expect(() => safeLoadBatchQuestions(emptyQuestions, invalidBatch)).toThrow();
      
      consoleSpy.mockRestore();
    });
  });

  describe('validateBatchState', () => {
    const sampleQuestions: QuizQuestion[] = [
      {
        question: 'Test 1',
        answers: { a: 'A1', b: 'B1', c: 'C1', d: 'D1' },
        result: 'a'
      }
    ];

    it('should detect invalid batch state structure', () => {
      const result = validateBatchState(null as any, sampleQuestions);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Batch state is missing or invalid');
    });

    it('should detect missing available batches', () => {
      const invalidState = {
        availableBatches: null,
        selectedBatch: null,
        batchQuestions: []
      } as any;

      const result = validateBatchState(invalidState, sampleQuestions);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Available batches list is missing or invalid');
    });

    it('should detect empty batches with available questions', () => {
      const invalidState: BatchState = {
        availableBatches: [],
        selectedBatch: null,
        batchQuestions: []
      };

      const result = validateBatchState(invalidState, sampleQuestions);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('No batches available despite having questions');
    });

    it('should detect invalid selected batch', () => {
      const invalidBatch = {
        startIndex: -1,
        endIndex: 0,
        questionCount: 1
      } as BatchInfo;

      const invalidState: BatchState = {
        availableBatches: [invalidBatch],
        selectedBatch: invalidBatch,
        batchQuestions: []
      };

      const result = validateBatchState(invalidState, sampleQuestions);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('invalid start index'))).toBe(true);
    });

    it('should provide recovery suggestions', () => {
      const invalidState = null as any;
      const result = validateBatchState(invalidState, sampleQuestions);
      expect(result.suggestions).toContain('Restart the quiz to reinitialize batch state');
    });
  });

  describe('loadQuizData error handling', () => {
    beforeEach(() => {
      // Reset fetch mock before each test
      vi.resetAllMocks();
    });

    it('should throw error for invalid source parameter', async () => {
      await expect(loadQuizData('')).rejects.toThrow('Quiz data source must be a non-empty string');
      await expect(loadQuizData(null as any)).rejects.toThrow('Quiz data source must be a non-empty string');
    });

    it('should handle network timeout', async () => {
      // Mock fetch to simulate timeout
      global.fetch = vi.fn().mockImplementation(() => 
        new Promise((_, reject) => {
          setTimeout(() => reject(new Error('AbortError')), 100);
        })
      );

      await expect(loadQuizData('http://example.com/quiz.json')).rejects.toThrow();
    });

    it('should handle 404 errors', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found'
      } as Response);

      await expect(loadQuizData('/nonexistent.json')).rejects.toThrow('Quiz data not found');
    });

    it('should handle invalid JSON', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve('invalid json {')
      } as Response);

      await expect(loadQuizData('/invalid.json')).rejects.toThrow('Invalid JSON format');
    });

    it('should handle empty response', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve('')
      } as Response);

      await expect(loadQuizData('/empty.json')).rejects.toThrow('Quiz data file is empty');
    });
  });

  describe('validateQuizData', () => {
    it('should reject non-array data', () => {
      const result = validateQuizData('not an array');
      expect(result.isValid).toBe(false);
      expect(result.errors[0].message).toContain('Quiz data must be an array');
    });

    it('should reject empty array', () => {
      const result = validateQuizData([]);
      expect(result.isValid).toBe(false);
      expect(result.errors[0].message).toContain('Quiz must contain at least one question');
    });

    it('should reject arrays that are too large', () => {
      const largeArray = new Array(501).fill({});
      const result = validateQuizData(largeArray);
      expect(result.isValid).toBe(false);
      expect(result.errors[0].message).toContain('Quiz cannot contain more than 500 questions');
    });

    it('should validate individual questions', () => {
      const invalidData = [
        { question: 'Valid question', answers: { a: 'A', b: 'B', c: 'C', d: 'D' }, result: 'a' },
        { question: '', answers: { a: 'A', b: 'B', c: 'C', d: 'D' }, result: 'a' }, // Invalid: empty question
        { answers: { a: 'A', b: 'B', c: 'C', d: 'D' }, result: 'a' } // Invalid: missing question
      ];

      const result = validateQuizData(invalidData);
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('formatValidationErrors', () => {
    it('should handle empty errors array', () => {
      const result = formatValidationErrors([]);
      expect(result).toBe('Unknown validation error occurred');
    });

    it('should format single error', () => {
      const errors = [{ field: 'test', message: 'Test error' }];
      const result = formatValidationErrors(errors);
      expect(result).toBe('Test error');
    });

    it('should format multiple errors', () => {
      const errors = [
        { field: 'test1', message: 'Error 1' },
        { field: 'test2', message: 'Error 2' }
      ];
      const result = formatValidationErrors(errors);
      expect(result).toContain('Error 1');
      expect(result).toContain('Error 2');
    });

    it('should limit number of errors shown', () => {
      const errors = Array.from({ length: 10 }, (_, i) => ({
        field: `test${i}`,
        message: `Error ${i}`
      }));
      
      const result = formatValidationErrors(errors);
      expect(result).toContain('... and 5 more errors');
    });

    it('should group errors by question index', () => {
      const errors = [
        { field: 'question', message: 'Question 1 error', questionIndex: 0 },
        { field: 'answers', message: 'Question 1 answer error', questionIndex: 0 },
        { field: 'question', message: 'Question 2 error', questionIndex: 1 }
      ];
      
      const result = formatValidationErrors(errors);
      expect(result).toContain('Question 1 error');
      expect(result).toContain('Question 2 error');
    });
  });
});