import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
    Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
    HeadingLevel, AlignmentType, BorderStyle, WidthType, ShadingType,
    LevelFormat, NumberFormat,
} from "docx";


function stripLatex(text: string): string {
    return (text ?? "")
        .replace(/\\\((.*?)\\\)/g, "$1")
        .replace(/\\\[(.*?)\\\]/g, "$1")
        .replace(/\$([^$]+)\$/g, "$1")
        .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "($1)/($2)")
        .replace(/\\([a-zA-Z]+)/g, "")
        .replace(/[{}]/g, "")
        .trim();
}

function buildDocx(quiz: any, questions: any[]): Document {
    const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
    const borders = { top: border, bottom: border, left: border, right: border };

    const optionLabels: Record<string, string> = { A: "A", B: "B", C: "C", D: "D" };

    const children: any[] = [

        new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { after: 200 },
            children: [new TextRun({ text: stripLatex(quiz.chapter_name), bold: true, size: 36, font: "Arial" })],
        }),

        new Paragraph({
            spacing: { after: 400 },
            children: [
                new TextRun({ text: `Set Type: ${quiz.set_type}   `, size: 22, font: "Arial", color: "555555" }),
                new TextRun({ text: `Total Questions: ${questions.length}   `, size: 22, font: "Arial", color: "555555" }),
                new TextRun({ text: `Status: ${quiz.status}`, size: 22, font: "Arial", color: "555555" }),
            ],
        }),
    ];

    questions.forEach((q, i) => {

        children.push(
            new Paragraph({
                spacing: { before: 320, after: 120 },
                children: [
                    new TextRun({ text: `Q${i + 1}. `, bold: true, size: 24, font: "Arial" }),
                    new TextRun({ text: stripLatex(q.question_text), size: 24, font: "Arial" }),
                ],
            })
        );


        const tags: string[] = [];
        if (q.difficulty) tags.push(`Difficulty: ${q.difficulty}`);
        if (q.skill_tag) tags.push(`Skill: ${q.skill_tag}`);
        if (q.unit_name) tags.push(`Unit: ${q.unit_name}`);
        if (tags.length > 0) {
            children.push(
                new Paragraph({
                    spacing: { after: 120 },
                    children: [new TextRun({ text: tags.join("   |   "), size: 18, font: "Arial", color: "777777", italics: true })],
                })
            );
        }


        const optionEntries = Object.entries(q.options || {});
        const optionRows = optionEntries.map(([k, v]) => {
            const isCorrect = k === q.correct_answer_text;
            return new TableRow({
                children: [
                    new TableCell({
                        borders,
                        width: { size: 800, type: WidthType.DXA },
                        shading: isCorrect
                            ? { fill: "D4EDDA", type: ShadingType.CLEAR }
                            : { fill: "F9F9F9", type: ShadingType.CLEAR },
                        margins: { top: 80, bottom: 80, left: 120, right: 120 },
                        children: [new Paragraph({
                            children: [new TextRun({
                                text: k,
                                bold: isCorrect,
                                size: 20,
                                font: "Arial",
                                color: isCorrect ? "1A6B35" : "333333",
                            })],
                        })],
                    }),
                    new TableCell({
                        borders,
                        width: { size: 8560, type: WidthType.DXA },
                        shading: isCorrect
                            ? { fill: "D4EDDA", type: ShadingType.CLEAR }
                            : { fill: "FFFFFF", type: ShadingType.CLEAR },
                        margins: { top: 80, bottom: 80, left: 120, right: 120 },
                        children: [new Paragraph({
                            children: [new TextRun({
                                text: stripLatex(v as string),
                                bold: isCorrect,
                                size: 20,
                                font: "Arial",
                                color: isCorrect ? "1A6B35" : "333333",
                            })],
                        })],
                    }),
                ],
            });
        });

        children.push(
            new Table({
                width: { size: 9360, type: WidthType.DXA },
                columnWidths: [800, 8560],
                rows: optionRows,
            })
        );


        children.push(
            new Paragraph({
                spacing: { before: 120, after: 80 },
                children: [
                    new TextRun({ text: "✓ Correct Answer: ", bold: true, size: 20, font: "Arial", color: "1A6B35" }),
                    new TextRun({
                        text: `${q.correct_answer_text}) ${stripLatex(q.options?.[q.correct_answer_text] ?? "")}`,
                        size: 20, font: "Arial", color: "1A6B35",
                    }),
                ],
            })
        );


        if (q.explanation_answer) {
            children.push(
                new Paragraph({
                    spacing: { before: 80, after: 60 },
                    children: [new TextRun({ text: "Explanation:", bold: true, size: 20, font: "Arial", color: "1E40AF" })],
                })
            );

            const steps = q.explanation_answer
                .split(/\n+/)
                .map((s: string) => s.trim())
                .filter(Boolean);

            steps.forEach((step: string, idx: number) => {
                const cleaned = step.replace(/^(?:step\s*)?\d+[.)]\s*/i, "").trim();
                children.push(
                    new Paragraph({
                        spacing: { after: 60 },
                        children: [
                            new TextRun({ text: `${idx + 1}. `, bold: true, size: 20, font: "Arial", color: "1E40AF" }),
                            new TextRun({ text: stripLatex(cleaned), size: 20, font: "Arial", color: "1E3A6E" }),
                        ],
                    })
                );
            });
        }


        if (i < questions.length - 1) {
            children.push(
                new Paragraph({
                    spacing: { before: 200, after: 200 },
                    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "DDDDDD", space: 1 } },
                    children: [],
                })
            );
        }
    });

    return new Document({
        styles: {
            default: { document: { run: { font: "Arial", size: 22 } } },
            paragraphStyles: [
                {
                    id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
                    run: { size: 36, bold: true, font: "Arial", color: "1E3A6E" },
                    paragraph: { spacing: { before: 240, after: 240 }, outlineLevel: 0 },
                },
            ],
        },
        numbering: { config: [] },
        sections: [{
            properties: {
                page: {
                    size: { width: 12240, height: 15840 },
                    margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
                },
            },
            children,
        }],
    });
}

export async function GET(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        const supabase = await createClient();

        const { data: quiz, error: quizErr } = await supabase
            .from("qag_quizzes")
            .select("*")
            .eq("id", id)
            .single();

        if (quizErr || !quiz) {
            return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
        }

        const { data: questions, error: qErr } = await supabase
            .from("qag_questions")
            .select("*")
            .eq("quiz_id", id)
            .order("created_at", { ascending: true });

        if (qErr) {
            return NextResponse.json({ error: "Failed to fetch questions" }, { status: 500 });
        }

        const doc = buildDocx(quiz, questions ?? []);
        const buffer = await Packer.toBuffer(doc);

        const fileName = `qag_quiz_${id}_${Date.now()}.docx`;
        const { error: uploadErr } = await supabase.storage
            .from("qag_quiz_exports")
            .upload(fileName, buffer, {
                contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                upsert: true,
            });

        if (uploadErr) {
            console.error("Supabase upload error:", uploadErr.message);
        }

        return new Response(new Uint8Array(buffer), {
            headers: {
                "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                "Content-Disposition": `attachment; filename="${quiz.chapter_name.replace(/[^a-z0-9]/gi, "_")}_${quiz.set_type}.docx"`,
            },
        });

    } catch (err) {
        console.error("Download error:", err);
        return NextResponse.json({ error: "Failed to generate document" }, { status: 500 });
    }
}