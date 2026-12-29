import axios from "axios";
import { unlink } from "fs/promises";
import { graph } from "../graph/graph.js";
import { addMessage } from "../config/memory.js";
import { checkAgentLimit } from "../config/agentLimit.js";
import {
    completeAgentProgress,
    getAgentProgress,
    startAgentProgress,
    updateAgentProgress,
} from "../config/agentProgress.js";

const agentLabels = {
    auto: "Auto",
    chat: "Chat",
    search: "Search",
    coding: "Code",
    pdf: "PDF",
    pdfRag: "PDF Chat",
    ppt: "PPT",
    vision: "Image",
};

const isAgentCreatorQuestion = (prompt) => (
    /\bwho\s+(?:build|built|create|created|make|made|develop|developed)\s+(?:you|agentx|this agent|this app)\b/i.test(prompt)
    || /\bwho\s+(?:is|are)\s+(?:your|the)\s+(?:creator|creators|builder|builders|developer|developers)\b/i.test(prompt)
);

export const agent = async (req, res) => {
    let stage = "validating the request";
    let rateLimit;
    const progressId = req.body?.progressId;
    const uploadedFiles = Object.values(req.files || {}).flat();
    const files = req.files?.images || [];
    const file = req.files?.file?.[0] || files[0];
    try {
        const { conversationId, agent = "auto" } = req.body;
        const prompt = req.body.prompt?.trim()
            || (file?.mimetype === "application/pdf"
                ? "Summarize this PDF."
                : file?.mimetype?.startsWith("image/")
                    ? "Analyze this image in detail."
                    : file && /\.(ppt|pptx)$/i.test(file.originalname)
                        ? `I uploaded this PowerPoint file: ${file.originalname}.`
                        : "");
        if (!prompt || !conversationId) {
            return res.status(400).json({ message: "A prompt or supported file and conversationId are required." });
        }
        const supportedAgents = new Set(["auto", "chat", "search", "coding", "pdf", "pdfRag", "ppt", "vision"]);
        if (!supportedAgents.has(agent)) {
            return res.status(400).json({ message: "The selected agent is not supported." });
        }

        const userId = req.headers["x-user-id"];
        if (typeof userId !== "string" || !userId.trim()) {
            return res.status(401).json({
                code: "AUTHENTICATED_USER_REQUIRED",
                message: "Sign in before sending a request to an agent.",
            });
        }

        try {
            rateLimit = await checkAgentLimit(userId, agent);
        } catch (error) {
            console.error("Agent rate limit check failed:", error);
            return res.status(503).json({
                code: "AGENT_RATE_LIMIT_UNAVAILABLE",
                message: "Agent rate limits are temporarily unavailable. Please try again shortly.",
            });
        }

        res.set({
            "RateLimit-Limit": String(rateLimit.limit),
            "RateLimit-Remaining": String(rateLimit.remaining),
            "RateLimit-Reset": String(rateLimit.resetAfterSeconds),
        });
        if (!rateLimit.allowed) {
            const retryAfterSeconds = Math.max(1, rateLimit.resetAfterSeconds);
            const retryAfterMinutes = Math.ceil(retryAfterSeconds / 60);
            const retryAfter = retryAfterSeconds >= 60
                ? `${retryAfterMinutes} minute${retryAfterMinutes === 1 ? "" : "s"}`
                : `${retryAfterSeconds} second${retryAfterSeconds === 1 ? "" : "s"}`;
            const agentName = agentLabels[agent] || "Selected";
            res.set("Retry-After", String(retryAfterSeconds));
            return res.status(429).json({
                code: "AGENT_RATE_LIMIT_EXCEEDED",
                message: `The ${agentName} agent's request limit has been reached. Please try again in ${retryAfter}.`,
                agent,
                limit: rateLimit.limit,
                retryAfterSeconds,
                rateLimit: {
                    limit: rateLimit.limit,
                    remaining: 0,
                    resetAfterSeconds: retryAfterSeconds,
                    resetAt: rateLimit.resetAt,
                },
            });
        }

        startAgentProgress(progressId);
        updateAgentProgress(progressId, "Preparing your request");
        stage = "saving the user message";
        const attachments = file
            ? [{
                name: file.originalname,
                contentType: file.mimetype,
                size: file.size,
            }]
            : [];
        await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
            conversationId,
            role: "user",
            content: prompt,
            attachments,
        });

        stage = "updating the user message cache";
        await addMessage(conversationId, "user", prompt);

        let result;
        if (!file && files.length === 0 && isAgentCreatorQuestion(prompt)) {
            stage = "answering who built AgentX";
            updateAgentProgress(progressId, "Answering who built AgentX");
            result = {
                aiResponse: "I was built by Meet Solanki and Khushi Patil, with contributions from the open-source community.",
                images: [],
                artifacts: [],
                agent: "chat",
                detectedIntent: "about_agent",
            };
        } else {
            stage = "running the agent graph";
            updateAgentProgress(progressId, "Analyzing your request");
            result = await graph.invoke({
                prompt,
                conversationId,
                agent,
                file,
                files,
                progressId,
            });
        }

        stage = "validating the agent response";
        const response = result.aiResponse;
        if (typeof response !== "string") {
            throw new Error("The selected agent did not return a text response. Check whether that agent is implemented.");
        }

        const images = Array.isArray(result.images)
            ? result.images
                .map((image) => (typeof image === "string" ? image : image?.url))
                .filter((url) => typeof url === "string" && url.length > 0)
            : [];

        const artifacts = Array.isArray(result.artifacts) ? result.artifacts : [];

        stage = "updating the assistant message cache";
        await addMessage(conversationId, "assistant", response);

        stage = "saving the assistant message";
        await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
            conversationId,
            role: "assistant",
            content: response,
            images,
            artifacts,
        });

        return res.status(200).json({
            aiResponse: response,
            images,
            artifacts,
            agent: result.agent ?? null,
            detectedIntent: result.detectedIntent ?? null,
            rateLimit,
        });

    } catch (error) {
        console.error(`Agent request failed while ${stage}:`, error);
        if (error?.metadata?.reason === "in_flight_budget_exhausted") {
            const retryAfterHeader = error.headers?.["retry-after"]
                || error.headers?.["Retry-After"]
                || error.metadata?.headers?.["Retry-After"];
            const parsedRetryAfter = Number.parseInt(retryAfterHeader, 10);
            const retryAfterSeconds = Number.isFinite(parsedRetryAfter) && parsedRetryAfter > 0
                ? parsedRetryAfter
                : 120;
            res.set("Retry-After", String(retryAfterSeconds));
            return res.status(429).json({
                code: "OPENROUTER_IN_FLIGHT_LIMIT",
                message: `OpenRouter's in-flight request budget is temporarily exhausted. Wait at least ${retryAfterSeconds} seconds, reduce concurrent requests, or add credits to raise the limit.`,
                retryAfterSeconds,
                rateLimit,
            });
        }
        if (
            error?.metadata?.reason === "weight_exceeds_budget"
            || error?.metadata?.limit_source === "openrouter_credits"
        ) {
            return res.status(402).json({
                code: "OPENROUTER_CREDITS_INSUFFICIENT",
                message: "OpenRouter cannot reserve enough credits for this request. Add credits, reduce the prompt or output-token limit, or configure GROQ_API_KEY for automatic fallback.",
                rateLimit,
            });
        }

        const response = { message: "Unable to generate an agent response." };
        if (rateLimit) response.rateLimit = rateLimit;
        if (process.env.NODE_ENV !== "production") {
            response.stage = stage;
            response.detail = error.message;
        }
        return res.status(500).json(response);
    } finally {
        completeAgentProgress(progressId);
        for (const uploadedFile of uploadedFiles) {
            try {
                await unlink(uploadedFile.path);
            } catch (error) {
                if (error.code !== "ENOENT") {
                    console.error("Unable to remove uploaded file:", error);
                }
            }
        }
    }
};

export const agentProgress = (req, res) => {
    const progress = getAgentProgress(req.params.progressId);
    res.set("Cache-Control", "no-store");
    return res.json(progress || {
        activity: "Connecting to the agent",
        done: false,
    });
};