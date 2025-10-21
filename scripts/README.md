# Question Database Conversion Guide

This guide helps you convert the Word document "Copy of Đề 270 - ĐA ôn thi đấu thầu kỳ 2.docx" into a JSON database for your quiz application.

## 📋 Overview

The Word document contains 270 multiple choice questions where the correct answers are marked in **RED text**. We need to convert these into JSON format:

```json
{
  "question": "Question text here",
  "answers": {
    "a": "Answer A text",
    "b": "Answer B text", 
    "c": "Answer C text",
    "d": "Answer D text"
  },
  "result": "a"
}
```

## 🚀 Quick Start (Recommended Method)

### Method 1: Semi-Automatic Parsing

1. **Open the Word document** in Microsoft Word or Google Docs
2. **Copy sections of text** (10-20 questions at a time)
3. **Create input file**:
   ```bash
   # Create input file in scripts folder
   touch scripts/input.txt
   ```
4. **Paste the copied text** into `scripts/input.txt`
5. **Run the parser**:
   ```bash
   node scripts/text-parser-helper.js
   ```
6. **Review parsed questions** in `scripts/parsed-questions.json`
7. **Identify correct answers** by looking at RED text in the original document
8. **Update the result field** for each question
9. **Add to main template**:
   ```bash
   # Copy corrected questions to question-input-template.js
   ```
10. **Validate and export**:
    ```bash
    node scripts/validate-and-export.js
    ```

### Method 2: Manual Entry

1. **Open** `scripts/question-input-template.js`
2. **For each question in the Word document**:
   - Copy the question text
   - Copy each answer option (a, b, c, d)
   - **Identify which answer is in RED** (this is the correct answer)
   - Add to the questions array in the template
3. **Run validation**:
   ```bash
   node scripts/validate-and-export.js
   ```

## 📁 File Structure

```
scripts/
├── README.md                    # This guide
├── question-input-template.js   # Main template for questions
├── text-parser-helper.js       # Automatic text parser
├── validate-and-export.js      # Validation and export script
├── parse-word-document.js      # Utility functions
├── input.txt                   # Temporary input file (create this)
└── parsed-questions.json       # Temporary parsed output
```

## 🔍 Identifying Correct Answers

In the Word document, correct answers are marked with **RED text**. When you see a red answer option, that's the one to set in the `result` field:

- If answer A is red → `"result": "a"`
- If answer B is red → `"result": "b"`  
- If answer C is red → `"result": "c"`
- If answer D is red → `"result": "d"`

## ✅ Validation

The validation script checks for:

- ✅ All questions have text
- ✅ All questions have 4 answers (a, b, c, d)
- ✅ All answers have text
- ✅ Result field is valid (a, b, c, or d)
- ✅ No duplicate questions

## 📊 Expected Output

After successful conversion, you'll get:

1. **`public/questions-database.json`** - Main database file
2. **`public/questions-database-[timestamp].json`** - Backup file
3. **Statistics report** showing:
   - Total questions (should be 270)
   - Correct answer distribution
   - Average question/answer lengths

## 🛠 Troubleshooting

### Common Issues

**Parser can't find questions:**
- Make sure text includes "Câu 1:", "Câu 2:", etc.
- Check that answers start with "a)", "b)", "c)", "d)"

**Missing answers:**
- Ensure all 4 answer options are present
- Check for typos in answer labels

**Validation errors:**
- Review the error messages
- Check for empty questions or answers
- Verify result field is 'a', 'b', 'c', or 'd'

### Getting Help

Run these commands for more information:

```bash
# Show example input format
node scripts/text-parser-helper.js --example

# Test validation on current questions
node scripts/validate-and-export.js

# Check current question count
node -e "console.log(require('./scripts/question-input-template.js').length)"
```

## 🎯 Final Steps

Once you have all 270 questions converted:

1. **Verify the count**: Should have exactly 270 questions
2. **Test the database**: Load it in your quiz application
3. **Check random sampling**: Verify a few questions match the original
4. **Backup the files**: Keep copies of both the original Word doc and JSON database

## 📝 Example Question Format

```javascript
{
  question: "Câu 1: Theo Luật Đấu thầu 2013, đấu thầu là gì?",
  answers: {
    a: "Phương thức lựa chọn nhà thầu để ký kết hợp đồng thực hiện gói thầu",
    b: "Quá trình đàm phán giữa bên mời thầu và nhà thầu",
    c: "Hình thức mua bán hàng hóa, dịch vụ", 
    d: "Phương thức thanh toán trong các dự án đầu tư"
  },
  result: "a" // This was the RED answer in the Word document
}
```

Good luck with the conversion! 🚀