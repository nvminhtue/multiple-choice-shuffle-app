/**
 * Script to validate and export the question database
 */

const fs = require('fs');
const path = require('path');

// Import questions from the template file
let questions;
try {
  questions = require('./question-input-template.js');
} catch (error) {
  console.error('Error loading questions:', error.message);
  process.exit(1);
}

// Validation functions
function validateQuestion(question, index) {
  const errors = [];
  
  if (!question.question || typeof question.question !== 'string' || question.question.trim() === '') {
    errors.push(`Question ${index + 1}: Missing or empty question text`);
  }
  
  if (!question.answers || typeof question.answers !== 'object') {
    errors.push(`Question ${index + 1}: Missing answers object`);
  } else {
    const requiredKeys = ['a', 'b', 'c', 'd'];
    for (const key of requiredKeys) {
      if (!question.answers[key] || typeof question.answers[key] !== 'string' || question.answers[key].trim() === '') {
        errors.push(`Question ${index + 1}: Missing or empty answer '${key}'`);
      }
    }
  }
  
  if (!question.result || !['a', 'b', 'c', 'd'].includes(question.result)) {
    errors.push(`Question ${index + 1}: Invalid result '${question.result}'. Must be 'a', 'b', 'c', or 'd'`);
  }
  
  return errors;
}

function validateAllQuestions(questions) {
  const allErrors = [];
  
  if (!Array.isArray(questions)) {
    allErrors.push('Questions must be an array');
    return allErrors;
  }
  
  if (questions.length === 0) {
    allErrors.push('No questions found');
    return allErrors;
  }
  
  questions.forEach((question, index) => {
    const errors = validateQuestion(question, index);
    allErrors.push(...errors);
  });
  
  return allErrors;
}

// Statistics function
function generateStatistics(questions) {
  const stats = {
    total: questions.length,
    correctAnswerDistribution: { a: 0, b: 0, c: 0, d: 0 },
    averageQuestionLength: 0,
    averageAnswerLength: 0
  };
  
  let totalQuestionLength = 0;
  let totalAnswerLength = 0;
  let totalAnswers = 0;
  
  questions.forEach(question => {
    // Count correct answer distribution
    stats.correctAnswerDistribution[question.result]++;
    
    // Calculate lengths
    totalQuestionLength += question.question.length;
    
    Object.values(question.answers).forEach(answer => {
      totalAnswerLength += answer.length;
      totalAnswers++;
    });
  });
  
  stats.averageQuestionLength = Math.round(totalQuestionLength / questions.length);
  stats.averageAnswerLength = Math.round(totalAnswerLength / totalAnswers);
  
  return stats;
}

// Main validation and export function
function validateAndExport() {
  console.log('🔍 Validating questions...\n');
  
  const errors = validateAllQuestions(questions);
  
  if (errors.length > 0) {
    console.error('❌ Validation failed with the following errors:\n');
    errors.forEach(error => console.error(`  • ${error}`));
    console.error(`\n📊 Total errors: ${errors.length}`);
    return false;
  }
  
  console.log('✅ All questions are valid!\n');
  
  // Generate statistics
  const stats = generateStatistics(questions);
  console.log('📊 Database Statistics:');
  console.log(`  • Total questions: ${stats.total}`);
  console.log(`  • Correct answer distribution:`);
  console.log(`    - A: ${stats.correctAnswerDistribution.a} (${Math.round(stats.correctAnswerDistribution.a/stats.total*100)}%)`);
  console.log(`    - B: ${stats.correctAnswerDistribution.b} (${Math.round(stats.correctAnswerDistribution.b/stats.total*100)}%)`);
  console.log(`    - C: ${stats.correctAnswerDistribution.c} (${Math.round(stats.correctAnswerDistribution.c/stats.total*100)}%)`);
  console.log(`    - D: ${stats.correctAnswerDistribution.d} (${Math.round(stats.correctAnswerDistribution.d/stats.total*100)}%)`);
  console.log(`  • Average question length: ${stats.averageQuestionLength} characters`);
  console.log(`  • Average answer length: ${stats.averageAnswerLength} characters\n`);
  
  // Export to JSON file
  const outputPath = path.join(__dirname, '..', 'public', 'questions-database.json');
  
  try {
    fs.writeFileSync(outputPath, JSON.stringify(questions, null, 2), 'utf8');
    console.log(`✅ Database exported successfully to: ${outputPath}`);
    console.log(`📁 File size: ${fs.statSync(outputPath).size} bytes`);
    
    // Also create a backup with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(__dirname, '..', 'public', `questions-database-${timestamp}.json`);
    fs.writeFileSync(backupPath, JSON.stringify(questions, null, 2), 'utf8');
    console.log(`💾 Backup created: ${backupPath}`);
    
    return true;
  } catch (error) {
    console.error('❌ Error exporting database:', error.message);
    return false;
  }
}

// Run validation and export
if (require.main === module) {
  const success = validateAndExport();
  process.exit(success ? 0 : 1);
}

module.exports = {
  validateQuestion,
  validateAllQuestions,
  generateStatistics,
  validateAndExport
};