import type { AnswerKey, QuizQuestion, BatchInfo, BatchState } from "../types/quiz";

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

// Memoization cache for batch calculations to improve performance
const batchCalculationCache = new Map<number, BatchInfo[]>();

/**
 * Safely calculates batches with fallback to single batch mode and memoization
 * @param totalQuestions - Total number of questions
 * @returns Array of BatchInfo objects, or single batch if calculation fails
 */
export function safeCalculateBatches(totalQuestions: number): BatchInfo[] {
  // Check cache first for performance optimization
  if (batchCalculationCache.has(totalQuestions)) {
    return batchCalculationCache.get(totalQuestions)!;
  }
  
  try {
    const batches = calculateBatches(totalQuestions);
    // Cache the result for future use
    batchCalculationCache.set(totalQuestions, batches);
    return batches;
  } catch (error) {
    console.warn("Batch calculation failed, falling back to single batch mode:", error);
    
    // Fallback: create a single batch containing all questions
    if (totalQuestions > 0) {
      const fallbackBatch = [{
        batchNumber: 1,
        startIndex: 0,
        endIndex: totalQuestions - 1,
        questionCount: totalQuestions,
        label: `1-${totalQuestions}`
      }];
      
      // Cache the fallback result too
      batchCalculationCache.set(totalQuestions, fallbackBatch);
      return fallbackBatch;
    }
    
    const emptyResult: BatchInfo[] = [];
    batchCalculationCache.set(totalQuestions, emptyResult);
    return emptyResult;
  }
}

// Cache for batch questions to avoid re-slicing arrays
const batchQuestionsCache = new Map<string, QuizQuestion[]>();

/**
 * Clears performance caches (useful for testing or memory management)
 */
export function clearPerformanceCaches(): void {
  batchCalculationCache.clear();
  batchQuestionsCache.clear();
}

/**
 * Safely loads batch questions with validation, fallback, and caching
 * @param allQuestions - Complete array of quiz questions
 * @param batch - BatchInfo object specifying which questions to extract
 * @returns Array of QuizQuestion objects for the specified batch
 */
export function safeLoadBatchQuestions(
  allQuestions: QuizQuestion[], 
  batch: BatchInfo
): QuizQuestion[] {
  // Create cache key based on batch info and questions length
  const cacheKey = `${batch.startIndex}-${batch.endIndex}-${allQuestions.length}`;
  
  // Check cache first for performance
  if (batchQuestionsCache.has(cacheKey)) {
    return batchQuestionsCache.get(cacheKey)!;
  }
  
  try {
    const batchQuestions = loadBatchQuestions(allQuestions, batch);
    // Cache the result for future use
    batchQuestionsCache.set(cacheKey, batchQuestions);
    return batchQuestions;
  } catch (error) {
    console.warn("Batch question loading failed, attempting fallback:", error);
    
    // Fallback: try to extract questions using basic array slicing with bounds checking
    if (Array.isArray(allQuestions) && allQuestions.length > 0 && batch) {
      const safeStartIndex = Math.max(0, Math.min(batch.startIndex || 0, allQuestions.length - 1));
      const safeEndIndex = Math.max(safeStartIndex, Math.min(batch.endIndex || safeStartIndex, allQuestions.length - 1));
      
      const fallbackQuestions = allQuestions.slice(safeStartIndex, safeEndIndex + 1);
      
      if (fallbackQuestions.length > 0) {
        console.warn(`Fallback successful: extracted ${fallbackQuestions.length} questions`);
        // Cache the fallback result too
        batchQuestionsCache.set(cacheKey, fallbackQuestions);
        return fallbackQuestions;
      }
    }
    
    // If all else fails, throw the original error
    throw error;
  }
}

/**
 * Validates batch state and provides recovery suggestions
 * @param batchState - Current batch state to validate
 * @param allQuestions - All available questions
 * @returns Validation result with suggestions for recovery
 */
export function validateBatchState(
  batchState: BatchState,
  allQuestions: QuizQuestion[]
): { isValid: boolean; errors: string[]; suggestions: string[] } {
  const errors: string[] = [];
  const suggestions: string[] = [];

  // Validate batch state structure
  if (!batchState || typeof batchState !== 'object') {
    errors.push("Batch state is missing or invalid");
    suggestions.push("Restart the quiz to reinitialize batch state");
    return { isValid: false, errors, suggestions };
  }

  // Validate available batches
  if (!Array.isArray(batchState.availableBatches)) {
    errors.push("Available batches list is missing or invalid");
    suggestions.push("Recalculate batches from question data");
  } else if (batchState.availableBatches.length === 0 && allQuestions.length > 0) {
    errors.push("No batches available despite having questions");
    suggestions.push("Recalculate batches or switch to single quiz mode");
  }

  // Validate selected batch if present
  if (batchState.selectedBatch) {
    const batch = batchState.selectedBatch;
    
    if (typeof batch.startIndex !== 'number' || batch.startIndex < 0) {
      errors.push("Selected batch has invalid start index");
      suggestions.push("Reselect a valid batch");
    }
    
    if (typeof batch.endIndex !== 'number' || batch.endIndex < batch.startIndex) {
      errors.push("Selected batch has invalid end index");
      suggestions.push("Reselect a valid batch");
    }
    
    if (batch.startIndex >= allQuestions.length || batch.endIndex >= allQuestions.length) {
      errors.push("Selected batch indices exceed available questions");
      suggestions.push("Recalculate batches or select a different batch");
    }
  }

  // Validate batch questions if batch is selected
  if (batchState.selectedBatch && Array.isArray(batchState.batchQuestions)) {
    if (batchState.batchQuestions.length === 0) {
      errors.push("Selected batch has no questions loaded");
      suggestions.push("Reload questions for the selected batch");
    } else if (batchState.batchQuestions.length !== batchState.selectedBatch.questionCount) {
      errors.push("Loaded batch questions count does not match expected count");
      suggestions.push("Reload questions for the selected batch");
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    suggestions
  };
}

/**
 * Calculates batch information from total question count
 * Divides questions into batches of 50, with the final batch containing remaining questions
 * @param totalQuestions - Total number of questions to divide into batches
 * @returns Array of BatchInfo objects representing available batches
 * @throws Error if input validation fails or batch calculation encounters issues
 */
export function calculateBatches(totalQuestions: number): BatchInfo[] {
  // Validate input type and value
  if (typeof totalQuestions !== 'number') {
    throw new Error("Total questions must be a number");
  }

  if (!Number.isFinite(totalQuestions)) {
    throw new Error("Total questions must be a finite number");
  }

  if (!Number.isInteger(totalQuestions)) {
    throw new Error("Total questions must be an integer");
  }

  if (totalQuestions < 0) {
    throw new Error("Total questions cannot be negative");
  }

  if (totalQuestions === 0) {
    return [];
  }

  // Set reasonable limits to prevent memory issues
  const MAX_QUESTIONS = 10000;
  if (totalQuestions > MAX_QUESTIONS) {
    throw new Error(`Total questions cannot exceed ${MAX_QUESTIONS}`);
  }

  const BATCH_SIZE = 50;
  const batches: BatchInfo[] = [];
  
  try {
    for (let i = 0; i < totalQuestions; i += BATCH_SIZE) {
      const startIndex = i;
      const endIndex = Math.min(i + BATCH_SIZE - 1, totalQuestions - 1);
      const questionCount = endIndex - startIndex + 1;
      
      // Validate calculated values
      if (startIndex < 0 || endIndex < 0 || questionCount <= 0) {
        throw new Error(`Invalid batch calculation: startIndex=${startIndex}, endIndex=${endIndex}, questionCount=${questionCount}`);
      }

      const batchNumber = Math.floor(i / BATCH_SIZE) + 1;
      const label = `${startIndex + 1}-${endIndex + 1}`;
      
      batches.push({
        batchNumber,
        startIndex,
        endIndex,
        questionCount,
        label
      });
    }
  } catch (error) {
    throw new Error(`Failed to calculate batches: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  // Validate the result
  if (batches.length === 0 && totalQuestions > 0) {
    throw new Error("Batch calculation failed: no batches were created despite having questions");
  }

  // Verify batch integrity
  const totalBatchQuestions = batches.reduce((sum, batch) => sum + batch.questionCount, 0);
  if (totalBatchQuestions !== totalQuestions) {
    throw new Error(`Batch calculation error: total batch questions (${totalBatchQuestions}) does not match input (${totalQuestions})`);
  }
  
  return batches;
}

/**
 * Extracts questions for a specific batch from the complete question array
 * @param allQuestions - Complete array of quiz questions
 * @param batch - BatchInfo object specifying which questions to extract
 * @returns Array of QuizQuestion objects for the specified batch
 * @throws Error if input validation fails or batch extraction encounters issues
 */
export function loadBatchQuestions(
  allQuestions: QuizQuestion[], 
  batch: BatchInfo
): QuizQuestion[] {
  // Validate allQuestions parameter
  if (!Array.isArray(allQuestions)) {
    throw new Error("allQuestions must be an array");
  }

  if (allQuestions.length === 0) {
    throw new Error("allQuestions array cannot be empty");
  }

  // Validate batch parameter
  if (!batch || typeof batch !== "object") {
    throw new Error("batch must be a valid BatchInfo object");
  }

  // Validate required batch properties
  const requiredBatchProps = ['startIndex', 'endIndex', 'questionCount', 'batchNumber', 'label'];
  for (const prop of requiredBatchProps) {
    if (!(prop in batch)) {
      throw new Error(`batch object is missing required property: ${prop}`);
    }
  }

  // Validate batch indices
  if (typeof batch.startIndex !== 'number' || !Number.isInteger(batch.startIndex) || batch.startIndex < 0) {
    throw new Error("batch.startIndex must be a non-negative integer");
  }

  if (typeof batch.endIndex !== 'number' || !Number.isInteger(batch.endIndex) || batch.endIndex < batch.startIndex) {
    throw new Error("batch.endIndex must be an integer >= batch.startIndex");
  }

  if (typeof batch.questionCount !== 'number' || !Number.isInteger(batch.questionCount) || batch.questionCount <= 0) {
    throw new Error("batch.questionCount must be a positive integer");
  }

  // Validate batch boundaries against available questions
  if (batch.startIndex >= allQuestions.length) {
    throw new Error(`batch.startIndex (${batch.startIndex}) is beyond the available questions (${allQuestions.length})`);
  }

  if (batch.endIndex >= allQuestions.length) {
    throw new Error(`batch.endIndex (${batch.endIndex}) is beyond the available questions (${allQuestions.length})`);
  }

  // Validate that the batch size matches the expected count
  const expectedCount = batch.endIndex - batch.startIndex + 1;
  if (batch.questionCount !== expectedCount) {
    throw new Error(`batch.questionCount (${batch.questionCount}) does not match calculated count (${expectedCount})`);
  }

  try {
    // Extract the questions for this batch
    const batchQuestions = allQuestions.slice(batch.startIndex, batch.endIndex + 1);
    
    // Validate the extracted questions
    if (batchQuestions.length === 0) {
      throw new Error("No questions were extracted from the batch");
    }

    if (batchQuestions.length !== batch.questionCount) {
      throw new Error(`Extracted ${batchQuestions.length} questions but expected ${batch.questionCount}`);
    }

    // Validate each extracted question
    for (let i = 0; i < batchQuestions.length; i++) {
      const question = batchQuestions[i];
      if (!question || typeof question !== 'object') {
        throw new Error(`Invalid question at batch index ${i}: question must be an object`);
      }

      // Basic validation of question structure
      if (!question.question || typeof question.question !== 'string') {
        throw new Error(`Invalid question at batch index ${i}: missing or invalid question text`);
      }

      if (!question.answers || typeof question.answers !== 'object') {
        throw new Error(`Invalid question at batch index ${i}: missing or invalid answers object`);
      }

      if (!question.result || typeof question.result !== 'string') {
        throw new Error(`Invalid question at batch index ${i}: missing or invalid result`);
      }
    }

    return batchQuestions;
  } catch (error) {
    throw new Error(`Failed to load batch questions: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
