import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const chapter_name = searchParams.get("chapter_name");
    const set_type = searchParams.get("set_type");

    const supabase = await createClient();

    const { data, error } = await supabase
        .from("qag_quizzes")
        .select("id")
        .eq("chapter_name", chapter_name ?? "")
        .eq("set_type", set_type ?? "")
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
}