import { describe, it, expect, vi, beforeEach } from 'vitest';
import { calculateBatches, loadBatchQuestions } from '../quizUtils';
import type { QuizQuestion, BatchInfo } from '../../types/quiz';

describe('Answer Order Consistency Across Batch Sessions', () => {
  // Helper function to create questions with specific answer patterns
  const createQuestionsWithPatterns = (count: number): QuizQuestion[] => {
    return Array.from({ length: count }, (_, i) => ({
      question: `Question ${i + 1}`,
      answers: {
        a: `First option for Q${i + 1}`,
        b: `Second option for Q${i + 1}`,
        c: `Third option for Q${i + 1}`,
        d: `Fourth option for Q${i + 1}`
      },
      result: 'a' as const
    }));
  };

  // Helper to create questions with varying answer lengths
  const createQuestionsWithVaryingAnswers = (count: number): QuizQuestion[] => {
    return Array.from({ length: count }, (_, i) => ({
      question: `Question ${i + 1}`,
      answers: {
        a: `Short answer ${i + 1}`,
        b: `This is a much longer answer option for question ${i + 1} that contains more text`,
        c: `Medium length answer ${i + 1}`,
        d: `X` // Very short
      },
      result: 'b' as const
    }));
  };

  describe('Answer Order Preservation', () => {
    it('should maintain exact answer order across multiple batch loads', () => {
      const questions = createQuestionsWithPatterns(100);
      const batches = calculateBatches(100);
      
      // Load first batch multiple times
      const batch1 = batches[0];
      const firstLoad = loadBatchQuestions(questions, batch1);
      const secondLoad = loadBatchQuestions(questions, batch1);
      const thirdLoad = loadBatchQuestions(questions, batch1);

      // Verify all loads return identical question order and content
      expect(firstLoad).toEqual(secondLoad);
      expect(secondLoad).toEqual(thirdLoad);
      
      // Verify specific answer order for first question
      expect(firstLoad[0].answers.a).toBe('First option for Q1');
      expect(firstLoad[0].answers.b).toBe('Second option for Q1');
      expect(firstLoad[0].answers.c).toBe('Third option for Q1');
      expect(firstLoad[0].answers.d).toBe('Fourth option for Q1');
      
      // Verify answer order is preserved in all loads
      for (let i = 0; i < firstLoad.length; i++) {
        expect(firstLoad[i].answers).toEqual(secondLoad[i].answers);
        expect(secondLoad[i].answers).toEqual(thirdLoad[i].answers);
      }
    });

    it('should preserve answer order when loading different batches from same question set', () => {
      const questions = createQuestionsWithPatterns(150);
      const batches = calculateBatches(150);
      
      // Load different batches
      const batch1Questions = loadBatchQuestions(questions, batches[0]); // 1-50
      const batch2Questions = loadBatchQuestions(questions, batches[1]); // 51-100
      const batch3Questions = loadBatchQuestions(questions, batches[2]); // 101-150

      // Verify each batch maintains internal consistency
      expect(batch1Questions[0].question).toBe('Question 1');
      expect(batch2Questions[0].question).toBe('Question 51');
      expect(batch3Questions[0].question).toBe('Question 101');

      // Verify answer structure is consistent across batches
      const verifyAnswerStructure = (batchQuestions: QuizQuestion[], startIndex: number) => {
        batchQuestions.forEach((q, i) => {
          const questionNum = startIndex + i + 1;
          expect(q.answers.a).toBe(`First option for Q${questionNum}`);
          expect(q.answers.b).toBe(`Second option for Q${questionNum}`);
          expect(q.answers.c).toBe(`Third option for Q${questionNum}`);
          expect(q.answers.d).toBe(`Fourth option for Q${questionNum}`);
        });
      };

      verifyAnswerStructure(batch1Questions, 0);
      verifyAnswerStructure(batch2Questions, 50);
      verifyAnswerStructure(batch3Questions, 100);
    });

    it('should maintain answer order with varying answer lengths', () => {
      const questions = createQuestionsWithVaryingAnswers(75);
      const batches = calculateBatches(75);
      
      const batch1 = loadBatchQuestions(questions, batches[0]);
      const batch2 = loadBatchQuestions(questions, batches[1]);

      // Verify answer order is preserved regardless of text length
      batch1.forEach((question, i) => {
        const questionNum = i + 1;
        expect(question.answers.a).toBe(`Short answer ${questionNum}`);
        expect(question.answers.b).toContain(`This is a much longer answer option for question ${questionNum}`);
        expect(question.answers.c).toBe(`Medium length answer ${questionNum}`);
        expect(question.answers.d).toBe('X');
      });

      batch2.forEach((question, i) => {
        const questionNum = i + 51; // Second batch starts at question 51
        expect(question.answers.a).toBe(`Short answer ${questionNum}`);
        expect(question.answers.b).toContain(`This is a much longer answer option for question ${questionNum}`);
        expect(question.answers.c).toBe(`Medium length answer ${questionNum}`);
        expect(question.answers.d).toBe('X');
      });
    });

    it('should preserve answer order across batch boundaries', () => {
      const questions = createQuestionsWithPatterns(101); // Creates boundary at 50/51 and 100/101
      const batches = calculateBatches(101);
      
      expect(batches).toHaveLength(3);
      
      const batch1 = loadBatchQuestions(questions, batches[0]); // 1-50
      const batch2 = loadBatchQuestions(questions, batches[1]); // 51-100
      const batch3 = loadBatchQuestions(questions, batches[2]); // 101-101

      // Verify boundary questions maintain correct order
      const question50 = batch1[49]; // Last question of batch 1
      const question51 = batch2[0];  // First question of batch 2
      const question100 = batch2[49]; // Last question of batch 2
      const question101 = batch3[0];  // First question of batch 3

      expect(question50.question).toBe('Question 50');
      expect(question51.question).toBe('Question 51');
      expect(question100.question).toBe('Question 100');
      expect(question101.question).toBe('Question 101');

      // Verify answer order at boundaries
      expect(question50.answers.a).toBe('First option for Q50');
      expect(question51.answers.a).toBe('First option for Q51');
      expect(question100.answers.a).toBe('First option for Q100');
      expect(question101.answers.a).toBe('First option for Q101');
    });
  });

  describe('Answer Order Immutability', () => {
    it('should not modify original question data when loading batches', () => {
      const originalQuestions = createQuestionsWithPatterns(100);
      const originalFirstQuestion = { ...originalQuestions[0] };
      const originalAnswers = { ...originalQuestions[0].answers };
      
      const batches = calculateBatches(100);
      const batchQuestions = loadBatchQuestions(originalQuestions, batches[0]);

      // Verify original data is unchanged
      expect(originalQuestions[0]).toEqual(originalFirstQuestion);
      expect(originalQuestions[0].answers).toEqual(originalAnswers);
      
      // Verify batch questions are the same references (array slice behavior)
      expect(batchQuestions[0]).toEqual(originalQuestions[0]);
      expect(batchQuestions[0]).toBe(originalQuestions[0]); // Same object references (slice behavior)
    });

    it('should maintain answer order when questions are accessed multiple times', () => {
      const questions = createQuestionsWithPatterns(50);
      const batches = calculateBatches(50);
      const batch = batches[0];
      
      // Load batch multiple times and access answers
      const load1 = loadBatchQuestions(questions, batch);
      const load2 = loadBatchQuestions(questions, batch);
      
      // Access answers in different orders
      const question1Load1 = load1[0];
      const question1Load2 = load2[0];
      
      // Access answers in reverse order
      const answersReverse1 = [
        question1Load1.answers.d,
        question1Load1.answers.c,
        question1Load1.answers.b,
        question1Load1.answers.a
      ];
      
      const answersReverse2 = [
        question1Load2.answers.d,
        question1Load2.answers.c,
        question1Load2.answers.b,
        question1Load2.answers.a
      ];
      
      // Verify order is still consistent
      expect(answersReverse1).toEqual(answersReverse2);
      expect(question1Load1.answers).toEqual(question1Load2.answers);
    });
  });

  describe('Answer Order with Special Characters and Content', () => {
    it('should preserve answer order with special characters and formatting', () => {
      const specialQuestions: QuizQuestion[] = [
        {
          question: 'Question with special characters',
          answers: {
            a: 'Answer with "quotes" and symbols: @#$%',
            b: 'Answer with\nnewlines\nand\ttabs',
            c: 'Answer with émojis 🎉 and ñoñó',
            d: 'Answer with <HTML> & XML entities'
          },
          result: 'a'
        },
        {
          question: 'Question with numbers and formulas',
          answers: {
            a: 'E = mc²',
            b: '∑(i=1 to n) i = n(n+1)/2',
            c: 'π ≈ 3.14159',
            d: '√2 ≈ 1.414'
          },
          result: 'b'
        }
      ];

      const batches = calculateBatches(2);
      const batchQuestions = loadBatchQuestions(specialQuestions, batches[0]);

      // Verify special characters are preserved in order
      expect(batchQuestions[0].answers.a).toBe('Answer with "quotes" and symbols: @#$%');
      expect(batchQuestions[0].answers.b).toBe('Answer with\nnewlines\nand\ttabs');
      expect(batchQuestions[0].answers.c).toBe('Answer with émojis 🎉 and ñoñó');
      expect(batchQuestions[0].answers.d).toBe('Answer with <HTML> & XML entities');

      expect(batchQuestions[1].answers.a).toBe('E = mc²');
      expect(batchQuestions[1].answers.b).toBe('∑(i=1 to n) i = n(n+1)/2');
      expect(batchQuestions[1].answers.c).toBe('π ≈ 3.14159');
      expect(batchQuestions[1].answers.d).toBe('√2 ≈ 1.414');
    });

    it('should handle empty and whitespace-only answers consistently', () => {
      const edgeCaseQuestions: QuizQuestion[] = [
        {
          question: 'Question with edge case answers',
          answers: {
            a: '',  // Empty string
            b: ' ',  // Single space
            c: '   ',  // Multiple spaces
            d: '\t\n'  // Tab and newline
          },
          result: 'a'
        }
      ];

      const batches = calculateBatches(1);
      
      // This should handle edge cases gracefully
      // Note: In practice, validation should prevent such cases, but we test robustness
      expect(() => {
        const batchQuestions = loadBatchQuestions(edgeCaseQuestions, batches[0]);
        // Verify order is maintained even with edge case content
        expect(batchQuestions[0].answers.a).toBe('');
        expect(batchQuestions[0].answers.b).toBe(' ');
        expect(batchQuestions[0].answers.c).toBe('   ');
        expect(batchQuestions[0].answers.d).toBe('\t\n');
      }).not.toThrow();
    });
  });

  describe('Cross-Session Consistency Simulation', () => {
    it('should simulate consistent answer order across simulated user sessions', () => {
      const questions = createQuestionsWithPatterns(200);
      
      // Simulate multiple user sessions selecting different batches
      const simulateUserSession = (batchNumber: number) => {
        const batches = calculateBatches(200);
        const selectedBatch = batches[batchNumber - 1];
        return loadBatchQuestions(questions, selectedBatch);
      };

      // Session 1: User selects batch 1
      const session1Batch1 = simulateUserSession(1);
      
      // Session 2: User selects batch 3
      const session2Batch3 = simulateUserSession(3);
      
      // Session 3: User goes back to batch 1
      const session3Batch1 = simulateUserSession(1);
      
      // Session 4: User selects batch 2
      const session4Batch2 = simulateUserSession(2);
      
      // Session 5: User selects batch 1 again
      const session5Batch1 = simulateUserSession(1);

      // Verify batch 1 is identical across sessions 1, 3, and 5
      expect(session1Batch1).toEqual(session3Batch1);
      expect(session3Batch1).toEqual(session5Batch1);
      
      // Verify different batches have different content but consistent structure
      expect(session1Batch1[0].question).toBe('Question 1');
      expect(session2Batch3[0].question).toBe('Question 101');
      expect(session4Batch2[0].question).toBe('Question 51');
      
      // Verify answer order pattern is consistent across all batches
      const verifyAnswerPattern = (batchQuestions: QuizQuestion[], startQuestionNum: number) => {
        batchQuestions.forEach((q, i) => {
          const questionNum = startQuestionNum + i;
          expect(q.answers.a).toBe(`First option for Q${questionNum}`);
          expect(q.answers.b).toBe(`Second option for Q${questionNum}`);
          expect(q.answers.c).toBe(`Third option for Q${questionNum}`);
          expect(q.answers.d).toBe(`Fourth option for Q${questionNum}`);
        });
      };

      verifyAnswerPattern(session1Batch1, 1);
      verifyAnswerPattern(session2Batch3, 101);
      verifyAnswerPattern(session4Batch2, 51);
    });

    it('should maintain consistency when batch calculations are performed multiple times', () => {
      const questions = createQuestionsWithPatterns(150);
      
      // Calculate batches multiple times (simulating app restarts)
      const batches1 = calculateBatches(150);
      const batches2 = calculateBatches(150);
      const batches3 = calculateBatches(150);
      
      // Verify batch calculations are identical
      expect(batches1).toEqual(batches2);
      expect(batches2).toEqual(batches3);
      
      // Load same batch from different calculations
      const batch2FromCalc1 = loadBatchQuestions(questions, batches1[1]);
      const batch2FromCalc2 = loadBatchQuestions(questions, batches2[1]);
      const batch2FromCalc3 = loadBatchQuestions(questions, batches3[1]);
      
      // Verify loaded questions are identical
      expect(batch2FromCalc1).toEqual(batch2FromCalc2);
      expect(batch2FromCalc2).toEqual(batch2FromCalc3);
    });
  });
});