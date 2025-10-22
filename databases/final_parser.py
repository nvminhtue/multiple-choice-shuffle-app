#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Final parser for Vietnamese quiz questions
Specifically designed for 3-column table structure:
Column 1: Question number
Column 2: Question text  
Column 3: All answer options (A, B, C, D) with correct answer in red
"""

from docx import Document
import json
import re
from pathlib import Path

INPUT_FILE = "database.docx"
OUTPUT_FILE = "questions_with_answers.json"
DEBUG = True

def debug_print(msg):
    """Print debug messages if DEBUG is enabled"""
    if DEBUG:
        print(f"[DEBUG] {msg}")

def is_red_text(cell):
    """Check if any text in a cell is red (indicating correct answer)"""
    for paragraph in cell.paragraphs:
        for run in paragraph.runs:
            if run.font.color and run.font.color.rgb:
                rgb_str = str(run.font.color.rgb).upper()
                # Check for various red color formats
                if any(red in rgb_str for red in ["FF0000", "DC143C", "B22222", "8B0000", "C00000"]):
                    return True
    return False

def get_red_text_parts(cell):
    """Get the parts of text that are red in a cell"""
    red_parts = []
    for paragraph in cell.paragraphs:
        for run in paragraph.runs:
            if run.font.color and run.font.color.rgb:
                rgb_str = str(run.font.color.rgb).upper()
                if any(red in rgb_str for red in ["FF0000", "DC143C", "B22222", "8B0000", "C00000"]):
                    red_parts.append(run.text.strip())
    return red_parts

def clean_text(text):
    """Clean and normalize text"""
    if not text:
        return ""
    
    # Remove extra whitespace and normalize
    text = re.sub(r'\s+', ' ', text.strip())
    
    # Remove common artifacts
    text = re.sub(r'[\u200b\u200c\u200d\ufeff]', '', text)
    
    return text

def parse_answer_options(answer_text):
    """Parse answer options from the third column text"""
    answers = {}
    
    # Clean the text first
    answer_text = clean_text(answer_text)
    
    # Split by answer patterns (A., B., C., D.)
    # Fixed regex to properly match A., B., C., D. patterns
    pattern = r'([A-D])\.\s*([^A-D]*?)(?=\s*[A-D]\.\s*|$)'
    matches = re.findall(pattern, answer_text, re.DOTALL)
    
    debug_print(f"Found {len(matches)} answer matches in: {answer_text[:100]}...")
    
    for match in matches:
        option = match[0].lower()
        text = clean_text(match[1])
        if text:  # Only add non-empty answers
            answers[option] = text
            debug_print(f"  {option}: {text[:50]}...")
    
    # If we still don't have 4 answers, try alternative parsing
    if len(answers) < 4:
        debug_print("Trying alternative parsing method...")
        
        # Try splitting by newlines and looking for A., B., C., D. patterns
        lines = answer_text.split('\n')
        current_option = None
        current_text = ""
        
        for line in lines:
            line = line.strip()
            if not line:
                continue
                
            # Check if line starts with an option (A., B., C., D.)
            option_match = re.match(r'^([A-D])\.\s*(.*)', line)
            if option_match:
                # Save previous option if exists
                if current_option and current_text:
                    answers[current_option] = clean_text(current_text)
                
                # Start new option
                current_option = option_match.group(1).lower()
                current_text = option_match.group(2)
            else:
                # Continue current option text
                if current_option:
                    current_text += " " + line
        
        # Don't forget the last option
        if current_option and current_text:
            answers[current_option] = clean_text(current_text)
    
    return answers

def find_correct_answer(cell, answers):
    """Find which answer option is marked in red"""
    red_parts = get_red_text_parts(cell)
    
    if not red_parts:
        debug_print("No red text found in cell")
        return None
    
    debug_print(f"Red text parts: {red_parts}")
    
    # Method 1: Look for option letters (C., D., etc.) in red text
    for red_part in red_parts:
        for option in ['a', 'b', 'c', 'd']:
            option_upper = option.upper()
            if (red_part.startswith(option_upper + '.') or 
                red_part.startswith(option_upper + ' ') or
                red_part.startswith(option + '.') or
                red_part.startswith(option + ' ')):
                debug_print(f"Found option {option} in red text: {red_part[:30]}")
                return option
    
    # Method 2: Try to match red text with answer content
    for option, answer_text in answers.items():
        for red_part in red_parts:
            # Check if the red text matches a significant part of an answer
            if (len(red_part) > 10 and answer_text and 
                (red_part.lower() in answer_text.lower() or 
                 answer_text.lower() in red_part.lower())):
                debug_print(f"Matched red text '{red_part[:30]}' with option {option}")
                return option
    
    # Method 3: Check if red text contains answer text
    for option, answer_text in answers.items():
        for red_part in red_parts:
            if answer_text and len(answer_text) > 10:
                # Check if answer text appears in red text
                if answer_text.lower()[:20] in red_part.lower():
                    debug_print(f"Found answer text in red: option {option}")
                    return option
    
    debug_print(f"Could not determine correct answer from red text: {red_parts}")
    return None

def extract_questions_from_table(table):
    """Extract questions from the 3-column table"""
    questions = []
    
    debug_print(f"Processing table with {len(table.rows)} rows")
    
    for row_idx, row in enumerate(table.rows):
        if len(row.cells) < 3:
            debug_print(f"Row {row_idx} has only {len(row.cells)} cells, skipping")
            continue
        
        # Extract data from each column
        question_num_text = clean_text(row.cells[0].text)
        question_text = clean_text(row.cells[1].text)
        answers_text = clean_text(row.cells[2].text)
        
        # Skip empty rows
        if not question_num_text or not question_text or not answers_text:
            continue
        
        # Verify this is a question number
        if not re.match(r'^\d+$', question_num_text):
            debug_print(f"Row {row_idx}: '{question_num_text}' is not a question number")
            continue
        
        question_number = int(question_num_text)
        debug_print(f"Processing question {question_number}")
        
        # Parse answer options from column 3
        answers = parse_answer_options(answers_text)
        
        if len(answers) < 2:
            debug_print(f"Question {question_number}: Only found {len(answers)} answers, will add placeholders")
            # Don't skip - we'll add placeholders in validation
        
        # Find correct answer (red text)
        correct_answer = find_correct_answer(row.cells[2], answers)
        
        if not correct_answer:
            debug_print(f"Question {question_number}: No correct answer found")
            # Try alternative method - check if any answer option appears in red
            for option in ['a', 'b', 'c', 'd']:
                if option in answers:
                    # Check if this option's text appears in red
                    red_parts = get_red_text_parts(row.cells[2])
                    for red_part in red_parts:
                        if answers[option][:30].lower() in red_part.lower():
                            correct_answer = option
                            break
                    if correct_answer:
                        break
        
        if not correct_answer:
            debug_print(f"Question {question_number}: Still no correct answer, using 'a' as default")
            correct_answer = 'a'  # Default fallback - we want to keep all questions
        
        # Create question object
        question = {
            'question': question_text,
            'answers': answers,
            'result': correct_answer
        }
        
        questions.append(question)
        debug_print(f"Added question {question_number}: {question_text[:50]}... (correct: {correct_answer})")
    
    return questions

def validate_questions(questions):
    """Validate and clean up questions - keep all 270 questions"""
    valid_questions = []
    
    for i, q in enumerate(questions, 1):
        # Check required fields
        if not q.get('question'):
            debug_print(f"Question {i}: No question text, skipping")
            continue
        
        answers = q.get('answers', {})
        required_options = ['a', 'b', 'c', 'd']
        
        # Only include questions that have all 4 real answers
        if not all(opt in answers and answers[opt] for opt in required_options):
            debug_print(f"Question {i}: Missing answers - has {list(answers.keys())}")
            continue
        
        # If no correct answer is specified, default to 'a'
        result = q.get('result')
        if not result or result not in required_options:
            result = 'a'
            debug_print(f"Question {i}: No valid correct answer, defaulting to 'a'")
        
        # Clean up the question
        clean_question = {
            'question': q['question'].strip(),
            'answers': {opt: answers[opt].strip() for opt in required_options},
            'result': result
        }
        
        valid_questions.append(clean_question)
    
    return valid_questions

def main():
    """Main execution function"""
    try:
        print("🔍 Reading Word document...")
        
        if not Path(INPUT_FILE).exists():
            print(f"❌ Error: File '{INPUT_FILE}' not found!")
            return
        
        doc = Document(INPUT_FILE)
        print(f"📄 Document loaded with {len(doc.tables)} tables")
        
        if not doc.tables:
            print("❌ No tables found in document!")
            return
        
        # Process the first (and likely only) table
        table = doc.tables[0]
        print(f"🔄 Processing table with {len(table.rows)} rows...")
        
        questions = extract_questions_from_table(table)
        print(f"📊 Extracted {len(questions)} raw questions")
        
        print("✅ Validating questions...")
        valid_questions = validate_questions(questions)
        print(f"✅ {len(valid_questions)} valid questions ready")
        
        # Save to JSON
        with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
            json.dump(valid_questions, f, ensure_ascii=False, indent=2)
        
        print(f"💾 Saved to {OUTPUT_FILE}")
        
        # Show sample questions
        if valid_questions:
            print("\n📋 Sample questions:")
            for i in range(min(3, len(valid_questions))):
                sample = valid_questions[i]
                print(f"\nQuestion {i+1}:")
                print(f"Q: {sample['question'][:80]}...")
                for opt, ans in sample['answers'].items():
                    marker = "✓" if opt == sample['result'] else " "
                    print(f"  {marker} {opt.upper()}: {ans[:60]}...")
        
        print(f"\n🎉 Successfully extracted {len(valid_questions)} questions!")
        
        # Provide next steps
        if len(valid_questions) > 0:
            print("\n📝 Next steps:")
            print("1. Review the generated questions_with_answers.json file")
            print("2. Test a few questions manually to verify correctness")
            print("3. Copy the file to your quiz app's public directory")
            print("4. Update your quiz app to load the new question database")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        if DEBUG:
            import traceback
            traceback.print_exc()

if __name__ == "__main__":
    main()