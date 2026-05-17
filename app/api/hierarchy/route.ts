import { NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";
import { groq } from "@/lib/groq";
import type { HierarchyTree, HierarchyResponse } from "@/lib/types";

const HIERARCHY_PROMPT = (
    text: string,
    chapterName: string,
    chapterNo: number,
    subject: string,
    classNo: number
) => `
You are an expert CBSE curriculum analyst.

Extract the complete Chapter → Unit → Skill hierarchy from the textbook content below.

CHAPTER INFO:
- Chapter No  : ${chapterNo}
- Chapter Name: ${chapterName}
- Subject     : ${subject}
- Class       : ${classNo}
- Board       : CBSE

EXTRACTION RULES:
- A Unit is a major section inside the chapter (e.g. "1.1 Electric Current", "1.2 Ohm's Law").
- A Skill is an atomic, measurable learning outcome inside a unit.
- skill_tag must be snake_case, no spaces (e.g. "Ohm_s_Law_Application").
- bloom_level must be one of: Remember | Understand | Apply | Analyse | Evaluate | Create
- page_start and page_end — extract from content if visible, else null.
- description — one sentence: what should the student be able to DO after mastering this skill.

OUTPUT — return ONLY valid JSON, no markdown:

{
  "chapter": {
    "chapter_no"  : ${chapterNo},
    "chapter_name": "${chapterName}",
    "subject"     : "${subject}",
    "class"       : ${classNo},
    "board"       : "CBSE",
    "units": [
      {
        "unit_no"   : 1,
        "unit_name" : "string",
        "page_start": number | null,
        "page_end"  : number | null,
        "skills": [
          {
            "skill_tag"  : "string — snake_case",
            "skill_name" : "string — readable name",
            "description": "string — one sentence, starts with a verb",
            "bloom_level": "Remember | Understand | Apply | Analyse | Evaluate | Create"
          }
        ]
      }
    ]
  },
  "total_units" : number,
  "total_skills": number,
  "extracted_at": "${new Date().toISOString()}"
}

TEXTBOOK CONTENT:
${text}
`.trim();

export async function POST(req: Request) {
    try {
        const formData = await req.formData();

        const file = formData.get("file") as File | null;
        const chapterName = (formData.get("chapter_name") as string || "Unknown Chapter");
        const chapterNo = parseInt(formData.get("chapter_no") as string || "1", 10);
        const subject = (formData.get("subject") as string || "Science");
        const classNo = parseInt(formData.get("class") as string || "10", 10);

        if (!file) {
            return NextResponse.json(
                { success: false, message: "No PDF uploaded" },
                { status: 400 }
            );
        }

        const arrayBuffer = await file.arrayBuffer();
        const parser = new PDFParse({ data: new Uint8Array(arrayBuffer) });
        const textResult = await parser.getText();


        const text = textResult.text.slice(0, 20000);

        const prompt = HIERARCHY_PROMPT(text, chapterName, chapterNo, subject, classNo);

        const completion = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.1,
            response_format: { type: "json_object" },
        });

        const content = completion.choices[0]?.message?.content;
        if (!content) throw new Error("No response from AI");

        let hierarchy: HierarchyTree;
        try {
            hierarchy = JSON.parse(content);
        } catch {
            return NextResponse.json(
                { success: false, message: "AI returned invalid JSON for hierarchy" },
                { status: 500 }
            );
        }

        if (!hierarchy.chapter || !Array.isArray(hierarchy.chapter.units)) {
            return NextResponse.json(
                { success: false, message: "Hierarchy structure is incomplete" },
                { status: 500 }
            );
        }


        hierarchy.total_units = hierarchy.chapter.units.length;
        hierarchy.total_skills = hierarchy.chapter.units.reduce(
            (sum, u) => sum + (u.skills?.length ?? 0), 0
        );
        hierarchy.extracted_at = new Date().toISOString();

        const response: HierarchyResponse = { success: true, hierarchy };
        return NextResponse.json(response);

    } catch (error) {
        console.error("[hierarchy] error:", error);
        return NextResponse.json(
            {
                success: false,
                message: "Failed to extract hierarchy",
                error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 }
        );
    }
}