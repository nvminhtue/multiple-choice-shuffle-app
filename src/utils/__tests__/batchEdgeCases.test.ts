import { describe, it, expect } from 'vitest';
import { calculateBatches, loadBatchQuestions, safeCalculateBatches, safeLoadBatchQuestions } from '../quizUtils';
import type { QuizQuestion, BatchInfo } from '../../types/quiz';

describe('Batch Functionality Edge Cases', () => {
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

  describe('Single Batch Edge Cases (≤50 questions)', () => {
    it('should handle exactly 1 question', () => {
      const batches = calculateBatches(1);
      
      expect(batches).toHaveLength(1);
      expect(batches[0]).toEqual({
        batchNumber: 1,
        startIndex: 0,
        endIndex: 0,
        questionCount: 1,
        label: '1-1'
      });

      const questions = createMockQuestions(1);
      const batchQuestions = loadBatchQuestions(questions, batches[0]);
      
      expect(batchQuestions).toHaveLength(1);
      expect(batchQuestions[0].question).toBe('Question 1');
    });

    it('should handle exactly 50 questions (boundary case)', () => {
      const batches = calculateBatches(50);
      
      expect(batches).toHaveLength(1);
      expect(batches[0]).toEqual({
        batchNumber: 1,
        startIndex: 0,
        endIndex: 49,
        questionCount: 50,
        label: '1-50'
      });

      const questions = createMockQuestions(50);
      const batchQuestions = loadBatchQuestions(questions, batches[0]);
      
      expect(batchQuestions).toHaveLength(50);
      expect(batchQuestions[0].question).toBe('Question 1');
      expect(batchQuestions[49].question).toBe('Question 50');
    });

    it('should handle 49 questions (just under boundary)', () => {
      const batches = calculateBatches(49);
      
      expect(batches).toHaveLength(1);
      expect(batches[0]).toEqual({
        batchNumber: 1,
        startIndex: 0,
        endIndex: 48,
        questionCount: 49,
        label: '1-49'
      });
    });

    it('should handle small numbers (2-10 questions)', () => {
      for (let count = 2; count <= 10; count++) {
        const batches = calculateBatches(count);
        
        expect(batches).toHaveLength(1);
        expect(batches[0]).toEqual({
          batchNumber: 1,
          startIndex: 0,
          endIndex: count - 1,
          questionCount: count,
          label: `1-${count}`
        });

        const questions = createMockQuestions(count);
        const batchQuestions = loadBatchQuestions(questions, batches[0]);
        
        expect(batchQuestions).toHaveLength(count);
        expect(batchQuestions[0].question).toBe('Question 1');
        expect(batchQuestions[count - 1].question).toBe(`Question ${count}`);
      }
    });
  });

  describe('Multiple Batch Edge Cases (>50 questions)', () => {
    it('should handle exactly 51 questions (first multi-batch case)', () => {
      const batches = calculateBatches(51);
      
      expect(batches).toHaveLength(2);
      expect(batches[0]).toEqual({
        batchNumber: 1,
        startIndex: 0,
        endIndex: 49,
        questionCount: 50,
        label: '1-50'
      });
      expect(batches[1]).toEqual({
        batchNumber: 2,
        startIndex: 50,
        endIndex: 50,
        questionCount: 1,
        label: '51-51'
      });

      const questions = createMockQuestions(51);
      
      const batch1Questions = loadBatchQuestions(questions, batches[0]);
      expect(batch1Questions).toHaveLength(50);
      expect(batch1Questions[0].question).toBe('Question 1');
      expect(batch1Questions[49].question).toBe('Question 50');

      const batch2Questions = loadBatchQuestions(questions, batches[1]);
      expect(batch2Questions).toHaveLength(1);
      expect(batch2Questions[0].question).toBe('Question 51');
    });

    it('should handle exactly 100 questions (two full batches)', () => {
      const batches = calculateBatches(100);
      
      expect(batches).toHaveLength(2);
      expect(batches[0]).toEqual({
        batchNumber: 1,
        startIndex: 0,
        endIndex: 49,
        questionCount: 50,
        label: '1-50'
      });
      expect(batches[1]).toEqual({
        batchNumber: 2,
        startIndex: 50,
        endIndex: 99,
        questionCount: 50,
        label: '51-100'
      });
    });

    it('should handle exactly 101 questions (two full + one partial)', () => {
      const batches = calculateBatches(101);
      
      expect(batches).toHaveLength(3);
      expect(batches[2]).toEqual({
        batchNumber: 3,
        startIndex: 100,
        endIndex: 100,
        questionCount: 1,
        label: '101-101'
      });
    });

    it('should handle large question sets (270 questions - real-world case)', () => {
      const batches = calculateBatches(270);
      
      expect(batches).toHaveLength(6);
      
      // Verify first batch
      expect(batches[0]).toEqual({
        batchNumber: 1,
        startIndex: 0,
        endIndex: 49,
        questionCount: 50,
        label: '1-50'
      });
      
      // Verify middle batch
      expect(batches[2]).toEqual({
        batchNumber: 3,
        startIndex: 100,
        endIndex: 149,
        questionCount: 50,
        label: '101-150'
      });
      
      // Verify last batch (partial)
      expect(batches[5]).toEqual({
        batchNumber: 6,
        startIndex: 250,
        endIndex: 269,
        questionCount: 20,
        label: '251-270'
      });

      // Test loading the partial last batch
      const questions = createMockQuestions(270);
      const lastBatchQuestions = loadBatchQuestions(questions, batches[5]);
      
      expect(lastBatchQuestions).toHaveLength(20);
      expect(lastBatchQuestions[0].question).toBe('Question 251');
      expect(lastBatchQuestions[19].question).toBe('Question 270');
    });

    it('should handle very large question sets (1000+ questions)', () => {
      const batches = calculateBatches(1000);
      
      expect(batches).toHaveLength(20); // 20 full batches of 50
      
      // Verify first and last batches
      expect(batches[0]).toEqual({
        batchNumber: 1,
        startIndex: 0,
        endIndex: 49,
        questionCount: 50,
        label: '1-50'
      });
      
      expect(batches[19]).toEqual({
        batchNumber: 20,
        startIndex: 950,
        endIndex: 999,
        questionCount: 50,
        label: '951-1000'
      });
    });
  });

  describe('Boundary and Off-by-One Cases', () => {
    it('should handle multiples of 50 correctly', () => {
      const testCases = [50, 100, 150, 200, 250, 300];
      
      testCases.forEach(count => {
        const batches = calculateBatches(count);
        const expectedBatchCount = count / 50;
        
        expect(batches).toHaveLength(expectedBatchCount);
        
        // Verify last batch is full
        const lastBatch = batches[batches.length - 1];
        expect(lastBatch.questionCount).toBe(50);
        expect(lastBatch.endIndex).toBe(count - 1);
        expect(lastBatch.label).toBe(`${count - 49}-${count}`);
      });
    });

    it('should handle multiples of 50 + 1 correctly', () => {
      const testCases = [51, 101, 151, 201, 251, 301];
      
      testCases.forEach(count => {
        const batches = calculateBatches(count);
        const expectedBatchCount = Math.floor(count / 50) + 1;
        
        expect(batches).toHaveLength(expectedBatchCount);
        
        // Verify last batch has only 1 question
        const lastBatch = batches[batches.length - 1];
        expect(lastBatch.questionCount).toBe(1);
        expect(lastBatch.endIndex).toBe(count - 1);
        expect(lastBatch.label).toBe(`${count}-${count}`);
      });
    });

    it('should handle multiples of 50 - 1 correctly', () => {
      const testCases = [49, 99, 149, 199, 249, 299];
      
      testCases.forEach(count => {
        const batches = calculateBatches(count);
        const expectedBatchCount = Math.ceil(count / 50);
        
        expect(batches).toHaveLength(expectedBatchCount);
        
        // Verify last batch
        const lastBatch = batches[batches.length - 1];
        const expectedLastBatchSize = count % 50;
        expect(lastBatch.questionCount).toBe(expectedLastBatchSize);
        expect(lastBatch.endIndex).toBe(count - 1);
      });
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should handle invalid input gracefully with safeCalculateBatches', () => {
      // Test with invalid inputs that would normally throw
      expect(() => safeCalculateBatches(-1)).not.toThrow();
      expect(() => safeCalculateBatches(NaN)).not.toThrow();
      expect(() => safeCalculateBatches(Infinity)).not.toThrow();
      
      // Should return fallback single batch or empty array
      const negativeResult = safeCalculateBatches(-1);
      expect(Array.isArray(negativeResult)).toBe(true);
      
      const nanResult = safeCalculateBatches(NaN);
      expect(Array.isArray(nanResult)).toBe(true);
    });

    it('should handle invalid batch info gracefully with safeLoadBatchQuestions', () => {
      const questions = createMockQuestions(50);
      const invalidBatch = {
        batchNumber: 1,
        startIndex: -1, // Invalid
        endIndex: 49,
        questionCount: 50,
        label: '1-50'
      } as BatchInfo;

      // Should not throw, but may return empty array or fallback
      expect(() => safeLoadBatchQuestions(questions, invalidBatch)).not.toThrow();
    });

    it('should handle empty question arrays', () => {
      const emptyQuestions: QuizQuestion[] = [];
      
      expect(() => calculateBatches(0)).not.toThrow();
      expect(calculateBatches(0)).toEqual([]);
      
      // Loading from empty array should throw (expected behavior)
      const batch: BatchInfo = {
        batchNumber: 1,
        startIndex: 0,
        endIndex: 0,
        questionCount: 1,
        label: '1-1'
      };
      
      expect(() => loadBatchQuestions(emptyQuestions, batch)).toThrow();
    });

    it('should handle mismatched batch info and question array sizes', () => {
      const questions = createMockQuestions(25); // Only 25 questions
      const batch: BatchInfo = {
        batchNumber: 1,
        startIndex: 0,
        endIndex: 49, // Trying to access 50 questions
        questionCount: 50,
        label: '1-50'
      };

      expect(() => loadBatchQuestions(questions, batch)).toThrow();
      expect(() => loadBatchQuestions(questions, batch)).toThrow(/beyond the available questions/);
    });
  });

  describe('Performance and Memory Edge Cases', () => {
    it('should handle maximum reasonable question count efficiently', () => {
      const maxQuestions = 10000; // Maximum from calculateBatches
      
      const startTime = performance.now();
      const batches = calculateBatches(maxQuestions);
      const endTime = performance.now();
      
      expect(batches).toHaveLength(200); // 10000 / 50 = 200 batches
      expect(endTime - startTime).toBeLessThan(100); // Should complete in under 100ms
      
      // Verify first and last batches
      expect(batches[0]).toEqual({
        batchNumber: 1,
        startIndex: 0,
        endIndex: 49,
        questionCount: 50,
        label: '1-50'
      });
      
      expect(batches[199]).toEqual({
        batchNumber: 200,
        startIndex: 9950,
        endIndex: 9999,
        questionCount: 50,
        label: '9951-10000'
      });
    });

    it('should reject unreasonably large question counts', () => {
      expect(() => calculateBatches(10001)).toThrow(/cannot exceed 10000/);
      expect(() => calculateBatches(100000)).toThrow(/cannot exceed 10000/);
    });

    it('should handle batch loading performance for large batches', () => {
      const questions = createMockQuestions(1000);
      const batches = calculateBatches(1000);
      
      // Test loading multiple batches efficiently
      const startTime = performance.now();
      
      for (let i = 0; i < batches.length; i++) {
        const batchQuestions = loadBatchQuestions(questions, batches[i]);
        expect(batchQuestions).toHaveLength(50);
      }
      
      const endTime = performance.now();
      expect(endTime - startTime).toBeLessThan(50); // Should complete in under 50ms
    });
  });

  describe('Data Integrity Edge Cases', () => {
    it('should maintain data integrity with concurrent batch operations', () => {
      const questions = createMockQuestions(200);
      const batches = calculateBatches(200);
      
      // Simulate concurrent loading of different batches
      const batch1Promise = Promise.resolve(loadBatchQuestions(questions, batches[0]));
      const batch2Promise = Promise.resolve(loadBatchQuestions(questions, batches[1]));
      const batch3Promise = Promise.resolve(loadBatchQuestions(questions, batches[2]));
      const batch4Promise = Promise.resolve(loadBatchQuestions(questions, batches[3]));
      
      return Promise.all([batch1Promise, batch2Promise, batch3Promise, batch4Promise])
        .then(([batch1, batch2, batch3, batch4]) => {
          // Verify each batch has correct content
          expect(batch1[0].question).toBe('Question 1');
          expect(batch2[0].question).toBe('Question 51');
          expect(batch3[0].question).toBe('Question 101');
          expect(batch4[0].question).toBe('Question 151');
          
          // Verify no cross-contamination
          expect(batch1).not.toEqual(batch2);
          expect(batch2).not.toEqual(batch3);
          expect(batch3).not.toEqual(batch4);
        });
    });

    it('should handle repeated batch calculations with same input', () => {
      const questionCount = 137; // Arbitrary number
      
      // Calculate batches multiple times
      const results = Array.from({ length: 10 }, () => calculateBatches(questionCount));
      
      // All results should be identical
      for (let i = 1; i < results.length; i++) {
        expect(results[i]).toEqual(results[0]);
      }
      
      // Verify deterministic behavior
      expect(results[0]).toHaveLength(3); // 137 questions = 3 batches
      expect(results[0][2].questionCount).toBe(37); // Last batch: 137 - 100 = 37
    });

    it('should maintain referential integrity across batch operations', () => {
      const originalQuestions = createMockQuestions(75);
      const batches = calculateBatches(75);
      
      // Load first batch
      const batch1Questions = loadBatchQuestions(originalQuestions, batches[0]);
      
      // Modify original questions array
      originalQuestions[0].question = 'Modified Question 1';
      
      // Load first batch again
      const batch1QuestionsAgain = loadBatchQuestions(originalQuestions, batches[0]);
      
      // Should reflect the modification (questions are not deep copied)
      expect(batch1QuestionsAgain[0].question).toBe('Modified Question 1');
      
      // But previous batch load should be unaffected if it was a slice
      // (This tests that we're getting proper array slices, not references)
      expect(batch1Questions[0]).toBe(originalQuestions[0]); // Same reference
    });
  });
});