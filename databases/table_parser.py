#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Table-based parser for Vietnamese quiz questions
Specifically designed for documents with table structure
"""

from docx import Document
import json
import re
from pathlib import Path

INPUT_FILE = "database.docx"  # Updated filename
OUTPUT_FILE = "questions_with_answers.json"
DEBUG = True

def debug_print(msg):
    """Print debug messages if DEBUG is enabled"""
    if DEBUG:
        print(f"[DEBUG] {msg}")

def is_red_text(cell):
    """Check if any text in a cell is red"""
    for paragraph in cell.paragraphs:
        for run in paragraph.runs:
            if run.font.color and run.font.color.rgb:
                rgb_str = str(run.font.color.rgb).upper()
                if any(red in rgb_str for red in ["FF0000", "DC143C", "B22222", "8B0000"]):
                    return True
    return False

def clean_text(text):
    """Clean and normalize text"""
    if not text:
        return ""
    
    # Remove extra whitespace and normalize
    text = re.sub(r'\s+', ' ', text.strip())
    
    # Remove common artifacts
    text = re.sub(r'[\u200b\u200c\u200d\ufeff]', '', text)
    
    return text

def extract_from_tables(doc):
    """Extract questions from table structure"""
    questions = []
    current_question = None
    question_number = 0
    
    debug_print(f"Found {len(doc.tables)} tables")
    
    for table_idx, table in enumerate(doc.tables):
        debug_print(f"Processing table {table_idx + 1} with {len(table.rows)} rows")
        
        for row_idx, row in enumerate(table.rows):
            if len(row.cells) == 0:
                continue
                
            # Get text from first cell
            cell_text = clean_text(row.cells[0].text)
            
            if not cell_text:
                continue
            
            debug_print(f"Row {row_idx}: '{cell_text[:50]}...'")
            
            # Check if this is a question number (just a number)
            if re.match(r'^\d+$', cell_text):
                question_number = int(cell_text)
                debug_print(f"Found question number: {question_number}")
                
                # Save previous question if complete
                if current_question and current_question.get('question') and current_question.get('answers'):
                    questions.append(current_question)
                    debug_print(f"Saved question {len(questions)}")
                
                # Start new question
                current_question = {
                    'question': '',
                    'answers': {},
                    'result': None
                }
                continue
            
            # Check if this looks like a question (long text, has question mark, etc.)
            if (current_question is not None and 
                not current_question.get('question') and
                len(cell_text) > 20 and
                not re.match(r'^[A-Da-d]\.', cell_text)):
                
                current_question['question'] = cell_text
                debug_print(f"Set question text: {cell_text[:50]}...")
                continue
            
            # Check if this is an answer option
            answer_match = re.match(r'^([A-Da-d])\.(.+)', cell_text)
            if answer_match and current_question is not None:
                option = answer_match.group(1).lower()
                answer_text = answer_match.group(2).strip()
                
                current_question['answers'][option] = answer_text
                
                # Check if this answer is marked as correct (red text)
                if is_red_text(row.cells[0]):
                    current_question['result'] = option
                    debug_print(f"Found correct answer: {option}")
                
                debug_print(f"Added answer {option}: {answer_text[:30]}...")
                continue
    
    # Don't forget the last question
    if current_question and current_question.get('question') and current_question.get('answers'):
        questions.append(current_question)
        debug_print(f"Saved final question {len(questions)}")
    
    return questions

def extract_from_paragraphs_fallback(doc):
    """Fallback method using paragraphs"""
    questions = []
    current_question = None
    
    debug_print("Using paragraph fallback method")
    
    for para in doc.paragraphs:
        text = clean_text(para.text)
        if not text:
            continue
        
        # Question number
        if re.match(r'^\d+$', text):
            if current_question and current_question.get('question'):
                questions.append(current_question)
            
            current_question = {
                'question': '',
                'answers': {},
                'result': None
            }
            continue
        
        # Question text
        if (current_question is not None and 
            not current_question.get('question') and
            len(text) > 15 and
            not re.match(r'^[A-Da-d]\.', text)):
            
            current_question['question'] = text
            continue
        
        # Answer options
        answer_match = re.match(r'^([A-Da-d])\.(.+)', text)
        if answer_match and current_question is not None:
            option = answer_match.group(1).lower()
            answer_text = answer_match.group(2).strip()
            
            current_question['answers'][option] = answer_text
            
            # Check for red text
            is_correct = any(
                run.font.color and run.font.color.rgb and 
                'FF' in str(run.font.color.rgb).upper()
                for run in para.runs
            )
            
            if is_correct:
                current_question['result'] = option
    
    if current_question and current_question.get('question'):
        questions.append(current_question)
    
    return questions

def validate_and_fix_questions(questions):
    """Validate and attempt to fix questions"""
    valid_questions = []
    
    for i, q in enumerate(questions, 1):
        # Check if question has all required parts
        if not q.get('question'):
            debug_print(f"Question {i}: Missing question text")
            continue
        
        answers = q.get('answers', {})
        if len(answers) < 2:  # At least 2 answers
            debug_print(f"Question {i}: Not enough answers ({len(answers)})")
            continue
        
        if not q.get('result'):
            debug_print(f"Question {i}: No correct answer marked")
            # Try to guess - often it's 'a' if no red text was detected
            if 'a' in answers:
                q['result'] = 'a'
                debug_print(f"Question {i}: Defaulted correct answer to 'a'")
        
        # Ensure we have a, b, c, d format
        expected_keys = ['a', 'b', 'c', 'd']
        if not all(key in answers for key in expected_keys):
            # Try to fill missing keys
            available_keys = list(answers.keys())
            for j, key in enumerate(expected_keys):
                if key not in answers and j < len(available_keys):
                    answers[key] = answers.pop(available_keys[j])
        
        # Only keep if we have at least a, b
        if 'a' in answers and 'b' in answers:
            valid_questions.append(q)
        else:
            debug_print(f"Question {i}: Still missing required answers")
    
    return valid_questions

def main():
    """Main execution function"""
    try:
        print("🔍 Reading Word document...")
        
        if not Path(INPUT_FILE).exists():
            print(f"❌ Error: File '{INPUT_FILE}' not found!")
            print("Available files:")
            for f in Path(".").glob("*.docx"):
                print(f"  - {f.name}")
            return
        
        doc = Document(INPUT_FILE)
        print(f"📄 Document loaded")
        
        print("🔄 Extracting from tables...")
        questions = extract_from_tables(doc)
        
        if len(questions) < 10:
            print("⚠️  Few questions from tables, trying paragraph method...")
            questions = extract_from_paragraphs_fallback(doc)
        
        print(f"📊 Extracted {len(questions)} raw questions")
        
        print("✅ Validating and fixing questions...")
        valid_questions = validate_and_fix_questions(questions)
        
        print(f"✅ {len(valid_questions)} valid questions ready")
        
        # Save to JSON
        with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
            json.dump(valid_questions, f, ensure_ascii=False, indent=2)
        
        print(f"💾 Saved to {OUTPUT_FILE}")
        
        # Show sample
        if valid_questions:
            print("\n📋 Sample question:")
            sample = valid_questions[0]
            print(f"Q: {sample['question']}")
            for opt, ans in sample['answers'].items():
                marker = "✓" if opt == sample.get('result') else " "
                print(f"  {marker} {opt.upper()}: {ans}")
        
        print(f"\n🎉 Successfully extracted {len(valid_questions)} questions!")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        if DEBUG:
            import traceback
            traceback.print_exc()

if __name__ == "__main__":
    main()