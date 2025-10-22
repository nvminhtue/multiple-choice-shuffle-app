import type { ShuffledAnswer } from "../types";
import styles from "./AnswerButton.module.css";

interface AnswerButtonProps {
  answer: ShuffledAnswer;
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
    const displayKey = answer.displayKey || answer.key;
    let label = `Option ${displayKey.toUpperCase()}: ${answer.text}`;
    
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
        {(answer.displayKey || answer.key).toUpperCase()}
      </span>
      <span className={styles.answerText}>{answer.text}</span>
    </button>
  );
}
