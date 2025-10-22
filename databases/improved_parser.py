#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Improved Word document parser for Vietnamese quiz questions
Handles various formatting patterns and encoding issues
"""

from docx import Document
import json
import re
import sys
from pathlib import Path

# === CONFIGURATION ===
INPUT_FILE = "database.docx"
OUTPUT_FILE = "questions_with_answers.json"
DEBUG = True

def debug_print(msg):
    """Print debug messages if DEBUG is enabled"""
    if DEBUG:
        print(f"[DEBUG] {msg}")

def is_red_text(run):
    """
    Check if text run is red (indicating correct answer)
    Handles various red color formats
    """
    if not run.font.color:
        return False
    
    if run.font.color.rgb:
        rgb_str = str(run.font.color.rgb).upper()
        # Check for various red formats
        red_patterns = ["FF0000", "DC143C", "B22222", "8B0000"]
        return any(pattern in rgb_str for pattern in red_patterns)
    
    # Check for theme colors that might be red
    if hasattr(run.font.color, 'theme_color'):
        return run.font.color.theme_color is not None
    
    return False

def clean_text(text):
    """Clean and normalize text"""
    if not text:
        return ""
    
    # Remove extra whitespace and normalize
    text = re.sub(r'\s+', ' ', text.strip())
    
    # Remove common artifacts
    text = re.sub(r'[\u200b\u200c\u200d\ufeff]', '', text)  # Zero-width characters
    
    return text

def detect_question_start(text):
    """
    Detect if a line starts a new question
    Handles various Vietnamese numbering patterns
    """
    if not text:
        return False
    
    # Pattern 1: Simple number (1, 2, 3...)
    if re.match(r'^\d+\s*[.:]?\s*$', text):
        return True
    
    # Pattern 2: Number with text (1. Question text, 23 Question text)
    if re.match(r'^\d+[.:\s]+\S', text):
        return True
    
    # Pattern 3: Câu + number (Câu 1, Câu 23)
    if re.match(r'^[Cc]âu\s+\d+', text, re.IGNORECASE):
        return True
    
    return False

def detect_answer_option(text):
    """
    Detect if a line is an answer option
    Handles various formats: A., A), a., a), etc.
    """
    if not text:
        return None
    
    # Match A., A), a., a), etc.
    match = re.match(r'^([A-Da-d])[.)]\s*(.+)', text)
    if match:
        option = match.group(1).lower()
        answer_text = match.group(2).strip()
        return option, answer_text
    
    return None

def extract_questions_improved(doc):
    """
    Improved question extraction with better pattern matching
    """
    questions = []
    current_question = None
    question_counter = 0
    
    debug_print(f"Processing {len(doc.paragraphs)} paragraphs")
    
    for i, para in enumerate(doc.paragraphs):
        text = clean_text(para.text)
        
        if not text:
            continue
        
        debug_print(f"Para {i}: '{text[:50]}...'")
        
        # Check if this starts a new question
        if detect_question_start(text):
            # Save previous question if exists
            if current_question and current_question.get('question'):
                questions.append(current_question)
                debug_print(f"Saved question {len(questions)}")
            
            # Start new question
            question_counter += 1
            current_question = {
                "question": "",
                "answers": {},
                "result": None
            }
            
            # Extract question text if it's on the same line
            question_match = re.match(r'^\d+[.:\s]+(.+)', text)
            if question_match:
                current_question["question"] = question_match.group(1).strip()
            
            debug_print(f"Started question {question_counter}")
            continue
        
        # Check if this is an answer option
        answer_info = detect_answer_option(text)
        if answer_info and current_question is not None:
            option, answer_text = answer_info
            current_question["answers"][option] = answer_text
            
            # Check if this answer is marked as correct (red text)
            is_correct = any(is_red_text(run) for run in para.runs)
            if is_correct:
                current_question["result"] = option
                debug_print(f"Found correct answer: {option}")
            
            debug_print(f"Added answer {option}: {answer_text[:30]}...")
            continue
        
        # If we have a current question but this isn't an answer,
        # it might be continuation of question text
        if current_question is not None and not current_question.get("answers"):
            if current_question["question"]:
                current_question["question"] += " " + text
            else:
                current_question["question"] = text
            debug_print(f"Extended question text")
    
    # Don't forget the last question
    if current_question and current_question.get('question'):
        questions.append(current_question)
        debug_print(f"Saved final question {len(questions)}")
    
    return questions

def validate_questions(questions):
    """Validate extracted questions and report issues"""
    valid_questions = []
    issues = []
    
    for i, q in enumerate(questions, 1):
        question_issues = []
        
        # Check question text
        if not q.get('question') or not q['question'].strip():
            question_issues.append("Missing question text")
        
        # Check answers
        answers = q.get('answers', {})
        expected_options = {'a', 'b', 'c', 'd'}
        
        if not answers:
            question_issues.append("No answers found")
        else:
            missing_options = expected_options - set(answers.keys())
            if missing_options:
                question_issues.append(f"Missing options: {', '.join(missing_options)}")
        
        # Check correct answer
        if not q.get('result'):
            question_issues.append("No correct answer marked")
        elif q['result'] not in answers:
            question_issues.append(f"Correct answer '{q['result']}' not in options")
        
        if question_issues:
            issues.append(f"Question {i}: {'; '.join(question_issues)}")
        else:
            valid_questions.append(q)
    
    return valid_questions, issues

def main():
    """Main execution function"""
    try:
        print("🔍 Reading Word document...")
        
        # Check if file exists
        if not Path(INPUT_FILE).exists():
            print(f"❌ Error: File '{INPUT_FILE}' not found!")
            return
        
        # Load document
        doc = Document(INPUT_FILE)
        print(f"📄 Document loaded with {len(doc.paragraphs)} paragraphs")
        
        print("🔄 Extracting questions...")
        questions = extract_questions_improved(doc)
        print(f"📊 Extracted {len(questions)} raw questions")
        
        print("✅ Validating questions...")
        valid_questions, issues = validate_questions(questions)
        
        if issues:
            print(f"⚠️  Found {len(issues)} validation issues:")
            for issue in issues[:10]:  # Show first 10 issues
                print(f"   • {issue}")
            if len(issues) > 10:
                print(f"   ... and {len(issues) - 10} more issues")
        
        print(f"✅ {len(valid_questions)} valid questions ready for export")
        
        # Save to JSON
        with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
            json.dump(valid_questions, f, ensure_ascii=False, indent=2)
        
        print(f"💾 Saved to {OUTPUT_FILE}")
        
        # Print sample question for verification
        if valid_questions:
            print("\n📋 Sample question:")
            sample = valid_questions[0]
            print(f"Q: {sample['question'][:100]}...")
            for opt, ans in sample['answers'].items():
                marker = "✓" if opt == sample['result'] else " "
                print(f"  {marker} {opt.upper()}: {ans[:50]}...")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        if DEBUG:
            import traceback
            traceback.print_exc()

if __name__ == "__main__":
    main()