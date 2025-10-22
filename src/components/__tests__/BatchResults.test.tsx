import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { BatchResults } from '../BatchResults';
import { BatchInfo } from '../../types/quiz';
import { beforeEach } from 'node:test';

describe('BatchResults', () => {
  const mockOnSelectNewBatch = vi.fn();
  const mockOnRetryBatch = vi.fn();

  const fullBatch: BatchInfo = {
    batchNumber: 1,
    startIndex: 0,
    endIndex: 49,
    questionCount: 50,
    label: '1-50'
  };

  const partialBatch: BatchInfo = {
    batchNumber: 6,
    startIndex: 250,
    endIndex: 269,
    questionCount: 20,
    label: '251-270'
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Display Requirements', () => {
    it('displays batch-specific results in X/50 format for full batches', () => {
      render(
        <BatchResults
          score={42}
          batchInfo={fullBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      expect(screen.getByText('42/50 correct answers')).toBeInTheDocument();
    });

    it('displays batch-specific results in X/Y format for partial batches', () => {
      render(
        <BatchResults
          score={15}
          batchInfo={partialBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      expect(screen.getByText('15/20 correct answers')).toBeInTheDocument();
    });

    it('displays which batch was completed', () => {
      render(
        <BatchResults
          score={42}
          batchInfo={fullBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      expect(screen.getByText('Batch 1 Complete!')).toBeInTheDocument();
      expect(screen.getByText('Questions 1-50')).toBeInTheDocument();
    });

    it('displays correct batch information for partial batches', () => {
      render(
        <BatchResults
          score={15}
          batchInfo={partialBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      expect(screen.getByText('Batch 6 Complete!')).toBeInTheDocument();
      expect(screen.getByText('Questions 251-270')).toBeInTheDocument();
    });

    it('calculates and displays correct percentage', () => {
      render(
        <BatchResults
          score={40}
          batchInfo={fullBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      expect(screen.getByText(/That's 80%!/)).toBeInTheDocument();
    });

    it('displays performance messages based on percentage', () => {
      const testCases = [
        { score: 45, expected: 'Excellent work!' }, // 90%
        { score: 35, expected: 'Good job!' }, // 70%
        { score: 25, expected: 'Not bad!' }, // 50%
        { score: 20, expected: 'Keep practicing!' } // 40%
      ];

      testCases.forEach(({ score, expected }) => {
        const { unmount } = render(
          <BatchResults
            score={score}
            batchInfo={fullBatch}
            onSelectNewBatch={mockOnSelectNewBatch}
            onRetryBatch={mockOnRetryBatch}
          />
        );

        expect(screen.getByText(new RegExp(expected))).toBeInTheDocument();
        unmount();
      });
    });
  });

  describe('Navigation Options', () => {
    it('provides option to select new batch', () => {
      render(
        <BatchResults
          score={42}
          batchInfo={fullBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      const newBatchButton = screen.getByText('Select New Batch');
      expect(newBatchButton).toBeInTheDocument();
    });

    it('provides option to retry current batch', () => {
      render(
        <BatchResults
          score={42}
          batchInfo={fullBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      const retryButton = screen.getByText('Retry This Batch');
      expect(retryButton).toBeInTheDocument();
    });

    it('calls onSelectNewBatch when Select New Batch button is clicked', () => {
      render(
        <BatchResults
          score={42}
          batchInfo={fullBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      const newBatchButton = screen.getByText('Select New Batch');
      fireEvent.click(newBatchButton);

      expect(mockOnSelectNewBatch).toHaveBeenCalledTimes(1);
    });

    it('calls onRetryBatch when Retry This Batch button is clicked', () => {
      render(
        <BatchResults
          score={42}
          batchInfo={fullBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      const retryButton = screen.getByText('Retry This Batch');
      fireEvent.click(retryButton);

      expect(mockOnRetryBatch).toHaveBeenCalledTimes(1);
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels and roles', () => {
      render(
        <BatchResults
          score={42}
          batchInfo={fullBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      const resultsSection = screen.getByRole('region', { name: /batch 1 complete/i });
      expect(resultsSection).toBeInTheDocument();
      expect(resultsSection).toHaveAttribute('aria-live', 'polite');

      const scoreText = screen.getByLabelText(/batch score: 42 correct out of 50 questions/i);
      expect(scoreText).toBeInTheDocument();

      const percentageText = screen.getByLabelText(/percentage score: 84 percent/i);
      expect(percentageText).toBeInTheDocument();
    });

    it('has descriptive button labels', () => {
      render(
        <BatchResults
          score={42}
          batchInfo={fullBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      const retryButton = screen.getByLabelText(/retry batch 1 with questions 1-50/i);
      expect(retryButton).toBeInTheDocument();

      const newBatchButton = screen.getByLabelText(/return to batch selection to choose a different batch/i);
      expect(newBatchButton).toBeInTheDocument();
    });

    it('sets focus on Select New Batch button by default', () => {
      render(
        <BatchResults
          score={42}
          batchInfo={fullBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      const newBatchButton = screen.getByText('Select New Batch');
      expect(newBatchButton).toHaveFocus();
    });
  });

  describe('Edge Cases', () => {
    it('handles perfect score correctly', () => {
      render(
        <BatchResults
          score={50}
          batchInfo={fullBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      expect(screen.getByText('50/50 correct answers')).toBeInTheDocument();
      expect(screen.getByText(/That's 100%!/)).toBeInTheDocument();
      expect(screen.getByText(/Excellent work!/)).toBeInTheDocument();
    });

    it('handles zero score correctly', () => {
      render(
        <BatchResults
          score={0}
          batchInfo={fullBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      expect(screen.getByText('0/50 correct answers')).toBeInTheDocument();
      expect(screen.getByText(/That's 0%!/)).toBeInTheDocument();
      expect(screen.getByText(/Keep practicing!/)).toBeInTheDocument();
    });

    it('handles single question batch correctly', () => {
      const singleQuestionBatch: BatchInfo = {
        batchNumber: 1,
        startIndex: 0,
        endIndex: 0,
        questionCount: 1,
        label: '1-1'
      };

      render(
        <BatchResults
          score={1}
          batchInfo={singleQuestionBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      expect(screen.getByText('1/1 correct answers')).toBeInTheDocument();
      expect(screen.getByText('Questions 1-1')).toBeInTheDocument();
    });

    it('rounds percentage correctly for non-integer results', () => {
      // 33 out of 50 = 66%
      render(
        <BatchResults
          score={33}
          batchInfo={fullBatch}
          onSelectNewBatch={mockOnSelectNewBatch}
          onRetryBatch={mockOnRetryBatch}
        />
      );

      expect(screen.getByText(/That's 66%!/)).toBeInTheDocument();
    });
  });
});