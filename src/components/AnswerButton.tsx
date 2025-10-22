import React from "react";
import type { AnswerKey } from "../types";
import styles from "./AnswerButton.module.css";

interface Answer {
  key: AnswerKey;
  text: string;
  isCorrect: boolean;
}

interface AnswerButtonProps {
  answer: Answer;
  isSelected: boolean;
  isDisabled: boolean;
  onClick: () => void;
  tabIndex?: number;
  ariaDescribedBy?: string;
}

export function AnswerButton({
  answer,
  isSelected,
  isDisabled,
  onClick,
  tabIndex,
  ariaDescribedBy,
}: AnswerButtonProps) {
  const getButtonClass = () => {
    let className = styles.answerButton;

    if (isSelected) {
      className += ` ${styles.selected}`;
    }

    if (isDisabled) {
      className += ` ${styles.disabled}`;

      // Show correct/incorrect state when disabled (during feedback)
      if (isSelected && !answer.isCorrect) {
        className += ` ${styles.incorrect}`;
      } else if (answer.isCorrect) {
        className += ` ${styles.correct}`;
      }
    }

    return className;
  };

  const getAriaLabel = () => {
    let label = `Option ${answer.key.toUpperCase()}: ${answer.text}`;
    
    if (isDisabled && isSelected && !answer.isCorrect) {
      label += " - Incorrect answer";
    } else if (isDisabled && answer.isCorrect) {
      label += " - Correct answer";
    } else if (isSelected) {
      label += " - Selected";
    }
    
    return label;
  };

  return (
    <button
      type="button"
      className={getButtonClass()}
      onClick={onClick}
      disabled={isDisabled}
      aria-pressed={isSelected}
      aria-label={getAriaLabel()}
      aria-describedby={ariaDescribedBy}
      tabIndex={tabIndex}
      role="radio"
      aria-checked={isSelected}
    >
      <span className={styles.answerKey} aria-hidden="true">
        {answer.key.toUpperCase()}
      </span>
      <span className={styles.answerText}>{answer.text}</span>
    </button>
  );
}
