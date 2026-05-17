"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function QagDashboard() {
    const [quizzes, setQuizzes] = useState<any[]>([]);

    useEffect(() => {
        fetch("/api/qag/quiz").then(r => r.json()).then(setQuizzes);
    }, []);

    return (
        <div className="p-8 max-w-5xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Quiz Generation Dashboard</h1>
                <Link href="/qag/upload" className="bg-blue-600 text-white px-4 py-2 rounded">
                    + Generate New Quiz
                </Link>
            </div>
            <table className="w-full border-collapse">
                <thead>
                    <tr className="bg-gray-100 text-left">
                        <th className="p-3 border">Chapter</th>
                        <th className="p-3 border">Set</th>
                        <th className="p-3 border">Questions</th>
                        <th className="p-3 border">Status</th>
                        <th className="p-3 border">Created</th>
                        <th className="p-3 border">Action</th>
                    </tr>
                </thead>
                <tbody>
                    {quizzes.map(q => (
                        <tr key={q.id} className="hover:bg-gray-50">
                            <td className="p-3 border">{q.chapter_name}</td>
                            <td className="p-3 border font-mono">{q.set_type}</td>
                            <td className="p-3 border">{q.total_questions}</td>
                            <td className="p-3 border">
                                <span className={`px-2 py-1 rounded text-xs font-bold ${q.status === "approved" ? "bg-green-100 text-green-700" :
                                        q.status === "rejected" ? "bg-red-100 text-red-700" :
                                            "bg-yellow-100 text-yellow-700"
                                    }`}>{q.status}</span>
                            </td>
                            <td className="p-3 border text-sm text-gray-500">
                                {new Date(q.created_at).toLocaleDateString()}
                            </td>
                            <td className="p-3 border">
                                <Link href={`/qag/review/${q.id}`} className="text-blue-600 underline text-sm">
                                    Review →
                                </Link>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}