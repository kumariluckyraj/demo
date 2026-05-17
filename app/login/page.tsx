"use client";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
    const supabase = createClient();

    const signIn = () => supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
            redirectTo: `http://localhost:5173/auth/callback`,
        },
    });

    return (
        <div className="flex items-center justify-center min-h-screen">
            <button onClick={signIn} className="bg-blue-600 text-white px-6 py-3 rounded-lg text-lg">
                Sign in with Google
            </button>
        </div>
    );
}