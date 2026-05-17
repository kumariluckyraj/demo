import { NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";
import { createClient } from "@/lib/supabase/server";
import { groq } from "@/lib/groq";
import {
    createTB1Prompt,
    createB1Prompt,
    createC1Prompt,
    createD1Prompt,
    createE1Prompt,
} from "@/lib/prompt";
import { chunkText } from "@/lib/chunker";
import { normalizeQuestion } from "@/lib/normalizer";
import { generateId } from "@/lib/idGenerator";
import { dedupBySkill } from "@/lib/dedup";

type SetType = "TB1" | "A1" | "B1" | "C1" | "D1" | "E1";

async function generateFromChunk(prompt: string, chunkIndex: number): Promise<any[]> {
    console.log(`[generateFromChunk] chunk ${chunkIndex} — sending to Groq (${prompt.length} chars)`);
    try {
        const completion = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.2,
            response_format: { type: "json_object" },
        });

        const content = completion.choices[0]?.message?.content;
        console.log(`[generateFromChunk] chunk ${chunkIndex} — raw response length: ${content?.length ?? 0}`);
        if (!content) {
            console.warn(`[generateFromChunk] chunk ${chunkIndex} — empty content from Groq`);
            return [];
        }


        console.log(`[generateFromChunk] chunk ${chunkIndex} — preview: ${content.slice(0, 300)}`);

        const parsed = JSON.parse(content);
        const keys = Object.keys(parsed);
        console.log(`[generateFromChunk] chunk ${chunkIndex} — top-level keys: ${keys.join(", ")}`);

        const questions =
            parsed.questions ||
            parsed.TB1 ||
            parsed.B1 ||
            parsed.C1 ||
            parsed.D1 ||
            parsed.E1 ||
            parsed.mcqs ||
            [];

        console.log(`[generateFromChunk] chunk ${chunkIndex} — extracted ${questions.length} questions`);
        return questions;

    } catch (err) {
        console.error(`[generateFromChunk] chunk ${chunkIndex} — ERROR:`, err);
        return [];
    }
}

export async function POST(req: Request) {
    console.log("\n========== [upload-pdf] NEW REQUEST ==========");
    try {
        const formData = await req.formData();

        const file = formData.get("file") as File | null;
        const setType = (formData.get("set_type") as string || "TB1").toUpperCase() as SetType;
        const chapterName = (formData.get("chapter_name") as string || "Unknown Chapter");
        const hierarchyRaw = formData.get("hierarchy") as string | null;
        const a1Raw = formData.get("a1_questions") as string | null;
        const instructions = (formData.get("instructions") as string || "");
        const subject = (formData.get("subject") as string || "").trim();
        const module = (formData.get("module") as string || "").trim();
        const subModule = (formData.get("sub_module") as string || "").trim();

        console.log("[upload-pdf] params:", {
            setType, chapterName, subject, module, subModule,
            hasFile: !!file,
            fileSize: file ? `${(file.size / 1024).toFixed(1)} KB` : "none",
            hasA1: !!a1Raw,
            hasInstructions: !!instructions,
        });

        if (!file) {
            console.error("[upload-pdf] ABORT — no file");
            return NextResponse.json({ success: false, message: "No PDF uploaded" }, { status: 400 });
        }

        const derivedSets: SetType[] = ["B1", "C1", "D1", "E1"];
        if (derivedSets.includes(setType) && !a1Raw) {
            console.error(`[upload-pdf] ABORT — ${setType} needs a1_questions but none provided`);
            return NextResponse.json({
                success: false,
                message: `${setType} requires a1_questions in the request body. Generate A1 first.`,
            }, { status: 400 });
        }


        console.log("[upload-pdf] parsing PDF...");
        let extractedText = "";
        let totalPages = 0;
        try {
            const arrayBuffer = await file.arrayBuffer();
            const parser = new PDFParse({ data: new Uint8Array(arrayBuffer) });
            const textResult = await parser.getText();
            extractedText = textResult.text;
            totalPages = textResult.total;
            console.log(`[upload-pdf] PDF parsed OK — ${totalPages} pages, ${extractedText.length} chars`);
            if (!extractedText.trim()) {
                console.warn("[upload-pdf] WARNING — extracted text is empty! PDF may be scanned/image-based.");
            }
        } catch (pdfErr) {
            console.error("[upload-pdf] PDF PARSE ERROR:", pdfErr);
            return NextResponse.json({
                success: false,
                message: "Failed to parse PDF",
                error: pdfErr instanceof Error ? pdfErr.message : String(pdfErr),
            }, { status: 500 });
        }

        const hierarchy = hierarchyRaw ? JSON.parse(hierarchyRaw) : null;
        const a1Questions = a1Raw ? JSON.parse(a1Raw) : [];


        console.log(`[upload-pdf] generating questions for setType: ${setType}`);
        let rawQuestions: any[] = [];

        if (setType === "TB1" || setType === "A1") {
            const chunks = chunkText(extractedText, 6000, 500);
            console.log(`[upload-pdf] ${chunks.length} chunks created`);

            const chunkResults = await Promise.allSettled(
                chunks.map((chunk, i) => {
                    const prompt = createTB1Prompt(chunk, {
                        chapterName, hierarchy, instructions,
                        chunkIndex: i, totalChunks: chunks.length,
                    });
                    return generateFromChunk(prompt, i);
                })
            );

            for (const [i, result] of chunkResults.entries()) {
                if (result.status === "fulfilled") {
                    console.log(`[upload-pdf] chunk ${i} fulfilled — ${result.value.length} questions`);
                    rawQuestions.push(...result.value);
                } else {
                    console.error(`[upload-pdf] chunk ${i} rejected:`, result.reason);
                }
            }

            if (setType === "A1") {
                const before = rawQuestions.length;
                rawQuestions = dedupBySkill(rawQuestions);
                console.log(`[upload-pdf] A1 dedup: ${before} → ${rawQuestions.length}`);
            }

        } else if (setType === "B1") {
            rawQuestions = await generateFromChunk(createB1Prompt(a1Questions, { chapterName, instructions }), 0);
        } else if (setType === "C1") {
            rawQuestions = await generateFromChunk(createC1Prompt(a1Questions, { chapterName, instructions }), 0);
        } else if (setType === "D1") {
            rawQuestions = await generateFromChunk(createD1Prompt(a1Questions, { chapterName, instructions }), 0);
        } else if (setType === "E1") {
            rawQuestions = await generateFromChunk(createE1Prompt(a1Questions, { chapterName, hierarchy, instructions }), 0);
        }

        console.log(`[upload-pdf] total rawQuestions before normalize: ${rawQuestions.length}`);
        if (rawQuestions.length === 0) {
            console.warn("[upload-pdf] WARNING — no questions generated! Check Groq response above.");
        } else {
            console.log("[upload-pdf] first raw question sample:", JSON.stringify(rawQuestions[0], null, 2));
        }


        const questions = rawQuestions.map((raw, i) => {
            const normalized = normalizeQuestion(raw, {
                index: i, prefix: setType, setName: setType,
                chapterName, id: generateId(setType, i),
            });
            return normalized;
        });

        console.log(`[upload-pdf] normalized: ${questions.length} questions`);
        if (questions.length > 0) {
            console.log("[upload-pdf] first normalized sample:", JSON.stringify(questions[0], null, 2));
        }

        const seen = new Set<string>();
        const dedupedQuestions = questions.filter((q) => {
            const key = q.question?.trim().toLowerCase();
            if (!key) {
                console.warn("[upload-pdf] question with empty text skipped");
                return false;
            }
            if (seen.has(key)) {
                console.warn(`[upload-pdf] duplicate skipped: "${key.slice(0, 60)}..."`);
                return false;
            }
            seen.add(key);
            return true;
        });

        console.log(`[upload-pdf] after dedup: ${dedupedQuestions.length} questions`);

        console.log("[upload-pdf] connecting to Supabase...");
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        console.log("[upload-pdf] auth user:", user?.id ?? "NOT LOGGED IN");
        if (authError) console.warn("[upload-pdf] auth error:", authError.message);

        console.log("[upload-pdf] inserting quiz row...");
        const { data: quiz, error: quizError } = await supabase
            .from("qag_quizzes")
            .insert({
                chapter_name: chapterName,
                set_type: setType,
                total_questions: dedupedQuestions.length,
                created_by: user?.id ?? null,
                status: "pending",
                subject,
                module,
                sub_module: subModule,
            })
            .select()
            .single();

        if (quizError) {
            console.error("[upload-pdf] QUIZ INSERT FAILED:", {
                message: quizError.message,
                hint: quizError.hint,
                details: quizError.details,
                code: quizError.code,
            });
        } else {
            console.log("[upload-pdf] quiz inserted OK — id:", quiz.id);
        }

        if (!quizError && quiz) {
            const rows = dedupedQuestions.map((q) => ({
                quiz_id: quiz.id,
                subject,
                module,
                sub_module: subModule,
                question_text: q.question,
                question_type: "mcq",
                difficulty: q.difficulty ?? "medium",
                options: q.options,
                correct_answer_text: q.correct_answer,
                explanation_answer: q.detailed_explanation,
                page_number: q.page_number?.toString() ?? null,
                skill_tag: q.skill_tag,
                unit_no: q.unit_no,
                unit_name: q.unit_name,
                set_type: setType,
                stepwise_solution: q.stepwise_solution,
                is_approved: null,
                created_by: user?.id ?? null,
            }));

            console.log(`[upload-pdf] inserting ${rows.length} question rows...`);
            console.log("[upload-pdf] first row sample:", JSON.stringify(rows[0], null, 2));

            const { error: qError } = await supabase
                .from("qag_questions")
                .insert(rows);

            if (qError) {
                console.error("[upload-pdf] QUESTIONS INSERT FAILED:", {
                    message: qError.message,
                    hint: qError.hint,
                    details: qError.details,
                    code: qError.code,
                });
            } else {
                console.log(`[upload-pdf] questions inserted OK — ${rows.length} rows`);
            }
        } else {
            console.warn("[upload-pdf] skipping questions insert because quiz insert failed");
        }

        console.log("[upload-pdf] DONE — returning response");
        console.log("==============================================\n");

        return NextResponse.json({
            success: true,
            set_type: setType,
            chapter_name: chapterName,
            total_pages: totalPages,
            total_questions: dedupedQuestions.length,
            questions: dedupedQuestions,
            quiz_id: quiz?.id ?? null,
        });

    } catch (error) {
        console.error("[upload-pdf] UNHANDLED ERROR:", error);
        return NextResponse.json({
            success: false,
            message: "Failed to process PDF",
            error: error instanceof Error ? error.message : "Unknown error",
        }, { status: 500 });
    }
}