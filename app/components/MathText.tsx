"use client";

import { InlineMath } from "react-katex";

function SafeMath({ math }: { math: string }) {
    try {
        return <InlineMath math={math} />;
    } catch (e) {

        return <span>{math}</span>;
    }
}

export default function MathText({ text }: { text: string }) {
    if (!text) return null;

    const parts = text.split(/(\$[^$]+\$)/g);

    return (
        <span>
            {parts.map((part, i) => {
                if (part.startsWith("$") && part.endsWith("$")) {
                    const math = part.slice(1, -1);
                    return <SafeMath key={i} math={math} />;
                }

                return <span key={i}>{part}</span>;
            })}
        </span>
    );
}