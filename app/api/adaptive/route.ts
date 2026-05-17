import { NextResponse } from "next/server";

import {
    updateSkills,
    getProfile,
} from "@/lib/skillTracker";

import type {
    AdaptiveRequest,
    AdaptiveResponse,
    AdaptiveRecommendation,
    StudentSkillState,
    SetType,
} from "@/lib/types";


function buildRecommendation(
    skillStates: StudentSkillState[],
    currentSet: SetType
): AdaptiveRecommendation {

    const weak = skillStates.filter(
        (s) => s.percentage < 60
    );

    const moderate = skillStates.filter(
        (s) => s.percentage >= 60 && s.percentage < 80
    );

    const mastered = skillStates.filter(
        (s) => s.mastered
    );



    if (weak.length === 0 && moderate.length === 0) {
        return {
            next_set: "E1",
            focus_skills: mastered.map(
                (s) => s.skill_tag
            ),
            message:
                "All skills mastered! Challenge yourself with cross-concept reasoning (E1).",
        };
    }



    if (weak.length > 0) {
        return {
            next_set: "TB1",
            focus_skills: weak.map(
                (s) => s.skill_tag
            ),
            message: `${weak.length} skill(s) below 60%. Revisit core concepts (TB1) for: ${weak
                .map((s) => s.skill_tag)
                .join(", ")}.`,
        };
    }



    const moderateSkills = moderate.map(
        (s) => s.skill_tag
    );

    const progressionMap: Partial<
        Record<SetType, SetType>
    > = {
        TB1: "B1",
        A1: "B1",
        B1: "C1",
        C1: "D1",
        D1: "E1",
        E1: "E1",
    };

    const nextSet =
        progressionMap[currentSet] ?? "B1";

    return {
        next_set: nextSet,
        focus_skills: moderateSkills,
        message: `${moderate.length} skill(s) between 60–79%. Move to ${nextSet} for: ${moderateSkills.join(
            ", "
        )}.`,
    };
}



export async function POST(req: Request) {
    try {

        const body: AdaptiveRequest =
            await req.json();

        const {
            student_id,
            chapter_name,
            skill_scores,
            set_name,
        } = body;



        if (!student_id || !chapter_name) {
            return NextResponse.json(
                {
                    success: false,
                    message:
                        "student_id and chapter_name are required.",
                },
                { status: 400 }
            );
        }

        if (
            !Array.isArray(skill_scores) ||
            skill_scores.length === 0
        ) {
            return NextResponse.json(
                {
                    success: false,
                    message:
                        "skill_scores must be a non-empty array. Run /api/score first.",
                },
                { status: 400 }
            );
        }



        const profile = updateSkills(
            student_id,
            chapter_name,
            set_name,
            skill_scores
        );



        const recommendation =
            buildRecommendation(
                profile.skill_states,
                set_name
            );



        const response: AdaptiveResponse = {
            success: true,
            recommendation,
            student_state: profile,
        };

        return NextResponse.json(response);

    } catch (error) {

        console.error("[adaptive] error:", error);

        return NextResponse.json(
            {
                success: false,
                message:
                    "Adaptive routing failed",
                error:
                    error instanceof Error
                        ? error.message
                        : "Unknown error",
            },
            { status: 500 }
        );
    }
}



export async function GET(req: Request) {

    try {

        const { searchParams } =
            new URL(req.url);

        const studentId =
            searchParams.get("student_id");

        const chapterName =
            searchParams.get("chapter_name");



        if (!studentId || !chapterName) {

            return NextResponse.json(
                {
                    success: false,
                    message:
                        "student_id and chapter_name are required query params.",
                },
                { status: 400 }
            );
        }



        const profile = getProfile(
            studentId,
            chapterName
        );

        if (!profile) {

            return NextResponse.json(
                {
                    success: false,
                    message:
                        "No profile found for this student and chapter.",
                },
                { status: 404 }
            );
        }


        return NextResponse.json({
            success: true,
            student_state: profile,
        });

    } catch (error) {

        console.error(
            "[adaptive GET] error:",
            error
        );

        return NextResponse.json(
            {
                success: false,
                message:
                    "Failed to fetch student state",
            },
            { status: 500 }
        );
    }
}