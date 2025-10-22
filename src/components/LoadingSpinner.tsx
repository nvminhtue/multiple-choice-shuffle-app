"use client";

import React from "react";
import styles from "./LoadingSpinner.module.css";

interface LoadingSpinnerProps {
  message?: string;
  size?: "small" | "medium" | "large";
  className?: string;
}

export function LoadingSpinner({ 
  message = "Loading...", 
  size = "medium",
  className = ""
}: LoadingSpinnerProps) {
  return (
    <div 
      className={`${styles.container} ${styles[size]} ${className}`}
      role="status"
      aria-live="polite"
      aria-label={message}
    >
      <div className={styles.spinner} aria-hidden="true"></div>
      <span className={styles.message}>{message}</span>
    </div>
  );
}