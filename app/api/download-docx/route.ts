import { NextResponse } from "next/server";
import {
    Document, Packer, Paragraph, TextRun,
    HeadingLevel, AlignmentType, BorderStyle,
    WidthType, Table, TableRow, TableCell,
    ShadingType, LevelFormat
} from "docx";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { questions, title = "MCQ Questions" } = body;

        if (!Array.isArray(questions)) {
            return NextResponse.json(
                { success: false, message: "Invalid questions" },
                { status: 400 }
            );
        }

        const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
        const borders = { top: border, bottom: border, left: border, right: border };

        const children: Paragraph[] = [];


        children.push(
            new Paragraph({
                heading: HeadingLevel.HEADING_1,
                alignment: AlignmentType.CENTER,
                spacing: { after: 200 },
                children: [
                    new TextRun({
                        text: title,
                        bold: true,
                        size: 36,
                        font: "Arial",
                    }),
                ],
            }),
            new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 400 },
                children: [
                    new TextRun({
                        text: `Total Questions: ${questions.length}`,
                        size: 22,
                        color: "666666",
                        font: "Arial",
                    }),
                ],
            })
        );


        questions.forEach((mcq: any, index: number) => {

            children.push(
                new Paragraph({
                    spacing: { before: 300, after: 120 },
                    children: [
                        new TextRun({
                            text: `Q${index + 1}. ${mcq.question}`,
                            bold: true,
                            size: 24,
                            font: "Arial",
                        }),
                    ],
                })
            );

            const optionEntries = Object.entries(mcq.options || {});

            const makeOptionCell = ([key, value]: [string, any], isCorrect: boolean) =>
                new TableCell({
                    borders,
                    width: { size: 4680, type: WidthType.DXA },
                    margins: { top: 80, bottom: 80, left: 160, right: 160 },
                    shading: isCorrect
                        ? { fill: "E6F4EA", type: ShadingType.CLEAR }
                        : { fill: "F9F9F9", type: ShadingType.CLEAR },
                    children: [
                        new Paragraph({
                            children: [
                                new TextRun({
                                    text: `(${key})  `,
                                    bold: true,
                                    size: 22,
                                    font: "Arial",
                                    color: isCorrect ? "1E7E34" : "222222",
                                }),
                                new TextRun({
                                    text: String(value),
                                    size: 22,
                                    font: "Arial",
                                    color: isCorrect ? "1E7E34" : "222222",
                                }),
                                ...(isCorrect
                                    ? [new TextRun({ text: "  ✓", bold: true, size: 22, color: "1E7E34" })]
                                    : []),
                            ],
                        }),
                    ],
                });


            const rows: TableRow[] = [];
            for (let i = 0; i < optionEntries.length; i += 2) {
                const pair = optionEntries.slice(i, i + 2);
                while (pair.length < 2) pair.push(["", ""] as any);
                rows.push(
                    new TableRow({
                        children: pair.map(([key, value]) =>
                            makeOptionCell(
                                [key, value],
                                mcq.correctAnswer === key
                            )
                        ),
                    })
                );
            }

            children.push(
                new Paragraph({ children: [] }),
                new Table({
                    width: { size: 9360, type: WidthType.DXA },
                    columnWidths: [4680, 4680],
                    rows,
                }) as any,
            );


            children.push(
                new Paragraph({
                    spacing: { before: 160, after: 80 },
                    children: [
                        new TextRun({ text: "Correct Answer: ", bold: true, size: 22, font: "Arial" }),
                        new TextRun({ text: mcq.correctAnswer, bold: true, size: 22, font: "Arial", color: "1E7E34" }),
                    ],
                })
            );


            if (mcq.explanation) {
                children.push(
                    new Paragraph({
                        spacing: { before: 60, after: 80 },
                        children: [
                            new TextRun({ text: "Explanation: ", bold: true, size: 21, font: "Arial", color: "444444" }),
                            new TextRun({ text: mcq.explanation, size: 21, font: "Arial", color: "444444" }),
                        ],
                    })
                );
            }

            if (mcq.metadata) {
                children.push(
                    new Paragraph({
                        spacing: { before: 40, after: 200 },
                        children: [
                            new TextRun({ text: `Topic: ${mcq.metadata.topic || "N/A"}   |   Unit: ${mcq.metadata.unit || "N/A"}   |   Page: ${mcq.metadata.pageNumber || "N/A"}`, size: 18, font: "Arial", color: "888888", italics: true }),
                        ],
                    })
                );
            }

            if (index < questions.length - 1) {
                children.push(
                    new Paragraph({
                        border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "DDDDDD", space: 1 } },
                        spacing: { before: 100, after: 100 },
                        children: [],
                    })
                );
            }
        });


        const doc = new Document({
            styles: {
                default: { document: { run: { font: "Arial", size: 24 } } },
                paragraphStyles: [
                    {
                        id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
                        run: { size: 36, bold: true, font: "Arial", color: "111111" },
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


        const buffer = await Packer.toBuffer(doc);
        const uint8Array = new Uint8Array(buffer);

        return new NextResponse(uint8Array, {
            status: 200,
            headers: {
                "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                "Content-Disposition": `attachment; filename="mcq-questions.docx"`,
            },
        });
    } catch (error) {
        console.error(error);
        return NextResponse.json(
            { success: false, message: "Failed to generate DOCX", error: error instanceof Error ? error.message : "Unknown" },
            { status: 500 }
        );
    }
}