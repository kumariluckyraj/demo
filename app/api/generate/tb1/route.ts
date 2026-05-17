import { NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";
import { groq } from "@/lib/groq";
import { createTB1Prompt } from "@/lib/prompt";
import { chunkText } from "@/lib/chunker";
import { normalizeQuestion } from "@/lib/normalizer";
import { generateId } from "@/lib/idGenerator";
import type { Question, HierarchyTree, QuestionSet } from "@/lib/types";

async function generateFromChunk(prompt: string): Promise<any[]> {
    try {
        const completion = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.2,
            response_format: { type: "json_object" },
        });

        const content = completion.choices[0]?.message?.content;
        if (!content) return [];

        const parsed = JSON.parse(content);
        return parsed.questions ?? parsed.TB1 ?? parsed.mcqs ?? [];
    } catch (err) {
        console.error("[tb1] chunk generation failed:", err);
        return [];
    }
}

export async function POST(req: Request) {
    try {
        const formData = await req.formData();

        const file = formData.get("file") as File | null;
        const chapterName = (formData.get("chapter_name") as string || "Unknown Chapter");
        const hierarchyRaw = formData.get("hierarchy") as string | null;
        const instructions = (formData.get("instructions") as string || "");

        if (!file) {
            return NextResponse.json(
                { success: false, message: "No PDF uploaded" },
                { status: 400 }
            );
        }

        const hierarchy: HierarchyTree | null = hierarchyRaw
            ? JSON.parse(hierarchyRaw)
            : null;

        const arrayBuffer = await file.arrayBuffer();
        const parser = new PDFParse({ data: new Uint8Array(arrayBuffer) });
        const textResult = await parser.getText();
        const fullText = textResult.text;


        const chunks = chunkText(fullText, 6000, 500);
        console.log(`[tb1] ${chunks.length} chunks`);


        const chunkResults = await Promise.allSettled(
            chunks.map((chunk, i) =>
                generateFromChunk(
                    createTB1Prompt(chunk, {
                        chapterName,
                        hierarchy,
                        instructions,
                        chunkIndex: i,
                        totalChunks: chunks.length,
                    })
                )
            )
        );

        const rawQuestions: any[] = [];
        for (const result of chunkResults) {
            if (result.status === "fulfilled") {
                rawQuestions.push(...result.value);
            }
        }

        const seen = new Set<string>();
        const uniqueRaw = rawQuestions.filter((q) => {
            const key = (q.question ?? "").trim().toLowerCase().slice(0, 80);
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });


        const questions: Question[] = uniqueRaw.map((raw, i) =>
            normalizeQuestion(raw, {
                index: i,
                prefix: "TB1",
                setName: "TB1",
                chapterName,
                id: generateId("TB1", i),
            })
        );

        const questionSet: QuestionSet = {
            set_name: "TB1",
            chapter_name: chapterName,
            generated_at: new Date().toISOString(),
            total: questions.length,
            questions,
        };

        return NextResponse.json({ success: true, ...questionSet });

    } catch (error) {
        console.error("[tb1] error:", error);
        return NextResponse.json(
            {
                success: false,
                message: "TB1 generation failed",
                error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 }
        );
    }
}