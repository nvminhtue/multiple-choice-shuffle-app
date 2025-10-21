/**
 * Script to help parse the Word document and convert to JSON format
 * This script provides a template for manual conversion since the Word document
 * contains complex formatting that requires manual review for correct answers
 */

const fs = require('fs');
const path = require('path');

// Template for the expected JSON structure
const questionTemplate = {
  question: "What is the question text?",
  answers: {
    a: "Answer A text",
    b: "Answer B text", 
    c: "Answer C text",
    d: "Answer D text"
  },
  result: "a" // The key of the correct answer
};

// Function to validate question structure
function validateQuestion(question) {
  if (!question.question || typeof question.question !== 'string') {
    return false;
  }
  
  if (!question.answers || typeof question.answers !== 'object') {
    return false;
  }
  
  const requiredKeys = ['a', 'b', 'c', 'd'];
  for (const key of requiredKeys) {
    if (!question.answers[key] || typeof question.answers[key] !== 'string') {
      return false;
    }
  }
  
  if (!question.result || !requiredKeys.includes(question.result)) {
    return false;
  }
  
  return true;
}

// Function to create the final JSON database
function createQuestionDatabase(questions) {
  const validQuestions = questions.filter(validateQuestion);
  
  if (validQuestions.length !== questions.length) {
    console.warn(`Warning: ${questions.length - validQuestions.length} invalid questions were filtered out`);
  }
  
  return validQuestions;
}

// Sample questions array - this would be populated with the parsed data
const sampleQuestions = [
  {
    question: "Câu hỏi mẫu về đấu thầu?",
    answers: {
      a: "Đáp án A",
      b: "Đáp án B",
      c: "Đáp án C", 
      d: "Đáp án D"
    },
    result: "c"
  }
  // Add more questions here...
];

// Export the database
function exportDatabase(questions, filename = 'question-database.json') {
  const database = createQuestionDatabase(questions);
  const outputPath = path.join(__dirname, '..', 'public', filename);
  
  fs.writeFileSync(outputPath, JSON.stringify(database, null, 2), 'utf8');
  console.log(`Database exported to ${outputPath}`);
  console.log(`Total questions: ${database.length}`);
  
  return database;
}

module.exports = {
  questionTemplate,
  validateQuestion,
  createQuestionDatabase,
  exportDatabase,
  sampleQuestions
};

// If run directly, export sample data
if (require.main === module) {
  exportDatabase(sampleQuestions);
}