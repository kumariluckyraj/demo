"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import MathText from "@/app/components/MathText";

function ExplanationSteps({ text }: { text: string }) {
    const raw = text
        .split(/\n{2,}/)
        .map((s) => s.trim())
        .filter(Boolean);

    if (raw.length <= 1) {
        return <MathText text={text} className="text-sm text-blue-900 leading-6" />;
    }

    return (
        <ol className="space-y-3">
            {raw.map((step, idx) => {
                const cleaned = step.replace(/^(?:step\s*)?\d+[.)]\s*/i, "").trim();
                return (
                    <li key={idx} className="flex items-start gap-3">
                        <span className="min-w-6 h-6 rounded-full bg-blue-200 text-blue-800 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                            {idx + 1}
                        </span>
                        <MathText text={cleaned} className="text-sm text-blue-900 leading-6" />
                    </li>
                );
            })}
        </ol>
    );
}

export default function ReviewPage() {
    const { quizId } = useParams();

    const [quiz, setQuiz] = useState<any>(null);
    const [questions, setQuestions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [visibleCount, setVisibleCount] = useState(5);
    const [downloading, setDownloading] = useState(false);
    const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});

    useEffect(() => {
        fetch(`/api/qag/quiz/${quizId}`)
            .then((r) => r.json())
            .then(({ quiz, questions }) => {
                setQuiz(quiz);
                setQuestions(questions);
            })
            .catch(() => setQuiz(null))
            .finally(() => setLoading(false));
    }, [quizId]);

    const selectAnswer = (qId: number, key: string) => {

        setSelectedAnswers((prev) => {
            if (prev[qId] !== undefined) return prev;
            return { ...prev, [qId]: key };
        });
    };

    const approveAll = async (status: "approved" | "rejected") => {
        await fetch(`/api/qag/quiz/${quizId}/approve`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status }),
        });
        setQuiz((q: any) => ({ ...q, status }));
        setQuestions((qs) =>
            qs.map((q) => ({ ...q, is_approved: status === "approved" }))
        );
    };

    const downloadDocx = async () => {
        setDownloading(true);
        try {
            const res = await fetch(`/api/qag/quiz/${quizId}/download`);
            if (!res.ok) throw new Error("Failed");
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${quiz.chapter_name}_${quiz.set_type}.docx`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error("[downloadDocx] error:", err);
            alert("Failed to download. Please try again.");
        } finally {
            setDownloading(false);
        }
    };

    const toggleQuestion = async (q: any, approved: boolean) => {
        await fetch(`/api/qag/question/${q.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ is_approved: approved }),
        });
        setQuestions((qs) =>
            qs.map((item) =>
                item.id === q.id ? { ...item, is_approved: approved } : item
            )
        );
    };

    const getCardStyle = (is_approved: boolean | null): React.CSSProperties => {
        if (is_approved === true) return { borderColor: "#86efac", borderWidth: 2 };
        if (is_approved === false) return { borderColor: "#fca5a5", borderWidth: 2, opacity: 0.8 };
        return { borderColor: "#e5e7eb", borderWidth: 1 };
    };

    const getStatusBadge = (is_approved: boolean | null) => {
        if (is_approved === true) return { label: "Approved", bg: "#dcfce7", color: "#15803d" };
        if (is_approved === false) return { label: "Disabled", bg: "#fee2e2", color: "#b91c1c" };
        return { label: "Pending", bg: "#f3f4f6", color: "#6b7280" };
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center text-gray-500 text-lg">
                Loading review...
            </div>
        );
    }

    if (!quiz) {
        return (
            <div className="min-h-screen flex items-center justify-center text-red-500 text-lg">
                Failed to load quiz
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-10 px-4">
            <div className="max-w-5xl mx-auto">


                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-8">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">
                                {quiz.chapter_name}
                            </h1>
                            <div className="flex flex-wrap items-center gap-3 mt-3 text-sm">
                                <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-medium">
                                    {quiz.set_type}
                                </span>
                                <span className="text-gray-500">
                                    {questions.length} Questions
                                </span>
                                <span
                                    style={{
                                        backgroundColor:
                                            quiz.status === "approved" ? "#dcfce7" :
                                                quiz.status === "rejected" ? "#fee2e2" : "#fef9c3",
                                        color:
                                            quiz.status === "approved" ? "#15803d" :
                                                quiz.status === "rejected" ? "#b91c1c" : "#854d0e",
                                    }}
                                    className="px-3 py-1 rounded-full font-medium"
                                >
                                    {quiz.status}
                                </span>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={downloadDocx}
                                disabled={downloading}
                                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-5 py-2.5 rounded-lg font-medium transition flex items-center gap-2"
                            >
                                {downloading ? (
                                    <>
                                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                                        </svg>
                                        Generating...
                                    </>
                                ) : (
                                    <>⬇ Download DOCX</>
                                )}
                            </button>
                            <button
                                onClick={() => approveAll("approved")}
                                className="bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg font-medium transition"
                            >
                                ✓ Approve All
                            </button>
                            <button
                                onClick={() => approveAll("rejected")}
                                className="bg-red-500 hover:bg-red-600 text-white px-5 py-2.5 rounded-lg font-medium transition"
                            >
                                ✗ Reject All
                            </button>
                        </div>
                    </div>
                </div>


                <div className="space-y-8">
                    {questions.slice(0, visibleCount).map((q, i) => {
                        const badge = getStatusBadge(q.is_approved);
                        const selectedKey = selectedAnswers[q.id];
                        const answered = selectedKey !== undefined;
                        const answeredCorrectly = selectedKey === q.correct_answer_text;

                        return (
                            <div
                                key={`${q.id}-${q.is_approved}`}
                                style={getCardStyle(q.is_approved)}
                                className="bg-white rounded-2xl shadow-sm overflow-hidden"
                            >

                                <div className="p-6 border-b border-gray-100">
                                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                                        <div className="flex-1">
                                            <div className="flex items-start gap-3">
                                                <span className="min-w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-600 shrink-0">
                                                    {i + 1}
                                                </span>
                                                <MathText
                                                    text={q.question_text}
                                                    className="text-[16px] leading-7 text-gray-800 font-medium"
                                                />
                                            </div>
                                            <div className="flex flex-wrap gap-2 mt-4 ml-11">
                                                <span
                                                    style={{ backgroundColor: badge.bg, color: badge.color }}
                                                    className="text-xs px-3 py-1 rounded-full font-semibold"
                                                >
                                                    {badge.label}
                                                </span>
                                                {q.skill_tag && (
                                                    <span className="text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded-full">
                                                        🏷 {q.skill_tag}
                                                    </span>
                                                )}
                                                {q.difficulty && (
                                                    <span className="text-xs bg-gray-100 text-gray-700 px-3 py-1 rounded-full">
                                                        {q.difficulty}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex gap-2 shrink-0">
                                            <button
                                                onClick={() => toggleQuestion(q, true)}
                                                className="bg-green-100 hover:bg-green-200 text-green-700 px-4 py-2 rounded-lg text-sm font-medium transition"
                                            >
                                                Approve
                                            </button>
                                            <button
                                                onClick={() => toggleQuestion(q, false)}
                                                className="bg-red-100 hover:bg-red-200 text-red-700 px-4 py-2 rounded-lg text-sm font-medium transition"
                                            >
                                                Disable
                                            </button>
                                        </div>
                                    </div>
                                </div>


                                <div className="p-6 bg-gray-50">


                                    {!answered && (
                                        <p className="text-xs text-gray-400 italic mb-3">
                                            Select an option to check your answer
                                        </p>
                                    )}


                                    {answered && (
                                        <div
                                            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold mb-4 ${answeredCorrectly
                                                ? "bg-green-100 text-green-800"
                                                : "bg-red-100 text-red-800"
                                                }`}
                                        >
                                            {answeredCorrectly ? (
                                                <>✓ Correct! Well done.</>
                                            ) : (
                                                <>✗ Incorrect. The correct answer is <strong>{q.correct_answer_text}</strong>.</>
                                            )}
                                        </div>
                                    )}


                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {Object.entries(q.options || {}).map(([k, v]) => {
                                            const isCorrect = k === q.correct_answer_text;
                                            const isSelected = k === selectedKey;


                                            let borderColor = "#e5e7eb";
                                            let backgroundColor = "#ffffff";
                                            let labelBg = "#e5e7eb";
                                            let labelColor = "#374151";
                                            let textClass = "text-gray-700";

                                            if (answered) {
                                                if (isCorrect) {
                                                    borderColor = "#22c55e";
                                                    backgroundColor = "#dcfce7";
                                                    labelBg = "#16a34a";
                                                    labelColor = "#ffffff";
                                                    textClass = "font-semibold text-green-900";
                                                } else if (isSelected) {
                                                    borderColor = "#ef4444";
                                                    backgroundColor = "#fee2e2";
                                                    labelBg = "#dc2626";
                                                    labelColor = "#ffffff";
                                                    textClass = "text-red-800";
                                                }
                                            }

                                            return (
                                                <button
                                                    key={k}
                                                    onClick={() => selectAnswer(q.id, k)}
                                                    disabled={answered}
                                                    style={{ borderColor, backgroundColor, borderWidth: 1.5 }}
                                                    className={`rounded-xl border p-4 text-left w-full transition-all ${!answered
                                                        ? "hover:border-indigo-400 hover:bg-indigo-50 cursor-pointer"
                                                        : "cursor-default"
                                                        }`}
                                                >
                                                    <div className="flex items-start gap-3">
                                                        <div
                                                            style={{ backgroundColor: labelBg, color: labelColor }}
                                                            className="min-w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 transition-colors"
                                                        >
                                                            {k}
                                                        </div>
                                                        <MathText
                                                            text={v as string}
                                                            className={`text-sm leading-6 ${textClass}`}
                                                        />
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>


                                    {answered && q.explanation_answer && (
                                        <div className="mt-6 bg-blue-50 border border-blue-100 rounded-xl p-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                            <h3 className="font-semibold text-blue-800 mb-3 text-base">
                                                Explanation
                                            </h3>
                                            <div className="flex items-center gap-2 mb-4 p-2.5 bg-green-100 border border-green-200 rounded-lg">
                                                <span className="min-w-7 h-7 rounded-full bg-green-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
                                                    {q.correct_answer_text}
                                                </span>
                                                <MathText
                                                    text={q.options?.[q.correct_answer_text] ?? ""}
                                                    className="text-sm text-green-800 font-semibold"
                                                />
                                            </div>
                                            <ExplanationSteps text={q.explanation_answer} />
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {visibleCount < questions.length && (
                        <button
                            onClick={() => setVisibleCount((c) => c + 5)}
                            className="w-full py-3 bg-white border border-gray-200 rounded-2xl text-gray-600 font-medium hover:bg-gray-50 transition"
                        >
                            Load more ({questions.length - visibleCount} remaining)
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}