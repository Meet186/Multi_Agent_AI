import api from "../utils/axios";

const createProgressId = () => (
    globalThis.crypto?.randomUUID?.()
    || `progress-${Date.now()}-${Math.random().toString(36).slice(2)}`
);

async function sendMessage({ prompt, conversationId, agent = 'auto', images = [], file = null, onProgress }) {
    if ((!prompt?.trim() && images.length === 0 && !file) || !conversationId) {
        throw new Error("A message or attachment and conversation are required.");
    }

    const progressId = createProgressId();
    const progressController = new AbortController();
    const progressPolling = onProgress
        ? (async () => {
            while (!progressController.signal.aborted) {
                try {
                    const { data: progress } = await api.get(
                        `/api/agent/progress/${encodeURIComponent(progressId)}`,
                        {
                            signal: progressController.signal,
                            headers: { 'Cache-Control': 'no-cache' },
                        },
                    );
                    if (typeof progress?.activity === 'string') {
                        onProgress(progress.activity);
                    }
                    if (progress?.done) return;
                } catch (error) {
                    if (!progressController.signal.aborted) {
                        console.warn(
                            "Agent progress updates are unavailable:",
                            error.response?.data || error.message || error,
                        );
                    }
                    return;
                }

                await new Promise((resolve) => window.setTimeout(resolve, 750));
            }
        })()
        : Promise.resolve();

    let data;
    try {
        if (images.length > 0 || file) {
            const formData = new FormData();
            formData.append('prompt', prompt || '');
            formData.append('conversationId', conversationId);
            formData.append('agent', agent);
            formData.append('progressId', progressId);

            if (file) {
                formData.append('file', file);
            }
            images.forEach((image) => {
                formData.append('images', image);
            });

            ({ data } = await api.post("/api/agent/chat", formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            }));
        } else {
            ({ data } = await api.post("/api/agent/chat", { prompt, conversationId, agent, progressId }));
        }
    } catch (error) {
        console.error(
            "Agent request failed:",
            error.response?.data || error.message || error
        );
        throw error;
    } finally {
        progressController.abort();
        await progressPolling;
    }

    const aiResponse = typeof data === "string" ? data : data?.aiResponse;

    if (typeof aiResponse !== "string") {
        throw new Error("The agent returned an invalid response.");
    }

    console.log("AI response:", aiResponse);
    return { 
        ...(typeof data === "object" && data ? data : {}), 
        aiResponse,
        images: data?.images || []
    };
}

export default sendMessage;