import { Annotation } from "@langchain/langgraph";

export const agentState = Annotation.Root({
    prompt: Annotation(),
    aiResponse: Annotation(),
    agent: Annotation(),
    conversationId: Annotation(),
    searchResults: Annotation(),
    images: Annotation(),
    artifacts: Annotation(),
    detectedIntent: Annotation(),
    type: Annotation(),
    file : Annotation(),
    files: Annotation(),
    progressId: Annotation(),
});