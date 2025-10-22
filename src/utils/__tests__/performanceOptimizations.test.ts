import { describe, it, expect, beforeEach } from 'vitest';
import { 
  safeCalculateBatches, 
  safeLoadBatchQuestions, 
  clearPerformanceCaches 
} from '../quizUtils';
import type { QuizQuestion, BatchInfo } from '../../types/quiz';

describe('Performance Optimizations', () => {
  const sampleQuestions: QuizQuestion[] = Array.from({ length: 100 }, (_, i) => ({
    question: `Question ${i + 1}`,
    answers: {
      a: `Answer A for question ${i + 1}`,
      b: `Answer B for question ${i + 1}`,
      c: `Answer C for question ${i + 1}`,
      d: `Answer D for question ${i + 1}`,
    },
    result: 'a' as const,
  }));

  beforeEach(() => {
    clearPerformanceCaches();
  });

  describe('Batch Calculation Caching', () => {
    it('should cache batch calculations for performance', () => {
      const startTime1 = performance.now();
      const batches1 = safeCalculateBatches(100);
      const endTime1 = performance.now();
      const firstCallTime = endTime1 - startTime1;

      const startTime2 = performance.now();
      const batches2 = safeCalculateBatches(100);
      const endTime2 = performance.now();
      const secondCallTime = endTime2 - startTime2;

      // Second call should be faster due to caching
      expect(secondCallTime).toBeLessThan(firstCallTime);
      expect(batches1).toEqual(batches2);
      expect(batches1).toHaveLength(2); // 100 questions = 2 batches
    });

    it('should return different results for different question counts', () => {
      const batches50 = safeCalculateBatches(50);
      const batches100 = safeCalculateBatches(100);
      const batches150 = safeCalculateBatches(150);

      expect(batches50).toHaveLength(1);
      expect(batches100).toHaveLength(2);
      expect(batches150).toHaveLength(3);
    });
  });

  describe('Batch Question Loading Caching', () => {
    it('should cache batch question loading for performance', () => {
      const batch: BatchInfo = {
        batchNumber: 1,
        startIndex: 0,
        endIndex: 49,
        questionCount: 50,
        label: '1-50'
      };

      const startTime1 = performance.now();
      const questions1 = safeLoadBatchQuestions(sampleQuestions, batch);
      const endTime1 = performance.now();
      const firstCallTime = endTime1 - startTime1;

      const startTime2 = performance.now();
      const questions2 = safeLoadBatchQuestions(sampleQuestions, batch);
      const endTime2 = performance.now();
      const secondCallTime = endTime2 - startTime2;

      // Second call should be faster due to caching
      expect(secondCallTime).toBeLessThan(firstCallTime);
      expect(questions1).toEqual(questions2);
      expect(questions1).toHaveLength(50);
    });

    it('should return different results for different batches', () => {
      const batch1: BatchInfo = {
        batchNumber: 1,
        startIndex: 0,
        endIndex: 49,
        questionCount: 50,
        label: '1-50'
      };

      const batch2: BatchInfo = {
        batchNumber: 2,
        startIndex: 50,
        endIndex: 99,
        questionCount: 50,
        label: '51-100'
      };

      const questions1 = safeLoadBatchQuestions(sampleQuestions, batch1);
      const questions2 = safeLoadBatchQuestions(sampleQuestions, batch2);

      expect(questions1).toHaveLength(50);
      expect(questions2).toHaveLength(50);
      expect(questions1[0].question).toBe('Question 1');
      expect(questions2[0].question).toBe('Question 51');
    });
  });

  describe('Cache Management', () => {
    it('should clear caches when requested', () => {
      // Populate caches
      safeCalculateBatches(100);
      const batch: BatchInfo = {
        batchNumber: 1,
        startIndex: 0,
        endIndex: 49,
        questionCount: 50,
        label: '1-50'
      };
      safeLoadBatchQuestions(sampleQuestions, batch);

      // Clear caches
      clearPerformanceCaches();

      // Subsequent calls should not benefit from caching
      const startTime = performance.now();
      safeCalculateBatches(100);
      safeLoadBatchQuestions(sampleQuestions, batch);
      const endTime = performance.now();

      // This is mainly to ensure the function works without errors after cache clear
      expect(endTime - startTime).toBeGreaterThan(0);
    });
  });

  describe('Memory Efficiency', () => {
    it('should handle large datasets efficiently', () => {
      const largeQuestionSet: QuizQuestion[] = Array.from({ length: 1000 }, (_, i) => ({
        question: `Question ${i + 1}`,
        answers: {
          a: `Answer A for question ${i + 1}`,
          b: `Answer B for question ${i + 1}`,
          c: `Answer C for question ${i + 1}`,
          d: `Answer D for question ${i + 1}`,
        },
        result: 'a' as const,
      }));

      const startTime = performance.now();
      const batches = safeCalculateBatches(1000);
      
      // Load multiple batches
      const batch1 = batches[0];
      const batch10 = batches[9];
      const batch20 = batches[19];
      
      const questions1 = safeLoadBatchQuestions(largeQuestionSet, batch1);
      const questions10 = safeLoadBatchQuestions(largeQuestionSet, batch10);
      const questions20 = safeLoadBatchQuestions(largeQuestionSet, batch20);
      
      const endTime = performance.now();

      expect(batches).toHaveLength(20); // 1000 questions = 20 batches
      expect(questions1).toHaveLength(50);
      expect(questions10).toHaveLength(50);
      expect(questions20).toHaveLength(50);
      
      // Should complete within reasonable time (less than 100ms)
      expect(endTime - startTime).toBeLessThan(100);
    });
  });
});