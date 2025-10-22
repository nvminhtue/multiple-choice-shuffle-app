#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Diagnostic parser to understand the table structure
"""

from docx import Document
import json
from pathlib import Path

INPUT_FILE = "database.docx"

def analyze_table_structure(doc):
    """Analyze the structure of tables in the document"""
    print("🔍 Analyzing document structure...")
    
    for table_idx, table in enumerate(doc.tables):
        print(f"\n📊 Table {table_idx + 1}:")
        print(f"   Rows: {len(table.rows)}")
        print(f"   Columns: {len(table.columns)}")
        
        # Analyze first few rows to understand structure
        print("\n📋 First 5 rows structure:")
        for row_idx in range(min(5, len(table.rows))):
            row = table.rows[row_idx]
            print(f"\n   Row {row_idx + 1} ({len(row.cells)} cells):")
            
            for cell_idx, cell in enumerate(row.cells):
                cell_text = cell.text.strip()
                has_red = is_red_text(cell)
                
                print(f"      Cell {cell_idx + 1}: '{cell_text[:100]}{'...' if len(cell_text) > 100 else ''}' {'[RED]' if has_red else ''}")
        
        # Look for patterns in a sample of rows
        print(f"\n🔍 Analyzing patterns in rows 10-15:")
        for row_idx in range(10, min(15, len(table.rows))):
            row = table.rows[row_idx]
            print(f"\n   Row {row_idx + 1}:")
            
            for cell_idx, cell in enumerate(row.cells):
                cell_text = cell.text.strip()
                has_red = is_red_text(cell)
                
                if cell_text:
                    print(f"      Col {cell_idx + 1}: '{cell_text[:80]}{'...' if len(cell_text) > 80 else ''}' {'[RED]' if has_red else ''}")

def is_red_text(cell):
    """Check if any text in a cell is red"""
    for paragraph in cell.paragraphs:
        for run in paragraph.runs:
            if run.font.color and run.font.color.rgb:
                rgb_str = str(run.font.color.rgb).upper()
                if any(red in rgb_str for red in ["FF0000", "DC143C", "B22222", "8B0000", "C00000"]):
                    return True
    return False

def export_sample_data(doc, num_rows=20):
    """Export sample data for manual inspection"""
    sample_data = []
    
    if doc.tables:
        table = doc.tables[0]  # Use first table
        
        for row_idx in range(min(num_rows, len(table.rows))):
            row = table.rows[row_idx]
            row_data = {
                'row_number': row_idx + 1,
                'cells': []
            }
            
            for cell_idx, cell in enumerate(row.cells):
                cell_text = cell.text.strip()
                has_red = is_red_text(cell)
                
                if cell_text:  # Only include non-empty cells
                    row_data['cells'].append({
                        'column': cell_idx + 1,
                        'text': cell_text,
                        'has_red_text': has_red
                    })
            
            if row_data['cells']:  # Only include rows with content
                sample_data.append(row_data)
    
    # Save sample data
    with open('table_sample.json', 'w', encoding='utf-8') as f:
        json.dump(sample_data, f, ensure_ascii=False, indent=2)
    
    print(f"\n💾 Saved sample data to table_sample.json")
    return sample_data

def main():
    """Main diagnostic function"""
    try:
        if not Path(INPUT_FILE).exists():
            print(f"❌ Error: File '{INPUT_FILE}' not found!")
            return
        
        doc = Document(INPUT_FILE)
        print(f"📄 Document loaded with {len(doc.paragraphs)} paragraphs and {len(doc.tables)} tables")
        
        # Analyze table structure
        analyze_table_structure(doc)
        
        # Export sample data
        sample_data = export_sample_data(doc)
        
        print(f"\n✅ Analysis complete!")
        print(f"📊 Sample data exported: {len(sample_data)} rows")
        print("\n📝 Next steps:")
        print("   1. Review table_sample.json to understand the structure")
        print("   2. Identify which columns contain questions, answers, and correct answers")
        print("   3. Update the parser based on the actual structure")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()