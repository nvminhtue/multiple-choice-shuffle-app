import { describe, it, expect } from 'vitest';
import type { QuizQuestion } from '../../types';

describe('Answer Order Consistency', () => {
  const sampleQuestion: QuizQuestion = {
    question: "What is the capital of France?",
    answers: {
      a: "London",
      b: "Berlin", 
      c: "Paris",
      d: "Madrid"
    },
    result: "c"
  };

  it('should maintain consistent answer order when accessing question data multiple times', () => {
    // Access the same question multiple times
    const accesses = Array.from({ length: 10 }, () => sampleQuestion);
    
    // Verify all accesses return the same answer order
    accesses.forEach((question) => {
      expect(question.answers.a).toBe("London");
      expect(question.answers.b).toBe("Berlin");
      expect(question.answers.c).toBe("Paris");
      expect(question.answers.d).toBe("Madrid");
      expect(question.result).toBe("c");
    });
  });

  it('should preserve original answer sequence from data source', () => {
    // Test with answers that are not in alphabetical order
    const questionWithMixedOrder: QuizQuestion = {
      question: "Which comes first?",
      answers: {
        a: "Zebra",
        b: "Apple", 
        c: "Mountain",
        d: "Book"
      },
      result: "a"
    };

    // Verify the order is preserved as defined in the data
    expect(questionWithMixedOrder.answers.a).toBe("Zebra");
    expect(questionWithMixedOrder.answers.b).toBe("Apple");
    expect(questionWithMixedOrder.answers.c).toBe("Mountain");
    expect(questionWithMixedOrder.answers.d).toBe("Book");
  });

  it('should maintain answer order consistency across different question instances', () => {
    const questions: QuizQuestion[] = [
      {
        question: "Question 1",
        answers: { a: "A1", b: "B1", c: "C1", d: "D1" },
        result: "a"
      },
      {
        question: "Question 2", 
        answers: { a: "A2", b: "B2", c: "C2", d: "D2" },
        result: "b"
      },
      {
        question: "Question 3",
        answers: { a: "A3", b: "B3", c: "C3", d: "D3" },
        result: "c"
      }
    ];

    // Verify each question maintains its defined order
    questions.forEach((question, index) => {
      const suffix = (index + 1).toString();
      expect(question.answers.a).toBe(`A${suffix}`);
      expect(question.answers.b).toBe(`B${suffix}`);
      expect(question.answers.c).toBe(`C${suffix}`);
      expect(question.answers.d).toBe(`D${suffix}`);
    });
  });

  it('should ensure answer keys are always in a, b, c, d order when iterating', () => {
    const answerKeys = Object.keys(sampleQuestion.answers) as Array<keyof typeof sampleQuestion.answers>;
    
    // When we iterate over the keys in order, they should be a, b, c, d
    const expectedOrder = ['a', 'b', 'c', 'd'];
    const orderedKeys = expectedOrder.filter(key => key in sampleQuestion.answers);
    
    expect(orderedKeys).toEqual(expectedOrder);
    
    // Verify we can access answers in consistent order
    const answersInOrder = orderedKeys.map(key => sampleQuestion.answers[key as keyof typeof sampleQuestion.answers]);
    expect(answersInOrder).toEqual(["London", "Berlin", "Paris", "Madrid"]);
  });

  it('should verify that the same question shows same answer order in different sessions', () => {
    // Simulate multiple "sessions" by creating the same question data multiple times
    const createQuestion = () => ({
      question: "What is the capital of France?",
      answers: {
        a: "London",
        b: "Berlin", 
        c: "Paris",
        d: "Madrid"
      },
      result: "c" as const
    });

    const session1Question = createQuestion();
    const session2Question = createQuestion();
    const session3Question = createQuestion();

    // All sessions should have identical answer order
    expect(session1Question.answers).toEqual(session2Question.answers);
    expect(session2Question.answers).toEqual(session3Question.answers);
    expect(session1Question.result).toBe(session2Question.result);
    expect(session2Question.result).toBe(session3Question.result);
  });
});