#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Enhanced table parser for Vietnamese quiz questions
Handles various table layouts and structures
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
                if any(red in rgb_str for red in ["FF0000", "DC143C", "B22222", "8B0000", "C00000"]):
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

def extract_table_content(table):
    """Extract all content from a table with structure analysis"""
    content = []
    
    debug_print(f"Analyzing table with {len(table.rows)} rows and {len(table.columns)} columns")
    
    for row_idx, row in enumerate(table.rows):
        row_content = []
        for cell_idx, cell in enumerate(row.cells):
            cell_text = clean_text(cell.text)
            has_red = is_red_text(cell)
            
            if cell_text:  # Only add non-empty cells
                row_content.append({
                    'text': cell_text,
                    'has_red': has_red,
                    'cell_index': cell_idx
                })
        
        if row_content:  # Only add rows with content
            content.append({
                'row_index': row_idx,
                'cells': row_content
            })
    
    return content

def parse_questions_from_content(content):
    """Parse questions from extracted table content"""
    questions = []
    current_question = None
    
    for row in content:
        # Check if this row starts a new question
        first_cell = row['cells'][0] if row['cells'] else None
        
        if first_cell:
            first_text = first_cell['text']
            
            # Pattern 1: Row starts with just a number (question number)
            if re.match(r'^\d+$', first_text):
                # Save previous question
                if current_question and is_question_complete(current_question):
                    questions.append(current_question)
                    debug_print(f"Saved question {len(questions)}")
                
                # Start new question
                current_question = {
                    'question': '',
                    'answers': {},
                    'result': None,
                    'number': int(first_text)
                }
                debug_print(f"Started question {first_text}")
                continue
            
            # Pattern 2: Row starts with number followed by question text
            question_match = re.match(r'^(\d+)\.?\s+(.+)', first_text)
            if question_match:
                # Save previous question
                if current_question and is_question_complete(current_question):
                    questions.append(current_question)
                
                # Start new question with text
                question_num = int(question_match.group(1))
                question_text = question_match.group(2)
                
                current_question = {
                    'question': question_text,
                    'answers': {},
                    'result': None,
                    'number': question_num
                }
                debug_print(f"Started question {question_num} with text: {question_text[:50]}...")
                continue
        
        # Process all cells in the row for question content
        if current_question is not None:
            for cell in row['cells']:
                cell_text = cell['text']
                
                # Check if this is an answer option
                answer_match = re.match(r'^([A-Da-d])\.?\s*(.+)', cell_text)
                if answer_match:
                    option = answer_match.group(1).lower()
                    answer_text = answer_match.group(2).strip()
                    
                    current_question['answers'][option] = answer_text
                    
                    # Check if this is the correct answer (red text)
                    if cell['has_red']:
                        current_question['result'] = option
                        debug_print(f"Found correct answer: {option}")
                    
                    debug_print(f"Added answer {option}: {answer_text[:30]}...")
                    continue
                
                # If not an answer and we don't have question text yet, this might be the question
                if (not current_question.get('question') and 
                    len(cell_text) > 10 and 
                    not re.match(r'^[A-Da-d]\.', cell_text)):
                    
                    current_question['question'] = cell_text
                    debug_print(f"Set question text: {cell_text[:50]}...")
    
    # Don't forget the last question
    if current_question and is_question_complete(current_question):
        questions.append(current_question)
        debug_print(f"Saved final question {len(questions)}")
    
    return questions

def is_question_complete(question):
    """Check if a question has all required components"""
    return (question.get('question') and 
            len(question.get('answers', {})) >= 2 and
            question.get('result'))

def extract_from_paragraphs_fallback(doc):
    """Fallback method using paragraphs if table parsing fails"""
    debug_print("Using paragraph fallback method")
    questions = []
    current_question = None
    
    for para in doc.paragraphs:
        text = clean_text(para.text)
        if not text:
            continue
        
        # Check if this starts a new question
        if re.match(r'^\d+[.:\s]', text):
            # Save previous question
            if current_question and is_question_complete(current_question):
                questions.append(current_question)
            
            # Extract question text
            question_match = re.match(r'^\d+[.:\s]+(.+)', text)
            question_text = question_match.group(1) if question_match else ""
            
            current_question = {
                'question': question_text,
                'answers': {},
                'result': None
            }
            continue
        
        # Check for answer options
        if current_question:
            answer_match = re.match(r'^([A-Da-d])\.?\s*(.+)', text)
            if answer_match:
                option = answer_match.group(1).lower()
                answer_text = answer_match.group(2).strip()
                
                current_question['answers'][option] = answer_text
                
                # Check for red text (correct answer)
                has_red = any(
                    run.font.color and run.font.color.rgb and 
                    any(red in str(run.font.color.rgb).upper() for red in ["FF0000", "DC143C", "B22222"])
                    for run in para.runs
                )
                
                if has_red:
                    current_question['result'] = option
    
    # Save last question
    if current_question and is_question_complete(current_question):
        questions.append(current_question)
    
    return questions

def validate_and_fix_questions(questions):
    """Validate questions and attempt to fix common issues"""
    valid_questions = []
    
    for i, q in enumerate(questions, 1):
        # Skip questions without basic requirements
        if not q.get('question') or not q.get('answers'):
            debug_print(f"Skipping incomplete question {i}")
            continue
        
        # Ensure we have 4 answer options
        answers = q['answers']
        expected_options = ['a', 'b', 'c', 'd']
        
        # If we have fewer than 4 options, skip
        if len(answers) < 4:
            debug_print(f"Question {i} has only {len(answers)} answers, skipping")
            continue
        
        # If we have more than 4, keep only a, b, c, d
        filtered_answers = {k: v for k, v in answers.items() if k in expected_options}
        q['answers'] = filtered_answers
        
        # If no correct answer is marked, skip
        if not q.get('result') or q['result'] not in filtered_answers:
            debug_print(f"Question {i} has no valid correct answer, skipping")
            continue
        
        # Clean up the question object
        clean_question = {
            'question': q['question'].strip(),
            'answers': q['answers'],
            'result': q['result']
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
        print("📄 Document loaded")
        
        questions = []
        
        # Try table extraction first
        if doc.tables:
            print("🔄 Extracting from tables...")
            
            for table in doc.tables:
                content = extract_table_content(table)
                table_questions = parse_questions_from_content(content)
                questions.extend(table_questions)
        
        # If we got very few questions from tables, try paragraph method
        if len(questions) < 50:
            print("⚠️  Few questions from tables, trying paragraph method...")
            paragraph_questions = extract_from_paragraphs_fallback(doc)
            if len(paragraph_questions) > len(questions):
                questions = paragraph_questions
        
        print(f"📊 Extracted {len(questions)} raw questions")
        
        print("✅ Validating and fixing questions...")
        valid_questions = validate_and_fix_questions(questions)
        
        print(f"✅ {len(valid_questions)} valid questions ready")
        
        # Save to JSON
        with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
            json.dump(valid_questions, f, ensure_ascii=False, indent=2)
        
        print(f"💾 Saved to {OUTPUT_FILE}")
        
        # Show sample question
        if valid_questions:
            print("\n📋 Sample question:")
            sample = valid_questions[0]
            print(f"Q: {sample['question'][:100]}...")
            for opt, ans in sample['answers'].items():
                marker = "✓" if opt == sample['result'] else " "
                print(f"  {marker} {opt.upper()}: {ans[:50]}...")
        
        print(f"\n🎉 Successfully extracted {len(valid_questions)} questions!")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        if DEBUG:
            import traceback
            traceback.print_exc()

if __name__ == "__main__":
    main()