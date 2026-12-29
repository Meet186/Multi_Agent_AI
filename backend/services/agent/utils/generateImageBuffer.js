import axios from "axios";

const generateImageBuffer = async (prompt) => {
    if (typeof prompt !== "string" || !prompt.trim()) {
        throw new Error("An image prompt is required.");
    }

    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`;
    const response = await axios.get(url, {
        responseType: "arraybuffer",
        timeout: 90000,
        headers: { Accept: "image/png,image/jpeg,image/webp" }
    });

    const contentType = response.headers["content-type"]?.split(";")[0]?.toLowerCase();
    if (!["image/png", "image/jpeg", "image/webp"].includes(contentType)) {
        throw new Error(`Image service returned an unsupported content type: ${contentType || "unknown"}`);
    }

    const buffer = Buffer.from(response.data);
    if (buffer.length === 0) {
        throw new Error("Image service returned an empty image.");
    }

    return { buffer, contentType };
};

export default generateImageBuffer;
