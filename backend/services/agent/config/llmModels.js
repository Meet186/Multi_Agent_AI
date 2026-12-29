import { ChatGroq } from "@langchain/groq";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatOpenRouter } from "@langchain/openrouter";

let groq;
let gemini;
let grok;
const deepseekModels = new Map();
const OPENROUTER_MAX_TOKENS = 1500;

const isOpenRouterBudgetError = (error) => (
    error?.metadata?.reason === "in_flight_budget_exhausted"
    || error?.metadata?.reason === "weight_exceeds_budget"
    || error?.metadata?.limit_source === "openrouter_credits"
);

const withGroqFallback = (model, fallbackFactory) => ({
    invoke: async (...args) => {
        try {
            return await model.invoke(...args);
        } catch (error) {
            if (!isOpenRouterBudgetError(error) || !process.env.GROQ_API_KEY) {
                throw error;
            }

            console.warn("[LLM fallback] OpenRouter budget unavailable; retrying with Groq.");
            try {
                return await fallbackFactory().invoke(...args);
            } catch (fallbackError) {
                console.error("[LLM fallback] Groq request failed:", fallbackError);
                throw error;
            }
        }
    },
    withStructuredOutput: (...args) => withGroqFallback(
        model.withStructuredOutput(...args),
        () => getGroq().withStructuredOutput(...args),
    ),
});

const getGroq = () => {
    if (!groq) {
        groq = new ChatGroq({ model: "openai/gpt-oss-120b" });
    }
    return groq;
};

const getGemini = () => {
    if (!gemini) {
        gemini = new ChatGoogleGenerativeAI({
            model: "gemini-3.8-flash",
            maxOutputTokens: 2048,
        });
    }
    return gemini;
};

const getGrok = () => {
    if (!grok) {
        grok = new ChatOpenRouter({
            model: "x-ai/grok-4.3",
            temperature: 0.3,
            maxTokens: OPENROUTER_MAX_TOKENS,
        });
    }
    return grok;
};

const getDeepseek = (maxTokens = OPENROUTER_MAX_TOKENS) => {
    if (!deepseekModels.has(maxTokens)) {
        deepseekModels.set(maxTokens, new ChatOpenRouter({
            model: "deepseek/deepseek-chat",
            temperature: 0,
            maxTokens,
        }));
    }
    return deepseekModels.get(maxTokens);
};

export const getModel = async (agent) => {
    switch (agent) {
        case "chat":
            return withGroqFallback(getGrok(), () => getGroq());
        case "search":
            return withGroqFallback(getGrok(), () => getGroq());
        case "image":
            return getGemini();
        case "pdf":
        case "pdfRag":
            return withGroqFallback(getDeepseek(), () => getGroq());
        case "ppt":
            return withGroqFallback(getDeepseek(), () => getGroq());
        case "coding":
            return withGroqFallback(getDeepseek(), () => getGroq());
        case "imageAnalyzer":
            return getGemini();
        default:
            return withGroqFallback(getDeepseek(), () => getGroq());
    }
};