import type { AnswerKey, QuizQuestion, ShuffledAnswer } from "../types/quiz";

/**
 * Validation error details for quiz questions
 */
export interface ValidationError {
  field: string;
  message: string;
  questionIndex?: number;
}

/**
 * Validates a quiz question object to ensure it has the required structure
 * @param question - The question object to validate
 * @param questionIndex - Optional index for error reporting
 * @returns object with validation result and any errors
 */
export function validateQuizQuestion(
  question: unknown,
  questionIndex?: number,
): { isValid: boolean; errors: ValidationError[] } {
  const errors: ValidationError[] = [];
  const indexPrefix = questionIndex !== undefined ? `Question ${questionIndex + 1}: ` : "";

  if (!question || typeof question !== "object") {
    errors.push({
      field: "question",
      message: `${indexPrefix}Question must be an object`,
      questionIndex,
    });
    return { isValid: false, errors };
  }

  const q = question as Record<string, unknown>;

  // Check if question field exists and is a string
  if (!q.question) {
    errors.push({
      field: "question",
      message: `${indexPrefix}Missing required field 'question'`,
      questionIndex,
    });
  } else if (typeof q.question !== "string") {
    errors.push({
      field: "question",
      message: `${indexPrefix}Field 'question' must be a string`,
      questionIndex,
    });
  } else if (q.question.trim().length === 0) {
    errors.push({
      field: "question",
      message: `${indexPrefix}Question text cannot be empty`,
      questionIndex,
    });
  }

  // Check if answers object exists and has all required keys
  if (!q.answers) {
    errors.push({
      field: "answers",
      message: `${indexPrefix}Missing required field 'answers'`,
      questionIndex,
    });
  } else if (typeof q.answers !== "object" || q.answers === null) {
    errors.push({
      field: "answers",
      message: `${indexPrefix}Field 'answers' must be an object`,
      questionIndex,
    });
  } else {
    const answers = q.answers as Record<string, unknown>;
    const requiredAnswerKeys: AnswerKey[] = ["a", "b", "c", "d"];

    for (const key of requiredAnswerKeys) {
      if (!answers[key]) {
        errors.push({
          field: `answers.${key}`,
          message: `${indexPrefix}Missing required answer option '${key}'`,
          questionIndex,
        });
      } else if (typeof answers[key] !== "string") {
        errors.push({
          field: `answers.${key}`,
          message: `${indexPrefix}Answer option '${key}' must be a string`,
          questionIndex,
        });
      } else if ((answers[key] as string).trim().length === 0) {
        errors.push({
          field: `answers.${key}`,
          message: `${indexPrefix}Answer option '${key}' cannot be empty`,
          questionIndex,
        });
      }
    }

    // Check for duplicate answer texts
    const answerTexts = requiredAnswerKeys
      .map(key => answers[key])
      .filter(text => typeof text === "string" && text.trim().length > 0);

    const uniqueTexts = new Set(answerTexts.map(text => (text as string).trim().toLowerCase()));
    if (answerTexts.length > 0 && uniqueTexts.size !== answerTexts.length) {
      errors.push({
        field: "answers",
        message: `${indexPrefix}Answer options must be unique (case-insensitive)`,
        questionIndex,
      });
    }
  }

  // Check if result field exists and is a valid answer key
  if (!q.result) {
    errors.push({
      field: "result",
      message: `${indexPrefix}Missing required field 'result'`,
      questionIndex,
    });
  } else {
    const requiredAnswerKeys: AnswerKey[] = ["a", "b", "c", "d"];
    if (!requiredAnswerKeys.includes(q.result as AnswerKey)) {
      errors.push({
        field: "result",
        message: `${indexPrefix}Field 'result' must be one of: ${requiredAnswerKeys.join(", ")}`,
        questionIndex,
      });
    }
  }

  return { isValid: errors.length === 0, errors };
}

/**
 * Validates an array of quiz questions
 * @param data - Data to validate as quiz questions array
 * @returns object with validation result and any errors
 */
export function validateQuizData(
  data: unknown,
): { isValid: boolean; errors: ValidationError[]; questions?: QuizQuestion[] } {
  const errors: ValidationError[] = [];

  // Check if data is an array
  if (!Array.isArray(data)) {
    errors.push({
      field: "root",
      message: "Quiz data must be an array of questions",
    });
    return { isValid: false, errors };
  }

  // Check if array is not empty
  if (data.length === 0) {
    errors.push({
      field: "root",
      message: "Quiz must contain at least one question",
    });
    return { isValid: false, errors };
  }

  // Check maximum number of questions (reasonable limit)
  if (data.length > 500) {
    errors.push({
      field: "root",
      message: "Quiz cannot contain more than 500 questions",
    });
    return { isValid: false, errors };
  }

  // Validate each question
  const allErrors: ValidationError[] = [];
  const validQuestions: QuizQuestion[] = [];

  for (let i = 0; i < data.length; i++) {
    const validation = validateQuizQuestion(data[i], i);
    if (validation.isValid) {
      validQuestions.push(data[i] as QuizQuestion);
    } else {
      allErrors.push(...validation.errors);
    }
  }

  // If we have any validation errors, return them
  if (allErrors.length > 0) {
    return { isValid: false, errors: allErrors };
  }

  return { isValid: true, errors: [], questions: validQuestions };
}

/**
 * Fisher-Yates shuffle algorithm implementation
 * @param array - Array to shuffle
 * @returns A new shuffled array
 */
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Converts a question's answers object to a shuffled array of answer options
 * @param question - The quiz question containing answers and correct result
 * @returns Array of shuffled answers with correct answer identification and alphabetical display keys
 */
export function shuffleAnswers(question: QuizQuestion): ShuffledAnswer[] {
  const answerKeys: AnswerKey[] = ["a", "b", "c", "d"];

  // Create array of answer objects with original keys
  const answers: ShuffledAnswer[] = answerKeys.map((key) => ({
    key,
    text: question.answers[key],
    isCorrect: key === question.result,
  }));

  // Shuffle the array
  const shuffledAnswers = shuffleArray(answers);

  // Keep original keys for validation, but add display keys for UI
  return shuffledAnswers.map((answer, index) => ({
    key: answer.key, // Keep original key for validation
    text: answer.text,
    isCorrect: answer.isCorrect,
    displayKey: answerKeys[index], // Add display key for UI (a, b, c, d in order)
  }));
}

/**
 * Loads quiz data from a JSON file or API endpoint
 * @param source - Path to JSON file or URL to fetch data from
 * @returns Promise that resolves to validated quiz questions
 * @throws Error if data loading or validation fails
 */
export async function loadQuizData(source: string): Promise<QuizQuestion[]> {
  // Validate source parameter
  if (!source || typeof source !== "string" || source.trim().length === 0) {
    throw new Error("Quiz data source must be a non-empty string");
  }

  try {
    let data: unknown;
    let response: Response;

    // Check if source is a URL or file path
    if (source.startsWith("http://") || source.startsWith("https://")) {
      // Fetch from URL with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

      try {
        response = await fetch(source, {
          signal: controller.signal,
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
          }
        });
        clearTimeout(timeoutId);
      } catch (fetchError) {
        clearTimeout(timeoutId);
        if (fetchError instanceof Error && fetchError.name === 'AbortError') {
          throw new Error("Request timed out while loading quiz data");
        }
        throw new Error(`Network error while fetching quiz data: ${fetchError instanceof Error ? fetchError.message : 'Unknown error'}`);
      }
    } else {
      // Load from local file (for development/testing)
      try {
        response = await fetch(source);
      } catch (fetchError) {
        throw new Error(`Failed to load quiz data file: ${source}. Make sure the file exists and is accessible.`);
      }
    }

    // Check response status
    if (!response.ok) {
      if (response.status === 404) {
        throw new Error(`Quiz data not found at ${source}. Please check the file path or URL.`);
      } else if (response.status === 403) {
        throw new Error(`Access denied to quiz data at ${source}. Please check permissions.`);
      } else if (response.status >= 500) {
        throw new Error(`Server error while loading quiz data: ${response.status} ${response.statusText}`);
      } else {
        throw new Error(`Failed to load quiz data: ${response.status} ${response.statusText}`);
      }
    }

    // Parse JSON with error handling
    try {
      const text = await response.text();
      if (!text || text.trim().length === 0) {
        throw new Error("Quiz data file is empty");
      }
      data = JSON.parse(text);
    } catch (parseError) {
      if (parseError instanceof SyntaxError) {
        throw new Error(`Invalid JSON format in quiz data: ${parseError.message}`);
      }
      throw new Error(`Failed to parse quiz data: ${parseError instanceof Error ? parseError.message : 'Unknown parsing error'}`);
    }

    // Validate the loaded data
    const validation = validateQuizData(data);
    if (!validation.isValid) {
      const errorMessages = validation.errors.map(error => error.message).join('\n');
      throw new Error(`Invalid quiz data format:\n${errorMessages}`);
    }

    if (!validation.questions || validation.questions.length === 0) {
      throw new Error("No valid questions found in quiz data");
    }

    return validation.questions;
  } catch (error) {
    // Re-throw our custom errors as-is, wrap others
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Unknown error occurred while loading quiz data");
  }
}

/**
 * Formats validation errors into a user-friendly message
 * @param errors - Array of validation errors
 * @returns Formatted error message string
 */
export function formatValidationErrors(errors: ValidationError[]): string {
  if (errors.length === 0) {
    return "Unknown validation error occurred";
  }

  if (errors.length === 1) {
    return errors[0].message;
  }

  // Group errors by question if applicable
  const questionErrors = new Map<number, ValidationError[]>();
  const generalErrors: ValidationError[] = [];

  for (const error of errors) {
    if (error.questionIndex !== undefined) {
      if (!questionErrors.has(error.questionIndex)) {
        questionErrors.set(error.questionIndex, []);
      }
      questionErrors.get(error.questionIndex)!.push(error);
    } else {
      generalErrors.push(error);
    }
  }

  const messages: string[] = [];

  // Add general errors first
  if (generalErrors.length > 0) {
    messages.push(...generalErrors.map(error => error.message));
  }

  // Add question-specific errors
  if (questionErrors.size > 0) {
    const sortedQuestions = Array.from(questionErrors.keys()).sort((a, b) => a - b);
    for (const questionIndex of sortedQuestions) {
      const questionErrs = questionErrors.get(questionIndex)!;
      messages.push(...questionErrs.map(error => error.message));
    }
  }

  // Limit the number of errors shown to avoid overwhelming the user
  const maxErrors = 5;
  if (messages.length > maxErrors) {
    const remainingCount = messages.length - maxErrors;
    return messages.slice(0, maxErrors).join('\n') + `\n... and ${remainingCount} more error${remainingCount > 1 ? 's' : ''}`;
  }

  return messages.join('\n');
}

/**
 * Loads the default sample quiz data
 * @returns Promise that resolves to the sample quiz questions
 */
export async function loadSampleQuizData(): Promise<QuizQuestion[]> {
  // Try to load the main database first, fallback to sample data
  try {
    return await loadQuizData("/questions_with_answers.json");
  } catch (error) {
    console.warn("Could not load main question database, falling back to sample data:", error);
    return loadQuizData("/sampleQuiz.json");
  }
}
