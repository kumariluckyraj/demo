"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type SetId = "TB1" | "A1" | "B1" | "C1" | "D1" | "E1";

interface Question {
    question_id: string;
    chapter_name: string;
    unit_no: number;
    unit_name: string;
    skill_tag: string;
    page_number?: number;
    set_name: string;
    question: string;
    options: { A: string; B: string; C: string; D: string };
    correct_answer: "A" | "B" | "C" | "D";
    detailed_explanation: string;
    stepwise_solution: string;
}

const SETS: { id: SetId; desc: string }[] = [
    { id: "TB1", desc: "Full Textbook Dataset" },
    { id: "A1", desc: "Unique Pattern Dataset" },
    { id: "B1", desc: "Medium Difficulty" },
    { id: "C1", desc: "Assertion–Reason" },
    { id: "D1", desc: "Case Study / Application" },
    { id: "E1", desc: "Cross-Concept Reasoning" },
];

const NEEDS_A1: SetId[] = ["B1", "C1", "D1", "E1"];

async function callUploadPdf(
    file: File,
    setType: SetId,
    opts: {
        chapterName?: string;
        instructions?: string;
        a1Questions?: Question[];
        subject?: string;
        module?: string;
        subModule?: string;
    } = {}
): Promise<{ questions: Question[]; totalPages: number; quizId?: string }> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("set_type", setType);
    formData.append("chapter_name", opts.chapterName ?? "");
    formData.append("instructions", opts.instructions ?? "");
    formData.append("subject", opts.subject ?? "");
    formData.append("module", opts.module ?? "");
    formData.append("sub_module", opts.subModule ?? "");
    if (opts.a1Questions !== undefined) {
        formData.append("a1_questions", JSON.stringify(opts.a1Questions));
    }

    const res = await fetch("/api/upload-pdf", { method: "POST", body: formData });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || `Failed to generate ${setType}`);
    return {
        questions: json.questions ?? [],
        totalPages: json.total_pages ?? 0,
        quizId: json.quiz_id ?? null,
    };
}

export default function McqPage() {
    const router = useRouter();

    const [file, setFile] = useState<File | null>(null);
    const [instructions, setInstructions] = useState("");
    const [chapterName, setChapterName] = useState("");
    const [selectedSet, setSelectedSet] = useState<SetId>("TB1");
    const [loading, setLoading] = useState(false);
    const [currentStep, setCurrentStep] = useState<string>("");
    const [error, setError] = useState("");


    const [subject, setSubject] = useState("");
    const [module, setModule] = useState("");
    const [subModule, setSubModule] = useState("");

    const isReady = !!file && !!chapterName.trim() && !!subject.trim() && !!module.trim() && !!subModule.trim();

    const handleGenerate = async () => {
        if (!isReady) return;

        setLoading(true);
        setError("");
        setCurrentStep("");

        try {
            const opts = { chapterName, instructions, subject, module, subModule };
            let a1Questions: Question[] = [];

            if (NEEDS_A1.includes(selectedSet)) {
                setCurrentStep(`Step 1/2: Generating A1 (required for ${selectedSet})…`);
                const a1Result = await callUploadPdf(file!, "A1", opts);
                a1Questions = a1Result.questions;
            }

            setCurrentStep(
                NEEDS_A1.includes(selectedSet)
                    ? `Step 2/2: Generating ${selectedSet}…`
                    : `Generating ${selectedSet}…`
            );

            const result = await callUploadPdf(file!, selectedSet, {
                ...opts,
                ...(NEEDS_A1.includes(selectedSet) ? { a1Questions } : {}),
            });

            if (!result.quizId) {
                throw new Error("Quiz was generated but not saved. Check Supabase connection.");
            }

            router.push(`/qag/review/${result.quizId}`);
        } catch (err: any) {
            setError(err.message || "Something went wrong");
            setLoading(false);
            setCurrentStep("");
        }
    };

    const inputClass =
        "w-full rounded-2xl border-2 border-gray-300 px-5 py-3.5 text-gray-800 outline-none focus:border-black focus:ring-4 focus:ring-black/10 transition-all bg-white placeholder:text-gray-400";

    return (
        <main className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-slate-200">
            <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">


                <div>
                    <div className="inline-flex items-center gap-2 bg-black text-white px-4 py-2 rounded-full text-sm font-medium">
                        AI Powered Learning
                    </div>
                    <h1 className="mt-4 text-4xl font-black text-gray-900">Generate MCQ Set</h1>
                    <p className="mt-2 text-gray-500">
                        Upload a PDF, pick a set, and generate questions. You'll be redirected to review and approve them.
                    </p>
                </div>


                <div className="bg-white border border-gray-200 rounded-3xl shadow-lg p-8">
                    <h2 className="text-xl font-bold text-gray-900 mb-4">1. Upload PDF</h2>
                    <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 hover:border-black transition-all duration-300 rounded-2xl p-10 cursor-pointer bg-gray-50">
                        <div className="text-5xl">📘</div>
                        <p className="mt-3 text-base font-bold text-gray-800">Click to Upload PDF</p>
                        <p className="mt-1 text-sm text-gray-400">Educational PDF files only</p>
                        <input
                            type="file"
                            accept="application/pdf"
                            className="hidden"
                            onChange={(e) => setFile(e.target.files?.[0] || null)}
                        />
                    </label>
                    {file && (
                        <div className="mt-4 bg-green-50 border border-green-300 text-green-800 rounded-xl px-4 py-3 font-medium text-sm">
                            ✓ {file.name}
                        </div>
                    )}
                </div>


                <div className="bg-white border border-gray-200 rounded-3xl shadow-lg p-8 space-y-4">
                    <h2 className="text-xl font-bold text-gray-900">2. Enter Location</h2>
                    <p className="text-sm text-gray-500 -mt-2">
                        Type in the subject, module, and sub-module for this question set.
                    </p>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Subject *</label>
                        <input
                            type="text"
                            placeholder="e.g. Physics"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Module (Chapter) *</label>
                        <input
                            type="text"
                            placeholder="e.g. Waves and Optics"
                            value={module}
                            onChange={(e) => setModule(e.target.value)}
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Sub-module (Unit) *</label>
                        <input
                            type="text"
                            placeholder="e.g. Refraction of Light"
                            value={subModule}
                            onChange={(e) => setSubModule(e.target.value)}
                            className={inputClass}
                        />
                    </div>
                </div>


                <div className="bg-white border border-gray-200 rounded-3xl shadow-lg p-8 space-y-5">
                    <h2 className="text-xl font-bold text-gray-900">3. Settings</h2>

                    <input
                        type="text"
                        placeholder="Chapter name (e.g. Thermodynamics) *"
                        value={chapterName}
                        onChange={(e) => setChapterName(e.target.value)}
                        className={inputClass}
                    />

                    <textarea
                        placeholder="Custom instructions (optional — e.g. Focus on CBSE Class 11, use LaTeX for equations…)"
                        value={instructions}
                        onChange={(e) => setInstructions(e.target.value)}
                        className="w-full h-28 rounded-2xl border-2 border-gray-300 p-5 text-gray-800 outline-none resize-none focus:border-black focus:ring-4 focus:ring-black/10 transition-all placeholder:text-gray-400"
                    />
                </div>


                <div className="bg-white border border-gray-200 rounded-3xl shadow-lg p-8">
                    <h2 className="text-xl font-bold text-gray-900 mb-4">4. Select Set</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {SETS.map((s) => (
                            <button
                                key={s.id}
                                onClick={() => setSelectedSet(s.id)}
                                className={`flex flex-col items-start px-4 py-3 rounded-2xl border-2 transition-all text-left ${selectedSet === s.id
                                    ? "bg-black text-white border-black"
                                    : "bg-white text-gray-700 border-gray-200 hover:border-gray-400"
                                    }`}
                            >
                                <span className="text-lg font-black">{s.id}</span>
                                <span className={`text-xs mt-0.5 ${selectedSet === s.id ? "text-gray-300" : "text-gray-400"}`}>
                                    {s.desc}
                                </span>
                            </button>
                        ))}
                    </div>

                    {NEEDS_A1.includes(selectedSet) && (
                        <div className="mt-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-4 py-3 text-sm">
                            ⚠ <strong>{selectedSet}</strong> requires A1 — it will be generated automatically first (2 API calls total).
                        </div>
                    )}
                </div>

                <div className="space-y-4">
                    <button
                        onClick={handleGenerate}
                        disabled={loading || !isReady}
                        className="w-full bg-black hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed text-white py-5 rounded-3xl text-lg font-bold transition-all duration-300 shadow-lg"
                    >
                        {loading ? currentStep || "Generating…" : `Generate ${selectedSet} →`}
                    </button>

                    {!loading && !isReady && (
                        <p className="text-center text-sm text-gray-400">
                            {!file
                                ? "Upload a PDF"
                                : !chapterName.trim()
                                    ? "Enter a chapter name"
                                    : !subject.trim()
                                        ? "Enter a subject"
                                        : !module.trim()
                                            ? "Enter a module"
                                            : "Enter a sub-module"}{" "}
                            to continue
                        </p>
                    )}


                    {loading && (
                        <div className="bg-white border border-gray-200 rounded-2xl p-6 text-center space-y-4">
                            <div className="w-12 h-12 border-4 border-gray-200 border-t-black rounded-full animate-spin mx-auto" />
                            <p className="font-semibold text-gray-700">{currentStep}</p>
                            <p className="text-sm text-gray-400">This may take 1–2 minutes. Don't close the tab.</p>
                            {NEEDS_A1.includes(selectedSet) && (
                                <div className="flex justify-center gap-4 mt-2">
                                    {(["A1", selectedSet] as string[]).map((step) => (
                                        <div key={step} className="flex flex-col items-center gap-1">
                                            <div
                                                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${currentStep.includes("2/2") && step === "A1"
                                                    ? "bg-black text-white"
                                                    : currentStep.includes(step)
                                                        ? "bg-yellow-400 text-black animate-pulse"
                                                        : "bg-gray-100 text-gray-400"
                                                    }`}
                                            >
                                                {currentStep.includes("2/2") && step === "A1" ? "✓" : step}
                                            </div>
                                            <span className="text-xs text-gray-400">{step}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}


                    {error && (
                        <div className="bg-red-50 border border-red-300 text-red-800 px-5 py-4 rounded-2xl text-sm">
                            ❌ {error}
                        </div>
                    )}
                </div>

            </div>
        </main>
    );
}