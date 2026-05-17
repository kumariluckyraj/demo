import { NextResponse } from "next/server";
import {
    Document, Packer, Paragraph, TextRun,
    HeadingLevel, AlignmentType, BorderStyle,
    WidthType, Table, TableRow, TableCell,
    ShadingType,
} from "docx";


function sanitize(raw: unknown): string {
    if (raw === null || raw === undefined) return "";
    return String(raw)
        .replace(/\$\$([^$]*)\$\$/g, (_, inner) => latexToUnicode(inner))
        .replace(/\\\[([^\]]*)\\\]/g, (_, inner) => latexToUnicode(inner))
        .replace(/\$([^$\n]*)\$/g, (_, inner) => latexToUnicode(inner))
        .replace(/\\\(([^)]*)\\\)/g, (_, inner) => latexToUnicode(inner))
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

function latexToUnicode(latex: string): string {
    return latex

        .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "($1)/($2)")

        .replace(/\\sqrt\[([^\]]*)\]\{([^}]*)\}/g, "$1√($2)")
        .replace(/\\sqrt\{([^}]*)\}/g, "√($1)")
        .replace(/\\sqrt\s+(\S+)/g, "√$1")

        .replace(/\^\{([^}]*)\}/g, (_, e) => toSuperscript(e))
        .replace(/\^(\S)/g, (_, e) => toSuperscript(e))
        .replace(/_\{([^}]*)\}/g, (_, e) => toSubscript(e))
        .replace(/_(\S)/g, (_, e) => toSubscript(e))

        .replace(/\\(?:text|mathrm|mathbf|mathit|mathbb|operatorname)\{([^}]*)\}/g, "$1")

        .replace(/\\alpha/g, "α").replace(/\\Alpha/g, "Α")
        .replace(/\\beta/g, "β").replace(/\\Beta/g, "Β")
        .replace(/\\gamma/g, "γ").replace(/\\Gamma/g, "Γ")
        .replace(/\\delta/g, "δ").replace(/\\Delta/g, "Δ")
        .replace(/\\epsilon/g, "ε").replace(/\\varepsilon/g, "ε")
        .replace(/\\zeta/g, "ζ").replace(/\\eta/g, "η")
        .replace(/\\theta/g, "θ").replace(/\\Theta/g, "Θ").replace(/\\vartheta/g, "ϑ")
        .replace(/\\iota/g, "ι").replace(/\\kappa/g, "κ")
        .replace(/\\lambda/g, "λ").replace(/\\Lambda/g, "Λ")
        .replace(/\\mu/g, "μ").replace(/\\nu/g, "ν")
        .replace(/\\xi/g, "ξ").replace(/\\Xi/g, "Ξ")
        .replace(/\\pi/g, "π").replace(/\\Pi/g, "Π").replace(/\\varpi/g, "ϖ")
        .replace(/\\rho/g, "ρ").replace(/\\varrho/g, "ϱ")
        .replace(/\\sigma/g, "σ").replace(/\\Sigma/g, "Σ").replace(/\\varsigma/g, "ς")
        .replace(/\\tau/g, "τ").replace(/\\upsilon/g, "υ").replace(/\\Upsilon/g, "Υ")
        .replace(/\\phi/g, "φ").replace(/\\Phi/g, "Φ").replace(/\\varphi/g, "φ")
        .replace(/\\chi/g, "χ").replace(/\\psi/g, "ψ").replace(/\\Psi/g, "Ψ")
        .replace(/\\omega/g, "ω").replace(/\\Omega/g, "Ω")

        .replace(/\\times/g, "×").replace(/\\cdot/g, "·").replace(/\\div/g, "÷")
        .replace(/\\pm/g, "±").replace(/\\mp/g, "∓")
        .replace(/\\leq/g, "≤").replace(/\\geq/g, "≥")
        .replace(/\\neq/g, "≠").replace(/\\ne/g, "≠")
        .replace(/\\approx/g, "≈").replace(/\\equiv/g, "≡").replace(/\\sim/g, "~")
        .replace(/\\propto/g, "∝").replace(/\\perp/g, "⊥").replace(/\\parallel/g, "∥")
        .replace(/\\ll/g, "≪").replace(/\\gg/g, "≫")

        .replace(/\\in/g, "∈").replace(/\\notin/g, "∉")
        .replace(/\\subset/g, "⊂").replace(/\\supset/g, "⊃")
        .replace(/\\subseteq/g, "⊆").replace(/\\supseteq/g, "⊇")
        .replace(/\\cup/g, "∪").replace(/\\cap/g, "∩")
        .replace(/\\emptyset/g, "∅").replace(/\\varnothing/g, "∅")
        .replace(/\\forall/g, "∀").replace(/\\exists/g, "∃").replace(/\\nexists/g, "∄")
        .replace(/\\neg/g, "¬").replace(/\\land/g, "∧").replace(/\\lor/g, "∨")
        .replace(/\\implies/g, "⟹").replace(/\\iff/g, "⟺")
        .replace(/\\Rightarrow/g, "⇒").replace(/\\Leftarrow/g, "⇐").replace(/\\Leftrightarrow/g, "⇔")
        .replace(/\\rightarrow/g, "→").replace(/\\leftarrow/g, "←").replace(/\\leftrightarrow/g, "↔")
        .replace(/\\to/g, "→").replace(/\\gets/g, "←")
        .replace(/\\mapsto/g, "↦")

        .replace(/\\infty/g, "∞").replace(/\\partial/g, "∂").replace(/\\nabla/g, "∇")
        .replace(/\\int/g, "∫").replace(/\\iint/g, "∬").replace(/\\iiint/g, "∭")
        .replace(/\\oint/g, "∮").replace(/\\sum/g, "Σ").replace(/\\prod/g, "Π")
        .replace(/\\lim/g, "lim").replace(/\\log/g, "log").replace(/\\ln/g, "ln")
        .replace(/\\sin/g, "sin").replace(/\\cos/g, "cos").replace(/\\tan/g, "tan")
        .replace(/\\cot/g, "cot").replace(/\\sec/g, "sec").replace(/\\csc/g, "csc")
        .replace(/\\arcsin/g, "arcsin").replace(/\\arccos/g, "arccos").replace(/\\arctan/g, "arctan")
        .replace(/\\exp/g, "exp").replace(/\\max/g, "max").replace(/\\min/g, "min")
        .replace(/\\gcd/g, "gcd").replace(/\\lcm/g, "lcm").replace(/\\deg/g, "deg")
        .replace(/\\det/g, "det").replace(/\\dim/g, "dim").replace(/\\ker/g, "ker")
        .replace(/\\mod/g, " mod ").replace(/\\pmod\{([^}]*)\}/g, " (mod $1)")

        .replace(/\\angle/g, "∠").replace(/\\triangle/g, "△").replace(/\\square/g, "□")
        .replace(/\\circ/g, "∘").replace(/\\bullet/g, "•").replace(/\\star/g, "★")
        .replace(/\\ldots/g, "…").replace(/\\cdots/g, "⋯").replace(/\\vdots/g, "⋮")
        .replace(/\\ddots/g, "⋱").replace(/\\therefore/g, "∴").replace(/\\because/g, "∵")

        .replace(/\\left\s*\(/g, "(").replace(/\\right\s*\)/g, ")")
        .replace(/\\left\s*\[/g, "[").replace(/\\right\s*\]/g, "]")
        .replace(/\\left\s*\{/g, "{").replace(/\\right\s*\}/g, "}")
        .replace(/\\left\s*\|/g, "|").replace(/\\right\s*\|/g, "|")
        .replace(/\\langle/g, "⟨").replace(/\\rangle/g, "⟩")
        .replace(/\\lceil/g, "⌈").replace(/\\rceil/g, "⌉")
        .replace(/\\lfloor/g, "⌊").replace(/\\rfloor/g, "⌋")

        .replace(/\\(?:hat|bar|tilde|vec|dot|ddot|overline|underline|widehat|widetilde)\{([^}]*)\}/g, "$1")
        .replace(/\\overrightarrow\{([^}]*)\}/g, "$1→")
        .replace(/\\overleftarrow\{([^}]*)\}/g, "←$1")

        .replace(/\\begin\{[^}]*\}/g, "").replace(/\\end\{[^}]*\}/g, "")
        .replace(/\\(?:hline|\\\\)/g, " ")
        .replace(/&/g, "  ")

        .replace(/\\(?:quad|qquad|,|;|:| )/g, " ")
        .replace(/\\!/g, "")

        .replace(/\\hline/g, " ")
        .replace(/\\\\/g, " ")
        .replace(/[{}]/g, "")

        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
        .trim();
}

function toSuperscript(s: string): string {
    const map: Record<string, string> = {
        "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
        "+": "⁺", "-": "⁻", "=": "⁼", "(": "⁽", ")": "⁾",
        "a": "ᵃ", "b": "ᵇ", "c": "ᶜ", "d": "ᵈ", "e": "ᵉ", "f": "ᶠ", "g": "ᵍ", "h": "ʰ", "i": "ⁱ",
        "j": "ʲ", "k": "ᵏ", "l": "ˡ", "m": "ᵐ", "n": "ⁿ", "o": "ᵒ", "p": "ᵖ", "r": "ʳ", "s": "ˢ",
        "t": "ᵗ", "u": "ᵘ", "v": "ᵛ", "w": "ʷ", "x": "ˣ", "y": "ʸ", "z": "ᶻ",
    };
    return s.split("").map((c) => map[c] ?? c).join("");
}

function toSubscript(s: string): string {
    const map: Record<string, string> = {
        "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
        "+": "₊", "-": "₋", "=": "₌", "(": "₍", ")": "₎",
        "a": "ₐ", "e": "ₑ", "i": "ᵢ", "o": "ₒ", "r": "ᵣ", "u": "ᵤ", "v": "ᵥ", "x": "ₓ",
    };
    return s.split("").map((c) => map[c] ?? c).join("");
}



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

        const children: any[] = [];

        children.push(
            new Paragraph({
                heading: HeadingLevel.HEADING_1,
                alignment: AlignmentType.CENTER,
                spacing: { after: 200 },
                children: [
                    new TextRun({
                        text: sanitize(title),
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
            const questionText = sanitize(mcq.question_text ?? mcq.question);
            const correctAnswer = sanitize(mcq.correct_answer_text ?? mcq.correctAnswer);
            const explanation = sanitize(mcq.explanation_answer ?? mcq.explanation);
            const options = mcq.options ?? {};
            const difficulty = sanitize(mcq.difficulty);
            const skillTag = sanitize(mcq.skill_tag);
            const chapter = sanitize(mcq._chapter);
            const setType = sanitize(mcq._set_type);

            if (chapter && index === 0) {
                children.push(
                    new Paragraph({
                        spacing: { before: 200, after: 100 },
                        children: [
                            new TextRun({
                                text: `${chapter}  —  ${setType}`,
                                bold: true,
                                size: 26,
                                font: "Arial",
                                color: "1D4ED8",
                            }),
                        ],
                    })
                );
            }

            children.push(
                new Paragraph({
                    spacing: { before: 300, after: 120 },
                    children: [
                        new TextRun({
                            text: `Q${index + 1}. ${questionText}`,
                            bold: true,
                            size: 24,
                            font: "Arial",
                        }),
                    ],
                })
            );

            const makeOptionCell = (key: string, value: string, isCorrect: boolean) =>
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
                                    text: sanitize(value),
                                    size: 22,
                                    font: "Arial",
                                    color: isCorrect ? "1E7E34" : "222222",
                                }),
                                ...(isCorrect
                                    ? [new TextRun({ text: "  ✓", bold: true, size: 22, color: "1E7E34", font: "Arial" })]
                                    : []),
                            ],
                        }),
                    ],
                });

            const optionEntries = Object.entries(options);
            const rows: TableRow[] = [];
            for (let i = 0; i < optionEntries.length; i += 2) {
                const pair = optionEntries.slice(i, i + 2) as [string, string][];
                while (pair.length < 2) pair.push(["", ""]);
                rows.push(
                    new TableRow({
                        children: pair.map(([key, value]) =>
                            makeOptionCell(key, value, correctAnswer === key)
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
                        new TextRun({ text: correctAnswer, bold: true, size: 22, font: "Arial", color: "1E7E34" }),
                    ],
                })
            );

            if (explanation) {
                const steps = explanation
                    .split(/\n{2,}|(?=(?:step\s*)?\d+[\.\)]\s)/i)
                    .map((s: string) => s.replace(/^(?:step\s*)?\d+[\.\)]\s*/i, "").trim())
                    .filter(Boolean);

                children.push(
                    new Paragraph({
                        spacing: { before: 60, after: steps.length > 1 ? 40 : 80 },
                        children: [
                            new TextRun({
                                text: "Explanation:",
                                bold: true,
                                size: 21,
                                font: "Arial",
                                color: "444444",
                            }),
                        ],
                    })
                );

                if (steps.length > 1) {
                    steps.forEach((step: string, si: number) => {
                        children.push(
                            new Paragraph({
                                spacing: { before: 30, after: 30 },
                                indent: { left: 360 },
                                children: [
                                    new TextRun({
                                        text: `${si + 1}.  ${step}`,
                                        size: 21,
                                        font: "Arial",
                                        color: "444444",
                                    }),
                                ],
                            })
                        );
                    });
                    children.push(new Paragraph({ spacing: { after: 80 }, children: [] }));
                } else {
                    children.push(
                        new Paragraph({
                            spacing: { before: 0, after: 80 },
                            children: [
                                new TextRun({
                                    text: explanation,
                                    size: 21,
                                    font: "Arial",
                                    color: "444444",
                                }),
                            ],
                        })
                    );
                }
            }

            if (difficulty || skillTag) {
                children.push(
                    new Paragraph({
                        spacing: { before: 40, after: 200 },
                        children: [
                            new TextRun({
                                text: [
                                    difficulty ? `Difficulty: ${difficulty}` : "",
                                    skillTag ? `Skill: ${skillTag}` : "",
                                ].filter(Boolean).join("   |   "),
                                size: 18,
                                font: "Arial",
                                color: "888888",
                                italics: true,
                            }),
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

        return new NextResponse(new Uint8Array(buffer), {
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