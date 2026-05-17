import { NextResponse } from "next/server";
import { groq } from "@/lib/groq";
import { createE1Prompt } from "@/lib/prompt";
import { normalizeQuestion } from "@/lib/normalizer";
import { generateId } from "@/lib/idGenerator";
import type { Question, QuestionSet, HierarchyTree } from "@/lib/types";

export async function POST(req: Request) {
    try {
        const body = await req.json();

        const {
            a1_questions,
            chapter_name = "Unknown Chapter",
            hierarchy = null,
            instructions = "",
        }: {
            a1_questions: Question[];
            chapter_name: string;
            hierarchy: HierarchyTree | null;
            instructions: string;
        } = body;

        if (!Array.isArray(a1_questions) || a1_questions.length === 0) {
            return NextResponse.json(
                { success: false, message: "a1_questions must be a non-empty array. Run A1 generation first." },
                { status: 400 }
            );
        }

        const prompt = createE1Prompt(a1_questions, {
            chapterName: chapter_name,
            hierarchy,
            instructions,
        });

        const completion = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.5,
            response_format: { type: "json_object" },
            max_tokens: 4000,
        });

        const content = completion.choices[0]?.message?.content;
        if (!content) throw new Error("No AI response");

        const parsed = JSON.parse(content);
        const rawArray = parsed.questions ?? parsed.E1 ?? [];


        const seenPairs = new Set<string>();
        const uniqueRaw = rawArray.filter((q: any) => {
            const key = (q.skill_tag ?? "").toLowerCase().trim();
            if (seenPairs.has(key)) return false;
            seenPairs.add(key);
            return true;
        });


        const questions: Question[] = uniqueRaw.map((raw: any, i: number) =>
            normalizeQuestion(raw, {
                index: i,
                prefix: "E1",
                setName: "E1",
                chapterName: chapter_name,
                id: generateId("E1", i),
            })
        );

        const questionSet: QuestionSet = {
            set_name: "E1",
            chapter_name,
            generated_at: new Date().toISOString(),
            total: questions.length,
            questions,
        };

        return NextResponse.json({ success: true, ...questionSet });

    } catch (error) {
        console.error("[e1] error:", error);
        return NextResponse.json(
            {
                success: false,
                message: "E1 generation failed",
                error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 }
        );
    }
}