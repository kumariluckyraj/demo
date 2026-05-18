"use client";

import { useEffect, useState } from "react";

type SetType = "TB1" | "A1" | "B1" | "C1" | "D1" | "E1";

interface Prompt {
    id: string;
    set_type: SetType;
    name: string;
    prompt_text: string;
    is_default: boolean;
    created_at: string;
}

const SET_TYPES: SetType[] = ["TB1", "A1", "B1", "C1", "D1", "E1"];

const SET_DESCRIPTIONS: Record<SetType, string> = {
    TB1: "Full Textbook Dataset",
    A1: "Unique Pattern Dataset",
    B1: "Medium Difficulty",
    C1: "Assertion–Reason",
    D1: "Case Study / Application",
    E1: "Cross-Concept Reasoning",
};

export default function PromptsPage() {
    const [prompts, setPrompts] = useState<Prompt[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeSet, setActiveSet] = useState<SetType>("TB1");
    const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);
    const [editorText, setEditorText] = useState("");
    const [saveAsName, setSaveAsName] = useState("");
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [showSaveAs, setShowSaveAs] = useState(false);
    const [isEdited, setIsEdited] = useState(false);


    useEffect(() => {
        setLoading(true);
        fetch("/api/qag/prompts?seed=true")
            .then((r) => r.json())
            .then(({ prompts }) => {
                setPrompts(prompts ?? []);
            })
            .catch(() => setError("Failed to load prompts"))
            .finally(() => setLoading(false));
    }, []);


    useEffect(() => {
        const defaultPrompt = prompts.find(
            (p) => p.set_type === activeSet && p.is_default
        );
        if (defaultPrompt) {
            selectPrompt(defaultPrompt);
        } else {
            const first = prompts.find((p) => p.set_type === activeSet);
            if (first) selectPrompt(first);
            else {
                setSelectedPrompt(null);
                setEditorText("");
            }
        }
    }, [activeSet, prompts]);

    const selectPrompt = (p: Prompt) => {
        setSelectedPrompt(p);
        setEditorText(p.prompt_text);
        setIsEdited(false);
        setError("");
        setSuccess("");
        setShowSaveAs(false);
        setSaveAsName("");
    };

    const promptsForActiveSet = prompts.filter((p) => p.set_type === activeSet);


    const handleSaveAs = async () => {
        if (!saveAsName.trim()) {
            setError("Enter a name for the new prompt");
            return;
        }
        setSaving(true);
        setError("");
        setSuccess("");
        try {
            const res = await fetch("/api/qag/prompts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    set_type: activeSet,
                    name: saveAsName.trim(),
                    prompt_text: editorText,
                }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error);

            setPrompts((prev) => [...prev, json.prompt]);
            selectPrompt(json.prompt);
            setSuccess(`Saved as "${saveAsName.trim()}" ✓`);
            setShowSaveAs(false);
            setSaveAsName("");
        } catch (err: any) {
            setError(err.message || "Failed to save");
        } finally {
            setSaving(false);
        }
    };

    const handleSave = async () => {
        if (!selectedPrompt || selectedPrompt.is_default) return;
        setSaving(true);
        setError("");
        setSuccess("");
        try {
            const res = await fetch(`/api/qag/prompts/${selectedPrompt.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt_text: editorText }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error);

            setPrompts((prev) =>
                prev.map((p) => (p.id === selectedPrompt.id ? json.prompt : p))
            );
            setSelectedPrompt(json.prompt);
            setIsEdited(false);
            setSuccess("Saved ✓");
        } catch (err: any) {
            setError(err.message || "Failed to save");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!selectedPrompt || selectedPrompt.is_default) return;
        if (!confirm(`Delete "${selectedPrompt.name}"? This cannot be undone.`)) return;

        setDeleting(true);
        setError("");
        setSuccess("");
        try {
            const res = await fetch(`/api/qag/prompts/${selectedPrompt.id}`, {
                method: "DELETE",
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error);

            setPrompts((prev) => prev.filter((p) => p.id !== selectedPrompt.id));
            setSuccess("Deleted ✓");
        } catch (err: any) {
            setError(err.message || "Failed to delete");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <main className="min-h-screen bg-gray-50">


            <div className="bg-white border-b border-gray-200 px-8 py-5">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-black text-gray-900">Prompt Manager</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            View, edit, and save custom prompt templates for each set type.
                        </p>
                    </div>
                    <a
                        href="/mcq"
                        className="text-sm text-gray-500 hover:text-gray-800 border border-gray-200 px-4 py-2 rounded-xl transition"
                    >
                        ← Back to Generate
                    </a>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-8 py-8 flex gap-6">


                <div className="w-72 shrink-0 space-y-4">

                    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
                        {SET_TYPES.map((s) => (
                            <button
                                key={s}
                                onClick={() => setActiveSet(s)}
                                className={`w-full flex items-center justify-between px-4 py-3 text-left transition border-b border-gray-100 last:border-0 ${activeSet === s
                                    ? "bg-black text-white"
                                    : "hover:bg-gray-50 text-gray-700"
                                    }`}
                            >
                                <div>
                                    <p className="font-bold text-sm">{s}</p>
                                    <p className={`text-xs ${activeSet === s ? "text-gray-300" : "text-gray-400"}`}>
                                        {SET_DESCRIPTIONS[s]}
                                    </p>
                                </div>
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${activeSet === s
                                    ? "bg-white/20 text-white"
                                    : "bg-gray-100 text-gray-500"
                                    }`}>
                                    {prompts.filter((p) => p.set_type === s).length}
                                </span>
                            </button>
                        ))}
                    </div>


                    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
                        <div className="px-4 py-3 border-b border-gray-100">
                            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                                Saved Prompts
                            </p>
                        </div>

                        {loading ? (
                            <div className="px-4 py-6 text-center text-sm text-gray-400">
                                Loading...
                            </div>
                        ) : promptsForActiveSet.length === 0 ? (
                            <div className="px-4 py-6 text-center text-sm text-gray-400">
                                No prompts yet
                            </div>
                        ) : (
                            promptsForActiveSet.map((p) => (
                                <button
                                    key={p.id}
                                    onClick={() => selectPrompt(p)}
                                    className={`w-full flex items-start gap-2 px-4 py-3 text-left transition border-b border-gray-100 last:border-0 ${selectedPrompt?.id === p.id
                                        ? "bg-blue-50 border-l-2 border-l-blue-500"
                                        : "hover:bg-gray-50"
                                        }`}
                                >
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-gray-800 truncate">
                                            {p.name}
                                        </p>
                                        <p className="text-xs text-gray-400 mt-0.5">
                                            {new Date(p.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                    {p.is_default && (
                                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium shrink-0 mt-0.5">
                                            default
                                        </span>
                                    )}
                                </button>
                            ))
                        )}
                    </div>
                </div>


                <div className="flex-1 min-w-0 space-y-4">


                    {selectedPrompt && (
                        <div className="bg-white border border-gray-200 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="font-bold text-gray-900">{selectedPrompt.name}</h2>
                                    {selectedPrompt.is_default && (
                                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                                            default
                                        </span>
                                    )}
                                    {isEdited && (
                                        <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                                            unsaved changes
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs text-gray-400 mt-0.5">
                                    {selectedPrompt.set_type} · {editorText.length.toLocaleString()} chars
                                </p>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">

                                {!selectedPrompt.is_default && (
                                    <button
                                        onClick={handleSave}
                                        disabled={saving || !isEdited}
                                        className="bg-black hover:bg-gray-800 disabled:opacity-40 text-white px-4 py-2 rounded-xl text-sm font-medium transition"
                                    >
                                        {saving ? "Saving…" : "Save"}
                                    </button>
                                )}


                                <button
                                    onClick={() => { setShowSaveAs((v) => !v); setError(""); }}
                                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition"
                                >
                                    Save As…
                                </button>


                                {!selectedPrompt.is_default && (
                                    <button
                                        onClick={handleDelete}
                                        disabled={deleting}
                                        className="bg-red-100 hover:bg-red-200 text-red-700 px-4 py-2 rounded-xl text-sm font-medium transition"
                                    >
                                        {deleting ? "Deleting…" : "Delete"}
                                    </button>
                                )}
                            </div>
                        </div>
                    )}


                    {showSaveAs && (
                        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                            <div className="flex-1">
                                <p className="text-sm font-semibold text-amber-800 mb-1">
                                    Save current text as a new prompt:
                                </p>
                                <input
                                    type="text"
                                    placeholder={`e.g. ${activeSet} — Numericals Focus`}
                                    value={saveAsName}
                                    onChange={(e) => setSaveAsName(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && handleSaveAs()}
                                    className="w-full rounded-xl border-2 border-amber-300 px-4 py-2 text-sm text-gray-800 outline-none focus:border-amber-500 bg-white"
                                    autoFocus
                                />
                            </div>
                            <div className="flex gap-2 shrink-0">
                                <button
                                    onClick={handleSaveAs}
                                    disabled={saving || !saveAsName.trim()}
                                    className="bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white px-4 py-2 rounded-xl text-sm font-medium transition"
                                >
                                    {saving ? "Saving…" : "Save"}
                                </button>
                                <button
                                    onClick={() => { setShowSaveAs(false); setSaveAsName(""); }}
                                    className="bg-white border border-amber-300 text-amber-700 px-4 py-2 rounded-xl text-sm font-medium transition hover:bg-amber-100"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    )}

                    {success && (
                        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-xl text-sm font-medium">
                            ✓ {success}
                        </div>
                    )}
                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-sm">
                            ❌ {error}
                        </div>
                    )}


                    {selectedPrompt ? (
                        <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
                            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 bg-gray-50">
                                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                                    Prompt Text
                                </p>
                                {selectedPrompt.is_default && (
                                    <p className="text-xs text-gray-400 italic">
                                        Default prompts are read-only — use Save As to create an editable copy.
                                    </p>
                                )}
                            </div>
                            <textarea
                                id="prompt-editor"
                                value={editorText}
                                onChange={(e) => {
                                    setEditorText(e.target.value);
                                    setIsEdited(e.target.value !== selectedPrompt.prompt_text);
                                    setSuccess("");
                                }}
                                readOnly={selectedPrompt.is_default}
                                className={`w-full h-[60vh] p-5 font-mono text-sm text-gray-800 outline-none resize-none leading-relaxed ${selectedPrompt.is_default
                                    ? "bg-gray-50 text-gray-500 cursor-default"
                                    : "bg-white"
                                    }`}
                                spellCheck={false}
                            />
                        </div>
                    ) : (
                        <div className="bg-white border border-gray-200 rounded-2xl flex items-center justify-center h-96 text-gray-400">
                            {loading ? "Loading prompts…" : "Select a prompt from the left to edit"}
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}