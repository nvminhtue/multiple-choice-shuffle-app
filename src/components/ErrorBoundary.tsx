"use client";

import React, { Component, ReactNode } from "react";
import styles from "./ErrorBoundary.module.css";

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    // Update state so the next render will show the fallback UI
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log the error for debugging
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    
    this.setState({
      error,
      errorInfo,
    });

    // Call the optional error handler
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  handleRetry = () => {
    // Reset the error boundary state
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error UI
      return (
        <div className={styles.errorBoundary} role="alert">
          <div className={styles.errorContent}>
            <h2 className={styles.errorTitle}>Something went wrong</h2>
            <p className={styles.errorMessage}>
              An unexpected error occurred while running the quiz application.
            </p>
            
            {this.state.error && (
              <details className={styles.errorDetails}>
                <summary className={styles.errorSummary}>
                  Technical Details (Click to expand)
                </summary>
                <div className={styles.errorStack}>
                  <strong>Error:</strong> {this.state.error.message}
                  {this.state.error.stack && (
                    <pre className={styles.stackTrace}>
                      {this.state.error.stack}
                    </pre>
                  )}
                </div>
              </details>
            )}

            <div className={styles.errorActions}>
              <button
                className={styles.retryButton}
                onClick={this.handleRetry}
                type="button"
              >
                Try Again
              </button>
              <button
                className={styles.reloadButton}
                onClick={() => window.location.reload()}
                type="button"
              >
                Reload Page
              </button>
            </div>

            <p className={styles.errorHelp}>
              If this problem persists, please try refreshing the page or contact support.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}