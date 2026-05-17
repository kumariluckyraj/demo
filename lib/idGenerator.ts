type Prefix = "TB1" | "A1" | "B1" | "C1" | "D1" | "E1";

export function generateId(prefix: Prefix, index: number): string {
    const num = String(index + 1).padStart(3, "0");
    return `${prefix}.${num}`;
}

export function batchIds(prefix: Prefix, count: number): string[] {
    return Array.from({ length: count }, (_, i) => generateId(prefix, i));
}