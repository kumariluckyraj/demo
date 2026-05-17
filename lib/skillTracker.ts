

import type {
    StudentProfile,
    StudentSkillState,
    SkillScore,
    SetType,
} from "@/lib/types";



const store = new Map<string, StudentProfile>();

function storeKey(studentId: string, chapterName: string): string {
    return `${studentId}::${chapterName}`;
}



export function getProfile(
    studentId: string,
    chapterName: string
): StudentProfile | null {
    return store.get(storeKey(studentId, chapterName)) ?? null;
}

export function getAllProfiles(): StudentProfile[] {
    return Array.from(store.values());
}



export function upsertProfile(profile: StudentProfile): void {
    const key = storeKey(profile.student_id, profile.chapter_name);
    store.set(key, { ...profile, updated_at: new Date().toISOString() });
}



export function updateSkills(
    studentId: string,
    chapterName: string,
    setName: SetType,
    skillScores: SkillScore[]
): StudentProfile {
    const key = storeKey(studentId, chapterName);
    const existing = store.get(key);

    const profile: StudentProfile = existing ?? {
        student_id: studentId,
        chapter_name: chapterName,
        set_name: setName,
        skill_states: [],
        updated_at: new Date().toISOString(),
    };


    const stateMap = new Map<string, StudentSkillState>();
    for (const state of profile.skill_states) {
        stateMap.set(state.skill_tag, { ...state });
    }


    for (const score of skillScores) {
        const prev = stateMap.get(score.skill_tag);

        if (prev) {
            const totalAttempts = prev.attempts + score.total;
            const totalCorrect = prev.correct + score.correct;
            const pct = totalAttempts > 0
                ? (totalCorrect / totalAttempts) * 100
                : 0;

            stateMap.set(score.skill_tag, {
                skill_tag: score.skill_tag,
                attempts: totalAttempts,
                correct: totalCorrect,
                percentage: round2(pct),
                mastered: pct >= 80,
                last_attempted: now(),
            });
        } else {
            stateMap.set(score.skill_tag, {
                skill_tag: score.skill_tag,
                attempts: score.total,
                correct: score.correct,
                percentage: round2(score.percentage),
                mastered: score.percentage >= 80,
                last_attempted: now(),
            });
        }
    }

    const updated: StudentProfile = {
        ...profile,
        set_name: setName,
        skill_states: Array.from(stateMap.values()),
        updated_at: now(),
    };

    store.set(key, updated);
    return updated;
}


export function getWeakSkills(
    studentId: string,
    chapterName: string,
    threshold: number = 60
): StudentSkillState[] {
    const profile = store.get(storeKey(studentId, chapterName));
    if (!profile) return [];

    return profile.skill_states
        .filter((s) => s.percentage < threshold)
        .sort((a, b) => a.percentage - b.percentage);
}

export function getMasteredSkills(
    studentId: string,
    chapterName: string
): StudentSkillState[] {
    const profile = store.get(storeKey(studentId, chapterName));
    if (!profile) return [];

    return profile.skill_states.filter((s) => s.mastered);
}

export function getModerateSkills(
    studentId: string,
    chapterName: string,
    low: number = 60,
    high: number = 80
): StudentSkillState[] {
    const profile = store.get(storeKey(studentId, chapterName));
    if (!profile) return [];

    return profile.skill_states.filter(
        (s) => s.percentage >= low && s.percentage < high
    );
}

export function isChapterMastered(
    studentId: string,
    chapterName: string
): boolean {
    const profile = store.get(storeKey(studentId, chapterName));
    if (!profile || profile.skill_states.length === 0) return false;

    return profile.skill_states.every((s) => s.mastered);
}

export function getChapterSummary(
    studentId: string,
    chapterName: string
): {
    total_skills: number;
    mastered: number;
    moderate: number;
    weak: number;
    overall_pct: number;
    ready_for_next: boolean;
} | null {
    const profile = store.get(storeKey(studentId, chapterName));
    if (!profile) return null;

    const states = profile.skill_states;
    const total = states.length;
    const mastered = states.filter((s) => s.mastered).length;
    const weak = states.filter((s) => s.percentage < 60).length;
    const moderate = total - mastered - weak;
    const overall = total > 0
        ? states.reduce((sum, s) => sum + s.percentage, 0) / total
        : 0;

    return {
        total_skills: total,
        mastered,
        moderate,
        weak,
        overall_pct: round2(overall),
        ready_for_next: weak === 0 && moderate === 0,
    };
}


export function resetProfile(
    studentId: string,
    chapterName: string
): void {
    store.delete(storeKey(studentId, chapterName));
}

export function resetSkill(
    studentId: string,
    chapterName: string,
    skillTag: string
): void {
    const key = storeKey(studentId, chapterName);
    const profile = store.get(key);
    if (!profile) return;

    store.set(key, {
        ...profile,
        skill_states: profile.skill_states.filter(
            (s) => s.skill_tag !== skillTag
        ),
        updated_at: now(),
    });
}


function now(): string {
    return new Date().toISOString();
}

function round2(n: number): number {
    return Math.round(n * 100) / 100;
}