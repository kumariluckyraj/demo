export function extractJson(
    text: string
) {

    const cleaned = text
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

    try {
        return JSON.parse(cleaned);
    } catch (err) {

        console.error(
            "JSON PARSE FAILED:\n",
            cleaned
        );

        throw new Error(
            "Invalid JSON returned from model"
        );
    }
}