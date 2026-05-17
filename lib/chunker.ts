export function chunkText(
    text: string,
    size: number = 6000,
    overlap: number = 500
): string[] {
    const chunks: string[] = [];
    let start = 0;

    while (start < text.length) {
        const end = Math.min(start + size, text.length);
        chunks.push(text.slice(start, end));
        if (end === text.length) break;
        start += size - overlap;
    }

    return chunks;
}