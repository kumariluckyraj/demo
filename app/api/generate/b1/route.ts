import { NextResponse } from "next/server";
import { groq } from "@/lib/groq";
import { createB1Prompt } from "@/lib/prompt";
import { normalizeQuestion } from "@/lib/normalizer";
import { generateId } from "@/lib/idGenerator";
import type { Question, QuestionSet } from "@/lib/types";

export async function POST(req: Request) {
    try {
        const body = await req.json();

        const {
            a1_questions,
            chapter_name = "Unknown Chapter",
            instructions = "",
        }: {
            a1_questions: Question[];
            chapter_name: string;
            instructions: string;
        } = body;

        if (!Array.isArray(a1_questions) || a1_questions.length === 0) {
            return NextResponse.json(
                { success: false, message: "a1_questions must be a non-empty array. Run A1 generation first." },
                { status: 400 }
            );
        }


        const BATCH_SIZE = 20;
        const rawQuestions: any[] = [];

        for (let i = 0; i < a1_questions.length; i += BATCH_SIZE) {
            const batch = a1_questions.slice(i, i + BATCH_SIZE);
            const prompt = createB1Prompt(batch, { chapterName: chapter_name, instructions });

            try {
                const completion = await groq.chat.completions.create({
                    model: "llama-3.3-70b-versatile",
                    messages: [{ role: "user", content: prompt }],
                    temperature: 0.3,
                    response_format: { type: "json_object" },
                });

                const content = completion.choices[0]?.message?.content;
                if (!content) continue;

                const parsed = JSON.parse(content);
                const batch_result = parsed.questions ?? parsed.B1 ?? [];
                rawQuestions.push(...batch_result);
            } catch (err) {
                console.error(`[b1] batch ${i} failed:`, err);
            }
        }


        const questions: Question[] = rawQuestions.map((raw, i) =>
            normalizeQuestion(raw, {
                index: i,
                prefix: "B1",
                setName: "B1",
                chapterName: chapter_name,
                id: generateId("B1", i),
            })
        );

        const questionSet: QuestionSet = {
            set_name: "B1",
            chapter_name,
            generated_at: new Date().toISOString(),
            total: questions.length,
            questions,
        };

        return NextResponse.json({ success: true, ...questionSet });

    } catch (error) {
        console.error("[b1] error:", error);
        return NextResponse.json(
            {
                success: false,
                message: "B1 generation failed",
                error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 }
        );
    }
}