import { NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";

import { groq } from "@/lib/groq";
import { createMCQPrompt } from "@/lib/prompt";

export async function POST(req: Request) {
    try {

        const formData = await req.formData();

        const file = formData.get(
            "file"
        ) as File;

        const instructions =
            (formData.get(
                "instructions"
            ) as string) || "";

        if (!file) {
            return NextResponse.json(
                {
                    success: false,
                    message: "No PDF uploaded",
                },
                { status: 400 }
            );
        }

        const arrayBuffer =
            await file.arrayBuffer();

        const parser = new PDFParse({
            data: new Uint8Array(
                arrayBuffer
            ),
        });

        const textResult =
            await parser.getText();

        const extractedText =
            textResult.text;


        const limitedText =
            extractedText.slice(0, 30000);


        const prompt = createMCQPrompt(
            limitedText,
            instructions
        );


        const completion =
            await groq.chat.completions.create(
                {
                    model:
                        "llama-3.3-70b-versatile",

                    messages: [
                        {
                            role: "user",
                            content: prompt,
                        },
                    ],

                    temperature: 0.2,

                    response_format: {
                        type: "json_object",
                    },
                }
            );

        const response =
            completion.choices[0]?.message
                ?.content;

        if (!response) {
            throw new Error(
                "No AI response"
            );
        }

        let parsed: any;

        try {
            parsed = JSON.parse(response);
        } catch (error) {
            console.error(
                "JSON Parse Failed"
            );

            console.log(response);

            return NextResponse.json(
                {
                    success: false,
                    message:
                        "Invalid AI JSON",
                },
                { status: 500 }
            );
        }

        if (
            !Array.isArray(parsed.questions)
        ) {
            parsed.questions = [];
        }


        const normalizedQuestions =
            parsed.questions.map(
                (
                    mcq: any,
                    index: number
                ) => ({
                    question:
                        mcq.question ||
                        `Question ${index + 1
                        }`,

                    options: {
                        A:
                            mcq.options?.A ||
                            "Option A",

                        B:
                            mcq.options?.B ||
                            "Option B",

                        C:
                            mcq.options?.C ||
                            "Option C",

                        D:
                            mcq.options?.D ||
                            "Option D",
                    },

                    correctAnswer:
                        mcq.correctAnswer ||
                        "A",

                    explanation:
                        mcq.explanation ||
                        mcq.solution ||
                        mcq.reason ||
                        "No explanation available.",

                    metadata: {
                        pageNumber:
                            mcq.metadata
                                ?.pageNumber || 1,

                        topic:
                            mcq.metadata?.topic ||
                            "General",

                        unit:
                            mcq.metadata?.unit ||
                            "Unknown",
                    },
                })
            );

        const uniqueQuestions =
            normalizedQuestions.filter(
                (
                    question: any,
                    index: number,
                    self: any[]
                ) =>
                    index ===
                    self.findIndex(
                        (q) =>
                            q.question.trim() ===
                            question.question.trim()
                    )
            );

        return NextResponse.json({
            success: true,

            totalPages:
                textResult.total,

            totalQuestions:
                uniqueQuestions.length,

            questions:
                uniqueQuestions,
        });
    } catch (error) {
        console.error(error);

        return NextResponse.json(
            {
                success: false,
                message:
                    "Failed to process PDF",

                error:
                    error instanceof Error
                        ? error.message
                        : "Unknown error",
            },
            { status: 500 }
        );
    }
}