import { QuizApp } from "../components/QuizApp";
import { ErrorBoundary } from "../components/ErrorBoundary";

export default function Home() {
  return (
    <ErrorBoundary>
      <QuizApp />
    </ErrorBoundary>
  );
}
