import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BatchSelector } from '../BatchSelector';
import type { BatchInfo } from '../../types/quiz';

// Mock CSS modules
vi.mock('../BatchSelector.module.css', () => ({
  default: {
    container: 'container',
    header: 'header',
    title: 'title',
    subtitle: 'subtitle',
    totalQuestions: 'totalQuestions',
    singleBatchNotice: 'singleBatchNotice',
    batchGrid: 'batchGrid',
    batchCard: 'batchCard',
    disabled: 'disabled',
    batchNumber: 'batchNumber',
    batchRange: 'batchRange',
    batchCount: 'batchCount',
    loadingOverlay: 'loadingOverlay',
    spinner: 'spinner',
    footer: 'footer',
    instructions: 'instructions',
    emptyState: 'emptyState',
  },
}));

describe('BatchSelector', () => {
  const mockOnBatchSelect = vi.fn();

  // Sample batch data for testing
  const sampleBatches: BatchInfo[] = [
    {
      batchNumber: 1,
      startIndex: 0,
      endIndex: 49,
      questionCount: 50,
      label: '1-50',
    },
    {
      batchNumber: 2,
      startIndex: 50,
      endIndex: 99,
      questionCount: 50,
      label: '51-100',
    },
    {
      batchNumber: 3,
      startIndex: 100,
      endIndex: 149,
      questionCount: 50,
      label: '101-150',
    },
  ];

  const singleBatch: BatchInfo[] = [
    {
      batchNumber: 1,
      startIndex: 0,
      endIndex: 29,
      questionCount: 30,
      label: '1-30',
    },
  ];

  const partialLastBatch: BatchInfo[] = [
    ...sampleBatches,
    {
      batchNumber: 4,
      startIndex: 150,
      endIndex: 169,
      questionCount: 20,
      label: '151-170',
    },
  ];

  beforeEach(() => {
    mockOnBatchSelect.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  describe('Basic Rendering', () => {
    it('renders the component with correct title and subtitle', () => {
      render(
        <BatchSelector
          batches={sampleBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={150}
        />
      );

      expect(screen.getByRole('heading', { name: /select question batch/i })).toBeInTheDocument();
      expect(screen.getByText(/choose a batch of questions to practice/i)).toBeInTheDocument();
      expect(screen.getByText('Total Questions:')).toBeInTheDocument();
      expect(screen.getByText('150')).toBeInTheDocument();
    });

    it('renders all batch cards with correct information', () => {
      render(
        <BatchSelector
          batches={sampleBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={150}
        />
      );

      // Check that all batches are rendered
      expect(screen.getByText('Batch 1')).toBeInTheDocument();
      expect(screen.getByText('Batch 2')).toBeInTheDocument();
      expect(screen.getByText('Batch 3')).toBeInTheDocument();

      // Check question ranges
      expect(screen.getByText('Questions 1-50')).toBeInTheDocument();
      expect(screen.getByText('Questions 51-100')).toBeInTheDocument();
      expect(screen.getByText('Questions 101-150')).toBeInTheDocument();

      // Check question counts
      expect(screen.getAllByText('50 questions')).toHaveLength(3);
    });

    it('renders batch cards with correct ARIA labels', () => {
      render(
        <BatchSelector
          batches={sampleBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={150}
        />
      );

      expect(screen.getByLabelText('Batch 1: Questions 1-50 (50 questions). Use arrow keys to navigate, Enter or Space to select.')).toBeInTheDocument();
      expect(screen.getByLabelText('Batch 2: Questions 51-100 (50 questions). Use arrow keys to navigate, Enter or Space to select.')).toBeInTheDocument();
      expect(screen.getByLabelText('Batch 3: Questions 101-150 (50 questions). Use arrow keys to navigate, Enter or Space to select.')).toBeInTheDocument();
    });
  });

  describe('Batch Selection', () => {
    it('calls onBatchSelect when a batch card is clicked', async () => {
      const user = userEvent.setup();
      
      render(
        <BatchSelector
          batches={sampleBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={150}
        />
      );

      const batch1Button = screen.getByLabelText('Batch 1: Questions 1-50 (50 questions). Use arrow keys to navigate, Enter or Space to select.');
      await user.click(batch1Button);

      expect(mockOnBatchSelect).toHaveBeenCalledTimes(1);
      expect(mockOnBatchSelect).toHaveBeenCalledWith(sampleBatches[0]);
    });

    it('calls onBatchSelect when Enter key is pressed on a batch card', async () => {
      const user = userEvent.setup();
      
      render(
        <BatchSelector
          batches={sampleBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={150}
        />
      );

      const batch2Button = screen.getByLabelText('Batch 2: Questions 51-100 (50 questions). Use arrow keys to navigate, Enter or Space to select.');
      batch2Button.focus();
      await user.keyboard('{Enter}');

      expect(mockOnBatchSelect).toHaveBeenCalledTimes(1);
      expect(mockOnBatchSelect).toHaveBeenCalledWith(sampleBatches[1]);
    });

    it('calls onBatchSelect when Space key is pressed on a batch card', async () => {
      const user = userEvent.setup();
      
      render(
        <BatchSelector
          batches={sampleBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={150}
        />
      );

      const batch3Button = screen.getByLabelText('Batch 3: Questions 101-150 (50 questions). Use arrow keys to navigate, Enter or Space to select.');
      batch3Button.focus();
      await user.keyboard(' ');

      expect(mockOnBatchSelect).toHaveBeenCalledTimes(1);
      expect(mockOnBatchSelect).toHaveBeenCalledWith(sampleBatches[2]);
    });

    it('does not call onBatchSelect for other keys', async () => {
      const user = userEvent.setup();
      
      render(
        <BatchSelector
          batches={sampleBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={150}
        />
      );

      const batch1Button = screen.getByLabelText('Batch 1: Questions 1-50 (50 questions). Use arrow keys to navigate, Enter or Space to select.');
      batch1Button.focus();
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Escape}');
      await user.keyboard('a');

      expect(mockOnBatchSelect).not.toHaveBeenCalled();
    });
  });

  describe('Loading State', () => {
    it('disables batch cards when loading', () => {
      render(
        <BatchSelector
          batches={sampleBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={150}
          isLoading={true}
        />
      );

      const batchButtons = screen.getAllByRole('gridcell');
      batchButtons.forEach(button => {
        expect(button).toBeDisabled();
      });
    });

    it('does not call onBatchSelect when loading and clicked', async () => {
      const user = userEvent.setup();
      
      render(
        <BatchSelector
          batches={sampleBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={150}
          isLoading={true}
        />
      );

      const batch1Button = screen.getByLabelText('Batch 1: Questions 1-50 (50 questions). Use arrow keys to navigate, Enter or Space to select.');
      await user.click(batch1Button);

      expect(mockOnBatchSelect).not.toHaveBeenCalled();
    });

    it('shows loading spinners when loading', () => {
      render(
        <BatchSelector
          batches={sampleBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={150}
          isLoading={true}
        />
      );

      // Check that loading overlays are present (they have aria-hidden="true")
      const loadingOverlays = document.querySelectorAll('[aria-hidden="true"]');
      expect(loadingOverlays).toHaveLength(sampleBatches.length);
    });
  });

  describe('Edge Cases', () => {
    it('renders empty state when no batches are provided', () => {
      render(
        <BatchSelector
          batches={[]}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={0}
        />
      );

      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(screen.getByText('No Questions Available')).toBeInTheDocument();
      expect(screen.getByText('There are no quiz questions to display at this time.')).toBeInTheDocument();
    });

    it('handles single batch with fewer than 50 questions', () => {
      render(
        <BatchSelector
          batches={singleBatch}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={30}
        />
      );

      expect(screen.getByText('Batch 1')).toBeInTheDocument();
      expect(screen.getByText('Questions 1-30')).toBeInTheDocument();
      expect(screen.getByText('30 questions')).toBeInTheDocument();
      expect(screen.getByText(/this quiz has 30 questions and will proceed directly/i)).toBeInTheDocument();
    });

    it('handles batches with partial last batch', () => {
      render(
        <BatchSelector
          batches={partialLastBatch}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={170}
        />
      );

      // Check that the last batch shows correct count
      expect(screen.getByText('Questions 151-170')).toBeInTheDocument();
      expect(screen.getByText('20 questions')).toBeInTheDocument();
      expect(screen.getByText('Total Questions:')).toBeInTheDocument();
      expect(screen.getByText('170')).toBeInTheDocument();
    });

    it('handles singular question count correctly', () => {
      const singleQuestionBatch: BatchInfo[] = [
        {
          batchNumber: 1,
          startIndex: 0,
          endIndex: 0,
          questionCount: 1,
          label: '1-1',
        },
      ];

      render(
        <BatchSelector
          batches={singleQuestionBatch}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={1}
        />
      );

      expect(screen.getByText('1 question')).toBeInTheDocument();
      expect(screen.getByText(/this quiz has 1 question and will proceed directly/i)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA roles and labels', () => {
      render(
        <BatchSelector
          batches={sampleBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={150}
        />
      );

      // Check main container has role="main"
      expect(screen.getByRole('main')).toBeInTheDocument();

      // Check grid has proper role and label
      const grid = screen.getByRole('grid');
      expect(grid).toBeInTheDocument();
      expect(grid).toHaveAttribute('aria-label', 'Available question batches');

      // Check that batch cards have gridcell role
      const gridCells = screen.getAllByRole('gridcell');
      expect(gridCells).toHaveLength(sampleBatches.length);
    });

    it('has live regions for dynamic content', () => {
      render(
        <BatchSelector
          batches={sampleBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={150}
        />
      );

      // Check that total questions has aria-live
      const totalQuestions = screen.getByText('Total Questions:');
      expect(totalQuestions.closest('[aria-live="polite"]')).toBeInTheDocument();
    });

    it('maintains focus management', async () => {
      const user = userEvent.setup();
      
      render(
        <BatchSelector
          batches={sampleBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={150}
        />
      );

      const batch1Button = screen.getByLabelText('Batch 1: Questions 1-50 (50 questions). Use arrow keys to navigate, Enter or Space to select.');
      
      // Focus should work properly
      await user.tab();
      expect(batch1Button).toHaveFocus();
    });
  });

  describe('Component Integration', () => {
    it('works with realistic batch data from calculateBatches', () => {
      // Simulate data that would come from calculateBatches function
      const realisticBatches: BatchInfo[] = [
        {
          batchNumber: 1,
          startIndex: 0,
          endIndex: 49,
          questionCount: 50,
          label: '1-50',
        },
        {
          batchNumber: 2,
          startIndex: 50,
          endIndex: 99,
          questionCount: 50,
          label: '51-100',
        },
        {
          batchNumber: 3,
          startIndex: 100,
          endIndex: 124,
          questionCount: 25,
          label: '101-125',
        },
      ];

      render(
        <BatchSelector
          batches={realisticBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={125}
        />
      );

      expect(screen.getByText('Batch 1')).toBeInTheDocument();
      expect(screen.getByText('Batch 2')).toBeInTheDocument();
      expect(screen.getByText('Batch 3')).toBeInTheDocument();
      expect(screen.getByText('25 questions')).toBeInTheDocument();
    });

    it('handles rapid successive clicks gracefully', async () => {
      const user = userEvent.setup();
      
      render(
        <BatchSelector
          batches={sampleBatches}
          onBatchSelect={mockOnBatchSelect}
          totalQuestions={150}
        />
      );

      const batch1Button = screen.getByLabelText('Batch 1: Questions 1-50 (50 questions). Use arrow keys to navigate, Enter or Space to select.');
      
      // Simulate rapid clicks
      await user.click(batch1Button);
      await user.click(batch1Button);
      await user.click(batch1Button);

      // Should be called for each click
      expect(mockOnBatchSelect).toHaveBeenCalledTimes(3);
      expect(mockOnBatchSelect).toHaveBeenCalledWith(sampleBatches[0]);
    });
  });
});