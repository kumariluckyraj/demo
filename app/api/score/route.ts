import { NextResponse } from "next/server";

export async function POST(req: Request) {
    try {
        const body = await req.json();

        const { questions, userAnswers } = body;

        if (!Array.isArray(questions)) {
            return NextResponse.json(
                { success: false, message: "Invalid questions" },
                { status: 400 }
            );
        }

        let correct = 0;
        let wrong = 0;

        const results = questions.map((q: any, index: number) => {
            const userAnswer = userAnswers?.[index];
            const isCorrect = userAnswer === q.correctAnswer;

            if (isCorrect) correct++;
            else wrong++;

            return {
                question: q.question,
                correctAnswer: q.correctAnswer,
                userAnswer: userAnswer || null,
                isCorrect,
            };
        });

        const total = questions.length;

        const score = {
            total,
            correct,
            wrong,
            percentage: total ? (correct / total) * 100 : 0,
        };

        return NextResponse.json({
            success: true,
            score,
            results,
        });
    } catch (err) {
        return NextResponse.json(
            {
                success: false,
                message: "Score calculation failed",
            },
            { status: 500 }
        );
    }
}