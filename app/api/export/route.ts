import { NextResponse } from "next/server";
import type { Question, SetType, ExportRequest } from "@/lib/types";


function escapeCSV(value: string | number | null | undefined): string {
    if (value === null || value === undefined) return "";
    const str = String(value);

    if (str.includes(",") || str.includes("\n") || str.includes('"')) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function questionsToCSV(questions: Question[]): string {
    const headers = [
        "question_id",
        "set_name",
        "chapter_name",
        "unit_no",
        "unit_name",
        "skill_tag",
        "page_number",
        "question",
        "option_a",
        "option_b",
        "option_c",
        "option_d",
        "correct_answer",
        "detailed_explanation",
        "stepwise_solution",
    ];

    const rows = questions.map((q) => [
        escapeCSV(q.question_id),
        escapeCSV(q.set_name),
        escapeCSV(q.chapter_name),
        escapeCSV(q.unit_no),
        escapeCSV(q.unit_name),
        escapeCSV(q.skill_tag),
        escapeCSV(q.page_number),
        escapeCSV(q.question),
        escapeCSV(q.options.A),
        escapeCSV(q.options.B),
        escapeCSV(q.options.C),
        escapeCSV(q.options.D),
        escapeCSV(q.correct_answer),
        escapeCSV(q.detailed_explanation),
        escapeCSV(q.stepwise_solution),
    ].join(","));

    return [headers.join(","), ...rows].join("\n");
}



export async function POST(req: Request) {
    try {
        const body: ExportRequest = await req.json();

        const {
            questions,
            set_name,
            format = "json",
        } = body;

        if (!Array.isArray(questions) || questions.length === 0) {
            return NextResponse.json(
                { success: false, message: "questions must be a non-empty array." },
                { status: 400 }
            );
        }

        const validSets: SetType[] = ["TB1", "A1", "B1", "C1", "D1", "E1"];
        const safeSetName: SetType = validSets.includes(set_name as SetType)
            ? (set_name as SetType)
            : "TB1";

        const filename = `${safeSetName}_${Date.now()}`;
        const timestamp = new Date().toISOString();

        if (format === "json") {
            const exportData = {
                export_info: {
                    set_name: safeSetName,
                    exported_at: timestamp,
                    total: questions.length,
                    format: "json",
                },
                questions,
            };

            return new NextResponse(JSON.stringify(exportData, null, 2), {
                status: 200,
                headers: {
                    "Content-Type": "application/json",
                    "Content-Disposition": `attachment; filename="${filename}.json"`,
                },
            });
        }

        if (format === "csv") {
            const csv = questionsToCSV(questions);

            return new NextResponse(csv, {
                status: 200,
                headers: {
                    "Content-Type": "text/csv",
                    "Content-Disposition": `attachment; filename="${filename}.csv"`,
                },
            });
        }

        return NextResponse.json(
            { success: false, message: "format must be 'json' or 'csv'." },
            { status: 400 }
        );

    } catch (error) {
        console.error("[export] error:", error);
        return NextResponse.json(
            {
                success: false,
                message: "Export failed",
                error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 }
        );
    }
}