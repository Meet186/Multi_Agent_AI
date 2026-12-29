import generateImageBuffer from "../utils/generateImageBuffer.js";
import { uploadToS3 } from "../utils/uploadToS3.js";
import { getFromS3 } from "../utils/getFromS3.js";
import { updateAgentProgress } from "../config/agentProgress.js";
export const visionAgent = async (state) => {
    let stage = "preparing the image request";
    try {
        const userPrompt =
            typeof state?.prompt === "string" ? state.prompt.trim() : "";

        if (!userPrompt) {
            return {
                ...state,
                aiResponse: "Please provide an image description.",
                detectedIntent: "image_generation",
            };
        }

        stage = "generating the image";
        updateAgentProgress(state.progressId, "Generating the image");
        const { buffer, contentType } = await generateImageBuffer(userPrompt);
        const extension = {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp",
        }[contentType];
        const filename = `image-${Date.now()}.${extension}`;
        stage = "saving the generated image";
        updateAgentProgress(state.progressId, "Saving the generated image");
        await uploadToS3(filename, buffer, contentType);
        const downloadUrl = await getFromS3(filename, 60 * 10);
        if (!downloadUrl) {
            throw new Error("Failed to generate image download URL.");
        }

        return {
            ...state,
            aiResponse: `# Image generated\n\nYour image is ready.\n\n[Download image](${downloadUrl})\n\n*This download link expires in 10 minutes.*`,
            images: [downloadUrl],
            detectedIntent: "image_generation"
        }
    } catch (error) {
        console.error(`Vision Agent Error while ${stage}:`, error);
        const statusCode = error.response?.status;
        const failureReason = stage === "generating the image"
            ? error.code === "ECONNABORTED" || error.code === "ETIMEDOUT"
                ? "The image service timed out."
                : statusCode
                    ? `The image service returned HTTP ${statusCode}.`
                    : "The image service could not complete the request."
            : stage === "saving the generated image"
                ? `The generated image could not be saved${statusCode ? ` (HTTP ${statusCode})` : ""}.`
                : `The request failed while ${stage}.`;
        return {
            ...state,
            aiResponse: `I couldn't create the image. ${failureReason} Please try again.`,
            error: error.message,
            detectedIntent: "image_generation"
        }
    }
};
