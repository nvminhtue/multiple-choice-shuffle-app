import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { QuestionCard } from '../QuestionCard';
import type { QuizQuestion } from '../../types';

const mockQuestion: QuizQuestion = {
  question: "What is the capital of France?",
  answers: {
    a: "London",
    b: "Berlin", 
    c: "Paris",
    d: "Madrid"
  },
  result: "c"
};

describe('QuestionCard', () => {
  const defaultProps = {
    question: mockQuestion,
    onAnswerSelect: vi.fn(),
    selectedAnswer: null,
    showFeedback: false,
  };

  it('displays answers in original order (a, b, c, d)', () => {
    render(<QuestionCard {...defaultProps} />);
    
    const answerButtons = screen.getAllByRole('radio');
    
    // Verify we have 4 answer buttons
    expect(answerButtons).toHaveLength(4);
    
    // Verify answers are displayed in original order
    expect(answerButtons[0]).toHaveTextContent('A');
    expect(answerButtons[0]).toHaveTextContent('London');
    
    expect(answerButtons[1]).toHaveTextContent('B');
    expect(answerButtons[1]).toHaveTextContent('Berlin');
    
    expect(answerButtons[2]).toHaveTextContent('C');
    expect(answerButtons[2]).toHaveTextContent('Paris');
    
    expect(answerButtons[3]).toHaveTextContent('D');
    expect(answerButtons[3]).toHaveTextContent('Madrid');
  });

  it('maintains consistent answer order across multiple renders', () => {
    const { rerender } = render(<QuestionCard {...defaultProps} />);
    
    // Get initial order
    const initialButtons = screen.getAllByRole('radio');
    const initialOrder = initialButtons.map(button => button.textContent);
    
    // Re-render the component multiple times
    for (let i = 0; i < 5; i++) {
      rerender(<QuestionCard {...defaultProps} />);
      
      const buttons = screen.getAllByRole('radio');
      const currentOrder = buttons.map(button => button.textContent);
      
      // Verify order remains the same
      expect(currentOrder).toEqual(initialOrder);
    }
  });

  it('maintains answer order when question changes', () => {
    const secondQuestion: QuizQuestion = {
      question: "What is 2 + 2?",
      answers: {
        a: "3",
        b: "4",
        c: "5", 
        d: "6"
      },
      result: "b"
    };

    const { rerender } = render(<QuestionCard {...defaultProps} />);
    
    // Verify first question order
    let answerButtons = screen.getAllByRole('radio');
    expect(answerButtons[0]).toHaveTextContent('A');
    expect(answerButtons[0]).toHaveTextContent('London');
    expect(answerButtons[1]).toHaveTextContent('B');
    expect(answerButtons[1]).toHaveTextContent('Berlin');
    
    // Change to second question
    rerender(<QuestionCard {...defaultProps} question={secondQuestion} />);
    
    // Verify second question maintains a, b, c, d order
    answerButtons = screen.getAllByRole('radio');
    expect(answerButtons[0]).toHaveTextContent('A');
    expect(answerButtons[0]).toHaveTextContent('3');
    expect(answerButtons[1]).toHaveTextContent('B');
    expect(answerButtons[1]).toHaveTextContent('4');
    expect(answerButtons[2]).toHaveTextContent('C');
    expect(answerButtons[2]).toHaveTextContent('5');
    expect(answerButtons[3]).toHaveTextContent('D');
    expect(answerButtons[3]).toHaveTextContent('6');
  });

  it('calls onAnswerSelect with correct answer key when answer is clicked', () => {
    const mockOnAnswerSelect = vi.fn();
    render(<QuestionCard {...defaultProps} onAnswerSelect={mockOnAnswerSelect} />);
    
    const answerButtons = screen.getAllByRole('radio');
    
    // Click on answer B (Berlin)
    fireEvent.click(answerButtons[1]);
    
    expect(mockOnAnswerSelect).toHaveBeenCalledWith('b');
  });

  it('does not call onAnswerSelect when showFeedback is true', () => {
    const mockOnAnswerSelect = vi.fn();
    render(<QuestionCard {...defaultProps} onAnswerSelect={mockOnAnswerSelect} showFeedback={true} />);
    
    const answerButtons = screen.getAllByRole('radio');
    
    // Try to click on answer B
    fireEvent.click(answerButtons[1]);
    
    expect(mockOnAnswerSelect).not.toHaveBeenCalled();
  });

  it('shows selected answer correctly', () => {
    render(<QuestionCard {...defaultProps} selectedAnswer="c" />);
    
    const answerButtons = screen.getAllByRole('radio');
    
    // Answer C should be selected (checked)
    expect(answerButtons[2]).toHaveAttribute('aria-checked', 'true');
    
    // Other answers should not be selected
    expect(answerButtons[0]).toHaveAttribute('aria-checked', 'false');
    expect(answerButtons[1]).toHaveAttribute('aria-checked', 'false');
    expect(answerButtons[3]).toHaveAttribute('aria-checked', 'false');
  });

  it('preserves original answer sequence from data source', () => {
    // Test with a question where answers are not in alphabetical order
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

    render(<QuestionCard {...defaultProps} question={questionWithMixedOrder} />);
    
    const answerButtons = screen.getAllByRole('radio');
    
    // Verify answers maintain their original key assignment, not alphabetical order
    expect(answerButtons[0]).toHaveTextContent('A');
    expect(answerButtons[0]).toHaveTextContent('Zebra');
    
    expect(answerButtons[1]).toHaveTextContent('B');
    expect(answerButtons[1]).toHaveTextContent('Apple');
    
    expect(answerButtons[2]).toHaveTextContent('C');
    expect(answerButtons[2]).toHaveTextContent('Mountain');
    
    expect(answerButtons[3]).toHaveTextContent('D');
    expect(answerButtons[3]).toHaveTextContent('Book');
  });
});