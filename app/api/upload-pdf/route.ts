import { NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";
import { createClient } from "@/lib/supabase/server";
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
type Provider = "groq" | "gemini";


async function fetchCustomPromptText(promptId: string | null): Promise<string | null> {
    if (!promptId) return null;
    try {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from("qag_prompts")
            .select("prompt_text")
            .eq("id", promptId)
            .single();
        if (error || !data?.prompt_text) {
            console.warn(`[upload-pdf] prompt_id "${promptId}" not found, falling back to default prompt`);
            return null;
        }
        console.log(`[upload-pdf] loaded custom prompt id: ${promptId} (${data.prompt_text.length} chars)`);
        return data.prompt_text;
    } catch (err) {
        console.warn("[upload-pdf] failed to fetch custom prompt, falling back:", err);
        return null;
    }
}


function applyPromptTemplate(
    template: string,
    vars: Record<string, string | number | undefined | null>
): string {
    return template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
        const val = vars[key];
        return val !== undefined && val !== null ? String(val) : "";
    });
}

async function generateFromChunk(
    prompt: string,
    chunkIndex: number,
    provider: Provider,
    apiKey: string,
    geminiModel: string
): Promise<any[]> {
    console.log(`[generateFromChunk] chunk ${chunkIndex} — provider: ${provider}, model: ${provider === "gemini" ? geminiModel : "llama-3.3-70b-versatile"}`);

    try {
        let content = "";

        if (provider === "gemini") {

            const res = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: {
                            temperature: 0.2,
                            responseMimeType: "application/json",
                        },
                    }),
                }
            );

            const data = await res.json();

            if (!res.ok) {
                const msg = data?.error?.message ?? "Gemini API error";
                console.error(`[generateFromChunk] chunk ${chunkIndex} — Gemini ERROR: ${msg}`);
                throw new Error(msg);
            }

            content = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
            console.log(`[generateFromChunk] chunk ${chunkIndex} — Gemini response length: ${content.length}`);

        } else {

            const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    model: "llama-3.3-70b-versatile",
                    messages: [{ role: "user", content: prompt }],
                    temperature: 0.2,
                    response_format: { type: "json_object" },
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                const msg = data?.error?.message ?? "Groq API error";
                console.error(`[generateFromChunk] chunk ${chunkIndex} — Groq ERROR: ${msg}`);
                throw new Error(msg);
            }

            content = data.choices?.[0]?.message?.content ?? "";
            console.log(`[generateFromChunk] chunk ${chunkIndex} — Groq response length: ${content.length}`);
        }

        if (!content) {
            console.warn(`[generateFromChunk] chunk ${chunkIndex} — empty content`);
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


        const promptId = (formData.get("prompt_id") as string | null)?.trim() || null;


        const provider = ((formData.get("provider") as string) || "groq") as Provider;
        const userApiKey = (formData.get("api_key") as string || "").trim();
        const geminiModel = (formData.get("gemini_model") as string) || "gemini-2.0-flash-lite";

        const apiKey = provider === "gemini"
            ? (userApiKey || process.env.GEMINI_API_KEY || "")
            : (userApiKey || process.env.GROQ_API_KEY || "");

        if (!apiKey) {
            console.error("[upload-pdf] ABORT — no API key available");
            return NextResponse.json({
                success: false,
                message: `No API key found for provider "${provider}". Please provide one or set the env variable.`,
            }, { status: 400 });
        }

        console.log("[upload-pdf] params:", {
            setType, chapterName, subject, module, subModule,
            provider,
            geminiModel: provider === "gemini" ? geminiModel : "n/a",
            usingUserKey: !!userApiKey,
            hasFile: !!file,
            fileSize: file ? `${(file.size / 1024).toFixed(1)} KB` : "none",
            hasA1: !!a1Raw,
            hasInstructions: !!instructions,
            promptId: promptId ?? "none (using default)",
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


        const customPromptTemplate = await fetchCustomPromptText(promptId);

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


        const buildPrompt = (
            fallback: string,
            chunkText: string,
            chunkIndex: number,
            totalChunks: number,
            questionsJson?: string
        ): string => {
            if (!customPromptTemplate) return fallback;
            return applyPromptTemplate(customPromptTemplate, {
                CHAPTER_NAME: chapterName,
                CHUNK_INDEX: chunkIndex,
                TOTAL_CHUNKS: totalChunks,
                HIERARCHY: hierarchy ? JSON.stringify(hierarchy) : "",
                INSTRUCTIONS: instructions,
                TEXT: chunkText,
                QUESTIONS_JSON: questionsJson ?? "",
                QUESTION_COUNT: a1Questions.length,
                SKILL_TAGS: a1Questions.map((q: any) => q.skill_tag).filter(Boolean).join(", "),
                MIN_QUESTIONS: 5,
            });
        };


        console.log(`[upload-pdf] generating questions — provider: ${provider}, setType: ${setType}, usingCustomPrompt: ${!!customPromptTemplate}`);
        let rawQuestions: any[] = [];

        const gen = (prompt: string, idx: number) =>
            generateFromChunk(prompt, idx, provider, apiKey, geminiModel);

        if (setType === "TB1" || setType === "A1") {
            const chunks = chunkText(extractedText, 6000, 500);
            console.log(`[upload-pdf] ${chunks.length} chunks created`);

            const chunkResults = await Promise.allSettled(
                chunks.map((chunk, i) => {
                    const fallback = createTB1Prompt(chunk, {
                        chapterName, hierarchy, instructions,
                        chunkIndex: i, totalChunks: chunks.length,
                    });
                    const prompt = buildPrompt(fallback, chunk, i, chunks.length);
                    return gen(prompt, i);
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
            const fallback = createB1Prompt(a1Questions, { chapterName, instructions });
            const questionsJson = JSON.stringify(a1Questions);
            const prompt = buildPrompt(fallback, "", 0, 1, questionsJson);
            rawQuestions = await gen(prompt, 0);

        } else if (setType === "C1") {
            const fallback = createC1Prompt(a1Questions, { chapterName, instructions });
            const questionsJson = JSON.stringify(a1Questions);
            const prompt = buildPrompt(fallback, "", 0, 1, questionsJson);
            rawQuestions = await gen(prompt, 0);

        } else if (setType === "D1") {
            const fallback = createD1Prompt(a1Questions, { chapterName, instructions });
            const questionsJson = JSON.stringify(a1Questions);
            const prompt = buildPrompt(fallback, "", 0, 1, questionsJson);
            rawQuestions = await gen(prompt, 0);

        } else if (setType === "E1") {
            const fallback = createE1Prompt(a1Questions, { chapterName, hierarchy, instructions });
            const questionsJson = JSON.stringify(a1Questions);
            const prompt = buildPrompt(fallback, "", 0, 1, questionsJson);
            rawQuestions = await gen(prompt, 0);
        }

        console.log(`[upload-pdf] total rawQuestions before normalize: ${rawQuestions.length}`);
        if (rawQuestions.length === 0) {
            console.warn("[upload-pdf] WARNING — no questions generated! Check API response above.");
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
            console.error("[upload-pdf] QUIZ INSERT FAILED:", quizError);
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

            const { error: qError } = await supabase
                .from("qag_questions")
                .insert(rows);

            if (qError) {
                console.error("[upload-pdf] QUESTIONS INSERT FAILED:", qError);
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