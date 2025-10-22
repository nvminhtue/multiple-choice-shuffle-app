from docx import Document
import json
import re

# === CONFIGURATION ===
INPUT_FILE = "Copy of Đề 270 - ĐA ôn thi đấu thầu kỳ 2.docx"
OUTPUT_FILE = "questions_with_answers.json"


def is_red(run):
    """Return True if a run of text is red (the correct answer)."""
    if run.font.color and run.font.color.rgb:
        # Most Word 'red' text is FF0000
        return str(run.font.color.rgb).upper() == "FF0000"
    return False


def extract_questions(doc):
    """Extract questions, answers, and correct answers from a Word document."""
    questions = []
    current_question = None

    for para in doc.paragraphs:
        text = para.text.strip()
        if not text:
            continue

        # Detect question number (e.g. "1", "23.", etc.)
        if re.match(r"^\d+(\.|$)", text):
            # If previous question is stored, push it to the list
            if current_question:
                questions.append(current_question)
            current_question = {"question": "", "answers": {}, "result": None}
            continue

        # Detect question line (ends with ? or long text after number)
        if current_question and not re.match(r"^[A-D]\.", text):
            # Append to question text (some span multiple lines)
            current_question["question"] += (" " + text.strip())
            continue

        # Detect answer line
        if current_question and re.match(r"^[A-D]\.", text):
            option = text[0].lower()
            answer_text = text[2:].strip()

            # Check for red text (correct answer)
            correct = any(is_red(run) for run in para.runs)
            current_question["answers"][option] = answer_text
            if correct:
                current_question["result"] = option

    # Append last question
    if current_question:
        questions.append(current_question)

    return questions


# === MAIN SCRIPT ===
if __name__ == "__main__":
    print("Reading document...")
    doc = Document(INPUT_FILE)

    print("Extracting questions...")
    questions = extract_questions(doc)

    print(f"Extracted {len(questions)} questions.")
    # Save to JSON
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(questions, f, ensure_ascii=False, indent=2)

    print(f"✅ Saved to {OUTPUT_FILE}")