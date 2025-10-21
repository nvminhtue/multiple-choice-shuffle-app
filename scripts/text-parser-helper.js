/**
 * Helper script to parse copied text from Word document
 * This helps convert raw text into the JSON format
 */

const fs = require('fs');
const path = require('path');

// Function to parse a single question from copied text
function parseQuestionText(rawText) {
  // Clean up the text
  const lines = rawText.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  
  if (lines.length < 5) {
    throw new Error('Not enough lines for a complete question (need question + 4 answers)');
  }
  
  // Extract question (usually the first line)
  const question = lines[0];
  
  // Extract answers (look for lines starting with a), b), c), d) or A), B), C), D))
  const answers = { a: '', b: '', c: '', d: '' };
  const answerPattern = /^([abcdABCD])\)\s*(.+)$/;
  
  for (let i = 1; i < lines.length; i++) {
    const match = lines[i].match(answerPattern);
    if (match) {
      const key = match[1].toLowerCase();
      const text = match[2].trim();
      if (answers.hasOwnProperty(key)) {
        answers[key] = text;
      }
    }
  }
  
  // Check if all answers were found
  const missingAnswers = Object.keys(answers).filter(key => !answers[key]);
  if (missingAnswers.length > 0) {
    throw new Error(`Missing answers: ${missingAnswers.join(', ')}`);
  }
  
  return {
    question,
    answers,
    result: 'a' // Default - you'll need to manually set the correct answer
  };
}

// Function to parse multiple questions from a large text block
function parseMultipleQuestions(rawText) {
  // Split by question numbers (Câu 1:, Câu 2:, etc.)
  const questionBlocks = rawText.split(/Câu\s+\d+:/i).filter(block => block.trim().length > 0);
  
  const questions = [];
  
  questionBlocks.forEach((block, index) => {
    try {
      // Add back the question number
      const questionText = `Câu ${index + 1}:${block}`;
      const parsed = parseQuestionText(questionText);
      questions.push(parsed);
    } catch (error) {
      console.warn(`Warning: Could not parse question ${index + 1}: ${error.message}`);
    }
  });
  
  return questions;
}

// Interactive helper function
function interactiveParser() {
  console.log(`
📝 INTERACTIVE QUESTION PARSER

Instructions:
1. Copy text from the Word document (one or more questions)
2. Paste it into a text file named 'input.txt' in the scripts folder
3. Run this script to parse the questions
4. Review and correct the results
5. Set the correct answers manually

The script will try to automatically parse:
- Question text (lines starting with "Câu")
- Answer options (lines starting with a), b), c), d))

You'll need to manually identify which answers are marked in RED in the original document.
`);
  
  const inputPath = path.join(__dirname, 'input.txt');
  
  if (!fs.existsSync(inputPath)) {
    console.log(`❌ Please create a file named 'input.txt' in the scripts folder with your copied text.`);
    return;
  }
  
  try {
    const rawText = fs.readFileSync(inputPath, 'utf8');
    console.log('📖 Parsing text from input.txt...\n');
    
    const questions = parseMultipleQuestions(rawText);
    
    if (questions.length === 0) {
      console.log('❌ No questions could be parsed from the input text.');
      return;
    }
    
    console.log(`✅ Successfully parsed ${questions.length} questions!\n`);
    
    // Save parsed questions to a temporary file
    const outputPath = path.join(__dirname, 'parsed-questions.json');
    fs.writeFileSync(outputPath, JSON.stringify(questions, null, 2), 'utf8');
    
    console.log(`💾 Parsed questions saved to: ${outputPath}`);
    console.log(`
📋 Next steps:
1. Review the parsed questions in parsed-questions.json
2. For each question, set the 'result' field to the correct answer (a, b, c, or d)
3. Look for the RED text in the original Word document to identify correct answers
4. Copy the corrected questions to question-input-template.js
5. Run 'node scripts/validate-and-export.js' to create the final database
`);
    
    // Show a preview of the first question
    if (questions.length > 0) {
      console.log('\n📋 Preview of first parsed question:');
      console.log(JSON.stringify(questions[0], null, 2));
    }
    
  } catch (error) {
    console.error('❌ Error parsing input:', error.message);
  }
}

// Example usage function
function showExample() {
  console.log(`
📝 EXAMPLE INPUT FORMAT

Copy text from your Word document that looks like this:

Câu 1: Theo Luật Đấu thầu 2013, đấu thầu là gì?
a) Phương thức lựa chọn nhà thầu để ký kết hợp đồng thực hiện gói thầu
b) Quá trình đàm phán giữa bên mời thầu và nhà thầu  
c) Hình thức mua bán hàng hóa, dịch vụ
d) Phương thức thanh toán trong các dự án đầu tư

Câu 2: Đấu thầu rộng rãi là gì?
a) Đấu thầu mà bên mời thầu mời một số nhà thầu cụ thể tham gia
b) Đấu thầu mà bên mời thầu công khai mời thầu để các nhà thầu quan tâm tham gia
c) Đấu thầu chỉ dành cho nhà thầu trong nước
d) Đấu thầu có giá trị nhỏ

And paste it into scripts/input.txt, then run this script.
`);
}

// Command line interface
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--example')) {
    showExample();
  } else {
    interactiveParser();
  }
}

module.exports = {
  parseQuestionText,
  parseMultipleQuestions,
  interactiveParser,
  showExample
};