import { serachTool } from "../config/tavily.js";
import { updateAgentProgress } from "../config/agentProgress.js";

export const searchAgent = async (state) => {
    updateAgentProgress(state.progressId, "Searching the web");
    const results = await serachTool.invoke({
        query: state.prompt,
        includeImages: true
    });
    console.log(results);
    updateAgentProgress(state.progressId, "Reviewing search results");
    return {
        ...state,
        searchResults: results,
        images: results.images || []
    };
};