import type { Question, SetType } from "@/lib/types";

export interface NormalizeOptions {
    index: number;
    prefix: string;
    setName: string;
    chapterName: string;
    id: string;
}

const VALID_SET_TYPES: SetType[] = ["TB1", "A1", "B1", "C1", "D1", "E1"];

function toSetType(value: string): SetType {
    return VALID_SET_TYPES.includes(value as SetType)
        ? (value as SetType)
        : "TB1";
}

function toCorrectAnswer(value: string): "A" | "B" | "C" | "D" {
    return (["A", "B", "C", "D"].includes(value))
        ? (value as "A" | "B" | "C" | "D")
        : "A";
}

export function normalizeQuestion(raw: any, opts: NormalizeOptions): Question {
    return {
        question_id: opts.id,
        set_name: toSetType(opts.setName),
        chapter_name: opts.chapterName,
        unit_no: raw.unit_no ?? raw.metadata?.unit_no ?? 1,
        unit_name: raw.unit_name ?? raw.metadata?.unit ?? "Unknown Unit",
        skill_tag: raw.skill_tag ?? raw.metadata?.topic ?? "General",
        page_number: raw.page_number ?? raw.metadata?.pageNumber ?? null,
        difficulty: raw.difficulty ?? "medium",
        question: raw.question ?? `Question ${opts.index + 1}`,
        options: {
            A: raw.options?.A ?? "Option A",
            B: raw.options?.B ?? "Option B",
            C: raw.options?.C ?? "Option C",
            D: raw.options?.D ?? "Option D",
        },
        correct_answer: toCorrectAnswer(raw.correct_answer ?? raw.correctAnswer ?? "A"),
        detailed_explanation: raw.detailed_explanation ?? raw.explanation ?? "No explanation available.",
        stepwise_solution: raw.stepwise_solution ?? raw.solution ?? "",
    };
}