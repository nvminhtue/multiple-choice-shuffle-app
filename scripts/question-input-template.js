/**
 * Template for inputting questions from the Word document
 * Copy and paste questions from the Word document into this format
 * Mark the correct answer in the 'result' field
 */

const questions = [
  // Example questions - replace these with the actual questions from your Word document
  {
    question: "Câu 1: Theo Luật Đấu thầu 2013, đấu thầu là gì?",
    answers: {
      a: "Phương thức lựa chọn nhà thầu để ký kết hợp đồng thực hiện gói thầu",
      b: "Quá trình đàm phán giữa bên mời thầu và nhà thầu",
      c: "Hình thức mua bán hàng hóa, dịch vụ",
      d: "Phương thức thanh toán trong các dự án đầu tư"
    },
    result: "a" // RED answer in the Word document
  },
  
  {
    question: "Câu 2: Đấu thầu rộng rãi là gì?",
    answers: {
      a: "Đấu thầu mà bên mời thầu mời một số nhà thầu cụ thể tham gia",
      b: "Đấu thầu mà bên mời thầu công khai mời thầu để các nhà thầu quan tâm tham gia",
      c: "Đấu thầu chỉ dành cho nhà thầu trong nước",
      d: "Đấu thầu có giá trị nhỏ"
    },
    result: "b" // RED answer in the Word document
  },
  
  {
    question: "Câu 3: Đấu thầu hạn chế là gì?",
    answers: {
      a: "Đấu thầu mà bên mời thầu mời một số nhà thầu cụ thể tham gia",
      b: "Đấu thầu mà bên mời thầu công khai mời thầu",
      c: "Đấu thầu chỉ dành cho nhà thầu nước ngoài",
      d: "Đấu thầu không cần hồ sơ mời thầu"
    },
    result: "a" // RED answer in the Word document
  }
  
  // TODO: Add the remaining 267 questions from the Word document
  // Follow the same format above
  // Remember to identify the RED answers as the correct result
];

// Export for use in other scripts
module.exports = questions;

// Instructions for manual conversion:
console.log(`
INSTRUCTIONS FOR CONVERTING WORD DOCUMENT:

1. Open the Word document: "Copy of Đề 270 - ĐA ôn thi đấu thầu kỳ 2.docx"

2. For each question:
   - Copy the question text (usually starts with "Câu [number]:")
   - Copy each answer option (a, b, c, d)
   - Identify which answer is marked in RED (this is the correct answer)
   - Add to the questions array above

3. Format each question like this:
   {
     question: "Full question text",
     answers: {
       a: "Answer A text",
       b: "Answer B text",
       c: "Answer C text", 
       d: "Answer D text"
     },
     result: "x" // Replace 'x' with the letter of the RED answer
   }

4. After adding all 270 questions, run:
   node scripts/validate-and-export.js

This will validate your questions and create the final JSON database.
`);