import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_PROMPTS } from "@/lib/prompt";



export async function GET(req: Request) {
    try {
        const supabase = await createClient();
        const { searchParams } = new URL(req.url);
        const setType = searchParams.get("set_type");
        const seed = searchParams.get("seed") === "true";
        const force = searchParams.get("force") === "true";


        if (seed || force) {
            const { data: { user } } = await supabase.auth.getUser();

            if (force) {

                console.log("[qag/prompts] force re-seed requested — upserting all defaults");

                const seedRows = Object.entries(DEFAULT_PROMPTS).map(([st, promptText]) => ({
                    set_type: st,
                    name: `${st} — Default`,
                    prompt_text: promptText,
                    is_default: true,
                    created_by: user?.id ?? null,
                }));

                const { error: upsertErr } = await supabase
                    .from("qag_prompts")
                    .upsert(seedRows, {
                        onConflict: "set_type,name",
                        ignoreDuplicates: false,
                    });

                if (upsertErr) {
                    console.error("[qag/prompts] force upsert error:", upsertErr.message);
                } else {
                    console.log(`[qag/prompts] force upserted ${seedRows.length} default prompts`);
                }

            } else {

                const { data: existingDefaults } = await supabase
                    .from("qag_prompts")
                    .select("set_type")
                    .eq("is_default", true);

                const existingSetTypes = new Set(
                    (existingDefaults ?? []).map((r: { set_type: string }) => r.set_type)
                );

                const missingSeedRows = Object.entries(DEFAULT_PROMPTS)
                    .filter(([st]) => !existingSetTypes.has(st))
                    .map(([st, promptText]) => ({
                        set_type: st,
                        name: `${st} — Default`,
                        prompt_text: promptText,
                        is_default: true,
                        created_by: user?.id ?? null,
                    }));

                if (missingSeedRows.length > 0) {
                    const { error: seedErr } = await supabase
                        .from("qag_prompts")
                        .insert(missingSeedRows);

                    if (seedErr) {
                        console.error("[qag/prompts] seed error:", seedErr.message);
                    } else {
                        console.log(`[qag/prompts] seeded ${missingSeedRows.length} missing default prompts:`,
                            missingSeedRows.map((r) => r.set_type).join(", "));
                    }
                } else {
                    console.log("[qag/prompts] all defaults already present — no seed needed");
                }
            }
        }

        let query = supabase
            .from("qag_prompts")
            .select("id, set_type, name, prompt_text, is_default, created_at")
            .order("is_default", { ascending: false })
            .order("created_at", { ascending: true });

        if (setType) {
            query = query.eq("set_type", setType.toUpperCase());
        }

        const { data, error } = await query;

        if (error) {
            console.error("[qag/prompts] fetch error:", error.message);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ prompts: data ?? [] });

    } catch (err) {
        console.error("[qag/prompts] GET error:", err);
        return NextResponse.json({ error: "Failed to fetch prompts" }, { status: 500 });
    }
}



export async function POST(req: Request) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authErr } = await supabase.auth.getUser();

        if (authErr || !user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { set_type, name, prompt_text } = body;

        if (!set_type || !name?.trim() || !prompt_text?.trim()) {
            return NextResponse.json({
                error: "set_type, name, and prompt_text are required",
            }, { status: 400 });
        }

        const validSetTypes = ["TB1", "A1", "B1", "C1", "D1", "E1"];
        if (!validSetTypes.includes(set_type.toUpperCase())) {
            return NextResponse.json({
                error: `set_type must be one of: ${validSetTypes.join(", ")}`,
            }, { status: 400 });
        }


        const { data: existing } = await supabase
            .from("qag_prompts")
            .select("id")
            .eq("set_type", set_type.toUpperCase())
            .eq("name", name.trim())
            .single();

        if (existing) {
            return NextResponse.json({
                error: `A prompt named "${name.trim()}" already exists for ${set_type}. Choose a different name.`,
            }, { status: 409 });
        }


        const { data, error } = await supabase
            .from("qag_prompts")
            .insert({
                set_type: set_type.toUpperCase(),
                name: name.trim(),
                prompt_text: prompt_text.trim(),
                is_default: false,
                created_by: user.id,
            })
            .select()
            .single();

        if (error) {
            console.error("[qag/prompts] insert error:", error.message);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        console.log(`[qag/prompts] saved new prompt: "${name}" for ${set_type} — id: ${data.id}`);

        return NextResponse.json({ prompt: data }, { status: 201 });

    } catch (err) {
        console.error("[qag/prompts] POST error:", err);
        return NextResponse.json({ error: "Failed to save prompt" }, { status: 500 });
    }
}