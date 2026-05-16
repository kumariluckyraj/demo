import { NextResponse } from "next/server";

export async function POST(req: Request) {
    try {
        const body = await req.json();

        const { fullQA, uniqueQA, userAnswers } = body;


        if (!Array.isArray(fullQA) && !Array.isArray(uniqueQA)) {
            return NextResponse.json(
                { success: false, message: "Invalid questions: expected fullQA or uniqueQA arrays" },
                { status: 400 }
            );
        }

        const safeFullQA = Array.isArray(fullQA) ? fullQA : [];
        const safeUniqueQA = Array.isArray(uniqueQA) ? uniqueQA : [];


        const fullQAAnswers = userAnswers?.fullQA ?? {};
        const uniqueQAAnswers = userAnswers?.uniqueQA ?? {};

        const scoreSection = (questions: any[], answers: Record<number, string>) => {
            let correct = 0;
            let wrong = 0;

            const results = questions.map((q: any, index: number) => {
                const userAnswer = answers[index] ?? null;
                const isCorrect = userAnswer === q.correctAnswer;

                if (isCorrect) correct++;
                else wrong++;

                return {
                    question: q.question,
                    correctAnswer: q.correctAnswer,
                    userAnswer,
                    isCorrect,
                    explanation: q.explanation,
                    metadata: q.metadata,
                };
            });

            return { correct, wrong, results };
        };

        const fullQAScored = scoreSection(safeFullQA, fullQAAnswers);
        const uniqueQAScored = scoreSection(safeUniqueQA, uniqueQAAnswers);

        const totalCorrect = fullQAScored.correct + uniqueQAScored.correct;
        const totalWrong = fullQAScored.wrong + uniqueQAScored.wrong;
        const total = safeFullQA.length + safeUniqueQA.length;

        return NextResponse.json({
            success: true,

            score: {
                total,
                correct: totalCorrect,
                wrong: totalWrong,
                percentage: total ? (totalCorrect / total) * 100 : 0,
            },

            breakdown: {
                fullQA: {
                    total: safeFullQA.length,
                    correct: fullQAScored.correct,
                    wrong: fullQAScored.wrong,
                    percentage: safeFullQA.length
                        ? (fullQAScored.correct / safeFullQA.length) * 100
                        : 0,
                    results: fullQAScored.results,
                },
                uniqueQA: {
                    total: safeUniqueQA.length,
                    correct: uniqueQAScored.correct,
                    wrong: uniqueQAScored.wrong,
                    percentage: safeUniqueQA.length
                        ? (uniqueQAScored.correct / safeUniqueQA.length) * 100
                        : 0,
                    results: uniqueQAScored.results,
                },
            },
        });
    } catch (err) {
        return NextResponse.json(
            { success: false, message: "Score calculation failed" },
            { status: 500 }
        );
    }
}