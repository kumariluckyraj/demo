const OLLAMA_URL =
    process.env.OLLAMA_URL ||
    "http://localhost:11434";

const MODEL =
    process.env.OLLAMA_MODEL ||
    "qwen2.5:7b";

interface OllamaMessage {
    role: "system" | "user" | "assistant";
    content: string;
}

export async function generateCompletion(
    messages: OllamaMessage[],
    temperature = 0.2
) {

    const response = await fetch(
        `${OLLAMA_URL}/api/chat`,
        {
            method: "POST",

            headers: {
                "Content-Type":
                    "application/json",
            },

            body: JSON.stringify({
                model: MODEL,
                messages,
                stream: false,

                options: {
                    temperature,
                    num_predict: 4000,
                },
            }),
        }
    );

    if (!response.ok) {

        const err =
            await response.text();

        throw new Error(
            `Ollama error: ${err}`
        );
    }

    const data =
        await response.json();

    return data.message.content;
}