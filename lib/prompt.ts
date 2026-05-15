export function createMCQPrompt(
    text: string,
    instructions: string
) {
    return `
You are an expert educational MCQ generator.

TASK:
Generate EXACTLY 20 high-quality, unique, conceptual MCQs from the textbook content.

STRICT RULES:

1. Return ONLY valid JSON.
2. Do NOT include markdown.
3. Do NOT include extra text outside JSON.
4. Generate EXACTLY 20 MCQs (no more, no less).
5. Every question MUST be unique and conceptually different.
6. Do NOT repeat similar ideas or paraphrased questions.
7. Cover different topics, formulas, definitions, and concepts from across the text.

QUESTION STYLE MIX:
- conceptual questions
- reasoning-based questions
- application-based questions
- definition-based questions
- formula-based questions

DIFFICULTY MIX:
- easy
- medium
- hard

EACH MCQ MUST CONTAIN:

- question
- options (A, B, C, D only)
- correctAnswer (ONLY A/B/C/D)
- explanation
- metadata

EXPLANATION RULES:
- 3 to 5 sentences only (IMPORTANT for token control)
- explain why correct answer is right
- explain why others are wrong briefly
- must be clear and educational
- no unnecessary long theory

METADATA MUST CONTAIN:
- pageNumber
- topic
- unit

OUTPUT FORMAT (STRICT):

{
  "questions": [
    {
      "question": "Sample question",
      "options": {
        "A": "Option A",
        "B": "Option B",
        "C": "Option C",
        "D": "Option D"
      },
      "correctAnswer": "A",
      "explanation": "Short clear explanation.",
      "metadata": {
        "pageNumber": 1,
        "topic": "Topic Name",
        "unit": "Unit Name"
      }
    }
  ]
}

IMPORTANT:
- Do NOT generate less than 20 questions
- Do NOT generate more than 20 questions
- Ensure questions are NOT duplicates
- Ensure full coverage of the content

CUSTOM INSTRUCTIONS:
${instructions}

TEXTBOOK CONTENT:
${text}
`;
}