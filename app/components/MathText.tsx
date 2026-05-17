
"use client";

import { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

export default function MathText({
    text,
    className,
}: {
    text: string;
    className?: string;
}) {
    const html = useMemo(() => {
        if (!text) return "";


        let result = text.replace(/\\\[([\s\S]*?)\\\]/g, (_, math) => {
            try {
                return katex.renderToString(math.trim(), {
                    displayMode: true,
                    throwOnError: false,
                });
            } catch {
                return math;
            }
        });


        result = result.replace(/\\\(([\s\S]*?)\\\)/g, (_, math) => {
            try {
                return katex.renderToString(math.trim(), {
                    displayMode: false,
                    throwOnError: false,
                });
            } catch {
                return math;
            }
        });


        result = result.replace(/\$([^\$]+)\$/g, (_, math) => {
            try {
                return katex.renderToString(math.trim(), {
                    displayMode: false,
                    throwOnError: false,
                });
            } catch {
                return math;
            }
        });

        return result;
    }, [text]);

    return (
        <span
            className={className}
            dangerouslySetInnerHTML={{ __html: html }}
        />
    );
}