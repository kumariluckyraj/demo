import Groq from "groq-sdk";
console.log(process.env.GROQ_API_KEY);
export const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY,
});