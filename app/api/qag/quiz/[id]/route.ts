import { createClient } from "@/lib/supabase/server";


export async function GET(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    const supabase = await createClient();

    const [{ data: quiz }, { data: questions }] = await Promise.all([
        supabase.from("qag_quizzes").select("*").eq("id", id).single(),
        supabase.from("qag_questions")
            .select("*")
            .eq("quiz_id", id)
            .order("created_at"),
    ]);

    return Response.json({ quiz, questions });
}