import redis from "../../../shared/redis/redis.js";

const WINDOW_SECONDS = 60;
const Limits = {
    auto: 20,
    chat: 20,
    coding: 5,
    pdf: 5,
    pdfRag: 5,
    ppt: 5,
    search: 5,
    vision: 2,
};

const incrementWindowScript = `
    local count = redis.call("INCR", KEYS[1])
    if count == 1 then
        redis.call("EXPIRE", KEYS[1], ARGV[1])
    end
    return { count, redis.call("TTL", KEYS[1]) }
`;

export const checkAgentLimit = async (userId, agent) => {
    if (typeof userId !== "string" || !userId.trim()) {
        throw new TypeError("An authenticated user ID is required for agent rate limiting.");
    }

    const limit = Object.prototype.hasOwnProperty.call(Limits, agent)
        ? Limits[agent]
        : Limits.auto;
    const key = `rate:agent:${userId}:${agent}`;
    const [countValue, ttlValue] = await redis.eval(
        incrementWindowScript,
        1,
        key,
        WINDOW_SECONDS,
    );
    const count = Number(countValue);
    const resetAfterSeconds = Math.max(0, Number(ttlValue));
    const resetAt = Date.now() + resetAfterSeconds * 1000;

    return {
        allowed: count <= limit,
        limit,
        remaining: Math.max(0, limit - count),
        resetAfterSeconds,
        resetAt,
    };
};
