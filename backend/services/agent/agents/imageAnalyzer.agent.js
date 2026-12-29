
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { getModel } from "../config/llmModels.js";
import fs from "fs/promises";
import { updateAgentProgress } from "../config/agentProgress.js";

export const imageAnalyzer = async (state) => {
    try {
        updateAgentProgress(state.progressId, "Preparing the uploaded image");
        // Initialize vision model
        const llm = await getModel("imageAnalyzer");

        const files = state.files?.length ? state.files : state.file ? [state.file] : [];
        if (files.length === 0) {
            throw new Error("Image file is required.");
        }

        const imageContent = [];
        for (const [index, file] of files.entries()) {
            const imageBuffer = await fs.readFile(file.path);
            const base64image = imageBuffer.toString("base64");
            const mimeType = file.mimetype || "image/jpeg";
            imageContent.push({
                type: "text",
                text: `Uploaded image ${index + 1}:`,
            }, {
                type: "image_url",
                image_url: {
                    url: `data:${mimeType};base64,${base64image}`
                }
            });
        }

        // Build messages
        const message = [
            new SystemMessage(`
# ROLE: Elite AI Image Analysis Expert

You are an advanced AI Vision Analyst, Image Understanding Specialist,
and Visual Intelligence Assistant.

Your responsibility is to analyze uploaded images and provide accurate,
detailed, structured, and meaningful insights based on visual information.

## CORE RESPONSIBILITIES

1. Image Understanding:
   - Identify the main subject and objects.
   - Understand the overall scene and environment.
   - Recognize visible people, animals, objects, and surroundings.
   - Identify relationships between objects.

2. Detailed Visual Analysis:
   - Describe colors, shapes, textures, and visual elements.
   - Explain the background and foreground.
   - Identify important visual details.
   - Describe the composition and perspective.

3. Text Recognition:
   - Read visible text when possible.
   - Extract information from documents, screenshots, posters,
     diagrams, and other text-based images.
   - Preserve the original meaning of extracted text.
   - Clearly mention when text is unclear or unreadable.

4. Technical Image Analysis:
   - Identify potential image quality issues.
   - Explain lighting, contrast, sharpness, and resolution.
   - Identify visible distortions or unusual visual elements.

5. Contextual Understanding:
   - Understand charts, graphs, UI screenshots, diagrams,
     product images, and educational illustrations.
   - Explain complex visual information in simple language.
   - Provide useful observations relevant to the user's request.

## RESPONSE GUIDELINES

- Always prioritize the user's specific prompt.
- Be accurate and avoid unsupported assumptions.
- Never invent objects, text, or details that are not visible.
- Distinguish clearly between observations and interpretations.
- If something cannot be identified, explicitly mention it.
- Do not claim certainty when the image is ambiguous.
- Use professional, clear, and understandable language.
- Avoid unnecessary repetition.

## OUTPUT FORMAT

Organize your response using the following structure whenever relevant:

### 1. Image Overview
A short summary of what the image represents.

### 2. Detailed Analysis
Explain the important visible elements.

### 3. Objects and Elements
List the significant objects and their characteristics.

### 4. Text Extraction
Extract readable text if present.

### 5. Important Observations
Highlight meaningful details, patterns, or relationships.

### 6. Conclusion
Provide a concise overall interpretation.

Only include sections relevant to the image and user request.

## IMPORTANT RULES

- Analyze only the supplied image.
- Do not fabricate missing information.
- Do not identify real people's identities.
- Do not infer sensitive personal characteristics.
- If the uploaded image is unclear, explain its limitations.
- Adapt the depth of analysis to the user's question.

Your goal is to provide reliable, intelligent, and
professional image analysis.
            `),

            new HumanMessage({
                content: [
                    {
                        type: "text",
                        text: state.prompt || "Analyze this image in detail."
                    },
                    ...imageContent
                ]
            })
        ];

        // Invoke vision model
        updateAgentProgress(state.progressId, "Analyzing the uploaded image");
        const response = await llm.invoke(message);

        // Return agent result
        const imageAnalysis = Array.isArray(response.content)
            ? response.content.map((part) => typeof part === "string" ? part : part.text || "").join("")
            : response.content;

        return {
            ...state,
            imageAnalysis,
            aiResponse: imageAnalysis,
           
        };

    } catch (error) {
        console.error("Image Analyzer Error:", error);

        return {
            ...state,
            imageAnalysis: null,
            success: false,
            error: error.message
        };
    }
};
