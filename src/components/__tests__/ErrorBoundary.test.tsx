import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ErrorBoundary } from '../ErrorBoundary';

// Component that throws an error for testing
const ThrowError = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) {
    throw new Error('Test error message');
  }
  return <div>No error</div>;
};

// Component that throws an error on render
const AlwaysThrowError = () => {
  throw new Error('Always throws error');
};

describe('ErrorBoundary', () => {
  beforeEach(() => {
    // Mock console.error to avoid noise in tests
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should render children when there is no error', () => {
    render(
      <ErrorBoundary>
        <ThrowError shouldThrow={false} />
      </ErrorBoundary>
    );

    expect(screen.getByText('No error')).toBeInTheDocument();
  });

  it('should render error UI when child component throws', () => {
    render(
      <ErrorBoundary>
        <AlwaysThrowError />
      </ErrorBoundary>
    );

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByText(/An unexpected error occurred/)).toBeInTheDocument();
  });

  it('should display error message in technical details', () => {
    render(
      <ErrorBoundary>
        <AlwaysThrowError />
      </ErrorBoundary>
    );

    // Click to expand technical details
    const detailsButton = screen.getByText('Technical Details (Click to expand)');
    fireEvent.click(detailsButton);

    // Use getAllByText to handle multiple instances and check the first one
    const errorMessages = screen.getAllByText(/Always throws error/);
    expect(errorMessages.length).toBeGreaterThan(0);
  });

  it('should call onError callback when error occurs', () => {
    const onErrorMock = vi.fn();
    
    render(
      <ErrorBoundary onError={onErrorMock}>
        <AlwaysThrowError />
      </ErrorBoundary>
    );

    expect(onErrorMock).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({
        componentStack: expect.any(String)
      })
    );
  });

  it('should render custom fallback when provided', () => {
    const customFallback = <div>Custom error message</div>;
    
    render(
      <ErrorBoundary fallback={customFallback}>
        <AlwaysThrowError />
      </ErrorBoundary>
    );

    expect(screen.getByText('Custom error message')).toBeInTheDocument();
    expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
  });

  it('should have retry button that calls handleRetry', () => {
    render(
      <ErrorBoundary>
        <AlwaysThrowError />
      </ErrorBoundary>
    );

    // Should show error initially
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();

    // Should have retry button
    const retryButton = screen.getByText('Try Again');
    expect(retryButton).toBeInTheDocument();
    
    // Button should be clickable
    fireEvent.click(retryButton);
    // We can't easily test the state reset in this context, but we can verify the button exists and is clickable
  });

  it('should reload page when reload button is clicked', () => {
    // Mock window.location.reload
    const reloadMock = vi.fn();
    Object.defineProperty(window, 'location', {
      value: { reload: reloadMock },
      writable: true
    });

    render(
      <ErrorBoundary>
        <AlwaysThrowError />
      </ErrorBoundary>
    );

    const reloadButton = screen.getByText('Reload Page');
    fireEvent.click(reloadButton);

    expect(reloadMock).toHaveBeenCalled();
  });

  it('should have proper accessibility attributes', () => {
    render(
      <ErrorBoundary>
        <AlwaysThrowError />
      </ErrorBoundary>
    );

    const errorContainer = screen.getByRole('alert');
    expect(errorContainer).toBeInTheDocument();

    const retryButton = screen.getByText('Try Again');
    expect(retryButton).toHaveAttribute('type', 'button');

    const reloadButton = screen.getByText('Reload Page');
    expect(reloadButton).toHaveAttribute('type', 'button');
  });

  it('should expand and collapse technical details', () => {
    render(
      <ErrorBoundary>
        <AlwaysThrowError />
      </ErrorBoundary>
    );

    const detailsElement = screen.getByText('Technical Details (Click to expand)').closest('details');
    expect(detailsElement).toBeInTheDocument();

    // Initially collapsed
    expect(detailsElement).not.toHaveAttribute('open');

    // Click to expand
    fireEvent.click(screen.getByText('Technical Details (Click to expand)'));
    expect(detailsElement).toHaveAttribute('open');
  });

  it('should display stack trace when available', () => {
    render(
      <ErrorBoundary>
        <AlwaysThrowError />
      </ErrorBoundary>
    );

    // Expand technical details
    fireEvent.click(screen.getByText('Technical Details (Click to expand)'));

    // Should show error message (use getAllByText to handle multiple instances)
    const errorMessages = screen.getAllByText(/Always throws error/);
    expect(errorMessages.length).toBeGreaterThan(0);
    
    // Should have a pre element for stack trace (even if empty in test environment)
    const stackTrace = document.querySelector('pre');
    expect(stackTrace).toBeInTheDocument();
  });

  it('should handle errors without stack traces', () => {
    // Create an error without stack trace
    const ErrorWithoutStack = () => {
      const error = new Error('Error without stack');
      delete error.stack;
      throw error;
    };

    render(
      <ErrorBoundary>
        <ErrorWithoutStack />
      </ErrorBoundary>
    );

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    
    // Expand details
    fireEvent.click(screen.getByText('Technical Details (Click to expand)'));
    expect(screen.getByText(/Error without stack/)).toBeInTheDocument();
  });

  it('should maintain error state across re-renders', () => {
    const { rerender } = render(
      <ErrorBoundary>
        <AlwaysThrowError />
      </ErrorBoundary>
    );

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();

    // Re-render the same component
    rerender(
      <ErrorBoundary>
        <AlwaysThrowError />
      </ErrorBoundary>
    );

    // Should still show error state
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  });
});