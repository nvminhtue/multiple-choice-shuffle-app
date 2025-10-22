#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Manual parsing helper for Vietnamese quiz questions
Extracts raw text and helps with manual conversion
"""

from docx import Document
import json
import re
from pathlib import Path

INPUT_FILE = "database.docx"

def extract_raw_text_with_formatting(doc):
    """Extract all text with formatting information for manual review"""
    content = []
    
    for i, para in enumerate(doc.paragraphs):
        if not para.text.strip():
            continue
            
        para_info = {
            'paragraph_number': i,
            'text': para.text.strip(),
            'runs': []
        }
        
        for run in para.runs:
            if run.text.strip():
                run_info = {
                    'text': run.text,
                    'bold': run.bold,
                    'italic': run.italic,
                    'underline': run.underline,
                    'color': None
                }
                
                # Try to get color information
                if run.font.color and run.font.color.rgb:
                    run_info['color'] = str(run.font.color.rgb)
                
                para_info['runs'].append(run_info)
        
        content.append(para_info)
    
    return content

def find_potential_questions(content):
    """Find paragraphs that might be questions"""
    potential_questions = []
    
    for item in content:
        text = item['text']
        
        # Look for question patterns
        if (re.match(r'^\d+[.:\s]', text) or 
            re.match(r'^[Cc]âu\s+\d+', text) or
            '?' in text):
            potential_questions.append(item)
    
    return potential_questions

def find_potential_answers(content):
    """Find paragraphs that might be answers"""
    potential_answers = []
    
    for item in content:
        text = item['text']
        
        # Look for answer patterns
        if re.match(r'^[A-Da-d][.)]\s', text):
            # Check if any run is potentially red
            has_red = any(
                run.get('color') and ('FF' in run.get('color', '') or 'RED' in run.get('color', '').upper())
                for run in item['runs']
            )
            
            item['potentially_correct'] = has_red
            potential_answers.append(item)
    
    return potential_answers

def export_for_manual_review(content, filename="manual_review.json"):
    """Export content for manual review and editing"""
    questions = find_potential_questions(content)
    answers = find_potential_answers(content)
    
    review_data = {
        'instructions': {
            'description': 'Manual review file for quiz questions',
            'steps': [
                '1. Review potential_questions and group them with their answers',
                '2. Check potential_answers for correct answers (marked in red)',
                '3. Create final question objects in the final_questions array',
                '4. Each question should have: question, answers{a,b,c,d}, result'
            ]
        },
        'potential_questions': questions,
        'potential_answers': answers,
        'final_questions': [
            {
                'question': 'Example question text?',
                'answers': {
                    'a': 'Answer A',
                    'b': 'Answer B', 
                    'c': 'Answer C',
                    'd': 'Answer D'
                },
                'result': 'a'
            }
        ]
    }
    
    with open(filename, 'w', encoding='utf-8') as f:
        json.dump(review_data, f, ensure_ascii=False, indent=2)
    
    print(f"📋 Manual review file created: {filename}")
    print(f"📊 Found {len(questions)} potential questions")
    print(f"📊 Found {len(answers)} potential answers")
    
    # Show some examples
    if questions:
        print(f"\n📝 Sample potential question:")
        print(f"   {questions[0]['text'][:100]}...")
    
    if answers:
        print(f"\n📝 Sample potential answers:")
        for ans in answers[:4]:
            marker = "🔴" if ans.get('potentially_correct') else "⚪"
            print(f"   {marker} {ans['text'][:60]}...")

def main():
    """Main function for manual parsing helper"""
    try:
        if not Path(INPUT_FILE).exists():
            print(f"❌ Error: File '{INPUT_FILE}' not found!")
            return
        
        print("📖 Loading document for manual review...")
        doc = Document(INPUT_FILE)
        
        print("🔍 Extracting content with formatting...")
        content = extract_raw_text_with_formatting(doc)
        
        print("📋 Creating manual review file...")
        export_for_manual_review(content)
        
        print("\n✅ Manual review file created!")
        print("📝 Next steps:")
        print("   1. Open manual_review.json")
        print("   2. Review potential questions and answers")
        print("   3. Build final_questions array manually")
        print("   4. Save as questions_with_answers.json when done")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()