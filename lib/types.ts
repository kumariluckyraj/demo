

export type SetType = "TB1" | "A1" | "B1" | "C1" | "D1" | "E1";


export interface Skill {
    skill_tag: string;
    skill_name: string;
    description: string;
    bloom_level: BloomLevel;
}

export type BloomLevel =
    | "Remember"
    | "Understand"
    | "Apply"
    | "Analyse"
    | "Evaluate"
    | "Create";

export interface Unit {
    unit_no: number;
    unit_name: string;
    page_start: number | null;
    page_end: number | null;
    skills: Skill[];
}

export interface Chapter {
    chapter_no: number;
    chapter_name: string;
    subject: string;
    class: number;
    board: "CBSE";
    units: Unit[];
}

export interface HierarchyTree {
    chapter: Chapter;
    total_units: number;
    total_skills: number;
    extracted_at: string;
}



export interface QuestionOptions {
    A: string;
    B: string;
    C: string;
    D: string;
}

export interface Question {
    question_id: string;
    set_name: SetType;
    chapter_name: string;
    unit_no: number;
    unit_name: string;
    skill_tag: string;
    page_number: number | null;
    difficulty: "easy" | "medium" | "hard";

    question: string;
    options: QuestionOptions;
    correct_answer: "A" | "B" | "C" | "D";
    detailed_explanation: string;
    stepwise_solution: string;
}


export type AssertionReasonQuestion = Question;

export type CaseStudyQuestion = Question;

export type CrossConceptQuestion = Question;


export interface QuestionSet {
    set_name: SetType;
    chapter_name: string;
    generated_at: string;
    total: number;
    questions: Question[];

}


export type UserAnswers = Record<string, "A" | "B" | "C" | "D">;

export interface QuestionResult {
    question_id: string;
    question: string;
    correct_answer: string;
    user_answer: string | null;
    is_correct: boolean;
    is_skipped: boolean;
    detailed_explanation: string;
    stepwise_solution: string;
    skill_tag: string;
    unit_no: number;
    unit_name: string;
}

export interface SkillScore {
    skill_tag: string;
    unit_name: string;
    total: number;
    correct: number;
    wrong: number;
    skipped: number;
    percentage: number;
    mastered: boolean;
    needs_retry: boolean;
}

export interface UnitScore {
    unit_no: number;
    unit_name: string;
    total: number;
    correct: number;
    wrong: number;
    skipped: number;
    percentage: number;
}

export type Grade = "A+" | "A" | "B+" | "B" | "C" | "D" | "F";

export interface OverallScore {
    total: number;
    correct: number;
    wrong: number;
    skipped: number;
    percentage: number;
    grade: Grade;
}

export interface AdaptiveRecommendation {
    next_set: SetType;
    focus_skills: string[];
    message: string;
}

export interface ScoreResult {
    success: boolean;
    set_name: SetType;
    score: OverallScore;
    skill_scores: SkillScore[];
    unit_scores: UnitScore[];
    weak_skills: string[];
    mastered_skills: string[];
    recommendation: AdaptiveRecommendation;
    results: QuestionResult[];
}



export interface StudentSkillState {
    skill_tag: string;
    attempts: number;
    correct: number;
    percentage: number;
    mastered: boolean;
    last_attempted: string;
}

export interface StudentProfile {
    student_id: string;
    chapter_name: string;
    set_name: SetType;
    skill_states: StudentSkillState[];
    updated_at: string;
}


export interface UploadPDFRequest {
    file: File;
    set_type: SetType;
    chapter_name: string;
    hierarchy?: HierarchyTree;
    a1_questions?: Question[];
    instructions?: string;
}

export interface UploadPDFResponse {
    success: boolean;
    set_type: SetType;
    chapter_name: string;
    total_pages: number;
    total_questions: number;
    questions: Question[];
}


export interface HierarchyRequest {
    file: File;
    chapter_name: string;
    chapter_no: number;
    subject: string;
    class: number;
}

export interface HierarchyResponse {
    success: boolean;
    hierarchy: HierarchyTree;
}

export interface ScoreRequest {
    questions: Question[];
    userAnswers: UserAnswers;
    set_name: SetType;
}


export interface AdaptiveRequest {
    student_id: string;
    chapter_name: string;
    skill_scores: SkillScore[];
    set_name: SetType;
}

export interface AdaptiveResponse {
    success: boolean;
    recommendation: AdaptiveRecommendation;
    student_state: StudentProfile;
}


export interface ExportRequest {
    questions: Question[];
    set_name: SetType;
    format: "json" | "csv";
}