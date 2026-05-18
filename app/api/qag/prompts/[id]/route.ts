import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";



export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const supabase = await createClient();

        const { data: { user }, error: authErr } = await supabase.auth.getUser();
        if (authErr || !user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }


        const { data: existing, error: fetchErr } = await supabase
            .from("qag_prompts")
            .select("*")
            .eq("id", id)
            .single();

        if (fetchErr || !existing) {
            return NextResponse.json({ error: "Prompt not found" }, { status: 404 });
        }

        if (existing.is_default) {
            return NextResponse.json({
                error: "Cannot edit a default prompt. Use Save As to create a copy.",
            }, { status: 403 });
        }

        const body = await req.json();
        const updates: Record<string, string> = {};

        if (body.name?.trim()) updates.name = body.name.trim();
        if (body.prompt_text?.trim()) updates.prompt_text = body.prompt_text.trim();

        if (Object.keys(updates).length === 0) {
            return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
        }


        if (updates.name) {
            const { data: nameConflict } = await supabase
                .from("qag_prompts")
                .select("id")
                .eq("set_type", existing.set_type)
                .eq("name", updates.name)
                .neq("id", id)
                .single();

            if (nameConflict) {
                return NextResponse.json({
                    error: `A prompt named "${updates.name}" already exists for ${existing.set_type}.`,
                }, { status: 409 });
            }
        }

        const { data, error } = await supabase
            .from("qag_prompts")
            .update(updates)
            .eq("id", id)
            .select()
            .single();

        if (error) {
            console.error("[qag/prompts/id] update error:", error.message);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        console.log(`[qag/prompts/id] updated prompt id: ${id}`);
        return NextResponse.json({ prompt: data });

    } catch (err) {
        console.error("[qag/prompts/id] PATCH error:", err);
        return NextResponse.json({ error: "Failed to update prompt" }, { status: 500 });
    }
}



export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const supabase = await createClient();

        const { data: { user }, error: authErr } = await supabase.auth.getUser();
        if (authErr || !user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }


        const { data: existing, error: fetchErr } = await supabase
            .from("qag_prompts")
            .select("id, is_default, name")
            .eq("id", id)
            .single();

        if (fetchErr || !existing) {
            return NextResponse.json({ error: "Prompt not found" }, { status: 404 });
        }

        if (existing.is_default) {
            return NextResponse.json({
                error: "Cannot delete a default prompt.",
            }, { status: 403 });
        }

        const { error } = await supabase
            .from("qag_prompts")
            .delete()
            .eq("id", id);

        if (error) {
            console.error("[qag/prompts/id] delete error:", error.message);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        console.log(`[qag/prompts/id] deleted prompt: "${existing.name}" id: ${id}`);
        return NextResponse.json({ success: true });

    } catch (err) {
        console.error("[qag/prompts/id] DELETE error:", err);
        return NextResponse.json({ error: "Failed to delete prompt" }, { status: 500 });
    }
}