"use client";

import { useState } from "react";
import MCQCard from "../components/MCQCard";
import DownloadButton from "../components/DownloadButton";

export default function HomePage() {
    const [file, setFile] = useState<File | null>(null);
    const [instructions, setInstructions] = useState("");
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<any>(null);
    const [error, setError] = useState("");

    const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
    const [score, setScore] = useState<any>(null);
    const [scoreLoading, setScoreLoading] = useState(false);

    const handleUpload = async () => {
        if (!file) { alert("Please select a PDF file"); return; }
        setLoading(true);
        setError("");
        setData(null);
        setScore(null);
        setUserAnswers({});

        const formData = new FormData();
        formData.append("file", file);
        formData.append("instructions", instructions);

        try {
            const res = await fetch("/api/upload-pdf", { method: "POST", body: formData });
            const json = await res.json();
            if (!json.success) throw new Error(json.message || "Failed to generate MCQs");
            setData(json);
        } catch (err: any) {
            setError(err.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    };


    const handleAnswer = (key: string, answer: string) => {
        setUserAnswers((prev) => ({ ...prev, [key]: answer }));
    };

    const fullQA: any[] = data?.fullQA ?? [];
    const uniqueQA: any[] = data?.uniqueQA ?? [];
    const allQuestions = [
        ...fullQA.map((q: any, i: number) => ({ ...q, _key: `full-${i}` })),
        ...uniqueQA.map((q: any, i: number) => ({ ...q, _key: `unique-${i}` })),
    ];
    const totalCount = allQuestions.length;
    const answeredCount = Object.keys(userAnswers).length;
    const allAnswered = totalCount > 0 && answeredCount === totalCount;

    const handleSubmit = async () => {
        setScoreLoading(true);
        try {

            const fullQAAnswers: Record<number, string> = {};
            const uniqueQAAnswers: Record<number, string> = {};

            Object.entries(userAnswers).forEach(([key, answer]) => {
                if (key.startsWith("full-")) {
                    const index = parseInt(key.replace("full-", ""));
                    fullQAAnswers[index] = answer;
                } else if (key.startsWith("unique-")) {
                    const index = parseInt(key.replace("unique-", ""));
                    uniqueQAAnswers[index] = answer;
                }
            });

            const res = await fetch("/api/score", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    fullQA,
                    uniqueQA,
                    userAnswers: {
                        fullQA: fullQAAnswers,
                        uniqueQA: uniqueQAAnswers,
                    },
                }),
            });

            const json = await res.json();
            if (!json.success) throw new Error(json.message);
            setScore(json);
            setTimeout(() => document.getElementById("score-section")?.scrollIntoView({ behavior: "smooth" }), 100);
        } catch (err: any) {
            setError(err.message || "Score calculation failed");
        } finally {
            setScoreLoading(false);
        }
    };

    const hasQuestions = totalCount > 0;

    return (
        <main className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-slate-200">
            <div className="max-w-7xl mx-auto px-6 py-10 space-y-10">


                <section className="bg-white border border-gray-200 rounded-[32px] shadow-xl overflow-hidden">
                    <div className="grid lg:grid-cols-2">
                        <div className="p-8 md:p-12">
                            <div className="inline-flex items-center gap-2 bg-black text-white px-4 py-2 rounded-full text-sm font-medium">
                                AI Powered Learning
                            </div>
                            <h1 className="mt-6 text-4xl md:text-5xl font-black leading-tight text-gray-900">
                                AI PDF MCQ Generator
                            </h1>
                            <p className="mt-6 text-lg text-gray-600 leading-relaxed max-w-2xl">
                                Upload textbooks, notes, or educational PDFs and instantly generate interactive conceptual MCQs with detailed AI-powered explanations.
                            </p>
                            <div className="mt-8 flex flex-wrap gap-3">
                                <span className="bg-gray-100 text-gray-700 px-4 py-2 rounded-full text-sm font-semibold">Conceptual Questions</span>
                                <span className="bg-gray-100 text-gray-700 px-4 py-2 rounded-full text-sm font-semibold">Detailed Explanations</span>
                                <span className="bg-gray-100 text-gray-700 px-4 py-2 rounded-full text-sm font-semibold">Unique MCQs</span>
                            </div>
                        </div>
                        <div className="bg-gradient-to-br from-black via-gray-900 to-gray-800 p-8 md:p-12 text-white flex flex-col justify-center">
                            <h2 className="text-3xl font-bold">Features</h2>
                            <div className="mt-8 space-y-5">
                                <div className="bg-white/10 border border-white/10 rounded-2xl p-5">
                                    <h3 className="font-bold text-lg">AI Generated MCQs</h3>
                                    <p className="text-gray-300 mt-2">Smart conceptual questions generated directly from your PDF.</p>
                                </div>
                                <div className="bg-white/10 border border-white/10 rounded-2xl p-5">
                                    <h3 className="font-bold text-lg">Interactive Quiz UI</h3>
                                    <p className="text-gray-300 mt-2">Attempt questions before revealing answers and explanations.</p>
                                </div>
                                <div className="bg-white/10 border border-white/10 rounded-2xl p-5">
                                    <h3 className="font-bold text-lg">Detailed Learning</h3>
                                    <p className="text-gray-300 mt-2">Every explanation teaches the underlying concept.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>


                <section className="grid lg:grid-cols-2 gap-8">
                    <div className="bg-white border border-gray-200 rounded-3xl shadow-lg p-8">
                        <h2 className="text-2xl font-bold text-gray-900">Upload PDF</h2>
                        <p className="mt-2 text-gray-500">Select an educational PDF to generate MCQs.</p>
                        <label className="mt-8 flex flex-col items-center justify-center border-2 border-dashed border-gray-300 hover:border-black transition-all duration-300 rounded-3xl p-12 cursor-pointer bg-gray-50">
                            <div className="text-6xl">📘</div>
                            <h3 className="mt-5 text-xl font-bold text-gray-800">Click to Upload PDF</h3>
                            <p className="mt-2 text-sm text-gray-500">Supports educational PDF files</p>
                            <input type="file" accept="application/pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                        </label>
                        {file && (
                            <div className="mt-5 bg-green-50 border border-green-300 text-green-800 rounded-2xl px-5 py-4 font-medium">
                                Selected File: {file.name}
                            </div>
                        )}
                    </div>
                    <div className="bg-white border border-gray-200 rounded-3xl shadow-lg p-8">
                        <h2 className="text-2xl font-bold text-gray-900">Custom Instructions</h2>
                        <p className="mt-2 text-gray-500">Customize the style and difficulty of generated MCQs.</p>
                        <textarea
                            placeholder="Example: Generate difficult conceptual questions with deep explanations..."
                            value={instructions}
                            onChange={(e) => setInstructions(e.target.value)}
                            className="mt-6 w-full h-[250px] rounded-3xl border-2 border-gray-300 p-5 text-gray-800 outline-none resize-none focus:border-black focus:ring-4 focus:ring-black/10 transition-all"
                        />
                        <button
                            onClick={handleUpload}
                            disabled={loading}
                            className="mt-6 w-full bg-black hover:bg-gray-800 disabled:opacity-60 disabled:cursor-not-allowed text-white py-5 rounded-3xl text-lg font-bold transition-all duration-300 shadow-lg"
                        >
                            {loading ? "Generating MCQs..." : "Generate MCQs"}
                        </button>
                        {error && (
                            <div className="mt-5 bg-red-50 border border-red-300 text-red-800 px-5 py-4 rounded-2xl">{error}</div>
                        )}
                    </div>
                </section>


                {loading && (
                    <section className="bg-white rounded-3xl border border-gray-200 shadow-lg p-10">
                        <div className="flex flex-col items-center justify-center">
                            <div className="w-16 h-16 border-4 border-gray-300 border-t-black rounded-full animate-spin" />
                            <h3 className="mt-6 text-2xl font-bold text-gray-900">Generating MCQs...</h3>
                            <p className="mt-2 text-gray-500">AI is analyzing your textbook and creating conceptual questions.</p>
                        </div>
                    </section>
                )}


                {hasQuestions && (
                    <section className="space-y-12">


                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                            <div>
                                <h2 className="text-4xl font-black text-gray-900">Generated MCQs</h2>
                                <p className="mt-2 text-gray-600 text-lg">Conceptual questions from your PDF — {fullQA.length} standard + {uniqueQA.length} unique.</p>
                            </div>
                            <div className="flex flex-wrap gap-4">
                                <div className="bg-black text-white px-6 py-3 rounded-2xl font-bold shadow-md">
                                    {data?.totalQuestions} Questions
                                </div>
                                <div className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-bold shadow-md">
                                    {data?.totalPages} Pages
                                </div>
                                <div className="bg-gray-100 text-gray-700 px-6 py-3 rounded-2xl font-bold shadow-md">
                                    {answeredCount}/{totalCount} Answered
                                </div>
                                <DownloadButton questions={allQuestions} title="MCQ Questions" />
                            </div>
                        </div>


                        {fullQA.length > 0 && (
                            <div className="space-y-6">
                                <div className="flex items-center gap-4">
                                    <div className="h-px flex-1 bg-gray-200" />
                                    <span className="bg-black text-white px-5 py-2 rounded-full text-sm font-bold tracking-wide whitespace-nowrap">
                                        📋 Full Q&amp;A — {fullQA.length} Questions
                                    </span>
                                    <div className="h-px flex-1 bg-gray-200" />
                                </div>
                                <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                                    {fullQA.map((mcq: any, index: number) => {
                                        const key = `full-${index}`;
                                        return (
                                            <MCQCard
                                                key={key}
                                                mcq={mcq}
                                                index={index}
                                                onAnswer={(answer: string) => handleAnswer(key, answer)}
                                                locked={!!score}
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                        )}


                        {uniqueQA.length > 0 && (
                            <div className="space-y-6">
                                <div className="flex items-center gap-4">
                                    <div className="h-px flex-1 bg-gray-200" />
                                    <span className="bg-blue-600 text-white px-5 py-2 rounded-full text-sm font-bold tracking-wide whitespace-nowrap">
                                        ✨ Unique Q&amp;A — {uniqueQA.length} Questions
                                    </span>
                                    <div className="h-px flex-1 bg-gray-200" />
                                </div>
                                <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                                    {uniqueQA.map((mcq: any, index: number) => {
                                        const key = `unique-${index}`;
                                        return (
                                            <MCQCard
                                                key={key}
                                                mcq={mcq}

                                                index={fullQA.length + index}
                                                onAnswer={(answer: string) => handleAnswer(key, answer)}
                                                locked={!!score}
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                        )}


                        {!score && (
                            <div className="flex flex-col items-center gap-3">
                                {!allAnswered && (
                                    <p className="text-gray-500 text-sm">
                                        Answer all {totalCount} questions to submit ({totalCount - answeredCount} remaining)
                                    </p>
                                )}
                                <button
                                    onClick={handleSubmit}
                                    disabled={!allAnswered || scoreLoading}
                                    className="bg-black hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed text-white px-12 py-5 rounded-3xl text-xl font-bold transition-all duration-300 shadow-xl"
                                >
                                    {scoreLoading ? "Calculating..." : "Submit & See Score"}
                                </button>
                            </div>
                        )}
                    </section>
                )}


                {score && (
                    <section id="score-section" className="bg-white border border-gray-200 rounded-3xl shadow-xl p-10">
                        <div className="text-center">
                            <div className="text-7xl">
                                {score.score.percentage === 100 ? "🏆" : score.score.percentage >= 70 ? "🎉" : score.score.percentage >= 40 ? "📚" : "💪"}
                            </div>
                            <h2 className="mt-4 text-4xl font-black text-gray-900">Your Score</h2>
                            <p className="mt-2 text-gray-500 text-lg">Here's how you did on the quiz</p>

                            <div className="mt-8 inline-flex items-center justify-center w-40 h-40 rounded-full border-8 border-black">
                                <span className="text-4xl font-black text-gray-900">
                                    {Math.round(score.score.percentage)}%
                                </span>
                            </div>

                            <div className="mt-8 grid grid-cols-3 gap-4 max-w-md mx-auto">
                                <div className="bg-gray-50 rounded-2xl p-4">
                                    <div className="text-3xl font-black text-gray-900">{score.score.total}</div>
                                    <div className="text-sm text-gray-500 mt-1 font-medium">Total</div>
                                </div>
                                <div className="bg-green-50 rounded-2xl p-4">
                                    <div className="text-3xl font-black text-green-600">{score.score.correct}</div>
                                    <div className="text-sm text-green-600 mt-1 font-medium">Correct</div>
                                </div>
                                <div className="bg-red-50 rounded-2xl p-4">
                                    <div className="text-3xl font-black text-red-500">{score.score.wrong}</div>
                                    <div className="text-sm text-red-500 mt-1 font-medium">Wrong</div>
                                </div>
                            </div>

                            <div className="mt-6 max-w-md mx-auto">
                                <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden">
                                    <div
                                        className="h-4 rounded-full bg-black transition-all duration-700"
                                        style={{ width: `${score.score.percentage}%` }}
                                    />
                                </div>
                            </div>

                            <p className="mt-6 text-xl font-semibold text-gray-700">
                                {score.score.percentage === 100
                                    ? "Perfect score! Outstanding work! 🌟"
                                    : score.score.percentage >= 70
                                        ? "Great job! Keep it up!"
                                        : score.score.percentage >= 40
                                            ? "Good effort! Review the explanations below."
                                            : "Keep practicing! Read through the explanations carefully."}
                            </p>

                            <button
                                onClick={() => { setData(null); setScore(null); setUserAnswers({}); setFile(null); }}
                                className="mt-8 bg-black hover:bg-gray-800 text-white px-10 py-4 rounded-3xl text-lg font-bold transition-all shadow-lg"
                            >
                                Try Another PDF
                            </button>
                        </div>
                    </section>
                )}

                {!loading && !data && !error && (
                    <section className="bg-white border border-gray-200 rounded-3xl shadow-lg p-16 text-center">
                        <div className="text-7xl">🧠</div>
                        <h2 className="mt-6 text-3xl font-black text-gray-900">Ready to Generate MCQs</h2>
                        <p className="mt-4 text-lg text-gray-500 max-w-2xl mx-auto leading-relaxed">
                            Upload a textbook PDF and let AI generate conceptual multiple-choice questions with detailed explanations.
                        </p>
                    </section>
                )}

            </div>
        </main>
    );
}