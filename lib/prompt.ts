export function createMCQPrompt(text: string, instructions: string) {
  return `
You are an expert educational MCQ generator.

TASK:
Generate EXACTLY 20 high-quality MCQs from the textbook content.

OUTPUT STRUCTURE (STRICT JSON ONLY):

{
  "fullQA": [ ...15 MCQs... ],
  "uniqueQA": [ ...5 MCQs... ]
}

STRICT RULES:

1. Return ONLY valid JSON (no markdown, no extra text).
2. Generate EXACTLY 20 MCQs total:
   - First 15 → fullQA
   - Last 5 → uniqueQA
3. DO NOT mix or overlap questions between sections.
4. fullQA = standard coverage of textbook content
5. uniqueQA = highly creative, tricky, application-heavy, or edge-case questions
6. No duplicate concepts across ALL 20 questions.

QUESTION STYLE MIX:
- conceptual
- reasoning-based
- application-based
- definition-based
- formula-based

DIFFICULTY MIX:
- easy
- medium
- hard

EACH MCQ MUST CONTAIN:

- question
- options (A, B, C, D only)
- correctAnswer (ONLY A/B/C/D)
- explanation (3–5 sentences only)
- metadata (pageNumber, topic, unit)

EXPLANATION RULES:
- 3 to 5 sentences only
- explain why correct is right
- briefly why others are wrong
- must be clear and educational

METADATA:
- pageNumber
- topic
- unit

CRITICAL RULES:
- fullQA must contain 15 questions exactly
- uniqueQA must contain 5 questions exactly
- total must be exactly 20
- no repetition across sections
- ensure coverage across entire text

CUSTOM INSTRUCTIONS:
${instructions}

TEXTBOOK CONTENT:
${text}
`;
}