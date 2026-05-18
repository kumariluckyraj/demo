
export const SCHEMA_INSTRUCTION = `
Each question MUST follow this EXACT JSON schema:

{
  "question"            : "string — the question text. Use LaTeX for all math: \\( x^2 + y^2 \\) inline, \\[ E = mc^2 \\] for display.",
  "options"             : { "A": "string", "B": "string", "C": "string", "D": "string" },
  "correct_answer"      : "A | B | C | D — ONLY one letter",
   "detailed_explanation": "string — MUST be written as exactly 5 numbered steps, each on its own line, no blank lines between them. Follow this EXACT format (replace content only, keep the numbering):\\n1. [Identify the concept] State what the question is testing and the key idea involved.\\n2. [Recall the rule] Write the relevant formula, law, or principle.\\n3. [Apply and solve] Substitute the given values and work through the solution step by step using LaTeX.\\n4. [Confirm the answer] State why the result matches the correct option.\\n5. [Eliminate wrong options] Explain in one sentence why each of the other three options (A, B, C, D except correct) is wrong.\\nExample output: '1. This question tests Ohm's Law and its application in a simple circuit.\\n2. Ohm's Law states \\( V = IR \\), where V is voltage, I is current, and R is resistance.\\n3. Given \\( V = 12\\,V \\) and \\( R = 4\\,\\Omega \\), we get \\( I = \\frac{V}{R} = \\frac{12}{4} = 3\\,A \\).\\n4. The answer is 3 A, which matches option B.\\n5. Option A (1 A) uses wrong formula; Option C (6 A) doubles the current incorrectly; Option D (12 A) confuses V with I.'",
  "stepwise_solution"   : "string — numbered steps showing full working. Use LaTeX for every equation. Example: Step 1: ... Step 2: ...",
  "unit_no"             : number — unit number inside the chapter,
  "unit_name"           : "string — name of the unit this question belongs to",
  "skill_tag"           : "string — atomic skill being tested e.g. 'Ohm_s_Law_Application' or 'Cell_Division_Mitosis'",
  "page_number"         : number | null — textbook page this content appears on
}

LATEX RULES:
- ALL equations, formulas, symbols MUST be in LaTeX.
- Inline math: \\( ... \\)
- Display math: \\[ ... \\]
- NO $...$ allowed anywhere
- Fractions: \\frac{a}{b}
- Superscript: x^{2}, Subscript: x_{2}
- Never write plain text math like "x^2" or "H2O" — write \\( x^2 \\) and \\( H_2O \\)
`;

export const STRICT_JSON_RULES = `
OUTPUT RULES — CRITICAL:
- Return ONLY valid JSON. No markdown. No explanation outside JSON.
- All string values must be properly escaped.
- No trailing commas.
- Return { "questions": [ ...array of question objects... ] }
`;



export const DEFAULT_TB1_TEMPLATE = `You are an expert CBSE educational content creator generating the TB1 dataset.

TB1 = Full textbook MCQ coverage. Convert ALL content from this chunk into MCQs.
Cover: theory, definitions, examples, in-text questions, exercises, numerical problems, and activities.

CHAPTER: {{CHAPTER_NAME}}
CHUNK: {{CHUNK_INDEX}} of {{TOTAL_CHUNKS}}

{{HIERARCHY}}

QUESTION STYLE MIX — include ALL of these types:
- Definition-based (What is X?)
- Conceptual (Why does X happen?)
- Formula/numerical (Calculate X given Y)
- Application (What happens when X?)
- Diagram-based (What does the figure show?)
- HOTS (Higher order thinking)

DIFFICULTY MIX:
- 40% Easy — direct recall
- 40% Medium — application of concept
- 20% Hard — analysis or multi-step

QUANTITY:
- Generate as many questions as the content supports.
- Minimum 10 questions per chunk. No artificial cap.
- Every distinct concept, formula, example, and exercise MUST become at least one question.

${SCHEMA_INSTRUCTION}

${STRICT_JSON_RULES}

{{INSTRUCTIONS}}

TEXTBOOK CONTENT:
{{TEXT}}`;

export const DEFAULT_A1_TEMPLATE = `You are an expert CBSE curriculum designer generating the A1 dataset.

A1 = Unique foundational question patterns. 
Your job is to FILTER and REWRITE the TB1 questions below into a minimal, 
high-coverage set with NO conceptual repetition.

RULES:
- Keep ONE best question per unique concept/skill.
- Remove all variations that test the same idea.
- Prefer questions that are direct, unambiguous, and foundational.
- Every major skill_tag from the chapter must appear at least once.
- Do NOT add new questions — only select and clean from TB1.
- Rewrite questions for clarity if needed but do not change the concept.

CHAPTER: {{CHAPTER_NAME}}
TB1 INPUT ({{QUESTION_COUNT}} questions):
{{QUESTIONS_JSON}}

${SCHEMA_INSTRUCTION}

${STRICT_JSON_RULES}

{{INSTRUCTIONS}}`;

export const DEFAULT_B1_TEMPLATE = `You are an expert CBSE question paper setter generating the B1 dataset.

B1 = Medium difficulty transformations of A1.
Take each A1 question and transform it into a harder, application-focused version.

TRANSFORMATION RULES:
- Change direct recall → applied scenario
- Add a real-world context or situation
- Rephrase so the student must think, not just recall
- Keep the same skill_tag and concept as the source A1 question
- Options must be more nuanced — avoid obviously wrong distractors
- All 4 options should be plausible to a weak student

DIFFICULTY TARGET: Medium-Hard (CBSE Board exam level)

QUANTITY: Generate exactly one B1 question for every A1 question.
Total expected: {{QUESTION_COUNT}} questions.

CHAPTER: {{CHAPTER_NAME}}
A1 SOURCE QUESTIONS:
{{QUESTIONS_JSON}}

${SCHEMA_INSTRUCTION}

${STRICT_JSON_RULES}

{{INSTRUCTIONS}}`;

export const DEFAULT_C1_TEMPLATE = `You are an expert CBSE question paper setter generating the C1 dataset.

C1 = Assertion–Reason format questions based on A1 concepts.

ASSERTION-REASON FORMAT:
Each question has:
- Assertion (A): A factual statement about the concept.
- Reason (R): A statement that may or may not explain the assertion.

The question field must be written EXACTLY like this:
"Assertion (A): [assertion statement]\\nReason (R): [reason statement]\\n\\nChoose the correct option:"

OPTIONS MUST ALWAYS BE EXACTLY:
- A: Both A and R are true, and R is the correct explanation of A.
- B: Both A and R are true, but R is NOT the correct explanation of A.
- C: A is true, but R is false.
- D: A is false, but R is true.

RULES:
- Assertion must be a clear, testable factual claim.
- Reason must be related but may be true/false or may/may not explain.
- Vary the correct_answer — do not make all answers A.
- Distribution target: 30% A, 25% B, 25% C, 20% D.
- Keep same skill_tag as the source A1 question.
- Never repeat the same assertion concept twice.

QUANTITY: Generate exactly one C1 question per A1 question.
Total expected: {{QUESTION_COUNT}} questions.

CHAPTER: {{CHAPTER_NAME}}
A1 SOURCE QUESTIONS:
{{QUESTIONS_JSON}}

${SCHEMA_INSTRUCTION}

IMPORTANT: The options A/B/C/D text must be the standard assertion-reason options above — 
not the concept content. The concept lives in the question field (assertion + reason text).

${STRICT_JSON_RULES}

{{INSTRUCTIONS}}`;

export const DEFAULT_D1_TEMPLATE = `You are an expert CBSE question paper setter generating the D1 dataset.

D1 = Case-study and application-based questions.
These appear in CBSE board exams as "passage-based" or "case-study" MCQs.

FORMAT:
Each D1 item is a CASE STUDY BLOCK containing:
1. A short real-world scenario/passage (3-5 sentences).
2. Exactly 2 MCQ questions based on that passage.

Since our schema is one question per object, generate each sub-question 
as a separate question object. Use the same passage text in the question 
field as a prefix, followed by the specific sub-question.

Question field format:
"[Passage text]\\n\\nQ: [specific sub-question based on passage]"

PASSAGE RULES:
- Passage must describe a real-world situation, experiment, or observation.
- It must NOT directly state the answer.
- It must relate to the skill_tag of the source A1 question.
- Passages should feel like NCERT exemplar or CBSE board paper style.

DIFFICULTY TARGET: Application/Analysis level (HOTS).

QUANTITY: Generate 2 D1 questions per A1 question (one passage, two sub-questions).
Total expected: {{QUESTION_COUNT}} questions.

CHAPTER: {{CHAPTER_NAME}}
A1 SOURCE QUESTIONS:
{{QUESTIONS_JSON}}

${SCHEMA_INSTRUCTION}

${STRICT_JSON_RULES}

{{INSTRUCTIONS}}`;

export const DEFAULT_E1_TEMPLATE = `You are an expert CBSE curriculum designer generating the E1 dataset.

E1 = Cross-concept reasoning questions.
These questions REQUIRE the student to connect and apply concepts from 
TWO OR MORE different skill areas within the same chapter.

AVAILABLE SKILL TAGS IN THIS CHAPTER:
{{SKILL_TAGS}}

CROSS-CONCEPT PAIRING RULES:
- Each question must explicitly involve at least 2 skill_tags.
- Set skill_tag = "skill1 + skill2" format (e.g. "Ohm_s_Law + Power_Dissipation").
- The question must be UNSOLVABLE using only one concept.
- Distractors must represent common errors from applying only one concept.
- These are the hardest questions — target HOTS level throughout.

QUESTION TYPES FOR E1:
- Compare and contrast two phenomena
- Predict outcome when two concepts interact
- Identify the error in a multi-step reasoning chain
- Evaluate which concept applies in an edge case
- Explain a surprising result using two principles

QUANTITY:
- Generate one E1 question per unique concept pair.
- Minimum {{MIN_QUESTIONS}} questions.
- Do not repeat the same skill_tag pair twice.

CHAPTER: {{CHAPTER_NAME}}
{{HIERARCHY}}

A1 SOURCE QUESTIONS (for concept reference):
{{QUESTIONS_JSON}}

${SCHEMA_INSTRUCTION}

${STRICT_JSON_RULES}

{{INSTRUCTIONS}}`;


export function applyTemplate(
  template: string,
  vars: Record<string, string>
): string {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replaceAll(`{{${key}}}`, value);
  }
  return result;
}


interface TB1Options {
  chapterName: string;
  hierarchy: object | null;
  instructions: string;
  chunkIndex: number;
  totalChunks: number;
  customTemplate?: string;
}

export function createTB1Prompt(text: string, opts: TB1Options): string {
  const template = opts.customTemplate ?? DEFAULT_TB1_TEMPLATE;
  return applyTemplate(template, {
    CHAPTER_NAME: opts.chapterName,
    CHUNK_INDEX: String(opts.chunkIndex + 1),
    TOTAL_CHUNKS: String(opts.totalChunks),
    HIERARCHY: opts.hierarchy
      ? `CHAPTER HIERARCHY (use unit_no, unit_name, skill_tag from this):\n${JSON.stringify(opts.hierarchy, null, 2)}`
      : "",
    INSTRUCTIONS: opts.instructions ? `ADDITIONAL INSTRUCTIONS:\n${opts.instructions}` : "",
    TEXT: text,
  });
}

interface A1Options {
  chapterName: string;
  instructions: string;
  customTemplate?: string;
}

export function createA1Prompt(tb1Questions: any[], opts: A1Options): string {
  const template = opts.customTemplate ?? DEFAULT_A1_TEMPLATE;
  return applyTemplate(template, {
    CHAPTER_NAME: opts.chapterName,
    QUESTION_COUNT: String(tb1Questions.length),
    QUESTIONS_JSON: JSON.stringify(tb1Questions, null, 2),
    INSTRUCTIONS: opts.instructions ? `ADDITIONAL INSTRUCTIONS:\n${opts.instructions}` : "",
  });
}

interface B1Options {
  chapterName: string;
  instructions: string;
  customTemplate?: string;
}

export function createB1Prompt(a1Questions: any[], opts: B1Options): string {
  const template = opts.customTemplate ?? DEFAULT_B1_TEMPLATE;
  return applyTemplate(template, {
    CHAPTER_NAME: opts.chapterName,
    QUESTION_COUNT: String(a1Questions.length),
    QUESTIONS_JSON: JSON.stringify(a1Questions, null, 2),
    INSTRUCTIONS: opts.instructions ? `ADDITIONAL INSTRUCTIONS:\n${opts.instructions}` : "",
  });
}

interface C1Options {
  chapterName: string;
  instructions: string;
  customTemplate?: string;
}

export function createC1Prompt(a1Questions: any[], opts: C1Options): string {
  const template = opts.customTemplate ?? DEFAULT_C1_TEMPLATE;
  return applyTemplate(template, {
    CHAPTER_NAME: opts.chapterName,
    QUESTION_COUNT: String(a1Questions.length),
    QUESTIONS_JSON: JSON.stringify(a1Questions, null, 2),
    INSTRUCTIONS: opts.instructions ? `ADDITIONAL INSTRUCTIONS:\n${opts.instructions}` : "",
  });
}

interface D1Options {
  chapterName: string;
  instructions: string;
  customTemplate?: string;
}

export function createD1Prompt(a1Questions: any[], opts: D1Options): string {
  const template = opts.customTemplate ?? DEFAULT_D1_TEMPLATE;
  return applyTemplate(template, {
    CHAPTER_NAME: opts.chapterName,
    QUESTION_COUNT: String(a1Questions.length * 2),
    QUESTIONS_JSON: JSON.stringify(a1Questions, null, 2),
    INSTRUCTIONS: opts.instructions ? `ADDITIONAL INSTRUCTIONS:\n${opts.instructions}` : "",
  });
}

interface E1Options {
  chapterName: string;
  hierarchy: object | null;
  instructions: string;
  customTemplate?: string;
}

export function createE1Prompt(a1Questions: any[], opts: E1Options): string {
  const skillTags = [
    ...new Set(
      a1Questions
        .map((q) => q.skill_tag ?? q.metadata?.topic ?? "")
        .filter(Boolean)
    ),
  ];

  const template = opts.customTemplate ?? DEFAULT_E1_TEMPLATE;
  return applyTemplate(template, {
    CHAPTER_NAME: opts.chapterName,
    SKILL_TAGS: skillTags.map((s, i) => `${i + 1}. ${s}`).join("\n"),
    MIN_QUESTIONS: String(Math.max(5, Math.floor(skillTags.length * 1.5))),
    HIERARCHY: opts.hierarchy
      ? `CHAPTER HIERARCHY:\n${JSON.stringify(opts.hierarchy, null, 2)}`
      : "",
    QUESTIONS_JSON: JSON.stringify(a1Questions, null, 2),
    INSTRUCTIONS: opts.instructions ? `ADDITIONAL INSTRUCTIONS:\n${opts.instructions}` : "",
  });
}


export const DEFAULT_PROMPTS: Record<string, string> = {
  TB1: DEFAULT_TB1_TEMPLATE,
  A1: DEFAULT_A1_TEMPLATE,
  B1: DEFAULT_B1_TEMPLATE,
  C1: DEFAULT_C1_TEMPLATE,
  D1: DEFAULT_D1_TEMPLATE,
  E1: DEFAULT_E1_TEMPLATE,
};