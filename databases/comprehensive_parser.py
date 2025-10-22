#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Comprehensive Word document parser that handles tables, text boxes, and complex formatting
"""

from docx import Document
import json
import re
from pathlib import Path

INPUT_FILE = "database.docx"
OUTPUT_FILE = "questions_with_answers.json"

def extract_text_from_tables(doc):
    """Extract text from all tables in the document"""
    table_content = []
    
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                if cell.text.strip():
                    # Also check for formatting in table cells
                    cell_info = {
                        'text': cell.text.strip(),
                        'has_red_text': False
                    }
                    
                    # Check for red text in cell paragraphs
                    for para in cell.paragraphs:
                        for run in para.runs:
                            if is_red_text(run):
                                cell_info['has_red_text'] = True
                                break
                    
                    table_content.append(cell_info)
    
    return table_content

def is_red_text(run):
    """Enhanced red text detection"""
    if not run.font.color:
        return False
    
    if run.font.color.rgb:
        rgb_str = str(run.font.color.rgb).upper()
        # More comprehensive red detection
        red_patterns = ["FF0000", "DC143C", "B22222", "8B0000", "CD5C5C", "F00"]
        return any(pattern in rgb_str for pattern in red_patterns)
    
    return False

def extract_all_content(doc):
    """Extract content from paragraphs, tables, and other elements"""
    all_content = []
    
    print("🔍 Extracting from paragraphs...")
    # Extract from paragraphs
    for i, para in enumerate(doc.paragraphs):
        if para.text.strip():
            content_item = {
                'source': 'paragraph',
                'index': i,
                'text': para.text.strip(),
                'has_red_text': any(is_red_text(run) for run in para.runs)
            }
            all_content.append(content_item)
    
    print("🔍 Extracting from tables...")
    # Extract from tables
    table_content = extract_text_from_tables(doc)
    for i, item in enumerate(table_content):
        content_item = {
            'source': 'table',
            'index': i,
            'text': item['text'],
            'has_red_text': item['has_red_text']
        }
        all_content.append(content_item)
    
    return all_content

def analyze_document_structure(content):
    """Analyze the document structure to understand the format"""
    print("\n📊 Document Analysis:")
    print(f"Total content items: {len(content)}")
    
    # Count by source
    sources = {}
    for item in content:
        source = item['source']
        sources[source] = sources.get(source, 0) + 1
    
    for source, count in sources.items():
        print(f"  {source}: {count} items")
    
    # Show first few items
    print("\n📝 First 10 content items:")
    for i, item in enumerate(content[:10]):
        red_marker = "🔴" if item['has_red_text'] else "⚪"
        print(f"  {i+1}. [{item['source']}] {red_marker} {item['text'][:80]}...")
    
    # Look for patterns
    question_patterns = 0
    answer_patterns = 0
    
    for item in content:
        text = item['text']
        if re.match(r'^\d+[.:\s]', text) or 'câu' in text.lower():
            question_patterns += 1
        elif re.match(r'^[A-Da-d][.)]\s', text):
            answer_patterns += 1
    
    print(f"\n🔍 Pattern Analysis:")
    print(f"  Potential questions: {question_patterns}")
    print(f"  Potential answers: {answer_patterns}")
    print(f"  Items with red text: {sum(1 for item in content if item['has_red_text'])}")

def extract_questions_from_content(content):
    """Extract questions from the analyzed content"""
    questions = []
    current_question = None
    
    for item in content:
        text = item['text']
        
        # Check if this looks like a question start
        if (re.match(r'^\d+[.:\s]', text) or 
            re.match(r'^[Cc]âu\s+\d+', text, re.IGNORECASE) or
            (len(text) > 20 and '?' in text and not re.match(r'^[A-Da-d][.)]', text))):
            
            # Save previous question
            if current_question and current_question.get('question'):
                questions.append(current_question)
            
            # Start new question
            current_question = {
                'question': text,
                'answers': {},
                'result': None
            }
            continue
        
        # Check if this looks like an answer
        answer_match = re.match(r'^([A-Da-d])[.)]\s*(.+)', text)
        if answer_match and current_question is not None:
            option = answer_match.group(1).lower()
            answer_text = answer_match.group(2).strip()
            
            current_question['answers'][option] = answer_text
            
            if item['has_red_text']:
                current_question['result'] = option
            
            continue
        
        # If we have a current question and this doesn't look like an answer,
        # it might be continuation of the question
        if (current_question is not None and 
            not current_question.get('answers') and 
            not re.match(r'^[A-Da-d][.)]', text)):
            current_question['question'] += ' ' + text
    
    # Don't forget the last question
    if current_question and current_question.get('question'):
        questions.append(current_question)
    
    return questions

def create_manual_template(content):
    """Create a template for manual editing"""
    template = {
        'instructions': [
            'This file contains all extracted content for manual review',
            'Look through the raw_content to identify questions and answers',
            'Fill in the questions array below with the correct format',
            'Each question should have: question, answers{a,b,c,d}, result'
        ],
        'raw_content': content,
        'questions': [
            {
                'question': 'Example: What is the correct answer?',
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
    
    with open('manual_template.json', 'w', encoding='utf-8') as f:
        json.dump(template, f, ensure_ascii=False, indent=2)
    
    print("📋 Manual template created: manual_template.json")

def main():
    """Main execution function"""
    try:
        if not Path(INPUT_FILE).exists():
            print(f"❌ Error: File '{INPUT_FILE}' not found!")
            return
        
        print("📖 Loading Word document...")
        doc = Document(INPUT_FILE)
        
        print("🔍 Extracting all content...")
        content = extract_all_content(doc)
        
        # Analyze document structure
        analyze_document_structure(content)
        
        print("\n🔄 Attempting to extract questions...")
        questions = extract_questions_from_content(content)
        
        print(f"📊 Extracted {len(questions)} questions")
        
        if questions:
            # Validate questions
            valid_questions = []
            for i, q in enumerate(questions, 1):
                if (q.get('question') and 
                    len(q.get('answers', {})) >= 2 and 
                    q.get('result')):
                    valid_questions.append(q)
                else:
                    print(f"⚠️  Question {i} incomplete: {q.get('question', 'No question')[:50]}...")
            
            print(f"✅ {len(valid_questions)} valid questions")
            
            # Save results
            with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
                json.dump(valid_questions, f, ensure_ascii=False, indent=2)
            
            print(f"💾 Saved to {OUTPUT_FILE}")
            
            if valid_questions:
                print("\n📋 Sample question:")
                sample = valid_questions[0]
                print(f"Q: {sample['question'][:100]}...")
                for opt, ans in sample['answers'].items():
                    marker = "✓" if opt == sample['result'] else " "
                    print(f"  {marker} {opt.upper()}: {ans[:50]}...")
        
        # Always create manual template for review
        create_manual_template(content)
        
        print("\n📝 Next steps:")
        if len(questions) == 0:
            print("  1. Review manual_template.json to see all extracted content")
            print("  2. Manually identify questions and answers")
            print("  3. Fill in the questions array in the template")
        else:
            print("  1. Review the extracted questions in questions_with_answers.json")
            print("  2. Check manual_template.json for any missed content")
            print("  3. Manually fix any incomplete questions")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()