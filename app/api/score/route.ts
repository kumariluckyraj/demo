import { NextResponse } from "next/server";


interface Question {
    question_id: string;
    question: string;
    options: { A: string; B: string; C: string; D: string };
    correct_answer: string;
    detailed_explanation: string;
    stepwise_solution: string;
    skill_tag: string;
    unit_no: number;
    unit_name: string;
    chapter_name: string;
    set_name: string;
    page_number: number | null;
}

interface UserAnswers {
    [question_id: string]: string;
}

interface QuestionResult {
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

interface SkillScore {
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

interface UnitScore {
    unit_no: number;
    unit_name: string;
    total: number;
    correct: number;
    wrong: number;
    skipped: number;
    percentage: number;
}



function scoreQuestions(
    questions: Question[],
    userAnswers: UserAnswers
): {
    results: QuestionResult[];
    correct: number;
    wrong: number;
    skipped: number;
} {
    let correct = 0;
    let wrong = 0;
    let skipped = 0;

    const results: QuestionResult[] = questions.map((q) => {
        const userAnswer = userAnswers[q.question_id] ?? null;
        const isSkipped = userAnswer === null;
        const isCorrect = !isSkipped && userAnswer === q.correct_answer;

        if (isCorrect) correct++;
        else if (isSkipped) skipped++;
        else wrong++;

        return {
            question_id: q.question_id,
            question: q.question,
            correct_answer: q.correct_answer,
            user_answer: userAnswer,
            is_correct: isCorrect,
            is_skipped: isSkipped,
            detailed_explanation: q.detailed_explanation,
            stepwise_solution: q.stepwise_solution,
            skill_tag: q.skill_tag,
            unit_no: q.unit_no,
            unit_name: q.unit_name,
        };
    });

    return { results, correct, wrong, skipped };
}

function buildSkillScores(results: QuestionResult[]): SkillScore[] {
    const map = new Map<string, QuestionResult[]>();

    for (const r of results) {
        const key = r.skill_tag || "General";
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(r);
    }

    const skillScores: SkillScore[] = [];

    for (const [skill_tag, items] of map.entries()) {
        const total = items.length;
        const correct = items.filter((i) => i.is_correct).length;
        const skipped = items.filter((i) => i.is_skipped).length;
        const wrong = total - correct - skipped;
        const percentage = total ? (correct / total) * 100 : 0;

        skillScores.push({
            skill_tag,
            unit_name: items[0].unit_name,
            total,
            correct,
            wrong,
            skipped,
            percentage: Math.round(percentage * 100) / 100,
            mastered: percentage >= 80,
            needs_retry: percentage < 60,
        });
    }


    return skillScores.sort((a, b) => a.percentage - b.percentage);
}

function buildUnitScores(results: QuestionResult[]): UnitScore[] {
    const map = new Map<number, QuestionResult[]>();

    for (const r of results) {
        const key = r.unit_no ?? 0;
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(r);
    }

    const unitScores: UnitScore[] = [];

    for (const [unit_no, items] of map.entries()) {
        const total = items.length;
        const correct = items.filter((i) => i.is_correct).length;
        const skipped = items.filter((i) => i.is_skipped).length;
        const wrong = total - correct - skipped;
        const percentage = total ? (correct / total) * 100 : 0;

        unitScores.push({
            unit_no,
            unit_name: items[0].unit_name,
            total,
            correct,
            wrong,
            skipped,
            percentage: Math.round(percentage * 100) / 100,
        });
    }

    return unitScores.sort((a, b) => a.unit_no - b.unit_no);
}

function getAdaptiveRecommendation(
    skillScores: SkillScore[],
    setName: string
): {
    next_set: string;
    focus_skills: string[];
    message: string;
} {
    const weak = skillScores.filter((s) => s.needs_retry);
    const moderate = skillScores.filter((s) => !s.mastered && !s.needs_retry);
    const mastered = skillScores.filter((s) => s.mastered);


    if (weak.length === 0 && moderate.length === 0) {
        return {
            next_set: "E1",
            focus_skills: mastered.map((s) => s.skill_tag),
            message: "All skills mastered. Move to cross-concept reasoning (E1).",
        };
    }

    if (weak.length > 0) {
        return {
            next_set: "TB1",
            focus_skills: weak.map((s) => s.skill_tag),
            message: `${weak.length} skill(s) below 60%. Revisit foundational questions (TB1) for these skills.`,
        };
    }

    const moderateSkills = moderate.map((s) => s.skill_tag);

    if (setName === "TB1" || setName === "A1") {
        return {
            next_set: "B1",
            focus_skills: moderateSkills,
            message: `${moderate.length} skill(s) between 60–79%. Practice medium difficulty (B1).`,
        };
    }

    if (setName === "B1") {
        return {
            next_set: "C1",
            focus_skills: moderateSkills,
            message: `${moderate.length} skill(s) between 60–79%. Try assertion-reason questions (C1).`,
        };
    }

    return {
        next_set: "D1",
        focus_skills: moderateSkills,
        message: `${moderate.length} skill(s) between 60–79%. Apply with case studies (D1).`,
    };
}


export async function POST(req: Request) {
    try {
        const body = await req.json();

        const {
            questions,
            userAnswers,
            set_name,
        } = body;


        if (!Array.isArray(questions) || questions.length === 0) {
            return NextResponse.json(
                { success: false, message: "questions must be a non-empty array." },
                { status: 400 }
            );
        }

        if (!userAnswers || typeof userAnswers !== "object") {
            return NextResponse.json(
                { success: false, message: "userAnswers must be an object keyed by question_id." },
                { status: 400 }
            );
        }

        const safeSetName = set_name ?? "Unknown";

        const { results, correct, wrong, skipped } = scoreQuestions(
            questions,
            userAnswers
        );

        const total = questions.length;
        const percentage = total ? (correct / total) * 100 : 0;


        const skill_scores = buildSkillScores(results);
        const unit_scores = buildUnitScores(results);

        const recommendation = getAdaptiveRecommendation(skill_scores, safeSetName);

        const weak_skills = skill_scores.filter((s) => s.needs_retry).map((s) => s.skill_tag);
        const mastered_skills = skill_scores.filter((s) => s.mastered).map((s) => s.skill_tag);

        return NextResponse.json({
            success: true,
            set_name: safeSetName,


            score: {
                total,
                correct,
                wrong,
                skipped,
                percentage: Math.round(percentage * 100) / 100,
                grade: getGrade(percentage),
            },


            skill_scores,

            unit_scores,


            weak_skills,
            mastered_skills,


            recommendation,

            results,
        });

    } catch (err) {
        console.error("[score] error:", err);
        return NextResponse.json(
            { success: false, message: "Score calculation failed." },
            { status: 500 }
        );
    }
}


function getGrade(percentage: number): string {
    if (percentage >= 90) return "A+";
    if (percentage >= 80) return "A";
    if (percentage >= 70) return "B+";
    if (percentage >= 60) return "B";
    if (percentage >= 50) return "C";
    if (percentage >= 40) return "D";
    return "F";
}