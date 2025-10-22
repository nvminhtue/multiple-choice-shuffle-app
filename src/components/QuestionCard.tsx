import React from "react";
import type { QuizQuestion, AnswerKey } from "../types";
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
  const handleAnswerClick = (answerKey: string) => {
    if (!showFeedback) {
      onAnswerSelect(answerKey);
    }
  };

  // Create answers array in original order (a, b, c, d)
  const answerKeys: AnswerKey[] = ["a", "b", "c", "d"];
  const answers = answerKeys.map((key) => ({
    key,
    text: question.answers[key],
    isCorrect: key === question.result,
  }));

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
        {answers.map((answer) => (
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