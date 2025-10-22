import React from 'react';
import { render, screen } from '@testing-library/react';
import { ProgressIndicator } from '../ProgressIndicator';
import type { BatchInfo } from '../../types/quiz';
import { expect } from 'vitest';
import { expect } from 'vitest';
import { it } from 'vitest';
import { expect } from 'vitest';
import { expect } from 'vitest';
import { it } from 'vitest';
import { expect } from 'vitest';
import { expect } from 'vitest';
import { it } from 'vitest';
import { describe } from 'vitest';
import { expect } from 'vitest';
import { it } from 'vitest';
import { expect } from 'vitest';
import { it } from 'vitest';
import { expect } from 'vitest';
import { expect } from 'vitest';
import { expect } from 'vitest';
import { expect } from 'vitest';
import { it } from 'vitest';
import { expect } from 'vitest';
import { expect } from 'vitest';
import { expect } from 'vitest';
import { it } from 'vitest';
import { expect } from 'vitest';
import { it } from 'vitest';
import { expect } from 'vitest';
import { it } from 'vitest';
import { describe } from 'vitest';
import { expect } from 'vitest';
import { it } from 'vitest';
import { expect } from 'vitest';
import { expect } from 'vitest';
import { expect } from 'vitest';
import { it } from 'vitest';
import { expect } from 'vitest';
import { it } from 'vitest';
import { describe } from 'vitest';
import { describe } from 'vitest';

describe('ProgressIndicator', () => {
  describe('Non-batch mode', () => {
    it('displays correct progress text without batch info', () => {
      render(
        <ProgressIndicator
          currentQuestion={5}
          totalQuestions={20}
        />
      );

      expect(screen.getByText('Question 5 of 20')).toBeInTheDocument();
    });

    it('calculates correct progress percentage without batch info', () => {
      render(
        <ProgressIndicator
          currentQuestion={10}
          totalQuestions={20}
        />
      );

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuenow', '10');
      expect(progressBar).toHaveAttribute('aria-valuemax', '20');
      
      const progressFill = screen.getByTestId('progress-fill');
      expect(progressFill).toHaveStyle('width: 50%');
    });

    it('does not display batch label when no batch info provided', () => {
      render(
        <ProgressIndicator
          currentQuestion={1}
          totalQuestions={10}
        />
      );

      expect(screen.queryByText(/Batch/)).not.toBeInTheDocument();
    });
  });

  describe('Batch mode', () => {
    const mockBatchInfo: BatchInfo = {
      batchNumber: 2,
      startIndex: 50,
      endIndex: 99,
      questionCount: 50,
      label: '51-100'
    };

    it('displays batch-relative progress text with batch info', () => {
      render(
        <ProgressIndicator
          currentQuestion={15}
          totalQuestions={50}
          batchInfo={mockBatchInfo}
        />
      );

      expect(screen.getByText('Question 15 of 50')).toBeInTheDocument();
    });

    it('displays batch label when batch info is provided', () => {
      render(
        <ProgressIndicator
          currentQuestion={1}
          totalQuestions={50}
          batchInfo={mockBatchInfo}
        />
      );

      expect(screen.getByText('Batch 2 (51-100)')).toBeInTheDocument();
    });

    it('calculates progress based on batch boundaries', () => {
      render(
        <ProgressIndicator
          currentQuestion={25}
          totalQuestions={50}
          batchInfo={mockBatchInfo}
        />
      );

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuenow', '25');
      expect(progressBar).toHaveAttribute('aria-valuemax', '50');
      
      const progressFill = screen.getByTestId('progress-fill');
      expect(progressFill).toHaveStyle('width: 50%');
    });

    it('handles final batch with fewer than 50 questions', () => {
      const finalBatchInfo: BatchInfo = {
        batchNumber: 6,
        startIndex: 250,
        endIndex: 269,
        questionCount: 20,
        label: '251-270'
      };

      render(
        <ProgressIndicator
          currentQuestion={10}
          totalQuestions={20}
          batchInfo={finalBatchInfo}
        />
      );

      expect(screen.getByText('Question 10 of 20')).toBeInTheDocument();
      expect(screen.getByText('Batch 6 (251-270)')).toBeInTheDocument();
      
      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuemax', '20');
      
      const progressFill = screen.getByTestId('progress-fill');
      expect(progressFill).toHaveStyle('width: 50%');
    });

    it('includes batch info in aria-valuetext for accessibility', () => {
      render(
        <ProgressIndicator
          currentQuestion={5}
          totalQuestions={50}
          batchInfo={mockBatchInfo}
        />
      );

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute(
        'aria-valuetext', 
        'Batch 2 (51-100): Question 5 of 50'
      );
    });

    it('sets aria-describedby when batch label is present', () => {
      render(
        <ProgressIndicator
          currentQuestion={1}
          totalQuestions={50}
          batchInfo={mockBatchInfo}
        />
      );

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-describedby', 'batch-label');
    });
  });

  describe('Edge cases', () => {
    it('handles first question in batch correctly', () => {
      const batchInfo: BatchInfo = {
        batchNumber: 1,
        startIndex: 0,
        endIndex: 49,
        questionCount: 50,
        label: '1-50'
      };

      render(
        <ProgressIndicator
          currentQuestion={1}
          totalQuestions={50}
          batchInfo={batchInfo}
        />
      );

      expect(screen.getByText('Question 1 of 50')).toBeInTheDocument();
      
      const progressFill = screen.getByTestId('progress-fill');
      expect(progressFill).toHaveStyle('width: 2%');
    });

    it('handles last question in batch correctly', () => {
      const batchInfo: BatchInfo = {
        batchNumber: 1,
        startIndex: 0,
        endIndex: 49,
        questionCount: 50,
        label: '1-50'
      };

      render(
        <ProgressIndicator
          currentQuestion={50}
          totalQuestions={50}
          batchInfo={batchInfo}
        />
      );

      expect(screen.getByText('Question 50 of 50')).toBeInTheDocument();
      
      const progressFill = screen.getByTestId('progress-fill');
      expect(progressFill).toHaveStyle('width: 100%');
    });

    it('handles null batch info gracefully', () => {
      render(
        <ProgressIndicator
          currentQuestion={5}
          totalQuestions={20}
          batchInfo={null}
        />
      );

      expect(screen.getByText('Question 5 of 20')).toBeInTheDocument();
      expect(screen.queryByText(/Batch/)).not.toBeInTheDocument();
    });
  });
});