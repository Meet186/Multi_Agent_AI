import { ChatGroq } from "@langchain/groq"
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

let groq;
let gemini;

const getGroq = () => {
    if (!groq) {
        groq = new ChatGroq({ model: "llama-3.3-70b-versatile" });
    }
    return groq;
};

const getGemini = () => {
    if (!gemini) {
        gemini = new ChatGoogleGenerativeAI({
            model: "gemini-2.0-flash",
            maxOutputTokens: 2048,
        });
    }
    return gemini;
};

export const getModel = async (agent) => {
    switch (agent) {
        case "chat":
            return getGroq();
        case "search":
            return getGroq();
        case "coding":
            return getGemini();

        default:
            return getGroq();
    }
}
