export function dedupBySkill(questions: any[]): any[] {
    const seen = new Set<string>();

    return questions.filter((q) => {

        const skillKey = (
            q.skill_tag ??
            q.metadata?.topic ??
            "general"
        ).toLowerCase().trim();

        const questionSnippet = (q.question ?? "")
            .toLowerCase()
            .trim()
            .slice(0, 60);

        const key = `${skillKey}::${questionSnippet}`;

        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}