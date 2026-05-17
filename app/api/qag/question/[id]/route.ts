import { createClient } from "@supabase/supabase-js";

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    const { is_approved } = await req.json();


    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data, error } = await supabase
        .from("qag_questions")
        .update({ is_approved })
        .eq("id", id)
        .select()
        .single();

    return Response.json({ data, error });
}