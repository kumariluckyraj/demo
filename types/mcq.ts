export type MCQ = {
    question: string;

    options: {
        A: string;
        B: string;
        C: string;
        D: string;
    };

    correctAnswer: "A" | "B" | "C" | "D";

    explanation: string;

    metadata: {
        pageNumber: number;
        topic: string;
        unit: string;
    };
};

export type MCQResponse = {
    fullQA: MCQ[];
    uniqueQA: MCQ[];
};