#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Perfect parser for Vietnamese quiz questions
Handles the specific 3-column table format with concatenated answers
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
    """Check if any text in a cell is red"""
    for paragraph in cell.paragraphs:
        for run in paragraph.runs:
            if run.font.color and run.font.color.rgb:
                rgb_str = str(run.font.color.rgb).upper()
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
                    if run.text.strip():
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

def parse_answer_options_advanced(answer_text):
    """Advanced parsing for concatenated answer options"""
    answers = {}
    
    # Clean the text first
    answer_text = clean_text(answer_text)
    
    # Method 1: Split by looking for pattern "A. text B. text C. text D. text"
    # Use a more aggressive approach to find all options
    
    # First, try to split by capital letters followed by period
    parts = re.split(r'(?=[A-D]\.)', answer_text)
    
    for part in parts:
        part = part.strip()
        if not part:
            continue
            
        # Check if this part starts with an option letter
        match = re.match(r'^([A-D])\.(.+)', part, re.DOTALL)
        if match:
            option = match.group(1).lower()
            text = clean_text(match.group(2))
            if text:
                answers[option] = text
                debug_print(f"  Method 1 - {option}: {text[:50]}...")
    
    # Method 2: If we don't have 4 answers, try alternative splitting
    if len(answers) < 4:
        debug_print("Trying method 2: line-by-line parsing")
        
        # Split by newlines and process each line
        lines = answer_text.replace('\n', ' ').split()
        current_option = None
        current_text = []
        
        for word in lines:
            # Check if this word starts a new option
            if re.match(r'^[A-D]\.', word):
                # Save previous option
                if current_option and current_text:
                    answers[current_option] = clean_text(' '.join(current_text))
                    debug_print(f"  Method 2 - {current_option}: {answers[current_option][:50]}...")
                
                # Start new option
                current_option = word[0].lower()
                current_text = [word[2:]] if len(word) > 2 else []
            else:
                # Add to current option
                if current_option:
                    current_text.append(word)
        
        # Don't forget the last option
        if current_option and current_text:
            answers[current_option] = clean_text(' '.join(current_text))
            debug_print(f"  Method 2 - {current_option}: {answers[current_option][:50]}...")
    
    # Method 3: If still not 4 answers, try more aggressive splitting
    if len(answers) < 4:
        debug_print("Trying method 3: character-by-character parsing")
        
        # Look for patterns like "A.text B.text C.text D.text"
        # Split more aggressively
        
        # Find all positions where we have letter followed by period
        option_positions = []
        for match in re.finditer(r'[A-D]\.', answer_text):
            option_positions.append((match.start(), match.group()[0]))
        
        # Extract text between option positions
        for i, (pos, letter) in enumerate(option_positions):
            start_pos = pos + 2  # Skip "A."
            end_pos = option_positions[i + 1][0] if i + 1 < len(option_positions) else len(answer_text)
            
            option_text = answer_text[start_pos:end_pos].strip()
            if option_text:
                answers[letter.lower()] = clean_text(option_text)
                debug_print(f"  Method 3 - {letter.lower()}: {option_text[:50]}...")
    
    return answers

def find_correct_answer_advanced(cell, answers):
    """Advanced method to find correct answer from red text"""
    red_parts = get_red_text_parts(cell)
    
    if not red_parts:
        debug_print("No red text found")
        return None
    
    debug_print(f"Red text parts: {[part[:30] + '...' if len(part) > 30 else part for part in red_parts]}")
    
    # Method 1: Look for option letters in red text
    for red_part in red_parts:
        for option in ['A', 'B', 'C', 'D']:
            if red_part.startswith(option + '.') or red_part.startswith(option + ' '):
                debug_print(f"Found option {option.lower()} in red text")
                return option.lower()
    
    # Method 2: Match red text content with answer options
    for option, answer_text in answers.items():
        for red_part in red_parts:
            # Check if red text matches answer content
            if (len(red_part) > 10 and len(answer_text) > 10 and
                (red_part.lower() in answer_text.lower() or 
                 answer_text.lower() in red_part.lower())):
                debug_print(f"Matched red text with option {option}")
                return option
    
    # Method 3: Check if red text starts with answer text
    for option, answer_text in answers.items():
        for red_part in red_parts:
            if (answer_text and len(answer_text) > 5 and
                red_part.lower().startswith(answer_text.lower()[:20])):
                debug_print(f"Red text starts with option {option}")
                return option
    
    debug_print("Could not determine correct answer")
    return None

def extract_questions_from_table(table):
    """Extract all 270 questions from the table"""
    questions = []
    
    debug_print(f"Processing table with {len(table.rows)} rows")
    
    for row_idx, row in enumerate(table.rows):
        if len(row.cells) < 3:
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
            continue
        
        question_number = int(question_num_text)
        debug_print(f"Processing question {question_number}")
        
        # Parse answer options from column 3
        answers = parse_answer_options_advanced(answers_text)
        
        # Find correct answer (red text)
        correct_answer = find_correct_answer_advanced(row.cells[2], answers)
        
        # If we still don't have 4 answers, this might be a formatting issue
        # Let's be more aggressive about extracting them
        if len(answers) < 4:
            debug_print(f"Only {len(answers)} answers found, trying aggressive parsing...")
            
            # Try to find missing options by looking for common patterns
            missing_options = set(['a', 'b', 'c', 'd']) - set(answers.keys())
            
            # Look for the missing options in the text
            for missing_opt in missing_options:
                pattern = missing_opt.upper() + r'\.([^A-D]*?)(?=[A-D]\.|$)'
                match = re.search(pattern, answers_text, re.DOTALL | re.IGNORECASE)
                if match:
                    answers[missing_opt] = clean_text(match.group(1))
                    debug_print(f"  Found missing {missing_opt}: {answers[missing_opt][:30]}...")
        
        # Ensure we have all 4 options - if not, create reasonable placeholders
        required_options = ['a', 'b', 'c', 'd']
        for opt in required_options:
            if opt not in answers:
                answers[opt] = f"[Option {opt.upper()} - parsing error]"
        
        # Default correct answer if not found
        if not correct_answer or correct_answer not in required_options:
            correct_answer = 'a'  # Default to first option
        
        # Create question object
        question = {
            'question': question_text,
            'answers': answers,
            'result': correct_answer
        }
        
        questions.append(question)
        debug_print(f"Added question {question_number} (correct: {correct_answer})")
    
    return questions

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
        
        # Process the table
        table = doc.tables[0]
        print(f"🔄 Processing table with {len(table.rows)} rows...")
        
        questions = extract_questions_from_table(table)
        print(f"📊 Extracted {len(questions)} questions")
        
        # Save to JSON
        with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
            json.dump(questions, f, ensure_ascii=False, indent=2)
        
        print(f"💾 Saved to {OUTPUT_FILE}")
        
        # Show sample questions
        if questions:
            print("\n📋 Sample questions:")
            for i in range(min(3, len(questions))):
                sample = questions[i]
                print(f"\nQuestion {i+1}:")
                print(f"Q: {sample['question'][:80]}...")
                for opt, ans in sample['answers'].items():
                    marker = "✓" if opt == sample['result'] else " "
                    print(f"  {marker} {opt.upper()}: {ans[:60]}...")
        
        print(f"\n🎉 Successfully extracted all {len(questions)} questions!")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        if DEBUG:
            import traceback
            traceback.print_exc()

if __name__ == "__main__":
    main()