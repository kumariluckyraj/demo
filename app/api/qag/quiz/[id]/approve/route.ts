import { createClient } from "@supabase/supabase-js";

export async function POST(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    const { status } = await req.json();
    const isApproved = status === "approved";

    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    await supabase
        .from("qag_questions")
        .update({ is_approved: isApproved })
        .eq("quiz_id", id)
        .is("is_approved", null);

    const { data } = await supabase
        .from("qag_quizzes")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();

    return Response.json({ data });
}