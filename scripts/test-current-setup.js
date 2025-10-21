/**
 * Test script to verify the current quiz setup
 */

const fs = require('fs');
const path = require('path');

function testCurrentSetup() {
  console.log('🧪 Testing Current Quiz Setup\n');
  
  // Check if sample data exists
  const samplePath = path.join(__dirname, '..', 'public', 'sampleQuiz.json');
  const databasePath = path.join(__dirname, '..', 'public', 'questions-database.json');
  
  console.log('📁 Checking files:');
  
  if (fs.existsSync(samplePath)) {
    const sampleData = JSON.parse(fs.readFileSync(samplePath, 'utf8'));
    console.log(`  ✅ sampleQuiz.json - ${sampleData.length} questions`);
  } else {
    console.log('  ❌ sampleQuiz.json - NOT FOUND');
  }
  
  if (fs.existsSync(databasePath)) {
    const databaseData = JSON.parse(fs.readFileSync(databasePath, 'utf8'));
    console.log(`  ✅ questions-database.json - ${databaseData.length} questions`);
    
    // Show first question as preview
    if (databaseData.length > 0) {
      console.log('\n📋 Preview of first question:');
      console.log(`  Question: ${databaseData[0].question}`);
      console.log(`  Answers: ${Object.keys(databaseData[0].answers).length} options`);
      console.log(`  Correct: ${databaseData[0].result}`);
    }
  } else {
    console.log('  ❌ questions-database.json - NOT FOUND');
  }
  
  // Check template file
  const templatePath = path.join(__dirname, 'question-input-template.js');
  if (fs.existsSync(templatePath)) {
    try {
      const questions = require('./question-input-template.js');
      console.log(`  ✅ question-input-template.js - ${questions.length} questions`);
    } catch (error) {
      console.log(`  ⚠️  question-input-template.js - Error loading: ${error.message}`);
    }
  } else {
    console.log('  ❌ question-input-template.js - NOT FOUND');
  }
  
  console.log('\n🎯 Next Steps:');
  
  if (!fs.existsSync(databasePath)) {
    console.log('  1. Add your 270 questions to scripts/question-input-template.js');
    console.log('  2. Run: node scripts/validate-and-export.js');
    console.log('  3. This will create questions-database.json with your questions');
  } else {
    const databaseData = JSON.parse(fs.readFileSync(databasePath, 'utf8'));
    if (databaseData.length < 270) {
      console.log(`  1. You have ${databaseData.length}/270 questions`);
      console.log('  2. Add more questions to scripts/question-input-template.js');
      console.log('  3. Run: node scripts/validate-and-export.js');
    } else {
      console.log('  ✅ You have a complete database!');
      console.log('  🚀 Your quiz app will now use the Vietnamese questions');
    }
  }
  
  console.log('\n💡 Tips:');
  console.log('  • Use scripts/text-parser-helper.js to help convert Word document text');
  console.log('  • Look for RED text in the Word document - those are correct answers');
  console.log('  • The app will automatically use questions-database.json if it exists');
  console.log('  • Otherwise it falls back to sampleQuiz.json');
}

if (require.main === module) {
  testCurrentSetup();
}

module.exports = { testCurrentSetup };