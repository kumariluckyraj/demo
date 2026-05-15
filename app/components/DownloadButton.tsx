"use client";

import { useState } from "react";

type DownloadButtonProps = {
    questions: any[];
    title?: string;
};

export default function DownloadButton({ questions, title = "MCQ Questions" }: DownloadButtonProps) {
    const [downloading, setDownloading] = useState(false);

    const handleDownload = async () => {
        setDownloading(true);
        try {
            const res = await fetch("/api/download-docx", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ questions, title }),
            });

            if (!res.ok) throw new Error("Failed to generate file");

            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${title.replace(/\s+/g, "-").toLowerCase()}.docx`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error(err);
            alert("Download failed. Please try again.");
        } finally {
            setDownloading(false);
        }
    };

    return (
        <button
            onClick={handleDownload}
            disabled={downloading}
            className="flex items-center gap-2 bg-white border-2 border-black text-black hover:bg-black hover:text-white disabled:opacity-50 disabled:cursor-not-allowed px-6 py-3 rounded-2xl font-bold transition-all duration-300 shadow-md"
        >
            {downloading ? (
                <>
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Generating...
                </>
            ) : (
                <>
                    ⬇️ Download .docx
                </>
            )}
        </button>
    );
}