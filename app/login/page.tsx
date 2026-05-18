"use client";

import { createClient } from "@/lib/supabase/client";
import { Sparkles, ShieldCheck, BrainCircuit } from "lucide-react";

export default function LoginPage() {
    const supabase = createClient();

    const signIn = async () => {
        await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
                redirectTo: `http://localhost:5173/auth/callback`,
            },
        });
    };

    return (
        <div
            className="min-h-screen flex items-center justify-center px-4 py-8"
            style={{
                background:
                    "linear-gradient(135deg, #f5f0e8 0%, #efe7dc 50%, #f5f0e8 100%)",
            }}
        >
            <div
                className="w-full max-w-4xl grid lg:grid-cols-2 rounded-[28px] overflow-hidden border shadow-[0_20px_60px_rgba(0,0,0,0.08)]"
                style={{
                    backgroundColor: "#f5f0e8",
                    borderColor: "#e7ded2",
                }}
            >

                <div
                    className="hidden lg:flex flex-col justify-between p-9 border-r"
                    style={{
                        background:
                            "linear-gradient(160deg, rgba(232,76,61,0.07), rgba(37,99,235,0.07))",
                        borderColor: "#e7ded2",
                    }}
                >
                    <div>

                        <div className="flex items-center gap-4 mb-8">


                            <div>
                                <h1
                                    className="text-2xl font-bold"
                                    style={{ color: "#2d2a26" }}
                                >
                                    SmaranAI
                                </h1>

                                <p
                                    className="text-sm"
                                    style={{ color: "#8a8070" }}
                                >
                                    Intelligent Quiz Generation Platform
                                </p>
                            </div>
                        </div>


                        <h2
                            className="text-4xl font-bold leading-tight mb-5"
                            style={{ color: "#2d2a26" }}
                        >
                            Build smarter learning experiences with AI
                        </h2>

                        <p
                            className="text-base leading-relaxed"
                            style={{ color: "#6f6658" }}
                        >
                            Generate adaptive quizzes, manage approval
                            workflows, and streamline educational content using
                            powerful GenAI systems.
                        </p>
                    </div>


                    <div className="space-y-4 mt-10">
                        <div
                            className="flex items-center gap-4 p-4 rounded-2xl border"
                            style={{
                                backgroundColor: "rgba(255,255,255,0.45)",
                                borderColor: "#e7ded2",
                            }}
                        >
                            <div
                                className="p-2.5 rounded-xl"
                                style={{
                                    backgroundColor: "rgba(37,99,235,0.12)",
                                }}
                            >

                            </div>

                            <p
                                className="font-medium text-sm"
                                style={{ color: "#3f3a33" }}
                            >
                                AI-powered question generation
                            </p>
                        </div>


                    </div>
                </div>


                <div className="flex items-center justify-center p-7 sm:p-10">
                    <div className="w-full max-w-sm">

                        <div className="lg:hidden flex items-center justify-center mb-8">
                            <div
                                className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-md"
                                style={{
                                    backgroundColor: "#e84c3d",
                                }}
                            >
                                <Sparkles className="w-7 h-7 text-white" />
                            </div>
                        </div>


                        <h2
                            className="text-3xl font-bold text-center mb-2"
                            style={{ color: "#2d2a26" }}
                        >
                            Welcome
                        </h2>

                        <p
                            className="text-center mb-8"
                            style={{ color: "#8a8070" }}
                        >
                            Sign in to continue to your dashboard
                        </p>


                        <button
                            onClick={signIn}
                            className="w-full flex items-center justify-center gap-4 font-semibold py-3.5 rounded-2xl transition-all duration-300 hover:scale-[1.01] shadow-md"
                            style={{
                                backgroundColor: "#ffffff",
                                color: "#2d2a26",
                                border: "1px solid #e7ded2",
                            }}
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 48 48"
                                className="w-5 h-5"
                            >
                                <path
                                    fill="#FFC107"
                                    d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.7 1.1 7.8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"
                                />
                                <path
                                    fill="#FF3D00"
                                    d="M6.3 14.7l6.6 4.8C14.7 15 19 12 24 12c3 0 5.7 1.1 7.8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
                                />
                                <path
                                    fill="#4CAF50"
                                    d="M24 44c5.2 0 10-2 13.5-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.5 16.2 44 24 44z"
                                />
                                <path
                                    fill="#1976D2"
                                    d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.1-3.3 5.5-6 7.1l.1-.1 6.2 5.2C35.2 39.9 44 34 44 24c0-1.3-.1-2.3-.4-3.5z"
                                />
                            </svg>

                            Continue with Google
                        </button>


                        <p
                            className="text-center text-xs mt-6 leading-relaxed"
                            style={{ color: "#8a8070" }}
                        >
                            By continuing, you agree to our Terms of Service and
                            Privacy Policy.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}