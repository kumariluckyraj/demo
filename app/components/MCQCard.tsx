"use client";

import { useState } from "react";
import MathText from "./MathText";

type MCQCardProps = {
    mcq?: any;
    index?: number;
    onAnswer?: (answer: string) => void;
    locked?: boolean;
};

export default function MCQCard({
    mcq,
    index = 0,
    onAnswer,
    locked = false,
}: MCQCardProps) {
    const [selected, setSelected] = useState<string | null>(null);
    const [showExplanation, setShowExplanation] = useState(false);

    if (!mcq) return null;

    const handleSelect = (option: string) => {
        if (selected || locked) return;

        setSelected(option);
        onAnswer?.(option);

        setTimeout(() => {
            setShowExplanation(true);
        }, 400);
    };

    return (
        <div className={`bg-white border border-gray-200 rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-300 p-6 ${locked && !selected ? "opacity-60" : ""}`}>


            <div className="flex items-start justify-between gap-4">
                <h3 className="text-xl font-bold text-gray-900 leading-relaxed">
                    {index + 1}.{" "}
                    <MathText text={mcq?.question || "Question not available"} />
                </h3>

                <div className="flex flex-col items-end gap-2">
                    <span className="bg-black text-white text-xs px-3 py-2 rounded-full whitespace-nowrap font-medium">
                        Page {mcq?.metadata?.pageNumber || "N/A"}
                    </span>


                    {locked && !selected && (
                        <span className="bg-yellow-100 text-yellow-700 text-xs px-3 py-2 rounded-full whitespace-nowrap font-medium">
                            Skipped
                        </span>
                    )}
                </div>
            </div>


            <div className="mt-8 space-y-4">
                {Object.entries(mcq?.options || {}).map(([key, value]: any) => {
                    const isCorrect = mcq?.correctAnswer === key;
                    const isSelected = selected === key;

                    let styles =
                        "bg-white border-2 border-gray-300 text-gray-900 hover:border-black hover:bg-gray-100";

                    if (selected || locked) {
                        if (isCorrect) {
                            styles = "bg-green-100 border-2 border-green-600 text-green-900";
                        } else if (isSelected) {
                            styles = "bg-red-100 border-2 border-red-600 text-red-900";
                        } else {
                            styles = "bg-gray-100 border-2 border-gray-300 text-gray-700";
                        }
                    }

                    return (
                        <button
                            key={key}
                            onClick={() => handleSelect(key)}
                            disabled={!!selected || locked}
                            className={`w-full text-left p-5 rounded-2xl transition-all duration-300 shadow-sm hover:shadow-md ${styles}`}
                        >
                            <div className="flex items-start justify-between gap-4">

                                <div className="flex gap-4 items-start">
                                    <div
                                        className={`min-w-[42px] h-[42px] rounded-full flex items-center justify-center font-bold text-sm ${selected || locked
                                            ? isCorrect
                                                ? "bg-green-600 text-white"
                                                : isSelected
                                                    ? "bg-red-600 text-white"
                                                    : "bg-gray-500 text-white"
                                            : "bg-black text-white"
                                            }`}
                                    >
                                        {key}
                                    </div>

                                    <div className="text-base font-medium leading-relaxed">
                                        <MathText text={String(value)} />
                                    </div>
                                </div>

                                {(selected || locked) && (
                                    <div className="text-2xl font-bold">
                                        {isCorrect ? "✓" : isSelected ? "✕" : ""}
                                    </div>
                                )}
                            </div>
                        </button>
                    );
                })}
            </div>


            {selected && (
                <div className="mt-6">
                    {selected === mcq?.correctAnswer ? (
                        <div className="bg-green-100 border border-green-400 text-green-900 px-5 py-4 rounded-2xl font-bold text-lg">
                            🎉 Correct Answer
                        </div>
                    ) : (
                        <div className="bg-red-100 border border-red-400 text-red-900 px-5 py-4 rounded-2xl font-bold text-lg">
                            ❌ Wrong Answer — Correct: {mcq?.correctAnswer}
                        </div>
                    )}
                </div>
            )}

            {locked && !selected && (
                <div className="mt-6 bg-yellow-50 border border-yellow-300 text-yellow-800 px-5 py-4 rounded-2xl font-semibold">
                    ⚠️ Not attempted — Correct Answer: {mcq?.correctAnswer}
                </div>
            )}


            {showExplanation && (
                <div className="mt-6 bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-300 rounded-2xl p-6">
                    <h4 className="text-xl font-bold text-gray-900">Detailed Explanation</h4>

                    <div className="mt-5 space-y-5">
                        <div className="bg-black text-white px-4 py-3 rounded-xl inline-block font-semibold">
                            Correct Option: {mcq?.correctAnswer || "N/A"}
                        </div>

                        <div className="text-gray-800 leading-loose text-[16px]">
                            <MathText text={mcq?.explanation || "No explanation available."} />
                        </div>

                        <div className="flex flex-wrap gap-3 pt-2">
                            <span className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-semibold">
                                Topic: {mcq?.metadata?.topic || "N/A"}
                            </span>
                            <span className="bg-purple-100 text-purple-800 px-4 py-2 rounded-full text-sm font-semibold">
                                Unit: {mcq?.metadata?.unit || "N/A"}
                            </span>
                        </div>
                    </div>
                </div>
            )}


            {locked && !selected && (
                <div className="mt-4 bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-300 rounded-2xl p-6">
                    <h4 className="text-xl font-bold text-gray-900">Explanation</h4>
                    <div className="mt-4 text-gray-800 leading-loose text-[16px]">
                        <MathText text={mcq?.explanation || "No explanation available."} />
                    </div>
                </div>
            )}
        </div>
    );
}