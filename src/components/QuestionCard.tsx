import { useState, useEffect } from "react";
import type { QuizQuestion, ShuffledAnswer } from "../types";
import { shuffleAnswers } from "../utils/quizUtils";
import { AnswerButton } from "./AnswerButton";
import styles from "./QuestionCard.module.css";

interface QuestionCardProps {
  question: QuizQuestion;
  onAnswerSelect: (answerKey: string) => void;
  selectedAnswer: string | null;
  showFeedback: boolean;
}

export function QuestionCard({
  question,
  onAnswerSelect,
  selectedAnswer,
  showFeedback,
}: QuestionCardProps) {
  const [shuffledAnswers, setShuffledAnswers] = useState<ShuffledAnswer[]>([]);

  // Shuffle answers when question changes
  useEffect(() => {
    setShuffledAnswers(shuffleAnswers(question));
  }, [question]);

  const handleAnswerClick = (answerKey: string) => {
    if (!showFeedback) {
      onAnswerSelect(answerKey);
    }
  };

  return (
    <section 
      className={styles.questionCard}
      aria-labelledby="current-question"
      role="group"
    >
      <div className={styles.questionText}>
        <h2 id="current-question">{question.question}</h2>
      </div>
      
      <fieldset className={styles.answersGrid}>
        <legend className="sr-only">
          Choose your answer from the options below
        </legend>
        {shuffledAnswers.map((answer, index) => (
          <AnswerButton
            key={answer.key}
            answer={answer}
            isSelected={selectedAnswer === answer.key}
            isDisabled={showFeedback}
            onClick={() => handleAnswerClick(answer.key)}
            tabIndex={showFeedback ? -1 : 0}
            ariaDescribedBy={showFeedback ? "feedback-region" : undefined}
          />
        ))}
      </fieldset>
    </section>
  );
}