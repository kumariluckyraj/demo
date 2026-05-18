import { NextResponse } from "next/server";
import { groq } from "@/lib/groq";
import { createA1Prompt } from "@/lib/prompt";
import { normalizeQuestion } from "@/lib/normalizer";
import { generateId } from "@/lib/idGenerator";
import { dedupBySkill } from "@/lib/dedup";
import type { Question, QuestionSet } from "@/lib/types";
//
export async function POST(req: Request) {
    try {
        const body = await req.json();

        const {
            tb1_questions,
            chapter_name = "Unknown Chapter",
            instructions = "",
        }: {
            tb1_questions: Question[];
            chapter_name: string;
            instructions: string;
        } = body;

        if (!Array.isArray(tb1_questions) || tb1_questions.length === 0) {
            return NextResponse.json(
                { success: false, message: "tb1_questions must be a non-empty array. Run TB1 generation first." },
                { status: 400 }
            );
        }


        const prompt = createA1Prompt(
            tb1_questions,
            {
                chapterName: chapter_name,
                instructions,
            }
        );
        const completion = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.1,
            response_format: { type: "json_object" },
        });

        const content = completion.choices[0]?.message?.content;
        if (!content) throw new Error("No AI response");

        const parsed = JSON.parse(content);
        const rawArray = parsed.questions ?? parsed.A1 ?? [];


        const dedupedRaw = dedupBySkill(rawArray);


        const questions: Question[] = dedupedRaw.map((raw, i) =>
            normalizeQuestion(raw, {
                index: i,
                prefix: "A1",
                setName: "A1",
                chapterName: chapter_name,
                id: generateId("A1", i),
            })
        );

        const questionSet: QuestionSet = {
            set_name: "A1",
            chapter_name,
            generated_at: new Date().toISOString(),
            total: questions.length,
            questions,
        };

        return NextResponse.json({ success: true, ...questionSet });

    } catch (error) {
        console.error("[a1] error:", error);
        return NextResponse.json(
            {
                success: false,
                message: "A1 generation failed",
                error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 }
        );
    }
}